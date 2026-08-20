import asyncio

import httpx
import jwt
from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient
from jwt.exceptions import InvalidTokenError, PyJWKClientError
from starlette.concurrency import run_in_threadpool

from app.core.config import settings
from app.schemas.auth import CurrentUser


bearer_scheme = HTTPBearer(auto_error=False)
jwks_client = PyJWKClient(settings.supabase_jwks_url)


async def get_access_token(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
) -> str:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return credentials.credentials


async def _request_profile(
    *,
    profile_url: str,
    headers: dict[str, str],
    params: dict[str, str],
) -> httpx.Response:
    """
    Use a fresh HTTP client on every retry so a broken pooled connection
    cannot keep failing subsequent requests.
    """
    delays = (0.0, 0.5, 1.0, 2.0)
    last_error: Exception | None = None

    for delay in delays:
        if delay:
            await asyncio.sleep(delay)

        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(20.0, connect=10.0),
                transport=httpx.AsyncHTTPTransport(retries=2),
            ) as client:
                response = await client.get(
                    profile_url,
                    headers=headers,
                    params=params,
                )

            # Retry temporary upstream failures only.
            if response.status_code in (502, 503, 504):
                last_error = RuntimeError(
                    f"Supabase temporary HTTP {response.status_code}"
                )
                continue

            return response

        except httpx.RequestError as error:
            last_error = error
            continue

    raise httpx.RequestError(
        "Unable to read the Supabase profile after retries"
    ) from last_error


async def _load_profile(token: str, user_id: str) -> dict:
    profile_url = f"{settings.supabase_url.rstrip('/')}/rest/v1/profiles"
    headers = {
        "apikey": settings.supabase_publishable_key,
        "Authorization": f"Bearer {token}",
    }

    select_options = [
        (
            "id,email,full_name,role,department_id,is_active,is_available,"
            "auto_reply_message"
        ),
        "id,email,full_name,role",
    ]

    for select_value in select_options:
        response = await _request_profile(
            profile_url=profile_url,
            headers=headers,
            params={
                "id": f"eq.{user_id}",
                "select": select_value,
                "limit": "1",
            },
        )

        if response.is_success:
            profiles = response.json()
            return profiles[0] if profiles else {}

        # Only use the reduced field fallback when the expanded columns
        # genuinely do not exist yet.
        if response.status_code not in (400, 404):
            response.raise_for_status()

    return {}


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
) -> CurrentUser:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials

    try:
        signing_key = await run_in_threadpool(
            jwks_client.get_signing_key_from_jwt,
            token,
        )

        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=settings.supabase_issuer,
        )
    except (InvalidTokenError, PyJWKClientError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    user_id = claims.get("sub")

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token does not contain a user ID",
        )

    try:
        profile = await _load_profile(token, user_id)
    except (httpx.HTTPError, httpx.RequestError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify the user profile after retries",
        ) from None

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User profile was not found",
        )

    if profile.get("is_active") is False:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This SmartQuery account is inactive",
        )

    return CurrentUser(
        id=user_id,
        email=profile.get("email") or claims.get("email"),
        full_name=profile.get("full_name"),
        role=profile["role"],
        department_id=profile.get("department_id"),
        is_active=profile.get("is_active", True),
        is_available=profile.get("is_available", True),
        auto_reply_message=profile.get("auto_reply_message"),
    )


class RequireRoles:
    def __init__(self, *allowed_roles: str):
        self.allowed_roles = set(allowed_roles)

    def __call__(
        self,
        current_user: CurrentUser = Depends(get_current_user),
    ) -> CurrentUser:
        if current_user.role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission for this action",
            )

        return current_user
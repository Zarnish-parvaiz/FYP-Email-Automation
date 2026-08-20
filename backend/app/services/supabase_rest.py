import asyncio
from typing import Any

import httpx
from fastapi import HTTPException, status

from app.core.config import settings


def _build_headers(
    *,
    access_token: str | None,
    system: bool,
) -> dict[str, str]:
    if system:
        admin_key = settings.supabase_admin_key

        if not admin_key:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=(
                    "Backend system database key is not configured. "
                    "Set SUPABASE_SECRET_KEY or "
                    "SUPABASE_SERVICE_ROLE_KEY."
                ),
            )

        headers = {
            "apikey": admin_key,
            "Content-Type": "application/json",
        }

        if not admin_key.startswith("sb_secret_"):
            headers["Authorization"] = f"Bearer {admin_key}"

        return headers

    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    return {
        "apikey": settings.supabase_publishable_key,
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }


async def _send_with_retries(
    *,
    method: str,
    url: str,
    headers: dict[str, str],
    params: dict[str, Any] | None,
    json_data: Any,
) -> httpx.Response:
    """
    Retry ConnectError/ReadError/RemoteProtocolError and temporary 5xx
    responses. A new AsyncClient is created each attempt so a broken
    pooled connection is discarded.
    """
    delays = (0.0, 0.5, 1.0, 2.0)
    last_error: Exception | None = None

    for delay in delays:
        if delay:
            await asyncio.sleep(delay)

        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(30.0, connect=10.0),
                transport=httpx.AsyncHTTPTransport(retries=2),
            ) as client:
                response = await client.request(
                    method=method,
                    url=url,
                    headers=headers,
                    params=params,
                    json=json_data,
                )

            if response.status_code in (502, 503, 504):
                last_error = RuntimeError(
                    f"Supabase temporary HTTP {response.status_code}"
                )
                continue

            return response

        except (
            httpx.ConnectError,
            httpx.ReadError,
            httpx.RemoteProtocolError,
            httpx.ReadTimeout,
            httpx.ConnectTimeout,
            httpx.PoolTimeout,
        ) as error:
            last_error = error
            continue

        except httpx.RequestError as error:
            last_error = error
            continue

    raise httpx.RequestError(
        "Supabase request failed after retries"
    ) from last_error


async def supabase_request(
    method: str,
    table: str,
    access_token: str | None = None,
    *,
    system: bool = False,
    params: dict[str, Any] | None = None,
    json_data: Any = None,
    prefer: str | None = None,
) -> Any:
    url = (
        f"{settings.supabase_url.rstrip('/')}"
        f"/rest/v1/{table.lstrip('/')}"
    )

    headers = _build_headers(
        access_token=access_token,
        system=system,
    )

    if prefer:
        headers["Prefer"] = prefer

    try:
        response = await _send_with_retries(
            method=method,
            url=url,
            headers=headers,
            params=params,
            json_data=json_data,
        )

    except httpx.RequestError as error:
        print("Supabase connection error:", repr(error))
        print("Underlying cause:", repr(error.__cause__))

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Unable to connect to the SmartQuery database "
                "after retrying"
            ),
        ) from None

    if not response.is_success:
        try:
            error_data = response.json()
        except ValueError:
            error_data = {}

        error_message = (
            error_data.get("message")
            or error_data.get("details")
            or "The database rejected the request"
        )

        if response.status_code == 401:
            api_status = status.HTTP_401_UNAUTHORIZED
        elif response.status_code == 403:
            api_status = status.HTTP_403_FORBIDDEN
        elif response.status_code == 404:
            api_status = status.HTTP_404_NOT_FOUND
        elif response.status_code == 409:
            api_status = status.HTTP_409_CONFLICT
        elif response.status_code >= 500:
            api_status = status.HTTP_502_BAD_GATEWAY
        else:
            api_status = status.HTTP_400_BAD_REQUEST

        raise HTTPException(
            status_code=api_status,
            detail=error_message,
        )

    if response.status_code == 204:
        return None

    try:
        return response.json()
    except ValueError:
        return None
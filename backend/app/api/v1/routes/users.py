from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.schemas.auth import CurrentUser


router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=CurrentUser)
async def read_current_user(
    current_user: CurrentUser = Depends(get_current_user),
):
    """Return the backend-validated application identity and RBAC fields."""
    return current_user

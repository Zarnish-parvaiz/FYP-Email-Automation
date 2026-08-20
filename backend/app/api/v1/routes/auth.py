from fastapi import APIRouter, Depends

from app.core.security import RequireRoles, get_current_user
from app.schemas.auth import CurrentUser


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/me", response_model=CurrentUser)
async def read_current_user(
    current_user: CurrentUser = Depends(get_current_user),
):
    return current_user


@router.get("/admin-only")
async def admin_only(
    current_user: CurrentUser = Depends(RequireRoles("admin")),
):
    return {
        "message": "Admin access granted",
        "user": current_user,
    }


@router.get("/accounts-staff-only")
async def accounts_staff_only(
    current_user: CurrentUser = Depends(
        RequireRoles("department_staff", "hod", "admin")
    ),
):
    return {
        "message": "Accounts staff access granted",
        "user": current_user,
    }
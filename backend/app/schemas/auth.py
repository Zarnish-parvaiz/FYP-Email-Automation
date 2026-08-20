from typing import Literal

from pydantic import BaseModel


AppRole = Literal[
    "student",
    "instructor",
    "department_staff",
    "hod",
    "admin",
]


class CurrentUser(BaseModel):
    id: str
    email: str | None = None
    full_name: str | None = None
    role: AppRole
    department_id: str | None = None
    is_active: bool = True
    is_available: bool = True
    auto_reply_message: str | None = None

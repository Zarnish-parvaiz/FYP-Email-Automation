from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


TicketSource = Literal["web", "email"]

TicketStatus = Literal[
    "draft",
    "pending",
    "in_progress",
    "needs_information",
    "resolved",
    "escalated",
    "closed",
    "new",
    "classified",
    "assigned",
    "pending_user",
]

TicketPriority = Literal[
    "low",
    "medium",
    "high",
    "urgent",
]

ClassificationStatus = Literal[
    "pending",
    "classified",
    "needs_review",
    "failed",
]


class TicketCreate(BaseModel):
    requester_name: str = Field(min_length=2, max_length=100)
    subject: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10, max_length=10000)


class TicketResponse(BaseModel):
    id: UUID
    ticket_number: str
    created_by: UUID | None = None
    requester_name: str
    requester_email: str
    source: TicketSource
    subject: str
    description: str

    department_id: UUID | None = None
    department_name: str | None = None

    desk_id: UUID | None = None
    desk_name: str | None = None

    queue_id: UUID | None = None
    queue_name: str | None = None

    assigned_to: UUID | None = None
    assigned_officer_name: str | None = None

    category: str | None = None
    priority: TicketPriority
    status: TicketStatus
    classification_status: ClassificationStatus

    ai_category: str | None = None
    ai_summary: str | None = None
    ai_confidence: float | None = None

    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None = None
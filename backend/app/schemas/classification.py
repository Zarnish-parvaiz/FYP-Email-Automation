from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


AccountsCategory = Literal[
    "FEE_VERIFICATION_BILLING",
    "SCHOLARSHIP",
    "REFUND",
    "GENERAL_ACCOUNTS",
]

PriorityLevel = Literal[
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT",
]

SuggestedDepartment = Literal[
    "Fee & Billing Desk",
    "Scholarship Desk",
    "Refunds Desk",
    "Accounts Manual Review",
]


class ClassificationResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    intent: str = Field(
        min_length=2,
        max_length=150,
    )

    category: AccountsCategory

    priority: PriorityLevel

    suggested_department: SuggestedDepartment

    confidence_score: float = Field(
        ge=0.0,
        le=1.0,
    )

    summary: str = Field(
        min_length=5,
        max_length=500,
    )

    draft_reply: str = Field(
        min_length=5,
        max_length=1500,
    )

    requires_manual_review: bool
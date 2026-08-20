from typing import Literal

from pydantic import BaseModel

from app.schemas.classification import ClassificationResult


AssignmentMethod = Literal[
    "AI_ASSISTED",
    "MANUAL_REVIEW",
]


class RoutingDecision(BaseModel):
    category: str
    category_display_name: str
    desk_name: str
    assignment_method: AssignmentMethod
    requires_manual_review: bool
    reason: str


CATEGORY_DISPLAY_NAMES = {
    "FEE_VERIFICATION_BILLING": "Fee Verification & Billing",
    "SCHOLARSHIP": "Scholarship",
    "REFUND": "Refund",
    "GENERAL_ACCOUNTS": "General Accounts",
}


CATEGORY_TO_DESK = {
    "FEE_VERIFICATION_BILLING": "Fee & Billing Desk",
    "SCHOLARSHIP": "Scholarship Desk",
    "REFUND": "Refunds Desk",
    "GENERAL_ACCOUNTS": "Accounts Manual Review",
}


AUTO_ROUTE_CONFIDENCE_THRESHOLD = 0.80


def determine_route(
    classification: ClassificationResult,
) -> RoutingDecision:
    """
    Apply deterministic backend routing after AI classification.

    Gemini may suggest a department, but it does not control the final
    routing destination.
    """

    category = classification.category

    category_display_name = CATEGORY_DISPLAY_NAMES[category]

    if (
        classification.requires_manual_review
        or classification.confidence_score
        < AUTO_ROUTE_CONFIDENCE_THRESHOLD
        or category == "GENERAL_ACCOUNTS"
    ):
        return RoutingDecision(
            category=category,
            category_display_name=category_display_name,
            desk_name="Accounts Manual Review",
            assignment_method="MANUAL_REVIEW",
            requires_manual_review=True,
            reason=(
                "Automatic routing stopped because the classification "
                "requires manual verification."
            ),
        )

    desk_name = CATEGORY_TO_DESK[category]

    return RoutingDecision(
        category=category,
        category_display_name=category_display_name,
        desk_name=desk_name,
        assignment_method="AI_ASSISTED",
        requires_manual_review=False,
        reason=(
            "Validated high-confidence classification matched a "
            "controlled Accounts routing rule."
        ),
    )
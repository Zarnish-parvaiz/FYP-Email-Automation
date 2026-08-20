from fastapi import HTTPException, status

from app.schemas.classification import ClassificationResult
from app.services.classification.gemini_classifier import (
    classify_accounts_query,
)
from app.services.routing.routing_engine import (
    RoutingDecision,
    determine_route,
)
from app.services.supabase_rest import supabase_request


QUEUE_LABEL_BY_CATEGORY = {
    "FEE_VERIFICATION_BILLING": "Fee Verification & Billing",
    "SCHOLARSHIP": "Scholarship Application",
    "REFUND": "Refund Request",
    "GENERAL_ACCOUNTS": "Other / Needs Review",
}


async def _find_queue(
    classification: ClassificationResult,
    route: RoutingDecision,
) -> dict:
    label = (
        "Other / Needs Review"
        if route.requires_manual_review
        else QUEUE_LABEL_BY_CATEGORY[classification.category]
    )

    queues = await supabase_request(
        method="GET",
        table="desk_queues",
        system=True,
        params={
            "classification_label": f"eq.{label}",
            "is_active": "eq.true",
            "select": (
                "id,desk_id,name,classification_label,"
                "default_priority,requires_manual_review"
            ),
            "order": "sort_order.asc",
            "limit": "1",
        },
    )

    if not queues:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"No active desk queue exists for {label}",
        )

    return queues[0]


async def _find_desk(desk_id: str) -> dict:
    desks = await supabase_request(
        method="GET",
        table="desks",
        system=True,
        params={
            "id": f"eq.{desk_id}",
            "is_active": "eq.true",
            "select": "id,department_id,name,is_active",
            "limit": "1",
        },
    )

    if not desks:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The routed Accounts desk is not active",
        )

    return desks[0]


async def _find_available_officer(
    department_id: str,
) -> dict | None:
    officers = await supabase_request(
        method="GET",
        table="profiles",
        system=True,
        params={
            "role": "eq.department_staff",
            "department_id": f"eq.{department_id}",
            "is_active": "eq.true",
            "is_available": "eq.true",
            "select": "id,email,full_name",
            "order": "created_at.asc",
            "limit": "1",
        },
    )

    return officers[0] if officers else None


async def process_ticket_with_ai(
    *,
    ticket_id: str,
    subject: str,
    description: str,
) -> dict:
    classification = await classify_accounts_query(
        subject=subject,
        description=description,
    )

    route = determine_route(classification)

    queue = await _find_queue(classification, route)
    desk = await _find_desk(str(queue["desk_id"]))

    officer = None
    if not route.requires_manual_review:
        officer = await _find_available_officer(
            str(desk["department_id"]),
        )

    classification_status = (
        "needs_review"
        if route.requires_manual_review
        else "classified"
    )

    ticket_update = {
        "department_id": desk["department_id"],
        "desk_id": desk["id"],
        "queue_id": queue["id"],
        "assigned_to": officer["id"] if officer else None,
        "category": route.category_display_name,
        "priority": classification.priority.lower(),
        "classification_status": classification_status,
        "ai_category": classification.category,
        "ai_summary": classification.summary,
        "ai_confidence": classification.confidence_score,
    }

    updated_tickets = await supabase_request(
        method="PATCH",
        table="tickets",
        system=True,
        params={
            "id": f"eq.{ticket_id}",
            "select": "*",
        },
        json_data=ticket_update,
        prefer="return=representation",
    )

    if not updated_tickets:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Ticket classification could not be saved",
        )

    event_data = {
        "ticket_id": ticket_id,
        "actor_id": None,
        "event_type": "AI_CLASSIFIED_AND_ROUTED",
        "old_values": {
            "classification_status": "pending",
        },
        "new_values": {
            "category": route.category_display_name,
            "ai_category": classification.category,
            "priority": classification.priority.lower(),
            "confidence_score": classification.confidence_score,
            "desk_id": desk["id"],
            "desk_name": desk["name"],
            "queue_id": queue["id"],
            "queue_name": queue["name"],
            "assigned_to": officer["id"] if officer else None,
            "assigned_officer_name": (
                officer.get("full_name") if officer else None
            ),
            "assignment_method": route.assignment_method,
            "requires_manual_review": (
                route.requires_manual_review
            ),
        },
    }

    await supabase_request(
        method="POST",
        table="ticket_events",
        system=True,
        json_data=event_data,
        prefer="return=minimal",
    )

    return {
        "ticket": updated_tickets[0],
        "classification": classification.model_dump(),
        "routing": route.model_dump(),
        "queue": queue,
        "officer": officer,
    }

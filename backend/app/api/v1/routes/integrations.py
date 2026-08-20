import secrets
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, status

from app.core.config import settings
from app.schemas.email_intake import EmailIntakeRequest, EmailIntakeResponse
from app.services.routing.ticket_processor import process_ticket_with_ai
from app.services.supabase_rest import supabase_request


router = APIRouter(prefix="/integrations", tags=["Integrations"])


TICKET_COLUMNS = ",".join(
    [
        "id",
        "ticket_number",
        "created_by",
        "requester_name",
        "requester_email",
        "source",
        "subject",
        "description",
        "department_id",
        "desk_id",
        "queue_id",
        "assigned_to",
        "category",
        "priority",
        "status",
        "classification_status",
        "ai_category",
        "ai_summary",
        "ai_confidence",
        "external_message_id",
        "created_at",
        "updated_at",
        "resolved_at",
    ]
)


def _new_ticket_number() -> str:
    return f"ACT-{secrets.randbelow(9000) + 1000}"


def _verify_n8n_secret(provided_secret: str | None) -> None:
    if not provided_secret or not secrets.compare_digest(
        provided_secret,
        settings.n8n_webhook_secret,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid n8n integration secret",
        )


async def _find_existing_ticket(message_id: str) -> dict | None:
    rows = await supabase_request(
        method="GET",
        table="tickets",
        system=True,
        params={
            "external_message_id": f"eq.{message_id}",
            "select": TICKET_COLUMNS,
            "limit": "1",
        },
    )
    return rows[0] if rows else None


async def _mark_ai_failure(ticket_id: str, error: Exception) -> dict:
    rows = await supabase_request(
        method="PATCH",
        table="tickets",
        system=True,
        params={
            "id": f"eq.{ticket_id}",
            "select": TICKET_COLUMNS,
        },
        json_data={"classification_status": "failed"},
        prefer="return=representation",
    )

    try:
        await supabase_request(
            method="POST",
            table="ticket_events",
            system=True,
            json_data={
                "ticket_id": ticket_id,
                "actor_id": None,
                "event_type": "AI_PROCESSING_FAILED",
                "old_values": {"classification_status": "pending"},
                "new_values": {
                    "classification_status": "failed",
                    "source": "email",
                    "error_type": type(error).__name__,
                },
            },
            prefer="return=minimal",
        )
    except Exception:
        pass

    if rows:
        return rows[0]

    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="Email ticket was saved but could not be returned",
    )


@router.post(
    "/email/intake",
    response_model=EmailIntakeResponse,
    status_code=status.HTTP_201_CREATED,
)
async def intake_email(
    payload: EmailIntakeRequest,
    x_n8n_secret: Annotated[
        str | None,
        Header(alias="X-N8N-SECRET"),
    ] = None,
):
    _verify_n8n_secret(x_n8n_secret)

    existing = await _find_existing_ticket(payload.message_id)
    if existing:
        return EmailIntakeResponse(duplicate=True, ticket=existing)

    requester_name = (
        payload.sender_name.strip()
        if payload.sender_name and payload.sender_name.strip()
        else payload.sender_email.split("@", 1)[0]
    )

    base_data = {
        "created_by": None,
        "requester_name": requester_name,
        "requester_email": payload.sender_email.strip().lower(),
        "source": "email",
        "subject": payload.subject.strip(),
        "description": payload.body.strip(),
        "priority": "medium",
        "status": "pending",
        "classification_status": "pending",
        "external_message_id": payload.message_id,
    }

    created_ticket = None
    last_conflict = None

    for _ in range(5):
        try:
            rows = await supabase_request(
                method="POST",
                table="tickets",
                system=True,
                params={"select": TICKET_COLUMNS},
                json_data={
                    **base_data,
                    "ticket_number": _new_ticket_number(),
                },
                prefer="return=representation",
            )
        except HTTPException as error:
            if error.status_code != status.HTTP_409_CONFLICT:
                raise

            last_conflict = error
            existing = await _find_existing_ticket(payload.message_id)
            if existing:
                return EmailIntakeResponse(duplicate=True, ticket=existing)
            continue

        if rows:
            created_ticket = rows[0]
            break

    if not created_ticket:
        if last_conflict:
            raise last_conflict
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Email ticket could not be created",
        )

    await supabase_request(
        method="POST",
        table="ticket_events",
        system=True,
        json_data={
            "ticket_id": created_ticket["id"],
            "actor_id": None,
            "event_type": "EMAIL_INGESTED",
            "old_values": None,
            "new_values": {
                "source": "email",
                "external_message_id": payload.message_id,
                "thread_id": payload.thread_id,
                "sender_email": payload.sender_email,
                "status": "pending",
            },
        },
        prefer="return=minimal",
    )

    try:
        processed = await process_ticket_with_ai(
            ticket_id=str(created_ticket["id"]),
            subject=created_ticket["subject"],
            description=created_ticket["description"],
        )
        return EmailIntakeResponse(
            duplicate=False,
            ticket=processed["ticket"],
        )
    except Exception as error:
        failed_ticket = await _mark_ai_failure(
            str(created_ticket["id"]),
            error,
        )
        return EmailIntakeResponse(
            duplicate=False,
            ticket=failed_ticket,
        )
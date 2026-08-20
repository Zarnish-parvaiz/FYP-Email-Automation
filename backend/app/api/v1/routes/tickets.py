import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import RequireRoles, get_current_user
from app.schemas.auth import CurrentUser
from app.schemas.ticket import TicketCreate, TicketResponse
from app.services.routing.ticket_processor import process_ticket_with_ai
from app.services.supabase_rest import supabase_request


router = APIRouter(prefix="/tickets", tags=["Tickets"])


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
        "created_at",
        "updated_at",
        "resolved_at",
    ]
)


TICKET_VIEW_COLUMNS = ",".join(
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
        "department_name",
        "desk_id",
        "desk_name",
        "queue_id",
        "queue_name",
        "assigned_to",
        "assigned_officer_name",
        "category",
        "priority",
        "status",
        "classification_status",
        "ai_category",
        "ai_summary",
        "ai_confidence",
        "created_at",
        "updated_at",
        "resolved_at",
    ]
)


def _role_scope_params(current_user: CurrentUser) -> dict[str, str]:
    if current_user.role == "student":
        return {"created_by": f"eq.{current_user.id}"}

    if current_user.role == "instructor":
        return {"assigned_to": f"eq.{current_user.id}"}

    if current_user.role == "department_staff":
        if current_user.department_id:
            return {"department_id": f"eq.{current_user.department_id}"}
        return {"assigned_to": f"eq.{current_user.id}"}

    if current_user.role == "hod":
        if current_user.department_id:
            return {"department_id": f"eq.{current_user.department_id}"}
        return {"id": "eq.00000000-0000-0000-0000-000000000000"}

    return {}


def _ticket_is_authorized(ticket: dict, current_user: CurrentUser) -> bool:
    if current_user.role == "admin":
        return True

    if current_user.role == "student":
        return str(ticket.get("created_by")) == current_user.id

    if current_user.role == "instructor":
        return str(ticket.get("assigned_to")) == current_user.id

    if current_user.role == "department_staff":
        if current_user.department_id:
            return str(ticket.get("department_id")) == current_user.department_id
        return str(ticket.get("assigned_to")) == current_user.id

    if current_user.role == "hod":
        return bool(current_user.department_id) and (
            str(ticket.get("department_id")) == current_user.department_id
        )

    return False


def _new_ticket_number() -> str:
    return f"ACT-{secrets.randbelow(9000) + 1000}"


async def _mark_ai_failure(
    *,
    ticket_id: str,
    error: Exception,
) -> dict | None:
    failed_tickets = await supabase_request(
        method="PATCH",
        table="tickets",
        system=True,
        params={
            "id": f"eq.{ticket_id}",
            "select": TICKET_COLUMNS,
        },
        json_data={
            "classification_status": "failed",
        },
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
                "old_values": {
                    "classification_status": "pending",
                },
                "new_values": {
                    "classification_status": "failed",
                    "error_type": type(error).__name__,
                },
            },
            prefer="return=minimal",
        )
    except Exception:
        pass

    return failed_tickets[0] if failed_tickets else None


@router.post(
    "",
    response_model=TicketResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_ticket(
    ticket: TicketCreate,
    current_user: CurrentUser = Depends(RequireRoles("student")),
):
    if not current_user.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account does not contain an email address",
        )

    base_data = {
        "created_by": current_user.id,
        "requester_name": ticket.requester_name.strip(),
        "requester_email": current_user.email,
        "source": "web",
        "subject": ticket.subject.strip(),
        "description": ticket.description.strip(),
        "priority": "medium",
        "status": "pending",
        "classification_status": "pending",
    }

    last_error: HTTPException | None = None

    for _ in range(5):
        ticket_data = {
            **base_data,
            "ticket_number": _new_ticket_number(),
        }

        try:
            tickets = await supabase_request(
                method="POST",
                table="tickets",
                system=True,
                params={"select": TICKET_COLUMNS},
                json_data=ticket_data,
                prefer="return=representation",
            )
        except HTTPException as error:
            last_error = error

            if error.status_code != status.HTTP_409_CONFLICT:
                raise

            continue

        if not tickets:
            break

        created_ticket = tickets[0]

        try:
            processed = await process_ticket_with_ai(
                ticket_id=str(created_ticket["id"]),
                subject=created_ticket["subject"],
                description=created_ticket["description"],
            )

            return processed["ticket"]

        except Exception as error:
            failed_ticket = await _mark_ai_failure(
                ticket_id=str(created_ticket["id"]),
                error=error,
            )

            return failed_ticket or created_ticket

    if last_error:
        raise last_error

    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="The ticket was created but could not be returned",
    )


@router.get("", response_model=list[TicketResponse])
async def list_tickets(
    current_user: CurrentUser = Depends(get_current_user),
):
    params = {
        "select": TICKET_VIEW_COLUMNS,
        "order": "created_at.desc",
        **_role_scope_params(current_user),
    }

    return await supabase_request(
        method="GET",
        table="ticket_dashboard_view",
        system=True,
        params=params,
    )


@router.get("/{ticket_id}", response_model=TicketResponse)
async def get_ticket(
    ticket_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
):
    tickets = await supabase_request(
        method="GET",
        table="ticket_dashboard_view",
        system=True,
        params={
            "id": f"eq.{ticket_id}",
            "select": TICKET_VIEW_COLUMNS,
            "limit": "1",
        },
    )

    if not tickets or not _ticket_is_authorized(
        tickets[0],
        current_user,
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket not found or access is not permitted",
        )

    return tickets[0]
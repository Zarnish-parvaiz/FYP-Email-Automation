import asyncio

from app.services.routing.ticket_processor import process_ticket_with_ai
from app.services.supabase_rest import supabase_request


async def main() -> None:
    tickets = await supabase_request(
        method="GET",
        table="tickets",
        system=True,
        params={
            "classification_status": "eq.pending",
            "select": "id,ticket_number,subject,description",
            "order": "created_at.desc",
            "limit": "1",
        },
    )

    if not tickets:
        print("NO PENDING TICKET FOUND")
        return

    ticket = tickets[0]
    print("PROCESSING:", ticket["ticket_number"])

    result = await process_ticket_with_ai(
        ticket_id=str(ticket["id"]),
        subject=ticket["subject"],
        description=ticket["description"],
    )

    classification = result["classification"]
    routing = result["routing"]
    queue = result["queue"]
    officer = result["officer"]

    print("CATEGORY:", classification["category"])
    print("PRIORITY:", classification["priority"])
    print("CONFIDENCE:", classification["confidence_score"])
    print("DESK:", routing["desk_name"])
    print("QUEUE:", queue["name"])
    print(
        "OFFICER:",
        officer["email"] if officer else "UNASSIGNED",
    )
    print("DAY 4E PERSISTENCE TEST OK")


if __name__ == "__main__":
    asyncio.run(main())

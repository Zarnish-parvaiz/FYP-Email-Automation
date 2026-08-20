from pydantic import BaseModel, Field

from app.schemas.ticket import TicketResponse


class EmailIntakeRequest(BaseModel):
    message_id: str = Field(min_length=3, max_length=255)
    thread_id: str | None = Field(default=None, max_length=255)
    sender_email: str = Field(min_length=5, max_length=320)
    sender_name: str | None = Field(default=None, max_length=150)
    subject: str = Field(min_length=1, max_length=300)
    body: str = Field(min_length=1, max_length=20000)


class EmailIntakeResponse(BaseModel):
    duplicate: bool
    ticket: TicketResponse
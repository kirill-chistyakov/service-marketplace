import uuid

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Message


class MessageRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, sender_id: uuid.UUID, recipient_id: uuid.UUID, client_id: uuid.UUID, text: str) -> Message:
        """Saves the message once: a retry with the same client_id gets the saved one back."""
        await self._session.execute(
            insert(Message)
            .values(sender_id=sender_id, recipient_id=recipient_id, client_id=client_id, text=text)
            .on_conflict_do_nothing(index_elements=["sender_id", "client_id"])
        )
        message = await self._session.scalar(
            select(Message).where(Message.sender_id == sender_id, Message.client_id == client_id)
        )
        assert message is not None
        return message

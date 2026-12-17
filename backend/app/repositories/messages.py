import uuid

from sqlalchemy import and_, case, or_, select
from sqlalchemy.dialects.postgresql import distinct_on, insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Listing, Message, User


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

    async def between(self, me: uuid.UUID, other: uuid.UUID, before: int | None, limit: int) -> list[Message]:
        """Messages of one conversation, the newest first."""
        query = select(Message).where(
            or_(
                and_(Message.sender_id == me, Message.recipient_id == other),
                and_(Message.sender_id == other, Message.recipient_id == me),
            )
        )
        if before is not None:
            query = query.where(Message.id < before)
        return list(await self._session.scalars(query.order_by(Message.id.desc()).limit(limit)))

    async def last_of_each(self, me: uuid.UUID) -> list[tuple[Message, User, uuid.UUID | None]]:
        """The last message of each conversation, the newest first, with the other user and their listing."""
        other = case((Message.sender_id == me, Message.recipient_id), else_=Message.sender_id)
        last_ids = (
            select(Message.id)
            .ext(distinct_on(other))
            .where(or_(Message.sender_id == me, Message.recipient_id == me))
            .order_by(other, Message.id.desc())
        )
        rows = await self._session.execute(
            select(Message, User, Listing.id)
            .join(User, User.id == other)
            .outerjoin(
                Listing, and_(Listing.specialist_id == User.id, Listing.status == "active", User.blocked_at.is_(None))
            )
            .where(Message.id.in_(last_ids))
            .order_by(Message.id.desc())
        )
        return [(message, user, listing_id) for message, user, listing_id in rows]

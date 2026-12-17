import uuid

from sqlalchemy import exists, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Message, Recommendation, Review, User


class ReviewRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def wrote_to(self, author_id: uuid.UUID, specialist_id: uuid.UUID) -> bool:
        """FR-10: only a user who has sent a message to the specialist can review them."""
        return bool(
            await self._session.scalar(
                select(exists().where(Message.sender_id == author_id, Message.recipient_id == specialist_id))
            )
        )

    async def add(self, review: Review) -> None:
        self._session.add(review)
        await self._session.flush()

    async def of_listing(self, listing_id: uuid.UUID) -> list[tuple[Review, str]]:
        """The reviews with their authors' first names, the newest first."""
        rows = await self._session.execute(
            select(Review, User.first_name)
            .join(User, User.id == Review.author_id)
            .where(Review.listing_id == listing_id)
            .order_by(Review.created_at.desc(), Review.id)
        )
        return [(review, name) for review, name in rows]

    async def recommend(self, listing_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        """FR-11: one recommendation from a user. True if it is new."""
        added = await self._session.scalar(
            insert(Recommendation)
            .values(listing_id=listing_id, user_id=user_id)
            .on_conflict_do_nothing()
            .returning(Recommendation.user_id)
        )
        return added is not None

    async def recommended(self, listing_id: uuid.UUID, user_id: uuid.UUID) -> bool:
        return await self._session.get(Recommendation, (listing_id, user_id)) is not None

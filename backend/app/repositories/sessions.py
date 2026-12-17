import hashlib
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Session, User

LIFETIME = timedelta(days=30)  # NFR-10


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class SessionRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def start(self, user_id: uuid.UUID) -> str:
        """Saves a new session and returns the token for the cookie."""
        token = secrets.token_urlsafe(32)
        self._session.add(Session(id=_hash(token), user_id=user_id, expires_at=datetime.now(UTC) + LIFETIME))
        await self._session.flush()
        return token

    async def user(self, token: str) -> User | None:
        """The user of a session that has not ended, if the moderator has not blocked them."""
        return await self._session.scalar(
            select(User)
            .join(Session, Session.user_id == User.id)
            .where(Session.id == _hash(token), Session.expires_at > datetime.now(UTC), User.blocked_at.is_(None))
        )

    async def end(self, token: str) -> None:
        await self._session.execute(delete(Session).where(Session.id == _hash(token)))

    async def end_all(self, user_id: uuid.UUID) -> None:
        await self._session.execute(delete(Session).where(Session.user_id == user_id))

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import User


class PhoneTakenError(Exception):
    pass


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def add(self, user: User) -> User:
        self._session.add(user)
        try:
            await self._session.flush()
        except IntegrityError as error:
            await self._session.rollback()
            raise PhoneTakenError from error
        return user

    async def by_phone(self, phone: str) -> User | None:
        # PostgreSQL cannot hold a NUL character in text, so no user has one.
        if "\x00" in phone:
            return None
        return await self._session.scalar(select(User).where(User.phone == phone))

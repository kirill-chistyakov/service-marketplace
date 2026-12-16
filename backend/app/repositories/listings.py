import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Category, City, Listing, Service


class ListingExistsError(Exception):
    pass


class ListingRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def category(self, slug: str) -> Category | None:
        # PostgreSQL cannot hold a NUL character in text, so no slug has one.
        return None if "\x00" in slug else await self._session.get(Category, slug)

    async def city(self, slug: str) -> City | None:
        return None if "\x00" in slug else await self._session.get(City, slug)

    async def id_of(self, specialist_id: uuid.UUID) -> uuid.UUID | None:
        return await self._session.scalar(select(Listing.id).where(Listing.specialist_id == specialist_id))

    async def add(self, listing: Listing, services: list[Service]) -> None:
        self._session.add(listing)
        try:
            await self._session.flush()
        except IntegrityError as error:
            await self._session.rollback()
            raise ListingExistsError from error
        for service in services:
            service.listing_id = listing.id
        self._session.add_all(services)
        await self._session.flush()

import uuid
from dataclasses import dataclass

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Category, City, Listing, Service, User


class ListingExistsError(Exception):
    pass


@dataclass
class ListingView:
    listing: Listing
    specialist: User
    category: Category
    city: City
    services: list[Service]


@dataclass
class ListingCardView:
    listing: Listing
    specialist: User
    services: list[Service]


class ListingRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def add_recommendation(self, listing_id: uuid.UUID) -> None:
        """FR-13: the count goes up by one."""
        await self._session.execute(
            update(Listing)
            .where(Listing.id == listing_id)
            .values(recommendation_count=Listing.recommendation_count + 1)
        )

    async def block(self, listing_id: uuid.UUID) -> None:
        """FR-16: the listing stops showing. Nothing is deleted."""
        await self._session.execute(update(Listing).where(Listing.id == listing_id).values(status="blocked"))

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

    async def view(self, listing_id: uuid.UUID) -> ListingView | None:
        """The listing with all it shows, if its specialist is not blocked."""
        row = (
            await self._session.execute(
                select(Listing, User, Category, City)
                .join(User, User.id == Listing.specialist_id)
                .join(Category, Category.slug == Listing.category)
                .join(City, City.slug == Listing.city)
                .where(Listing.id == listing_id, User.blocked_at.is_(None))
            )
        ).one_or_none()
        if row is None:
            return None
        services = await self._session.scalars(
            select(Service).where(Service.listing_id == listing_id).order_by(Service.price_cents, Service.name)
        )
        return ListingView(*row, services=list(services))

    async def search(self, category: str, city: str, limit: int, offset: int) -> tuple[list[ListingCardView], int]:
        """One page of listings, the most recommended first, and how many there are in all."""
        if "\x00" in category + city:
            return [], 0
        where = (
            Listing.category == category,
            Listing.city == city,
            Listing.status == "active",
            User.blocked_at.is_(None),
        )
        found = select(Listing, User).join(User, User.id == Listing.specialist_id).where(*where)
        total = await self._session.scalar(select(func.count()).select_from(found.subquery())) or 0
        rows = (
            await self._session.execute(
                found.order_by(Listing.recommendation_count.desc(), Listing.id).limit(limit).offset(offset)
            )
        ).all()
        services = await self._session.scalars(
            select(Service)
            .where(Service.listing_id.in_([listing.id for listing, _ in rows]))
            .order_by(Service.price_cents, Service.name)
        )
        by_listing: dict[uuid.UUID, list[Service]] = {}
        for service in services:
            by_listing.setdefault(service.listing_id, []).append(service)
        return [ListingCardView(listing, user, by_listing.get(listing.id, [])) for listing, user in rows], total

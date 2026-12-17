import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Category, City, Listing, Report, User


@dataclass
class ReportedListingView:
    listing_id: uuid.UUID
    specialist_name: str
    category: Category
    city: City
    reports: int
    last_report_at: datetime


class ReportRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def add(self, report: Report) -> None:
        self._session.add(report)
        await self._session.flush()

    async def reported_listings(self) -> list[ReportedListingView]:
        """FR-14: listings with reports, without blocked specialists, the newest report first."""
        last_report_at = func.max(Report.created_at)
        rows = await self._session.execute(
            select(Listing.id, User.first_name, Category, City, func.count(Report.id), last_report_at)
            .join(Listing, Listing.id == Report.listing_id)
            .join(User, User.id == Listing.specialist_id)
            .join(Category, Category.slug == Listing.category)
            .join(City, City.slug == Listing.city)
            .where(User.blocked_at.is_(None))
            .group_by(Listing.id, User.first_name, Category.slug, City.slug)
            .order_by(last_report_at.desc(), Listing.id)
        )
        return [ReportedListingView(*row) for row in rows]

    async def of_listing(self, listing_id: uuid.UUID) -> list[tuple[Report, str]]:
        """FR-15: all reports on a listing with their authors' first names, the oldest first."""
        rows = await self._session.execute(
            select(Report, User.first_name)
            .join(User, User.id == Report.author_id)
            .where(Report.listing_id == listing_id)
            .order_by(Report.created_at, Report.id)
        )
        return [(report, name) for report, name in rows]

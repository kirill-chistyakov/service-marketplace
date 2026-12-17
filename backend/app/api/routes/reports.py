from fastapi import APIRouter

from app.api.deps import Moderator, SessionDep
from app.repositories.reports import ReportRepository
from app.schemas.api import Option, ReportedListing

router = APIRouter(prefix="/v1/reports", tags=["Reports"])


@router.get("", operation_id="listReportedListings", summary="Listings with reports, for the moderator (FR-14)")
async def list_reported_listings(_: Moderator, session: SessionDep) -> list[ReportedListing]:
    return [
        ReportedListing(
            id=row.listing_id,
            specialist_name=row.specialist_name,
            category=Option(slug=row.category.slug, name=row.category.name),
            city=Option(slug=row.city.slug, name=row.city.name),
            reports=row.reports,
            last_report_at=row.last_report_at,
        )
        for row in await ReportRepository(session).reported_listings()
    ]

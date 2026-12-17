import uuid
from typing import Annotated

from fastapi import APIRouter, Path, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, Moderator, OptionalUser, SessionDep
from app.core.problems import ProblemError, invalid_request
from app.models import Listing as ListingRow
from app.models import Report as ReportRow
from app.models import Review as ReviewRow
from app.models import Service as ServiceRow
from app.models import User
from app.repositories.listings import ListingExistsError, ListingRepository
from app.repositories.reports import ReportRepository
from app.repositories.reviews import ReviewRepository
from app.repositories.sessions import SessionRepository
from app.repositories.users import UserRepository
from app.schemas.api import (
    Listing,
    ListingCard,
    ListingPage,
    NewListing,
    NewText,
    Option,
    Report,
    Review,
    Service,
    Specialist,
)

router = APIRouter(prefix="/v1/listings", tags=["Listings"])


@router.get(
    "",
    operation_id="searchListings",
    summary="Search listings by category and city (FR-4, FR-5, FR-6)",
    tags=["Search"],
)
async def search_listings(
    category: str,
    city: str,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    offset: Annotated[int, Query(ge=0, le=10000)] = 0,
) -> ListingPage:
    # An unknown category or city finds nothing, so it is an empty page, not an error.
    cards, total = await ListingRepository(session).search(category, city, limit, offset)
    return ListingPage(
        items=[
            ListingCard(
                id=card.listing.id,
                specialist_name=card.specialist.first_name,
                recommendations=card.listing.recommendation_count,
                member_since=card.specialist.created_at,
                services=[Service(name=s.name, price_cents=s.price_cents) for s in card.services],
            )
            for card in cards
        ],
        total=total,
    )


@router.post(
    "",
    operation_id="createListing",
    summary="Create my listing (FR-3)",
    status_code=status.HTTP_201_CREATED,
    response_model_exclude_none=True,
)
async def create_listing(body: NewListing, user: CurrentUser, session: SessionDep) -> Listing:
    listings = ListingRepository(session)
    category = await listings.category(body.category)
    if category is None:
        raise invalid_request("category")
    city = await listings.city(body.city)
    if city is None:
        raise invalid_request("city")

    row = ListingRow(specialist_id=user.id, category=category.slug, city=city.slug)
    try:
        await listings.add(row, [ServiceRow(name=s.name, price_cents=s.price_cents) for s in body.services])
    except ListingExistsError:
        raise ProblemError(409, "listing_exists", "Listing exists", "You already have a listing.") from None
    await session.commit()
    return await _listing(session, row.id, user)


@router.get(
    "/{listingId}",
    operation_id="getListing",
    summary="Open a listing (FR-7)",
    response_model_exclude_none=True,
)
async def get_listing(
    listing_id: Annotated[str, Path(alias="listingId")], user: OptionalUser, session: SessionDep
) -> Listing:
    return await _listing(session, _listing_id(listing_id), user)


@router.post(
    "/{listingId}/reviews",
    operation_id="writeReview",
    summary="Write a review (FR-9, FR-10)",
    tags=["Reviews"],
    status_code=status.HTTP_201_CREATED,
)
async def write_review(
    listing_id: Annotated[str, Path(alias="listingId")], body: NewText, user: CurrentUser, session: SessionDep
) -> Review:
    text = _text(body)
    view = await ListingRepository(session).view(_listing_id(listing_id))
    if view is None:
        raise _not_found()
    reviews = ReviewRepository(session)
    if not await reviews.wrote_to(user.id, view.specialist.id):
        raise _no_messages(view.specialist.first_name)
    row = ReviewRow(listing_id=view.listing.id, author_id=user.id, text=text)
    await reviews.add(row)
    await session.commit()
    return Review(id=row.id, author_name=user.first_name, text=row.text, created_at=row.created_at)


@router.put(
    "/{listingId}/recommendation",
    operation_id="recommend",
    summary="Recommend the specialist (FR-11, FR-12, FR-13)",
    tags=["Reviews"],
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
async def recommend(
    listing_id: Annotated[str, Path(alias="listingId")], user: CurrentUser, session: SessionDep
) -> None:
    view = await ListingRepository(session).view(_listing_id(listing_id))
    if view is None:
        raise _not_found()
    reviews = ReviewRepository(session)
    if not await reviews.wrote_to(user.id, view.specialist.id):
        raise _no_messages(view.specialist.first_name)
    if await reviews.recommend(view.listing.id, user.id):
        await ListingRepository(session).add_recommendation(view.listing.id)
    await session.commit()


@router.post(
    "/{listingId}/reports",
    operation_id="sendReport",
    summary="Send a report to the moderator (FR-14)",
    tags=["Reports"],
    status_code=status.HTTP_201_CREATED,
    response_class=Response,
)
async def send_report(
    listing_id: Annotated[str, Path(alias="listingId")], body: NewText, user: CurrentUser, session: SessionDep
) -> None:
    text = _text(body)
    view = await ListingRepository(session).view(_listing_id(listing_id))
    if view is None:
        raise _not_found()
    await ReportRepository(session).add(ReportRow(listing_id=view.listing.id, author_id=user.id, text=text))
    await session.commit()


@router.get(
    "/{listingId}/reports",
    operation_id="listReports",
    summary="All reports on a listing, for the moderator (FR-15)",
    tags=["Reports"],
)
async def list_reports(
    listing_id: Annotated[str, Path(alias="listingId")], _: Moderator, session: SessionDep
) -> list[Report]:
    view = await ListingRepository(session).view(_listing_id(listing_id))
    if view is None:
        raise _not_found()
    return [
        Report(
            id=report.id, author_id=report.author_id, author_name=name, text=report.text, created_at=report.created_at
        )
        for report, name in await ReportRepository(session).of_listing(view.listing.id)
    ]


@router.post(
    "/{listingId}/block",
    operation_id="blockSpecialist",
    summary="Block the specialist of a listing, for the moderator (FR-16)",
    tags=["Reports"],
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
async def block_specialist(
    listing_id: Annotated[str, Path(alias="listingId")], _: Moderator, session: SessionDep
) -> None:
    view = await ListingRepository(session).view(_listing_id(listing_id))
    if view is None:
        raise _not_found()
    await UserRepository(session).block(view.specialist.id)
    await ListingRepository(session).block(view.listing.id)
    await SessionRepository(session).end_all(view.specialist.id)
    await session.commit()


def _text(body: NewText) -> str:
    # Only spaces says nothing, and PostgreSQL cannot keep a NUL character.
    text = body.text.strip()
    if not text or "\x00" in text:
        raise invalid_request("text")
    return text


def _no_messages(first_name: str) -> ProblemError:
    return ProblemError(403, "no_messages", "No messages", f"Write to {first_name} first.")


def _listing_id(listing_id: str) -> uuid.UUID:
    # A path that is not a UUID names no listing, so it is 404 like any other.
    try:
        return uuid.UUID(listing_id)
    except ValueError:
        raise _not_found() from None


def _not_found() -> ProblemError:
    return ProblemError(404, "not_found", "Not found", "This listing is not available.")


async def _listing(session: AsyncSession, listing_id: uuid.UUID, user: User | None) -> Listing:
    view = await ListingRepository(session).view(listing_id)
    if view is None:
        raise _not_found()
    reviews = ReviewRepository(session)
    rows = await reviews.of_listing(listing_id)
    return Listing(
        id=view.listing.id,
        specialist=Specialist(
            id=view.specialist.id,
            first_name=view.specialist.first_name,
            last_name=view.specialist.last_name,
            member_since=view.specialist.created_at,
            phone=view.specialist.phone,
        ),
        category=Option(slug=view.category.slug, name=view.category.name),
        city=Option(slug=view.city.slug, name=view.city.name),
        services=[Service(name=s.name, price_cents=s.price_cents) for s in view.services],
        recommendations=view.listing.recommendation_count,
        recommended_by_me=await reviews.recommended(listing_id, user.id) if user else None,
        reviews=[
            Review(id=review.id, author_name=name, text=review.text, created_at=review.created_at)
            for review, name in rows
        ],
    )

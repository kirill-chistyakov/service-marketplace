import uuid
from typing import Annotated

from fastapi import APIRouter, Path, Query, status

from app.api.deps import CurrentUser, SessionDep
from app.core.problems import ProblemError, invalid_request
from app.models import Listing as ListingRow
from app.models import Service as ServiceRow
from app.repositories.listings import ListingExistsError, ListingRepository
from app.schemas.api import Listing, ListingCard, ListingPage, NewListing, Option, Service, Specialist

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
                specialist_name=f"{card.specialist.first_name} {card.specialist.last_name}",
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
    return await _listing(listings, row.id)


@router.get(
    "/{listingId}",
    operation_id="getListing",
    summary="Open a listing (FR-7)",
    response_model_exclude_none=True,
)
async def get_listing(listing_id: Annotated[str, Path(alias="listingId")], session: SessionDep) -> Listing:
    # A path that is not a UUID names no listing, so it is 404 like any other.
    try:
        listing_uuid = uuid.UUID(listing_id)
    except ValueError:
        raise _not_found() from None
    return await _listing(ListingRepository(session), listing_uuid)


def _not_found() -> ProblemError:
    return ProblemError(404, "not_found", "Not found", "This listing is not available.")


async def _listing(listings: ListingRepository, listing_id: uuid.UUID) -> Listing:
    view = await listings.view(listing_id)
    if view is None:
        raise _not_found()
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
        reviews=[],
    )

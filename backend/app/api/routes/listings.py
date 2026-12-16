from fastapi import APIRouter, status

from app.api.deps import CurrentUser, SessionDep
from app.core.problems import ProblemError, invalid_request
from app.models import Listing as ListingRow
from app.models import Service as ServiceRow
from app.repositories.listings import ListingExistsError, ListingRepository
from app.schemas.api import Listing, NewListing, Option, Specialist

router = APIRouter(prefix="/v1/listings", tags=["Listings"])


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

    return Listing(
        id=row.id,
        specialist=Specialist(
            id=user.id,
            first_name=user.first_name,
            last_name=user.last_name,
            member_since=user.created_at,
            phone=user.phone,
        ),
        category=Option(slug=category.slug, name=category.name),
        city=Option(slug=city.slug, name=city.name),
        services=body.services,
        recommendations=row.recommendation_count,
        recommended_by_me=False,
        reviews=[],
    )

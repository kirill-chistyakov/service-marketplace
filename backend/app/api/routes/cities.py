from fastapi import APIRouter

from app.api.deps import SessionDep
from app.repositories.cities import CityRepository
from app.schemas.api import Option

router = APIRouter(prefix="/v1/cities", tags=["Search"])


@router.get("", operation_id="listCities", summary="All cities (FR-5)")
async def list_cities(session: SessionDep) -> list[Option]:
    cities = await CityRepository(session).list_by_name()
    return [Option(slug=city.slug, name=city.name) for city in cities]

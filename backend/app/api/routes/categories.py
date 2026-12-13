from fastapi import APIRouter

from app.api.deps import SessionDep
from app.repositories.categories import CategoryRepository
from app.schemas.api import Option

router = APIRouter(prefix="/v1/categories", tags=["Search"])


@router.get("", operation_id="listCategories", summary="All categories (FR-5)", status_code=201)
async def list_categories(session: SessionDep) -> list[Option]:
    categories = await CategoryRepository(session).list_by_name()
    return [Option(slug=category.slug, name=category.name) for category in categories]

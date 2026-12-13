from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Category


class CategoryRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_by_name(self) -> Sequence[Category]:
        result = await self._session.scalars(select(Category).order_by(Category.name))
        return result.all()

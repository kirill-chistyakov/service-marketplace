import random

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine


def new_phone() -> str:
    """A phone no other test uses: all tests share one database."""
    return f"+3161{random.randrange(10**7):07d}"


def sign_up_body(phone: str | None = None) -> dict[str, str]:
    return {"first_name": "Victoria", "last_name": "Smith", "phone": phone or new_phone(), "password": "secret-123"}


async def run_sql(database_url: str, sql: str, **params: object) -> object:
    engine = create_async_engine(database_url)
    async with engine.begin() as connection:
        result = await connection.execute(text(sql), params)
        value = result.scalar() if result.returns_rows else None
    await engine.dispose()
    return value

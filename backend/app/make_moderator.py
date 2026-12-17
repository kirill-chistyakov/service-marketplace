"""Makes a user the moderator: uv run python -m app.make_moderator +31612345678"""

import asyncio
import sys

from sqlalchemy import update

from app.core.config import get_settings
from app.core.db import create_engine, create_sessionmaker
from app.models import User


async def make_moderator(phone: str) -> bool:
    """True if a user with this phone exists."""
    engine = create_engine(get_settings().database_url)
    async with create_sessionmaker(engine)() as session:
        found = await session.scalar(
            update(User).where(User.phone == phone).values(role="moderator").returning(User.id)
        )
        await session.commit()
    await engine.dispose()
    return found is not None


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m app.make_moderator <phone>")
    if not asyncio.run(make_moderator(sys.argv[1])):
        sys.exit(f"No user with the phone {sys.argv[1]}.")
    print(f"{sys.argv[1]} is the moderator now.")


if __name__ == "__main__":
    main()

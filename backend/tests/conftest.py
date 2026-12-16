import os
from collections.abc import AsyncIterator, Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from asgi_lifespan import LifespanManager
from httpx import ASGITransport, AsyncClient
from testcontainers.community.postgres import PostgresContainer

from app.core.config import get_settings
from app.main import app


@pytest.fixture(scope="session")
def database_url() -> Iterator[str]:
    with PostgresContainer("postgres:18-alpine", driver="asyncpg") as postgres:
        url = postgres.get_connection_url()
        os.environ["DATABASE_URL"] = url
        get_settings.cache_clear()
        command.upgrade(Config(Path(__file__).parents[1] / "alembic.ini"), "head")
        yield url


async def make_client(monkeypatch: pytest.MonkeyPatch, database_url: str) -> AsyncIterator[AsyncClient]:
    monkeypatch.setenv("DATABASE_URL", database_url)
    get_settings.cache_clear()
    async with LifespanManager(app) as manager:
        async with AsyncClient(transport=ASGITransport(manager.app), base_url="https://test") as client:
            yield client
    get_settings.cache_clear()


@pytest.fixture
async def client(monkeypatch: pytest.MonkeyPatch, database_url: str) -> AsyncIterator[AsyncClient]:
    async for client in make_client(monkeypatch, database_url):
        yield client


@pytest.fixture
async def client_without_db(monkeypatch: pytest.MonkeyPatch) -> AsyncIterator[AsyncClient]:
    async for client in make_client(monkeypatch, "postgresql+asyncpg://postgres:postgres@127.0.0.1:1/none"):
        yield client

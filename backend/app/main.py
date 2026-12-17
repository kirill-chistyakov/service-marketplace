from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.routes import auth, categories, cities, health, listings, messages, reports
from app.core.config import get_settings
from app.core.db import create_engine, create_sessionmaker
from app.core.problems import add_problem_handlers


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    engine = create_engine(get_settings().database_url)
    app.state.sessionmaker = create_sessionmaker(engine)
    yield
    await engine.dispose()


app = FastAPI(title="Service Marketplace API", lifespan=lifespan)
app.include_router(health.router)
app.include_router(categories.router)
app.include_router(cities.router)
app.include_router(listings.router)
app.include_router(auth.router)
app.include_router(messages.router)
app.include_router(reports.router)
add_problem_handlers(app)

from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import APIKeyCookie
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.problems import ProblemError
from app.models import User
from app.repositories.sessions import SessionRepository

SESSION_COOKIE = "session"


async def get_session(request: Request) -> AsyncIterator[AsyncSession]:
    async with request.app.state.sessionmaker() as session:
        yield session


SessionDep = Annotated[AsyncSession, Depends(get_session)]

_session_cookie = APIKeyCookie(name=SESSION_COOKIE, auto_error=False)


SessionToken = Annotated[str | None, Depends(_session_cookie)]


async def get_optional_user(session: SessionDep, token: SessionToken) -> User | None:
    return await SessionRepository(session).user(token) if token else None


OptionalUser = Annotated[User | None, Depends(get_optional_user)]


async def get_current_user(user: OptionalUser) -> User:
    if user is None:
        raise ProblemError(401, "unauthorized", "Not signed in", "Sign in or sign up first.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


async def get_moderator(user: CurrentUser) -> User:
    if user.role != "moderator":
        raise ProblemError(403, "forbidden", "Forbidden", "Only the moderator can see this page.")
    return user


Moderator = Annotated[User, Depends(get_moderator)]

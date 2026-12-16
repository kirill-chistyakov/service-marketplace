from fastapi import APIRouter, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import SESSION_COOKIE, CurrentUser, SessionDep, SessionToken
from app.core.config import get_settings
from app.core.problems import ProblemError
from app.core.security import hash_password, verify_password
from app.models import User
from app.repositories.listings import ListingRepository
from app.repositories.sessions import LIFETIME, SessionRepository
from app.repositories.users import PhoneTakenError, UserRepository
from app.schemas.api import Me, Role, SignIn, SignUp

router = APIRouter(prefix="/v1", tags=["Accounts"])


async def to_me(user: User, session: AsyncSession) -> Me:
    return Me(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        role=Role(user.role),
        member_since=user.created_at,
        listing_id=await ListingRepository(session).id_of(user.id),
    )


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(LIFETIME.total_seconds()),
        httponly=True,
        secure=get_settings().cookie_secure,
        samesite="lax",
    )


@router.post(
    "/auth/sign-up",
    operation_id="signUp",
    summary="Sign up and sign in (FR-2)",
    status_code=status.HTTP_201_CREATED,
    response_model_exclude_none=True,
)
async def sign_up(body: SignUp, session: SessionDep, response: Response) -> Me:
    user = User(
        first_name=body.first_name,
        last_name=body.last_name,
        phone=body.phone,
        password_hash=await hash_password(body.password.get_secret_value()),
    )
    try:
        await UserRepository(session).add(user)
    except PhoneTakenError:
        raise ProblemError(409, "phone_taken", "Phone taken", "An account with this phone already exists.") from None
    token = await SessionRepository(session).start(user.id)
    await session.commit()
    set_session_cookie(response, token)
    return await to_me(user, session)


@router.post("/auth/sign-in", operation_id="signIn", summary="Sign in (FR-1)", response_model_exclude_none=True)
async def sign_in(body: SignIn, session: SessionDep, response: Response) -> Me:
    user = await UserRepository(session).by_phone(body.phone)
    if not await verify_password(user.password_hash if user else None, body.password.get_secret_value()):
        raise ProblemError(401, "wrong_credentials", "Wrong phone or password", "Wrong phone or password.")
    assert user is not None
    if user.blocked_at is not None:
        raise ProblemError(403, "blocked", "Blocked", "This account is blocked.")
    token = await SessionRepository(session).start(user.id)
    await session.commit()
    set_session_cookie(response, token)
    return await to_me(user, session)


@router.post(
    "/auth/sign-out", operation_id="signOut", summary="Sign out (NFR-10)", status_code=status.HTTP_204_NO_CONTENT
)
async def sign_out(_: CurrentUser, token: SessionToken, session: SessionDep, response: Response) -> None:
    assert token is not None
    await SessionRepository(session).end(token)
    await session.commit()
    response.delete_cookie(SESSION_COOKIE, httponly=True, secure=get_settings().cookie_secure, samesite="lax")


@router.get("/me", operation_id="getMe", summary="The signed in user", response_model_exclude_none=True)
async def get_me(user: CurrentUser, session: SessionDep) -> Me:
    return await to_me(user, session)

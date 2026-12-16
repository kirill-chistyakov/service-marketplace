from fastapi import APIRouter, Response, status

from app.api.deps import SESSION_COOKIE, CurrentUser, SessionDep
from app.core.config import get_settings
from app.core.problems import ProblemError
from app.core.security import hash_password
from app.models import User
from app.repositories.sessions import LIFETIME, SessionRepository
from app.repositories.users import PhoneTakenError, UserRepository
from app.schemas.api import Me, Role, SignUp

router = APIRouter(prefix="/v1", tags=["Accounts"])


def to_me(user: User) -> Me:
    return Me(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        role=Role(user.role),
        member_since=user.created_at,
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
    return to_me(user)


@router.get("/me", operation_id="getMe", summary="The signed in user", response_model_exclude_none=True)
async def get_me(user: CurrentUser) -> Me:
    return to_me(user)

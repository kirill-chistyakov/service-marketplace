from fastapi import APIRouter, status

from app.api.deps import SessionDep
from app.core.problems import ProblemError
from app.core.security import hash_password
from app.models import User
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


@router.post(
    "/auth/sign-up",
    operation_id="signUp",
    summary="Sign up and sign in (FR-2)",
    status_code=status.HTTP_201_CREATED,
    response_model_exclude_none=True,
)
async def sign_up(body: SignUp, session: SessionDep) -> Me:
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
    await session.commit()
    return to_me(user)

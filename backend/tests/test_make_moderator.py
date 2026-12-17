from httpx import AsyncClient

from app.make_moderator import make_moderator
from tests.helpers import new_phone, sign_up_body


async def test_make_moderator_gives_the_user_the_moderator_role(client: AsyncClient) -> None:
    phone = new_phone()
    await client.post("/v1/auth/sign-up", json=sign_up_body(phone))

    assert await make_moderator(phone) is True
    assert (await client.get("/v1/me")).json()["role"] == "moderator"


async def test_make_moderator_says_so_when_there_is_no_such_user(client: AsyncClient) -> None:
    assert await make_moderator(new_phone()) is False

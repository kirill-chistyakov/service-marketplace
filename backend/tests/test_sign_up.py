from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from tests.helpers import sign_up_body


async def test_sign_up_creates_the_account(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", json=sign_up_body())

    assert response.status_code == 201
    me = response.json()
    assert me["first_name"] == "Victoria"
    assert me["last_name"] == "Smith"
    assert me["role"] == "user"
    assert set(me) == {"id", "first_name", "last_name", "role", "member_since"}


async def test_sign_up_stores_an_argon2id_hash_not_the_password(client: AsyncClient, database_url: str) -> None:
    body = sign_up_body()
    await client.post("/v1/auth/sign-up", json=body)

    engine = create_async_engine(database_url)
    async with engine.connect() as connection:
        stored = await connection.scalar(text("SELECT password_hash FROM users WHERE phone = :p"), {"p": body["phone"]})
    await engine.dispose()
    assert stored.startswith("$argon2id$")
    assert body["password"] not in stored


async def test_sign_up_answers_409_when_the_phone_is_taken(client: AsyncClient) -> None:
    body = sign_up_body()
    await client.post("/v1/auth/sign-up", json=body)

    response = await client.post("/v1/auth/sign-up", json=body)

    assert response.status_code == 409
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["code"] == "phone_taken"


async def test_sign_up_answers_422_with_the_wrong_field(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", json=sign_up_body(phone="+31 6 1234 5678"))

    assert response.status_code == 422
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json() == {
        "type": "about:blank",
        "title": "A field is missing or wrong",
        "status": 422,
        "code": "invalid_request",
        "detail": "phone",
    }


async def test_sign_up_answers_422_for_a_short_password(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", json={**sign_up_body(), "password": "short"})

    assert response.status_code == 422
    assert response.json()["detail"] == "password"


async def test_sign_up_answers_422_for_a_nul_character(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", json={**sign_up_body(), "first_name": "Vic\u0000"})

    assert response.status_code == 422
    assert response.json()["detail"] == "first_name"


async def test_sign_up_answers_422_when_the_body_is_not_json(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", content=b"{", headers={"content-type": "application/json"})

    assert response.status_code == 422
    assert response.json()["code"] == "invalid_request"


async def test_sign_up_answers_422_when_the_body_cannot_be_parsed(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", content=b"\x00\x00", headers={"content-type": "application/json"})

    assert response.status_code == 422
    assert response.json()["detail"] == "body"

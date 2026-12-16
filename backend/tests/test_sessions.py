import hashlib

from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from tests.helpers import sign_up_body


async def run_sql(database_url: str, sql: str, **params: object) -> object:
    engine = create_async_engine(database_url)
    async with engine.begin() as connection:
        result = await connection.execute(text(sql), params)
        value = result.scalar() if result.returns_rows else None
    await engine.dispose()
    return value


async def test_sign_up_sets_the_session_cookie(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-up", json=sign_up_body())

    cookie = response.headers["set-cookie"]
    assert cookie.startswith("session=")
    for part in ("HttpOnly", "Secure", "SameSite=lax", "Max-Age=2592000", "Path=/"):
        assert part in cookie


async def test_me_answers_the_signed_up_user(client: AsyncClient) -> None:
    signed_up = (await client.post("/v1/auth/sign-up", json=sign_up_body())).json()

    response = await client.get("/v1/me")

    assert response.status_code == 200
    assert response.json() == signed_up


async def test_me_answers_401_without_a_session(client: AsyncClient) -> None:
    response = await client.get("/v1/me")

    assert response.status_code == 401
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["code"] == "unauthorized"


async def test_me_answers_401_for_an_unknown_session(client: AsyncClient) -> None:
    client.cookies.set("session", "not-a-real-session", domain="test")

    response = await client.get("/v1/me")

    assert response.status_code == 401


async def test_the_database_keeps_a_hash_not_the_cookie(client: AsyncClient, database_url: str) -> None:
    await client.post("/v1/auth/sign-up", json=sign_up_body())
    token = client.cookies["session"]

    stored = await run_sql(database_url, "SELECT count(*) FROM sessions WHERE id = :id", id=token)
    hashed = await run_sql(
        database_url, "SELECT count(*) FROM sessions WHERE id = :id", id=hashlib.sha256(token.encode()).hexdigest()
    )
    assert (stored, hashed) == (0, 1)


async def test_me_answers_401_after_the_session_ends(client: AsyncClient, database_url: str) -> None:
    await client.post("/v1/auth/sign-up", json=sign_up_body())
    session_id = hashlib.sha256(client.cookies["session"].encode()).hexdigest()
    await run_sql(
        database_url, "UPDATE sessions SET expires_at = now() - interval '1 second' WHERE id = :id", id=session_id
    )

    response = await client.get("/v1/me")

    assert response.status_code == 401


async def test_me_answers_401_for_a_blocked_user(client: AsyncClient, database_url: str) -> None:
    body = sign_up_body()
    await client.post("/v1/auth/sign-up", json=body)
    await run_sql(database_url, "UPDATE users SET blocked_at = now() WHERE phone = :phone", phone=body["phone"])

    response = await client.get("/v1/me")

    assert response.status_code == 401

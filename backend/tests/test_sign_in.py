from httpx import AsyncClient

from tests.helpers import run_sql, sign_up_body


async def sign_up_and_sign_out(client: AsyncClient) -> dict[str, str]:
    body = sign_up_body()
    await client.post("/v1/auth/sign-up", json=body)
    client.cookies.clear()
    return body


async def test_sign_in_sets_the_session_cookie(client: AsyncClient) -> None:
    body = await sign_up_and_sign_out(client)

    response = await client.post("/v1/auth/sign-in", json={"phone": body["phone"], "password": body["password"]})

    assert response.status_code == 200
    assert response.json()["first_name"] == "Victoria"
    assert "HttpOnly" in response.headers["set-cookie"]
    assert (await client.get("/v1/me")).status_code == 200


async def test_sign_in_answers_401_for_a_wrong_password(client: AsyncClient) -> None:
    body = await sign_up_and_sign_out(client)

    response = await client.post("/v1/auth/sign-in", json={"phone": body["phone"], "password": "wrong-pass"})

    assert response.status_code == 401
    assert response.json()["code"] == "wrong_credentials"
    assert "set-cookie" not in response.headers


async def test_sign_in_answers_401_for_an_unknown_phone(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-in", json={"phone": "+31600000000", "password": "secret-123"})

    assert response.status_code == 401
    assert response.json()["code"] == "wrong_credentials"


async def test_sign_in_answers_403_for_a_blocked_user(client: AsyncClient, database_url: str) -> None:
    body = await sign_up_and_sign_out(client)
    await run_sql(database_url, "UPDATE users SET blocked_at = now() WHERE phone = :phone", phone=body["phone"])

    response = await client.post("/v1/auth/sign-in", json={"phone": body["phone"], "password": body["password"]})

    assert response.status_code == 403
    assert response.json()["code"] == "blocked"


async def test_sign_in_answers_422_without_a_password(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-in", json={"phone": "+31600000000"})

    assert response.status_code == 422
    assert response.json()["detail"] == "password"


async def test_sign_out_ends_the_session(client: AsyncClient) -> None:
    await client.post("/v1/auth/sign-up", json=sign_up_body())
    token = client.cookies["session"]

    response = await client.post("/v1/auth/sign-out")

    assert response.status_code == 204
    assert 'session=""' in response.headers["set-cookie"]
    client.cookies.set("session", token, domain="test")
    assert (await client.get("/v1/me")).status_code == 401


async def test_sign_out_answers_401_without_a_session(client: AsyncClient) -> None:
    response = await client.post("/v1/auth/sign-out")

    assert response.status_code == 401

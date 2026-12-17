from uuid import uuid4

from httpx import AsyncClient

from tests.helpers import run_sql, sign_up_body


async def sign_up(client: AsyncClient) -> str:
    return str((await client.post("/v1/auth/sign-up", json=sign_up_body())).json()["id"])


async def add_messages(database_url: str, sender: str, recipient: str, count: int) -> None:
    for n in range(count):
        await run_sql(
            database_url,
            "INSERT INTO messages (client_id, sender_id, recipient_id, text) VALUES (:c, :s, :r, :t)",
            c=str(uuid4()),
            s=sender,
            r=recipient,
            t=f"{sender[:4]} {n}",
        )


async def test_messages_of_one_conversation_come_newest_first(client: AsyncClient, database_url: str) -> None:
    billy = await sign_up(client)
    tom = await sign_up(client)
    victoria = await sign_up(client)
    await add_messages(database_url, victoria, billy, 1)
    await add_messages(database_url, billy, victoria, 1)
    await add_messages(database_url, tom, victoria, 1)

    response = await client.get(f"/v1/conversations/{billy}/messages")

    assert response.status_code == 200
    messages = response.json()
    assert [m["text"] for m in messages] == [f"{billy[:4]} 0", f"{victoria[:4]} 0"]
    assert messages[0]["id"] > messages[1]["id"]


async def test_before_and_limit_page_back_through_the_history(client: AsyncClient, database_url: str) -> None:
    billy = await sign_up(client)
    victoria = await sign_up(client)
    await add_messages(database_url, billy, victoria, 5)

    first = (await client.get(f"/v1/conversations/{billy}/messages", params={"limit": 2})).json()
    older = (
        await client.get(f"/v1/conversations/{billy}/messages", params={"limit": 2, "before": first[-1]["id"]})
    ).json()

    assert [m["text"] for m in first + older] == [f"{billy[:4]} {n}" for n in (4, 3, 2, 1)]


async def test_messages_answer_401_for_a_guest(client: AsyncClient) -> None:
    response = await client.get(f"/v1/conversations/{uuid4()}/messages")

    assert response.status_code == 401


async def test_conversations_come_with_the_last_message_the_newest_first(
    client: AsyncClient, database_url: str
) -> None:
    billy = await sign_up(client)
    tom = await sign_up(client)
    await client.post(
        "/v1/listings",
        json={"category": "plumbing", "city": "amsterdam", "services": [{"name": "Fix a tap", "price_cents": 5000}]},
    )
    tom_listing = (await client.get("/v1/me")).json()["listing_id"]
    victoria = await sign_up(client)
    await add_messages(database_url, victoria, tom, 2)
    await add_messages(database_url, billy, victoria, 1)
    await add_messages(database_url, tom, billy, 1)

    response = await client.get("/v1/conversations")

    assert response.status_code == 200
    conversations = response.json()
    assert [c["user_id"] for c in conversations] == [billy, tom]
    assert conversations[0]["user_name"] == "Victoria Smith"
    assert conversations[0]["last_message"]["text"] == f"{billy[:4]} 0"
    assert "listing_id" not in conversations[0]
    assert conversations[1]["last_message"]["text"] == f"{victoria[:4]} 1"
    assert conversations[1]["listing_id"] == tom_listing


async def test_conversations_answer_401_for_a_guest(client: AsyncClient) -> None:
    response = await client.get("/v1/conversations")

    assert response.status_code == 401

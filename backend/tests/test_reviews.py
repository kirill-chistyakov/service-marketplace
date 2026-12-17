from typing import Any
from uuid import uuid4

from httpx import AsyncClient

from tests.helpers import run_sql, sign_up_body

NEW_LISTING = {"category": "plumbing", "city": "amsterdam", "services": [{"name": "Fix a tap", "price_cents": 5000}]}


async def sign_up(client: AsyncClient, first_name: str) -> str:
    response = await client.post("/v1/auth/sign-up", json={**sign_up_body(), "first_name": first_name})
    return str(response.json()["id"])


async def billy_listing(client: AsyncClient) -> tuple[str, str]:
    billy = await sign_up(client, "Billy")
    listing = (await client.post("/v1/listings", json=NEW_LISTING)).json()
    return billy, str(listing["id"])


async def write_to(database_url: str, sender: str, recipient: str) -> None:
    await run_sql(
        database_url,
        "INSERT INTO messages (client_id, sender_id, recipient_id, text) VALUES (:c, :s, :r, 'Hi')",
        c=str(uuid4()),
        s=sender,
        r=recipient,
    )


async def test_a_review_shows_on_the_listing_with_the_newest_first(client: AsyncClient, database_url: str) -> None:
    billy, listing = await billy_listing(client)
    victoria = await sign_up(client, "Victoria")
    await write_to(database_url, victoria, billy)

    first = await client.post(f"/v1/listings/{listing}/reviews", json={"text": "  Came in one hour.  "})
    second = await client.post(f"/v1/listings/{listing}/reviews", json={"text": "Fixed the tap."})

    assert first.status_code == 201
    review: dict[str, Any] = first.json()
    assert review["author_name"] == "Victoria"
    assert review["text"] == "Came in one hour."
    reviews = (await client.get(f"/v1/listings/{listing}")).json()["reviews"]
    assert [r["text"] for r in reviews] == ["Fixed the tap.", "Came in one hour."]
    assert reviews[1] == review
    assert second.json()["id"] == reviews[0]["id"]


async def test_a_user_who_never_wrote_to_the_specialist_cannot_review(client: AsyncClient, database_url: str) -> None:
    billy, listing = await billy_listing(client)
    victoria = await sign_up(client, "Victoria")
    # A message from Billy to Victoria does not count: she must write to him.
    await write_to(database_url, billy, victoria)

    response = await client.post(f"/v1/listings/{listing}/reviews", json={"text": "Great."})

    assert response.status_code == 403
    assert response.json()["code"] == "no_messages"
    assert response.json()["detail"] == "Write to Billy first."


async def test_the_owner_cannot_review_their_own_listing(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)

    response = await client.post(f"/v1/listings/{listing}/reviews", json={"text": "I am the best."})

    assert response.status_code == 403


async def test_an_empty_review_answers_422_with_the_field(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)
    await sign_up(client, "Victoria")

    for text in ["", "   ", "a\x00b", "a" * 2001]:
        response = await client.post(f"/v1/listings/{listing}/reviews", json={"text": text})
        assert response.status_code == 422, text
        assert response.json()["detail"] == "text"


async def test_a_review_of_a_missing_listing_answers_404(client: AsyncClient) -> None:
    await sign_up(client, "Victoria")

    for listing in [str(uuid4()), "not-a-uuid"]:
        response = await client.post(f"/v1/listings/{listing}/reviews", json={"text": "Great."})
        assert response.status_code == 404


async def test_a_guest_cannot_review(client: AsyncClient) -> None:
    response = await client.post(f"/v1/listings/{uuid4()}/reviews", json={"text": "Great."})

    assert response.status_code == 401

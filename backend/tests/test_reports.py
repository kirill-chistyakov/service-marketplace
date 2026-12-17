from uuid import uuid4

from httpx import AsyncClient

from tests.helpers import run_sql
from tests.test_reviews import billy_listing, sign_up


async def test_a_report_goes_to_the_moderator(client: AsyncClient, database_url: str) -> None:
    _, listing = await billy_listing(client)
    victoria = await sign_up(client, "Victoria")

    response = await client.post(f"/v1/listings/{listing}/reports", json={"text": "  Asked to pay first.  "})

    assert response.status_code == 201
    assert response.content == b""
    saved = await run_sql(
        database_url, "SELECT text FROM reports WHERE listing_id = :l AND author_id = :a", l=listing, a=victoria
    )
    assert saved == "Asked to pay first."


async def test_an_empty_report_answers_422_with_the_field(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)
    await sign_up(client, "Victoria")

    for text in ["", "   ", "a\x00b", "a" * 2001]:
        response = await client.post(f"/v1/listings/{listing}/reports", json={"text": text})
        assert response.status_code == 422, text
        assert response.json()["detail"] == "text"


async def test_a_report_on_a_missing_listing_answers_404(client: AsyncClient) -> None:
    await sign_up(client, "Victoria")

    for listing in [str(uuid4()), "not-a-uuid"]:
        response = await client.post(f"/v1/listings/{listing}/reports", json={"text": "Fraud."})
        assert response.status_code == 404


async def test_a_guest_cannot_report(client: AsyncClient) -> None:
    response = await client.post(f"/v1/listings/{uuid4()}/reports", json={"text": "Fraud."})

    assert response.status_code == 401

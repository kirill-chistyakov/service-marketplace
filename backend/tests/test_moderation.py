from uuid import uuid4

from httpx import AsyncClient

from app.make_moderator import make_moderator
from tests.helpers import new_phone, sign_up_body
from tests.test_reviews import billy_listing, sign_up


async def report(client: AsyncClient, listing: str, author: str, text: str) -> None:
    await sign_up(client, author)
    await client.post(f"/v1/listings/{listing}/reports", json={"text": text})


async def sign_up_moderator(client: AsyncClient) -> None:
    phone = new_phone()
    await client.post("/v1/auth/sign-up", json={**sign_up_body(phone), "first_name": "Mia"})
    await make_moderator(phone)


async def test_the_moderator_sees_the_listing_with_the_newest_report_first(client: AsyncClient) -> None:
    _, first = await billy_listing(client)
    _, second = await billy_listing(client)
    await report(client, first, "Nina", "Asked to pay first.")
    await report(client, second, "Eva", "Took the money.")
    await report(client, first, "Ben", "Never came.")
    await sign_up_moderator(client)

    response = await client.get("/v1/reports")

    assert response.status_code == 200
    mine = [row for row in response.json() if row["id"] in (first, second)]
    assert [row["id"] for row in mine] == [first, second]
    assert mine[0]["specialist_name"] == "Billy"
    assert mine[0]["category"]["name"] == "Plumbing"
    assert mine[0]["city"]["name"] == "Amsterdam"
    assert [row["reports"] for row in mine] == [2, 1]


async def test_the_moderator_sees_all_reports_on_a_listing_the_oldest_first(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)
    await report(client, listing, "Nina", "Asked to pay first.")
    await report(client, listing, "Ben", "Never came.")
    await sign_up_moderator(client)

    response = await client.get(f"/v1/listings/{listing}/reports")

    assert response.status_code == 200
    assert [(r["author_name"], r["text"]) for r in response.json()] == [
        ("Nina", "Asked to pay first."),
        ("Ben", "Never came."),
    ]


async def test_only_the_moderator_sees_reports(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)

    for path in ["/v1/reports", f"/v1/listings/{listing}/reports"]:
        response = await client.get(path)
        assert response.status_code == 403
        assert response.json()["detail"] == "Only the moderator can see this page."
    client.cookies.clear()
    assert (await client.get("/v1/reports")).status_code == 401


async def test_reports_on_a_missing_listing_answer_404(client: AsyncClient) -> None:
    await sign_up_moderator(client)

    for listing in [str(uuid4()), "not-a-uuid"]:
        assert (await client.get(f"/v1/listings/{listing}/reports")).status_code == 404

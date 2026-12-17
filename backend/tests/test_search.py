from typing import Any

import pytest
from httpx import AsyncClient

from tests.helpers import run_sql, sign_up_body
from tests.test_listings import NEW_LISTING


@pytest.fixture(autouse=True)
async def no_listings(database_url: str) -> None:
    """Tests share one database, so each search test starts without listings."""
    await run_sql(database_url, "TRUNCATE recommendations, reports, reviews, services, listings")


async def add_listing(client: AsyncClient, **listing: Any) -> dict[str, Any]:
    """Signs up a new specialist with a listing, then signs out."""
    me = (await client.post("/v1/auth/sign-up", json={**sign_up_body(), "first_name": "William"})).json()
    created = (await client.post("/v1/listings", json={**NEW_LISTING, **listing})).json()
    client.cookies.clear()
    return {"id": created["id"], "specialist_id": me["id"]}


async def search(client: AsyncClient, **params: Any) -> Any:
    response = await client.get("/v1/listings", params={"category": "plumbing", "city": "amsterdam", **params})
    assert response.status_code == 200
    return response.json()


async def test_search_answers_cards_of_the_category_and_city(client: AsyncClient) -> None:
    listing = await add_listing(client)
    await add_listing(client, city="utrecht")
    await add_listing(client, category="cleaning")

    page = await search(client)

    assert page["total"] == 1
    [card] = page["items"]
    assert card["id"] == listing["id"]
    assert card["specialist_name"] == "William Smith"
    assert card["recommendations"] == 0
    assert card["services"] == NEW_LISTING["services"]
    assert "member_since" in card


async def test_search_shows_the_most_recommended_first(client: AsyncClient, database_url: str) -> None:
    less = await add_listing(client)
    more = await add_listing(client)
    await run_sql(database_url, "UPDATE listings SET recommendation_count = 5 WHERE id = :id", id=more["id"])

    page = await search(client)

    assert [card["id"] for card in page["items"]] == [more["id"], less["id"]]


async def test_search_answers_one_page_and_the_total(client: AsyncClient) -> None:
    ids = [(await add_listing(client))["id"] for _ in range(3)]

    first = await search(client, limit=2)
    rest = await search(client, limit=2, offset=2)

    assert first["total"] == rest["total"] == 3
    assert len(first["items"]) == 2
    assert sorted(card["id"] for card in first["items"] + rest["items"]) == sorted(ids)


async def test_search_hides_listings_of_blocked_specialists(client: AsyncClient, database_url: str) -> None:
    listing = await add_listing(client)
    await run_sql(database_url, "UPDATE users SET blocked_at = now() WHERE id = :id", id=listing["specialist_id"])

    assert await search(client) == {"items": [], "total": 0}


async def test_search_finds_nothing_for_an_unknown_category(client: AsyncClient) -> None:
    await add_listing(client)

    assert await search(client, category="no-such") == {"items": [], "total": 0}


async def test_search_answers_422_for_a_missing_city_or_a_wrong_limit(client: AsyncClient) -> None:
    cases: list[tuple[dict[str, str | int], str]] = [
        ({"category": "plumbing"}, "city"),
        ({"category": "x", "city": "y", "limit": 51}, "limit"),
    ]
    for params, field in cases:
        response = await client.get("/v1/listings", params=params)

        assert response.status_code == 422
        assert response.json()["detail"] == field

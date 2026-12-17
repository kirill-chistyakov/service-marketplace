from typing import Any

from httpx import AsyncClient

from tests.helpers import run_sql, sign_up_body

NEW_LISTING: dict[str, Any] = {
    "category": "plumbing",
    "city": "amsterdam",
    "services": [{"name": "Drain cleaning", "price_cents": 11000}, {"name": "Leak repair", "price_cents": 15000}],
}


async def sign_up(client: AsyncClient) -> dict[str, Any]:
    response = await client.post("/v1/auth/sign-up", json={**sign_up_body(), "first_name": "William"})
    return dict(response.json())


async def test_create_listing_answers_the_full_listing(client: AsyncClient) -> None:
    me = await sign_up(client)

    response = await client.post("/v1/listings", json=NEW_LISTING)

    assert response.status_code == 201
    listing = response.json()
    assert listing["specialist"]["id"] == me["id"]
    assert listing["specialist"]["first_name"] == "William"
    assert listing["category"] == {"slug": "plumbing", "name": "Plumbing"}
    assert listing["city"] == {"slug": "amsterdam", "name": "Amsterdam"}
    assert listing["services"] == NEW_LISTING["services"]
    assert listing["recommendations"] == 0
    assert listing["reviews"] == []


async def test_me_has_the_listing_id(client: AsyncClient) -> None:
    await sign_up(client)
    listing = (await client.post("/v1/listings", json=NEW_LISTING)).json()

    me = (await client.get("/v1/me")).json()

    assert me["listing_id"] == listing["id"]


async def test_create_listing_answers_409_for_a_second_listing(client: AsyncClient) -> None:
    await sign_up(client)
    await client.post("/v1/listings", json=NEW_LISTING)

    response = await client.post("/v1/listings", json=NEW_LISTING)

    assert response.status_code == 409
    assert response.json()["code"] == "listing_exists"


async def test_create_listing_answers_401_for_a_guest(client: AsyncClient) -> None:
    response = await client.post("/v1/listings", json=NEW_LISTING)

    assert response.status_code == 401


async def test_create_listing_answers_422_without_services(client: AsyncClient) -> None:
    await sign_up(client)

    response = await client.post("/v1/listings", json={**NEW_LISTING, "services": []})

    assert response.status_code == 422
    assert response.json()["detail"] == "services"


async def test_create_listing_answers_422_for_an_unknown_category(client: AsyncClient) -> None:
    await sign_up(client)

    response = await client.post("/v1/listings", json={**NEW_LISTING, "category": "cooking"})

    assert response.status_code == 422
    assert response.json()["detail"] == "category"


async def test_create_listing_answers_422_for_an_unknown_city(client: AsyncClient) -> None:
    await sign_up(client)

    response = await client.post("/v1/listings", json={**NEW_LISTING, "city": "paris\u0000"})

    assert response.status_code == 422
    assert response.json()["detail"] == "city"


async def test_create_listing_answers_422_for_a_wrong_price(client: AsyncClient) -> None:
    await sign_up(client)

    response = await client.post("/v1/listings", json={**NEW_LISTING, "services": [{"name": "Fix", "price_cents": -1}]})

    assert response.status_code == 422
    assert response.json()["detail"] == "price_cents"


async def test_get_listing_answers_the_listing_to_a_guest(client: AsyncClient) -> None:
    me = await sign_up(client)
    created = (await client.post("/v1/listings", json=NEW_LISTING)).json()
    client.cookies.clear()

    response = await client.get(f"/v1/listings/{created['id']}")

    assert response.status_code == 200
    listing = response.json()
    # Only a signed-in user gets recommended_by_me.
    assert created.pop("recommended_by_me") is False
    assert listing == created
    assert listing["specialist"]["member_since"] == me["member_since"]


async def test_get_listing_shows_the_cheapest_service_first(client: AsyncClient) -> None:
    await sign_up(client)
    services = [{"name": "Boiler repair", "price_cents": 30000}, {"name": "Tap fix", "price_cents": 5000}]
    created = (await client.post("/v1/listings", json={**NEW_LISTING, "services": services})).json()

    listing = (await client.get(f"/v1/listings/{created['id']}")).json()

    assert [s["name"] for s in listing["services"]] == ["Tap fix", "Boiler repair"]


async def test_get_listing_answers_404_when_the_specialist_is_blocked(client: AsyncClient, database_url: str) -> None:
    me = await sign_up(client)
    created = (await client.post("/v1/listings", json=NEW_LISTING)).json()
    await run_sql(database_url, "UPDATE users SET blocked_at = now() WHERE id = :id", id=me["id"])

    response = await client.get(f"/v1/listings/{created['id']}")

    assert response.status_code == 404
    assert response.json()["code"] == "not_found"


async def test_get_listing_answers_404_for_an_unknown_or_wrong_id(client: AsyncClient) -> None:
    for listing_id in ["0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30", "not-a-uuid"]:
        response = await client.get(f"/v1/listings/{listing_id}")

        assert response.status_code == 404
        assert response.json()["code"] == "not_found"

from typing import Any

from httpx import AsyncClient

from tests.helpers import sign_up_body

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
    assert listing["recommended_by_me"] is False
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

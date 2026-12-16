from httpx import AsyncClient


async def test_list_cities_returns_seed_sorted_by_name(client: AsyncClient) -> None:
    response = await client.get("/v1/cities")

    assert response.status_code == 200
    assert [city["name"] for city in response.json()] == ["Amsterdam", "Eindhoven", "Rotterdam", "The Hague", "Utrecht"]
    assert response.json()[0] == {"slug": "amsterdam", "name": "Amsterdam"}

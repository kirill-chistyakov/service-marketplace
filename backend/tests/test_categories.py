from httpx import AsyncClient


async def test_list_categories_returns_seed_sorted_by_name(client: AsyncClient) -> None:
    response = await client.get("/v1/categories")

    assert response.status_code == 200
    assert [category["name"] for category in response.json()] == [
        "Cleaning",
        "Electrical",
        "Gardening",
        "Moving",
        "Painting",
        "Plumbing",
    ]
    assert response.json()[0] == {"slug": "cleaning", "name": "Cleaning"}

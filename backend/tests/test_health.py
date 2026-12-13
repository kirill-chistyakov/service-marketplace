from httpx import AsyncClient


async def test_livez_answers_without_database(client_without_db: AsyncClient) -> None:
    response = await client_without_db.get("/livez")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_readyz_answers_when_database_is_up(client: AsyncClient) -> None:
    response = await client.get("/readyz")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


async def test_readyz_answers_503_when_database_is_down(client_without_db: AsyncClient) -> None:
    response = await client_without_db.get("/readyz")

    assert response.status_code == 503
    assert response.json() == {"status": "unavailable"}

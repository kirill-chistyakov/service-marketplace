from uuid import uuid4

from httpx import AsyncClient

from tests.test_reviews import billy_listing, sign_up, write_to


async def test_a_recommendation_counts_once(client: AsyncClient, database_url: str) -> None:
    billy, listing = await billy_listing(client)
    victoria = await sign_up(client, "Victoria")
    await write_to(database_url, victoria, billy)
    assert (await client.get(f"/v1/listings/{listing}")).json()["recommended_by_me"] is False

    first = await client.put(f"/v1/listings/{listing}/recommendation")
    second = await client.put(f"/v1/listings/{listing}/recommendation")

    assert first.status_code == second.status_code == 204
    shown = (await client.get(f"/v1/listings/{listing}")).json()
    assert shown["recommendations"] == 1
    assert shown["recommended_by_me"] is True


async def test_a_user_who_never_wrote_to_the_specialist_cannot_recommend(
    client: AsyncClient, database_url: str
) -> None:
    billy, listing = await billy_listing(client)
    victoria = await sign_up(client, "Victoria")
    await write_to(database_url, billy, victoria)

    response = await client.put(f"/v1/listings/{listing}/recommendation")

    assert response.status_code == 403
    assert response.json()["code"] == "no_messages"
    assert response.json()["detail"] == "Write to Billy first."
    assert (await client.get(f"/v1/listings/{listing}")).json()["recommendations"] == 0


async def test_the_owner_cannot_recommend_their_own_listing(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)

    response = await client.put(f"/v1/listings/{listing}/recommendation")

    assert response.status_code == 403


async def test_a_recommendation_of_a_missing_listing_answers_404(client: AsyncClient) -> None:
    await sign_up(client, "Victoria")

    for listing in [str(uuid4()), "not-a-uuid"]:
        response = await client.put(f"/v1/listings/{listing}/recommendation")
        assert response.status_code == 404


async def test_a_guest_cannot_recommend_and_sees_no_recommended_by_me(client: AsyncClient) -> None:
    _, listing = await billy_listing(client)
    client.cookies.clear()

    assert (await client.put(f"/v1/listings/{listing}/recommendation")).status_code == 401
    assert "recommended_by_me" not in (await client.get(f"/v1/listings/{listing}")).json()

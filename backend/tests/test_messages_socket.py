from collections.abc import Iterator
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError
from starlette.websockets import WebSocketDisconnect

from app.core.config import get_settings
from app.main import app
from app.repositories.messages import MessageRepository
from tests.helpers import sign_up_body


@pytest.fixture
def ws_client(monkeypatch: pytest.MonkeyPatch, database_url: str) -> Iterator[TestClient]:
    """A sync client: httpx has no WebSocket. One client, so all sockets share one event loop."""
    monkeypatch.setenv("DATABASE_URL", database_url)
    get_settings.cache_clear()
    with TestClient(app, base_url="https://testserver") as client:
        yield client
    get_settings.cache_clear()


def sign_up(client: TestClient) -> tuple[str, dict[str, str]]:
    """A new user: their id and the cookie header for their sockets."""
    response = client.post("/v1/auth/sign-up", json=sign_up_body())
    client.cookies.clear()
    return response.json()["id"], {"cookie": f"session={response.cookies['session']}"}


def send(text: str = "Can you come today?", **fields: Any) -> dict[str, Any]:
    return {"event": "message.send", "client_id": str(uuid4()), "text": text, **fields}


def test_a_message_is_saved_then_sent_and_given_to_the_recipient(ws_client: TestClient) -> None:
    victoria_id, victoria = sign_up(ws_client)
    billy_id, billy = sign_up(ws_client)
    with (
        ws_client.websocket_connect("/v1/ws", headers=victoria) as w,
        ws_client.websocket_connect("/v1/ws", headers=billy) as b,
    ):
        message = send(recipient_id=billy_id)
        w.send_json(message)

        sent = w.receive_json()
        assert sent["event"] == "message.sent"
        assert sent["client_id"] == message["client_id"]
        new = b.receive_json()
        assert new["event"] == "message.new"
        assert new["id"] == sent["id"]
        assert new["sender_id"] == victoria_id
        assert new["text"] == "Can you come today?"


def test_a_retry_with_the_same_client_id_saves_one_message(ws_client: TestClient) -> None:
    _, victoria = sign_up(ws_client)
    billy_id, _ = sign_up(ws_client)
    message = send(recipient_id=billy_id)
    with ws_client.websocket_connect("/v1/ws", headers=victoria) as w:
        w.send_json(message)
        first = w.receive_json()
        w.send_json(message)
        second = w.receive_json()

    assert first["id"] == second["id"]


def test_a_wrong_message_gets_invalid_message_with_the_field(ws_client: TestClient) -> None:
    victoria_id, victoria = sign_up(ws_client)
    billy_id, _ = sign_up(ws_client)
    cases = [
        (send("", recipient_id=billy_id), "text"),
        (send("x" * 2001, recipient_id=billy_id), "text"),
        (send(recipient_id=victoria_id), "recipient_id"),
        (send(recipient_id=str(uuid4())), "recipient_id"),
    ]
    with ws_client.websocket_connect("/v1/ws", headers=victoria) as w:
        for message, field in cases:
            w.send_json(message)
            answer = w.receive_json()
            assert answer["event"] == "error"
            assert answer["code"] == "invalid_message"
            assert answer["detail"] == field
            assert answer["client_id"] == message["client_id"]
        w.send_text("not json")
        assert w.receive_json()["code"] == "invalid_message"


def test_a_message_the_database_does_not_save_gets_not_saved(
    ws_client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def fail(*args: object) -> None:
        raise OperationalError("INSERT", {}, Exception("down"))

    _, victoria = sign_up(ws_client)
    billy_id, _ = sign_up(ws_client)
    monkeypatch.setattr(MessageRepository, "save", fail)
    message = send(recipient_id=billy_id)
    with ws_client.websocket_connect("/v1/ws", headers=victoria) as w:
        w.send_json(message)
        answer = w.receive_json()

    assert answer["code"] == "not_saved"
    assert answer["client_id"] == message["client_id"]


def test_a_socket_without_a_session_gets_session_expired(ws_client: TestClient) -> None:
    with ws_client.websocket_connect("/v1/ws") as w:
        assert w.receive_json()["code"] == "session_expired"
        with pytest.raises(WebSocketDisconnect):
            w.receive_json()


def test_a_message_after_sign_out_gets_session_expired(ws_client: TestClient) -> None:
    _, victoria = sign_up(ws_client)
    billy_id, _ = sign_up(ws_client)
    with ws_client.websocket_connect("/v1/ws", headers=victoria) as w:
        ws_client.post("/v1/auth/sign-out", headers=victoria)
        w.send_json(send(recipient_id=billy_id))

        assert w.receive_json()["code"] == "session_expired"

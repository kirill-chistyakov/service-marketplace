import json
import uuid
from collections import defaultdict
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Path, Query, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import SESSION_COOKIE, CurrentUser, SessionDep
from app.models import User
from app.repositories.messages import MessageRepository
from app.repositories.sessions import SessionRepository
from app.schemas.api import Conversation, Message

router = APIRouter(tags=["Messages"])


@router.get(
    "/v1/conversations",
    operation_id="listConversations",
    summary="My conversations, each with its last message (FR-8)",
    response_model_exclude_none=True,
)
async def list_conversations(user: CurrentUser, session: SessionDep) -> list[Conversation]:
    return [
        Conversation(
            user_id=other.id,
            user_name=f"{other.first_name} {other.last_name}",
            listing_id=listing_id,
            last_message=Message.model_validate(message, from_attributes=True),
        )
        for message, other, listing_id in await MessageRepository(session).last_of_each(user.id)
    ]


@router.get(
    "/v1/conversations/{userId}/messages",
    operation_id="listMessages",
    summary="Messages with one user (FR-8)",
)
async def list_messages(
    other_id: Annotated[uuid.UUID, Path(alias="userId")],
    user: CurrentUser,
    session: SessionDep,
    before: Annotated[int | None, Query(ge=-(2**63), le=2**63 - 1)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[Message]:
    rows = await MessageRepository(session).between(user.id, other_id, before, limit)
    return [Message.model_validate(row, from_attributes=True) for row in rows]


# The open WebSockets of each signed-in user. One API pod holds them all; with more pods,
# Redis Pub/Sub carries message.new between them (design doc, x10).
online: dict[uuid.UUID, set[WebSocket]] = defaultdict(set)


class SendEvent(BaseModel):
    event: Literal["message.send"]
    client_id: uuid.UUID
    recipient_id: uuid.UUID
    text: Annotated[str, Field(min_length=1, max_length=2000, pattern="^[^\x00]+$")]


def error(status: int, code: str, title: str, **fields: Any) -> dict[str, Any]:
    """An `error` event: a Problem, with `client_id` when it is about one message."""
    return {"event": "error", "type": "about:blank", "title": title, "status": status, "code": code, **fields}


SESSION_EXPIRED = error(401, "session_expired", "Session expired", detail="Sign in again.")


@router.websocket("/v1/ws")
async def messages_socket(websocket: WebSocket) -> None:
    await websocket.accept()
    token = websocket.cookies.get(SESSION_COOKIE)
    user = await _user(websocket, token)
    if user is None:
        await websocket.send_json(SESSION_EXPIRED)
        await websocket.close(code=1008)
        return

    online[user.id].add(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # The session can end while the socket is open: sign out, expiry, or a block.
            if await _user(websocket, token) is None:
                await websocket.send_json(SESSION_EXPIRED)
                await websocket.close(code=1008)
                return
            await _send(websocket, user.id, data)
    except WebSocketDisconnect:
        pass
    finally:
        online[user.id].discard(websocket)
        if not online[user.id]:
            del online[user.id]


async def _user(websocket: WebSocket, token: str | None) -> User | None:
    if not token:
        return None
    async with websocket.app.state.sessionmaker() as session:
        return await SessionRepository(session).user(token)


async def _send(websocket: WebSocket, sender_id: uuid.UUID, data: str) -> None:
    """Saves one message.send, then answers message.sent and gives message.new to the recipient."""
    try:
        event = SendEvent.model_validate_json(data)
    except ValidationError as wrong:
        field = next((str(part) for part in wrong.errors()[0]["loc"] if isinstance(part, str)), "event")
        await websocket.send_json(error(422, "invalid_message", "Wrong message", detail=field, **_client_id(data)))
        return

    client_id = {"client_id": str(event.client_id)}
    async with websocket.app.state.sessionmaker() as session:
        recipient = await session.get(User, event.recipient_id)
        if recipient is None or recipient.blocked_at is not None or recipient.id == sender_id:
            await websocket.send_json(
                error(422, "invalid_message", "Wrong message", detail="recipient_id", **client_id)
            )
            return
        try:
            row = await MessageRepository(session).save(sender_id, recipient.id, event.client_id, event.text)
            await session.commit()
        except SQLAlchemyError:
            await websocket.send_json(error(503, "not_saved", "Not saved", detail="Try again.", **client_id))
            return
        message = Message.model_validate(row, from_attributes=True).model_dump(mode="json")

    await websocket.send_json(
        {"event": "message.sent", "id": message["id"], **client_id, "sent_at": message["sent_at"]}
    )
    for other in list(online.get(recipient.id, ())):
        try:
            await other.send_json({"event": "message.new", **message})
        except RuntimeError:
            pass  # That socket is closing; the recipient gets the message from the history.


def _client_id(data: str) -> dict[str, str]:
    """The client_id of a wrong message, when it has a good one, so the web app knows which one failed."""
    try:
        return {"client_id": str(uuid.UUID(json.loads(data)["client_id"]))}
    except ValueError, TypeError, KeyError:
        return {}

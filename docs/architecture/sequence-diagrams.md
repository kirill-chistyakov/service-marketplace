# Sequence diagrams

## Send a message (FR-8)

```mermaid
sequenceDiagram
    autonumber
    actor Victoria
    participant W as Web app
    participant API
    participant DB as Database
    actor Billy

    Victoria->>W: writes a message, presses Send
    W->>API: WebSocket message.send
    API->>DB: INSERT message
    API-->>W: message.sent
    API-->>Billy: message.new
```

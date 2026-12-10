# Sequence diagrams

The core flows: the two where something can go wrong in an interesting way. Each diagram shows the happy path and the failures. In every diagram, `alt` is a choice between branches. Errors follow RFC 9457 (Problem Details) with our own `code` field, as in [openapi.yaml](openapi.yaml).

| Flow | Requirements | Diagram |
| --- | --- | --- |
| Message to a user who is offline | FR-8 | 1 |
| Database failure | NFR-4, NFR-7, NFR-8 | 2 |

## 1. Message to a user who is offline (FR-8)

```mermaid
sequenceDiagram
    autonumber
    actor Victoria
    participant W as Web app
    participant API
    participant DB as Database
    actor Billy

    Victoria->>W: writes a message, presses Send
    W->>API: WebSocket message.send (client_id, recipient, text)
    alt session expired
        API-->>W: error session_expired
        W-->>Victoria: asks to sign in again
    else message is invalid
        API-->>W: error invalid_message
        W-->>Victoria: shows what to fix
    else valid
        API->>DB: INSERT message
        alt database error
            API-->>W: error not_saved
            W-->>Victoria: shows "Not sent" and a Retry button
        else saved
            API-->>W: message.sent (id, sent_at)
            alt Billy is online
                API-->>Billy: message.new over his WebSocket
            else Billy is offline
                Note over API,DB: Nothing to push. The message waits in the database.
            end
        end
    end

    Note over Victoria,Billy: Later, Billy opens the site
    Billy->>W: opens his messages
    W->>API: GET /v1/conversations
    API->>DB: SELECT latest messages of Billy
    API-->>W: conversations, with Victoria's message
```

- **Save first, push second.** Victoria gets `message.sent` only after the INSERT is committed. A message that was pushed but not saved cannot exist.
- **An offline user gets no notification.** There is no email or SMS in the requirements, so Billy sees the message when he opens the site.
- **Invalid means:** the recipient does not exist, the recipient is the sender, or the text is empty. The maximum text length is 2,000 characters.
- **A retry does not create a duplicate.** The connection can drop after the INSERT but before `message.sent` arrives, and Victoria presses Retry. The web app sends the same `client_id` again, and `UNIQUE (sender_id, client_id)` rejects the second copy.
- **Several API servers.** Billy may be connected to a different server than Victoria. With one server this does not happen. With several, the servers need a shared channel to pass messages to each other ([scaling](design-doc.md#scaling)).

## 2. Database failure (NFR-4, NFR-7, NFR-8)

```mermaid
sequenceDiagram
    autonumber
    participant W as Web app
    participant API
    participant DB as Database
    participant B as Backup storage
    participant Mon as Monitoring
    actor Ops as Operator

    Note over DB,B: Normal work
    API->>DB: reads and writes
    DB->>B: full backup every night
    DB->>B: change log (WAL) every minute

    Note over DB: The database fails
    API->>DB: query
    DB-->>API: no answer
    API-->>W: 503 service_unavailable
    Note over W: Shows "Try again in a minute". The WebSocket reconnects in a loop.
    Mon->>DB: health check fails 3 times in a row
    Mon->>Ops: alert
    Ops->>B: restore the last backup on a new database, replay the change log
    Note over B: Loses at most the last minute of changes. NFR-7 allows 5.
    API->>DB: reconnects to the new database, queries work again
```

Time budget. These are targets, not measurements: check them with a test restore.

| Step | Target |
| --- | --- |
| Detect: 3 failed checks, 10 seconds apart | 30 seconds |
| Start a new database server | 5 minutes |
| Restore the backup and replay the change log, while the data is small | 5 minutes |
| API reconnects | 1 minute |
| Total | about 12 minutes (NFR-8 allows 30) |

- **One failure like this uses about 12 of the 43 minutes** a month that NFR-4 allows.
- **NFR-7:** the change log goes to backup storage every minute, so a failure loses at most the last minute. A message sent in that minute can be lost, and NFR-7 accepts it.
- **Backup storage is on another server,** so the backups stay when the database server is lost.
- **The restore time grows with the data.** A few GB restore in minutes. At about 100 GB the restore no longer fits in NFR-8, so a standby database is added before that ([scaling](design-doc.md#scaling)).

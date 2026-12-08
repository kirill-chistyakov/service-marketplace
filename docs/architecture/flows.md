# Core flows

Sequence diagrams (Mermaid) for the three flows where something can go wrong in an interesting way. Each diagram shows the happy path and the failures. In every diagram, `alt` is a choice between branches. Errors use the format `{"error": {"code": "..."}}`.

| Flow | Requirements | Diagram |
| --- | --- | --- |
| Message to a user who is offline | FR-11 | 1 |
| ID verification | FR-4, FR-5, FR-6 | 2a (upload), 2b (moderator decision) |
| Database failure | NFR-4, NFR-7, NFR-8 | 3 |

## 1. Message to a user who is offline (FR-11)

```mermaid
sequenceDiagram
    autonumber
    actor Anna
    participant W as Web app
    participant API
    participant DB as Database
    actor Mike

    Anna->>W: writes a message, presses Send
    W->>API: WebSocket message.send (recipient, text)
    alt session expired
        API-->>W: error session_expired
        W-->>Anna: asks to sign in again
    else message is invalid
        API-->>W: error invalid_message
        W-->>Anna: shows what to fix
    else valid
        API->>DB: INSERT message
        alt database error
            API-->>W: error not_saved
            W-->>Anna: shows "Not sent" and a Retry button
        else saved
            API-->>W: message.sent (id, sent_at)
            alt Mike is online
                API-->>Mike: message.new over his WebSocket
            else Mike is offline
                Note over API,DB: Nothing to push. The message waits in the database.
            end
        end
    end

    Note over Anna,Mike: Later, Mike opens the site
    Mike->>W: opens his messages
    W->>API: GET /v1/conversations
    API->>DB: SELECT latest messages of Mike
    API-->>W: conversations, with Anna's message
```

- **Save first, push second.** Anna gets `message.sent` only after the INSERT is committed. A message that was pushed but not saved cannot exist.
- **An offline user gets no notification.** There is no email or SMS in the requirements, so Mike sees the message when he opens the site.
- **Invalid means:** the recipient does not exist, the recipient is the sender, or the text is empty. The maximum text length is not in the requirements and is decided in `openapi.yaml`.
- **Open question: a retry can create a duplicate.** The connection can drop after the INSERT but before `message.sent` arrives. Anna presses Retry, and Mike gets two messages. The fix is a `client_id` that the web app generates for each message. PostgreSQL requires every unique index on a partitioned table to include the partition key, so the database alone cannot reject a repeated `client_id`. The API would check the sender's recent messages instead.
- **Several API servers.** Mike may be connected to a different server than Anna. With one server this does not happen. For more servers see `scaling.md`.

## 2. ID verification (FR-4, FR-5, FR-6)

### 2a. Upload

```mermaid
sequenceDiagram
    autonumber
    actor Mike
    participant W as Web app
    participant API
    participant F as File storage
    participant DB as Database

    Mike->>W: chooses the ID file
    W->>API: POST /v1/me/verification (file)
    alt not signed in
        API-->>W: 401 unauthorized
    else wrong file type or too big
        API-->>W: 422 invalid_file
    else valid file
        API->>F: save the file
        alt storage error
            API-->>W: 503 storage_unavailable
            Note over API,F: Nothing was saved. Mike can try again.
        else file saved
            API->>DB: INSERT verification (status pending, document_key)
            alt Mike already has a pending verification
                API->>F: delete the new file
                API-->>W: 409 already_pending
            else database error
                API->>F: delete the new file
                API-->>W: 500 internal_error
            else inserted
                API-->>W: 201 status pending
                W-->>Mike: "Sent to the moderator"
            end
        end
    end
```

### 2b. Moderator decision

```mermaid
sequenceDiagram
    autonumber
    actor Mod as Moderator
    participant W as Web app
    participant API
    participant DB as Database
    participant F as File storage
    actor Mike

    Mod->>W: opens the verification queue
    W->>API: GET /v1/verifications?status=pending
    API->>DB: SELECT pending verifications, oldest first
    API-->>W: the queue
    Mod->>W: opens one verification
    W->>API: GET /v1/verifications/{id}
    API->>F: read the ID file
    API-->>W: account name and the ID document
    Note over Mod: Compares the account name with the name on the ID

    alt names match (FR-5)
        Mod->>W: Approve
        W->>API: POST /v1/verifications/{id}/approve
        API->>DB: one transaction: status approved, user verified
        alt already decided by someone else
            API-->>W: 409 already_decided
        else committed
            API-->>W: 200 approved
            API->>F: delete the ID file
            API->>DB: document_key = NULL
        end
    else names differ (FR-6)
        Mod->>W: Reject, types a reason
        W->>API: POST /v1/verifications/{id}/reject (reason)
        alt reason is empty
            API-->>W: 422 reason_required
        else reason given
            API->>DB: one transaction: status rejected, reason saved
            alt already decided by someone else
                API-->>W: 409 already_decided
            else committed
                API-->>W: 200 rejected
                API->>F: delete the ID file
                API->>DB: document_key = NULL
            end
        end
    end

    Note over Mod,Mike: Later, Mike checks the result
    Mike->>W: opens his verification status
    W->>API: GET /v1/me/verification
    API-->>W: approved, or rejected with the reason
```

- **The decision guards itself.** The UPDATE only touches rows with `status = 'pending'`. If two moderators decide at the same moment, the second one gets 409.
- **The reason is checked twice:** by the API (422) and by the `CHECK` in the database.
- **After a rejection** Mike uploads again. That creates a new row, and the partial unique index allows it because the old row is no longer pending.
- **The ID file is deleted after the response,** not before. If the delete fails or the API crashes at that moment, the file stays. A cleanup job runs every hour and fixes two cases: decided verifications whose `document_key` is not NULL, and files in storage that have no row.
- **Moderator endpoints** return 403 for anyone who is not a moderator.
- **Not decided yet:** whether an unverified listing is hidden from search. See assumption 1 in `data-model.md`.

## 3. Database failure (NFR-4, NFR-7, NFR-8)

```mermaid
sequenceDiagram
    autonumber
    participant W as Web app
    participant API
    participant P as Primary database
    participant S as Standby database
    participant B as Backup storage
    participant Mon as Monitoring
    actor Ops as Operator

    Note over P,B: Normal work
    API->>P: reads and writes
    P->>S: sends every change to the standby
    P->>B: archives the change log (WAL)

    Note over P: The primary fails
    API->>P: query
    P-->>API: no answer
    API-->>W: 503 service_unavailable
    Note over W: Shows "Try again in a minute". The WebSocket reconnects in a loop.
    Mon->>P: health check fails 3 times in a row
    Mon->>Ops: alert

    alt the standby is healthy
        Ops->>S: promote to primary
        Note over S: Loses only the changes that had not reached it yet. NFR-7 allows 5 minutes.
        API->>S: reconnects, queries work again
        Ops->>B: build a new standby from the backup
    else the standby is also lost
        Ops->>B: restore the last backup, replay the change log
        Note over B: Takes hours for 2 TB, so NFR-8 is missed. This is the accepted risk.
    end
```

Time budget. These are targets, not measurements: check them in a failover drill.

| Step | Target |
| --- | --- |
| Detect: 3 failed checks, 10 seconds apart | 30 seconds |
| Promote the standby | 1 to 2 minutes |
| API reconnects | 1 minute |
| Total | about 5 minutes (NFR-8 allows 30) |

- **One failure like this uses about 5 of the 43 minutes** a month that NFR-4 allows.
- **NFR-7:** the standby is asynchronous. It can miss the last few seconds of changes, which is far below 5 minutes. A synchronous standby would lose nothing, but every write would wait for it. The choice goes into an ADR.
- **Promotion: automatic or by the operator** is also an ADR. With one person on the team, a manual step at night can use the whole 30 minutes.
- **A message acknowledged just before the failure can be lost.** The window is a few seconds, and NFR-7 accepts it.
- **Both servers lost.** The backup and the archived change log still keep NFR-7. They do not keep NFR-8.

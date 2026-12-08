# Data model

Entity-relationship diagram (crow's foot notation) and the PostgreSQL schema. Built from the [functional](../requirements/functional.md) and [non-functional](../requirements/non-functional.md) requirements.

## Entities

```mermaid
erDiagram
    CATEGORY ||--o{ LISTING : "classifies"
    CITY ||--o{ LISTING : "locates"
    USER ||--o| LISTING : "owns"
    LISTING ||--|{ SERVICE : "offers"
    USER ||--o{ MESSAGE : "sends"
    USER ||--o{ MESSAGE : "receives"
    LISTING ||--o{ REVIEW : "has"
    USER ||--o{ REVIEW : "writes"
    LISTING ||--o{ RECOMMENDATION : "receives"
    USER ||--o{ RECOMMENDATION : "gives"
    LISTING ||--o{ FAVORITE : "saved in"
    USER ||--o{ FAVORITE : "saves"
    USER ||--o{ VERIFICATION : "requests"
    LISTING ||--o{ REPORT : "gets"
    USER ||--o{ REPORT : "sends"

    CATEGORY {
        string slug PK
        string name
    }
    CITY {
        string slug PK
        string name
    }
    USER {
        uuid id PK
        string first_name
        string last_name
        string phone "unique, used to sign in"
        string messenger "optional"
        string password_hash
        string role "user or moderator"
        boolean verified
        datetime created_at "member since"
    }
    LISTING {
        uuid id PK
        uuid specialist_id FK "unique"
        string category FK
        string city FK
        string area
        string status "active or removed"
        int recommendation_count
        datetime created_at
    }
    SERVICE {
        uuid id PK
        uuid listing_id FK
        string name
        int price_cents "EUR"
    }
    MESSAGE {
        bigint id PK
        uuid sender_id FK
        uuid recipient_id FK
        string text
        datetime sent_at PK
    }
    REVIEW {
        uuid id PK
        uuid listing_id FK
        uuid author_id FK
        string text
        datetime created_at
    }
    RECOMMENDATION {
        uuid listing_id PK, FK
        uuid user_id PK, FK
        datetime created_at
    }
    FAVORITE {
        uuid user_id PK, FK
        uuid listing_id PK, FK
        datetime created_at
    }
    VERIFICATION {
        uuid id PK
        uuid specialist_id FK
        string document_key "null after the decision"
        string status "pending, approved, rejected"
        string reject_reason
        uuid reviewed_by FK
        datetime created_at
        datetime reviewed_at
    }
    REPORT {
        uuid id PK
        uuid listing_id FK
        uuid author_id FK
        string text
        datetime created_at
    }
```

### Decisions

- **A specialist is a User who has a Listing.** One listing per specialist, so recommendations and favorites point to the listing.
- **A message belongs to two users, not to a listing.** A client can write to a specialist without choosing a listing. The list of conversations is built from messages; if it gets slow, add a `conversations` table.
- **`recommendation_count` is stored on the listing.** Search shows it for every result (FR-9) and must stay within 300 ms (NFR-3). It is updated in the same transaction that inserts the recommendation. The primary key of `recommendations` blocks duplicates (FR-16).
- **Listings are never deleted.** The moderator sets `status = 'removed'` (FR-21).
- **Category and city are small reference tables.** People pick them from a list (FR-8), so spelling cannot drift.
- **Verification is its own table.** A rejection has a reason (FR-6), and a specialist can try again. The ID file is removed from file storage after the decision, and `document_key` becomes `NULL`.
- **Messages are the big table:** about 1.8 billion rows a year. They use a `bigint` id and are partitioned by month.
- **NFR-10 (encryption at rest):** encrypt the database disk and its backups. Column-level encryption would break the unique phone index. The decision goes into an ADR.

## Schema

```sql
CREATE TABLE categories (slug text PRIMARY KEY, name text NOT NULL);
CREATE TABLE cities     (slug text PRIMARY KEY, name text NOT NULL);

-- "users", because "user" is a reserved word in SQL
CREATE TABLE users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name    text NOT NULL,
    last_name     text NOT NULL,
    phone         text NOT NULL UNIQUE,              -- E.164, also the login
    messenger     text,                              -- optional (FR-2)
    password_hash text NOT NULL,
    role          text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'moderator')),
    verified      boolean NOT NULL DEFAULT false,    -- FR-5
    created_at    timestamptz NOT NULL DEFAULT now() -- member since
);

CREATE TABLE listings (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    specialist_id        uuid NOT NULL UNIQUE REFERENCES users (id), -- one listing per specialist
    category             text NOT NULL REFERENCES categories (slug),
    city                 text NOT NULL REFERENCES cities (slug),
    area                 text,
    status               text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
    recommendation_count integer NOT NULL DEFAULT 0,
    created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE services (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id  uuid NOT NULL REFERENCES listings (id),
    name        text NOT NULL,
    price_cents integer NOT NULL CHECK (price_cents >= 0)  -- EUR, one currency for now
);

CREATE TABLE messages (
    id           bigint GENERATED ALWAYS AS IDENTITY,
    sender_id    uuid NOT NULL REFERENCES users (id),
    recipient_id uuid NOT NULL REFERENCES users (id),
    text         text NOT NULL,
    sent_at      timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id, sent_at),                       -- must include the partition key
    CHECK (sender_id <> recipient_id)
) PARTITION BY RANGE (sent_at);

-- a monthly job creates the next partition in advance
CREATE TABLE messages_2027_01 PARTITION OF messages
    FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');

CREATE TABLE reviews (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES listings (id),
    author_id  uuid NOT NULL REFERENCES users (id),
    text       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE recommendations (
    listing_id uuid NOT NULL REFERENCES listings (id),
    user_id    uuid NOT NULL REFERENCES users (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (listing_id, user_id)                -- FR-16: counted once per user
);

CREATE TABLE favorites (
    user_id    uuid NOT NULL REFERENCES users (id),
    listing_id uuid NOT NULL REFERENCES listings (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)                -- also serves "my favorites" (FR-18)
);

CREATE TABLE verifications (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    specialist_id uuid NOT NULL REFERENCES users (id),
    document_key  text,                              -- key in file storage; NULL after the decision
    status        text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'rejected')),
    reject_reason text,
    reviewed_by   uuid REFERENCES users (id),
    created_at    timestamptz NOT NULL DEFAULT now(),
    reviewed_at   timestamptz,
    CHECK (status <> 'rejected' OR reject_reason IS NOT NULL)  -- FR-6: always tell why
);

CREATE TABLE reports (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES listings (id),
    author_id  uuid NOT NULL REFERENCES users (id),
    text       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
```

## Indexes

```sql
-- search: category + city, most recommended first (FR-8, FR-9)
CREATE INDEX listings_search_idx ON listings (category, city, recommendation_count DESC)
    WHERE status = 'active';

CREATE INDEX reviews_listing_idx ON reviews (listing_id, created_at DESC);
CREATE INDEX reports_listing_idx ON reports (listing_id, created_at);

-- "did this user ever write to the specialist?" and conversation history
CREATE INDEX messages_pair_idx ON messages (sender_id, recipient_id, sent_at DESC);
CREATE INDEX messages_recipient_idx ON messages (recipient_id, sent_at DESC);

-- moderator queue; one open verification per specialist
CREATE INDEX verifications_queue_idx ON verifications (created_at) WHERE status = 'pending';
CREATE UNIQUE INDEX verifications_one_pending_idx ON verifications (specialist_id)
    WHERE status = 'pending';
```

| Query | Requirement | Served by |
| --- | --- | --- |
| Search by category and city | FR-8, FR-9 | `listings_search_idx` |
| Reviews of a listing | FR-10, FR-12 | `reviews_listing_idx` |
| Has the user written to the specialist | FR-13, FR-15 | `messages_pair_idx` |
| Conversation history | new FR | `messages_pair_idx`, both directions |
| Recommend twice | FR-16 | primary key of `recommendations` |
| My favorites | FR-18 | primary key of `favorites` |
| Verification queue | FR-4 | `verifications_queue_idx` |
| Reports on a listing | FR-20 | `reports_listing_idx` |
| Sign in by phone | FR-1 | unique index on `users.phone` |

The "has the user written" check has no `sent_at` filter, so it looks into every monthly partition: 12 index lookups after a year. That is fine.

## Size

| Data | Rows | Size |
| --- | --- | --- |
| Users | 10 million | about 10 GB |
| Listings and services | 200,000 and about 1 million | under 1 GB |
| Messages | 5 million a day, about 150 million per partition | about 1.8 TB a year (NFR-6) |
| Recommendations, reviews, favorites, reports | tens of millions of small rows | a few GB (estimate, not in NFR-6) |

## Where data lives

- **PostgreSQL:** all tables.
- **File storage:** only ID documents. `verifications.document_key` points to the file.

## Verification states

```mermaid
stateDiagram-v2
    [*] --> pending: specialist uploads an ID (FR-4)
    pending --> approved: moderator approves (FR-5)
    pending --> rejected: name does not match, reason required (FR-6)
    approved --> [*]
    rejected --> [*]
```

After a rejection the specialist uploads again, which creates a new row. A listing has only two statuses (`active`, `removed`), so it needs no diagram.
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
    LISTING ||--o{ REPORT : "gets"
    USER ||--o{ REPORT : "sends"
    USER ||--o{ SESSION : "signs in with"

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
        datetime created_at "member since"
    }
    LISTING {
        uuid id PK
        uuid specialist_id FK "unique"
        string category FK
        string city FK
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
        uuid client_id "made by the web app, unique per sender"
        uuid sender_id FK
        uuid recipient_id FK
        string text
        datetime sent_at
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
    REPORT {
        uuid id PK
        uuid listing_id FK
        uuid author_id FK
        string text
        datetime created_at
    }
    SESSION {
        string id PK "hash of the cookie"
        uuid user_id FK
        datetime expires_at
    }
```

### Decisions

- **A specialist is a User who has a Listing.** One listing per specialist, so recommendations and favorites point to the listing.
- **A message belongs to two users, not to a listing.** A client can write to a specialist without choosing a listing. The list of conversations is built from messages; if it gets slow, add a `conversations` table.
- **`recommendation_count` is stored on the listing.** Search shows it for every result (FR-6) and must stay within 300 ms (NFR-3). It is updated in the same transaction that inserts the recommendation. The primary key of `recommendations` blocks duplicates (FR-13).
- **Listings are never deleted.** The moderator sets `status = 'removed'` (FR-18).
- **Category and city are small reference tables.** People pick them from a list (FR-5), so the same city is always written the same way.
- **Messages are the big table:** about 1.8 billion rows a year. They use a `bigint` id. One table is enough at the start; split it by month when it grows.
- **A retry does not create a duplicate message.** The web app gives each message a `client_id`, and `UNIQUE (sender_id, client_id)` rejects a second copy.
- **Sessions are in the database.** Sign out deletes the row, so the cookie stops working at once (NFR-10).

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
    created_at    timestamptz NOT NULL DEFAULT now() -- member since
);

CREATE TABLE listings (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    specialist_id        uuid NOT NULL UNIQUE REFERENCES users (id), -- one listing per specialist
    category             text NOT NULL REFERENCES categories (slug),
    city                 text NOT NULL REFERENCES cities (slug),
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
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    client_id    uuid NOT NULL,                      -- made by the web app for each message
    sender_id    uuid NOT NULL REFERENCES users (id),
    recipient_id uuid NOT NULL REFERENCES users (id),
    text         text NOT NULL,
    sent_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (sender_id, client_id),                   -- a retry does not create a duplicate
    CHECK (sender_id <> recipient_id)
);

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
    PRIMARY KEY (listing_id, user_id)                -- FR-13: counted once per user
);

CREATE TABLE favorites (
    user_id    uuid NOT NULL REFERENCES users (id),
    listing_id uuid NOT NULL REFERENCES listings (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, listing_id)                -- also serves "my favorites" (FR-15)
);

CREATE TABLE reports (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES listings (id),
    author_id  uuid NOT NULL REFERENCES users (id),
    text       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
    id         text PRIMARY KEY,                     -- SHA-256 of the cookie, not the cookie itself
    user_id    uuid NOT NULL REFERENCES users (id),
    expires_at timestamptz NOT NULL                  -- 30 days after sign in (NFR-10)
);
```

## Indexes

```sql
-- search: category + city, most recommended first (FR-5, FR-6)
CREATE INDEX listings_search_idx ON listings (category, city, recommendation_count DESC)
    WHERE status = 'active';

CREATE INDEX reviews_listing_idx ON reviews (listing_id, created_at DESC);
CREATE INDEX reports_listing_idx ON reports (listing_id, created_at);

-- "did this user ever write to the specialist?" and conversation history
CREATE INDEX messages_pair_idx ON messages (sender_id, recipient_id, sent_at DESC);
CREATE INDEX messages_recipient_idx ON messages (recipient_id, sent_at DESC);
```

| Query | Requirement | Served by |
| --- | --- | --- |
| Search by category and city | FR-5, FR-6 | `listings_search_idx` |
| Reviews of a listing | FR-7, FR-9 | `reviews_listing_idx` |
| Has the user written to the specialist | FR-10, FR-12 | `messages_pair_idx` |
| Conversation history | FR-8 | `messages_pair_idx`, both directions |
| Recommend twice | FR-13 | primary key of `recommendations` |
| My favorites | FR-15 | primary key of `favorites` |
| Reports on a listing | FR-17 | `reports_listing_idx` |
| Sign in by phone | FR-1 | unique index on `users.phone` |
| Check the session on every request | NFR-10 | primary key of `sessions` |

## Size

| Data | Rows | Size |
| --- | --- | --- |
| Users | 10 million | about 10 GB |
| Listings and services | 200,000 and about 1 million | under 1 GB |
| Messages | 5 million a day | about 1.8 TB a year (NFR-6) |
| Recommendations, reviews, favorites, reports | tens of millions of small rows | a few GB (estimate, not in NFR-6) |

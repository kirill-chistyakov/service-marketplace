# Data model

Entity-relationship diagram (crow's foot notation) and the PostgreSQL schema.\
Built from the [FRs](../requirements/functional.md) and [NFRs](../requirements/non-functional.md) requirements.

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
        string phone UK
        string password_hash
        string role
        datetime blocked_at
        datetime created_at
    }
    LISTING {
        uuid id PK
        uuid specialist_id FK, UK
        string category FK
        string city FK
        string status
        int recommendation_count
    }
    SERVICE {
        uuid id PK
        uuid listing_id FK
        string name
        int price_cents
    }
    MESSAGE {
        bigint id PK
        uuid client_id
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
    }
    REPORT {
        uuid id PK
        uuid listing_id FK
        uuid author_id FK
        string text
        datetime created_at
    }
    SESSION {
        string id PK
        uuid user_id FK
        datetime expires_at
    }
```

## SQL

```sql
CREATE TABLE categories (slug text PRIMARY KEY, name text NOT NULL);
CREATE TABLE cities     (slug text PRIMARY KEY, name text NOT NULL);

CREATE TABLE users (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name    text NOT NULL,
    last_name     text NOT NULL,
    phone         text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role          text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'moderator')),
    blocked_at    timestamptz,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE listings (
    id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    specialist_id        uuid NOT NULL UNIQUE REFERENCES users (id),
    category             text NOT NULL REFERENCES categories (slug),
    city                 text NOT NULL REFERENCES cities (slug),
    status               text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
    recommendation_count integer NOT NULL DEFAULT 0
);

CREATE TABLE services (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id  uuid NOT NULL REFERENCES listings (id),
    name        text NOT NULL,
    price_cents integer NOT NULL CHECK (price_cents >= 0)
);

CREATE TABLE messages (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    client_id    uuid NOT NULL,
    sender_id    uuid NOT NULL REFERENCES users (id),
    recipient_id uuid NOT NULL REFERENCES users (id),
    text         text NOT NULL,
    sent_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (sender_id, client_id),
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
    PRIMARY KEY (listing_id, user_id)
);

CREATE TABLE reports (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id uuid NOT NULL REFERENCES listings (id),
    author_id  uuid NOT NULL REFERENCES users (id),
    text       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
    id         text PRIMARY KEY,
    user_id    uuid NOT NULL REFERENCES users (id),
    expires_at timestamptz NOT NULL
);

CREATE INDEX listings_search_idx ON listings (category, city, recommendation_count DESC)
    WHERE status = 'active';

CREATE INDEX reviews_listing_idx ON reviews (listing_id, created_at DESC);
CREATE INDEX reports_listing_idx ON reports (listing_id, created_at);

CREATE INDEX messages_pair_idx ON messages (sender_id, recipient_id, sent_at DESC);
CREATE INDEX messages_recipient_idx ON messages (recipient_id, sent_at DESC);
```

# C4 level 3. Component diagram

Modules inside the API. A module changes only its own tables; reading other tables is allowed.

```mermaid
flowchart LR
    web[Web app]

    subgraph api[API]
        accounts[Accounts]
        listings[Listings]
        search[Search]
        messages[Messages]
        reviews[Reviews]
        reports[Reports]
    end

    db[(Database)]

    web --> accounts & listings & search & messages & reviews & reports
    reviews -->|"checks the user messaged the specialist"| messages
    reports -->|"removes a listing"| listings
    accounts & listings & search & messages & reviews & reports --> db
```

| Module | Requirements |
| --- | --- |
| Accounts | FR-1, FR-2 |
| Listings | FR-3, FR-7 |
| Search | FR-4 to FR-6 |
| Messages | FR-8 |
| Reviews: reviews, recommendations, favorites | FR-9 to FR-15 |
| Reports | FR-16 to FR-18 |

Level 4, the code diagram, is not drawn: the IDE builds it from the code.

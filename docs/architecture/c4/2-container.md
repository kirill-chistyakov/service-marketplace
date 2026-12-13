# C4 level 2. Container diagram

What runs separately.

```mermaid
flowchart LR
    person([Person])
    client([Client])
    specialist([Specialist])
    moderator([Moderator])

    subgraph system[Service Marketplace]
        web["Web app<br/>SPA: React, Vite, TypeScript, Tailwind"]
        api["API<br/>Python, FastAPI, SQLAlchemy"]
        db[("Database<br/>PostgreSQL")]
    end

    person --> web
    client --> web
    specialist --> web
    moderator --> web
    web -->|"HTTPS, WebSocket"| api
    api -->|"SQL"| db
```

Next level: [component diagram](3-component.md).

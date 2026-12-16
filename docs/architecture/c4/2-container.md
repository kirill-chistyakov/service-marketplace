# C4 level 2. Container diagram

What runs separately.

```mermaid
flowchart LR
    guest([Guest])
    client([Client])
    specialist([Specialist])
    moderator([Moderator])

    subgraph system[Service Marketplace]
        web["Web app<br/>SPA: TypeScript, React, Vite, Tailwind"]
        api["API<br/>Python, FastAPI, SQLAlchemy"]
        db[("Database<br/>PostgreSQL")]
    end

    guest --> web
    client --> web
    specialist --> web
    moderator --> web
    web -->|HTTPS, WebSocket| api
    api -->|SQL| db

    style system fill:none,stroke-dasharray:5 5
```

Next level: [Component diagram](3-component.md).

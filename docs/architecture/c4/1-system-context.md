# C4 level 1. System Context diagram

Who uses the system. There are no external systems.

```mermaid
flowchart LR
    guest([Guest])
    client([Client])
    specialist([Specialist])
    moderator([Moderator])
    system[Service Marketplace]

    guest -->|"searches and views listings"| system
    client -->|"messages specialists, writes reviews, recommends, sends reports"| system
    specialist -->|"creates a listing, answers messages"| system
    moderator -->|"checks reports, blocks specialists"| system
```

Next level: [Container diagram](2-container.md).

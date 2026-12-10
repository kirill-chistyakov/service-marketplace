# C4 level 1. System context diagram

Who uses the system. There are no outside systems: the requirements need no email, SMS, or payments.

```mermaid
flowchart LR
    person([Person])
    client([Client])
    specialist([Specialist])
    moderator([Moderator])
    system[Service Marketplace]

    person -->|"searches and views listings"| system
    client -->|"messages specialists, writes reviews, recommends, saves favorites, sends reports"| system
    specialist -->|"creates a listing, answers messages"| system
    moderator -->|"checks reports, removes listings"| system
```

Next level: [container diagram](2-container.md).

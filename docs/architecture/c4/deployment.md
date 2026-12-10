# C4 deployment diagram

Where the containers run. Two servers: the app server runs the system, the ops server keeps the backups and watches the app server from outside. If the app server is lost, the backups and the alerts stay.

```mermaid
flowchart LR
    browser([Browser])

    ci["GitHub Actions"]

    subgraph app["App server<br/>Docker Compose"]
        proxy["Reverse proxy<br/>Caddy"]
        web["Web app<br/>Next.js"]
        api["API<br/>Go"]
        db[("Database<br/>PostgreSQL")]
        otel["OpenTelemetry Collector"]
    end

    subgraph ops["Ops server<br/>Docker Compose"]
        backups[("Backup storage<br/>pgBackRest")]
        mon["Monitoring<br/>Prometheus, Grafana, Loki"]
    end

    browser -->|"HTTPS"| proxy
    proxy --> web
    proxy -->|"/v1"| api
    web --> api
    api --> db
    db -->|"backup every night, WAL every minute"| backups
    web & api -->|"metrics, logs"| otel
    otel -->|"metrics, logs"| mon
    mon -->|"health checks"| app
    ci -->|"deploys"| app
```

How this changes under more load: [design doc, scaling](../design-doc.md#scaling).

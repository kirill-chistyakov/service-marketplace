# C4 deployment diagram

Where the containers run. Two servers: the app server runs the system in k3s, a Kubernetes for one server. The ops server keeps the backups and watches the app server from outside. If the app server is lost, the backups and the alerts stay.

```mermaid
flowchart LR
    browser([Browser])

    ci["GitHub Actions"]
    ghcr[("GHCR<br/>Docker images")]

    subgraph app["App server<br/>k3s"]
        ingress["Ingress controller<br/>Traefik"]
        certs["cert-manager<br/>Let's Encrypt"]
        web["Web app<br/>nginx, static files"]
        api["API<br/>FastAPI"]
        db[("Database<br/>PostgreSQL, StatefulSet")]
        otel["OpenTelemetry Collector"]
    end

    subgraph ops["Ops server<br/>Docker Compose"]
        backups[("Backup storage<br/>pgBackRest")]
        mon["Monitoring<br/>Prometheus, Grafana, Loki"]
    end

    browser -->|"HTTPS"| ingress
    certs -->|"certificates"| ingress
    ingress -->|"/"| web
    ingress -->|"/v1"| api
    api --> db
    db -->|"backup every night, WAL every minute"| backups
    ingress & api -->|"metrics, logs"| otel
    otel -->|"metrics, logs"| mon
    mon -->|"health checks"| app
    ci -->|"images tagged by git SHA"| ghcr
    ci -->|"helm upgrade"| app
    ghcr -->|"images"| app
```

The system is one Helm chart: the web app and the API are Deployments, the database is a StatefulSet with its own disk.

How this changes under more load: [design doc, scaling](../design-doc.md#scaling).

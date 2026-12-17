# C4 Deployment diagram

Where the containers run. Kubernetes runs the system locally in k3d. Docker keeps the backups and watches it.

```mermaid
flowchart LR
    browser([Browser])

    subgraph k8s["Kubernetes (k3d)"]
        ingress[Ingress]
        web["nginx<br/>Deployment"]
        api["FastAPI<br/>Deployment"]
        db[("PostgreSQL<br/>StatefulSet")]
    end

    subgraph docker[Docker]
        backups[(Backups)]
        mon["Monitoring<br/>Prometheus, Grafana"]
    end

    browser -->|HTTP| ingress
    ingress -->|/| web
    ingress -->|/v1| api
    api -->|SQL| db
    db -->|backups every night| backups
    k8s -->|metrics| mon
    mon -->|health checks| k8s
```

The system is one Helm chart. The database StatefulSet has its own disk.

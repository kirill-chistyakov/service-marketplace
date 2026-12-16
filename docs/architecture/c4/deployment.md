# C4 Deployment diagram

Where the containers run. Kubernetes runs the system on one server. Docker on a second server keeps the backups and watches the first, so they stay if the first server is lost.

```mermaid
flowchart LR
    browser([Browser])

    subgraph k8s["Kubernetes (k3s)"]
        ingress[Ingress]
        web["nginx<br/>Deployment"]
        api["FastAPI<br/>Deployment"]
        db[("PostgreSQL<br/>StatefulSet")]
    end

    subgraph docker[Docker]
        backups[(Backups)]
        mon["Monitoring<br/>Prometheus, Grafana"]
    end

    browser -->|HTTPS| ingress
    ingress -->|/| web
    ingress -->|/v1| api
    api -->|SQL| db
    db -->|backups every night| backups
    k8s -->|metrics| mon
    mon -->|health checks| k8s
```

The system is one Helm chart. The database StatefulSet has its own disk.

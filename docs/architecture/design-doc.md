# Design doc

## Context and scope

Context: the client fills in a long form to ask one question, then waits and doesn't know how long ([problem](../product/problem.md)). Here it works like a market: the client finds a specialist, checks the page and reviews, then calls or sends a message.

Scope: accounts, listings, search by category and city, messages, reviews and recommendations, favorites, and reports to the moderator — details in the [scenarios](../product/scenarios.md), the [functional](../requirements/functional.md) and the [non-functional](../requirements/non-functional.md) requirements.

## Goals

- **Speed:** 95% of API answers within 300 ms (NFR-3).
- **Availability:** 99.9% of each month (NFR-4).
- **Load:** 1,200 requests per second at the busiest hour (NFR-5).
- **Data:** 2 TB in the first year and 2 TB more each year (NFR-6).
- **Recovery:** lose at most 5 minutes of data and work again within 30 minutes (NFR-7, NFR-8).

## Non-goals

- **Payments.** The client and the specialist agree on the deal and pay outside the site.
- **Email, SMS, and push notifications.**
- **Search by free text.** Only by category and city.
- **Click statistics and the premium plan.** Later features.
- **Phones.** No mobile app, and the site is made for desktop (NFR-17).

## Design

| File | What it shows |
| --- | --- |
| [System context](c4/1-system-context.md) | Who uses the system |
| [Container diagram](c4/2-container.md) | What runs separately, and the technologies |
| [Component diagram](c4/3-component.md) | The six modules inside the API |
| [Data model](data-model.md) | Tables, indexes, and the database schema |
| [Sequence diagrams](sequence-diagrams.md) | Two flows where something can go wrong |
| [API](openapi.yaml) | Every request and answer between the web app and the API |
| [Deployment diagram](c4/deployment.md) | The servers and what runs on each |

## Cross-cutting concerns

### Scaling

The first version runs on one server. Before the data reaches about 100 GB (about three weeks at the NFR-6 load), add a standby database: with more data, a restore takes longer than 30 minutes (NFR-8).

Scale cube axes: X: copies, Y: split by function, Z: split the data.

#### x10: 12,000 requests per second, 20 TB of new data a year

- **CPU runs out.** More API pods and more servers in the cluster (X). The database on its own server.
- **Victoria's and Billy's WebSockets are on different API pods.** Redis Pub/Sub works as a message broker between the pods.
- **Reads load the database.** Search and listing pages read from a read replica (X).
- **The messages table is too big.** Partition it by month (Z).

#### x100: 120,000 requests per second, 200 TB of new data a year

- **One database cannot hold all messages.** Messages move to their own database (Y), sharded by user (Z).
- **The same searches repeat.** Cache search results in Redis for one minute.
- **Old messages fill the disks.** Move messages older than one year to S3 object storage (cheaper than database disks).

### Operations

#### Monitoring

OpenTelemetry collects metrics and logs from the API and the web app. Prometheus keeps the metrics, Loki keeps the logs, Grafana shows them.

Grafana sends alerts to the operator's phone. The main dashboard shows the four golden signals: latency, traffic, errors, and saturation. The SLOs are NFR-3 and NFR-4.

| Alert | Requirement |
| --- | --- |
| Health check fails 3 times in a row | NFR-4 |
| More than 1% of answers are server errors (5xx), for 5 minutes | NFR-4 |
| The newest WAL in backup storage is older than 5 minutes | NFR-7 |
| The last full backup is older than 25 hours | NFR-7, NFR-8 |

#### Releases

- **Pull request:** GitHub Actions runs the linters, the type checks, and the tests.
- **Merge to main:** GitHub Actions builds Docker images tagged by the git SHA, pushes them to GHCR, and runs `helm upgrade`.
- **Rolling update:** Kubernetes starts the new pods, then stops the old ones, so the site does not stop.
- **Migrations:** Alembic runs them before the new pods start. Add in one release, remove in the next, so the old pods keep working (expand and contract).
- **Rollback:** `helm rollback` starts the previous images.

#### Backups

Once a month, restore the backup on a test server to check that it works. So if the main database fails, we can restore it for real.

### Security

The table covers A04 Cryptographic Failures, A05 Injection, and A07 Authentication Failures from the OWASP Top 10 (2025).

| Threat | How we stop it |
| --- | --- |
| Someone reads the traffic | HTTPS, cert-manager gets and renews Let's Encrypt certificates (NFR-9) |
| Someone steals another user's cookie | `HttpOnly`, `Secure`, `SameSite=Lax` cookie, ends after 30 days or on sign out (NFR-10) |
| Someone sends SQL or a script in a field | SQLAlchemy sends values as parameters, React escapes all text (NFR-11) |

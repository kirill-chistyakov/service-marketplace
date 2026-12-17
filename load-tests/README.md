# Load tests

k6 scripts in TypeScript. They load the whole system in k3d at http://localhost:8080.

| Test | What it does |
| --- | --- |
| `smoke.ts` | 1 visitor for 30 seconds: the scripts work and the API answers |
| `load.ts` | 1,200 requests per second for 3 minutes (NFR-5), p95 within 300 ms (NFR-3) |
| `stress.ts` | More visitors each minute until more than 10% of requests fail |

Each visitor opens the home page, searches, and opens a listing. 3 in 10 are signed in and also read a conversation.

A test fails if p95 is over 300 ms or more than 1% of requests fail.

## Run

Needs k6 (`brew install k6`) and the system in k3d (`make up`).

Add the test data once:

```bash
kubectl --context k3d-marketplace exec -i marketplace-db-0 -- psql -U postgres -d marketplace < load-tests/seed.sql
```

Run a test, with live charts at http://localhost:5665 and an HTML report:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=load-tests/reports/load.html k6 run load-tests/load.ts
```

Run `smoke.ts` first. The tests run from the same Mac as the system, so they show the limit of the Mac, not of a server.

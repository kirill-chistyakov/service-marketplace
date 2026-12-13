# Infra

One Helm chart in `helm/`: the web app, the API, PostgreSQL, and the migrations. Traefik sends `/v1` to the API and the rest to the web app.

## Run in k3d

Needs Docker, k3d, Helm, and kubectl.

```bash
make up     # http://localhost:8080
```

Run it again after a change: it builds new images and upgrades the release.

```bash
make down   # stop and remove everything
```

## Migrations

A Job runs `alembic upgrade head` from the API image. On upgrade it runs before the new API pods start. On the first install it runs after the database is up.

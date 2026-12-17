# API

FastAPI, SQLAlchemy, PostgreSQL. Uses [uv](https://docs.astral.sh/uv/).

## Run

```bash
cp .env.example .env
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

To make a user the moderator: `uv run python -m app.make_moderator +31612345678`.

## Change the code

- **API models.** `app/schemas/api.py` is generated from the [API file](../docs/architecture/openapi.yaml). Do not edit it by hand: change the API file and run `uv run datamodel-codegen`.
- **Tables.** Change `app/models/`, then run `uv run alembic revision --autogenerate -m "what changed"` and read the new file in `alembic/versions/`.

## Check

Tests start PostgreSQL in Docker with Testcontainers, so Docker must run.

```bash
uv run ruff format --check .
uv run ruff check .
uv run mypy app tests alembic
uv run pytest
```

## Health checks

- `GET /livez`: the process is alive. It does not check the database.
- `GET /readyz`: the database answers. Returns 503 when it does not.

## Docker

```bash
docker build -t marketplace-api .
docker run --rm -e DATABASE_URL=... marketplace-api alembic upgrade head
docker run -p 8000:8000 -e DATABASE_URL=... marketplace-api
```

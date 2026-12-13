# API

FastAPI, SQLAlchemy, PostgreSQL. Uses [uv](https://docs.astral.sh/uv/).

## Run

```bash
cp .env.example .env
uv run uvicorn app.main:app --reload
```

## Check

Tests start PostgreSQL in Docker with Testcontainers, so Docker must run.

```bash
uv run ruff format --check .
uv run ruff check .
uv run mypy app tests
uv run pytest
```

## Health checks

- `GET /livez`: the process is alive. It does not check the database.
- `GET /readyz`: the database answers. Returns 503 when it does not.

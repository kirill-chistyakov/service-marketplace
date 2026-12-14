# Contributing

We use GitHub Flow: `main` always works, and every change comes through a pull request.

## Setup

On a new Mac, install [Docker](https://www.docker.com/products/docker-desktop/) and then:

```bash
brew install uv node gh
```

Then install the packages and the browser for the tests:

```bash
cd backend && uv sync
cd ../frontend && npm ci && npx playwright install chromium
```

## Backup

Run this from the project folder and change the number each time. It leaves out the big folders that Setup makes again:

```bash
cd .. && zip -rq 003.zip service-marketplace -x '*/node_modules/*' '*/.venv/*' '*_cache/*' '*/dist/*' '*/test-results/*' '*/.schemathesis/*'
```

To restore the project, unzip it and run the second command in Setup again.

## Steps

1. Take a task from the [backlog](docs/planning/backlog.md) and move it to `In Progress` on the board.
2. Create a branch from `main`: `<type>/T-<n>-<short-name>`, for example `feat/T-9-sign-up`.
3. Commit with [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(backend): sign up with phone`. The scope is the label: `backend`, `frontend`, or `infra`.
4. Open a pull request with `Closes #N`.
5. When CI passes and the review is done, use `Squash and merge`.

## Types

| Type | When |
| --- | --- |
| `feat` | Something new for the user |
| `fix` | A bug fix |
| `docs` | Documents only |
| `test` | Tests only |
| `refactor` | Better code, same behavior |
| `build` | Docker, Helm, dependencies |
| `ci` | GitHub Actions |
| `chore` | Anything else |

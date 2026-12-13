# service-marketplace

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

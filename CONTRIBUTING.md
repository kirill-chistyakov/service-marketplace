# Contributing

We use GitHub Flow: `main` always works, and every change comes through a pull request.

## Steps

1. Take a task from the [backlog](docs/planning/backlog.md) and move it to `In Progress` on the board.
2. Create a branch from `main`: `<type>/T-<n>-<short-name>`, for example `feat/T-9-sign-up`.
3. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<scope>): <what changed>`, for example `feat(backend): sign up with phone`. The scope is the task's label: `backend`, `frontend`, or `infra`.
4. Open a pull request and fill in the template. `Closes #N` links the task's issue, and GitHub closes it after the merge.
5. When CI passes and the review is done, use `Squash and merge` and delete the branch.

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

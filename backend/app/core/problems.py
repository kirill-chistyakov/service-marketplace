from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.schemas.api import Problem


class ProblemError(Exception):
    """An error answer in RFC 9457 format. The web app picks the text to show by `code`."""

    def __init__(self, status: int, code: str, title: str, detail: str | None = None) -> None:
        super().__init__(title)
        self.problem = Problem(type="about:blank", title=title, status=status, code=code, detail=detail)


def problem_response(problem: Problem) -> JSONResponse:
    return JSONResponse(
        problem.model_dump(exclude_none=True), status_code=problem.status, media_type="application/problem+json"
    )


def invalid_request(field: str) -> ProblemError:
    return ProblemError(422, "invalid_request", "A field is missing or wrong", detail=field)


async def handle_problem(request: Request, error: Exception) -> JSONResponse:
    assert isinstance(error, ProblemError)
    return problem_response(error.problem)


async def handle_validation(request: Request, error: Exception) -> JSONResponse:
    """`detail` is the name of the first wrong field, or `body` when the body is not JSON."""
    assert isinstance(error, RequestValidationError)
    loc = error.errors()[0]["loc"] if error.errors() else ("body",)
    names = [part for part in loc if isinstance(part, str)]
    return problem_response(invalid_request(names[-1] if names else "body").problem)


async def handle_http(request: Request, error: Exception) -> JSONResponse:
    """Errors FastAPI raises itself. A body it cannot parse is a wrong field too."""
    assert isinstance(error, HTTPException)
    if error.status_code == 400:
        return problem_response(invalid_request("body").problem)
    code = {404: "not_found", 405: "method_not_allowed"}.get(error.status_code, "error")
    response = problem_response(
        Problem(type="about:blank", title=str(error.detail), status=error.status_code, code=code)
    )
    response.headers.update(error.headers or {})
    return response


def add_problem_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ProblemError, handle_problem)
    app.add_exception_handler(RequestValidationError, handle_validation)
    app.add_exception_handler(HTTPException, handle_http)

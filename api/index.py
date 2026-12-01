import logging
from datetime import datetime
from os import environ
from typing import Annotated, Literal
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from httpx import Client as HttpClient, RequestError
from postgrest import APIError
from pydantic import BaseModel, Field
from supabase import Client, ClientOptions, create_client
from supabase_auth.errors import AuthApiError, AuthError

Language = Literal[
    "javascript", "python", "java", "ruby", "cpp", "csharp", "rust", "swift", "go"
]
Mode = Literal["15s", "30s", "60s", "120s", "infinite", "short", "medium", "long"]
Timeframe = Literal["all", "daily", "weekly"]
TIMEFRAMES: list[Timeframe] = ["all", "daily", "weekly"]
# PostgREST: function not found (migration not applied yet); Postgres: undefined function.
MISSING_FUNCTION = {"PGRST202", "42883"}
LEGACY_LIMIT = 100

logger = logging.getLogger(__name__)
http = HttpClient(timeout=10.0)


def supabase_client() -> Client:
    return create_client(
        environ["NEXT_PUBLIC_SUPABASE_URL"],
        environ["NEXT_PUBLIC_SUPABASE_ANON_KEY"],
        options=ClientOptions(
            auto_refresh_token=False,
            persist_session=False,
            httpx_client=http,
        ),
    )


public_db = supabase_client()
bearer_scheme = HTTPBearer()
app = FastAPI()


class ResultSubmission(BaseModel):
    wpm: Annotated[float, Field(ge=0, le=1000, allow_inf_nan=False, strict=True)]
    accuracy: Annotated[float, Field(ge=0, le=100, allow_inf_nan=False, strict=True)]
    language: Language
    mode: Mode
    duration: Annotated[float, Field(gt=0, allow_inf_nan=False, strict=True)]
    run_id: UUID | None = None


class LeaderboardEntry(BaseModel):
    username: str
    wpm: float
    accuracy: float
    language: Language
    mode: Mode


class RankedEntry(LeaderboardEntry):
    rank: int
    created_at: datetime | None = None


class LeaderboardPage(BaseModel):
    entries: list[RankedEntry]
    page: int
    page_size: int
    # null when the page is past the end of the board
    total: int | None
    timeframe: Timeframe
    # boards the deployed database supports; only "all" until the page RPC exists
    timeframes: list[Timeframe]


class LeaderboardRank(BaseModel):
    entry: RankedEntry | None
    total: int | None
    timeframes: list[Timeframe]


@app.exception_handler(RequestValidationError)
async def validation_error(
    _request: Request, error: RequestValidationError
) -> JSONResponse:
    # Keep validation errors JSON-serializable even if the input contained NaN.
    return JSONResponse(
        status_code=422,
        content={
            "detail": [
                {key: item[key] for key in ("loc", "msg", "type")}
                for item in error.errors()
            ]
        },
    )


def authenticate(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
) -> tuple[str, Client]:
    unauthorized = HTTPException(
        status_code=401, detail="Unauthorized", headers={"WWW-Authenticate": "Bearer"}
    )
    token = credentials.credentials
    try:
        response = public_db.auth.get_user(token)
    except AuthApiError as error:
        if error.status in (400, 401, 403, 404, 422):
            raise unauthorized from error
        logger.exception("Supabase authentication failed")
        raise HTTPException(status_code=503, detail="Authentication unavailable") from error
    except (AuthError, RequestError) as error:
        logger.exception("Supabase authentication failed")
        raise HTTPException(status_code=503, detail="Authentication unavailable") from error

    if response is None or response.user is None:
        raise unauthorized

    # Share the connection pool and keep the PostgREST authorization header request-local.
    database = supabase_client()
    database.postgrest.auth(token)
    return response.user.id, database


@app.get("/api/py/index")
def health():
    return {"status": "ok"}


@app.get("/api/py/leaderboard", response_model=list[LeaderboardEntry])
def get_leaderboard(
    language: Language | None = None,
    mode: Mode | None = None,
    limit: Annotated[int, Query(ge=0, le=100)] = 50,
):
    try:
        return public_db.rpc(
            "codertype_leaderboard", {"lang": language, "mode_filter": mode, "lim": limit}
        ).execute().data
    except (APIError, RequestError) as error:
        logger.exception("Leaderboard lookup failed")
        raise HTTPException(status_code=503, detail="Leaderboard unavailable") from error


def is_missing_function(error: Exception) -> bool:
    return isinstance(error, APIError) and error.code in MISSING_FUNCTION


def legacy_board(language: Language | None, mode: Mode | None) -> list[dict]:
    rows = public_db.rpc(
        "codertype_leaderboard",
        {"lang": language, "mode_filter": mode, "lim": LEGACY_LIMIT},
    ).execute().data
    return [{**row, "rank": index + 1} for index, row in enumerate(rows)]


@app.get("/api/py/leaderboard/page", response_model=LeaderboardPage)
def get_leaderboard_page(
    timeframe: Timeframe = "all",
    language: Language | None = None,
    mode: Mode | None = None,
    page: Annotated[int, Query(ge=1, le=10000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 50,
):
    offset = (page - 1) * page_size
    result = {"page": page, "page_size": page_size, "timeframe": timeframe}
    try:
        try:
            rows = public_db.rpc("codertype_leaderboard_page", {
                "lang": language,
                "mode_filter": mode,
                "timeframe": timeframe,
                "lim": page_size,
                "off": offset,
            }).execute().data
        except APIError as error:
            if not is_missing_function(error):
                raise
            # Older database: serve the all-time top 100 from the legacy RPC.
            if timeframe != "all":
                return {**result, "entries": [], "total": None, "timeframes": ["all"]}
            board = legacy_board(language, mode)
            entries = board[offset:offset + page_size]
            total = len(board) if entries or page == 1 else None
            return {**result, "entries": entries, "total": total, "timeframes": ["all"]}
    except (APIError, RequestError) as error:
        logger.exception("Leaderboard lookup failed")
        raise HTTPException(status_code=503, detail="Leaderboard unavailable") from error

    total = rows[0]["total"] if rows else (0 if page == 1 else None)
    return {**result, "entries": rows, "total": total, "timeframes": TIMEFRAMES}


@app.get("/api/py/leaderboard/me", response_model=LeaderboardRank)
def get_leaderboard_rank(
    authenticated: Annotated[tuple[str, Client], Depends(authenticate)],
    timeframe: Timeframe = "all",
    language: Language | None = None,
    mode: Mode | None = None,
):
    user_id, database = authenticated
    try:
        try:
            rows = database.rpc("codertype_leaderboard_rank", {
                "lang": language, "mode_filter": mode, "timeframe": timeframe,
            }).execute().data
        except APIError as error:
            if not is_missing_function(error):
                raise
            if timeframe != "all":
                return {"entry": None, "total": None, "timeframes": ["all"]}
            profile = database.table("profiles").select("username").eq(
                "id", user_id
            ).limit(1).execute().data
            board = legacy_board(language, mode)
            username = profile[0]["username"] if profile else None
            entry = next((row for row in board if row["username"] == username), None)
            return {"entry": entry, "total": len(board), "timeframes": ["all"]}
    except (APIError, RequestError) as error:
        logger.exception("Leaderboard rank lookup failed")
        raise HTTPException(status_code=503, detail="Leaderboard unavailable") from error

    entry = rows[0] if rows else None
    return {"entry": entry, "total": entry["total"] if entry else None, "timeframes": TIMEFRAMES}


@app.post("/api/py/results", status_code=201)
def post_results(
    payload: ResultSubmission,
    authenticated: Annotated[tuple[str, Client], Depends(authenticate)],
):
    user_id, database = authenticated
    row = {"user_id": user_id, **payload.model_dump(mode="json", exclude_none=True)}
    results = database.table("results")
    try:
        if payload.run_id is None:
            results.insert(row, returning="minimal").execute()
        else:
            results.upsert(
                row,
                on_conflict="user_id,run_id",
                ignore_duplicates=True,
                returning="minimal",
            ).execute()
    except (APIError, RequestError) as error:
        logger.exception("Result save failed")
        raise HTTPException(status_code=503, detail="Could not save result") from error

    return {"success": True}

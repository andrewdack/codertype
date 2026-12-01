import asyncio
import json
import os
import unittest
from unittest.mock import patch

from httpx import ASGITransport, AsyncClient, Client, MockTransport, Response

ENV = {
    "NEXT_PUBLIC_SUPABASE_URL": "https://supabase.example.invalid",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "public-key",
}
with patch.dict(os.environ, ENV):
    from api import index

RANKED_ROW = {
    "rank": 1,
    "username": "example",
    "wpm": 81.25,
    "accuracy": 98,
    "language": "python",
    "mode": "30s",
    "created_at": "2026-12-01T03:00:00+00:00",
    "total": 120,
}


class ApiTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.result_requests = []
        self.leaderboard_body = None
        self.page_body = None
        self.rank_request = None
        self.board_rpc_missing = False
        self.enterContext(patch.dict(os.environ, ENV))
        transport = self.enterContext(Client(transport=MockTransport(self.supabase)))
        self.enterContext(patch.object(index, "http", transport))
        self.enterContext(patch.object(index, "public_db", index.supabase_client()))
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=index.app), base_url="http://test")
        )
        self.payload = {
            "wpm": 81.25,
            "accuracy": 98,
            "language": "python",
            "mode": "30s",
            "duration": 30.125,
            "run_id": "30dfaa0f-dc28-45dc-bb00-253981530384",
        }

    def supabase(self, request):
        bearer = request.headers["Authorization"]
        match request.url.path:
            case "/auth/v1/user":
                if bearer == "Bearer invalid":
                    return Response(403, json={"code": "bad_jwt", "message": "private detail"})
                return Response(200, json={
                    "id": bearer.removeprefix("Bearer "),
                    "app_metadata": {},
                    "user_metadata": {},
                    "aud": "authenticated",
                    "created_at": "2026-01-01T00:00:00Z",
                })
            case "/rest/v1/results":
                self.result_requests.append(request)
                return Response(201)
            case "/rest/v1/rpc/codertype_leaderboard":
                self.assertEqual(bearer, "Bearer public-key")
                self.leaderboard_body = json.loads(request.content)
                if self.leaderboard_body["mode_filter"] == "60s":
                    return Response(500, json={"code": "XX000", "message": "private detail"})
                return Response(200, json=[{
                    "username": "example",
                    "wpm": 81.25,
                    "accuracy": 98,
                    "language": "python",
                    "mode": "30s",
                }])
            case "/rest/v1/rpc/codertype_leaderboard_page" | "/rest/v1/rpc/codertype_leaderboard_rank":
                if self.board_rpc_missing:
                    return Response(404, json={
                        "code": "PGRST202", "message": "missing", "details": None, "hint": None,
                    })
                body = json.loads(request.content)
                if request.url.path.endswith("_rank"):
                    self.rank_request = request
                    if bearer == "Bearer unranked":
                        return Response(200, json=[])
                    return Response(200, json=[{**RANKED_ROW, "rank": 74, "username": "me"}])
                self.page_body = body
                if body["mode_filter"] == "60s":
                    return Response(500, json={"code": "XX000", "message": "private detail"})
                if body["off"] >= 100:
                    return Response(200, json=[])
                return Response(200, json=[{**RANKED_ROW, "rank": body["off"] + 1}])
            case "/rest/v1/profiles":
                return Response(200, json=[{"username": "example"}])
            case _:
                self.fail(f"Unexpected request: {request.url.path}")

    async def test_submission_uses_request_user_and_idempotent_insert(self):
        responses = await asyncio.gather(*[
            self.client.post(
                "/api/py/results",
                json={**self.payload, "user_id": "ignored"},
                headers={"Authorization": f"Bearer {user}"},
            )
            for user in ("user-one", "user-two", "user-one")
        ])

        for response in responses:
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json(), {"success": True})
        for request in self.result_requests:
            body = json.loads(request.content)
            self.assertEqual(
                body, {**self.payload, "user_id": request.headers["Authorization"][7:]}
            )
            self.assertEqual(request.url.params["on_conflict"], "user_id,run_id")
            self.assertIn("resolution=ignore-duplicates", request.headers["Prefer"])
        self.assertEqual(len(self.result_requests), 3)

    async def test_requires_authentication_and_valid_scores(self):
        self.assertEqual(
            (await self.client.post("/api/py/results", json=self.payload)).status_code, 401
        )
        response = await self.client.post(
            "/api/py/results", json=self.payload, headers={"Authorization": "Bearer invalid"}
        )
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {"detail": "Unauthorized"})

        response = await self.client.post(
            "/api/py/results",
            content=json.dumps({**self.payload, "wpm": float("nan")}),
            headers={"Authorization": "Bearer user-one", "Content-Type": "application/json"},
        )
        self.assertEqual(response.status_code, 422)
        self.assertEqual(self.result_requests, [])

    async def test_leaderboard_filters(self):
        response = await self.client.get("/api/py/leaderboard?language=python&mode=30s&limit=10")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()[0]["username"], "example")
        self.assertEqual(
            self.leaderboard_body, {"lang": "python", "mode_filter": "30s", "lim": 10}
        )
        self.assertEqual((await self.client.get("/api/py/leaderboard?limit=101")).status_code, 422)

    async def test_database_failure_returns_stable_error(self):
        with self.assertLogs(index.logger, level="ERROR"):
            response = await self.client.get("/api/py/leaderboard?mode=60s")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {"detail": "Leaderboard unavailable"})

    async def test_leaderboard_page_uses_timeframe_and_offset(self):
        response = await self.client.get(
            "/api/py/leaderboard/page?timeframe=daily&language=python&mode=30s&page=2&page_size=25"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.page_body, {
            "lang": "python", "mode_filter": "30s", "timeframe": "daily", "lim": 25, "off": 25,
        })
        body = response.json()
        self.assertEqual(body["total"], 120)
        self.assertEqual(body["timeframes"], ["all", "daily", "weekly"])
        self.assertEqual(body["entries"][0]["rank"], 26)
        self.assertEqual(body["entries"][0]["created_at"], "2026-12-01T03:00:00Z")
        self.assertNotIn("total", body["entries"][0])

        response = await self.client.get("/api/py/leaderboard/page?page=5")
        self.assertEqual(response.json()["entries"], [])
        self.assertIsNone(response.json()["total"])

        for query in ("page=0", "page_size=101", "timeframe=monthly", "mode=5s"):
            response = await self.client.get(f"/api/py/leaderboard/page?{query}")
            self.assertEqual(response.status_code, 422, query)

        with self.assertLogs(index.logger, level="ERROR"):
            response = await self.client.get("/api/py/leaderboard/page?mode=60s")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {"detail": "Leaderboard unavailable"})

    async def test_leaderboard_page_falls_back_to_legacy_rpc(self):
        self.board_rpc_missing = True
        response = await self.client.get("/api/py/leaderboard/page?language=python")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.leaderboard_body, {"lang": "python", "mode_filter": None, "lim": 100})
        body = response.json()
        self.assertEqual(body["timeframes"], ["all"])
        self.assertEqual(body["total"], 1)
        self.assertEqual(body["entries"][0]["rank"], 1)
        self.assertIsNone(body["entries"][0]["created_at"])

        response = await self.client.get("/api/py/leaderboard/page?page=2")
        self.assertEqual(response.json()["entries"], [])
        self.assertIsNone(response.json()["total"])

        response = await self.client.get("/api/py/leaderboard/page?timeframe=daily")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["entries"], [])
        self.assertEqual(response.json()["timeframes"], ["all"])

    async def test_leaderboard_rank_for_signed_in_user(self):
        self.assertEqual((await self.client.get("/api/py/leaderboard/me")).status_code, 401)

        response = await self.client.get(
            "/api/py/leaderboard/me?timeframe=weekly&mode=15s",
            headers={"Authorization": "Bearer user-one"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.rank_request.headers["Authorization"], "Bearer user-one")
        self.assertEqual(
            json.loads(self.rank_request.content),
            {"lang": None, "mode_filter": "15s", "timeframe": "weekly"},
        )
        body = response.json()
        self.assertEqual((body["entry"]["rank"], body["entry"]["username"]), (74, "me"))
        self.assertEqual(body["total"], 120)

        response = await self.client.get(
            "/api/py/leaderboard/me", headers={"Authorization": "Bearer unranked"}
        )
        self.assertEqual(response.json(), {"entry": None, "total": None, "timeframes": ["all", "daily", "weekly"]})

    async def test_leaderboard_rank_falls_back_to_legacy_rpc(self):
        self.board_rpc_missing = True
        response = await self.client.get(
            "/api/py/leaderboard/me", headers={"Authorization": "Bearer user-one"}
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual((body["entry"]["rank"], body["entry"]["username"]), (1, "example"))
        self.assertEqual(body["timeframes"], ["all"])

        response = await self.client.get(
            "/api/py/leaderboard/me?timeframe=daily", headers={"Authorization": "Bearer user-one"}
        )
        self.assertEqual(response.json(), {"entry": None, "total": None, "timeframes": ["all"]})

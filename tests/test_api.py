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


class ApiTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.result_requests = []
        self.leaderboard_body = None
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

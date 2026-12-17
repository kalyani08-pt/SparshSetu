"""Standalone offline authorization tests. Never connects to Clerk, Neon or OCR."""
import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
origin = "https://example.invalid"
os.environ.update(CLERK_JWT_KEY="test", CLERK_SECRET_KEY="fixture",
                  CLERK_AUTHORIZED_PARTIES=origin, SS_APPROVED_CLERK_IDS="first, owner")
pool = MagicMock()
sys.modules["database"] = SimpleNamespace(pool=pool)
sys.modules["dotenv"] = SimpleNamespace(load_dotenv=lambda *args: None)
sys.modules["clerk_backend_api"] = SimpleNamespace(
    AuthenticateRequestOptions=dict,
    authenticate_request=lambda req, opts: SimpleNamespace(
        is_signed_in=True, payload={"sub": req.headers["Authorization"].split()[-1], "azp": origin}))
for module in ("ocr_engine", "document_extractor", "document_merger", "pdf_generator"):
    sys.modules[module] = MagicMock()

from app import app


class Access(unittest.TestCase):
    def setUp(self):
        pool.reset_mock()
        self.client = app.test_client()

    def test_private_routes(self):
        routes = [(method, rule.rule.replace("<int:post_id>", "1"))
                  for rule in app.url_map.iter_rules()
                  if rule.rule.startswith("/api/") and rule.rule != "/api/health"
                  for method in rule.methods - {"OPTIONS", "HEAD"}]
        self.assertGreaterEqual(len(routes), 7)
        for method, path in routes:
            with self.subTest(path=path, method=method):
                self.assertEqual(self.client.open(path, method=method).status_code, 401)
                res = self.client.open(path, method=method, json={"user_id": "owner"},
                                       headers={"Authorization": "Bearer outsider"})
                self.assertEqual(res.status_code, 403)
                self.assertEqual(res.json["code"], "approval_required")
        pool.connection.assert_not_called()

    def test_approved_and_revoked(self):
        headers = {"Authorization": "Bearer owner"}
        response = self.client.post("/api/users/sync", json={"full_name":"Test","email":"test@example.invalid"}, headers=headers)
        self.assertEqual(response.status_code, 200)
        pool.connection.assert_called_once()
        for ids in ("", "owner2", "first"):
            with patch.dict(os.environ, SS_APPROVED_CLERK_IDS=ids):
                self.assertEqual(self.client.get("/api/posts", headers=headers).status_code, 403)
        pool.connection.assert_called_once()


if __name__ == "__main__":
    unittest.main()

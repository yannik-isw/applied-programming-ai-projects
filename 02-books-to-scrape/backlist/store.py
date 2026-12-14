"""Store: talk to the Supabase table through its REST interface."""

from __future__ import annotations

import os
from datetime import datetime, timezone
from pathlib import Path

import requests
from dotenv import load_dotenv

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
BATCH = 200


class StoreError(Exception):
    """A problem the user can act on. Never contains the key."""


class Store:
    def __init__(self, url: str, key: str, session: requests.Session | None = None):
        self.endpoint = f"{url.rstrip('/')}/rest/v1/books"
        self.session = session or requests.Session()
        self.session.headers["apikey"] = key
        if key.startswith("eyJ"):  # the older service_role keys also have to be sent as a token
            self.session.headers["Authorization"] = f"Bearer {key}"

    @classmethod
    def from_env(cls) -> "Store":
        load_dotenv(ENV_FILE)
        url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SECRET_KEY")
        if not url or not key:
            raise StoreError("No Supabase settings found. Run: python -m backlist setup")
        return cls(url, key)

    def _call(self, method: str, **options) -> requests.Response:
        try:
            response = self.session.request(method, self.endpoint, timeout=30, **options)
        except requests.RequestException as error:
            raise StoreError(f"Supabase can't be reached ({type(error).__name__}). Check SUPABASE_URL.") from None
        if response.status_code == 401:
            raise StoreError("Supabase does not accept this key. Copy the secret key again and repeat the setup.")
        if response.status_code == 403:
            raise StoreError("The key has no rights to the table. Run schema.sql in the SQL Editor.")
        if response.status_code == 404:
            raise StoreError("The table 'books' does not exist yet. Run schema.sql in the SQL Editor.")
        if not response.ok:
            raise StoreError(f"Supabase answered {response.status_code}: {response.text[:200]}")
        return response

    def count(self) -> int:
        response = self._call("GET", params={"select": "slug", "limit": 1}, headers={"Prefer": "count=exact"})
        return int(response.headers["Content-Range"].split("/")[1])  # for example "0-0/1000"

    def save(self, books: list[dict]) -> None:
        """Adds new books and updates known ones. "slug" is the primary key, so nothing is duplicated."""
        now = datetime.now(timezone.utc).isoformat()
        rows = [{**book, "last_seen": now} for book in books]
        for start in range(0, len(rows), BATCH):
            self._call(
                "POST",
                params={"on_conflict": "slug"},
                headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
                json=rows[start : start + BATCH],
            )

    def all(self) -> list[dict]:
        """Every row, sorted by title. Supabase sends at most 1000 rows per answer, so ask in parts."""
        rows: list[dict] = []
        while True:
            params = {"select": "*", "order": "title,slug", "limit": 500, "offset": len(rows)}
            part = self._call("GET", params=params).json()
            if not part:
                return rows
            rows += part

"""Ask for the Supabase settings, so the key never has to be typed into a file, a chat or a command."""

from __future__ import annotations

import os
from getpass import getpass
from urllib.parse import urlsplit

from .store import ENV_FILE, Store, StoreError


def clean_url(text: str) -> str:
    """Accepts the project address with or without a path and returns https://<ref>.supabase.co"""
    host = urlsplit(text.strip()).hostname or ""
    if not text.strip().startswith("https://") or not host.endswith(".supabase.co"):
        raise StoreError("The project URL should look like https://abcdefgh.supabase.co")
    return f"https://{host}"


def check_key(text: str) -> str:
    key = text.strip()
    if key.startswith("sb_publishable_"):
        raise StoreError("That is the publishable key. This project needs the secret key.")
    if not key.startswith(("sb_secret_", "eyJ")):
        raise StoreError("That doesn't look like a Supabase secret key (it starts with sb_secret_).")
    return key


def save_settings(url: str, key: str) -> None:
    # The file is created readable for its owner only, before the key is written to it.
    ENV_FILE.unlink(missing_ok=True)
    with os.fdopen(os.open(ENV_FILE, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as file:
        file.write(f"SUPABASE_URL={url}\nSUPABASE_SECRET_KEY={key}\n")


def run() -> None:
    url = clean_url(input("Project URL: "))
    key = check_key(getpass("Secret key (stays hidden while you paste it): "))
    save_settings(url, key)
    print(f"Saved. Connection works, the table has {Store(url, key).count()} rows.")

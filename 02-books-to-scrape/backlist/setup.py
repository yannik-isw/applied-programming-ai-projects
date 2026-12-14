"""Ask for the Supabase settings, so the key never has to be typed into a file, a chat or a command."""

from __future__ import annotations

import os
import re
from getpass import getpass
from urllib.parse import urlsplit

from .store import ENV_FILE, Store, StoreError


def clean_url(text: str) -> str:
    """Accepts the project address, or the address of the project's dashboard page in the browser."""
    parts = urlsplit(text.strip())
    host = parts.hostname or ""
    dashboard = re.match(r"/dashboard/project/([a-z0-9]+)", parts.path)
    if parts.scheme == "https" and host == "supabase.com" and dashboard:
        return f"https://{dashboard.group(1)}.supabase.co"
    if parts.scheme == "https" and host.endswith(".supabase.co"):
        return f"https://{host}"
    raise StoreError("That is not a project address. It looks like https://abcdefgh.supabase.co")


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


def ask(question: str, read, check) -> str:
    """Repeats a question until the answer is usable."""
    while True:
        try:
            return check(read(question))
        except StoreError as error:
            print(f"  {error}\n  Please try again, or press Ctrl+C to stop.\n")


def run() -> None:
    print("Two values from your Supabase project are needed.\n")
    print("1 of 2: the project URL, or the address your browser shows while the project is open.")
    url = ask("Paste the address and press Enter: ", input, clean_url)
    print(f"  Using {url}\n")
    print("2 of 2: the secret key (Project Settings, API Keys, starts with sb_secret_).")
    key = ask("Paste the key and press Enter (it stays invisible): ", getpass, check_key)
    save_settings(url, key)
    print(f"\nSaved. Connection works, the table has {Store(url, key).count()} rows.")

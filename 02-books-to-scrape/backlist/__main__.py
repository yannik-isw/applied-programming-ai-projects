"""Commands: python -m backlist [setup | check | preview | collect | page | all]"""

from __future__ import annotations

import argparse
import sys

import requests

from . import page, setup
from .scrape import crawl
from .store import Store, StoreError

COMMANDS = {
    "setup": "ask for the Supabase settings and store them in .env",
    "check": "test the connection and count the stored books",
    "preview": "show the books of the first page, without a database",
    "collect": "scrape all books and save them in Supabase",
    "page": "write the stored books into web/books.js",
    "all": "collect, then page",
}


def collect(store: Store) -> None:
    books: list[dict] = []
    for number, found in enumerate(crawl(), start=1):
        books += found
        print(f"\rPage {number}: {len(books)} books", end="", flush=True)
    print()
    if not books:
        raise StoreError("The shop returned no books, so nothing was saved.")
    store.save(books)
    print(f"Saved. The table has {store.count()} rows.")


def publish(store: Store) -> None:
    rows = store.all()
    target = page.write_page(rows)
    print(f"Wrote {len(rows)} books to {target.parent.name}/{target.name}. Open web/index.html to see them.")


def main() -> int:
    overview = "\n".join(f"  {name:<9}{text}" for name, text in COMMANDS.items())
    parser = argparse.ArgumentParser(
        prog="python -m backlist", epilog=overview, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("command", choices=COMMANDS, metavar="command")
    command = parser.parse_args().command
    try:
        if command == "setup":
            setup.run()
        elif command == "preview":
            for book in next(crawl()):
                print(f"{'*' * book['stars']:<5}  £{book['price_gbp']:>5}  {book['title']}")
        else:
            store = Store.from_env()
            if command == "check":
                print(f"Connection works, the table has {store.count()} rows.")
            if command in ("collect", "all"):
                collect(store)
            if command in ("page", "all"):
                publish(store)
    except (StoreError, ValueError, requests.RequestException) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    except (KeyboardInterrupt, EOFError):
        print("\nStopped.", file=sys.stderr)
        return 130
    return 0


if __name__ == "__main__":
    sys.exit(main())

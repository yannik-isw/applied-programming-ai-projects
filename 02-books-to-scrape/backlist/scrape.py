"""Collect: read every catalogue page of the shop and turn it into plain dictionaries."""

from __future__ import annotations

import re
import time
from collections.abc import Iterator
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup, Tag
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

START = "https://books.toscrape.com/"
PAUSE = 0.2  # seconds between two pages
STARS = {"One": 1, "Two": 2, "Three": 3, "Four": 4, "Five": 5}


def polite_session() -> requests.Session:
    """A connection that says what it is and retries short server problems."""
    session = requests.Session()
    session.headers["User-Agent"] = "backlist-course-project/1.0 (educational scraper)"
    retry = Retry(total=3, backoff_factor=1, status_forcelist=(429, 500, 502, 503, 504))
    session.mount("https://", HTTPAdapter(max_retries=retry))
    return session


def shop_url(page: str, link: str) -> str:
    """Makes a relative link complete. Only addresses inside the shop are accepted, because they become links."""
    url = urljoin(page, link)
    if not url.startswith(START):
        raise ValueError("link leads away from the shop")
    return url


def read_book(card: Tag, page: str) -> dict:
    """One <article class="product_pod"> becomes one row for the database."""
    link = card.select_one("h3 a")
    page_url = shop_url(page, link["href"])
    price = re.search(r"\d+\.\d{2}", card.select_one(".price_color").text)
    # The rating only exists as a CSS class, for example class="star-rating Three".
    word = next(name for name in card.select_one(".star-rating")["class"] if name in STARS)
    return {
        "slug": page_url.split("/")[-2],
        "title": link["title"],  # the visible text is cut off with "..."
        "price_gbp": price.group(),  # stays text: the database turns it into an exact numeric
        "stars": STARS[word],
        "in_stock": "in stock" in card.select_one(".availability").text.lower(),
        "page_url": page_url,
        "cover_url": shop_url(page, card.select_one("img")["src"]),
    }


def read_page(html: bytes, page: str) -> tuple[list[dict], str | None]:
    """Returns the books on a page and the address of the next page (None on the last one)."""
    # Bytes, not text: the server does not name a charset in its header, but the page itself does.
    soup = BeautifulSoup(html, "html.parser")
    books = []
    for position, card in enumerate(soup.select("article.product_pod"), start=1):
        try:
            books.append(read_book(card, page))
        except (AttributeError, KeyError, StopIteration, TypeError, ValueError) as error:
            raise ValueError(f"Book {position} on {page} does not look as expected") from error
    following = soup.select_one("li.next a")
    return books, shop_url(page, following["href"]) if following else None


def crawl(start: str = START, pause: float = PAUSE) -> Iterator[list[dict]]:
    """Follows the "next" links and yields the books page by page."""
    page: str | None = start
    with polite_session() as session:
        while page:
            response = session.get(page, timeout=15)
            response.raise_for_status()
            books, page = read_page(response.content, page)
            yield books
            if page:
                time.sleep(pause)

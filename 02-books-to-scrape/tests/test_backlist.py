"""Run with: python -m unittest. Uses two saved pages, so neither the shop nor Supabase is contacted."""

import unittest
from pathlib import Path
from unittest.mock import MagicMock

from backlist.page import to_script
from backlist.scrape import START, read_page
from backlist.setup import check_key, clean_url
from backlist.store import Store, StoreError

PAGES = Path(__file__).parent / "pages"
LAST = "https://books.toscrape.com/catalogue/page-50.html"


def answer(status=200, body=None, headers=None):
    response = MagicMock(status_code=status, ok=status < 400, headers=headers or {}, text="")
    response.json.return_value = body
    return response


def store_with(*answers):
    session = MagicMock(headers={})
    session.request.side_effect = answers
    return Store("https://demo.supabase.co/", "sb_secret_placeholder", session), session


class Scraping(unittest.TestCase):
    def test_first_book(self):
        books, following = read_page((PAGES / "first.html").read_bytes(), START)
        self.assertEqual(len(books), 20)
        self.assertEqual(
            books[0],
            {
                "slug": "a-light-in-the-attic_1000",
                "title": "A Light in the Attic",
                "price_gbp": "51.77",
                "stars": 3,
                "in_stock": True,
                "page_url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
                "cover_url": "https://books.toscrape.com/media/cache/2c/da/2cdad67c44b002e7ead0cc35693c0e8b.jpg",
            },
        )
        self.assertEqual(following, "https://books.toscrape.com/catalogue/page-2.html")

    def test_long_titles_are_complete(self):
        books, _ = read_page((PAGES / "first.html").read_bytes(), START)
        self.assertFalse([book["title"] for book in books if book["title"].endswith("...")])

    def test_last_page_has_no_next_page(self):
        books, following = read_page((PAGES / "last.html").read_bytes(), LAST)
        self.assertEqual(len(books), 20)
        self.assertIsNone(following)

    def test_changed_html_is_reported(self):
        with self.assertRaisesRegex(ValueError, "Book 1 on"):
            read_page(b'<article class="product_pod"><h3><a href="x/y">?</a></h3></article>', START)

    def test_links_must_stay_in_the_shop(self):
        html = (PAGES / "first.html").read_text(encoding="utf-8")
        for bad in ("javascript:alert(1)", "https://example.com/a/b"):
            changed = html.replace("catalogue/a-light-in-the-attic_1000/index.html", bad)
            with self.assertRaisesRegex(ValueError, "Book 1 on"):
                read_page(changed.encode(), START)


class Storing(unittest.TestCase):
    def test_count_reads_the_total(self):
        store, _ = store_with(answer(206, headers={"Content-Range": "0-0/1000"}))
        self.assertEqual(store.count(), 1000)

    def test_save_updates_by_slug_in_batches(self):
        store, session = store_with(*[answer(201)] * 3)
        store.save([{"slug": str(number)} for number in range(450)])
        calls = session.request.call_args_list
        self.assertEqual([len(call.kwargs["json"]) for call in calls], [200, 200, 50])
        self.assertEqual(calls[0].kwargs["params"], {"on_conflict": "slug"})
        self.assertIn("merge-duplicates", calls[0].kwargs["headers"]["Prefer"])
        self.assertNotIn("first_seen", calls[0].kwargs["json"][0])

    def test_all_continues_until_nothing_is_left(self):
        store, session = store_with(answer(body=[{"slug": "a"}, {"slug": "b"}]), answer(body=[{"slug": "c"}]), answer(body=[]))
        self.assertEqual(len(store.all()), 3)
        self.assertEqual([call.kwargs["params"]["offset"] for call in session.request.call_args_list], [0, 2, 3])

    def test_errors_never_show_the_key(self):
        for status in (401, 403, 404, 500):
            store, _ = store_with(answer(status))
            with self.assertRaises(StoreError) as caught:
                store.count()
            self.assertNotIn("placeholder", str(caught.exception))


class Settings(unittest.TestCase):
    def test_url_is_cleaned(self):
        self.assertEqual(clean_url(" https://abc.supabase.co/rest/v1/ "), "https://abc.supabase.co")
        self.assertEqual(clean_url("https://supabase.com/dashboard/project/abc/settings"), "https://abc.supabase.co")
        for wrong in ("abc.supabase.co", "https://supabase.com/dashboard", "http://abc.supabase.co", "https://example.com", ""):
            with self.assertRaises(StoreError):
                clean_url(wrong)

    def test_only_secret_keys_are_accepted(self):
        self.assertEqual(check_key(" sb_secret_placeholder\n"), "sb_secret_placeholder")
        for wrong in ("sb_publishable_placeholder", "password", ""):
            with self.assertRaises(StoreError):
                check_key(wrong)


class Publishing(unittest.TestCase):
    def test_script_contains_date_and_books(self):
        row = {"title": 'A "quoted" title', "price_gbp": 5.5, "stars": 1, "in_stock": True, "page_url": "p",
               "cover_url": "c", "slug": "s", "last_seen": "2026-01-02T03:04:05+00:00"}
        script = to_script([row])
        self.assertIn('updated: "2026-01-02"', script)
        self.assertIn('"A \\"quoted\\" title"', script)
        self.assertNotIn("slug", script)


if __name__ == "__main__":
    unittest.main()

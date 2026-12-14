# Backlist: Books to Scrape with Supabase

A Python program that reads all 1,000 books of [books.toscrape.com](https://books.toscrape.com), stores them in a Supabase database and shows them in a catalogue you can search and filter.

![Catalogue with search, star and price filters](docs/screenshot.jpg)

## Purpose

The assignment had three parts, and each has its own file:

```
books.toscrape.com  ->  scrape.py  ->  store.py  ->  Supabase  ->  page.py  ->  web/index.html
                        collect         store                       present
```

| File | Content |
|---|---|
| `backlist/scrape.py` | Reads the catalogue pages and extracts the books |
| `backlist/store.py` | Saves books in Supabase and reads them back |
| `backlist/page.py` | Writes the stored books into `web/books.js` |
| `backlist/setup.py` | Asks for the Supabase settings and saves them in `.env` |
| `backlist/__main__.py` | The commands |
| `schema.sql` | Creates the database table |
| `web/` | The catalogue page. `books.js` is generated, the other files are written by hand |
| `tests/` | Automated tests with two saved pages of the shop |

## Data collection

books.toscrape.com is a practice shop made for learning web scraping. Prices and ratings are invented. It has no API, so the program downloads the 50 catalogue pages and reads the HTML with Beautiful Soup. It starts on the first page and follows the **next** link until there is none.

| Field | Where it is found |
|---|---|
| Title | In the `title` attribute of the link, because the visible text is shortened |
| Price | In the text of `.price_color`, for example `£51.77` |
| Stars | In a CSS class, for example `star-rating Three` |
| Availability | In the text of `.availability` |
| Product page and cover | In relative links, which are turned into full addresses |

The program waits 0.2 seconds between pages, says in its User-Agent that it is an educational scraper and repeats a request up to three times if the server has a problem. The shop has no `robots.txt`. If a book does not look as expected, the program stops and names the page, so wrong data is never saved. One run takes about 25 seconds.

## Data persistence

The books are stored in the table `books` of a PostgreSQL database at [Supabase](https://supabase.com).

| Column | Type | Meaning |
|---|---|---|
| `slug` | text, primary key | Last part of the product address, for example `a-light-in-the-attic_1000` |
| `title` | text | Full title |
| `price_gbp` | numeric(6,2) | Price in pounds, exact to the penny |
| `stars` | smallint, 1 to 5 | Rating |
| `in_stock` | boolean | Available or not |
| `page_url`, `cover_url` | text | Addresses of the product page and the cover |
| `first_seen` | timestamptz | When the book was saved for the first time |
| `last_seen` | timestamptz | When the last run found it |

- **Why a database:** it checks types and limits, can be used by other programs and keeps the data between runs. Supabase provides PostgreSQL without a server of my own.
- **Why `slug` is the key:** it is unique in the shop, while titles can repeat. Saving uses an upsert. A known book is updated, a new one is added, and nothing is duplicated.
- **Why the table is closed:** row level security is on and the public roles have no rights. Only the secret key can read and write. It is stored in `.env`, which Git ignores.

`web/books.js` is a copy of the table for the page. It is part of the repository so that the catalogue can be opened without a Supabase account.

## User interaction

Open `web/index.html` with a double-click.

- **Search** filters titles while you type. The `/` key jumps to the search field.
- **Stars** can be combined, for example 4 and 5. The numbers show how many books match.
- **Price up to** sets the highest price. The bars show how many books there are in each £5 step.
- **Sort by** title, price or stars.
- The line at the top shows number, average price, average rating and lowest price of the books currently listed.
- A click on a title opens the book in the shop. **Dark** or **Light** changes the colours.

The program itself is used in the terminal:

| Command | Effect | Supabase needed |
|---|---|---|
| `python -m backlist preview` | Shows the 20 books of the first page | No |
| `python -m backlist setup` | Asks for the Supabase settings | Yes |
| `python -m backlist check` | Tests the connection and counts the books | Yes |
| `python -m backlist collect` | Collects all books and saves them | Yes |
| `python -m backlist page` | Writes the catalogue page from the database | Yes |
| `python -m backlist all` | `collect`, then `page` | Yes |

## Setup

To look at the result, open `web/index.html`. To run the program you need Python 3.9 or newer and a free [Supabase](https://supabase.com) account.

**1. Install**

```bash
cd 02-books-to-scrape
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

This installs `requests` (downloads), `beautifulsoup4` (reading HTML) and `python-dotenv` (reading `.env`).

**2. Create the table.** Make a project on supabase.com. Open **SQL Editor**, paste the content of `schema.sql` and press **Run**.

**3. Enter the settings**

```bash
python -m backlist setup
```

The program asks for two values from the Supabase dashboard:

- the project URL, for example `https://abcdefgh.supabase.co`
- a secret key from **Project Settings**, **API Keys**. It starts with `sb_secret_` and stays hidden while you paste it.

It writes them to `.env`, which only your user account can read. You can also copy `.env.example` to `.env` and fill it in yourself. Never commit `.env`.

**4. Run**

```bash
python -m backlist all
```

**Tests** run without Supabase and without the shop:

```bash
python -m unittest
```

## Learning

**What the project taught.** Information on a web page is often not where you see it. The rating is a word in a CSS class and the full title is in an attribute, so reading the HTML comes before writing code. The second lesson is that a good primary key makes a program safe to repeat. Because the database knows a book by its `slug`, the same run can be started again without any extra checks.

**A challenge.** The shop does not tell which character set it uses in its response header. The `requests` library then guesses, and `£` becomes `Â£`. The page does name its character set inside the HTML. The program therefore passes the raw bytes to Beautiful Soup, which reads that information itself.

**A second challenge.** The catalogue should open with a double-click, but browsers do not let a local page load a JSON file. `page.py` therefore writes the data as a small script that the page can include.

## Limitations and assistance

- Only the catalogue pages are read. Category, description and number of copies, which are on the product pages, are not collected.
- Every book in the practice shop is in stock, so the column `in_stock` has the same value everywhere.
- A book that disappears from the shop stays in the table. Its `last_seen` date no longer changes.
- The catalogue page is a copy of the database. After a new run it is updated with `python -m backlist page`.
- Cover pictures are loaded from books.toscrape.com, so they need an internet connection.
- The tests use saved pages and a simulated Supabase. The real connection is checked with `python -m backlist check`.

**AI tools.** [Claude Code](https://claude.com/claude-code) wrote the code, the tests and this documentation from my instructions. It also ran the tests and the [audit](AUDIT.md).

**Reference.** A fellow student's finished scraper defined the scope: the collected fields, Supabase and the functions of the catalogue are the same. I had contributed the page-by-page collection to that project. Following the **next** link is the same idea, but the code here was written new.

**External content.** Data and covers come from [books.toscrape.com](https://books.toscrape.com). Libraries: [Requests](https://requests.readthedocs.io), [Beautiful Soup](https://www.crummy.com/software/BeautifulSoup/) and [python-dotenv](https://pypi.org/project/python-dotenv/).

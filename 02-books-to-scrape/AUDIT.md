# Publication audit: Backlist (Books to Scrape)

This file records how the project was checked before publication, what was found and what was changed. It contains no secret values and no personal contact details.

- **Tool:** Claude Code, run in the project folder. The same assistant had written the code, so this is not an independent review.
- **Prompt:** the audit prompt from the submission guidelines, unchanged.
- **Audit 1:** 14 December 2026, read-only.
- **Audit 2:** 14 December 2026, the same checks after the fixes.
- **Audit 3:** 14 December 2026, after publication, without a GitHub login.

## What was checked

| Area | How it was checked |
|---|---|
| Git | `git status --ignored`, list and size of all tracked files |
| Secrets | Search for key formats (Supabase, GitHub, AWS, JWT, private keys, database addresses) in all files and in every commit. Only file names were printed |
| Suspicious words | Files containing words such as password, secret or token, each match reviewed |
| Personal data | Email addresses, local paths and names in files, author data of all commits, metadata of all images |
| Exclusions | `git check-ignore` with 19 typical local files, such as `.env`, `.venv`, `node_modules`, `.DS_Store`, logs and packed extensions |
| Code | Places where outside data becomes a link, a picture or HTML, and all servers that are contacted |
| Setup | Dependencies, example configuration, instructions |
| README | Required sections, and whether every linked file exists |

## Audit 1: findings and decisions

"Confirmed" means the point was verified in the files. "Possible" means it depends on judgement or circumstances.

| # | Finding | Type | Action needed? | Decision and reason |
|---|---|---|---|---|
| 1 | No secrets in files or commits. `.env.example` contains placeholders only | Confirmed, fine | No | |
| 2 | Words such as secret appear in the setup code, the documentation, the tests and 16 book titles | Confirmed, harmless | No | Each match was reviewed. The tests use invented values |
| 3 | No personal data. Commits use the GitHub noreply address | Confirmed, fine | No | |
| 4 | Product and cover addresses from the shop were stored and shown as links without a check. A manipulated page could have placed a `javascript:` link in the catalogue | Confirmed | Yes | The catalogue is public, so it must only contain links to the shop |
| 5 | The rule that ignores `.env` was only in the main folder. Someone who copies this folder alone would lose the protection of the key | Confirmed | Yes | A second `.gitignore` in this folder |
| 6 | `.gitignore` missed `env/`, `coverage/` and `Thumbs.db` | Confirmed, minor | Yes | Added |
| 7 | `docs/screenshot.jpg`, `web/books.js` and `AUDIT.md` were mentioned in the README but missing | Confirmed | Yes | The database was not connected at that time. Added afterwards |
| 8 | `web/books.js` is a generated file that is meant to be published | Possible | No | Kept on purpose, so the result can be seen without a Supabase account |
| 9 | `tests/pages/` contains two saved pages of the shop | Possible | No | Needed for tests without a connection. The shop is a practice site. The pages contain no session data |
| 10 | Only direct dependencies have fixed versions | Possible | No | Acceptable for three small, well-known libraries |
| 11 | During setup, after Audit 1, the Supabase secret key was pasted at the visible terminal prompt. The AI assistant could read it there | Confirmed, outside the repository | Yes | A key that was visible has to be treated as leaked and must be replaced |

## Fixes

| Finding | What was changed |
|---|---|
| 4 | `shop_url()` in `scrape.py` accepts only addresses that start with the shop's own address. A new test covers `javascript:` and foreign addresses |
| 5 | `02-books-to-scrape/.gitignore` added |
| 6 | Rules added to the `.gitignore` of the repository |
| 7 | All 1,000 books collected, catalogue and screenshot added, `AUDIT.md` written |
| 11 | A new key was created, saved with `python -m backlist setup` and tested: the connection works. The old key was then deleted in the Supabase dashboard |

## Audit 2: check after the fixes

| Check | Result |
|---|---|
| Secret formats in files and commits | None |
| The actual key and the project address, searched in every commit | Not found |
| `.env` | Ignored, never committed, readable for its owner only |
| Emails, local paths, names | None |
| Commit addresses | Only the GitHub noreply address |
| 19 typical local files | All ignored |
| Image metadata | No EXIF data |
| README | All seven sections present |
| Access to the table without a key | Refused (401) |
| Two complete runs, one after the other | 1,000 rows after each run, no duplicates |
| Automated tests (run separately, because the audit itself runs no code) | 12 of 12 pass, with Python 3.14 and Python 3.9 |

## Audit 3: check after publication

Done with a fresh copy of the public repository and without a GitHub login.

| Check | Result |
|---|---|
| Repository page and the three project folders | Open (HTTP 200) |
| Screenshots used in the READMEs | Open (HTTP 200) |
| Branches | Only `main`, same commit as the local copy |
| `.env`, virtual environments, caches, `.DS_Store` | Not present |
| Secret formats in all files and commits | None |
| Email addresses and local paths | None. Commits use the GitHub noreply address |
| Links to files in the README | All exist |
| Installation and automated tests in the fresh copy | Work as described, all tests pass |

## Remaining points

- The catalogue is a copy of the database from 14 December 2026.
- Cover pictures are loaded from the shop, which therefore sees the visitor's IP address.

## What could not be verified

- Access to the table with the public (publishable) key. `schema.sql` removes its rights, but this was not tested.
- Whether the old Supabase key is refused. It was deleted in the dashboard but not tested again.
- Settings in the Supabase dashboard apart from the table.
- Whether the cover pictures may be used outside the practice shop.
- Secrets in formats the search does not know.

Finding no further issues does not prove that the project is safe.

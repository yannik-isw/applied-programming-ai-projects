# Publication audit: Airtime (TVmaze API)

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
| 1 | No secrets in files or commits. The API needs no key | Confirmed, fine | No | |
| 2 | No personal data. Commits use the GitHub noreply address | Confirmed, fine | No | |
| 3 | `.gitignore` missed `env/`, `coverage/` and `Thumbs.db` | Confirmed, minor | Yes | Added |
| 4 | The README linked to `AUDIT.md`, which did not exist yet | Confirmed | Yes | This file was written |
| 5 | Links and pictures from the API are only used if they are http or https addresses. Summaries are reduced to their text, and nothing is inserted as HTML | Confirmed, fine | No | Already covered by a test |
| 6 | TVmaze data requires attribution (CC BY-SA 4.0) | Confirmed, fine | No | Source and licence are linked at the bottom of every page and in the README |
| 7 | `docs/today.jpg` shows small posters that belong to their studios | Possible | No | The screenshot only documents the app. The README names the owners |
| 8 | The page has no content security policy | Possible | No | Nothing from outside is run or inserted as HTML. A policy in a file opened by double-click behaves differently between browsers |
| 9 | The chart has no keyboard access to single episodes | Possible | No | The table below the chart lists the values per season. Stated as a limitation in the README |

## Fixes

| Finding | What was changed |
|---|---|
| 3 | Rules added to the `.gitignore` of the repository |
| 4 | `AUDIT.md` written |

## Audit 2: check after the fixes

| Check | Result |
|---|---|
| Secret formats in files and commits | None |
| Emails, local paths, names | None |
| Commit addresses | Only the GitHub noreply address |
| 19 typical local files | All ignored |
| Servers in the code | Only api.tvmaze.com is contacted. Other addresses are links or test values |
| Image metadata | No EXIF data |
| README | All seven sections present |
| Automated tests (run separately, because the audit itself runs no code) | 9 of 9 pass |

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

- The list of shows exists in one browser only.
- There is no automated test for the page in the repository. It was tested with a separate script and in the browser.

## What could not be verified

- Safari and Firefox.
- The licence of every single picture that TVmaze delivers.
- Secrets in formats the search does not know.

Finding no further issues does not prove that the project is safe.

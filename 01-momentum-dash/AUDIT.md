# Publication audit: Vernissage (Momentum Dash replica)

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
| 1 | No secrets in files or commits. No service needs a key | Confirmed, fine | No | |
| 2 | No personal data. Commits use the GitHub noreply address, and the screenshot shows the default name Ricardo | Confirmed, fine | No | |
| 3 | The manifest did not limit which servers the page may contact | Confirmed | Yes | A content security policy is a small change and limits the damage if a mistake is ever made in the code |
| 4 | `.gitignore` missed `env/`, `coverage/` and `Thumbs.db` | Confirmed, minor | Yes | Added |
| 5 | The README linked to `AUDIT.md`, which did not exist yet | Confirmed | Yes | This file was written |
| 6 | Links and pictures come from the museum's answer. They are only used if they are https addresses of clevelandart.org, and no text is inserted as HTML | Confirmed, fine | No | Already covered by a test |
| 7 | Only the permissions `storage` and `search` are requested | Confirmed, fine | No | Both are needed and explained in the README |
| 8 | The museum and Open-Meteo see the IP address, and Open-Meteo sees the chosen city | Possible | No | This cannot be avoided when using a web service. It is explained in the README |
| 9 | Name, focus and tasks are stored without encryption | Possible | No | Normal for extension storage. It is stated in the README |
| 10 | The name Momentum is used in the README | Possible | No | It names the assignment. Name, icon, design and code are different |

## Fixes

| Finding | What was changed |
|---|---|
| 3 | Policy in `manifest.json`: own scripts and styles, pictures from the museum, requests to the museum and Open-Meteo. The installed extension was tested again in Chromium: painting, weather, tasks, syncing between tabs, change of day and search work |
| 4 | Rules added to the `.gitignore` of the repository |
| 5 | `AUDIT.md` written |

## Audit 2: check after the fixes

| Check | Result |
|---|---|
| Secret formats in files and commits | None |
| Emails, local paths, names | None |
| Commit addresses | Only the GitHub noreply address |
| 19 typical local files | All ignored |
| Servers in the code | The museum, Open-Meteo and DuckDuckGo. DuckDuckGo is only used for searches when the page is opened outside Chrome's extension system. The other addresses appear in tests |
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

- Large paintings load slowly on slow connections.
- There is no automated test for the page in the repository. It was tested with a separate script and in the browser.

## What could not be verified

- The extension in the branded Google Chrome. The tests ran in Chromium (Chrome for Testing), which uses the same extension system.
- Edge, Brave and other browsers.
- Whether the museum's CC0 information is correct for every painting.
- Secrets in formats the search does not know.

Finding no further issues does not prove that the project is safe.

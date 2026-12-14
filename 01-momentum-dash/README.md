# Vernissage: a Momentum Dash replica

A Chrome extension that replaces the new tab page. Every day it hangs a different landscape painting from the Cleveland Museum of Art.

![New tab with a painting, the clock, today's focus, the task list and a museum label](docs/screenshot.jpg)

## Purpose

The assignment was my own version of the [Momentum Dash](https://momentumdash.com) extension. Vernissage keeps its idea, a calm new tab that reminds you what matters today, and shows:

- a painting of the day with a museum label (artist, title, year, link)
- clock and greeting
- one focus for the day, which is gone the next morning
- a task list
- the weather in a city you choose
- a quote of the day with its source
- a search field

It is written in HTML, CSS and JavaScript for Manifest V3. There is no framework, no build step and no API key.

| File | Content |
|---|---|
| `manifest.json` | Name, permissions and the instruction to replace the new tab |
| `newtab.html`, `newtab.css` | The page and its design |
| `js/app.js` | Connects the page with the stored data and the services |
| `js/core.js` | Calculations such as the day, the greeting and the choice of paintings |
| `js/store.js` | Reading and writing stored data |
| `js/services.js` | Requests to the museum and the weather service |
| `js/quotes.js` | 27 quotes from works in the public domain |
| `tests/core.test.js` | Automated tests for `core.js` |

## Data collection

| Source | What is requested | How often |
|---|---|---|
| [Cleveland Museum of Art Open Access API](https://openaccess-api.clevelandart.org/) | A list of landscape paintings that are free to use (CC0) | Once every 30 days |
| The museum's image server | The painting of the day, first small, then large | When a new tab opens, unless the browser still has it |
| [Open-Meteo](https://open-meteo.com) geocoding | The coordinates of the city you typed | When you change the city |
| [Open-Meteo](https://open-meteo.com) forecast | Temperature, weather code, low, high and chance of rain | At most every 30 minutes |

The museum sends several hundred works. `toPaintings()` keeps those that are wide enough for a screen, at least 2,400 pixels wide and from one of three painting departments. 64 paintings were left in December 2026. The number of the current day selects one of them, so all tabs show the same painting until midnight.

The museum and Open-Meteo see your IP address, as every website does. Open-Meteo also receives the coordinates of the chosen city. Your name, focus and tasks are never sent anywhere. The browser's location is not used.

## Data persistence

Everything is stored with `chrome.storage.local`, in your browser profile on your computer.

| Key | Content | Why it is stored |
|---|---|---|
| `settings` | Name, city, clock format, visible parts | To keep your choices |
| `focus` | Text, done or not, date | The date decides whether it is still today's focus |
| `tasks` | Text and state of each task | So tasks survive closing the browser |
| `paintings` | The 64 paintings and the date of the request | So the museum is asked once a month |
| `skip` | How often you asked for another painting today | So all tabs agree on the painting |
| `report` | The last weather and its time | For the 30 minute limit and for times without a connection |

`chrome.storage.local` was chosen because all tabs of the extension share it and Chrome reports every change. A task ticked in one tab is ticked in the others at once. Removing the extension deletes the data. It is not encrypted.

## User interaction

1. Open a new tab and type your name.
2. Type what matters most today and press Enter. Tick it when it is done, or press **Change**.
3. Open **Tasks** to add, tick or remove tasks. The button shows how many are open.
4. Press **Set a city for the weather** at the top left. Afterwards this button shows the weather, and a click opens the details.
5. Type into **Search the web** to use the search engine you selected in Chrome.
6. Open **Settings** to change name and city, hide parts of the page, switch to a 12-hour clock, see another painting or delete all data.

`Esc` or a click next to a panel closes it.

## Setup

You need Chrome 120 or newer. Other Chromium browsers should work but were not tested. There is nothing to install or configure.

1. Download the repository (green **Code** button, **Download ZIP**) and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Press **Load unpacked** and select the folder `01-momentum-dash`.
4. Open a new tab. If Chrome asks, choose to keep the changed page.

The extension asks for two permissions. `storage` saves your data and `search` passes a search to your search engine. It cannot read the websites you visit. A content security policy in the manifest limits the page to its own scripts and to the museum and weather servers.

To run the tests you need [Node.js](https://nodejs.org) 22 or newer:

```bash
cd 01-momentum-dash
npm test
```

## Learning

**What the project taught.** An extension is an ordinary web page plus a manifest. The manifest decides what the page may do, so leaving out a permission is the simplest protection. The second lesson is about time. "Once per day" sounds trivial, but a day starts at local midnight, has 23 or 25 hours when the clocks change, and a tab can stay open across it. `dayIndex()` therefore counts calendar days, and the tests cover midnight and both clock changes.

**A challenge.** The first plan was to use paintings from the Art Institute of Chicago. Its API answered, but its image server refused the requests with error 403. Working around that block would have been wrong, so a second museum was tried. The Cleveland Museum of Art offers the same kind of data under CC0 and delivers the images. Testing both the data and the images before writing code saved a rewrite.

**A second challenge.** `chrome.storage` does not exist when the page is opened as a normal website during development. `store.js` hides this difference and uses `localStorage` in that case. The final tests ran in a real Chromium with the extension installed, because only there can syncing between tabs and the search permission be checked.

## Limitations and assistance

- It works in Chromium browsers only and is not in the Chrome Web Store.
- Large paintings have 2 to 7 MB. The small version appears first, but on a slow connection the sharp one takes a while.
- Without a connection there is a plain background in place of the painting.
- Data stays in one browser. There is no sync with other devices and no export.
- The page is in English, and temperatures are in °C.
- The automated tests cover `core.js`. Claude Code tested the page itself in Chromium, as a web page and as an installed extension.
- Momentum features such as the focus timer and links are not included.

**AI tools.** [Claude Code](https://claude.com/claude-code) wrote the code, the tests, the icon and this documentation from my instructions. It also ran the tests and the [audit](AUDIT.md).

**Class work.** I first worked on this topic in class together with a fellow student. For the individual submission I made this new version with its own code, design, painting source, quotes and texts.

**External content.** Paintings and their data: The Cleveland Museum of Art, CC0. Weather: [Open-Meteo](https://open-meteo.com), CC BY 4.0. No libraries are used.

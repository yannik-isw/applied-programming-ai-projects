# Airtime: a TV guide on the TVmaze API

A web app that shows what is on TV today, finds any show, remembers which episodes you have seen and compares how well the episodes were rated.

![Programme of the day in the style of a printed TV guide](docs/today.jpg)

## Purpose

The assignment was a solution that connects to the [TVmaze API](https://www.tvmaze.com/api) and uses it. Airtime offers:

- **Today:** the programme of the day for the United States, the United Kingdom or Germany, sorted by time of day, with the five best rated shows
- **Search:** shows by name
- **Show page:** summary, facts, next episode, all episodes by season, ratings and cast
- **My shows:** a personal list with the progress of each show

It is a static page in HTML, CSS and JavaScript without a framework, a server or an API key.

| File | Content |
|---|---|
| `index.html`, `airtime.css` | Page frame and design |
| `js/app.js` | The four views and everything clickable |
| `js/tvmaze.js` | All API calls |
| `js/shelf.js` | Saving your shows and seen episodes |
| `js/chart.js` | The ratings chart, drawn as SVG |
| `js/logic.js` | Calculations without page or network |
| `tests/logic.test.js` | Automated tests for `logic.js` |

## Data collection

The browser asks `https://api.tvmaze.com` directly and receives JSON. No account is needed.

| Request | Used for |
|---|---|
| `/schedule?country=US` (or `GB`, `DE`) | Programme of today |
| `/search/shows?q=...` | Search |
| `/shows/82?embed[]=episodes&embed[]=nextepisode&embed[]=cast` | Show page. One request brings the show, its episodes, the next episode and the cast |

- **Limit:** TVmaze allows at least 20 requests in 10 seconds. If it answers with 429 (too many requests), the app waits and tries again up to three times.
- **Memory:** each answer is kept until the page is reloaded, so going back causes no new request.
- **Safety:** summaries arrive as HTML. Only their text is used. Links and pictures from the API must be normal `http` or `https` addresses.

## Data persistence

The app saves two things in the browser's `localStorage`:

| Key | Content |
|---|---|
| `airtime-shelf` | For each of your shows: name, picture address, number of episodes, date added and the numbers of the seen episodes |
| `airtime-theme` | `light` or `dark`, once you have used the button |

Only your own choices are stored, because TVmaze cannot know them. Everything else is requested when needed and is therefore up to date. `localStorage` needs no account and no server, and the data stays on your computer. Name, picture and episode count are copied so that **My shows** can be drawn without a request for each show.

## User interaction

1. The start page shows today's programme. Choose a country at the top right and open other parts of the day with a click.
2. Type a name into **Find a show** and press Enter.
3. On a show page, press **Add to my shows** or tick an episode you have seen. Ticking adds the show automatically. **Mark season as seen** ticks a whole season.
4. Open **Ratings** to compare episodes. Move the pointer over the chart to read the nearest episode. The table below lists the average, the best and the weakest episode of each season.
5. **My shows** lists your shows with their progress.
6. **Dark** or **Light** changes the colours.

Every view has its own address. For example, `index.html#/show/82/ratings` opens this chart of *Game of Thrones*:

![Ratings of all Game of Thrones episodes with the average of each season](docs/ratings.jpg)

## Setup

You need a current browser and an internet connection. There is nothing to install or configure.

1. Download the repository (green **Code** button, **Download ZIP**) and unzip it.
2. Open `03-tvmaze/index.html` with a double-click.

To run the tests you need [Node.js](https://nodejs.org) 22 or newer:

```bash
cd 03-tvmaze
npm test
```

## Learning

**What I learned.** Working with an API was new to me. I learned that an API is a fixed way for programs to ask another service for data. The app opens an address such as `/search/shows?q=dark`, and TVmaze answers with structured data (JSON) that the app turns into a page. I also learned that APIs have different rules. Supabase needs a secret key because it protects my own database, while TVmaze is public and needs none. It does limit how many requests are allowed in a short time.

**A challenge.** The episode ratings of a show are often very close together, so a chart from 0 to 10 would hardly show a difference. The chart therefore only covers the range between the lowest and highest rating. This makes it easy to see how the ratings of *Game of Thrones* drop in the last season.

## Limitations and assistance

- Your list is saved in one browser. It is not synced and cannot be exported. Deleting browser data deletes it.
- Streaming shows without a broadcast time are only listed if TVmaze includes them in the country's schedule.
- The search finds shows, not people.
- Airtimes are the local times of the selected country.
- The chart reacts to pointer and touch. With a keyboard or screen reader, the table below it has the numbers for each season but not for each episode.
- The automated tests cover `logic.js`. The views were tested with a script in Chromium, including phone size, missing shows, the request limit and a lost connection. Safari and Firefox were not tested.

**AI tools.** [Claude Code](https://claude.com/claude-code) wrote the code, the tests and this documentation from my instructions. It also ran the tests and the [audit](AUDIT.md).

**External content.** Data and pictures come from [TVmaze](https://www.tvmaze.com), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Posters belong to their owners. No libraries are used.

// Draws the four views (today, search, show, my shows) and reacts to clicks.
"use strict";

const COUNTRIES = { US: "United States", GB: "United Kingdom", DE: "Germany" };
const view = document.getElementById("view");
let country = "US";

// ---- Small helpers ----

/** Creates an element. Text is always added as text, never as HTML. */
function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined) continue;
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (name in node) node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}

/** Summaries arrive as HTML. DOMParser reads them without running anything, then only the text is kept. */
const toText = (html) => new DOMParser().parseFromString(html ?? "", "text/html").body.textContent.trim();
const count = (n, word) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;
const score = (rating) => (rating?.average == null ? null : `★ ${rating.average.toFixed(1)}`);
const channel = (show) => show.network?.name ?? show.webChannel?.name ?? null;
const longDate = (date) => new Date(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const facts = (...parts) => parts.filter(Boolean).join(", ");

function poster(url, name) {
  const src = Logic.webUrl(url);
  return src ? el("img", { className: "poster", src, alt: "", loading: "lazy" }) : el("div", { className: "poster", ariaHidden: "true" }, name);
}

const message = (title, text) => el("div", { className: "message" }, el("h2", {}, title), el("p", {}, text));

// ---- Today ----

async function todayView() {
  const tabs = Object.entries(COUNTRIES).map(([code, name]) =>
    el("button", { type: "button", ariaPressed: String(code === country), onclick: () => { country = code; route(); } }, name)
  );
  const head = el("div", { className: "head" }, el("h1", {}, "On TV today"), el("div", { className: "choices" }, tabs));
  const episodes = await load(head, () => TVmaze.today(country));
  if (!episodes) return;
  if (!episodes.length) return view.replaceChildren(head, message("Nothing listed", `TVmaze has no programme for ${COUNTRIES[country]} today.`));

  const best = Logic.highlights(episodes, 5).map(({ show, airtime }) =>
    el("li", {}, el("a", { href: `#/show/${show.id}` }, poster(show.image?.medium, show.name), el("b", {}, show.name)),
      el("span", {}, facts(airtime, channel(show))), el("span", {}, score(show.rating)))
  );
  const groups = Logic.groupByDayPart(episodes).map(({ part, episodes: list }, index) =>
    el("details", { open: index === 0 },
      el("summary", {}, `${part} `, el("small", {}, count(list.length, "programme"))),
      el("ol", { className: "guide" }, list.map((episode) =>
        el("li", {},
          el("time", {}, episode.airtime || "–"),
          el("div", {}, el("a", { href: `#/show/${episode.show.id}` }, episode.show.name), el("small", {}, `${Logic.episodeCode(episode)}, ${episode.name}`)),
          el("span", {}, channel(episode.show) ?? ""),
          el("span", {}, score(episode.show.rating) ?? "")))))
  );
  view.replaceChildren(head, el("div", { className: "columns" }, el("div", {}, groups),
    el("aside", {}, el("h2", {}, "Best rated today"), el("ol", { className: "best" }, best))));
}

// ---- Search ----

async function searchView({ query }) {
  document.getElementById("query").value = query;
  const head = el("div", { className: "head" }, el("h1", {}, `Results for “${query}”`));
  const found = await load(head, () => TVmaze.search(query));
  if (!found) return;
  if (!found.length) return view.replaceChildren(head, message("No show found", "Check the spelling or try fewer words."));
  view.replaceChildren(head, el("ul", { className: "results" }, found.map(({ show }) =>
    el("li", {},
      poster(show.image?.medium, show.name),
      el("div", {},
        el("a", { href: `#/show/${show.id}` }, show.name),
        el("small", {}, facts(show.premiered?.slice(0, 4), channel(show), ...show.genres) || "No details"),
        el("p", {}, toText(show.summary))),
      el("span", {}, score(show.rating) ?? "")))));
}

// ---- Show ----

async function showView({ id, tab }) {
  const show = await load(null, () => TVmaze.show(id));
  if (!show) return;
  document.title = `${show.name} | Airtime`;
  if (Shelf.get(id) && Shelf.get(id).total !== show._embedded.episodes.length) Shelf.refresh(show);

  const seasons = Logic.seasons(show._embedded.episodes);
  const progress = el("div", { className: "progress" });
  const drawProgress = () => progress.replaceChildren(...progressParts(show, drawAll));
  const body = el("section");
  const drawAll = () => {
    drawProgress();
    if (tab === "episodes") body.replaceChildren(...episodesTab(show, seasons, drawProgress));
  };

  const tabs = [["episodes", "Episodes", `#/show/${id}`], ["ratings", "Ratings", `#/show/${id}/ratings`], ["cast", "Cast", `#/show/${id}/cast`]];
  view.replaceChildren(
    showHead(show),
    progress,
    nextEpisode(show),
    el("nav", { className: "choices", ariaLabel: "Parts of this page" }, tabs.map(([key, label, href]) => el("a", { href, ariaCurrent: key === tab ? "page" : null }, label))),
    body
  );
  if (tab === "ratings") body.replaceChildren(...ratingsTab(seasons));
  if (tab === "cast") body.replaceChildren(...castTab(show._embedded.cast));
  drawAll();
}

function showHead(show) {
  const years = show.premiered && `${show.premiered.slice(0, 4)}${show.ended ? ` to ${show.ended.slice(0, 4)}` : ""}`;
  const links = [["Official site", show.officialSite], ["TVmaze page", show.url]]
    .map(([label, url]) => [label, Logic.webUrl(url)])
    .filter(([, url]) => url)
    .map(([label, href]) => el("a", { href, target: "_blank", rel: "noopener noreferrer" }, label));
  return el("div", { className: "show" },
    poster(show.image?.medium, show.name),
    el("div", {},
      el("h1", {}, show.name),
      el("p", { className: "facts" }, facts(years, channel(show), show.averageRuntime && `${show.averageRuntime} minutes`, ...show.genres)),
      el("p", {}, toText(show.summary) || "TVmaze has no summary for this show."),
      el("p", { className: "links" }, score(show.rating) && el("b", {}, score(show.rating)), el("span", {}, show.status), links)));
}

function progressParts(show, redraw) {
  const entry = Shelf.get(show.id);
  const episodes = show._embedded.episodes;
  const hours = Math.round(episodes.reduce((sum, episode) => sum + (episode.runtime ?? 0), 0) / 60);
  const size = `${count(new Set(episodes.map((episode) => episode.season)).size, "season")}, ${count(episodes.length, "episode")}${hours ? `, about ${count(hours, "hour")}` : ""}`;
  if (!entry) {
    return [el("button", { type: "button", className: "main", onclick: () => { Shelf.add(show); updateCount(); redraw(); } }, "Add to my shows"), el("span", {}, size)];
  }
  const remove = () => {
    if (entry.seen.length && !confirm(`Remove ${show.name} and your ${count(entry.seen.length, "seen episode")}?`)) return;
    Shelf.remove(show.id);
    updateCount();
    redraw();
  };
  const done = Logic.percent(entry.seen.length, episodes.length);
  return [
    el("button", { type: "button", onclick: remove }, "Remove from my shows"),
    el("progress", { max: 100, value: done, ariaLabel: "Seen" }),
    el("span", {}, `${entry.seen.length} of ${count(episodes.length, "episode")} seen (${done}%). In total ${size}.`),
  ];
}

function nextEpisode(show) {
  const next = show._embedded.nextepisode;
  if (!next) return el("p", { className: "next" }, show.status === "Ended" ? "This show has ended." : "No date for a next episode yet.");
  return el("p", { className: "next" }, "Next episode ", el("b", {}, Logic.countdown(Logic.daysUntil(next.airstamp))), `: ${Logic.episodeCode(next)}, ${next.name}, ${longDate(next.airstamp)}`);
}

const openSeasons = new Map(); // which seasons are open, so that a redraw doesn't close them

function episodesTab(show, seasons, drawProgress) {
  if (!seasons.length) return [message("No episodes", "TVmaze has no episode list for this show.")];
  const open = openSeasons.get(show.id) ?? new Set([seasons[0].season]);
  openSeasons.set(show.id, open);

  return seasons.map(({ season, episodes, average }) => {
    const boxes = episodes.map((episode) => el("input", {
      type: "checkbox",
      ariaLabel: `${Logic.episodeCode(episode)} seen`,
      checked: Shelf.get(show.id)?.seen.includes(episode.id) ?? false,
      onchange: (event) => mark([episode.id], event.target.checked),
    }));
    const all = el("button", { type: "button", onclick: () => {
      const seen = !boxes.every((box) => box.checked);
      for (const box of boxes) box.checked = seen;
      mark(episodes.map((episode) => episode.id), seen);
    } });
    const status = el("small");
    const drawSeason = () => {
      const seen = boxes.filter((box) => box.checked).length;
      status.textContent = facts(`${seen} of ${episodes.length} seen`, average && `average ★ ${average.toFixed(1)}`);
      all.textContent = seen === boxes.length ? "Mark season as not seen" : "Mark season as seen";
    };
    const mark = (ids, isSeen) => {
      Shelf.mark(show, ids, isSeen);
      updateCount();
      drawSeason();
      drawProgress();
    };
    drawSeason();
    return el("details", { open: open.has(season), ontoggle: (event) => (event.target.open ? open.add(season) : open.delete(season)) },
      el("summary", {}, `Season ${season} `, status),
      all,
      el("ol", { className: "episodes" }, episodes.map((episode, index) =>
        el("li", {}, el("label", {}, boxes[index], el("span", {}, Logic.episodeCode(episode))),
          el("div", {}, el("b", {}, episode.name), el("small", {}, episode.airdate || "No date"), el("p", {}, toText(episode.summary))),
          el("span", {}, score(episode.rating) ?? "")))));
  });
}

function ratingsTab(seasons) {
  const rated = seasons.filter((season) => season.rated);
  if (!rated.length) return [message("No ratings yet", "Nobody has rated the episodes of this show on TVmaze.")];
  const describe = (episode) => `${Logic.episodeCode(episode)}, ${episode.name}: ${score(episode.rating)}`;
  const cell = (episode) => el("td", {}, describe(episode));
  return [
    el("p", { className: "key" }, el("i", { className: "dot" }), " one episode ", el("i", { className: "bar" }), " season average"),
    ...ratingsChart(seasons, describe),
    el("div", { className: "scroller" }, el("table", {},
      el("thead", {}, el("tr", {}, ["Season", "Average", "Best episode", "Weakest episode"].map((text) => el("th", { scope: "col" }, text)))),
      el("tbody", {}, rated.map(({ season, average, best, worst }) =>
        el("tr", {}, el("th", { scope: "row" }, season), el("td", {}, average.toFixed(2)), cell(best), cell(worst)))))),
  ];
}

function castTab(cast) {
  if (!cast.length) return [message("No cast", "TVmaze lists no cast for this show.")];
  return [el("ul", { className: "cast" }, cast.map(({ person, character }) =>
    el("li", {}, poster(person.image?.medium, person.name), el("b", {}, person.name), el("small", {}, character.name))))];
}

// ---- My shows ----

function shelfView() {
  const shows = Shelf.list();
  const head = el("div", { className: "head" }, el("h1", {}, "My shows"));
  if (!shows.length) return view.replaceChildren(head, message("Nothing here yet", "Open a show and press “Add to my shows”, or tick an episode you have seen."));
  view.replaceChildren(head, el("ul", { className: "results shelf" }, shows.map(({ id, name, poster: url, total, seen }) =>
    el("li", {}, poster(url, name),
      el("div", {}, el("a", { href: `#/show/${id}` }, name),
        el("progress", { max: 100, value: Logic.percent(seen.length, total), ariaLabel: `${name} seen` }),
        el("small", {}, `${seen.length} of ${count(total, "episode")} seen`)),
      el("span", {}, `${Logic.percent(seen.length, total)}%`)))));
}

// ---- Loading, routing, start ----

let current = 0; // number of the newest view, so a slow answer can't replace a page opened later

async function load(head, request) {
  const mine = current;
  view.replaceChildren(...(head ? [head] : []), el("p", { className: "loading" }, "Loading"));
  try {
    const answer = await request();
    return mine === current ? answer : null;
  } catch (error) {
    if (mine === current) view.replaceChildren(...(head ? [head] : []), message("That didn't work", error.message));
    return null;
  }
}

function route() {
  current += 1;
  document.title = "Airtime";
  const target = Logic.parseRoute(location.hash);
  if (target.view !== "search") document.getElementById("query").value = "";
  ({ today: todayView, search: searchView, show: showView, shelf: shelfView })[target.view](target);
}

function updateCount() {
  document.getElementById("shelf-count").textContent = Shelf.list().length || "";
}

let lastPage = "";
addEventListener("hashchange", () => {
  // Switching between the tabs of one show keeps the scroll position, every other page starts at the top.
  const page = location.hash.split("/").slice(0, 3).join("/");
  if (page !== lastPage) scrollTo(0, 0);
  lastPage = page;
  route();
});
addEventListener("storage", (event) => {
  if (event.key !== Shelf.KEY) return;
  updateCount();
  route();
});

document.getElementById("search").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = document.getElementById("query").value.trim();
  if (query) location.hash = `#/search/${encodeURIComponent(query)}`;
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.getElementById("theme").textContent = theme === "dark" ? "Light" : "Dark";
}
document.getElementById("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem("airtime-theme", next); } catch { /* storage is blocked: only for this visit */ }
});
let savedTheme = null;
try { savedTheme = localStorage.getItem("airtime-theme"); } catch { /* storage is blocked */ }
setTheme(savedTheme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

updateCount();
route();

// Calculations without page, network or storage. Tested in tests/logic.test.js.
// These are classic scripts, not modules, so index.html also works when it is opened by double-click.
"use strict";

const Logic = {
  /** "#/show/82/ratings" becomes { view: "show", id: 82, tab: "ratings" }. */
  parseRoute(hash) {
    const [view, value, tab] = hash.replace(/^#\/?/, "").split("/");
    if (view === "shelf") return { view };
    if (view === "search" && value) {
      try {
        return { view, query: decodeURIComponent(value) };
      } catch {
        return { view: "today" };
      }
    }
    if (view === "show" && /^\d+$/.test(value ?? "")) {
      return { view, id: Number(value), tab: ["ratings", "cast"].includes(tab) ? tab : "episodes" };
    }
    return { view: "today" };
  },

  /** Addresses come from the API. Anything that is not a normal web address is dropped. */
  webUrl(value) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  },

  episodeCode({ season, number }) {
    const pad = (n) => String(n).padStart(2, "0");
    return number == null ? `S${pad(season)} special` : `S${pad(season)}E${pad(number)}`;
  },

  dayPart(airtime) {
    const hour = Number.parseInt(airtime, 10);
    if (Number.isNaN(hour)) return "Any time";
    if (hour < 6) return "Night";
    if (hour < 12) return "Morning";
    if (hour < 18) return "Afternoon";
    return "Evening";
  },

  /** The evening comes first, because that is what most people open a TV guide for. */
  groupByDayPart(episodes) {
    const sorted = [...episodes].sort((a, b) => a.airtime.localeCompare(b.airtime) || b.show.weight - a.show.weight);
    return ["Evening", "Afternoon", "Morning", "Night", "Any time"]
      .map((part) => ({ part, episodes: sorted.filter((episode) => Logic.dayPart(episode.airtime) === part) }))
      .filter((group) => group.episodes.length);
  },

  /** The best rated shows of the day, each show once. */
  highlights(episodes, count) {
    const shows = new Map(episodes.map((episode) => [episode.show.id, episode]));
    return [...shows.values()]
      .filter((episode) => episode.show.rating?.average)
      .sort((a, b) => b.show.rating.average - a.show.rating.average || b.show.weight - a.show.weight)
      .slice(0, count);
  },

  mean(numbers) {
    return numbers.length ? numbers.reduce((sum, n) => sum + n, 0) / numbers.length : null;
  },

  /** One entry per season with its episodes and their average, best and worst rating. */
  seasons(episodes) {
    const groups = new Map();
    for (const episode of episodes) {
      if (!groups.has(episode.season)) groups.set(episode.season, []);
      groups.get(episode.season).push(episode);
    }
    return [...groups].map(([season, list]) => {
      const rated = list.filter((episode) => episode.rating?.average != null);
      const byRating = [...rated].sort((a, b) => b.rating.average - a.rating.average);
      return {
        season,
        episodes: list,
        rated: rated.length,
        average: Logic.mean(rated.map((episode) => episode.rating.average)),
        best: byRating[0] ?? null,
        worst: byRating.at(-1) ?? null,
      };
    });
  },

  /** Whole-number limits around the ratings, so small differences stay visible in the chart. */
  ratingRange(ratings) {
    const low = Math.floor(Math.min(...ratings));
    const high = Math.ceil(Math.max(...ratings));
    return low === high ? [Math.max(0, low - 1), Math.min(10, high + 1)] : [low, high];
  },

  /** Calendar days from now until the episode, in the viewer's time zone. */
  daysUntil(airstamp, now = new Date()) {
    const start = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((start(new Date(airstamp)) - start(now)) / 86_400_000);
  },

  countdown(days) {
    if (days <= 0) return "today";
    return days === 1 ? "tomorrow" : `in ${days} days`;
  },

  percent(part, total) {
    return total ? Math.min(100, Math.round((part / total) * 100)) : 0;
  },
};

if (typeof module !== "undefined") module.exports = Logic; // for the tests in Node

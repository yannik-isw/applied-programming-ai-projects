const assert = require("node:assert/strict");
const test = require("node:test");
const Logic = require("../js/logic.js");

const episode = (season, number, average, extra = {}) => ({ id: season * 100 + number, season, number, rating: { average }, ...extra });

test("addresses lead to the right view", () => {
  assert.deepEqual(Logic.parseRoute(""), { view: "today" });
  assert.deepEqual(Logic.parseRoute("#/shelf"), { view: "shelf" });
  assert.deepEqual(Logic.parseRoute("#/search/the%20bear"), { view: "search", query: "the bear" });
  assert.deepEqual(Logic.parseRoute("#/show/82/ratings"), { view: "show", id: 82, tab: "ratings" });
  assert.deepEqual(Logic.parseRoute("#/show/82/nonsense"), { view: "show", id: 82, tab: "episodes" });
  for (const broken of ["#/show/abc", "#/show/", "#/search/%E0%A4%A", "#/other"]) {
    assert.deepEqual(Logic.parseRoute(broken), { view: "today" });
  }
});

test("only web addresses are accepted", () => {
  assert.equal(Logic.webUrl("http://www.amc.com/shows/breaking-bad"), "http://www.amc.com/shows/breaking-bad");
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "", null, undefined]) assert.equal(Logic.webUrl(bad), null);
});

test("episode codes, with and without a number", () => {
  assert.equal(Logic.episodeCode({ season: 1, number: 4 }), "S01E04");
  assert.equal(Logic.episodeCode({ season: 2026, number: 198 }), "S2026E198");
  assert.equal(Logic.episodeCode({ season: 2, number: null }), "S02 special");
});

test("the guide is grouped by part of the day, evening first", () => {
  const at = (airtime, weight = 0) => ({ airtime, show: { weight } });
  const groups = Logic.groupByDayPart([at("09:00"), at("21:00"), at("20:00", 1), at("20:00", 9), at(""), at("05:59")]);
  assert.deepEqual(groups.map((group) => group.part), ["Evening", "Morning", "Night", "Any time"]);
  assert.deepEqual(groups[0].episodes.map((e) => [e.airtime, e.show.weight]), [["20:00", 9], ["20:00", 1], ["21:00", 0]]);
});

test("highlights contain each rated show once, best first", () => {
  const on = (id, average) => ({ show: { id, weight: 0, rating: { average } } });
  const best = Logic.highlights([on(1, 7), on(2, 9), on(1, 7), on(3, null)], 5);
  assert.deepEqual(best.map((e) => e.show.id), [2, 1]);
});

test("season statistics ignore episodes without a rating", () => {
  const [first, second] = Logic.seasons([episode(1, 1, 8), episode(1, 2, null), episode(1, 3, 9), episode(2, 1, null)]);
  assert.equal(first.average, 8.5);
  assert.equal(first.rated, 2);
  assert.equal(first.best.number, 3);
  assert.equal(first.worst.number, 1);
  assert.equal(second.average, null);
  assert.equal(second.best, null);
});

test("the chart range is never empty", () => {
  assert.deepEqual(Logic.ratingRange([5.3, 9.1]), [5, 10]);
  assert.deepEqual(Logic.ratingRange([8, 8]), [7, 9]);
  assert.deepEqual(Logic.ratingRange([10]), [9, 10]);
});

test("days until the next episode are calendar days", () => {
  const now = new Date(2026, 11, 14, 23, 0);
  assert.equal(Logic.daysUntil(new Date(2026, 11, 15, 1, 0).toISOString(), now), 1);
  assert.equal(Logic.daysUntil(new Date(2026, 11, 14, 23, 30).toISOString(), now), 0);
  assert.equal(Logic.countdown(0), "today");
  assert.equal(Logic.countdown(1), "tomorrow");
  assert.equal(Logic.countdown(5), "in 5 days");
});

test("percentages stay between 0 and 100", () => {
  assert.equal(Logic.percent(1, 3), 33);
  assert.equal(Logic.percent(0, 0), 0);
  assert.equal(Logic.percent(12, 10), 100);
});

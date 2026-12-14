import assert from "node:assert/strict";
import test from "node:test";
import * as core from "../js/core.js";
import { QUOTES } from "../js/quotes.js";

test("the day changes at local midnight, not at UTC midnight", () => {
  const before = new Date(2026, 11, 14, 23, 59, 59);
  const after = new Date(2026, 11, 15, 0, 0, 0);
  assert.equal(core.dateKey(before), "2026-12-14");
  assert.equal(core.dateKey(after), "2026-12-15");
  assert.equal(core.dayIndex(after) - core.dayIndex(before), 1);
});

test("the day index also goes up by one when the clocks change", () => {
  for (const [month, day] of [[2, 29], [9, 25]]) {
    const today = core.dayIndex(new Date(2026, month, day, 12));
    assert.equal(core.dayIndex(new Date(2026, month, day + 1, 12)) - today, 1);
  }
});

test("picking for a day wraps around and can skip", () => {
  assert.equal(core.pickForDay(["a", "b", "c"], 4), "b");
  assert.equal(core.pickForDay(["a", "b", "c"], 4, 2), "a");
  assert.equal(core.pickForDay([], 4), null);
});

test("12-hour clock shows midnight and noon as 12", () => {
  assert.deepEqual(core.formatClock(new Date(2026, 0, 1, 0, 5), false), { time: "12:05", suffix: "am" });
  assert.deepEqual(core.formatClock(new Date(2026, 0, 1, 12, 5), false), { time: "12:05", suffix: "pm" });
  assert.deepEqual(core.formatClock(new Date(2026, 0, 1, 7, 5), true), { time: "07:05", suffix: "" });
});

test("a focus only counts on its own day", () => {
  const focus = { text: "Write", date: "2026-12-14" };
  assert.equal(core.focusForToday(focus, "2026-12-14"), focus);
  assert.equal(core.focusForToday(focus, "2026-12-15"), null);
  assert.equal(core.focusForToday(null, "2026-12-15"), null);
});

test("only https addresses of the expected site are trusted", () => {
  const ok = "https://openaccess-cdn.clevelandart.org/a.jpg";
  assert.equal(core.trustedUrl(ok, "clevelandart.org"), ok);
  for (const bad of ["javascript:alert(1)", "http://clevelandart.org/a.jpg", "https://notclevelandart.org/a.jpg", "", undefined]) {
    assert.equal(core.trustedUrl(bad, "clevelandart.org"), null);
  }
});

test("only wide, large paintings are kept", () => {
  const art = (width, height, extra = {}) => ({
    id: 1,
    title: " Dusk ",
    department: "American Painting and Sculpture",
    creators: [{ description: "Someone (American, 1800–1880)" }],
    creation_date: "1860",
    url: "https://clevelandart.org/art/1",
    images: {
      web: { url: "https://openaccess-cdn.clevelandart.org/1_web.jpg" },
      print: { url: "https://openaccess-cdn.clevelandart.org/1_print.jpg", width: String(width), height: String(height) },
    },
    ...extra,
  });
  const kept = core.toPaintings([
    art(3400, 2125),
    art(2125, 3400), // portrait
    art(9000, 1000), // scroll
    art(1200, 750), // too small
    art(3400, 2125, { department: "Textiles" }),
    art(3400, 2125, { images: null }),
  ]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].title, "Dusk");
});

test("weather codes become words", () => {
  assert.equal(core.weatherLabel(0), "Clear");
  assert.equal(core.weatherLabel(1), "Partly cloudy");
  assert.equal(core.weatherLabel(61), "Rain");
  assert.equal(core.weatherLabel(95), "Thunderstorm");
});

test("every quote has a text and a source", () => {
  for (const quote of QUOTES) assert.ok(quote.length === 2 && quote.every(Boolean));
});

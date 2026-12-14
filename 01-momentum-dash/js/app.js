// Connects the page to the stored data and the two web services.
import * as core from "./core.js";
import * as store from "./store.js";
import { fetchPaintings, fetchWeather, findCity } from "./services.js";
import { QUOTES } from "./quotes.js";

const $ = (id) => document.getElementById(id);
const HOUR = 3_600_000;
const DEFAULTS = { name: "", city: null, weather: true, search: true, tasks: true, quote: true, clock24: true };

let settings = DEFAULTS;
let shownDay = core.dateKey();

// ---- Clock, greeting, focus ----

function showClock() {
  const now = new Date();
  const { time, suffix } = core.formatClock(now, settings.clock24);
  $("clock-time").textContent = time;
  $("clock-suffix").textContent = suffix;
  $("greeting").textContent = `${core.greetingFor(now.getHours())}, ${settings.name}`;

  // A tab can stay open past midnight: then the focus, quote and painting belong to the new day.
  if (core.dateKey(now) !== shownDay) {
    shownDay = core.dateKey(now);
    showFocus();
    showQuote();
    showPainting();
  }
}

async function showFocus() {
  const focus = core.focusForToday(await store.read("focus", null), core.dateKey());
  $("focus-form").hidden = Boolean(focus);
  $("focus").hidden = !focus;
  $("focus").classList.toggle("done", Boolean(focus?.done));
  $("focus-text").textContent = focus?.text ?? "";
  $("focus-done").checked = Boolean(focus?.done);
}

// ---- Tasks ----

async function showTasks() {
  const tasks = await store.read("tasks", []);
  $("task-list").replaceChildren(...tasks.map(taskRow));
  $("tasks-open").textContent = tasks.filter((task) => !task.done).length || "";
  $("tasks-empty").hidden = tasks.length > 0;
  $("tasks-clear").hidden = !tasks.some((task) => task.done);
}

function taskRow(task) {
  const row = document.createElement("li");
  row.classList.toggle("done", task.done);

  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = task.done;
  box.onchange = () => changeTasks((tasks) => tasks.map((t) => (t.id === task.id ? { ...t, done: box.checked } : t)));

  const text = document.createElement("span");
  text.textContent = task.text;
  const label = document.createElement("label");
  label.append(box, text);

  const remove = document.createElement("button");
  remove.className = "text";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", `Remove ${task.text}`);
  remove.onclick = () => changeTasks((tasks) => tasks.filter((t) => t.id !== task.id));

  row.append(label, remove);
  return row;
}

async function changeTasks(change) {
  await store.update("tasks", [], change);
  showTasks();
}

// ---- Painting and quote of the day ----

// The list of paintings hardly ever changes, so the museum is asked once a month, not on every tab.
async function paintings() {
  const saved = await store.read("paintings", null);
  if (saved?.list.length && Date.now() - saved.at < 30 * 24 * HOUR) return saved.list;
  try {
    const list = await fetchPaintings();
    if (list.length) await store.write("paintings", { at: Date.now(), list });
    return list;
  } catch (error) {
    if (saved) return saved.list;
    throw error;
  }
}

async function showPainting() {
  try {
    const skip = await store.read("skip", null);
    const today = core.dateKey();
    const painting = core.pickForDay(await paintings(), core.dayIndex(), skip?.date === today ? skip.count : 0);
    if (!painting) throw new Error("The museum returned no suitable painting");

    $("label-artist").textContent = painting.artist;
    $("label-title").textContent = painting.title;
    if (painting.link) $("label-title").href = painting.link;
    else $("label-title").removeAttribute("href");
    $("label-date").textContent = painting.date ? `, ${painting.date}` : "";
    $("label").hidden = false;

    // The small version is there quickly, the large one replaces it once it has arrived.
    await hang(painting.preview).catch(() => {});
    await hang(painting.image);
  } catch (error) {
    console.warn("No painting:", error.message);
    $("label").hidden = !$("painting").style.backgroundImage;
  }
}

async function hang(url) {
  if (!url) return;
  const image = new Image();
  image.src = url;
  await image.decode();
  $("painting").style.backgroundImage = `url("${image.src}")`;
}

function showQuote() {
  const [text, source] = core.pickForDay(QUOTES, core.dayIndex());
  $("quote-text").textContent = text;
  $("quote-source").textContent = source;
}

// ---- Weather ----

async function showWeather() {
  const { city } = settings;
  $("weather").hidden = !settings.weather;
  if (!settings.weather) return;
  if (!city) {
    $("weather").textContent = "Set a city for the weather";
    return;
  }

  let report = await store.read("report", null);
  const sameCity = report?.lat === city.lat && report?.lon === city.lon;
  if (!sameCity || Date.now() - report.at > HOUR / 2) {
    try {
      report = { at: Date.now(), lat: city.lat, lon: city.lon, ...(await fetchWeather(city)) };
      await store.write("report", report);
    } catch (error) {
      console.warn("No weather:", error.message);
      if (!sameCity) report = null;
    }
  }
  if (!report) {
    $("weather").textContent = `${city.name}: no weather right now`;
    $("forecast").replaceChildren();
    return;
  }

  const degrees = (value) => `${Math.round(value)}°`;
  $("weather").textContent = `${city.name} ${degrees(report.now)}, ${core.weatherLabel(report.code)}`;
  const lines = [
    [[city.name, city.country].filter(Boolean).join(", "), ""],
    [`${degrees(report.now)}C`, "now"],
    [core.weatherLabel(report.code), ""],
    [`Between ${degrees(report.low)} and ${degrees(report.high)} today`, ""],
    [`${report.rain ?? "?"}% chance of rain`, ""],
    [`Open-Meteo, ${new Date(report.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`, "fine"],
  ];
  $("forecast").replaceChildren(
    ...lines.map(([text, className]) => Object.assign(document.createElement("p"), { textContent: text, className }))
  );
}

$("weather").onclick = () => {
  if (settings.city) return $("forecast").togglePopover();
  $("settings").showPopover();
  $("set-city").focus();
};

// ---- Settings ----

function applySettings() {
  $("welcome").hidden = Boolean(settings.name);
  $("today").hidden = !settings.name;
  $("search").hidden = !settings.search;
  $("quote").hidden = !settings.quote;
  $("tasks-button").hidden = !settings.tasks;
  for (const box of document.querySelectorAll("[data-setting]")) box.checked = settings[box.dataset.setting];
  $("set-name").value = settings.name;
  $("set-city").value = settings.city?.name ?? "";
  showClock();
  showWeather();
}

async function changeSettings(change) {
  settings = { ...DEFAULTS, ...(await store.update("settings", {}, (saved) => ({ ...saved, ...change }))) };
  applySettings();
}

for (const box of document.querySelectorAll("[data-setting]")) {
  box.onchange = () => changeSettings({ [box.dataset.setting]: box.checked });
}
$("set-name").onchange = (event) => {
  const name = event.target.value.trim();
  if (name) changeSettings({ name });
  else event.target.value = settings.name;
};

$("next-painting").onclick = async () => {
  const date = core.dateKey();
  await store.update("skip", null, (skip) => ({ date, count: skip?.date === date ? skip.count + 1 : 1 }));
  showPainting();
};

$("reset").onclick = async () => {
  if (!confirm("Delete your name, focus, tasks and settings?")) return;
  await store.clearAll();
  location.reload();
};

// ---- Forms ----

function onSubmit(id, handler) {
  $(id).addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $(id).querySelector("input");
    const text = input.value.trim();
    if (text) handler(text, input);
  });
}

onSubmit("welcome", (name) => changeSettings({ name }));
onSubmit("focus-form", async (text, input) => {
  await store.write("focus", { text, done: false, date: core.dateKey() });
  input.value = "";
  showFocus();
});
onSubmit("task-form", (text, input) => {
  input.value = "";
  changeTasks((tasks) => [...tasks, { id: crypto.randomUUID(), text, done: false }]);
});
onSubmit("search", (text) => {
  // Inside the extension this uses the search engine chosen in Chrome.
  if (globalThis.chrome?.search) chrome.search.query({ text, disposition: "CURRENT_TAB" });
  else location.href = `https://duckduckgo.com/?${new URLSearchParams({ q: text })}`;
});
onSubmit("city-form", async (name) => {
  const status = $("city-status");
  status.textContent = "Looking it up";
  try {
    const city = await findCity(name);
    if (city) await changeSettings({ city });
    status.textContent = city ? `Using ${city.name}, ${city.country}` : `No city called "${name}" found.`;
  } catch {
    status.textContent = "The weather service can't be reached.";
  }
});

$("focus-done").onchange = async (event) => {
  const done = event.target.checked;
  await store.update("focus", null, (focus) => focus && { ...focus, done });
  showFocus();
};
$("focus-change").onclick = async () => {
  const text = $("focus-text").textContent;
  await store.write("focus", null);
  await showFocus();
  $("focus-input").value = text;
  $("focus-input").select();
};
$("tasks-clear").onclick = () => changeTasks((tasks) => tasks.filter((task) => !task.done));

// ---- Start, and stay in step with other open tabs ----

async function loadSettings() {
  settings = { ...DEFAULTS, ...(await store.read("settings", {})) };
  applySettings();
}

const refresh = { settings: loadSettings, focus: showFocus, tasks: showTasks, skip: showPainting };
store.onChange((key) => refresh[key]?.());

await loadSettings();
if (!settings.name) $("welcome-name").focus();
showFocus();
showTasks();
showQuote();
showPainting();
setInterval(showClock, 1000);

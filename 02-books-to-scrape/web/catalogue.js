// Shows window.BACKLIST (written by "python -m backlist page") as a searchable list.
"use strict";

const $ = (id) => document.getElementById(id);
const { updated, books } = window.BACKLIST ?? { updated: "", books: [] };
const pounds = (value) => `£${value.toFixed(2)}`;
const STEP = 5; // one bar of the histogram covers £5
const highest = Math.ceil(Math.max(0, ...books.map((book) => book.price_gbp)));

const ORDER = {
  title: (a, b) => a.title.localeCompare(b.title, "en"),
  cheap: (a, b) => a.price_gbp - b.price_gbp,
  expensive: (a, b) => b.price_gbp - a.price_gbp,
  best: (a, b) => b.stars - a.stars,
};

function element(tag, attributes = {}, ...children) {
  const node = Object.assign(document.createElement(tag), attributes);
  node.append(...children);
  return node;
}

function rating(stars) {
  const node = element("span", { className: "rating" }, "★".repeat(stars), element("i", {}, "★".repeat(5 - stars)));
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", `${stars} of 5 stars`);
  return node;
}

/** The title with the searched words marked. Built from text nodes, so no title can add HTML. */
function marked(title, query) {
  const at = query ? title.toLowerCase().indexOf(query) : -1;
  if (at < 0) return [title];
  const end = at + query.length;
  return [title.slice(0, at), element("mark", {}, title.slice(at, end)), title.slice(end)];
}

function row(book, query) {
  return element(
    "li",
    {},
    element("img", { src: book.cover_url, alt: "", loading: "lazy", width: 52, height: 72 }),
    element(
      "div",
      {},
      element("a", { href: book.page_url, target: "_blank", rel: "noopener" }, ...marked(book.title, query)),
      element("small", {}, book.in_stock ? "In stock" : "Out of stock")
    ),
    rating(book.stars),
    element("span", { className: "price" }, pounds(book.price_gbp))
  );
}

function drawHistogram(list, limit) {
  const bars = Array.from({ length: Math.ceil(highest / STEP) }, () => 0);
  for (const book of list) bars[Math.min(bars.length - 1, Math.floor(book.price_gbp / STEP))] += 1;
  const tallest = Math.max(1, ...bars);
  $("histogram").replaceChildren(
    ...bars.map((count, index) => {
      const bar = element("span", { className: index * STEP >= limit ? "out" : "" });
      bar.style.height = `${(count / tallest) * 100}%`;
      return bar;
    })
  );
}

function summarise(list) {
  if (!list.length) return $("summary").replaceChildren("0 books");
  const average = (key) => list.reduce((sum, book) => sum + book[key], 0) / list.length;
  const cheapest = Math.min(...list.map((book) => book.price_gbp));
  const strong = (text) => element("b", {}, text);
  $("summary").replaceChildren(
    strong(list.length.toLocaleString("en-GB")), list.length === 1 ? " book, average price " : " books, average price ",
    strong(pounds(average("price_gbp"))), ", average rating ",
    strong(average("stars").toFixed(1)), ", cheapest ", strong(pounds(cheapest))
  );
}

function show() {
  const query = $("search").value.trim().toLowerCase();
  const limit = Number($("price").value);
  const stars = [...document.querySelectorAll("#stars input:checked")].map((box) => Number(box.value));

  const bySearch = books.filter((book) => book.title.toLowerCase().includes(query));
  const byStars = bySearch.filter((book) => !stars.length || stars.includes(book.stars));
  const byPrice = (book) => book.price_gbp <= limit;
  const result = byStars.filter(byPrice).sort(ORDER[$("sort").value]);

  // The numbers next to the stars and the bars follow the other filters, not their own.
  for (const box of document.querySelectorAll("#stars input")) {
    const value = Number(box.value);
    box.closest("label").lastElementChild.textContent = bySearch.filter((book) => byPrice(book) && book.stars === value).length;
  }
  drawHistogram(byStars, limit);
  $("price-value").textContent = `£${limit}`;
  $("books").replaceChildren(...result.map((book) => row(book, query)));
  $("nothing").hidden = result.length > 0;
  summarise(result);
}

// ---- Build the filters and start ----

for (const value of [5, 4, 3, 2, 1]) {
  const box = element("input", { type: "checkbox", value });
  $("stars").append(element("label", {}, box, rating(value), element("span")));
}
Object.assign($("price"), { min: 0, max: highest });
$("price").defaultValue = $("price").value = highest;

$("filters").addEventListener("input", show);
$("filters").addEventListener("submit", (event) => event.preventDefault());
$("filters").addEventListener("reset", () => setTimeout(show)); // after the browser has emptied the fields

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !event.target.matches("input, select")) {
    event.preventDefault();
    $("search").focus();
  }
});

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("theme").textContent = theme === "dark" ? "Light" : "Dark";
}
$("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem("backlist-theme", next); } catch { /* storage can be switched off */ }
});
let savedTheme = null;
try { savedTheme = localStorage.getItem("backlist-theme"); } catch { /* storage can be switched off */ }
setTheme(savedTheme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

if (updated) {
  const day = new Date(`${updated}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  $("updated").textContent = `Last collected on ${day}.`;
}
show();

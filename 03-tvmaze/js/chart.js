// The ratings chart: one dot per episode, one line per season average. Drawn as SVG without a library.
"use strict";

function ratingsChart(seasons, describe) {
  const svgNode = (tag, attributes, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const total = seasons.reduce((sum, season) => sum + season.episodes.length, 0);
  const [low, high] = Logic.ratingRange(
    seasons.flatMap((season) => season.episodes.map((episode) => episode.rating?.average).filter((rating) => rating != null))
  );
  const size = { width: Math.max(760, total * 9), height: 320, left: 34, right: 8, top: 12, bottom: 30 };
  const step = (size.width - size.left - size.right) / total;
  const x = (index) => size.left + (index + 0.5) * step;
  const y = (rating) => size.top + ((high - rating) / (high - low)) * (size.height - size.top - size.bottom);

  const svg = svgNode("svg", {
    viewBox: `0 0 ${size.width} ${size.height}`,
    style: `min-width:${size.width}px`,
    role: "img",
    "aria-label": `Rating of every episode from ${low} to ${high}. The table below has the numbers per season.`,
  });

  for (let rating = low; rating <= high; rating += 1) {
    svg.append(
      svgNode("line", { class: "grid", x1: size.left, x2: size.width - size.right, y1: y(rating), y2: y(rating) }),
      svgNode("text", { x: size.left - 10, y: y(rating) + 4, "text-anchor": "end" }, rating)
    );
  }

  const dots = [];
  let index = 0;
  for (const { season, episodes, average } of seasons) {
    const start = size.left + index * step;
    const width = episodes.length * step;
    if (index) svg.append(svgNode("line", { class: "border", x1: start, x2: start, y1: size.top, y2: size.height - 8 }));
    if (width > 24) svg.append(svgNode("text", { x: start + width / 2, y: size.height - 8, "text-anchor": "middle" }, width > 80 ? `Season ${season}` : `S${season}`));
    if (average !== null) svg.append(svgNode("line", { class: "average", x1: start + 3, x2: start + width - 3, y1: y(average), y2: y(average) }));
    for (const episode of episodes) {
      if (episode.rating?.average != null) dots.push({ episode, cx: x(index), cy: y(episode.rating.average) });
      index += 1;
    }
  }
  for (const dot of dots) {
    dot.node = svgNode("circle", { cx: dot.cx, cy: dot.cy, r: 4.5 });
    svg.append(dot.node);
  }

  // The whole area reacts: the dot nearest to the pointer is described, so nobody has to hit it exactly.
  const readout = document.createElement("p");
  readout.className = "readout";
  readout.textContent = "Point at a dot to see the episode.";
  let active = null;
  svg.addEventListener("pointermove", (event) => {
    const box = svg.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * size.width;
    const py = ((event.clientY - box.top) / box.height) * size.height;
    const distance = (dot) => Math.hypot(dot.cx - px, dot.cy - py);
    const nearest = dots.reduce((a, b) => (distance(b) < distance(a) ? b : a));
    if (nearest === active) return;
    active?.node.classList.remove("active");
    active = nearest;
    active.node.classList.add("active");
    readout.textContent = describe(active.episode);
  });

  const scroller = document.createElement("div");
  scroller.className = "scroller";
  scroller.append(svg);
  return [readout, scroller];
}

// Pure functions: no page, no network, no storage. Everything here is covered by tests/core.test.js.

/** Calendar date in local time as "YYYY-MM-DD". */
export function dateKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Number of the local calendar day. Goes up by exactly one at every local midnight. */
export function dayIndex(now = new Date()) {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

/** The list entry for a day. `skip` moves on by that many entries ("show me another one"). */
export function pickForDay(list, day, skip = 0) {
  return list.length ? list[(day + skip) % list.length] : null;
}

export function greetingFor(hour) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatClock(now, use24h) {
  const minutes = String(now.getMinutes()).padStart(2, "0");
  if (use24h) return { time: `${String(now.getHours()).padStart(2, "0")}:${minutes}`, suffix: "" };
  return { time: `${now.getHours() % 12 || 12}:${minutes}`, suffix: now.getHours() < 12 ? "am" : "pm" };
}

/** Yesterday's focus is not today's focus. */
export function focusForToday(focus, today) {
  return focus?.date === today ? focus : null;
}

/** Returns the address if it is https and belongs to the expected site, otherwise null. */
export function trustedUrl(value, domain) {
  try {
    const url = new URL(value);
    const sameSite = url.hostname === domain || url.hostname.endsWith(`.${domain}`);
    return url.protocol === "https:" && sameSite ? url.href : null;
  } catch {
    return null;
  }
}

const MUSEUM = "clevelandart.org";
const DEPARTMENTS = [
  "American Painting and Sculpture",
  "European Painting and Sculpture",
  "Modern European Painting and Sculpture",
];

/**
 * Turns the museum's answer into the short list we keep: only paintings that are wide enough
 * to fill a screen, and only the fields the page shows.
 */
export function toPaintings(artworks) {
  return artworks.flatMap((art) => {
    const large = art.images?.print;
    const small = art.images?.web;
    const ratio = Number(large?.width) / Number(large?.height);
    if (!DEPARTMENTS.includes(art.department)) return [];
    if (!(ratio >= 1.3 && ratio <= 2.1) || Number(large.width) < 2400) return [];

    const image = trustedUrl(large.url, MUSEUM);
    if (!image) return [];
    return {
      id: art.id,
      title: String(art.title || "Untitled").trim(),
      artist: art.creators?.[0]?.description || "Unknown artist",
      date: art.creation_date || "",
      image,
      preview: trustedUrl(small?.url, MUSEUM),
      link: trustedUrl(art.url, MUSEUM),
    };
  });
}

// WMO weather codes as used by Open-Meteo: [highest code of the group, description].
const WEATHER = [
  [0, "Clear"], [2, "Partly cloudy"], [3, "Overcast"], [48, "Fog"], [57, "Drizzle"], [67, "Rain"],
  [77, "Snow"], [82, "Rain showers"], [86, "Snow showers"], [99, "Thunderstorm"],
];

export function weatherLabel(code) {
  return WEATHER.find(([highest]) => code <= highest)?.[1] ?? "Unknown";
}

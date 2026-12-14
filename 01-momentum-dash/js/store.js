// Saves everything in chrome.storage.local. When newtab.html is opened as a normal web page for
// development, that API does not exist, so the same functions use localStorage instead.

const inExtension = Boolean(globalThis.chrome?.storage?.local);
const PREFIX = "vernissage:";

export async function read(key, fallback) {
  if (inExtension) return (await chrome.storage.local.get(key))[key] ?? fallback;
  const raw = localStorage.getItem(PREFIX + key);
  return raw === null ? fallback : JSON.parse(raw);
}

export async function write(key, value) {
  if (inExtension) return chrome.storage.local.set({ [key]: value });
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

/** Reads the newest value first, so a change made in another tab a moment ago is not overwritten. */
export async function update(key, fallback, change) {
  const next = change(await read(key, fallback));
  await write(key, next);
  return next;
}

export async function clearAll() {
  if (inExtension) return chrome.storage.local.clear();
  for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
}

/** Calls back with the key that another tab (or this one, in the extension) has changed. */
export function onChange(callback) {
  if (inExtension) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local") Object.keys(changes).forEach(callback);
    });
  } else {
    addEventListener("storage", (event) => {
      if (event.key?.startsWith(PREFIX)) callback(event.key.slice(PREFIX.length));
    });
  }
}

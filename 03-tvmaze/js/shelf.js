// "My shows" and the episodes already seen, saved in this browser.
"use strict";

const Shelf = (() => {
  const KEY = "airtime-shelf";

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) ?? {};
    } catch {
      return {}; // storage is blocked or damaged
    }
  }

  function change(edit) {
    const shelf = load(); // always start from the newest state, another tab may have changed it
    edit(shelf);
    try {
      localStorage.setItem(KEY, JSON.stringify(shelf));
    } catch {
      alert("Your browser does not allow this page to save data, so this change is lost.");
    }
  }

  const entryFor = (show) => ({
    name: show.name,
    poster: show.image?.medium ?? null,
    total: show._embedded?.episodes?.length ?? 0,
    added: Date.now(),
    seen: [],
  });

  return {
    KEY,
    get: (id) => load()[id] ?? null,
    list: () => Object.entries(load()).map(([id, entry]) => ({ id, ...entry })).sort((a, b) => b.added - a.added),
    add: (show) => change((shelf) => { shelf[show.id] ??= entryFor(show); }),
    remove: (id) => change((shelf) => { delete shelf[id]; }),
    refresh: (show) => change((shelf) => { if (shelf[show.id]) shelf[show.id].total = show._embedded.episodes.length; }),

    /** Marks episodes as seen or not seen. A show that is not on the shelf yet is added. */
    mark: (show, ids, isSeen) =>
      change((shelf) => {
        shelf[show.id] ??= entryFor(show);
        const seen = new Set(shelf[show.id].seen);
        for (const id of ids) isSeen ? seen.add(id) : seen.delete(id);
        shelf[show.id].seen = [...seen];
      }),
  };
})();

// All calls to the TVmaze API. No key is needed.
"use strict";

const TVmaze = (() => {
  const answers = new Map(); // keeps every answer until the page is reloaded
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function request(path) {
    for (const pause of [1000, 3000, 6000, 0]) {
      let response;
      try {
        response = await fetch(`https://api.tvmaze.com${path}`);
      } catch {
        throw new Error("TVmaze can't be reached. Are you online?");
      }
      if (response.ok) return response.json();
      if (response.status === 404) throw new Error("TVmaze doesn't know this show.");
      if (response.status !== 429) throw new Error(`TVmaze answered with error ${response.status}.`);
      if (pause) await wait(pause); // 429: more than 20 calls in 10 seconds
    }
    throw new Error("TVmaze is busy. Please try again in a moment.");
  }

  function get(path) {
    if (!answers.has(path)) {
      const answer = request(path);
      answers.set(path, answer);
      answer.catch(() => answers.delete(path)); // so that a failed call can be repeated
    }
    return answers.get(path);
  }

  return {
    today: (country) => get(`/schedule?country=${country}`),
    search: (query) => get(`/search/shows?${new URLSearchParams({ q: query })}`),
    // One call for everything on the show page instead of four.
    show: (id) => get(`/shows/${id}?embed[]=episodes&embed[]=nextepisode&embed[]=cast`),
  };
})();

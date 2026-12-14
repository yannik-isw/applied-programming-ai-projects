// The two web services. Both are free and need no key.
import { toPaintings } from "./core.js";

async function getJson(url, params) {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`);
  if (!response.ok) throw new Error(`${new URL(url).hostname} answered ${response.status}`);
  return response.json();
}

/** All public-domain landscape paintings of the Cleveland Museum of Art that suit a wide screen. */
export async function fetchPaintings() {
  const { data } = await getJson("https://openaccess-api.clevelandart.org/api/artworks/", {
    q: "landscape",
    type: "Painting",
    cc0: 1,
    has_image: 1,
    limit: 600,
    fields: "id,title,creators,creation_date,department,images,url",
  });
  return toPaintings(data);
}

export async function findCity(name) {
  const { results } = await getJson("https://geocoding-api.open-meteo.com/v1/search", { name, count: 1, language: "en" });
  if (!results?.length) return null;
  const [place] = results;
  return { name: place.name, country: place.country ?? "", lat: place.latitude, lon: place.longitude };
}

export async function fetchWeather({ lat, lon }) {
  const { current, daily } = await getJson("https://api.open-meteo.com/v1/forecast", {
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto",
    forecast_days: 1,
  });
  return {
    now: current.temperature_2m,
    code: current.weather_code,
    high: daily.temperature_2m_max[0],
    low: daily.temperature_2m_min[0],
    rain: daily.precipitation_probability_max[0],
  };
}

// Place search and daily forecast via Open-Meteo (free, no API key).
// https://open-meteo.com/en/docs

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
export const FORECAST_DAYS = 16; // how far ahead Open-Meteo forecasts

// yyyy-mm-dd in the *local* timezone (toISOString would shift the day).
export function toISODate(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseISODate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export async function searchPlaces(query, signal) {
  const url = `${GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Place search failed");
  const data = await res.json();
  return (data.results || []).map((r) => ({
    name: r.name,
    region: [r.admin1, r.country].filter(Boolean).join(", "),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Location not supported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(new Error(e.message || "Location unavailable")),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  });
}

const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

export function weatherLabel(code) {
  if (code == null) return { icon: "🌡️", text: "" };
  if (code === 0) return { icon: "☀️", text: "Clear" };
  if (code <= 2) return { icon: "🌤️", text: "Partly cloudy" };
  if (code === 3) return { icon: "☁️", text: "Overcast" };
  if (code === 45 || code === 48) return { icon: "🌫️", text: "Fog" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", text: "Drizzle" };
  if (code >= 61 && code <= 67) return { icon: "🌧️", text: "Rain" };
  if (SNOW_CODES.has(code)) return { icon: "❄️", text: "Snow" };
  if (code >= 80 && code <= 82) return { icon: "🌧️", text: "Showers" };
  if (code >= 95) return { icon: "⛈️", text: "Thunderstorm" };
  return { icon: "🌡️", text: "" };
}

/**
 * Daily forecast for [start, end] (inclusive, yyyy-mm-dd). Returns a map of
 * date → { tMax, tMin, rainProb, code, snow } holding only the dates the
 * forecast covers; callers fall back to a manual climate for the rest.
 */
export async function fetchForecast({ lat, lon, start, end, signal }) {
  const today = toISODate(new Date());
  const last = addDays(today, FORECAST_DAYS - 1);
  const from = start < today ? today : start;
  const to = end > last ? last : end;
  if (from > to) return {};

  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
    timezone: "auto",
    start_date: from,
    end_date: to,
  });
  const res = await fetch(`${FORECAST_URL}?${params}`, { signal });
  if (!res.ok) throw new Error("Forecast unavailable");
  const data = await res.json();
  const d = data.daily || {};
  const byDate = {};
  (d.time || []).forEach((date, i) => {
    const code = d.weather_code?.[i];
    byDate[date] = {
      tMax: d.temperature_2m_max?.[i],
      tMin: d.temperature_2m_min?.[i],
      rainProb: d.precipitation_probability_max?.[i] ?? 0,
      code,
      snow: SNOW_CODES.has(code),
    };
  });
  return byDate;
}

export function formatTemp(c, unit) {
  if (c == null || Number.isNaN(c)) return "–";
  return unit === "F" ? `${Math.round((c * 9) / 5 + 32)}°` : `${Math.round(c)}°`;
}

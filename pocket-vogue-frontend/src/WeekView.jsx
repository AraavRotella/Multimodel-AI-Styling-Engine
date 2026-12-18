import { useEffect, useMemo, useState } from "react";
import { buildPlan, CLIMATES, OCCASIONS } from "./planner";
import {
  addDays,
  currentPosition,
  fetchForecast,
  formatTemp,
  parseISODate,
  searchPlaces,
  toISODate,
  weatherLabel,
} from "./weather";
import { PinIcon, SuitcaseIcon } from "./icons";
import { StarButton, Thumb } from "./shared";
import { outfitName, sentence, usePersistent } from "./util";
import { savedItemSets } from "./outfits";
import "./planner.css";
import "./week.css";

const WEEK = 7;
// Sunday-first, as Date#getDay() counts. Weekdays default to work.
const DEFAULT_ROUTINE = ["casual", "work", "work", "work", "work", "work", "casual"];
const MILD = CLIMATES.find((c) => c.id === "mild");

const weekdayName = (iso, style = "long") =>
  parseISODate(iso).toLocaleDateString(undefined, { weekday: style });
const dayMonth = (iso) => parseISODate(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/** Forecast for the next week, cached for the session so tab switches don't refetch. */
function useWeekForecast(place, start, end) {
  const key = place ? `pv.fc.${place.lat.toFixed(2)},${place.lon.toFixed(2)}.${start}` : null;
  const [state, setState] = useState({ key: null, data: {}, error: false });

  useEffect(() => {
    if (!key) return;
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) {
        setState({ key, data: JSON.parse(cached), error: false });
        return;
      }
    } catch {
      /* ignore */
    }
    const ctrl = new AbortController();
    fetchForecast({ lat: place.lat, lon: place.lon, start, end, signal: ctrl.signal })
      .then((data) => {
        setState({ key, data, error: false });
        try {
          sessionStorage.setItem(key, JSON.stringify(data));
        } catch {
          /* ignore */
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") setState({ key, data: {}, error: true });
      });
    return () => ctrl.abort();
  }, [key, place, start, end]);

  if (!key) return { status: "none", data: {} };
  if (state.key !== key) return { status: "loading", data: {} };
  return { status: state.error ? "error" : "ok", data: state.data };
}

function PlaceBar({ place, setPlace }) {
  const [editing, setEditing] = useState(!place);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchPlaces(q, ctrl.signal)
        .then(setSuggestions)
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  function choose(p) {
    setPlace(p);
    setQuery("");
    setSuggestions([]);
    setEditing(false);
    setError("");
  }

  async function locate() {
    setLocating(true);
    setError("");
    try {
      choose({ name: "Current location", region: "", ...(await currentPosition()) });
    } catch (e) {
      setError(`Couldn’t get your location (${e.message}). Type a city instead.`);
    } finally {
      setLocating(false);
    }
  }

  if (!editing && place) {
    return (
      <div className="wk-place">
        <PinIcon className="icon wk-place-icon" />
        <span className="wk-place-name">{place.name}</span>
        <button className="pv-link" onClick={() => setEditing(true)}>
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="pv-card wk-place-edit">
      <label className="pv-label" htmlFor="wk-place">
        {place ? "Change city" : "Where are you this week?"}
      </label>
      <div className="pv-place">
        <input
          id="wk-place"
          className="pv-input"
          name="city"
          placeholder="Your city…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {suggestions.length > 0 && (
          <ul className="pv-suggest" role="listbox">
            {suggestions.map((s) => (
              <li key={`${s.lat},${s.lon}`}>
                <button onClick={() => choose(s)}>
                  <span>{s.name}</span>
                  <small>{s.region}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="wk-place-actions">
        <button className="pv-link" onClick={locate} disabled={locating}>
          <PinIcon className="icon pv-link-icon" />
          {locating ? "Locating…" : "Use my location"}
        </button>
        {place && (
          <button className="pv-link wk-muted" onClick={() => setEditing(false)}>
            Cancel
          </button>
        )}
      </div>
      {error && <p className="pv-error">{error}</p>}
      {!place && <p className="pv-hint">Until then, outfits assume mild weather.</p>}
    </div>
  );
}

export default function WeekView({ items, onAddItems }) {
  const today = toISODate(new Date());
  const dates = useMemo(() => Array.from({ length: WEEK }, (_, i) => addDays(today, i)), [today]);

  const [place, setPlace] = usePersistent("pv.place", null);
  const [unit, setUnit] = usePersistent("pv.unit", "C");
  const [routine, setRoutine] = usePersistent("pv.routine", DEFAULT_ROUTINE);
  const [overrides, setOverrides] = usePersistent("pv.week.overrides", {});
  const [showRoutine, setShowRoutine] = useState(false);

  // Forget one-off changes for days that have passed.
  useEffect(() => {
    const stale = Object.keys(overrides).filter((d) => d < today);
    if (stale.length) {
      setOverrides((o) => Object.fromEntries(Object.entries(o).filter(([d]) => d >= today)));
    }
  }, [overrides, today, setOverrides]);

  const forecast = useWeekForecast(place, dates[0], dates[WEEK - 1]);
  // Saved outfits steer the plan. Read once per visit so starring a day
  // doesn't reshuffle the week under the user's finger.
  const [favorites] = useState(savedItemSets);

  const days = useMemo(
    () =>
      dates.map((date) => ({
        date,
        weather: forecast.data[date] || { tMax: MILD.tMax, tMin: MILD.tMin, rainProb: 0, estimated: true },
        occasion: overrides[date] || routine[parseISODate(date).getDay()] || "casual",
      })),
    [dates, forecast.data, overrides, routine],
  );

  const plan = useMemo(
    () => (forecast.status === "loading" ? null : buildPlan({ items, days, trip: false, capacity: 99, favorites })),
    [items, days, forecast.status, favorites],
  );

  const piecesUsed = useMemo(() => {
    if (!plan) return 0;
    const ids = new Set();
    for (const d of plan.days) for (const p of Object.values(d.outfit)) if (p) ids.add(p.id);
    return ids.size;
  }, [plan]);

  function setDayOccasion(date, occ) {
    const usual = routine[parseISODate(date).getDay()];
    setOverrides((o) => {
      const next = { ...o };
      if (occ === usual) delete next[date];
      else next[date] = occ;
      return next;
    });
  }

  function setRoutineDay(weekday, occ) {
    setRoutine((r) => r.map((v, i) => (i === weekday ? occ : v)));
  }

  if (items.length < 2) {
    return (
      <div className="planner-screen week-screen screen-enter">
        <div className="pv-empty">
          <div className="empty-icon">
            <SuitcaseIcon />
          </div>
          <p className="empty-label">
            Add a few tops, bottoms and shoes first.
            <br />
            Your week is built from your wardrobe.
          </p>
          <button className="empty-action" onClick={onAddItems}>
            Add clothing
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="planner-screen week-screen screen-enter">
      <header className="wk-head">
        <div>
          <h1 className="pv-title">This week</h1>
          <p className="pv-sub">
            {dayMonth(dates[0])} – {dayMonth(dates[WEEK - 1])}
            {plan && ` · ${piecesUsed} of your ${items.length} pieces in rotation`}
          </p>
        </div>
        <button className="pv-unit" onClick={() => setUnit(unit === "C" ? "F" : "C")} aria-label="Switch temperature unit">
          °{unit}
        </button>
      </header>

      <PlaceBar key={place ? "set" : "unset"} place={place} setPlace={setPlace} />

      <div className="wk-routine">
        <button
          className="pv-link"
          aria-expanded={showRoutine}
          aria-controls="wk-routine-days"
          onClick={() => setShowRoutine((s) => !s)}
        >
          {showRoutine ? "Hide your usual week" : "Edit your usual week"}
        </button>
        {showRoutine && (
          <div id="wk-routine-days" className="pv-card wk-routine-days">
            <p className="pv-hint">What each day is usually for. Every week is planned from this.</p>
            <ul>
              {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                // Any date with this weekday, for its localized name.
                const sample = dates.find((d) => parseISODate(d).getDay() === wd);
                return (
                  <li key={wd}>
                    <label htmlFor={`wk-r-${wd}`}>{weekdayName(sample, "short")}</label>
                    <select
                      id={`wk-r-${wd}`}
                      className="pv-select"
                      value={routine[wd]}
                      onChange={(e) => setRoutineDay(wd, e.target.value)}
                    >
                      {OCCASIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {forecast.status === "error" && (
        <p className="pv-note">Couldn’t load the forecast, so these outfits assume mild weather.</p>
      )}
      {plan?.warnings.map((w) => (
        <p key={w} className="pv-note">
          {w}
        </p>
      ))}

      {!plan ? (
        <p className="wk-loading" role="status">
          Checking the forecast…
        </p>
      ) : (
        <ol className="wk-days">
          {plan.days.map((day, i) => {
            const wl = weatherLabel(day.weather.code);
            const pieces = ["outer", "top", "bottom", "shoes"].map((k) => day.outfit[k]).filter(Boolean);
            const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : weekdayName(day.date);
            const changed = !!overrides[day.date];
            return (
              <li key={day.date} className={`pv-card wk-day ${i === 0 ? "today" : ""}`}>
                <div className="wk-day-info">
                  <div>
                    <h2 className="wk-day-name">{label}</h2>
                    <p className="wk-day-date">
                      {i < 2 ? `${weekdayName(day.date, "short")}, ` : ""}
                      {dayMonth(day.date)}
                    </p>
                  </div>
                  <p className="wk-wx">
                    <span className="wk-wx-temp">
                      {formatTemp(day.weather.tMax, unit)} / {formatTemp(day.weather.tMin, unit)}
                    </span>
                    <span className="wk-wx-text">
                      {day.weather.estimated ? "Estimate" : wl.text}
                      {!day.weather.estimated && day.weather.rainProb >= 50 && ` · ${Math.round(day.weather.rainProb)}% rain`}
                    </span>
                  </p>
                  <select
                    className={`pv-select wk-occ ${changed ? "changed" : ""}`}
                    value={day.occasion}
                    aria-label={`Occasion for ${label}`}
                    onChange={(e) => setDayOccasion(day.date, e.target.value)}
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <StarButton
                  className="wk-star"
                  itemIds={pieces.map((p) => p.id)}
                  name={outfitName(pieces)}
                  source="week"
                />
                <ul className="wk-outfit" aria-label={`Outfit for ${label}`}>
                  {pieces.map((p) => (
                    <li key={p.cat} className="wk-piece">
                      <Thumb piece={p} />
                      <span className="wk-piece-name">{sentence(p.name)}</span>
                    </li>
                  ))}
                </ul>
                <p className="wk-note">{day.notes.join(" ")}</p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

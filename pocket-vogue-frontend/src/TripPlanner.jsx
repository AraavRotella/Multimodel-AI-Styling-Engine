import { useEffect, useMemo, useRef, useState } from "react";
import { buildPlan, CAT_LABEL, CATS, CLIMATES, OCCASIONS, prepareItem } from "./planner";
import {
  addDays,
  currentPosition,
  fetchForecast,
  FORECAST_DAYS,
  formatTemp,
  searchPlaces,
  toISODate,
  weatherLabel,
} from "./weather";
import { PinIcon, SuitcaseIcon } from "./icons";
import { StarButton, Thumb } from "./shared";
import { outfitName, sentence, shortDate, usePersistent } from "./util";
import { savedItemSets } from "./outfits";
import "./planner.css";

const CAPACITY_PRESETS = [
  { label: "Backpack", value: 6 },
  { label: "Carry-on", value: 10 },
  { label: "Suitcase", value: 20 },
];
const MAX_DAYS = 14;

/** `request` ({ days, occasion, trip }) comes from the home screen: plan it right away. */
export default function TripPlanner({ items, onAddItems, request, onRequestDone }) {
  const today = toISODate(new Date());

  // ---- form state ----
  const [place, setPlace] = usePersistent("pv.place", null);
  const [query, setQuery] = useState(place?.name || "");
  const [suggestions, setSuggestions] = useState([]);
  const [locating, setLocating] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const [numDays, setNumDays] = usePersistent("pv.days", 3, request?.days);
  const [occasion, setOccasion] = usePersistent("pv.occasion", "casual", request?.occasion);
  const [trip, setTrip] = usePersistent("pv.trip", true, request?.trip);
  const [capacity, setCapacity] = usePersistent("pv.capacity", 10);
  const [climate, setClimate] = useState(() => (place ? "auto" : "mild"));
  const [rain, setRain] = useState(false);
  const [unit, setUnit] = usePersistent("pv.unit", "C");

  // ---- result state ----
  const [submitted, setSubmitted] = useState(null); // { days, trip, capacity, placeName, missing }
  const [planCount, setPlanCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resultRef = useRef(null);

  // Debounced place search.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || (place && q === place.name)) {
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
  }, [query, place]);

  function choosePlace(p) {
    setPlace(p);
    setQuery(p.name);
    setSuggestions([]);
    setClimate("auto");
  }

  function clearPlace() {
    setPlace(null);
    setQuery("");
    if (climate === "auto") setClimate("mild");
  }

  async function useMyLocation() {
    setLocating(true);
    setError("");
    try {
      const pos = await currentPosition();
      choosePlace({ name: "Current location", region: "", ...pos });
    } catch (e) {
      setError(`Couldn’t get your location (${e.message}). Type a city instead.`);
    } finally {
      setLocating(false);
    }
  }

  async function makePlan() {
    setBusy(true);
    setError("");
    const dates = Array.from({ length: numDays }, (_, i) => addDays(startDate, i));
    const manual = CLIMATES.find((c) => c.id === (climate === "auto" ? "mild" : climate));
    const manualWeather = { tMax: manual.tMax, tMin: manual.tMin, rainProb: rain ? 80 : 0 };

    let forecast = {};
    if (climate === "auto" && place) {
      try {
        forecast = await fetchForecast({
          lat: place.lat,
          lon: place.lon,
          start: dates[0],
          end: dates[dates.length - 1],
        });
      } catch {
        setError("Couldn’t load the forecast, so mild weather was used. Try again for live weather.");
      }
    }
    const days = dates.map((date) => ({
      date,
      weather: forecast[date] || { ...manualWeather, estimated: true },
      occasion,
    }));
    const missing = climate === "auto" ? days.filter((d) => d.weather.estimated).length : 0;

    setSubmitted({
      days,
      trip,
      capacity,
      placeName: place ? place.name : null,
      missing,
      // Saved outfits at the time of planning; starring later doesn't reshuffle.
      favorites: savedItemSets(),
    });
    setBusy(false);
    setPlanCount((n) => n + 1);
  }

  // Bring each new plan into view once it has rendered.
  useEffect(() => {
    if (planCount) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [planCount]);

  // Arrived from "Plan ahead" on the home screen. The form already holds the
  // request, so run it once.
  useEffect(() => {
    if (!request) return;
    makePlan();
    onRequestDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setDayOccasion(i, occ) {
    setSubmitted((s) => ({
      ...s,
      days: s.days.map((d, j) => (j === i ? { ...d, occasion: occ } : d)),
    }));
  }

  const plan = useMemo(
    () =>
      submitted &&
      buildPlan({
        items,
        days: submitted.days,
        trip: submitted.trip,
        capacity: submitted.capacity,
        favorites: submitted.favorites,
      }),
    [items, submitted],
  );

  const coverage = useMemo(() => {
    const counts = { top: 0, bottom: 0, outer: 0, shoes: 0 };
    for (const it of items) counts[prepareItem(it).cat] += 1;
    return counts;
  }, [items]);

  const endDate = addDays(startDate, numDays - 1);
  const beyondForecast = endDate > addDays(today, FORECAST_DAYS - 1);

  if (items.length < 2) {
    return (
      <div className="planner-screen screen-enter">
        <div className="pv-empty">
          <div className="empty-icon">
            <SuitcaseIcon />
          </div>
          <p className="empty-label">
            Add a few tops, bottoms and shoes first.
            <br />
            The planner builds every outfit from your wardrobe.
          </p>
          <button className="empty-action" onClick={onAddItems}>
            Add clothing
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="planner-screen screen-enter">
      <header className="pv-head">
        <h1 className="pv-title">Plan outfits</h1>
        <p className="pv-sub">Day-by-day looks for the weather, the occasion and what you can carry.</p>
      </header>

      <div className="pv-layout">
      <section className="pv-card pv-form">
        {/* WHERE */}
        <div className="pv-field">
          <label className="pv-label" htmlFor="pv-place">
            Where
          </label>
          <div className="pv-place">
            <input
              id="pv-place"
              className="pv-input"
              name="destination"
              placeholder="e.g. Lisbon…"
              spellCheck={false}
              value={query}
              autoComplete="off"
              onChange={(e) => {
                setQuery(e.target.value);
                if (place && e.target.value !== place.name) setPlace(null);
              }}
            />
            {query && (
              <button className="pv-input-clear" aria-label="Clear location" onClick={clearPlace}>
                ×
              </button>
            )}
            {suggestions.length > 0 && (
              <ul className="pv-suggest" role="listbox">
                {suggestions.map((s) => (
                  <li key={`${s.lat},${s.lon}`}>
                    <button onClick={() => choosePlace(s)}>
                      <span>{s.name}</span>
                      <small>{s.region}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button className="pv-link" onClick={useMyLocation} disabled={locating}>
            <PinIcon className="icon pv-link-icon" />
            {locating ? "Locating…" : "Use my location"}
          </button>
        </div>

        {/* WHEN */}
        <div className="pv-row">
          <div className="pv-field">
            <label className="pv-label" htmlFor="pv-start">
              Starting
            </label>
            <input
              id="pv-start"
              name="start-date"
              type="date"
              className="pv-input"
              min={today}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value || today)}
            />
          </div>
          <div className="pv-field">
            <span className="pv-label">Days</span>
            <div className="pv-stepper">
              <button aria-label="Fewer days" onClick={() => setNumDays((n) => Math.max(1, n - 1))}>
                −
              </button>
              <span>{numDays}</span>
              <button aria-label="More days" onClick={() => setNumDays((n) => Math.min(MAX_DAYS, n + 1))}>
                +
              </button>
            </div>
          </div>
        </div>

        {/* OCCASION */}
        <div className="pv-field">
          <span className="pv-label">Occasion</span>
          <div className="pv-chips">
            {OCCASIONS.map((o) => (
              <button
                key={o.id}
                className={`pv-chip ${occasion === o.id ? "on" : ""}`}
                onClick={() => setOccasion(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="pv-hint">You can change the occasion for individual days afterwards.</p>
        </div>

        {/* WEATHER */}
        <div className="pv-field">
          <span className="pv-label">Weather</span>
          <div className="pv-chips">
            <button
              className={`pv-chip ${climate === "auto" ? "on" : ""}`}
              disabled={!place}
              onClick={() => setClimate("auto")}
              title={place ? "" : "Pick a place to use the live forecast"}
            >
              Live forecast
            </button>
            {CLIMATES.map((c) => (
              <button
                key={c.id}
                className={`pv-chip ${climate === c.id ? "on" : ""}`}
                onClick={() => setClimate(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          {climate === "auto" ? (
            beyondForecast && (
              <p className="pv-hint">
                Forecasts reach {FORECAST_DAYS} days ahead; later days are planned as mild.
              </p>
            )
          ) : (
            <label className="pv-toggle">
              <input type="checkbox" checked={rain} onChange={(e) => setRain(e.target.checked)} />
              <span>Expect rain</span>
            </label>
          )}
          {!place && <p className="pv-hint">Pick a place to use the live forecast.</p>}
        </div>

        {/* TRIP + CAPACITY */}
        <div className="pv-field">
          <span className="pv-label">Trip</span>
          <div className="pv-seg">
            <button className={!trip ? "on" : ""} onClick={() => setTrip(false)}>
              Staying home
            </button>
            <button className={trip ? "on" : ""} onClick={() => setTrip(true)}>
              Packing a bag
            </button>
          </div>
        </div>

        {trip && (
          <div className="pv-field">
            <label className="pv-label" htmlFor="pv-cap">
              Carrying capacity <em>{capacity} pieces</em>
            </label>
            <input
              id="pv-cap"
              type="range"
              className="pv-range"
              min={2}
              max={30}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
            />
            <div className="pv-chips">
              {CAPACITY_PRESETS.map((p) => (
                <button
                  key={p.label}
                  className={`pv-chip ${capacity === p.value ? "on" : ""}`}
                  onClick={() => setCapacity(p.value)}
                >
                  {p.label} · {p.value}
                </button>
              ))}
            </div>
            <p className="pv-hint">Every top, bottom, jacket and pair of shoes counts as one piece.</p>
          </div>
        )}

        {error && <p className="pv-error">{error}</p>}

        <button className="generate-btn pv-go" onClick={makePlan} disabled={busy}>
          {busy ? "Checking the forecast…" : `Plan ${numDays} day${numDays > 1 ? "s" : ""}`}
        </button>
      </section>

      {/* RESULTS (desktop: before planning, show what the planner has to work with) */}
      {!plan && (
        <aside className="pv-placeholder" aria-label="Wardrobe overview">
          <h2 className="pv-h2">Your plan appears here</h2>
          <p className="pv-sub">
            Pick a place, dates and an occasion, then plan. Each day gets an outfit for its forecast,
            and with a bag you also get a packing list that fits it.
          </p>
          <div className="pv-coverage">
            <h3 className="pv-h3">What the planner can use</h3>
            <ul>
              {CATS.map((cat) => (
                <li key={cat}>
                  <span>{CAT_LABEL[cat]}</span>
                  <strong>{coverage[cat]}</strong>
                </li>
              ))}
            </ul>
            {CATS.filter((c) => c !== "outer" && !coverage[c]).map((c) => (
              <p key={c} className="pv-note">
                No {CAT_LABEL[c].toLowerCase()} yet: outfits will be missing them.{" "}
                <button className="pv-link" onClick={onAddItems}>
                  Add some
                </button>
              </p>
            ))}
          </div>
        </aside>
      )}
      {plan && (
        <section className="pv-result" ref={resultRef}>
          <div className="pv-result-head">
            <div>
              <h2 className="pv-h2">
                {submitted.placeName || "Your plan"} · {submitted.days.length} day
                {submitted.days.length > 1 ? "s" : ""}
              </h2>
              <p className="pv-sub">
                {shortDate(submitted.days[0].date)}
                {submitted.days.length > 1 && ` – ${shortDate(submitted.days[submitted.days.length - 1].date)}`}
              </p>
            </div>
            <button className="pv-unit" onClick={() => setUnit(unit === "C" ? "F" : "C")}>
              °{unit}
            </button>
          </div>

          {submitted.missing > 0 && (
            <p className="pv-note">
              No forecast yet for {submitted.missing} day{submitted.missing > 1 ? "s" : ""} — planned as mild.
            </p>
          )}
          {plan.warnings.map((w) => (
            <p key={w} className="pv-note">
              {w}
            </p>
          ))}

          {plan.trip && plan.capsule.length > 0 && (
            <div className="pv-card pv-pack">
              <div className="pv-pack-head">
                <h3 className="pv-h3">Pack these</h3>
                <span className="pv-pack-count">
                  {plan.capsule.length} / {submitted.capacity} pieces
                </span>
              </div>
              <div className="pv-meter" aria-hidden>
                <span style={{ width: `${Math.min(100, (plan.capsule.length / submitted.capacity) * 100)}%` }} />
              </div>
              {CATS.map((cat) => {
                const pieces = plan.capsule.filter((p) => p.cat === cat);
                if (!pieces.length) return null;
                return (
                  <div key={cat} className="pv-pack-group">
                    <p className="pv-pack-cat">{CAT_LABEL[cat]}</p>
                    <div className="pv-pack-items">
                      {pieces.map((p) => (
                        <div key={p.id} className="pv-pack-item">
                          <Thumb piece={p} size="sm" />
                          <span className="pv-pack-name">{sentence(p.name)}</span>
                          <span className="pv-pack-wears">×{p.wears}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              {plan.capsule.length < submitted.capacity && (
                <p className="pv-hint">You have room to spare — more pieces wouldn't improve the plan.</p>
              )}
            </div>
          )}

          <ol className="pv-days">
            {plan.days.map((day, i) => {
              const wl = weatherLabel(day.weather.code);
              const pieces = ["outer", "top", "bottom", "shoes"].map((k) => day.outfit[k]).filter(Boolean);
              return (
                <li key={day.date} className="pv-card pv-day">
                  <div className="pv-day-head">
                    <div>
                      <p className="pv-day-num">Day {i + 1}</p>
                      <p className="pv-day-date">{shortDate(day.date)}</p>
                    </div>
                    <StarButton
                      className="pv-star"
                      itemIds={pieces.map((p) => p.id)}
                      name={outfitName(pieces)}
                      source="plan"
                    />
                    <div className="pv-wx">
                      <span className="pv-wx-label">{day.weather.estimated ? "Estimate" : wl.text}</span>
                      <span>
                        {formatTemp(day.weather.tMax, unit)} / {formatTemp(day.weather.tMin, unit)}
                      </span>
                      {day.rainy && <span className="pv-wx-rain">{Math.round(day.weather.rainProb)}% rain</span>}
                    </div>
                  </div>
                  <select
                    className="pv-select"
                    value={day.occasion}
                    aria-label={`Occasion for day ${i + 1}`}
                    onChange={(e) => setDayOccasion(i, e.target.value)}
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <div className="pv-outfit">
                    {pieces.map((p) => (
                      <div key={p.cat} className="pv-piece">
                        <Thumb piece={p} />
                        <span className="pv-piece-name">{sentence(p.name)}</span>
                      </div>
                    ))}
                  </div>
                  <p className="pv-day-note">{day.notes.join(" ")}</p>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      </div>
    </div>
  );
}

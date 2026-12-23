// "Today's look": the outfit on the home screen.
//
// GET /generate-outfit/{item_id} styles an outfit around a base piece, so the
// local planner first picks a base piece that suits today. The result is kept
// on the device for the day: the endpoint calls Gemini, which is slow and
// metered, so it should not run on every visit.
import { fetchOutfit } from "./api";
import { buildPlan, CLIMATES, comboScore, DEFAULT_ROUTINE, describeDay, prepareItem } from "./planner";
import { fetchForecast, parseISODate } from "./weather";

const LOOK_KEY = "pv.today";
const WORN_KEY = "pv.worn";
const WORN_LIMIT = 365;
const REST_DAYS = 3; // don't rebuild a look around a top worn this recently

const same = (a, b) => String(a) === String(b);
const wardrobeKey = (items) => items.map((i) => String(i.id)).sort().join("|");

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or private mode */
  }
}

// ---- wear history -------------------------------------------------------

/** [{ date, itemIds }], newest first, at most one entry per day. */
export const readWorn = () => {
  const worn = read(WORN_KEY, []);
  return Array.isArray(worn) ? worn : [];
};

export const wornOn = (date) => readWorn().find((w) => w.date === date) || null;

export function markWorn(date, itemIds) {
  const rest = readWorn().filter((w) => w.date !== date);
  write(WORN_KEY, [{ date, itemIds }, ...rest].slice(0, WORN_LIMIT));
}

export const unmarkWorn = (date) =>
  write(WORN_KEY, readWorn().filter((w) => w.date !== date));

// ---- choosing the look --------------------------------------------------

/** Categories a look can't do without that this wardrobe lacks. */
export function missingForLook(items) {
  const cats = new Set(items.map((i) => prepareItem(i).cat));
  return ["top", "bottom"].filter((c) => !cats.has(c));
}

async function todayContext(date) {
  const weekday = parseISODate(date).getDay();
  const occasion =
    read("pv.week.overrides", {})[date] || read("pv.routine", DEFAULT_ROUTINE)[weekday] || "casual";

  const mild = CLIMATES.find((c) => c.id === "mild");
  let weather = { tMax: mild.tMax, tMin: mild.tMin, rainProb: 0, estimated: true };
  const place = read("pv.place", null);
  if (place) {
    try {
      const forecast = await fetchForecast({
        lat: place.lat,
        lon: place.lon,
        start: date,
        end: date,
        signal: AbortSignal.timeout(6000),
      });
      weather = forecast[date] || weather;
    } catch {
      /* keep mild */
    }
  }
  return { date, occasion, weather };
}

/** The planner's outfit for today. Rotates through the week, skips recent tops. */
function plannerOutfit(items, day) {
  const recent = new Set(
    readWorn()
      .filter((w) => {
        const age = (parseISODate(day.date) - parseISODate(w.date)) / 86400000;
        return age > 0 && age <= REST_DAYS;
      })
      .flatMap((w) => w.itemIds.map(String)),
  );
  const rested = items.filter((i) => prepareItem(i).cat !== "top" || !recent.has(String(i.id)));
  const pool = missingForLook(rested).length ? items : rested;

  // Planning up to today's weekday makes the pick rotate from day to day.
  const position = (parseISODate(day.date).getDay() + 6) % 7;
  const days = Array.from({ length: position + 1 }, () => day);
  return buildPlan({ items: pool, days, trip: false, capacity: 99 }).days.at(-1).outfit;
}

// The model can repeat a category (two pairs of trousers) or leave one out.
// Tops may be layered; everything else is worn once.
const LIMIT = { top: 2, bottom: 1, outer: 1, shoes: 1 };
const ORDER = ["outer", "top", "bottom", "shoes"];

function assemble(ids, items, fallback) {
  const counts = { top: 0, bottom: 0, outer: 0, shoes: 0 };
  const picked = [];
  for (const id of ids) {
    const item = items.find((i) => same(i.id, id));
    if (!item || picked.some((p) => same(p.id, id))) continue;
    const piece = prepareItem(item);
    if (counts[piece.cat] >= LIMIT[piece.cat]) continue;
    counts[piece.cat] += 1;
    picked.push(piece);
  }
  for (const cat of ["top", "bottom"]) {
    if (!counts[cat] && fallback[cat]) picked.push(fallback[cat]);
  }
  return picked.sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat)).map((p) => p.id);
}

async function generate(items, date, styleId) {
  const day = await todayContext(date);
  const suggestion = plannerOutfit(items, day);
  const base = suggestion.top || suggestion.bottom;

  const data = await fetchOutfit(base.id, styleId, AbortSignal.timeout(60000));
  const ids = Array.isArray(data?.outfit) ? data.outfit.map((p) => p?.id) : [];

  const look = {
    date,
    wardrobe: wardrobeKey(items),
    style: styleId || null,
    day,
    itemIds: assemble([base.id, ...ids], items, suggestion),
  };
  saveLook(look);
  return look;
}

// One look per style, so going back to a style already seen today is instant.
const isCurrent = (look, date, wardrobe) =>
  look?.date === date && look.wardrobe === wardrobe && Array.isArray(look.itemIds);

function readLooks() {
  const looks = read(LOOK_KEY, []);
  return Array.isArray(looks) ? looks : [];
}

function saveLook(look) {
  const others = readLooks().filter(
    (l) => isCurrent(l, look.date, look.wardrobe) && l.style !== look.style,
  );
  write(LOOK_KEY, [look, ...others]);
}

/** Today's saved look in this style, if it was made from this same wardrobe. */
export function savedLook(items, date, styleId) {
  const wardrobe = wardrobeKey(items);
  return (
    readLooks().find((l) => isCurrent(l, date, wardrobe) && l.style === (styleId || null)) || null
  );
}

// Shared while in flight, so remounting the screen can't start a second call.
const inFlight = new Map();

export function loadTodayLook(items, date, styleId) {
  const saved = savedLook(items, date, styleId);
  if (saved) return Promise.resolve(saved);
  const key = `${date}:${styleId || ""}:${wardrobeKey(items)}`;
  if (!inFlight.has(key)) {
    inFlight.set(key, generate(items, date, styleId).finally(() => inFlight.delete(key)));
  }
  return inFlight.get(key);
}

// ---- working with a look ------------------------------------------------

/** Other pieces that could take this one's place, best match first. */
export function alternatives(look, items, id) {
  const pieces = look.itemIds.map((x) => items.find((i) => same(i.id, x))).filter(Boolean).map(prepareItem);
  const old = pieces.find((p) => same(p.id, id));
  if (!old) return [];
  const day = describeDay(look.day);
  const rest = Object.fromEntries(pieces.filter((p) => p !== old).map((p) => [p.cat, p]));
  const score = (p) => comboScore({ ...rest, [p.cat]: p }, day);
  return items
    .map(prepareItem)
    .filter((p) => p.cat === old.cat && !pieces.some((x) => same(x.id, p.id)))
    .sort((a, b) => score(b) - score(a));
}

export function replacePiece(look, oldId, newId) {
  const next = { ...look, itemIds: look.itemIds.map((x) => (same(x, oldId) ? newId : x)) };
  saveLook(next);
  return next;
}

/** "Casual" / "Smart casual" / "Dressy" from how formal the pieces are. */
export function styleTag(pieces) {
  if (!pieces.length) return "";
  const avg = pieces.reduce((sum, p) => sum + p.formality, 0) / pieces.length;
  if (avg < 2) return "Casual";
  return avg < 3.3 ? "Smart casual" : "Dressy";
}

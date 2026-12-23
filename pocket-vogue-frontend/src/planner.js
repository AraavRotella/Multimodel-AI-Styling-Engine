// Trip / multi-day outfit planner.
//
// Pure functions, no network and no React: given the wardrobe items returned
// by the backend (`/wardrobe/`), a list of days (each with weather and an
// occasion) and an optional carrying capacity, it picks what to pack and what
// to wear each day.
//
// All temperatures are in °C internally.

export const CATS = ["top", "bottom", "outer", "shoes"];
export const CAT_LABEL = {
  top: "Tops",
  bottom: "Bottoms",
  outer: "Outerwear",
  shoes: "Shoes",
};

export const OCCASIONS = [
  { id: "casual", label: "Casual", formality: 1.5 },
  { id: "work", label: "Work", formality: 3 },
  { id: "dinner", label: "Dinner out", formality: 3.5 },
  { id: "formal", label: "Formal", formality: 4.5 },
  { id: "active", label: "Active", formality: 0.5 },
  { id: "outdoor", label: "Outdoors", formality: 1 },
];
const OCC_BY_ID = Object.fromEntries(OCCASIONS.map((o) => [o.id, o]));

// Sunday-first, as Date#getDay() counts. Weekdays default to work.
export const DEFAULT_ROUTINE = ["casual", "work", "work", "work", "work", "work", "casual"];

export const CLIMATES = [
  { id: "cold", label: "Cold", tMax: 4, tMin: -2 },
  { id: "cool", label: "Cool", tMax: 13, tMin: 7 },
  { id: "mild", label: "Mild", tMax: 21, tMin: 14 },
  { id: "warm", label: "Warm", tMax: 27, tMin: 20 },
  { id: "hot", label: "Hot", tMax: 33, tMin: 25 },
];

// ---------------------------------------------------------------------------
// Item understanding. Labels come from the backend's CLIP zero-shot
// classifier, e.g. "a photo of a hoodie or sweatshirt".
// ---------------------------------------------------------------------------

// `warmth` is the insulation an item adds (t-shirt 1 … coat 4); `formality`
// runs 0 (gym) … 5 (black tie). First match wins, so order matters.
const TYPE_RULES = [
  { match: "hoodie", cat: "top", name: "hoodie", warmth: 3, formality: 0.5 },
  { match: "sweater", cat: "top", name: "sweater", warmth: 3.5, formality: 2.5 },
  { match: "button-up", cat: "top", name: "button-up shirt", warmth: 1.5, formality: 3.5 },
  { match: "t-shirt", cat: "top", name: "t-shirt", warmth: 1, formality: 1 },
  { match: "jacket", cat: "outer", name: "jacket", warmth: 4, formality: 2.5 },
  { match: "jeans", cat: "bottom", name: "jeans", warmth: 3, formality: 2 },
  { match: "pants", cat: "bottom", name: "pants", warmth: 2.5, formality: 3 },
  { match: "shorts", cat: "bottom", name: "shorts", warmth: 0.5, formality: 0.8 },
  { match: "skirt", cat: "bottom", name: "skirt / dress", warmth: 1, formality: 3 },
  { match: "shoes", cat: "shoes", name: "shoes", warmth: 0, formality: 1.8 },
];

// [substring of the CLIP colour label, family, display name, neutral?]
// Order matters: more specific phrases come before generic ones.
const COLOR_RULES = [
  ["multicolor", "multi", "multicolor", false],
  ["metallic", "metal", "metallic", false],
  ["charcoal", "charcoal", "charcoal", true],
  ["denim", "denim", "denim", true],
  ["navy", "navy", "navy", true],
  ["black", "black", "black", true],
  ["white", "white", "white", true],
  ["grey", "grey", "grey", true],
  ["beige", "beige", "beige", true],
  ["brown", "brown", "brown", true],
  ["olive", "olive", "olive", true],
  ["rust", "rust", "rust", false],
  ["burgundy", "burgundy", "burgundy", false],
  ["hot pink", "hotpink", "hot pink", false],
  ["pink", "pink", "pink", false],
  ["forest", "green", "forest green", false],
  ["mint", "mint", "mint", false],
  ["mustard", "mustard", "mustard", false],
  ["yellow", "yellow", "yellow", false],
  ["lavender", "lavender", "lavender", false],
  ["purple", "purple", "purple", false],
  ["orange", "orange", "orange", false],
  ["royal", "royal", "royal blue", false],
  ["light blue", "lightblue", "light blue", false],
  ["red", "red", "red", false],
  ["green", "green", "green", false],
  ["blue", "blue", "blue", false],
];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function prepareItem(item) {
  const type = (item.clothing_type || "").replace("a photo of ", "").trim();
  const t = type.toLowerCase();
  const rule = TYPE_RULES.find((r) => t.includes(r.match)) || {
    cat: "top",
    name: type || "piece",
    warmth: 1.5,
    formality: 2,
  };

  const mat = (item.material || "").toLowerCase();
  const synthetic = mat.includes("synthetic");
  let warmth = rule.warmth;
  let formality = rule.formality;
  if (mat.includes("wool")) {
    warmth += 1;
    formality += 0.3;
  } else if (mat.includes("linen") || mat.includes("silk")) {
    warmth -= 0.7;
    formality += 0.5;
  } else if (mat.includes("leather")) {
    warmth += rule.cat === "shoes" ? 0 : 0.5;
    formality += 0.8;
  } else if (synthetic) {
    formality -= 0.8;
    if (rule.cat === "outer") warmth -= 1.5; // shell / windbreaker, not a coat
  }
  const graphic = !!item.has_graphic;
  if (graphic) formality -= 1.2;

  const colorText = (item.color || "").toLowerCase();
  const colorRule = COLOR_RULES.find(([m]) => colorText.includes(m));
  const [, family, colorName, neutral] = colorRule || [null, "other", "", true];

  return {
    id: item.id,
    item,
    cat: rule.cat,
    type: rule.name,
    name: `${colorName ? colorName + " " : ""}${rule.name}`,
    warmth: Math.max(0, warmth),
    formality: clamp(formality, 0, 5),
    family,
    neutral,
    graphic,
    synthetic,
    material: mat.replace("clothing made of ", ""),
    styleFit: item.style_fit ?? null, // 0–1, only when a style is chosen
  };
}

// ---------------------------------------------------------------------------
// Weather
// ---------------------------------------------------------------------------

export function bandFor(feelC) {
  if (feelC <= 4) return "freezing";
  if (feelC <= 11) return "cold";
  if (feelC <= 17) return "cool";
  if (feelC <= 23) return "mild";
  if (feelC <= 29) return "warm";
  return "hot";
}

const BAND_ADVICE = {
  freezing: "Freezing — thick layers.",
  cold: "Cold — properly layered.",
  cool: "Cool — a light layer helps.",
  mild: "Mild — easy and comfortable.",
  warm: "Warm — light and breathable.",
  hot: "Hot — keep it minimal and airy.",
};

export function describeDay(day) {
  const w = day.weather || {};
  const tMax = w.tMax ?? 20;
  const tMin = w.tMin ?? tMax - 6;
  const feel = tMax * 0.6 + tMin * 0.4;
  const rainy = (w.rainProb ?? 0) >= 50 || !!w.snow;
  // Warmth the outfit should add up to. Tee + shorts ≈ 1.5 (hot day),
  // tee + jeans ≈ 4 (20 °C), sweater + jeans + jacket ≈ 10.5 (≈ 2 °C).
  const need = clamp(1.5 + (30 - feel) * 0.33 + (w.snow ? 0.5 : 0), 1.5, 12);
  return {
    ...day,
    feel,
    band: bandFor(feel),
    rainy,
    need,
    occ: OCC_BY_ID[day.occasion] || OCC_BY_ID.casual,
  };
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

function pairColor(a, b) {
  if (!a || !b) return 0;
  let s;
  if (a.family === "multi" || b.family === "multi") {
    s = (a.neutral && a.family !== "multi") || (b.neutral && b.family !== "multi") ? 0.3 : -2.5;
  } else if (a.neutral && b.neutral) {
    s = a.family === b.family ? (a.family === "denim" ? -1.2 : 0.3) : 1.2;
  } else if (a.neutral || b.neutral) {
    s = 1.0;
  } else {
    s = a.family === b.family ? 0.6 : -1.6;
  }
  if (a.graphic && b.graphic) s -= 2.5;
  return s;
}

export function comboScore(c, day) {
  const { top, bottom, outer, shoes } = c;
  const id = day.occ.id;
  let s = 0;

  // Weather: total insulation vs. what the day asks for.
  // On a rainy day a jacket can be worn open or taken off, so only half its
  // warmth counts against the forecast.
  const outerWarmth = (outer?.warmth || 0) * (day.rainy ? 0.5 : 1);
  const total = (top?.warmth || 0) + (bottom?.warmth || 0) + outerWarmth;
  s -= Math.abs(total - day.need) * 1.4;
  if (day.rainy && outer) s += 2.5;
  // A jacket can't make up for bare legs on a cool day.
  if (bottom?.type === "shorts") {
    if (day.feel < 18) s -= (18 - day.feel) * 0.5;
    // Shorts under a sweater or jacket reads odd outside of sport.
    if (id !== "active" && (outer || top?.warmth >= 3)) s -= 2.5;
  }

  // Occasion: how dressed-up the outfit reads.
  const parts = [
    [top, 1],
    [bottom, 1],
    [shoes, 0.7],
    [outer, 0.5],
  ].filter(([p]) => p);
  const wsum = parts.reduce((a, [, w]) => a + w, 0) || 1;
  const formality = parts.reduce((a, [p, w]) => a + p.formality * w, 0) / wsum;
  const dressy = id === "work" || id === "dinner" || id === "formal";
  s -= Math.abs(formality - day.occ.formality) * (dressy ? 2.4 : 1.6);
  for (const [p] of parts) {
    if (id === "active" && p.synthetic) s += 1.2;
    if (id === "active" && p.family === "denim") s -= 1;
    if (id === "outdoor" && p.synthetic) s += 0.6;
    if (dressy && p.graphic) s -= 1.5;
  }

  // Chosen style: nudges the pick, but never past the weather.
  for (const [p, w] of parts) {
    if (p.styleFit != null) s += (p.styleFit - 0.5) * 3 * w;
  }
  if (dressy && bottom?.type === "shorts") s -= 3;
  if (dressy && top?.type === "hoodie") s -= 2;

  // Colour harmony.
  s += pairColor(top, bottom);
  if (outer) s += 0.6 * pairColor(outer, top) + 0.5 * pairColor(outer, bottom);
  s += 0.5 * pairColor(shoes, bottom);

  return s;
}

const WEAR_PENALTY = { top: 1.0, bottom: 0.4, outer: 0.12, shoes: 0.12 };

function listsFor(pool) {
  const by = { top: [], bottom: [], outer: [], shoes: [] };
  for (const p of pool) by[p.cat].push(p);
  return {
    tops: by.top.length ? by.top : [null],
    bottoms: by.bottom.length ? by.bottom : [null],
    outers: [...by.outer, null], // outerwear is always optional
    shoes: by.shoes.length ? by.shoes : [null],
  };
}

// Pick the best outfit for every day from `pool`, spreading wear across
// pieces so the same top/bottom isn't repeated needlessly.
function planDays(pool, days, favorites = []) {
  const { tops, bottoms, outers, shoes } = listsFor(pool);
  // Saved outfits, indexed by their top|bottom pair. A day whose weather and
  // occasion suit a saved pairing gets a nudge towards it; the nudge is small
  // enough that a cold-weather outfit never wins on a hot day.
  const favByPair = new Map();
  for (const fav of favorites) {
    const ids = new Set(fav.map(String));
    for (const t of tops) {
      if (!t || !ids.has(String(t.id))) continue;
      for (const b of bottoms) {
        if (!b || !ids.has(String(b.id))) continue;
        const k = `${t.id}|${b.id}`;
        if (!favByPair.has(k)) favByPair.set(k, []);
        favByPair.get(k).push(ids);
      }
    }
  }
  const favBonus = (pairFavs, outer, sh) => {
    let best = 0;
    for (const ids of pairFavs) {
      const b = 1.8 + (outer && ids.has(String(outer.id)) ? 0.4 : 0) + (sh && ids.has(String(sh.id)) ? 0.4 : 0);
      if (b > best) best = b;
    }
    return best;
  };
  const uses = new Map();
  const pairs = new Set();
  const out = [];
  let total = 0;

  for (const day of days) {
    let best = null;
    let bestScore = -Infinity;
    for (const top of tops) {
      for (const bottom of bottoms) {
        const pairKey = `${top?.id}|${bottom?.id}`;
        const pairPenalty = pairs.has(pairKey) ? 4 : 0;
        const pairFavs = favByPair.get(pairKey);
        for (const outer of outers) {
          for (const sh of shoes) {
            const combo = { top, bottom, outer, shoes: sh };
            let s = comboScore(combo, day) - pairPenalty;
            if (pairFavs) s += favBonus(pairFavs, outer, sh);
            for (const p of [top, bottom, outer, sh]) {
              if (p) s -= (uses.get(p.id) || 0) * WEAR_PENALTY[p.cat];
            }
            if (s > bestScore) {
              bestScore = s;
              best = combo;
            }
          }
        }
      }
    }
    for (const p of [best.top, best.bottom, best.outer, best.shoes]) {
      if (p) uses.set(p.id, (uses.get(p.id) || 0) + 1);
    }
    pairs.add(`${best.top?.id}|${best.bottom?.id}`);
    total += bestScore;
    out.push(best);
  }
  return { combos: out, total, uses };
}

// Keep the search small on big wardrobes: for each category keep the items
// closest to the occasion's dress code, but always keep the warmest and the
// lightest piece so weather range is still covered.
function prefilter(prepared, days) {
  const target = days.reduce((a, d) => a + d.occ.formality, 0) / (days.length || 1);
  const limits = { top: 10, bottom: 10, outer: 6, shoes: 6 };
  const kept = [];
  for (const cat of CATS) {
    const items = prepared.filter((p) => p.cat === cat);
    if (items.length <= limits[cat]) {
      kept.push(...items);
      continue;
    }
    const rank = (p) => -Math.abs(p.formality - target) + (p.neutral ? 0.5 : 0) + (p.styleFit ?? 0) * 2;
    const sorted = [...items].sort((a, b) => rank(b) - rank(a));
    const pick = new Set(sorted.slice(0, limits[cat] - 2));
    pick.add([...items].sort((a, b) => b.warmth - a.warmth)[0]);
    pick.add([...items].sort((a, b) => a.warmth - b.warmth)[0]);
    kept.push(...pick);
  }
  return kept;
}

// Choose at most `capacity` pieces that dress every day well.
function chooseCapsule(pool, days, capacity, warnings, favorites = []) {
  const cap = Math.max(1, Math.floor(capacity));
  const { tops, bottoms, outers, shoes } = listsFor(pool);

  // Seed with the single outfit that suits the whole trip best.
  let seed = null;
  let seedScore = -Infinity;
  for (const top of tops)
    for (const bottom of bottoms)
      for (const outer of outers)
        for (const sh of shoes) {
          const combo = { top, bottom, outer, shoes: sh };
          const s = days.reduce((a, d) => a + comboScore(combo, d), 0);
          if (s > seedScore) {
            seedScore = s;
            seed = combo;
          }
        }
  const seedItems = [seed.top, seed.bottom, seed.shoes, seed.outer].filter(Boolean);
  if (cap < seedItems.length) {
    warnings.push(
      `A capacity of ${cap} is too small for a full outfit, so some pieces are missing.`,
    );
  }
  const chosen = new Set(seedItems.slice(0, cap));

  const scoreOf = (set) => planDays([...set], days, favorites).total;
  let current = scoreOf(chosen);
  while (chosen.size < cap) {
    let bestItem = null;
    let bestGain = 0;
    for (const it of pool) {
      if (chosen.has(it)) continue;
      chosen.add(it);
      const gain = scoreOf(chosen) - current;
      chosen.delete(it);
      if (gain > bestGain) {
        bestGain = gain;
        bestItem = it;
      }
    }
    if (!bestItem || bestGain < 0.5) break; // nothing else is worth the space
    chosen.add(bestItem);
    current += bestGain;
  }
  return [...chosen];
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * @param items    wardrobe rows from the backend
 * @param days     [{ date, weather: { tMax, tMin, rainProb, snow }, occasion }]
 * @param trip     true → choose a packing list within `capacity`
 * @param capacity maximum number of pieces that can be carried (trip only)
 */
export function buildPlan({ items, days, trip, capacity, favorites = [] }) {
  const prepared = items.map(prepareItem);
  const dayInfos = days.map(describeDay);
  const warnings = [];

  for (const cat of ["top", "bottom", "shoes"]) {
    if (!prepared.some((p) => p.cat === cat)) {
      warnings.push(`Your wardrobe has no ${CAT_LABEL[cat].toLowerCase()} yet, so outfits are incomplete.`);
    }
  }
  if (!prepared.length || !dayInfos.length) {
    return { days: [], capsule: [], warnings, trip };
  }

  let pool = prefilter(prepared, dayInfos);
  // Pieces from saved outfits always stay in the running.
  const favIds = new Set(favorites.flat().map(String));
  const kept = new Set(pool.map((p) => p.id));
  for (const p of prepared) if (favIds.has(String(p.id)) && !kept.has(p.id)) pool.push(p);
  if (trip) pool = chooseCapsule(pool, dayInfos, capacity, warnings, favorites);

  const { combos, uses } = planDays(pool, dayInfos, favorites);

  const planned = dayInfos.map((day, i) => {
    const outfit = combos[i];
    const total =
      (outfit.top?.warmth || 0) +
      (outfit.bottom?.warmth || 0) +
      (outfit.outer?.warmth || 0) * (day.rainy ? 0.5 : 1);
    const notes = [BAND_ADVICE[day.band]];
    if (day.rainy) {
      const spare = pool.find((p) => p.cat === "outer");
      const wet = day.weather?.snow ? "Snow" : "Rain";
      if (outfit.outer) notes.push(`${wet} expected — your outer layer has you covered.`);
      else if (spare) notes.push(`${wet} expected — keep the ${spare.name} handy.`);
      else notes.push(`${wet} expected and there's no jacket ${trip ? "in your bag" : "in your wardrobe"} — bring an umbrella.`);
    }
    if (day.need - total > 2.5) {
      notes.push("Colder than your wardrobe handles well — consider adding a warm layer.");
    } else if (total - day.need > 3.5) {
      notes.push("Warmer than ideal — the lightest pieces you have.");
    }
    return {
      date: day.date,
      weather: day.weather,
      band: day.band,
      rainy: day.rainy,
      occasion: day.occasion,
      outfit,
      notes,
    };
  });

  if (planned.some((d) => d.notes.some((n) => n.startsWith("Colder")))) {
    warnings.push("Some days are colder than your wardrobe covers — consider adding warmer pieces.");
  }

  const capsule = pool
    .map((p) => ({ ...p, wears: uses.get(p.id) || 0 }))
    .filter((p) => p.wears > 0)
    .sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat) || b.wears - a.wears);

  return { days: planned, capsule, warnings, trip };
}

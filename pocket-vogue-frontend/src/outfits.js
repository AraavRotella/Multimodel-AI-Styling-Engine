// Saved outfits: starred suggestions and outfits the user put together.
// Stored on the device (localStorage) and shared by every screen through a
// tiny subscribe/snapshot store, so a star on one screen shows everywhere.
import { useSyncExternalStore } from "react";

const KEY = "pv.outfits";
const listeners = new Set();
let cache = load();

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((o) => o && Array.isArray(o.itemIds)) : [];
  } catch {
    return [];
  }
}

function commit(next) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or private mode: keep it for this session */
  }
  for (const l of listeners) l();
}

// Another tab or window changed the list.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = load();
      for (const l of listeners) l();
    }
  });
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Item ids of every saved outfit, read once (for planning). */
export const savedItemSets = () => cache.map((o) => o.itemIds);

export function useSavedOutfits() {
  return useSyncExternalStore(subscribe, () => cache, () => cache);
}

/** Same pieces, in any order, make the same outfit. */
export const outfitKey = (ids) => [...ids].map(String).sort().join("|");

export function findOutfit(outfits, ids) {
  const k = outfitKey(ids);
  return outfits.find((o) => outfitKey(o.itemIds) === k) || null;
}

export function saveOutfit({ name, itemIds, source }) {
  const existing = findOutfit(cache, itemIds);
  if (existing) return existing;
  const outfit = {
    id: `o${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: (name || "").trim() || "Untitled outfit",
    itemIds: [...itemIds],
    source: source || "custom",
    createdAt: new Date().toISOString(),
  };
  commit([outfit, ...cache]);
  return outfit;
}

export function updateOutfit(id, patch) {
  commit(cache.map((o) => (o.id === id ? { ...o, ...patch } : o)));
}

export function removeOutfit(id) {
  commit(cache.filter((o) => o.id !== id));
}

/** Put a removed outfit back where it was (undo). */
export function restoreOutfit(outfit, index) {
  if (cache.some((o) => o.id === outfit.id)) return;
  const next = [...cache];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, outfit);
  commit(next);
}

export const SOURCE_LABEL = {
  week: "From your week",
  plan: "From a plan",
  ai: "From the stylist",
  custom: "Made by you",
};

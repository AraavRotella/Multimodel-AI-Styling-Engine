// Helpers shared by the planner screens.
import { useEffect, useState } from "react";
import { parseISODate } from "./weather";
export function usePersistent(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode: ignore */
    }
  }, [key, value]);
  return [value, setValue];
}

export const shortDate = (iso) =>
  parseISODate(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

export const sentence = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "Grey hoodie and navy jeans" from planner pieces (top and bottom first). */
export function outfitName(pieces) {
  const order = ["top", "bottom", "outer", "shoes"];
  const names = [...pieces]
    .sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat))
    .slice(0, 2)
    .map((p) => p.name);
  return sentence(names.join(" and "));
}

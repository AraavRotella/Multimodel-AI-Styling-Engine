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

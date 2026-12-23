import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchStyles } from "./api";
import { usePersistent } from "./util";

/**
 * The styles on offer and the one this person picked (kept on the device).
 * `styledItems` are the wardrobe items marked with how well they suit it,
 * which is what makes the planner lean towards that style.
 */
export function useStyles(items, ready) {
  const [styleId, setStyleId] = usePersistent("pv.style", null);
  const [result, setResult] = useState({ key: null, styles: [], failed: false });
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}:${items.map((i) => i.id).join()}`;

  useEffect(() => {
    if (!ready || !items.length) return;
    const ctrl = new AbortController();
    fetchStyles(ctrl.signal)
      .then((styles) => setResult({ key, styles, failed: false }))
      .catch(() => {
        if (!ctrl.signal.aborted) setResult({ key, styles: [], failed: true });
      });
    return () => ctrl.abort();
    // `key` stands for the wardrobe's contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  const status = result.key !== key ? "loading" : result.failed ? "error" : "ready";
  const { styles } = result;
  const style = styles.find((s) => s.id === styleId) || null;
  const styledItems = useMemo(
    () => (style ? items.map((i) => ({ ...i, style_fit: style.item_fit[String(i.id)] })) : items),
    [items, style],
  );
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { styles, status, styleId, style, setStyleId, styledItems, reload };
}

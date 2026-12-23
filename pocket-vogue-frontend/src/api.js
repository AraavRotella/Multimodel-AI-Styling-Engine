export const API_BASE = "https://multimodel-ai-styling-engine-production.up.railway.app";

async function getJSON(path, signal) {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) throw new Error(`${path} failed (${res.status})`);
  return res.json();
}

const withStyle = (path, styleId) => (styleId ? `${path}?style=${encodeURIComponent(styleId)}` : path);

/** An outfit around one piece, optionally in a style from fetchStyles(). */
export const fetchOutfit = (itemId, styleId, signal) =>
  getJSON(withStyle(`/generate-outfit/${itemId}`, styleId), signal);

/** Every style, with how well the wardrobe and each piece suit it. */
export const fetchStyles = (signal) => getJSON("/styles/", signal).then((d) => d.styles);

/** The colours the wardrobe is missing, optionally for one style. */
export const fetchRecommendations = (styleId, signal) =>
  getJSON(withStyle("/recommendations/", styleId), signal).then((d) => d.recommendations);

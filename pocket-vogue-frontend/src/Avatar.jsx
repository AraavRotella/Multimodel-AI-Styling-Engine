import { useEffect, useMemo, useRef, useState } from "react";
import { backdropHex, drawAvatar, paint, SIZE } from "./pixelAvatar";
import "./avatar.css";

// The square around the face, for small round pictures.
const HEAD = { x: 12, y: 1, size: 24 };
const FULL = { x: 0, y: 0, size: SIZE };

/** True for a moment every few seconds; never with reduced motion. */
function useBlink(on) {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer;
    const open = () => {
      setClosed(false);
      timer = setTimeout(close, 2500 + Math.random() * 3500);
    };
    const close = () => {
      setClosed(true);
      timer = setTimeout(open, 140);
    };
    open();
    return () => clearTimeout(timer);
  }, [on]);
  return closed;
}

/** The pixel character wearing `outfit` (prepared pieces). Decorative unless `label` is given. */
export default function Avatar({ avatar, outfit, crop, blink = false, label, className = "" }) {
  const ref = useRef(null);
  const closed = useBlink(blink);
  const pixels = useMemo(() => drawAvatar(avatar, outfit, { blink: closed }), [avatar, outfit, closed]);
  useEffect(() => paint(ref.current, pixels, crop === "head" ? HEAD : FULL), [pixels, crop]);
  return (
    <canvas
      ref={ref}
      className={`avatar ${className}`}
      style={{ background: backdropHex(avatar) }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { DANCE, drawAvatar, drawScene, IDLE, paint, sceneHex, SIZE } from "./pixelAvatar";
import "./avatar.css";

// The square around the face, for small pictures.
const HEAD = { x: 5, y: 0, size: 22 };
const FULL = { x: 0, y: 0, size: SIZE };
const FRAME_MS = 200;
const STILL = { pose: IDLE[0], blink: false };

/**
 * The current animation frame: a slow bounce with the odd blink, or a dance
 * each time `dance` goes up. Stays still with reduced motion.
 */
function useFrame(on, dance) {
  const [frame, setFrame] = useState(STILL);
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tick = 0;
    let nextBlink = 10;
    const timer = setInterval(() => {
      const step = dance ? DANCE[tick] : null;
      const blink = !step && tick === nextBlink;
      if (blink) nextBlink = tick + 12 + Math.floor(Math.random() * 16);
      else if (tick > nextBlink) nextBlink = tick + 10; // the dance ran past it
      setFrame({ pose: step || IDLE[tick % IDLE.length], blink });
      tick += 1;
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [on, dance]);
  return frame;
}

/** The pixel character wearing `outfit` (prepared pieces). Decorative: label whatever holds it. */
export default function Avatar({ avatar, outfit, crop, animate = false, dance = 0, className = "" }) {
  const ref = useRef(null);
  const { pose, blink } = useFrame(animate, dance);
  const head = crop === "head";
  const scene = useMemo(() => (head ? sceneHex(avatar) : drawScene(avatar.scene)), [head, avatar]);
  const pixels = useMemo(() => drawAvatar(avatar, outfit, { pose, blink }), [avatar, outfit, pose, blink]);
  useEffect(() => paint(ref.current, pixels, head ? HEAD : FULL, scene), [pixels, head, scene]);
  return <canvas ref={ref} className={`avatar ${className}`} aria-hidden />;
}

/** A backdrop on its own. */
export function Scene({ id }) {
  const ref = useRef(null);
  useEffect(() => paint(ref.current, [], FULL, drawScene(id)), [id]);
  return <canvas ref={ref} className="avatar scene" aria-hidden />;
}

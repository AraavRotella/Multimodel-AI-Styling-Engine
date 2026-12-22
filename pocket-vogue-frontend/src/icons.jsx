// Single-colour line icons (inherit `currentColor`).

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export function HangerIcon({ className = "icon" }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 6a2 2 0 1 1 2 2c-.6.3-1 .8-1 1.5v.7l7.4 5.3a1.3 1.3 0 0 1-.8 2.4H4.4a1.3 1.3 0 0 1-.8-2.4L11 10.2" />
    </svg>
  );
}

export function UploadIcon({ className = "icon" }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
    </svg>
  );
}

export function SuitcaseIcon({ className = "icon" }) {
  return (
    <svg {...base} className={className}>
      <rect x="4" y="7" width="16" height="13" rx="2.5" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M9 11v5M15 11v5" />
    </svg>
  );
}

export function PinIcon({ className = "icon" }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}

export function StarIcon({ className = "icon", filled = false }) {
  return (
    <svg {...base} className={className} fill={filled ? "currentColor" : "none"}>
      <path d="m12 3.8 2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7.9-5.6-4-3.9 5.6-.8L12 3.8Z" />
    </svg>
  );
}

// ---- Home screen: garment fallbacks (used when a piece has no photo) ----

const GARMENTS = {
  shirt: "M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c0 2-1.8 3-4 3S8 5 8 3Z",
  knit: "M8 4h8l4 4-2 3-2-1v11H8V10l-2 1-2-3z",
  jacket: "M8 3 3 7v14h6V12l3 3 3-3v9h6V7l-5-4-4 5z",
  pants: "M7 3h10l1 18h-4l-2-11-2 11H6z",
  shoe: "M3 15h8l3-3 4 1c2 .5 3 2 3 4v1H3z",
};

export function GarmentIcon({ piece, className }) {
  const knit = piece.type === "hoodie" || piece.type === "sweater";
  const shape = { top: knit ? "knit" : "shirt", outer: "jacket", bottom: "pants", shoes: "shoe" }[piece.cat];
  return (
    <svg {...base} strokeWidth={1.4} className={className}>
      <path d={GARMENTS[shape]} />
    </svg>
  );
}

// ---- Main navigation ----

const NAV = {
  home: <path d="M4 11 12 4l8 7v9H4z" />,
  wardrobe: (
    <>
      <path d="M12 6a2 2 0 1 1 2 2c-1 0-2 .6-2 2v1" />
      <path d="M12 11 3 17.5c-.8.6-.4 1.5.5 1.5h17c.9 0 1.3-.9.5-1.5L12 11" />
    </>
  ),
  plan: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  stylist: <path d="M5 5h14v11H9l-4 4z" />,
  account: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </>
  ),
};

export function NavIcon({ name, className }) {
  return (
    <svg {...base} strokeWidth={1.8} className={className}>
      {NAV[name]}
    </svg>
  );
}

export function SparkIcon({ className }) {
  return (
    <svg {...base} strokeWidth={2} className={className}>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2" />
    </svg>
  );
}

export function SwapIcon({ className }) {
  return (
    <svg {...base} strokeWidth={2} className={className}>
      <path d="M4 9h14l-4-4M20 15H6l4 4" />
    </svg>
  );
}

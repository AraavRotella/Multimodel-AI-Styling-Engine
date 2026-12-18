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

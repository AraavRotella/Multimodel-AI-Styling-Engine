import { NavIcon } from "./icons";
import "./home.css";

const LINKS = [
  { id: "home", label: "Today" },
  { id: "wardrobe", label: "Rack" },
  { id: "plan", label: "Plans" },
  { id: "stylist", label: "Stylist" },
];

/** A real link to a screen; plain clicks switch screens without a reload. */
export function ScreenLink({ to, onGo, children, ...rest }) {
  return (
    <a
      href={to === "home" ? "/" : `/?tab=${to}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onGo(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

/** Sidebar on wide screens, bottom bar on phones. */
export default function AppNav({ active, onGo }) {
  const link = ({ id, label }) => (
    <ScreenLink
      key={id}
      to={id}
      onGo={onGo}
      className={`appnav-link appnav-${id}`}
      aria-current={active === id ? "page" : undefined}
    >
      <NavIcon name={id} className="appnav-icon" />
      {label}
    </ScreenLink>
  );
  return (
    <nav className="appnav" aria-label="Main">
      <span className="appnav-logo" translate="no">
        Pocket Vogue
      </span>
      <div className="appnav-links">
        {LINKS.map(link)}
        {link({ id: "account", label: "Account" })}
        <ScreenLink
          to="upload"
          onGo={onGo}
          className="appnav-add"
          aria-label="Add items"
          aria-current={active === "upload" ? "page" : undefined}
        >
          <span aria-hidden>+</span>
          <span className="appnav-add-text">Add items</span>
        </ScreenLink>
      </div>
    </nav>
  );
}

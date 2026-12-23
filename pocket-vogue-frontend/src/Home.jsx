import { useEffect, useMemo, useRef, useState } from "react";
import { ScreenLink } from "./AppNav";
import { NavIcon, SparkIcon, SwapIcon } from "./icons";
import { prepareItem } from "./planner";
import { parseISODate, toISODate } from "./weather";
import { sentence } from "./util";
import { PiecePhoto } from "./shared";
import StyleAdvisor from "./StyleAdvisor";
import Avatar from "./Avatar";
import {
  alternatives,
  loadTodayLook,
  markWorn,
  missingForLook,
  replacePiece,
  savedLook,
  styleTag,
  unmarkWorn,
  wornOn,
} from "./todayLook";
import "./home.css";

const MAX_DAYS = 14;
const RACK_LIMIT = 12;

// The planner's own occasions, under the names used on this screen.
const OCCASIONS = [
  { label: "Work", plan: { occasion: "work", trip: false } },
  { label: "Trip", plan: { occasion: "casual", trip: true } },
  { label: "Dinner", plan: { occasion: "dinner", trip: false } },
  { label: "Weekend", plan: { occasion: "casual", trip: false } },
];

/** Today's date; catches up when an installed app is reopened the next day. */
function useToday() {
  const [today, setToday] = useState(() => toISODate(new Date()));
  useEffect(() => {
    const check = () => setToday(toISODate(new Date()));
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  return today;
}

function Notice({ children, action, onAction, role }) {
  return (
    <div className="home-notice" role={role}>
      <p>{children}</p>
      {action && (
        <button type="button" className="home-btn outline" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

function TodayLook({ items, wardrobeStatus, styling, avatar, today, onReload, onGo }) {
  const { styleId, style } = styling;
  const [look, setLook] = useState(() => savedLook(items, today, styleId));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [swapping, setSwapping] = useState(false);
  const [worn, setWorn] = useState(() => wornOn(today));
  const [message, setMessage] = useState("");
  const seen = useRef(new Set()); // pieces already offered while swapping
  const actionRef = useRef(null);
  const moveFocus = useRef(false);

  const missing = useMemo(() => missingForLook(items), [items]);
  const canStyle = wardrobeStatus === "ready" && missing.length === 0;
  // A chosen style needs its scores before a starting piece can be picked.
  const stylesPending = !!styleId && styling.status === "loading";

  useEffect(() => {
    if (!canStyle || stylesPending) return;
    let current = true;
    loadTodayLook(items, today, styleId)
      .then((l) => current && setLook(l))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [canStyle, stylesPending, items, today, styleId, attempt]);

  // "Wear this" and "Undo" replace each other: keep keyboard focus in place.
  useEffect(() => {
    if (moveFocus.current) actionRef.current?.focus();
    moveFocus.current = false;
  }, [worn]);

  const shownIds = worn?.itemIds || look?.itemIds || [];
  const pieces = shownIds
    .map((id) => items.find((i) => String(i.id) === String(id)))
    .filter(Boolean)
    .map(prepareItem);

  function swap(piece) {
    const options = alternatives(look, items, piece.id);
    if (!options.length) return;
    seen.current.add(String(piece.id));
    let next = options.find((p) => !seen.current.has(String(p.id)));
    if (!next) {
      // Everything has been offered: go round again.
      for (const p of options) seen.current.delete(String(p.id));
      next = options[0];
    }
    setLook(replacePiece(look, piece.id, next.id));
    setMessage(`Swapped ${piece.name} for ${next.name}.`);
  }

  function wear() {
    const itemIds = pieces.map((p) => p.id);
    markWorn(today, itemIds);
    moveFocus.current = true;
    setSwapping(false);
    setWorn({ date: today, itemIds });
    setMessage("Saved as what you wore today.");
  }

  function undoWear() {
    unmarkWorn(today);
    moveFocus.current = true;
    setWorn(null);
    setMessage("Removed from what you wore.");
  }

  let body;
  if (wardrobeStatus === "error") {
    body = (
      <Notice role="alert" action="Try again" onAction={onReload}>
        Can’t reach your wardrobe. Check your connection and try again.
      </Notice>
    );
  } else if (wardrobeStatus === "ready" && items.length === 0) {
    body = (
      <Notice action="Add items" onAction={() => onGo("upload")}>
        Your wardrobe is empty. Add a top and a bottom to get your first look.
      </Notice>
    );
  } else if (wardrobeStatus === "ready" && missing.length > 0) {
    body = (
      <Notice action="Add items" onAction={() => onGo("upload")}>
        {missing[0] === "top" ? "Add a top" : "Add trousers, a skirt or shorts"} to get a full look. There aren’t any in
        your wardrobe yet.
      </Notice>
    );
  } else if (!pieces.length && failed) {
    body = (
      <Notice
        role="alert"
        action="Try again"
        onAction={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      >
        Couldn’t style today’s look. The stylist service didn’t answer.
      </Notice>
    );
  } else if (!pieces.length) {
    body = (
      <>
        <div className="home-look-tiles" data-count="3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="home-tile look skeleton" />
          ))}
        </div>
        <p className="home-status" role="status">
          {wardrobeStatus === "loading" ? "Opening your wardrobe…" : "Styling today’s look…"}
        </p>
      </>
    );
  } else {
    body = (
      <>
        <ul className="home-look-tiles" data-count={Math.min(pieces.length, 5)}>
          {pieces.map((p, i) => {
            const label = sentence(p.type);
            // Keyed by position so focus stays put when a piece is swapped.
            if (!swapping) {
              return (
                <li key={i} className="home-tile look">
                  <PiecePhoto piece={p} />
                  <span className="home-label" title={sentence(p.name)}>
                    {label}
                  </span>
                </li>
              );
            }
            const only = alternatives(look, items, p.id).length === 0;
            return (
              <li key={i}>
                <button
                  type="button"
                  className="home-tile look swap"
                  aria-disabled={only}
                  aria-label={only ? `${sentence(p.name)}: nothing to swap it with` : `Swap ${p.name}`}
                  onClick={() => swap(p)}
                >
                  <PiecePhoto piece={p} />
                  <span className="home-label">{only ? "Only one" : label}</span>
                  {!only && (
                    <span className="home-swap-badge">
                      <SwapIcon className="home-swap-icon" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {worn ? (
          <div className="home-actions">
            <p className="home-worn">You’re wearing this today</p>
            <button type="button" ref={actionRef} className="home-btn outline" onClick={undoWear}>
              Undo
            </button>
          </div>
        ) : (
          <div className="home-actions">
            <button
              type="button"
              className="home-btn outline"
              aria-pressed={swapping}
              onClick={() => {
                seen.current.clear();
                setSwapping((s) => !s);
                setMessage(swapping ? "" : "Pick the piece you want to swap.");
              }}
            >
              {swapping ? "Done" : "Swap a piece"}
            </button>
            <button type="button" ref={actionRef} className="home-btn primary" onClick={wear}>
              Wear this
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <section className="home-card home-look" aria-labelledby="home-look-title">
      <div className="home-card-head">
        <ScreenLink
          to="account"
          onGo={onGo}
          className={`home-avatar ${avatar ? "" : "empty"}`}
          aria-label={avatar ? "Your avatar, wearing this look: edit" : "Make your avatar"}
        >
          {avatar ? <Avatar avatar={avatar} outfit={pieces} animate /> : <span>Make your avatar</span>}
        </ScreenLink>
        <div className="home-look-title">
          <h2 id="home-look-title" className="home-h2">
            Today’s look
          </h2>
          {pieces.length > 0 && <span className="home-tag">{style && !worn ? style.label : styleTag(pieces)}</span>}
        </div>
      </div>
      {body}
      <p className={`home-message ${swapping ? "" : "home-sr"}`} aria-live="polite">
        {message}
      </p>
    </section>
  );
}

function StylistSearch() {
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(false);
  // STUB: there is no stylist endpoint yet, so submitting only says so.
  return (
    <form
      className="home-search-wrap"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) setAsked(true);
      }}
    >
      <label className="home-search">
        <SparkIcon className="home-search-icon" />
        <span className="home-sr">Ask your stylist</span>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAsked(false);
          }}
          placeholder="Ask your stylist anything"
          enterKeyHint="send"
          autoComplete="off"
        />
      </label>
      <p className="home-search-note" aria-live="polite">
        {asked && "The stylist isn’t available yet, so this wasn’t sent."}
      </p>
    </form>
  );
}

function PlanAhead({ onPlan }) {
  const [days, setDays] = useState(3);
  const [picked, setPicked] = useState("Work");
  return (
    <section className="home-card home-plan" aria-labelledby="home-plan-title">
      <div>
        <h2 id="home-plan-title" className="home-h2">
          Plan ahead
        </h2>
        <p className="home-plan-sub">Outfits for each day, matched to the occasion</p>
      </div>
      {/* aria-disabled, not disabled: focus must survive reaching the limit. */}
      <div className="home-stepper">
        <button
          type="button"
          aria-label="Fewer days"
          aria-disabled={days === 1}
          onClick={() => setDays((d) => Math.max(1, d - 1))}
        >
          −
        </button>
        <span className="home-days" aria-live="polite">
          {days} {days === 1 ? "day" : "days"}
        </span>
        <button
          type="button"
          aria-label="More days"
          aria-disabled={days === MAX_DAYS}
          onClick={() => setDays((d) => Math.min(MAX_DAYS, d + 1))}
        >
          +
        </button>
      </div>
      <div className="home-chips" role="group" aria-label="Occasion">
        {OCCASIONS.map((o) => (
          <button key={o.label} type="button" aria-pressed={picked === o.label} onClick={() => setPicked(o.label)}>
            {o.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="home-plan-go"
        onClick={() => onPlan({ days, ...OCCASIONS.find((o) => o.label === picked).plan })}
      >
        Plan<span className="home-wide"> my outfits</span>
      </button>
    </section>
  );
}

function Rack({ items, wardrobeStatus, onOpenItem, onGo }) {
  // Newest first, so fresh uploads show up here.
  const pieces = useMemo(
    () => [...items].sort((a, b) => b.id - a.id).slice(0, RACK_LIMIT).map(prepareItem),
    [items],
  );
  return (
    <section className="home-rack" aria-labelledby="home-rack-title">
      <div className="home-rack-head">
        <h2 id="home-rack-title" className="home-h2">
          The rack
        </h2>
        {items.length > 0 && (
          <ScreenLink to="wardrobe" onGo={onGo} className="home-see-all" aria-label="See all pieces in the rack">
            See all ›
          </ScreenLink>
        )}
      </div>
      {wardrobeStatus === "loading" ? (
        <div className="home-rack-tiles" aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="home-tile rack skeleton" />
          ))}
        </div>
      ) : pieces.length ? (
        <ul className="home-rack-tiles">
          {pieces.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="home-tile rack"
                aria-label={`${sentence(p.name)}: open in the rack`}
                onClick={() => onOpenItem(p.id)}
              >
                <PiecePhoto piece={p} />
                <span className="home-label">{sentence(p.type)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="home-status">
          {wardrobeStatus === "error" ? "Your pieces couldn’t be loaded." : "Pieces you add will hang here."}
        </p>
      )}
    </section>
  );
}

export default function Home({ items, wardrobeStatus, styling, avatar, onReload, onGo, onOpenItem, onPlan }) {
  const today = useToday();
  const weekday = parseISODate(today).toLocaleDateString(undefined, { weekday: "long" });
  // Remount the look when the day, the style or the wardrobe changes.
  const lookKey = `${today}:${styling.styleId || ""}:${wardrobeStatus}:${items.map((i) => i.id).join()}`;
  return (
    <div className="home">
      <header className="home-head">
        <div>
          <p className="home-weekday">{weekday}</p>
          <h1 className="home-title home-narrow" translate="no">
            Pocket Vogue
          </h1>
          <h1 className="home-title home-wide">What are you wearing today?</h1>
        </div>
        <ScreenLink to="account" onGo={onGo} className="home-account home-narrow" aria-label={avatar ? "Your avatar" : "Make your avatar"}>
          {avatar ? <Avatar avatar={avatar} crop="head" /> : <NavIcon name="account" className="home-account-icon" />}
        </ScreenLink>
      </header>
      <TodayLook
        key={lookKey}
        items={items}
        wardrobeStatus={wardrobeStatus}
        styling={styling}
        avatar={avatar}
        today={today}
        onReload={onReload}
        onGo={onGo}
      />
      <StylistSearch />
      <PlanAhead onPlan={onPlan} />
      {items.length > 0 && <StyleAdvisor items={items} styling={styling} />}
      <Rack items={items} wardrobeStatus={wardrobeStatus} onOpenItem={onOpenItem} onGo={onGo} />
    </div>
  );
}

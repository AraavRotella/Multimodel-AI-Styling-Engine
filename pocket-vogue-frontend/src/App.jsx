import { useState, useEffect, useMemo, useRef } from "react";
import "./design.css";
import TripPlanner from "./TripPlanner";
import WeekView from "./WeekView";
import OutfitsView from "./OutfitsView";
import { StarButton } from "./shared";
import { useSavedOutfits } from "./outfits";
import Home from "./Home";
import AppNav from "./AppNav";
import StubScreen from "./StubScreen";
import AvatarScreen from "./AvatarScreen";
import { usePersistent } from "./util";
import { API_BASE, fetchOutfit } from "./api";
import { useStyles } from "./useStyles";
import "./desktop.css";
import { prepareItem } from "./planner";
import { HangerIcon, UploadIcon } from "./icons";

function cleanLabel(str, prefix = "", suffix = "") {
  let s = str || "";
  if (prefix) s = s.replace(prefix, "");
  if (suffix) s = s.replace(suffix, "");
  return s.trim();
}

// Screens reachable by ?tab=…; the home screen has no tab.
const SCREENS = ["wardrobe", "outfits", "week", "plan", "upload", "stylist", "account"];
// Screens in the new Catppuccin Mocha look.
const MOCHA = ["home", "stylist", "account"];
// Which navigation entry a screen belongs to.
const NAV_FOR = { outfits: "wardrobe", outfit: "wardrobe", week: "plan" };

const MATERIALS = [
  ["cotton", "Cotton"],
  ["denim", "Denim"],
  ["leather", "Leather or suede"],
  ["wool", "Wool knit"],
  ["synthetic", "Technical fabric"],
  ["linen", "Linen or silk"],
];

const capitalize = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Short, readable labels ("Charcoal button-up shirt", "Wool knit") from the
// classifier's long prompts ("a photo of a button-up collared shirt", …).
function formatItem(item) {
  const p = prepareItem(item);
  const material =
    MATERIALS.find(([k]) => (item.material || "").includes(k))?.[1] ||
    capitalize(cleanLabel(item.material, "clothing made of "));
  return {
    type: capitalize(p.name),
    color: cleanLabel(item.color, "", " item of clothing"),
    material,
    detail: item.has_graphic ? `${material} · Graphic print` : material,
  };
}

export default function App() {
  // `?tab=plan` is used by the installed app's home-screen shortcut.
  const [screen, setScreen] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    return SCREENS.includes(tab) ? tab : "home";
  });
  const [items, setItems] = useState([]);
  const [wardrobeStatus, setWardrobeStatus] = useState("loading"); // loading | ready | error
  const [avatar, setAvatar] = usePersistent("pv.avatar", null); // null until one is made
  const styling = useStyles(items, wardrobeStatus === "ready");
  const [planRequest, setPlanRequest] = useState(null); // from "Plan ahead" on the home screen
  const [currentIdx, setCurrentIdx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [outfit, setOutfit] = useState(null);
  const savedOutfits = useSavedOutfits();
  const [outfitAnchor, setOutfitAnchor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState("");
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef();

  useEffect(() => {
    fetchWardrobe();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);

  async function fetchWardrobe() {
    try {
      const res = await fetch(`${API_BASE}/wardrobe/`);
      if (!res.ok) throw new Error("Wardrobe unavailable");
      const data = await res.json();
      setItems(data.items || []);
      setCurrentIdx(0);
      setWardrobeStatus("ready");
    } catch {
      // A failed refresh keeps the pieces already on screen.
      setWardrobeStatus((s) => (s === "ready" ? s : "error"));
      showToast("Can’t reach the wardrobe server. Try again in a minute.");
    }
  }

  function showToast(msg) {
    setToast(msg);
  }

  function nextItem() {
    if (animating || items.length < 2) return;
    setAnimating(true);
    setTimeout(() => {
      setCurrentIdx((i) => (i + 1) % items.length);
      setAnimating(false);
    }, 380);
  }

  function prevItem() {
    if (animating || items.length < 2) return;
    setCurrentIdx((i) => (i - 1 + items.length) % items.length);
  }

  async function generateOutfit() {
    if (!items.length) return;
    const item = items[currentIdx];
    setLoading(true);
    setLoadingText(styling.style ? `Styling your outfit: ${styling.style.label.toLowerCase()}…` : "Styling your outfit…");
    setOutfitAnchor(item);
    try {
      setOutfit(await fetchOutfit(item.id, styling.styleId));
      setScreen("outfit");
    } catch {
      showToast("Couldn’t style that outfit. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function onFileSelect(e) {
    const selected = Array.from(e.target.files);
    if (!selected.length) return;
    setFiles((prev) => [...prev, ...selected]);
    setUploadStatus("");
  }

  // Object URLs for the upload previews, released when the selection changes.
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  function removeFile(idx) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function uploadFiles() {
    if (!files.length) return;
    setLoading(true);
    setLoadingText("Analyzing your items…");
    setUploadStatus("");
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    try {
      const res = await fetch(`${API_BASE}/upload-image/`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const count = data.uploaded?.filter((u) => u.status === "success").length || 0;
      setFiles([]);
      setUploadStatus(`${count} item${count !== 1 ? "s" : ""} added`);
      await fetchWardrobe();
      setTimeout(() => {
        setScreen("wardrobe");
        setUploadStatus("");
      }, 1200);
    } catch {
      setUploadStatus("Upload failed. The server didn’t respond. Try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  // Carousel: compute position class for each visible item
  function getCarouselPosition(offset) {
    // offset: -2, -1, 0, +1, +2 from center
    if (offset === 0) return "carousel-item pos-center";
    if (offset === -1) return "carousel-item pos-left1";
    if (offset === 1) return "carousel-item pos-right1";
    if (offset === -2) return "carousel-item pos-left2";
    if (offset === 2) return "carousel-item pos-right2";
    return "carousel-item pos-hidden";
  }

  // Get 5 items centered on currentIdx
  const carouselSlots = items.length
    ? [-2, -1, 0, 1, 2].map((offset) => ({
      offset,
      item: items[((currentIdx + offset) % items.length + items.length) % items.length],
    }))
    : [];

  // Drag / swipe handlers
  const dragRef = useRef({ startX: 0, dragging: false });

  function onDragStart(e) {
    dragRef.current.startX = e.clientX || e.touches?.[0]?.clientX || 0;
    dragRef.current.dragging = true;
  }
  function onDragEnd(e) {
    if (!dragRef.current.dragging) return;
    dragRef.current.dragging = false;
    const endX = e.clientX || e.changedTouches?.[0]?.clientX || 0;
    const diff = endX - dragRef.current.startX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) prevItem();
      else nextItem();
    }
  }

  function findOutfitItem(id) {
    return items.find((i) => i.id === id);
  }

  function go(next) {
    setScreen(next);
    window.scrollTo(0, 0);
  }

  // The URL also remembers the Outfits view inside Wardrobe.
  const urlTab = screen === "outfit" ? "wardrobe" : screen;
  const mocha = MOCHA.includes(screen);
  // The home screen reports a failed wardrobe load itself, with a retry.
  const showToastNow = toast && !(screen === "home" && wardrobeStatus === "error");

  // Keep ?tab= in the URL so refreshes and shared links land on the same tab.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (urlTab === "home") url.searchParams.delete("tab");
    else url.searchParams.set("tab", urlTab);
    window.history.replaceState(null, "", url);
  }, [urlTab]);

  // Match the phone's status bar to the screen.
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mocha ? "#1e1e2e" : "#08080a");
  }, [mocha]);

  const wardrobeHeader = (
    <div className="wardrobe-header">
      <h1 className="wardrobe-title">My wardrobe</h1>
      <div className="wardrobe-switch" role="group" aria-label="Show">
        <button
          className={screen === "wardrobe" ? "on" : ""}
          aria-pressed={screen === "wardrobe"}
          onClick={() => setScreen("wardrobe")}
        >
          Pieces · {items.length}
        </button>
        <button
          className={screen === "outfits" ? "on" : ""}
          aria-pressed={screen === "outfits"}
          onClick={() => setScreen("outfits")}
        >
          Outfits · {savedOutfits.length}
        </button>
      </div>
    </div>
  );

  return (
    <div className={`shell ${mocha ? "mocha" : ""}`}>
      <div className="ambient-bg" aria-hidden />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AppNav active={NAV_FOR[screen] || screen} onGo={go} />

      <div className="shell-main">
      <div className="app">
        {loading && (
          <div className="loading-overlay" role="status">
            <div className="spinner-ring" />
            <p className="loading-label">{loadingText}</p>
          </div>
        )}

        <div aria-live="polite">{showToastNow && <div className="toast">{toast}</div>}</div>

        <main id="main" className="main" tabIndex={-1}>
        {/* HOME SCREEN */}
        {screen === "home" && (
          <Home
            items={styling.styledItems}
            wardrobeStatus={wardrobeStatus}
            styling={styling}
            avatar={avatar}
            onReload={() => {
              setWardrobeStatus("loading");
              fetchWardrobe();
            }}
            onGo={go}
            onOpenItem={(id) => {
              setCurrentIdx(Math.max(0, items.findIndex((i) => i.id === id)));
              go("wardrobe");
            }}
            onPlan={(request) => {
              setPlanRequest(request);
              go("plan");
            }}
          />
        )}

        {screen === "stylist" && <StubScreen name={screen} onGo={go} />}

        {screen === "account" && (
          <AvatarScreen avatar={avatar} onChange={setAvatar} items={styling.styledItems} styleId={styling.styleId} />
        )}

        {/* WARDROBE SCREEN */}
        {screen === "wardrobe" && (
          <div className="wardrobe-screen screen-enter" key="wardrobe">
            {wardrobeHeader}

            {items.length === 0 ? (
              <div className="empty-wardrobe">
                <div className="empty-icon">
                  <HangerIcon />
                </div>
                <p className="empty-label">
                  Your wardrobe is empty.<br />Upload some items to get started.
                </p>
                <button className="empty-action" onClick={() => setScreen("upload")}>
                  Add clothing
                </button>
              </div>
            ) : (
              <div className="wardrobe-body">
                <div className="wardrobe-feature">
                <div className="carousel-area">
                  <div
                    className="carousel-track"
                    onMouseDown={onDragStart}
                    onMouseUp={onDragEnd}
                    onMouseLeave={() => { dragRef.current.dragging = false; }}
                    onTouchStart={onDragStart}
                    onTouchEnd={onDragEnd}
                  >
                    {carouselSlots.map(({ offset, item }) => {
                      const fmt = formatItem(item);
                      return (
                        <button
                          type="button"
                          key={item.id + "-" + offset}
                          className={getCarouselPosition(offset)}
                          tabIndex={Math.abs(offset) === 1 || offset === 0 ? 0 : -1}
                          aria-hidden={Math.abs(offset) === 2 || undefined}
                          aria-label={
                            offset === 0
                              ? `Style an outfit around the ${fmt.type}`
                              : offset < 0
                                ? `Previous item: ${fmt.type}`
                                : `Next item: ${fmt.type}`
                          }
                          onClick={() => {
                            if (offset === 0) generateOutfit();
                            else if (offset < 0) prevItem();
                            else nextItem();
                          }}
                        >
                          {item.image_url ? (
                            <img className="card-image" src={item.image_url} alt={fmt.type} width="280" height="300" draggable="false" />
                          ) : (
                            <span className="card-image-placeholder">
                              <HangerIcon />
                            </span>
                          )}
                          <span className="card-footer">
                            <span className="card-type">{fmt.type}</span>
                            <span className="card-sub">{fmt.detail}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="carousel-nav">
                    <button className="carousel-arrow" onClick={prevItem} aria-label="Previous item">
                      ←
                    </button>
                    <span className="carousel-pos">
                      {currentIdx + 1} / {items.length}
                    </span>
                    <button className="carousel-arrow" onClick={nextItem} aria-label="Next item">
                      →
                    </button>
                  </div>
                </div>

                <button
                  className="generate-btn"
                  onClick={generateOutfit}
                  disabled={loading}
                >
                  Style an outfit around this
                </button>
                </div>

                {/* Desktop: browse every piece at once; pick one to feature it. */}
                <section className="wardrobe-all" aria-label="All pieces">
                  <h2 className="wardrobe-all-title">All pieces</h2>
                  <ul className="wardrobe-grid">
                    {items.map((item, idx) => {
                      const fmt = formatItem(item);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            className={`wardrobe-tile ${idx === currentIdx ? "on" : ""}`}
                            aria-pressed={idx === currentIdx}
                            onClick={() => setCurrentIdx(idx)}
                          >
                            <span className="wardrobe-tile-img">
                              {item.image_url ? (
                                <img src={item.image_url} alt="" width="160" height="160" loading="lazy" />
                              ) : (
                                <HangerIcon className="icon thumb-icon" />
                              )}
                            </span>
                            <span className="wardrobe-tile-name">{fmt.type}</span>
                            <span className="wardrobe-tile-sub">{fmt.detail}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            )}
          </div>
        )}

        {/* SAVED OUTFITS (Wardrobe → Outfits) */}
        {screen === "outfits" && (
          <div className="wardrobe-screen screen-enter" key="outfits">
            {wardrobeHeader}
            <OutfitsView
              items={items}
              onAddItems={() => setScreen("upload")}
              onOpenWeek={() => setScreen("week")}
            />
          </div>
        )}

        {/* OUTFIT SCREEN */}
        {screen === "outfit" && outfit && (
          <div className="outfit-screen screen-enter" key="outfit">
            <div className="outfit-inner">
              <button className="back-btn" onClick={() => setScreen("wardrobe")}>
                ← Back
              </button>

              {outfitAnchor && (
                <div className="outfit-anchor">
                  <div className="outfit-anchor-thumb">
                    {outfitAnchor.image_url ? (
                      <img src={outfitAnchor.image_url} alt={formatItem(outfitAnchor).type} width="56" height="56" />
                    ) : (
                      <HangerIcon className="icon thumb-icon" />
                    )}
                  </div>
                  <div>
                    <p className="outfit-anchor-eyebrow">Building around</p>
                    <p className="outfit-anchor-name">
                      {formatItem(outfitAnchor).type}
                    </p>
                    <StarButton
                      withLabel
                      className="outfit-star"
                      itemIds={[
                        outfitAnchor.id,
                        ...(outfit.outfit || [])
                          .map((p) => findOutfitItem(p.id)?.id)
                          .filter((id) => id != null && id !== outfitAnchor.id),
                      ]}
                      name={`Around the ${formatItem(outfitAnchor).type.toLowerCase()}`}
                      source="ai"
                    />
                  </div>
                </div>
              )}

              <p className="outfit-pieces-label">Selected pieces</p>

              <div className="outfit-pieces">
                {(outfit.outfit || []).map((piece, i) => {
                  const matched = findOutfitItem(piece.id);
                  return (
                    <div key={i} className="outfit-piece">
                      <div className="outfit-piece-thumb">
                        {matched?.image_url ? (
                          <img src={matched.image_url} alt={piece.item} width="42" height="42" />
                        ) : (
                          <HangerIcon className="icon thumb-icon" />
                        )}
                      </div>
                      <div>
                        <p className="outfit-piece-name">
                          {matched ? formatItem(matched).type : piece.item}
                        </p>
                        <p className="outfit-piece-reason">{piece.reason}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {outfit.overall_description && (
                <div className="outfit-vibe">
                  <p className="outfit-vibe-label">The vibe</p>
                  <p className="outfit-vibe-text">{outfit.overall_description}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PLAN SCREENS */}
        {(screen === "plan" || screen === "week") && (
          <div className="wardrobe-switch plans-switch" role="group" aria-label="Show">
            <button className={screen === "plan" ? "on" : ""} aria-pressed={screen === "plan"} onClick={() => setScreen("plan")}>
              Plan
            </button>
            <button className={screen === "week" ? "on" : ""} aria-pressed={screen === "week"} onClick={() => setScreen("week")}>
              This week
            </button>
          </div>
        )}
        {screen === "week" && (
          <WeekView items={styling.styledItems} onAddItems={() => setScreen("upload")} />
        )}

        {screen === "plan" && (
          <TripPlanner
            items={styling.styledItems}
            onAddItems={() => setScreen("upload")}
            request={planRequest}
            onRequestDone={() => setPlanRequest(null)}
          />
        )}

        {/* UPLOAD SCREEN */}
        {screen === "upload" && (
          <div className="upload-screen screen-enter" key="upload">
            <div>
              <h1 className="upload-title">Add items</h1>
              <p className="upload-sub">
                Upload one or more clothing photos. The AI will classify each item automatically.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              aria-label="Clothing photos"
              onChange={onFileSelect}
            />

            <button
              type="button"
              className="upload-dropzone"
              onClick={() => fileInputRef.current.click()}
            >
              <span className="upload-dropzone-icon">
                <UploadIcon />
              </span>
              <span className="upload-dropzone-label">Choose photos</span>
              <span className="upload-dropzone-hint">JPG, PNG, WEBP or HEIC. Pick as many as you like.</span>
            </button>

            <div className="upload-side">
            {files.length > 0 ? (
              <div className="upload-grid">
                {files.map((f, i) => (
                  <div key={i} className="upload-thumb">
                    <img src={previews[i]} alt={f.name} width="120" height="120" />
                    <button
                      className="upload-thumb-remove"
                      onClick={() => removeFile(i)}
                      aria-label={`Remove ${f.name}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="upload-empty">
                Photos you choose show up here. Each one is tagged with its type, colour and
                material, then added to your wardrobe.
              </p>
            )}

            <div role="status" aria-live="polite">
            {uploadStatus && (
              <p
                className={`upload-status ${uploadStatus.includes("failed") ? "error" : "success"
                  }`}
              >
                {uploadStatus}
              </p>
            )}
            </div>

            <button
              className="upload-submit-btn"
              onClick={uploadFiles}
              disabled={!files.length || loading}
            >
              {files.length > 0
                ? `Analyze ${files.length} item${files.length > 1 ? "s" : ""}`
                : "Select photos first"}
            </button>
            </div>
          </div>
        )}
        </main>
      </div>
      </div>
    </div>
  );
}

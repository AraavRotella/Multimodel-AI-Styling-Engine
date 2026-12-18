import { useMemo, useState } from "react";
import "./outfits.css";
import { CAT_LABEL, CATS, prepareItem } from "./planner";
import { HangerIcon, StarIcon } from "./icons";
import { removeOutfit, restoreOutfit, saveOutfit, SOURCE_LABEL, updateOutfit, useSavedOutfits } from "./outfits";
import { outfitName, sentence } from "./util";

const ORDER = ["outer", "top", "bottom", "shoes"];

function Img({ item, size = 120 }) {
  return item.image_url ? (
    <img src={item.image_url} alt="" width={size} height={size} loading="lazy" />
  ) : (
    <HangerIcon className="icon thumb-icon" />
  );
}

/** Pick one piece per category (outerwear optional) and name the outfit. */
function Builder({ prepared, initial, onDone }) {
  const [picked, setPicked] = useState(() => {
    const out = {};
    for (const id of initial?.itemIds || []) {
      const p = prepared.find((x) => String(x.id) === String(id));
      if (p) out[p.cat] = p.id;
    }
    return out;
  });
  const [name, setName] = useState(initial?.name || "");
  const pieces = ORDER.map((c) => prepared.find((p) => p.id === picked[c])).filter(Boolean);
  const canSave = pieces.length >= 2;

  function toggle(cat, id) {
    setPicked((p) => ({ ...p, [cat]: p[cat] === id ? undefined : id }));
  }

  function save(e) {
    e.preventDefault();
    if (!canSave) return;
    const itemIds = pieces.map((p) => p.id);
    const finalName = name.trim() || outfitName(pieces);
    if (initial) updateOutfit(initial.id, { name: finalName, itemIds });
    else saveOutfit({ name: finalName, itemIds, source: "custom" });
    onDone();
  }

  return (
    <form className="pv-card ob-builder" onSubmit={save} aria-label={initial ? "Edit outfit" : "New outfit"}>
      <div className="ob-builder-head">
        <h2 className="pv-h2">{initial ? "Edit outfit" : "New outfit"}</h2>
        <button type="button" className="pv-link ob-muted" onClick={onDone}>
          Cancel
        </button>
      </div>

      {CATS.map((cat) => {
        const options = prepared.filter((p) => p.cat === cat);
        return (
          <fieldset key={cat} className="ob-cat">
            <legend className="pv-label">
              {CAT_LABEL[cat]}
              {cat === "outer" && <span className="ob-optional"> · optional</span>}
            </legend>
            {options.length === 0 ? (
              <p className="pv-hint">None in your wardrobe yet.</p>
            ) : (
              <ul className="ob-options">
                {options.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className={`ob-option ${picked[cat] === p.id ? "on" : ""}`}
                      aria-pressed={picked[cat] === p.id}
                      onClick={() => toggle(cat, p.id)}
                    >
                      <span className="ob-option-img">
                        <Img item={p.item} size={96} />
                      </span>
                      <span className="ob-option-name">{sentence(p.name)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        );
      })}

      <div className="pv-field">
        <label className="pv-label" htmlFor="ob-name">
          Name
        </label>
        <input
          id="ob-name"
          className="pv-input"
          name="outfit-name"
          autoComplete="off"
          maxLength={60}
          placeholder={pieces.length ? `${outfitName(pieces)}…` : "e.g. Friday office…"}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <button type="submit" className="generate-btn ob-save" disabled={!canSave}>
        {canSave ? (initial ? "Save changes" : "Save outfit") : "Pick at least two pieces"}
      </button>
    </form>
  );
}

export default function OutfitsView({ items, onAddItems, onOpenWeek }) {
  const outfits = useSavedOutfits();
  const prepared = useMemo(() => items.map(prepareItem), [items]);
  const byId = useMemo(() => new Map(prepared.map((p) => [String(p.id), p])), [prepared]);
  const [editing, setEditing] = useState(null); // null | "new" | outfit
  const [removed, setRemoved] = useState(null);

  function remove(o) {
    setRemoved({ outfit: o, index: outfits.indexOf(o) });
    removeOutfit(o.id);
  }

  function undo() {
    if (!removed) return;
    restoreOutfit(removed.outfit, removed.index);
    setRemoved(null);
  }

  if (items.length < 2) {
    return (
      <div className="empty-wardrobe">
        <div className="empty-icon">
          <HangerIcon />
        </div>
        <p className="empty-label">
          Add a few pieces first.
          <br />
          Outfits are made from your wardrobe.
        </p>
        <button className="empty-action" onClick={onAddItems}>
          Add clothing
        </button>
      </div>
    );
  }

  return (
    <div className="ob-screen">
      {editing ? (
        <Builder
          key={editing === "new" ? "new" : editing.id}
          prepared={prepared}
          initial={editing === "new" ? null : editing}
          onDone={() => setEditing(null)}
        />
      ) : (
        <div className="ob-toolbar">
          <p className="pv-sub">
            Star outfits from your week or a plan, or put one together yourself. Plans favour saved outfits when the
            weather and occasion suit them.
          </p>
          <button className="generate-btn ob-new" onClick={() => setEditing("new")}>
            New outfit
          </button>
        </div>
      )}

      <div aria-live="polite">
        {removed && (
          <p className="ob-undo">
            Removed “{removed.outfit.name}”.{" "}
            <button className="pv-link" onClick={undo}>
              Undo
            </button>
          </p>
        )}
      </div>

      {outfits.length === 0 && !editing ? (
        <div className="pv-card ob-empty">
          <StarIcon className="icon ob-empty-icon" />
          <p>No saved outfits yet.</p>
          <p className="pv-hint">
            Tap the star on any day in{" "}
            <button className="pv-link" onClick={onOpenWeek}>
              your week
            </button>{" "}
            to keep it here.
          </p>
        </div>
      ) : (
        <ul className="ob-grid">
          {outfits.map((o) => {
            const pieces = o.itemIds
              .map((id) => byId.get(String(id)))
              .filter(Boolean)
              .sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat));
            const missing = o.itemIds.length - pieces.length;
            return (
              <li key={o.id} className="pv-card ob-card">
                <div className={`ob-thumbs n${Math.min(pieces.length, 4)}`}>
                  {pieces.slice(0, 4).map((p) => (
                    <span key={p.id} className="ob-thumb">
                      <Img item={p.item} />
                    </span>
                  ))}
                </div>
                <div className="ob-card-body">
                  <h3 className="ob-name">{o.name}</h3>
                  <p className="ob-meta">
                    {SOURCE_LABEL[o.source] || SOURCE_LABEL.custom} · {pieces.length} piece
                    {pieces.length === 1 ? "" : "s"}
                  </p>
                  <p className="ob-pieces">{pieces.map((p) => sentence(p.name)).join(", ")}</p>
                  {missing > 0 && (
                    <p className="ob-missing">
                      {missing} piece{missing > 1 ? "s are" : " is"} no longer in your wardrobe.
                    </p>
                  )}
                </div>
                <div className="ob-actions">
                  <button className="pv-link" onClick={() => setEditing(o)} aria-label={`Edit ${o.name}`}>
                    Edit
                  </button>
                  <button className="pv-link ob-muted" onClick={() => remove(o)} aria-label={`Remove ${o.name}`}>
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

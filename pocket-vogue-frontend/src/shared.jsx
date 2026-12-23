import { useState } from "react";
import { GarmentIcon, HangerIcon, StarIcon } from "./icons";
import "./outfits.css";
import { findOutfit, removeOutfit, saveOutfit, useSavedOutfits } from "./outfits";

export function Thumb({ piece, size = "md" }) {
  return (
    <div className={`pv-thumb pv-thumb-${size}`}>
      {piece.item.image_url ? (
        <img src={piece.item.image_url} alt={piece.name} loading="lazy" width="120" height="120" />
      ) : (
        <HangerIcon className="icon thumb-icon" />
      )}
    </div>
  );
}

/** The piece's photo, or a line icon when there isn't a usable one. */
export function PiecePhoto({ piece }) {
  const url = piece.item.image_url;
  const [failedUrl, setFailedUrl] = useState(null);
  return (
    <span className="home-photo">
      {url && failedUrl !== url ? (
        <img src={url} alt="" loading="lazy" onError={() => setFailedUrl(url)} />
      ) : (
        <GarmentIcon piece={piece} className="home-garment" />
      )}
    </span>
  );
}

/** Star / un-star an outfit made of `itemIds`. */
export function StarButton({ itemIds, name, source, withLabel = false, className = "" }) {
  const outfits = useSavedOutfits();
  const saved = itemIds.length > 1 ? findOutfit(outfits, itemIds) : null;
  if (itemIds.length < 2) return null;
  const label = saved ? `Remove “${saved.name}” from saved outfits` : "Save this outfit";
  return (
    <button
      type="button"
      className={`star-btn ${saved ? "on" : ""} ${withLabel ? "with-label" : ""} ${className}`}
      aria-pressed={!!saved}
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={() => (saved ? removeOutfit(saved.id) : saveOutfit({ name, itemIds, source }))}
    >
      <StarIcon className="icon star-icon" filled={!!saved} />
      {withLabel && <span>{saved ? "Saved" : "Save outfit"}</span>}
    </button>
  );
}

import { HangerIcon } from "./icons";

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

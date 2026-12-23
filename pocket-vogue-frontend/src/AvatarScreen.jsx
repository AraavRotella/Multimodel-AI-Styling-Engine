import { useEffect, useMemo, useState } from "react";
import Avatar, { Scene } from "./Avatar";
import {
  drawAvatar,
  drawScene,
  EYES,
  FACIAL_HAIR,
  GLASSES,
  HAIR,
  HAIR_COLORS,
  paint,
  randomAvatar,
  SCENES,
  SIZE,
  SKINS,
} from "./pixelAvatar";
import { prepareItem } from "./planner";
import { savedLook, wornOn } from "./todayLook";
import { toISODate } from "./weather";

function Swatches({ title, options, value, onPick }) {
  return (
    <fieldset className="avatar-group">
      <legend>{title}</legend>
      <div className="avatar-swatches">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-label={o.label}
            title={o.label}
            aria-pressed={value === o.id}
            style={{ background: o.hex }}
            onClick={() => onPick(o.id)}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** Backdrops, shown as tiny pictures of themselves. */
function Scenes({ value, onPick }) {
  return (
    <fieldset className="avatar-group">
      <legend>World</legend>
      <div className="avatar-faces">
        {SCENES.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onPick(o.id)}>
            <Scene id={o.id} />
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Options shown as your own face with that option on. */
function Faces({ title, options, field, avatar, onPick }) {
  return (
    <fieldset className="avatar-group">
      <legend>{title}</legend>
      <div className="avatar-faces">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={avatar[field] === o.id} onClick={() => onPick(o.id)}>
            <Avatar avatar={{ ...avatar, [field]: o.id }} crop="head" />
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function download(avatar, outfit) {
  const canvas = document.createElement("canvas");
  paint(canvas, drawAvatar(avatar, outfit), { x: 0, y: 0, size: SIZE }, drawScene(avatar.scene), 32);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "pocket-vogue-avatar.png";
  link.click();
}

export default function AvatarScreen({ avatar: saved, onChange, items, styleId }) {
  const [first] = useState(randomAvatar);
  const [dance, setDance] = useState(0); // goes up by one for each dance
  const avatar = saved || first;
  // Opening this screen for the first time keeps the character it shows.
  useEffect(() => {
    if (!saved) onChange(first);
  }, [saved, first, onChange]);

  const outfit = useMemo(() => {
    const today = toISODate(new Date());
    const ids = wornOn(today)?.itemIds || savedLook(items, today, styleId)?.itemIds || [];
    return ids
      .map((id) => items.find((i) => String(i.id) === String(id)))
      .filter(Boolean)
      .map(prepareItem);
  }, [items, styleId]);

  const set = (field) => (id) => onChange({ ...avatar, [field]: id });
  return (
    <div className="avatar-screen">
      <header>
        <h1 className="avatar-title">Choose your character</h1>
        <p className="avatar-intro">
          {outfit.length ? "Dressed in today’s look from your own closet." : "It wears today’s look once you have one."}{" "}
          Changes save on this device.
        </p>
      </header>
      <div className="avatar-stage">
        <button type="button" className="avatar-play" aria-label="Your character: make it dance" onClick={() => setDance((n) => n + 1)}>
          <Avatar avatar={avatar} outfit={outfit} animate dance={dance} className="big" />
        </button>
        <div className="avatar-actions">
          <button type="button" className="pixel-btn primary" onClick={() => onChange(randomAvatar())}>
            Surprise me
          </button>
          <button type="button" className="pixel-btn" onClick={() => download(avatar, outfit)}>
            Save picture
          </button>
        </div>
      </div>
      <div className="avatar-options">
        <Swatches title="Skin" options={SKINS} value={avatar.skin} onPick={set("skin")} />
        <Faces title="Hair" options={HAIR} field="hair" avatar={avatar} onPick={set("hair")} />
        <Swatches
          title={avatar.hair === "scarf" ? "Scarf color" : "Hair color"}
          options={HAIR_COLORS}
          value={avatar.hairColor}
          onPick={set("hairColor")}
        />
        <Faces title="Eyes" options={EYES} field="eyes" avatar={avatar} onPick={set("eyes")} />
        <Faces title="Glasses" options={GLASSES} field="glasses" avatar={avatar} onPick={set("glasses")} />
        <Faces title="Facial hair" options={FACIAL_HAIR} field="facialHair" avatar={avatar} onPick={set("facialHair")} />
        <Scenes value={avatar.scene} onPick={set("scene")} />
      </div>
      <p className="avatar-note">
        There are no accounts yet: everyone using this app shares one wardrobe, but your avatar is only on this device.
      </p>
    </div>
  );
}

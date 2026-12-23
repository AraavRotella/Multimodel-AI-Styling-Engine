// The pixel avatar: a 32×32 game sprite drawn in code, dressed in real pieces
// from the wardrobe. drawAvatar() works out the pixels, paint() puts
// them on a canvas.

import { HAIR_SPRITES, HAIR_X } from "./hairSprites";

export const SIZE = 32;
const MID = SIZE / 2; // the body is symmetric around this line

// ---- What can be chosen ---------------------------------------------------

export const SKINS = [
  { id: "porcelain", label: "Porcelain", hex: "#fbdcc4" },
  { id: "fair", label: "Fair", hex: "#f2c5a0" },
  { id: "warm", label: "Warm beige", hex: "#e0a878" },
  { id: "olive", label: "Olive", hex: "#c98f5e" },
  { id: "tan", label: "Tan", hex: "#ad7345" },
  { id: "brown", label: "Brown", hex: "#8a5733" },
  { id: "deep", label: "Deep brown", hex: "#744830" },
  { id: "ebony", label: "Ebony", hex: "#583626" },
];

export const HAIR_COLORS = [
  { id: "black", label: "Black", hex: "#2a2530" },
  { id: "espresso", label: "Dark brown", hex: "#4a2f25" },
  { id: "chestnut", label: "Chestnut", hex: "#7a4a2c" },
  { id: "auburn", label: "Auburn", hex: "#a04a2a" },
  { id: "ginger", label: "Ginger", hex: "#d97a35" },
  { id: "blonde", label: "Blonde", hex: "#e6bf6a" },
  { id: "silver", label: "Silver", hex: "#c3c6cf" },
  { id: "pink", label: "Pink", hex: "#ee8fb5" },
  { id: "mauve", label: "Mauve", hex: "#b48cf0" },
  { id: "teal", label: "Teal", hex: "#4db3a8" },
];

// Changes the build only: every hairstyle and feature goes with every one.
export const GENDERS = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Non-binary" },
];

export const HAIR_GROUPS = [
  {
    id: "short",
    label: "Short",
    styles: [
      { id: "none", label: "No hair" },
      { id: "buzz", label: "Buzz cut" },
      { id: "short", label: "Short" },
      { id: "part", label: "Side part" },
      { id: "spiky", label: "Messy" },
      { id: "quiff", label: "Quiff" },
      { id: "slick", label: "Slicked back" },
      { id: "pixie", label: "Pixie" },
      { id: "hightop", label: "High top" },
      { id: "cornrows", label: "Cornrows" },
      { id: "mohawk", label: "Mohawk" },
    ],
  },
  {
    id: "medium",
    label: "Medium",
    styles: [
      { id: "curls", label: "Curls" },
      { id: "afro", label: "Afro" },
      { id: "bob", label: "Bob" },
      { id: "curtains", label: "Curtains" },
      { id: "flow", label: "Curtain flow" },
      { id: "locs", label: "Locs" },
      { id: "mullet", label: "Mullet" },
    ],
  },
  {
    id: "long",
    label: "Long",
    styles: [
      { id: "long", label: "Long" },
      { id: "bangs", label: "Long with bangs" },
      { id: "waves", label: "Waves" },
      { id: "longcurls", label: "Long curls" },
      { id: "braids", label: "Braids" },
    ],
  },
  {
    id: "tied",
    label: "Tied up",
    styles: [
      { id: "ponytail", label: "Ponytail" },
      { id: "bun", label: "Top bun" },
      { id: "halfup", label: "Half up" },
      { id: "pigtails", label: "Pigtails" },
      { id: "spacebuns", label: "Space buns" },
      { id: "puffs", label: "Puffs" },
    ],
  },
  {
    id: "covered",
    label: "Covered",
    styles: [
      { id: "scarf", label: "Headscarf" },
      { id: "turban", label: "Turban" },
      { id: "durag", label: "Durag" },
    ],
  },
];

export const hairGroup = (hair) => HAIR_GROUPS.find((g) => g.styles.some((o) => o.id === hair)) || HAIR_GROUPS[0];

export const EYES = [
  { id: "round", label: "Round" },
  { id: "lashes", label: "Lashes" },
  { id: "happy", label: "Happy" },
  { id: "sleepy", label: "Sleepy" },
];

export const GLASSES = [
  { id: "none", label: "No glasses" },
  { id: "round", label: "Round frames" },
  { id: "square", label: "Square frames" },
  { id: "sun", label: "Sunglasses" },
];

export const FACIAL_HAIR = [
  { id: "none", label: "No facial hair" },
  { id: "stubble", label: "Stubble" },
  { id: "mustache", label: "Mustache" },
  { id: "beard", label: "Beard" },
];

// `hex` is the flat colour behind small face pictures.
export const SCENES = [
  { id: "meadow", label: "Meadow", hex: "#8fd3f0" },
  { id: "city", label: "City night", hex: "#39406e" },
  { id: "runway", label: "Runway", hex: "#6a3d78" },
  { id: "beach", label: "Beach", hex: "#fbc48f" },
  { id: "space", label: "Space", hex: "#2c2450" },
  { id: "arcade", label: "Arcade", hex: "#cba6f7" },
];

const any = (list) => list[Math.floor(Math.random() * list.length)].id;

/** A random character. Pass a gender to keep it. */
export function randomAvatar(gender = any(GENDERS)) {
  const beardChance = { woman: 0, man: 0.45 }[gender] ?? 0.2;
  return {
    gender,
    skin: any(SKINS),
    hair: any(HAIR_GROUPS.flatMap((g) => g.styles).filter((o) => o.id !== "none")),
    hairColor: any(HAIR_COLORS),
    eyes: any(EYES),
    glasses: Math.random() < 0.35 ? any(GLASSES) : "none",
    facialHair: Math.random() < beardChance ? any(FACIAL_HAIR) : "none",
    scene: any(SCENES),
  };
}

const hexOf = (list, id) => (list.find((o) => o.id === id) || list[0]).hex;
export const sceneHex = (avatar) => hexOf(SCENES, avatar.scene);

// ---- Clothing colours, by the planner's colour families -------------------

const CLOTH = {
  multi: "#d9739a", metal: "#b9bcc6", charcoal: "#4a4c55", denim: "#7f9dc0", navy: "#2c3c66",
  black: "#2b2b33", white: "#f3f1ea", grey: "#b4b7be", beige: "#d6be96", brown: "#6a4630",
  olive: "#74753f", rust: "#b0552f", burgundy: "#7a2436", hotpink: "#e8509a", pink: "#f3c3cd",
  green: "#2f5f3c", mint: "#b3e0c6", mustard: "#cf9d35", yellow: "#f3dc4a", lavender: "#c3b2e2",
  purple: "#633463", orange: "#f08f4b", royal: "#3358d4", lightblue: "#a9cbe8", red: "#cf3434",
  blue: "#3f6fc0", other: "#9a93a8",
};

// Shown until there is an outfit to wear.
const DEFAULT_OUTFIT = [
  { cat: "top", type: "t-shirt", family: "lavender" },
  { cat: "bottom", type: "pants", family: "charcoal" },
];

// ---- Pixels ---------------------------------------------------------------

const OUTLINE = "#1a1622";

/** Mix a colour towards black (amount < 0) or white (amount > 0). */
function tint(hex, amount) {
  // Shadows lean towards purple rather than black, so skin doesn't turn grey.
  const target = amount < 0 ? [48, 12, 44] : [255, 255, 255];
  const k = Math.abs(amount);
  const n = parseInt(hex.slice(1), 16);
  const mix = (v, i) => Math.round(v + (target[i] - v) * k);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => mix(v, i).toString(16).padStart(2, "0")).join("")}`;
}

const at = (x, y) => y * SIZE + x;

/** Rows centred on the character: half-widths from row `y` downwards. */
function rows(y, halves) {
  const out = [];
  halves.forEach((h, i) => {
    for (let x = MID - h; x < MID + h; x++) out.push([x, y + i]);
  });
  return out;
}

function box(x, y, w, h) {
  const out = [];
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) out.push([i, j]);
  return out;
}

const mirror = (pixels) => pixels.map(([x, y]) => [SIZE - 1 - x, y]);
const both = (pixels) => [...pixels, ...mirror(pixels)];

const lift = (pixels, by) => (by ? pixels.map(([x, y]) => [x, y - by]) : pixels);

function painter() {
  const grid = new Array(SIZE * SIZE).fill(null);
  const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
  const p = {
    grid,
    drop: 0, // moves what is drawn next down: the bounce of the upper body
    dot(pixels, color) {
      for (const [x, y] of lift(pixels, -p.drop)) if (inside(x, y)) grid[at(x, y)] = color;
    },
    /** One solid part in three tones, lit from the top left. */
    part(pixels, color) {
      const moved = lift(pixels, -p.drop);
      const own = new Set(moved.map(([x, y]) => at(x, y)));
      const dark = tint(color, -0.3);
      const light = tint(color, 0.22);
      for (const [x, y] of moved) {
        if (!inside(x, y)) continue;
        const has = (dx, dy) => own.has(at(x + dx, y + dy));
        grid[at(x, y)] = !has(1, 0) || !has(0, 1) ? dark : !has(0, -1) ? light : color;
      }
    },
    /** A dark line around everything drawn so far. */
    outline() {
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const edge = [];
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          if (grid[at(x, y)]) continue;
          if (near.some(([dx, dy]) => inside(x + dx, y + dy) && grid[at(x + dx, y + dy)])) edge.push(at(x, y));
        }
      }
      for (const i of edge) grid[i] = OUTLINE;
    },
  };
  return p;
}

// ---- Poses ----------------------------------------------------------------
// drop: upper body one pixel lower. legs/arms: how far the [left, right] one
// is lifted.

const STAND = { drop: 0, legs: [0, 0], arms: [0, 0] };
const DIP = { drop: 1, legs: [0, 0], arms: [0, 0] };
const STEP_LEFT = { drop: 0, legs: [1, 0], arms: [0, 2] };
const STEP_RIGHT = { drop: 0, legs: [0, 1], arms: [2, 0] };
const CHEER = { drop: 0, legs: [0, 0], arms: [4, 4] };

export const IDLE = [STAND, STAND, DIP, DIP];
export const DANCE = [STEP_LEFT, DIP, STEP_RIGHT, DIP, STEP_LEFT, DIP, STEP_RIGHT, DIP, CHEER, CHEER, DIP, CHEER, CHEER];

// ---- Body -----------------------------------------------------------------

// Turned slightly to the right, with a tapered jaw.
const SKULL = rows(3, [4, 6, 7, 7, 7, 7, 7, 7]);
const HEAD = [...SKULL, ...box(10, 11, 13, 1), ...box(11, 12, 11, 1), ...box(12, 13, 9, 1), ...box(14, 14, 6, 1)];
const SQUARE_HEAD = [...SKULL, ...box(10, 11, 13, 1), ...box(10, 12, 13, 1), ...box(11, 13, 11, 1), ...box(13, 14, 8, 1)];

// torso and skirt: half widths from row 15 and row 20. arm and leg: how far
// left of the middle they start.
const REGULAR = { head: HEAD, torso: [4, 5, 5, 5, 5, 5, 5], arm: 7, leg: 5, legWidth: 4, skirt: [5, 6, 6, 7, 7, 8] };
const BUILDS = {
  woman: { head: HEAD, torso: [3, 4, 4, 4, 4, 4, 4], arm: 6, leg: 4, legWidth: 3, skirt: [4, 5, 6, 6, 7, 7] },
  man: { ...REGULAR, head: SQUARE_HEAD, torso: [5, 6, 6, 6, 6, 5, 5], arm: 8 },
};

const armOf = (build, length) => box(MID - build.arm, 16, 2, length);
const legOf = (build, y, length) => box(MID - build.leg, y, build.legWidth, length);

/** Draw a left-hand part on both sides, each with its own lift. */
function pair(p, pixels, color, lifts) {
  p.part(lift(pixels, lifts[0]), color);
  p.part(lift(mirror(pixels), lifts[1]), color);
}

/** Raised arms point up from the shoulder instead of hanging down. */
function drawArms(p, build, length, color, hand, arms) {
  const up = MID - build.arm - 3;
  arms.forEach((raised, i) => {
    const place = (pixels) => (i ? mirror(pixels) : pixels);
    if (raised < 4) {
      p.part(place(lift(armOf(build, 7), raised ? 1 : 0)), hand);
      p.part(place(lift(armOf(build, length), raised ? 1 : 0)), color);
    } else {
      p.part(place(box(up, 11, 2, 6)), hand);
      p.part(place([...box(up, 17 - Math.min(length, 5), 2, Math.min(length, 5)), ...box(up + 2, 16, 3, 2)]), color);
    }
  });
}

// ---- Clothes --------------------------------------------------------------

function drawBottom(p, build, piece, color, legs) {
  if (piece.type.startsWith("skirt")) {
    p.part(rows(20, build.skirt), color);
    p.dot(both(box(MID - 3, 22, 1, 4)), tint(color, -0.3));
    return;
  }
  const length = piece.type === "shorts" ? 3 : 7;
  pair(p, legOf(build, 21, length), color, legs);
  p.dot(rows(21, [build.leg]), tint(color, -0.3)); // waistband
  if (piece.type === "jeans" || piece.family === "denim") {
    const turnUp = legOf(build, 27, 1);
    p.dot(lift(turnUp, legs[0]), tint(color, 0.4));
    p.dot(lift(mirror(turnUp), legs[1]), tint(color, 0.4));
  }
}

function drawTop(p, build, piece, color, skin, arms) {
  const dark = tint(color, -0.3);
  const light = tint(color, 0.4);
  if (piece.type === "hoodie") p.part(rows(13, [6, 6, 6]), dark);
  p.part(rows(15, build.torso), color);
  drawArms(p, build, piece.type === "t-shirt" ? 3 : 6, color, skin, arms);
  if (piece.family === "multi") p.dot([...rows(17, [build.torso[2]]), ...rows(19, [build.torso[4]])], light);

  if (piece.type === "button-up shirt") {
    p.dot(box(MID, 16, 1, 5), dark);
    p.dot(both([[MID - 3, 15], [MID - 2, 16]]), light);
  } else if (piece.type === "hoodie") {
    p.dot(both(box(MID - 2, 16, 1, 2)), light);
    p.dot(rows(19, [3]), dark);
  } else if (piece.type === "sweater") {
    p.dot(rows(15, [3]), dark);
    p.dot(both([[MID - 3, 17], [MID - 1, 18], [MID - 3, 19]]), dark);
  } else {
    p.dot(rows(15, [2]), dark);
  }
  if (piece.graphic) p.dot(rows(17, [2, 1]), tint(color, 0.7) === "#ffffff" ? dark : light);
}

function drawOuter(p, build, color, skin, arms) {
  const edge = MID - build.arm + 1;
  const front = box(edge, 15, build.arm - 3, 7).filter(([x, y]) => !(x === edge && y === 15));
  p.part(front, color);
  p.part(mirror(front), color);
  drawArms(p, build, 6, color, skin, arms);
  p.dot(both([[MID - 3, 15], [MID - 3, 16]]), tint(color, 0.4));
}

function drawFeet(p, build, piece, color, legs) {
  const shoe = box(MID - build.leg - 1, 28, build.legWidth + 1, 2);
  const bottom = shoe.filter(([, y]) => y === 29);
  pair(p, shoe, color, legs);
  if (piece) {
    const sole = piece.family === "white" ? "#a9adba" : "#efeade";
    p.dot(lift(bottom, legs[0]), sole);
    p.dot(lift(mirror(bottom), legs[1]), sole);
  }
}

// ---- Head -----------------------------------------------------------------

/** Pixels of a hair picture, by tone. */
function hairPixels(id) {
  const sprite = HAIR_SPRITES[id];
  const tones = { "#": [], "+": [], "-": [] };
  sprite?.art.forEach((line, row) => {
    [...line].forEach((mark, col) => tones[mark]?.push([HAIR_X + col, sprite.from + row]));
  });
  return tones;
}

/** Hair behind the head and shoulders. */
function drawBackHair(p, id, color) {
  const dark = tint(color, -0.3);
  const light = tint(color, 0.22);
  if (["long", "halfup", "bangs", "waves"].includes(id)) p.part(rows(9, [8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7]), dark);
  if (id === "longcurls") p.part(rows(9, [8, 9, 8, 8, 9, 8, 8, 8]), dark);
  if (id === "bob") p.part(rows(8, [8, 8, 8, 8, 8, 7]), dark);
  if (id === "flow") p.part(rows(9, [8, 8, 8, 8, 7]), dark);
  if (id === "locs") p.part(rows(8, [8, 8, 8, 8, 8]), dark);
  if (id === "mullet") p.part([...box(6, 9, 6, 9), ...box(7, 18, 3, 1), ...box(21, 11, 3, 5)], dark);
  if (id === "ponytail") {
    p.part([...box(5, 5, 4, 2), ...box(3, 6, 4, 7), ...box(4, 13, 3, 3), ...box(5, 16, 1, 1)], color);
    p.dot([[4, 8], [4, 9], [5, 11], [5, 12]], light);
  }
  if (id === "bun") p.part([...box(6, 1, 4, 1), ...box(5, 2, 6, 3), ...box(6, 5, 4, 1)], color);
  if (id === "halfup") p.part([...box(5, 1, 4, 1), ...box(4, 2, 6, 3), ...box(5, 5, 4, 1)], color);
  if (id === "pigtails") {
    p.part(both([...box(5, 7, 4, 1), ...box(3, 8, 4, 7), ...box(4, 15, 3, 2), ...box(4, 17, 2, 1)]), color);
    p.dot(both([[4, 10], [4, 11], [5, 13]]), light);
  }
  if (id === "spacebuns") {
    p.part(both([...box(7, 1, 4, 1), ...box(6, 2, 6, 3), ...box(7, 5, 4, 1)]), color);
    p.dot(both([[8, 2], [7, 3]]), light);
  }
  if (id === "puffs") {
    p.part(both([...box(5, 1, 4, 1), ...box(3, 2, 7, 1), ...box(2, 3, 8, 4), ...box(3, 7, 6, 1), ...box(4, 8, 4, 1)]), color);
    p.dot(both([[5, 2], [3, 4], [7, 3], [5, 5]]), light);
    p.dot(both([[4, 3], [6, 4], [3, 6], [6, 6]]), dark);
  }
}

function drawFrontHair(p, tones, color) {
  p.dot(tones["#"], color);
  p.dot(tones["+"], tint(color, 0.24));
  p.dot(tones["-"], tint(color, -0.34));
}

/** The shadow hair casts on the skin right below it. */
function drawHairShadow(p, head, tones, skin) {
  const hair = new Set(Object.values(tones).flat().map(([x, y]) => at(x, y)));
  const under = head.filter(([x, y]) => !hair.has(at(x, y)) && (hair.has(at(x, y - 1)) || hair.has(at(x - 1, y))));
  p.dot(under, tint(skin, -0.2));
}

/** A blush that works on every skin tone. */
function blush(hex) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v, t) => Math.round(v * 0.68 + t * 0.32).toString(16).padStart(2, "0");
  return `#${mix(n >> 16, 226)}${mix((n >> 8) & 255, 84)}${mix(n & 255, 96)}`;
}

// The nearer eye starts at x = 14, the further one at x = 19.
const EYE_X = [14, 19];
const eyes = (pixels) => EYE_X.flatMap((ex) => pixels.map(([x, y]) => [ex + x, y]));

function drawFace(p, avatar, skin, hair, blink) {
  const dark = "#1a1220";
  const shade = tint(skin, -0.22);
  p.dot([[10, 10], [10, 11]], shade); // ear
  p.dot([[18, 12]], shade); // nose
  p.dot(eyes([[0, 8], [1, 8]]), tint(hair, -0.4)); // brows
  if (blink) {
    p.dot(eyes([[0, 11], [1, 11]]), dark);
  } else if (avatar.eyes === "happy") {
    p.dot(eyes([[-1, 11], [0, 10], [1, 10], [2, 11]]), dark);
  } else if (avatar.eyes === "sleepy") {
    p.dot(eyes([[-1, 10], [0, 10], [1, 10], [1, 11]]), dark);
    p.dot(eyes([[0, 11]]), "#f6f1ea");
  } else {
    p.dot(eyes(box(0, 9, 2, 3)), dark);
    p.dot(eyes([[0, 10], [0, 11]]), "#ffffff");
    p.dot(eyes([[1, 11]]), "#5468b8");
    if (avatar.eyes === "lashes") p.dot([[13, 9], [12, 8], [21, 9], [22, 8]], dark);
  }
  p.dot([[13, 12], [14, 12], [20, 12]], blush(skin));

  const kind = avatar.facialHair;
  if (kind === "stubble") {
    p.dot([[12, 12], [15, 12], [21, 12], [13, 13], [15, 13], [20, 13], [16, 14], [18, 14]], tint(skin, -0.34));
  }
  if (kind === "beard") {
    p.part([...box(10, 11, 2, 1), ...box(11, 12, 11, 1), ...box(12, 13, 9, 1), ...box(14, 14, 6, 1)], hair);
  }
  if (kind === "mustache") p.dot(box(15, 12, 5, 1), hair);
  p.dot(box(17, 13, 2, 1), tint(skin, -0.55));
}

function drawGlasses(p, kind) {
  if (kind === "none") return;
  const color = { round: "#d9a441", square: "#b23a4c", sun: "#1a1220" }[kind];
  if (kind === "sun") {
    p.dot(eyes(box(-1, 9, 4, 3)), color);
    p.dot(eyes([[0, 9], [1, 10]]), "#7d6fa3");
  } else {
    const rim = box(-1, 8, 4, 5).filter(([x, y]) => x === -1 || x === 2 || y === 8 || y === 12);
    const corner = ([x, y]) => (x === -1 || x === 2) && (y === 8 || y === 12);
    p.dot(eyes(rim.filter((q) => !(kind === "round" && corner(q)))), color);
  }
  p.dot([[17, 9], [12, 9], [11, 9]], color);
}

// ---- The whole character --------------------------------------------------

/**
 * @param avatar  { gender, skin, hair, hairColor, eyes, glasses, facialHair, scene }
 * @param outfit  prepared pieces (see prepareItem in planner.js); may be empty
 * @returns SIZE × SIZE colours, row by row; null where the scene shows
 */
export function drawAvatar(avatar, outfit = [], { blink = false, pose = STAND } = {}) {
  const p = painter();
  const build = BUILDS[avatar.gender] || REGULAR;
  const skin = hexOf(SKINS, avatar.skin);
  const hair = hexOf(HAIR_COLORS, avatar.hairColor);
  const cloth = (piece) => CLOTH[piece.family] || CLOTH.other;
  const find = (cat) => outfit.find((o) => o.cat === cat);
  const shoes = find("shoes");
  const bottom = find("bottom") || DEFAULT_OUTFIT[1];
  // Layered tops go on lightest first, so a shirt ends up over a t-shirt.
  const order = ["t-shirt", "button-up shirt", "sweater", "hoodie"];
  const tops = outfit.filter((o) => o.cat === "top").sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  const outer = find("outer");

  p.drop = pose.drop;
  drawBackHair(p, avatar.hair, hair);
  p.drop = 0; // legs stay planted while the rest bounces
  pair(p, legOf(build, 21, 7), skin, pose.legs);
  drawFeet(p, build, shoes, shoes ? cloth(shoes) : "#e4e1da", pose.legs); // socks when there are no shoes
  drawBottom(p, build, bottom, cloth(bottom), pose.legs);
  p.drop = pose.drop;
  for (const top of tops.length ? tops : [DEFAULT_OUTFIT[0]]) drawTop(p, build, top, cloth(top), skin, pose.arms);
  if (outer) drawOuter(p, build, cloth(outer), skin, pose.arms);
  const tones = hairPixels(avatar.hair);
  p.part(build.head, skin);
  drawHairShadow(p, build.head, tones, skin);
  drawFace(p, avatar, skin, hair, blink);
  drawFrontHair(p, tones, hair);
  drawGlasses(p, avatar.glasses);
  p.outline();
  p.drop = 0;
  p.dot(rows(30, [7]), OUTLINE); // shadow on the ground
  return p.grid;
}

// ---- Scenes ---------------------------------------------------------------

const GROUND = 26; // the first row of floor

/** The backdrop as SIZE × SIZE colours. */
export function drawScene(id) {
  const grid = new Array(SIZE * SIZE);
  const fill = (x, y, w, h, color) => {
    for (const [i, j] of box(x, y, w, h)) if (i >= 0 && j >= 0 && i < SIZE && j < SIZE) grid[at(i, j)] = color;
  };
  const dots = (list, color) => list.forEach(([x, y]) => fill(x, y, 1, 1, color));
  const checks = (y, size, a, b) => {
    for (let j = y; j < SIZE; j++)
      for (let i = 0; i < SIZE; i++)
        grid[at(i, j)] = (Math.floor(i / size) + Math.floor((j - y) / size)) % 2 ? a : b;
  };
  if (id === "city") {
    fill(0, 0, 32, 32, "#39406e");
    fill(0, 0, 32, 8, "#2c3158");
    dots([[3, 3], [9, 1], [14, 5], [21, 2], [29, 6]], "#f9e2af");
    fill(25, 2, 3, 3, "#fdf3cf");
    for (const [x, y, w] of [[0, 12, 5], [5, 7, 5], [10, 14, 5], [17, 13, 5], [22, 9, 5], [27, 13, 5]]) {
      fill(x, y, w, GROUND - y, x % 2 ? "#222645" : "#1d2039");
      for (let j = y + 2; j < GROUND - 1; j += 3) dots([[x + 1, j], [x + 3, j]], (x + j) % 4 ? "#f9d976" : "#4b5180");
    }
    fill(0, GROUND, 32, 6, "#5a5f7d");
    fill(0, GROUND, 32, 1, "#8388a8");
  } else if (id === "runway") {
    for (let x = 0; x < 32; x += 4) {
      fill(x, 0, 2, GROUND, "#6a3d78");
      fill(x + 2, 0, 2, GROUND, "#59306a");
    }
    fill(0, 0, 32, 2, "#d9a441");
    for (let y = 2; y < GROUND; y++) fill(16 - 3 - Math.floor(y / 3), y, 6 + 2 * Math.floor(y / 3), 1, y % 2 ? "#8a5a97" : "#855592");
    fill(0, GROUND, 32, 6, "#2b2133");
    fill(5, GROUND, 22, 6, "#efe6f2");
    dots([[2, 28], [2, 30], [29, 28], [29, 30]], "#f9e2af");
  } else if (id === "beach") {
    fill(0, 0, 32, 6, "#f58f7c");
    fill(0, 6, 32, 6, "#f8aa85");
    fill(0, 12, 32, 6, "#fbc48f");
    fill(3, 9, 6, 9, "#fff0b8");
    fill(2, 11, 8, 7, "#fff0b8");
    fill(0, 18, 32, 8, "#3f9fb5");
    dots([[2, 20], [3, 20], [25, 19], [26, 19], [8, 23], [9, 23], [28, 22], [29, 22]], "#a8e3e8");
    fill(0, GROUND - 1, 32, 7, "#ecd3a0");
    dots([[4, 28], [27, 27], [23, 30], [9, 30]], "#cfb27c");
  } else if (id === "space") {
    fill(0, 0, 32, 32, "#2c2450");
    dots([[2, 2], [7, 7], [12, 1], [20, 3], [28, 7], [3, 15], [27, 19], [1, 22]], "#ffffff");
    dots([[5, 11], [24, 14], [30, 3], [9, 3]], "#b4a7ff");
    fill(26, 14, 4, 4, "#f08fb0");
    fill(24, 16, 8, 1, "#f9e2af");
    fill(0, GROUND, 32, 6, "#8d86a8");
    dots([[4, 28], [5, 28], [26, 29], [27, 29], [24, 27], [8, 30]], "#6d6688");
  } else if (id === "arcade") {
    fill(0, 0, 32, 32, "#cba6f7");
    for (let y = 0; y < GROUND; y += 4) for (let x = y % 8 ? 2 : 0; x < 32; x += 4) dots([[x, y]], "#e2cdfb");
    checks(GROUND, 2, "#8a63bd", "#f5e9ff");
  } else {
    fill(0, 0, 32, 32, "#8fd3f0");
    fill(0, 0, 32, 7, "#74c2ea");
    fill(3, 4, 6, 2, "#ffffff");
    fill(4, 3, 3, 1, "#ffffff");
    fill(23, 7, 6, 2, "#ffffff");
    fill(25, 6, 3, 1, "#ffffff");
    [[0, 18, 10], [2, 16, 6], [20, 17, 12], [23, 15, 6]].forEach(([x, y, w]) => fill(x, y, w, GROUND - y, "#7cc47f"));
    fill(0, GROUND - 3, 32, 3, "#6ab56f");
    fill(0, GROUND, 32, 6, "#58a05c");
    fill(0, GROUND, 32, 1, "#8fdc8a");
    dots([[3, 28], [28, 28], [25, 30], [7, 30]], "#f9e2af");
    dots([[5, 29], [30, 30]], "#ffffff");
  }
  return grid;
}

/**
 * Put a square of the character on a canvas, `scale` canvas pixels per pixel.
 * `scene` is a colour grid from drawScene() or one flat colour.
 */
export function paint(canvas, pixels, { x, y, size }, scene, scale = 1) {
  canvas.width = size * scale;
  canvas.height = size * scale;
  const ctx = canvas.getContext("2d");
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const spot = at(x + i, y + j);
      ctx.fillStyle = pixels[spot] || (Array.isArray(scene) ? scene[spot] : scene);
      ctx.fillRect(i * scale, j * scale, scale, scale);
    }
  }
}

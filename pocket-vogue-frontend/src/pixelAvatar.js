// The pixel avatar: a 32×32 game sprite drawn in code, dressed in real pieces
// from the wardrobe. drawAvatar() works out the pixels, paint() puts
// them on a canvas.

export const SIZE = 32;
const MID = SIZE / 2; // the character is symmetric around this line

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

export const HAIR = [
  { id: "none", label: "No hair" },
  { id: "buzz", label: "Buzz cut" },
  { id: "short", label: "Short" },
  { id: "part", label: "Side part" },
  { id: "spiky", label: "Spiky" },
  { id: "curls", label: "Curls" },
  { id: "afro", label: "Afro" },
  { id: "bob", label: "Bob" },
  { id: "long", label: "Long" },
  { id: "ponytail", label: "Ponytail" },
  { id: "bun", label: "Top bun" },
  { id: "braids", label: "Braids" },
  { id: "scarf", label: "Headscarf" },
];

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

export function randomAvatar() {
  return {
    skin: any(SKINS),
    hair: any(HAIR.slice(1)),
    hairColor: any(HAIR_COLORS),
    eyes: any(EYES),
    glasses: Math.random() < 0.35 ? any(GLASSES) : "none",
    facialHair: Math.random() < 0.2 ? any(FACIAL_HAIR) : "none",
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
  const target = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  const n = parseInt(hex.slice(1), 16);
  const mix = (v) => Math.round(v + (target - v) * k);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => mix(v).toString(16).padStart(2, "0")).join("")}`;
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

const HEAD = rows(4, [5, 6, 7, 7, 7, 7, 7, 7, 7, 6, 5]);
const TORSO = rows(15, [4, 5, 5, 5, 5, 5, 5]);
const arm = (length) => box(MID - 7, 16, 2, length);
const leg = (length) => box(MID - 5, 21, 4, length);

/** Draw a left-hand part on both sides, each with its own lift. */
function pair(p, pixels, color, lifts) {
  p.part(lift(pixels, lifts[0]), color);
  p.part(lift(mirror(pixels), lifts[1]), color);
}

/** Raised arms point up from the shoulder instead of hanging down. */
function drawArms(p, length, color, hand, arms) {
  arms.forEach((raised, i) => {
    const place = (pixels) => (i ? mirror(pixels) : pixels);
    if (raised < 4) {
      p.part(place(lift(arm(7), raised ? 1 : 0)), hand);
      p.part(place(lift(arm(length), raised ? 1 : 0)), color);
    } else {
      p.part(place(box(MID - 10, 11, 2, 6)), hand);
      p.part(place([...box(MID - 10, 17 - Math.min(length, 5), 2, Math.min(length, 5)), ...box(MID - 8, 16, 3, 2)]), color);
    }
  });
}

// ---- Clothes --------------------------------------------------------------

function drawBottom(p, piece, color, legs) {
  if (piece.type.startsWith("skirt")) {
    p.part(rows(20, [5, 6, 6, 7, 7, 8]), color);
    p.dot(both(box(MID - 3, 22, 1, 4)), tint(color, -0.3));
    return;
  }
  const length = piece.type === "shorts" ? 3 : 7;
  pair(p, leg(length), color, legs);
  p.dot(rows(21, [5]), tint(color, -0.3)); // waistband
  if (piece.type === "jeans" || piece.family === "denim") {
    p.dot(lift(box(MID - 5, 27, 4, 1), legs[0]), tint(color, 0.4)); // turn-ups
    p.dot(lift(box(MID + 1, 27, 4, 1), legs[1]), tint(color, 0.4));
  }
}

function drawTop(p, piece, color, skin, arms) {
  const dark = tint(color, -0.3);
  const light = tint(color, 0.4);
  if (piece.type === "hoodie") p.part(rows(13, [6, 6, 6]), dark);
  p.part(TORSO, color);
  drawArms(p, piece.type === "t-shirt" ? 3 : 6, color, skin, arms);
  if (piece.family === "multi") p.dot([...rows(17, [5]), ...rows(19, [5])], light);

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

function drawOuter(p, color, skin, arms) {
  const front = box(MID - 6, 15, 4, 7).filter(([x, y]) => !(x === MID - 6 && y === 15));
  p.part(front, color);
  p.part(mirror(front), color);
  drawArms(p, 6, color, skin, arms);
  p.dot(both([[MID - 3, 15], [MID - 3, 16]]), tint(color, 0.4));
}

function drawFeet(p, piece, color, legs) {
  const shoe = box(MID - 6, 28, 5, 2);
  pair(p, shoe, color, legs);
  if (piece) {
    const sole = piece.family === "white" ? "#a9adba" : "#efeade";
    p.dot(lift(box(MID - 6, 29, 5, 1), legs[0]), sole);
    p.dot(lift(box(MID + 1, 29, 5, 1), legs[1]), sole);
  }
}

// ---- Head -----------------------------------------------------------------

/** Hair behind the head and shoulders. */
function drawBackHair(p, id, color) {
  const dark = tint(color, -0.2);
  if (id === "afro") p.part(rows(1, [5, 7, 9, 10, 10, 10, 10, 10, 10, 9, 8]), color);
  if (id === "curls") p.part(rows(2, [4, 7, 8, 9, 9, 9, 9, 9, 8]), color);
  if (id === "long") p.part(rows(4, [6, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7]), dark);
  if (id === "bob") p.part(rows(4, [6, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8]), dark);
  if (id === "ponytail") p.part([...box(MID + 6, 5, 4, 2), ...box(MID + 7, 7, 4, 7), ...box(MID + 8, 14, 2, 2)], color);
  if (id === "scarf") p.part(rows(3, [6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 6]), color);
}

/** Hair over the forehead. */
function drawFrontHair(p, id, color) {
  const dark = tint(color, -0.3);
  const cap = rows(3, [5, 7, 7, 8]); // rows 3–6
  const side = (length) => both(box(MID - 8, 6, 1, length));
  if (id === "buzz") p.dot([...rows(4, [5, 6, 7]), ...both([[MID - 7, 7]])], color);
  if (id === "short") {
    p.part([...cap, ...side(3)], color);
    p.dot([[MID - 6, 7], [MID - 3, 7], [MID - 2, 7], [MID + 1, 7], [MID + 4, 7], [MID + 5, 7]], color);
  }
  if (id === "part") {
    p.part([...cap, ...side(3), ...box(MID - 7, 7, 8, 1), ...box(MID - 7, 8, 4, 1)], color);
    p.dot([[MID + 3, 4], [MID + 3, 5], [MID + 3, 6]], dark);
  }
  if (id === "spiky") {
    const spikes = [-6, -2, 2, 5].flatMap((x) => [...box(MID + x, 2, 2, 1), [MID + x + 1, 1]]);
    p.part([...cap, ...side(2), ...spikes], color);
    p.dot([[MID - 5, 7], [MID - 1, 7], [MID, 7], [MID + 4, 7]], color);
  }
  if (id === "curls" || id === "afro") {
    p.part([...rows(3, [5, 7, 7]), ...side(id === "afro" ? 4 : 2)], color);
    for (let x = MID - 7; x < MID + 7; x += 3) p.part(box(x, 6, 2, 2), color);
  }
  if (id === "bob") p.part([...cap, ...side(9), ...rows(7, [7])], color);
  if (id === "long") {
    p.part([...cap, ...side(11), ...both([...box(MID - 7, 7, 5, 1), ...box(MID - 7, 8, 2, 2)])], color);
    p.dot([[MID, 3], [MID, 4], [MID, 5]], dark);
  }
  if (id === "ponytail" || id === "bun") {
    if (id === "bun") p.part(rows(1, [2, 3]), color);
    p.part([...cap, ...side(2)], color);
    p.dot(both([[MID - 4, 5], [MID - 2, 4]]), dark);
  }
  if (id === "braids") {
    p.part([...cap, ...side(3)], color);
    p.dot([[MID, 3], [MID, 4], [MID, 5], [MID, 6]], dark);
    for (let y = 8; y < 19; y += 2) {
      p.dot(both(box(MID - 9, y, 2, 1)), color);
      p.dot(both(box(MID - 9, y + 1, 2, 1)), dark);
    }
    p.dot(both(box(MID - 9, 19, 2, 1)), "#f9e2af");
  }
  if (id === "scarf") {
    p.part([...rows(3, [6, 7, 8, 7]), ...both(box(MID - 8, 6, 2, 8)), ...rows(14, [7, 5])], color);
    p.dot(box(MID - 3, 15, 5, 1), dark);
  }
}

/** A blush that works on every skin tone. */
function blush(hex) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v, t) => Math.round(v * 0.68 + t * 0.32).toString(16).padStart(2, "0");
  return `#${mix(n >> 16, 226)}${mix((n >> 8) & 255, 84)}${mix(n & 255, 96)}`;
}

function drawFace(p, avatar, skin, hair, blink) {
  const dark = "#1a1220";
  if (blink) {
    p.dot(both(box(MID - 5, 10, 3, 1)), dark);
  } else if (avatar.eyes === "happy") {
    p.dot(both([[MID - 5, 10], [MID - 4, 9], [MID - 3, 10]]), dark);
  } else if (avatar.eyes === "sleepy") {
    p.dot(both([...box(MID - 5, 9, 3, 1), ...box(MID - 4, 10, 2, 1)]), dark);
  } else {
    p.dot(both(box(MID - 5, 9, 1, 3)), "#f6f1ea");
    p.dot(both(box(MID - 4, 9, 2, 3)), dark);
    p.dot([[MID - 4, 9], [MID + 2, 9]], "#ffffff");
    if (avatar.eyes === "lashes") p.dot(both([[MID - 5, 8], [MID - 4, 8], [MID - 6, 9]]), dark);
  }
  p.dot(both([[MID - 6, 12], [MID - 5, 12]]), blush(skin));

  const kind = avatar.facialHair;
  if (kind === "stubble") p.dot(rows(12, [6, 6, 5]).filter(([x, y]) => (x + y) % 2 === 0), tint(skin, -0.34));
  if (kind === "beard") p.part([...both(box(MID - 7, 10, 1, 3)), ...rows(12, [7, 6, 5])], hair);
  if (kind === "mustache") p.dot(rows(12, [3]), hair);
  p.dot(rows(13, [1]), tint(skin, -0.55));
}

function drawGlasses(p, kind) {
  if (kind === "none") return;
  const color = kind === "round" ? "#b8862f" : "#1a1220";
  const lens = box(MID - 6, 8, 5, 5);
  const rim = ([x, y]) => x === MID - 6 || x === MID - 2 || y === 8 || y === 12;
  const corner = ([x, y]) => (x === MID - 6 || x === MID - 2) && (y === 8 || y === 12);
  if (kind === "sun") {
    p.dot(both(box(MID - 6, 9, 5, 3)), color);
    p.dot([[MID - 5, 9], [MID - 4, 10], [MID + 2, 9], [MID + 3, 10]], "#7d6fa3");
  } else {
    p.dot(both(lens.filter((q) => rim(q) && !(kind === "round" && corner(q)))), color);
  }
  p.dot([...rows(9, [1]), ...both([[MID - 7, 9]])], color);
}

// ---- The whole character --------------------------------------------------

/**
 * @param avatar  { skin, hair, hairColor, eyes, glasses, facialHair, scene }
 * @param outfit  prepared pieces (see prepareItem in planner.js); may be empty
 * @returns SIZE × SIZE colours, row by row; null where the scene shows
 */
export function drawAvatar(avatar, outfit = [], { blink = false, pose = STAND } = {}) {
  const p = painter();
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
  pair(p, leg(7), skin, pose.legs);
  drawFeet(p, shoes, shoes ? cloth(shoes) : "#e4e1da", pose.legs); // socks when there are no shoes
  drawBottom(p, bottom, cloth(bottom), pose.legs);
  p.drop = pose.drop;
  for (const top of tops.length ? tops : [DEFAULT_OUTFIT[0]]) drawTop(p, top, cloth(top), skin, pose.arms);
  if (outer) drawOuter(p, cloth(outer), skin, pose.arms);
  if (avatar.hair !== "scarf") p.part(both(box(MID - 8, 9, 1, 3)), skin); // ears
  p.part(HEAD, skin);
  drawFace(p, avatar, skin, hair, blink);
  drawFrontHair(p, avatar.hair, hair);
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

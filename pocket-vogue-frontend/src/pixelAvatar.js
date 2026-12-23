// The pixel avatar: a 48×48 character drawn in code, dressed in real pieces
// from the wardrobe. drawAvatar() works out the pixels, paint() puts
// them on a canvas.

export const SIZE = 48;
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

export const BACKDROPS = [
  { id: "mauve", label: "Mauve", hex: "#cba6f7" },
  { id: "sage", label: "Green", hex: "#a6e3a1" },
  { id: "sky", label: "Blue", hex: "#89dceb" },
  { id: "peach", label: "Peach", hex: "#fab387" },
  { id: "butter", label: "Yellow", hex: "#f9e2af" },
  { id: "slate", label: "Slate", hex: "#6c7086" },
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
    backdrop: any(BACKDROPS),
  };
}

const hexOf = (list, id) => (list.find((o) => o.id === id) || list[0]).hex;
export const backdropHex = (avatar) => hexOf(BACKDROPS, avatar.backdrop);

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

function painter() {
  const grid = new Array(SIZE * SIZE).fill(null);
  const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
  return {
    grid,
    dot(pixels, color) {
      for (const [x, y] of pixels) if (inside(x, y)) grid[at(x, y)] = color;
    },
    /** One solid part, lit from the top left. */
    part(pixels, color) {
      const own = new Set(pixels.map(([x, y]) => at(x, y)));
      const dark = tint(color, -0.24);
      const light = tint(color, 0.16);
      for (const [x, y] of pixels) {
        if (!inside(x, y)) continue;
        const has = (dx, dy) => own.has(at(x + dx, y + dy));
        grid[at(x, y)] = !has(1, 0) || !has(0, 1) ? dark : !has(0, -1) ? light : color;
      }
    },
    /** A dark line around everything drawn so far. */
    outline() {
      const edge = [];
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          if (grid[at(x, y)]) continue;
          const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          if (near.some(([dx, dy]) => inside(x + dx, y + dy) && grid[at(x + dx, y + dy)])) edge.push([x, y]);
        }
      }
      for (const [x, y] of edge) grid[at(x, y)] = OUTLINE;
    },
  };
}

// ---- Body -----------------------------------------------------------------

const HEAD = rows(6, [6, 8, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 8, 6]);
const TORSO = rows(23, [6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7]);
const arm = (length) => box(MID - 11, 24, 4, length).filter(([x, y]) => !(x === MID - 11 && y === 24));
const leg = (length) => box(MID - 7, 34, 6, length);

function drawBody(p, skin) {
  p.part(both(leg(10)), skin);
  p.part(TORSO, skin);
  p.part(arm(12), skin);
  p.part(mirror(arm(12)), skin);
  p.dot(rows(22, [3, 3]), tint(skin, -0.24));
}

// ---- Clothes --------------------------------------------------------------

const pattern = (p, pixels, color) => p.dot(pixels.filter(([, y]) => y % 4 === 1), color);

function drawBottom(p, piece, color) {
  if (piece.type.startsWith("skirt")) {
    p.part(rows(32, [7, 8, 8, 9, 9, 10, 10, 11]), color);
    p.dot(both(box(MID - 5, 35, 1, 5)), tint(color, -0.24));
    return;
  }
  const length = piece.type === "shorts" ? 5 : 10;
  p.part([...rows(32, [7, 7, 7]), ...leg(length)], color);
  p.part(mirror(leg(length).filter(([, y]) => y > 34)), color);
  p.dot(rows(32, [7]), tint(color, -0.24)); // waistband
  if (piece.type === "jeans" || piece.family === "denim") {
    const stitch = tint(color, 0.4);
    p.dot(both(box(MID - 6, 34, 2, 1)), stitch);
    p.dot(both(box(MID - 7, 43, 6, 1)), stitch);
  }
}

function drawTop(p, piece, color) {
  const dark = tint(color, -0.24);
  const light = tint(color, 0.35);
  const short = piece.type === "t-shirt";
  const sleeve = arm(short ? 5 : 10);
  if (piece.type === "hoodie") p.part(rows(20, [9, 9, 9, 8]), dark);
  p.part(TORSO, color);
  p.part(sleeve, color);
  p.part(mirror(sleeve), color);
  if (piece.family === "multi") pattern(p, [...TORSO, ...both(sleeve)], tint(color, 0.45));

  if (piece.type === "button-up shirt") {
    p.dot(box(MID, 24, 1, 9), dark);
    p.dot([[MID - 1, 26], [MID - 1, 29], [MID - 1, 32]], dark);
    p.dot(both([[MID - 4, 23], [MID - 3, 23], [MID - 3, 24], [MID - 2, 24], [MID - 2, 25]]), light);
  } else if (piece.type === "hoodie") {
    p.dot(both(box(MID - 3, 24, 1, 3)), light);
    p.dot(rows(29, [4]), dark);
    p.dot(both([[MID - 5, 30], [MID - 5, 31]]), dark);
  } else if (piece.type === "sweater") {
    p.dot(rows(23, [4]), dark);
    for (let x = MID - 7; x < MID + 7; x += 2) p.dot([[x, 32], [x, 33]], dark);
    p.dot(both(box(MID - 11, 33, 4, 1)), dark);
    p.dot(both([[MID - 4, 26], [MID - 4, 28], [MID - 4, 30], [MID - 2, 27], [MID - 2, 29]]), dark);
  } else {
    p.dot(rows(23, [3]), dark);
  }
  if (piece.graphic) {
    p.dot(rows(26, [2, 3, 3, 2, 1]), tint(color, 0.7) === "#ffffff" ? dark : light);
  }
}

function drawOuter(p, piece, color) {
  const front = box(MID - 8, 23, 5, 12).filter(([x, y]) => !(x === MID - 8 && y === 23));
  const sleeve = arm(10);
  p.part(front, color);
  p.part(mirror(front), color);
  p.part(sleeve, color);
  p.part(mirror(sleeve), color);
  p.dot(both([[MID - 4, 23], [MID - 3, 23], [MID - 4, 24], [MID - 3, 24], [MID - 4, 25]]), tint(color, 0.3));
  p.dot(both(box(MID - 7, 30, 3, 1)), tint(color, -0.35));
}

function drawFeet(p, piece, color) {
  const shoe = [...box(MID - 7, 43, 6, 1), ...box(MID - 9, 44, 8, 2)];
  p.part(shoe, color);
  p.part(mirror(shoe), color);
  if (piece) p.dot(both(box(MID - 9, 46, 8, 1)), piece.family === "white" ? "#b9bcc6" : "#e9e6de");
}

function dress(p, outfit) {
  const color = (piece) => CLOTH[piece.family] || CLOTH.other;
  const find = (cat) => outfit.find((o) => o.cat === cat);
  const shoes = find("shoes");
  const bottom = find("bottom") || DEFAULT_OUTFIT[1];
  // Layered tops go on lightest first, so a shirt ends up over a t-shirt.
  const order = ["t-shirt", "button-up shirt", "sweater", "hoodie"];
  const tops = outfit.filter((o) => o.cat === "top").sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));

  drawFeet(p, shoes, shoes ? color(shoes) : "#dcd9d2"); // socks when there are no shoes
  drawBottom(p, bottom, color(bottom));
  for (const top of tops.length ? tops : [DEFAULT_OUTFIT[0]]) drawTop(p, top, color(top));
  const outer = find("outer");
  if (outer) drawOuter(p, outer, color(outer));
}

// ---- Head -----------------------------------------------------------------

/** Hair behind the head and shoulders. */
function drawBackHair(p, id, color) {
  const dark = tint(color, -0.18);
  if (id === "afro") p.part(rows(1, [7, 10, 12, 13, 14, 14, 15, 15, 15, 15, 15, 15, 14, 14, 13, 12, 10]), color);
  if (id === "curls") p.part(rows(3, [6, 9, 11, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 10]), color);
  if (id === "long") p.part(rows(6, [8, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 10]), dark);
  if (id === "bob") p.part(rows(6, [8, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11]), dark);
  if (id === "ponytail") p.part([...box(MID + 9, 7, 5, 4), ...box(MID + 11, 9, 5, 12), ...box(MID + 12, 21, 3, 3)], color);
  if (id === "scarf") p.part(rows(4, [7, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 10, 9]), color);
}

/** Hair over the forehead. */
function drawFrontHair(p, id, color) {
  const dark = tint(color, -0.24);
  const cap = rows(4, [6, 9, 10, 10, 11]); // rows 4–8
  const side = (length) => both(box(MID - 11, 9, 2, length));
  if (id === "buzz") {
    p.dot(rows(5, [7, 9, 10, 10]), tint(color, 0.08));
    p.dot(both(box(MID - 10, 9, 1, 3)), tint(color, 0.08));
  }
  if (id === "short") {
    p.part([...cap, ...side(3), ...rows(9, [9])], color);
    p.dot([[MID - 8, 10], [MID - 7, 10], [MID - 4, 10], [MID - 3, 10], [MID + 1, 10], [MID + 2, 10], [MID + 5, 10], [MID + 6, 10]], color);
  }
  if (id === "part") {
    p.part([...cap, ...side(3), ...box(MID - 10, 9, 14, 1), ...box(MID - 10, 10, 10, 1), ...box(MID - 10, 11, 5, 1)], color);
    p.dot([[MID + 4, 5], [MID + 4, 6], [MID + 4, 7], [MID + 4, 8]], dark);
  }
  if (id === "spiky") {
    const spikes = [-9, -4, 1, 6].flatMap((x) => [...box(MID + x, 3, 3, 1), ...box(MID + x + 1, 2, 2, 1), [MID + x + 2, 1]]);
    p.part([...cap, ...side(2), ...spikes, ...[-8, -3, 2, 7].flatMap((x) => [...box(MID + x - 1, 9, 3, 1), [MID + x, 10]])], color);
  }
  if (id === "curls" || id === "afro") {
    p.part([...rows(5, [8, 9, 10, 10]), ...side(id === "afro" ? 5 : 3)], color);
    for (let x = MID - 9; x < MID + 9; x += 4) p.part(box(x, 8, 3, 3), color);
  }
  if (id === "bob" || id === "long") {
    p.part([...cap, ...side(id === "bob" ? 11 : 13), ...rows(9, [10])], color);
    if (id === "bob") p.part(rows(8, [10, 10, 9]), color);
    else p.part([...box(MID - 10, 9, 8, 1), ...box(MID - 10, 10, 6, 1), ...box(MID - 10, 11, 3, 2), ...box(MID + 2, 9, 8, 1), ...box(MID + 4, 10, 6, 1), ...box(MID + 7, 11, 3, 2)], color);
    if (id === "long") p.dot([[MID, 5], [MID, 6], [MID, 7]], dark);
  }
  if (id === "ponytail" || id === "bun") {
    if (id === "bun") p.part(rows(1, [3, 4, 4]), color);
    p.part([...cap, ...side(2), ...rows(9, [9])], color);
    p.dot([...both([[MID - 5, 6], [MID - 5, 7], [MID - 2, 5], [MID - 2, 6]])], dark);
  }
  if (id === "braids") {
    p.part([...cap, ...side(3), ...rows(9, [9])], color);
    p.dot([[MID, 4], [MID, 5], [MID, 6], [MID, 7], [MID, 8]], dark);
    for (let y = 11; y < 29; y += 3) {
      const knot = [...box(MID - 13, y, 3, 1), ...box(MID - 13, y + 1, 3, 1), [MID - 12, y + 2]];
      p.part(knot, color);
      p.part(mirror(knot), color);
    }
    p.dot(both(box(MID - 13, 28, 3, 1)), "#f9e2af");
  }
  if (id === "scarf") {
    p.part([...rows(4, [7, 10, 11, 11, 11, 10]), ...both(box(MID - 12, 9, 3, 11)), ...both(box(MID - 10, 18, 2, 3)), ...rows(21, [9, 9, 8, 6])], color);
    p.dot([...box(MID - 6, 22, 9, 1), ...box(MID - 2, 23, 6, 1)], dark);
  }
}

function drawFace(p, avatar, skin, blink) {
  const eyes = blink ? "happy" : avatar.eyes;
  const dark = "#1a1220";
  if (eyes === "happy") {
    p.dot(both(blink ? box(MID - 7, 15, 3, 1) : [[MID - 7, 15], [MID - 6, 14], [MID - 5, 14], [MID - 4, 15]]), dark);
  } else if (eyes === "sleepy") {
    p.dot(both([...box(MID - 7, 14, 4, 1), ...box(MID - 6, 15, 2, 1)]), dark);
  } else {
    p.dot(both(box(MID - 7, 13, 1, 4)), "#f6f1ea");
    p.dot(both(box(MID - 6, 13, 2, 4)), dark);
    p.dot([[MID - 6, 13], [MID + 4, 13]], "#ffffff");
    if (eyes === "lashes") p.dot(both([...box(MID - 7, 12, 3, 1), [MID - 8, 13]]), dark);
  }
  p.dot(both(box(MID - 9, 17, 2, 1)), blush(skin));
  p.dot(box(MID - 1, 16, 2, 1), tint(skin, -0.2));
}

/** A blush that works on every skin tone. */
function blush(hex) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v, t) => Math.round(v * 0.72 + t * 0.28).toString(16).padStart(2, "0");
  return `#${mix(n >> 16, 226)}${mix((n >> 8) & 255, 84)}${mix(n & 255, 96)}`;
}

function drawMouth(p, avatar, skin, hair) {
  const kind = avatar.facialHair;
  if (kind === "stubble") {
    const spots = rows(18, [9, 8, 7, 5]).filter(([x, y]) => (x + y) % 2 === 0 && !(Math.abs(x - MID + 0.5) < 3 && y < 20));
    p.dot(spots, tint(skin, -0.32));
  }
  if (kind === "beard") {
    p.part([...both(box(MID - 10, 14, 2, 5)), ...rows(17, [9, 9, 9, 8, 7, 4])], hair);
    p.dot(rows(18, [3]), skin);
  }
  if (kind === "mustache") p.dot([...rows(17, [3]), ...both([[MID - 4, 18]])], hair);
  p.dot([[MID - 2, 18], [MID + 1, 18]], tint(skin, -0.5));
  p.dot(box(MID - 1, 19, 2, 1), tint(skin, -0.5));
}

function drawGlasses(p, kind) {
  if (kind === "none") return;
  const frame = "#241c28";
  const lens = box(MID - 8, 12, 6, 6);
  const corner = ([x, y]) => (x === MID - 8 || x === MID - 3) && (y === 12 || y === 17);
  const edge = ([x, y]) => x === MID - 8 || x === MID - 3 || y === 12 || y === 17;
  if (kind === "sun") {
    p.dot(both(box(MID - 8, 13, 6, 4)), frame);
    p.dot([[MID - 7, 14], [MID - 6, 14], [MID + 3, 14], [MID + 4, 14]], "#6b5f86");
  } else {
    p.dot(both(lens.filter((q) => edge(q) && !(kind === "round" && corner(q)))), kind === "round" ? "#a87b2e" : frame);
  }
  p.dot([...box(MID - 2, 13, 4, 1), ...both(box(MID - 10, 13, 2, 1))], kind === "round" ? "#a87b2e" : frame);
}

// ---- The whole character --------------------------------------------------

/**
 * @param avatar  { skin, hair, hairColor, eyes, glasses, facialHair, backdrop }
 * @param outfit  prepared pieces (see prepareItem in planner.js); may be empty
 * @returns SIZE × SIZE colours, row by row; null where the backdrop shows
 */
export function drawAvatar(avatar, outfit = [], { blink = false } = {}) {
  const p = painter();
  const skin = hexOf(SKINS, avatar.skin);
  const hair = hexOf(HAIR_COLORS, avatar.hairColor);
  drawBackHair(p, avatar.hair, hair);
  drawBody(p, skin);
  dress(p, outfit);
  if (avatar.hair !== "scarf") p.part(both(box(MID - 11, 13, 2, 4)), skin); // ears
  p.part(HEAD, skin);
  drawFace(p, avatar, skin, blink);
  drawMouth(p, avatar, skin, hair);
  drawFrontHair(p, avatar.hair, hair);
  drawGlasses(p, avatar.glasses);
  p.outline();
  return p.grid;
}

/** Put a square of the character on a canvas, `scale` canvas pixels per pixel. */
export function paint(canvas, pixels, { x, y, size }, scale = 1, backdrop = null) {
  canvas.width = size * scale;
  canvas.height = size * scale;
  const ctx = canvas.getContext("2d");
  if (backdrop) {
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const color = pixels[(y + j) * SIZE + x + i];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(i * scale, j * scale, scale, scale);
    }
  }
}

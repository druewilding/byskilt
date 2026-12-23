import { Kit } from "./kit.js";

// What makes each town itself: the landscape round it, how its houses look, and something it is known for. The last two
// texts finish the sentence "Look out for: ", with a comma between them.
//
// setting  coast   open sea, a lighthouse and wind turbines
//          fjord   water with green hills on the other side
//          lake    a lake with woods round it
//          river   a river through the middle, fields beyond
//          inland  fields and woods all round
// canal    a canal with boats through the middle of town
// at       where the landmark goes: "right" or "middle" (behind the warehouse or the hall on the sign), "shore" or
//          "water" for things by the sea, or "wide" for things too big to hide

const PLAIN = { snow: 0 };
const LIT = { glow: 1, snow: 0 };
const GLASS = 0x34495a;
const BRICK = 0xa5442f;
const COPPER = 0x6aa58f;
const TILE = 0xb5472f;
const SLATE = 0x4b5058;
const WHITE = 0xf7f4ec;
const STONE = 0xc9b99a;

// ── Parts ───────────────────────────────────────────────────────────────────

function windows(k, w, y, z, { step = 1.8, size = [0.7, 1.2], x = 0 } = {}) {
  const count = Math.floor((w - 0.6) / step);
  for (let i = 0; i < count; i++) {
    k.box(size[0], size[1], 0.1, x + (i - (count - 1) / 2) * step, y, z, GLASS, i % 3 ? LIT : PLAIN);
  }
}

function pyramid(k, w, h, x, y, z, hex, fx) {
  const r = w / 2;
  const corner = [[x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r]];
  corner.forEach((p, i) => k.triangles([...p, ...corner[(i + 1) % 4], x, y + h, z], hex, { snow: 0.4, ...fx }));
}

function tower(k, w, h, x, z, wall, { spire = 0, roof = COPPER, y = 0 } = {}) {
  k.box(w, h, w, x, y, z, wall);
  for (const s of [1, -1]) {
    k.box(w * 0.22, w * 0.45, 0.1, x, y + h - w * 0.75, z + (s * w) / 2, GLASS, LIT);
    k.box(0.1, w * 0.45, w * 0.22, x + (s * w) / 2, y + h - w * 0.75, z, GLASS, LIT);
  }
  if (spire) pyramid(k, w * 1.04, spire, x, y + h, z, roof);
}

function hallHouse(k, w, h, d, x, z, wall, roof, pitch = d * 0.45) {
  k.box(w, h, d, x, 0, z, wall).roof(w, pitch, d, x, h, z, roof, wall, { across: true });
  for (let y = 1; y < h - 1.4; y += 2.4) {
    for (const s of [1, -1]) windows(k, w, y, z + (s * d) / 2, { x });
  }
}

// Four wings round a courtyard, with a tower on some corners
function castle({ w = 18, h = 5.5, wall, roof, towers }) {
  const k = new Kit();
  const d = 4;
  for (const s of [1, -1]) {
    hallHouse(k, w, h, d, 0, (s * (w - d)) / 2, wall, roof, 2.6);
    k.box(d, h, w - 2 * d, (s * (w - d)) / 2, 0, 0, wall).roof(d, 2.6, w - 2 * d, (s * (w - d)) / 2, h, 0, roof, wall);
  }
  for (const [x, z, size, high, spire] of towers) {
    tower(k, size, high, (x * (w - size)) / 2, (z * (w - size)) / 2, wall, { spire, roof });
  }
  k.box(2, 3, 0.2, 0, 0, w / 2, 0x3a2a22, PLAIN);
  return k;
}

function church({ wall, roof = TILE, towers, long = 14, h = 5.5, w = 6.5, x = 0 }, k = new Kit()) {
  k.box(w, h, long, x, 0, -long / 2, wall).roof(w, w * 0.6, long, x, h, -long / 2, roof, wall);
  for (const s of [1, -1]) {
    for (let z = -2.5; z > -long + 1; z -= 2.6) k.box(0.1, 2.4, 0.8, x + (s * w) / 2, 1.6, z, 0x6f8fae, LIT);
  }
  for (const [tx, tz, size, high, spire, top] of towers) tower(k, size, high, x + tx, tz, wall, { spire, roof: top ?? COPPER });
  return k;
}

// Pointing along x, floating at y = 0
function ship({ long = 18, hull = 0x22252b, stripe = WHITE, masts = 3, sails = false, high = 13 }) {
  const k = new Kit();
  const outline = [[-0.5, 0.09], [-0.3, 0.12], [0.25, 0.12], [0.42, 0.06], [0.52, 0], [0.42, -0.06], [0.25, -0.12], [-0.3, -0.12], [-0.5, -0.09]];
  const ring = (y, scale) => outline.map(([x, z]) => [x * long * (0.94 + scale * 0.06), y, z * long * (0.7 + scale * 0.3)]);
  const layers = [[ring(-0.8, 0), ring(1, 0.7), hull], [ring(1, 0.7), ring(1.7, 0.9), stripe], [ring(1.7, 0.9), ring(2.4, 1), hull]];
  for (const [low, top, hex] of layers) {
    low.forEach((p, i) => {
      const j = (i + 1) % low.length;
      k.quad(p, low[j], top[j], top[i], hex, PLAIN);
      k.quad(top[i], top[j], low[j], p, hex, PLAIN);
    });
  }
  const deck = ring(2.2, 1);
  deck.forEach((p, i) => k.triangles([0, 2.2, 0, ...p, ...deck[(i + 1) % deck.length]], 0xb98a55));
  k.beam([long * 0.48, 2.3, 0], [long * 0.68, 4, 0], 0.18, 0x8a6442, PLAIN);
  for (let i = 0; i < masts; i++) {
    const x = long * (masts === 1 ? 0 : 0.3 - (i * 0.62) / (masts - 1));
    const tall = high * (i === 1 || masts < 3 ? 1 : 0.88);
    k.cylinder(0.16, tall, x, 2, 0, 0x8a6442, PLAIN, { sides: 6 });
    if (sails === "gaff") {
      const at = [[x - 0.3, 3.4, 0], [x - long * 0.27, 3.6, 0.3], [x - long * 0.2, tall * 0.85, 0.3], [x - 0.3, tall * 0.7, 0]];
      k.quad(...at, 0xf3ead6, PLAIN).quad(...at.slice().reverse(), 0xf3ead6, PLAIN);
    } else {
      for (const t of [0.45, 0.68, 0.88]) {
        const half = long * 0.13 * (1.35 - t);
        k.beam([x, 2 + tall * t, -half], [x, 2 + tall * t, half], 0.13, 0x8a6442, PLAIN);
        k.beam([x, 2 + tall * t, -half], [x - 0.4, 2 + tall * t, half], 0.1, 0xf3ead6, PLAIN);
      }
    }
    k.beam([x, 2 + tall * 0.95, 0], [x - long * 0.14, 2.3, long * 0.09], 0.05, 0x33302c, PLAIN);
    k.beam([x, 2 + tall * 0.95, 0], [x - long * 0.14, 2.3, -long * 0.09], 0.05, 0x33302c, PLAIN);
  }
  k.beam([long * 0.68, 4, 0], [long * 0.3, high * 0.95, 0], 0.05, 0x33302c, PLAIN);
  return k;
}

// A long bridge running from left to right
function bridge(kind, { long = 240, deck = 9, pylons = [-40, 40], high = 30, hex = 0xdfe3e6 } = {}) {
  const k = new Kit();
  k.box(long, 0.9, 4, 0, deck, 0, hex);
  for (let x = -long / 2 + 8; x < long / 2; x += 16) {
    if (kind !== "arch" && x > pylons[0] - 2 && x < pylons.at(-1) + 2) continue;
    k.box(1.4, deck + 1, 3, x, -1, 0, hex);
  }
  if (kind === "suspension" || kind === "stays") {
    for (const x of pylons) for (const z of [-2.3, 2.3]) k.box(1.3, high + 1, 0.9, x, -1, z, hex);
    for (const x of pylons) k.box(1.2, 1, 5, x, high - 3, 0, hex);
  }
  if (kind === "stays") {
    for (const x of pylons) {
      for (let i = 1; i < 9; i++) {
        for (const s of [1, -1]) k.beam([x, high - i, 0], [x + s * (43 - i * 4.6), deck + 0.9, 0], 0.16, hex, PLAIN);
      }
    }
  }
  if (kind === "suspension") {
    const cable = (x) => {
      const span = (pylons[1] - pylons[0]) / 2;
      const out = Math.abs(x);
      return out < span ? deck + 2 + (high - deck - 2) * (out / span) ** 2 : Math.max(deck + 1, high - (out - span) * 0.55);
    };
    for (const z of [-2, 2]) {
      for (let x = -80; x < 80; x += 4) {
        k.beam([x, cable(x), z], [x + 4, cable(x + 4), z], 0.28, hex, PLAIN);
        k.beam([x, deck, z], [x, cable(x), z], 0.1, hex, PLAIN);
      }
    }
  }
  if (kind === "truss") {
    for (let x = -long / 2; x < long / 2; x += 8) {
      const up = (at) => deck + 3.5 + 3.5 * Math.cos((at * Math.PI) / 40);
      for (const z of [-2, 2]) {
        k.beam([x, up(x), z], [x + 8, up(x + 8), z], 0.4, hex, PLAIN);
        k.beam([x, deck, z], [x, up(x), z], 0.25, hex, PLAIN);
        k.beam([x, deck, z], [x + 8, up(x + 8), z], 0.25, hex, PLAIN);
      }
    }
  }
  if (kind === "arch") {
    for (const z of [-1.8, 1.8]) {
      for (let x = -40; x < 40; x += 5) {
        const up = (at) => 5 + 21 * (1 - (at / 40) ** 2);
        k.beam([x, up(x), z], [x + 5, up(x + 5), z], 0.8, hex, PLAIN);
        k.beam([x, deck, z], [x, up(x), z], 0.2, hex, PLAIN);
      }
    }
  }
  return k;
}

function figure(k, hex, { x = 0, y = 0, z = 0, size = 1, arm = false } = {}) {
  const s = size;
  k.box(0.5 * s, 0.9 * s, 0.36 * s, x, y, z, hex, PLAIN).box(0.55 * s, 0.75 * s, 0.34 * s, x, y + 0.85 * s, z, hex, PLAIN);
  k.blob(0.19 * s, 0.22 * s, 0.19 * s, x, y + 1.82 * s, z, hex, PLAIN);
  k.box(0.14 * s, 0.7 * s, 0.16 * s, x - 0.34 * s, y + 0.88 * s, z, hex, PLAIN);
  if (arm) k.beam([x + 0.3 * s, y + 1.5 * s, z], [x + 0.62 * s, y + 2.3 * s, z], 0.14 * s, hex, PLAIN);
  else k.box(0.14 * s, 0.7 * s, 0.16 * s, x + 0.34 * s, y + 0.88 * s, z, hex, PLAIN);
}

function statue({ hex = 0x4f7a68, ...options } = {}) {
  const k = new Kit().box(2.2, 0.4, 2.2, 0, 0, 0, 0x8d8a84).box(1.4, 1.6, 1.4, 0, 0.4, 0, 0x9d9a94);
  figure(k, hex, { y: 2, size: 1.35, ...options });
  return k;
}

function lighthouse(h, bands) {
  const k = new Kit();
  bands.forEach((hex, i) => {
    const step = h / bands.length;
    k.cylinder(2.3 - (i * 0.9) / bands.length, step, 0, i * step, 0, hex, PLAIN, { top: 0.93, sides: 14 });
  });
  k.cylinder(1.9, 0.3, 0, h, 0, SLATE).cylinder(1, 1.6, 0, h + 0.3, 0, 0xffe9b0, { glow: 2.2, snow: 0 }).cone(1.4, 1.2, 0, h + 1.9, 0, SLATE);
  return k;
}

function turbine(h, hex = 0xf2f4f5) {
  const k = new Kit().cylinder(h * 0.026, h, 0, 0, 0, hex, PLAIN, { top: 0.55 }).box(1, 1, 2.2, 0, h - 0.5, 0, hex, PLAIN);
  for (let i = 0; i < 3; i++) {
    const angle = 0.5 + (i * Math.PI * 2) / 3;
    k.beam([0, h, 1.3], [Math.cos(angle) * h * 0.55, h + Math.sin(angle) * h * 0.55, 1.3], 0.35, hex, PLAIN);
  }
  return k;
}

function beachHuts(colours, count) {
  const k = new Kit();
  for (let i = 0; i < count; i++) {
    const [x, hex] = [(i - (count - 1) / 2) * 3, colours[i % colours.length]];
    k.box(2.1, 2, 2.4, x, 0, 0, hex).roof(2.1, 0.9, 2.4, x, 2, 0, colours.length > 1 ? SLATE : 0xe4e4e0, hex);
    k.box(0.8, 1.6, 0.08, x, 0, 1.22, colours.length > 1 ? WHITE : 0x7fa3b5, PLAIN);
  }
  return k;
}

function hill(k, x, z, r, h, hex) {
  return k.blob(r, h, r * 0.8, x, 0, z, hex);
}

// ── Landmarks ───────────────────────────────────────────────────────────────

const RAINBOW = [0xd2232f, 0xe8622a, 0xf2a71e, 0xf3dc3a, 0x6db644, 0x2f9e8f, 0x2f7fc4, 0x4650a8, 0x7a3f98, 0xb8327a];

const build = {
  aros() {
    const k = new Kit().box(17, 12, 14, 0, 0, 0, 0xa9563f).box(2.2, 12.05, 14.1, 0, 0, 0, 0xdfe8ec, { glow: 0.4, snow: 0.4 });
    const sides = 40;
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((n) => (n / sides) * Math.PI * 2);
      const hex = RAINBOW[Math.floor((i / sides) * RAINBOW.length)];
      const at = (angle, r, y) => [Math.cos(angle) * r, y, -Math.sin(angle) * r];
      const fx = { glow: 0.12, snow: 0 };
      k.quad(at(a, 8.2, 14), at(b, 8.2, 14), at(b, 8.2, 16.2), at(a, 8.2, 16.2), hex, fx);
      k.quad(at(b, 6.8, 14), at(a, 6.8, 14), at(a, 6.8, 16.2), at(b, 6.8, 16.2), hex, fx);
      k.quad(at(a, 8.2, 16.2), at(b, 8.2, 16.2), at(b, 6.8, 16.2), at(a, 6.8, 16.2), WHITE);
      k.quad(at(a, 6.8, 14), at(b, 6.8, 14), at(b, 8.2, 14), at(a, 8.2, 14), WHITE, PLAIN);
      if (i % 5 === 0) k.beam(at(a, 6, 12), at(a, 7.4, 14), 0.2, WHITE, PLAIN);
    }
    return k;
  },
  mermaid() {
    const k = new Kit().blob(2, 1.3, 1.7, 0, 0.2, 0, 0x7b7a78).blob(1.3, 1.2, 1.2, 0.3, 1.1, 0, 0x85837f);
    const bronze = 0x3f6b5a;
    k.blob(0.75, 0.42, 0.5, 0.1, 2.4, 0, bronze, PLAIN).blob(0.4, 0.75, 0.34, -0.25, 3.1, 0, bronze, PLAIN);
    k.blob(0.27, 0.31, 0.27, -0.25, 4.05, 0.05, bronze, PLAIN).blob(0.3, 0.26, 0.28, -0.36, 4.12, 0, 0x33564a, PLAIN);
    k.beam([-0.6, 3.5, 0], [-0.75, 2.4, 0], 0.17, bronze, PLAIN).beam([0.05, 3.5, 0.1], [0.5, 2.7, 0.2], 0.17, bronze, PLAIN);
    k.beam([0.5, 2.4, 0.1], [1.4, 1.5, 0.35], 0.42, bronze, PLAIN).beam([1.4, 1.5, 0.35], [1.7, 0.7, 0.4], 0.28, bronze, PLAIN);
    return k.triangles([1.6, 0.9, 0.4, 2.3, 0.3, 0.8, 1.6, 0.2, 0.2, 1.6, 0.9, 0.4, 1.6, 0.2, 0.2, 2.3, 0.3, 0.8], bronze, PLAIN);
  },
  andersen() {
    // The little yellow corner house
    const k = new Kit();
    k.box(9, 3, 6, 0, 0, 0, 0xe9b83c).roof(9, 3, 6, 0, 3, 0, TILE, 0xe9b83c, { across: true }).box(9.1, 0.4, 6.1, 0, 0, 0, SLATE, PLAIN);
    for (const x of [-3.3, -1.4, 1.4, 3.3]) k.box(1.1, 1.35, 0.1, x, 1, 3, WHITE, PLAIN).box(0.9, 1.15, 0.12, x, 1.1, 3.02, GLASS, LIT);
    k.box(1, 2.1, 0.12, 0, 0, 3.02, 0x2f5a35, PLAIN).box(0.7, 1.6, 0.7, 2.4, 5, 0, 0x9c4a35);
    // and the man himself, in his top hat
    figure(k, 0x4f7a68, { x: 6.4, z: 3, y: 0.6, size: 1.2 });
    return k.box(1.4, 0.6, 1.4, 6.4, 0, 3, 0x9d9a94).cylinder(0.3, 0.1, 6.4, 2.95, 3, 0x4f7a68, PLAIN).cylinder(0.2, 0.55, 6.4, 3, 3, 0x4f7a68, PLAIN);
  },
  latticeTower() {
    const k = new Kit();
    const leg = (i, t) => {
      const [angle, r] = [(i * Math.PI * 2) / 3 + 0.5, 4.6 - 3.4 * t];
      return [Math.cos(angle) * r, t * 20, Math.sin(angle) * r];
    };
    for (let i = 0; i < 3; i++) {
      for (let s = 0; s < 6; s++) {
        const [a, b] = [s / 6, (s + 1) / 6];
        k.beam(leg(i, a), leg(i, b), 0.4, 0xb9c2c6, PLAIN);
        k.beam(leg(i, a), leg(i + 1, b), 0.16, 0xb9c2c6, PLAIN).beam(leg(i + 1, a), leg(i, b), 0.16, 0xb9c2c6, PLAIN);
      }
    }
    return k.box(5.4, 2.6, 5.4, 0, 20, 0, 0xdfe3e6).box(5.5, 1, 5.5, 0, 20.9, 0, GLASS, LIT).cylinder(0.12, 5, 0, 22.6, 0, 0xc8202f, PLAIN);
  },
  menBySea() {
    // Four white giants, sitting bolt upright, looking out to sea
    const k = new Kit();
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 4.6;
      k.box(2.6, 3.9, 1.7, x, 2.2, 0.8, 0xfafafa, { snow: 0.3 }).blob(0.85, 1.15, 0.95, x, 7.3, 0.7, 0xfafafa, PLAIN).box(0.8, 0.6, 0.8, x, 6, 0.8, 0xfafafa, PLAIN);
      for (const s of [1, -1]) {
        k.box(1, 1, 4, x + s * 0.72, 2, -1.2, 0xfafafa, PLAIN).box(0.95, 2.6, 0.95, x + s * 0.72, 0, -2.7, 0xfafafa, PLAIN);
        k.box(0.6, 3, 0.7, x + s * 1.5, 2.9, 0.6, 0xfafafa, PLAIN).box(0.6, 0.55, 2.4, x + s * 1.3, 2.9, -0.7, 0xfafafa, PLAIN);
      }
      k.box(2.8, 2, 2, x, 0, 0.9, 0xf0f0ee, PLAIN);
    }
    return k;
  },
  ribe: () => church({ wall: 0xa8604a, roof: SLATE, long: 18, w: 8, h: 7, towers: [[-6, -3, 5.4, 17, 0], [5.4, -3, 4, 11.5, 6]] }),
  skagen: () => lighthouse(20, [0x9a9992, 0xa3a29b, 0x9a9992, 0xa3a29b]),
  frigate: () => ship({ long: 20, high: 14 }),
  schooner: () => ship({ long: 16, masts: 2, hull: 0x24406b, sails: "gaff", high: 11 }),
  longship: () => ship({ long: 11, masts: 1, hull: 0x8a5a34, stripe: 0xc8a24a, high: 7 }),
  huts: () => beachHuts([0xc8202f, 0xe9b44c, 0x2f6b57, 0x24558b, 0xe57b4f, 0x7fa3b5], 7),
  whiteHuts() {
    const k = beachHuts([0xfafaf7], 7);
    return k.append(beachHuts([0xfafaf7], 7).shift(1.2, 0, -5));
  },
  kronborg: () =>
    castle({ w: 19, h: 6, wall: STONE, roof: COPPER, towers: [[-1, 1, 4.2, 9, 8], [1, 1, 3.6, 8, 5], [1, -1, 4.4, 12, 5], [-1, -1, 3.4, 8, 5]] }),
  koldinghus: () =>
    castle({ w: 17, h: 8, wall: 0x9c5a44, roof: TILE, towers: [[-1, -1, 6, 17, 0]] }).box(6.6, 0.8, 6.6, -5.5, 17, -5.5, STONE),
  nyborg() {
    const k = new Kit();
    hallHouse(k, 16, 7, 6, 0, 0, BRICK, TILE, 3.6);
    tower(k, 4, 9, -3, 3.4, BRICK);
    return k;
  },
  sonderborg: () => castle({ w: 18, h: 9.5, wall: 0xb0533d, roof: TILE, towers: [] }),
  schackenborg() {
    const k = new Kit();
    hallHouse(k, 16, 5.5, 6, 0, 0, WHITE, TILE, 3.4);
    for (const s of [1, -1]) hallHouse(k, 5, 3, 5, s * 11, 5, WHITE, TILE, 2.4);
    return k.box(3, 3.4, 0.5, 0, 4.4, 3, WHITE).box(1.3, 2.4, 0.2, 0, 0, 3.1, 0x2f5a35, PLAIN);
  },
  waterTower() {
    // With one of Wegner's chairs beside it, sized to match the tower
    const k = new Kit().cylinder(3, 14, 0, 0, 0, BRICK, {}, { top: 0.85 }).cylinder(3.5, 5, 0, 14, 0, WHITE, {}, { sides: 16 });
    k.cone(3.8, 3, 0, 19, 0, SLATE, {}, 16);
    for (let i = 0; i < 5; i++) k.box(0.7, 1.4, 0.2, 0, 1.5 + i * 2.4, 2.95 - i * 0.07, GLASS, LIT);
    const wood = 0xc58f55;
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) k.box(0.22, z > 0 ? 2.2 : 3.4, 0.22, 6 + x, 0, z, wood, PLAIN);
    k.box(2.2, 0.25, 2.2, 6, 1.7, 0, 0xe4d3ae);
    for (let i = 0; i < 9; i++) {
      const at = (n) => [6 + Math.cos((n * Math.PI) / 9) * 1.35, 3.4 - Math.sin((n * Math.PI) / 9) * -0.1, 0.4 - Math.sin((n * Math.PI) / 9) * 1.6];
      k.beam(at(i), at(i + 1), 0.24, wood, PLAIN);
    }
    return k.beam([6, 1.9, -1], [6, 3.4, -1.2], 0.5, wood, PLAIN);
  },
  surfers() {
    const k = new Kit();
    for (let i = 0; i < 7; i++) {
      const [x, hex] = [(i - 3) * 1.5, RAINBOW[(i * 3) % 10]];
      k.blob(0.42, 1.6, 0.09, x, 1.5, 0, hex, PLAIN).blob(0.1, 1.4, 0.1, x, 1.5, 0.02, WHITE, PLAIN);
    }
    k.box(4, 2.4, 3, 9, 0, -1, 0x2f7fc4).roof(4, 1.2, 3, 9, 2.4, -1, SLATE, 0x2f7fc4, { across: true });
    return k;
  },
  roundChurch() {
    const k = new Kit().cylinder(5, 7, 0, 0, 0, WHITE, {}, { top: 0.95, sides: 20 }).cone(5.4, 6.5, 0, 7, 0, 0x2f3338, { snow: 0.6 }, 20);
    k.cylinder(3, 4, 0, 0, -6.4, WHITE, {}, { sides: 14 }).cone(3.3, 3, 0, 4, -6.4, 0x2f3338, { snow: 0.6 }, 14);
    for (const x of [-2.5, 2.5]) k.box(0.8, 1.6, 0.3, x, 3.2, 4.2, GLASS, LIT);
    k.box(1.5, 2.6, 0.4, 0, 0, 4.9, 0x3a2a22, PLAIN).box(3.4, 6, 3.4, 10, 0, 1, WHITE).roof(3.4, 1.8, 3.4, 10, 6, 1, 0x2f3338, WHITE);
    return k;
  },
  smokehouse() {
    const k = new Kit().box(13, 2.8, 5, 0, 0, 0, WHITE).roof(13, 2.4, 5, 0, 2.8, 0, TILE, WHITE, { across: true });
    for (const x of [-4, 0, 4]) {
      k.cylinder(1.35, 9, x, 0, -1, 0xfaf8f2, {}, { top: 0.55, sides: 4 }).box(1.7, 0.5, 1.7, x, 9, -1, SLATE);
    }
    windows(k, 12, 0.9, 2.5);
    return k;
  },
  threeChurches() {
    const k = new Kit();
    church({ wall: WHITE, towers: [[0, -1.6, 3.4, 8.5, 3, TILE]], long: 10, w: 4.6, h: 3.6, x: 0 }, k);
    church({ wall: 0xb8654c, towers: [], long: 9, w: 4.4, h: 3.4, x: -7.4 }, k);
    church({ wall: 0xd8c9b0, towers: [[0, -1.4, 2.8, 6, 2.4, TILE]], long: 8.5, w: 4.2, h: 3.2, x: 7.2 }, k);
    return k;
  },
  paddleSteamer() {
    const k = new Kit();
    k.box(15, 1.6, 3.4, 0, -0.6, 0, WHITE, PLAIN).box(15.1, 0.25, 3.5, 0, 0.6, 0, 0xc8202f, PLAIN).box(9, 1.8, 2.6, -0.5, 1, 0, WHITE);
    k.triangles([7.5, 1, -1.7, 7.5, 1, 1.7, 10, 1.1, 0, 7.5, -0.6, 1.7, 10, 1.1, 0, 7.5, 1, 1.7, 7.5, -0.6, -1.7, 7.5, 1, -1.7, 10, 1.1, 0], WHITE, PLAIN);
    for (const z of [-1.32, 1.32]) windows(k, 9, 1.5, z, { step: 1.2, size: [0.7, 0.7], x: -0.5 });
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        k.beam([1, 0.6, s * 2.2], [1 + Math.cos(angle) * 1.7, 0.6 + Math.sin(angle) * 1.7, s * 2.2], 0.3, 0xc8202f, PLAIN);
      }
      k.box(4, 0.4, 1.2, 1, 2.3, s * 2.2, WHITE);
    }
    return k.cylinder(0.5, 4.6, 1, 2.8, 0, 0x22252b, PLAIN).cylinder(0.53, 0.6, 1, 6, 0, 0xe0a83a, PLAIN).box(8.5, 0.15, 3.2, -0.5, 2.9, 0, 0xe8dfca);
  },
  seals() {
    const k = new Kit();
    for (const [x, z, r] of [[0, 0, 2.6], [4, 1, 2], [-4, 0.6, 2.2], [1.6, 2.4, 1.6]]) k.blob(r, 0.9, r * 0.7, x, 0, z, 0x7b7a78);
    for (const [x, z, y, s] of [[0, 0, 0.9, 1], [4, 1, 0.9, -1], [-4, 0.6, 0.9, 1], [1.6, 2.4, 0.8, -1]]) {
      const hex = [0x6d6a66, 0x8d877f, 0x5a5753][Math.abs(x | 0) % 3];
      k.blob(1.5, 0.48, 0.55, x, y + 0.25, z, hex, PLAIN).blob(0.5, 0.65, 0.45, x + s * 1.15, y + 0.7, z, hex, PLAIN);
      k.blob(0.36, 0.33, 0.34, x + s * 1.4, y + 1.25, z, hex, PLAIN).blob(0.1, 0.1, 0.14, x + s * 1.75, y + 1.22, z, 0x1c1c1e, PLAIN);
      k.beam([x - s * 1.4, y + 0.3, z], [x - s * 2, y + 0.75, z], 0.28, hex, PLAIN);
    }
    return k;
  },
  salmon() {
    // Leaping
    const k = new Kit();
    const at = (t) => [(t - 0.5) * 4.6, Math.sin(t * Math.PI) * 2.2 + 0.4, 0];
    for (let i = 0; i <= 10; i++) {
      const [t, [x, y]] = [i / 10, at(i / 10)];
      const r = 0.2 + Math.sin(Math.PI * (0.12 + t * 0.8)) * 0.55;
      k.blob(0.42, r, r * 0.55, x, y, 0, 0xb7c0c6, PLAIN).blob(0.4, r * 0.6, r * 0.5, x, y + r * 0.5, 0, 0x5f7480, PLAIN);
      k.blob(0.3, r * 0.3, r * 0.58, x, y - r * 0.2, 0, 0xe58a78, PLAIN);
    }
    const [x, y] = at(0);
    for (const s of [1, -1]) k.beam([x, y, 0], [x - 0.6, y + s * 0.6 - 0.2, 0], 0.25, 0x5f7480, PLAIN);
    for (const s of [-2.6, 2.6]) for (let i = 0; i < 7; i++) k.blob(0.18, 0.24, 0.18, s + Math.cos(i) * 0.7, 0.2 + (i % 3) * 0.3, Math.sin(i * 2) * 0.7, WHITE, PLAIN);
    return k;
  },
  turbines() {
    const k = new Kit();
    for (const [x, z, h] of [[-90, 6, 30], [-58, -22, 34], [-20, -8, 32], [22, -26, 34], [62, -6, 32], [96, -20, 30]]) k.append(turbine(h).shift(x, 0, z));
    return k;
  },
  himmelbjerget() {
    const k = new Kit();
    hill(k, 0, 0, 58, 17, 0x5d8a42);
    hill(k, -58, -8, 44, 10, 0x4f7a3a);
    hill(k, 62, -10, 48, 11, 0x4f7a3a);
    for (let i = 0; i < 90; i++) {
      const [angle, r] = [i * 2.4, 16 + (i % 9) * 4];
      const [x, z] = [Math.cos(angle) * r, Math.sin(angle) * r * 0.75];
      k.blob(2.2, 2.6, 2.2, x, 17 * Math.sqrt(Math.max(0, 1 - (x / 58) ** 2 - (z / 46) ** 2)) + 1.2, z, [0x436b35, 0x4f7a3a, 0x3c6231][i % 3]);
    }
    tower(k, 4.4, 13, 0, 0, BRICK, { y: 16.5 });
    return k.box(4.9, 1, 4.9, 0, 29.5, 0, BRICK).box(1.6, 3, 1.6, 0, 30, 0, BRICK).cone(1.3, 1.6, 0, 33, 0, SLATE);
  },
  bellTower() {
    const k = new Kit();
    tower(k, 6, 15, 0, 0, 0xe3a83a);
    k.box(6.4, 0.5, 6.4, 0, 15, 0, WHITE).roof(6, 3, 6, 0, 15.5, 0, TILE, 0xe3a83a).box(2.4, 2.4, 0.15, 0, 9, 3.02, 0x22384f, PLAIN);
    return k.cone(1, 5, 0, 18, 0, SLATE, {}, 8);
  },
  amanda: () => statue({ hex: 0x9a958e }),
  willemoes: () => statue({ arm: true }),
  soldier: () => statue({ arm: true, size: 1.7 }),
  canalHouse() {
    const k = new Kit();
    hallHouse(k, 13, 3.4, 6, 0, 0, 0xe9b83c, TILE, 3.2);
    return k.box(3.4, 5, 0.6, 0, 0, 3, 0xe9b83c).cylinder(0.12, 9, 9, 0, 2, WHITE, PLAIN).beam([7, 6.5, 2], [11, 6.5, 2], 0.12, WHITE, PLAIN);
  },
  roskilde: () =>
    church({ wall: 0xa8503c, roof: COPPER, long: 20, w: 9, h: 9, towers: [[-3.6, 0.2, 4, 14, 12, 0x55685f], [3.6, 0.2, 4, 14, 12, 0x55685f]] }),
  viborg: () => church({ wall: 0xb9ad9c, roof: SLATE, long: 17, w: 9, h: 7.5, towers: [[-4, 0, 4.4, 13.5, 5, SLATE], [4, 0, 4.4, 13.5, 5, SLATE]] }),
  wave() {
    // Five white waves in a row, full of flats
    const k = new Kit();
    for (let i = 0; i < 5; i++) {
      const x0 = (i - 2.5) * 4.2;
      for (let s = 0; s < 8; s++) {
        const height = (n) => 3 + 9.5 * Math.sin((Math.PI * n) / 8) ** 0.8;
        const [x, w, h] = [x0 + (s + 0.5) * 0.525, 0.53, (height(s) + height(s + 1)) / 2];
        k.box(w, h, 7, x, 0, 0, WHITE);
        for (let y = 0.7; y < h - 1; y += 1.6) k.box(w * 0.92, 1, 7.1, x, y, 0, GLASS, (i + s + Math.round(y)) % 3 ? LIT : PLAIN);
      }
    }
    return k;
  },
  prison() {
    const k = new Kit();
    hallHouse(k, 20, 7.5, 5, 0, -5, 0xb5573f, SLATE, 2.6);
    k.box(6, 10, 6.4, 0, 0, -5, 0xb5573f).roof(6, 3, 6.4, 0, 10, -5, SLATE, 0xb5573f);
    k.box(22, 3.2, 0.5, 0, 0, 4, 0xc77a5f).box(4, 4.4, 2, 0, 0, 4, 0xc77a5f).box(2, 3, 2.1, 0, 0, 4.05, 0x2b2f38, PLAIN);
    for (const x of [-11, 11]) k.box(0.5, 3.2, 16, x, 0, -4, 0xc77a5f);
    windows(k, 5.6, 6.4, -1.8, { step: 1.6 });
    return k;
  },
  steamTrain() {
    const k = new Kit().box(27, 0.25, 2.6, 0, 0, 0, 0x8d877c);
    for (const z of [-0.7, 0.7]) k.box(27, 0.15, 0.12, 0, 0.25, z, 0x5d5a57, PLAIN);
    k.box(6, 0.5, 2, 8, 0.9, 0, 0xc8202f, PLAIN).box(1.9, 2.8, 2.1, 5.8, 1.3, 0, 0x22252b).box(2.4, 0.2, 2.4, 5.8, 4.1, 0, 0x22252b);
    for (let i = 0; i < 9; i++) k.blob(0.5, 0.85, 0.85, 7 + i * 0.45, 2.3, 0, 0x22252b, PLAIN);
    k.cylinder(0.28, 1.5, 10.2, 2.9, 0, 0x22252b, PLAIN, { top: 1.5 }).blob(0.35, 0.4, 0.35, 8.6, 3.2, 0, 0xe0a83a, PLAIN);
    k.blob(0.2, 0.2, 0.2, 11.1, 2.6, 0, 0xfff3c8, { glow: 2, snow: 0 });
    for (const x of [6.2, 7.6, 9, 10.3]) for (const z of [-0.95, 0.95]) k.box(0.95, 0.95, 0.15, x, 0.4, z, 0xc8202f, PLAIN);
    for (const x of [0.5, -7.5]) {
      k.box(7, 2.3, 2.2, x, 1.1, 0, 0x7a3b22, PLAIN).box(7.3, 0.25, 2.5, x, 3.4, 0, 0xd8d4c8);
      for (const z of [-1.1, 1.1]) windows(k, 7, 2.1, z, { step: 1.1, size: [0.75, 0.9], x });
      for (const wx of [-2.4, 2.4]) for (const z of [-0.9, 0.9]) k.box(0.9, 0.8, 0.15, x + wx, 0.4, z, 0x22252b, PLAIN);
    }
    for (let i = 0; i < 6; i++) k.blob(0.5 + i * 0.22, 0.45 + i * 0.18, 0.5 + i * 0.2, 9.8 - i * 1.3, 5.2 + i * 0.8, 0, 0xe6e8ec, PLAIN);
    return k;
  },
  millGate() {
    // Red brick with bands of white chalk, and an arch to drive through
    const k = new Kit();
    for (let i = 0; i < 12; i++) {
      const [hex, y] = [i % 2 ? 0xf1ece0 : BRICK, i * 1.05];
      if (i < 4) for (const x of [-2.6, 2.6]) k.box(2.8, 1.05, 6, x, y, 0, hex);
      else k.box(8, 1.05, 6, 0, y, 0, hex);
    }
    for (const s of [1, -1]) for (const x of [-2, 0, 2]) k.box(0.7, 1.7, 0.12, x, 8, s * 3, GLASS, LIT);
    return k.roof(8, 5, 6, 0, 12.6, 0, TILE, BRICK);
  },
  bricks() {
    const k = new Kit();
    const brick = (x, y, z, w, d, hex) => {
      k.box(w * 1.6 - 0.05, 1.9, d * 1.6 - 0.05, x, y, z, hex, { snow: 0.5 });
      for (let i = 0; i < w; i++) {
        for (let j = 0; j < d; j++) k.cylinder(0.48, 0.36, x + (i - (w - 1) / 2) * 1.6, y + 1.9, z + (j - (d - 1) / 2) * 1.6, hex, { snow: 0.5 }, { sides: 14 });
      }
    };
    brick(-3.2, 0, 0, 4, 2, 0xd2232f);
    brick(3.2, 0, 0, 4, 2, 0x1f5fae);
    brick(0, 1.9, 0, 4, 2, 0xf3c81e);
    brick(-1.6, 3.8, 0, 2, 2, 0x2f9e4f);
    brick(1.8, 3.8, 0, 2, 2, 0xfafafa);
    brick(0, 5.7, 0, 4, 2, 0xd2232f);
    brick(8.6, 0, 3.2, 2, 2, 0xe8622a);
    brick(-8.8, 0, 2.6, 2, 2, 0xf3c81e);
    return k;
  },
  jelling() {
    const k = new Kit();
    church({ wall: WHITE, roof: SLATE, long: 10, w: 5, h: 3.6, towers: [[0, -0.6, 3.6, 7.4, 3, SLATE]] }, k);
    for (const x of [-15, 15]) hill(k, x, -4, 10, 7.5, 0x6d9448);
    k.blob(1.3, 1.9, 0.9, -4.6, 0.9, 3.4, 0x85837f, PLAIN).blob(0.8, 1.2, 0.6, 4.6, 0.6, 3.4, 0x7b7a78, PLAIN);
    for (const [x, y] of [[-5, 0.8], [-4.4, 1.5], [-4.9, 2]]) k.box(0.9, 0.14, 0.1, x + 0.3, y, 4.24, 0xb8432f, PLAIN);
    return k;
  },
  palms() {
    const k = new Kit();
    for (let i = 0; i < 9; i++) {
      const [x, z, h] = [(i - 4) * 2.6, (i % 3) * 2 - 2, 4.6 + (i % 4) * 0.7];
      k.beam([x, 0, z], [x + 0.4, h, z], 0.3, 0x8a6a48, PLAIN);
      for (let f = 0; f < 8; f++) {
        const [c, s] = [Math.cos(f * 0.785), Math.sin(f * 0.785)];
        const [root, mid, tip] = [[x + 0.4, h, z], [x + 0.4 + c * 1.1, h + 0.35, z + s * 1.1], [x + 0.4 + c * 2, h - 0.7, z + s * 2]];
        k.beam(root, mid, 0.26, 0x4f8a3a, PLAIN).beam(mid, tip, 0.2, 0x5d9a42, PLAIN);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 5;
      k.cylinder(0.05, 2.2, x, 0, 4, WHITE, PLAIN).cone(1.3, 0.6, x, 2.1, 4, RAINBOW[i * 3], { snow: 0.6 }, 8).box(0.8, 0.2, 1.9, x + 1.3, 0.2, 4.2, 0xf1ece0, PLAIN);
    }
    return k;
  },
  rainforest() {
    const k = new Kit();
    for (const [x, z, r] of [[-7, 0, 6], [2.4, 1, 5], [8.6, -1, 4]]) {
      k.blob(r, r * 0.95, r, x, 0, z, 0x9fc4c8, { glow: 0.35, snow: 0.5 });
      for (let i = 0; i < 12; i++) {
        const point = (a, t) => [x + Math.cos(a) * Math.cos(t) * r * 0.98, Math.sin(t) * r * 0.94, z + Math.sin(a) * Math.cos(t) * r * 0.98];
        for (let t = 0; t < 1.5; t += 0.3) k.beam(point(i * 0.524, t), point((i + 1) * 0.524, t + 0.3), 0.12, WHITE, PLAIN);
      }
    }
    return k;
  },
  elia() {
    const k = new Kit().blob(11, 4.2, 11, 0, 0, 0, 0x1f2226).cylinder(4.4, 0.5, 0, 3.9, 0, 0x2b2f34);
    for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) k.cylinder(0.65, 9, x, 4, z, 0x24272c, PLAIN).cylinder(0.12, 1.4, x, 13, z, 0xc8202f, PLAIN);
    for (let i = 0; i < 9; i++) k.box(3.4, 0.45, 1.2, 0, i * 0.45, 11.4 - i * 0.9, 0x3a3e44);
    k.cone(0.75, 4.2, 0, 4.4, 0, 0xf28a1e, { glow: 1.6, snow: 0 }, 7).cone(0.42, 2.6, 0.1, 4.4, 0.45, 0xffd34e, { glow: 2, snow: 0 }, 6);
    return k;
  },
  windmill() {
    const k = new Kit().cylinder(3, 2.6, 0, 0, 0, WHITE, {}, { top: 0.95, sides: 8 }).cylinder(2.7, 7, 0, 2.6, 0, 0x6b5a48, {}, { top: 0.62, sides: 8 });
    k.blob(1.9, 1.5, 1.9, 0, 9.7, 0, SLATE).cylinder(3.9, 0.2, 0, 2.6, 0, 0x8a6442, {}, { sides: 8 });
    for (let i = 0; i < 4; i++) {
      const [c, s] = [Math.cos(i * 1.5708 + 0.55), Math.sin(i * 1.5708 + 0.55)];
      k.beam([0, 9.8, 2.3], [c * 5.4, 9.8 + s * 5.4, 2.3], 0.16, WHITE, PLAIN);
      for (let t = 1; t < 5.4; t += 0.8) k.beam([c * t, 9.8 + s * t, 2.3], [c * t - s, 9.8 + s * t + c, 2.3], 0.1, WHITE, PLAIN);
    }
    return k;
  },
  plainWaterTower() {
    const k = new Kit();
    for (let i = 0; i < 6; i++) k.beam([Math.cos(i) * 3, 0, Math.sin(i) * 3], [Math.cos(i) * 2.4, 13, Math.sin(i) * 2.4], 0.5, 0xd8d4c8, PLAIN);
    return k.cylinder(0.8, 13, 0, 0, 0, 0xd8d4c8, PLAIN).cylinder(3, 1.6, 0, 12, 0, 0xd8d4c8, {}, { top: 1.4 }).cylinder(4.2, 4, 0, 13.6, 0, 0xe8e4d8).cone(4.4, 1.6, 0, 17.6, 0, COPPER);
  },
  manor() {
    const k = new Kit();
    hallHouse(k, 15, 6, 6.5, 0, 0, 0xe9c46c, SLATE, 3.4);
    tower(k, 3.4, 9, -7.5, 2, 0xe9c46c, { spire: 4, roof: COPPER });
    return k;
  },
};

// ── Towns ───────────────────────────────────────────────────────────────────

const YELLOW = [0xe9b83c, 0xe3a83a, 0xf0c95a];
const RED_ROOFS = [0xb5472f, 0xc2573a];
const VILLAGE = { floors: 2 };
const SEASIDE = { floors: 2, walls: YELLOW, roofs: RED_ROOFS };
const OLD = { floors: 2, timber: 0.75 };

const town = (setting, landmark, at, title, text, more = {}) => ({ setting, landmark, at, title, text, ...more });

export const TOWNS = {
  Aarhus: town("coast", "aros", "right", "ARoS", "the art museum with a rainbow you can walk round on its roof", { canal: true }),
  København: town("coast", "mermaid", "water", "the Little Mermaid", "who everybody says is smaller than they expected", { canal: true, style: { floors: 4 } }),
  Odense: town("river", "andersen", "middle", "H.C. Andersen's house", "where the storyteller was born in 1805"),
  Aalborg: town("fjord", "latticeTower", "right", "Aalborgtårnet", "the tower on three legs, with a view over the Limfjord"),
  Esbjerg: town("coast", "menBySea", "shore", "Mennesket ved Havet", "four white giants looking out to sea", { behind: true }),
  Ribe: town("river", "ribe", "right", "Ribe Cathedral", "with a big square tower you can climb, in Denmark's oldest town", { style: OLD }),
  Skagen: town("coast", "skagen", "right", "Det Grå Fyr", "the grey lighthouse, near the point where two seas meet", { style: SEASIDE, sand: true, spit: true }),
  Ebeltoft: town("coast", "frigate", "water", "Fregatten Jylland", "one of the world's longest wooden ships", { style: OLD }),
  Ærøskøbing: town("coast", "huts", "shore", "the beach huts", "a row of tiny painted houses by the water", { style: { ...OLD, timber: 0.4 }, sand: true }),
  Svendborg: town("fjord", "svendborgBridge", "wide", "Svendborgsundbroen", "the bridge over to the island of Tåsinge"),
  Helsingør: town("coast", "kronborg", "shore", "Kronborg", "the castle where Shakespeare set Hamlet"),
  Dragør: town("coast", "oresundBridge", "wide", "Øresundsbroen", "the bridge to Sweden, out on the horizon", { style: SEASIDE }),
  Tønder: town("river", "waterTower", "right", "the water tower", "full of chairs by Hans J. Wegner, who was born in town", { style: VILLAGE }),
  Thisted: town("fjord", "surfers", "shore", "surfers", "on their way to Cold Hawaii, just up the road", { sand: true }),
  Rønne: town("coast", "roundChurch", "right", "a round church", "one of four on Bornholm, with the nearest in Nylars", { style: OLD }),
  Gudhjem: town("coast", "smokehouse", "shore", "the smokehouse", "home of smoked herring with an egg yolk on top: sun over Gudhjem", { style: SEASIDE, hills: true }),
  Hjørring: town("inland", "threeChurches", "middle", "three medieval churches", "all just a stone's throw from each other"),
  Silkeborg: town("lake", "paddleSteamer", "water", "Hjejlen", "the paddle steamer that has sailed these lakes since 1861", { hills: true }),
  Middelfart: town("fjord", "littleBelt", "wide", "Lillebæltsbroen", "the old bridge from Funen to Jutland, with porpoises underneath"),
  Hundested: town("coast", "seals", "water", "the seals", "who probably gave the town its name, rather than any dogs"),
  Tarm: town("river", "salmon", "river", "wild salmon", "from Skjern Å, Denmark's biggest river, just north of town", { style: VILLAGE }),
  Lem: town("inland", "turbines", "wide", "wind turbines", "because Vestas began here in 1898, as the local blacksmith's", { style: VILLAGE }),
  Ry: town("lake", "himmelbjerget", "wide", "Himmelbjerget", "the Sky Mountain, all 147 metres of it", { style: VILLAGE }),
  Faaborg: town("coast", "bellTower", "right", "Klokketårnet", "the yellow bell tower that stayed when its church was pulled down", { style: OLD }),
  Marstal: town("coast", "schooner", "water", "the schooners", "sent all over the world by this small island town", { style: VILLAGE }),
  Møgeltønder: town("inland", "schackenborg", "middle", "Schackenborg", "the white manor house at the end of a street of old lime trees", { style: { floors: 1, walls: [0xa9452f, 0xb8553a], roofs: [0x9a8253] } }),
  Kerteminde: town("coast", "amanda", "square", "Amanda", "the girl from the old song, in solid granite", { style: OLD }),
  Løgstør: town("fjord", "canalHouse", "middle", "Frederik VII's canal", "dug by hand to get ships past the sandbanks, and opened in 1861", { canal: true, style: VILLAGE }),
  Roskilde: town("fjord", "roskilde", "right", "Roskilde Cathedral", "where Denmark's kings and queens are buried", { vikings: true }),
  Kolding: town("lake", "koldinghus", "right", "Koldinghus", "the royal castle that burned in 1808 and was put back together"),
  Vejle: town("fjord", "wave", "shore", "Bølgen", "flats shaped like waves, with real hills behind them", { hills: true }),
  Horsens: town("fjord", "prison", "middle", "Fængslet", "the old state prison, where people now go for concerts"),
  Viborg: town("lake", "viborg", "right", "Viborg Cathedral", "with its two towers, high above the lakes"),
  Nyborg: town("coast", "nyborg", "middle", "Nyborg Castle", "and the bridge over the Great Belt, out on the horizon", { wide: "greatBelt" }),
  Assens: town("coast", "willemoes", "square", "Peter Willemoes", "the naval hero, born here in 1783"),
  Mariager: town("fjord", "steamTrain", "shore", "the vintage railway", "which chugs from the fjord to Handest", { style: OLD }),
  Stege: town("coast", "millGate", "right", "Mølleporten", "one of the last medieval town gates in Denmark", { style: OLD }),
  Billund: town("inland", "bricks", "right", "giant bricks", "because a carpenter's workshop here gave the world LEGO", { style: VILLAGE }),
  Jelling: town("inland", "jelling", "middle", "the Jelling stones", "between two great mounds, the big one put up by Harald Bluetooth", { style: VILLAGE }),
  Frederikshavn: town("coast", "palms", "shore", "Palmestranden", "a beach with real palm trees, in North Jutland", { sand: true }),
  Randers: town("river", "rainforest", "middle", "Randers Regnskov", "a rainforest under domes by the river"),
  Herning: town("inland", "elia", "right", "Elia", "the black steel sculpture that now and then breathes fire"),
  Løkken: town("coast", "whiteHuts", "shore", "the white beach huts", "lining the beach in their hundreds every summer", { style: SEASIDE, sand: true, open: true }),
  Sønderborg: town("fjord", "sonderborg", "shore", "Sønderborg Castle", "four red wings, right by the water"),
  Fredericia: town("fjord", "soldier", "square", "Landsoldaten", "the brave foot soldier, in a town ringed by ramparts"),
};

const WIDE = {
  svendborgBridge: () => bridge("beam", { deck: 13, pylons: [1, -1], long: 190 }),
  oresundBridge: () => bridge("stays", { deck: 12, high: 38, long: 900 }),
  greatBelt: () => bridge("suspension", { deck: 12, high: 38, pylons: [-44, 44], long: 900 }),
  littleBelt: () => bridge("truss", { deck: 12, pylons: [1, -1], long: 192, hex: 0x9aa7ad }),
};
Object.assign(build, WIDE);

const UNKNOWN = {
  coast: ["windmill", "plainWaterTower"],
  fjord: ["windmill", "manor"],
  lake: ["manor", "plainWaterTower"],
  river: ["windmill", "manor"],
  inland: ["plainWaterTower", "windmill", "manor"],
};
const NAMED = {
  windmill: ["the old mill", "which still turns when the wind is right"],
  plainWaterTower: ["the water tower", "which you can see from miles away"],
  manor: ["the manor house", "which they say has a ghost"],
};

export const buildLandmark = (key) => build[key]();

// Towns we don't know get a landscape from their name if it gives a clue, and otherwise by chance
export function placeFor(name, random) {
  const plain = (text) => text.toLocaleLowerCase("da").replaceAll("aa", "å").replace(/\s+/g, " ").trim();
  const wanted = { copenhagen: "københavn", elsinore: "helsingør" }[plain(name)] ?? plain(name);
  const known = Object.keys(TOWNS).find((key) => plain(key) === wanted);
  if (known) return TOWNS[known];
  const clues = [[/(havn|strand|sund|hav|ø)$/, "coast"], [/(fjord|vig|nor)$/, "fjord"], [/sø$/, "lake"], [/(å|bro|vad)$/, "river"], [/(skov|lund|rød|holt|hede)$/, "inland"]];
  // "sø" also ends in "ø", so it has to be tried first
  const clue = [clues[2], ...clues].find(([ending]) => ending.test(wanted));
  const setting = clue?.[1] ?? random.pick(Object.keys(UNKNOWN));
  const landmark = random.pick(UNKNOWN[setting]);
  const style = random.pick([undefined, VILLAGE, OLD, { floors: 4 }]);
  const canal = setting === "coast" && random.chance(0.4);
  return town(setting, landmark, "right", ...NAMED[landmark], { style, canal, hills: random.chance(0.25) });
}

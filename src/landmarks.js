import { GROWS, Kit } from "./kit.js";

// Everything the towns are known for, built around the origin and facing you. One that is up to about 22 metres wide and
// 20 tall can usually hide behind the sign.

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
  const corner = [
    [x - r, y, z + r],
    [x + r, y, z + r],
    [x + r, y, z - r],
    [x - r, y, z - r],
  ];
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
  for (const [tx, tz, size, high, spire, top] of towers)
    tower(k, size, high, x + tx, tz, wall, { spire, roof: top ?? COPPER });
  return k;
}

// Pointing along x, floating at y = 0
function ship({ long = 18, hull = 0x22252b, stripe = WHITE, masts = 3, sails = false, high = 13 }) {
  const k = new Kit();
  const outline = [
    [-0.5, 0.09],
    [-0.3, 0.12],
    [0.25, 0.12],
    [0.42, 0.06],
    [0.52, 0],
    [0.42, -0.06],
    [0.25, -0.12],
    [-0.3, -0.12],
    [-0.5, -0.09],
  ];
  const ring = (y, scale) =>
    outline.map(([x, z]) => [x * long * (0.94 + scale * 0.06), y, z * long * (0.7 + scale * 0.3)]);
  const layers = [
    [ring(-0.8, 0), ring(1, 0.7), hull],
    [ring(1, 0.7), ring(1.7, 0.9), stripe],
    [ring(1.7, 0.9), ring(2.4, 1), hull],
  ];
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
      const at = [
        [x - 0.3, 3.4, 0],
        [x - long * 0.27, 3.6, 0.3],
        [x - long * 0.2, tall * 0.85, 0.3],
        [x - 0.3, tall * 0.7, 0],
      ];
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
      return out < span
        ? deck + 2 + (high - deck - 2) * (out / span) ** 2
        : Math.max(deck + 1, high - (out - span) * 0.55);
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
  k.box(0.5 * s, 0.9 * s, 0.36 * s, x, y, z, hex, PLAIN).box(
    0.55 * s,
    0.75 * s,
    0.34 * s,
    x,
    y + 0.85 * s,
    z,
    hex,
    PLAIN
  );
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
  k.cylinder(1.9, 0.3, 0, h, 0, SLATE)
    .cylinder(1, 1.6, 0, h + 0.3, 0, 0xffe9b0, { glow: 2.2, snow: 0 })
    .cone(1.4, 1.2, 0, h + 1.9, 0, SLATE);
  return k;
}

function turbine(h, hex = 0xf2f4f5) {
  const k = new Kit()
    .cylinder(h * 0.026, h, 0, 0, 0, hex, PLAIN, { top: 0.55 })
    .box(1, 1, 2.2, 0, h - 0.5, 0, hex, PLAIN);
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
  return k.blob(r, h, r * 0.8, x, 0, z, hex, { grows: GROWS.grass });
}

// ── Landmarks ───────────────────────────────────────────────────────────────

const RAINBOW = [0xd2232f, 0xe8622a, 0xf2a71e, 0xf3dc3a, 0x6db644, 0x2f9e8f, 0x2f7fc4, 0x4650a8, 0x7a3f98, 0xb8327a];

const build = {
  aros() {
    const k = new Kit()
      .box(17, 12, 14, 0, 0, 0, 0xa9563f)
      .box(2.2, 12.05, 14.1, 0, 0, 0, 0xdfe8ec, { glow: 0.4, snow: 0.4 });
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
    k.beam([-0.6, 3.5, 0], [-0.75, 2.4, 0], 0.17, bronze, PLAIN).beam(
      [0.05, 3.5, 0.1],
      [0.5, 2.7, 0.2],
      0.17,
      bronze,
      PLAIN
    );
    k.beam([0.5, 2.4, 0.1], [1.4, 1.5, 0.35], 0.42, bronze, PLAIN).beam(
      [1.4, 1.5, 0.35],
      [1.7, 0.7, 0.4],
      0.28,
      bronze,
      PLAIN
    );
    return k.triangles(
      [1.6, 0.9, 0.4, 2.3, 0.3, 0.8, 1.6, 0.2, 0.2, 1.6, 0.9, 0.4, 1.6, 0.2, 0.2, 2.3, 0.3, 0.8],
      bronze,
      PLAIN
    );
  },
  andersen() {
    // The little yellow corner house
    const k = new Kit();
    k.box(9, 3, 6, 0, 0, 0, 0xe9b83c)
      .roof(9, 3, 6, 0, 3, 0, TILE, 0xe9b83c, { across: true })
      .box(9.1, 0.4, 6.1, 0, 0, 0, SLATE, PLAIN);
    for (const x of [-3.3, -1.4, 1.4, 3.3])
      k.box(1.1, 1.35, 0.1, x, 1, 3, WHITE, PLAIN).box(0.9, 1.15, 0.12, x, 1.1, 3.02, GLASS, LIT);
    k.box(1, 2.1, 0.12, 0, 0, 3.02, 0x2f5a35, PLAIN).box(0.7, 1.6, 0.7, 2.4, 5, 0, 0x9c4a35);
    // and the man himself, in his top hat
    figure(k, 0x4f7a68, { x: 6.4, z: 3, y: 0.6, size: 1.2 });
    return k
      .box(1.4, 0.6, 1.4, 6.4, 0, 3, 0x9d9a94)
      .cylinder(0.3, 0.1, 6.4, 2.95, 3, 0x4f7a68, PLAIN)
      .cylinder(0.2, 0.55, 6.4, 3, 3, 0x4f7a68, PLAIN);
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
    return k
      .box(5.4, 2.6, 5.4, 0, 20, 0, 0xdfe3e6)
      .box(5.5, 1, 5.5, 0, 20.9, 0, GLASS, LIT)
      .cylinder(0.12, 5, 0, 22.6, 0, 0xc8202f, PLAIN);
  },
  menBySea() {
    // Four white giants, sitting bolt upright, looking out to sea
    const k = new Kit();
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 4.6;
      k.box(2.6, 3.9, 1.7, x, 2.2, 0.8, 0xfafafa, { snow: 0.3 })
        .blob(0.85, 1.15, 0.95, x, 7.3, 0.7, 0xfafafa, PLAIN)
        .box(0.8, 0.6, 0.8, x, 6, 0.8, 0xfafafa, PLAIN);
      for (const s of [1, -1]) {
        k.box(1, 1, 4, x + s * 0.72, 2, -1.2, 0xfafafa, PLAIN).box(
          0.95,
          2.6,
          0.95,
          x + s * 0.72,
          0,
          -2.7,
          0xfafafa,
          PLAIN
        );
        k.box(0.6, 3, 0.7, x + s * 1.5, 2.9, 0.6, 0xfafafa, PLAIN).box(
          0.6,
          0.55,
          2.4,
          x + s * 1.3,
          2.9,
          -0.7,
          0xfafafa,
          PLAIN
        );
      }
      k.box(2.8, 2, 2, x, 0, 0.9, 0xf0f0ee, PLAIN);
    }
    return k;
  },
  ribe: () =>
    church({
      wall: 0xa8604a,
      roof: SLATE,
      long: 18,
      w: 8,
      h: 7,
      towers: [
        [-6, -3, 5.4, 17, 0],
        [5.4, -3, 4, 11.5, 6],
      ],
    }),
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
    castle({
      w: 19,
      h: 6,
      wall: STONE,
      roof: COPPER,
      towers: [
        [-1, 1, 4.2, 9, 8],
        [1, 1, 3.6, 8, 5],
        [1, -1, 4.4, 12, 5],
        [-1, -1, 3.4, 8, 5],
      ],
    }),
  koldinghus: () =>
    castle({ w: 17, h: 8, wall: 0x9c5a44, roof: TILE, towers: [[-1, -1, 6, 17, 0]] }).box(
      6.6,
      0.8,
      6.6,
      -5.5,
      17,
      -5.5,
      STONE
    ),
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
    const k = new Kit()
      .cylinder(3, 14, 0, 0, 0, BRICK, {}, { top: 0.85 })
      .cylinder(3.5, 5, 0, 14, 0, WHITE, {}, { sides: 16 });
    k.cone(3.8, 3, 0, 19, 0, SLATE, {}, 16);
    for (let i = 0; i < 5; i++) k.box(0.7, 1.4, 0.2, 0, 1.5 + i * 2.4, 2.95 - i * 0.07, GLASS, LIT);
    const wood = 0xc58f55;
    for (const [x, z] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ])
      k.box(0.22, z > 0 ? 2.2 : 3.4, 0.22, 6 + x, 0, z, wood, PLAIN);
    k.box(2.2, 0.25, 2.2, 6, 1.7, 0, 0xe4d3ae);
    for (let i = 0; i < 9; i++) {
      const at = (n) => [
        6 + Math.cos((n * Math.PI) / 9) * 1.35,
        3.4 - Math.sin((n * Math.PI) / 9) * -0.1,
        0.4 - Math.sin((n * Math.PI) / 9) * 1.6,
      ];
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
    const k = new Kit()
      .cylinder(5, 7, 0, 0, 0, WHITE, {}, { top: 0.95, sides: 20 })
      .cone(5.4, 6.5, 0, 7, 0, 0x2f3338, { snow: 0.6 }, 20);
    k.cylinder(3, 4, 0, 0, -6.4, WHITE, {}, { sides: 14 }).cone(3.3, 3, 0, 4, -6.4, 0x2f3338, { snow: 0.6 }, 14);
    for (const x of [-2.5, 2.5]) k.box(0.8, 1.6, 0.3, x, 3.2, 4.2, GLASS, LIT);
    k.box(1.5, 2.6, 0.4, 0, 0, 4.9, 0x3a2a22, PLAIN)
      .box(3.4, 6, 3.4, 10, 0, 1, WHITE)
      .roof(3.4, 1.8, 3.4, 10, 6, 1, 0x2f3338, WHITE);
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
    k.box(15, 1.6, 3.4, 0, -0.6, 0, WHITE, PLAIN)
      .box(15.1, 0.25, 3.5, 0, 0.6, 0, 0xc8202f, PLAIN)
      .box(9, 1.8, 2.6, -0.5, 1, 0, WHITE);
    k.triangles(
      [
        7.5, 1, -1.7, 7.5, 1, 1.7, 10, 1.1, 0, 7.5, -0.6, 1.7, 10, 1.1, 0, 7.5, 1, 1.7, 7.5, -0.6, -1.7, 7.5, 1, -1.7,
        10, 1.1, 0,
      ],
      WHITE,
      PLAIN
    );
    for (const z of [-1.32, 1.32]) windows(k, 9, 1.5, z, { step: 1.2, size: [0.7, 0.7], x: -0.5 });
    for (const s of [1, -1]) {
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        k.beam(
          [1, 0.6, s * 2.2],
          [1 + Math.cos(angle) * 1.7, 0.6 + Math.sin(angle) * 1.7, s * 2.2],
          0.3,
          0xc8202f,
          PLAIN
        );
      }
      k.box(4, 0.4, 1.2, 1, 2.3, s * 2.2, WHITE);
    }
    return k
      .cylinder(0.5, 4.6, 1, 2.8, 0, 0x22252b, PLAIN)
      .cylinder(0.53, 0.6, 1, 6, 0, 0xe0a83a, PLAIN)
      .box(8.5, 0.15, 3.2, -0.5, 2.9, 0, 0xe8dfca);
  },
  seals() {
    const k = new Kit();
    for (const [x, z, r] of [
      [0, 0, 2.6],
      [4, 1, 2],
      [-4, 0.6, 2.2],
      [1.6, 2.4, 1.6],
    ])
      k.blob(r, 0.9, r * 0.7, x, 0, z, 0x7b7a78);
    for (const [x, z, y, s] of [
      [0, 0, 0.9, 1],
      [4, 1, 0.9, -1],
      [-4, 0.6, 0.9, 1],
      [1.6, 2.4, 0.8, -1],
    ]) {
      const hex = [0x6d6a66, 0x8d877f, 0x5a5753][Math.abs(x | 0) % 3];
      k.blob(1.5, 0.48, 0.55, x, y + 0.25, z, hex, PLAIN).blob(0.5, 0.65, 0.45, x + s * 1.15, y + 0.7, z, hex, PLAIN);
      k.blob(0.36, 0.33, 0.34, x + s * 1.4, y + 1.25, z, hex, PLAIN).blob(
        0.1,
        0.1,
        0.14,
        x + s * 1.75,
        y + 1.22,
        z,
        0x1c1c1e,
        PLAIN
      );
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
      k.blob(0.42, r, r * 0.55, x, y, 0, 0xb7c0c6, PLAIN).blob(
        0.4,
        r * 0.6,
        r * 0.5,
        x,
        y + r * 0.5,
        0,
        0x5f7480,
        PLAIN
      );
      k.blob(0.3, r * 0.3, r * 0.58, x, y - r * 0.2, 0, 0xe58a78, PLAIN);
    }
    const [x, y] = at(0);
    for (const s of [1, -1]) k.beam([x, y, 0], [x - 0.6, y + s * 0.6 - 0.2, 0], 0.25, 0x5f7480, PLAIN);
    for (const s of [-2.6, 2.6])
      for (let i = 0; i < 7; i++)
        k.blob(0.18, 0.24, 0.18, s + Math.cos(i) * 0.7, 0.2 + (i % 3) * 0.3, Math.sin(i * 2) * 0.7, WHITE, PLAIN);
    return k;
  },
  turbines() {
    const k = new Kit();
    for (const [x, z, h] of [
      [-90, 6, 30],
      [-58, -22, 34],
      [-20, -8, 32],
      [22, -26, 34],
      [62, -6, 32],
      [96, -20, 30],
    ])
      k.append(turbine(h).shift(x, 0, z));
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
      k.blob(
        2.2,
        2.6,
        2.2,
        x,
        17 * Math.sqrt(Math.max(0, 1 - (x / 58) ** 2 - (z / 46) ** 2)) + 1.2,
        z,
        [0x436b35, 0x4f7a3a, 0x3c6231][i % 3]
      );
    }
    tower(k, 4.4, 13, 0, 0, BRICK, { y: 16.5 });
    return k.box(4.9, 1, 4.9, 0, 29.5, 0, BRICK).box(1.6, 3, 1.6, 0, 30, 0, BRICK).cone(1.3, 1.6, 0, 33, 0, SLATE);
  },
  bellTower() {
    const k = new Kit();
    tower(k, 6, 15, 0, 0, 0xe3a83a);
    k.box(6.4, 0.5, 6.4, 0, 15, 0, WHITE)
      .roof(6, 3, 6, 0, 15.5, 0, TILE, 0xe3a83a)
      .box(2.4, 2.4, 0.15, 0, 9, 3.02, 0x22384f, PLAIN);
    return k.cone(1, 5, 0, 18, 0, SLATE, {}, 8);
  },
  amanda: () => statue({ hex: 0x9a958e }),
  willemoes: () => statue({ arm: true }),
  soldier: () => statue({ arm: true, size: 1.7 }),
  canalHouse() {
    const k = new Kit();
    hallHouse(k, 13, 3.4, 6, 0, 0, 0xe9b83c, TILE, 3.2);
    return k
      .box(3.4, 5, 0.6, 0, 0, 3, 0xe9b83c)
      .cylinder(0.12, 9, 9, 0, 2, WHITE, PLAIN)
      .beam([7, 6.5, 2], [11, 6.5, 2], 0.12, WHITE, PLAIN);
  },
  roskilde: () =>
    church({
      wall: 0xa8503c,
      roof: COPPER,
      long: 20,
      w: 9,
      h: 9,
      towers: [
        [-3.6, 0.2, 4, 14, 12, 0x55685f],
        [3.6, 0.2, 4, 14, 12, 0x55685f],
      ],
    }),
  viborg: () =>
    church({
      wall: 0xb9ad9c,
      roof: SLATE,
      long: 17,
      w: 9,
      h: 7.5,
      towers: [
        [-4, 0, 4.4, 13.5, 5, SLATE],
        [4, 0, 4.4, 13.5, 5, SLATE],
      ],
    }),
  wave() {
    // Five white waves in a row, full of flats
    const k = new Kit();
    for (let i = 0; i < 5; i++) {
      const x0 = (i - 2.5) * 4.2;
      for (let s = 0; s < 8; s++) {
        const height = (n) => 3 + 9.5 * Math.sin((Math.PI * n) / 8) ** 0.8;
        const [x, w, h] = [x0 + (s + 0.5) * 0.525, 0.53, (height(s) + height(s + 1)) / 2];
        k.box(w, h, 7, x, 0, 0, WHITE);
        for (let y = 0.7; y < h - 1; y += 1.6)
          k.box(w * 0.92, 1, 7.1, x, y, 0, GLASS, (i + s + Math.round(y)) % 3 ? LIT : PLAIN);
      }
    }
    return k;
  },
  prison() {
    const k = new Kit();
    hallHouse(k, 20, 7.5, 5, 0, -5, 0xb5573f, SLATE, 2.6);
    k.box(6, 10, 6.4, 0, 0, -5, 0xb5573f).roof(6, 3, 6.4, 0, 10, -5, SLATE, 0xb5573f);
    k.box(22, 3.2, 0.5, 0, 0, 4, 0xc77a5f)
      .box(4, 4.4, 2, 0, 0, 4, 0xc77a5f)
      .box(2, 3, 2.1, 0, 0, 4.05, 0x2b2f38, PLAIN);
    for (const x of [-11, 11]) k.box(0.5, 3.2, 16, x, 0, -4, 0xc77a5f);
    windows(k, 5.6, 6.4, -1.8, { step: 1.6 });
    return k;
  },
  steamTrain() {
    const k = new Kit().box(27, 0.25, 2.6, 0, 0, 0, 0x8d877c);
    for (const z of [-0.7, 0.7]) k.box(27, 0.15, 0.12, 0, 0.25, z, 0x5d5a57, PLAIN);
    k.box(6, 0.5, 2, 8, 0.9, 0, 0xc8202f, PLAIN)
      .box(1.9, 2.8, 2.1, 5.8, 1.3, 0, 0x22252b)
      .box(2.4, 0.2, 2.4, 5.8, 4.1, 0, 0x22252b);
    for (let i = 0; i < 9; i++) k.blob(0.5, 0.85, 0.85, 7 + i * 0.45, 2.3, 0, 0x22252b, PLAIN);
    k.cylinder(0.28, 1.5, 10.2, 2.9, 0, 0x22252b, PLAIN, { top: 1.5 }).blob(
      0.35,
      0.4,
      0.35,
      8.6,
      3.2,
      0,
      0xe0a83a,
      PLAIN
    );
    k.blob(0.2, 0.2, 0.2, 11.1, 2.6, 0, 0xfff3c8, { glow: 2, snow: 0 });
    for (const x of [6.2, 7.6, 9, 10.3])
      for (const z of [-0.95, 0.95]) k.box(0.95, 0.95, 0.15, x, 0.4, z, 0xc8202f, PLAIN);
    for (const x of [0.5, -7.5]) {
      k.box(7, 2.3, 2.2, x, 1.1, 0, 0x7a3b22, PLAIN).box(7.3, 0.25, 2.5, x, 3.4, 0, 0xd8d4c8);
      for (const z of [-1.1, 1.1]) windows(k, 7, 2.1, z, { step: 1.1, size: [0.75, 0.9], x });
      for (const wx of [-2.4, 2.4]) for (const z of [-0.9, 0.9]) k.box(0.9, 0.8, 0.15, x + wx, 0.4, z, 0x22252b, PLAIN);
    }
    for (let i = 0; i < 6; i++)
      k.blob(0.5 + i * 0.22, 0.45 + i * 0.18, 0.5 + i * 0.2, 9.8 - i * 1.3, 5.2 + i * 0.8, 0, 0xe6e8ec, PLAIN);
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
        for (let j = 0; j < d; j++)
          k.cylinder(
            0.48,
            0.36,
            x + (i - (w - 1) / 2) * 1.6,
            y + 1.9,
            z + (j - (d - 1) / 2) * 1.6,
            hex,
            { snow: 0.5 },
            { sides: 14 }
          );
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
    for (const [x, y] of [
      [-5, 0.8],
      [-4.4, 1.5],
      [-4.9, 2],
    ])
      k.box(0.9, 0.14, 0.1, x + 0.3, y, 4.24, 0xb8432f, PLAIN);
    return k;
  },
  palms() {
    const k = new Kit();
    for (let i = 0; i < 9; i++) {
      const [x, z, h] = [(i - 4) * 2.6, (i % 3) * 2 - 2, 4.6 + (i % 4) * 0.7];
      k.beam([x, 0, z], [x + 0.4, h, z], 0.3, 0x8a6a48, PLAIN);
      for (let f = 0; f < 8; f++) {
        const [c, s] = [Math.cos(f * 0.785), Math.sin(f * 0.785)];
        const [root, mid, tip] = [
          [x + 0.4, h, z],
          [x + 0.4 + c * 1.1, h + 0.35, z + s * 1.1],
          [x + 0.4 + c * 2, h - 0.7, z + s * 2],
        ];
        k.beam(root, mid, 0.26, 0x4f8a3a, PLAIN).beam(mid, tip, 0.2, 0x5d9a42, PLAIN);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 5;
      k.cylinder(0.05, 2.2, x, 0, 4, WHITE, PLAIN)
        .cone(1.3, 0.6, x, 2.1, 4, RAINBOW[i * 3], { snow: 0.6 }, 8)
        .box(0.8, 0.2, 1.9, x + 1.3, 0.2, 4.2, 0xf1ece0, PLAIN);
    }
    return k;
  },
  rainforest() {
    const k = new Kit();
    for (const [x, z, r] of [
      [-7, 0, 6],
      [2.4, 1, 5],
      [8.6, -1, 4],
    ]) {
      k.blob(r, r * 0.95, r, x, 0, z, 0x9fc4c8, { glow: 0.35, snow: 0.5 });
      for (let i = 0; i < 12; i++) {
        const point = (a, t) => [
          x + Math.cos(a) * Math.cos(t) * r * 0.98,
          Math.sin(t) * r * 0.94,
          z + Math.sin(a) * Math.cos(t) * r * 0.98,
        ];
        for (let t = 0; t < 1.5; t += 0.3)
          k.beam(point(i * 0.524, t), point((i + 1) * 0.524, t + 0.3), 0.12, WHITE, PLAIN);
      }
    }
    return k;
  },
  elia() {
    const k = new Kit().blob(11, 4.2, 11, 0, 0, 0, 0x1f2226).cylinder(4.4, 0.5, 0, 3.9, 0, 0x2b2f34);
    for (const [x, z] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ])
      k.cylinder(0.65, 9, x, 4, z, 0x24272c, PLAIN).cylinder(0.12, 1.4, x, 13, z, 0xc8202f, PLAIN);
    for (let i = 0; i < 9; i++) k.box(3.4, 0.45, 1.2, 0, i * 0.45, 11.4 - i * 0.9, 0x3a3e44);
    k.cone(0.75, 4.2, 0, 4.4, 0, 0xf28a1e, { glow: 1.6, snow: 0 }, 7).cone(
      0.42,
      2.6,
      0.1,
      4.4,
      0.45,
      0xffd34e,
      { glow: 2, snow: 0 },
      6
    );
    return k;
  },
  windmill(cap = 0x6b5a48) {
    const k = new Kit()
      .cylinder(3, 2.6, 0, 0, 0, WHITE, {}, { top: 0.95, sides: 8 })
      .cylinder(2.7, 7, 0, 2.6, 0, cap, {}, { top: 0.62, sides: 8 });
    k.blob(1.9, 1.5, 1.9, 0, 9.7, 0, SLATE).cylinder(3.9, 0.2, 0, 2.6, 0, 0x8a6442, {}, { sides: 8 });
    for (let i = 0; i < 4; i++) {
      const [c, s] = [Math.cos(i * 1.5708 + 0.55), Math.sin(i * 1.5708 + 0.55)];
      k.beam([0, 9.8, 2.3], [c * 5.4, 9.8 + s * 5.4, 2.3], 0.16, WHITE, PLAIN);
      for (let t = 1; t < 5.4; t += 0.8)
        k.beam([c * t, 9.8 + s * t, 2.3], [c * t - s, 9.8 + s * t + c, 2.3], 0.1, WHITE, PLAIN);
    }
    return k;
  },
  plainWaterTower() {
    const k = new Kit();
    for (let i = 0; i < 6; i++)
      k.beam([Math.cos(i) * 3, 0, Math.sin(i) * 3], [Math.cos(i) * 2.4, 13, Math.sin(i) * 2.4], 0.5, 0xd8d4c8, PLAIN);
    return k
      .cylinder(0.8, 13, 0, 0, 0, 0xd8d4c8, PLAIN)
      .cylinder(3, 1.6, 0, 12, 0, 0xd8d4c8, {}, { top: 1.4 })
      .cylinder(4.2, 4, 0, 13.6, 0, 0xe8e4d8)
      .cone(4.4, 1.6, 0, 17.6, 0, COPPER);
  },
  manor() {
    const k = new Kit();
    hallHouse(k, 15, 6, 6.5, 0, 0, 0xe9c46c, SLATE, 3.4);
    tower(k, 3.4, 9, -7.5, 2, 0xe9c46c, { spire: 4, roof: COPPER });
    return k;
  },
};

Object.assign(build, {
  svendborgBridge: () => bridge("beam", { deck: 13, pylons: [1, -1], long: 190 }),
  oresundBridge: () => bridge("stays", { deck: 12, high: 38, long: 900 }),
  greatBelt: () => bridge("suspension", { deck: 12, high: 38, pylons: [-44, 44], long: 900 }),
  littleBelt: () => bridge("truss", { deck: 12, pylons: [1, -1], long: 192, hex: 0x9aa7ad }),
});

// ── More landmarks ──────────────────────────────────────────────────────────

const GRASS = 0x6d9448;
const WOOD = 0xa9835a;
const BRONZE = 0x4f7a68;
const GOLD = 0xe0a83a;

// Anything on four legs, facing along x
function animal(
  k,
  { x = 0, z = 0, y = 0, size = 1, hex, long = 1.8, leg = 1, thick = 0.5, neck = [0.5, 0.6], head = 0.3, face = 1 }
) {
  const s = size;
  const at = (px, py, pz) => [x + px * s * face, y + py * s, z + pz * s];
  k.blob((long / 2) * s, thick * s, thick * 0.8 * s, ...at(0, leg + thick * 0.7, 0), hex, PLAIN);
  for (const px of [-long * 0.33, long * 0.33]) {
    for (const pz of [-thick * 0.45, thick * 0.45])
      k.beam(at(px, 0, pz), at(px, leg + 0.2, pz), thick * 0.36 * s, hex, PLAIN);
  }
  const root = [long * 0.4, leg + thick * 0.9, 0];
  const top = [root[0] + neck[0], root[1] + neck[1], 0];
  k.beam(at(...root), at(...top), thick * 0.55 * s, hex, PLAIN);
  k.blob(head * 1.4 * s, head * s, head * 0.85 * s, ...at(top[0] + head * 0.7, top[1], 0), hex, PLAIN);
  k.beam(at(-long * 0.48, leg + thick, 0), at(-long * 0.6, leg * 0.6, 0), 0.1 * s, hex, PLAIN);
  return { top: at(...top), at };
}

function treesAround(k, spots) {
  spots.forEach(([x, z, s], i) => {
    k.cylinder(s * 0.05, s * 0.5, x, 0, z, 0x5a4636, PLAIN, { sides: 6 });
    k.blob(s * 0.28, s * 0.36, s * 0.28, x, s * 0.66, z, [0x4f7a3a, 0x5d8a42, 0x436b35][i % 3]);
  });
}

// One of Thomas Dambo's friendly giants, made of old planks
function giant({ asleep = false, arm = false } = {}) {
  const k = new Kit();
  const planks = (rx, ry, rz, x, y, z) => {
    k.blob(rx, ry, rz, x, y, z, WOOD, { snow: 0.6 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      k.box(
        rx * 0.5,
        0.12,
        0.12,
        x + Math.cos(a) * rx * 0.5,
        y + Math.sin(a * 1.7) * ry * 0.6,
        z + rz * 0.82,
        i % 2 ? 0x8a6642 : 0xc49c70,
        PLAIN
      );
    }
  };
  const face = (x, y, z) => {
    planks(1.35, 1.3, 1.2, x, y, z);
    k.blob(0.34, 0.34, 0.5, x, y - 0.1, z + 1.25, 0x8a6642, PLAIN);
    for (const s of [1, -1]) {
      if (asleep) k.box(0.42, 0.08, 0.1, x + s * 0.5, y + 0.3, z + 1.1, 0x2a211a, PLAIN);
      else k.blob(0.15, 0.17, 0.1, x + s * 0.5, y + 0.35, z + 1.08, 0x2a211a, PLAIN);
      k.blob(0.2, 0.45, 0.35, x + s * 1.35, y, z, WOOD, PLAIN);
    }
    k.box(0.9, 0.1, 0.12, x, y - 0.6, z + 1.02, 0x2a211a, PLAIN);
    for (let i = 0; i < 9; i++)
      k.beam(
        [x + (i - 4) * 0.25, y + 1.05, z],
        [x + (i - 4) * 0.42, y + 2 - Math.abs(i - 4) * 0.13, z - 0.3],
        0.1,
        0x6b4d32,
        PLAIN
      );
  };
  if (asleep) {
    planks(3, 1.5, 1.7, 0.4, 1.2, 0);
    face(-3.6, 1.5, 0.2);
    for (const z of [-0.6, 0.8])
      k.beam([2.6, 1, z], [6.4, 0.5, z], 1, WOOD, PLAIN).blob(0.5, 0.95, 0.6, 6.7, 0.9, z, 0x8a6642, PLAIN);
    return k.beam([-1.2, 1.4, 1.5], [1.6, 0.8, 2.1], 0.7, WOOD, PLAIN);
  }
  planks(2, 2.4, 1.6, 0, 2.3, 0);
  face(0, 5.6, 0.1);
  for (const s of [1, -1]) {
    k.beam([s * 1.1, 0.7, 0.8], [s * 1.7, 0.6, 4.2], 1, WOOD, PLAIN).blob(
      0.6,
      1,
      0.45,
      s * 1.75,
      0.95,
      4.4,
      0x8a6642,
      PLAIN
    );
    const hand = arm && s > 0 ? [4.4, 6.4, 0.6] : [s * 2.9, 1, 1.8];
    k.beam([s * 1.6, 3.6, 0.2], hand, 0.7, WOOD, PLAIN).blob(0.6, 0.5, 0.6, ...hand, 0x8a6642, PLAIN);
  }
  return k;
}

function ringFort({ houses = 4 } = {}) {
  const k = new Kit();
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    if (i % 10 === 0) continue; // four gates, in a cross
    k.blob(1.5, 1.9, 1.5, Math.cos(a) * 10, 0, Math.sin(a) * 10, GRASS);
  }
  for (let i = 0; i < houses; i++) {
    const [sx, sz] = [i & 1 ? 1 : -1, i & 2 ? 1 : -1];
    longhouse(k, sx * 3.7, sz * 3, 5);
  }
  return k;
}

// Viking houses bulge in the middle, like a boat upside down
function longhouse(k, x, z, long) {
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6 - 0.5;
    const swell = 1 - t * t * 1.6;
    k.box(long / 6, 1.1, 2.6 * swell, x + t * long, 0, z, 0x7a5a3c, PLAIN);
    const [half, up] = [1.5 * swell, 1.1];
    const [l, r] = [x + (t - 1 / 12) * long, x + (t + 1 / 12) * long];
    const ridge = up + 1.9 * swell;
    k.quad([l, up, z + half], [r, up, z + half], [r, ridge, z], [l, ridge, z], 0x9a8253);
    k.quad([r, up, z - half], [l, up, z - half], [l, ridge, z], [r, ridge, z], 0x9a8253);
    if (i === 0) k.triangles([l, up, z - half, l, up, z + half, l, ridge, z], 0x7a5a3c, PLAIN);
    if (i === 5) k.triangles([r, up, z + half, r, up, z - half, r, ridge, z], 0x7a5a3c, PLAIN);
  }
}

function abbey({ wall = BRICK, tall = 15, spire = 5 }) {
  const k = church({ wall, towers: [], long: 18, w: 7, h: 7.5 });
  hallHouse(k, 15, 6.6, 5.5, 0, -9, wall, TILE, 3.4);
  tower(k, 5, tall, 0, -9, wall, { spire, roof: COPPER });
  return k;
}

function squareLight(h, wall, { hut = true } = {}) {
  const k = new Kit().box(4, h, 4, 0, 0, 0, wall).box(4.8, 0.4, 4.8, 0, h, 0, wall);
  k.cylinder(1.5, 2.2, 0, h + 0.4, 0, 0xffe9b0, { glow: 2.2, snow: 0 }).cone(1.9, 1.3, 0, h + 2.6, 0, 0x9c2f24);
  for (let y = 2; y < h - 2; y += 3.4) k.box(0.7, 1.3, 0.12, 0, y, 2, GLASS, LIT);
  if (hut) hallHouse(k, 9, 3, 5, 0, -5, wall, TILE, 2.4);
  return k;
}

function ruin(k, x, z, w, h, d, hex) {
  // Walls with the tops broken off
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5 - 0.5;
    const drop = [0, 0.18, 0.42, 0.25, 0.08][i];
    k.box(w / 5, h * (1 - drop), 0.9, x + t * w, 0, z + d / 2, hex).box(
      w / 5,
      h * (0.85 - drop * 0.8),
      0.9,
      x + t * w,
      0,
      z - d / 2,
      hex
    );
    k.box(0.9, h * (0.95 - drop), d / 5, x - w / 2, 0, z + t * d, hex).box(
      0.9,
      h * (0.7 - drop * 0.6),
      d / 5,
      x + w / 2,
      0,
      z + t * d,
      hex
    );
  }
}

const horseman = { hex: BRONZE, long: 1.9, leg: 1.2, thick: 0.46, neck: [0.45, 0.75], head: 0.24 };

Object.assign(build, {
  stage() {
    const k = new Kit().box(13, 1.2, 7, 0, 0, 0, 0x2b2f38);
    for (const x of [-6.2, 6.2])
      k.box(0.8, 7.5, 0.8, x, 0, 3, 0x3a3f45).box(1.6, 3.4, 1.2, x, 3.4, 3.4, 0x1c1c1e, PLAIN);
    k.box(12, 6, 0.4, 0, 1.2, -3.2, 0x4a2f6b, { glow: 0.5, snow: 0 }).roof(
      13.6,
      2.2,
      7.4,
      0,
      7.4,
      0,
      0x2f6b57,
      0x2b2f38,
      { across: true }
    );
    for (let i = 0; i < 9; i++) k.blob(0.3, 0.3, 0.3, (i - 4) * 1.35, 7, 3.2, RAINBOW[i], { glow: 1.8, snow: 0 });
    for (const x of [-2, 0, 2]) figure(k, 0x1c1c1e, { x, y: 1.2, z: 0.6, size: 0.9, arm: x === 0 });
    treesAround(k, [
      [-9, -2, 9],
      [9, -2, 9.5],
      [-8, -6, 11],
      [7.5, -6.5, 11],
      [0, -7, 11.5],
      [-9.6, 4, 7.5],
      [9.8, 4, 8],
    ]);
    return k;
  },
  arena() {
    const k = new Kit()
      .cylinder(9.4, 3.4, 0, 0, 0, 0xd8dcdf, {}, { sides: 24 })
      .cylinder(9.5, 1.3, 0, 1.2, 0, GLASS, LIT, { sides: 24 });
    k.cylinder(10, 0.5, 0, 3.4, 0, WHITE, {}, { sides: 24 }).blob(9.6, 3.6, 9.6, 0, 3.7, 0, 0xb9c2c6);
    // A cyclist on the way in, so you know what it is for
    for (const x of [-1.1, 1.1])
      for (let i = 0; i < 12; i++)
        k.beam(
          [x + Math.cos(i * 0.5236) * 0.8, 1 + Math.sin(i * 0.5236) * 0.8, 11],
          [x + Math.cos((i + 1) * 0.5236) * 0.8, 1 + Math.sin((i + 1) * 0.5236) * 0.8, 11],
          0.14,
          0xc8202f,
          PLAIN
        );
    k.beam([-1.1, 1, 11], [-0.4, 2.2, 11], 0.14, 0xc8202f, PLAIN).beam(
      [-0.4, 2.2, 11],
      [0.8, 2.2, 11],
      0.14,
      0xc8202f,
      PLAIN
    );
    return k
      .beam([0, 1, 11], [0.8, 2.2, 11], 0.14, 0xc8202f, PLAIN)
      .beam([1.1, 1, 11], [0.8, 2.5, 11], 0.14, 0xc8202f, PLAIN)
      .beam([-1.1, 1, 11], [0, 1, 11], 0.14, 0xc8202f, PLAIN);
  },
  giant: () => giant(),
  wavingGiant: () => giant({ arm: true }),
  sleepingGiant: () => giant({ asleep: true }),
  brickChurch() {
    const k = new Kit()
      .box(13, 5, 9, 0, 0, 0, BRICK)
      .box(6, 7.5, 7, -3, 0, -1, 0x9c4530)
      .box(3, 12, 3, 5.4, 0, -2.5, BRICK)
      .box(1.2, 2.4, 3.1, 5.4, 8.4, -2.5, 0x2b2f38, PLAIN);
    k.box(6, 0.8, 0.1, -2, 3.4, 4.5, GLASS, LIT).box(2, 2.8, 0.1, 3.6, 0, 4.5, 0x3a2a22, PLAIN);
    for (let i = 0; i < 4; i++) k.box(0.45, 4.4, 0.1, -5.2 + i * 1.4, 2.6, 2.55, GLASS, LIT);
    return k;
  },
  frederiksborg() {
    const k = castle({
      w: 19,
      h: 7.5,
      wall: BRICK,
      roof: COPPER,
      towers: [
        [0, -1, 4.4, 13, 7],
        [-1, 1, 3, 9, 5],
        [1, 1, 3, 9, 5],
        [-1, -1, 3, 9, 5],
        [1, -1, 3, 9, 5],
      ],
    });
    k.shift(0, 0.8, 0).box(20.4, 1.5, 20.4, 0, -0.7, 0, 0x8d877c);
    // The bridge to the shore
    k.box(3, 0.5, 10, 0, 0.35, 15, 0x9d9a94);
    for (const x of [-1.4, 1.4]) k.box(0.25, 0.7, 10, x, 0.85, 15, 0x9c4530);
    for (const z of [12, 14.6, 17.2]) k.box(3, 1.3, 0.8, 0, -0.9, z, 0x8d877c);
    return k;
  },
  oldHouse() {
    const k = new Kit()
      .box(12, 5.4, 6, 0, 0, 0, 0xc9543a)
      .roof(12, 3.8, 6, 0, 5.4, 0, TILE, 0xc9543a, { across: true });
    for (const z of [3, -3]) {
      for (let i = 0; i <= 11; i++) k.box(0.2, 5.4, 0.16, -5.9 + i * 1.073, 0, z, 0x3b2a20, PLAIN);
      for (const y of [0, 2.5, 2.9, 5.2]) k.box(12, 0.2, 0.18, 0, y, z, 0x3b2a20, PLAIN);
      for (const y of [1, 3.6])
        for (let i = 0; i < 5; i++) k.box(0.75, 1.1, 0.2, -4.3 + i * 2.146, y, z, GLASS, i % 3 ? LIT : PLAIN);
    }
    return k
      .box(1, 2.2, 0.24, 0, 0, 3, 0x2f5a35, PLAIN)
      .box(3, 0.5, 0.26, 0, 2.55, 3, 0xe7c678, PLAIN)
      .box(0.9, 2, 0.9, -3, 7.6, 0, 0x9c4a35);
  },
  tinyHorseman() {
    const k = new Kit().box(1.5, 0.4, 1.5, 0, 0, 0, 0x8d8a84).box(0.9, 2.6, 0.9, 0, 0.4, 0, 0x9d9a94);
    animal(k, { ...horseman, y: 3, size: 0.55 });
    figure(k, BRONZE, { y: 3.75, size: 0.45, arm: true });
    return k;
  },
  horses() {
    const k = new Kit();
    const coats = [0x7a4a2a, 0x3a2a22, 0xd9c8a8, 0xa8693a, 0xe8e2d4, 0x5a3a28];
    for (let i = 0; i < 6; i++)
      animal(k, {
        ...horseman,
        hex: coats[i],
        x: (i % 3) * 5 - 5,
        z: i < 3 ? 1.5 : -2.5,
        size: 1.5,
        face: i % 2 ? 1 : -1,
      });
    for (const z of [4, -5]) for (const y of [0.8, 1.6]) k.beam([-9, y, z], [9, y, z], 0.14, WOOD, PLAIN);
    for (let x = -9; x <= 9; x += 3) for (const z of [4, -5]) k.box(0.2, 1.9, 0.2, x, 0, z, WOOD, PLAIN);
    return k;
  },
  forestTower() {
    const k = new Kit();
    const radius = (t) => 2.6 + 4 * (2 * t - 1) ** 2;
    const at = (n, r = 1) => {
      const [t, a] = [n / 144, (n / 12) * Math.PI * 2];
      return [Math.cos(a) * radius(t) * r, t * 19 + 0.3, Math.sin(a) * radius(t) * r];
    };
    for (let i = 0; i < 144; i++) {
      const [a, b, c, d] = [at(i), at(i + 1), at(i + 1, 0.72), at(i, 0.72)];
      k.quad(a, b, c, d, 0xb98a5a).quad(d, c, b, a, 0x9a7048, PLAIN);
      k.beam([a[0], a[1] + 0.7, a[2]], [b[0], b[1] + 0.7, b[2]], 0.12, 0x7a5a45, PLAIN);
    }
    for (let i = 0; i < 12; i++) {
      for (const twist of [0.35, -0.35]) {
        const p = (t) => [
          Math.cos(i * 0.5236 + twist * t * 6) * radius(t),
          t * 19.5,
          Math.sin(i * 0.5236 + twist * t * 6) * radius(t),
        ];
        for (let s = 0; s < 6; s++) k.beam(p(s / 6), p((s + 1) / 6), 0.16, 0x6b4a3a, PLAIN);
      }
    }
    treesAround(k, [
      [-8.6, 1, 9],
      [8.4, 2, 8.5],
      [-7, -6, 10],
      [7, -6, 10],
      [0, -9, 10],
      [-5, 8, 7],
      [5.4, 8, 7.5],
    ]);
    return k;
  },
  ringFort: () => ringFort(),
  longhouse() {
    const k = new Kit();
    longhouse(k, 0, 0, 17);
    return k.box(1, 1.7, 0.2, 0, 0, 1.35, 0x2a211a, PLAIN);
  },
  fiveTowers() {
    const k = new Kit().box(9, 7, 5, 0, 0, 0, BRICK).box(5, 7, 11, 0, 0, 0, BRICK);
    tower(k, 4.4, 11, 0, 0, BRICK, { spire: 7.5 });
    for (const [x, z] of [
      [-6, 0],
      [6, 0],
      [0, 6],
      [0, -6],
    ]) {
      k.cylinder(2, 9.4, x, 0, z, BRICK, {}, { sides: 8 }).cone(2.2, 6.2, x, 9.4, z, COPPER, { snow: 0.4 }, 8);
      k.box(0.6, 1.4, 0.2, x, 7, z + 1.86, GLASS, LIT);
    }
    return k;
  },
  rollercoaster() {
    const k = new Kit();
    const up = (x) => 4.6 + 4 * Math.sin(x * 0.62 + 1.2) * (1 - (x + 11) / 34);
    for (const z of [-2.2, 2.2]) {
      for (let x = -11; x < 11; x += 1) {
        const lift = z > 0 ? up(x) : up(-x);
        const next = z > 0 ? up(x + 1) : up(-x - 1);
        for (const s of [-0.5, 0.5]) k.beam([x, lift, z + s], [x + 1, next, z + s], 0.18, 0xf4efe4, PLAIN);
        for (const s of [-0.7, 0.7]) k.beam([x, 0, z + s], [x, lift, z + s], 0.16, WHITE, PLAIN);
        k.beam([x, 0, z], [x + 1, next, z], 0.1, WHITE, PLAIN).box(0.2, 0.12, 1.4, x, lift, z, 0x8a6442, PLAIN);
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = -4 + i * 1.5;
      k.box(1.3, 0.8, 1.1, x, up(x) + 0.2, 2.2, 0xc8202f, PLAIN).blob(
        0.25,
        0.3,
        0.25,
        x,
        up(x) + 1.3,
        2.2,
        0xf0c8a4,
        PLAIN
      );
    }
    return k;
  },
  mobile() {
    // A big steel mobile on the lawn, with the Sound behind it
    const k = new Kit()
      .beam([-1.8, 0, 1], [0, 6.5, 0], 0.35, 0x1c1c1e, PLAIN)
      .beam([1.8, 0, 1], [0, 6.5, 0], 0.35, 0x1c1c1e, PLAIN)
      .beam([0, 0, -2], [0, 6.5, 0], 0.35, 0x1c1c1e, PLAIN);
    k.beam([-5, 7.4, 0], [5, 6, 0], 0.16, 0x1c1c1e, PLAIN)
      .beam([5, 6, 0], [7.4, 4.6, 0], 0.12, 0x1c1c1e, PLAIN)
      .beam([-5, 7.4, 0], [-7.4, 5.6, 0], 0.12, 0x1c1c1e, PLAIN);
    for (const [x, y, r, hex] of [
      [-7.6, 5, 1.1, 0xc8202f],
      [-5, 8.3, 0.9, 0xc8202f],
      [-2.6, 7.9, 0.7, 0xf3c81e],
      [2.8, 7.2, 0.8, 0x1c1c1e],
      [5.2, 6.9, 0.8, 0xc8202f],
      [7.6, 4, 1.1, 0x24558b],
    ])
      k.blob(r, r, 0.12, x, y, 0, hex, PLAIN);
    hallHouse(k, 13, 2.8, 4, 0, -7, WHITE, SLATE, 0.5);
    return k;
  },
  bluePlanet() {
    // From above it is a whirlpool
    const k = new Kit();
    for (let arm = 0; arm < 5; arm++) {
      for (let i = 0; i < 13; i++) {
        const [a, r, s] = [arm * 1.2566 + i * 0.16, 1 + i * 0.68, 2.5 - i * 0.16];
        k.blob(s * 0.8, s * 1.5, s * 0.8, Math.cos(a) * r, 0, Math.sin(a) * r, i % 2 ? 0xaebcc4 : 0xc4d0d6, {
          snow: 0.6,
        });
      }
    }
    return k;
  },
  giraffes() {
    const k = new Kit();
    for (const [x, z, s, face] of [
      [-4, 0, 1.5, 1],
      [2.6, -1.5, 1.7, -1],
      [6, 2, 1, -1],
    ]) {
      const { top, at } = animal(k, {
        x,
        z,
        size: s,
        face,
        hex: 0xe0b35c,
        long: 1.7,
        leg: 1.9,
        thick: 0.5,
        neck: [0.7, 2.3],
        head: 0.26,
      });
      for (let i = 0; i < 12; i++)
        k.blob(
          0.16 * s,
          0.14 * s,
          0.05,
          ...at(-0.6 + (i % 5) * 0.3, 2 + (i % 3) * 0.22, i % 2 ? 0.4 : -0.4),
          0x9a5a2a,
          PLAIN
        );
      for (const p of [0.1, -0.1])
        k.beam(
          [top[0], top[1] + 0.2 * s, z + p * s],
          [top[0], top[1] + 0.55 * s, z + p * s],
          0.07 * s,
          0x9a5a2a,
          PLAIN
        );
    }
    treesAround(k, [
      [-8, -2, 6.5],
      [9, -3, 6],
    ]);
    return k;
  },
  elephants() {
    const k = new Kit();
    for (const [x, z, s, face] of [
      [-3.6, 0, 1.7, 1],
      [3.4, -0.6, 1.9, -1],
      [0, 3, 0.9, 1],
    ]) {
      const { top, at } = animal(k, {
        x,
        z,
        size: s,
        face,
        hex: 0x8a8a90,
        long: 2.6,
        leg: 0.9,
        thick: 0.95,
        neck: [0.45, 0.25],
        head: 0.5,
      });
      const end = [top[0] + 1 * s * face, 0.5 * s, z];
      k.beam([top[0] + 0.8 * s * face, top[1] - 0.1 * s, z], end, 0.26 * s, 0x8a8a90, PLAIN);
      for (const p of [0.55, -0.55]) k.blob(0.12 * s, 0.6 * s, 0.42 * s, ...at(1.5, 1.95, p), 0x7a7a82, PLAIN);
    }
    return k;
  },
  lions() {
    const k = new Kit();
    for (const [x, z, r, h] of [
      [0, 0, 5, 1.8],
      [-4.5, 1, 3, 1],
      [4.5, 1, 3.4, 1.2],
    ])
      k.blob(r, h, r * 0.6, x, 0, z, 0x8d877c);
    for (const [x, y, z, face, mane] of [
      [0, 1.7, 0, 1, true],
      [-4.6, 0.9, 1, 1, false],
      [4.6, 1.1, 1, -1, false],
    ]) {
      const { top } = animal(k, {
        x,
        y,
        z,
        size: 1.4,
        face,
        hex: 0xd2a45a,
        long: 2,
        leg: 0.7,
        thick: 0.48,
        neck: [0.3, 0.35],
        head: 0.32,
      });
      if (mane) k.blob(0.5, 0.85, 0.8, top[0] - 0.1, top[1], z, 0x8a5426, PLAIN);
    }
    return k;
  },
  trebuchet() {
    const k = new Kit();
    for (const z of [-1.8, 1.8]) {
      k.beam([-5, 0.3, z], [5, 0.3, z], 0.5, WOOD, PLAIN)
        .beam([-3.6, 0.3, z], [0, 8, z], 0.45, WOOD, PLAIN)
        .beam([3.6, 0.3, z], [0, 8, z], 0.45, WOOD, PLAIN)
        .beam([-1.9, 4, z], [1.9, 4, z], 0.3, WOOD, PLAIN);
    }
    k.beam([0, 8, -2.2], [0, 8, 2.2], 0.4, 0x5a4636, PLAIN).beam([2.6, 5.4, 0], [-7.4, 15.4, 0], 0.5, 0x8a6442, PLAIN);
    k.box(2.6, 2.6, 2.6, 2.8, 2.4, 0, 0x6b5a48, PLAIN).beam([-7.4, 15.4, 0], [-9, 13.4, 0], 0.1, 0xd8c6a4, PLAIN);
    return k.blob(0.6, 0.6, 0.6, -9.2, 13, 0, 0x85837f, PLAIN);
  },
  gooseTower() {
    const k = new Kit()
      .cylinder(3.4, 15, 0, 0, 0, BRICK, {}, { top: 0.96, sides: 18 })
      .cylinder(3.6, 1.1, 0, 14.6, 0, 0x9c4530, {}, { sides: 18 })
      .cone(3, 6, 0, 15.7, 0, COPPER, { snow: 0.4 }, 14);
    for (const [y, x] of [
      [3, 0],
      [7, 0.8],
      [11, -0.6],
    ])
      k.box(0.6, 1.6, 0.4, x, y, 3.25, GLASS, LIT);
    // The goose
    k.blob(0.75, 0.42, 0.4, 0, 22.3, 0, GOLD, PLAIN)
      .beam([0.5, 22.4, 0], [0.8, 23.3, 0], 0.2, GOLD, PLAIN)
      .blob(0.3, 0.2, 0.2, 0.95, 23.35, 0, GOLD, PLAIN)
      .beam([0, 21.5, 0], [0, 22.2, 0], 0.14, GOLD, PLAIN);
    ruin(k, 7.6, 2, 5, 2.6, 5, 0x9c5a44);
    return k;
  },
  cliffChurch() {
    const k = new Kit();
    church({ wall: 0xe4dfd2, towers: [[0, -1.4, 4.4, 9.5, 0]], long: 9, w: 5, h: 4.4 }, k).roof(
      4.4,
      2.6,
      4.4,
      0,
      9.5,
      -1.4,
      TILE,
      0xe4dfd2
    );
    // The chancel used to be here. Now it is all chalk and sea.
    for (let i = 0; i < 9; i++)
      k.blob(2.2, 1 + (i % 3) * 0.5, 1.6, (i - 4) * 2, -0.4, -11 - (i % 2), 0xf4f3ec, { snow: 0 });
    return k;
  },
  littleBoy() {
    const k = new Kit()
      .cylinder(2, 0.8, 0, 0, 0, 0x9d9a94, {}, { sides: 14 })
      .cylinder(1.7, 0.1, 0, 0.75, 0, 0x4f8fb0, PLAIN, { sides: 14 })
      .cylinder(0.6, 1.9, 0, 0.8, 0, 0x8d8a84);
    figure(k, BRONZE, { y: 2.7, size: 0.75 });
    for (let i = 0; i < 6; i++)
      k.beam(
        [0, 3.4 - i * i * 0.07, 0.2 + i * 0.2],
        [0, 3.4 - (i + 1) ** 2 * 0.07, 0.4 + i * 0.2],
        0.05,
        0xcfe8f2,
        PLAIN
      );
    return k;
  },
  shellHouse() {
    const k = new Kit()
      .box(10, 3.6, 7, 0, 0, 0, 0xd9cdb8)
      .roof(10, 3, 7, 0, 3.6, 0, 0x6b4a3a, 0xd9cdb8, { across: true });
    const shells = [0xf4e6d0, 0xe8b8a0, 0xf7f4ec, 0xc99a7a, 0x9fb8bf];
    for (let i = 0; i < 260; i++) {
      const [u, v] = [(i * 0.618) % 1, (i * 0.3247) % 1];
      const hex = shells[i % 5];
      if (i % 3) k.blob(0.16, 0.16, 0.1, -4.9 + u * 9.8, 0.2 + v * 3.2, 3.52, hex, PLAIN);
      else k.blob(0.1, 0.16, 0.16, i % 2 ? 5.02 : -5.02, 0.2 + v * 3.2, -3.4 + u * 6.8, hex, PLAIN);
    }
    for (const x of [-3, 3])
      k.box(1.3, 1.4, 0.3, x, 1.1, 3.55, WHITE, PLAIN).box(1.1, 1.2, 0.34, x, 1.2, 3.56, GLASS, LIT);
    k.box(1, 2.2, 0.34, 0, 0, 3.55, 0x24558b, PLAIN);
    // A giant snail shell by the door
    for (let i = 0; i < 16; i++)
      k.blob(
        0.28 + i * 0.045,
        0.28 + i * 0.045,
        0.45,
        7.2 + Math.cos(i * 0.62) * i * 0.075,
        1.2 + Math.sin(i * 0.62) * i * 0.075,
        4,
        shells[i % 4],
        PLAIN
      );
    return k;
  },
  womanOnCart() {
    const k = new Kit().box(3, 0.7, 2.2, 0, 0, 0, 0x8d8a84);
    for (const z of [-0.7, 0.7]) {
      for (let i = 0; i < 12; i++)
        k.beam(
          [Math.cos(i * 0.5236) * 0.5, 1.2 + Math.sin(i * 0.5236) * 0.5, z],
          [Math.cos((i + 1) * 0.5236) * 0.5, 1.2 + Math.sin((i + 1) * 0.5236) * 0.5, z],
          0.1,
          0x4a4238,
          PLAIN
        );
    }
    k.box(1.4, 0.2, 1.2, 0, 1.6, 0, 0x4a4238, PLAIN).box(0.5, 0.4, 0.5, 0, 1.8, 0, 0x4a4238, PLAIN);
    k.beam([0, 2.1, -0.1], [0, 3.6, -0.07], 0.2, 0x4a4238, PLAIN)
      .beam([0, 2.1, 0.1], [0, 3.6, 0.07], 0.2, 0x4a4238, PLAIN)
      .box(0.42, 1.2, 0.24, 0, 3.5, 0, 0x4a4238, PLAIN);
    for (const x of [-0.27, 0.27]) k.beam([x, 4.6, 0], [x * 1.1, 3.2, 0], 0.1, 0x4a4238, PLAIN);
    return k.blob(0.17, 0.27, 0.2, 0, 5, 0, 0x4a4238, PLAIN);
  },
  utzonTower() {
    const k = new Kit();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      k.beam([Math.cos(a) * 5, 0, Math.sin(a) * 5], [Math.cos(a) * 1.5, 11, Math.sin(a) * 1.5], 0.9, 0xd8d4c8, PLAIN);
    }
    k.cylinder(0.7, 11, 0, 0, 0, 0xd8d4c8, PLAIN)
      .cylinder(4.4, 0.5, 0, 9.4, 0, 0xc8c4b8, {}, { sides: 3 })
      .cone(4.4, 9.6, 0, 9.9, 0, 0x8f8a80, { snow: 0.5 }, 3);
    return k;
  },
  trollFountain() {
    const k = new Kit()
      .cylinder(3.4, 0.7, 0, 0, 0, 0x8d8a84, {}, { sides: 18 })
      .cylinder(3, 0.1, 0, 0.65, 0, 0x4f8fb0, PLAIN, { sides: 18 })
      .blob(1.4, 1.1, 1.2, 0, 0.7, 0, 0x7b7a78);
    const hex = 0x3c5a4c;
    k.blob(0.85, 1.1, 0.8, 0, 2.6, -0.1, hex, PLAIN)
      .blob(0.52, 0.5, 0.55, 0.1, 3.8, 0.35, hex, PLAIN)
      .blob(0.16, 0.16, 0.45, 0.1, 3.75, 0.95, hex, PLAIN);
    for (const s of [1, -1]) {
      k.beam([s * 0.6, 3.2, 0], [s * 1.35, 2, 0.6], 0.3, hex, PLAIN).beam(
        [s * 1.35, 2, 0.6],
        [s * 0.9, 1.4, 1.2],
        0.24,
        hex,
        PLAIN
      );
      k.beam([s * 0.5, 2, 0.2], [s * 0.9, 1.6, 0.9], 0.4, hex, PLAIN).blob(
        0.12,
        0.35,
        0.12,
        0.1 + s * 0.5,
        4.15,
        0.25,
        hex,
        PLAIN
      );
    }
    for (let i = 0; i < 6; i++)
      k.beam(
        [Math.cos(i) * 2.5, 0.7, Math.sin(i) * 2.5],
        [Math.cos(i) * 1.7, 2, Math.sin(i) * 1.7],
        0.07,
        0xcfe8f2,
        PLAIN
      );
    return k;
  },
  ladyFromSea() {
    const k = new Kit().box(3, 1, 3, 0, -0.4, 0, 0x8d8a84);
    k.cylinder(1.3, 4.6, 0, 0.6, 0, 0xf4f3ec, {}, { top: 0.5, sides: 12 });
    for (const s of [1, -1]) {
      k.blob(0.72, 1.2, 0.6, 0, 5.3, s * 0.3, 0xf4f3ec, PLAIN).blob(0.42, 0.52, 0.42, 0, 6.9, s * 0.3, 0xf4f3ec, PLAIN);
      k.beam([-0.6, 5.9, s * 0.3], [-1.5, 4.8, s * 1], 0.3, 0xf4f3ec, PLAIN).beam(
        [0.6, 5.9, s * 0.3],
        [1.5, 4.8, s * 1],
        0.3,
        0xf4f3ec,
        PLAIN
      );
    }
    for (let i = 0; i < 40; i++) {
      const [a, y] = [i * 2.4, 0.9 + (i / 40) * 3.8];
      const r = 1.3 - ((y - 0.6) / 4.6) * 0.62;
      k.blob(0.13, 0.13, 0.13, Math.cos(a) * r, y, Math.sin(a) * r, [0x2f7fc4, GOLD, 0x2f9e8f, 0xc8202f][i % 4], PLAIN);
    }
    return k;
  },
  duneLight() {
    const k = squareLight(13, 0xf0ece0, { hut: false });
    for (const [x, z, r, h] of [
      [-6, -1, 6, 3.4],
      [6, 0, 5.4, 2.6],
      [0, -5, 6, 3],
      [-1, 4, 4, 1],
    ])
      k.blob(r, h, r * 0.7, x, -0.2, z, 0xe9d6a4, PLAIN);
    return k;
  },
  kites() {
    const k = new Kit();
    const tie = (x, y, z) => k.beam([x * 0.4, 0, 3], [x, y, z], 0.04, 0x5d5a57, PLAIN);
    for (const [x, y, hex, tail] of [
      [-7, 8, 0xc8202f, 0xf3c81e],
      [-1.5, 11, 0x24558b, 0xe8622a],
      [6, 9, 0x2f9e4f, 0xd2232f],
    ]) {
      const p = [
        [x, y + 1.7, 0],
        [x - 1.1, y + 0.3, 0],
        [x, y - 1.4, 0],
        [x + 1.1, y + 0.3, 0],
      ];
      k.quad(...p, hex, PLAIN).quad(...p.slice().reverse(), tail, PLAIN);
      for (let i = 0; i < 6; i++)
        k.blob(0.2, 0.14, 0.06, x + Math.sin(i) * 0.4, y - 1.8 - i * 0.5, 0, i % 2 ? hex : tail, PLAIN);
      tie(x, y - 1.2, 0);
    }
    // An octopus
    k.blob(1.6, 1.4, 1.3, 2.4, 6.4, -1, 0xe57b9f, PLAIN)
      .blob(0.25, 0.3, 0.12, 1.8, 6.7, 0.15, WHITE, PLAIN)
      .blob(0.25, 0.3, 0.12, 2.9, 6.7, 0.15, WHITE, PLAIN);
    for (let i = 0; i < 8; i++)
      k.beam([1.2 + i * 0.35, 5.6, -1], [0.3 + i * 0.6, 3 + (i % 3) * 0.5, -1.4], 0.22, 0xe57b9f, PLAIN);
    tie(2.4, 5.2, -1);
    // and a fish
    k.blob(1.7, 0.8, 0.5, -4.4, 5, -1, 0xf28a1e, PLAIN).triangles(
      [-6, 5, -1, -7.2, 5.9, -1, -7.2, 4.1, -1, -6, 5, -1, -7.2, 4.1, -1, -7.2, 5.9, -1],
      0xf28a1e,
      PLAIN
    );
    tie(-4.4, 4.3, -1);
    for (const x of [-3, -0.6, 0.9, 2.4])
      figure(k, RAINBOW[Math.abs(Math.round(x * 2))], { x, z: 3.2, size: 0.9, arm: true });
    return k;
  },
  hifi() {
    const k = new Kit();
    for (const x of [-5, 5]) {
      k.box(2.2, 9, 2, x, 0, 0, 0xb9bdc0).box(1.9, 8.5, 0.1, x, 0.25, 1, 0x22252b, PLAIN);
      for (const [y, r] of [
        [2, 0.8],
        [4.4, 0.7],
        [6.4, 0.45],
        [7.7, 0.3],
      ])
        k.blob(r, r, 0.22, x, y, 1.05, 0x5d6168, PLAIN).blob(r * 0.35, r * 0.35, 0.3, x, y, 1.1, 0xb9bdc0, PLAIN);
    }
    k.box(6, 1.3, 2.6, 0, 0, 0, 0x7a4a2a, PLAIN)
      .box(6, 0.15, 2.7, 0, 1.3, 0, 0xc9ced1)
      .cylinder(1, 0.15, -1.3, 1.45, 0, 0x1c1c1e, PLAIN, { sides: 18 })
      .cylinder(0.25, 0.18, -1.3, 1.47, 0, 0xc8202f, PLAIN);
    return k.beam([0.4, 1.7, -0.8], [-0.8, 1.7, 0.4], 0.1, 0xc9ced1, PLAIN);
  },
  murals() {
    const k = new Kit();
    [-7, 0, 7].forEach((x, i) => {
      const h = [6, 7.4, 5.4][i];
      k.box(5.6, h, 8, x, 0, 0, 0xf1e3c4).roof(5.6, 3, 8, x, h, 0, TILE, 0xf1e3c4, { over: 0.05 });
      for (let n = 0; n < 15; n++) {
        const [u, v] = [((n * 0.618) % 1) - 0.5, (n * 0.37) % 1];
        const s = 0.5 + (n % 4) * 0.28;
        const at = [x + u * 3.6, 0.9 + v * (h - 1.6), 4.02];
        if ((n + i) % 3) k.blob(s, s, 0.06, ...at, RAINBOW[(n * 3 + i) % 10], PLAIN);
        else k.box(s * 1.7, s * 1.2, 0.12, at[0], at[1] - s * 0.6, 4.02, RAINBOW[(n * 3 + i) % 10], PLAIN);
      }
    });
    return k;
  },
  orsted: () => statue(),
  sharks() {
    const k = new Kit();
    const grey = 0x6f7f8a;
    const fin = (x, z, s) =>
      k.triangles(
        [
          x - s,
          0.4,
          z,
          x + s * 0.5,
          0.4,
          z,
          x - s * 0.6,
          0.4 + s * 1.5,
          z,
          x + s * 0.5,
          0.4,
          z,
          x - s,
          0.4,
          z,
          x - s * 0.6,
          0.4 + s * 1.5,
          z,
        ],
        grey,
        PLAIN
      );
    fin(-5, 1, 1);
    fin(5.4, 2, 0.8);
    fin(-3, -3, 0.7);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const r = 0.25 + Math.sin(Math.PI * (0.15 + t * 0.72)) * 0.75;
      k.blob(0.75, r, r * 0.85, -1.6 + t * 3.6, 0.6 + t * 4.6, 0, grey, PLAIN).blob(
        0.6,
        r * 0.7,
        r * 0.8,
        -1.5 + t * 3.7,
        0.35 + t * 4.5,
        0.06,
        0xdfe6ea,
        PLAIN
      );
    }
    k.triangles([-0.6, 3.2, 0, 0.9, 4.2, 0, -1.4, 5.2, 0, 0.9, 4.2, 0, -0.6, 3.2, 0, -1.4, 5.2, 0], grey, PLAIN).blob(
      0.1,
      0.12,
      0.7,
      2,
      5.2,
      0,
      0x1c1c1e,
      PLAIN
    );
    for (let i = 0; i < 12; i++)
      k.blob(0.22, 0.3, 0.22, -1.6 + Math.cos(i) * 1.4, 0.5 + (i % 3) * 0.4, Math.sin(i * 2) * 1.1, WHITE, PLAIN);
    return k;
  },
  egeskov() {
    const k = new Kit();
    hallHouse(k, 13, 9, 4.2, 0, 1.4, BRICK, TILE, 3);
    hallHouse(k, 13, 9, 4.2, 0, -2.8, BRICK, TILE, 3);
    for (const x of [-7, 7])
      k.cylinder(2, 11, x, -0.6, 1.4, BRICK, {}, { sides: 14 })
        .cone(2.3, 5, x, 10.4, 1.4, SLATE, { snow: 0.5 }, 14)
        .box(0.6, 1.4, 0.2, x, 7.4, 3.35, GLASS, LIT);
    tower(k, 2.6, 13, 0, 3.8, BRICK, { spire: 4, roof: SLATE });
    return k.box(14, 0.8, 9, 0, -0.6, -0.6, 0x8d877c);
  },
  hammershus() {
    const k = new Kit();
    for (const [x, z, r, h] of [
      [0, -1, 12, 3.2],
      [-7, 1, 6, 2],
      [7, 1, 6, 2],
    ])
      k.blob(r, h, r * 0.7, x, -0.2, z, 0x7d8a5a);
    const start = k.position.length;
    ruin(k, -2, -1, 6, 10, 6, 0x9c5a44);
    ruin(k, 5.4, 0, 5, 5, 5, 0x8d877c);
    ruin(k, -7.6, 0.6, 3.6, 4, 4, 0x8d877c);
    for (let i = start + 1; i < k.position.length; i += 3) k.position[i] += 2.2;
    return k;
  },
  kalo() {
    const k = new Kit().blob(9, 2.4, 6, 0, -0.4, 0, GRASS);
    const start = k.position.length;
    ruin(k, 0, 0, 5.4, 8.5, 5.4, 0xa8604a);
    ruin(k, 5.4, 1, 3, 1.5, 3, 0x8d877c);
    for (let i = start + 1; i < k.position.length; i += 3) k.position[i] += 1.4;
    return k;
  },
  sandSculpture() {
    const k = new Kit();
    const [sand, dark] = [0xe3c88e, 0xcfae70];
    k.blob(8, 2, 4, 0, -0.2, 0, dark, PLAIN);
    for (const [x, z, w, h] of [
      [-4.6, 0, 2.4, 5],
      [4.6, 0, 2.4, 5.6],
      [0, -1, 3.4, 7.4],
      [-2.2, 1.4, 1.6, 3.8],
      [2.2, 1.4, 1.6, 4.1],
    ]) {
      k.cylinder(w / 2, h, x, 0, z, sand, PLAIN, { top: 0.82, sides: 10 }).cone(
        w * 0.62,
        w * 0.95,
        x,
        h,
        z,
        dark,
        PLAIN,
        10
      );
      for (let i = 0; i < 6; i++)
        k.box(
          0.28,
          0.4,
          0.28,
          x + Math.cos(i * 1.047) * w * 0.42,
          h - 0.1,
          z + Math.sin(i * 1.047) * w * 0.42,
          sand,
          PLAIN
        );
    }
    // A dragon round the bottom
    for (let i = 0; i < 18; i++)
      k.blob(
        0.75,
        0.6 + Math.sin(i * 0.9) * 0.3,
        0.6,
        -7.6 + i * 0.85,
        0.9 + Math.sin(i * 0.7) * 0.7,
        3.4,
        i % 2 ? sand : dark,
        PLAIN
      );
    return k.blob(0.9, 0.7, 0.7, 7.9, 1.7, 3.5, sand, PLAIN).cone(0.18, 0.7, 7.6, 2.2, 3.5, dark, PLAIN);
  },
  hanstholm() {
    const k = new Kit()
      .cylinder(3, 13, 0, 0, 0, 0xf4f1e6, {}, { top: 0.86, sides: 8 })
      .cylinder(3, 0.5, 0, 13, 0, 0x9c2f24, {}, { sides: 8 });
    k.cylinder(1.9, 2.6, 0, 13.5, 0, 0xffe9b0, { glow: 2.2, snow: 0 }).cone(2.3, 1.7, 0, 16.1, 0, 0x9c2f24);
    hallHouse(k, 12, 3, 4, 0, -4.6, 0xf4f1e6, TILE, 2);
    for (const x of [-7.4, 7.4])
      k.blob(3, 1.6, 2.6, x, 0, 1.4, GRASS)
        .box(3.4, 1.5, 2.4, x, 0, 2.6, 0x9a9992)
        .box(2, 0.35, 0.1, x, 0.8, 3.82, 0x1c1c1e, PLAIN);
    return k;
  },
  blavand: () => squareLight(14, 0xf7f4ec),
  cannons() {
    const k = new Kit();
    for (const x of [-4.4, 0, 4.4]) {
      k.beam([x, 1.5, -1.6], [x, 2.3, 2.6], 0.75, 0x2b2f34, PLAIN)
        .blob(0.5, 0.5, 0.4, x, 1.45, -1.7, 0x2b2f34, PLAIN)
        .box(1.4, 0.7, 2.8, x, 0.6, -0.6, 0x8a4a35, PLAIN);
      for (const s of [1, -1]) {
        for (let i = 0; i < 12; i++)
          k.beam(
            [x + s, 0.9 + Math.sin(i * 0.5236) * 0.85, Math.cos(i * 0.5236) * 0.85],
            [x + s, 0.9 + Math.sin((i + 1) * 0.5236) * 0.85, Math.cos((i + 1) * 0.5236) * 0.85],
            0.2,
            0x5a4636,
            PLAIN
          );
        for (let i = 0; i < 6; i++)
          k.beam(
            [x + s, 0.9, 0],
            [x + s, 0.9 + Math.sin(i * 1.047) * 0.85, Math.cos(i * 1.047) * 0.85],
            0.1,
            0x5a4636,
            PLAIN
          );
      }
      for (const [dx, dy] of [
        [-0.35, 0.25],
        [0.35, 0.25],
        [0, 0.8],
      ])
        k.blob(0.34, 0.34, 0.34, x + 2.1 + dx, dy, 1, 0x2b2f34, PLAIN);
    }
    return k;
  },
  fredensborg() {
    const k = new Kit().box(9, 9, 9, 0, 0, 0, WHITE);
    pyramid(k, 9.4, 3, 0, 9, 0, COPPER);
    k.box(3, 4.4, 3, 0, 9.6, 0, WHITE).cone(2.4, 4, 0, 14, 0, COPPER, { snow: 0.4 }, 8);
    for (const y of [1.2, 4, 6.8]) windows(k, 8.6, y, 4.5);
    for (const s of [1, -1]) {
      hallHouse(k, 5.6, 5, 5, s * 7.3, 0, WHITE, TILE, 2.4);
      for (const z of [4.5]) k.box(0.6, 0.9, 0.6, s * 4.2, 9, z, WHITE);
    }
    return k;
  },
  graasten() {
    const k = new Kit();
    hallHouse(k, 17, 5.4, 5.5, 0, 0, WHITE, SLATE, 3.4);
    for (const s of [1, -1])
      k.box(3.6, 7.2, 6.2, s * 7.6, 0, 0, WHITE)
        .cone(2.9, 3, s * 7.6, 7.2, 0, SLATE, {}, 4)
        .box(0.9, 1.4, 0.1, s * 7.6, 4.6, 3.1, GLASS, LIT);
    return k.box(3, 2.4, 0.3, 0, 5, 2.8, WHITE).box(1.4, 2.6, 0.2, 0, 0, 2.8, 0x2f5a35, PLAIN);
  },
  sunfish() {
    const k = new Kit();
    hallHouse(k, 17, 5, 7, 0, -6, 0x8fb0bf, SLATE, 1.6);
    k.box(9, 3.4, 0.2, 0, 0.9, -2.45, 0x2f7fa8, { glow: 0.8, snow: 0 });
    const grey = 0x8a9aa2;
    k.box(1.2, 1.4, 1.2, 0, 0, 2, 0x8d8a84)
      .blob(2.3, 2, 0.6, 0, 3.4, 2, grey, PLAIN)
      .blob(0.4, 1.9, 0.5, -1.9, 3.4, 2, 0x6f7f88, PLAIN);
    k.triangles(
      [-1.5, 4.8, 2, -0.3, 5.1, 2, -1.7, 7.4, 2, -0.3, 5.1, 2, -1.5, 4.8, 2, -1.7, 7.4, 2],
      grey,
      PLAIN
    ).triangles([-1.5, 2, 2, -1.7, 0, 2, -0.3, 1.7, 2, -1.7, 0, 2, -1.5, 2, 2, -0.3, 1.7, 2], grey, PLAIN);
    return k.blob(0.22, 0.22, 0.1, 1.5, 3.9, 2.45, 0x1c1c1e, PLAIN).blob(0.2, 0.14, 0.2, 2.3, 3.2, 2, 0x5d6b74, PLAIN);
  },
  blueCube() {
    const k = new Kit().box(9, 9, 9, 0, 0, 0, 0x1f7fd0, { glow: 0.2, snow: 0.8 });
    for (let i = 1; i < 6; i++)
      k.box(0.1, 9, 9.1, -4.5 + i * 1.5, 0, 0, 0x3a96e0, PLAIN).box(9.1, 0.1, 9.1, 0, i * 1.5, 0, 0x3a96e0, PLAIN);
    k.cylinder(0.2, 6, 9, 0, 1, 0x8d8a84, PLAIN)
      .beam([6.4, 7, 1], [11.6, 5, 1], 0.2, 0xc8202f, PLAIN)
      .blob(0.6, 0.6, 0.6, 6.4, 7, 1, GOLD, PLAIN);
    return k.blob(0.6, 0.6, 0.6, 11.6, 5, 1, GOLD, PLAIN);
  },
  planets() {
    const k = new Kit()
      .box(1.4, 1.4, 1.4, -8, 0, 0, 0x8d8a84)
      .blob(2.6, 2.6, 2.6, -8, 3.8, 0, 0xf3b81e, { glow: 1.4, snow: 0 });
    for (const [x, r, hex] of [
      [-4, 0.3, 0x9a9992],
      [-2.7, 0.45, 0xe0b069],
      [-1.2, 0.5, 0x2f7fc4],
      [0.3, 0.38, 0xc0563a],
      [2.6, 1.15, 0xd8a878],
      [5.8, 0.95, 0xe3c88e],
      [8.4, 0.65, 0x8fc8d0],
      [10.2, 0.62, 0x3a5fc0],
    ]) {
      k.cylinder(0.12, 2.2, x, 0, 0, 0x5d5a57, PLAIN).blob(r, r, r, x, 2.2 + r, 0, hex, PLAIN);
      if (r === 0.95)
        for (let i = 0; i < 16; i++)
          k.beam(
            [x + Math.cos(i * 0.3927) * 1.7, 3.15 + Math.cos(i * 0.3927) * 0.4, Math.sin(i * 0.3927) * 1.7],
            [
              x + Math.cos((i + 1) * 0.3927) * 1.7,
              3.15 + Math.cos((i + 1) * 0.3927) * 0.4,
              Math.sin((i + 1) * 0.3927) * 1.7,
            ],
            0.16,
            0xc9a86a,
            PLAIN
          );
    }
    return k;
  },
  moravian() {
    const k = new Kit();
    hallHouse(k, 17, 6, 8, 0, 0, 0xe6cf8e, TILE, 4.4);
    k.box(2.2, 3, 2.2, 0, 9.6, 0, WHITE).cone(1.8, 2.8, 0, 12.6, 0, COPPER, {}, 8);
    for (const x of [-4, 4]) k.box(1.4, 2.8, 0.2, x, 0, 4, 0x2f5a35, PLAIN);
    return k;
  },
  stadium() {
    const k = new Kit().box(13, 0.2, 8.4, 0, 0, 0, 0x4f9a3f);
    for (const x of [-6.4, 0, 6.4]) k.box(0.12, 0.05, 8.2, x, 0.2, 0, WHITE, PLAIN);
    for (const [w, d, x, z, turn] of [
      [15, 3, 0, -6.4, 0],
      [15, 3, 0, 6.4, 0],
      [3, 9.6, -8.6, 0, 1],
      [3, 9.6, 8.6, 0, 1],
    ]) {
      for (let i = 0; i < 4; i++) {
        const out = Math.sign(turn ? x : z) * (i - 1.5) * 0.75;
        k.box(
          turn ? 0.75 : w,
          0.8 + i * 0.75,
          turn ? d : 0.75,
          x + (turn ? out : 0),
          0,
          z + (turn ? 0 : out),
          i % 2 ? 0xf3d02a : 0x1f4fae,
          { snow: 0.5 }
        );
      }
      k.box(turn ? 3.2 : w, 0.25, turn ? d : 3.2, x, 5.2, z, 0xdfe3e6);
    }
    for (const x of [-10, 10])
      for (const z of [-7.8, 7.8])
        k.box(0.3, 9, 0.3, x, 0, z, 0xb9c2c6, PLAIN).box(1.6, 1, 0.3, x, 9, z, 0xfff3c8, { glow: 2, snow: 0 });
    return k;
  },
  haderslev() {
    const k = church({ wall: BRICK, towers: [], long: 19, w: 8, h: 10 });
    for (const x of [-1.8, 0, 1.8]) k.box(0.9, 6.6, 0.12, x, 2, 0.02, GLASS, LIT);
    return k.box(1.6, 2, 1.6, 0, 14.4, -8, COPPER).cone(1.3, 5, 0, 16.2, -8, COPPER, {}, 8);
  },
  ringsted: () => abbey({}),
  soro: () => abbey({ wall: 0xb0583f, tall: 9.6, spire: 9 }),
  maribo: () => abbey({ wall: 0xa8503c, tall: 10, spire: 8 }),
  tranekaer() {
    const k = new Kit().blob(12, 3, 7, 0, -0.6, 0, GRASS);
    const start = k.position.length;
    hallHouse(k, 13, 7, 6, 0, 0, 0xb8432f, TILE, 3.4);
    tower(k, 4, 11, -5.4, 2.6, 0xb8432f, { spire: 5 });
    for (let i = start + 1; i < k.position.length; i += 3) k.position[i] += 1.6;
    return k;
  },
  whiteMill: () => build.windmill(WHITE),
  farmMuseum() {
    const k = new Kit().append(build.windmill().shift(-6, 0, -3));
    k.box(11, 2.4, 4.6, 5, 0, 0, 0xf1e3c4).roof(11, 3.4, 4.6, 5, 2.4, 0, 0x9a8253, 0xf1e3c4, {
      across: true,
      over: 0.3,
    });
    for (let i = 0; i <= 8; i++) k.box(0.18, 2.4, 0.14, -0.4 + i * 1.35, 0, 2.3, 0x3b2a20, PLAIN);
    for (const x of [1.2, 3.4, 7.4, 9.4]) k.box(0.7, 0.9, 0.16, x, 0.9, 2.32, GLASS, LIT);
    return k.box(0.9, 1.9, 0.16, 5.4, 0, 2.32, 0x2f5a35, PLAIN);
  },
});

export const buildLandmark = (key) => build[key]();

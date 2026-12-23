import { Kit, Skyline } from "./kit.js";

// The pictogram on the real sign, measured from a photo: left and right edges, eaves and peak. 0 is the middle of it.
// Multiply by UNIT to get the tangent of the angle it is seen at.
const UNIT = 0.0055 / 3.2;
const PICTOGRAM = {
  nave: { from: -217, to: -144, eaves: 38, peak: 72 },
  porch: { from: -146, to: -128, eaves: 28 },
  tower: { from: -130, to: -85, eaves: 74, peak: 148 },
  hall: { from: -61, to: 31, eaves: 55, peak: 78 },
  arcade: { from: 29, to: 52, eaves: 27 },
  cottage: { from: 50, to: 111, eaves: 30, peak: 55 },
  warehouse: { from: 135, to: 218, eaves: 72, peak: 115 },
};

// The two gaps in the pictogram are streets, running straight away from you
export const GAPS = [-73 * UNIT, 123 * UNIT];
export const EDGE = 0.43; // how wide the town opens, as a tangent, with a road round the outside

export const CANAL = { near: -109, far: -117 };
export const SHORE = -144;
const ROWS = [
  { z: -80, depth: 6.5 },
  { z: -91, depth: 6 },
  { z: -102, depth: 6.5 },
  { z: -124.5, depth: 6.5 },
  { z: -135, depth: 6 },
];

const WALLS = [0xe9b44c, 0xd9693f, 0xb8422f, 0xf1e3c4, 0xf4efe4, 0x7fa3b5, 0xdb8f7a, 0x8fa978, 0xe7c678, 0xc65d3b, 0x5f8a9b, 0xeed9d0];
const TILES = [0xb5472f, 0xa63d2a, 0xc2573a, 0x8f3a2b, 0x4b5058];
const DOORS = [0x1f4e4a, 0x7a1f22, 0x24406b, 0x2f5a35, 0x3a2a22];
const HULLS = [0xf3f0e8, 0x1f4d78, 0xb23a2c, 0x2c6b57, 0xe0a83a];
const TIMBER = 0x3b2a20;
const GLASS = 0x34495a;
const FRAME = 0xf7f4ec;

export const PAPER = { ink: 1 };
const HARD = { snow: 0 };
// No eaves on the buildings in the pictogram: you could see past the walls below them
const FLUSH = { over: 0 };

// The same name always builds the same town
export function randomFrom(text) {
  let h = 1779033703 ^ text.length;
  for (const char of text) {
    h = Math.imul(h ^ char.codePointAt(0), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  const random = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.between = (low, high) => low + random() * (high - low);
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.chance = (p) => random() < p;
  return random;
}

// A window on the front (side 1) or back (side -1) of a wall at z
function window_(kit, random, x, y, z, w, h, side = 1) {
  const glow = random.chance(0.62) ? random.between(0.5, 1.15) : 0;
  kit.box(w + 0.18, h + 0.18, 0.05, x, y - 0.09, z, FRAME, HARD);
  kit.box(w, h, 0.05, x, y, z + 0.03 * side, GLASS, { glow, snow: 0 });
  kit.box(0.06, h, 0.05, x, y, z + 0.045 * side, FRAME, HARD);
  kit.box(w, 0.06, 0.05, x, y + h * 0.6, z + 0.045 * side, FRAME, HARD);
}

function windowRow(kit, random, w, y, z, side, { step = 1.5, size = [0.75, 1.15], door = false, x = 0 } = {}) {
  const count = Math.max(1, Math.floor((w - 0.5) / step));
  const doorAt = door ? Math.floor(random() * count) : -1;
  for (let i = 0; i < count; i++) {
    const at = x + (i - (count - 1) / 2) * step;
    if (i === doorAt) {
      kit.box(1.05, 2.1, 0.06, at, 0, z, FRAME, HARD);
      kit.box(0.85, 1.95, 0.08, at, 0, z + 0.03 * side, random.pick(DOORS), HARD);
      kit.box(1.2, 0.14, 0.5, at, 0, z + 0.2 * side, 0x8d8a84);
    } else {
      window_(kit, random, at, y, z, ...size, side);
    }
  }
}

function timbering(kit, w, h, z, side) {
  const at = z + 0.02 * side;
  const count = Math.round(w / 1.1);
  for (let i = 0; i <= count; i++) kit.box(0.13, h, 0.08, -w / 2 + 0.07 + (i * (w - 0.14)) / count, 0, at, TIMBER, HARD);
  for (const y of [0, h * 0.5, h - 0.13]) kit.box(w, 0.13, 0.08, 0, y, at, TIMBER, HARD);
}

const STOREY = 2.45;

// The outside of a house, cheap enough to try in many places
function houseOutline({ w, d, floors, pitch }) {
  const kit = new Kit();
  const h = floors * STOREY + 0.3;
  kit.box(w, h, d, 0, 0, 0, 0).roof(w, pitch, d, 0, h, 0, 0, 0, { across: true });
  return kit;
}

function house(random, { w, d, floors, pitch }) {
  const kit = new Kit();
  const h = floors * STOREY + 0.3;
  const wall = random.pick(WALLS);
  const roof = random.pick(TILES);
  const timbered = floors <= 2 && random.chance(0.3);
  kit.box(w, h, d, 0, 0, 0, wall).roof(w, pitch, d, 0, h, 0, roof, wall, { across: true });
  if (!timbered) kit.box(w + 0.02, 0.35, d + 0.06, 0, 0, 0, 0x5d5a57, HARD);
  for (const side of [1, -1]) {
    const z = (d / 2) * side;
    if (timbered) timbering(kit, w, h, z, side);
    for (let floor = 0; floor < floors; floor++) {
      windowRow(kit, random, w, floor * STOREY + 0.95, z, side, { door: floor === 0 });
    }
    // Skylights
    if (random.chance(0.55)) {
      const slope = pitch / (d / 2);
      const [near, far] = [d * 0.36, d * 0.22];
      const y = (z_) => h + 0.17 + (d / 2 - z_) * slope;
      for (let x = -w / 2 + 1; x < w / 2 - 0.8; x += 1.9) {
        const p = [x - 0.35 * side, y(near), near * side];
        const q = [x + 0.35 * side, y(near), near * side];
        const r = [x + 0.35 * side, y(far), far * side];
        const s = [x - 0.35 * side, y(far), far * side];
        kit.quad(p, q, r, s, GLASS, { glow: random.chance(0.5) ? 0.9 : 0, snow: 0 });
      }
    }
  }
  return kit;
}

function tree(random, size, fx) {
  const kit = new Kit();
  const green = random.pick([0x4f7a3a, 0x5d8a42, 0x436b35, 0x6d9448]);
  kit.cylinder(size * 0.05, size * 0.5, 0, 0, 0, 0x5a4636, { ...fx, snow: 0 }, { sides: 6 });
  kit.blob(size * 0.27, size * 0.3, size * 0.27, 0, size * 0.62, 0, green, fx);
  kit.blob(size * 0.2, size * 0.2, size * 0.2, size * 0.16, size * 0.5, size * 0.06, green, fx);
  kit.blob(size * 0.18, size * 0.18, size * 0.18, -size * 0.15, size * 0.52, -size * 0.08, green, fx);
  return kit;
}

function boat(random) {
  const kit = new Kit();
  const hull = random.pick(HULLS);
  const long = random.between(4, 6);
  const top = [];
  const keel = [];
  for (const [x, z] of [[-0.5, 0.2], [-0.2, 0.25], [0.2, 0.22], [0.5, 0], [0.2, -0.22], [-0.2, -0.25], [-0.5, -0.2]]) {
    top.push([x * long, 0.35, z * long * 0.75]);
    keel.push([x * long * 0.85, -0.6, z * long * 0.45]);
  }
  top.forEach((p, i) => {
    const j = (i + 1) % top.length;
    kit.quad(keel[i], keel[j], top[j], p, hull, HARD);
    kit.triangles([0, 0.3, 0, ...p, ...top[j]], 0xb98a55);
  });
  kit.box(long * 0.35, 0.5, long * 0.17, -long * 0.08, 0.3, 0, 0xf4efe4);
  const mast = random.between(3.4, 5.4);
  kit.cylinder(0.05, mast, long * 0.12, 0.3, 0, 0xd8c6a4, HARD, { sides: 5 });
  kit.beam([long * 0.12, 1.15, 0], [-long * 0.38, 1.15, 0], 0.07, 0xd8c6a4, HARD);
  if (random.chance(0.45)) {
    const [m, y] = [long * 0.12 - 0.08, 1.25];
    const sail = [m, y, 0, m, mast * 0.95, 0, -long * 0.36, y, 0];
    const back = [m, y, 0, -long * 0.36, y, 0, m, mast * 0.95, 0];
    kit.triangles([...sail, ...back], random.pick([0xf7f1e1, 0xb5472f, 0xf7f1e1]), HARD);
  }
  return kit;
}

function lampPost() {
  return new Kit()
    .cylinder(0.07, 3, 0, 0, 0, 0x26332f, HARD, { sides: 6 })
    .cylinder(0.24, 0.4, 0, 3, 0, 0xfff0cf, { glow: 1.6, snow: 0 }, { top: 0.7, sides: 6 })
    .cone(0.32, 0.22, 0, 3.4, 0, 0x26332f, {}, 6);
}

// A pølsevogn: the hot dog wagon in every Danish square
function hotDogWagon() {
  const kit = new Kit();
  kit.box(3, 1.75, 1.5, 0, 0.45, 0, 0xc8202f).box(3.1, 0.3, 1.6, 0, 1.95, 0, 0xf7f4ec);
  kit.box(2.2, 0.8, 0.06, 0, 1.1, 0.75, 0xffe2a8, { glow: 1.2, snow: 0 });
  for (let i = 0; i < 8; i++) {
    const x = -1.3 + i * 0.35;
    kit.quad([x, 1.85, 1.6], [x + 0.35, 1.85, 1.6], [x + 0.35, 2.3, 0.78], [x, 2.3, 0.78], i % 2 ? 0xc8202f : 0xf7f4ec);
  }
  for (const x of [-0.9, 0.9]) kit.cylinder(0.35, 0.2, x, 0.1, 0.8, 0x222222, HARD, { sides: 10 });
  // The sausage on the roof, in its bun
  kit.box(1.5, 0.25, 0.5, 0, 2.25, 0, 0xe0b069, HARD).box(1.9, 0.22, 0.22, 0, 2.42, 0, 0xb23a1e, HARD);
  return kit;
}

function stall(random) {
  const kit = new Kit();
  const stripe = random.pick([0x2f6b57, 0xc8202f, 0x24558b, 0xe0a83a]);
  kit.box(2.2, 0.9, 1, 0, 0, 0, 0x8a6442, HARD);
  for (const x of [-1.05, 1.05]) kit.box(0.08, 2.2, 0.08, x, 0, 0.5, 0x8a6442, HARD);
  for (let i = 0; i < 6; i++) {
    const x = -1.2 + i * 0.4;
    kit.quad([x, 2.1, 0.8], [x + 0.4, 2.1, 0.8], [x + 0.4, 2.6, -0.5], [x, 2.6, -0.5], i % 2 ? stripe : 0xf7f4ec);
  }
  for (let i = 0; i < 7; i++) {
    kit.blob(0.15, 0.15, 0.15, -0.9 + i * 0.3, 1, 0.1, random.pick([0xd9693f, 0xe9b44c, 0x6d9448, 0xb8422f]), HARD);
  }
  return kit;
}

export function christmasTree(height) {
  const kit = new Kit();
  kit.cylinder(0.2, height * 0.15, 0, 0, 0, 0x4a3626, HARD, { sides: 6 });
  for (let i = 0; i < 5; i++) {
    const t = i / 5;
    kit.cone(height * 0.27 * (1 - t * 0.8), height * 0.32, 0, height * (0.1 + t * 0.68), 0, 0x22512f, { snow: 0.7 }, 9);
  }
  for (let i = 0; i < 70; i++) {
    const t = i / 70;
    const angle = i * 2.4;
    const r = height * 0.265 * (1 - t * 0.93);
    const fx = { glow: 2.2, snow: 0 };
    kit.blob(0.09, 0.09, 0.09, Math.cos(angle) * r, height * (0.13 + t * 0.8), Math.sin(angle) * r, 0xffd98a, fx);
  }
  kit.blob(0.24, 0.24, 0.24, 0, height * 0.99, 0, 0xffe08a, { glow: 2.5, snow: 0 });
  return kit;
}

function windmill() {
  const kit = new Kit();
  kit.cylinder(2.3, 1.8, 0, 0, 0, 0xf4efe4, {}, { top: 0.95, sides: 8 });
  kit.cylinder(2.1, 5, 0, 1.8, 0, 0x6b5a48, {}, { top: 0.62, sides: 8 });
  kit.blob(1.4, 1.1, 1.4, 0, 6.9, 0, 0x3a3f45);
  kit.cylinder(2.9, 0.15, 0, 1.8, 0, 0x8a6442, {}, { sides: 8 });
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + 0.55;
    const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
    const hub = [0, 7, 1.7];
    kit.beam(hub, [cx * 3.9, 7 + cy * 3.9, 1.7], 0.12, FRAME, HARD);
    for (const s of [0.9, 1.7, 2.5, 3.3]) {
      const [x, y] = [cx * s, 7 + cy * s];
      kit.beam([x, y, 1.7], [x - cy * 0.8, y + cx * 0.8, 1.7], 0.08, FRAME, HARD);
    }
  }
  return kit;
}

// The buildings on the sign itself. Each one turns to face you, so its sides stay hidden behind its front.
function landmarks(random) {
  const kits = [];
  const place = ({ from, to }, away) => {
    const u = ((from + to) / 2) * UNIT;
    const kit = new Kit().at(u * away, 0, -away, -Math.atan(u));
    kits.push(kit);
    const scale = UNIT * away * Math.hypot(1, u);
    return { kit, w: (to - from) * UNIT * away * Math.cos(Math.atan(u)), up: (height) => height * scale };
  };
  const spots = {};
  const churchWall = random.pick([0xf4efe4, 0xf4efe4, 0xa9452f]);
  const churchRoof = random.pick([0xa63d2a, 0x4b5058]);

  {
    const { kit, w, up } = place(PICTOGRAM.nave, 64);
    const [h, peak, d] = [up(PICTOGRAM.nave.eaves), up(PICTOGRAM.nave.peak), 15];
    kit.box(w, h, d, 0, 0, -d / 2, churchWall);
    kit.roof(w, peak - h, d, 0, h, -d / 2, churchRoof, churchWall, FLUSH);
    const lit = { glow: 1.1, snow: 0 };
    for (let i = 0; i < 4; i++) {
      for (const side of [1, -1]) {
        kit.box(0.08, 2.2, 0.9, (w / 2) * side, 1.2, -2.3 - i * 3.4, 0x6f8fae, lit);
        kit.box(0.4, h - 0.6, 0.5, (w / 2 - 0.12) * side, 0, -0.6 - i * 3.4, churchWall);
      }
    }
    for (const x of [-1.5, 1.5]) kit.box(0.8, 2.3, 0.08, x, 1.4, 0.02, 0x6f8fae, lit);
    kit.box(1.5, 1.5, 0.08, 0, h + 0.5, 0.02, 0x8fae6f, lit);
    kit.box(1.3, 2.4, 0.12, 0, 0, 0.02, 0x4a2a1c, HARD);
  }
  {
    const { kit, w, up } = place(PICTOGRAM.porch, 64.5);
    kit.box(w, up(PICTOGRAM.porch.eaves), 6, 0, 0, -3, churchWall);
  }
  {
    const { kit, w, up } = place(PICTOGRAM.tower, 64);
    const [h, peak] = [up(PICTOGRAM.tower.eaves), up(PICTOGRAM.tower.peak)];
    kit.box(w, h, w, 0, 0, -w / 2, churchWall);
    const spire = 0x5fa08a;
    const [r, tip] = [w / 2, [0, peak, -w / 2]];
    const corner = [[-r, h, 0], [r, h, 0], [r, h, -w], [-r, h, -w]];
    corner.forEach((p, i) => kit.triangles([...p, ...corner[(i + 1) % 4], ...tip], spire, { snow: 0.25 }));
    for (const [x, z, turn] of [[0, 0.03, 0], [r + 0.03, -r, 1], [-r - 0.03, -r, 1], [0, -w - 0.03, 0]]) {
      const size = (s) => (turn ? [0.08, s, s] : [s, s, 0.08]);
      kit.box(...size(1.7), x, h - 2.3, z, 0x22384f, HARD);
      kit.box(...size(1.35), x * 1.01, h - 2.12, z * 1.2, 0xf8f0d8, { glow: 1, snow: 0 });
      const out = turn ? [x * 1.03, 0] : [0, z + 0.06 * Math.sign(z + 1)];
      kit.box(...(turn ? [0.06, 0.6, 0.1] : [0.1, 0.6, 0.06]), out[0], h - 1.45, turn ? -r : out[1], 0x22384f, HARD);
      for (const y of [1.2, 3.2]) kit.box(...(turn ? [0.08, 1.2, 0.5] : [0.5, 1.2, 0.08]), x, y, z, 0x31485c, HARD);
    }
    spots.spire = { x: PICTOGRAM.tower.from * 0.5 * UNIT * 64 + PICTOGRAM.tower.to * 0.5 * UNIT * 64, y: peak, z: -66 };
  }
  {
    const { kit, w, up } = place(PICTOGRAM.hall, 61);
    const [h, peak, d] = [up(PICTOGRAM.hall.eaves), up(PICTOGRAM.hall.peak), 9];
    const wall = random.pick([0xe9b44c, 0xc65d3b, 0xf1e3c4, 0x7fa3b5]);
    kit.box(w, h, d, 0, 0, -d / 2, wall);
    const [l, r, inset] = [-w / 2 + up(17), w / 2 - up(11), d * 0.3];
    const roof = random.pick(TILES);
    const low = [[-w / 2, h, 0], [w / 2, h, 0], [w / 2, h, -d], [-w / 2, h, -d]];
    const high = [[l, peak, -inset], [r, peak, -inset], [r, peak, -d + inset], [l, peak, -d + inset]];
    low.forEach((p, i) => kit.quad(p, low[(i + 1) % 4], high[(i + 1) % 4], high[i], roof));
    kit.quad(...high, roof);
    for (const [z, side] of [[0, 1], [-d, -1]]) {
      windowRow(kit, random, w - 0.4, 0.9, z, side, { step: 1.55, size: [0.85, 1.45], door: true });
      windowRow(kit, random, w - 0.4, 3.4, z, side, { step: 1.55, size: [0.85, 1.6] });
    }
    kit.box(w + 0.04, 0.16, d + 0.08, 0, 2.85, -d / 2, FRAME);
  }
  {
    const { kit, w, up } = place(PICTOGRAM.arcade, 60);
    kit.box(w, up(PICTOGRAM.arcade.eaves), 4, 0, 0, -2, 0xc65d3b);
    kit.box(w * 0.6, 1.9, 0.08, 0, 0.1, 0.02, 0xffd89a, { glow: 1.1, snow: 0 });
  }
  {
    const { kit, w, up } = place(PICTOGRAM.cottage, 56);
    const [h, peak, d] = [up(PICTOGRAM.cottage.eaves), up(PICTOGRAM.cottage.peak), 8];
    const wall = random.pick([0xf1e3c4, 0xe9b44c, 0xd9693f]);
    kit.box(w, h, d, 0, 0, -d / 2, wall);
    kit.roof(w, peak - h, d, 0, h, -d / 2, random.pick([0xb5472f, 0x9a8253]), wall, FLUSH);
    timbering(kit, w, h, 0, 1);
    windowRow(kit, random, w - 0.35, 0.95, 0, 1, { door: true });
    window_(kit, random, 0, h + 0.35, 0, 0.7, 0.9);
    for (const side of [1, -1]) {
      for (const z of [-1.8, -4, -6.2]) {
        kit.box(0.08, 1.1, 0.8, (w / 2) * side, 1, z, GLASS, { glow: 0.9, snow: 0 });
      }
    }
  }
  {
    const { kit, w, up } = place(PICTOGRAM.warehouse, 60);
    const [h, peak, d] = [up(PICTOGRAM.warehouse.eaves), up(PICTOGRAM.warehouse.peak), 13];
    const wall = random.pick([0xa9452f, 0xb8553a, 0x8f3a2b]);
    kit.box(w, h, d, 0, 0, -d / 2, wall);
    kit.roof(w, peak - h, d, 0, h, -d / 2, random.pick([0x4b5058, 0x8f3a2b]), wall, FLUSH);
    const hatch = random.pick([0x2f5a35, 0x24406b, 0x1f4e4a]);
    for (const [z, side] of [[0, 1], [-d, -1]]) {
      for (let y = 0.4; y < peak - 2.4; y += 2.35) {
        kit.box(1.3, 1.8, 0.1, 0, y, z, hatch, HARD);
        // As many windows as fit under the slope of the gable
        const half = (w / 2) * Math.min(1, (peak - y - 1.6) / (peak - h));
        const room = [-2.9, -1.7, 1.7, 2.9].filter((x) => Math.abs(x) + 0.5 < half);
        for (const x of room) window_(kit, random, x, y + 0.35, z, 0.65, 1.05, side);
      }
      kit.box(0.2, 0.2, 1, 0, peak - 1.4, z + 0.4 * side, TIMBER, HARD);
    }
    for (const side of [1, -1]) {
      for (let y = 0.8; y < h - 1.4; y += 2.35) {
        for (let z = -1.6; z > -d + 0.8; z -= 2) {
          const glow = random.chance(0.5) ? 0.9 : 0;
          kit.box(0.08, 1.05, 0.7, (w / 2) * side, y, z, GLASS, { glow, snow: 0 });
        }
      }
    }
  }
  return { kits, spots };
}

// Rectangles on the ground that are already taken
class Plots {
  taken = [];
  free(x, z, w, d) {
    return !this.taken.some((t) => Math.abs(x - t.x) < (w + t.w) / 2 && Math.abs(z - t.z) < (d + t.d) / 2);
  }
  take(x, z, w, d) {
    this.taken.push({ x, z, w, d });
  }
}

function countryside(kit, random) {
  const crops = [0xe8cf3a, 0xe8cf3a, 0xd9c27a, 0x86a94e, 0x6f9a45, 0x9bb65a, 0xa98a5c];
  const inTown = (x, z) => z < -28 && Math.abs(x) < EDGE * -z + 14;
  const [w, d] = [34, 29];
  for (let i = -8; i <= 8; i++) {
    for (let j = -4; j < 7; j++) {
      const [x, z] = [i * w + (((j % 2) + 2) % 2) * 9, 28 - j * d];
      const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, b]) => [x + (a * w) / 2, z + (b * d) / 2]);
      if (corners.some(([cx, cz]) => inTown(cx, cz) || cz < SHORE + 4)) continue;
      if (Math.abs(x) < w / 2 + 5) continue;
      kit.patch(x - w / 2 + 0.8, z - d / 2 + 0.8, x + w / 2 - 0.8, z + d / 2 - 0.8, 0.03, random.pick(crops), PAPER);
      for (let k = -w / 2; k < w / 2; k += 3.4) {
        if (random.chance(0.45)) {
          kit.append(paperTree(random, x + k, z + d / 2 + random.between(-0.5, 0.5), random.between(2, 5)));
        }
      }
      if (random.chance(0.16)) farm(kit, random, x, z);
    }
  }
  // A few woods
  for (let i = 0; i < 9; i++) {
    const side = random.chance(0.5) ? 1 : -1;
    const [cx, cz] = [side * random.between(95, 230), random.between(-120, 20)];
    for (let k = 0; k < 26; k++) {
      const [x, z] = [cx + random.between(-10, 10), cz + random.between(-8, 8)];
      if (!inTown(x, z)) kit.append(paperTree(random, x, z, random.between(5, 9)));
    }
  }
  // Trees along the road in from the sign
  for (let z = -12; z > -36; z -= 4) {
    for (const side of [1, -1]) {
      kit.append(paperTree(random, side * (5.6 + -z * 0.42), z, random.between(3.6, 5)));
    }
  }
}

function paperTree(random, x, z, size) {
  const kit = tree(random, size, PAPER);
  return moved(kit, x, z, 0);
}

// A finished kit, put somewhere else
function moved(kit, x, z, yaw = 0, y = 0) {
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  for (let i = 0; i < kit.position.length; i += 3) {
    const [px, pz] = [kit.position[i], kit.position[i + 2]];
    kit.position[i] = px * cos + pz * sin + x;
    kit.position[i + 1] += y;
    kit.position[i + 2] = pz * cos - px * sin + z;
    const [nx, nz] = [kit.normal[i], kit.normal[i + 2]];
    kit.normal[i] = nx * cos + nz * sin;
    kit.normal[i + 2] = nz * cos - nx * sin;
  }
  return kit;
}

// Four white wings round a yard
function farm(kit, random, x, z) {
  const thatch = 0x9a8253;
  kit.at(x, 0, z, random.between(-0.3, 0.3));
  for (const [w, d, px, pz, across] of [[14, 4.5, 0, -6, true], [14, 4.5, 0, 6, true], [4.5, 8, -5, 0, false], [4.5, 8, 5, 0, false]]) {
    kit.box(w, 2.4, d, px, 0, pz, 0xf4efe4, PAPER);
    // Roofs have no ink option of their own, so mark them as paper afterwards
    const start = kit.fx.length;
    kit.roof(w, 2.6, d, px, 2.4, pz, thatch, 0xf4efe4, { across });
    for (let i = start; i < kit.fx.length; i += 3) kit.fx[i] = 1;
  }
  kit.at();
}

function ground(kit) {
  const pavement = { ink: 1, snow: 0.75 };
  const road = { ink: 1, snow: 0.3 };
  // The town floor, opening out from the square to the sea, cut by the canal
  const floor = (near, far) => {
    const [n, f] = [EDGE * -near + 5, EDGE * -far + 5];
    kit.quad([-n, 0.04, near], [n, 0.04, near], [f, 0.04, far], [-f, 0.04, far], 0xbdb3a3, pavement);
  };
  floor(-40, CANAL.near);
  floor(CANAL.far, SHORE);
  const street = (z, depth, y = 0.07) => {
    const w = EDGE * -z + 2;
    kit.patch(-w, z - depth / 2, w, z + depth / 2, y, 0x77736e, road);
  };
  street(-47, 3.4);
  for (const z of [-85.7, -96.5, -129.7]) street(z, 3);
  for (const u of [...GAPS, -EDGE, EDGE]) {
    for (const [near, far] of [[-47, CANAL.near], [CANAL.far, -139]]) {
      const [n, f, w] = [u * -near, u * -far, 1.2];
      kit.quad([n - w, 0.1, near], [n + w, 0.1, near], [f + w, 0.1, far], [f - w, 0.1, far], 0x77736e, road);
    }
    // A bridge over the canal
    const [n, f] = [u * -CANAL.near, u * -CANAL.far];
    const deck = 0.1;
    kit.quad([n - 1.6, deck, CANAL.near + 0.5], [n + 1.6, deck, CANAL.near + 0.5], [f + 1.6, deck, CANAL.far - 0.5], [f - 1.6, deck, CANAL.far - 0.5], 0x8d8a84, road);
    for (const side of [-1.6, 1.6]) {
      kit.beam([n + side, 1, CANAL.near], [f + side, 1, CANAL.far], 0.1, 0x2f5a35, { ink: 1, snow: 0.5 });
      kit.beam([n + side, -0.1, CANAL.near], [f + side, -0.1, CANAL.far], 0.35, 0x8d8a84, PAPER);
      for (let t = 0; t <= 1; t += 0.125) {
        kit.box(0.07, 1, 0.07, n + side + (f - n) * t, 0, CANAL.near + (CANAL.far - CANAL.near) * t, 0x2f5a35, { ink: 1, snow: 0 });
      }
    }
  }
  // The road out to the sign, with its cycle paths
  kit.patch(-2.4, -48, 2.4, 900, 0.09, 0x5f5e60, road);
  for (const side of [1, -1]) kit.patch(side * 3.4 - 0.7, -46, side * 3.4 + 0.7, 900, 0.09, 0xa4543f, road);
  for (let z = 260; z > -44; z -= 3) kit.patch(-0.08, z - 1.3, 0.08, z, 0.12, 0xf7f4ec, road);
  // Quays
  for (const [z, side] of [[CANAL.near, -1], [CANAL.far, 1]]) {
    const w = 64;
    kit.box(w * 2, 1.2, 0.5, 0, -1.1, z + 0.25 * -side, 0x8d877c, { ink: 1, snow: 0.8 });
  }
}

export function buildTown(name) {
  const random = randomFrom(name.toLocaleLowerCase("da"));
  const skyline = new Skyline();
  const plots = new Plots();
  const town = new Kit();
  const jul = new Kit();
  const { kits, spots } = landmarks(random);
  for (const kit of kits) skyline.add(kit);
  const landmarkKit = kits.reduce((all, kit) => all.append(kit), new Kit());
  town.append(landmarkKit);
  for (const { from, to } of Object.values(PICTOGRAM)) {
    plots.take(((from + to) / 2) * UNIT * 67, -67, (to - from) * UNIT * 72 + 1.5, 17);
  }

  // Put something down if the sign can't give it away
  const settle = (kit, x, z, yaw = 0, y = 0, into = town) => {
    moved(kit, x, z, yaw, y);
    if (!skyline.hides(kit)) return false;
    into.append(kit);
    return true;
  };

  // Terraces of houses. Go along each street trying the tallest house that stays hidden, then lower ones.
  const chimneys = [];
  let houses = 0;
  for (const { z, depth } of ROWS) {
    let x = -EDGE * -z;
    while (x < EDGE * -z) {
      let w = random.between(4.6, 7.4);
      const tallest = random.pick([2, 3, 3, 4]);
      let built = false;
      for (let floors = tallest; floors >= 1 && !built; floors--) {
        const plan = { w: floors === 1 ? Math.min(w, 5.5) : w, d: depth - random.between(0, 0.6), floors, pitch: random.between(1.7, 2.7) };
        const centre = x + plan.w / 2;
        if (!skyline.hides(moved(houseOutline(plan), centre, z))) continue;
        town.append(moved(house(random, plan), centre, z));
        const h = floors * STOREY + 0.3 + plan.pitch;
        const chimney = new Kit().box(0.6, 1.5, 0.6, 0, h - 0.8, 0, 0x9c4a35).box(0.7, 0.15, 0.7, 0, h + 0.7, 0, 0x5d5a57);
        const cx = centre + random.between(-0.3, 0.3) * plan.w;
        if (settle(chimney, cx, z)) chimneys.push([cx, h + 0.9, z]);
        plots.take(centre, z, plan.w, depth);
        x += plan.w;
        houses++;
        built = true;
      }
      if (!built) x += 0.35;
    }
  }

  // One-offs: try spots until one is hidden
  const find = (make, spot, { room = 2, tries = 500, yaw = () => 0, y = 0, into, count = 1, apart = 0 } = {}) => {
    const found = [];
    for (let i = 0; i < tries && found.length < count; i++) {
      const [x, z] = spot();
      if (room && !plots.free(x, z, room, room)) continue;
      if (found.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < apart)) continue;
      if (!settle(make(), x, z, yaw(), y, into)) continue;
      if (room) plots.take(x, z, room, room);
      found.push([x, z]);
    }
    return found;
  };
  const inSquare = () => [random.between(-18, 21), random.between(-57, -50)];
  const anywhere = () => {
    const z = random.between(-142, -50);
    return [random.between(-EDGE, EDGE) * -z, z];
  };
  const offRoad = (spot) => () => {
    for (;;) {
      const [x, z] = spot();
      const onRoad = [-47, -85.7, -96.5, -129.7].some((r) => Math.abs(z - r) < 2.4) || (z < CANAL.near + 2 && z > CANAL.far - 2);
      const inGap = [...GAPS, -EDGE, EDGE].some((u) => Math.abs(x - u * -z) < 2);
      if (!onRoad && !inGap) return [x, z];
    }
  };

  const treeSpot = [];
  for (let height = 8.5; height > 4 && !treeSpot.length; height -= 0.5) {
    treeSpot.push(...find(() => christmasTree(height), inSquare, { room: 4.5, into: jul, tries: 120 }));
  }
  find(windmill, offRoad(() => [random.between(-40, 50), random.between(-141, -118)]), { room: 5, tries: 900 });
  const flagpole = (h) => () => new Kit().cylinder(0.07, h, 0, 0, 0, FRAME, HARD, { sides: 6 }).blob(0.14, 0.14, 0.14, 0, h, 0, 0xe0b040, HARD);
  const flags = find(flagpole(6.6), offRoad(anywhere), { room: 1.5, count: 9, tries: 900, apart: 12 }).map(([x, z]) => [x, 6.4, z]);
  find(hotDogWagon, inSquare, { room: 3.6 });
  find(() => stall(random), inSquare, { room: 3, count: 5, yaw: () => random.between(-0.2, 0.2) });
  const lamps = find(lampPost, offRoad(anywhere), { room: 1.2, count: 60, tries: 2500, apart: 6 });
  find(() => tree(random, random.between(3, 6.5), {}), offRoad(anywhere), { room: 2.4, count: 70, tries: 1500 });
  find(() => boat(random), () => [random.between(-50, 50), random.between(CANAL.far + 2, CANAL.near - 2)], {
    room: 5.2, count: 16, tries: 900, y: -0.55, yaw: () => (random.chance(0.5) ? 0 : Math.PI),
  });

  // Braided paper hearts, strung over the streets for Christmas
  for (const u of GAPS) {
    for (const away of [58, 79, 91, 102]) {
      const [half, y] = [away * 0.0195, 4.1];
      const at = (t) => [u * away + t * half, y - (1 - t * t) * 0.5, -away];
      for (let i = -4; i < 4; i++) jul.beam(at(i / 4), at((i + 1) / 4), 0.05, 0x2d5a3a, PAPER);
      for (const t of [-0.6, 0, 0.6]) {
        const [x, hy, z] = at(t);
        for (const s of [1, -1]) {
          jul.blob(0.17, 0.17, 0.07, x + s * 0.12, hy - 0.25, z, s > 0 ? 0xd2232f : 0xfaf6ee, { ink: 1, glow: 0.06, snow: 0 });
        }
        jul.cylinder(0.02, 0.42, x, hy - 0.69, z, 0xd2232f, { ink: 1, glow: 0.05, snow: 0 }, { top: 13, sides: 6 });
      }
    }
  }

  // Everything that isn't a building can be white on white: the ground, the fields and the trees out there
  const land = new Kit();
  ground(land);
  countryside(land, random);
  // A lighthouse at the end of a mole
  for (let i = 0; i < 16; i++) {
    land.blob(2, 1, 2, 78 + i * 0.9, -0.5, SHORE - i * 2.2, 0x7b7a78, PAPER);
  }
  land.at(92.5, 0.2, SHORE - 34);
  for (let i = 0; i < 4; i++) {
    land.cylinder(1.6 - i * 0.18, 2.2, 0, i * 2.2, 0, i % 2 ? 0xc8202f : 0xf7f4ec, { ink: 1, snow: 0 }, { top: 0.88 });
  }
  land.cylinder(0.8, 1.1, 0, 8.8, 0, 0xffe9b0, { ink: 1, glow: 2.2, snow: 0 }).cone(1.1, 0.9, 0, 9.9, 0, 0xc8202f, PAPER);

  return { town, jul, land, landmarks: landmarkKit, skyline, chimneys, flags, lamps, houses, spots, treeSpot: treeSpot[0], random };
}

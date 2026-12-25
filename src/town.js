import { GROWS, Kit, Skyline } from "./kit.js";
import { buildLand, tree } from "./land.js";
import { buildLandmark } from "./landmarks.js";
import { CANAL, EDGE, GAPS, HARD, PAPER, roadRoom, UNIT } from "./layout.js";
import { placeFor } from "./places.js";

// The pictogram on the real sign, measured from a photo: left and right edges, eaves and peak. 0 is the middle of it.
const PICTOGRAM = {
  nave: { from: -217, to: -144, eaves: 38, peak: 72 },
  porch: { from: -146, to: -128, eaves: 28 },
  tower: { from: -130, to: -85, eaves: 74, peak: 148 },
  hall: { from: -61, to: 31, eaves: 55, peak: 78 },
  arcade: { from: 29, to: 52, eaves: 27 },
  cottage: { from: 50, to: 111, eaves: 30, peak: 55 },
  warehouse: { from: 135, to: 218, eaves: 72, peak: 115 },
};

const ROWS = [
  { z: -80, depth: 6.5 },
  { z: -91, depth: 6 },
  { z: -102, depth: 6.5 },
  { z: -124.5, depth: 6.5 },
  { z: -135, depth: 6 },
];
const EXTRA_ROW = { z: -113, depth: 5.6 }; // where the canal would be, in towns without one

const WALLS = [
  0xe9b44c, 0xd9693f, 0xb8422f, 0xf1e3c4, 0xf4efe4, 0x7fa3b5, 0xdb8f7a, 0x8fa978, 0xe7c678, 0xc65d3b, 0x5f8a9b,
  0xeed9d0,
];
const TILES = [0xb5472f, 0xa63d2a, 0xc2573a, 0x8f3a2b, 0x4b5058];
const DOORS = [0x1f4e4a, 0x7a1f22, 0x24406b, 0x2f5a35, 0x3a2a22];
const HULLS = [0xf3f0e8, 0x1f4d78, 0xb23a2c, 0x2c6b57, 0xe0a83a];
const TIMBER = 0x3b2a20;
const GLASS = 0x34495a;
const FRAME = 0xf7f4ec;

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
  for (let i = 0; i <= count; i++)
    kit.box(0.13, h, 0.08, -w / 2 + 0.07 + (i * (w - 0.14)) / count, 0, at, TIMBER, HARD);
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

function house(random, { w, d, floors, pitch }, style = {}) {
  const kit = new Kit();
  const h = floors * STOREY + 0.3;
  const wall = random.pick(style.walls ?? WALLS);
  const roof = random.pick(style.roofs ?? TILES);
  const timbered = floors <= 2 && random.chance(style.timber ?? (style.walls ? 0 : 0.3));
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

function boat(random) {
  const kit = new Kit();
  const hull = random.pick(HULLS);
  const long = random.between(4, 6);
  const top = [];
  const keel = [];
  for (const [x, z] of [
    [-0.5, 0.2],
    [-0.2, 0.25],
    [0.2, 0.22],
    [0.5, 0],
    [0.2, -0.22],
    [-0.2, -0.25],
    [-0.5, -0.2],
  ]) {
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
    kit.blob(0.15, 0.15, 0.15, -0.9 + i * 0.3, 1, 0.1, random.pick([0xd9693f, 0xe9b44c, 0x6d9448, 0xb8422f]), {
      ...HARD,
      grows: GROWS.nothing,
    });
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

// A clock on the wall at z, showing the time in Denmark
function clock(kit, y, z) {
  const [hour, minute] = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Copenhagen",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format()
    .split(":")
    .map(Number);
  const at = (turn, radius, out) => [
    Math.sin(turn * Math.PI * 2) * radius,
    y + Math.cos(turn * Math.PI * 2) * radius,
    z + out,
  ];
  const disc = (radius, out, hex, fx) => {
    for (let i = 0; i < 24; i++)
      kit.triangles([0, y, z + out, ...at((i + 1) / 24, radius, out), ...at(i / 24, radius, out)], hex, fx);
  };
  disc(1.15, 0.02, 0x22384f, HARD);
  disc(0.98, 0.035, 0xf8f0d8, { glow: 1, snow: 0 });
  for (let i = 0; i < 12; i++)
    kit.beam(at(i / 12, 0.76, 0.04), at(i / 12, 0.9, 0.04), i % 3 ? 0.04 : 0.09, 0x22384f, HARD);
  kit.beam([0, y, z + 0.045], at((hour + minute / 60) / 12, 0.5, 0.045), 0.12, 0x22384f, HARD);
  kit.beam([0, y, z + 0.05], at(minute / 60, 0.78, 0.05), 0.07, 0x22384f, HARD);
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
    const corner = [
      [-r, h, 0],
      [r, h, 0],
      [r, h, -w],
      [-r, h, -w],
    ];
    corner.forEach((p, i) => kit.triangles([...p, ...corner[(i + 1) % 4], ...tip], spire, { snow: 0.25 }));
    // The same clock on all four sides: turn the tower round and build it again
    const u = ((PICTOGRAM.tower.from + PICTOGRAM.tower.to) / 2) * UNIT;
    const facing = -Math.atan(u);
    const middle = [u * 64 - Math.sin(facing) * r, -64 - Math.cos(facing) * r];
    for (let side = 0; side < 4; side++) {
      kit.at(middle[0], 0, middle[1], facing + (side * Math.PI) / 2);
      clock(kit, h - 1.7, r);
      for (const y of [1.2, 3.2]) kit.box(0.5, 1.2, 0.06, 0, y, r, 0x31485c, HARD);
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
    const low = [
      [-w / 2, h, 0],
      [w / 2, h, 0],
      [w / 2, h, -d],
      [-w / 2, h, -d],
    ];
    const high = [
      [l, peak, -inset],
      [r, peak, -inset],
      [r, peak, -d + inset],
      [l, peak, -d + inset],
    ];
    low.forEach((p, i) => kit.quad(p, low[(i + 1) % 4], high[(i + 1) % 4], high[i], roof));
    kit.quad(...high, roof);
    for (const [z, side] of [
      [0, 1],
      [-d, -1],
    ]) {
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
    for (const [z, side] of [
      [0, 1],
      [-d, -1],
    ]) {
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

// The nearest wall or roof straight to one side of a point (`way` is -1 for left and 1 for right), if there is one close by
function wallBeside({ position }, [x, y, z], way, reach = 7) {
  let nearest = reach;
  for (let i = 0; i < position.length; i += 9) {
    // Where does the line cross this triangle, seen from the side? Most are nowhere near, so rule those out first.
    const [z1, z2, z3] = [position[i + 2] - z, position[i + 5] - z, position[i + 8] - z];
    if ((z1 > 0 && z2 > 0 && z3 > 0) || (z1 < 0 && z2 < 0 && z3 < 0)) continue;
    const [y1, y2, y3] = [position[i + 1] - y, position[i + 4] - y, position[i + 7] - y];
    const [a, b, c] = [y2 * z3 - y3 * z2, y3 * z1 - y1 * z3, y1 * z2 - y2 * z1];
    const area = a + b + c;
    if (Math.abs(area) < 1e-6 || a * area < 0 || b * area < 0 || c * area < 0) continue;
    const away = ((a * position[i] + b * position[i + 3] + c * position[i + 6]) / area - x) * way;
    if (away > 0 && away < nearest) nearest = away;
  }
  return nearest < reach ? x + nearest * way : undefined;
}

// A string of them from x1 to x2, with the hearts themselves between `from` and `to`
function hearts(kit, [, y, z], x1, x2, from, to) {
  const [middle, half] = [(x1 + x2) / 2, (x2 - x1) / 2];
  const at = (t) => [middle + t * half, y - (1 - t * t) * 0.5, z];
  for (let i = -4; i < 4; i++) kit.beam(at(i / 4), at((i + 1) / 4), 0.05, 0x2d5a3a, PAPER);
  for (const end of [x1, x2]) kit.box(0.16, 0.16, 0.16, end, y - 0.08, z, 0x3a3f45, { ...PAPER, ...HARD });
  const [start, room] = [Math.max(x1, from) + 0.35, Math.min(x2, to) - Math.max(x1, from) - 0.7];
  const count = Math.max(2, Math.round(room * 0.75));
  for (let i = 0; i < count; i++) {
    const [x, hy] = at((start + (room * i) / (count - 1) - middle) / half);
    for (const s of [1, -1]) {
      kit.blob(0.17, 0.17, 0.07, x + s * 0.12, hy - 0.25, z, s > 0 ? 0xd2232f : 0xfaf6ee, {
        ink: 1,
        glow: 0.06,
        snow: 0,
      });
    }
    kit.cylinder(0.02, 0.42, x, hy - 0.69, z, 0xd2232f, { ink: 1, glow: 0.05, snow: 0 }, { top: 13, sides: 6 });
  }
}

// Where a landmark can stand and still be behind something: the warehouse on the right, or the hall in the middle
const SHADOWS = {
  right: ((PICTOGRAM.warehouse.from + PICTOGRAM.warehouse.to) / 2) * UNIT,
  middle: ((PICTOGRAM.hall.from + PICTOGRAM.hall.to) / 2) * UNIT,
};
// and where the few that are too wide for that go
const FAR_OFF = {
  svendborgBridge: [110, -0.7, -226, 1.1],
  littleBelt: [110, -0.7, -226, 1.1],
  oresundBridge: [20, -0.7, -330, 0.06],
  greatBelt: [10, -0.7, -330, -0.05],
  turbines: [0, 0, -190, 0],
  himmelbjerget: [10, -1, -318, 0],
};

export function buildTown(name) {
  const random = randomFrom(name.toLocaleLowerCase("da"));
  const place = { ...placeFor(name, random) };
  place.water = place.canal || place.setting === "river";
  const style = place.style ?? {};
  const skyline = new Skyline();
  const plots = new Plots();
  const town = new Kit();
  const jul = new Kit();
  const land = new Kit();
  const { kits, spots } = landmarks(random);
  for (const kit of kits) skyline.add(kit);
  const landmarkKit = kits.reduce((all, kit) => all.append(kit), new Kit());
  town.append(landmarkKit);
  for (const { from, to } of Object.values(PICTOGRAM)) {
    plots.take(((from + to) / 2) * UNIT * 67, -66, (to - from) * UNIT * 76 + 1, 22);
  }

  // Put something down if the sign can't give it away
  const settle = (kit, x, z, yaw = 0, y = 0, into = town) => {
    kit.shift(x, y, z, yaw);
    if (!skyline.hides(kit)) return false;
    into.append(kit);
    return true;
  };

  // One-offs: try spots until one is hidden, out of the traffic and not on top of something else. `r` is how much room
  // it needs all round.
  const obstacles = [];
  const find = (
    make,
    spot,
    { r = 1, tries = 500, yaw = () => 0, y = 0, into, count = 1, apart = 0, wet = false } = {}
  ) => {
    const found = [];
    for (let i = 0; i < tries && found.length < count; i++) {
      const [x, z] = spot();
      const room = typeof r === "function" ? r() : r;
      if (!plots.free(x, z, room * 2, room * 2)) continue;
      if (!wet && (roadRoom(x, z) < room || (place.water && z < CANAL.near + room && z > CANAL.far - room))) continue;
      if (found.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < apart)) continue;
      if (!settle(make(room), x, z, yaw(), y, into)) continue;
      plots.take(x, z, room * 2, room * 2);
      obstacles.push({ x, z, r: room });
      found.push([x, z]);
    }
    return found;
  };
  const inSquare = () => [random.between(-19, 22), random.between(-55, -49.5)];
  const anywhere = () => {
    const z = random.between(-143, -49);
    return [random.between(-EDGE, EDGE) * -z, z];
  };
  const inWater = () => [random.between(-46, 46), random.between(CANAL.far + 2, CANAL.near - 2)];

  // What the town is known for
  const seen = (kit, inTownCentre = false) => {
    const box = kit.bounds();
    const [x, z] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2];
    return {
      x,
      z,
      y: Math.max(0, box.min.y),
      w: box.max.x - box.min.x,
      d: box.max.z - box.min.z,
      h: box.max.y,
      inTownCentre,
    };
  };
  const standBehind = (key, order, afloat) => {
    for (const spot of order) {
      for (let away = place.bridge ? 161 : afloat ? 172 : 153; away < 186; away += 3) {
        const kit = buildLandmark(key);
        const { min, max } = kit.bounds();
        // Its nearest side goes at `away`
        if (settle(kit, SHADOWS[spot] * away - (min.x + max.x) / 2, -away - max.z, 0, afloat ? -0.7 : 0)) return kit;
      }
    }
    const kit = buildLandmark(key)
      .toPaper()
      .shift(SHADOWS[order[0]] * 165, afloat ? -0.7 : 0, -165);
    land.append(kit);
    return kit;
  };
  const farOff = (key) => {
    const [x, y, z, yaw] = FAR_OFF[key];
    const kit = buildLandmark(key).toPaper().shift(x, y, z, yaw);
    land.append(kit);
    return kit;
  };
  const { landmark, at } = place;
  if (at === "wide") {
    place.sight = seen(farOff(landmark));
  } else if (at === "square" || at === "river") {
    let kit;
    const make = () => (kit = buildLandmark(landmark));
    const spots_ =
      at === "square"
        ? find(make, inSquare, { r: 1.6, tries: 1500 })
        : find(make, () => [inWater()[0], -113], { r: 3.2, y: -0.7, wet: true, tries: 1500 });
    if (!spots_.length)
      land.append(
        make()
          .toPaper()
          .shift(at === "square" ? 8 : 30, at === "square" ? 0 : -0.7, at === "square" ? -51 : -113)
      );
    place.sight = seen(kit, true);
  } else {
    const kit = standBehind(landmark, at === "middle" ? ["middle", "right"] : ["right", "middle"], at === "water");
    place.sight = seen(kit);
    if (at !== "water") place.headland = place.sight;
  }
  if (place.wide) farOff(place.wide);
  if (place.vikings) {
    for (const x of [-22, -6]) {
      const kit = buildLandmark("longship");
      if (!settle(kit, x, -178, 0.3, -0.7)) land.append(kit.toPaper());
    }
  }

  // Terraces of houses. Go along each street trying the tallest house that stays hidden, then lower ones.
  const chimneys = [];
  let houses = 0;
  const heights = [2, 3, 3, 4].map((floors) =>
    style.floors === 4 ? Math.max(3, floors) : Math.min(style.floors ?? 4, floors)
  );
  for (const { z, depth } of place.water ? ROWS : [...ROWS, EXTRA_ROW]) {
    let x = -EDGE * -z + 3;
    while (x < EDGE * -z - 3) {
      const w = random.between(4.6, 7.4);
      const tallest = random.pick(heights);
      let built = false;
      for (let floors = tallest; floors >= 1 && !built; floors--) {
        const plan = {
          w: floors === 1 ? Math.min(w, 5.5) : w,
          d: depth - random.between(0, 0.6),
          floors,
          pitch: random.between(1.7, 2.7),
        };
        const centre = x + plan.w / 2;
        if (!skyline.hides(houseOutline(plan).shift(centre, 0, z))) continue;
        town.append(house(random, plan, style).shift(centre, 0, z));
        const h = floors * STOREY + 0.3 + plan.pitch;
        const chimney = new Kit()
          .box(0.6, 1.5, 0.6, 0, h - 0.8, 0, 0x9c4a35)
          .box(0.7, 0.15, 0.7, 0, h + 0.7, 0, 0x5d5a57);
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

  // Braided paper hearts, strung over the streets for Christmas, from one house to the one opposite
  for (const u of GAPS) {
    let last = 0;
    for (let away = 50; away < 136; away += 2) {
      if (away - last < 9) continue;
      const from = [u * away, 4.4, -away];
      const left = wallBeside(town, from, -1);
      const right = left !== undefined && wallBeside(town, from, 1);
      if (!right) continue;
      // Where the string is tied to a sloping roof, the hearts have to keep clear of the eaves
      const lower = [from[0], 3.1, -away];
      hearts(jul, from, left, right, wallBeside(town, lower, -1) ?? left, wallBeside(town, lower, 1) ?? right);
      last = away;
    }
  }

  const treeSpot = [];
  for (let height = 8.5; height > 4 && !treeSpot.length; height -= 0.5) {
    treeSpot.push(...find(() => christmasTree(height), inSquare, { r: height * 0.29, into: jul, tries: 150 }));
  }
  const flagpole = () =>
    new Kit().cylinder(0.07, 6.6, 0, 0, 0, FRAME, HARD, { sides: 6 }).blob(0.14, 0.14, 0.14, 0, 6.6, 0, 0xe0b040, HARD);
  const flags = find(flagpole, anywhere, { r: 0.4, count: 9, tries: 1500, apart: 12 }).map(([x, z]) => [x, 6.4, z]);
  find(hotDogWagon, inSquare, { r: 1.8 });
  find(() => stall(random), inSquare, { r: 1.5, count: 5, yaw: () => random.between(-0.2, 0.2) });
  // Stretches of pavement for people to stroll along, clear of the traffic, the houses and each other. Kept free of
  // whatever is put down after this, so nobody walks through a tree.
  const strolls = [];
  for (let i = 0; i < 6000 && strolls.length < 56; i++) {
    const z = i % 4 === 0 ? random.between(-55.5, -49.5) : random.between(-143, -76);
    const reach = random.between(0.8, 4);
    const x = random.between(-EDGE, EDGE) * -z;
    if (place.water && z < CANAL.near + 0.6 && z > CANAL.far - 0.6) continue;
    if (!plots.free(x, z, reach * 2 + 1.2, 1)) continue;
    let clear = true;
    for (let at = -reach; at <= reach + 0.3; at += 0.3) clear &&= roadRoom(x + at, z) > 0.4;
    if (!clear) continue;
    plots.take(x, z, reach * 2 + 1, 0.9);
    strolls.push({ x, z, reach });
  }

  const lamps = find(lampPost, anywhere, { r: 0.35, count: 60, tries: 4000, apart: 6 });
  find((r) => tree(random, r / 0.36, {}), anywhere, { r: () => random.between(1, 2.2), count: 60, tries: 4000 });
  if (place.water) {
    find(() => boat(random), inWater, {
      r: 2.6,
      count: 14,
      tries: 900,
      y: -0.55,
      wet: true,
      yaw: () => (random.chance(0.5) ? 0 : Math.PI),
    });
  }

  land.append(buildLand(random, place));
  return {
    place,
    town,
    jul,
    land,
    landmarks: landmarkKit,
    skyline,
    obstacles,
    strolls,
    chimneys,
    flags,
    lamps,
    houses,
    spots,
    treeSpot: treeSpot[0],
    random,
  };
}

import * as THREE from "three";

import { GROWS, Kit, plant } from "./kit.js";
import { CANAL, EDGE, GAPS, HARD, PAPER, SHORE, STREETS } from "./layout.js";

// The ground under the town and the country round it. All of it is white on white until the colour comes, so none of it
// needs hiding.

// How far away the sea starts, going from left to right
const COASTLINE = [
  [-600, 80],
  [-300, 122],
  [-190, 131],
  [-120, 150],
  [-66, 145],
  [70, 145],
  [120, 139],
  [210, 128],
  [330, 110],
  [600, 60],
];
const lakeOf = (place) => ({ z: place.at === "water" ? -213 : -238, rx: 150, rz: 48 });
const RIVER = 590;

const coast = (x) => {
  const i = COASTLINE.findIndex(([at]) => at >= x);
  const [[x1, y1], [x2, y2]] = [COASTLINE[Math.max(0, i - 1)], COASTLINE[Math.max(1, i)]];
  return -(y1 + ((x - x1) / (x2 - x1)) * (y2 - y1));
};

const inTown = (x, z) => z < -28 && z > SHORE - 6 && Math.abs(x) < EDGE * -z + 14;
const bySea = (place) => place.setting === "coast" || place.setting === "fjord";

// Is there dry land here, with nothing on it?
function isOpen(place, x, z) {
  if (inTown(x, z)) return false;
  if (bySea(place) && z < coast(x) + 4) return false;
  if (place.setting === "river" && z < CANAL.near + 6 && z > CANAL.far - 6) return false;
  const LAKE = lakeOf(place);
  if (place.setting === "lake" && Math.hypot(x / (LAKE.rx + 8), (z - LAKE.z) / (LAKE.rz + 8)) < 1) return false;
  return (
    !place.sight ||
    Math.abs(x - place.sight.x) > place.sight.w / 2 + 6 ||
    Math.abs(z - place.sight.z) > place.sight.d / 2 + 6
  );
}

export function grassGeometry(place) {
  const LAKE = lakeOf(place);
  // y here is distance from you, before it is laid flat
  const shape = new THREE.Shape();
  shape.moveTo(-600, -900);
  shape.lineTo(600, -900);
  if (bySea(place)) {
    const line = COASTLINE.slice().reverse();
    // Build the shore out under a landmark that needs somewhere to stand
    if (place.headland) {
      const { x, z, w, d } = place.headland;
      const [half, out] = [w / 2 + 4, -z + d / 2 + 4];
      const at = line.findIndex(([px]) => px <= 70) + 1;
      line.splice(
        at,
        0,
        [Math.min(69, x + half + 4), 145],
        [x + half, out - 5],
        [x + half - 5, out],
        [x - half + 5, out],
        [x - half, out - 5],
        [x - half - 4, 145]
      );
    }
    for (const point of line) shape.lineTo(...point);
  } else {
    shape.lineTo(600, 900);
    shape.lineTo(-600, 900);
  }
  const hole = (points) => shape.holes.push(new THREE.Path(points.map((p) => new THREE.Vector2(...p))));
  const wide = place.setting === "river" ? RIVER : 64;
  if (place.water)
    hole([
      [-wide, -CANAL.near],
      [wide, -CANAL.near],
      [wide, -CANAL.far],
      [-wide, -CANAL.far],
    ]);
  if (place.setting === "lake") {
    const points = [];
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const wobble = 1 + Math.sin(i * 1.9) * 0.05;
      points.push([Math.cos(angle) * LAKE.rx * wobble, -LAKE.z + Math.sin(angle) * LAKE.rz * wobble]);
    }
    hole(points);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1.4, bevelEnabled: false })
    .rotateX(-Math.PI / 2)
    .translate(0, -1.4, 0);
  const fx = new Float32Array(geometry.attributes.position.count * 3).map((_, i) => (i % 3 === 1 ? 0 : 1)); // paper, and snowy
  const grows = new Float32Array(geometry.attributes.position.count).fill(plant(GROWS.grass, 0));
  return geometry
    .setAttribute("fx", new THREE.BufferAttribute(fx, 3))
    .setAttribute("grows", new THREE.BufferAttribute(grows, 1));
}

export function tree(random, size, fx) {
  const kit = new Kit();
  const green = random.pick([0x4f7a3a, 0x5d8a42, 0x436b35, 0x6d9448]);
  const leaves = { ...fx, grows: plant(GROWS.leaves, size * 100) }; // the whole tree turns the same colour
  kit.cylinder(size * 0.05, size * 0.5, 0, 0, 0, 0x5a4636, { ...fx, snow: 0 }, { sides: 6 });
  kit.blob(size * 0.27, size * 0.3, size * 0.27, 0, size * 0.62, 0, green, leaves);
  kit.blob(size * 0.2, size * 0.2, size * 0.2, size * 0.16, size * 0.5, size * 0.06, green, leaves);
  kit.blob(size * 0.18, size * 0.18, size * 0.18, -size * 0.15, size * 0.52, -size * 0.08, green, leaves);
  return kit;
}

const paperTree = (random, x, z, size) => tree(random, size, PAPER).shift(x, 0, z);

// Four white wings round a yard
function farm(kit, random, x, z) {
  kit.at(x, 0, z, random.between(-0.3, 0.3));
  const start = kit.fx.length;
  for (const [w, d, px, pz, across] of [
    [14, 4.5, 0, -6, true],
    [14, 4.5, 0, 6, true],
    [4.5, 8, -5, 0, false],
    [4.5, 8, 5, 0, false],
  ]) {
    kit.box(w, 2.4, d, px, 0, pz, 0xf4efe4).roof(w, 2.6, d, px, 2.4, pz, 0x9a8253, 0xf4efe4, { across });
  }
  kit.toPaper(start).at();
}

function countryside(kit, random, place) {
  const inland = !bySea(place);
  const LAKE = lakeOf(place);
  const crops = [0xe8cf3a, 0xe8cf3a, 0xd9c27a, 0x86a94e, 0x6f9a45, 0x9bb65a, 0xa98a5c];
  const [w, d] = [34, 29];
  const spots = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [0, 0],
    [0, 1],
    [0, -1],
  ];
  for (let i = -8; i <= 8; i++) {
    for (let j = -4; j < (inland ? 13 : 7); j++) {
      const [x, z] = [i * w + (((j % 2) + 2) % 2) * 9, 28 - j * d];
      if (!spots.every(([a, b]) => isOpen(place, x + (a * w) / 2, z + (b * d) / 2))) continue;
      if (Math.abs(x) < w / 2 + 5 && z > -60) continue;
      kit.patch(x - w / 2 + 0.8, z - d / 2 + 0.8, x + w / 2 - 0.8, z + d / 2 - 0.8, 0.03, random.pick(crops), PAPER);
      for (let k = -w / 2; k < w / 2; k += 3.4) {
        if (random.chance(0.3))
          kit.append(paperTree(random, x + k, z + d / 2 + random.between(-0.5, 0.5), random.between(2, 5)));
      }
      if (random.chance(0.13)) farm(kit, random, x, z);
    }
  }
  const wood = (cx, cz, count, rx, rz) => {
    for (let k = 0; k < count; k++) {
      const [x, z] = [cx + random.between(-rx, rx), cz + random.between(-rz, rz)];
      if (isOpen(place, x, z) && Math.abs(x) > 12) kit.append(paperTree(random, x, z, random.between(5, 9)));
    }
  };
  for (let i = 0; i < 8; i++)
    wood((random.chance(0.5) ? 1 : -1) * random.between(95, 230), random.between(-120, 20), 22, 10, 8);
  if (inland) for (let i = 0; i < 9; i++) wood(random.between(-190, 190), random.between(-310, -165), 20, 13, 8);
  if (place.setting === "lake") {
    for (let i = 0; i < 150; i++) {
      const [angle, r] = [random() * Math.PI * 2, random.between(1.08, 1.3)];
      const [x, z] = [Math.cos(angle) * LAKE.rx * r, LAKE.z + Math.sin(angle) * LAKE.rz * r];
      if (isOpen(place, x, z)) kit.append(paperTree(random, x, z, random.between(5, 9)));
    }
  }
  // Trees along the road in from the sign
  for (let z = -12; z > -36; z -= 4) {
    for (const side of [1, -1]) kit.append(paperTree(random, side * (5.6 + -z * 0.42), z, random.between(3.6, 5)));
  }
  const greens = [0x5d8a42, 0x6d9448, 0x4f7a3a, 0x7da354];
  const hill = (x, z, r, h) =>
    kit.blob(r, h, r * 0.7, x, -1, z, random.pick(greens), { ...PAPER, grows: plant(GROWS.grass, r) });
  if (place.setting === "fjord") {
    // The other side of the water
    for (let x = -560; x <= 560; x += 46)
      hill(x, -330 - random.between(0, 25), random.between(44, 66), random.between(5, 10) * (place.hills ? 2.2 : 1));
    kit.box(1400, 1, 300, 0, -1.3, -500, 0x7da354, PAPER);
    for (let i = 0; i < 90; i++)
      kit.append(
        paperTree(random, random.between(-260, 260), random.between(-318, -302), random.between(5, 9)).shift(0, -0.5, 0)
      );
  }
  if (place.hills) {
    for (const side of [1, -1])
      for (let i = 0; i < 4; i++)
        hill(side * random.between(165, 270), random.between(-85, 10), random.between(38, 56), random.between(12, 24));
    if (inland) for (let x = -240; x <= 240; x += 60) hill(x, -350 - random.between(0, 30), 60, random.between(14, 26));
  }
}

function streets(kit, place) {
  const pavement = { ink: 1, snow: 0.75 };
  const road = { ink: 1, snow: 0.3 };
  // The town floor, opening out from the square to the far side, cut by the water if there is any
  const floor = (near, far) => {
    const [n, f] = [EDGE * -near + 5, EDGE * -far + 5];
    kit.quad([-n, 0.04, near], [n, 0.04, near], [f, 0.04, far], [-f, 0.04, far], 0xbdb3a3, pavement);
  };
  const pieces = place.water
    ? [
        [-40, CANAL.near],
        [CANAL.far, SHORE],
      ]
    : [[-40, SHORE]];
  for (const piece of pieces) floor(...piece);
  for (const z of STREETS) {
    const [w, half] = [EDGE * -z + 1.4, z === STREETS[0] ? 1.9 : 1.5];
    kit.patch(-w, z - half, w, z + half, 0.07, 0x77736e, road);
  }
  for (const u of [...GAPS, -EDGE, EDGE]) {
    const w = Math.abs(u) === EDGE ? 1.9 : 1.25;
    for (const [near, far] of place.water
      ? [
          [-47, CANAL.near],
          [CANAL.far, -139],
        ]
      : [[-47, -139]]) {
      const [n, f] = [u * -near, u * -far];
      kit.quad([n - w, 0.1, near], [n + w, 0.1, near], [f + w, 0.1, far], [f - w, 0.1, far], 0x77736e, road);
    }
    if (place.water) canalBridge(kit, u, w + 0.4, road);
  }
  // The road out to the sign, with its cycle paths
  kit.patch(-2.4, -45.2, 2.4, 900, 0.09, 0x5f5e60, road);
  for (const side of [1, -1]) kit.patch(side * 3.4 - 0.7, -45.2, side * 3.4 + 0.7, 900, 0.09, 0xa4543f, road);
  for (let z = 260; z > -44; z -= 3) kit.patch(-0.08, z - 1.3, 0.08, z, 0.12, 0xf7f4ec, road);
  if (place.water) {
    const w = place.setting === "river" ? EDGE * 113 + 5 : 64;
    for (const [z, side] of [
      [CANAL.near, 1],
      [CANAL.far, -1],
    ])
      kit.box(w * 2, 1.2, 0.5, 0, -1.1, z + 0.25 * side, 0x8d877c, { ink: 1, snow: 0.8 });
  }
}

function canalBridge(kit, u, half, road) {
  const [n, f] = [u * -CANAL.near, u * -CANAL.far];
  const [near, far] = [CANAL.near + 0.5, CANAL.far - 0.5];
  kit.quad([n - half, 0.1, near], [n + half, 0.1, near], [f + half, 0.1, far], [f - half, 0.1, far], 0x8d8a84, road);
  for (const side of [-half, half]) {
    kit.beam([n + side, 1, CANAL.near], [f + side, 1, CANAL.far], 0.1, 0x2f5a35, { ink: 1, snow: 0.5 });
    kit.beam([n + side, -0.1, CANAL.near], [f + side, -0.1, CANAL.far], 0.35, 0x8d8a84, PAPER);
    for (let t = 0; t <= 1; t += 0.125) {
      kit.box(0.07, 1, 0.07, n + side + (f - n) * t, 0, CANAL.near + (CANAL.far - CANAL.near) * t, 0x2f5a35, {
        ink: 1,
        snow: 0,
      });
    }
  }
}

function seaside(kit, random, place) {
  const sand = 0xe9d6a4;
  if (place.sand) {
    kit.patch(-66, -144.9, 69, -139.5, 0.08, sand, PAPER);
    if (place.headland) {
      const { x, z, w, d } = place.headland;
      kit.patch(x - w / 2 - 3, z - d / 2 - 2, x + w / 2 + 3, -139.5, 0.09, sand, PAPER);
    }
    for (let x = -64; x < 68; x += 7) kit.blob(6, 0.9, 3.4, x, -0.5, -146, sand, PAPER);
  }
  // A long thin point, with the sea on both sides
  if (place.spit)
    for (let i = 0; i < 26; i++)
      kit.blob(11 - i * 0.32, 1.1, 8, -34 - Math.sin(i * 0.12) * 14, -0.45, -147 - i * 6, sand, PAPER);
  if (place.setting === "coast" && !place.sand) {
    // A lighthouse at the end of a mole
    for (let i = 0; i < 16; i++) kit.blob(2, 1, 2, 78 + i * 0.9, -0.5, SHORE - i * 2.2, 0x7b7a78, PAPER);
    kit.at(92.5, 0.2, SHORE - 34);
    for (let i = 0; i < 4; i++) {
      kit.cylinder(
        1.6 - i * 0.18,
        2.2,
        0,
        i * 2.2,
        0,
        i % 2 ? 0xc8202f : 0xf7f4ec,
        { ...PAPER, ...HARD },
        { top: 0.88 }
      );
    }
    kit
      .cylinder(0.8, 1.1, 0, 8.8, 0, 0xffe9b0, { ink: 1, glow: 2.2, snow: 0 })
      .cone(1.1, 0.9, 0, 9.9, 0, 0xc8202f, PAPER)
      .at();
  }
}

export function buildLand(random, place) {
  const kit = new Kit();
  streets(kit, place);
  countryside(kit, random, place);
  if (bySea(place)) seaside(kit, random, place);
  return kit;
}

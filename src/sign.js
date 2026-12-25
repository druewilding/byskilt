import * as THREE from "three";

import { GROWS, Kit, plant } from "./kit.js";
import { lambert } from "./materials.js";

// Sizes in metres. y = 0 is the line the pictogram stands on.
export const SIGN = { away: 3.2, width: 3.4, bottom: -0.3, top: 1.42, eye: 1.9 };
export const SIGN_MIDDLE = (SIGN.bottom + SIGN.top) / 2;

const CAPITALS = 0.33; // how tall the letters are

const BLACK = new THREE.MeshBasicMaterial({ color: 0x0b0b0c });

function roundedRect(grow, radius) {
  const [x, y1, y2] = [SIGN.width / 2 + grow, SIGN.bottom - grow, SIGN.top + grow];
  const shape = new THREE.Shape();
  shape.moveTo(-x + radius, y1);
  shape.lineTo(x - radius, y1).absarc(x - radius, y1 + radius, radius, -Math.PI / 2, 0);
  shape.lineTo(x, y2 - radius).absarc(x - radius, y2 - radius, radius, 0, Math.PI / 2);
  shape.lineTo(-x + radius, y2).absarc(-x + radius, y2 - radius, radius, Math.PI / 2, Math.PI);
  shape.lineTo(-x, y1 + radius).absarc(-x + radius, y1 + radius, radius, Math.PI, Math.PI * 1.5);
  return shape;
}

// The name, letter-spaced like a real road sign, and squeezed if it is too long
function nameGeometry(name, font) {
  const { glyphs, resolution } = font.data;
  const capital = new THREE.ShapeGeometry(font.generateShapes("H", 1));
  capital.computeBoundingBox();
  const size = CAPITALS / capital.boundingBox.max.y;
  const shapes = [];
  let x = 0;
  for (const char of name) {
    if (!glyphs[char]) continue;
    for (const shape of font.generateShapes(char, size)) shapes.push([shape, x]);
    x += (glyphs[char].ha * size) / resolution + 0.055;
  }
  const width = Math.max(0.01, x - 0.055);
  const parts = shapes.map(([shape, at]) => new THREE.ShapeGeometry(shape, 8).translate(at - width / 2, 0, 0));
  const scale = Math.min(1, (SIGN.width - 0.5) / width);
  return parts.map((g) => g.scale(scale, scale, 1).translate(0, 0.93 + (CAPITALS * (1 - scale)) / 2, 0));
}

// `portal` leaves a hole where the panel should be, so the town can be seen through it. Otherwise it is a solid sign:
// welcome on the front, and the same with a red line through it on the back, for leaving town.
export function makeSign(name, font, { portal = false, skyline, ground }) {
  const group = new THREE.Group();
  const face = roundedRect(0, 0.17);
  const panel = new THREE.ShapeGeometry(face, 10);

  const addFace = (z, turn) => {
    const side = new THREE.Group();
    side.rotation.y = turn;
    for (const geometry of nameGeometry(name, font)) side.add(new THREE.Mesh(geometry, BLACK));
    side.position.z = z;
    group.add(side);
    return side;
  };
  const front = addFace(0.004, 0);

  if (portal) {
    // Fills in the depth but no colour, so nothing outside is drawn behind the panel
    const hole = new THREE.Mesh(panel, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
    hole.renderOrder = -10;
    group.add(hole);
  } else {
    const paper = lambert({ vertexColors: false, color: 0xf4f4f2, side: THREE.DoubleSide }, { sign: true, fx: false });
    const back = addFace(-0.008, Math.PI);
    group.add(new THREE.Mesh(panel, paper));
    for (const side of [front, back]) {
      const picture = new THREE.Mesh(new THREE.ShapeGeometry(skyline.shapes(SIGN.away)), BLACK);
      side.add(picture);
    }
    const [w, h] = [SIGN.width - 0.3, SIGN.top - SIGN.bottom - 0.26];
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.hypot(w, h), 0.13),
      new THREE.MeshBasicMaterial({ color: 0xc8161d })
    );
    line.position.set(0, SIGN_MIDDLE, 0.004);
    line.rotation.z = Math.atan2(h, w);
    back.add(line);
  }

  const steel = lambert({ vertexColors: false, color: 0xa9b0b4 }, { sign: true, fx: false });
  const outline = roundedRect(0.13, 0.27).getSpacedPoints(160).slice(0, -1);
  const path = new THREE.CatmullRomCurve3(
    outline.map((p) => new THREE.Vector3(p.x, p.y, -0.02)),
    true
  );
  group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.062, 12, true), steel));

  const kit = new Kit();
  const grey = 0xb4babd;
  const [bottom, top] = [SIGN.bottom - 0.13, SIGN.top + 0.13];
  kit.cylinder(0.065, bottom - ground, 0, ground, -0.02, 0xa9b0b4, { snow: 0 }, { sides: 16 });
  // The brackets grip the panel from both sides. If they were level with it, the two would flicker.
  for (const x of [-0.62, 0.62]) {
    kit.box(0.05, 0.16, 0.06, x, bottom + 0.02, 0, grey, { snow: 0 });
    kit.box(0.05, 0.16, 0.06, x, top - 0.18, 0, grey, { snow: 0 });
  }
  for (const y of [0.05, 1.05]) {
    for (const s of [1, -1]) kit.box(0.16, 0.05, 0.06, s * (SIGN.width / 2 + 0.05), y, 0, grey, { snow: 0 });
  }
  group.add(new THREE.Mesh(kit.geometry(), lambert({}, { sign: true })));
  group.traverse((o) => (o.castShadow = o.isMesh && !portal));
  return group;
}

// The field at the edge of town where the sign stands
export function makeRoadside() {
  const group = new THREE.Group();
  const floor = -SIGN.eye;
  const kit = new Kit();
  kit.patch(-500, -900, 500, 30, floor, 0x6f9a45);
  kit.patch(-300, -90, -7, -13, floor + 0.05, 0xf0d22e);
  kit.patch(14, -110, 300, -22, floor + 0.05, 0xf0d22e);
  kit.patch(-400, -260, 400, -120, floor + 0.1, 0x9bb65a);
  kit.patch(4.6, -900, 10.4, 30, floor + 0.12, 0x5f5e60, { snow: 0.25 });
  kit.patch(3, -900, 4.3, 30, floor + 0.12, 0xa4543f, { snow: 0.3 });
  for (let z = 20; z > -200; z -= 4) kit.patch(7.43, z - 1.8, 7.57, z, floor + 0.16, 0xf7f4ec, { snow: 0.2 });
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Hedges on the horizon
  for (let i = 0; i < 170; i++) {
    const [x, z, s] = [(random() - 0.5) * 420, -125 - random() * 60, 3 + random() * 5];
    if (Math.abs(x - 8) < 12) continue;
    kit.blob(s, s * 0.8, s, x, floor + s * 0.45, z, [0x4f7a3a, 0x436b35, 0x5d8a42][i % 3]);
  }
  // Rape flowers and long grass
  for (let i = 0; i < 7000; i++) {
    const flower = i % 5 > 0;
    const x = (random() - 0.5) * (flower ? 90 : 26);
    const z = flower ? -13 - random() * 22 : -1.5 - random() * 11;
    if (x > 2.6 && x < 14) continue;
    const h = flower ? 0.25 + random() * 0.4 : 0.18 + random() * 0.4;
    const lean = (random() - 0.5) * 0.3;
    const w = flower ? 0.09 : 0.035;
    const y = floor;
    const green = [0x5d8a35, 0x7aa548, 0x8db555][i % 3];
    const tip = [x + lean, y + h, z];
    kit.triangles([x - w, y, z, x + w, y, z, ...tip], flower ? [0xf5dc3c, 0xe6c82a, 0xfbe75a][i % 3] : green, {
      snow: 0,
      grows: plant(flower ? GROWS.flowers : GROWS.grass, i),
    });
  }
  const mesh = new THREE.Mesh(kit.geometry(), lambert({ side: THREE.DoubleSide }, { sign: true }));
  group.add(mesh);
  return group;
}

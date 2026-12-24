import * as THREE from "three";

// A box of building blocks. Everything in the town is made from a few unit shapes, moved into place and merged into one
// geometry, so the whole town is drawn in a single call.
//
// Each vertex carries `fx`, three numbers the materials use:
//   ink   0 = black on the sign, 1 = white like the sign's paper
//   glow  how brightly it shines at night (windows, lamps)
//   snow  how much snow settles on it in winter
//
// and `grows`, for anything that changes with the seasons: what kind of plant it is, plus a fraction that decides which of
// that kind's colours it turns. It is worked out from the colour, unless you say.
export const GROWS = { nothing: 0, leaves: 1, grass: 2, flowers: 3, grain: 4 };
const PLANTS = new Map([
  ...[0x4f7a3a, 0x436b35, 0x5d8a42, 0x3c6231].map((hex) => [hex, GROWS.leaves]),
  ...[0x6d9448, 0x7da354, 0x6f9a45, 0x9bb65a, 0x86a94e, 0x7d8a5a].map((hex) => [hex, GROWS.grass]),
  ...[0xe8cf3a, 0xf0d22e].map((hex) => [hex, GROWS.flowers]),
  [0xd9c27a, GROWS.grain],
]);
// Any number will do for the `seed`. The same one always gives the same plant.
export const plant = (kind, seed) => kind + 0.05 + 0.9 * (Math.abs(seed * 0.618034) % 1);

const flat = (geometry) => (geometry.index ? geometry.toNonIndexed() : geometry).attributes.position.array;

const UNIT_BOX = flat(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
const BLOB = flat(new THREE.IcosahedronGeometry(1, 1));
const cylinders = new Map();

function unitCylinder(top, sides) {
  const key = `${top}/${sides}`;
  if (!cylinders.has(key)) cylinders.set(key, flat(new THREE.CylinderGeometry(top, 1, 1, sides).translate(0, 0.5, 0)));
  return cylinders.get(key);
}

const colour = new THREE.Color();
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const n = new THREE.Vector3();

export class Kit {
  position = [];
  normal = [];
  color = [];
  fx = [];
  grows = [];
  matrix = new THREE.Matrix4();

  // Move the origin for whatever is built next. `yaw` turns it to face another way.
  at(x = 0, y = 0, z = 0, yaw = 0) {
    this.matrix.makeRotationY(yaw).setPosition(x, y, z);
    return this;
  }

  triangles(points, hex, { ink = 0, glow = 0, snow = 1, grows } = {}, local) {
    const kind = PLANTS.get(hex);
    const growing = grows ?? (kind ? plant(kind, this.position.length / 9) : 0);
    colour.set(hex);
    for (let i = 0; i < points.length; i += 9) {
      a.fromArray(points, i);
      b.fromArray(points, i + 3);
      c.fromArray(points, i + 6);
      for (const v of [a, b, c]) {
        if (local) v.applyMatrix4(local);
        v.applyMatrix4(this.matrix);
      }
      n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
      for (const v of [a, b, c]) {
        this.position.push(v.x, v.y, v.z);
        this.normal.push(n.x, n.y, n.z);
        this.color.push(colour.r, colour.g, colour.b);
        this.fx.push(ink, glow, snow);
        this.grows.push(growing);
      }
    }
    return this;
  }

  // x and z are the middle, y is the bottom
  box(w, h, d, x, y, z, hex, fx) {
    return this.triangles(UNIT_BOX, hex, fx, new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
  }

  cylinder(radius, h, x, y, z, hex, fx, { top = 1, sides = 12 } = {}) {
    const local = new THREE.Matrix4().makeScale(radius, h, radius).setPosition(x, y, z);
    return this.triangles(unitCylinder(top, sides), hex, fx, local);
  }

  cone(radius, h, x, y, z, hex, fx, sides = 12) {
    return this.cylinder(radius, h, x, y, z, hex, fx, { top: 0, sides });
  }

  blob(rx, ry, rz, x, y, z, hex, fx) {
    return this.triangles(BLOB, hex, fx, new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z));
  }

  // A thin beam between two points
  beam(from, to, thickness, hex, fx) {
    const start = new THREE.Vector3(...from);
    const along = new THREE.Vector3(...to).sub(start);
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
    const local = new THREE.Matrix4().compose(start, turn, new THREE.Vector3(thickness, along.length(), thickness));
    return this.triangles(UNIT_BOX, hex, fx, local);
  }

  // Four corners, anticlockwise as you look at it
  quad(p, q, r, s, hex, fx) {
    return this.triangles([...p, ...q, ...r, ...p, ...r, ...s], hex, fx);
  }

  // A flat patch on the ground
  patch(x1, z1, x2, z2, y, hex, fx) {
    return this.quad([x1, y, z2], [x2, y, z2], [x2, y, z1], [x1, y, z1], hex, fx);
  }

  // A pitched roof with its gable ends. The ridge runs front to back, or side to side with `across`.
  roof(w, h, d, x, y, z, hex, wall, { across = false, over = 0.18 } = {}) {
    const [half, long] = across ? [d / 2, w / 2] : [w / 2, d / 2];
    const p = (s, up, l) => (across ? [x + l, y + up, z - s] : [x + s, y + up, z + l]);
    const drop = (over * h) / half;
    const [o, e] = [half + over, long + over * 0.6];
    this.triangles([...p(-half, 0, long), ...p(half, 0, long), ...p(0, h, long)], wall);
    this.triangles([...p(half, 0, -long), ...p(-half, 0, -long), ...p(0, h, -long)], wall);
    const t = 0.14;
    for (const side of [1, -1]) {
      const at = (s, up, l) => p(s * side, up, l * side);
      this.quad(at(o, -drop + t, e), at(o, -drop + t, -e), at(0, h + t, -e), at(0, h + t, e), hex);
      this.quad(at(o, -drop, -e), at(o, -drop, e), at(0, h, e), at(0, h, -e), hex);
      this.quad(at(o, -drop, e), at(o, -drop, -e), at(o, -drop + t, -e), at(o, -drop + t, e), hex);
      this.quad(at(o, -drop, e), at(o, -drop + t, e), at(0, h + t, e), at(0, h, e), hex);
      this.quad(at(0, h, -e), at(0, h + t, -e), at(o, -drop + t, -e), at(o, -drop, -e), hex);
    }
    return this;
  }

  // Pick up everything built so far and put it somewhere else
  shift(x, y, z, yaw = 0) {
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const { position, normal } = this;
    for (let i = 0; i < position.length; i += 3) {
      const [px, pz] = [position[i], position[i + 2]];
      position[i] = px * cos + pz * sin + x;
      position[i + 1] += y;
      position[i + 2] = pz * cos - px * sin + z;
      const [nx, nz] = [normal[i], normal[i + 2]];
      normal[i] = nx * cos + nz * sin;
      normal[i + 2] = nz * cos - nx * sin;
    }
    return this;
  }

  // White on the sign instead of black, for whatever was built since `start`
  toPaper(start = 0) {
    for (let i = start; i < this.fx.length; i += 3) this.fx[i] = 1;
    return this;
  }

  bounds() {
    return new THREE.Box3().setFromArray(this.position);
  }

  append(other) {
    for (const key of ["position", "normal", "color", "fx", "grows"]) {
      for (const value of other[key]) this[key].push(value);
    }
    return this;
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    for (const key of ["position", "normal", "color", "fx"]) {
      geometry.setAttribute(key, new THREE.Float32BufferAttribute(this[key], 3));
    }
    geometry.setAttribute("grows", new THREE.Float32BufferAttribute(this.grows, 1));
    return geometry;
  }
}

// What you see from the driver's seat. The eye is at the origin, at ground level, looking along -z, so everything
// standing on the ground lines up along one straight baseline, however far away it is. That is what lets a deep town
// pass for a flat pictogram.
//
// A Skyline remembers the highest thing seen in each direction.
const BINS = 4096;
const REACH = 0.6; // tan of the widest angle it covers, each way

export class Skyline {
  constructor() {
    this.top = new Float32Array(BINS);
  }

  static bin(u) {
    return Math.floor(((u + REACH) / (2 * REACH)) * BINS);
  }

  static direction(bin) {
    return ((bin + 0.5) / BINS) * 2 * REACH - REACH;
  }

  // Calls visit(bin, height) along every edge of every triangle
  static trace(position, visit) {
    for (let i = 0; i < position.length; i += 9) {
      for (let k = 0; k < 3; k++) {
        const p = i + k * 3;
        const q = i + ((k + 1) % 3) * 3;
        let [u1, v1] = [position[p] / -position[p + 2], position[p + 1] / -position[p + 2]];
        let [u2, v2] = [position[q] / -position[q + 2], position[q + 1] / -position[q + 2]];
        if (u1 > u2) [u1, v1, u2, v2] = [u2, v2, u1, v1];
        const [from, to] = [Skyline.bin(u1), Skyline.bin(u2)];
        if (from === to) {
          if (visit(from, Math.max(v1, v2)) === false) return false;
          continue;
        }
        for (let bin = from; bin <= to; bin++) {
          const t = Math.min(1, Math.max(0, (Skyline.direction(bin) - u1) / (u2 - u1)));
          if (visit(bin, v1 + (v2 - v1) * t) === false) return false;
        }
      }
    }
    return true;
  }

  add(kit) {
    Skyline.trace(kit.position, (bin, height) => {
      if (bin >= 0 && bin < BINS && height > this.top[bin]) this.top[bin] = height;
    });
  }

  // Is all of this behind the skyline (or black in front of black), so it can't be seen on the sign?
  hides(kit) {
    return Skyline.trace(kit.position, (bin, height) => {
      if (bin < 1 || bin >= BINS - 1) return false;
      return height <= Math.min(this.top[bin - 1], this.top[bin], this.top[bin + 1]) + 1e-5;
    });
  }

  // Could something this tall go anywhere between these two points and stay hidden?
  covers(x1, x2, height, z) {
    for (let bin = Skyline.bin(x1 / -z); bin <= Skyline.bin(x2 / -z); bin++) {
      if (!(this.top[bin] >= height / -z)) return false;
    }
    return true;
  }

  // The same outline as flat shapes, for a sign `distance` away
  shapes(distance) {
    const shapes = [];
    let shape = null;
    for (let bin = 0; bin < BINS; bin++) {
      const x = Skyline.direction(bin) * distance;
      if (this.top[bin] > 0) {
        if (!shape) {
          shape = new THREE.Shape();
          shape.moveTo(x, 0);
        }
        shape.lineTo(x, this.top[bin] * distance);
      } else if (shape) {
        shape.lineTo(x, 0);
        shapes.push(shape);
        shape = null;
      }
    }
    return shapes;
  }
}

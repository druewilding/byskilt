import * as THREE from "three";

// Where the streets are. The same in every town, because the gaps in the pictogram are always in the same place.

export const UNIT = 0.0055 / 3.2; // one unit of the pictogram, as the tangent of the angle it is seen at
export const GAPS = [-73 * UNIT, 123 * UNIT]; // the two gaps are streets, running straight away from you
export const EDGE = 0.43; // how wide the town opens, as a tangent, with a road round the outside
export const CANAL = { near: -109, far: -117 };
export const SHORE = -144;
export const FRONT = -47;
export const BACK = -129.7;
export const STREETS = [FRONT, -85.7, -96.5, -107.3, -118.7, BACK];

export const PAPER = { ink: 1 };
export const HARD = { snow: 0 };

const LANE = 0.6; // everybody keeps to the right, this far from the middle of the street
const BUS = 1.15; // half its width

// How far something at (x, z) is from being in the way of the traffic
export function roadRoom(x, z) {
  let room = Infinity;
  const half = (busy) => LANE + (busy ? BUS + 0.15 : 0.35);
  for (const street of STREETS) {
    if (Math.abs(x) > EDGE * -z + 3) break;
    room = Math.min(room, Math.abs(z - street) - half(street === FRONT || street === BACK));
  }
  if (z < FRONT + 3 && z > BACK - 3) {
    for (const u of GAPS) room = Math.min(room, Math.abs(x - u * -z) - half(false));
    for (const u of [-EDGE, EDGE]) room = Math.min(room, Math.abs(x - u * -z) - half(true));
  }
  // Corners need more, because everybody cuts them
  for (const street of STREETS) {
    for (const u of [-EDGE, ...GAPS, EDGE]) {
      const busy = Math.abs(u) === EDGE && (street === FRONT || street === BACK);
      room = Math.min(room, Math.hypot(x - u * -street, z - street) - (busy ? 4.6 : 2));
    }
  }
  return room;
}

// A closed route through some corners, rounded off
class Route {
  constructor(corners, radius) {
    const points = [];
    corners.forEach((corner, i) => {
      const p = new THREE.Vector3(corner[0], 0, corner[1]);
      const from = new THREE.Vector3(corners.at(i - 1)[0], 0, corners.at(i - 1)[1]).sub(p);
      const next = corners[(i + 1) % corners.length];
      const to = new THREE.Vector3(next[0], 0, next[1]).sub(p);
      const start = p.clone().addScaledVector(from.normalize(), radius);
      const end = p.clone().addScaledVector(to.normalize(), radius);
      for (let k = 0; k <= 8; k++) points.push(new THREE.QuadraticBezierCurve3(start, p, end).getPoint(k / 8));
    });
    this.points = points;
    this.lengths = [0];
    points.forEach((p, i) => this.lengths.push(this.lengths[i] + p.distanceTo(points[(i + 1) % points.length])));
    this.length = this.lengths.at(-1);
  }

  at(distance, target) {
    const d = THREE.MathUtils.euclideanModulo(distance, this.length);
    let [low, high] = [0, this.points.length];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.lengths[middle] <= d) low = middle;
      else high = middle;
    }
    const t = (d - this.lengths[low]) / (this.lengths[low + 1] - this.lengths[low] || 1);
    return target.lerpVectors(this.points[low], this.points[(low + 1) % this.points.length], t);
  }
}

// Round a block, on the right-hand side of the road: clockwise on the inside, anticlockwise on the outside
function round(u1, u2, near, far, clockwise = true, radius = 1.6) {
  const s = clockwise ? LANE : -LANE;
  const corner = (u, z, sx, sz) => [u * -(z + sz) + sx, z + sz];
  const corners = [corner(u1, near, s, -s), corner(u1, far, s, s), corner(u2, far, -s, s), corner(u2, near, -s, -s)];
  return new Route(clockwise ? corners : corners.reverse(), radius);
}

const blocks = [
  [GAPS[0], GAPS[1], FRONT, -96.5],
  [-EDGE, GAPS[0], -85.7, -107.3],
  [GAPS[1], EDGE, -85.7, -118.7],
  [GAPS[0], GAPS[1], -107.3, BACK],
  [-EDGE, GAPS[1], -96.5, -118.7],
];
export const BIKE_ROUTES = blocks.flatMap((block) => [round(...block, true), round(...block, false)]);
export const BUS_ROUTE = round(-EDGE, EDGE, FRONT, BACK, true, 4);

// Everything on wheels gets back to where it started after this many seconds. So if nothing crashes the first time
// round, nothing ever does.
export const LAP = 72;

// Give each vehicle a starting point that keeps it clear of all the ones before it
export function timetable(random, bikes) {
  const STEP = 0.2;
  const COUNT = LAP / STEP;
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const plan = (route, laps, start) => {
    const trip = {
      route,
      speed: (route.length * laps) / LAP,
      start,
      bus: route === BUS_ROUTE,
      track: new Float32Array(COUNT * 4),
    };
    for (let i = 0; i < COUNT; i++) {
      const d = start + i * STEP * trip.speed;
      route.at(d - 0.6, p);
      route.at(d + 0.6, q);
      const length = p.distanceTo(q) || 1;
      trip.track.set([(p.x + q.x) / 2, (p.z + q.z) / 2, (q.x - p.x) / length, (q.z - p.z) / length], i * 4);
    }
    return trip;
  };
  // Is b inside the space a needs around itself?
  const near = (a, b) => {
    const [wide, long] = a.bus ? [BUS + 0.45, 6] : [0.8, 2.3];
    for (let i = 0; i < COUNT * 4; i += 4) {
      const [dx, dz] = [b.track[i] - a.track[i], b.track[i + 1] - a.track[i + 1]];
      const [hx, hz] = [a.track[i + 2], a.track[i + 3]];
      if (Math.abs(dx * hx + dz * hz) < long && Math.abs(dx * hz - dz * hx) < wide) return true;
    }
    return false;
  };
  const trips = [plan(BUS_ROUTE, 1, 30)];
  for (let i = 0; i < bikes; i++) {
    const route = BIKE_ROUTES[i % BIKE_ROUTES.length];
    const laps = Math.max(1, Math.round(route.length ? (4.2 * LAP) / route.length : 1));
    for (let k = 0; k < 40; k++) {
      const trip = plan(route, laps, random() * route.length);
      if (trips.some((other) => near(other, trip) || near(trip, other))) continue;
      trips.push(trip);
      break;
    }
  }
  return trips;
}

import * as THREE from "three";
import { Kit } from "./kit.js";
import { CANAL, EDGE, GAPS, PAPER, SHORE } from "./town.js";
import { lambert } from "./materials.js";

// Everything that moves. Unlike the houses, people don't care whether the sign hides them: when somebody cycles
// across a gap, you see a tiny black cyclist cross the sign.

const HARD = { snow: 0 };
const COATS = [0xc8202f, 0x24558b, 0xe0a83a, 0x2f6b57, 0x7a4b8c, 0xe57b4f, 0x2b2f38, 0xe8e2d4];
const SKIN = [0xf0c8a4, 0xd9a27a, 0x9a6847, 0x6b452f];
const HAIR = [0x3a2a1e, 0xd8b365, 0x7a4a2a, 0x222222];

function person(kit, random, y, lean = 0) {
  const coat = random.pick(COATS);
  kit.box(0.42, 0.68, 0.28, 0, y + 0.72, lean * 0.5, coat, HARD);
  kit.box(0.13, 0.55, 0.13, 0.27, y + 0.82, lean * 0.5 + (lean ? 0.16 : 0), coat, HARD);
  kit.box(0.13, 0.55, 0.13, -0.27, y + 0.82, lean * 0.5 + (lean ? 0.16 : 0), coat, HARD);
  kit.blob(0.16, 0.18, 0.16, 0, y + 1.6, lean, random.pick(SKIN), HARD);
  kit.blob(0.175, 0.13, 0.175, 0, y + 1.7, lean - 0.03, random.pick([...HAIR, ...COATS]), HARD);
}

function walker(random) {
  const kit = new Kit();
  for (const x of [-0.1, 0.1]) kit.box(0.15, 0.75, 0.17, x, 0, x, 0x2b2f38, HARD);
  person(kit, random, 0);
  return kit.geometry();
}

function wheel(kit, z, r = 0.34) {
  for (let i = 0; i < 12; i++) {
    const [p, q] = [i, i + 1].map((k) => [0, r + Math.sin((k * Math.PI) / 6) * r, z + Math.cos((k * Math.PI) / 6) * r]);
    kit.beam(p, q, 0.05, 0x1c1c1e, HARD);
  }
}

// Heading along +z
function cyclist(random) {
  const kit = new Kit();
  const frame = random.pick(COATS);
  wheel(kit, 0.55);
  wheel(kit, -0.55);
  kit.beam([0, 0.34, -0.55], [0, 0.85, -0.2], 0.05, frame, HARD);
  kit.beam([0, 0.34, 0], [0, 0.85, -0.2], 0.05, frame, HARD);
  kit.beam([0, 0.34, 0], [0, 0.85, 0.4], 0.05, frame, HARD);
  kit.beam([0, 0.34, 0.55], [0, 1.1, 0.38], 0.05, frame, HARD);
  kit.box(0.55, 0.05, 0.05, 0, 1.08, 0.36, 0x1c1c1e, HARD);
  kit.beam([0.1, 0.95, -0.15], [0.1, 0.72, 0.28], 0.14, 0x2b2f38, HARD);
  kit.beam([0.1, 0.72, 0.28], [0.1, 0.25, 0.1], 0.12, 0x2b2f38, HARD);
  kit.beam([-0.1, 0.95, -0.15], [-0.1, 0.62, 0.22], 0.14, 0x2b2f38, HARD);
  kit.beam([-0.1, 0.62, 0.22], [-0.1, 0.12, 0], 0.12, 0x2b2f38, HARD);
  // Some have shopping in the basket, some have children in a cargo box
  if (random.chance(0.6)) kit.box(0.36, 0.26, 0.28, 0, 0.92, 0.66, 0xa07a48, HARD);
  kit.blob(0.05, 0.05, 0.05, 0, 0.9, 0.86, 0xfff3c8, { glow: 2, snow: 0 });
  kit.blob(0.05, 0.05, 0.05, 0, 0.7, -0.75, 0xd2232f, { glow: 0.6, snow: 0 });
  person(kit, random, 0.2, 0.16);
  return kit.geometry();
}

function bus() {
  const kit = new Kit();
  kit.box(2.2, 2.2, 8, 0, 0.4, 0, 0xf2b01e, HARD).box(2.1, 0.12, 7.8, 0, 2.6, 0, 0xf7f4ec);
  for (const s of [1, -1]) {
    kit.box(0.06, 0.85, 7.2, s * 1.1, 1.45, 0, 0x34495a, { glow: 0.9, snow: 0 });
    for (const z of [-2.5, 2.4]) kit.box(0.25, 0.8, 0.8, s * 1.02, 0.02, z, 0x1c1c1e, HARD);
    for (let z = -3; z <= 3; z += 1.5) kit.box(0.08, 0.85, 0.1, s * 1.11, 1.45, z, 0xf2b01e, HARD);
    kit.box(0.3, 0.2, 0.06, s * 0.75, 0.65, 4, 0xfff3c8, { glow: 2, snow: 0 });
  }
  kit.box(2, 1.2, 0.06, 0, 1.15, 4, 0x34495a, { glow: 0.5, snow: 0 });
  kit.box(1.4, 0.28, 0.08, 0, 2.38, 4, 0x1c1c1e, { glow: 0.5, snow: 0 });
  return kit.geometry();
}

// A closed route through some corners, rounded off
class Route {
  constructor(corners, radius = 1.8) {
    const points = [];
    corners.forEach((corner, i) => {
      const p = new THREE.Vector3(corner[0], 0, corner[1]);
      const before = corners.at(i - 1);
      const after = corners[(i + 1) % corners.length];
      const from = new THREE.Vector3(before[0], 0, before[1]).sub(p);
      const to = new THREE.Vector3(after[0], 0, after[1]).sub(p);
      const start = p.clone().addScaledVector(from.clone().normalize(), Math.min(radius, from.length() / 2.1));
      const end = p.clone().addScaledVector(to.clone().normalize(), Math.min(radius, to.length() / 2.1));
      for (let k = 0; k <= 6; k++) points.push(new THREE.QuadraticBezierCurve3(start, p, end).getPoint(k / 6));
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

const crossing = (u, z, side) => [u * -z + side, z];

export function makeLife(town) {
  const { random } = town;
  const group = new THREE.Group();
  const material = lambert();
  const updates = [];
  const mesh = (geometry, shadow = true) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = shadow;
    group.add(m);
    return m;
  };

  const [left, right] = GAPS;
  const [front, middle, quay, far, back] = [-47, -96.5, CANAL.near + 2, CANAL.far - 2, -129.7];
  // Down one side of the road and back up the other
  const routes = [
    [crossing(left, front, 0.5), crossing(left, middle, 0.5), crossing(right, middle, -0.5), crossing(right, front, -0.5)],
    [crossing(-EDGE, front, 0), crossing(-EDGE, back, 0), crossing(EDGE, back, 0), crossing(EDGE, front, 0)],
    [crossing(left, -85.7, -0.6), crossing(left, far, -0.6), crossing(EDGE, far, -0.7), crossing(EDGE, -85.7, -0.7)],
    [[-2.9, -34], [-2.9, front + 0.6], crossing(-EDGE, front + 0.6, 0.8), crossing(-EDGE, middle, 0.8), crossing(EDGE, middle, -0.8), crossing(EDGE, front + 0.6, -0.8), [3.4, front + 0.6], [3.4, -34]],
    [crossing(right, quay, 0.6), crossing(right, back, 0.6), crossing(left, back, 0.6), crossing(left, quay, 0.6)],
  ].map((corners) => new Route(corners));

  const here = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const travel = (object, route, speed, start, { direction = 1, y = 0.1, look = 0.9 } = {}) => {
    const place = (time) => {
      const d = start + time * speed * direction;
      route.at(d, here);
      route.at(d + look * direction, ahead);
      object.position.set(here.x, y, here.z);
      object.rotation.y = Math.atan2(ahead.x - here.x, ahead.z - here.z);
    };
    updates.push(place);
    return place;
  };

  const bikes = [];
  for (let i = 0; i < 20; i++) {
    const bike = mesh(cyclist(random));
    const route = routes[i % routes.length];
    travel(bike, route, random.between(3.2, 5), random() * route.length, { direction: i % 4 === 3 ? -1 : 1 });
    bikes.push(bike);
  }
  const yellowBus = mesh(bus());
  travel(yellowBus, routes[1], 6, 30, { look: 3 });

  // People strolling up and down
  for (let i = 0; i < 64; i++) {
    const figure = mesh(walker(random));
    const z = random.pick([-46, -49.5, -51, -52.5, -87, -84.4, -98, -95.2, CANAL.near + 1.4, CANAL.near + 2.8, CANAL.far - 1.4, -131, -128.6, -140]);
    const reach = random.between(2, 7);
    let middleX;
    // Most people keep behind the buildings on the sign, so it reads as a sign. A few wander across the gaps.
    for (let k = 0; k < 40; k++) {
      middleX = random.between(-0.36, 0.36) * -z;
      if (i < 8 || town.skyline.covers(middleX - reach - 0.4, middleX + reach + 0.4, 2, z)) break;
    }
    const speed = random.between(0.7, 1.3) / reach;
    const phase = random() * 7;
    updates.push((time) => {
      const t = time * speed + phase;
      const x = Math.asin(Math.sin(t)) * (2 / Math.PI) * reach;
      figure.position.set(middleX + x, 0.1 + Math.abs(Math.sin(time * 6 + phase)) * 0.05, z);
      figure.rotation.y = (Math.cos(t) > 0 ? 1 : -1) * (Math.PI / 2);
    });
  }

  // Dannebrog, all rippling from one shared geometry
  const cloth = new THREE.PlaneGeometry(1.9, 1.4, 19, 14).translate(0.95, -0.7, 0).toNonIndexed();
  const count = cloth.attributes.position.count;
  const colours = new Float32Array(count * 3);
  const fx = new Float32Array(count * 3);
  const [red, white] = [new THREE.Color(0xc8102e), new THREE.Color(0xffffff)];
  for (let i = 0; i < count; i += 3) {
    const p = cloth.attributes.position;
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const y = -(p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const colour = (x > 0.6 && x < 0.8) || (y > 0.6 && y < 0.8) ? white : red;
    for (let k = 0; k < 3; k++) colour.toArray(colours, (i + k) * 3);
  }
  cloth.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  cloth.setAttribute("fx", new THREE.BufferAttribute(fx, 3));
  const rest = cloth.attributes.position.array.slice();
  const clothMaterial = lambert({ side: THREE.DoubleSide });
  for (const [x, y, z] of town.flags) {
    const flag = new THREE.Mesh(cloth, clothMaterial);
    flag.position.set(x, y, z);
    // Blowing towards the back of town, so that from the sign you only see the pole
    flag.rotation.y = Math.atan2(-z, x);
    flag.castShadow = true;
    group.add(flag);
  }
  updates.push((time) => {
    const p = cloth.attributes.position;
    for (let i = 0; i < count; i++) {
      const x = rest[i * 3];
      p.setZ(i, Math.sin(x * 3.6 - time * 6) * 0.13 * x);
      p.setY(i, rest[i * 3 + 1] - x * 0.06 + Math.sin(x * 2 - time * 4) * 0.03 * x);
    }
    p.needsUpdate = true;
    cloth.computeVertexNormals();
  });

  // Jackdaws circling the church spire
  for (let i = 0; i < 9; i++) {
    const kit = new Kit();
    const wing = (s) => [0, 0, 0.12, 0, 0, -0.14, s * 0.62, 0.12, -0.12];
    kit.triangles(wing(1), 0x22242a, HARD).triangles(wing(-1), 0x22242a, HARD);
    const bird = new THREE.Mesh(kit.geometry(), clothMaterial);
    group.add(bird);
    const [r, h, speed, phase] = [random.between(3, 7), random.between(-5, 0.6), random.between(0.35, 0.7), random() * 7];
    updates.push((time) => {
      const t = time * speed + phase;
      bird.position.set(
        town.spots.spire.x + Math.cos(t) * r,
        town.spots.spire.y + h + Math.sin(t * 1.7) * 0.8,
        town.spots.spire.z - Math.sin(t) * r
      );
      bird.rotation.set(0, t + Math.PI, 0);
      bird.scale.y = Math.sin(time * 9 + phase * 5) * 2.4;
    });
  }

  // Wind turbines out at sea, and a ferry
  const tower = new Kit()
    .cylinder(0.75, 27, 0, 0, 0, 0xf2f4f5, { ink: 1, snow: 0 }, { top: 0.55 })
    .box(1, 1.1, 2.6, 0, 26.6, 0, 0xf2f4f5, { ink: 1, snow: 0 })
    .cylinder(1, 1.5, 0, -0.5, 0, 0xe0a83a, { ink: 1, snow: 0 })
    .geometry();
  const rotorKit = new Kit();
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const tip = [c * 15, s * 15, 0];
    const [p, q] = [[-s * 0.55 + c, c * 0.55 + s, 0], [s * 0.55 + c, -c * 0.55 + s, 0]];
    rotorKit.triangles([...p, ...q, ...tip, ...q, ...p, ...tip], 0xf2f4f5, { ink: 1, snow: 0 });
  }
  const rotor = rotorKit.blob(0.8, 0.8, 0.8, 0, 0, 0, 0xf2f4f5, { ink: 1, snow: 0 }).geometry();
  for (let i = 0; i < 11; i++) {
    const [x, z] = [-150 + i * 34, -262 - (i % 2) * 52];
    const mast = mesh(tower, false);
    mast.position.set(x, -1, z);
    const blades = mesh(rotor, false);
    blades.position.set(x, 26.1, z + 1.7);
    updates.push((time) => (blades.rotation.z = -time * 0.9 - i));
  }
  const paper = { ink: 1, snow: 0.4 };
  const ferryKit = new Kit().box(26, 3, 6, 0, -0.6, 0, 0x24406b, paper).box(23, 3, 5.6, -0.5, 2.4, 0, 0xf7f4ec, paper);
  ferryKit.box(14, 2, 4.8, 1, 5.4, 0, 0xf7f4ec, paper).box(2.4, 3, 2.4, -5, 7.4, 0, 0xc8202f, paper);
  for (const s of [1, -1]) {
    for (let x = -10; x < 11; x += 1.6) ferryKit.box(0.9, 0.7, 0.05, x, 3.7, s * 2.82, 0x34495a, { ink: 1, glow: 1.2, snow: 0 });
  }
  const ferry = mesh(ferryKit.geometry(), false);
  updates.push((time) => {
    const t = (time * 0.012 + 0.35) % 2;
    ferry.position.set((t < 1 ? t : 2 - t) * 360 - 180, -0.6, SHORE - 62);
    ferry.rotation.y = t < 1 ? 0 : Math.PI;
  });

  // Clouds
  const cloudMaterial = lambert({ emissive: 0x8a919c, emissiveIntensity: 0.55 });
  for (let i = 0; i < 16; i++) {
    const kit = new Kit();
    for (let k = 0; k < 6; k++) {
      const s = random.between(4, 9);
      kit.blob(s * 1.5, s * 0.6, s, (k - 2.5) * 6, random.between(0, 2), random.between(-4, 4), 0xffffff, { ink: 1, snow: 0 });
    }
    const cloud = new THREE.Mesh(kit.geometry(), cloudMaterial);
    const [x, y, z] = [random.between(-330, 330), random.between(62, 95), random.between(-420, 60)];
    group.add(cloud);
    updates.push((time) => cloud.position.set(((x + 330 + time * 1.4) % 660) - 330, y, z));
  }

  // Chimney smoke, which only shows once there is colour
  const smokeMaterial = new THREE.MeshLambertMaterial({ color: 0xe6e8ec, transparent: true, opacity: 0, depthWrite: false });
  const PUFFS = 9;
  const stacks = town.chimneys.filter((_, i) => i % 3 === 0).slice(0, 14);
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), smokeMaterial, Math.max(1, stacks.length * PUFFS));
  smoke.frustumCulled = false;
  group.add(smoke);
  const puff = new THREE.Matrix4();
  updates.push((time, { smokiness }) => {
    smokeMaterial.opacity = 0.4 * smokiness;
    smoke.visible = smokiness > 0.01 && stacks.length > 0;
    if (!smoke.visible) return;
    stacks.forEach(([x, y, z], i) => {
      for (let k = 0; k < PUFFS; k++) {
        const age = (time * 0.13 + k / PUFFS + i * 0.37) % 1;
        const size = Math.sin(Math.PI * Math.min(1, age * 1.05)) * (0.22 + age * 0.75);
        puff.makeScale(size, size, size).setPosition(x + age * age * 4, y + age * 5.5, z + Math.sin(age * 5 + i) * 0.5);
        smoke.setMatrixAt(i * PUFFS + k, puff);
      }
    });
    smoke.instanceMatrix.needsUpdate = true;
  });

  // Pools of light under the street lamps
  const poolMaterial = new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGlow;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        gl_FragColor = vec4(vec3(1.0, 0.62, 0.28) * pow(max(0.0, 1.0 - d), 2.0) * uGlow, 1.0);
      }`,
  });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), poolMaterial, Math.max(1, town.lamps.length));
  town.lamps.forEach(([x, z], i) => pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.16 + i * 0.0004, z)));
  pools.frustumCulled = false;
  group.add(pools);
  updates.push((_, { lamplight }) => {
    poolMaterial.uniforms.uGlow.value = lamplight * 0.62;
    pools.visible = lamplight > 0.01;
  });

  return { group, bikes, update: (time, state) => updates.forEach((update) => update(time, state)) };
}

// Snowflakes in a box that follows the camera round
export function makeSnowfall() {
  const COUNT = 5200;
  const position = new Float32Array(COUNT * 3).map(() => Math.random());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uScale: { value: 1 }, uBox: { value: 90 } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uScale, uBox;
      varying float vFade;
      void main() {
        vec3 drift = vec3(sin(uTime * 0.6 + position.y * 40.0) * 1.2 + uTime * 0.8, -uTime * (2.2 + position.x * 1.6), cos(uTime * 0.5 + position.x * 40.0));
        vec3 p = mod(position * uBox + drift - cameraPosition, uBox) - uBox * 0.5 + cameraPosition;
        vec4 view = viewMatrix * vec4(p, 1.0);
        vFade = smoothstep(uBox * 0.5, uBox * 0.25, length(p - cameraPosition)) * smoothstep(0.5, 2.5, -view.z);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(uScale * 0.13 / -view.z, 1.0, 14.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAmount;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(1.0), smoothstep(0.5, 0.2, d) * vFade * uAmount);
      }`,
  });
  const snow = new THREE.Points(geometry, material);
  snow.frustumCulled = false;
  return snow;
}

import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { grassGeometry } from "./land.js";
import { makeLife, makeSnowfall } from "./life.js";
import { lambert, shared, skyMaterial, waterMaterial, WAVE_END } from "./materials.js";
import { TOWNS } from "./places.js";
import { makeRoadside, makeSign, SIGN, SIGN_MIDDLE } from "./sign.js";
import { makeLights, updateTime } from "./times.js";
import { buildTown } from "./town.js";

// There are two worlds. Outside, a sign stands in a field. Its white panel is a hole, and through it you see the other
// world: the town, all in black on white paper. The eye starts at the one spot where the town lines up into the
// pictogram on a real Danish town sign. Go through the hole and the colour comes in.

const params = new URLSearchParams(location.search);
const debug = params.has("debug");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const { clamp, lerp, smoothstep, damp } = THREE.MathUtils;

const NAMES = Object.keys(TOWNS).sort((a, b) => a.localeCompare(b, "da"));

const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 2500);

// ── The two worlds ──────────────────────────────────────────────────────────

const outside = new THREE.Scene();
const inside = new THREE.Scene();
const lights = [makeLights(outside), makeLights(inside, { shadows: true })];

const dome = new THREE.SphereGeometry(2000, 32, 16);
const outsideSky = new THREE.Mesh(dome, skyMaterial({ sign: true }));
const insideSky = new THREE.Mesh(dome, skyMaterial());
for (const sky of [outsideSky, insideSky]) {
  sky.renderOrder = -5;
  sky.frustumCulled = false;
}
outside.add(outsideSky, makeRoadside());

const water = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2).translate(0, -0.75, -400), waterMaterial());
const landMaterial = lambert();
const snowfall = makeSnowfall();
const grassMaterial = lambert({ vertexColors: false, color: 0x7da354 });
inside.add(insideSky, water, snowfall);

// ── Building a town ─────────────────────────────────────────────────────────

let font;
let name = (params.get("name") || "Aarhus").trim();
let current; // everything that belongs to the town with this name

function dispose(object) {
  object.traverse((o) => {
    o.geometry?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  object.removeFromParent();
}

function build() {
  if (current) [current.portal, current.town].forEach(dispose);
  const plan = buildTown(name);
  const town = new THREE.Group();
  const add = (kit, cast) => {
    const mesh = new THREE.Mesh(kit.geometry(), landMaterial);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    town.add(mesh);
    return mesh;
  };
  const houses = add(plan.town, true);
  add(plan.land, true);
  const jul = add(plan.jul, true);
  const grass = new THREE.Mesh(grassGeometry(plan.place), grassMaterial);
  grass.receiveShadow = true;
  town.add(grass);
  const life = makeLife(plan);
  town.add(life.group);

  const portal = makeSign(name, font, { portal: true, ground: -SIGN.eye });
  portal.position.z = -SIGN.away;
  outside.add(portal);

  // Once you're in town, the sign is a real one by the road, standing on the ground
  const sign = makeSign(name, font, { skyline: plan.skyline, ground: -SIGN.eye });
  sign.position.set(-7, SIGN.eye, -SIGN.away); // the same side of the road as when you went through it
  town.add(sign);
  inside.add(town);
  current = { plan, town, portal, sign, houses, jul, life };

  document.title = `${name} · Byskilt`;
  $("name").value = name;
  $("welcome").textContent = `Welcome to ${name}`;
  $("sight-title").textContent = plan.place.title;
  $("sight-text").textContent = `, ${plan.place.text}`;
}

function visit(newName) {
  const next = newName.trim();
  if (!next || next === name) return;
  name = next;
  const url = new URL(location.href);
  url.searchParams.set("name", name);
  history.replaceState(null, "", url);
  build();
  if (riding) stopRiding();
  flight = null;
  if (progress > 0.5) wash = 0; // already in town: let the colour sweep in again
  refresh();
}

// ── Travelling between the sign and the town ────────────────────────────────

// progress is 0 at the sign and 1 in town. `goal` is where it is heading.
let progress = 0;
let goal = 0;
let pace = 1;
let inTown = false;
let riding = false;
let wash = Infinity;
let flight = null; // on the way to see the landmark
let blend = 0; // how much of the pose we left the town with is still showing
const left = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };

const HOME_TARGET = new THREE.Vector3(0, 6, -92);
const path = new THREE.CatmullRomCurve3(
  [[0, 0, 0], [0, 0.02, -2], [0, 0.3, -4.5], [0, 1.6, -14], [-3, 6, -24], [-15, 17, -30], [-34, 30, -32]].map((p) => new THREE.Vector3(...p)),
  false,
  "centripetal"
);
const gaze = new THREE.CatmullRomCurve3(
  [[0, 0, -100], [0, 0.02, -100], [0, 0.5, -100], [0, 3, -95], [0, 5, -92], [0, 6, -92], HOME_TARGET.toArray()].map((p) => new THREE.Vector3(...p))
);
const CROSSED = 0.42; // by now you are well through the panel

const controls = new OrbitControls(camera, canvas);
controls.enabled = false;
controls.enableDamping = true;
controls.minDistance = 5;
controls.maxDistance = 135;
controls.maxPolarAngle = 1.52;
controls.autoRotateSpeed = 0.45;
controls.zoomToCursor = true;
if (debug) Object.assign(controls, { maxDistance: 900, maxPolarAngle: Math.PI });
controls.addEventListener("start", () => {
  controls.autoRotate = false;
  refresh();
});

const peek = new THREE.Vector2(); // leaning to look round the edge of the sign
const peekGoal = new THREE.Vector2();
const look = new THREE.Vector3();
const lookMatrix = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function enter() {
  goal = 1;
  pace = 1;
  refresh();
}

function leave() {
  leaveFrom();
  goal = 0;
  pace = 1;
  refresh();
}

function leaveFrom() {
  if (!inTown) return;
  inTown = false;
  riding = false;
  flight = null;
  controls.enabled = false;
  left.position.copy(camera.position);
  left.quaternion.copy(camera.quaternion);
  blend = 1;
}

function arrive() {
  inTown = true;
  controls.enabled = true;
  controls.target.copy(HOME_TARGET);
  controls.autoRotate = !calm;
  refresh();
}

function travel(dt) {
  const speed = 0.17 * pace;
  const step = clamp((goal - progress) * 3, -speed, speed) * dt;
  progress = Math.abs(goal - progress) < 0.0008 ? goal : progress + step;
  const t = smoothstep(progress, 0, 1);

  peek.x = damp(peek.x, peekGoal.x, 4, dt);
  peek.y = damp(peek.y, peekGoal.y, 4, dt);
  const lean = 1 - smoothstep(progress, 0.05, 0.4);
  path.getPoint(t, camera.position);
  camera.position.x += peek.x * lean;
  camera.position.y += peek.y * lean;
  gaze.getPoint(t, look);
  look.y = lerp(look.y, camera.position.y, lean); // leaning never tilts the view, so the baseline stays level
  look.x += camera.position.x * lean;
  lookMatrix.lookAt(camera.position, look, UP);
  camera.quaternion.setFromRotationMatrix(lookMatrix);

  if (blend > 0) {
    blend = Math.max(0, blend - dt / 2.6);
    const b = smoothstep(blend, 0, 1);
    camera.position.lerp(left.position, b);
    camera.quaternion.slerp(left.quaternion, b);
  }
  if (progress === 1 && goal === 1 && blend === 0) arrive();
}

function rideAlong(dt) {
  // Follow the same line as the bike, so you never cut a corner through a house
  const { ride } = current.life;
  const ease = 1 - Math.exp(-dt * 5);
  camera.position.lerp(ride(time, -4.2, look).setY(2.5), ease);
  lookMatrix.lookAt(camera.position, ride(time, 5, look).setY(1.5), UP);
  camera.quaternion.slerp(turn.setFromRotationMatrix(lookMatrix), 1 - Math.exp(-dt * 3.2));
}

function flyToSight() {
  if (riding) stopRiding();
  const { x, z, w, h, d, y, inTownCentre } = current.plan.place.sight;
  const size = Math.max(Math.min(w, 60), h - y, d * 0.6);
  const { place } = current.plan;
  // A little high, to leave room for the caption
  const target = new THREE.Vector3(x, y + (h - y) * 0.58, z);
  const from = new THREE.Vector3(inTownCentre ? 0.25 : -0.5, 0.42, place.behind ? -1 : 1);
  if (place.setting === "fjord" && place.at === "wide") from.set(-1, 0.32, 0.12); // bridges, from the side
  if (place.at === "river") from.set(-0.75, 0.7, 0.45); // down over the roofs
  from.normalize();
  const position = target.clone().addScaledVector(from, size * (camera.aspect < 0.8 ? 2.8 : 1.75) + 5);
  if (!inTownCentre && position.z > -143) {
    // Keep the last row of houses out of the way: stand in front of them, or look over them
    if (size < 30 && h < 16) position.set(position.x - 6, Math.max(position.y, 11), -143);
    else position.y = Math.max(position.y, 26);
  }
  flight = { t: 0, position, target, fromPosition: camera.position.clone(), fromTarget: controls.target.clone() };
  controls.autoRotate = false;
  controls.enabled = false;
  refresh();
}

function fly(dt) {
  flight.t = Math.min(1, flight.t + dt / 2.8);
  const t = smoothstep(flight.t, 0, 1);
  camera.position.lerpVectors(flight.fromPosition, flight.position, t);
  camera.position.y += Math.sin(t * Math.PI) * 9;
  controls.target.lerpVectors(flight.fromTarget, flight.target, t);
  camera.lookAt(controls.target);
  if (flight.t === 1) {
    flight = null;
    controls.enabled = true;
  }
}

function stopRiding() {
  riding = false;
  controls.enabled = true;
  camera.getWorldDirection(look);
  controls.target.copy(camera.position).addScaledVector(look, 14);
  controls.target.y = Math.max(1, controls.target.y);
  controls.update();
}

// Fit the sign on any shape of screen by changing the lens, not the distance. The town only lines up from one spot.
function setLens() {
  const aspect = camera.aspect;
  const tallEnough = 2 * Math.atan(((SIGN.top - SIGN.bottom) * 0.92) / SIGN.away);
  const wideEnough = 2 * Math.atan((SIGN.width * 0.59) / SIGN.away / aspect);
  const atSign = THREE.MathUtils.radToDeg(Math.max(tallEnough, wideEnough));
  const there = inTown ? 1 : smoothstep(progress, 0.1, 0.62);
  camera.fov = lerp(atSign, aspect < 0.8 ? 62 : 48, there);
  camera.updateProjectionMatrix();
  // Shift the lens up rather than tilting, so the sign stays square
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.projectionMatrix.elements[9] = ((SIGN_MIDDLE + (aspect < 0.8 ? 0 : -0.1)) / SIGN.away / tan) * (1 - there);
}

function setNear(near) {
  camera.near = near;
  const { elements } = camera.projectionMatrix;
  elements[10] = -(camera.far + near) / (camera.far - near);
  elements[14] = (-2 * camera.far * near) / (camera.far - near);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

// ── Every frame ─────────────────────────────────────────────────────────────

let time = 40;
let choice = "day";
const month = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Copenhagen", month: "numeric" }).format());
let winter = params.has("season") ? params.get("season") === "winter" : month === 12 || month <= 2;
if (["day", "evening", "night"].includes(params.get("time"))) choice = params.get("time");
updateTime(choice, winter, 1, lights);

function frame(dt) {
  time += dt;
  shared.uTime.value = time;
  const light = updateTime(choice, winter, 1 - Math.exp(-dt * 2.2), lights);

  if (!inTown) travel(dt);
  setLens();

  wash += dt * 75;
  if (wash > WAVE_END) wash = Infinity;
  const spread = inTown ? 1 : smoothstep(progress, 0.42, 0.97);
  shared.uWave.value = Math.min(spread * WAVE_END, wash);
  const colour = shared.uWave.value / WAVE_END;

  current.life.update(time, { smokiness: smoothstep(colour, 0.7, 1), lamplight: light.night * smoothstep(colour, 0.6, 1) });
  current.life.group.visible = colour > 0;
  if (inTown && flight) fly(dt);
  else if (inTown && riding) rideAlong(dt);
  else if (inTown) controls.update(dt);

  current.jul.visible = winter;
  current.sign.visible = progress > CROSSED;
  snowfall.material.uniforms.uTime.value = time;
  snowfall.material.uniforms.uAmount.value = light.snow * smoothstep(colour, 0.6, 1) * 0.9;
  snowfall.visible = light.snow > 0.02 && colour > 0.6;
  for (const sky of [outsideSky, insideSky]) sky.position.copy(camera.position);

  // Shadows aren't seen until there's colour
  renderer.shadowMap.enabled = colour > 0.02;
  renderer.clear();
  camera.updateMatrixWorld();
  setNear(inTown ? 0.4 : 0.2);
  renderer.render(inside, camera);
  if (camera.position.z > -SIGN.away && progress < CROSSED) {
    renderer.clearDepth();
    setNear(0.01);
    renderer.render(outside, camera);
  }
}

let last;
function loop(now) {
  const dt = Math.min(0.05, (now - (last ?? now)) / 1000);
  last = now;
  frame(dt);
  requestAnimationFrame(loop);
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  snowfall.material.uniforms.uScale.value = renderer.domElement.height;
}

// ── Controls ────────────────────────────────────────────────────────────────

function refresh() {
  const heading = goal === 1;
  document.body.classList.toggle("in-town", inTown);
  $("travel").textContent = heading ? "Back to the sign" : "Enter town";
  $("rotate").hidden = $("ride").hidden = $("sight").hidden = !inTown;
  $("rotate").textContent = controls.autoRotate ? "Pause" : "Rotate";
  $("rotate").disabled = riding;
  $("ride").textContent = riding ? "Get off the bike" : "Ride a bike";
  $("hint").classList.toggle("gone", goal > 0.02);
}

function toggleRotate() {
  if (!inTown || riding) return;
  controls.autoRotate = !controls.autoRotate;
  refresh();
}

$("travel").addEventListener("click", () => (goal === 1 ? leave() : enter()));
$("rotate").addEventListener("click", toggleRotate);
$("sight").addEventListener("click", flyToSight);
$("ride").addEventListener("click", () => {
  if (riding) {
    stopRiding();
  } else {
    flight = null;
    riding = true;
    controls.enabled = false;
    controls.autoRotate = false;
  }
  refresh();
});
$("town").addEventListener("submit", (event) => {
  event.preventDefault();
  visit($("name").value);
  $("name").blur();
});
$("surprise").addEventListener("click", () => {
  const others = NAMES.filter((other) => other !== name);
  visit(others[Math.floor(Math.random() * others.length)]);
});
for (const input of document.querySelectorAll("input[name=time]")) {
  input.checked = input.value === choice;
  input.addEventListener("change", () => (choice = input.value));
}
for (const input of document.querySelectorAll("input[name=season]")) {
  input.checked = (input.value === "winter") === winter;
  input.addEventListener("change", () => (winter = input.value === "winter"));
}
addEventListener("keydown", (event) => {
  if (event.target.closest("input, button")) return;
  if (event.code === "Space") {
    event.preventDefault();
    if (inTown) toggleRotate();
    else enter();
  }
  if (event.code === "Escape") {
    if (riding) $("ride").click();
    else if (goal > 0) leave();
  }
});

// Scrolling, pinching or dragging up moves you along the way
function push(amount) {
  goal = clamp(goal + amount, 0, 1);
  if (goal > 0.97) goal = 1;
  if (goal < 0.03 && amount < 0) goal = 0;
  pace = 2.2;
  refresh();
}

canvas.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    const amount = clamp(event.deltaY * (event.deltaMode ? 20 : 1) * (event.ctrlKey ? 6 : 1), -120, 120);
    if (!inTown) push(-amount * 0.0009);
    else if (!riding && amount > 0 && controls.getDistance() > controls.maxDistance - 1) leave();
  },
  { passive: false }
);

const pointers = new Map();
let pinch = 0;
canvas.addEventListener("pointerdown", (event) => {
  pointers.set(event.pointerId, [event.clientX, event.clientY]);
  pinch = 0;
});
addEventListener("pointermove", (event) => {
  if (inTown) return;
  if (event.pointerType === "mouse" && !event.buttons) {
    peekGoal.set((event.clientX / innerWidth - 0.5) * 0.9, clamp(0.62 - event.clientY / innerHeight, 0, 1) * 0.42);
    // Near the middle, line up exactly
    if (Math.abs(peekGoal.x) < 0.08) peekGoal.x = 0;
    return;
  }
  const was = pointers.get(event.pointerId);
  if (!was) return;
  const [dx, dy] = [event.clientX - was[0], event.clientY - was[1]];
  pointers.set(event.pointerId, [event.clientX, event.clientY]);
  if (pointers.size > 1) {
    const [p, q] = [...pointers.values()];
    const apart = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (pinch) push((apart - pinch) * 0.003);
    pinch = apart;
  } else {
    peekGoal.x = clamp(peekGoal.x - dx * 0.002, -0.45, 0.45);
    if (Math.abs(dy) > Math.abs(dx)) push(-dy * 0.0016);
  }
});
for (const type of ["pointerup", "pointercancel"]) {
  addEventListener(type, (event) => {
    pointers.delete(event.pointerId);
    pinch = 0;
    if (event.pointerType !== "mouse") peekGoal.set(0, 0);
  });
}
document.addEventListener("pointerleave", () => peekGoal.set(0, 0));
addEventListener("resize", resize);

// ── Start ───────────────────────────────────────────────────────────────────

if (matchMedia("(pointer: coarse)").matches) $("hint").textContent = "Pinch in to see what's behind the sign";
$("names").append(...NAMES.map((value) => Object.assign(document.createElement("option"), { value })));
new FontLoader().load(
  "fonts/OpenSansBold.json",
  (loaded) => {
    font = loaded;
    resize();
    build();
    refresh();
    document.body.classList.add("ready");
    if (debug) {
      window.byskilt = {
        THREE, camera, controls, renderer, inside, outside, frame, shared,
        get current() { return current; },
        jump(to) { goal = progress = to; if (to < 1) { inTown = false; controls.enabled = false; } },
      };
      if (params.get("debug") === "still") return;
    }
    requestAnimationFrame(loop);
  },
  undefined,
  () => ($("hint").textContent = "Sorry, the town's name couldn't be loaded. Please reload the page.")
);

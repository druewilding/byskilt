import * as THREE from "three";

import { shared } from "./materials.js";

const RADIANS = Math.PI / 180;

// What it is like in Denmark at this moment, going by the calendar and how high the sun is
export function rightNow(date = new Date()) {
  const month = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Copenhagen", month: "numeric" }).format(date));
  const season = ["winter", "spring", "summer", "autumn"][Math.floor((month % 12) / 3)];

  const [latitude, longitude] = [56, 10.5];
  const days = (date - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5;
  const tilt = -23.44 * Math.cos(((days + 10) / 365.25) * 2 * Math.PI) * RADIANS;
  const angle = (((days % 1) * 360 + longitude + 360) % 360) - 180; // from noon, so the afternoon is above 0
  const up =
    Math.sin(latitude * RADIANS) * Math.sin(tilt) +
    Math.cos(latitude * RADIANS) * Math.cos(tilt) * Math.cos(angle * RADIANS);
  const height = Math.asin(up) / RADIANS;
  const time = angle < 0 ? (height > 0 ? "day" : "night") : height > 3 ? "day" : height > -8 ? "evening" : "night";
  return { time, season };
}

// The light at each time of day
const TIMES = {
  day: {
    top: 0x2f6fc0,
    horizon: 0xbfdcf0,
    sun: 0xfff1d6,
    sunlight: 3.7,
    sky: 0xcfe3ff,
    earth: 0x9a8f78,
    ambient: 2,
    night: 0,
    paper: 0xffffff,
    from: [0.55, 0.72, 0.5],
  },
  evening: {
    top: 0x3d4f8f,
    horizon: 0xf6a56b,
    sun: 0xffa55c,
    sunlight: 2.7,
    sky: 0xb9b8dc,
    earth: 0x9a7a68,
    ambient: 1.6,
    night: 0.55,
    paper: 0xfff0e2,
    from: [-0.8, 0.26, -0.42],
  },
  night: {
    top: 0x070c1f,
    horizon: 0x243356,
    sun: 0x9fb8ff,
    sunlight: 0.9,
    sky: 0x5a6fae,
    earth: 0x2a2c3a,
    ambient: 1.35,
    night: 1,
    paper: 0xd3dae8,
    from: [0.45, 0.75, 0.35],
  },
};
const COLOURS = ["top", "horizon", "sun", "sky", "earth", "paper"];
const NUMBERS = ["sunlight", "ambient", "night"];

const prepared = Object.fromEntries(
  Object.entries(TIMES).map(([name, time]) => [
    name,
    {
      ...time,
      ...Object.fromEntries(COLOURS.map((key) => [key, new THREE.Color(time[key])])),
      from: new THREE.Vector3(...time.from).normalize(),
    },
  ])
);

const now = {
  ...prepared.day,
  ...Object.fromEntries(COLOURS.map((key) => [key, prepared.day[key].clone()])),
  from: prepared.day.from.clone(),
  snow: 0,
  spring: 0,
  autumn: 0,
};

export function makeLights(scene, { shadows = false } = {}) {
  const sun = new THREE.DirectionalLight();
  const sky = new THREE.HemisphereLight();
  scene.add(sun, sun.target, sky);
  scene.fog = new THREE.Fog(0xffffff, 170, 760);
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.normalBias = 0.12;
    sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -88, right: 88, top: 78, bottom: -78, near: 10, far: 330 });
  }
  return { scene, sun, sky };
}

// Ease towards the chosen time and season. `step` is 1 to jump straight there.
export function updateTime(time, season, step, lights) {
  const goal = prepared[time];
  for (const key of COLOURS) now[key].lerp(goal[key], step);
  for (const key of NUMBERS) now[key] += (goal[key] - now[key]) * step;
  now.from.lerp(goal.from, step).normalize();
  for (const [key, when] of [
    ["snow", "winter"],
    ["spring", "spring"],
    ["autumn", "autumn"],
  ])
    now[key] += ((season === when ? 1 : 0) - now[key]) * step;

  shared.uTop.value.copy(now.top);
  shared.uHorizon.value.copy(now.horizon);
  shared.uSun.value.copy(now.from);
  shared.uNight.value = now.night;
  shared.uSnow.value = now.snow;
  shared.uSpring.value = now.spring;
  shared.uAutumn.value = now.autumn;
  now.paper.getRGB(shared.uPaper.value, THREE.SRGBColorSpace); // the ink is mixed in after three.js's colour conversion
  for (const { scene, sun, sky } of lights) {
    sun.color.copy(now.sun);
    sun.intensity = now.sunlight * (1 - now.snow * 0.18);
    sun.target.position.set(0, 0, -92);
    sun.position.copy(sun.target.position).addScaledVector(now.from, 165);
    sky.color.copy(now.sky);
    sky.groundColor.copy(now.earth);
    sky.intensity = now.ambient;
    scene.fog.color.copy(now.horizon);
  }
  return now;
}

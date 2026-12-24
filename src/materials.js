import * as THREE from "three";

// Shared by every material, so one change reaches the whole scene
export const shared = {
  uWave: { value: 0 }, // how far the colour has spread from the sign, in metres
  uPaper: { value: new THREE.Color(1, 1, 1) }, // the sign's white, darker at night
  uNight: { value: 0 },
  uSnow: { value: 0 },
  uSpring: { value: 0 },
  uAutumn: { value: 0 },
  uTime: { value: 0 },
  uTop: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uSun: { value: new THREE.Vector3(0, 1, 0) },
};

export const WAVE_END = 270;

// The plants as they are drawn are the summer ones. This turns them for the rest of the year. See GROWS in kit.js.
const SEASONS = /* glsl */ `
  uniform float uSpring, uAutumn, uSnow;
  vec3 inSeason(vec3 summer, float grows) {
    int kind = int(grows);
    float which = fract(grows);
    float light = dot(summer, vec3(0.3, 0.6, 0.1));
    vec3 spring = summer;
    vec3 autumn = summer;
    vec3 winter = summer;
    if (kind == 1) {
      spring = which < 0.14 ? vec3(0.86, 0.45, 0.55) : which < 0.26 ? vec3(0.86, 0.82, 0.76) : summer * vec3(1.55, 1.6, 0.95);
      autumn = which < 0.28 ? vec3(0.72, 0.36, 0.03) : which < 0.55 ? vec3(0.6, 0.17, 0.02) : which < 0.75 ? vec3(0.36, 0.05, 0.02) : which < 0.88 ? vec3(0.27, 0.13, 0.04) : summer;
      autumn *= 0.75 + light * 1.6;
    } else if (kind == 2) {
      spring = summer * vec3(0.95, 1.22, 0.8);
      autumn = mix(summer, vec3(0.3, 0.23, 0.07), 0.45);
      winter = mix(vec3(0.42, 0.36, 0.22), vec3(0.6, 0.6, 0.56), which); // dry and frosty
    } else if (kind == 3) {
      winter = mix(vec3(0.3, 0.2, 0.1), vec3(0.5, 0.4, 0.26), which); // dead stalks
      autumn = mix(vec3(0.2, 0.11, 0.05), vec3(0.42, 0.28, 0.1), step(0.5, which)); // ploughed, or stubble
    } else if (kind == 4) {
      spring = vec3(0.2, 0.42, 0.07);
      autumn = vec3(0.23, 0.13, 0.06);
    }
    return mix(mix(mix(summer, spring, uSpring), autumn, uAutumn), winter, uSnow);
  }`;

const REVEAL = /* glsl */ `
  uniform float uWave;
  uniform vec3 uPaper;
  float reveal(vec2 ground) {
    float away = min(length(ground), 240.0);
    return smoothstep(0.0, 22.0, uWave - away);
  }`;

// Adds the town's tricks to one of three.js's own materials: ink that turns to colour as the wave passes, snow on top
// and lights at night. With `sign`, it is part of the world outside, which is always in colour.
// `people` are not there at all until the colour comes, so nothing moves on the sign. Nor are the Christmas decorations.
export function townMaterial(material, { sign = false, fx = true, ink = 0, people = false } = {}) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        ${fx ? "attribute vec3 fx;\n        attribute float grows;" : ""}
        varying vec3 vFx;
        varying float vGrows;
        varying vec3 vWorld;
        varying float vUp;`
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 inWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          inWorld = instanceMatrix * inWorld;
        #endif
        vWorld = (modelMatrix * inWorld).xyz;
        vUp = inverseTransformDirection(normalize(transformedNormal), viewMatrix).y;
        vGrows = ${fx ? "grows" : "0.0"};
        vFx = ${fx ? "fx" : `vec3(${ink.toFixed(1)}, 0.0, 0.0)`};`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        ${REVEAL}
        ${SEASONS}
        uniform float uNight;
        varying vec3 vFx;
        varying float vGrows;
        varying vec3 vWorld;
        varying float vUp;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb = inSeason(diffuseColor.rgb, vGrows);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.87, 0.91, 0.97), smoothstep(0.3, 0.6, vUp) * uSnow * vFx.z);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.62, 0.24) * vFx.y * uNight;`
      );
    if (!sign) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        float shown = reveal(vWorld.xz);
        // Boats and rocks dip below the baseline of the sign, where nothing should show
        float ink = vWorld.y < 0.0 ? 1.0 : vFx.x;
        ${people ? "if (shown < 0.3) discard;" : ""}
        gl_FragColor.rgb = mix(mix(vec3(0.035), uPaper, ink), gl_FragColor.rgb, shown);`
      );
    }
  };
  material.customProgramCacheKey = () => `town-${sign}-${fx}-${ink}-${people}`;
  return material;
}

export const lambert = (options, tricks) =>
  townMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, ...options }), tricks);

export function waterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${REVEAL}
      uniform float uTime, uNight;
      uniform vec3 uTop, uHorizon, uSun;
      varying vec3 vWorld;
      void main() {
        vec3 toEye = cameraPosition - vWorld;
        float away = length(toEye);
        toEye /= away;
        vec2 p = vWorld.xz;
        vec2 slope = vec2(
          cos(p.x * 0.9 + uTime * 1.1 + sin(p.y * 0.6)) + 0.6 * cos(p.x * 2.3 - p.y * 1.7 + uTime * 1.9),
          cos(p.y * 1.1 - uTime * 0.9 + sin(p.x * 0.5)) + 0.6 * cos(p.y * 2.7 + p.x * 1.3 + uTime * 1.6));
        vec3 normal = normalize(vec3(slope.x * 0.09, 1.0, slope.y * 0.09) * vec3(80.0 / (80.0 + away), 1.0, 80.0 / (80.0 + away)));
        float facing = pow(1.0 - max(dot(normal, toEye), 0.0), 3.0);
        vec3 deep = mix(vec3(0.02, 0.16, 0.24), vec3(0.008, 0.02, 0.05), uNight);
        vec3 col = mix(deep, mix(uHorizon, uTop, 0.35), 0.18 + 0.7 * facing);
        float glint = pow(max(dot(reflect(-toEye, normal), uSun), 0.0), 220.0);
        col += vec3(1.0, 0.85, 0.6) * glint * (1.0 - uNight * 0.7);
        col = mix(col, uHorizon, smoothstep(250.0, 900.0, away));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(uPaper, gl_FragColor.rgb, reveal(vWorld.xz));
      }`,
  });
}

export function skyMaterial({ sign = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: shared,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${REVEAL}
      uniform float uNight;
      uniform vec3 uTop, uHorizon, uSun;
      varying vec3 vDirection;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.54); }
      void main() {
        vec3 d = normalize(vDirection);
        vec3 col = mix(uHorizon, uTop, pow(clamp(d.y * 1.5, 0.0, 1.0), 0.6));
        float sun = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.75, 0.45) * (pow(sun, 900.0) * 1.4 + pow(sun, 10.0) * 0.16) * (1.0 - uNight * 0.75);
        vec3 cell = floor(d * 130.0);
        float star = step(0.9965, hash(cell)) * (1.0 - smoothstep(0.1, 0.45, length(fract(d * 130.0) - 0.5)));
        col += star * uNight * smoothstep(0.02, 0.3, d.y);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        ${sign ? "" : "gl_FragColor.rgb = mix(uPaper, gl_FragColor.rgb, smoothstep(120.0, 270.0, uWave));"}
      }`,
  });
}

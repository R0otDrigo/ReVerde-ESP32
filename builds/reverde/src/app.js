// ReVerde pitch: the fixed 3D stage, its scroll score, and presentation mode.
// Every visible state is a pure function of the (smoothed) scroll position,
// so scrolling back reverses everything, including the scan sweep.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HALF, POOLS, baseHeight, detail, zoneV, speedV, lowInfo, healed, PARCEL, POINTS, MEASURE, FOCUS_RED, MERCURY, sstep, T_YEL, T_RED } from './field.js';
import { SW, SH, drawScreen } from './screens.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = gsap.parseEase('power2.inOut');

const $ = (s) => document.querySelector(s);
const acts = [...document.querySelectorAll('.act')];
const idx = Object.fromEntries(acts.map((a, i) => [a.id, i]));
const stage = $('#stage');

// ---------------------------------------------------------------- layout
let VW = innerWidth, VH = innerHeight, mobile = VW <= 860;
const geo = []; // {top, h}
function measure() {
  VW = innerWidth; VH = innerHeight; mobile = VW <= 860;
  acts.forEach((a, i) => { const r = a.getBoundingClientRect(); geo[i] = { top: r.top + scrollY, h: r.height }; });
}
const yOf = (name, q) => { const g = geo[idx[name]]; return g.top + q * (g.h - VH); };
function actAt(y) {
  let i = 0; for (let k = 0; k < acts.length; k++) if (y >= geo[k].top - 1) i = k;
  const g = geo[i]; return { i, q: clamp01((y - g.top) / Math.max(1, g.h - VH)) };
}

// ---------------------------------------------------------------- the score
// [act, q, value, ease?]. Values are numbers or arrays. Converted to scroll y on layout.
const SCORE = {
  cam: [
    ['portada', 0, [0, 150, 0.6, 0, 0, 0]], ['portada', 0.85, [30, 24, 34, 0, 0, 0]],
    ['problema', 0.1, [24, 16, 28, 2, 0, 0]], ['problema', 0.9, [19, 12, 24, 0, 0, -1]],
    ['falla', 0.45, [-6, 9, 24, 8, -0.5, 0]], ['falla', 1, [-10, 10, 22, 8, -0.5, -2]],
    ['dispositivo', 0.3, [28, 26, 36, 0, 0, 0]], ['conectar', 1, [26, 24, 34, 0, 0, 0]],
    ['terreno', 0.12, [0, 40, 27, 0, 0, 0]], ['terreno', 0.9, [4, 42, 22, 0, 0, 0]],
    ['escaneo', 0.06, [0, 30, 31, 0, 0, 0]], ['escaneo', 0.25, [-16, 22, 30, -5, 0, 0]], ['escaneo', 0.55, [0, 21, 31, 0, 0, 0]],
    ['escaneo', 0.84, [15, 24, 30, 4, 0, 0]], ['escaneo', 1, [8, 30, 32, 0, 0, 0]],
    ['medir', 0.1, [10, 10, 16, 2, 0, 3]], ['medir', 0.5, [7, 5, 11, 2, 0.6, 3]], ['medir', 0.9, [9, 7, 14, 2, 0.6, 3]],
    ['subir', 0.5, [12, 16, 24, 2, 0, 0]],
    ['mapa', 0.15, [0, 46, 9, 0, 0, 0]], ['mapa', 0.6, [0, 46, 9, 0, 0, 0]], ['mapa', 0.85, [-26, 16, 22, 0, 0, 0]],
    ['hacer', 0.15, [-9, 13, 6, -4, 0, -14]], ['hacer', 0.55, [-18, 18, 22, -2, 0, 0]], ['hacer', 0.9, [-18, 18, 22, -2, 0, 0]],
    ['mercurio', 0.3, [19, 9, 6, 10, 0, -3]], ['mercurio', 0.9, [19, 9, 6, 10, 0, -3]],
    ['tiempo', 0.05, [26, 20, 28, 0, 0, 0]], ['tiempo', 1, [-28, 20, 26, 0, 0, 0]],
    ['existe', 0.3, [0, 30, 34, 0, 0, 0]], ['cierre', 0.05, [0, 32, 34, 0, 0, 0]], ['cierre', 0.9, [0, 160, 0.6, 0, 0, 0]],
  ],
  orbit: [['tiempo', 1, 0], ['existe', 0.3, 1], ['cierre', 0.05, 1], ['cierre', 0.4, 0]],
  deforest: [['problema', 0.05, 0], ['problema', 0.75, 1]],
  poolsLate: [['problema', 0.25, 0], ['problema', 0.85, 1]],
  dim: [['falla', 1, 0], ['dispositivo', 0.1, 0.62], ['conectar', 0.95, 0.62], ['terreno', 0.1, 0]],
  devS: [['falla', 1, 0], ['dispositivo', 0.14, 1], ['conectar', 0.9, 1], ['terreno', 0.08, 0]],
  devX: [['dispositivo', 0.9, 0], ['conectar', 0.2, -0.24]],
  explode: [['dispositivo', 0.2, 0], ['dispositivo', 0.48, 1], ['dispositivo', 0.74, 1], ['dispositivo', 0.94, 0]],
  devRot: [['dispositivo', 0, -2.2], ['dispositivo', 0.2, -0.35], ['dispositivo', 0.74, 0.35], ['dispositivo', 1, 6.0], ['conectar', 0.3, 6.2]],
  phoneS: [['dispositivo', 0.95, 0], ['conectar', 0.12, 1], ['tiempo', 1, 1], ['existe', 0.12, 0]],
  phoneScale: [['escaneo', 0.18, 1], ['escaneo', 0.3, 0.74], ['escaneo', 0.9, 0.74], ['medir', 0.06, 1]],
  gray: [['terreno', 0.95, 0], ['escaneo', 0.18, 1], ['existe', 0, 1], ['existe', 0.4, 0]],
  scan: [['escaneo', 0.25, 0, 'none'], ['escaneo', 0.82, 1]],
  scanGlow: [['escaneo', 0.2, 0], ['escaneo', 0.27, 1], ['escaneo', 0.8, 1], ['escaneo', 0.88, 0]],
  zoneVis: [['escaneo', 0.15, 0], ['escaneo', 0.2, 1], ['existe', 0, 1], ['existe', 0.4, 0]],
  grid: [['escaneo', 0.2, 0], ['escaneo', 0.3, 1], ['escaneo', 0.9, 1], ['medir', 0.1, 0]],
  mode: [['mapa', 0.3, 0], ['mapa', 0.4, 1], ['mapa', 0.62, 1], ['mapa', 0.72, 2], ['hacer', 0.08, 0]],
  relief: [['mapa', 0.62, 0], ['mapa', 0.74, 1], ['hacer', 0.08, 0]],
  hatch: [['mapa', 0.12, 0], ['mapa', 0.22, 1], ['tiempo', 0.1, 1], ['tiempo', 0.4, 0]],
  focusA: [['mapa', 1, 0], ['hacer', 0.08, 1], ['hacer', 0.38, 1], ['hacer', 0.45, 0]],
  focusB: [['hacer', 1, 0], ['mercurio', 0.06, 1], ['mercurio', 0.9, 1], ['tiempo', 0.05, 0]],
  saplings: [['hacer', 0.4, 0], ['hacer', 0.6, 1]],
  heal: [['tiempo', 0.12, 0], ['tiempo', 0.88, 1]],
  outline: [['terreno', 0.04, 0, 'none'], ['terreno', 0.4, 1]],
  outlineVis: [['portada', 0, 0], ['terreno', 0.02, 1], ['escaneo', 0.12, 1], ['escaneo', 0.2, 0]],
  points: [['escaneo', 1, 0], ['medir', 0.04, 1], ['tiempo', 0.2, 1], ['tiempo', 0.4, 0]],
  stake: [['medir', 0.3, 0], ['medir', 0.42, 1]],
  stakeVis: [['medir', 0.28, 0], ['medir', 0.3, 1], ['mercurio', 1, 1], ['tiempo', 0.2, 0]],
  press: [['medir', 0.42, 0], ['medir', 0.45, 1], ['medir', 0.49, 0]],
  led: [['medir', 0.6, 0], ['medir', 0.63, 1]],
  collapse: [['cierre', 0.05, 0], ['cierre', 0.4, 1]],
  closeScrim: [['cierre', 0.28, 0], ['cierre', 0.42, 1]],
};
let tracks = {};
// Shots were blocked for a full-width frame; the stage is ~55% wide (and half-height on phones), so pull back.
const pullBack = (v) => { if (v[1] > 100) return v; const f = 1.5; return [v[3] + (v[0] - v[3]) * f, v[4] + (v[1] - v[4]) * f, v[5] + (v[2] - v[5]) * f, v[3], v[4], v[5]]; };
function compileScore() {
  tracks = {};
  for (const [k, keys] of Object.entries(SCORE)) tracks[k] = keys.map(([a, q, v, e]) => ({ y: yOf(a, q), v: k === 'cam' ? pullBack(v) : v, e }));
}
function val(name, y) {
  const t = tracks[name]; if (!t.length) return 0;
  if (y <= t[0].y) return t[0].v;
  for (let i = 1; i < t.length; i++) {
    if (y <= t[i].y) {
      const a = t[i - 1], b = t[i]; let f = (y - a.y) / Math.max(1e-6, b.y - a.y);
      f = a.e === 'none' ? f : inOut(f);
      return Array.isArray(a.v) ? a.v.map((x, j) => lerp(x, b.v[j], f)) : lerp(a.v, b.v, f);
    }
  }
  return t[t.length - 1].v;
}

// ---------------------------------------------------------------- renderer
const glCanvas = $('#gl'), fx = $('#fx'), fctx = fx.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;

const world = new THREE.Scene();
world.fog = new THREE.Fog(0x143529, 110, 340);
const cam = new THREE.PerspectiveCamera(38, 1, 0.5, 1200);
world.add(new THREE.HemisphereLight(0xeaf4ee, 0x3b2a1a, 1.15));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
sun.position.set(30, 52, 22); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 140 });
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
world.add(sun);

// ---- surrounding region (what the satellite sees)
function regionTexture() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#21442f'; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 2600; k++) {
    const x = Math.random() * N, y = Math.random() * N, r = 4 + Math.random() * 14;
    g.fillStyle = ['#2a5539', '#1b3a28', '#2f5f3f', '#234a32'][k & 3]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // river
  g.strokeStyle = '#8a7550'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath();
  for (let y = -20; y <= N + 20; y += 8) { const x = 640 + Math.sin(y * 0.012) * 90 + Math.sin(y * 0.031) * 30; y < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  // mining scars along the river and around the parcel
  const scar = (x, y, r) => { g.fillStyle = '#c9b287'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, Math.random() * 3, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { g.fillStyle = '#7d7a52'; g.beginPath(); g.arc(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r * 0.6, r * 0.14, 0, 7); g.fill(); } };
  [[560, 300, 46], [700, 380, 60], [600, 650, 54], [740, 760, 40], [690, 560, 36], [580, 512, 40], [530, 470, 30]].forEach((s) => scar(...s));
  const hole = (2 * HALF - 1.5) / 420 * N; g.clearRect(N / 2 - hole / 2, N / 2 - hole / 2, hole, hole); // terrain dips below the plane
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const region = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: regionTexture(), roughness: 1, alphaTest: 0.5 }));
region.position.y = -0.08; region.receiveShadow = true; world.add(region);

// ---- terrain with the sweep shader
const ZN = 128, zdata = new Uint8Array(ZN * ZN * 4);
for (let j = 0; j < ZN; j++) for (let i = 0; i < ZN; i++) {
  const x = ((i + 0.5) / ZN) * 2 * HALF - HALF, z = ((j + 0.5) / ZN) * 2 * HALF - HALF, o = (j * ZN + i) * 4;
  zdata[o] = zoneV(x, z) * 255; zdata[o + 1] = speedV(x, z) * 255; zdata[o + 2] = lowInfo(x, z) * 255; zdata[o + 3] = detail(x, z) * 255;
}
const zoneTex = new THREE.DataTexture(zdata, ZN, ZN, THREE.RGBAFormat);
zoneTex.magFilter = zoneTex.minFilter = THREE.LinearFilter; zoneTex.needsUpdate = true;

const tGeo = new THREE.PlaneGeometry(2 * HALF, 2 * HALF, 150, 150).rotateX(-Math.PI / 2);
{ const p = tGeo.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, baseHeight(p.getX(k), p.getZ(k))); tGeo.computeVertexNormals(); }
const U = {
  uZones: { value: zoneTex }, uPools: { value: POOLS.map((p) => new THREE.Vector4(p.x, p.z, p.r, 0)) },
  uDeforest: { value: 0 }, uGray: { value: 0 }, uScan: { value: 0 }, uGlow: { value: 0 }, uZoneVis: { value: 0 },
  uGrid: { value: 0 }, uMode: { value: 0 }, uRelief: { value: 0 }, uHatch: { value: 0 }, uHeal: { value: 0 },
  uFocus: { value: new THREE.Vector4(0, 0, 4, 0) },
};
const tMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0, flatShading: true });
tMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
uniform vec4 uPools[${POOLS.length}]; uniform float uRelief; varying vec3 vW;`)
    .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
float carve = 0.;
for (int i = 0; i < ${POOLS.length}; i++) { float d = length(position.xz - uPools[i].xy); carve = max(carve, uPools[i].w * (1. - smoothstep(uPools[i].z * 0.55, uPools[i].z * 1.25, d))); }
transformed.y = transformed.y * (1. + uRelief * 1.3) - carve * 1.1;`)
    .replace('#include <project_vertex>', `#include <project_vertex>
vW = (modelMatrix * vec4(transformed, 1.)).xyz;`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
uniform sampler2D uZones; uniform float uDeforest, uGray, uScan, uGlow, uZoneVis, uGrid, uMode, uHatch, uHeal; uniform vec4 uFocus; varying vec3 vW;
vec3 cls(float v) { return v < ${T_RED.toFixed(2)} ? vec3(.80,.27,.21) : v < ${T_YEL.toFixed(2)} ? vec3(.89,.74,.26) : vec3(.24,.62,.39); }`)
    .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
vec2 zuv = (vW.xz + ${HALF.toFixed(1)}) / ${(2 * HALF).toFixed(1)};
vec4 zt = texture2D(uZones, zuv);
float edge = mix(-1.0, -27.0, uDeforest);
float sandy = smoothstep(edge - 1.2, edge + 1.2, vW.x + (zt.a - .5) * 5. + sin(vW.z * .3) * 2.);
vec3 nat = mix(vec3(.16,.31,.20), vec3(.78,.67,.49), sandy);
float hv = clamp(zt.r + uHeal * (.72 + .35 * zt.a), 0., 1.);
nat = mix(nat, mix(vec3(.47,.58,.33), vec3(.22,.45,.28), smoothstep(.55,.95,hv)), uHeal * smoothstep(.3,.75,hv));
vec3 base = mix(nat, vec3(.55,.58,.56), uGray);
float sp = clamp(zt.g + uHeal * .5, 0., 1.);
float hn = clamp(vW.y * .3 + .5, 0., 1.);
vec3 rel = mix(vec3(.56,.31,.09), vec3(.50,.82,.63), hn);
float cf = fract(vW.y * 3.); float cw = fwidth(vW.y * 3.); rel *= 1. - .35 * (1. - smoothstep(0., cw * 1.5, min(cf, 1. - cf)));
float m1 = clamp(uMode, 0., 1.), m2 = clamp(uMode - 1., 0., 1.);
vec3 zc = mix(cls(hv), cls(sp), m1);
float vv = mix(hv, sp, m1); float bw = fwidth(vv) * 1.6;
float border = max(1. - smoothstep(0., bw, abs(vv - ${T_RED.toFixed(2)})), 1. - smoothstep(0., bw, abs(vv - ${T_YEL.toFixed(2)})));
zc = mix(zc, vec3(.06,.16,.12), border * .8);
float hat = step(.5, fract((vW.x + vW.z) * .7)) * smoothstep(.4, .6, zt.b) * uHatch * (1. - m1);
zc = mix(zc, vec3(.96,.94,.90), hat * .55);
zc = mix(zc, rel, m2);
float lineX = mix(-${HALF + 2}.0, ${HALF + 2}.0, uScan);
float behind = smoothstep(lineX + .3, lineX - .3, vW.x);
vec3 col = mix(base, zc, behind * uZoneVis);
vec2 gq = abs(fract(vW.xz * .5) - .5); vec2 gw = fwidth(vW.xz * .5) * 1.2;
float gl = 1. - min(smoothstep(0., gw.x, gq.x), smoothstep(0., gw.y, gq.y));
col = mix(col, vec3(1.), gl * uGrid * behind * .22);
float fd = length(vW.xz - uFocus.xy);
col = mix(col, vec3(.98,.96,.9), (1. - smoothstep(0., .45, abs(fd - uFocus.z))) * uFocus.w);
vec3 glowCol = vec3(1., .92, .62) * exp(-abs(vW.x - lineX) * 2.2) * uGlow * 1.5;
vec4 diffuseColor = vec4(col, opacity);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += glowCol;`);
};
const terrain = new THREE.Mesh(tGeo, tMat); terrain.receiveShadow = true; terrain.castShadow = false; world.add(terrain);

// ---- water
const water = POOLS.map((p) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.98, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a7a4a, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.94 }));
  m.position.set(p.x, 0, p.z); m.receiveShadow = true; world.add(m); return m;
});
const turbid = new THREE.Color(0x8a7a4a), clear = new THREE.Color(0x3e8c83);

// ---- trees
const canopyGeo = new THREE.IcosahedronGeometry(1, 0).scale(0.95, 1.15, 0.95).translate(0, 1.55, 0);
const trunkGeo = new THREE.CylinderGeometry(0.09, 0.14, 0.9, 6).translate(0, 0.45, 0);
const treeMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4330, roughness: 1 });
const trees = [];
for (let gx = -20.5; gx <= 20.5; gx += 1.55) for (let gz = -20.5; gz <= 20.5; gz += 1.55) {
  const x = gx + (Math.sin(gx * 12.3 + gz * 4.1) * 0.5) * 1.2, z = gz + (Math.sin(gx * 3.7 - gz * 9.2) * 0.5) * 1.2;
  if (POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.7)) continue;
  const d = detail(x, z);
  trees.push({ x, z, d, k: x + (d - 0.5) * 5 + Math.sin(z * 0.3) * 2, s: 0.75 + Math.abs(Math.sin(x * 7 + z * 3)) * 0.55, v: zoneV(x, z), sap: (Math.abs(Math.sin(x * 5.1 + z * 2.3)) > 0.62) });
}
const canopy = new THREE.InstancedMesh(canopyGeo, treeMat, trees.length), trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
canopy.castShadow = trunks.castShadow = true;
trees.forEach((t, i) => canopy.setColorAt(i, new THREE.Color().setHSL(0.36 + t.d * 0.06, 0.42, 0.24 + t.d * 0.1)));
world.add(canopy, trunks);
// static ring of forest around the parcel
{
  const ring = [];
  for (let k = 0; k < 1500; k++) {
    const a = Math.random() * Math.PI * 2, r = 25 + Math.pow(Math.random(), 0.8) * 45, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (x > 30 && x < 52) continue; // river corridor stays open
    ring.push([x, z, 0.8 + Math.random() * 0.6]);
  }
  const rc = new THREE.InstancedMesh(canopyGeo, treeMat, ring.length), m = new THREE.Matrix4();
  ring.forEach(([x, z, s], i) => { rc.setMatrixAt(i, m.makeScale(s, s, s).setPosition(x, -0.1, z)); rc.setColorAt(i, new THREE.Color().setHSL(0.37, 0.4, 0.2 + Math.random() * 0.08)); });
  world.add(rc);
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
let treeKey = '';
function updateTrees(deforest, sap, heal) {
  const key = deforest.toFixed(3) + sap.toFixed(3) + heal.toFixed(3); if (key === treeKey) return; treeKey = key;
  const edge = lerp(-1, -27, deforest);
  trees.forEach((t, i) => {
    const alive = 1 - sstep(edge - 1.2, edge + 1.2, t.k);
    const hv = healed(t.v, heal, t.d);
    const regrow = heal > 0 ? sstep(T_YEL - 0.04, 0.98, hv) * 0.95 * sstep(0, 0.4, heal) : 0;
    const sapling = t.sap && t.v >= T_RED ? 0.3 * sap : 0;
    const s = Math.max(alive, regrow, sapling) * t.s;
    const y = baseHeight(t.x, t.z) - 0.05;
    M4.compose(V1.set(t.x, y, t.z), Q, V2.set(s, s, s)); canopy.setMatrixAt(i, M4); trunks.setMatrixAt(i, M4);
  });
  canopy.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true;
}

// ---- scan light wall
const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uO: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform float uO; varying vec2 vUv; void main(){ float a = pow(1. - vUv.y, 2.2) * smoothstep(0., .08, vUv.x) * smoothstep(1., .92, vUv.x); gl_FragColor = vec4(vec3(1., .9, .58) * a * uO, a * uO); }',
}));
wall.scale.set(1, 5, 2 * HALF); world.add(wall);

// ---- GPS outline tube + walker
const pCurve = new THREE.CatmullRomCurve3(PARCEL.map(([x, z]) => new THREE.Vector3(x, baseHeight(x, z) + 0.3, z)), true);
const tubeGeo = new THREE.TubeGeometry(pCurve, 420, 0.16, 6, true);
const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ color: 0xe8c547, transparent: true }));
const walker = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
world.add(tube, walker);

// ---- measurement points
const pinMat = new THREE.MeshStandardMaterial({ color: 0xe8c547, roughness: 0.5 });
const points = POINTS.map(([x, z], k) => {
  const g = new THREE.Group();
  if (k === 3) {
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 18).rotateX(Math.PI).translate(0, 0.55, 0), pinMat));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14).translate(0, 1.25, 0), pinMat));
  } else g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 20).translate(0, 0.11, 0), new THREE.MeshStandardMaterial({ color: k < 3 ? 0x0f2a22 : 0xf5f1e8, roughness: 0.6 })));
  g.position.set(x, baseHeight(x, z), z); g.children.forEach((c) => (c.castShadow = true)); world.add(g); return g;
});

// ---------------------------------------------------------------- the device
function makeDevice() {
  const shell = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d2b26, roughness: 0.6 });
  const earth = new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.7 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xa4ada9, roughness: 0.32, metalness: 0.65 });
  const g = new THREE.Group(), parts = {};
  const add = (name, mesh, label, out) => { mesh.castShadow = true; g.add(mesh); parts[name] = { mesh, home: mesh.position.clone(), out: new THREE.Vector3(...(out || [0, 0, 0])), label }; return mesh; };
  // handle and neck
  add('grip', new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.86, 6, 16).rotateZ(Math.PI / 2), earth), null).position.set(0, 1.62, 0);
  add('neck', new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.36, 16), dark), null).position.set(0, 1.4, 0);
  add('force', new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.4, metalness: 0.3 })), 'Medidor de compactación', [-1.05, 0.25, 0]).position.set(0, 1.5, 0);
  // body
  const body = add('body', new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.92, 0.32, 5, 0.1), shell), null, [0, 0, -0.55]); body.position.set(0, 0.8, 0);
  const solar = add('solar', new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.2, 0.03, 3, 0.012), new THREE.MeshStandardMaterial({ color: 0x1f3550, roughness: 0.35, metalness: 0.3 })), 'Panel solar', [0.95, 0.45, 0.45]); solar.position.set(0, 1.08, 0.165);
  const button = add('button', new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2e7d52, roughness: 0.45 })), 'Botón Medir', [0.95, 0.05, 0.5]); button.position.set(0, 0.82, 0.175);
  const leds = [0xd64b3a, 0xe8c547, 0x3fa66b].map((c, k) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05, roughness: 0.3 }));
    m.position.set(-0.13 + k * 0.13, 0.58, 0.16); g.add(m); return m;
  });
  parts.leds = { mesh: leds[1], home: leds[1].position.clone(), out: new THREE.Vector3(), label: '3 luces y pitido' };
  // internals (hidden inside the body until exploded)
  const pcb = new THREE.Group();
  pcb.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.025), new THREE.MeshStandardMaterial({ color: 0x1f6b45, roughness: 0.6 })));
  pcb.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.03).translate(0.05, 0, 0.02), steel));
  add('esp32', pcb, 'ESP32 · Bluetooth', [-1.1, 0.2, 0.1]).position.set(0, 0.92, 0);
  const gps = new THREE.Group();
  gps.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: 0x2a3a52, roughness: 0.6 })));
  gps.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.03).translate(0, 0, 0.025), new THREE.MeshStandardMaterial({ color: 0xc8a36a, roughness: 0.5 })));
  add('gps', gps, 'GPS', [1.05, 0.3, 0.05]).position.set(0.08, 0.66, 0);
  add('battery', new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 20).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2e7d52, roughness: 0.4 })), 'Batería', [-1.0, -0.25, 0.05]).position.set(0, 0.6, -0.02);
  // probe
  add('shaft', new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 20), steel), null).position.set(0, -0.42, 0);
  add('soil', new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 24), new THREE.MeshStandardMaterial({ color: 0x235f40, roughness: 0.5 })), 'Sensor de suelo todo en uno', [0.95, 0, 0]).position.set(0, -0.72, 0);
  add('color', new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0x0f2a22, roughness: 0.25, metalness: 0.2 })), 'Sensor de color', [-0.95, 0.05, 0]).position.set(0, -1.15, 0);
  add('tip', new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 20).rotateX(Math.PI), steel), null).position.set(0, -1.3, 0);
  return { g, parts, leds, button };
}
const devWorld = makeDevice(); devWorld.g.scale.setScalar(1.3); world.add(devWorld.g);

// ---------------------------------------------------------------- overlay (studio) scene
const studio = new THREE.Scene();
const ocam = new THREE.PerspectiveCamera(30, 1, 0.1, 100); ocam.position.set(0, 0, 8);
studio.add(new THREE.HemisphereLight(0xffffff, 0x33443a, 1.3));
const key = new THREE.DirectionalLight(0xfff6ea, 2.2); key.position.set(3, 4, 6); studio.add(key);
const rim = new THREE.DirectionalLight(0x9fe0bb, 1.4); rim.position.set(-5, 2, -4); studio.add(rim);
const devStudio = makeDevice(); studio.add(devStudio.g);
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const devShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
studio.add(devShadow);

const screenCanvas = document.createElement('canvas'); screenCanvas.width = SW; screenCanvas.height = SH;
const sctx = screenCanvas.getContext('2d');
const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8;
const phone = new THREE.Group();
phone.add(new THREE.Mesh(new RoundedBoxGeometry(1, 2.1, 0.1, 6, 0.13), new THREE.MeshStandardMaterial({ color: 0x1e2925, roughness: 0.42, metalness: 0.25 })));
const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.93, 0.93 * SH / SW), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
screen.position.z = 0.052; phone.add(screen);
phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.04), new THREE.MeshStandardMaterial({ color: 0x2c3833 })).translateX(0.51).translateY(0.45));
studio.add(phone);

// ---------------------------------------------------------------- per-frame
const S = { y: scrollY };
let lastScreen = '', fontsReady = false, now = 0, curAct = -1;
const project = (v, camera) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * VW, (-p.y * 0.5 + 0.5) * VH]; };

function layout(collapse, phoneIn) {
  const W = VW, H = VH; let rx, ry, rw, rh;
  if (mobile) { rx = 0; ry = 0; rw = W; rh = H * lerp(0.5, 1, collapse); }
  else { rx = W * 0.45 * (1 - collapse); ry = 0; rw = W - rx; rh = H; }
  const zoom = H / rh;
  const offX = W / 2 - (rx + rw / 2), offY = H / 2 - (ry + rh / 2);
  // portrait stage is narrow: the world camera zooms less on phones.
  // while the phone is on stage, the world's focus point slides left so the phone never covers it
  const shift = (mobile ? 0.14 : 0.17) * rw * phoneIn;
  for (const c of [cam, ocam]) { c.aspect = W / H; c.zoom = c === cam && mobile ? zoom * 0.45 : zoom; c.setViewOffset(W, H, offX + (c === cam ? shift : 0), offY, W, H); c.updateProjectionMatrix(); }
  const upp = (2 * 8 * Math.tan(THREE.MathUtils.degToRad(15))) / (H * zoom);
  return { sw: rw * upp, sh: rh * upp };
}

function frame(t) {
  requestAnimationFrame(frame);
  now = reduce ? 0 : t / 1000;
  let y = S.y;
  if (reduce) { const a = actAt(scrollY + VH * 0.3); const st = (acts[a.i].dataset.stops || '0.9').split(' ').map(Number); y = yOf(acts[a.i].id, st[st.length - 1]); }
  const { i, q } = actAt(y);
  const id = acts[i].id;
  if (i !== curAct) onAct(i);

  const collapse = val('collapse', y);
  const { sw, sh } = layout(collapse, val('phoneS', y) * val('phoneScale', y));

  // camera
  const c = val('cam', y), orbit = val('orbit', y);
  V1.set(c[0], c[1], c[2]);
  if (orbit > 0) V1.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbit * (now * 0.05 + (y / VH) * 0.15));
  cam.position.copy(V1); cam.lookAt(c[3], c[4], c[5]);

  // world uniforms
  const deforest = val('deforest', y), late = val('poolsLate', y), heal = val('heal', y);
  U.uDeforest.value = deforest; U.uGray.value = val('gray', y); U.uScan.value = val('scan', y); U.uGlow.value = val('scanGlow', y);
  U.uZoneVis.value = val('zoneVis', y); U.uGrid.value = val('grid', y); U.uMode.value = val('mode', y); const relief = (U.uRelief.value = val('relief', y));
  U.uHatch.value = val('hatch', y); U.uHeal.value = heal;
  const fA = val('focusA', y), fB = val('focusB', y);
  U.uFocus.value.set(fB > fA ? MERCURY[0] : FOCUS_RED[0], fB > fA ? MERCURY[1] : FOCUS_RED[1], fB > fA ? 3.4 : 6 + Math.sin(q * 6) * 0.2, Math.max(fA, fB));
  POOLS.forEach((p, k) => {
    const open = p.early ? 1 : late; U.uPools.value[k].w = open;
    const w = water[k]; w.scale.setScalar(Math.max(0.001, open)); w.visible = open > 0.01;
    w.position.y = baseHeight(p.x, p.z) * (1 + relief * 1.3) - 0.62;
    w.material.color.copy(turbid).lerp(clear, heal);
  });
  updateTrees(deforest, val('saplings', y), heal);
  const lineX = lerp(-HALF - 2, HALF + 2, U.uScan.value);
  wall.position.set(lineX, 2.2, 0); wall.material.uniforms.uO.value = U.uGlow.value; wall.visible = U.uGlow.value > 0.01;
  const ol = val('outline', y), olv = val('outlineVis', y);
  tube.visible = walker.visible = olv > 0.01; tube.material.opacity = olv;
  tube.geometry.setDrawRange(0, Math.floor(tubeGeo.index.count * ol / 36) * 36);
  walker.position.copy(pCurve.getPointAt(Math.min(0.999, ol))).add(V2.set(0, 0.4, 0)); walker.visible = olv > 0.01 && ol > 0.001 && ol < 0.999;
  const pv = val('points', y);
  points.forEach((g, k) => { g.visible = pv > 0.01; g.scale.setScalar(Math.max(0.001, pv) * (k === 3 ? 1 + 0.25 * (1 - val('stake', y)) : 1)); });

  // world device: stake into the measuring point
  const stake = val('stake', y), sv = val('stakeVis', y), dw = devWorld.g;
  dw.visible = sv > 0.01;
  const gy = baseHeight(MEASURE[0], MEASURE[1]);
  dw.position.set(MEASURE[0] + 0.9, gy + 1.3 * 1.36 - 1.3 * 0.75 * stake + (1 - stake) * 6, MEASURE[1] + 0.4);
  dw.rotation.y = -0.5;
  devWorld.button.position.z = 0.175 - 0.03 * val('press', y);
  const led = val('led', y);
  devWorld.leds.forEach((m, k) => { m.material.emissiveIntensity = k === 1 ? 0.05 + 2.2 * led : 0.05; });
  points[3].visible = pv > 0.01 && stake < 0.98;

  // studio: device + phone
  const devS = val('devS', y), ex = val('explode', y), dS = devStudio;
  dS.g.visible = devS > 0.01;
  const dScale = sh * (id === 'dispositivo' ? 0.5 : 0.42) / 3.1 * Math.max(0.001, devS);
  dS.g.scale.setScalar(dScale);
  dS.g.position.set(val('devX', y) * sw, -0.05 * sh, 0);
  dS.g.rotation.set(0.08, val('devRot', y), 0);
  for (const p of Object.values(dS.parts)) if (p.out.lengthSq()) p.mesh.position.copy(p.home).addScaledVector(p.out, inOut(ex));
  dS.leds.forEach((m, k) => { m.material.emissiveIntensity = k === 2 && id === 'conectar' && q > 0.72 ? 2 : 0.05; });
  devShadow.visible = dS.g.visible; devShadow.material.opacity = devS * 0.8;
  devShadow.scale.setScalar(dScale * 1.2); devShadow.position.set(dS.g.position.x, dS.g.position.y - 1.45 * dScale, -0.2);
  devShadow.rotation.x = -1.2;

  const pS = val('phoneS', y);
  phone.visible = pS > 0.01;
  const ps = Math.min(sh * 0.8 / 2.1, sw * 0.46) * val('phoneScale', y);
  const px = Math.min(sw / 2 - ps * 0.55 - sw * 0.04, sw * (mobile ? 0.2 : 0.22));
  let shake = 0; if (id === 'medir' && q > 0.27 && q < 0.35) shake = Math.sin(q * 900) * 0.025 * Math.sin((q - 0.27) / 0.08 * Math.PI);
  phone.scale.setScalar(ps * Math.max(0.001, pS));
  phone.position.set(px + (1 - pS) * sw * 0.6, -0.02 * sh - (1 - pS) * sh * 0.2, 0);
  phone.rotation.set(0.03, -0.14 + (1 - pS) * 0.5, shake);

  // phone screen
  const map = { conectar: 'connect', terreno: 'terrain', escaneo: 'scan', medir: 'measure', subir: 'sync', mapa: 'map', hacer: 'todo', mercurio: 'mercury', tiempo: 'time' };
  const scr = map[id] || (i < idx.conectar ? 'connect' : 'time');
  const sq = map[id] ? q : i < idx.conectar ? 0 : 1;
  const view = q < 0.38 ? 0 : q < 0.7 ? 1 : 2;
  const sKey = scr + Math.round(sq * 400) + (scr === 'map' ? view : '');
  if (fontsReady && phone.visible && sKey !== lastScreen) { lastScreen = sKey; drawScreen(sctx, scr, sq, view); screenTex.needsUpdate = true; }
  if (id === 'mapa') document.querySelectorAll('.views li').forEach((li) => li.classList.toggle('is-on', +li.dataset.view === view));

  // dom
  // phones: the stage sits above the paper (flowing text passes under it) until the close takes the screen
  stage.style.zIndex = mobile && collapse < 0.001 ? '3' : '';
  stage.style.clipPath = mobile && collapse < 0.001 ? `inset(0 0 ${Math.round(VH * 0.5)}px 0)` : '';
  stage.querySelector('.stage__caption').classList.toggle('is-on', pS > 0.5);
  $('#paperBg').style.transform = mobile ? `translateY(${(collapse * 100).toFixed(2)}%)` : `scaleX(${(1 - collapse).toFixed(4)})`;
  $('#divider').classList.toggle('is-gone', collapse > 0.5);
  document.documentElement.style.setProperty('--close-scrim', val('closeScrim', y).toFixed(3));
  const dim = val('dim', y);
  const total = Math.max(1, document.documentElement.scrollHeight - VH);
  $('#dividerFill').style.transform = mobile ? `scaleX(${(scrollY / total).toFixed(4)})` : `scaleY(${(scrollY / total).toFixed(4)})`;

  // render
  renderer.clear();
  world.fog.near = 110 + c[1] * 0.6; world.fog.far = 340 + c[1] * 1.5;
  renderer.toneMappingExposure = 1.05 * (1 - dim * 0.75);
  renderer.render(world, cam);
  renderer.toneMappingExposure = 1.05;
  renderer.clearDepth();
  renderer.render(studio, ocam);
  drawFx(id, q, ex);

  if (reduce) stage.dataset.scVerifyHold = 'true'; // reduced motion: one deliberate still per act
  stage.dataset.scVerifyState = [i, cam.position.x.toFixed(1), cam.position.y.toFixed(1), cam.position.z.toFixed(1), U.uScan.value.toFixed(3), U.uGray.value.toFixed(2), heal.toFixed(2), ex.toFixed(2), sKey, collapse.toFixed(2), deforest.toFixed(2)].join('|');
}

// ---------------------------------------------------------------- 2D effects
let fxDrew = false;
function drawFx(id, q, ex) {
  const dpr = fx.width / VW;
  // clear by reallocation: clearRect left stale pulses behind in some renderers
  if (fxDrew) { fx.width = fx.width; fxDrew = false; }
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const phoneC = () => project(phone.localToWorld(new THREE.Vector3(0, 0.2, 0.06)), ocam);
  const ring = (x, y, r, a, col = '127,209,160', w = 3) => { fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.strokeStyle = `rgba(${col},${a})`; fctx.lineWidth = w; fctx.stroke(); };

  if (id === 'dispositivo' && ex > 0.55) { fxDrew = true;
    const a = clamp01((ex - 0.55) / 0.3);
    fctx.font = `600 ${mobile ? 11 : 14}px Inter, sans-serif`; fctx.textBaseline = 'middle';
    const [cx] = project(devStudio.g.getWorldPosition(new THREE.Vector3()), ocam);
    const cols = { l: [], r: [] };
    for (const p of Object.values(devStudio.parts)) {
      if (!p.label) continue;
      const [x, y] = project(p.mesh.getWorldPosition(new THREE.Vector3()), ocam);
      cols[x >= cx ? 'r' : 'l'].push({ x, y, label: p.label });
    }
    const gap = mobile ? 24 : 34;
    for (const side of ['l', 'r']) {
      const list = cols[side].sort((u, v) => u.y - v.y);
      list.forEach((it, k) => { it.ly = k ? Math.max(it.y, list[k - 1].ly + gap) : it.y; });
      const colX = side === 'r' ? Math.max(...list.map((it) => it.x)) + 34 : Math.min(...list.map((it) => it.x)) - 34;
      for (const it of list) {
        fctx.globalAlpha = a; fctx.strokeStyle = '#7FD1A0'; fctx.lineWidth = 1.5;
        fctx.beginPath(); fctx.moveTo(it.x, it.y); fctx.lineTo(colX, it.ly); fctx.stroke();
        fctx.beginPath(); fctx.arc(it.x, it.y, 3.5, 0, 7); fctx.fillStyle = '#7FD1A0'; fctx.fill();
        const w = fctx.measureText(it.label).width + 18, bx = side === 'r' ? colX : colX - w;
        fctx.fillStyle = 'rgba(10,30,23,0.9)'; fctx.beginPath(); fctx.roundRect(bx, it.ly - 14, w, 28, 6); fctx.fill();
        fctx.fillStyle = '#F5F1E8'; fctx.textAlign = 'left'; fctx.fillText(it.label, bx + 9, it.ly + 1);
      }
    }
    fctx.globalAlpha = 1;
  }
  if (id === 'conectar' && q > 0.36 && q < 0.8) { fxDrew = true;
    const [dx, dy] = project(devStudio.g.localToWorld(new THREE.Vector3(0, 0.8, 0.2)), ocam), [px, py] = phoneC();
    const a = Math.min(clamp01((q - 0.36) / 0.05), clamp01((0.8 - q) / 0.05));
    for (let k = 0; k < 4; k++) {
      const f = (now * 0.5 + q * 3 + k / 4) % 1, x = lerp(dx, px, f), y = lerp(dy, py, f) - Math.sin(f * Math.PI) * 40;
      ring(x, y, 10 + f * 26, a * Math.sin(f * Math.PI) * 0.9, '232,197,71', 3);
    }
  }
  if (id === 'medir') { fxDrew = true;
    const [tx, ty] = project(devWorld.g.localToWorld(new THREE.Vector3(0, -1.0, 0)), cam);
    const [hx, hy] = project(devWorld.g.localToWorld(new THREE.Vector3(0, 0.8, 0.2)), cam);
    if (q > 0.46 && q < 0.62) for (let k = 0; k < 3; k++) { const f = clamp01((q - 0.46 - k * 0.05) / 0.06); if (f > 0 && f < 1) ring(tx, ty, 8 + f * 70, (1 - f) * 0.9); }
    if (q > 0.6 && q < 0.7) { const f = (q - 0.6) / 0.1; for (let k = 0; k < 3; k++) { fctx.beginPath(); fctx.arc(hx + 18, hy, 14 + k * 12 + f * 10, -0.6, 0.6); fctx.strokeStyle = `rgba(245,241,232,${(1 - f) * 0.9})`; fctx.lineWidth = 3; fctx.stroke(); } }
    if (q > 0.66 && q < 0.88) {
      const [px, py] = phoneC(), a = Math.min(clamp01((q - 0.66) / 0.03), clamp01((0.88 - q) / 0.03));
      for (let k = 0; k < 26; k++) {
        const f = (k / 26 + now * 0.35 + q * 2) % 1, cx = (hx + px) / 2, cy = Math.min(hy, py) - 120;
        const x = (1 - f) * (1 - f) * hx + 2 * (1 - f) * f * cx + f * f * px, y = (1 - f) * (1 - f) * hy + 2 * (1 - f) * f * cy + f * f * py;
        fctx.beginPath(); fctx.arc(x, y, 3.2, 0, 7); fctx.fillStyle = `rgba(232,197,71,${a * Math.sin(f * Math.PI)})`; fctx.fill();
      }
    }
  }
  if (id === 'subir' && q < 0.5) { fxDrew = true;
    const [px, py] = phoneC(), a = Math.min(clamp01(q / 0.05), clamp01((0.5 - q) / 0.06)), top = 90;
    fctx.globalAlpha = a; fctx.fillStyle = 'rgba(245,241,232,0.92)';
    const cx = px, cy = top; fctx.beginPath(); fctx.arc(cx - 22, cy + 6, 18, 0, 7); fctx.arc(cx, cy - 6, 24, 0, 7); fctx.arc(cx + 24, cy + 6, 18, 0, 7); fctx.fill(); fctx.fillRect(cx - 40, cy + 6, 82, 18);
    for (let k = 0; k < 18; k++) { const f = (k / 18 + now * 0.4 + q * 2) % 1; fctx.beginPath(); fctx.arc(px + Math.sin(k * 2.3) * 30, lerp(py - 80, top + 30, f), 3, 0, 7); fctx.fillStyle = `rgba(127,209,160,${Math.sin(f * Math.PI)})`; fctx.fill(); }
    fctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- acts, divider, notes
const notes = $('#notes');
function onAct(i) {
  curAct = i;
  const a = acts[i];
  $('#notesAct').textContent = a.dataset.name; $('#notesTime').textContent = `≈ ${a.dataset.sec} s`;
  $('#notesBody').innerHTML = a.querySelector('template.note')?.innerHTML || '';
  $('#dividerNow').textContent = a.dataset.name;
  document.querySelectorAll('#dividerActs li').forEach((li, k) => { li.classList.toggle('is-now', k === i); li.classList.toggle('is-done', k < i); });
}
function buildDivider() {
  const ol = $('#dividerActs'); ol.innerHTML = '';
  const total = Math.max(1, document.documentElement.scrollHeight - VH);
  acts.forEach((a, k) => {
    const li = document.createElement('li'); li.style.top = `${(Math.min(1, geo[k].top / total) * 100).toFixed(2)}%`;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = a.dataset.name;
    b.addEventListener('click', () => goTo(stopsOf(k)[0]));
    li.appendChild(b); ol.appendChild(li);
  });
  curAct = -1;
}

// ---------------------------------------------------------------- presentation
const stopsOf = (k) => (acts[k].dataset.stops || '0.5').split(' ').map((s) => Math.round(yOf(acts[k].id, +s)));
const allStops = () => acts.flatMap((_, k) => stopsOf(k));
const proxy = { y: 0 };
let nav = null, play = null;
const setScroll = () => window.scrollTo({ top: proxy.y, behavior: 'instant' });
function goTo(target) {
  stopPlay(); nav?.kill(); proxy.y = scrollY;
  const d = Math.abs(target - scrollY) / VH;
  nav = gsap.to(proxy, { y: target, duration: reduce ? 0.01 : Math.min(4, Math.max(0.9, d * 0.85)), ease: 'power2.inOut', onUpdate: setScroll });
}
function step(dir) {
  const st = allStops(), y = scrollY;
  const t = dir > 0 ? st.find((s) => s > y + 4) : [...st].reverse().find((s) => s < y - 4);
  if (t !== undefined) goTo(t); else if (dir > 0) goTo(document.documentElement.scrollHeight - VH);
}
const playBtn = $('#play');
function stopPlay() { if (!play) return; play.kill(); play = null; playBtn.setAttribute('aria-pressed', 'false'); playBtn.querySelector('.play__label').textContent = 'Reproducir'; }
function startPlay() {
  nav?.kill(); proxy.y = scrollY;
  const end = document.documentElement.scrollHeight - VH;
  let { i } = actAt(scrollY);
  if (scrollY >= end - 4) { window.scrollTo({ top: 0, behavior: 'instant' }); proxy.y = 0; i = 0; }
  const tl = gsap.timeline({ onUpdate: setScroll, onComplete: stopPlay });
  for (let k = i; k < acts.length; k++) {
    const to = k + 1 < acts.length ? geo[k + 1].top : end;
    const from = Math.max(proxy.y, geo[k].top), frac = clamp01((to - from) / Math.max(1, to - geo[k].top));
    if (to > from) tl.to(proxy, { y: to, duration: +acts[k].dataset.sec * frac, ease: 'none' });
  }
  play = tl; playBtn.setAttribute('aria-pressed', 'true'); playBtn.querySelector('.play__label').textContent = 'Pausa';
}
playBtn.addEventListener('click', () => (play ? stopPlay() : startPlay()));
addEventListener('wheel', () => { stopPlay(); nav?.kill(); }, { passive: true });
addEventListener('touchstart', () => { stopPlay(); nav?.kill(); }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey && e.target.tagName !== 'BUTTON')) { e.preventDefault(); step(1); }
  else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); step(-1); }
  else if (k === 'n' || k === 'N') notes.hidden = !notes.hidden;
  else if (k === 'p' || k === 'P') play ? stopPlay() : startPlay();
  else if (k === 'Home') { e.preventDefault(); goTo(0); }
  else if (k === 'End') { e.preventDefault(); goTo(document.documentElement.scrollHeight - VH); }
});

// ---------------------------------------------------------------- boot
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 1.6);
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  fx.width = Math.round(innerWidth * dpr); fx.height = Math.round(innerHeight * dpr);
  measure(); compileScore(); buildDivider(); lastScreen = '';
}

// Cue windows are authored in act travel (q: 0 = act top at viewport top, 1 = act end);
// the engine reads flow progress p, so translate once before mounting.
function prepareCues() {
  acts.forEach((a) => {
    const k = +a.dataset.span; a.style.setProperty('--span', k);
    const toP = (q) => (q * (k - 1) + 1) / (k + 1);
    const ramp = 0.07 * (k - 1) / (k + 1);
    const beat = a.querySelector('.beat');
    a.querySelectorAll('[data-q]').forEach((el) => {
      const [f, t] = el.dataset.q.split(' ').map(Number);
      const from = toP(f);
      if (t === undefined) el.setAttribute('data-sc-cue', `${from.toFixed(4)} 9 ${(ramp / (9 - from)).toFixed(4)} 0.01`);
      else { const to = toP(t), w = to - from, r = Math.min(0.3, ramp / w); el.setAttribute('data-sc-cue', `${from.toFixed(4)} ${to.toFixed(4)} ${r.toFixed(3)} ${r.toFixed(3)}`); }
    });
    // A beat whose copy cannot fit its sticky frame (phones, short laptops) becomes ordinary flow text.
    const fit = [...beat.querySelectorAll(':scope > .copy')].every((c) => c.scrollHeight <= beat.clientHeight - 16);
    if (!fit && !a.classList.contains('act--close')) {
      beat.classList.add('beat--long');
      a.querySelectorAll('[data-sc-cue]').forEach((el) => { el.removeAttribute('data-sc-cue'); el.setAttribute('data-sc-in', ''); });
    }
  });
}

document.fonts.ready.then(async () => {
  await Promise.all(['600 40px "Space Grotesk"', '500 30px "Inter"', '650 30px "Inter"'].map((f) => document.fonts.load(f)));
  fontsReady = true;
  prepareCues();
  window.ScrollCraft.mount(document.body);
  resize();
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => gsap.to(S, { y: self.scroll(), duration: reduce ? 0 : 0.7, ease: 'power3.out', overwrite: true }), onRefresh: () => { measure(); compileScore(); } });
  S.y = scrollY;
  addEventListener('resize', () => { resize(); ScrollTrigger.refresh(); });
  requestAnimationFrame(frame);
  document.documentElement.classList.add('is-ready');
});

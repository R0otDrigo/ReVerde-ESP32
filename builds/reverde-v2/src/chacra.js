// The chacra: a floating block of soil with a natural outline, layered cut faces,
// pools, forest, stumps, tracks, and an extractable chunk for the scan.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import TEX from './textures.js';
import { HALF, DEPTH, CUT, CHUNK, POOLS, baseHeight, detail, damage, zoneV, outlineR, OUT_SX, inside, sstep, fbm } from './field.js';

const loader = new THREE.TextureLoader();
export function tex(name, srgb = true, rep = 1, aniso = 16) {
  const t = loader.load(TEX[name]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
  t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- shared uniforms
export const U = {
  uTime: { value: 0 }, uHeal: { value: 0 }, uZoneVis: { value: 0 }, uScanX: { value: -99 }, uScanOn: { value: 0 },
  uGreenX: { value: -99 }, uChunkOut: { value: 0 }, uChunk: { value: new THREE.Vector3(CHUNK.x, CHUNK.z, CHUNK.h) },
  uContour: { value: 0 }, uFill: { value: 0 }, uHMin: { value: -0.5 }, uHMax: { value: 0.5 },
  uPools: { value: POOLS.map((p) => new THREE.Vector4(p.x, p.z, p.r, 1)) },
  uFocus: { value: new THREE.Vector4(0, 0, 1, 0) },
};

// mask texture: R inside (soft), G damage, B zone value, A detail
const MN = 256, mdata = new Uint8Array(MN * MN * 4);
for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) {
  const x = ((i + 0.5) / MN) * 2 * HALF - HALF, z = ((j + 0.5) / MN) * 2 * HALF - HALF, o = (j * MN + i) * 4;
  const a = Math.atan2(z, x / OUT_SX), r = Math.hypot(x / OUT_SX, z), edge = outlineR(a);
  mdata[o] = sstep(edge + 0.02, edge - 0.02, r) * 255; mdata[o + 1] = damage(x, z) * 255; mdata[o + 2] = zoneV(x, z) * 255; mdata[o + 3] = detail(x, z) * 255;
}
const maskTex = new THREE.DataTexture(mdata, MN, MN, THREE.RGBAFormat); maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;

// tracks left by machinery on the mined side (quadratic curves, in xz)
const TRACKS = [[[0.2, -3.6], [2.6, -1.0], [4.6, -2.2]], [[-0.4, 3.6], [1.8, 2.4], [4.8, 3.2]]];

function terrainMaterial(isChunk) {
  const m = new THREE.MeshStandardMaterial({ map: tex('red_laterite_soil_stones_diffuse', true, 3), normalMap: tex('red_laterite_soil_stones_nor_gl', false, 3), roughness: 0.95, metalness: 0 });
  m.normalScale.set(0.8, 0.8);
  const tSand = tex('coast_sand_01_diffuse', true), tLeaves = tex('forest_leaves_04_diffuse', true);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { tMask: { value: maskTex }, tSand: { value: tSand }, tLeaves: { value: tLeaves }, uIsChunk: { value: isChunk ? 1 : 0 } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vP;
uniform sampler2D tMask, tSand, tLeaves; uniform float uIsChunk, uHeal, uZoneVis, uScanX, uScanOn, uGreenX, uChunkOut, uContour, uFill, uHMin, uHMax, uTime;
uniform vec3 uChunk; uniform vec4 uPools[2]; uniform vec4 uFocus;
float segD(vec2 p, vec2 a, vec2 b, vec2 c) { float d = 1e3; vec2 q0 = a; for (int i = 1; i <= 16; i++) { float t = float(i) / 16.; vec2 q1 = mix(mix(a, b, t), mix(b, c, t), t); vec2 pa = p - q0, ba = q1 - q0; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); d = min(d, length(pa - ba * h)); q0 = q1; } return d; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
// local position on the chacra (chunk geometry is local to its own centre)
vec2 lp = uIsChunk > .5 ? vP.xz + uChunk.xy : vP.xz;
vec4 mk = texture2D(tMask, (lp + ${HALF.toFixed(1)}) / ${(2 * HALF).toFixed(1)});
if (uIsChunk < .5) {
  if (mk.r < .5) discard;
  if (uChunkOut > .001) { vec2 dd = abs(lp - uChunk.xy); if (max(dd.x, dd.y) < uChunk.z) discard; }
}
vec2 wuv = lp * .34;
vec3 lat = diffuseColor.rgb * vec3(1.02, .93, .88);
vec3 sand = texture2D(tSand, wuv * 1.1).rgb * vec3(1.06, 1.0, .9);
vec3 leaves = texture2D(tLeaves, wuv * 1.5).rgb * .92;
float dmg = mk.g;
float zv = mk.b;
float hv = clamp(zv + uHeal * (.72 + .35 * mk.a), 0., 1.);
float regrow = max(step(lp.x, uGreenX) * dmg, uHeal * smoothstep(.55, .9, hv) * dmg);
vec3 col = mix(lat, sand, dmg * smoothstep(.25, .75, mk.a + .25 + .3 * sin(lp.x * 1.7 + lp.y)));
col = mix(col, leaves, max((1. - dmg) * .9, regrow * .75));
col = mix(col, col * vec3(.78, 1.08, .72), regrow * .55);
// machinery tracks: two treads, fading where the soil recovers
float tr = min(segD(lp, vec2(${TRACKS[0][0].join(',')}), vec2(${TRACKS[0][1].join(',')}), vec2(${TRACKS[0][2].join(',')})),
               segD(lp, vec2(${TRACKS[1][0].join(',')}), vec2(${TRACKS[1][1].join(',')}), vec2(${TRACKS[1][2].join(',')})));
float tread = (1. - smoothstep(.04, .07, abs(tr - .22))) * (.65 + .35 * step(.5, fract(lp.x * 9. + lp.y * 9.)));
col = mix(col, col * .72, tread * dmg * (1. - regrow));
// wet shores
float wet = 0.;
for (int i = 0; i < 2; i++) { float d = length(lp - uPools[i].xy); wet = max(wet, (1. - smoothstep(uPools[i].z * .9, uPools[i].z * 1.45, d)) * uPools[i].w); }
col *= 1. - .42 * wet;
// zone colours, translucent over the real soil
vec3 zc = hv < .38 ? vec3(.82,.28,.23) : hv < .66 ? vec3(.89,.70,.25) : vec3(.18,.62,.36);
col = mix(col, zc, uZoneVis * .55);
// red ring around a marked zone
float fd = length(lp - uFocus.xy);
col = mix(col, vec3(.82,.28,.23), (1. - smoothstep(.05, .13, abs(fd - uFocus.z))) * uFocus.w * .9);
if (uIsChunk > .5) {
  float k = 11. / max(.001, uHMax - uHMin), hc = (vP.y - uHMin) * k, f = fract(hc), w = fwidth(hc);
  float line = 1. - smoothstep(w * .5, w * 1.5, min(f, 1. - f));
  float n = floor(hc + .5), ang = atan(vP.z, vP.x) / 6.2832 + .5;
  float total = (uHMax - uHMin) * k + 1.;
  float band = clamp((vP.y - uHMin) / max(.001, uHMax - uHMin), 0., 1.);
  col = mix(col, zc, .5 * step(band, uFill * 1.02) * (1. - uZoneVis));
  col = mix(col, vec3(1.), line * step(n + ang, uContour * (total + 1.)) * .95);
}
diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .32, wet);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(.25, .75, .54) * exp(-abs(lp.x - uScanX) * 7.) * uScanOn * .9;`);
  };
  return m;
}

// layered soil profile for the cut faces
function strataTexture() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const band = (y0, y1, col) => { g.fillStyle = col; g.fillRect(0, y0 * H, W, (y1 - y0) * H + 1); };
  const wobble = (y, amp, col, th) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, y * H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y * H + Math.sin(x * 0.02) * amp + Math.sin(x * 0.051 + 2) * amp * 0.6); g.lineTo(W, y * H + th); g.lineTo(0, y * H + th); g.fill(); };
  band(0, 1, '#9A4E2E');
  wobble(0, 2, '#3B2A1E', 0.06 * H);           // hojarasca + materia orgánica
  wobble(0.06, 3, '#5a3a24', 0.06 * H);
  wobble(0.55, 6, '#CDBA94', 0.24 * H);        // arena de relave
  wobble(0.79, 5, '#8E8A80', 0.17 * H);        // grava
  wobble(0.955, 2, '#2C6B73', 0.05 * H);       // línea de agua
  const rnd = (s) => { let x = Math.sin(s) * 1e4; return x - Math.floor(x); };
  for (let k = 0; k < 9000; k++) { // mottling, roots, pebbles
    const x = rnd(k * 1.3) * W, y = rnd(k * 2.7 + 1) * H, yy = y / H;
    if (yy < 0.12) { g.fillStyle = rnd(k) > 0.5 ? 'rgba(120,90,40,.5)' : 'rgba(20,14,10,.4)'; g.fillRect(x, y, 3, 1.5); }
    else if (yy < 0.55) { g.fillStyle = rnd(k) > 0.5 ? 'rgba(170,96,60,.35)' : 'rgba(110,52,30,.35)'; g.beginPath(); g.arc(x, y, 1 + rnd(k + 3) * 3, 0, 7); g.fill(); }
    else if (yy < 0.79) { g.fillStyle = 'rgba(160,145,110,.35)'; g.fillRect(x, y, 6 + rnd(k) * 20, 1); }
    else if (yy < 0.955) { g.fillStyle = rnd(k) > 0.5 ? 'rgba(110,106,98,.9)' : 'rgba(170,166,156,.9)'; g.beginPath(); g.ellipse(x, y, 2 + rnd(k + 5) * 5, 1.5 + rnd(k + 7) * 3, rnd(k) * 3, 0, 7); g.fill(); }
  }
  for (let k = 0; k < 40; k++) { const x = rnd(k * 9.1) * W; g.strokeStyle = 'rgba(40,28,18,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0.05 * H); g.bezierCurveTo(x + 10, 0.15 * H, x - 12, 0.25 * H, x + 6, (0.2 + rnd(k) * 0.25) * H); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 16; return t;
}
const strata = strataTexture();
const strataMat = new THREE.MeshStandardMaterial({ map: strata, roughness: 0.92, bumpMap: strata, bumpScale: 2.2, side: THREE.DoubleSide });

// a wall from a polyline of (x,z) down to y=bottom, v=1 at the top
function wall(pts, bottom, topOf, closed, uScale = 1.2) {
  const pos = [], uv = [], idx = []; let acc = 0;
  const n = pts.length + (closed ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i % pts.length];
    if (i) { const [px, pz] = pts[(i - 1) % pts.length]; acc += Math.hypot(x - px, z - pz); }
    const top = topOf(x, z);
    pos.push(x, top, z, x, bottom, z); uv.push(acc * uScale / DEPTH * 0.5, 1, acc * uScale / DEPTH * 0.5, 1 - (top - bottom) / DEPTH);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const square = (h, n) => { const p = []; for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) { const t = -h + (2 * h * i) / n; p.push(s === 0 ? [t, -h] : s === 1 ? [h, t] : s === 2 ? [-t, h] : [-h, -t]); } return p; };

// ---------------------------------------------------------------- vegetation
const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
function colorize(g, fn) { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const [r, gg, b] = fn(p.getX(i), p.getY(i), p.getZ(i), n ? n.getY(i) : 1); c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
function blob(r, sx, sy, sz, x, y, z, seed) {
  let g = new THREE.IcosahedronGeometry(r, 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i); const k = 1 + (fbm(vx * 3 + seed, vz * 3 + vy * 2) - 0.5) * 0.45; p.setXYZ(i, vx * k * sx + x, vy * k * sy + y, vz * k * sz + z); }
  g.computeVertexNormals(); return g;
}
const leafAO = (top, bottom) => (x, y, z, ny) => { const t = THREE.MathUtils.clamp((y - bottom) / (top - bottom), 0, 1); const l = 0.45 + 0.4 * t + 0.15 * Math.max(0, ny); return [l, l, l]; };
const woodAO = (h) => (x, y) => { const l = 0.55 + 0.45 * Math.min(1, y / h); return [l, l, l]; };
function trunk(h, r0, flare) {
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = t * h; pts.push(new THREE.Vector2(r0 * (1 - 0.45 * t) + flare * Math.pow(1 - Math.min(1, t * 6), 2), y)); }
  return new THREE.LatheGeometry(pts, 10);
}
function branch(x0, y0, x1, y1, z1, r) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x1 * 0.4, (y0 + y1) / 2 + 0.1, z1 * 0.4), new THREE.Vector3(x1, y1, z1)); return new THREE.TubeGeometry(c, 6, r, 5, false); }
function frond(len, ang, droop) {
  const pts = [], seg = 10; const g = new THREE.BufferGeometry(); const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, w = Math.sin(t * Math.PI) * 0.09 * len, x = t * len, y = -droop * t * t * len; pos.push(x, y, -w, x, y + 0.01, w); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.rotateZ(0.5); g.rotateY(ang); g.computeVertexNormals(); return g;
}
const TYPES = {
  castana: () => {
    const h = 1.35; const wood = mergeGeometries([trunk(h, 0.07, 0.07), branch(0, 1.0, 0.45, 1.4, 0.1, 0.03), branch(0, 1.05, -0.4, 1.38, -0.2, 0.03), branch(0, 1.1, 0.05, 1.42, 0.45, 0.025)]);
    const leaves = mergeGeometries([blob(0.42, 1.5, 0.75, 1.4, 0, 1.55, 0, 1), blob(0.36, 1.3, 0.75, 1.2, 0.45, 1.45, 0.15, 2), blob(0.36, 1.3, 0.7, 1.2, -0.42, 1.45, -0.2, 3), blob(0.33, 1.2, 0.75, 1.2, 0.05, 1.5, 0.48, 4), blob(0.3, 1.2, 0.7, 1.2, -0.1, 1.72, -0.1, 5)]);
    return { wood: colorize(wood, woodAO(h)), leaves: colorize(leaves, leafAO(1.95, 1.2)), top: 1.95 };
  },
  capas: () => {
    const h = 1.75; const wood = mergeGeometries([trunk(h, 0.05, 0.05), branch(0, 0.95, 0.3, 1.0, 0, 0.018), branch(0, 1.3, -0.25, 1.34, 0.1, 0.016)]);
    const leaves = mergeGeometries([blob(0.4, 1.4, 0.32, 1.4, 0, 1.0, 0, 6), blob(0.34, 1.25, 0.32, 1.25, 0, 1.36, 0, 7), blob(0.27, 1.15, 0.36, 1.15, 0, 1.68, 0, 8), blob(0.16, 1, 0.7, 1, 0, 1.9, 0, 9)]);
    return { wood: colorize(wood, woodAO(h)), leaves: colorize(leaves, leafAO(2.0, 0.9)), top: 2.0 };
  },
  aguaje: () => {
    const h = 1.5, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.08, 0.8, 0), new THREE.Vector3(0.05, h, 0.03));
    const wood = new THREE.TubeGeometry(c, 16, 0.045, 7, false);
    const fr = []; for (let i = 0; i < 13; i++) { const g = frond(0.62 + (i % 3) * 0.08, (i / 13) * Math.PI * 2 + rand() * 0.3, 0.7 + rand() * 0.5); g.translate(0.05, h, 0.03); fr.push(g); }
    fr.push(blob(0.07, 1, 1.3, 1, 0.05, h, 0.03, 10)); fr.forEach((g) => { if (g.attributes.uv) g.deleteAttribute('uv'); });
    const leaves = mergeGeometries(fr);
    return { wood: colorize(wood, woodAO(h)), leaves: colorize(leaves, leafAO(h + 0.25, h - 0.5)), top: h + 0.2 };
  },
  arbusto: () => {
    const wood = mergeGeometries([trunk(0.18, 0.03, 0.02)]);
    const leaves = mergeGeometries([blob(0.22, 1.2, 0.8, 1.2, 0, 0.26, 0, 11), blob(0.18, 1.1, 0.8, 1.1, 0.2, 0.22, 0.08, 12), blob(0.17, 1.1, 0.8, 1.1, -0.16, 0.2, -0.12, 13), blob(0.15, 1, 0.8, 1, 0.02, 0.38, 0.05, 14)]);
    return { wood: colorize(wood, woodAO(0.2)), leaves: colorize(leaves, leafAO(0.52, 0.05)), top: 0.52 };
  },
};
// one leaf/wood geometry needs uv-free consistency for merging; normalize attributes
for (const k of Object.keys(TYPES)) { const f = TYPES[k]; TYPES[k] = () => { const r = f(); if (r.leaves.attributes.uv) r.leaves.deleteAttribute('uv'); return r; }; }

export function windMaterial(params, amp) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.82 }, params));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 ip = vec3(instanceMatrix[3]);
#else
vec3 ip = vec3(0.);
#endif
float sway = pow(max(position.y, 0.) / 2., 2.) * ${amp.toFixed(3)};
transformed.x += sin(uTime * 1.25 + ip.x * .8 + ip.z * .5) * sway + sin(uTime * 3.1 + position.y * 4. + ip.x) * sway * .25;
transformed.z += cos(uTime * 1.05 + ip.z * .7) * sway * .6;`);
  };
  return m;
}
const GREENS = ['#2f5d34', '#3b6b3a', '#4a7c3f', '#2d4f2c', '#5b8a45', '#41673a'].map((c) => new THREE.Color(c));

// ---------------------------------------------------------------- build
export function buildChacra(envIntensity = 1) {
  const group = new THREE.Group();
  // top surface
  const top = new THREE.PlaneGeometry(2 * HALF, 2 * HALF, 260, 260).rotateX(-Math.PI / 2);
  { const p = top.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, baseHeight(p.getX(i), p.getZ(i))); top.computeVertexNormals(); }
  const terrain = new THREE.Mesh(top, terrainMaterial(false)); terrain.receiveShadow = true; terrain.castShadow = true; group.add(terrain);
  // cut faces along the outline + underside
  const N = 260, outline = []; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, r = outlineR(a) - 0.004; outline.push([Math.cos(a) * r * OUT_SX, Math.sin(a) * r]); }
  const side = new THREE.Mesh(wall(outline, -DEPTH, baseHeight, true), strataMat); side.castShadow = true; side.receiveShadow = true; group.add(side);
  const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, z)));
  const bottom = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 1 })); bottom.position.y = -DEPTH; group.add(bottom);

  // water
  const waterNormal = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); const img = g.createImageData(n, n);
    const hgt = (x, y) => Math.sin(x * 0.11) * Math.cos(y * 0.09) + Math.sin((x + y) * 0.05) * 0.6 + Math.sin(x * 0.23 - y * 0.17) * 0.3;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1), o = (y * n + x) * 4; img.data[o] = 128 - dx * 60; img.data[o + 1] = 128 - dy * 60; img.data[o + 2] = 255; img.data[o + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const waters = POOLS.map((p, k) => {
    const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = p.r * (0.86 + 0.1 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 7 + 2)); pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a8150, roughness: 0.14, metalness: 0, normalMap: waterNormal, normalScale: new THREE.Vector2(0.3, 0.3), envMapIntensity: 0.45 * envIntensity });
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts), 2).rotateX(-Math.PI / 2), mat);
    let rim = 1e9; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; rim = Math.min(rim, baseHeight(p.x + Math.cos(a) * p.r * 1.1, p.z + Math.sin(a) * p.r * 1.1)); }
    m.position.set(p.x, rim - 0.07, p.z); m.receiveShadow = true; group.add(m); return m;
  });
  const turbid = new THREE.Color('#8a8150'), olive = new THREE.Color('#6d7448'), clear = new THREE.Color('#2C6B73');

  // vegetation placement
  const kinds = {}; for (const k of Object.keys(TYPES)) kinds[k] = TYPES[k]();
  const barkMap = tex('bark_brown_02_diffuse', true, 1), barkN = tex('bark_brown_02_nor_gl', false, 1);
  const woodMat = windMaterial({ map: barkMap, normalMap: barkN, color: 0xb59a80 }, 0.03);
  const leafMat = windMaterial({ side: THREE.DoubleSide, roughness: 0.75 }, 0.07);
  const trees = [];
  const free = (x, z, pad) => inside(x, z) && Math.hypot((x) / OUT_SX, z) < outlineR(Math.atan2(z, x / OUT_SX)) - pad && !POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.35);
  for (let i = 0; i < 1400 && trees.length < 150; i++) {
    const x = (rand() * 2 - 1) * HALF, z = (rand() * 2 - 1) * HALF;
    if (!free(x, z, 0.45)) continue;
    const d = damage(x, z);
    if (Math.abs(x - CHUNK.x) < CHUNK.h + 0.15 && Math.abs(z - CHUNK.z) < CHUNK.h + 0.15) continue; // keep the chunk clean
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (d < 0.5 ? 0.62 : 0.85))) continue;
    const forest = d < 0.3;
    const nearWater = POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 1.1);
    let type = forest ? (nearWater || rand() < 0.18 ? 'aguaje' : rand() < 0.5 ? 'castana' : rand() < 0.6 ? 'capas' : 'arbusto') : (rand() < 0.35 ? 'arbusto' : rand() < 0.6 ? 'capas' : 'castana');
    if (forest && x > -2.4 && rand() < 0.5) type = 'arbusto';                  // forest edge
    trees.push({ x, z, type, s: 0.7 + rand() * 0.7, rot: rand() * 6.28, forest, k: -x + (fbm(z * 0.8, 1) - 0.5) * 2.2, fallAxis: rand() * 6.28, zv: zoneV(x, z), green: GREENS[Math.floor(rand() * GREENS.length)], fruit: rand() < 0.16, y: baseHeight(x, z) });
  }
  const meshes = {};
  for (const [type, g] of Object.entries(kinds)) {
    const list = trees.filter((t) => t.type === type);
    const w = new THREE.InstancedMesh(g.wood, woodMat, list.length), l = new THREE.InstancedMesh(g.leaves, leafMat, list.length);
    w.castShadow = l.castShadow = true; l.receiveShadow = true;
    list.forEach((t, i) => { l.setColorAt(i, type === 'aguaje' ? GREENS[2].clone().offsetHSL(0.02, 0.05, 0.02) : t.green); w.setColorAt(i, new THREE.Color(1, 1, 1)); });
    group.add(w, l); meshes[type] = { w, l, list };
  }
  // fruits / flowers
  const fruitList = trees.filter((t) => t.fruit && t.type !== 'arbusto');
  const fruits = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.5 }), fruitList.length * 6);
  fruitList.forEach((t, i) => { for (let k = 0; k < 6; k++) fruits.setColorAt(i * 6 + k, new THREE.Color(i % 2 ? '#E8C547' : '#d97a9a')); });
  group.add(fruits);
  // stumps and fallen logs
  const stumpGeo = colorize(trunk(0.12, 0.08, 0.05), woodAO(0.12));
  const stumps = new THREE.InstancedMesh(stumpGeo, woodMat, trees.length + 10); stumps.castShadow = true; group.add(stumps);
  const logGeo = colorize(new THREE.CylinderGeometry(0.06, 0.075, 1.0, 9).rotateZ(Math.PI / 2), () => [0.85, 0.85, 0.85]);
  const logs = new THREE.InstancedMesh(logGeo, woodMat, 7); logs.castShadow = true; group.add(logs);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const preStumps = []; for (let i = 0; i < 400 && preStumps.length < 10; i++) { const x = (rand() * 2 - 1) * HALF, z = (rand() * 2 - 1) * HALF; if (free(x, z, 0.5) && damage(x, z) > 0.8 && !(Math.abs(x - CHUNK.x) < CHUNK.h + 0.1 && Math.abs(z - CHUNK.z) < CHUNK.h + 0.1)) preStumps.push([x, z]); }
  const logSpots = []; for (let i = 0; i < 400 && logSpots.length < 7; i++) { const x = (rand() * 2 - 1) * HALF, z = (rand() * 2 - 1) * HALF; if (free(x, z, 0.8) && damage(x, z) > 0.5 && !(Math.abs(x - CHUNK.x) < CHUNK.h + 0.6 && Math.abs(z - CHUNK.z) < CHUNK.h + 0.6)) logSpots.push([x, z, rand() * 3]); }
  logSpots.forEach(([x, z, r], i) => { M.compose(V.set(x, baseHeight(x, z) + 0.05, z), Q.setFromEuler(E.set(0, r, 0.05)), S.set(0.7 + (i % 3) * 0.2, 1, 1)); logs.setMatrixAt(i, M); });

  // grass clumps and ferns
  const bladeGeo = (() => { const gs = []; for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(0.02, 0.22, 1, 4); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 0.11; p.setXYZ(k, p.getX(k) * (1 - y / 0.22), y, (y * y) * 0.9); } g.rotateY((i / 7) * Math.PI * 2 + i); g.translate(Math.sin(i * 2.1) * 0.05, 0, Math.cos(i * 1.7) * 0.05); gs.push(g); } const m = mergeGeometries(gs); m.deleteAttribute('uv'); return colorize(m, (x, y) => { const l = 0.5 + y * 2.2; return [l, l, l]; }); })();
  const fernGeo = (() => { const fr = []; for (let i = 0; i < 8; i++) { const g = frond(0.32, (i / 8) * Math.PI * 2, 1.2); g.deleteAttribute('normal'); fr.push(g); } const m = mergeGeometries(fr); m.computeVertexNormals(); return colorize(m, (x, y) => { const l = 0.6 + y * 1.5; return [l, l, l]; }); })();
  const grassSpots = [], fernSpots = [];
  for (let i = 0; i < 9000 && grassSpots.length < 1100; i++) {
    const x = (rand() * 2 - 1) * HALF, z = (rand() * 2 - 1) * HALF; if (!free(x, z, 0.12)) continue;
    const d = damage(x, z), healthy = d < 0.4, edge = d > 0.2 && d < 0.75;
    if (Math.abs(x - CHUNK.x) < CHUNK.h && Math.abs(z - CHUNK.z) < CHUNK.h) continue;
    if (healthy || rand() < 0.22) grassSpots.push({ x, z, healthy, zv: zoneV(x, z), s: 0.6 + rand() * 0.8, r: rand() * 6.28 });
    if (edge && fernSpots.length < 90 && rand() < 0.25) fernSpots.push({ x, z, s: 0.7 + rand() * 0.6, r: rand() * 6.28 });
  }
  const grass = new THREE.InstancedMesh(bladeGeo, windMaterial({ side: THREE.DoubleSide, color: 0x6f9a4a }, 0.35), grassSpots.length);
  const ferns = new THREE.InstancedMesh(fernGeo, windMaterial({ side: THREE.DoubleSide, color: 0x4f8a45 }, 0.2), fernSpots.length);
  grass.receiveShadow = ferns.receiveShadow = true; ferns.castShadow = true; group.add(grass, ferns);
  fernSpots.forEach((f, i) => { M.compose(V.set(f.x, baseHeight(f.x, f.z), f.z), Q.setFromEuler(E.set(0, f.r, 0)), S.setScalar(f.s)); ferns.setMatrixAt(i, M); });

  // ---------------------------------------------------------------- the extractable chunk
  const ch = new THREE.Group(); ch.position.set(CHUNK.x, 0, CHUNK.z);
  const hc = (x, z) => baseHeight(x + CHUNK.x, z + CHUNK.z);
  const ctop = new THREE.PlaneGeometry(2 * CHUNK.h, 2 * CHUNK.h, 120, 120).rotateX(-Math.PI / 2);
  let hmin = 1e9, hmax = -1e9;
  { const p = ctop.attributes.position, uv = ctop.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + CHUNK.x + HALF) / (2 * HALF), (HALF - p.getZ(i) - CHUNK.z) / (2 * HALF)); }
  { const p = ctop.attributes.position; for (let i = 0; i < p.count; i++) { const y = hc(p.getX(i), p.getZ(i)); p.setY(i, y); hmin = Math.min(hmin, y); hmax = Math.max(hmax, y); } ctop.computeVertexNormals(); }
  U.uHMin.value = hmin; U.uHMax.value = hmax;
  const chunkTop = new THREE.Mesh(ctop, terrainMaterial(true)); chunkTop.castShadow = chunkTop.receiveShadow = true;
  const sq = square(CHUNK.h, 60);
  const chunkSide = new THREE.Mesh(wall(sq, -CUT, hc, true, 1.2), strataMat); chunkSide.castShadow = true;
  const chunkBottom = new THREE.Mesh(new THREE.PlaneGeometry(2 * CHUNK.h, 2 * CHUNK.h).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8e8a80, roughness: 1 })); chunkBottom.position.y = -CUT;
  ch.add(chunkTop, chunkSide, chunkBottom); ch.visible = false; group.add(ch);
  // the hole it leaves
  const hole = new THREE.Group(); hole.position.copy(ch.position);
  const holeWall = new THREE.Mesh(wall([...sq].reverse(), -CUT, hc, true, 1.2), strataMat);
  const holeFloor = new THREE.Mesh(new THREE.PlaneGeometry(2 * CHUNK.h, 2 * CHUNK.h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 }));
  holeFloor.position.y = -CUT; holeFloor.receiveShadow = holeWall.receiveShadow = true; hole.add(holeWall, holeFloor); hole.visible = false; group.add(hole);
  // label anchors on the chunk (centre of each band)
  const cat = (x, z) => { const v = zoneV(x + CHUNK.x, z + CHUNK.z); return v < 0.38 ? 0 : v < 0.66 ? 1 : 2; };
  const anchors = [0, 1, 2].map((k) => {
    const pts = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { const x = (-1 + (2 * (i + 0.5)) / 24) * CHUNK.h * 0.8, z = (-1 + (2 * (j + 0.5)) / 24) * CHUNK.h * 0.8; if (cat(x, z) === k) pts.push([x, z]); }
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const [x, z] = pts.reduce((b, p) => (Math.hypot(p[0] - cx, p[1] - cz) < Math.hypot(b[0] - cx, b[1] - cz) ? p : b), pts[0]);
    return new THREE.Vector3(x, hc(x, z) + 0.08, z);
  });

  // ---------------------------------------------------------------- per-frame state
  let key = '';
  function update(st) {
    U.uHeal.value = st.heal; U.uZoneVis.value = st.zoneVis; U.uScanX.value = st.scanX; U.uScanOn.value = st.scanOn; U.uGreenX.value = st.greenX;
    U.uContour.value = st.contour; U.uFill.value = st.fill; U.uChunkOut.value = st.lift > 0.001 ? 1 : 0;
    U.uFocus.value.set(st.focusX, st.focusZ, st.focusR, st.focus);
    ch.visible = hole.visible = st.lift > 0.001;
    ch.position.y = st.lift * 2.4; ch.rotation.y = st.spin;
    // water
    waters.forEach((w, k) => {
      const open = k === 0 ? 0.75 + 0.25 * st.pools : st.pools;
      w.scale.setScalar(Math.max(0.001, open)); w.visible = open > 0.01; U.uPools.value[k].w = open;
      w.material.color.copy(turbid).lerp(olive, 0.35 + 0.25 * Math.sin(k * 2)).lerp(clear, st.water);
    });
    waterNormal.offset.set(st.t * 0.012, st.t * 0.008);
    const k2 = [st.fall, st.regrow, st.greenX, st.heal, st.grow].map((v) => v.toFixed(3)).join();
    if (k2 === key) return; key = k2;
    let si = 0, fi = 0;
    for (const { w, l, list } of Object.values(meshes)) list.forEach((t, i) => {
      let s = 0, tilt = 0;
      if (t.forest) {
        const f = THREE.MathUtils.clamp((st.fall * 9 - (t.k + 4.2)) / 0.9, 0, 1);    // waves from the mined side
        tilt = THREE.MathUtils.smootherstep(f, 0, 1) * 1.45; s = f < 0.85 ? 1 : Math.max(0, (1 - f) / 0.15);
        if (f > 0.5) { M.compose(V.set(t.x, t.y, t.z), Q.identity(), S.setScalar(t.s)); stumps.setMatrixAt(si++, M); }
      }
      // regrowth: the intro sweep, then zone by zone with a small bounce
      const hv = Math.min(1, t.zv + st.heal * 0.95);
      const byHeal = st.grow > 0 ? THREE.MathUtils.clamp((st.grow * 1.25 - (1 - hv)) / 0.25, 0, 1) : 0;
      const byIntro = t.x < st.greenX ? 1 : 0;
      const g = Math.max(byIntro * st.regrow, byHeal);
      const bounce = g > 0 && g < 1 ? 1 + Math.sin(g * Math.PI) * 0.12 : 1;
      if (!t.forest) s = g * bounce;
      else if (s === 0 && g > 0) { s = g * bounce; tilt = 0; }
      const sc = t.s * s;
      Q.setFromEuler(E.set(Math.cos(t.fallAxis) * tilt, t.rot, Math.sin(t.fallAxis) * tilt));
      M.compose(V.set(t.x, t.y - 0.02, t.z), Q, S.setScalar(Math.max(0.0001, sc)));
      w.setMatrixAt(i, M); l.setMatrixAt(i, M);
      if (t.fruit && t.type !== 'arbusto') for (let k = 0; k < 6; k++) {
        const a = k * 1.05 + t.rot, top = kinds[t.type].top * 0.82;
        V.set(Math.cos(a) * 0.38, top - 0.05 * (k % 2), Math.sin(a) * 0.38).applyQuaternion(Q).multiplyScalar(sc).add(new THREE.Vector3(t.x, t.y, t.z));
        M.compose(V, Q.identity(), S.setScalar(sc > 0.05 ? 1 : 0.0001)); fruits.setMatrixAt(fi++, M);
      }
    });
    preStumps.forEach(([x, z]) => { M.compose(V.set(x, baseHeight(x, z), z), Q.identity(), S.setScalar(0.9)); stumps.setMatrixAt(si++, M); });
    stumps.count = si; fruits.count = fi;
    for (const { w, l } of Object.values(meshes)) { w.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = true; }
    stumps.instanceMatrix.needsUpdate = fruits.instanceMatrix.needsUpdate = true;
    // grass: healthy everywhere, mined side sparse and growing with recovery
    grassSpots.forEach((g, i) => {
      const gr = g.healthy ? 1 : Math.max(0.35, THREE.MathUtils.clamp((st.heal * 1.3 - (1 - g.zv)) / 0.3, 0, 1), g.x < st.greenX ? st.regrow : 0);
      M.compose(V.set(g.x, baseHeight(g.x, g.z) - 0.01, g.z), Q.setFromEuler(E.set(0, g.r, 0)), S.setScalar(Math.max(0.0001, g.s * gr))); grass.setMatrixAt(i, M);
    });
    grass.instanceMatrix.needsUpdate = true;
  }
  return { group, update, chunk: ch, anchors, hmin, hmax };
}

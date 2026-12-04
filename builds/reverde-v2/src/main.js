// ReVerde v2: scene-based pitch on a white product studio.
// Two scenes share one canvas: the chacra world (shadows, fog) and the studio (phone, device, logo).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildChacra } from './chacra.js';
import { buildDevice } from './device.js';
import { SW, SH, drawScreen, drawLogo } from './screens.js';
import { DEPTH, CHUNK, MEASURE, FOCUS_RED, MERCURY, baseHeight, fbm } from './field.js';

// Contact shown on the closing screen (email, social). Leave empty to show nothing.
const CONTACTO = '';
const gsap = window.gsap;
gsap.defaults({ overwrite: 'auto' });
const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- renderer
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0xffffff, 1);
renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const world = new THREE.Scene(); world.environment = env; world.environmentIntensity = 0.55;
world.fog = new THREE.Fog(0xffffff, 40, 110);
const studio = new THREE.Scene(); studio.environment = env; studio.environmentIntensity = 0.9;
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
const scam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

const sun = new THREE.DirectionalLight(0xffe0b8, 2.4); sun.position.set(-9, 8, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
world.add(sun, sun.target, new THREE.HemisphereLight(0xdcecff, 0xefe6d4, 0.55));
const key = new THREE.DirectionalLight(0xfff1de, 1.6); key.position.set(-4, 6, 8); studio.add(key, new THREE.DirectionalLight(0xdfeaff, 0.6).translateX(6).translateY(2).translateZ(4));

const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.13 }));
floor.position.y = -DEPTH - 0.9; floor.receiveShadow = true; world.add(floor);

// ---------------------------------------------------------------- chacra + extras
const chacra = buildChacra(); world.add(chacra.group);
const scanPlane = (() => {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(63,191,138,0)'); gr.addColorStop(0.55, 'rgba(63,191,138,.35)'); gr.addColorStop(1, 'rgba(63,191,138,.05)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 3.8).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.y = -0.2; chacra.group.add(m); return m;
})();
const bag = (() => {
  const g = new THREE.Group();
  const qr = document.createElement('canvas'); qr.width = qr.height = 128; const q = qr.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#0F2A22';
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (((i * 5 + j * 11 + i * j) % 4) < 2 || (i < 3 && j < 3) || (i > 8 && j < 3) || (i < 3 && j > 8)) q.fillRect(8 + i * 9.3, 8 + j * 9.3, 9, 9);
  const soil = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.36, 0.14, 4, 0.06), new THREE.MeshStandardMaterial({ color: 0x8a5634, roughness: 1 })); soil.position.y = 0.2;
  const film = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.72, 0.17, 4, 0.07), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, transparent: true, opacity: 0.32, clearcoat: 1 })); film.position.y = 0.36;
  const seal = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: 0x2e7d52, roughness: 0.5 })); seal.position.y = 0.7;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(qr) })); tag.position.set(0, 0.5, 0.088);
  g.add(soil, film, seal, tag); g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.position.set(MERCURY[0] + 0.5, baseHeight(MERCURY[0] + 0.5, MERCURY[1] + 0.4), MERCURY[1] + 0.4); g.rotation.y = -0.5; chacra.group.add(g); return g;
})();

// ---------------------------------------------------------------- studio: device, phone, logo tile
const device = buildDevice(); studio.add(device.root);
const phone = (() => {
  const g = new THREE.Group(), W = 1.0, H = 2.12, D = 0.085;
  const frame = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.12), new THREE.MeshStandardMaterial({ color: 0x8d9298, metalness: 1, roughness: 0.22 }));
  const glass = new THREE.Mesh(new RoundedBoxGeometry(W - 0.02, H - 0.02, D + 0.004, 6, 0.11), new THREE.MeshPhysicalMaterial({ color: 0x0b0d0e, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
  const sc = document.createElement('canvas'); sc.width = 1080; sc.height = 2340; const sctx = sc.getContext('2d');
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const sw = 0.923, sh = 2.0;
  const shape = new THREE.Shape(); { const r = 0.085, x = -sw / 2, y = -sh / 2; shape.moveTo(x + r, y); shape.lineTo(x + sw - r, y); shape.quadraticCurveTo(x + sw, y, x + sw, y + r); shape.lineTo(x + sw, y + sh - r); shape.quadraticCurveTo(x + sw, y + sh, x + sw - r, y + sh); shape.lineTo(x + r, y + sh); shape.quadraticCurveTo(x, y + sh, x, y + sh - r); shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y); }
  const sg = new THREE.ShapeGeometry(shape, 8); { const p = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sw + 0.5, p.getY(i) / sh + 0.5); }
  const smat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0x000000 });
  const screen = new THREE.Mesh(sg, smat); screen.position.z = D / 2 + 0.004;
  const sheen = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.06, clearcoat: 1, envMapIntensity: 2.2 })); sheen.position.z = D / 2 + 0.006;
  const btns = [[0.5, 0.42, 0.22], [0.5, 0.12, 0.14], [-0.5, 0.3, 0.12]].map(([x, y, h]) => { const b = new THREE.Mesh(new RoundedBoxGeometry(0.02, h, 0.03, 2, 0.008), frame.material); b.position.set(x + Math.sign(x) * 0.006, y, 0); return b; });
  const bump = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.36, 0.03, 4, 0.06), new THREE.MeshPhysicalMaterial({ color: 0x1a1d1f, roughness: 0.2, clearcoat: 1 })); bump.position.set(-0.24, 0.78, -D / 2 - 0.01);
  g.add(frame, glass, screen, sheen, ...btns, bump);
  return { g, sctx, tex, smat };
})();
studio.add(phone.g);
const logoTile = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; drawLogo(c.getContext('2d'), 0, 0, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 0.16, 6, 0.08), new THREE.MeshStandardMaterial({ color: 0xF4F7F2, roughness: 0.35 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.985, 0.985), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4 })); face.position.z = 0.081;
  g.add(base, face); studio.add(g); return g;
})();

// ---------------------------------------------------------------- state
const DEF = {
  az: -0.55, el: 0.62, dist: 26, tx: 0, ty: -0.4, tz: 0, shift: 0.23,
  world: 1, rise: 0, spinW: 0,
  scanX: -99, scanOn: 0, greenX: -99, regrow: 0, fall: 0, pools: 0, heal: 0, grow: 0, water: 0,
  zoneVis: 0, lift: 0, spin: 0, contour: 0, fill: 0, focus: 0, focusX: 0, focusZ: 0, focusR: 0.9,
  bag: 0, tiles: 0,
  phX: 2.3, phY: -0.1, phS: 0, phRY: -0.28, phOn: 1, scr: 0,
  dvX: 0.4, dvY: 0, dvS: 0, dvRY: -0.4, asm: device.count, exp: 0, expL: 0, leds: 0, ledOnly: -1, press: 0, ghost: 0, dvWorld: 0, dvIns: 0,
  logo: 0, logoX: 0, logoY: 0, logoS: 1, logoR: 0,
  bt: 0, data: 0, impact: 0, pulses: 0, beep: 0, labels: 0,
};
const ST = Object.assign({}, DEF);
const SCR = { id: 'splash', view: 0 };
const HEALED = { heal: 1, grow: 1, water: 1, fall: 1, pools: 1, greenX: -99, regrow: 0 };
const PITCH = Object.assign({}, HEALED, { az: -0.2, el: 0.56, dist: 30, shift: 0.29, ty: -0.6 });

// ---------------------------------------------------------------- scenes: [id, name, seconds, base state, timeline]
const at = (tl, t, vars, dur = 1, ease = 'power2.inOut') => tl.to(ST, Object.assign({ duration: dur, ease }, vars), t);
const screen = (tl, t, id, view = 0) => tl.call(() => { SCR.id = id; SCR.view = view; }, null, t);
const show = (tl, t, sel) => tl.call(() => document.querySelectorAll(sel).forEach((e) => e.classList.add('on')), null, t);
const SCENES = [
  ['inicio', 'Inicio', 16, { shift: 0.17, dist: 29 }, (tl) => {
    tl.set(ST, { world: 1, rise: -5, greenX: -99, regrow: 0, fall: 0, pools: 0.3, scanOn: 0, phS: 0, phY: -6, phOn: 0, logo: 0, logoX: 0, logoY: 0, logoS: 1, scr: 0, az: -1.0, dist: 27, shift: 0.17 }, 0);
    screen(tl, 0, 'splash');
    at(tl, 0, { rise: 0, az: -0.6 }, 2.2, 'power3.out');
    at(tl, 1.7, { scanOn: 1 }, 0.3);
    tl.set(ST, { scanX: -7.6, greenX: -7.6, regrow: 1 }, 1.69); at(tl, 1.7, { scanX: 7.6, greenX: 7.6 }, 2.4, 'none');
    at(tl, 4.1, { scanOn: 0 }, 0.4);
    at(tl, 4.3, { world: 0, spinW: Math.PI * 0.9 }, 1.1, 'power3.in');
    at(tl, 4.6, { logo: 1, logoR: Math.PI * 2 }, 1.0, 'back.out(1.6)');
    at(tl, 5.5, { phS: 1.6, phY: -0.1 }, 1.1, 'power3.out');
    at(tl, 6.0, { logoX: DEF.phX, logoY: -0.1 + 0.115 * 1.6, logoS: (0.33 * 1.6) / 1.9 }, 0.9, 'power2.inOut');
    at(tl, 6.8, { phOn: 1 }, 0.4); tl.set(ST, { logo: 0 }, 7.0); at(tl, 7.0, { scr: 1 }, 1.4, 'none');
    tl.set(ST, { spinW: 0, greenX: 99, regrow: 1 }, 7.0); at(tl, 7.1, { world: 1 }, 1.4, 'back.out(1.2)');
    show(tl, 7.4, '.scene[data-id="inicio"] .seq');
  }],
  ['problema', 'El problema', 22, { pools: 0.25, az: -0.35, el: 0.55, dist: 24 }, (tl) => {
    at(tl, 1.2, { fall: 1 }, 6.5, 'none');
    at(tl, 3.0, { pools: 1 }, 4.5, 'power1.inOut');
    at(tl, 1.2, { az: -0.05 }, 20, 'none');
  }],
  ['kit', 'El dispositivo', 30, { world: 0, dvS: 1.2, dvX: 1.1, dvY: 1.1, asm: 0, dvRY: -0.5 }, (tl) => {
    tl.set(ST, { asm: 0, leds: 0 }, 1.0);
    at(tl, 1.2, { asm: device.count, labels: 1 }, 17, 'none');
    at(tl, 1.2, { dvRY: -0.25 }, 18, 'sine.inOut');
    at(tl, 18.4, { labels: 0 }, 0.4);
    at(tl, 18.6, { leds: 3 }, 1.2, 'none');
    // closing exploded view: every part pulled out along its own axis, all labelled at once
    at(tl, 20.4, { exp: 1, dvS: 0.85, dvX: -1.3, dvRY: -0.08 }, 1.8, 'power2.inOut');
    at(tl, 22.0, { expL: 1 }, 0.6);
  }],
  ['conectar', 'Conectar', 14, { world: 0, dvS: 0.8, dvX: -0.6, dvY: 0.85, dvRY: 0.35, phS: 1.75, phX: 2.2, phRY: -0.3, leds: 3, ledOnly: 2 }, (tl) => {
    screen(tl, 0, 'connect');
    at(tl, 0.6, { scr: 0.38 }, 4, 'none');
    at(tl, 4.6, { scr: 0.72, bt: 1 }, 4, 'none');
    at(tl, 8.6, { scr: 1 }, 2, 'none');
    at(tl, 8.8, { bt: 0 }, 0.6);
  }],
  ['escaneo', 'Escaneo', 27, { az: 0.55, el: 0.72, dist: 23, phS: 1.5, phX: 2.35, phY: -0.6 }, (tl) => {
    screen(tl, 0, 'scan');
    at(tl, 0.5, { scr: 0.3 }, 6, 'none');
    tl.set(ST, { scanX: -7.6 }, 0.9); at(tl, 0.9, { scanOn: 1 }, 0.3); at(tl, 0.9, { scanX: 7.6 }, 4, 'none'); at(tl, 4.9, { scanOn: 0 }, 0.4);
    at(tl, 5.2, { lift: 1, dist: 19, tx: CHUNK.x, tz: CHUNK.z, ty: 1.3, el: 0.45, az: 0.75 }, 2.8, 'power2.inOut');
    at(tl, 7.5, { spin: 0.9 }, 12, 'sine.inOut');
    at(tl, 8.2, { scr: 0.86 }, 9.5, 'none');
    at(tl, 8.4, { contour: 1 }, 4.6, 'none');
    at(tl, 13.0, { fill: 1 }, 4, 'power1.inOut');
    at(tl, 17.4, { labels: 1 }, 0.6);
    at(tl, 19.6, { spin: 0, labels: 0 }, 2.2, 'power2.inOut');
    at(tl, 21.0, { lift: 0, dist: 23, tx: 0, tz: 0, ty: -0.4, el: 0.72, az: 0.55 }, 3, 'power2.inOut');
    at(tl, 23.6, { zoneVis: 1, scr: 1 }, 1.8);
    at(tl, 24, { contour: 0, fill: 0 }, 0.01);
  }],
  ['medir', 'Medir', 20, { zoneVis: 0.55, az: 0.75, el: 0.5, dist: 21, tx: MEASURE[0] * 0.4, ty: 0.2, tz: MEASURE[1] * 0.4, phS: 1.5, phX: 2.35, phY: -0.4, dvWorld: 1, dvS: 0.42, dvIns: 0, leds: 0 }, (tl) => {
    screen(tl, 0, 'measure');
    at(tl, 0.5, { scr: 0.34 }, 5.5, 'none');
    at(tl, 6.4, { dvIns: 1 }, 0.9, 'power3.in');
    at(tl, 7.3, { impact: 1 }, 1.2, 'power1.out');
    at(tl, 8.2, { press: 1 }, 0.15); at(tl, 8.5, { press: 0 }, 0.2);
    at(tl, 8.4, { scr: 0.64, pulses: 3 }, 2.2, 'none');
    at(tl, 10.6, { beep: 1 }, 0.8, 'none'); tl.set(ST, { leds: 3, ledOnly: 0 }, 10.6);
    at(tl, 10.8, { data: 1, scr: 0.84 }, 2.6, 'none');
    at(tl, 13.6, { scr: 0.92 }, 0.8, 'none');
  }],
  ['datos', 'Datos', 16, { zoneVis: 1, az: -0.2, el: 0.75, dist: 24, phS: 1.5, phX: 2.35, phY: -0.4 }, (tl) => {
    screen(tl, 0, 'sync');
    at(tl, 0.4, { scr: 1 }, 5.8, 'none');
    screen(tl, 6.4, 'map', 0); screen(tl, 9.4, 'map', 1); screen(tl, 12.4, 'map', 2);
    at(tl, 12.4, { zoneVis: 0.15 }, 1);
    at(tl, 0, { az: 0.15 }, 16, 'none');
  }],
  ['hacer', 'Recomendaciones', 22, { zoneVis: 1, focus: 1, focusX: FOCUS_RED[0], focusZ: FOCUS_RED[1], focusR: 1.0, az: 0.45, el: 0.8, dist: 25, tx: FOCUS_RED[0] * 0.4, tz: FOCUS_RED[1] * 0.4, phS: 1.5, phX: 2.35, phY: -0.4 }, (tl) => {
    screen(tl, 0, 'todo');
    at(tl, 0.4, { scr: 0.41 }, 7.4, 'none');
    at(tl, 7.8, { scr: 0.67 }, 5.2, 'none');
    at(tl, 13.0, { scr: 1 }, 6, 'none');
    show(tl, 13.2, '.scene[data-id="hacer"] .layers');
  }],
  ['mercurio', 'Mercurio', 18, { zoneVis: 0.5, focus: 1, focusX: MERCURY[0], focusZ: MERCURY[1], focusR: 0.7, az: 0.7, el: 0.6, dist: 22, tx: MERCURY[0] * 0.4, tz: MERCURY[1] * 0.4, ty: -0.2, phS: 1.5, phX: 2.35, phY: -0.4 }, (tl) => {
    screen(tl, 0, 'mercury');
    at(tl, 0.4, { scr: 0.42 }, 5, 'none');
    at(tl, 3.8, { bag: 1 }, 1.4, 'back.out(1.6)');
    at(tl, 5.4, { scr: 0.62 }, 4, 'none');
    at(tl, 9.6, { scr: 1 }, 5, 'none');
  }],
  ['tiempo', 'Seguimiento', 18, { zoneVis: 1, az: -0.5, el: 0.62, dist: 24, phS: 1.5, phX: 2.35, phY: -0.4, fall: 1, pools: 1 }, (tl) => {
    screen(tl, 0, 'time');
    at(tl, 0.6, { scr: 0.55 }, 8, 'none');
    at(tl, 1.4, { heal: 1, grow: 1, water: 1 }, 10, 'power1.inOut');
    at(tl, 1.4, { az: 0.1 }, 16, 'none');
    at(tl, 9, { scr: 1 }, 6, 'none');
    at(tl, 11.6, { zoneVis: 0.35 }, 2);
  }],
  ['existe', 'Lo que existe', 11, PITCH, (tl) => at(tl, 0, { spinW: 0.45 }, 11, 'none')],
  ['negocio', 'Negocio', 12, PITCH, (tl) => at(tl, 0, { spinW: 0.45 }, 12, 'none')],
  ['costos', 'Costos', 10, PITCH, (tl) => at(tl, 0, { spinW: 0.4 }, 10, 'none')],
  ['impacto', 'Impacto', 12, Object.assign({}, PITCH, { zoneVis: 0.35 }), (tl) => at(tl, 0, { spinW: 0.4 }, 12, 'none')],
  ['evidencia', 'Validación', 18, PITCH, (tl) => at(tl, 0, { spinW: 0.4 }, 18, 'none')],
  ['equipo', 'Equipo', 24, PITCH, (tl) => at(tl, 0, { spinW: 0.6 }, 24, 'none')],
  ['cierre', 'Próximo paso', 22, Object.assign({}, PITCH, { shift: 0.27 }), (tl) => {
    tl.call(makeTiles, null, 1.15);
    tl.call(() => document.body.classList.add('joining'), null, 4.2);
    at(tl, 4.2, { shift: 0, el: 0.95, dist: 58, az: 0.15, tx: 0, tz: 0, ty: -1, spinW: 0.2 }, 4.5, 'power2.inOut');
    at(tl, 4.6, { tiles: 1 }, 4.6, 'none');
    tl.call(() => { $('#finale').classList.add('on'); document.body.classList.add('green'); }, null, 10.4);
  }],
].map(([id, name, sec, base, build]) => ({ id, name, sec, base, build }));
const TOTAL = SCENES.reduce((s, x) => s + x.sec, 0);

// ---------------------------------------------------------------- navigation
let cur = -1, tl = null, playing = false, playCall = null, enteredAt = 0;
// the closing shows the chacra among its neighbours: static clones that share geometry and materials
let tiles = [];
function clearTiles() { tiles.forEach((c) => world.remove(c)); tiles = []; }
function makeTiles() {
  clearTiles();
  chacra.update(Object.assign({ t: 0 }, ST));   // clones copy the current tree state, so bring it up to date first
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3, c = chacra.group.clone();
    c.traverse((o) => { o.castShadow = false; });
    c.userData.to = new THREE.Vector3(Math.cos(a) * 10.6, 0, Math.sin(a) * 9.0); c.rotation.y = 1.3 + k * 1.9; c.scale.setScalar(1); c.visible = false;
    world.add(c); tiles.push(c);
  }
}
const els = SCENES.map((s) => $(`.scene[data-id="${s.id}"]`));
function goTo(i, fromPlay = false) {
  i = Math.max(0, Math.min(SCENES.length - 1, i));
  if (tl) tl.kill();
  clearTiles(); $('#finale').classList.remove('on'); document.body.classList.remove('green', 'joining');
  const sc = SCENES[i]; cur = i; enteredAt = performance.now();
  els.forEach((e, k) => { e.classList.toggle('active', k === i); e.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); });
  document.body.dataset.scene = sc.id;
  tl = gsap.timeline();
  const target = Object.assign({}, DEF, sc.base);
  // fx and per-scene one-shots restart at zero; everything else glides from wherever it was
  Object.assign(ST, { bt: 0, data: 0, impact: 0, pulses: 0, beep: 0, labels: 0, scr: 0, press: 0 });
  if (ST.dvWorld > 0.5 !== target.dvWorld > 0.5) Object.assign(ST, { dvWorld: target.dvWorld, dvIns: 0 });
  delete target.dvWorld; tl.to(ST, Object.assign(target, { duration: i === 0 ? 0.01 : 1.1, ease: 'power2.inOut' }), 0);
  sc.build(tl);
  if (reduce) tl.progress(1, false);
  if (playCall) playCall.kill();
  if (playing) playCall = gsap.delayedCall(sc.sec, () => (cur < SCENES.length - 1 ? goTo(cur + 1, true) : setPlaying(false)));
  updateBar();
  fillNotes();
  if (!fromPlay) closeMenu();
}
const next = () => { if (introRunning()) return skipIntro(); goTo(cur + 1); };
const prev = () => goTo(cur - 1);
const introRunning = () => cur === 0 && tl && tl.time() < 7.4 && !playing;
function skipIntro() { tl.seek(9.2, false); }
function setPlaying(on) {
  playing = on; $('#play').setAttribute('aria-pressed', on); $('#play').setAttribute('aria-label', on ? 'Pausar' : 'Reproducir');
  $('#play').textContent = on ? '❚❚' : '▶';
  if (playCall) { playCall.kill(); playCall = null; }
  if (on) { if (cur === SCENES.length - 1) goTo(0); else goTo(cur, true); }
}

// bar, menu
const bar = $('#bar'), fill = $('#barFill'), label = $('#barLabel'), menu = $('#menu');
SCENES.forEach((s, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.onclick = () => goTo(k); menu.append(b); });
function updateBar() {
  label.textContent = `${SCENES[cur].name} · ${cur + 1} de ${SCENES.length}`;
  [...menu.children].forEach((b, k) => b.classList.toggle('now', k === cur));
}
function tickBar() {
  const done = SCENES.slice(0, cur).reduce((s, x) => s + x.sec, 0);
  const el = Math.min(SCENES[cur].sec, (performance.now() - enteredAt) / 1000);
  fill.style.transform = `scaleX(${(done + (playing ? el : 0)) / TOTAL || 0.004})`;
}
let menuTimer = 0;
function openMenu() { menu.classList.add('open'); clearTimeout(menuTimer); menuTimer = setTimeout(closeMenu, 4000); }
function closeMenu() { menu.classList.remove('open'); }
bar.addEventListener('mouseenter', openMenu); bar.addEventListener('mousemove', openMenu); bar.addEventListener('mouseleave', () => { clearTimeout(menuTimer); menuTimer = setTimeout(closeMenu, 500); });
$('#prev').onclick = prev; $('#next').onclick = next; $('#play').onclick = () => setPlaying(!playing);
$('#start').onclick = () => goTo(1);

// notes
const notes = $('#notes');
function fillNotes() {
  const t = els[cur].querySelector('template.note');
  $('#notesHead').textContent = `${SCENES[cur].name} · ~${SCENES[cur].sec} s`;
  $('#notesBody').innerHTML = t ? t.innerHTML : '';
}
const toggleNotes = () => { notes.hidden = !notes.hidden; };

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (introRunning() && !['n', 'N', 'm', 'M', ' ', 'Home', 'End'].includes(k)) { e.preventDefault(); return skipIntro(); }
  if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown') { e.preventDefault(); next(); }
  else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); prev(); }
  else if (k === ' ') { e.preventDefault(); setPlaying(!playing); }
  else if (k === 'Home') { e.preventDefault(); goTo(0); }
  else if (k === 'End') { e.preventDefault(); goTo(SCENES.length - 1); }
  else if (k === 'n' || k === 'N') toggleNotes();
  else if (k === 'm' || k === 'M') (menu.classList.contains('open') ? closeMenu : openMenu)();
});
let wheelLock = 0;
addEventListener('wheel', (e) => {
  if (e.target.closest('#notes, #menu')) return;
  e.preventDefault(); const now = performance.now();
  if (now < wheelLock || Math.abs(e.deltaY) < 8) return; wheelLock = now + 900;
  e.deltaY > 0 ? next() : prev();
}, { passive: false });
$('#stage').addEventListener('click', () => { if (introRunning()) skipIntro(); });
let ptx = 0, pty = 0, px = 0, py = 0;
addEventListener('pointermove', (e) => { ptx = e.clientX / innerWidth - 0.5; pty = e.clientY / innerHeight - 0.5; });

// ---------------------------------------------------------------- layout
let W = 0, H = 0, mobile = false;
function resize() {
  W = innerWidth; H = innerHeight; mobile = W < 760;
  renderer.setSize(W, H, false);
  cam.aspect = scam.aspect = W / H; cam.updateProjectionMatrix(); scam.updateProjectionMatrix();
  fx.width = Math.round(W * Math.min(devicePixelRatio, 2)); fx.height = Math.round(H * Math.min(devicePixelRatio, 2));
}
const fx = $('#fx'), fctx = fx.getContext('2d');
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- frame
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
const toScreen = (v, c) => { V2.copy(v).project(c); return [(V2.x * 0.5 + 0.5) * W, (-V2.y * 0.5 + 0.5) * H, V2.z]; };
// short labels for the closing exploded view (one per main component)
const EXPL = { esp32: 'Placa ESP32', gps: 'GPS', battery: 'Batería', soil: 'Sensor de suelo', loadcell: 'Mango con celda de carga', color: 'Sensor de color', front: 'Luces, botón y panel solar' };
const VC = new THREE.Vector3();
const labelEls = device.parts.map((p) => { if (!p.label) return null; const d = document.createElement('div'); d.className = 'plabel'; d.textContent = p.label; $('#labels').append(d); return d; });
const zoneLabels = ['Atender ya', 'Mejorando', 'Recuperado'].map((t, k) => { const d = document.createElement('div'); d.className = 'zlabel z' + k; d.textContent = t; $('#labels').append(d); return d; });
let lastScr = '', fontsReady = false, fxDirty = false;
document.fonts.ready.then(() => { fontsReady = true; lastScr = ''; });

function frame() {
  const t = performance.now() / 1000;
  px += (ptx - px) * 0.04; py += (pty - py) * 0.04;
  const k = W / H >= 1 ? 1 : Math.min(2.8, 1.2 / (W / H));          // portrait needs a longer lens
  // view offset: desktop pushes the 3D right of the text column, mobile pushes it into the top half
  const sx = mobile ? 0 : ST.shift * W, sy = mobile ? 0.2 * H : 0;
  for (const c of [cam, scam]) c.setViewOffset(W, H, -sx, sy, W, H);

  // world camera
  const az = ST.az + Math.sin(t * 0.07) * 0.05 + px * 0.06, el = ST.el + py * 0.03, d = ST.dist * k;
  cam.position.set(ST.tx + Math.sin(az) * Math.cos(el) * d, ST.ty + Math.sin(el) * d, ST.tz + Math.cos(az) * Math.cos(el) * d);
  cam.lookAt(ST.tx, ST.ty, ST.tz);
  world.fog.near = d + 6; world.fog.far = d * 2.4 + 30;
  scam.position.set(px * 0.5, -py * 0.3, 14 * (mobile ? k * 0.8 : 1)); scam.lookAt(0, 0, 0);

  // chacra
  const g = chacra.group; g.scale.setScalar(Math.max(0.0001, ST.world)); g.visible = ST.world > 0.002; g.position.y = ST.rise + Math.sin(t * 0.6) * 0.04; g.rotation.y = ST.spinW;
  chacra.update(Object.assign({ t }, ST));
  scanPlane.visible = ST.scanOn > 0.01; scanPlane.position.x = ST.scanX; scanPlane.material.opacity = ST.scanOn;
  bag.visible = ST.bag > 0.01; bag.scale.setScalar(Math.max(0.001, ST.bag) * 1.3);
  tiles.forEach((c, k) => { const p = Math.min(1, Math.max(0, ST.tiles * 1.7 - k * 0.12)), e = 1 - Math.pow(1 - p, 3); c.visible = p > 0; c.position.set(c.userData.to.x * (1 + (1 - e) * 0.9), -(1 - e) * 7 + Math.sin(t * 0.6 + k) * 0.04, c.userData.to.z * (1 + (1 - e) * 0.9)); });
  sun.position.set(-9, 8, 6).add(new THREE.Vector3(ST.tx, 0, ST.tz)); sun.target.position.set(ST.tx, 0, ST.tz);

  // device: studio or planted in the chacra
  const dr = device.root;
  if (ST.dvWorld > 0.5) {
    if (dr.parent !== g) g.add(dr);
    const [mx, mz] = MEASURE, s = ST.dvS, ground = baseHeight(mx, mz);
    dr.scale.setScalar(s); dr.position.set(mx, ground - device.tipY * s + (1 - ST.dvIns) * 0.8 - ST.dvIns * 0.5, mz); dr.rotation.set(0, 0.5, 0);
    dr.visible = true;
  } else {
    if (dr.parent !== studio) studio.add(dr);
    const s = ST.dvS * (mobile ? 1.05 : 1);
    dr.visible = s > 0.01; dr.scale.setScalar(Math.max(0.001, s));
    dr.position.set(ST.dvX * (mobile ? 1 - ST.exp * 1.2 : 1),   // phones keep the exploded view centred
     ST.dvY * (mobile ? 0.75 : 1) + Math.sin(t * 0.9) * 0.05, 0); dr.rotation.set(0.06 + Math.sin(t * 0.5) * 0.02, ST.dvRY + Math.sin(t * 0.4) * 0.05, 0);
  }
  device.update(ST);

  // phone
  const ps = ST.phS * (mobile ? 0.95 : 1);
  phone.g.visible = ps > 0.01; phone.g.scale.setScalar(Math.max(0.001, ps));
  phone.g.position.set(ST.phX * (mobile ? 0.85 : 1), ST.phY * (mobile ? 1.4 : 1) + Math.sin(t * 0.8 + 1) * 0.04, 0.5); phone.g.rotation.set(0.04, ST.phRY + Math.sin(t * 0.45) * 0.04, 0);
  phone.smat.color.setScalar(ST.phOn);
  const sKey = SCR.id + SCR.view + ST.scr.toFixed(3);
  if (fontsReady && phone.g.visible && sKey !== lastScr) {
    lastScr = sKey; const c = phone.sctx; c.setTransform(1.5, 0, 0, 1.5, 0, 0); c.clearRect(0, 0, SW, SH);
    drawScreen(c, SCR.id, ST.scr, SCR.view); phone.tex.needsUpdate = true;
  }
  // logo tile
  logoTile.visible = ST.logo > 0.01; logoTile.scale.setScalar(Math.max(0.001, ST.logo * ST.logoS * 1.9 * (mobile ? 0.95 : 1)));
  logoTile.position.set(ST.logoX * (mobile ? 0.85 : 1), ST.logoY * (mobile ? 1.4 : 1), 0.62); logoTile.rotation.set(0, ST.logoR, 0);

  renderer.clear(); renderer.render(world, cam); renderer.clearDepth(); renderer.render(studio, scam);
  drawOverlay(t);
  tickBar();
  requestAnimationFrame(frame);
}

// labels and 2D effects
function drawOverlay(t) {
  // part labels during assembly
  const cx = cur === 2 && ST.expL > 0 ? toScreen(device.dev.getWorldPosition(VC), scam)[0] : 0;
  labelEls.forEach((el, i) => {
    if (!el) return;
    const p = device.parts[i], ex = cur === 2 && ST.expL > 0 && EXPL[p.name];
    const a = cur === 2 ? Math.max(ST.labels * Math.max(0, Math.min(1, (ST.asm - i + 0.02) / 0.08, (i + 0.7 - ST.asm) / 0.12)), ex ? ST.expL : 0) : 0;
    el.style.opacity = a.toFixed(2);
    const txt = ex || p.label; if (el.textContent !== txt) el.textContent = txt;
    if (a > 0) {
      const [x, y] = toScreen(device.partPos(i), scam), left = ex && (x < cx || x + 30 + el.offsetWidth > W - 16) && x - 30 - el.offsetWidth > 16;   // flip when it would run off the right edge
      el.className = 'plabel' + (ex ? ' ex' + (left ? ' l' : '') : '');
      el.style.transform = ex ? `translate(${(x + (left ? -22 : 22)) | 0}px, ${(y - 15) | 0}px)` + (left ? ' translateX(-100%)' : '') : `translate(${x | 0}px, ${y | 0}px)`;
    }
  });
  zoneLabels.forEach((el, k) => {
    const a = ST.labels * Math.min(1, ST.lift * 2) * (cur === 4 ? 1 : 0);
    el.style.opacity = a.toFixed(2);
    if (a > 0) { V.copy(chacra.anchors[k]); chacra.chunk.localToWorld(V); const [x, y] = toScreen(V, cam); el.style.transform = `translate(${x | 0}px, ${y | 0}px)`; }
  });

  const dpr = fx.width / W;
  if (fxDirty) { fx.width = fx.width; fxDirty = false; }   // reallocate: clearRect left stale pixels in some renderers
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const mint = (a) => `rgba(63,191,138,${a})`;
  const devTop = () => { V.set(0, 0.2, 0.3); device.dev.localToWorld(V); return toScreen(V, ST.dvWorld > 0.5 ? cam : scam); };
  const phonePt = () => { V.set(0, 0.2, 0.1); phone.g.localToWorld(V); return toScreen(V, scam); };
  if (ST.bt > 0 && ST.bt < 1) {
    fxDirty = true; const [ax, ay] = devTop(), [bx, by] = phonePt(), ang = Math.atan2(by - ay, bx - ax);
    for (let i = 0; i < 4; i++) { const r = ((t * 0.6 + i / 4) % 1); fctx.beginPath(); fctx.arc(ax, ay, 20 + r * Math.hypot(bx - ax, by - ay) * 0.9, ang - 0.45, ang + 0.45); fctx.strokeStyle = mint(0.55 * (1 - r)); fctx.lineWidth = 3; fctx.stroke(); }
  }
  if (ST.data > 0 && ST.data < 1) {
    fxDirty = true; const [ax, ay] = devTop(), [bx, by] = phonePt(), mx = (ax + bx) / 2, my = Math.min(ay, by) - 140;
    for (let i = 0; i < 9; i++) { const u = ST.data * 1.6 - i * 0.07; if (u < 0 || u > 1) continue; const x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * bx, y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * by; fctx.beginPath(); fctx.arc(x, y, 5, 0, 7); fctx.fillStyle = mint(0.9 - i * 0.07); fctx.fill(); }
  }
  if (ST.dvWorld > 0.5 && ST.impact > 0 && ST.impact < 1) {
    fxDirty = true; V.set(MEASURE[0], baseHeight(...MEASURE) + 0.02, MEASURE[1]); chacra.group.localToWorld(V); const [x, y] = toScreen(V, cam);
    fctx.beginPath(); fctx.ellipse(x, y, 20 + ST.impact * 120, 6 + ST.impact * 38, 0, 0, 7); fctx.strokeStyle = `rgba(15,42,34,${0.45 * (1 - ST.impact)})`; fctx.lineWidth = 2.5; fctx.stroke();
  }
  if (ST.pulses > 0 && ST.pulses < (cur === 2 ? 1 : 3)) {
    fxDirty = true; const [x, y] = devTop(), f = ST.pulses % 1;
    fctx.beginPath(); fctx.arc(x, y, 18 + f * 70, 0, 7); fctx.strokeStyle = mint(0.6 * (1 - f)); fctx.lineWidth = 3; fctx.stroke();
  }
  if (ST.beep > 0 && ST.beep < 1) {
    fxDirty = true; const [x, y] = devTop();
    for (let i = 0; i < 3; i++) { fctx.beginPath(); fctx.arc(x + 16, y - 10, 14 + i * 12 + ST.beep * 10, -0.7, 0.7); fctx.strokeStyle = `rgba(15,42,34,${0.5 * (1 - ST.beep)})`; fctx.lineWidth = 2.5; fctx.stroke(); }
  }
}

// ---------------------------------------------------------------- boot
document.fonts.ready.then(() => {
  // title letter by letter
  const ttl = $('.scene[data-id="inicio"] .title'); const txt = ttl.textContent; ttl.textContent = '';
  [...txt].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.style.transitionDelay = `${0.25 + i * 0.045}s`; ttl.append(s); });
  goTo(0);
  document.documentElement.classList.add('ready');
  requestAnimationFrame(frame);
});
if (CONTACTO) $('#contacto').textContent = ' · ' + CONTACTO;
window.reverde = { goTo, SCENES, ST, device, studio, scam, renderer, world, cam, get tiles() { return tiles; }, get cur() { return cur; }, get tl() { return tl; } };

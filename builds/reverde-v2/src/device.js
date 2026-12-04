// The ReVerde probe, modelled part by part so it can assemble itself on screen.
// 1 unit ≈ 100 mm. Origin at the centre of the body; the needle points down (-y), the front faces +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const std = (color, roughness = 0.55, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, extra));
const MAT = {
  pcb: std(0x1c2622, 0.42), pcbG: std(0x1f4a35, 0.45), shield: std(0xc8ccd0, 0.28, 1), gold: std(0xd4a548, 0.25, 1),
  black: std(0x17191a, 0.55), steel: std(0xdfe2e5, 0.16, 1), alu: std(0xc4c8cc, 0.38, 1), cream: std(0xEDE6D3, 0.62),
  body: std(0x1E4D3A, 0.58), yellow: std(0xE8C547, 0.45), rubber: std(0x101112, 0.9), ceramic: std(0xd8ccb2, 0.6),
  silver: std(0xbfc3c6, 0.3, 1), cell: std(0x2f5f8a, 0.4), white: std(0xf2f2ee, 0.5), copper: std(0xb87333, 0.3, 1),
};
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const rbox = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m);
const cyl = (r0, r1, h, m, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
function at(o, x, y, z, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
function grp(...kids) { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; }

// a pcb with traces/silkscreen drawn on its top face
function board(w, h, color, draw) {
  const top = canvasTex(512, Math.round((512 * h) / w), (g, W, H) => {
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) { const x = (i * 97) % W, y = (i * 61) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.lineTo(x + 60, y + 20); g.lineTo(x + 60, y + 70); g.stroke(); }
    g.fillStyle = 'rgba(212,165,72,.9)'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc((i * 131) % W, (i * 89) % H, 4, 0, 7); g.fill(); }
    if (draw) draw(g, W, H);
  });
  const m = [MAT.pcb, MAT.pcb, std(0xffffff, 0.4, 0, { map: top }), MAT.pcb, MAT.pcb, MAT.pcb];
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.016, h), m); b.castShadow = true; return b;
}
function pinRow(n, pitch, x0, z, y) {
  const base = new THREE.InstancedMesh(new THREE.BoxGeometry(pitch * 0.92, 0.025, 0.025), MAT.black, n);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0064, 0.06, 0.0064), MAT.gold, n * 2);
  const M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { base.setMatrixAt(i, M.makeTranslation(x0 + i * pitch, y - 0.02, z)); pins.setMatrixAt(i * 2, M.makeTranslation(x0 + i * pitch, y - 0.06, z)); pins.setMatrixAt(i * 2 + 1, M.makeTranslation(x0 + i * pitch, y + 0.012, z)); }
  return grp(base, pins);
}

// ---------------------------------------------------------------- components (each a Group in body coordinates)
function esp32() {
  const W = 0.28, H = 0.51;
  const pcb = board(W, H, '#1c2622', (g, w, h) => { g.fillStyle = 'rgba(240,240,235,.75)'; g.font = 'bold 22px sans-serif'; g.fillText('3V3', 18, h - 20); g.fillText('GND', w - 70, h - 20); g.fillRect(14, 14, w - 28, 3); g.fillRect(14, h - 60, w - 28, 3); });
  const g = grp(pcb);
  // WROOM module: its own pcb with the zig-zag antenna, metal shield over the rest
  const mod = board(0.18, 0.255, '#20302a', (c, w, h) => { c.strokeStyle = '#d4a548'; c.lineWidth = 7; c.beginPath(); let x = 30; c.moveTo(x, 26); for (let i = 0; i < 7; i++) { c.lineTo(x, 70); x += 30; c.lineTo(x, 70); c.lineTo(x, 26); x += 30; c.lineTo(x, 26); } c.stroke(); });
  at(mod, 0, 0.016, -0.1); g.add(mod);
  const sh = box(0.16, 0.024, 0.17, MAT.shield); at(sh, 0, 0.036, -0.065); g.add(sh);
  g.add(at(pinRow(15, 0.0254, -0.178, -0.125, 0), 0, 0, 0, 0, Math.PI / 2, 0));
  g.add(at(pinRow(15, 0.0254, -0.178, 0.125, 0), 0, 0, 0, 0, Math.PI / 2, 0));
  g.add(at(box(0.075, 0.03, 0.055, MAT.shield), 0, 0.023, 0.235));                      // micro usb
  for (const x of [-0.075, 0.075]) { g.add(at(box(0.04, 0.02, 0.035, MAT.silver), x, 0.018, 0.19)); g.add(at(box(0.022, 0.012, 0.018, MAT.black), x, 0.032, 0.19)); }
  const led = box(0.014, 0.008, 0.008, std(0xff4433, 0.3, 0, { emissive: 0xff2211, emissiveIntensity: 1.5 })); at(led, 0.1, 0.012, 0.14); g.add(led);
  g.add(at(box(0.05, 0.012, 0.05, MAT.black), -0.05, 0.014, 0.12));                       // usb-uart chip
  return g;
}
function gps() {
  const g = grp(board(0.25, 0.25, '#1f4a35'));
  g.add(at(box(0.18, 0.04, 0.18, MAT.ceramic), 0, 0.028, 0));
  g.add(at(box(0.12, 0.004, 0.12, MAT.silver), 0, 0.05, 0));
  g.add(at(cyl(0.012, 0.012, 0.006, MAT.silver, 12), 0.02, 0.054, 0.02));
  return g;
}
function battery() {
  const holder = box(0.74, 0.1, 0.2, MAT.black); holder.position.y = -0.02;
  const wrap = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#2f5f8a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 40px sans-serif'; g.fillText('18650  3.7V', 120, 80); });
  const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 32), std(0xffffff, 0.35, 0, { map: wrap })); cell.rotation.z = Math.PI / 2; cell.position.y = 0.07;
  const cap = cyl(0.05, 0.05, 0.01, MAT.steel); cap.rotation.z = Math.PI / 2; cap.position.set(0.33, 0.07, 0);
  const springs = [-0.355, 0.355].map((x) => at(box(0.01, 0.12, 0.12, MAT.steel), x, 0.06, 0));
  return grp(holder, cell, cap, ...springs);
}
function charger() {
  const g = grp(board(0.26, 0.17, '#1c3a5a'));
  g.add(at(box(0.09, 0.032, 0.075, MAT.shield), 0.09, 0.024, 0));                   // usb-c
  g.add(at(box(0.05, 0.014, 0.05, MAT.black), -0.04, 0.015, 0));
  g.add(at(box(0.015, 0.008, 0.01, std(0x33ff66, 0.3, 0, { emissive: 0x22cc55, emissiveIntensity: 1 })), -0.1, 0.012, 0.05));
  return g;
}
function hx711() {
  const g = grp(board(0.33, 0.2, '#1f4a35'));
  g.add(at(box(0.1, 0.016, 0.06, MAT.black), 0, 0.016, 0));
  g.add(at(pinRow(4, 0.0254, -0.038, 0, 0), -0.13, 0, 0, 0, Math.PI / 2, 0));
  return g;
}
function loadCell() {
  const bar = box(0.8, 0.127, 0.127, MAT.alu);
  const holes = [-0.09, 0.09].map((x) => at(cyl(0.04, 0.04, 0.13, std(0x6a6e72, 0.5, 1), 20), x, 0, 0, Math.PI / 2, 0, 0));
  const gauge = box(0.1, 0.004, 0.06, MAT.white); gauge.position.y = 0.066;
  return grp(bar, ...holes, gauge);
}
function colorSensor() {
  const g = grp(board(0.16, 0.16, '#1c2622'));
  g.add(at(box(0.04, 0.02, 0.04, MAT.white), 0, 0.018, 0));
  const led = cyl(0.016, 0.016, 0.02, std(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 1.6 }), 16); at(led, 0.045, 0.018, 0.04); g.add(led);
  g.userData.led = led; return g;
}
function soilSensor() {
  const body = cyl(0.17, 0.17, 0.3, MAT.black, 32);
  const ring = cyl(0.175, 0.175, 0.03, MAT.yellow, 32); ring.position.y = 0.1;
  const probes = [0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + 0.5, p = cyl(0.022, 0.022, 0.7, MAT.steel, 12); p.position.set(Math.cos(a) * 0.1, -0.5, Math.sin(a) * 0.1); return p; });
  const tips = probes.map((p) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 12), MAT.steel); t.position.set(p.position.x, -0.875, p.position.z); t.rotation.x = Math.PI; return t; });
  return grp(body, ring, ...probes, ...tips);
}
function needle() {
  const shaft = cyl(0.055, 0.055, 1.75, MAT.steel, 32); shaft.position.y = -0.875;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 32), MAT.steel); tip.rotation.x = Math.PI; tip.position.y = -1.89;
  const window = cyl(0.062, 0.062, 0.08, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.45 }), 32); window.position.y = -1.62;
  return grp(shaft, tip, window);
}
function solar() {
  const cells = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#0f1c33'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9ced6'; g.lineWidth = 3; for (let x = 0; x <= w; x += w / 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(120,150,200,.35)'; g.lineWidth = 1; for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.012), [MAT.silver, MAT.silver, MAT.silver, MAT.silver, new THREE.MeshPhysicalMaterial({ map: cells, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }), MAT.black]);
  return p;
}
function buzzer() { const b = cyl(0.06, 0.06, 0.05, MAT.black, 28); b.rotation.x = Math.PI / 2; const h = cyl(0.01, 0.01, 0.052, std(0x000000, 1), 10); h.rotation.x = Math.PI / 2; return grp(b, h); }
function screw(len = 0.1) {
  const head = cyl(0.028, 0.028, 0.016, MAT.steel, 20); head.position.y = len / 2;
  const slot1 = box(0.04, 0.006, 0.007, std(0x555a5e, 0.5, 1)); slot1.position.y = len / 2 + 0.008;
  const slot2 = slot1.clone(); slot2.rotation.y = Math.PI / 2;
  const shaft = cyl(0.013, 0.01, len, MAT.steel, 10);
  return grp(head, slot1, slot2, shaft);
}

// ---------------------------------------------------------------- assembly
export function buildDevice() {
  const root = new THREE.Group();          // positioned by the caller
  const dev = new THREE.Group(); root.add(dev);
  const parts = [];                         // in assembly order
  const add = (name, label, obj, away, awayRot = [0, 0, 0], opts = {}) => { obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); const home = { p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone() }; const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()); const big = opts.screw ? 1 : THREE.MathUtils.clamp(2.0 / Math.max(size.x, size.y, size.z), 1, 7); dev.add(obj); parts.push(Object.assign({ name, label, obj, home, big, away: new THREE.Vector3(...away), awayRot: new THREE.Euler(...awayRot) }, opts)); return obj; };
  const BW = 0.92, BH = 1.5, BD = 0.44;

  const back = rbox(BW, BH, BD / 2, 0.07, MAT.body); back.position.z = -BD / 4;
  add('back', 'Carcasa trasera', back, [-2.2, 0.2, -0.8], [0, 0.6, 0]);
  const plate = box(BW - 0.12, BH - 0.14, 0.03, std(0x2a2d2e, 0.6)); plate.position.z = -0.02;
  add('plate', 'Base interna', plate, [0, 0, -1.4]);
  const e = esp32(); at(e, 0.02, 0.2, 0.02, Math.PI / 2, 0, 0);
  add('esp32', 'Placa ESP32 · Bluetooth', e, [1.0, -2.1, 0.6], [0.3, -0.8, 0.2]);
  const bs = [[-0.11, 0.42], [0.15, -0.02]].map(([x, y], k) => { const s = screw(0.07); at(s, x, y, 0.06, Math.PI / 2, 0, 0); return add('bscrew' + k, k ? null : 'Tornillos de la placa', s, [0, 0, 0.7], [0, 0, 0], { screw: true }); });
  const g = gps(); at(g, -0.24, 0.48, 0.02, Math.PI / 2, 0, 0);
  add('gps', 'GPS con antena cerámica', g, [-2.2, 0.9, 0.4], [0.2, 0.7, 0]);
  const bat = battery(); at(bat, 0, -0.46, 0.06, Math.PI / 2, 0, 0); bat.scale.setScalar(1.05);
  add('battery', 'Batería 18650', bat, [-2.4, -0.7, 0.6], [0, 0.5, 0.3]);
  const chg = charger(); at(chg, 0.25, -0.15, 0.02, Math.PI / 2, 0, 0);
  add('charger', 'Módulo de carga', chg, [2.3, -0.4, 0.4], [0, -0.6, 0]);
  const hx = hx711(); at(hx, -0.2, -0.13, 0.02, Math.PI / 2, 0, 0);
  add('hx711', 'Amplificador de la celda', hx, [-2.3, 0.1, 0.5], [0.2, 0.6, 0]);
  const bz = buzzer(); at(bz, 0.3, 0.14, 0.04);
  add('buzzer', 'Zumbador', bz, [0.2, -3.0, 0.3]);
  const lc = loadCell(); lc.position.set(0, 1.04, 0);
  add('loadcell', 'Celda de carga en el mango', lc, [0, 2.0, 0.6], [0, 0.4, 0]);
  const ss = soilSensor(); ss.position.y = -0.95;
  add('soil', 'Sensor de suelo (humedad, pH, conductividad)', ss, [-1.9, -1.4, 0.3], [0, 0, 0.25]);
  const nd = needle(); nd.position.y = -1.05;
  add('needle', 'Aguja de acero inoxidable', nd, [3.4, -1.4, 0.2], [0, 0, -0.2]);
  const cs = colorSensor(); at(cs, 0, -2.67, 0, 0, 0, 0); cs.scale.setScalar(0.65);
  add('color', 'Sensor de color en la punta', cs, [3.4, -0.9, 0.6], [0.6, 0, 0]);
  // cables appear once both ends are in place
  const cable = (pts, col, after) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const geo = new THREE.TubeGeometry(c, 64, 0.012, 8, false); const m = new THREE.Mesh(geo, std(col, 0.5)); m.castShadow = true; geo.setDrawRange(0, 0); dev.add(m); return { m, geo, after, total: geo.index.count }; };
  const cables = [
    cable([[0.02, 0.0, 0.06], [-0.05, -0.3, 0.12], [-0.08, -0.7, 0.1], [0, -0.85, 0.05]], 0x222222, 'soil'),
    cable([[-0.2, -0.05, 0.06], [-0.1, 0.4, 0.14], [0, 0.85, 0.1], [0, 0.98, 0.02]], 0xc23b2b, 'loadcell'),
    cable([[0.02, 0.05, 0.08], [0.1, -0.8, 0.12], [0.02, -1.6, 0.08], [0, -2.55, 0.02]], 0x2a5ea8, 'color'),
    cable([[0.25, -0.12, 0.06], [0.2, -0.3, 0.12], [0.12, -0.42, 0.14]], 0xc23b2b, 'charger'),
  ];
  const gasket = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 8, 80), MAT.rubber); gasket.scale.set(BW / 2 - 0.03, BH / 2 - 0.03, 1);
  add('gasket', 'Empaquetadura IP65', gasket, [0, 0, 1.2]);
  // front shell carries the light window, the button and the solar panel
  const front = grp(rbox(BW, BH, BD / 2, 0.07, MAT.body)); front.position.z = BD / 4;
  const win = rbox(0.5, 0.15, 0.03, 0.03, std(0x0c1512, 0.15, 0, { transparent: true, opacity: 0.85 })); win.position.set(0, -0.08, BD / 4 + 0.005); front.add(win);
  const ledCols = [0xD2483A, 0xE3B341, 0x2F9E5B];
  const leds = ledCols.map((c, k) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.2, transparent: true, opacity: 0.9, emissive: c, emissiveIntensity: 0 }); const l = cyl(0.04, 0.04, 0.06, m, 24); l.rotation.x = Math.PI / 2; l.position.set(-0.15 + k * 0.15, -0.08, BD / 4 + 0.012); front.add(l); return m; });
  const btnRing = cyl(0.12, 0.12, 0.02, MAT.black, 32); btnRing.rotation.x = Math.PI / 2; btnRing.position.set(0, -0.44, BD / 4 + 0.005); front.add(btnRing);
  const btn = cyl(0.095, 0.095, 0.05, MAT.yellow, 32); btn.rotation.x = Math.PI / 2; btn.position.set(0, -0.44, BD / 4 + 0.02); front.add(btn);
  const sp = solar(); sp.position.set(0, 0.42, BD / 4 + 0.008); front.add(sp);
  const lbl = canvasTex(256, 64, (g2, w, h) => { g2.fillStyle = '#E8C547'; g2.font = '600 34px Inter, sans-serif'; g2.textAlign = 'center'; g2.fillText('MEDIR', w / 2, 44); });
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.065), new THREE.MeshBasicMaterial({ map: lbl, transparent: true })); lp.position.set(0, -0.62, BD / 4 + 0.002); front.add(lp);
  add('front', 'Carcasa frontal: luces, botón y panel solar', front, [3.0, 0.5, 0.9], [0, -0.7, 0]);
  const fs = [[-0.36, 0.64], [0.36, 0.64], [-0.36, -0.64], [0.36, -0.64]].map(([x, y], k) => { const s = screw(0.1); at(s, x, y, BD / 2 - 0.035, Math.PI / 2, 0, 0); return add('fscrew' + k, k ? null : 'Tornillos de la carcasa', s, [0, 0, 0.8], [0, 0, 0], { screw: true }); });
  // the handle shell, cream and ergonomic, closes over the load cell
  const handle = grp();
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.05, 8, 32), MAT.cream); grip.rotation.z = Math.PI / 2; grip.position.y = 1.04; handle.add(grip);
  const neck = rbox(0.5, 0.3, 0.32, 0.08, MAT.cream); neck.position.y = 0.8; handle.add(neck);
  for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.008, 6, 40), std(0xd9d0b9, 0.7)); r.rotation.y = Math.PI / 2; r.position.set(-0.36 + k * 0.18, 1.04, 0); handle.add(r); }
  const qr = canvasTex(128, 128, (g2) => { g2.fillStyle = '#fff'; g2.fillRect(0, 0, 128, 128); g2.fillStyle = '#0F2A22'; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (((i * 7 + j * 13 + i * j) % 5) < 2 || (i < 3 && j < 3) || (i > 8 && j < 3) || (i < 3 && j > 8)) g2.fillRect(8 + i * 9.3, 8 + j * 9.3, 9, 9); });
  const qp = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), new THREE.MeshBasicMaterial({ map: qr })); qp.position.set(0.42, 1.04, 0.172); handle.add(qp);
  add('handle', 'Mango (con código QR)', handle, [0, 2.4, 0], [0, 0, 0.3]);

  // ---------------------------------------------------------------- state → pose
  const n = parts.length, Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
  const SPOT = new THREE.Vector3(-2.5, 0.0, 1.6), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
  function update(st) {
    // st.asm: 0 = all parts exploded, n = assembled; st.leds 0..3; st.press 0..1
    parts.forEach((p, i) => {
      const raw = Math.min(1, Math.max(0, st.asm - i)), o = p.obj;
      Q0.setFromEuler(p.home.r); Q1.setFromEuler(p.awayRot).premultiply(Q0);
      if (p.screw) {
        const t = ease(raw); o.position.copy(p.away).multiplyScalar(1 - t).add(p.home.p).addScaledVector(Z, (1 - t) * 0.12); Q.slerpQuaternions(Q1, Q0, t).multiply(Q2.setFromAxisAngle(UP, (1 - t) * 14)); o.scale.copy(p.home.s);
      } else {
        // first 45 %: pops up large at the showcase spot and turns; then flies home, shrinking to its real size
        const a = Math.min(1, raw / 0.45), b = ease(Math.max(0, (raw - 0.45) / 0.55));
        const pop = 1 - Math.pow(1 - a, 3);
        o.position.copy(SPOT).lerp(p.home.p, b);
        o.scale.copy(p.home.s).multiplyScalar(THREE.MathUtils.lerp(p.big, 1, b) * Math.max(0.001, pop));
        Q.slerpQuaternions(Q1, Q0, b); Q.multiply(Q2.setFromAxisAngle(UP, (1 - b) * (a * 1.2 - 0.6)));
      }
      o.quaternion.copy(Q);
      if (st.exp > 0 && raw >= 1) o.position.copy(p.home.p).addScaledVector(p.away, st.exp * 0.55);   // exploded view of the assembled device
      o.visible = st.asm > i - 0.999 || st.ghost > 0.5;   // boolean: three.js only hides on === false
    });
    cables.forEach((c) => { const k = parts.findIndex((p) => p.name === c.after); const t = Math.min(1, Math.max(0, (st.asm - k - 0.6) / 0.8)); c.geo.setDrawRange(0, Math.floor(c.total * t / 3) * 3); c.m.visible = t > 0 && !(st.exp > 0.05); });
    leds.forEach((m, k) => { const on = Math.min(1, Math.max(0, st.leds - k)); m.emissiveIntensity = on * (st.ledOnly < 0 || st.ledOnly === k ? 2.2 : 0); });
    btn.position.z = BD / 4 + 0.02 - st.press * 0.025;
  }
  // world position of a part, for labels
  const v = new THREE.Vector3();
  function partPos(i) { return parts[i].obj.getWorldPosition(v.set(0, 0, 0)); }
  return { root, dev, parts, update, partPos, count: n, tipY: -3.08 };
}

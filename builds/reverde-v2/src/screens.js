// The ReVerde app UI, drawn into the 3D phone's CanvasTexture.
// Large type on purpose: it has to read on a projector, and the real users read it in the sun.
import { damage, inside, LOWINFO, HALF, zoneV, speedV, lowInfo, baseHeight, detail, healed, PARCEL, POINTS, POOLS, sstep, T_RED, T_YEL, MEASURE, MERCURY, FOCUS_RED } from './field.js';

export const SW = 720, SH = 1560;
const C = {
  bg: '#F4F6F2', card: '#FFFFFF', ink: '#0F2A22', soft: '#4A5A52', line: '#DCE1DA',
  green: '#2E7D52', greenL: '#3FBF8A', earth: '#8F4E16', acc: '#E8C547', night: '#0F2A22',
  r: '#D2483A', y: '#E3B341', g: '#2F9E5B',
};
const F = (w, px) => `${w} ${px}px "Inter", system-ui, sans-serif`;
const D = (w, px) => `${w} ${px}px "Space Grotesk", system-ui, sans-serif`;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (s, a, b) => clamp01((s - a) / (b - a));
const ease = (x) => x * x * (3 - 2 * x);

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function fillRR(ctx, x, y, w, h, r, col) { rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
function text(ctx, s, x, y, font, col, align = 'left') { ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y); }
function wrap(ctx, s, x, y, maxW, lh, font, col) {
  ctx.font = font; ctx.fillStyle = col; ctx.textAlign = 'left';
  const words = s.split(' '); let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}
function check(ctx, cx, cy, r, col = C.green) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy); ctx.lineTo(cx - r * 0.1, cy + r * 0.36); ctx.lineTo(cx + r * 0.5, cy - r * 0.34);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
function leaf(ctx, x, y, s, col = C.green) {
  ctx.beginPath(); ctx.moveTo(x, y + s); ctx.bezierCurveTo(x, y + s * 0.2, x + s * 0.5, y, x + s, y);
  ctx.bezierCurveTo(x + s, y + s * 0.6, x + s * 0.5, y + s, x, y + s); ctx.fillStyle = col; ctx.fill();
}
function btGlyph(ctx, cx, cy, s, col) {
  ctx.beginPath(); ctx.moveTo(cx - s * 0.35, cy - s * 0.3); ctx.lineTo(cx + s * 0.35, cy + s * 0.3); ctx.lineTo(cx, cy + s * 0.6);
  ctx.lineTo(cx, cy - s * 0.6); ctx.lineTo(cx + s * 0.35, cy - s * 0.3); ctx.lineTo(cx - s * 0.35, cy + s * 0.3);
  ctx.strokeStyle = col; ctx.lineWidth = s * 0.12; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
}
function mic(ctx, cx, cy, s, col) {
  fillRR(ctx, cx - s * 0.18, cy - s * 0.5, s * 0.36, s * 0.62, s * 0.18, col);
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.05, s * 0.32, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = col; ctx.lineWidth = s * 0.08; ctx.stroke();
  ctx.fillRect(cx - s * 0.04, cy + s * 0.27, s * 0.08, s * 0.2);
}
function qr(ctx, x, y, s, seed = 7) {
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, s, s);
  const n = 21, c = s / (n + 2);
  ctx.fillStyle = C.ink;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const finder = (i < 7 && j < 7) || (i > 13 && j < 7) || (i < 7 && j > 13);
    let on;
    if (finder) { const a = i > 13 ? i - 14 : i, b = j > 13 ? j - 14 : j; on = a === 0 || a === 6 || b === 0 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5); }
    else on = Math.abs(Math.sin(i * 7.1 + j * 3.3 + seed)) > 0.5;
    if (on) ctx.fillRect(x + c * (i + 1), y + c * (j + 1), c + 0.5, c + 0.5);
  }
}

// ---------- maps rendered from the field ----------
const MAPN = 200;
const mapCache = new Map();
const stateCol = (v) => (v < T_RED ? [210, 72, 58] : v < T_YEL ? [227, 179, 65] : [47, 158, 91]);
export function fieldMap(kind, heal = 0) {
  const key = kind + ':' + heal.toFixed(2);
  if (mapCache.has(key)) return mapCache.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = MAPN;
  const g = cv.getContext('2d'); const img = g.createImageData(MAPN, MAPN);
  for (let j = 0; j < MAPN; j++) for (let i = 0; i < MAPN; i++) {
    const x = (i / MAPN) * 2 * HALF - HALF, z = (j / MAPN) * 2 * HALF - HALF;
    let col;
    if (kind === 'sat') {
      const d = detail(x, z), sand = damage(x, z);
      const f = [36 + d * 20, 78 + d * 26, 50 + d * 14], s = [196 + d * 20, 172 + d * 18, 128 + d * 14];
      col = f.map((c, k) => c + (s[k] - c) * sand);
    } else if (kind === 'state') col = stateCol(healed(zoneV(x, z), heal, detail(x, z)));
    else if (kind === 'speed') col = stateCol(speedV(x, z));
    else { const h = clamp01(baseHeight(x, z) * 0.35 + 0.5); col = [143 + (127 - 143) * h, 78 + (209 - 78) * h, 22 + (160 - 22) * h]; }
    if (kind !== 'sat' && kind !== 'relief') {
      const hatch = lowInfo(x, z) > 0.5 && (((i + j) >> 3) & 1) === 0;
      if (hatch && heal === 0) col = col.map((c) => c + (247 - c) * 0.6);
    }
    for (const p of POOLS) if ((kind === 'sat' ? p.early : true) && Math.hypot(x - p.x, z - p.z) < p.r * 0.8) col = [112, 120, 82];
    if (!inside(x, z)) col = col.map((c) => c + (236 - c) * 0.72);
    const o = (j * MAPN + i) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  mapCache.set(key, cv);
  return cv;
}
const toMap = (x, z, mx, my, ms) => [mx + ((x + HALF) / (2 * HALF)) * ms, my + ((z + HALF) / (2 * HALF)) * ms];
function drawMap(ctx, kind, mx, my, ms, heal = 0, outline = 1) {
  ctx.save(); rr(ctx, mx, my, ms, ms, 28); ctx.clip();
  ctx.imageSmoothingEnabled = true; ctx.drawImage(fieldMap(kind, heal), mx, my, ms, ms);
  if (outline > 0) {
    ctx.beginPath();
    const n = Math.max(2, Math.floor(PARCEL.length * outline));
    for (let i = 0; i <= n && i <= PARCEL.length; i++) {
      const [px, pz] = PARCEL[i % PARCEL.length]; const [u, v] = toMap(px, pz, mx, my, ms);
      i ? ctx.lineTo(u, v) : ctx.moveTo(u, v);
    }
    ctx.strokeStyle = C.acc; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = C.night; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

// ---------- chrome ----------
function chrome(ctx, title, sub) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, SW, SH);
  text(ctx, '10:24', 52, 66, F(600, 30), C.ink);
  // signal, battery
  for (let i = 0; i < 4; i++) fillRR(ctx, 560 + i * 14, 58 - i * 7, 9, 10 + i * 7, 2, i < 2 ? C.ink : '#B9B2A2');
  rr(ctx, 628, 42, 46, 24, 6); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke(); fillRR(ctx, 632, 46, 30, 16, 3, C.ink);
  // punch-hole camera
  ctx.beginPath(); ctx.arc(SW / 2, 54, 15, 0, Math.PI * 2); ctx.fillStyle = '#121a17'; ctx.fill();
  // app bar
  leaf(ctx, 48, 112, 40, C.green);
  text(ctx, 'ReVerde', 102, 146, D(650, 40), C.ink);
  if (sub) { const w = (ctx.font = F(600, 24), ctx.measureText(sub).width) + 36; fillRR(ctx, SW - 48 - w, 112, w, 46, 23, '#E7E0CF'); text(ctx, sub, SW - 48 - w / 2, 144, F(600, 24), C.soft, 'center'); }
  if (title) wrap(ctx, title, 48, 252, SW - 96, 66, D(650, 56), C.ink);
}
function button(ctx, label, y, col = C.green, ink = '#fff', h = 112) {
  fillRR(ctx, 48, y, SW - 96, h, h / 2, col); text(ctx, label, SW / 2, y + h / 2 + 15, D(650, 40), ink, 'center');
}
function card(ctx, x, y, w, h) {
  ctx.save(); ctx.shadowColor = 'rgba(15,42,34,0.14)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  fillRR(ctx, x, y, w, h, 32, C.card); ctx.restore();
}
function toast(ctx, msg, a, y = 1330) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  fillRR(ctx, 48, y + (1 - a) * 30, SW - 96, 132, 36, C.night);
  check(ctx, 118, y + 66 + (1 - a) * 30, 32);
  wrap(ctx, msg, 172, y + 58 + (1 - a) * 30, SW - 260, 44, F(650, 34), '#F5F1E8');
  ctx.restore();
}

// ---------- brand mark: rounded tile, leaf drawn with contour lines, yellow sensor dot ----------
// Technovita icon, traced from assets/technovita-icon.svg (120×120 viewBox) on a white tile.
const ICON = [['M24 98C18 60 46 24 100 18C98 66 66 96 24 98Z', 7], ['M24 98L13 109', 7], ['M31 91L86 32', 5], ['M38.7 82.7L31.4 75.9V69.5', 4], ['M47.4 73.4L55 80.5H60', 4], ['M61.9 57.9L54.6 51.1V45', 4], ['M76.4 42.4L83.7 49.2V53', 4]];
const DOTS = [[31.4, 65.5, 4.2], [64.2, 80.5, 4.2], [54.6, 41, 4.2], [83.7, 57, 4.2], [88.5, 29.5, 4.6]];
export function drawLogo(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
  fillRR(ctx, 0, 0, 100, 100, 26, '#fff');
  ctx.translate(12, 12); ctx.scale(76 / 120, 76 / 120);
  const g = ctx.createLinearGradient(18, 104, 102, 16); g.addColorStop(0, '#2E9E5B'); g.addColorStop(1, '#8BE36A');
  ctx.strokeStyle = g; ctx.lineCap = ctx.lineJoin = 'round';
  ICON.forEach(([d, w], k) => { const p = new Path2D(d); if (!k) { ctx.fillStyle = 'rgba(46,158,91,.12)'; ctx.fill(p); } ctx.lineWidth = w; ctx.stroke(p); });
  ctx.lineWidth = 3.5; ctx.fillStyle = '#fff';
  DOTS.forEach(([cx, cy, r]) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
  ctx.restore();
}
function sSplash(ctx, s) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SW, SH);
  const a = ease(seg(s, 0.35, 0.8));
  drawLogo(ctx, SW / 2 - 130, 560, 260);
  ctx.save(); ctx.globalAlpha = a;
  text(ctx, 'ReVerde', SW / 2, 960, D(700, 76), C.ink, 'center');
  text(ctx, 'Tu terreno, de rojo a verde', SW / 2, 1030, F(500, 32), C.soft, 'center');
  ctx.restore();
}

// ---------- screens ----------
function sConnect(ctx, s) {
  const scan = seg(s, 0.05, 0.38), link = seg(s, 0.38, 0.72), done = seg(s, 0.72, 0.85);
  chrome(ctx, done > 0 ? 'Listo para medir' : link > 0 ? 'Conectando…' : 'Escanea el código de tu ReVerde', 'Sin internet');
  const top = 470, size = 480, x0 = (SW - size) / 2;
  if (link === 0) {
    fillRR(ctx, x0 - 20, top - 20, size + 40, size + 40, 40, '#1A2A24');
    qr(ctx, x0 + 70, top + 70, size - 140);
    // viewfinder corners
    ctx.strokeStyle = C.acc; ctx.lineWidth = 12; ctx.lineCap = 'round';
    const k = 70, e = [[x0, top, 1, 1], [x0 + size, top, -1, 1], [x0, top + size, 1, -1], [x0 + size, top + size, -1, -1]];
    for (const [cx, cy, dx, dy] of e) { ctx.beginPath(); ctx.moveTo(cx, cy + dy * k); ctx.lineTo(cx, cy); ctx.lineTo(cx + dx * k, cy); ctx.stroke(); }
    const ly = top + 30 + (size - 60) * (0.5 - 0.5 * Math.cos(scan * Math.PI * 2));
    ctx.fillStyle = 'rgba(232,197,71,0.85)'; ctx.fillRect(x0 + 30, ly, size - 60, 6);
    wrap(ctx, 'Apunta la cámara al código del mango.', 48, 1110, SW - 96, 48, F(500, 34), C.soft);
  } else {
    const cy = 720;
    for (let i = 0; i < 3; i++) {
      const r = 110 + ((link * 3 + i / 3) % 1) * 200;
      ctx.beginPath(); ctx.arc(SW / 2, cy, r, 0, Math.PI * 2); ctx.strokeStyle = `rgba(46,125,82,${0.5 * (1 - (r - 110) / 200) * (1 - done)})`; ctx.lineWidth = 8; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(SW / 2, cy, 110, 0, Math.PI * 2); ctx.fillStyle = done > 0 ? C.green : C.night; ctx.fill();
    if (done > 0) check(ctx, SW / 2, cy, 70, C.green); else btGlyph(ctx, SW / 2, cy, 110, '#F5F1E8');
    card(ctx, 48, 1000, SW - 96, 210);
    text(ctx, done > 0 ? 'Conectado' : 'Buscando por Bluetooth', 96, 1080, D(650, 44), done > 0 ? C.green : C.ink);
    text(ctx, 'ReVerde RV-001', 96, 1140, F(600, 36), C.ink);
    text(ctx, 'Batería 86 %', 96, 1186, F(500, 28), C.soft);
    if (done > 0.5) button(ctx, 'Empezar', 1330);
  }
}

function sTerrain(ctx, s) {
  const walk = seg(s, 0.04, 0.4), data = seg(s, 0.42, 0.9);
  if (data === 0) {
    chrome(ctx, 'Camina por el borde de tu terreno', 'GPS');
    drawMap(ctx, 'sat', 48, 420, SW - 96, 0, walk);
    const i = Math.min(PARCEL.length - 1, Math.floor(PARCEL.length * walk));
    const [u, v] = toMap(PARCEL[i][0], PARCEL[i][1], 48, 420, SW - 96);
    ctx.beginPath(); ctx.arc(u, v, 22, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(u, v, 14, 0, Math.PI * 2); ctx.fillStyle = C.green; ctx.fill();
    text(ctx, walk < 1 ? `Contorno ${Math.round(walk * 100)} %` : 'Contorno guardado', 48, 1120, D(650, 44), C.ink);
    text(ctx, 'Área: 1,2 ha', 48, 1178, F(500, 34), C.soft);
  } else {
    chrome(ctx, 'Lo que ya sabemos de tu terreno', 'Datos públicos');
    const items = [
      ['Esta zona perdió su bosque en 2019', 'Geobosques, MINAM'],
      ['Tu terreno está a 300 m de una poza minera', 'MapBiomas Agua · Amazon Mining Watch'],
      ['Cerca hay concesiones mineras registradas', 'GEOCATMIN, INGEMMET'],
    ];
    items.forEach(([t, src], k) => {
      const a = ease(seg(data, k * 0.22, k * 0.22 + 0.25)); if (a <= 0) return;
      const y = 420 + k * 270 + (1 - a) * 40;
      ctx.save(); ctx.globalAlpha = a; card(ctx, 48, y, SW - 96, 240);
      fillRR(ctx, 84, y + 40, 16, 160, 8, k === 0 ? C.earth : k === 1 ? C.r : C.acc);
      const yy = wrap(ctx, t, 128, y + 84, SW - 230, 46, F(650, 36), C.ink);
      text(ctx, src, 128, Math.max(yy + 8, y + 200), F(500, 26), C.soft);
      ctx.restore();
    });
    if (data > 0.8) wrap(ctx, 'Son referencias. La medición en el terreno manda.', 48, 1290, SW - 96, 44, F(500, 30), C.soft);
  }
}

function sScan(ctx, s) {
  const photos = seg(s, 0.02, 0.22), merge = seg(s, 0.22, 0.32), zones = seg(s, 0.3, 0.86);
  if (photos < 1) {
    chrome(ctx, 'Toma fotos de tu terreno', 'Escaneo');
    fillRR(ctx, 48, 420, SW - 96, 760, 32, '#25382F');
    ctx.drawImage(fieldMap('sat'), 40, 30, 120, 146, 48, 420, SW - 96, 760);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(48 + (SW - 96) * k / 3, 420); ctx.lineTo(48 + (SW - 96) * k / 3, 1180); ctx.stroke(); ctx.beginPath(); ctx.moveTo(48, 420 + 760 * k / 3); ctx.lineTo(SW - 48, 420 + 760 * k / 3); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(SW / 2, 1330, 70, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.green; ctx.stroke();
    text(ctx, `Fotos ${Math.round(photos * 12)}/12`, 48, 1260, F(650, 32), C.ink);
  } else {
    chrome(ctx, zones < 1 ? 'Analizando zonas…' : 'Tu terreno en 3D, por zonas', 'Escaneo');
    const steps = ['Fotos 12', 'Imagen satelital', 'Elevación pública'];
    steps.forEach((t, k) => { const y = 440 + k * 96; check(ctx, 84, y, 26, merge > (k + 1) / 4 ? C.green : '#C9C1AE'); text(ctx, t, 130, y + 12, F(600, 34), C.ink); });
    // progress
    fillRR(ctx, 48, 740, SW - 96, 22, 11, '#E3DCCB'); fillRR(ctx, 48, 740, (SW - 96) * Math.max(0.04, zones), 22, 11, C.green);
    const rows = [['Rojo', C.r, 'suelo en mal estado', 0.32], ['Amarillo', C.y, 'se puede recuperar', 0.44], ['Verde', C.g, 'listo para sembrar', 0.24]];
    rows.forEach(([n, col, d, share], k) => {
      const a = ease(seg(zones, 0.2 + k * 0.2, 0.45 + k * 0.2)); const y = 830 + k * 150;
      ctx.save(); ctx.globalAlpha = 0.25 + 0.75 * a; card(ctx, 48, y, SW - 96, 128);
      fillRR(ctx, 80, y + 30, 68, 68, 16, col);
      text(ctx, n, 176, y + 62, D(650, 38), C.ink); text(ctx, d, 176, y + 104, F(500, 28), C.soft);
      text(ctx, a > 0.9 ? `${Math.round(share * 100)} %` : '…', SW - 80, y + 78, D(650, 36), C.ink, 'right');
      ctx.restore();
    });
  }
}

function sMeasure(ctx, s) {
  const walk = seg(s, 0.02, 0.28), arrive = seg(s, 0.28, 0.34), read = seg(s, 0.42, 0.64), saved = seg(s, 0.84, 0.9);
  if (read === 0) {
    chrome(ctx, arrive > 0 ? 'Llegaste. Clava tu ReVerde y presiona Medir' : 'Camina hacia el punto', 'Punto 4');
    drawMap(ctx, 'state', 48, arrive > 0 ? 580 : 420, SW - 96, 0, 1);
    const my = arrive > 0 ? 580 : 420;
    POINTS.forEach(([x, z], k) => { const [u, v] = toMap(x, z, 48, my, SW - 96); ctx.beginPath(); ctx.arc(u, v, k === 3 ? 22 : 12, 0, Math.PI * 2); ctx.fillStyle = k < 3 ? C.night : k === 3 ? '#fff' : 'rgba(255,255,255,0.7)'; ctx.fill(); if (k === 3) { ctx.lineWidth = 8; ctx.strokeStyle = C.night; ctx.stroke(); } });
    if (arrive === 0) {
      card(ctx, 48, 1080, SW - 96, 200);
      ctx.save(); ctx.translate(140, 1180); ctx.rotate(-0.6 + walk * 0.5);
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(36, 30); ctx.lineTo(0, 14); ctx.lineTo(-36, 30); ctx.closePath(); ctx.fillStyle = C.green; ctx.fill(); ctx.restore();
      text(ctx, `${Math.max(0, Math.round(42 * (1 - walk)))} m`, 220, 1172, D(650, 64), C.ink);
      text(ctx, 'hasta el punto 4', 220, 1226, F(500, 30), C.soft);
    } else {
      fillRR(ctx, 48, 1300, SW - 96, 112, 56, C.night); text(ctx, 'El celular vibró: estás en el punto', SW / 2, 1368, F(600, 30), '#F5F1E8', 'center');
    }
  } else {
    chrome(ctx, saved > 0 ? 'Punto 4 de 12 guardado' : 'Leyendo el suelo…', 'Punto 4');
    // three pulses
    const pulses = Math.min(3, Math.floor(read * 3.2));
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(SW / 2 - 110 + k * 110, 470, 34, 0, Math.PI * 2); ctx.fillStyle = k < pulses ? C.green : '#DDD5C3'; ctx.fill(); }
    const rows = [['Humedad', 'baja', C.r], ['Compactación', 'alta', C.r], ['pH', '5,1', C.y], ['Temperatura', '29 °C', C.soft], ['Vida del suelo (estimada)', 'baja', C.y], ['Materia orgánica (estimada)', 'media', C.y]];
    const show = seg(s, 0.62, 0.84);
    rows.forEach(([n, v, col], k) => {
      const a = ease(seg(show, k / 7, k / 7 + 0.3)); const y = 580 + k * 112;
      ctx.save(); ctx.globalAlpha = a;
      text(ctx, n, 48, y + 50, F(500, 32), C.ink); text(ctx, v, SW - 48, y + 50, D(650, 36), col === C.soft ? C.ink : col === C.y ? C.earth : C.r, 'right');
      ctx.fillStyle = C.line; ctx.fillRect(48, y + 82, SW - 96, 2); ctx.restore();
    });
    toast(ctx, 'Punto 4 de 12 guardado', ease(saved));
  }
}

function chart(ctx, x, y, w, h, label, pts, col, p) {
  card(ctx, x, y, w, h);
  text(ctx, label, x + 32, y + 56, F(650, 30), C.ink);
  const gx = x + 32, gy = y + 84, gw = w - 64, gh = h - 130;
  ctx.strokeStyle = C.line; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(gx, gy + gh * k / 2); ctx.lineTo(gx + gw, gy + gh * k / 2); ctx.stroke(); }
  const n = Math.max(2, Math.ceil(pts.length * p));
  ctx.beginPath(); for (let k = 0; k < n; k++) { const u = gx + gw * k / (pts.length - 1), v = gy + gh * (1 - pts[k]); k ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }
  ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  text(ctx, 'Semana 1', gx, y + h - 18, F(500, 22), C.soft); text(ctx, '8', gx + gw, y + h - 18, F(500, 22), C.soft, 'right');
}
function sSync(ctx, s) {
  const up = seg(s, 0.05, 0.4), ch = seg(s, 0.35, 0.85);
  chrome(ctx, up < 1 ? 'Sincronizando…' : 'Tu suelo, semana a semana', up < 1 ? 'Con señal' : 'En la nube');
  if (up < 1) {
    fillRR(ctx, 48, 470, SW - 96, 22, 11, '#E3DCCB'); fillRR(ctx, 48, 470, (SW - 96) * Math.max(0.05, up), 22, 11, C.green);
    text(ctx, `${Math.round(up * 12)} de 12 puntos`, 48, 560, F(600, 34), C.soft);
  }
  const y0 = up < 1 ? 640 : 420;
  chart(ctx, 48, y0, SW - 96, 300, 'Humedad', [0.2, 0.25, 0.3, 0.32, 0.4, 0.45, 0.5, 0.56], '#3A7BB0', ch);
  chart(ctx, 48, y0 + 330, SW - 96, 300, 'Compactación', [0.85, 0.82, 0.8, 0.74, 0.7, 0.66, 0.6, 0.55], C.earth, ch);
  if (up >= 1) chart(ctx, 48, y0 + 660, SW - 96, 300, 'Vida del suelo (estimada)', [0.15, 0.18, 0.2, 0.26, 0.3, 0.36, 0.42, 0.5], C.green, ch);
}

function sMap(ctx, s, view) {
  chrome(ctx, 'Mapa de tu terreno', 'Hoy');
  const tabs = ['Estado de hoy', 'Qué tan rápido se recupera', 'Relieve'];
  // tab strip, two rows to keep the type large
  const tw = [300, 0, 220]; let x = 48, y = 370;
  tabs.forEach((t, k) => {
    ctx.font = F(650, 28); const w = ctx.measureText(t).width + 48;
    if (x + w > SW - 48) { x = 48; y += 76; }
    fillRR(ctx, x, y, w, 62, 31, k === view ? C.night : '#E7E0CF'); text(ctx, t, x + w / 2, y + 41, F(650, 28), k === view ? '#F5F1E8' : C.soft, 'center');
    x += w + 14;
  });
  const kind = ['state', 'speed', 'relief'][view];
  drawMap(ctx, kind, 48, 540, SW - 96, 0, 1);
  if (view < 2) {
    const L = view === 0 ? [['Rojo', 'mal estado'], ['Amarillo', 'recuperable'], ['Verde', 'listo']] : [['Rojo', 'lento'], ['Amarillo', 'medio'], ['Verde', 'rápido']];
    L.forEach(([n, d], k) => { const yy = 1200 + k * 56; fillRR(ctx, 48, yy - 30, 36, 36, 8, [C.r, C.y, C.g][k]); text(ctx, `${n} · ${d}`, 100, yy, F(600, 30), C.ink); });
    if (view === 0) {
      const [u, v] = toMap(LOWINFO[0].x, LOWINFO[0].z - 0.6, 48, 540, SW - 96);
      fillRR(ctx, u - 20, v - 120, 400, 96, 20, C.night);
      wrap(ctx, 'Poca información aquí, mide un punto más', u, v - 82, 370, 36, F(600, 28), '#F5F1E8');
    }
  } else text(ctx, 'Más claro: más alto. Las pozas, lo más bajo.', 48, 1230, F(500, 30), C.soft);
}

function sTodo(ctx, s) {
  const which = s < 0.42 ? 0 : s < 0.68 ? 1 : 2;
  if (which === 0) {
    const tecnico = s > 0.3;
    chrome(ctx, 'Qué hacer esta semana', 'Zona del fondo');
    // casero / técnico
    fillRR(ctx, 48, 330, SW - 96, 76, 38, '#E7E0CF');
    fillRR(ctx, tecnico ? SW / 2 : 54, 336, SW / 2 - 60, 64, 32, C.night);
    text(ctx, 'Casero', 48 + (SW - 96) / 4, 380, F(650, 30), tecnico ? C.soft : '#F5F1E8', 'center');
    text(ctx, 'Técnico', SW - 48 - (SW - 96) / 4, 380, F(650, 30), tecnico ? '#F5F1E8' : C.soft, 'center');
    card(ctx, 48, 440, SW - 96, 900);
    fillRR(ctx, 48, 440, SW - 96, 18, 9, C.r);
    text(ctx, 'Zona del fondo · Roja', 88, 528, D(650, 40), C.ink);
    text(ctx, tecnico ? 'Compactación alta · humedad baja' : 'Suelo duro y seco.', 88, 582, F(500, 30), C.soft);
    // drawing: leaves over soil
    fillRR(ctx, 88, 620, SW - 176, 170, 20, '#EFE6D2');
    ctx.fillStyle = '#B98A55'; ctx.fillRect(88, 740, SW - 176, 50);
    for (let k = 0; k < 9; k++) leaf(ctx, 120 + k * 52, 690 + (k % 3) * 14, 44, k % 2 ? '#9C7A3C' : '#6E8F45');
    let y = wrap(ctx, tecnico ? 'Esta semana: acolchado con hojarasca y ramas, 5-10 cm.' : 'Esta semana: cubre esta parte con hojas secas y ramas.', 88, 860, SW - 176, 46, F(650, 34), C.ink);
    y = wrap(ctx, tecnico ? 'Opción más rápida: biocarbón en los hoyos antes de sembrar, según dosis validada.' : 'Opción más rápida: mezcla biocarbón en los hoyos antes de sembrar.', 88, y + 14, SW - 176, 44, F(500, 30), C.ink);
    y = wrap(ctx, 'Todavía no siembres aquí. Vuelve a medir en 15 días.', 88, y + 14, SW - 176, 44, F(650, 30), C.r);
    // voice
    ctx.beginPath(); ctx.arc(SW - 130, 1250, 52, 0, Math.PI * 2); ctx.fillStyle = C.green; ctx.fill(); mic(ctx, SW - 130, 1254, 64, '#fff');
    text(ctx, 'Escuchar', SW - 200, 1262, F(600, 28), C.ink, 'right');
    text(ctx, 'Seguridad del análisis: media', 48, 1400, F(500, 26), C.soft);
  } else if (which === 1) {
    chrome(ctx, 'Qué plantar y dónde', 'Siembra');
    const rows = [
      [C.y, 'Zonas amarillas', 'Pioneras: bolaina, Terminalia amazonia', 'Probadas en suelos mineros de Madre de Dios'],
      [C.g, 'Zonas verdes', 'Mayor valor: castaña', 'Cuando el suelo ya sostiene un árbol grande'],
    ];
    rows.forEach(([col, z, sp, why], k) => {
      const y = 420 + k * 380; card(ctx, 48, y, SW - 96, 340);
      fillRR(ctx, 88, y + 40, 56, 56, 14, col); text(ctx, z, 164, y + 82, D(650, 38), C.ink);
      let yy = wrap(ctx, sp, 88, y + 160, SW - 176, 46, F(650, 34), C.ink);
      wrap(ctx, why, 88, yy + 8, SW - 176, 40, F(500, 28), C.soft);
      // sapling
      ctx.fillStyle = '#6E4A2A'; ctx.fillRect(SW - 150, y + 210, 10, 80); leaf(ctx, SW - 145, y + 170, 56, C.green); leaf(ctx, SW - 196, y + 196, 46, '#4E9A6B');
    });
    fillRR(ctx, 48, 1220, SW - 96, 100, 24, '#E3EFE6'); check(ctx, 104, 1270, 28);
    text(ctx, 'Recomendación validada con expertos', 150, 1282, F(650, 30), C.green);
  } else {
    const r = seg(s, 0.78, 0.88);
    chrome(ctx, 'Foto de tu plantón', 'Plantas');
    fillRR(ctx, 48, 330, SW - 96, 700, 32, '#DCD2BC');
    ctx.fillStyle = '#A57A4C'; ctx.fillRect(48, 820, SW - 96, 210);
    ctx.fillStyle = '#6E4A2A'; ctx.fillRect(SW / 2 - 8, 560, 16, 270);
    leaf(ctx, SW / 2, 520, 120, '#8DAA4E'); leaf(ctx, SW / 2 - 130, 600, 110, '#A9B85A'); leaf(ctx, SW / 2 + 6, 660, 90, '#7F9C46');
    if (r > 0) {
      ctx.save(); ctx.globalAlpha = r;
      card(ctx, 48, 1070, SW - 96, 300);
      fillRR(ctx, 88, 1110, 170, 68, 34, C.y); text(ctx, 'Débil', 173, 1156, D(650, 36), C.ink, 'center');
      text(ctx, 'Sana · Débil · Muerta', 290, 1156, F(500, 26), C.soft);
      wrap(ctx, 'Consejo: cubre la base con hojas secas para guardar humedad.', 88, 1240, SW - 176, 44, F(600, 32), C.ink);
      ctx.restore();
    } else { ctx.beginPath(); ctx.arc(SW / 2, 1190, 70, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.green; ctx.stroke(); }
  }
}

function sMercury(ctx, s) {
  const bag = seg(s, 0.22, 0.42), drop = seg(s, 0.42, 0.62), res = seg(s, 0.62, 0.75);
  if (res === 0) {
    chrome(ctx, drop > 0 ? 'Déjala en el punto de acopio de tu comunidad' : bag > 0 ? 'Escanea la bolsita' : 'Toma una muestra aquí', 'Mercurio');
    if (bag === 0) {
      drawMap(ctx, 'state', 48, 480, SW - 96, 0, 1);
      const [u, v] = toMap(MERCURY[0], MERCURY[1], 48, 480, SW - 96);
      ctx.beginPath(); ctx.arc(u, v, 30, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.night; ctx.stroke();
      wrap(ctx, 'Es la zona más cercana a la poza.', 48, 1250, SW - 96, 44, F(500, 32), C.soft);
    } else {
      // bag with QR
      fillRR(ctx, 170, 470, 380, 520, 30, '#EDE9E0'); ctx.strokeStyle = '#BDB5A3'; ctx.lineWidth = 4; rr(ctx, 170, 470, 380, 520, 30); ctx.stroke();
      ctx.fillStyle = '#C9B48E'; ctx.fillRect(170, 760, 380, 230);
      qr(ctx, 255, 520, 210, 3);
      text(ctx, 'RV-M-0147', SW / 2, 790 - 20, F(650, 28), C.ink, 'center');
      if (bag > 0.5) toast(ctx, 'Muestra registrada en este punto', ease(seg(bag, 0.5, 0.8)), 1060);
      if (drop > 0) { card(ctx, 48, 1220, SW - 96, 170); text(ctx, 'Punto de acopio', 88, 1290, F(650, 32), C.ink); text(ctx, 'Centro de acopio · Puerto Maldonado', 88, 1342, F(500, 28), C.soft); }
    }
  } else {
    chrome(ctx, 'Resultado del laboratorio', 'Días después');
    card(ctx, 48, 420, SW - 96, 420);
    fillRR(ctx, 48, 420, SW - 96, 18, 9, C.r);
    wrap(ctx, 'No siembres alimentos en esta zona todavía', 88, 520, SW - 176, 58, D(650, 46), C.ink);
    text(ctx, 'Laboratorio aliado · muestra RV-M-0147', 88, 790, F(500, 26), C.soft);
    card(ctx, 48, 880, SW - 96, 220);
    text(ctx, 'El otro resultado posible:', 88, 950, F(500, 28), C.soft);
    fillRR(ctx, 88, 980, 380, 70, 35, '#E3EFE6'); text(ctx, 'Seguro para cultivar', 278, 1026, F(650, 30), C.green, 'center');
    wrap(ctx, 'ReVerde no mide mercurio: lo mide el laboratorio.', 48, 1220, SW - 96, 44, F(600, 30), C.earth);
  }
}

function sTime(ctx, s) {
  const rem = seg(s, 0.02, 0.12), tl = seg(s, 0.1, 0.55), rep = seg(s, 0.55, 0.7), sent = seg(s, 0.8, 0.9);
  if (rep === 0) {
    chrome(ctx, 'Seguimiento', 'Cada 15 días');
    ctx.save(); ctx.globalAlpha = ease(rem); card(ctx, 48, 330, SW - 96, 170);
    fillRR(ctx, 84, 370, 88, 88, 20, C.night); leaf(ctx, 106, 392, 44, C.greenL);
    wrap(ctx, 'Han pasado 15 días, vuelve a medir la zona roja', 200, 400, SW - 290, 42, F(650, 32), C.ink); ctx.restore();
    const labels = ['Hoy', 'Mes 3', 'Mes 6', 'Año 1'];
    labels.forEach((l, k) => {
      const x = 48 + (k % 2) * 322, y = 560 + Math.floor(k / 2) * 400, a = ease(seg(tl, k * 0.22, k * 0.22 + 0.3));
      ctx.save(); ctx.globalAlpha = 0.2 + 0.8 * a;
      drawMap(ctx, 'state', x, y, 300, [0, 0.33, 0.66, 1][k], 0);
      text(ctx, l, x, y + 350, F(650, 30), C.ink); ctx.restore();
    });
  } else {
    chrome(ctx, sent > 0 ? 'Reporte enviado' : 'Reporte técnico', 'Para la ONG');
    card(ctx, 48, 360, SW - 96, 760);
    text(ctx, 'Reporte de verificación', 88, 440, D(650, 38), C.ink);
    const rows = [['Hectáreas rojo → verde', '0,4 ha'], ['Puntos medidos', '12 · 6 visitas'], ['Margen de error', '± 8 %'], ['Mapa 3D e historial', 'adjunto']];
    rows.forEach(([n, v], k) => { const y = 530 + k * 92; text(ctx, n, 88, y, F(500, 30), C.ink); text(ctx, v, SW - 88, y, F(650, 30), C.ink, 'right'); ctx.fillStyle = C.line; ctx.fillRect(88, y + 28, SW - 176, 2); });
    drawMap(ctx, 'state', 88, 900, 180, 1, 0);
    wrap(ctx, 'El agricultor nunca necesita verlo.', 300, 960, 330, 40, F(500, 28), C.soft);
    button(ctx, sent > 0 ? 'Enviado a la ONG' : 'Enviar reporte a la ONG', 1200, sent > 0 ? C.night : C.green);
  }
}

export const SCREENS = { splash: sSplash, connect: sConnect, terrain: sTerrain, scan: sScan, measure: sMeasure, sync: sSync, map: sMap, todo: sTodo, mercury: sMercury, time: sTime };
export function drawScreen(ctx, id, s, extra) {
  const fn = SCREENS[id]; if (!fn) return;
  ctx.save(); fn(ctx, clamp01(s), extra); ctx.restore();
}

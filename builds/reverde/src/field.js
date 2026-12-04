// The parcel, as data. Shared by the 3D terrain shader and the phone's 2D maps,
// so the map on the phone is literally the same field as the terrain.
export const HALF = 22;            // terrain spans -HALF..HALF on x and z

function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) {
  return 0.55 * vnoise(x, z) + 0.3 * vnoise(x * 2.1 + 5.2, z * 2.1 - 1.3) + 0.15 * vnoise(x * 4.3 - 2.7, z * 4.3 + 7.1);
}
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Pools: right half exist from the start (mining side); left half open during "El problema".
export const POOLS = [
  { x: 6, z: -6, r: 2.6, early: true }, { x: 13, z: 2, r: 3.2, early: true }, { x: 5, z: 8, r: 2.2, early: true },
  { x: 15, z: -11, r: 2.4, early: true }, { x: 10, z: 14, r: 1.9, early: true }, { x: 18, z: 9, r: 1.8, early: true },
  { x: -8, z: 4, r: 2.4, early: false }, { x: -13, z: -8, r: 2.0, early: false }, { x: -3, z: -13, r: 1.8, early: false },
];

export function baseHeight(x, z) {
  const n = fbm(x * 0.09 + 3, z * 0.09 - 2);
  let h = (n - 0.5) * 2.2;
  // mining spoil mounds on the sand side
  const mound = fbm(x * 0.28, z * 0.28);
  h += sstep(-4, 6, x) * (mound - 0.45) * 1.6;
  // flatten near pools so the carve reads as a basin
  for (const p of POOLS) {
    const d = Math.hypot(x - p.x, z - p.z);
    h *= 0.35 + 0.65 * sstep(p.r * 0.8, p.r * 2.2, d);
  }
  // taper into the surrounding plain
  const e = Math.max(Math.abs(x), Math.abs(z));
  return h * (1 - sstep(HALF - 4, HALF, e));
}

// Detail noise used by both the shader (texture alpha) and the trees (same edge).
export const detail = (x, z) => fbm(x * 0.35 + 11, z * 0.35 - 4);

// Soil state today, 0 = worst. Red < 0.38 <= yellow < 0.66 <= green.
export const T_RED = 0.38, T_YEL = 0.66;
export function zoneV(x, z) {
  let v = 0.5 + (fbm(x * 0.11 - 7, z * 0.11 + 2) - 0.5) * 0.9;
  v += sstep(-2, -14, x) * 0.32;                       // forest edge side recovers best
  v -= sstep(-6, -16, z) * 0.36;                       // "Zona del fondo": hard and dry
  for (const p of POOLS) {
    const d = Math.hypot(x - p.x, z - p.z);
    v -= (1 - sstep(p.r, p.r + 5.5, d)) * 0.26;        // near pools: worse
  }
  return Math.min(1, Math.max(0, v));
}
// How fast a zone recovers: correlated with state, plus distance from the forest edge.
export function speedV(x, z) {
  const v = zoneV(x, z) * 0.7 + sstep(14, -12, x) * 0.25 + (fbm(x * 0.2 + 1, z * 0.2) - 0.5) * 0.3;
  return Math.min(1, Math.max(0, v));
}
// Places with no measurement nearby (hatched on the map).
export const LOWINFO = [{ x: -14, z: 13, r: 5.5 }, { x: 16, z: -17, r: 4.5 }];
export function lowInfo(x, z) {
  let m = 0;
  for (const c of LOWINFO) m = Math.max(m, 1 - sstep(c.r * 0.7, c.r, Math.hypot(x - c.x, z - c.z)));
  return m;
}
export const healed = (v, heal, d) => Math.min(1, v + heal * (0.72 + 0.35 * d));

// Parcel outline walked with the GPS (closed loop, counter-clockwise).
export const PARCEL = (() => {
  const pts = [];
  const N = 64;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = 17.2 + (fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + 4) - 0.5) * 5;
    pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.92]);
  }
  return pts;
})();

// Measurement points: first three done, index 3 is "Punto 4 de 12".
export const POINTS = [
  [-11, 9], [-15, -2], [-6, -4], [2, 3], [9, -2], [-8, -15], [4, -16], [14, 6], [-2, 13], [11, -15], [-16, 6], [1, -8],
];
export const MEASURE = POINTS[3];
export const FOCUS_RED = [-4, -16];                    // "Zona del fondo"
export const MERCURY = [9.4, -2.6];                    // zone closest to a pool

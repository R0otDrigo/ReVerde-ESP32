// The chacra as data (~1 ha diorama). Shared by the 3D block and the phone's 2D maps.
export const HALF = 6;                    // maps cover x,z in -HALF..HALF
export const DEPTH = 2.0;                 // block thickness below y=0
export const CUT = 1.35;                  // depth of the extracted chunk

function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, z) => 0.55 * vnoise(x, z) + 0.3 * vnoise(x * 2.1 + 5.2, z * 2.1 - 1.3) + 0.15 * vnoise(x * 4.3 - 2.7, z * 4.3 + 7.1);
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Outline of the block: an organic blob, a little wider than deep.
export function outlineR(a) { return 4.6 * (1 + 0.07 * Math.sin(3 * a + 1) + 0.045 * Math.sin(5 * a + 2.3) + 0.03 * Math.sin(7 * a + 0.4)); }
export const OUT_SX = 1.22;
export function inside(x, z) { const a = Math.atan2(z, x / OUT_SX); return Math.hypot(x / OUT_SX, z) <= outlineR(a); }
export const PARCEL = Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2, r = outlineR(a) * 0.93; return [Math.cos(a) * r * OUT_SX, Math.sin(a) * r]; });

export const POOLS = [{ x: 3.1, z: 1.7, r: 1.05, early: true }, { x: -1.3, z: -2.7, r: 0.85, early: true }];
export const CHUNK = { x: -0.75, z: 1.25, h: 1.55 };   // chosen so the block holds all three zones      // square half-size h

export function baseHeight(x, z) {
  let h = (fbm(x * 0.32 + 3, z * 0.32 - 2) - 0.5) * 0.9;
  h += sstep(-1, 3, x) * (fbm(x * 0.9, z * 0.9) - 0.5) * 0.35;   // spoil mounds on the mined side
  for (const p of POOLS) { const d = Math.hypot(x - p.x, z - p.z); h -= (1 - sstep(p.r * 0.5, p.r * 1.35, d)) * 0.42; }
  return h;
}
export const detail = (x, z) => fbm(x * 1.3 + 11, z * 1.3 - 4);
// 1 on the mined side (bare relave sand), 0 on the healthy forest side.
export const damage = (x, z) => sstep(-2.2, -0.6, x + (detail(x, z) - 0.5) * 1.6 + Math.sin(z * 0.9) * 0.5);

export const T_RED = 0.38, T_YEL = 0.66;
export function zoneV(x, z) {
  let v = 0.78 - damage(x, z) * 0.42 + (fbm(x * 0.45 - 7, z * 0.45 + 2) - 0.5) * 0.35;
  v -= sstep(-1.5, -3.8, z) * 0.22;                                        // "Zona del fondo"
  for (const p of POOLS) v -= (1 - sstep(p.r, p.r + 1.6, Math.hypot(x - p.x, z - p.z))) * 0.3;
  return Math.min(1, Math.max(0, v));
}
export function speedV(x, z) { return Math.min(1, Math.max(0, zoneV(x, z) * 0.7 + sstep(3, -3, x) * 0.25 + (fbm(x * 0.6 + 1, z * 0.6) - 0.5) * 0.25)); }
export const LOWINFO = [{ x: -3.6, z: 2.8, r: 1.4 }, { x: 4.1, z: -2.6, r: 1.2 }];
export function lowInfo(x, z) { let m = 0; for (const c of LOWINFO) m = Math.max(m, 1 - sstep(c.r * 0.7, c.r, Math.hypot(x - c.x, z - c.z))); return m; }
export const healed = (v, heal, d) => Math.min(1, v + heal * (0.72 + 0.35 * d));

export const POINTS = [[-3.4, 1.2], [-4.2, -0.8], [-2, -1.6], [1.6, -1.4], [2.4, -0.2], [-1.6, -3.6], [1.2, -3.8], [4.2, 0.4], [-0.6, 3.2], [3.6, -2.6], [-4.4, 2.2], [0.4, -2.2]];
export const MEASURE = POINTS[3];
export const FOCUS_RED = [0.8, -3.4];
export const MERCURY = [2.1, 1.0];

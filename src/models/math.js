// Shared numerical utilities. Pure functions — used by the browser app, tests and Node export scripts.

export const EPS = 1e-9;

export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export const mean = (arr) => (arr.length ? sum(arr) / arr.length : NaN);
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const isFiniteNumber = (x) => typeof x === 'number' && Number.isFinite(x);

/** Division that returns `fallback` (default null) when the denominator is 0 / invalid. */
export function safeDiv(num, den, fallback = null) {
  if (!isFiniteNumber(num) || !isFiniteNumber(den) || Math.abs(den) < EPS) return fallback;
  return num / den;
}

/** Presentation-only rounding. Never use for intermediate calculations. */
export function round(x, dp = 2) {
  if (!isFiniteNumber(x)) return x;
  const f = 10 ** dp;
  return Math.round((x + Number.EPSILON) * f) / f;
}

export function stdev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(sum(arr.map((v) => (v - m) ** 2)) / (arr.length - 1));
}

/** Linear-interpolated percentile of a pre-sorted (ascending) array, p in [0,100]. */
export function percentileSorted(sorted, p) {
  if (!sorted.length) return NaN;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/** Mulberry32 — small, fast, reproducible PRNG. Returns a function producing U[0,1). */
export function mulberry32(seed) {
  let a = (Math.floor(Number(seed)) || 0) >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal via Box–Muller. */
export function randNormal(rng) {
  let u = 0;
  let v = 0;
  while (u <= EPS) u = rng();
  while (v <= EPS) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Gamma(shape, 1) via Marsaglia–Tsang (with boost for shape < 1). */
export function randGamma(rng, shape) {
  if (shape <= 0) return 0;
  if (shape < 1) {
    const u = Math.max(rng(), EPS);
    return randGamma(rng, shape + 1) * u ** (1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x;
    let v;
    do {
      x = randNormal(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x ** 4) return d * v;
    if (Math.log(Math.max(u, EPS)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

/** Dirichlet sample. alphas <= 0 produce an exact 0 component (criterion stays switched off). */
export function randDirichlet(rng, alphas) {
  const g = alphas.map((a) => (a > 0 ? randGamma(rng, a) : 0));
  const s = sum(g);
  if (s <= 0) return alphas.map(() => 1 / alphas.length);
  return g.map((x) => x / s);
}

/** Herfindahl–Hirschman Index on shares expressed as fractions (0..1). Returns 0..1 (×10,000 for the antitrust scale). */
export function hhi(shares) {
  return sum(shares.map((s) => s * s));
}

export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

// Monte Carlo robustness analysis of the vendor decision under PREFERENCE (weight) uncertainty and optional
// rating uncertainty. It is NOT a forecast of supplier performance: frequencies depend entirely on the
// assumed uncertainty parameters.
import { mulberry32, randDirichlet, randNormal, clamp, sum, mean, stdev, percentileSorted } from './math.js';

export const MC_MAX_RUNS = 20000;

/**
 * Weights ~ Dirichlet(κ · w0). Larger κ → tighter around the original weights (E[w]=w0, Var ≈ w0(1−w0)/(κ+1)).
 * Ratings (optional) ~ clamp(r + N(0, sd), 0, 100).
 * Capacity (optional, hypothetical): incumbent capacity as % of demand ~ Uniform[min, max].
 */
export function runMonteCarlo(model, opts) {
  const n = Math.min(MC_MAX_RUNS, Math.max(100, Math.floor(opts.n || 1000)));
  const rng = mulberry32(opts.seed ?? 1);
  const kappa = Math.max(1, Number(opts.kappa) || 50);
  const sd = Math.max(0, Number(opts.ratingSd) || 0);
  const S = model.suppliers.length;
  const C = model.criteria.length;
  const alphas = model.weights.map((w) => w * kappa);
  const threshold = model.threshold;
  const scores = model.suppliers.map(() => new Float64Array(n));
  const rankCounts = model.suppliers.map(() => new Array(S).fill(0));
  const firstCount = new Array(S).fill(0);
  const firstQualifiedCount = new Array(S).fill(0);
  const qualifiedCount = new Array(S).fill(0);
  let noQualified = 0;
  const incumbentIdx = model.suppliers.findIndex((s) => s.incumbent);
  let capacityShort = 0;
  let multiSourceNeeded = 0;

  for (let t = 0; t < n; t++) {
    const w = randDirichlet(rng, alphas);
    const sc = new Array(S);
    for (let i = 0; i < S; i++) {
      let s = 0;
      for (let j = 0; j < C; j++) {
        const r = sd > 0 ? clamp(model.matrix[i][j] + sd * randNormal(rng), 0, 100) : model.matrix[i][j];
        s += w[j] * r;
      }
      s = clamp(s, 0, 100); // guard floating-point drift (weights sum to 1)
      sc[i] = s;
      scores[i][t] = s;
      if (s >= threshold - 1e-9) qualifiedCount[i]++;
    }
    const order = [...Array(S).keys()].sort((a, b) => sc[b] - sc[a]);
    order.forEach((i, pos) => { rankCounts[i][pos]++; });
    firstCount[order[0]]++;
    const firstQ = order.find((i) => sc[i] >= threshold - 1e-9);
    if (firstQ == null) noQualified++;
    else firstQualifiedCount[firstQ]++;
    if (opts.capacityEnabled && incumbentIdx >= 0) {
      const capPct = opts.robertsCapMin + rng() * (opts.robertsCapMax - opts.robertsCapMin);
      const short = capPct < 100;
      if (short) capacityShort++;
      if (firstQ === incumbentIdx && short) multiSourceNeeded++;
    }
  }

  const perSupplier = model.suppliers.map((s, i) => {
    const arr = Array.from(scores[i]).sort((a, b) => a - b);
    return {
      id: s.id,
      name: s.name,
      firstFreq: firstCount[i] / n,
      firstQualifiedFreq: firstQualifiedCount[i] / n,
      qualifiedFreq: qualifiedCount[i] / n,
      mean: mean(arr),
      sd: stdev(arr),
      min: arr[0],
      p5: percentileSorted(arr, 5),
      p25: percentileSorted(arr, 25),
      p50: percentileSorted(arr, 50),
      p75: percentileSorted(arr, 75),
      p95: percentileSorted(arr, 95),
      max: arr[arr.length - 1],
      rankFreq: rankCounts[i].map((c) => c / n),
    };
  });

  // Histogram with common bins
  const all = perSupplier.flatMap((p) => [p.min, p.max]);
  const lo = Math.floor(Math.min(...all));
  const hi = Math.ceil(Math.max(...all));
  const bins = 30;
  const width = Math.max(1e-6, (hi - lo) / bins);
  const histogram = [...Array(bins)].map((_, b) => ({ bin: lo + b * width + width / 2, from: lo + b * width, to: lo + (b + 1) * width }));
  model.suppliers.forEach((s, i) => {
    const counts = new Array(bins).fill(0);
    for (let t = 0; t < n; t++) counts[Math.min(bins - 1, Math.max(0, Math.floor((scores[i][t] - lo) / width)))]++;
    counts.forEach((c, b) => { histogram[b][s.id] = c / n; });
  });

  const winner = [...perSupplier].sort((a, b) => b.firstQualifiedFreq - a.firstQualifiedFreq)[0];
  const stability = winner.firstQualifiedFreq >= 0.8 ? 'High' : winner.firstQualifiedFreq >= 0.6 ? 'Moderate' : 'Low';

  return {
    n,
    seed: opts.seed,
    kappa,
    ratingSd: sd,
    perSupplier,
    histogram,
    noQualified,
    noQualifiedFreq: noQualified / n,
    winner: winner.name,
    winnerFreq: winner.firstQualifiedFreq,
    stability,
    capacity: opts.capacityEnabled ? { shortFreq: capacityShort / n, multiSourceFreq: multiSourceNeeded / n, range: [opts.robertsCapMin, opts.robertsCapMax] } : null,
    weightSd: model.weights.map((w) => Math.sqrt((w * (1 - w)) / (kappa + 1))),
    sumCheck: sum(model.weights),
  };
}

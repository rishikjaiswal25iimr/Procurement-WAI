// Exact (analytical) one-way and two-way weight sensitivity for the Weighted Sum Model.
// Under proportional re-weighting every supplier's score is LINEAR in the selected weight w (fraction 0..1):
//   S_i(w) = w · r_ik + (1 − w) · B_i,   where B_i = Σ_{j≠k} w_j r_ij / (1 − w_k0)
// so crossovers are solved in closed form instead of being read off a chart.
import { EPS, sum } from './math.js';

/** Proportional weight vector (fractions) when criterion k is set to w. */
export function proportionalWeights(weights, k, w) {
  const w0 = weights[k];
  const others = weights.map((x, j) => (j === k ? 0 : x));
  const othersTotal = sum(others);
  const nOthers = weights.length - 1;
  return weights.map((x, j) => {
    if (j === k) return w;
    if (othersTotal > EPS) return (x * (1 - w)) / othersTotal; // = x(1−w)/(1−w0)
    return nOthers > 0 ? (1 - w) / nOthers : 0; // single non-zero criterion → share equally (documented)
  });
}

/** Line coefficients for each supplier: S_i(w) = b_i + m_i · w. */
export function scoreLines(model, k) {
  const { matrix, weights } = model;
  return model.suppliers.map((s, i) => {
    const wAt0 = proportionalWeights(weights, k, 0);
    const b = sum(matrix[i].map((r, j) => r * wAt0[j]));
    const a = matrix[i][k];
    return { id: s.id, name: s.name, b, m: a - b, at: (w) => b + (a - b) * w };
  });
}

const inUnit = (w) => w >= -1e-12 && w <= 1 + 1e-12;

/** Leader (or qualified leader) at weight w; returns { ids:[], score } with ties. */
function leaderAt(lines, w, threshold, qualifiedOnly) {
  const scores = lines.map((l) => ({ id: l.id, name: l.name, s: l.at(w) }));
  const pool = qualifiedOnly ? scores.filter((x) => x.s >= threshold - 1e-9) : scores;
  if (!pool.length) return { ids: [], names: [], score: null };
  const best = Math.max(...pool.map((x) => x.s));
  const top = pool.filter((x) => Math.abs(x.s - best) < 1e-9);
  return { ids: top.map((t) => t.id), names: top.map((t) => t.name), score: best };
}

/**
 * Full one-way analysis for criterion index k.
 * Returns pairwise crossovers, threshold crossings, leader-change points and the interval map.
 */
export function oneWayAnalysis(model, k, threshold = model.threshold) {
  const lines = scoreLines(model, k);
  const w0 = model.weights[k];
  const pairwise = [];
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const A = lines[i];
      const B = lines[j];
      const dm = A.m - B.m;
      const db = B.b - A.b;
      if (Math.abs(dm) < EPS) {
        if (Math.abs(db) < EPS) pairwise.push({ a: A.name, b: B.name, aId: A.id, bId: B.id, weight: null, identical: true, score: null, note: 'Identical scores at every weight (permanent tie).' });
        continue;
      }
      const w = db / dm;
      if (!inUnit(w)) continue;
      const score = A.at(w);
      // Which supplier is ahead above the crossover?
      const aboveLeader = A.m > B.m ? A.name : B.name;
      const belowLeader = A.m > B.m ? B.name : A.name;
      pairwise.push({ a: A.name, b: B.name, aId: A.id, bId: B.id, weight: Math.min(1, Math.max(0, w)), score, aboveLeader, belowLeader, identical: false });
    }
  }
  pairwise.sort((x, y) => (x.weight ?? 2) - (y.weight ?? 2));

  const thresholdCrossings = [];
  lines.forEach((l) => {
    if (Math.abs(l.m) < EPS) return;
    const w = (threshold - l.b) / l.m;
    if (!inUnit(w)) return;
    thresholdCrossings.push({ id: l.id, name: l.name, weight: Math.min(1, Math.max(0, w)), qualifiesAbove: l.m > 0, direction: l.m > 0 ? `qualifies above ${(w * 100).toFixed(2)}%` : `qualifies below ${(w * 100).toFixed(2)}%` });
  });
  thresholdCrossings.sort((x, y) => x.weight - y.weight);

  // Interval map of leaders (overall and qualified)
  const breaks = [0, 1, ...pairwise.filter((p) => !p.identical).map((p) => p.weight), ...thresholdCrossings.map((t) => t.weight)]
    .filter((v, idx, arr) => arr.findIndex((u) => Math.abs(u - v) < 1e-10) === idx)
    .sort((a, b) => a - b);
  const intervals = (qualifiedOnly) => {
    const out = [];
    for (let t = 0; t < breaks.length - 1; t++) {
      const lo = breaks[t];
      const hi = breaks[t + 1];
      if (hi - lo < 1e-10) continue;
      const L = leaderAt(lines, (lo + hi) / 2, threshold, qualifiedOnly);
      const label = L.names.length ? L.names.join(' = ') : 'No qualified supplier';
      if (out.length && out[out.length - 1].label === label) out[out.length - 1].to = hi;
      else out.push({ from: lo, to: hi, label, ids: L.ids });
    }
    return out;
  };
  const overall = intervals(false);
  const qualified = intervals(true);
  const changes = (ivs) => ivs.slice(1).map((iv, idx) => ({ weight: iv.from, from: ivs[idx].label, to: iv.label }));

  const current = leaderAt(lines, w0, threshold, false);
  const currentQ = leaderAt(lines, w0, threshold, true);
  const leaderChanges = changes(overall);
  const qualifiedLeaderChanges = changes(qualified);
  const nearestChange = [...leaderChanges, ...qualifiedLeaderChanges]
    .map((c) => ({ ...c, distance: Math.abs(c.weight - w0) }))
    .sort((a, b) => a.distance - b.distance)[0] || null;

  return {
    criterion: model.criteria[k],
    k,
    originalWeight: w0,
    lines,
    pairwise,
    thresholdCrossings,
    leaderIntervals: overall,
    qualifiedLeaderIntervals: qualified,
    leaderChanges,
    qualifiedLeaderChanges,
    currentLeader: current,
    currentQualifiedLeader: currentQ,
    nearestChange,
  };
}

/** Chart series: score of every supplier for w = 0..100% at `step` percent increments (plus exact breakpoints). */
export function sensitivitySeries(model, k, step = 1, extraPoints = []) {
  const lines = scoreLines(model, k);
  const ws = new Set();
  for (let p = 0; p <= 100 + 1e-9; p += step) ws.add(Math.round(p * 1e6) / 1e6);
  extraPoints.forEach((p) => ws.add(Math.round(p * 100 * 1e6) / 1e6));
  return [...ws].sort((a, b) => a - b).map((p) => {
    const row = { weight: p };
    lines.forEach((l) => { row[l.id] = l.at(p / 100); });
    return row;
  });
}

/** Score table at a specific weight w (fraction) for criterion k. */
export function scoresAtWeight(model, k, w) {
  const weights = proportionalWeights(model.weights, k, w);
  return model.suppliers.map((s, i) => ({ id: s.id, name: s.name, score: sum(model.matrix[i].map((r, j) => r * weights[j])) }));
}

/**
 * Two-way sensitivity: criteria a and b take weights (wa, wb) with wa + wb ≤ 1; the remaining 1 − wa − wb is
 * distributed among the other criteria in proportion to their current weights (equally if they are all zero).
 */
export function twoWayGrid(model, a, b, stepPct = 5, threshold = model.threshold) {
  const n = model.weights.length;
  const othersIdx = [...Array(n).keys()].filter((j) => j !== a && j !== b);
  const othersTotal = sum(othersIdx.map((j) => model.weights[j]));
  const cells = [];
  for (let pa = 0; pa <= 100 + 1e-9; pa += stepPct) {
    for (let pb = 0; pb <= 100 + 1e-9; pb += stepPct) {
      const wa = pa / 100;
      const wb = pb / 100;
      if (wa + wb > 1 + 1e-9) { cells.push({ pa, pb, feasible: false }); continue; }
      const rem = Math.max(0, 1 - wa - wb);
      if (!othersIdx.length && rem > 1e-9) { cells.push({ pa, pb, feasible: false }); continue; }
      const w = model.weights.map((x, j) => {
        if (j === a) return wa;
        if (j === b) return wb;
        return othersTotal > EPS ? (x * rem) / othersTotal : rem / othersIdx.length;
      });
      const scores = model.suppliers.map((s, i) => ({ id: s.id, name: s.name, s: sum(model.matrix[i].map((r, j) => r * w[j])) }));
      const q = scores.filter((x) => x.s >= threshold - 1e-9);
      let winner = null;
      let tie = false;
      if (q.length) {
        const best = Math.max(...q.map((x) => x.s));
        const top = q.filter((x) => Math.abs(x.s - best) < 1e-9);
        winner = top[0].id;
        tie = top.length > 1;
      }
      cells.push({ pa, pb, feasible: true, winner, tie, best: winner ? scores.find((x) => x.id === winner).s : null });
    }
  }
  return cells;
}

/** Robustness summary across a set of criteria indices. */
export function robustnessSummary(model, indices) {
  return indices.map((k) => {
    const r = oneWayAnalysis(model, k);
    const leaderNow = r.currentQualifiedLeader.names.join(' = ') || 'None';
    const ch = r.qualifiedLeaderChanges.map((c) => ({ ...c, delta: c.weight - r.originalWeight }));
    const down = ch.filter((c) => c.delta < 0).sort((x, y) => y.delta - x.delta)[0];
    const up = ch.filter((c) => c.delta > 0).sort((x, y) => x.delta - y.delta)[0];
    return {
      criterion: r.criterion.name,
      originalWeight: r.originalWeight,
      leader: leaderNow,
      decreaseTo: down ? down.weight : null,
      decreaseLeader: down ? down.from : null,
      increaseTo: up ? up.weight : null,
      increaseLeader: up ? up.to : null,
      minAbsChange: Math.min(down ? Math.abs(down.delta) : Infinity, up ? up.delta : Infinity),
    };
  });
}

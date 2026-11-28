// Weighted Sum Model (WSM) for multi-criteria vendor selection.
import { EPS, sum, clamp, isFiniteNumber } from './math.js';

/** Convert a {criterionId: rawWeight} map to fractions that sum to 1. Negative/invalid → 0. All-zero → equal. */
export function normalizeWeights(raw) {
  const ids = Object.keys(raw);
  const clean = ids.map((id) => (isFiniteNumber(raw[id]) && raw[id] > 0 ? raw[id] : 0));
  const total = sum(clean);
  const out = {};
  ids.forEach((id, i) => {
    out[id] = total > EPS ? clean[i] / total : 1 / ids.length;
  });
  return out;
}

/** Weights (percent) from relative-importance points, e.g. 3:3:1:1:2 → 30/30/10/10/20. */
export function weightsFromRelative(rel) {
  const f = normalizeWeights(rel);
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v * 100]));
}

/**
 * Proportional re-balancing used both by the weight sliders and by sensitivity analysis.
 * Sets criterion k to newW (percent) and scales the OTHER (unlocked) criteria proportionally so the total is 100.
 *   New weight(j) = Original weight(j) × (100 − W1 − locked) / (100 − W0 − locked)
 * Edge cases: if every adjustable other criterion has zero weight, the remainder is shared equally among them.
 * If no adjustable criterion exists, newW is capped so the sum stays 100.
 */
export function rebalanceWeights(weights, k, newW, locks = {}) {
  const ids = Object.keys(weights);
  const lockedTotal = sum(ids.filter((id) => id !== k && locks[id]).map((id) => weights[id]));
  const adjustable = ids.filter((id) => id !== k && !locks[id]);
  const maxW = 100 - lockedTotal;
  const w1 = clamp(isFiniteNumber(newW) ? newW : 0, 0, adjustable.length ? maxW : maxW);
  const out = { ...weights, [k]: adjustable.length ? w1 : maxW };
  if (!adjustable.length) return out;
  const oldOthers = sum(adjustable.map((id) => weights[id]));
  const remaining = maxW - w1;
  adjustable.forEach((id) => {
    out[id] = oldOthers > EPS ? (weights[id] * remaining) / oldOthers : remaining / adjustable.length;
  });
  return out;
}

/** Normalise a raw custom criterion onto 0–100. Ratings already on 0–100 are passed through unchanged. */
export function normalizeCriterion(values, scale = { type: 'rating' }) {
  if (!scale || scale.type === 'rating') return values.map((v) => clamp(Number(v) || 0, 0, 100));
  const nums = values.map((v) => (isFiniteNumber(Number(v)) ? Number(v) : NaN));
  const valid = nums.filter((v) => !Number.isNaN(v));
  const lo = isFiniteNumber(scale.min) ? scale.min : Math.min(...valid);
  const hi = isFiniteNumber(scale.max) ? scale.max : Math.max(...valid);
  return nums.map((v) => {
    if (Number.isNaN(v)) return 0;
    if (Math.abs(hi - lo) < EPS) return 100; // all equal → no discrimination
    const t = clamp((v - lo) / (hi - lo), 0, 1);
    return 100 * (scale.direction === 'lower' ? 1 - t : t);
  });
}

/** Ratio normalisation of actual unit cost (lower is better): score = 100 × min cost / cost. */
export function unitCostScores(costs) {
  const valid = costs.filter((c) => c > 0);
  const min = Math.min(...valid);
  return costs.map((c) => (c > 0 ? (100 * min) / c : 0));
}

/**
 * Build the effective 0–100 matrix used by every model.
 * @returns {{ criteria: {id,name}[], suppliers: {id,name}[], matrix: number[][] (supplier × criterion), weights: number[] fractions }}
 */
export function buildModel(state, weightsOverride = null) {
  const criteria = state.criteria;
  const suppliers = state.suppliers;
  const costScores = unitCostScores(suppliers.map((s) => s.unitCost));
  const cols = criteria.map((c) => {
    if (c.id === 'price' && state.useCostScoreModel) return costScores;
    return normalizeCriterion(suppliers.map((s) => s.ratings[c.id]), c.scale);
  });
  const matrix = suppliers.map((_, i) => criteria.map((_, j) => cols[j][i]));
  const rawW = weightsOverride || Object.fromEntries(criteria.map((c) => [c.id, c.weight]));
  const nw = normalizeWeights(Object.fromEntries(criteria.map((c) => [c.id, rawW[c.id] ?? 0])));
  return {
    criteria: criteria.map((c) => ({ id: c.id, name: c.name, isCase: c.isCase })),
    suppliers: suppliers.map((s) => ({ id: s.id, name: s.name, unitCost: s.unitCost, isCase: s.isCase, incumbent: s.incumbent })),
    matrix,
    weights: criteria.map((c) => nw[c.id]),
    threshold: state.threshold,
  };
}

/** Rank with ties (standard competition ranking 1,2,2,4). Higher value = better. */
export function rankWithTies(values, tol = 1e-9) {
  return values.map((v) => 1 + values.filter((u) => u > v + tol).length);
}

/** Weighted scores, contributions, ranks, qualification and headline metrics. */
export function scoreModel(model) {
  const { suppliers, criteria, matrix, weights, threshold } = model;
  const rows = suppliers.map((s, i) => {
    const contributions = criteria.map((c, j) => weights[j] * matrix[i][j]);
    const score = sum(contributions);
    return { ...s, contributions, score, qualified: score >= threshold - 1e-9 };
  });
  const ranks = rankWithTies(rows.map((r) => r.score));
  rows.forEach((r, i) => { r.rank = ranks[i]; });
  const sorted = [...rows].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const qualified = sorted.filter((r) => r.qualified);
  const leader = sorted[0] || null;
  const runnerUp = sorted[1] || null;
  const tiedLeaders = sorted.filter((r) => leader && Math.abs(r.score - leader.score) < 1e-9);
  return {
    rows,
    sorted,
    qualified,
    leader,
    runnerUp,
    tiedAtTop: tiedLeaders.length > 1,
    margin: leader && runnerUp ? leader.score - runnerUp.score : null,
    topQualified: qualified[0] || null,
    weightSum: sum(weights),
  };
}

/** Rank movement of each supplier between two scored results (positive = moved up). */
export function rankChanges(baseResult, newResult) {
  const baseRank = Object.fromEntries(baseResult.rows.map((r) => [r.id, r.rank]));
  return Object.fromEntries(newResult.rows.map((r) => [r.id, baseRank[r.id] != null ? baseRank[r.id] - r.rank : null]));
}

/** Validation for user-entered ratings / weights. Returns list of error strings. */
export function validateCase1(state) {
  const errors = [];
  const total = sum(state.criteria.map((c) => c.weight));
  if (Math.abs(total - 100) > 0.01) errors.push(`Criterion weights total ${total.toFixed(2)}%, not 100%.`);
  state.criteria.forEach((c) => { if (c.weight < 0) errors.push(`${c.name}: negative weight.`); });
  state.suppliers.forEach((s) => {
    state.criteria.forEach((c) => {
      const v = s.ratings[c.id];
      if (!isFiniteNumber(Number(v))) errors.push(`${s.name}: ${c.name} rating is not a number.`);
      else if ((c.scale?.type ?? 'rating') === 'rating' && (v < 0 || v > 100)) errors.push(`${s.name}: ${c.name} rating must be 0–100.`);
    });
    if (!(s.unitCost > 0)) errors.push(`${s.name}: unit cost must be positive.`);
  });
  if (!(state.threshold >= 0 && state.threshold <= 100)) errors.push('Qualification threshold must be 0–100.');
  return errors;
}

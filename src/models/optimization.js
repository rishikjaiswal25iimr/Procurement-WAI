// Constrained procurement allocation optimisation.
// Linear programme (LP) solved with javascript-lp-solver (simplex). Discrete requirements — minimum number of
// active suppliers, minimum share/quantity for an active supplier and per-active-supplier fixed costs — are handled
// EXACTLY by enumerating every subset of eligible suppliers (2^N LPs; N ≤ 10 in practice) and keeping the best.
import solverPkg from 'javascript-lp-solver';
import { sum, EPS, hhi, safeDiv } from './math.js';

const solver = solverPkg?.Solve ? solverPkg : solverPkg?.default || solverPkg;

export const OBJECTIVES = {
  minCost: 'Minimise purchase cost',
  minTco: 'Minimise total cost of ownership (per-unit TCO + fixed costs)',
  maxScore: 'Maximise allocation-weighted performance score',
  minCostAtPerf: 'Lowest purchase cost meeting the minimum performance requirement',
};

/** Per-unit variable TCO of each supplier (price + transport + quality + inventory + expected disruption share). */
export function unitTco(s, cost) {
  const pu = cost.perUnit?.[s.id] || {};
  const disr = (cost.disruption?.prob?.[s.id] || 0) * (cost.disruption?.lossPerUnit || 0);
  return s.unitCost + (Number(pu.transport) || 0) + (Number(pu.quality) || 0) + (Number(pu.inventory) || 0) + disr;
}

function subsets(n) {
  const out = [];
  for (let m = 1; m < 1 << n; m++) out.push([...Array(n).keys()].filter((i) => m & (1 << i)));
  return out;
}

/**
 * @param rows scored supplier rows (id, name, score, qualified, unitCost, incumbent, ratings via matrix)
 * @param p   { objective, demand, qualifiedOnly, useCapacity, caps, maxShareOn, maxShare, minPerf, minDelivery, minQuality,
 *              minActive, minActiveShare, moq, deliveryScores, qualityScores, cost }
 */
export function optimizeAllocation(rows, p) {
  const demand = Math.max(1, Number(p.demand) || 1);
  const objective = p.objective;
  const coef = rows.map((r) => {
    if (objective === 'minTco') return unitTco(r, p.cost);
    if (objective === 'maxScore') return r.score;
    return r.unitCost;
  });
  const opType = objective === 'maxScore' ? 'max' : 'min';
  const eligibleIdx = rows.map((_, i) => i).filter((i) => !p.qualifiedOnly || rows[i].qualified);
  const perfFloor = objective === 'minCostAtPerf' || p.minPerf > 0 ? Number(p.minPerf) || 0 : null;
  const capShare = (i) => (p.useCapacity ? Math.max(0, Number(p.caps?.[rows[i].id]) || 0) / demand : Infinity);
  const maxShare = p.maxShareOn ? (Number(p.maxShare) || 0) / 100 : 1;
  const lowerShare = (i) => Math.max((Number(p.minActiveShare) || 0) / 100, (Number(p.moq?.[rows[i].id]) || 0) / demand, 1e-4);
  const fixedPerActive = objective === 'minTco' ? (Number(p.cost?.mgmtCostPerSupplier) || 0) : 0;
  const onboard = objective === 'minTco' ? (Number(p.cost?.onboardingPerNewSupplier) || 0) / Math.max(1, Number(p.cost?.amortYears) || 1) : 0;

  const solveSubset = (S) => {
    const constraints = { total: { equal: 1 } };
    const variables = {};
    S.forEach((i) => {
      const id = rows[i].id;
      const v = { obj: coef[i], total: 1, perf: rows[i].score, del: p.deliveryScores[i], qual: p.qualityScores[i] };
      v[`ub_${id}`] = 1;
      v[`lb_${id}`] = 1;
      variables[id] = v;
      constraints[`ub_${id}`] = { max: Math.min(capShare(i), maxShare, 1) };
      constraints[`lb_${id}`] = { min: lowerShare(i) };
    });
    if (perfFloor != null) constraints.perf = { min: perfFloor };
    if (p.minDelivery > 0) constraints.del = { min: Number(p.minDelivery) };
    if (p.minQuality > 0) constraints.qual = { min: Number(p.minQuality) };
    const res = solver.Solve({ optimize: 'obj', opType, constraints, variables });
    if (!res.feasible) return null;
    const x = rows.map((r, i) => (S.includes(i) ? Math.max(0, res[r.id] || 0) : 0));
    const tot = sum(x);
    if (Math.abs(tot - 1) > 1e-5) return null;
    let objVal = sum(x.map((xi, i) => xi * coef[i]));
    if (objective === 'minTco') {
      objVal += (S.length * fixedPerActive + S.filter((i) => !rows[i].incumbent).length * onboard) / demand;
    }
    return { S, x, objVal };
  };

  const minActive = Math.max(1, Math.floor(Number(p.minActive) || 1));
  const candidates = subsets(eligibleIdx.length).map((ss) => ss.map((k) => eligibleIdx[k])).filter((S) => S.length >= minActive);
  let best = null;
  let evaluated = 0;
  candidates.forEach((S) => {
    evaluated++;
    const r = solveSubset(S);
    if (!r) return;
    const better = !best || (opType === 'min' ? r.objVal < best.objVal - 1e-9 : r.objVal > best.objVal + 1e-9);
    const tieBreak = best && Math.abs(r.objVal - best.objVal) <= 1e-9 && r.S.length < best.S.length;
    if (better || tieBreak) best = r;
  });

  const base = { objective, objectiveLabel: OBJECTIVES[objective], demand, subsetsEvaluated: evaluated };
  if (!best) {
    return { ...base, status: 'infeasible', diagnosis: diagnoseInfeasibility(rows, p, eligibleIdx, capShare, maxShare, perfFloor, minActive) };
  }
  const x = best.x;
  const shares = Object.fromEntries(rows.map((r, i) => [r.id, x[i]]));
  const constraintsReport = [];
  const tol = 1e-6;
  constraintsReport.push({ name: 'Total allocation = 100%', value: sum(x), limit: 1, slack: 0, binding: true, type: 'equality' });
  rows.forEach((r, i) => {
    if (!best.S.includes(i)) return;
    const ub = Math.min(capShare(i), maxShare, 1);
    const which = ub === capShare(i) ? 'capacity' : ub === maxShare ? 'max concentration' : '100%';
    constraintsReport.push({ name: `${r.name} ≤ ${which} (${(ub * 100).toFixed(1)}%)`, value: x[i], limit: ub, slack: ub - x[i], binding: ub - x[i] < tol, type: 'upper' });
    const lb = lowerShare(i);
    constraintsReport.push({ name: `${r.name} ≥ minimum active share (${(lb * 100).toFixed(1)}%)`, value: x[i], limit: lb, slack: x[i] - lb, binding: x[i] - lb < tol, type: 'lower' });
  });
  const perfVal = sum(x.map((xi, i) => xi * rows[i].score));
  const delVal = sum(x.map((xi, i) => xi * p.deliveryScores[i]));
  const qualVal = sum(x.map((xi, i) => xi * p.qualityScores[i]));
  if (perfFloor != null) constraintsReport.push({ name: `Portfolio score ≥ ${perfFloor}`, value: perfVal, limit: perfFloor, slack: perfVal - perfFloor, binding: perfVal - perfFloor < 1e-4, type: 'lower' });
  if (p.minDelivery > 0) constraintsReport.push({ name: `Portfolio delivery rating ≥ ${p.minDelivery}`, value: delVal, limit: p.minDelivery, slack: delVal - p.minDelivery, binding: delVal - p.minDelivery < 1e-4, type: 'lower' });
  if (p.minQuality > 0) constraintsReport.push({ name: `Portfolio quality rating ≥ ${p.minQuality}`, value: qualVal, limit: p.minQuality, slack: qualVal - p.minQuality, binding: qualVal - p.minQuality < 1e-4, type: 'lower' });
  constraintsReport.push({ name: `Active suppliers ≥ ${minActive}`, value: best.S.length, limit: minActive, slack: best.S.length - minActive, binding: best.S.length === minActive, type: 'integer' });

  return {
    ...base,
    status: 'optimal',
    shares,
    units: Object.fromEntries(rows.map((r, i) => [r.id, x[i] * demand])),
    avgCost: sum(x.map((xi, i) => xi * rows[i].unitCost)),
    avgTco: sum(x.map((xi, i) => xi * unitTco(rows[i], p.cost))),
    totalCost: sum(x.map((xi, i) => xi * rows[i].unitCost)) * demand,
    score: perfVal,
    deliveryRating: delVal,
    qualityRating: qualVal,
    hhi: hhi(x),
    active: best.S.length,
    objectiveValue: best.objVal,
    utilisation: Object.fromEntries(rows.map((r, i) => [r.id, p.useCapacity ? safeDiv(x[i] * demand, Number(p.caps?.[r.id]) || 0, null) : null])),
    constraints: constraintsReport,
    binding: constraintsReport.filter((c) => c.binding && c.type !== 'equality').map((c) => c.name),
  };
}

/** Identify which individual constraint families, if relaxed, would restore feasibility. Never relaxes silently. */
function diagnoseInfeasibility(rows, p, eligibleIdx, capShare, maxShare, perfFloor, minActive) {
  const reasons = [];
  if (!eligibleIdx.length) reasons.push('No supplier is eligible (none meets the qualification threshold while "qualified suppliers only" is on).');
  const capTotal = sum(eligibleIdx.map((i) => Math.min(capShare(i), maxShare, 1)));
  if (eligibleIdx.length && capTotal < 1 - 1e-9) reasons.push(`Eligible suppliers can cover at most ${(capTotal * 100).toFixed(1)}% of demand under capacity and concentration limits.`);
  if (eligibleIdx.length < minActive) reasons.push(`Minimum active suppliers (${minActive}) exceeds the number of eligible suppliers (${eligibleIdx.length}).`);
  if (perfFloor != null && eligibleIdx.length) {
    const maxScore = Math.max(...eligibleIdx.map((i) => rows[i].score));
    if (perfFloor > maxScore + 1e-9) reasons.push(`Required portfolio score ${perfFloor} exceeds the best eligible supplier score (${maxScore.toFixed(2)}).`);
  }
  const relaxations = [
    ['qualifiedOnly', 'Allow unqualified suppliers', { qualifiedOnly: false }],
    ['useCapacity', 'Remove capacity limits', { useCapacity: false }],
    ['maxShareOn', 'Remove maximum concentration limit', { maxShareOn: false }],
    ['minPerf', 'Remove minimum portfolio score', { minPerf: 0, objective: p.objective === 'minCostAtPerf' ? 'minCost' : p.objective }],
    ['minDelivery', 'Remove minimum delivery rating', { minDelivery: 0 }],
    ['minQuality', 'Remove minimum quality rating', { minQuality: 0 }],
    ['minActive', 'Set minimum active suppliers to 1', { minActive: 1 }],
    ['moq', 'Remove minimum order quantities / minimum active share', { moq: {}, minActiveShare: 0 }],
  ];
  const fixes = [];
  if (!p._diagnosing) {
    relaxations.forEach(([key, label, patch]) => {
      const r = optimizeAllocation(rows, { ...p, ...patch, _diagnosing: true });
      if (r.status === 'optimal') fixes.push({ key, label });
    });
  }
  return { reasons, fixes };
}

/** Cost–performance efficient frontier: minimum purchase cost for each required portfolio score. */
export function efficientFrontier(rows, p, steps = 16) {
  const eligible = rows.filter((r) => !p.qualifiedOnly || r.qualified);
  if (!eligible.length) return [];
  const lo = Math.min(...eligible.map((r) => r.score));
  const hi = Math.max(...eligible.map((r) => r.score));
  const pts = [];
  for (let t = 0; t < steps; t++) {
    const target = lo + ((hi - lo) * t) / Math.max(1, steps - 1);
    const r = optimizeAllocation(rows, { ...p, objective: 'minCostAtPerf', minPerf: target });
    if (r.status === 'optimal') pts.push({ target, score: r.score, avgCost: r.avgCost, shares: r.shares, active: r.active });
  }
  return pts;
}

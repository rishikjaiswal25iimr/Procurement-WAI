// Sum-of-digits allocation, sourcing strategies, concentration and capacity stress test.
import { sum, hhi, EPS, safeDiv } from './math.js';

/**
 * Case-defined sum-of-the-digits allocation among QUALIFIED suppliers.
 * N qualified → digits N, N−1, …, 1 over N(N+1)/2.
 * Tie rule (documented): tied suppliers occupy consecutive positions and share the sum of those positions' digits equally.
 * Unqualified suppliers always receive 0. If none qualify, every share is 0 (no order placed with unqualified vendors).
 */
export function sumOfDigitsAllocation(scoredRows, tol = 1e-9) {
  const q = scoredRows.filter((r) => r.qualified).sort((a, b) => b.score - a.score);
  const N = q.length;
  const shares = Object.fromEntries(scoredRows.map((r) => [r.id, 0]));
  if (!N) return { shares, N: 0, totalDigits: 0, ties: [] };
  const totalDigits = (N * (N + 1)) / 2;
  const ties = [];
  let pos = 0;
  while (pos < N) {
    let end = pos;
    while (end + 1 < N && Math.abs(q[end + 1].score - q[pos].score) < tol) end++;
    const digits = [];
    for (let p = pos; p <= end; p++) digits.push(N - p);
    const each = sum(digits) / digits.length / totalDigits;
    for (let p = pos; p <= end; p++) shares[q[p].id] = each;
    if (end > pos) ties.push(q.slice(pos, end + 1).map((r) => r.name));
    pos = end + 1;
  }
  return { shares, N, totalDigits, ties };
}

/** Portfolio metrics of an allocation {id: fraction}. */
export function portfolioMetrics(shares, rows) {
  const ids = rows.map((r) => r.id);
  const s = ids.map((id) => shares[id] || 0);
  const total = sum(s);
  const norm = total > EPS ? s.map((x) => x / total) : s;
  const avgCost = total > EPS ? sum(rows.map((r, i) => norm[i] * r.unitCost)) : null;
  const score = total > EPS ? sum(rows.map((r, i) => norm[i] * r.score)) : null;
  const active = norm.filter((x) => x > 1e-6).length;
  return {
    total,
    avgCost,
    score,
    hhi: total > EPS ? hhi(norm) : null,
    maxShare: total > EPS ? Math.max(...norm) : null,
    active,
    shares: Object.fromEntries(ids.map((id, i) => [id, norm[i]])),
    includesUnqualified: rows.some((r, i) => norm[i] > 1e-6 && !r.qualified),
  };
}

/** Standard comparison set of sourcing strategies. */
export function buildStrategies(scored, { userAllocation = null, optimized = null } = {}) {
  const rows = scored.rows;
  const q = scored.qualified;
  const strategies = [];
  const incumbent = rows.find((r) => r.incumbent);
  const mk = (id, name, shares, note, kind = 'derived') => ({ id, name, note, kind, ...portfolioMetrics(shares, rows) });
  if (incumbent) strategies.push(mk('single-incumbent', `Single source – ${incumbent.name} (current)`, { [incumbent.id]: 1 }, 'Status quo: 100% dependence on the incumbent.'));
  q.filter((r) => !r.incumbent).forEach((r) => strategies.push(mk(`single-${r.id}`, `Single source – ${r.name}`, { [r.id]: 1 }, 'Qualified alternative as a sole source.')));
  rows.filter((r) => !r.qualified).forEach((r) => strategies.push(mk(`bench-${r.id}`, `${r.name} (unqualified cost benchmark)`, { [r.id]: 1 }, 'Below the qualification threshold — shown for cost comparison only.', 'benchmark')));
  if (q.length >= 2) {
    strategies.push(mk('dual', `Dual source 2:1 – ${q[0].name} / ${q[1].name}`, { [q[0].id]: 2 / 3, [q[1].id]: 1 / 3 }, 'Sum-of-digits applied to the top two qualified vendors.'));
  }
  if (q.length >= 3) {
    const eq = Object.fromEntries(q.slice(0, 3).map((r) => [r.id, 1 / 3]));
    strategies.push(mk('three-equal', 'Three suppliers – equal split', eq, 'Top three qualified vendors at 1/3 each.'));
  }
  const sod = sumOfDigitsAllocation(rows);
  if (sod.N) strategies.push(mk('sod', `Sum-of-digits – ${sod.N} qualified (case rule)`, sod.shares, 'Case-defined allocation rule.', 'case-rule'));
  if (userAllocation) {
    const tot = sum(Object.values(userAllocation).map(Number).filter((x) => x > 0));
    if (tot > EPS) strategies.push(mk('user', 'User-defined allocation', Object.fromEntries(Object.entries(userAllocation).map(([k, v]) => [k, Math.max(0, Number(v) || 0) / tot])), 'Entered by the user (normalised to 100%).', 'user'));
  }
  if (optimized && optimized.status === 'optimal') strategies.push(mk('optimized', 'Optimised allocation (LP)', optimized.shares, `Objective: ${optimized.objectiveLabel}.`, 'optimized'));
  return strategies;
}

/** Hypothetical capacity stress test. All capacities and demand are user assumptions. */
export function capacityStressTest({ baseDemand, growth, buffer, caps }, scored) {
  const forecast = baseDemand * (1 + growth / 100);
  const required = forecast * (1 + buffer / 100);
  const ordered = [...scored.rows].sort((a, b) => b.score - a.score);
  const preferred = scored.topQualified;
  const prefCap = preferred ? caps[preferred.id] || 0 : 0;
  const shortfall = Math.max(0, required - prefCap);
  // Greedy fill in rank order among qualified vendors (capacity-feasible allocation)
  let remaining = required;
  const fill = [];
  ordered.filter((r) => r.qualified).forEach((r) => {
    const cap = Math.max(0, caps[r.id] || 0);
    const take = Math.min(cap, remaining);
    remaining -= take;
    fill.push({ id: r.id, name: r.name, capacity: cap, allocated: take, utilisation: safeDiv(take, cap, 0), share: safeDiv(take, required, 0) });
  });
  const qualifiedCapacity = sum(ordered.filter((r) => r.qualified).map((r) => Math.max(0, caps[r.id] || 0)));
  const allCapacity = sum(ordered.map((r) => Math.max(0, caps[r.id] || 0)));
  const suppliersNeeded = fill.filter((f) => f.allocated > EPS).length;
  return {
    forecast,
    required,
    preferred: preferred ? preferred.name : null,
    preferredCapacity: prefCap,
    preferredCanSupplyAlone: preferred ? prefCap >= required - 1e-9 : false,
    shortfall,
    additionalNeeded: shortfall,
    fill,
    unmet: Math.max(0, remaining),
    qualifiedCapacity,
    allCapacity,
    multiSourcingNecessary: shortfall > EPS,
    suppliersNeeded,
    feasibleWithQualified: remaining <= 1e-6,
    feasibleIncludingUnqualified: allCapacity >= required - 1e-6,
  };
}

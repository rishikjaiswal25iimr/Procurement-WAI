// Strategic weighting scenarios — run the same WSM under alternative (proposed) weight sets.
import { buildModel, scoreModel } from './weightedScorecard.js';
import { sumOfDigitsAllocation } from './sourcingAllocation.js';

export function runScenario(state, scenario) {
  const weights = Object.fromEntries(state.criteria.map((c) => [c.id, scenario.weights[c.id] ?? 0]));
  const model = buildModel(state, weights);
  const scored = scoreModel(model);
  const sod = sumOfDigitsAllocation(scored.rows);
  return { scenario, model, scored, allocation: sod.shares, winner: scored.topQualified?.name ?? 'No qualified supplier', qualifiedCount: scored.qualified.length };
}

export function runScenarios(state, scenarios) {
  const results = scenarios.map((sc) => runScenario(state, sc));
  const winners = results.map((r) => r.winner);
  const counts = winners.reduce((m, w) => ({ ...m, [w]: (m[w] || 0) + 1 }), {});
  const modal = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  // Average rank & rank range per supplier
  const perSupplier = state.suppliers.map((s) => {
    const ranks = results.map((r) => r.scored.rows.find((x) => x.id === s.id).rank);
    const quals = results.filter((r) => r.scored.rows.find((x) => x.id === s.id).qualified).length;
    return { id: s.id, name: s.name, ranks, avgRank: ranks.reduce((a, b) => a + b, 0) / ranks.length, bestRank: Math.min(...ranks), worstRank: Math.max(...ranks), qualifiedIn: quals, winsIn: winners.filter((w) => w === s.name).length };
  });
  return {
    results,
    stability: { modalWinner: modal ? modal[0] : null, modalShare: modal ? modal[1] / results.length : 0, distinctWinners: Object.keys(counts).length, counts },
    perSupplier,
  };
}

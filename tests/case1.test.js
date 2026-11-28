import { describe, it, expect } from 'vitest';
import { defaultCase1State } from '../src/data/jilltronics/assumptions.js';
import { buildModel, scoreModel, rebalanceWeights, normalizeCriterion, weightsFromRelative, validateCase1 } from '../src/models/weightedScorecard.js';
import { oneWayAnalysis, proportionalWeights, twoWayGrid, scoresAtWeight } from '../src/models/sensitivityAnalysis.js';
import { sumOfDigitsAllocation, portfolioMetrics, buildStrategies, capacityStressTest } from '../src/models/sourcingAllocation.js';
import { computeTCO, breakEven } from '../src/models/totalCostOwnership.js';
import { optimizeAllocation, efficientFrontier } from '../src/models/optimization.js';
import { runMonteCarlo } from '../src/models/monteCarlo.js';
import { computeCase1 } from '../src/models/case1Engine.js';
import { runScenarios } from '../src/models/scenarioAnalysis.js';
import { CASE1_SCENARIOS } from '../src/data/jilltronics/assumptions.js';

const st = defaultCase1State();
const model = buildModel(st);
const sc = scoreModel(model);
const score = (id) => sc.rows.find((r) => r.id === id).score;
const idx = (id) => model.criteria.findIndex((c) => c.id === id);

describe('Weighted scorecard – original case', () => {
  it('weights 3:3:1:1:2 → 30/30/10/10/20 summing to 100%', () => {
    expect(weightsFromRelative({ d: 3, q: 3, t: 1, s: 1, p: 2 })).toEqual({ d: 30, q: 30, t: 10, s: 10, p: 20 });
    expect(model.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
  it('reproduces case scores', () => {
    expect(score('roberts')).toBeCloseTo(77, 10);
    expect(score('sg')).toBeCloseTo(76, 10);
    expect(score('williams')).toBeCloseTo(72.5, 10);
    expect(score('builtright')).toBeCloseTo(63, 10);
  });
  it('exactly three suppliers qualify; Roberts leads by 1 point', () => {
    expect(sc.qualified.map((r) => r.name)).toEqual(['Roberts', 'S&G', 'Williams']);
    expect(sc.margin).toBeCloseTo(1, 10);
    expect(validateCase1(st)).toEqual([]);
  });
  it('responds to input changes', () => {
    const s2 = defaultCase1State();
    s2.suppliers.find((s) => s.id === 'builtright').ratings.delivery = 90;
    const r = scoreModel(buildModel(s2));
    expect(r.rows.find((x) => x.id === 'builtright').score).toBeCloseTo(75, 10);
    expect(r.qualified.length).toBe(4);
  });
  it('rebalances weights proportionally and keeps 100%', () => {
    const w = { a: 30, b: 30, c: 10, d: 10, e: 20 };
    const r = rebalanceWeights(w, 'a', 50);
    expect(Object.values(r).reduce((x, y) => x + y, 0)).toBeCloseTo(100, 10);
    expect(r.b).toBeCloseTo(30 * 50 / 70, 10);
    const locked = rebalanceWeights(w, 'a', 50, { b: true });
    expect(locked.b).toBe(30);
    expect(Object.values(locked).reduce((x, y) => x + y, 0)).toBeCloseTo(100, 10);
    const allZero = rebalanceWeights({ a: 100, b: 0, c: 0 }, 'a', 40);
    expect(allZero.b).toBeCloseTo(30, 10);
  });
  it('normalises custom criteria (lower is better)', () => {
    expect(normalizeCriterion([10, 20, 30], { type: 'raw', direction: 'lower' })).toEqual([100, 50, 0]);
    expect(normalizeCriterion([5, 5], { type: 'raw', direction: 'higher' })).toEqual([100, 100]);
  });
});

describe('Sensitivity – exact thresholds', () => {
  it('proportional weights sum to 1 and handle single non-zero criterion', () => {
    expect(proportionalWeights(model.weights, 0, 0.55).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const w = proportionalWeights([1, 0, 0], 0, 0.4);
    expect(w).toEqual([0.4, 0.3, 0.3]);
  });
  const pair = (res, a, b) => res.pairwise.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  it('Delivery: Roberts = S&G at 12.50%', () => {
    const r = oneWayAnalysis(model, idx('delivery'));
    expect(pair(r, 'Roberts', 'S&G').weight * 100).toBeCloseTo(12.5, 8);
    expect(r.qualifiedLeaderChanges[0].weight * 100).toBeCloseTo(12.5, 8);
    expect(r.qualifiedLeaderChanges[0].from).toBe('S&G');
  });
  it('Quality: Roberts = S&G at 12.50%', () => {
    const r = oneWayAnalysis(model, idx('quality'));
    expect(pair(r, 'Roberts', 'S&G').weight * 100).toBeCloseTo(12.5, 8);
  });
  it('Price: Builtright qualifies at 66.67% and overtakes Roberts at 78.95%', () => {
    const r = oneWayAnalysis(model, idx('price'));
    const t = r.thresholdCrossings.find((x) => x.name === 'Builtright');
    expect(t.weight * 100).toBeCloseTo(66.6667, 3);
    expect(t.qualifiesAbove).toBe(true);
    expect(pair(r, 'Roberts', 'Builtright').weight * 100).toBeCloseTo(78.9474, 3);
    expect(r.qualifiedLeaderChanges.some((c) => c.to === 'Builtright' && Math.abs(c.weight * 100 - 78.9474) < 1e-3)).toBe(true);
  });
  it('Additional thresholds: Support 14.29%, Terms 18.18%', () => {
    expect(oneWayAnalysis(model, idx('support')).qualifiedLeaderChanges[0].weight * 100).toBeCloseTo(14.2857, 3);
    expect(oneWayAnalysis(model, idx('terms')).qualifiedLeaderChanges[0].weight * 100).toBeCloseTo(18.1818, 3);
  });
  it('scores at the crossover are equal', () => {
    const s = scoresAtWeight(model, idx('delivery'), 0.125);
    expect(s.find((x) => x.id === 'roberts').score).toBeCloseTo(s.find((x) => x.id === 'sg').score, 10);
  });
  it('thresholds change with inputs (not hardcoded)', () => {
    const s2 = defaultCase1State();
    s2.suppliers.find((s) => s.id === 'sg').ratings.delivery = 90;
    const r = oneWayAnalysis(buildModel(s2), 0);
    expect(r.qualifiedLeaderChanges.every((c) => Math.abs(c.weight - 0.125) > 1e-3)).toBe(true);
  });
  it('two-way grid marks infeasible cells and winners', () => {
    const g = twoWayGrid(model, idx('delivery'), idx('quality'), 10);
    expect(g.find((c) => c.pa === 80 && c.pb === 30).feasible).toBe(false);
    expect(g.find((c) => c.pa === 30 && c.pb === 30).winner).toBe('roberts');
  });
});

describe('Allocation & cost', () => {
  const sod = sumOfDigitsAllocation(sc.rows);
  const m = portfolioMetrics(sod.shares, sc.rows);
  it('sum-of-digits 50/33.33/16.67/0', () => {
    expect(sod.shares.roberts).toBeCloseTo(0.5, 12);
    expect(sod.shares.sg).toBeCloseTo(1 / 3, 12);
    expect(sod.shares.williams).toBeCloseTo(1 / 6, 12);
    expect(sod.shares.builtright).toBe(0);
  });
  it('portfolio cost 10.6667 and score 75.9167', () => {
    expect(m.avgCost).toBeCloseTo(10.6667, 4);
    expect(m.score).toBeCloseTo(75.9167, 4);
    expect((m.avgCost - 10) / 10).toBeCloseTo(0.066667, 5);
  });
  it('dual source 2:1 → $10.3333, score 76.6667', () => {
    const d = buildStrategies(sc).find((s) => s.id === 'dual');
    expect(d.avgCost).toBeCloseTo(10.3333, 4);
    expect(d.score).toBeCloseTo(76.6667, 4);
  });
  it('ties share digits equally; no qualified → no allocation', () => {
    const rows = [{ id: 'a', score: 80, qualified: true }, { id: 'b', score: 80, qualified: true }, { id: 'c', score: 75, qualified: true }];
    const t = sumOfDigitsAllocation(rows);
    expect(t.shares.a).toBeCloseTo(2.5 / 6, 12);
    expect(t.shares.b).toBeCloseTo(2.5 / 6, 12);
    const none = sumOfDigitsAllocation([{ id: 'a', score: 50, qualified: false }]);
    expect(none.shares.a).toBe(0);
    expect(none.N).toBe(0);
  });
  it('break-even ≈ $0.6667/unit purchase premium', () => {
    const be = breakEven(sod.shares, { roberts: 1 }, st.suppliers, st.cost);
    expect(be.incrementalPurchasePerUnit).toBeCloseTo(0.6667, 4);
  });
  it('TCO purchase mode equals price × volume', () => {
    const t = computeTCO({ roberts: 1 }, st.suppliers, st.cost);
    expect(t.total).toBeCloseTo(10 * st.cost.volume, 6);
  });
  it('capacity stress test detects shortfall', () => {
    const c = capacityStressTest(st.capacity, sc);
    expect(c.required).toBeCloseTo(132000, 6);
    expect(c.shortfall).toBeCloseTo(42000, 6);
    expect(c.multiSourcingNecessary).toBe(true);
  });
});

describe('Optimisation', () => {
  const base = { ...st.optimization, demand: 132000, caps: st.capacity.caps, deliveryScores: model.matrix.map((r) => r[0]), qualityScores: model.matrix.map((r) => r[1]), cost: st.cost };
  it('unconstrained min-cost over qualified suppliers → 100% Roberts at $10', () => {
    const r = optimizeAllocation(sc.rows, { ...base, useCapacity: false, maxShareOn: false, minPerf: 0 });
    expect(r.status).toBe('optimal');
    expect(r.shares.roberts).toBeCloseTo(1, 6);
    expect(r.avgCost).toBeCloseTo(10, 6);
  });
  it('with capacity & concentration limits, allocation is feasible, sums to 1 and never uses unqualified Builtright', () => {
    const r = optimizeAllocation(sc.rows, base);
    expect(r.status).toBe('optimal');
    expect(Object.values(r.shares).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(r.shares.builtright).toBe(0);
    expect(r.shares.roberts).toBeLessThanOrEqual(0.6 + 1e-6);
    expect(r.avgCost).toBeLessThan(10.6667);
  });
  it('min active suppliers = 3 is respected', () => {
    const r = optimizeAllocation(sc.rows, { ...base, useCapacity: false, maxShareOn: false, minActive: 3 });
    expect(r.active).toBe(3);
  });
  it('maximise score → Roberts (77) without limits', () => {
    const r = optimizeAllocation(sc.rows, { ...base, objective: 'maxScore', useCapacity: false, maxShareOn: false, minPerf: 0 });
    expect(r.score).toBeCloseTo(77, 6);
  });
  it('infeasible model is reported with diagnosis, not relaxed', () => {
    const r = optimizeAllocation(sc.rows, { ...base, minPerf: 80 });
    expect(r.status).toBe('infeasible');
    expect(r.diagnosis.fixes.map((f) => f.key)).toContain('minPerf');
  });
  it('capacity infeasibility is diagnosed', () => {
    const r = optimizeAllocation(sc.rows, { ...base, caps: { roberts: 10000, williams: 10000, sg: 10000, builtright: 10000 }, minPerf: 0 });
    expect(r.status).toBe('infeasible');
    expect(r.diagnosis.reasons.join(' ')).toMatch(/cover at most/);
  });
  it('efficient frontier is non-decreasing in cost', () => {
    const f = efficientFrontier(sc.rows, { ...base, useCapacity: false, maxShareOn: false }, 8);
    for (let i = 1; i < f.length; i++) expect(f[i].avgCost).toBeGreaterThanOrEqual(f[i - 1].avgCost - 1e-9);
  });
});

describe('Monte Carlo', () => {
  it('reproducible with seed; weights valid; frequencies sum to 1', () => {
    const a = runMonteCarlo(model, { n: 2000, seed: 11, kappa: 50 });
    const b = runMonteCarlo(model, { n: 2000, seed: 11, kappa: 50 });
    expect(a.perSupplier[0].firstFreq).toBe(b.perSupplier[0].firstFreq);
    expect(a.perSupplier.reduce((s, p) => s + p.firstFreq, 0)).toBeCloseTo(1, 10);
    expect(a.winner).toBe('Roberts');
    a.perSupplier.forEach((p) => { expect(p.min).toBeGreaterThanOrEqual(0); expect(p.max).toBeLessThanOrEqual(100); });
  });
  it('rating noise stays bounded 0–100', () => {
    const a = runMonteCarlo(model, { n: 500, seed: 3, kappa: 5, ratingSd: 40 });
    a.perSupplier.forEach((p) => { expect(p.min).toBeGreaterThanOrEqual(0); expect(p.max).toBeLessThanOrEqual(100); });
  });
});

describe('Engine & scenarios', () => {
  it('computeCase1 runs and recommends Roberts primary, S&G secondary', () => {
    const R = computeCase1(st);
    expect(R.recommendation.primary).toBe('Roberts');
    expect(R.recommendation.secondary).toBe('S&G');
    expect(R.insights.scorecard.length).toBeGreaterThan(2);
  });
  it('original configuration ignores user edits', () => {
    const s2 = defaultCase1State();
    s2.suppliers[0].ratings.delivery = 10;
    s2.configuration = 'original';
    expect(computeCase1(s2).scored.leader.name).toBe('Roberts');
  });
  it('scenario set evaluates all five proposed weightings', () => {
    const r = runScenarios(st, CASE1_SCENARIOS);
    expect(r.results.length).toBe(5);
    expect(r.results[0].winner).toBe('Roberts');
  });
});

describe('Robustness summary direction', async () => {
  const { robustnessSummary } = await import('../src/models/sensitivityAnalysis.js');
  it('names the vendor that leads BELOW the delivery threshold (S&G)', () => {
    const r = robustnessSummary(model, [idx('delivery'), idx('support')]);
    expect(r[0].decreaseLeader).toBe('S&G');
    expect(r[0].decreaseTo * 100).toBeCloseTo(12.5, 6);
    expect(r[1].increaseLeader).toBe('S&G');
  });
});

describe('State schema', async () => {
  const { validateAppState } = await import('../src/state/schema.js');
  it('recovers from corrupted state and keeps valid parts', () => {
    expect(validateAppState('garbage').recovered).toBe(true);
    const r = validateAppState({ schemaVersion: 1, case1: { threshold: 65, criteria: 'bad' }, case2: null });
    expect(r.state.case1.threshold).toBe(65);
    expect(Array.isArray(r.state.case1.criteria)).toBe(true);
    expect(r.state.case2.suppliers.length).toBeGreaterThan(0);
  });
});

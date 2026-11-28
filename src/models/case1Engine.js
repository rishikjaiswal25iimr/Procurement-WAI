// Case 1 orchestration: resolves the active input configuration, runs every model once, and generates
// deterministic (rule-based) managerial insights. NOT generative AI at runtime.
import { buildModel, scoreModel, rankChanges, normalizeWeights } from './weightedScorecard.js';
import { oneWayAnalysis, robustnessSummary } from './sensitivityAnalysis.js';
import { sumOfDigitsAllocation, portfolioMetrics, buildStrategies, capacityStressTest } from './sourcingAllocation.js';
import { computeTCO, breakEven } from './totalCostOwnership.js';
import { optimizeAllocation, efficientFrontier } from './optimization.js';
import { runScenarios } from './scenarioAnalysis.js';
import { CASE1_SCENARIOS, defaultCase1State } from '../data/jilltronics/assumptions.js';

const pct = (x, dp = 1) => (x == null || Number.isNaN(x) ? 'n/a' : `${(x * 100).toFixed(dp)}%`);
const money = (x, dp = 2) => (x == null || Number.isNaN(x) ? 'n/a' : `$${Number(x).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}`);

/** The original case configuration (immutable baseline). */
export function originalState() {
  return defaultCase1State();
}

/** Resolve 'active' | 'original' | 'scenario:<id>' into an evaluable state. */
export function resolveConfiguration(state) {
  const cfg = state.configuration || 'active';
  if (cfg === 'original') return { state: originalState(), label: 'Original case data' };
  if (cfg.startsWith('scenario:')) {
    const id = cfg.slice(9);
    const sc = [...CASE1_SCENARIOS, ...(state.savedScenarios || [])].find((s) => s.id === id);
    if (sc) {
      return { state: { ...state, criteria: state.criteria.map((c) => ({ ...c, weight: sc.weights[c.id] ?? 0 })) }, label: `Scenario: ${sc.name} (active ratings)` };
    }
  }
  return { state, label: 'Active (user-modified) inputs' };
}

export function computeCase1(rawState, opts = {}) {
  const { state, label } = resolveConfiguration(rawState);
  const model = buildModel(state);
  const scored = scoreModel(model);
  const baseState = originalState();
  const baseModel = buildModel(baseState);
  const baseScored = scoreModel(baseModel);
  const changes = rankChanges(baseScored, scored);
  const sod = sumOfDigitsAllocation(scored.rows);
  const sodMetrics = portfolioMetrics(sod.shares, scored.rows);
  const capacity = capacityStressTest(state.capacity, scored);

  const idx = (id) => model.criteria.findIndex((c) => c.id === id);
  const order = model.criteria.map((c, i) => ({ i, w: model.weights[i] })).sort((a, b) => b.w - a.w);
  const top3 = order.slice(0, 3).map((o) => o.i);
  const sensitivity = Object.fromEntries(model.criteria.map((c, i) => [c.id, oneWayAnalysis(model, i)]));
  const robustness = robustnessSummary(model, model.criteria.map((_, i) => i));

  const optParams = {
    ...state.optimization,
    demand: capacity.required,
    caps: state.capacity.caps,
    deliveryScores: model.matrix.map((r) => r[idx('delivery')] ?? 0),
    qualityScores: model.matrix.map((r) => r[idx('quality')] ?? 0),
    cost: state.cost,
  };
  const optimized = optimizeAllocation(scored.rows, optParams);
  const frontier = opts.skipFrontier ? [] : efficientFrontier(scored.rows, optParams, state.optimization.frontierSteps || 16);
  const frontierRef = opts.skipFrontier ? [] : efficientFrontier(scored.rows, { ...optParams, qualifiedOnly: false, useCapacity: false, maxShareOn: false, minActive: 1, minDelivery: 0, minQuality: 0, moq: {} }, state.optimization.frontierSteps || 16);
  const strategies = buildStrategies(scored, { userAllocation: state.cost.userAllocation, optimized });
  const supplierList = state.suppliers.map((s) => ({ ...s }));
  const incumbent = supplierList.find((s) => s.incumbent) || supplierList[0];
  const baselineShares = { [incumbent.id]: 1 };
  const strategyCosts = strategies.map((s) => ({
    ...s,
    tco: computeTCO(s.shares, supplierList, state.cost),
    tcoFull: computeTCO(s.shares, supplierList, { ...state.cost, mode: 'tco' }),
    breakEven: breakEven(s.shares, baselineShares, supplierList, state.cost),
  }));
  const scenarios = runScenarios(state, [...CASE1_SCENARIOS, ...(state.savedScenarios || [])]);

  const results = { label, state, model, scored, baseScored, changes, sod, sodMetrics, capacity, sensitivity, top3, robustness, optimized, optParams, frontier, frontierRef, strategies: strategyCosts, scenarios, incumbent, normalizedWeights: normalizeWeights(Object.fromEntries(state.criteria.map((c) => [c.id, c.weight]))) };
  results.insights = case1Insights(results);
  results.recommendation = case1Recommendation(results);
  return results;
}

export function case1Insights(R) {
  const { scored, sod, sodMetrics, capacity, sensitivity, model } = R;
  const out = { scorecard: [], sensitivity: [], cost: [], optimization: [], scenarios: [], overview: [] };
  const L = scored.leader;
  const Q = scored.topQualified;
  if (L) {
    const contrib = model.criteria.map((c, j) => ({ c: c.name, v: L.contributions[j] })).sort((a, b) => b.v - a.v);
    out.scorecard.push(`${L.name} ranks first with a weighted score of ${L.score.toFixed(2)}; its largest contributions come from ${contrib[0].c} (${contrib[0].v.toFixed(1)} pts) and ${contrib[1].c} (${contrib[1].v.toFixed(1)} pts).`);
    if (scored.runnerUp) {
      const m = scored.margin;
      out.scorecard.push(`The gap between ${L.name} and ${scored.runnerUp.name} is ${m.toFixed(2)} point${Math.abs(m - 1) < 1e-9 ? '' : 's'}${m < 2 ? ' — a narrow margin, so the decision must be tested through sensitivity analysis' : ''}.`);
    }
    const weakest = model.criteria.map((c, j) => ({ c: c.name, r: model.matrix[scored.rows.indexOf(L)][j] })).sort((a, b) => a.r - b.r)[0];
    out.scorecard.push(`${L.name}'s weakest criterion is ${weakest.c} (rating ${weakest.r.toFixed(0)}), which should be addressed in contract terms or supplier development.`);
  }
  out.scorecard.push(`${scored.qualified.length} of ${scored.rows.length} suppliers meet the ${model.threshold} qualification threshold${scored.rows.filter((r) => !r.qualified).length ? `; ${scored.rows.filter((r) => !r.qualified).map((r) => `${r.name} (${r.score.toFixed(1)})`).join(', ')} ${scored.rows.filter((r) => !r.qualified).length > 1 ? 'do' : 'does'} not qualify` : ''}.`);
  const cheapest = [...scored.rows].sort((a, b) => a.unitCost - b.unitCost)[0];
  if (cheapest && !cheapest.qualified) out.scorecard.push(`${cheapest.name} has the lowest unit cost (${money(cheapest.unitCost)}) but fails qualification — the lowest price does not buy the best overall value under the case weights.`);

  R.top3.forEach((k) => {
    const s = sensitivity[model.criteria[k].id];
    const ch = s.qualifiedLeaderChanges;
    if (!ch.length) out.sensitivity.push(`${s.criterion.name}: no change in the top qualified supplier over 0–100% weight — robust to this criterion.`);
    else ch.forEach((c) => { const below = c.weight < s.originalWeight; out.sensitivity.push(`${s.criterion.name}: if its weight ${below ? 'falls below' : 'rises above'} ${(c.weight * 100).toFixed(2)}% (currently ${(s.originalWeight * 100).toFixed(1)}%, i.e. a ${Math.abs((c.weight - s.originalWeight) * 100).toFixed(2)}-point ${below ? 'decrease' : 'increase'}), the top qualified supplier becomes ${below ? c.from : c.to}.`); });
    s.thresholdCrossings.filter((t) => t.weight > 0.001 && t.weight < 0.999).forEach((t) => out.sensitivity.push(`${s.criterion.name}: ${t.name} ${t.qualifiesAbove ? 'becomes qualified' : 'stays qualified only'} ${t.qualifiesAbove ? 'above' : 'below'} ${(t.weight * 100).toFixed(2)}% weight.`));
  });
  const minRob = [...R.robustness].filter((r) => Number.isFinite(r.minAbsChange)).sort((a, b) => a.minAbsChange - b.minAbsChange)[0];
  if (minRob) out.sensitivity.unshift(`The decision is most sensitive to ${minRob.criterion}: a ${(minRob.minAbsChange * 100).toFixed(2)}-point weight change alters the recommended supplier.`);

  const sodCost = sodMetrics.avgCost;
  const inc = R.incumbent;
  if (sod.N && sodCost != null) {
    const prem = sodCost - inc.unitCost;
    out.cost.push(`The case sum-of-digits allocation across ${sod.N} qualified suppliers averages ${money(sodCost, 4)} per sensor versus ${money(inc.unitCost)} from ${inc.name} alone — a ${prem >= 0 ? 'premium' : 'saving'} of ${money(Math.abs(prem), 4)} (${pct(Math.abs(prem) / inc.unitCost, 2)}).`);
    out.cost.push(`Portfolio performance is ${sodMetrics.score.toFixed(2)} and the concentration index (HHI) falls from 1.00 (single source) to ${sodMetrics.hhi.toFixed(3)}; HHI measures dependence, not failure probability.`);
    out.cost.push(`Diversification is justified only if avoided disruption and other benefits exceed about ${money(Math.max(0, prem), 4)} per sensor before supplier-management costs.`);
  } else out.cost.push('No supplier qualifies, so the case allocation rule places no orders.');
  if (capacity.multiSourcingNecessary) out.cost.push(`Under the hypothetical capacity inputs, ${capacity.preferred} can cover only ${capacity.preferredCapacity.toLocaleString()} of ${Math.round(capacity.required).toLocaleString()} required units — multi-sourcing is necessary, not optional.`);

  const O = R.optimized;
  if (O.status === 'optimal') {
    out.optimization.push(`${O.objectiveLabel}: optimal allocation ${Object.entries(O.shares).filter(([, v]) => v > 1e-6).map(([id, v]) => `${scored.rows.find((r) => r.id === id).name} ${pct(v)}`).join(', ')} at ${money(O.avgCost, 4)} per unit and portfolio score ${O.score.toFixed(2)}.`);
    if (sodCost != null) out.optimization.push(`Compared with the case sum-of-digits rule (${money(sodCost, 4)}), the optimised mix ${O.avgCost < sodCost ? 'saves' : 'costs'} ${money(Math.abs(O.avgCost - sodCost), 4)} per unit (${money(Math.abs(O.avgCost - sodCost) * O.demand, 0)} per year on ${Math.round(O.demand).toLocaleString()} units).`);
    if (R.frontier.length > 1 && Math.max(...R.frontier.map((p) => p.avgCost)) - Math.min(...R.frontier.map((p) => p.avgCost)) < 1e-6) out.optimization.push('Among qualified vendors the cost–performance frontier is flat: the highest-scoring qualified vendor is also the cheapest, so diversification is driven by capacity and continuity, not by a cost–quality trade-off. A real trade-off appears only when the unqualified, cheaper vendor is admitted (reference frontier).');
    if (O.binding.length) out.optimization.push(`Binding constraints: ${O.binding.join('; ')}. Relaxing these would change the solution.`);
  } else out.optimization.push(`The optimisation is infeasible: ${(O.diagnosis?.reasons || []).join(' ') || 'conflicting constraints'}`);

  const st = R.scenarios.stability;
  out.scenarios.push(`${st.modalWinner} is the top qualified supplier in ${Math.round(st.modalShare * R.scenarios.results.length)} of ${R.scenarios.results.length} weighting scenarios (${st.distinctWinners} distinct winner${st.distinctWinners > 1 ? 's' : ''}).`);
  R.scenarios.results.filter((r) => r.winner !== st.modalWinner).forEach((r) => out.scenarios.push(`Under "${r.scenario.name}" the winner switches to ${r.winner} — management should reconsider if that priority dominates.`));
  out.overview.push(`Current dependence: 100% of sensors from ${inc.name}; the case flags that it may not meet projected demand.`);
  out.overview.push('Exhibit 1 ratings are expert judgments on a 0–100 scale, not measured on-time or defect rates.');
  out.overview.push(`Q: ${Q ? Q.name : 'none'} is currently the highest-scoring qualified supplier.`.replace('Q: ', ''));
  return out;
}

export function case1Recommendation(R) {
  const { scored, sod, sodMetrics, capacity, optimized, model } = R;
  const Q = scored.qualified;
  const primary = Q[0] || null;
  const secondary = Q[1] || null;
  const tertiary = Q[2] || null;
  const builtright = scored.rows.filter((r) => !r.qualified);
  const robust = R.top3.every((k) => {
    const s = R.sensitivity[model.criteria[k].id];
    return s.qualifiedLeaderChanges.every((c) => Math.abs(c.weight - s.originalWeight) > 0.1);
  });
  const strategy = !primary
    ? 'No qualified supplier — revisit criteria/threshold or develop suppliers before awarding volume.'
    : capacity.multiSourcingNecessary || Q.length > 1
      ? (optimized.status === 'optimal' && capacity.multiSourcingNecessary ? 'Capacity-constrained multi-sourcing (optimised allocation within verified capacity)' : `Multi-sourcing: ${primary.name} as primary${secondary ? `, ${secondary.name} as secondary` : ''}${tertiary ? `, ${tertiary.name} as tertiary/back-up` : ''}`)
      : `Single source from ${primary.name} with capacity verification`;
  const allocation = optimized.status === 'optimal' && capacity.multiSourcingNecessary ? optimized.shares : sod.shares;
  const allocMetrics = portfolioMetrics(allocation, scored.rows);
  const V = R.state.cost.volume;
  const prem = allocMetrics.avgCost != null ? allocMetrics.avgCost - R.incumbent.unitCost : null;
  const pShare = primary ? (allocation[primary.id] || 0) : 0;
  const sShare = secondary ? (allocation[secondary.id] || 0) : 0;
  const actions = [];
  if (primary) actions.push({ action: `Award ${primary.name} the primary position (${(pShare * 100).toFixed(0)}% of volume)`, why: `Highest qualified score (${primary.score.toFixed(1)})${primary.unitCost <= Math.min(...Q.map((q) => q.unitCost)) ? ' and lowest price among qualified vendors' : ''}.`, benefit: 'Best overall performance per the agreed criteria.', tradeoff: capacity.preferredCanSupplyAlone ? 'Concentration risk if used alone.' : 'Cannot cover required supply alone (capacity assumption).', priority: 'High' });
  if (secondary) actions.push({ action: `Qualify ${secondary.name} as secondary source (${(sShare * 100).toFixed(0)}%)`, why: `Only ${(primary.score - secondary.score).toFixed(1)} pts behind; covers capacity gap and adds resilience.`, benefit: 'Supply continuity and a credible competitive alternative.', tradeoff: prem != null ? `Portfolio premium ${prem >= 0 ? '+' : ''}$${prem.toFixed(4)}/unit vs sole source.` : 'Higher unit cost.', priority: 'High' });
  actions.push({ action: 'Verify vendor capacity before awarding volume', why: capacity.multiSourcingNecessary ? `Assumed shortfall of ${Math.round(capacity.shortfall).toLocaleString()} units at the primary vendor.` : 'Capacity is the stated risk but no figures exist in the case.', benefit: 'Prevents awarding volume a vendor cannot deliver.', tradeoff: 'Delays onboarding by the time needed for audits.', priority: 'High' });
  actions.push({ action: 'Contract with SLAs, capacity reservation and a re-allocation clause', why: 'Converts judgment-based ratings into enforceable delivery and quality commitments.', benefit: 'Performance-linked volume shifts without renegotiation.', tradeoff: 'Requires KPI tracking and supplier-management effort.', priority: 'Medium' });
  if (tertiary) actions.push({ action: `Keep ${tertiary.name} as qualified back-up`, why: 'Third qualified vendor under the case rule.', benefit: 'Surge capacity in disruptions.', tradeoff: 'Highest unit cost among qualified vendors.', priority: 'Medium' });
  if (builtright.length) actions.push({ action: `Monitor ${builtright.map((b) => b.name).join(', ')} as cost benchmark`, why: 'Lowest price but below the qualification threshold.', benefit: 'Negotiation leverage; development candidate.', tradeoff: 'Weak delivery rating — not suitable for volume today.', priority: 'Low' });
  actions.push({ action: 'Re-score vendors quarterly with measured KPIs', why: 'Ratings are judgments and the lead is narrow.', benefit: 'Evidence-based allocation over time.', tradeoff: 'Data collection effort.', priority: 'Low' });
  return {
    actions,
    highestScoring: scored.leader?.name ?? null,
    primary: primary?.name ?? null,
    secondary: secondary?.name ?? null,
    tertiary: tertiary?.name ?? null,
    operationallyFeasible: capacity.preferredCanSupplyAlone ? primary?.name : `${primary?.name ?? '—'} only with additional suppliers (hypothetical capacity shortfall ${Math.round(capacity.shortfall).toLocaleString()} units)`,
    strategy,
    allocation,
    allocMetrics,
    annualCost: allocMetrics.avgCost != null ? allocMetrics.avgCost * V : null,
    premium: allocMetrics.avgCost != null ? allocMetrics.avgCost - R.incumbent.unitCost : null,
    robust,
    unqualified: builtright.map((b) => b.name),
    sodMetrics,
    dueDiligence: [
      'Verify production capacity, utilisation and ramp-up plans of every vendor receiving volume (case gives none).',
      'Obtain measured OTIF, defect PPM and return data to validate the 0–100 judgment ratings.',
      'Financial stability checks and business-continuity plans for S&G and Williams before onboarding.',
      'Trial orders with incoming inspection before scaling secondary suppliers.',
      'Clarify the rubric behind "Terms" and "Price" ratings to avoid double-counting unit cost.',
    ],
    contracting: [
      `Primary supplier frame agreement with capacity reservation and service-level agreement (SLA) on delivery and quality${primary ? ` for ${primary.name}` : ''}.`,
      `Secondary supplier agreement with surge-capacity option${secondary ? ` (${secondary.name})` : ''}; volume bands tied to performance.`,
      'Price-adjustment and most-favoured-customer clauses; penalties/bonuses linked to OTIF and defect KPIs.',
      'Exit and re-allocation clause: volume shifts under the sum-of-digits rule when quarterly scores change.',
    ],
    srm: [
      'Quarterly business reviews with scorecard updates (re-run the weighted model with measured data).',
      'Supplier development: improve Roberts\' Terms and Williams\' Support where they lag.',
      'Dedicated supplier manager to absorb the coordination cost the CEO flagged.',
      'Annual re-qualification against the 70-point threshold; Builtright monitored as a cost benchmark and development candidate.',
    ],
    tradeoffs: [
      { t: 'Cost vs quality', d: `${primary?.name ?? 'The leader'} combines strong quality with ${primary && primary.unitCost <= Math.min(...Q.map((q) => q.unitCost)) ? 'the lowest price among qualified vendors' : 'a moderate price'}; Builtright is cheaper but its weak delivery (50) disqualifies it.` },
      { t: 'Cost vs delivery', d: 'Adding S&G/Williams raises average unit cost but adds delivery capacity and continuity.' },
      { t: 'Cost vs support', d: 'S&G has the strongest support (90) at a $1 premium over Roberts — valuable for smart-home integration.' },
      { t: 'Diversification vs complexity', d: 'Each extra supplier adds management cost; the break-even analysis quantifies what avoided disruption must be worth.' },
      { t: 'Short-term savings vs continuity', d: 'Single-sourcing minimises purchase cost but leaves the capacity risk unhedged.' },
      { t: 'Capacity verification', d: 'Qualification is necessary but not sufficient — capacity evidence must precede volume awards.' },
      { t: 'Service levels', d: 'Contractual SLAs convert judgment-based ratings into enforceable commitments.' },
    ],
  };
}

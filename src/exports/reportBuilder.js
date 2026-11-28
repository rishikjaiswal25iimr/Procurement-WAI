// Builds the text outputs (CSV / JSON / Markdown) for every tab of both cases from the SAME model functions
// used by the UI. Used by the browser ZIP export and by scripts/export-*.js (Node) — no duplicate logic.
import { computeCase1 } from '../models/case1Engine.js';
import { computeCase2 } from '../models/case2Engine.js';
import { sensitivitySeries, twoWayGrid } from '../models/sensitivityAnalysis.js';
import { runMonteCarlo } from '../models/monteCarlo.js';
import { CASE1_SUPPLIERS, CASE1_FACTS, CASE1_MISSING_INFO, CASE1_SOURCE } from '../data/jilltronics/caseData.js';
import { CASE1_SCENARIOS, CASE1_MISSING_CRITERIA } from '../data/jilltronics/assumptions.js';
import { CASE2_SOURCE, HISTORICAL_KPIS, CONTRIBUTIONS_2019, EHI_BENEFICIARIES, REGIONAL_SHARE, TIMELINE, CHALLENGES, STAKEHOLDERS, EXHIBIT3, FRAME_AGREEMENT } from '../data/icrc/caseData.js';
import { DIMENSIONS, SCREENING_QUESTIONS } from '../models/ethicalScreening.js';
import { KPIS } from '../models/kpiCalculations.js';
import { REPF_POLICY, RACI } from '../data/icrc/policy.js';
import { toCSV } from '../utils/format.js';
import { svgLineChart, svgBarChart } from './svgCharts.js';
import { SUPPLIER_COLORS } from '../data/jilltronics/assumptions.js';

export const APP_VERSION = '1.0.0';
const J = (o) => JSON.stringify(o, (k, v) => (typeof v === 'function' ? undefined : v), 2);
const md = (title, items) => `## ${title}\n\n${items.map((i) => `- ${i}`).join('\n')}\n`;

export function analysisMarkdown({ model, config, inputs, assumptions, methodology, results, insights, recommendations, limitations, sources }) {
  return [
    `# ${model}`, '', `*Input configuration:* ${config}`, `*Generated:* ${new Date().toISOString()} by ProcureIQ v${APP_VERSION}`, '',
    inputs ? md('Inputs', inputs) : '', assumptions ? md('Assumptions', assumptions) : '', methodology ? md('Methodology', methodology) : '',
    results ? md('Calculated results', results) : '', insights ? md('Managerial interpretation', insights) : '', recommendations ? md('Recommendations', recommendations) : '',
    limitations ? md('Limitations', limitations) : '', sources ? md('Source references', sources) : '',
  ].join('\n');
}

export function buildCase1Files(state, { mcResult = null } = {}) {
  const R = computeCase1(state);
  const p = 'case-1-jilltronics';
  const f = {};
  const crit = R.model.criteria;
  // 01 overview
  f[`${p}/01-case-overview/preference-matrix-original.csv`] = toCSV(CASE1_SUPPLIERS.map((s) => ({ supplier: s.name, ...s.ratings, unit_cost_usd: s.unitCost, source: 'Exhibit 1' })));
  f[`${p}/01-case-overview/evidence-classification.csv`] = toCSV(CASE1_FACTS.map((x) => ({ category: x.category, fact: x.fact, type: x.type, source: x.source })));
  f[`${p}/01-case-overview/missing-information.csv`] = toCSV(CASE1_MISSING_INFO.map((x) => ({ ...x })));
  // 02 scorecard
  const scoreRows = R.scored.sorted.map((r) => ({ rank: r.rank, supplier: r.name, score: r.score, qualified: r.qualified ? 'Qualified' : 'Not qualified', unit_cost: r.unitCost, rank_change_vs_case: R.changes[r.id], ...Object.fromEntries(crit.map((c, j) => [`contrib_${c.id}`, r.contributions[j]])) }));
  f[`${p}/02-vendor-scorecard/weighted-scores.csv`] = toCSV(scoreRows);
  f[`${p}/02-vendor-scorecard/weights.csv`] = toCSV(crit.map((c, j) => ({ criterion: c.name, weight_pct: R.model.weights[j] * 100, case_criterion: c.isCase ? 'yes' : 'custom' })));
  f[`${p}/02-vendor-scorecard/scorecard-analysis.md`] = analysisMarkdown({
    model: 'Weighted Sum Model vendor scorecard', config: R.label,
    inputs: crit.map((c, j) => `${c.name}: ${(R.model.weights[j] * 100).toFixed(2)}%`).concat([`Qualification threshold: ${R.model.threshold}`]),
    methodology: ['S(i) = Σ_j w_j × r_ij with weights summing to 100%', 'Exhibit 1 ratings are already on a common 0–100 scale (no re-normalisation)', 'Unit cost analysed separately to avoid double counting with the Price rating'],
    results: R.scored.sorted.map((r) => `${r.rank}. ${r.name}: ${r.score.toFixed(4)} (${r.qualified ? 'qualified' : 'not qualified'})`),
    insights: R.insights.scorecard, limitations: ['Ratings are judgments by technical staff, not measured KPIs', 'Weights reflect one manager\'s stated preferences'], sources: [`${CASE1_SOURCE}, p. 2 and Exhibit 1`],
  });
  f[`${p}/02-vendor-scorecard/scores-chart.svg`] = svgBarChart({ title: `Weighted vendor scores (${R.label})`, data: R.scored.sorted.map((r) => ({ label: r.name, value: r.score, color: SUPPLIER_COLORS[r.id] })), threshold: R.model.threshold, yLabel: 'Weighted score (0–100)' });
  // 03 refinement
  f[`${p}/03-model-refinement/scenario-results.csv`] = toCSV(R.scenarios.results.map((s) => ({ scenario: s.scenario.name, kind: s.scenario.kind === 'case' ? 'Case' : 'Proposed', ...Object.fromEntries(crit.map((c) => [`w_${c.id}`, s.scenario.weights[c.id] ?? 0])), winner: s.winner, qualified: s.qualifiedCount, ...Object.fromEntries(s.scored.rows.map((r) => [`score_${r.id}`, r.score])), ...Object.fromEntries(s.scored.rows.map((r) => [`rank_${r.id}`, r.rank])) })));
  f[`${p}/03-model-refinement/missing-criteria-carter-10c.csv`] = toCSV(CASE1_MISSING_CRITERIA.map((m) => ({ criterion: m.name, carter_10c: m.tenC, why: m.why, case_evidence: m.evidence, info_required: m.info, impact: m.impact, due_diligence: m.action })));
  f[`${p}/03-model-refinement/capacity-stress-test.json`] = J({ hypothetical: true, inputs: state.capacity, result: R.capacity });
  f[`${p}/03-model-refinement/ai-refinement-record.md`] = aiRefinementRecord(R);
  // 04 sensitivity
  const sens = {};
  crit.forEach((c, k) => {
    const s = R.sensitivity[c.id];
    sens[c.id] = { criterion: c.name, originalWeight: s.originalWeight, pairwise: s.pairwise, thresholdCrossings: s.thresholdCrossings, leaderIntervals: s.leaderIntervals, qualifiedLeaderIntervals: s.qualifiedLeaderIntervals };
    const series = sensitivitySeries(R.model, k, 1);
    f[`${p}/04-sensitivity-analysis/${c.id}-sensitivity-series.csv`] = toCSV(series.map((row) => ({ weight_pct: row.weight, ...Object.fromEntries(R.model.suppliers.map((sp) => [sp.name, row[sp.id]])) })));
    if (R.top3.includes(k)) {
      f[`${p}/04-sensitivity-analysis/${c.id}-sensitivity-chart.svg`] = svgLineChart({
        title: `${c.name} weight vs supplier scores (${R.label})`, xLabel: `${c.name} weight (%)`, yLabel: 'Weighted score',
        series: R.model.suppliers.map((sp) => ({ name: sp.name, color: SUPPLIER_COLORS[sp.id] || '#64748b', points: series.map((row) => [row.weight, row[sp.id]]) })),
        threshold: R.model.threshold, markers: [{ x: s.originalWeight * 100, label: 'Case weight' }, ...s.qualifiedLeaderChanges.map((ch) => ({ x: ch.weight * 100, label: `${(ch.weight * 100).toFixed(2)}%` }))],
      });
    }
  });
  f[`${p}/04-sensitivity-analysis/thresholds-all-criteria.json`] = J(sens);
  f[`${p}/04-sensitivity-analysis/thresholds-summary.csv`] = toCSV(crit.flatMap((c) => {
    const s = R.sensitivity[c.id];
    return [
      ...s.pairwise.map((x) => ({ criterion: c.name, type: 'Pairwise rank reversal', subject: `${x.a} vs ${x.b}`, weight_pct: x.weight != null ? x.weight * 100 : '', detail: x.identical ? x.note : `${x.aboveLeader} ahead above, ${x.belowLeader} ahead below` })),
      ...s.thresholdCrossings.map((x) => ({ criterion: c.name, type: 'Qualification threshold', subject: x.name, weight_pct: x.weight * 100, detail: x.direction })),
      ...s.qualifiedLeaderChanges.map((x) => ({ criterion: c.name, type: 'Top qualified supplier change', subject: `${x.from} → ${x.to}`, weight_pct: x.weight * 100, detail: '' })),
    ];
  }));
  f[`${p}/04-sensitivity-analysis/robustness.csv`] = toCSV(R.robustness.map((r) => ({ criterion: r.criterion, original_weight_pct: r.originalWeight * 100, current_top_qualified: r.leader, decision_changes_below_pct: r.decreaseTo != null ? r.decreaseTo * 100 : 'none', new_leader_below: r.decreaseLeader || '', decision_changes_above_pct: r.increaseTo != null ? r.increaseTo * 100 : 'none', new_leader_above: r.increaseLeader || '', min_change_points: Number.isFinite(r.minAbsChange) ? r.minAbsChange * 100 : 'none' })));
  const ia = crit.findIndex((c) => c.id === state.sensitivity.twoWayA);
  const ib = crit.findIndex((c) => c.id === state.sensitivity.twoWayB);
  if (ia >= 0 && ib >= 0 && ia !== ib) f[`${p}/04-sensitivity-analysis/two-way-${crit[ia].id}-${crit[ib].id}.csv`] = toCSV(twoWayGrid(R.model, ia, ib, 5).map((c) => ({ [`${crit[ia].name}_pct`]: c.pa, [`${crit[ib].name}_pct`]: c.pb, feasible: c.feasible, top_qualified: c.feasible ? (R.model.suppliers.find((s) => s.id === c.winner)?.name || 'None') : 'infeasible', tie: c.tie || false })));
  f[`${p}/04-sensitivity-analysis/sensitivity-insights.md`] = analysisMarkdown({ model: 'Exact one-way & two-way weight sensitivity', config: R.label, methodology: ['New w_j = w_j × (100 − W1)/(100 − W0) for j ≠ k', 'S_i(w) linear in w → crossovers solved in closed form'], insights: R.insights.sensitivity, limitations: ['Proportional redistribution is one of several possible conventions'] });
  // 05 cost
  f[`${p}/05-cost-sourcing-strategy/strategy-comparison.csv`] = toCSV(R.strategies.map((s) => ({ strategy: s.name, kind: s.kind, avg_unit_cost: s.avgCost, portfolio_score: s.score, hhi: s.hhi, max_share: s.maxShare, active_suppliers: s.active, includes_unqualified: s.includesUnqualified, annual_purchase_cost: s.tco.purchase, annual_tco_assumption_based: s.tcoFull.total, tco_per_unit: s.tcoFull.perUnit, incremental_purchase_vs_incumbent: s.breakEven.incrementalPurchase, breakeven_avoided_cost_per_year: s.breakEven.breakEvenAvoidedPerYear, avoided_disruption: s.breakEven.avoidedDisruption, net_benefit: s.breakEven.netBenefit, ...Object.fromEntries(Object.entries(s.shares).map(([k, v]) => [`share_${k}`, v])) })));
  f[`${p}/05-cost-sourcing-strategy/sum-of-digits.json`] = J({ rule: 'Allocation(r) = (N − r + 1) / [N(N+1)/2]', ties: R.sod.ties, N: R.sod.N, shares: R.sod.shares, metrics: R.sodMetrics });
  f[`${p}/05-cost-sourcing-strategy/cost-assumptions.json`] = J({ note: 'Hypothetical cost assumptions — not case data. Time basis: one year.', ...state.cost });
  f[`${p}/05-cost-sourcing-strategy/cost-insights.md`] = analysisMarkdown({ model: 'Cost, TCO and multi-sourcing analysis', config: R.label, insights: R.insights.cost, limitations: ['Only unit prices are case data; all other cost elements are assumptions', 'HHI measures dependence, not failure probability'] });
  // 06 optimisation
  f[`${p}/06-allocation-optimization/optimization-result.json`] = J({ parameters: { ...state.optimization, demand: R.capacity.required, caps: state.capacity.caps }, result: R.optimized });
  if (R.optimized.status === 'optimal') f[`${p}/06-allocation-optimization/optimal-allocation.csv`] = toCSV(R.scored.rows.map((r) => ({ supplier: r.name, share: R.optimized.shares[r.id], units: R.optimized.units[r.id], capacity: state.capacity.caps[r.id], utilisation: R.optimized.utilisation[r.id], sum_of_digits_share: R.sod.shares[r.id] })));
  if (R.optimized.constraints) f[`${p}/06-allocation-optimization/constraints.csv`] = toCSV(R.optimized.constraints);
  f[`${p}/06-allocation-optimization/efficient-frontier.csv`] = toCSV(R.frontier.map((pt) => ({ required_score: pt.target, achieved_score: pt.score, min_avg_cost: pt.avgCost, active: pt.active, ...Object.fromEntries(Object.entries(pt.shares).map(([k, v]) => [`share_${k}`, v])) })));
  // 07 Monte Carlo
  const mc = mcResult || runMonteCarlo(R.model, state.monteCarlo);
  f[`${p}/07-monte-carlo-simulation/summary.csv`] = toCSV(mc.perSupplier.map((s) => ({ supplier: s.name, rank1_freq: s.firstFreq, top_qualified_freq: s.firstQualifiedFreq, qualified_freq: s.qualifiedFreq, mean: s.mean, sd: s.sd, p5: s.p5, p25: s.p25, median: s.p50, p75: s.p75, p95: s.p95, ...Object.fromEntries(s.rankFreq.map((v, i) => [`rank${i + 1}_freq`, v])) })));
  f[`${p}/07-monte-carlo-simulation/settings.json`] = J({ n: mc.n, seed: mc.seed, kappa: mc.kappa, ratingSd: mc.ratingSd, method: 'Weights ~ Dirichlet(κ·w0); ratings ~ clamp(r + N(0,sd), 0, 100)', noQualifiedFreq: mc.noQualifiedFreq, winner: mc.winner, winnerFreq: mc.winnerFreq, stability: mc.stability, capacity: mc.capacity });
  f[`${p}/07-monte-carlo-simulation/histogram.csv`] = toCSV(mc.histogram.map((h) => ({ bin_from: h.from, bin_to: h.to, ...Object.fromEntries(R.model.suppliers.map((s) => [s.name, h[s.id]])) })));
  // 08 recommendations
  const rec = R.recommendation;
  f[`${p}/08-recommendations/recommendation.md`] = analysisMarkdown({
    model: 'Final vendor recommendation – Jilltronics', config: R.label,
    results: [`Highest-scoring supplier: ${rec.highestScoring}`, `Preferred primary: ${rec.primary}`, `Secondary: ${rec.secondary ?? '—'}`, `Tertiary/back-up: ${rec.tertiary ?? '—'}`, `Operationally feasible: ${rec.operationallyFeasible}`, `Recommended strategy: ${rec.strategy}`, `Average unit cost of recommended allocation: ${rec.allocMetrics.avgCost?.toFixed(4)}`, `Premium vs incumbent: ${rec.premium?.toFixed(4)} per unit`, `Decision robust to ±10-point weight changes on top-3 criteria: ${rec.robust ? 'Yes' : 'No'}`],
    recommendations: [...rec.actions.map((a, i) => `${i + 1}. [${a.priority}] ${a.action} — Why: ${a.why} Benefit: ${a.benefit} Trade-off: ${a.tradeoff}`), ...rec.dueDiligence, ...rec.contracting, ...rec.srm], insights: rec.tradeoffs.map((t) => `${t.t}: ${t.d}`),
    limitations: ['Capacity, demand and all non-price costs are hypothetical', 'Rule-based recommendation logic (deterministic), not live AI'],
  });
  f[`${p}/case-1-summary.json`] = J({ configuration: R.label, weights: Object.fromEntries(crit.map((c, j) => [c.id, R.model.weights[j]])), scores: Object.fromEntries(R.scored.rows.map((r) => [r.name, r.score])), qualified: R.scored.qualified.map((r) => r.name), sumOfDigits: R.sod.shares, portfolio: R.sodMetrics, capacity: R.capacity, optimization: { status: R.optimized.status, shares: R.optimized.shares, avgCost: R.optimized.avgCost, score: R.optimized.score }, monteCarlo: { winner: mc.winner, freq: mc.winnerFreq, stability: mc.stability }, recommendation: { primary: rec.primary, secondary: rec.secondary, strategy: rec.strategy } });
  return { files: f, R };
}

function aiRefinementRecord(R) {
  return `# AI-assisted model refinement record (Case 1)

*Honest record: Generative AI (Claude) was used while developing this application to critique the case model and propose refinements. No live AI runs inside the application; all outputs are deterministic calculations. This record does not claim any human validation that has not occurred — those checks are listed as REQUIRED.*

## 1. Original decision logic (case)
- Weighted Sum Model, 5 criteria, weights 30/30/10/10/20, 0–100 judgment ratings, qualification at 70, sum-of-digits allocation.

## 2. AI-assisted criticism of the original model
- The model omits **capacity**, although capacity is the stated trigger for the review.
- Ratings are subjective judgments; the 1-point Roberts–S&G margin is within plausible rating error.
- "Price" rating and actual unit cost may double-count cost if both are weighted.
- Sum-of-digits allocation ignores capacity, cost differences and concentration.
- No financial-stability, continuity, or technology-roadmap criteria (Carter's 10C gaps).

## 3. Proposed improvements implemented
- Exact sensitivity thresholds for all criteria (current top-3: ${R.top3.map((k) => R.model.criteria[k].name).join(', ')}), two-way decision regions and Monte Carlo robustness.
- Strategic weighting scenarios (proposed, labelled as such).
- Hypothetical capacity stress test and capacity-constrained LP allocation.
- Optional alternative model replacing the Price rating with normalised unit cost (clearly separated from the case model).
- TCO and break-even framing of multi-sourcing.

## 4. Assumptions rejected because of missing evidence
- Inferring capacity from delivery ratings — rejected.
- Assigning 10C scores (financial, technology) to the real case suppliers — rejected; user may add hypothetical criteria only.
- Treating rating 90 as 90% on-time delivery — rejected.

## 5. Final analytical decision rules
- Qualify at ≥ 70 (case rule); never allocate to unqualified vendors.
- Primary = highest-scoring qualified vendor; volume capped by verified capacity.
- Diversify when capacity is insufficient OR when avoided disruption exceeds the break-even premium.

## 6. Human verification REQUIRED (not yet performed)
- Verify capacities, demand forecast and cost assumptions with Jilltronics data.
- Validate ratings against measured supplier KPIs.
- Faculty/peer review of weighting scenarios and proposed rules.
`;
}

export function buildCase2Files(state) {
  const R = computeCase2(state);
  const p = 'case-2-icrc';
  const f = {};
  f[`${p}/01-case-overview/historical-kpis.csv`] = toCSV(HISTORICAL_KPIS.map((k) => ({ indicator: k.label, value: k.value, unit: k.unit, year: k.year, qualifier: k.qualifier, source: k.source })));
  f[`${p}/01-case-overview/blanket-savings.json`] = J({ inputs: state.blanket, ...R.blanket, source: 'ICRC case p. 3 (derived)' });
  f[`${p}/01-case-overview/cash-transfer-expansion.json`] = J({ ...R.ctp, status: 'Planned in 2019; not a realised figure', source: 'ICRC case p. 6' });
  f[`${p}/01-case-overview/contributions-2019.csv`] = toCSV(CONTRIBUTIONS_2019.map((x) => ({ ...x, source: 'Exhibit 1' })));
  f[`${p}/01-case-overview/ehi-beneficiaries.csv`] = toCSV(EHI_BENEFICIARIES.map((x) => ({ ...x, source: 'Exhibit 6' })));
  f[`${p}/01-case-overview/regional-distribution.csv`] = toCSV(REGIONAL_SHARE.map((x) => ({ ...x, source: 'Exhibit 6' })));
  f[`${p}/01-case-overview/timeline.csv`] = toCSV(TIMELINE.map((x) => ({ ...x })));
  f[`${p}/01-case-overview/challenges.csv`] = toCSV(CHALLENGES.map((x) => ({ challenge: x.name, evidence: x.evidence, ethical_severity_1to5: x.ethical, operational_severity_1to5: x.operational, source: x.source, note: 'Severity ratings are proposed analytical judgments' })));
  f[`${p}/01-case-overview/stakeholders.csv`] = toCSV(STAKEHOLDERS.map((x) => ({ stakeholder: x.name, interest: x.interest, concern: x.concern, conflict: x.conflict, influence_1to5: x.influence, impact_1to5: x.impact })));
  f[`${p}/01-case-overview/overview-insights.md`] = analysisMarkdown({ model: 'ICRC case overview', config: 'Case data', insights: R.insights.overview, sources: [`${CASE2_SOURCE}`] });
  f[`${p}/02-ethical-framework/repf-policy.md`] = policyMarkdown();
  f[`${p}/02-ethical-framework/raci.csv`] = toCSV(RACI.rows.map((r) => ({ activity: r.activity, ...Object.fromEntries(RACI.roles.map((role, i) => [role, r.cells[i]])) })));
  f[`${p}/03-supplier-screening/assessments.csv`] = toCSV(R.assessments.map((a) => ({ supplier: a.profile.name, illustrative: a.profile.illustrative ? 'yes' : 'no', screening: a.screening.label, score: a.compliance.score, score_lower: a.compliance.lower, score_upper: a.compliance.upper, evidence_completeness: a.compliance.completeness, grade: a.grade || 'pending', residual_risk: a.residual, decision: a.decision, reasons: a.reasons.join(' | ') })));
  f[`${p}/03-supplier-screening/dimension-scores.csv`] = toCSV(R.assessments.flatMap((a) => a.compliance.rows.map((r) => ({ supplier: a.profile.name, dimension: r.name, weight: r.weight, rating: r.rating ?? 'missing', contribution: r.contribution ?? '' }))));
  f[`${p}/03-supplier-screening/screening-matrix-definition.csv`] = toCSV([...SCREENING_QUESTIONS.map((q) => ({ stage: 'Stage 1 – mandatory', item: q.label, severity: q.severity, weight: 'non-compensatory', reference: q.ref })), ...DIMENSIONS.map((d) => ({ stage: 'Stage 2 – weighted', item: d.name, severity: '', weight: state.dimensionWeights[d.id], reference: d.evidence }))]);
  f[`${p}/04-risk-assessment/risk-register.csv`] = toCSV(R.risks.assessed.map((r) => ({ id: r.id, category: r.category, description: r.description, cause: r.cause, stakeholders: r.stakeholders, inherent_L: r.inhL, inherent_I: r.inhI, inherent_score: r.inherentScore, inherent_level: r.inherentLevel, controls: r.controls, mitigation: r.mitigation, residual_L: r.resL, residual_I: r.resI, residual_score: r.residualScore, residual_level: r.residualLevel, ethical_override: r.residualOverride, owner: r.owner, due: r.dueDate, status: r.status, overdue: r.overdue, note: 'Hypothetical ratings' })));
  f[`${p}/04-risk-assessment/risk-insights.md`] = analysisMarkdown({ model: '5×5 ethical risk assessment', config: 'Active register (hypothetical ratings)', methodology: ['Score = Likelihood × Impact', '1–4 Low, 5–9 Moderate, 10–16 High, 17–25 Critical (proposed)', 'Ethical override: prohibited categories with impact ≥ 4 are at least High'], insights: R.insights.risk });
  f[`${p}/05-procurement-decision/decision.json`] = J({ inputs: state.decision, output: R.decision });
  f[`${p}/05-procurement-decision/decision-path.csv`] = toCSV(R.decision.path);
  f[`${p}/05-procurement-decision/route-comparison.csv`] = toCSV(R.routes.map((r) => ({ route: r.name, weighted_score: r.total, landed_unit_cost: r.landed, lead_days: r.leadDays, ethical_gate: r.gate, ...r.scores })));
  f[`${p}/05-procurement-decision/exhibit3-rules.json`] = J({ ...EXHIBIT3, boundaryConvention: '< 2,000 none; 2,000 ≤ x < 7,500 recommended; 7,500 ≤ x ≤ 40,000 three quotes; > 40,000 tender (min. three suppliers). Geneva approval strictly above 40,000 (delegation) / 100,000 (regional centre).', status: 'Historical case rules, not verified current ICRC procedure' });
  f[`${p}/06-kpi-dashboard/kpis.csv`] = toCSV(R.kpis.map((k) => ({ kpi: k.name, definition: k.definition, numerator_definition: k.numerator, denominator_definition: k.denominator, numerator: k.input?.num, denominator: k.input?.den, value_pct: k.value, target_pct: k.target, variance: k.variance, status: k.status, frequency: k.frequency, owner: k.owner, data_source: k.source, corrective_action: k.action })));
  f[`${p}/06-kpi-dashboard/monthly-dataset.csv`] = toCSV(R.monthly);
  f[`${p}/06-kpi-dashboard/data-source.txt`] = R.kpiSource === 'manual' ? 'Manual (actual or hypothetical) inputs.' : R.kpiSource === 'imported' ? 'Imported CSV.' : 'SYNTHETIC illustrative dataset — does not represent ICRC performance.';
  f[`${p}/07-scenario-testing/scenario-validation.csv`] = toCSV(R.scenarioResults.map((s) => ({ scenario: s.scenario.name, expected: s.scenario.expectedText, route: s.decision.route, status: s.decision.status, supplier_decision: s.assessment?.decision || 'n/a', risk_inherent: s.risk ? `${s.risk.inherentScore} ${s.risk.inherentLevel}` : '', risk_residual: s.risk ? `${s.risk.residualScore} ${s.risk.residualLevel}` : '', outcome_class: s.outcome, matches_expected: s.matchesExpected })));
  f[`${p}/08-implementation/roadmap.csv`] = toCSV(R.roadmap.rows.map((t) => ({ id: t.id, phase: t.phase, activity: t.name, start: t.startStr, end: t.endStr, owner: t.owner, progress: t.progress, status: t.status, priority: t.priority, depends_on: (t.dependsOn || []).join(' '), overdue: t.overdue })));
  f[`${p}/08-implementation/corrective-actions.csv`] = toCSV(R.ca.rows.map((c) => ({ id: c.id, supplier: c.supplier, issue: c.issue, severity: c.severity, action: c.action, owner: c.owner, due: c.dueDate, progress: c.progress, evidence: c.evidence, verification_status: c.status, escalation: c.escalation })));
  const rec = R.recommendation;
  f[`${p}/09-recommendations/recommendations.md`] = analysisMarkdown({ model: 'Final recommendations – ICRC ethical procurement (REPF)', config: 'Active assessments', results: rec.dependent, recommendations: [...rec.actions.map((a, i) => `${i + 1}. [${a.priority}] ${a.action} — Why: ${a.why} Benefit: ${a.benefit} Trade-off: ${a.tradeoff}`), ...rec.shortTerm.map((s) => `Short term: ${s}`), ...rec.longTerm.map((s) => `Long term: ${s}`)], insights: [...rec.fixed.map((s) => `Fixed principle: ${s}`), ...rec.balance.map((b) => `${b.t}: ${b.d}`)], limitations: ['REPF is a proposed academic framework, not official ICRC policy', 'Supplier profiles, risk ratings and KPI values are illustrative', 'Exhibit 3 rules are historical'] });
  f[`${p}/case-2-summary.json`] = J({ blanket: R.blanket, ctp: R.ctp, suppliers: R.assessments.map((a) => ({ name: a.profile.name, grade: a.grade, status: a.status, score: a.compliance.score })), risk: { highCriticalResidual: R.risks.highCriticalResidual, reduction: R.risks.portfolioReduction }, decision: { route: R.decision.route, status: R.decision.status }, kpis: R.kpis.map((k) => ({ kpi: k.name, value: k.value, target: k.target, status: k.status })), scenarios: R.scenarioResults.map((s) => ({ s: s.scenario.name, ok: s.matchesExpected })) });
  return { files: f, R };
}

export function policyMarkdown() {
  return `# ${REPF_POLICY.title}\n\n*${REPF_POLICY.disclaimer}*\n\n${REPF_POLICY.sections.map((s) => `## ${s.heading}\n\n${s.items.map((i) => `- ${i}`).join('\n')}\n`).join('\n')}`;
}

export function registers() {
  const assumptions = [
    ['Case 1', 'Strategic weighting scenarios (cost leadership, quality first, delivery first, service)', 'Proposed assumption'],
    ['Case 1', 'Demand, growth, buffer and supplier capacities', 'Hypothetical'],
    ['Case 1', 'Annual volume, transport, quality-failure, inventory, disruption, management and onboarding costs', 'Hypothetical'],
    ['Case 1', 'Tie rule for sum-of-digits (tied suppliers share digits equally)', 'Proposed rule'],
    ['Case 1', 'Proportional weight redistribution in sensitivity analysis', 'Analytical convention'],
    ['Case 1', 'Dirichlet concentration κ and rating noise in Monte Carlo', 'Proposed assumption'],
    ['Case 1', 'Optimisation: max concentration, min active share, minimum portfolio score', 'Proposed assumption'],
    ['Case 2', 'REPF framework, prohibitions and override logic', 'Proposed policy'],
    ['Case 2', 'Compliance dimension weights (20/20/15/15/15/15) and A/B/C thresholds (80/60)', 'Proposed assumption'],
    ['Case 2', 'Risk thresholds (1–4/5–9/10–16/17–25) and ethical-severity override', 'Proposed assumption'],
    ['Case 2', 'All risk register ratings, owners and dates', 'Hypothetical'],
    ['Case 2', 'Illustrative supplier profiles Alpha–Delta', 'Illustrative'],
    ['Case 2', 'Inflation triggers 10%/25%, emergency approval 48h, post-purchase audit 90 days', 'Proposed assumption'],
    ['Case 2', 'Route comparison scores, costs and lead times', 'Hypothetical'],
    ['Case 2', 'KPI definitions and targets; synthetic monitoring data', 'Proposed / Illustrative'],
    ['Case 2', 'Exhibit 3 boundary convention at CHF 2,000 / 7,500 / 40,000', 'Interpretation of case data'],
    ['Case 2', '12-month roadmap, RACI, corrective actions', 'Proposed / Illustrative'],
  ].map(([c, a, t]) => ({ case: c, assumption: a, type: t }));
  const sources = [
    ['Case 1', 'Preference matrix and unit costs', 'Jilltronics W16142, Exhibit 1'],
    ['Case 1', 'Relative importance 3:3:1:1:2; threshold 70; sum-of-digits rule; planned sensitivity & cost-benefit', 'Jilltronics W16142, p. 2'],
    ['Case 1', 'Roberts capacity concern; sole-source history', 'Jilltronics W16142, p. 2'],
    ['Case 1', 'Company and market context', 'Jilltronics W16142, pp. 1–2'],
    ['Case 2', 'Blanket price CHF 4.65 → 2.86; 7,000 first order; 500,000/year', 'ICRC W24873, p. 3'],
    ['Case 2', 'Supplier evaluation practice (ISO 26000, ILO, ISO 14001/9001; A/B/C grading; UL audits)', 'ICRC W24873, p. 3'],
    ['Case 2', 'Reference of Manufacturing Standards; whistle-blowing; Code of Ethics', 'ICRC W24873, p. 4'],
    ['Case 2', 'Inter-agency collaboration, joint tenders, shared catalogue', 'ICRC W24873, pp. 4–5'],
    ['Case 2', '53% local purchases (2009); CTP introduced 2012; local EHI buying rules', 'ICRC W24873, p. 5'],
    ['Case 2', '66% / 97% ethical sourcing (2018); CTP CHF 50m → 150m plan; local challenges', 'ICRC W24873, p. 6'],
    ['Case 2', 'Contributions 2019', 'ICRC W24873, Exhibit 1'],
    ['Case 2', 'Decision structure and monetary thresholds', 'ICRC W24873, Exhibit 3'],
    ['Case 2', 'Frame agreement clauses', 'ICRC W24873, Exhibit 4'],
    ['Case 2', 'Policy evolution timeline', 'ICRC W24873, Exhibit 5'],
    ['Case 2', 'EHI beneficiaries and regional distribution', 'ICRC W24873, Exhibit 6'],
  ].map(([c, d, s]) => ({ case: c, data: d, source: s }));
  return { assumptions, sources };
}

export const METHODOLOGY_SUMMARY = `# ProcureIQ – Methodology summary

## Case 1 – Jilltronics
- Weighted Sum Model: S(i) = Σ w_j r_ij; weights 30/30/10/10/20 from the case 3:3:1:1:2; qualify at ≥ 70.
- Exact sensitivity: proportional re-weighting makes scores linear in the varied weight; crossovers solved analytically.
- Two-way sensitivity: decision regions over pairs of weights (w_a + w_b ≤ 100%).
- Sum-of-digits allocation (case rule) with documented tie rule; HHI concentration.
- TCO (one-year basis) and break-even of diversification — non-price costs hypothetical.
- Linear programme (simplex via javascript-lp-solver) with exact subset enumeration for discrete constraints.
- Monte Carlo: Dirichlet-distributed weights around the case weights, optional bounded rating noise, seeded PRNG.

## Case 2 – ICRC
- Proposed Risk-Based Ethical Procurement Framework (REPF) — academic proposal, not official ICRC policy.
- Stage 1 non-compensatory mandatory screening; Stage 2 weighted 0–5 compliance matrix; A/B/C grades at 80/60 (proposed).
- Missing evidence reported as a score range — never treated as compliance.
- 5×5 likelihood × impact risk register with an ethical-severity override.
- Procurement decision engine combining historical Exhibit 3 rules (labelled 'case') with proposed rules (labelled 'proposed').
- Seven KPIs with zero-denominator handling; synthetic monitoring data clearly labelled.
- 12-month roadmap with dependencies; corrective actions verified only with evidence + independent verification.

## Responsible use of AI
Generative AI was used to understand the cases, critique the decision models, propose criteria, scenarios and screening logic, generate application code and assist interpretation. All in-app results are deterministic calculations; no AI runs at runtime. Human verification of assumptions remains required.
`;

export function buildAllFiles(state1, state2, extras = {}) {
  const c1 = buildCase1Files(state1, extras);
  const c2 = buildCase2Files(state2);
  const { assumptions, sources } = registers();
  const files = { ...c1.files, ...c2.files };
  files['assumptions-register.csv'] = toCSV(assumptions);
  files['source-register.csv'] = toCSV(sources);
  files['methodology-summary.md'] = METHODOLOGY_SUMMARY;
  files['application-state.json'] = J({ schemaVersion: 1, app: 'ProcureIQ', version: APP_VERSION, case1: state1, case2: state2 });
  files['analysis-manifest.json'] = J({ app: 'ProcureIQ', version: APP_VERSION, generated: new Date().toISOString(), configuration: c1.R.label, files: Object.keys(files).sort() });
  return files;
}

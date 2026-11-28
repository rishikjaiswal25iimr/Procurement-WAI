// Case 2 orchestration: runs every REPF model once and generates deterministic managerial insights.
import { BLANKET, CTP } from '../data/icrc/caseData.js';
import { SCENARIOS, DEFAULT_DECISION } from '../data/icrc/assumptions.js';
import { assessSupplier } from './ethicalScreening.js';
import { riskSummary, assessRisk } from './riskAssessment.js';
import { runDecisionEngine, compareRoutes } from './procurementDecision.js';
import { KPIS, computeKpi, syntheticDataset, aggregateDataset } from './kpiCalculations.js';
import { scheduleRoadmap, correctiveSummary } from './implementation.js';
import { safeDiv } from './math.js';

export function blanketSavings({ oldPrice, newPrice, volume }) {
  const unit = oldPrice - newPrice;
  return { unitSaving: unit, pctReduction: safeDiv(unit, oldPrice), annualSaving: unit * volume, oldSpend: oldPrice * volume, newSpend: newPrice * volume };
}
export function ctpExpansion(from = CTP.from, to = CTP.to) {
  return { from, to, increase: to - from, pct: safeDiv(to - from, from), multiple: safeDiv(to, from) };
}

/** Map an engine outcome to the expected policy-response class of a validation scenario. */
export function classifyOutcome(dec, assessment) {
  if (/^(Reassess|Switch)/.test(dec.route) || dec.status.startsWith('Reassess')) return 'reassess';
  if (dec.status.startsWith('Do not proceed') || dec.status.startsWith('Blocked')) return 'reject';
  if (dec.status.startsWith('Hold')) return 'hold';
  if (dec.status.startsWith('Proceed with')) return 'conditional';
  if (assessment && assessment.status === 'rejected') return 'reject';
  return 'proceed';
}

export function runPolicyScenario(state, scenarioId, overrides = {}) {
  const sc = SCENARIOS.find((s) => s.id === scenarioId);
  if (!sc) return null;
  const inputs = { ...DEFAULT_DECISION, ...sc.decision, ...(overrides || {}) };
  const decision = runDecisionEngine(inputs);
  const supplier = sc.supplier ? state.suppliers.find((s) => s.id === sc.supplier) : null;
  const assessment = supplier ? assessSupplier(supplier, state.dimensionWeights, state.thresholds) : null;
  const risk = sc.risk ? assessRisk({ id: sc.id, description: sc.name, owner: '', ...sc.risk }) : null;
  const outcome = classifyOutcome(decision, assessment);
  return { scenario: sc, inputs, decision, assessment, risk, outcome, matchesExpected: outcome === sc.expected };
}

export function computeCase2(state, today = new Date()) {
  const blanket = blanketSavings(state.blanket);
  const ctp = ctpExpansion();
  const assessments = state.suppliers.map((s) => assessSupplier(s, state.dimensionWeights, state.thresholds));
  const risks = riskSummary(state.risks, today);
  const decision = runDecisionEngine(state.decision);
  const routes = compareRoutes(state.routes, state.routeWeights);
  const ca = correctiveSummary(state.correctiveActions, today);
  const roadmap = scheduleRoadmap(state.roadmap.tasks, state.roadmap.startDate, today);

  // KPI data source
  const synthetic = syntheticDataset(state.kpi.seed);
  const monthly = state.kpi.mode === 'imported' && state.kpi.imported ? state.kpi.imported : synthetic;
  let inputs = state.kpi.mode === 'manual' ? { ...state.kpi.manual } : aggregateDataset(monthly);
  if (state.kpi.linkK1) inputs = { ...inputs, k1: { num: assessments.filter((a) => a.status === 'approved').length, den: assessments.length } };
  if (state.kpi.linkK4) inputs = { ...inputs, k4: ca.kpi4 };
  const kpis = KPIS.map((k) => ({ ...k, target: state.kpi.targets[k.id] ?? k.target, input: inputs[k.id], ...computeKpi(inputs[k.id]?.num, inputs[k.id]?.den, state.kpi.targets[k.id] ?? k.target) }));
  const scenarioResults = SCENARIOS.map((s) => runPolicyScenario(state, s.id, s.id === state.scenario.selected ? state.scenario.overrides : {}));

  const R = { blanket, ctp, assessments, risks, decision, routes, ca, roadmap, kpis, monthly, kpiSource: state.kpi.mode, scenarioResults };
  R.insights = case2Insights(R, state);
  R.recommendation = case2Recommendation(R, state);
  return R;
}

const pct = (x, dp = 1) => (x == null ? 'n/a' : `${(x * 100).toFixed(dp)}%`);

export function case2Insights(R) {
  const out = { overview: [], screening: [], risk: [], decision: [], kpi: [], scenarios: [], implementation: [] };
  out.overview.push(`The blanket pilot cut the unit price from CHF ${BLANKET.oldPrice} to CHF ${BLANKET.newPrice} (${pct(R.blanket.pctReduction, 2)}); at the stated volume this implies about CHF ${Math.round(R.blanket.annualSaving).toLocaleString()} a year — ethical sourcing and cost savings were achieved together.`);
  out.overview.push(`Planned cash transfer programming rises from CHF ${CTP.from}m (2019) to CHF ${CTP.to}m (2021), a ${pct(R.ctp.pct, 0)} increase — a plan stated in the case, not a realised figure — which reduces ICRC control over origin, quality and working conditions.`);
  out.overview.push('The core problem is operationalising an existing global policy at delegation and sub-delegation level under urgency, insecurity and limited expertise, not writing a policy from scratch.');
  const approved = R.assessments.filter((a) => a.status === 'approved').length;
  const cond = R.assessments.filter((a) => a.status === 'conditional').length;
  out.screening.push(`${approved} of ${R.assessments.length} assessed (illustrative) suppliers are fully approved, ${cond} conditional, ${R.assessments.length - approved - cond} rejected, pending or escalated.`);
  R.assessments.filter((a) => a.status === 'rejected' && (a.compliance.lower >= 80)).forEach((a) => out.screening.push(`${a.profile.name} scores ${a.compliance.lower.toFixed(0)}/100 but is rejected — a high compliance score cannot compensate for a confirmed prohibited violation.`));
  R.assessments.filter((a) => a.compliance.completeness < 1).forEach((a) => out.screening.push(`${a.profile.name}: evidence ${pct(a.compliance.completeness, 0)} complete; score could lie anywhere between ${a.compliance.lower.toFixed(1)} and ${a.compliance.upper.toFixed(1)}, so no grade is assigned.`));
  out.risk.push(`${R.risks.highCriticalResidual} risks remain High/Critical after mitigation; portfolio risk exposure falls by ${pct(R.risks.portfolioReduction, 0)} from inherent to residual (hypothetical ratings).`);
  const ov = R.risks.assessed.filter((r) => r.residualOverride);
  if (ov.length) out.risk.push(`${ov.length} risk(s) (${ov.map((r) => r.id).join(', ')}) are raised by the ethical-severity override: a low likelihood cannot hide a severe human-rights or neutrality impact.`);
  if (R.risks.overdue.length) out.risk.push(`${R.risks.overdue.length} mitigation action(s) are overdue: ${R.risks.overdue.map((r) => r.id).join(', ')}.`);
  out.decision.push(`Current request → ${R.decision.track}; recommended route: ${R.decision.route}; status: ${R.decision.status}.`);
  if (R.decision.isEmergency) out.decision.push('Emergency procurement compresses procedural steps (approvals, quotations) but every mandatory ethical gate still applies.');
  const topRoute = R.routes[0];
  out.decision.push(`Route comparison (hypothetical scores): ${topRoute.name} ranks first (${topRoute.total.toFixed(2)}/5); local sourcing improves responsiveness but scores lower on traceability and market impact — neither route is always superior.`);
  const missed = R.kpis.filter((k) => k.value != null && k.value < k.target);
  out.kpi.push(`${R.kpis.filter((k) => k.value != null && k.value >= k.target).length} of 7 KPIs meet target (${R.kpiSource === 'manual' ? 'manual inputs' : R.kpiSource === 'imported' ? 'imported CSV' : 'synthetic dataset'}).`);
  missed.forEach((k) => out.kpi.push(`${k.name} is ${k.value.toFixed(1)}% vs ${k.target}% target → ${k.action}`));
  R.kpis.filter((k) => k.status === 'Not applicable').forEach((k) => out.kpi.push(`${k.name}: denominator is zero — reported as Not Applicable, not 0% or 100%.`));
  const pass = R.scenarioResults.filter((s) => s.matchesExpected).length;
  out.scenarios.push(`${pass} of ${R.scenarioResults.length} policy validation scenarios produce the expected response using the same decision engine and screening model.`);
  out.implementation.push(`Roadmap overall progress ${R.roadmap.overall.toFixed(0)}%; ${R.roadmap.overdue.length} overdue activity(ies).`);
  out.implementation.push(`${R.ca.verified} corrective action(s) verified closed; ${R.ca.awaiting} at 100% progress still await evidence or independent verification (not counted as closed).`);
  return out;
}

export function case2Recommendation(R) {
  const cond = R.assessments.filter((a) => a.status === 'conditional').length;
  const blocked = R.assessments.filter((a) => ['rejected', 'escalate', 'not-approved'].includes(a.status)).length;
  const pending = R.assessments.filter((a) => a.status === 'pending').length;
  const missed = R.kpis.filter((k) => k.value != null && k.value < k.target);
  const actions = [
    { action: 'Issue a local REPF standard with an emergency fast-track checklist', why: 'Many local purchasers are unaware of the policy and lack expertise (case p. 6).', benefit: 'Consistent, fast decisions at delegation level.', tradeoff: 'Training time for field staff.', priority: 'High' },
    { action: 'Pre-qualify regional pools of Grade A/B local suppliers for priority EHIs', why: 'Emergencies exceed reserved and hub stocks; unassessed traders are the fallback today.', benefit: 'Speed without bypassing screening.', tradeoff: 'Assessment cost before the need arises.', priority: 'High' },
    { action: 'Use remote, third-party and shared peer-agency audits where sites are inaccessible', why: 'Security constraints prevent factory visits.', benefit: 'Evidence coverage in conflict zones.', tradeoff: 'Lower assurance than on-site audits.', priority: 'High' },
    { action: 'Add merchant screening and weekly price monitoring to cash and voucher programmes', why: 'Cash transfers are planned to triple and remove control over goods.', benefit: 'Protects beneficiaries and local markets.', tradeoff: 'Monitoring effort; must not burden beneficiaries.', priority: 'High' },
  ];
  if (cond || pending) actions.push({ action: `Close evidence gaps and corrective plans for ${cond + pending} supplier(s)`, why: `${cond} conditional and ${pending} pending assessment(s).`, benefit: 'Moves suppliers from B / pending to approved status.', tradeoff: 'Supplier development resources.', priority: 'Medium' });
  if (R.risks.highCriticalResidual) actions.push({ action: `Assign owners and deadlines to ${R.risks.highCriticalResidual} High/Critical residual risk(s)`, why: 'Residual exposure remains above tolerance after current controls.', benefit: 'Visible accountability and escalation.', tradeoff: 'May require Geneva-level decisions.', priority: 'Medium' });
  if (missed.length) actions.push({ action: `Lift KPIs below target: ${missed.map((k) => k.short).join(', ')}`, why: 'Implementation gaps are measurable now.', benefit: 'Evidence of policy effectiveness for donors.', tradeoff: 'Data collection discipline at delegations.', priority: 'Medium' });
  if (blocked) actions.push({ action: `Source alternatives for ${blocked} excluded/escalated supplier(s)`, why: 'Mandatory prohibitions or severe gaps cannot be offset by price.', benefit: 'Preserves neutrality and do-no-harm.', tradeoff: 'Possible cost or lead-time increase.', priority: 'Medium' });
  return {
    actions,
    fixed: [
      'Mandatory prohibitions (forced/child labour, serious human rights abuse, conflict involvement, weapons, bribery, fraud, critical product safety) are non-negotiable in every track, including emergencies.',
      'Humanitarian principles — neutrality, impartiality, independence and do-no-harm — override cost and speed.',
      'Missing evidence is never treated as compliance; decisions document their evidence basis.',
      'ISO 9001/14001 are certifiable references; ISO 26000 is guidance only and is used as a benchmark, not a certificate.',
    ],
    dependent: [
      `Current decision request: ${R.decision.route} — ${R.decision.status}.`,
      `${R.assessments.filter((a) => a.status === 'conditional').length} conditional supplier(s) need corrective action plans before repeat orders.`,
      `${R.risks.highCriticalResidual} High/Critical residual risks require named owners and escalation.`,
      `KPIs below target: ${R.kpis.filter((k) => k.value != null && k.value < k.target).map((k) => k.short).join(', ') || 'none'}.`,
    ],
    shortTerm: [
      'Issue a one-page REPF local procurement standard and emergency fast-track checklist to all delegations.',
      'Build regional pools of pre-screened Grade A/B local suppliers for priority EHIs before the next emergency.',
      'Mandatory ethics training for local purchasers; conflict-of-interest declarations for all buyers.',
      'Use remote/third-party audits and peer-agency shared audit records where security prevents visits.',
      'Add merchant screening and weekly price monitoring to voucher and cash programmes.',
    ],
    longTerm: [
      'Centralised supplier database with A/B/C status shared across delegations and peer humanitarian organisations.',
      'Increase reserved stock in frame agreements and regional hubs to reduce reliance on unassessed local traders.',
      'Supplier development programmes that raise local suppliers from Grade B to A (as achieved with global blanket suppliers).',
      'Annual policy review driven by the 7 KPIs, audit findings and whistle-blowing data.',
    ],
    balance: [
      { t: 'Procurement cost', d: 'The blanket pilot shows ethical frame agreements can lower cost; locally, accept moderate premiums only where they buy speed or market protection.' },
      { t: 'Ethical compliance', d: 'Non-compensatory gates plus a weighted matrix for everything above the gate.' },
      { t: 'Humanitarian urgency & delivery speed', d: 'Emergency track compresses approvals and quotations, never ethical gates; KPI 6 and KPI 7 are monitored together.' },
      { t: 'Supplier relationships', d: 'Corrective action and development before exit; remediation for workers when violations are found.' },
      { t: 'Beneficiary dignity', d: 'Cash/vouchers where markets work; no purchase-order bureaucracy imposed on beneficiaries.' },
      { t: 'Neutrality', d: 'Ownership and affiliation checks for every supplier in conflict areas; exclusion is automatic.' },
      { t: 'Local economic development', d: 'Local buying supports jobs but is capped and staggered when markets are fragile.' },
      { t: 'Operational effectiveness', d: 'Pre-qualification and frame agreements shift effort from crisis time to preparedness time.' },
    ],
  };
}

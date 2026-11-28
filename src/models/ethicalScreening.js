// Two-stage ethical supplier screening (proposed REPF framework — not official ICRC policy).
// Stage 1: non-compensatory mandatory screening. Stage 2: weighted compliance matrix (0–5 scale).
import { sum } from './math.js';

export const SCREEN_STATUS = {
  verified: 'Verified compliant',
  suspected: 'Suspected violation',
  confirmed: 'Confirmed violation',
  unavailable: 'Evidence unavailable',
  na: 'Not applicable (justified)',
};

// severity: 'critical' → reject / suspend; 'serious' → suspend & escalate. workers: violation affects workers → remediation.
export const SCREENING_QUESTIONS = Object.freeze([
  { id: 'forced', label: 'Forced, bonded or prison labour', severity: 'critical', workers: true, ref: 'ILO forced labour conventions (case p. 4)' },
  { id: 'child', label: 'Prohibited child labour', severity: 'critical', workers: true, ref: 'ILO child labour conventions (case p. 4)' },
  { id: 'humanrights', label: 'Serious human rights violations (e.g., violence, harassment, unsafe conditions causing grave harm)', severity: 'critical', workers: true, ref: 'ISO 26000 guidance; national labour law' },
  { id: 'conflict', label: 'Owner/supplier involvement in the armed conflict compromising neutrality', severity: 'critical', workers: false, ref: 'Neutrality requirement (case p. 6)' },
  { id: 'weapons', label: 'Production of land mines or other weapons', severity: 'critical', workers: false, ref: 'Supplier neutrality expectation (case p. 3)' },
  { id: 'bribery', label: 'Bribery or corruption of ICRC staff/officials', severity: 'critical', workers: false, ref: 'ICRC Code of Ethics for Procurement (case p. 4)' },
  { id: 'fraud', label: 'Fraudulent procurement practice (collusion, bid rigging, falsified documents)', severity: 'critical', workers: false, ref: 'Fair competition; UL audits with ICRC presence to prevent collusion (case p. 3)' },
  { id: 'safety', label: 'Critical product safety violation (item can harm beneficiaries)', severity: 'critical', workers: false, ref: '"Do no harm" principle (case p. 2)' },
  { id: 'coi', label: 'Undisclosed material conflict of interest', severity: 'serious', workers: false, ref: 'Proposed REPF requirement' },
  { id: 'legal', label: 'Serious legal non-compliance (licences, national labour code)', severity: 'serious', workers: true, ref: 'National labour codes (case p. 4)' },
]);

export const DIMENSIONS = Object.freeze([
  { id: 'hr', name: 'Human rights', weight: 20, definition: 'Respect for the dignity, safety and rights of workers and communities affected by the supplier.', questions: ['Human rights policy and grievance mechanism?', 'Any community harm linked to operations?', 'Security forces used responsibly?'], evidence: 'Policy documents, grievance logs, third-party audit, worker interviews.', actions: 'Adopt policy; set up grievance channel; remediation for affected workers.' },
  { id: 'labour', name: 'Labour practices', weight: 20, definition: 'Working hours, wages, health & safety, freedom of association, non-discrimination (ILO standards).', questions: ['Wages ≥ legal minimum and paid on time?', 'Overtime voluntary and within legal limits?', 'OSH controls on machinery and ergonomics?'], evidence: 'Payroll and time records, OSH inspection, ILO-based audit report.', actions: 'Corrective action plan with training (as in UL/ICRC practice); follow-up visit.' },
  { id: 'corruption', name: 'Corruption & bribery', weight: 15, definition: 'Controls preventing bribery, facilitation payments, collusion and fraud.', questions: ['Anti-bribery policy and training?', 'Beneficial ownership disclosed?', 'Sanctions/debarment screening clean?'], evidence: 'Ownership declaration, sanctions list check, signed Code of Ethics.', actions: 'Sign Code of Ethics; disclose ownership; anti-corruption training.' },
  { id: 'env', name: 'Environmental impact', weight: 15, definition: 'Environmental management, emissions, waste, chemicals and packaging (ISO 14001 reference).', questions: ['ISO 14001 or equivalent EMS?', 'Wastewater/chemical management?', 'Packaging and lifecycle considerations?'], evidence: 'ISO 14001 certificate or EMS evidence, permits, site photos.', actions: 'Environmental improvement plan; packaging reduction; permit compliance.' },
  { id: 'neutrality', name: 'Neutrality & conflicts of interest', weight: 15, definition: 'Independence from parties to the conflict and absence of undisclosed relationships with ICRC staff.', questions: ['Ownership links to armed groups/forces?', 'Relationships with ICRC staff declared?', 'Supplies to parties to the conflict?'], evidence: 'Ownership/affiliation declaration, COI register, delegation context check.', actions: 'COI declaration; independent approval; exclude if neutrality compromised.' },
  { id: 'traceability', name: 'Supplier compliance & traceability', weight: 15, definition: 'Ability to trace origin of goods and comply with ICRC specifications, quality (ISO 9001) and contract terms.', questions: ['Manufacturer or trader? Origin documented?', 'Meets ICRC specifications and samples tested?', 'Quality system (ISO 9001)?'], evidence: 'Certificates of origin, lab test reports, ISO 9001 certificate, batch records.', actions: 'Require manufacturer disclosure; independent lab testing; batch traceability.' },
]);

export const RATING_SCALE = [
  { v: 0, label: 'Severe non-compliance' },
  { v: 1, label: 'Very weak controls' },
  { v: 2, label: 'Significant improvement required' },
  { v: 3, label: 'Partial / basic compliance' },
  { v: 4, label: 'Good compliance' },
  { v: 5, label: 'Strong, verified compliance' },
];

/** Stage 1: mandatory screening decision. answers: {qid: {status, note}} */
export function mandatoryScreening(answers = {}) {
  const items = SCREENING_QUESTIONS.map((q) => {
    const a = answers[q.id] || { status: 'unavailable', note: '' };
    let status = a.status || 'unavailable';
    let flag = null;
    if (status === 'na' && !(a.note && a.note.trim().length >= 5)) { status = 'unavailable'; flag = '"Not applicable" requires a written justification — treated as evidence unavailable.'; }
    return { ...q, status, note: a.note || '', flag };
  });
  const confirmedCritical = items.filter((i) => i.status === 'confirmed' && i.severity === 'critical');
  const confirmedSerious = items.filter((i) => i.status === 'confirmed' && i.severity === 'serious');
  const suspected = items.filter((i) => i.status === 'suspected');
  const missing = items.filter((i) => i.status === 'unavailable');
  let outcome;
  let label;
  const actions = [];
  if (confirmedCritical.length) {
    outcome = 'rejected';
    label = 'Rejected / suspended — prohibited violation confirmed';
    actions.push('Do not award; suspend any existing frame agreement or orders; record in supplier database.');
    if (confirmedCritical.some((i) => i.workers)) actions.push('Worker-protection remediation: require a remediation plan (e.g., safe removal and schooling support for children, repayment of recruitment fees, release of withheld documents) before any reinstatement — avoid abrupt exit that pushes harm onto workers.');
    if (confirmedCritical.some((i) => ['conflict', 'weapons'].includes(i.id))) actions.push('Neutrality breach: exclusion is non-negotiable; brief delegation head and Geneva.');
    actions.push('Escalate to regional procurement and Geneva ethics/compliance; seek alternative compliant supplier.');
  } else if (confirmedSerious.length) {
    outcome = 'suspended';
    label = 'Suspended & escalated — serious non-compliance confirmed';
    actions.push('Suspend new orders pending escalation decision; independent investigation.');
    actions.push('Reinstatement only after verified corrective action.');
  } else if (suspected.length) {
    outcome = 'hold';
    label = 'On hold — investigation required';
    actions.push('Hold approval; open investigation (document review, remote interviews, third-party verification).');
    actions.push('Use an alternative pre-qualified supplier if the need is urgent.');
  } else if (missing.length) {
    outcome = 'pending';
    label = 'Due diligence pending — mandatory evidence missing';
    actions.push(`Collect evidence for: ${missing.map((m) => m.label.split('(')[0].trim()).join('; ')}.`);
  } else {
    outcome = 'cleared';
    label = 'Cleared — proceed to weighted compliance assessment';
  }
  return { items, outcome, label, actions, confirmedCritical, confirmedSerious, suspected, missing, cleared: outcome === 'cleared' };
}

/**
 * Stage 2: compliance score = Σ weight_d × rating_d / 5 (out of 100).
 * Missing ratings (null) are NOT treated as 0 or 5: we report a lower bound (missing = 0), an upper bound
 * (missing = 5) and evidence completeness; a final grade is only assigned when completeness = 100%.
 */
export function complianceScore(ratings = {}, weights = {}) {
  const dims = DIMENSIONS.map((d) => ({ ...d, weight: Number(weights[d.id] ?? d.weight) || 0 }));
  const totalW = sum(dims.map((d) => d.weight));
  const scaled = dims.map((d) => ({ ...d, w: totalW > 0 ? (d.weight / totalW) * 100 : 0 }));
  const rows = scaled.map((d) => {
    const r = ratings[d.id];
    const has = r !== null && r !== undefined && r !== '' && !Number.isNaN(Number(r));
    const rating = has ? Math.min(5, Math.max(0, Number(r))) : null;
    return { id: d.id, name: d.name, weight: d.w, rating, contribution: has ? (d.w * rating) / 5 : null, missing: !has };
  });
  const lower = sum(rows.map((r) => r.contribution ?? 0));
  const upper = lower + sum(rows.filter((r) => r.missing).map((r) => r.weight));
  const completeness = rows.length ? rows.filter((r) => !r.missing).length / rows.length : 0;
  return { rows, score: completeness === 1 ? lower : null, lower, upper, completeness, weightTotal: totalW };
}

export function gradeFor(score, thresholds = { A: 80, B: 60 }) {
  if (score == null) return null;
  if (score >= thresholds.A - 1e-9) return 'A';
  if (score >= thresholds.B - 1e-9) return 'B';
  return 'C';
}

/**
 * Combined supplier decision. Override order (non-compensatory):
 * 1) mandatory screening outcome, 2) any dimension rated 0 (severe gap), 3) critical residual risk,
 * 4) incomplete evidence, 5) grade-based decision (A approve, B conditional, C not approved),
 * 6) a dimension rated 1 caps the decision at conditional; high residual risk requires mitigation.
 */
export function assessSupplier(profile, weights, thresholds = { A: 80, B: 60 }) {
  const screening = mandatoryScreening(profile.screening);
  const comp = complianceScore(profile.ratings, weights);
  const grade = gradeFor(comp.score, thresholds);
  const residual = profile.residualRisk || 'moderate';
  const reasons = [];
  let decision;
  let status; // approved | conditional | not-approved | pending | escalate | rejected
  if (screening.outcome === 'rejected') { status = 'rejected'; decision = 'Rejected — mandatory prohibition overrides all scores'; reasons.push(screening.label); }
  else if (screening.outcome === 'suspended') { status = 'escalate'; decision = 'Suspended & escalated'; reasons.push(screening.label); }
  else if (screening.outcome === 'hold') { status = 'pending'; decision = 'On hold pending investigation'; reasons.push(screening.label); }
  else if (comp.rows.some((r) => r.rating === 0)) { status = 'escalate'; decision = 'Not approved — severe non-compliance in at least one dimension (escalate)'; reasons.push(`Rated 0: ${comp.rows.filter((r) => r.rating === 0).map((r) => r.name).join(', ')}`); }
  else if (residual === 'critical') { status = 'escalate'; decision = 'Not approved — critical residual risk requires escalation'; reasons.push('Residual ethical risk is Critical; aggregate score cannot compensate.'); }
  else if (screening.outcome === 'pending' || comp.completeness < 1) { status = 'pending'; decision = 'Due diligence pending — evidence incomplete'; if (screening.outcome === 'pending') reasons.push(screening.label); if (comp.completeness < 1) reasons.push(`Evidence completeness ${(comp.completeness * 100).toFixed(0)}% — score range ${comp.lower.toFixed(1)}–${comp.upper.toFixed(1)}`); }
  else if (grade === 'A') {
    if (comp.rows.some((r) => r.rating === 1) || residual === 'high') { status = 'conditional'; decision = 'Conditional approval (Grade A capped) — corrective action / mitigation required'; reasons.push(comp.rows.some((r) => r.rating === 1) ? 'A dimension rated 1 caps approval at conditional.' : 'High residual risk requires mitigation before full approval.'); }
    else { status = 'approved'; decision = 'Approved for commercial & operational evaluation (Grade A)'; }
  } else if (grade === 'B') { status = 'conditional'; decision = 'Conditional approval with corrective action plan (Grade B)'; if (residual === 'high') reasons.push('High residual risk: mitigation must be in place before orders.'); }
  else { status = 'not-approved'; decision = 'Not approved (Grade C)'; reasons.push('Supplier development may be offered for re-assessment.'); }

  const correctiveActions = comp.rows.filter((r) => r.rating != null && r.rating <= 3).map((r) => ({ dimension: r.name, rating: r.rating, action: DIMENSIONS.find((d) => d.id === r.id).actions }));
  return { profile, screening, compliance: comp, grade, status, decision, reasons, correctiveActions, residual };
}

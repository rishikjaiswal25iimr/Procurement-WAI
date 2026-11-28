// Procurement route decision engine (REPF). Combines HISTORICAL case rules (Exhibit 3, labelled 'case')
// with PROPOSED policy rules (labelled 'proposed'). Fundamental ethical gates are never waived.
import { EXHIBIT3 } from '../data/icrc/caseData.js';

export const LEVELS = { office: 'Field office', subdelegation: 'Sub-delegation', delegation: 'Delegation', regional: 'Regional centre', geneva: 'Geneva (global procurement)' };
export const PROPOSED = { inflationReassess: 10, inflationSwitch: 25, postAuditDays: 90, emergencyApprovalHours: 48 };

/**
 * Historical quotation rule for LOCAL purchases (Exhibit 3). Boundary convention (documented because the
 * exhibit's bands overlap at 7,500): < 2,000 → none; 2,000 ≤ x < 7,500 → one quote recommended;
 * 7,500 ≤ x ≤ 40,000 → three quotes (conservative reading at the shared 7,500 boundary);
 * > 40,000 → tender from at least three suppliers (Exhibit 3 general tendering criterion).
 */
export function quotationRule(amount) {
  const a = Number(amount) || 0;
  if (a < EXHIBIT3.localNoQuoteBelow) return { band: '< CHF 2,000', required: 0, recommended: 0, text: 'No quotation required', basis: 'case' };
  if (a < EXHIBIT3.localQuoteRecommendedUpTo) return { band: 'CHF 2,000 – <7,500', required: 0, recommended: 1, text: 'Quotation recommended', basis: 'case' };
  if (a <= EXHIBIT3.localThreeQuotesUpTo) return { band: 'CHF 7,500 – 40,000', required: 3, recommended: 3, text: 'Three quotations required', basis: 'case' };
  return { band: '> CHF 40,000', required: 3, recommended: 3, text: 'Tender with a minimum of three suppliers', basis: 'case' };
}

/** Historical Geneva approval rule (Exhibit 3) + case statement that local EHI sourcing needs Geneva authorisation. */
export function approvalRule(amount, level, { isEHI = false, localSourcing = false } = {}) {
  const a = Number(amount) || 0;
  const items = [];
  if (level === 'delegation') {
    if (a > EXHIBIT3.delegationGenevaAbove) items.push({ text: `Geneva approval — delegation purchase > CHF ${EXHIBIT3.delegationGenevaAbove.toLocaleString()}`, basis: 'case' });
    else items.push({ text: 'Delegation approval (within CHF 40,000 delegation limit)', basis: 'case' });
  } else if (level === 'regional') {
    if (a > EXHIBIT3.regionalCentreGenevaAbove) items.push({ text: `Geneva approval — regional centre purchase > CHF ${EXHIBIT3.regionalCentreGenevaAbove.toLocaleString()}`, basis: 'case' });
    else items.push({ text: 'Regional centre approval (within CHF 100,000 limit)', basis: 'case' });
  } else if (level === 'geneva') {
    items.push({ text: 'Global procurement — Geneva', basis: 'case' });
  } else {
    items.push({ text: `${LEVELS[level]}: monetary approval limit not specified in the case → proposed: route through the delegation; above CHF 40,000 follow the delegation rule (Geneva).`, basis: 'proposed' });
    if (a > EXHIBIT3.delegationGenevaAbove) items.push({ text: 'Geneva approval (applying the delegation threshold of CHF 40,000)', basis: 'proposed' });
  }
  if (isEHI && localSourcing && level !== 'geneva') items.push({ text: 'Geneva authorisation for LOCAL sourcing of essential household items (EHIs) — required regardless of amount', basis: 'case' });
  return items;
}

const sevRank = { none: 0, moderate: 1, severe: 2, catastrophic: 3 };

export function runDecisionEngine(d) {
  const path = [];
  const add = (step, finding, result, basis = 'proposed', tone = 'info') => path.push({ step, finding, result, basis, tone });
  const approvals = [];
  const dueDiligence = [];
  const audits = [];
  const exceptions = [];
  const escalation = [];
  const conditions = [];
  const mitigation = [];
  const monitoring = [];
  const alternatives = [];
  let blocked = false;
  let hold = false;
  let supplierEligible = null;
  let supplierNeeded = true;
  let route = '';
  const isEmergency = d.type === 'emergency' || (d.type !== 'cash' && sevRank[d.severity] >= 2);
  const isCash = d.type === 'cash';
  const modality = isCash ? d.cashModality : 'direct';

  // ---------- 1. Track identification ----------
  const track = isCash && modality !== 'direct' ? 'Track 3 – Cash transfer programme' : isEmergency ? 'Track 2 – Emergency procurement' : 'Track 1 – Routine procurement';
  add('Track', `Type: ${d.type}; emergency severity: ${d.severity}; modality: ${modality}`, track, 'proposed');

  // ---------- 2. Cash transfer branch ----------
  if (isCash && modality !== 'direct') {
    supplierNeeded = modality === 'voucher';
    if (d.market === 'not') {
      route = 'Switch to in-kind assistance (market not functional)';
      add('Market functionality', 'Local market not functional', 'Cash is inappropriate — switch to in-kind distribution through Track 1/2', 'proposed', 'bad');
      alternatives.push('In-kind distribution from regional stock or global frame agreements');
    } else if (d.inflation >= PROPOSED.inflationSwitch) {
      route = 'Reassess modality — consider in-kind or hybrid (high inflation)';
      add('Price inflation', `${d.inflation}% (≥ ${PROPOSED.inflationSwitch}% proposed switch threshold)`, 'Market reassessment; shift part of assistance to in-kind/vouchers', 'proposed', 'bad');
      alternatives.push('Hybrid: in-kind essential items + reduced cash');
    } else {
      route = modality === 'voucher' ? 'Voucher programme through screened merchants' : 'Unrestricted cash transfer';
      if (d.market === 'partial') { add('Market functionality', 'Partially functional market', 'Hybrid approach — cash plus in-kind for items unavailable locally', 'proposed', 'warn'); route += ' + in-kind top-up for unavailable items'; }
      else add('Market functionality', 'Functional market', 'Cash/voucher modality appropriate', 'proposed', 'good');
      if (d.inflation >= PROPOSED.inflationReassess) { add('Price inflation', `${d.inflation}% ≥ ${PROPOSED.inflationReassess}% reassessment trigger`, 'Increase price monitoring frequency and review transfer value', 'proposed', 'warn'); mitigation.push('Weekly price monitoring of key commodities; adjust transfer value; consider staggered distributions'); }
    }
    if (modality === 'unrestricted') {
      add('Beneficiary autonomy', 'Unrestricted cash', 'No purchase-order procedure is imposed on beneficiaries; ICRC controls the payment partner, not beneficiaries\' purchases', 'proposed', 'good');
      dueDiligence.push('Payment/mobile-money partner due diligence (sanctions, data protection, fraud controls)');
    } else {
      dueDiligence.push('Merchant screening against mandatory prohibitions (labour, neutrality, fraud) before onboarding');
      dueDiligence.push('Product quality and price checks for voucher-eligible items');
      if (d.screening === 'confirmed') { blocked = true; add('Merchant screening', 'Confirmed prohibited violation', 'Merchant excluded from the voucher network', 'proposed', 'bad'); }
      else if (d.screening === 'suspected') { hold = true; add('Merchant screening', 'Suspected violation', 'Merchant onboarding on hold pending investigation', 'proposed', 'warn'); }
    }
    monitoring.push('Post-distribution monitoring and beneficiary complaints mechanism');
    monitoring.push('Market price monitoring; impact on non-beneficiary communities');
    mitigation.push('Fraud controls: beneficiary verification, transaction reconciliation, data-privacy safeguards');
    mitigation.push('Accessibility: ensure financial inclusion (alternatives for people without phones/IDs)');
    approvals.push({ text: 'EcoSec programme approval with market assessment; finance approval of transfer value', basis: 'proposed' });
    approvals.push(...approvalRule(d.amount, d.level, {}).map((a) => ({ ...a, text: `${a.text} (applies to the programme budget)` })));
  } else {
    // ---------- 3. In-kind route selection ----------
    const globalFeasible = d.globalStock && !d.customs && d.globalLeadDays <= d.requiredDays && d.transport;
    if (d.stock === 'sufficient') {
      route = 'Release from existing ICRC stock (no new procurement)';
      supplierNeeded = false;
      add('Stock check', 'Sufficient regional/delegation stock', route, 'case', 'good');
    } else {
      if (d.stock === 'partial') add('Stock check', 'Partial stock', 'Release available stock; procure the remainder', 'case', 'warn');
      else add('Stock check', 'No stock available', 'Proceed to sourcing (Exhibit 3: sourcing when items are not in stock)', 'case', 'warn');
      if (globalFeasible) {
        route = `${d.stock === 'partial' ? 'Partial stock release + ' : ''}Global frame agreement with ethical supplier`;
        supplierEligible = true;
        add('Global sourcing', `Ready-to-ship global stock; lead ${d.globalLeadDays}d ≤ required ${d.requiredDays}d; no customs block`, 'Use pre-audited frame-agreement supplier (reserved stock ships within 48h per frame agreement)', 'case', 'good');
      } else {
        const reasons = [];
        if (!d.globalStock) reasons.push('no ready-to-ship global stock');
        if (d.customs) reasons.push('customs restrictions on imports');
        if (d.globalLeadDays > d.requiredDays) reasons.push(`global lead time ${d.globalLeadDays}d > required ${d.requiredDays}d`);
        if (!d.transport) reasons.push('international transport unavailable');
        add('Global sourcing', reasons.join('; ') || 'Not feasible', 'Global route not feasible → consider local/regional sourcing', 'case', 'warn');
        if (d.localAvailable) {
          route = `${d.stock === 'partial' ? 'Partial stock release + ' : ''}Local/regional procurement`;
          if (d.isEHI) add('Local EHI sourcing', 'Essential household items sourced locally', 'Requires Geneva authorisation; LOG normally discourages local EHI buying (market effects, cost)', 'case', 'warn');
          if (d.market !== 'functional') { add('Local market impact', `Market ${d.market === 'partial' ? 'partially functional' : 'not functional'}`, 'Risk of shortages/inflation for non-beneficiaries — limit quantities, stagger purchases', 'proposed', 'warn'); mitigation.push('Cap local purchase volumes; stagger orders; monitor prices for non-beneficiaries'); }
          if (d.inflation >= PROPOSED.inflationReassess) { mitigation.push(`Local inflation ${d.inflation}%: compare landed cost of regional sourcing; avoid bidding up prices`); }
        } else {
          route = 'No feasible standard route — escalate';
          hold = true;
          add('Local availability', 'No local supplier available', 'Escalate: airlift from another hub, loan from peer humanitarian organisation, or substitute item', 'proposed', 'bad');
          escalation.push('Regional logistics coordinator and Geneva LOG — no feasible sourcing route');
        }
      }
      alternatives.push('Borrow/swap stock with peer organisations (shared specifications/catalogue with IFRC)');
      if (!d.globalStock) alternatives.push('Regional hub replenishment from frame-agreement suppliers (2-day reserved stock)');
      if (d.localAvailable && route.includes('Global')) alternatives.push('Local procurement from pre-qualified Grade A/B suppliers if the global route fails');
    }

    // ---------- 4. Supplier eligibility (for local/new suppliers) ----------
    if (supplierNeeded && !route.includes('Global') && d.localAvailable) {
      if (d.supplierGrade === 'A') { supplierEligible = true; add('Supplier grade', 'Grade A', 'Eligible', 'case', 'good'); }
      else if (d.supplierGrade === 'B') { supplierEligible = true; conditions.push('Corrective action plan agreed with deadlines before/at award'); add('Supplier grade', 'Grade B', 'Conditionally eligible — corrective action plan required', 'case', 'warn'); }
      else if (d.supplierGrade === 'C') { supplierEligible = false; add('Supplier grade', 'Grade C', 'Not eligible — select another supplier', 'case', 'bad'); alternatives.push('Next-best Grade A/B supplier from the regional pre-qualified pool'); }
      else if (isEmergency) {
        supplierEligible = d.screening === 'cleared';
        add('Supplier grade', 'Not yet assessed (emergency)', supplierEligible ? 'Eligible under documented emergency exception after rapid mandatory screening' : 'Not eligible until rapid mandatory screening is cleared', 'proposed', supplierEligible ? 'warn' : 'bad');
        if (supplierEligible) { exceptions.push('Emergency exception: full compliance assessment deferred; one-time order capped to immediate need'); audits.push(`Post-purchase compliance assessment within ${PROPOSED.postAuditDays} days before any repeat order`); }
      } else { supplierEligible = false; add('Supplier grade', 'Not yet assessed (routine)', 'Not eligible — complete full assessment first (routine procurement allows time)', 'proposed', 'bad'); }
    }
  }

  // ---------- 5. Non-waivable ethical gates (all tracks where a supplier/merchant is selected) ----------
  if (supplierNeeded) {
    if (d.screening === 'confirmed') { blocked = true; supplierEligible = false; add('Mandatory screening', 'Confirmed prohibited violation', 'Supplier rejected — emergency status cannot override', 'proposed', 'bad'); escalation.push('Ethics & compliance function; delegation head'); alternatives.push('Alternative compliant supplier or route'); }
    else if (d.screening === 'suspected') { hold = true; add('Mandatory screening', 'Suspected violation', 'Hold award pending investigation', 'proposed', 'warn'); escalation.push('Regional procurement manager for investigation'); }
    else if (d.screening === 'pending') {
      if (isEmergency) { conditions.push('Complete rapid mandatory screening (declaration + document check + remote verification) before PO is issued'); add('Mandatory screening', 'Pending', 'Rapid screening must be completed before ordering (not waived)', 'proposed', 'warn'); }
      else { hold = true; add('Mandatory screening', 'Pending', 'Due diligence pending — no award', 'proposed', 'warn'); }
    } else add('Mandatory screening', 'Cleared', 'Proceed', 'proposed', 'good');

    if (d.coi === 'undisclosed') { hold = true; add('Conflict of interest', 'Undisclosed relationship identified', 'Hold decision; disclose, investigate, replace conflicted decision-maker; independent approval', 'proposed', 'bad'); escalation.push('Ethics officer / internal audit (conflict of interest)'); conditions.push('Independent approver not involved with the bidder'); }
    else if (d.coi === 'declared') { conditions.push('Declared conflict: conflicted staff recused from evaluation and approval'); add('Conflict of interest', 'Declared', 'Recusal and independent approval', 'proposed', 'warn'); }

    if (!d.qualityVerified && ['high', 'life-saving'].includes(d.criticality)) { blocked = true; supplierEligible = false; add('Product quality/safety', `Not verified; criticality ${d.criticality}`, 'Unsafe procurement prevented — urgency addressed through other approved routes', 'proposed', 'bad'); alternatives.push('Frame-agreement stock, peer loans or a verified alternative supplier'); }
    else if (!d.qualityVerified) { conditions.push('Sample inspection / lab test before acceptance (AQL)'); add('Product quality', 'Not verified; lower criticality', 'Inspect samples before acceptance', 'proposed', 'warn'); }

    if (d.residualRisk === 'critical') { hold = true; add('Residual ethical risk', 'Critical', 'Escalate — no approval at delegation level', 'proposed', 'bad'); escalation.push('Geneva LOG and ethics/compliance (critical residual risk)'); }
    else if (d.residualRisk === 'high') { conditions.push('Documented mitigation plan for high residual risk approved by the regional procurement manager'); add('Residual ethical risk', 'High', 'Mitigation plan required', 'proposed', 'warn'); }
  }

  // ---------- 6. Approvals & quotations ----------
  const localSourcing = route.includes('Local');
  if (!(isCash && modality !== 'direct')) {
    if (supplierNeeded) approvals.push(...approvalRule(d.amount, d.level, { isEHI: d.isEHI, localSourcing }));
    if (isEmergency && supplierNeeded) approvals.push({ text: `Accelerated emergency approval (target ≤ ${PROPOSED.emergencyApprovalHours}h) with written justification — procedural steps compressed, ethical gates unchanged`, basis: 'proposed' });
  }
  const q = quotationRule(d.amount);
  let quotes = { ...q, provided: d.quotes, met: true };
  if (supplierNeeded && !route.includes('Global') && !(isCash && modality !== 'direct')) {
    if (d.quotes < q.required) {
      if (isEmergency) { exceptions.push(`Quotation requirement (${q.text}) reduced under documented emergency exception — ${d.quotes} quote(s) obtained; post-purchase price review`); quotes.met = false; add('Quotations', `${d.quotes} of ${q.required} required`, 'Documented emergency exception (procedural only)', 'proposed', 'warn'); }
      else { hold = true; quotes.met = false; conditions.push(`Obtain ${q.required} quotations (${q.band})`); add('Quotations', `${d.quotes} of ${q.required} required`, 'Insufficient quotations — cannot award', 'case', 'bad'); }
    } else add('Quotations', `${d.quotes} provided; rule: ${q.text}`, 'Requirement met', 'case', 'good');
  } else if (route.includes('Global')) {
    quotes = { ...q, text: 'Covered by competitively tendered frame agreement', required: 0, met: true };
  }

  // ---------- 7. Due diligence & audits ----------
  if (supplierNeeded && !(isCash && modality === 'unrestricted')) {
    if (route.includes('Global')) dueDiligence.push('Frame-agreement supplier already audited (quality, social, environmental) — verify audit validity date');
    else {
      dueDiligence.push('Mandatory ethical screening (10 prohibitions) + signed ICRC Code of Ethics and General Conditions');
      dueDiligence.push('Ownership and conflict-party affiliation check (neutrality)');
      if (d.residualRisk === 'high' || d.residualRisk === 'critical' || d.amount > EXHIBIT3.localThreeQuotesUpTo) dueDiligence.push('Enhanced due diligence: compliance matrix assessment, references, financial check');
      if (d.audit === 'onsite') audits.push('On-site audit (ILO/ISO-based) with ICRC presence to prevent collusion');
      else if (d.audit === 'third-party') audits.push('Independent third-party inspection where ICRC staff cannot travel');
      else if (d.audit === 'remote') { audits.push('Remote assessment: video walk-through, document review, worker interviews by phone'); mitigation.push('Supplement remote audit with third-party verification or shared humanitarian audit records'); }
      else { audits.push('No audit evidence: use shared audit records from peer organisations or third-party verification; limit to one-time order'); if (!isEmergency) { hold = true; add('Audit evidence', 'None available', 'Routine award not possible without audit evidence (risk-based)', 'proposed', 'bad'); } else conditions.push('Post-purchase audit or third-party verification before repeat orders'); }
    }
  }
  monitoring.push(isEmergency ? 'Immediate post-purchase report to regional procurement within 7 days; KPI 6 & 7 logging' : 'Quarterly supplier performance and compliance review');
  if (supplierNeeded && !route.includes('Global')) monitoring.push('Delivery quality inspection (AQL) and corrective action tracking');

  // ---------- 8. Status ----------
  let status;
  if (blocked) status = supplierNeeded ? 'Do not proceed with this supplier — use alternative route/supplier' : 'Blocked — use alternative route';
  else if (supplierNeeded && supplierEligible === false) status = 'Do not proceed with this supplier — use alternative route/supplier';
  else if (hold) status = 'Hold — escalate / complete requirements';
  else if (isCash && /^(Reassess|Switch)/.test(route)) status = 'Reassess modality before proceeding';
  else if (conditions.length || exceptions.length) status = 'Proceed with conditions';
  else status = 'Proceed';

  const tone = status.startsWith('Proceed with') || status.startsWith('Reassess') ? 'warn' : status === 'Proceed' ? 'good' : status.startsWith('Hold') ? 'warn' : 'bad';
  return { track, route, status, tone, supplierEligible, supplierNeeded, approvals, quotes, dueDiligence, audits, exceptions, escalation: [...new Set(escalation)], conditions, mitigation, monitoring, alternatives: [...new Set(alternatives)], path, isEmergency };
}

/** Transparent multi-criteria comparison of sourcing routes (scores 1–5, weights %, all hypothetical). */
export function compareRoutes(routes, weights) {
  const keys = Object.keys(weights);
  const tw = keys.reduce((a, k) => a + (Number(weights[k]) || 0), 0) || 1;
  return routes.map((r) => {
    const contributions = Object.fromEntries(keys.map((k) => [k, ((Number(weights[k]) || 0) / tw) * (Number(r.scores[k]) || 0)]));
    const total = Object.values(contributions).reduce((a, b) => a + b, 0);
    const landed = (Number(r.unitCost) || 0) + (Number(r.transport) || 0);
    return { ...r, contributions, total, landed, gate: r.scores.ethics <= 1 ? 'Fails ethical gate' : 'Passes' };
  }).sort((a, b) => b.total - a.total);
}

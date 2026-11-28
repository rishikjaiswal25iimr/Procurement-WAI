// PROPOSED ASSUMPTIONS & ILLUSTRATIVE DATA (Case 2). Nothing here is ICRC data unless copied from caseData.js.
// Supplier profiles, risk ratings, KPI values and scenarios are HYPOTHETICAL demonstrations of the REPF framework.
import { BLANKET } from './caseData.js';
import { defaultManualInputs } from '../../models/kpiCalculations.js';
import { DIMENSIONS, SCREENING_QUESTIONS } from '../../models/ethicalScreening.js';

const allVerified = () => Object.fromEntries(SCREENING_QUESTIONS.map((q) => [q.id, { status: 'verified', note: '' }]));

export const ILLUSTRATIVE_SUPPLIERS = [
  { id: 'sup-alpha', name: 'Supplier Alpha (illustrative)', location: 'Regional hub country', type: 'Manufacturer', illustrative: true, archetype: 'Strong ethical supplier', unitPrice: 3.05, ratings: { hr: 5, labour: 4, corruption: 5, env: 4, neutrality: 5, traceability: 5 }, evidence: { hr: 'Third-party social audit (hypothetical)', labour: 'Payroll sample reviewed', env: 'ISO 14001 certificate', traceability: 'ISO 9001; lab-tested samples' }, screening: allVerified(), residualRisk: 'low', notes: 'Hypothetical profile illustrating Grade A.', correctiveDeadline: '' },
  { id: 'sup-beta', name: 'Supplier Beta (illustrative)', location: 'Country of operation', type: 'Manufacturer', illustrative: true, archetype: 'Requires corrective action', unitPrice: 2.95, ratings: { hr: 4, labour: 3, corruption: 4, env: 3, neutrality: 5, traceability: 4 }, evidence: { labour: 'Excess overtime found in remote review', env: 'No EMS; wastewater permit pending' }, screening: allVerified(), residualRisk: 'moderate', notes: 'Hypothetical — ratings 4,3,4,3,5,4 give 76 (Grade B).', correctiveDeadline: '2027-03-31' },
  { id: 'sup-gamma', name: 'Supplier Gamma (illustrative)', location: 'Conflict-affected area', type: 'Trader', illustrative: true, archetype: 'Low cost, confirmed prohibited violation', unitPrice: 2.4, ratings: { hr: 5, labour: 5, corruption: 5, env: 5, neutrality: 5, traceability: 5 }, evidence: {}, screening: { ...allVerified(), conflict: { status: 'confirmed', note: 'Owner supplies a party to the conflict (hypothetical)' } }, residualRisk: 'high', notes: 'Hypothetical — even perfect ratings cannot compensate a confirmed neutrality violation.', correctiveDeadline: '' },
  { id: 'sup-delta', name: 'Supplier Delta (illustrative)', location: 'Remote province', type: 'Local workshop', illustrative: true, archetype: 'Incomplete evidence', unitPrice: 2.7, ratings: { hr: 4, labour: null, corruption: 4, env: null, neutrality: 4, traceability: 3 }, evidence: { traceability: 'Origin documents partial' }, screening: { ...allVerified(), child: { status: 'unavailable', note: '' }, forced: { status: 'unavailable', note: '' } }, residualRisk: 'moderate', notes: 'Hypothetical — factory inaccessible; evidence pending.', correctiveDeadline: '2027-02-28' },
];

const r = (id, category, description, cause, stakeholders, inhL, inhI, controls, mitigation, resL, resI, owner, dueDate, status) => ({ id, category, description, cause, stakeholders, inhL, inhI, controls, mitigation, resL, resI, owner, dueDate, status, notes: '' });

export const DEFAULT_RISKS = [
  r('R01', 'Human rights', 'Serious human rights abuse at a local supplier', 'Weak local labour enforcement; no audit access', 'Supplier workers, beneficiaries', 2, 5, 'Code of Ethics clause', 'Mandatory screening; third-party verification; grievance channel', 1, 5, 'Regional procurement mgr', '2027-03-31', 'In progress'),
  r('R02', 'Child labour', 'Child labour in local textile/EHI production', 'Informal subcontracting', 'Children, supplier workers', 3, 5, 'Supplier declaration', 'Age verification; unannounced third-party checks; remediation protocol', 2, 5, 'Quality & compliance officer', '2027-02-28', 'In progress'),
  r('R03', 'Forced labour', 'Bonded or forced labour via recruitment fees', 'Migrant labour, agents', 'Supplier workers', 2, 5, 'None locally', 'Worker interviews; fee repayment requirement', 1, 5, 'Quality & compliance officer', '2027-04-30', 'Open'),
  r('R04', 'Labour & OSH', 'Unsafe working conditions (machinery, ergonomics)', 'Low investment in OSH', 'Supplier workers', 4, 4, 'ILO checkpoints in standards', 'Corrective action plan + training', 2, 3, 'Supplier development lead', '2027-01-31', 'In progress'),
  r('R05', 'Corruption', 'Bribery in local tenders', 'Cash-based markets; weak oversight', 'Donors, ICRC', 3, 4, 'Three-quote rule', 'Segregation of duties; whistle-blowing; rotation', 2, 4, 'Delegation logistics coordinator', '2026-12-31', 'In progress'),
  r('R06', 'Conflict of interest', 'Undisclosed relationship between staff and bidder', 'Small local supplier networks', 'ICRC, competing suppliers', 3, 4, 'Code of Ethics', 'Annual COI declarations; independent approval', 2, 3, 'Ethics officer', '2026-12-15', 'Open'),
  r('R07', 'Environment', 'Pollution / waste at supplier site', 'No EMS', 'Local communities', 3, 3, 'Environmental articles in general conditions', 'Environmental improvement plan; ISO 14001 roadmap', 2, 3, 'Supplier development lead', '2027-06-30', 'Open'),
  r('R08', 'Neutrality', 'Supplier linked to a party to the conflict', 'Ownership opacity', 'Beneficiaries, ICRC access', 2, 5, 'Neutrality requirement', 'Ownership checks; delegation context analysis; exclusion', 1, 5, 'Head of delegation', '2026-12-31', 'In progress'),
  r('R09', 'Traceability', 'Untraceable goods bought via traders', 'Trader dependence', 'Beneficiaries, donors', 4, 4, 'Frame agreements globally', 'Manufacturer disclosure; certificates of origin', 3, 3, 'Regional procurement mgr', '2027-03-31', 'In progress'),
  r('R10', 'Quality', 'Substandard items fail prematurely', 'No sample testing locally', 'Beneficiaries', 3, 4, 'ICRC specifications', 'AQL inspection; lab tests; shared catalogue specs', 2, 3, 'Quality & compliance officer', '2027-01-31', 'In progress'),
  r('R11', 'Market', 'Local buying causes shortages for non-beneficiaries', 'Large emergency orders', 'Local communities', 3, 4, 'Geneva authorisation for local EHI buying', 'Market assessment; volume caps; staggering', 2, 3, 'EcoSec coordinator', '2027-02-28', 'Open'),
  r('R12', 'Market', 'Price inflation from local procurement/CTP', 'Demand shock', 'Beneficiaries, communities', 3, 3, 'Price monitoring (ad hoc)', 'Weekly price monitoring; transfer value review', 2, 3, 'EcoSec coordinator', '2027-02-28', 'Open'),
  r('R13', 'Supply', 'Supplier capacity insufficient for surges', 'Limited reserved stock', 'Beneficiaries', 4, 4, 'Reserved stock (1 FCL) in frame agreements', 'Pre-qualified local pools; larger reserved stock', 3, 3, 'Regional procurement mgr', '2027-05-31', 'Open'),
  r('R14', 'Logistics', 'Transport/customs disruption', 'Insecurity; import restrictions', 'Beneficiaries', 4, 4, 'Regional hubs', 'Multi-route plans; local alternatives', 3, 3, 'Delegation logistics coordinator', '2027-03-31', 'Open'),
  r('R15', 'Audit access', 'Factories cannot be visited (security)', 'Conflict zones', 'ICRC', 4, 3, 'None', 'Remote audits; third-party; shared humanitarian audit records', 3, 2, 'Quality & compliance officer', '2026-11-30', 'In progress'),
  r('R16', 'Cash transfer', 'CTP removes control of origin/quality', 'Beneficiaries buy freely', 'Beneficiaries, workers upstream', 4, 3, 'Market assessment', 'Merchant screening for vouchers; post-distribution monitoring', 3, 2, 'EcoSec coordinator', '2027-04-30', 'Open'),
  r('R17', 'Reputation', 'Media exposure of unethical supplier', 'Any of the above', 'Donors, ICRC', 2, 5, 'Whistle-blowing mechanism', 'Rapid response protocol; transparency reporting', 2, 4, 'Head of procurement (Geneva)', '2027-06-30', 'Open'),
  r('R18', 'Data privacy', 'Beneficiary data leakage via payment partners', 'Mobile money platforms', 'Beneficiaries', 3, 4, 'Data protection rules', 'Partner due diligence; data-minimisation clauses', 2, 3, 'Data protection officer', '2027-03-31', 'Open'),
];

export const DEFAULT_DECISION = {
  type: 'emergency', cashModality: 'direct', amount: 35000, level: 'delegation', isEHI: true, criticality: 'high', severity: 'severe',
  requiredDays: 7, stock: 'partial', globalStock: false, globalLeadDays: 21, localAvailable: true, supplierGrade: 'B', screening: 'cleared',
  residualRisk: 'moderate', customs: true, transport: true, market: 'functional', audit: 'remote', inflation: 6, qualityVerified: true, quotes: 2, coi: 'none',
};

export const ROUTE_CRITERIA = [
  { id: 'cost', name: 'Purchase + transport cost' },
  { id: 'lead', name: 'Lead time' },
  { id: 'qa', name: 'Quality assurance' },
  { id: 'trace', name: 'Traceability' },
  { id: 'market', name: 'Local market impact' },
  { id: 'avail', name: 'Supply availability' },
  { id: 'ethics', name: 'Ethical compliance' },
  { id: 'resp', name: 'Humanitarian responsiveness' },
];

export const DEFAULT_ROUTES = [
  { id: 'global', name: 'Global frame agreement', unitCost: 2.86, transport: 0.9, leadDays: 21, scores: { cost: 4, lead: 2, qa: 5, trace: 5, market: 5, avail: 3, ethics: 5, resp: 2 } },
  { id: 'regional', name: 'Regional hub stock', unitCost: 2.86, transport: 0.45, leadDays: 7, scores: { cost: 4, lead: 4, qa: 5, trace: 5, market: 5, avail: 2, ethics: 5, resp: 4 } },
  { id: 'local-a', name: 'Local Grade A/B supplier', unitCost: 3.2, transport: 0.1, leadDays: 3, scores: { cost: 3, lead: 5, qa: 3, trace: 3, market: 3, avail: 4, ethics: 4, resp: 5 } },
  { id: 'trader', name: 'Local trader (unassessed)', unitCost: 2.6, transport: 0.1, leadDays: 2, scores: { cost: 4, lead: 5, qa: 2, trace: 1, market: 2, avail: 4, ethics: 1, resp: 5 } },
];
export const DEFAULT_ROUTE_WEIGHTS = { cost: 15, lead: 15, qa: 15, trace: 10, market: 10, avail: 10, ethics: 15, resp: 10 };

export const SCENARIOS = [
  { id: 's1', name: 'Low-cost unethical supplier', description: 'A low-cost local supplier offers attractive terms but its owner supplies a party to the conflict.', expected: 'reject', expectedText: 'Reject/suspend eligibility and seek alternatives regardless of cost advantage.', decision: { type: 'routine', amount: 18000, level: 'delegation', isEHI: true, stock: 'none', globalStock: false, localAvailable: true, supplierGrade: 'A', screening: 'confirmed', residualRisk: 'high', customs: true, quotes: 3, criticality: 'medium', severity: 'none' }, supplier: 'sup-gamma', risk: { category: 'Neutrality', inhL: 4, inhI: 5, resL: 4, resI: 5 } },
  { id: 's2', name: 'Supplier requiring improvement', description: 'Adequate overall practices, minor environmental shortcomings (Grade B).', expected: 'conditional', expectedText: 'Conditional approval, corrective action plan and monitored improvement.', decision: { type: 'routine', amount: 25000, level: 'delegation', isEHI: false, stock: 'none', globalStock: false, localAvailable: true, supplierGrade: 'B', screening: 'cleared', residualRisk: 'moderate', customs: false, quotes: 3, criticality: 'medium', severity: 'none', audit: 'onsite' }, supplier: 'sup-beta', risk: { category: 'Environment', inhL: 3, inhI: 3, resL: 2, resI: 2 } },
  { id: 's3', name: 'Emergency demand surge', description: 'Demand suddenly increases; regional stock is insufficient and imports face customs delays.', expected: 'conditional', expectedText: 'Emergency route with rapid ethical screening, documented approval and follow-up controls.', decision: { type: 'emergency', amount: 38000, level: 'delegation', isEHI: true, stock: 'partial', globalStock: true, globalLeadDays: 21, requiredDays: 5, localAvailable: true, supplierGrade: 'unassessed', screening: 'cleared', residualRisk: 'moderate', customs: true, quotes: 1, criticality: 'high', severity: 'severe', audit: 'none', qualityVerified: true }, supplier: 'sup-beta', risk: { category: 'Supply', inhL: 5, inhI: 4, resL: 3, resI: 3 } },
  { id: 's4', name: 'Factory audit restrictions', description: 'The factory cannot be visited because of security restrictions.', expected: 'conditional', expectedText: 'Remote evidence, third-party verification, shared audit records, escalation and alternatives.', decision: { type: 'routine', amount: 30000, level: 'delegation', isEHI: false, stock: 'none', globalStock: false, localAvailable: true, supplierGrade: 'B', screening: 'cleared', residualRisk: 'high', customs: false, quotes: 3, criticality: 'medium', severity: 'none', audit: 'third-party' }, supplier: 'sup-delta', risk: { category: 'Audit access', inhL: 5, inhI: 3, resL: 3, resI: 2 } },
  { id: 's5', name: 'Cash transfer market inflation', description: 'A cash programme contributes to rising prices of essential goods.', expected: 'reassess', expectedText: 'Market reassessment, consider modality change, add monitoring and mitigation.', decision: { type: 'cash', cashModality: 'unrestricted', amount: 250000, level: 'delegation', market: 'partial', inflation: 28, isEHI: false, stock: 'none', severity: 'moderate', criticality: 'medium' }, supplier: null, risk: { category: 'Cash transfer', inhL: 4, inhI: 4, resL: 3, resI: 3 } },
  { id: 's6', name: 'Suspected corruption', description: 'A local procurement officer has an undisclosed relationship with a bidder.', expected: 'hold', expectedText: 'Hold the decision, disclose and investigate, replace conflicted staff, independent approval.', decision: { type: 'routine', amount: 22000, level: 'delegation', isEHI: false, stock: 'none', globalStock: false, localAvailable: true, supplierGrade: 'A', screening: 'cleared', residualRisk: 'moderate', customs: false, quotes: 3, criticality: 'medium', severity: 'none', coi: 'undisclosed', audit: 'onsite' }, supplier: 'sup-alpha', risk: { category: 'Conflict of interest', inhL: 4, inhI: 4, resL: 2, resI: 3 } },
  { id: 's7', name: 'Quality vs urgency conflict', description: 'An available supplier can meet urgent demand but cannot demonstrate minimum product safety.', expected: 'reject', expectedText: 'Prevent unsafe procurement; use a compliant alternative and other approved supply routes.', decision: { type: 'emergency', amount: 15000, level: 'delegation', isEHI: true, stock: 'none', globalStock: false, localAvailable: true, supplierGrade: 'B', screening: 'cleared', residualRisk: 'moderate', customs: true, quotes: 1, criticality: 'life-saving', severity: 'catastrophic', qualityVerified: false, audit: 'remote' }, supplier: 'sup-beta', risk: { category: 'Quality', inhL: 4, inhI: 5, resL: 2, resI: 3 } },
];

export const DEFAULT_TASKS = [
  { id: 't1', phase: 'Design', name: 'Establish governance (steering committee, RACI, policy owner)', startMonth: 1, duration: 1, owner: 'Head of procurement (Geneva)', progress: 0, status: 'Not started', priority: 'High', dependsOn: [] },
  { id: 't2', phase: 'Design', name: 'Define REPF standards, prohibitions & A/B/C thresholds', startMonth: 1, duration: 2, owner: 'Ethics & compliance', progress: 0, status: 'Not started', priority: 'High', dependsOn: [] },
  { id: 't3', phase: 'Design', name: 'Map existing local suppliers & spend by delegation', startMonth: 1, duration: 2, owner: 'Regional procurement teams', progress: 0, status: 'Not started', priority: 'High', dependsOn: [] },
  { id: 't4', phase: 'Design', name: 'Risk identification & initial risk register', startMonth: 3, duration: 1, owner: 'Quality & compliance officer', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t3'] },
  { id: 't5', phase: 'Design', name: 'Develop screening tools, checklists & emergency fast-track', startMonth: 2, duration: 2, owner: 'Regional procurement teams', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t1'] },
  { id: 't6', phase: 'Design', name: 'Approval, exception & escalation procedures', startMonth: 3, duration: 1, owner: 'Head of procurement (Geneva)', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t2'] },
  { id: 't7', phase: 'Pilot', name: 'Supplier communication: code of conduct & onboarding pack', startMonth: 4, duration: 1, owner: 'Regional procurement teams', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t5'] },
  { id: 't8', phase: 'Pilot', name: 'Train local purchasers (pilot delegations)', startMonth: 4, duration: 2, owner: 'Training centre / LOG', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t5'] },
  { id: 't9', phase: 'Pilot', name: 'Pilot assessments in 2–3 delegations', startMonth: 4, duration: 3, owner: 'Delegation logistics coordinators', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t5'] },
  { id: 't10', phase: 'Pilot', name: 'Test routine & emergency procedures (simulation)', startMonth: 5, duration: 1, owner: 'Emergency logistics coordinator', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t6'] },
  { id: 't11', phase: 'Pilot', name: 'Corrective action plans for pilot suppliers', startMonth: 5, duration: 2, owner: 'Supplier development lead', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t7'] },
  { id: 't12', phase: 'Expansion', name: 'Roll out to additional delegations', startMonth: 7, duration: 3, owner: 'Regional procurement teams', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t9'] },
  { id: 't13', phase: 'Expansion', name: 'Risk-based audit programme (incl. remote & third-party)', startMonth: 7, duration: 3, owner: 'Quality & compliance officer', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t9'] },
  { id: 't14', phase: 'Expansion', name: 'Centralised supplier information database', startMonth: 7, duration: 2, owner: 'Information systems', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t3'] },
  { id: 't15', phase: 'Expansion', name: 'KPI monitoring dashboard live', startMonth: 9, duration: 1, owner: 'Head of procurement (Geneva)', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t14'] },
  { id: 't16', phase: 'Expansion', name: 'Strengthen cash transfer controls (merchant screening, price monitoring)', startMonth: 7, duration: 3, owner: 'EcoSec unit', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t6'] },
  { id: 't17', phase: 'Expansion', name: 'Supplier development & shared audits with peer agencies', startMonth: 8, duration: 2, owner: 'Supplier development lead', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t11'] },
  { id: 't18', phase: 'Review', name: 'Implementation evaluation & compliance review', startMonth: 10, duration: 2, owner: 'Internal audit', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t12'] },
  { id: 't19', phase: 'Review', name: 'Close outstanding corrective actions', startMonth: 10, duration: 3, owner: 'Supplier development lead', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: ['t11'] },
  { id: 't20', phase: 'Review', name: 'Policy review & refine screening/risk models', startMonth: 12, duration: 1, owner: 'Ethics & compliance', progress: 0, status: 'Not started', priority: 'High', dependsOn: ['t18'] },
];

export const DEFAULT_CAS = [
  { id: 'CA1', supplier: 'Supplier Beta (illustrative)', issue: 'Excessive overtime (labour practices rated 3)', severity: 'Major', action: 'Introduce working-hours controls; voluntary overtime policy', owner: 'Supplier development lead', dueDate: '2027-01-31', progress: 40, evidence: '', verified: false, closedDate: '' },
  { id: 'CA2', supplier: 'Supplier Beta (illustrative)', issue: 'No environmental management system', severity: 'Minor', action: 'Environmental improvement plan; wastewater permit', owner: 'Supplier development lead', dueDate: '2027-03-31', progress: 100, evidence: '', verified: false, closedDate: '' },
  { id: 'CA3', supplier: 'Supplier Delta (illustrative)', issue: 'Missing labour & environment evidence', severity: 'Major', action: 'Third-party verification visit', owner: 'Quality & compliance officer', dueDate: '2026-11-15', progress: 20, evidence: '', verified: false, closedDate: '' },
  { id: 'CA4', supplier: 'Supplier Alpha (illustrative)', issue: 'Fire exit signage', severity: 'Minor', action: 'Install signage; staff drill', owner: 'Supplier development lead', dueDate: '2026-10-31', progress: 100, evidence: 'Photos + drill log reviewed (hypothetical)', verified: true, closedDate: '2026-10-20' },
];

export function defaultCase2State() {
  return {
    blanket: { oldPrice: BLANKET.oldPrice, newPrice: BLANKET.newPrice, volume: BLANKET.annualVolume },
    dimensionWeights: Object.fromEntries(DIMENSIONS.map((d) => [d.id, d.weight])),
    thresholds: { A: 80, B: 60 },
    suppliers: JSON.parse(JSON.stringify(ILLUSTRATIVE_SUPPLIERS)),
    selectedSupplier: 'sup-beta',
    risks: JSON.parse(JSON.stringify(DEFAULT_RISKS)),
    decision: { ...DEFAULT_DECISION },
    routes: JSON.parse(JSON.stringify(DEFAULT_ROUTES)),
    routeWeights: { ...DEFAULT_ROUTE_WEIGHTS },
    kpi: { mode: 'manual', manual: defaultManualInputs(), targets: { k1: 95, k2: 95, k3: 95, k4: 90, k5: 90, k6: 100, k7: 95 }, seed: 7, imported: null, linkK1: false, linkK4: false },
    scenario: { selected: 's1', overrides: {} },
    roadmap: { startDate: '2027-01-01', tasks: JSON.parse(JSON.stringify(DEFAULT_TASKS)) },
    correctiveActions: JSON.parse(JSON.stringify(DEFAULT_CAS)),
    tab: 'overview',
  };
}

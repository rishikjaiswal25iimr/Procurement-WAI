// PROPOSED policy content for the ICRC Risk-Based Ethical Procurement Framework (REPF). Academic proposal only.

export const REPF_COMPONENTS = [
  { id: 1, name: 'Mandatory ethical screening', desc: 'Non-compensatory gate: 10 prohibitions (forced/child labour, serious human-rights abuse, conflict involvement, weapons, bribery, fraud, critical safety, undisclosed COI, serious legal breach).', tab: 'screening' },
  { id: 2, name: 'Supplier compliance assessment', desc: 'Six weighted dimensions rated 0–5 with evidence; A/B/C grading (80/60 proposed). Missing evidence → score range.', tab: 'screening' },
  { id: 3, name: 'Risk assessment', desc: '5×5 likelihood × impact, inherent and residual, with ethical-severity override.', tab: 'risk' },
  { id: 4, name: 'Commercial & operational evaluation', desc: 'Price, quality, lead time, capacity, logistics — only for suppliers passing 1–3 (as in the blanket tender: quality first, then price).', tab: 'decision' },
  { id: 5, name: 'Procurement route selection', desc: 'Routine / Emergency / Cash-transfer tracks; Exhibit 3 approval & quotation rules; documented exceptions.', tab: 'decision' },
  { id: 6, name: 'Monitoring & supplier development', desc: 'Corrective action plans, audits (on-site, remote, third-party, shared), supplier training, 7 KPIs.', tab: 'kpi' },
  { id: 7, name: 'Governance & continuous improvement', desc: 'RACI, escalation, whistle-blowing, annual policy review, peer-agency collaboration.', tab: 'implementation' },
];

export const PRINCIPLES = [
  ['Humanitarian neutrality', 'Suppliers must not take part in hostilities or supply parties to the conflict.'],
  ['Impartiality', 'Procurement decisions never favour groups; quality must be uniform to avoid tensions.'],
  ['Independence', 'Supplier relationships must not create dependence on political or commercial actors.'],
  ['Do no harm', 'Aid must not add suffering — no unsafe items, no market harm, no exploitation.'],
  ['Human rights protection', 'Respect workers\' and communities\' rights throughout the supply chain.'],
  ['Responsible labour practices', 'ILO core standards; national labour codes.'],
  ['Environmental responsibility', 'ISO 14001-referenced management; lifecycle and packaging.'],
  ['Anti-corruption', 'Zero tolerance; Code of Ethics; whistle-blowing.'],
  ['Fair competition', 'Competitive tendering; quotation rules; no collusion.'],
  ['Transparency', 'Documented decisions, exceptions and evidence.'],
  ['Supplier accountability', 'Corrective actions with deadlines; suspension and reinstatement rules.'],
  ['Beneficiary dignity', 'Choice through cash/vouchers where markets function.'],
  ['Local market protection', 'Avoid shortages and inflation for non-beneficiaries.'],
  ['Cost effectiveness', 'Value for donors — frame agreements and joint tenders.'],
  ['Operational responsiveness', 'Fast-track routes that keep ethical gates intact.'],
];

export const STANDARDS = [
  { name: 'ISO 9001', type: 'Certifiable management system', use: 'Quality management of suppliers', inCase: true },
  { name: 'ISO 14001', type: 'Certifiable management system', use: 'Environmental management', inCase: true },
  { name: 'ISO 26000', type: 'Guidance standard — NOT certifiable', use: 'Social responsibility benchmark (used by Otaegui in draft form)', inCase: true },
  { name: 'ILO conventions (child labour, forced labour, OSH, machinery safety, ergonomics)', type: 'International labour standards', use: 'Labour practice requirements in the Reference of Manufacturing Standards', inCase: true },
  { name: 'National labour codes and laws', type: 'Legal requirement', use: 'Minimum legal compliance', inCase: true },
  { name: 'ICRC General Conditions on Procurement, Code of Ethics for Procurement, Reference of Manufacturing Standards', type: 'ICRC requirements (as described in the case)', use: 'Contractual ethical obligations; whistle-blowing', inCase: true },
  { name: 'UN Guiding Principles on Business and Human Rights', type: 'Additional framework (not in case)', use: 'Human-rights due diligence and remediation logic', inCase: false },
  { name: 'OECD Due Diligence Guidance for Responsible Business Conduct', type: 'Additional framework (not in case)', use: 'Risk-based due-diligence steps', inCase: false },
];

export const REPF_POLICY = {
  title: 'Proposed ICRC Risk-Based Ethical Procurement Policy (REPF) for decentralised procurement',
  disclaimer: 'Academic proposal prepared for a course assignment. It is not an official ICRC policy.',
  sections: [
    { heading: '1. Objective', items: ['Extend the existing global ethical procurement policy to delegations, sub-delegations and offices so that local, emergency and cash-based procurement upholds humanitarian principles, human rights, labour, environmental and anti-corruption standards while remaining fast and cost-effective.'] },
    { heading: '2. Scope', items: ['All goods and services purchased at any organisational level, including emergency purchases and merchants participating in voucher programmes.', 'Unrestricted cash transfers: applies to payment partners and market monitoring, not to beneficiaries\' own purchases.'] },
    { heading: '3. Ethical principles', items: PRINCIPLES.map(([p, d]) => `${p}: ${d}`) },
    { heading: '4. Supplier obligations', items: ['Sign the ICRC Code of Ethics and General Conditions (ethical articles).', 'Comply with ILO core conventions, national labour law and the Reference of Manufacturing Standards.', 'Disclose ownership, manufacturing sites, subcontractors and any relationship with ICRC staff or parties to the conflict.', 'Allow inspections (announced or unannounced, on-site, remote or third-party).', 'Implement corrective action plans within agreed timelines.'] },
    { heading: '5. Screening requirements', items: ['Stage 1 mandatory screening for every supplier before award (rapid version permitted in emergencies; never waived).', 'Stage 2 weighted compliance matrix for suppliers above CHF 7,500 cumulative annual spend or in high-risk contexts (proposed threshold).'] },
    { heading: '6. Risk assessment requirements', items: ['Inherent and residual 5×5 scoring for each supplier/category; prohibited categories with impact ≥ 4 are at least High.', 'Critical residual risk → no approval below Geneva; High → documented mitigation plan.'] },
    { heading: '7. Procurement exceptions', items: ['Emergency exceptions may reduce quotation counts, defer full compliance assessment and accelerate approval — with written justification, cap to immediate need and post-purchase audit within 90 days.', 'No exception may waive the mandatory prohibitions, product safety or neutrality.'] },
    { heading: '8. Approval responsibilities', items: ['Historical case thresholds: Geneva approval above CHF 40,000 (delegation) and CHF 100,000 (regional centre); Geneva authorisation for local EHI sourcing.', 'Independent approver where any conflict of interest is declared.'] },
    { heading: '9. Monitoring requirements', items: ['Seven KPIs reported monthly/quarterly; risk-based audit plan; supplier database updated after each assessment.'] },
    { heading: '10. Corrective actions', items: ['Actions closed only with evidence and independent verification.', 'Grade B suppliers: corrective plan within 3 months (consistent with the frame-agreement warning period).', 'Worker-related violations: remediation for affected workers before reinstatement.'] },
    { heading: '11. Escalation', items: ['Delegation → regional procurement manager → Geneva LOG / ethics & compliance.', 'Immediate escalation for confirmed prohibitions, neutrality concerns, undisclosed COI, critical residual risk.', 'Confidential whistle-blowing channel available to staff, suppliers and workers.'] },
    { heading: '12. Periodic review', items: ['Annual review of policy, thresholds, weights and KPIs; ad hoc review after major incidents.', 'Benchmark with peer humanitarian organisations (shared standards and audits).'] },
  ],
};

export const RACI = {
  roles: ['Geneva HQ (LOG)', 'Regional procurement', 'Delegation', 'Sub-delegation', 'EcoSec', 'Procurement officer', 'Ethics & compliance', 'Independent auditor', 'Supplier'],
  rows: [
    { activity: 'Approve REPF policy & thresholds', cells: ['A', 'C', 'C', 'I', 'C', 'I', 'R', 'I', 'I'] },
    { activity: 'Maintain supplier database & A/B/C status', cells: ['A', 'R', 'C', 'I', 'I', 'C', 'C', 'I', 'I'] },
    { activity: 'Mandatory screening of local suppliers', cells: ['I', 'A', 'C', 'C', 'I', 'R', 'C', 'I', 'C'] },
    { activity: 'Weighted compliance assessment', cells: ['I', 'A', 'C', 'I', 'I', 'R', 'C', 'R', 'C'] },
    { activity: 'Emergency procurement approval', cells: ['C', 'A', 'R', 'C', 'C', 'R', 'I', 'I', 'I'] },
    { activity: 'Geneva approval above thresholds / local EHI', cells: ['A', 'R', 'R', 'I', 'C', 'I', 'C', 'I', 'I'] },
    { activity: 'Cash/voucher market & merchant assessment', cells: ['I', 'C', 'C', 'C', 'A', 'R', 'C', 'I', 'I'] },
    { activity: 'Audits (on-site / remote / third-party)', cells: ['I', 'A', 'C', 'C', 'I', 'C', 'C', 'R', 'C'] },
    { activity: 'Corrective action follow-up & verification', cells: ['I', 'A', 'C', 'C', 'I', 'R', 'C', 'R', 'R'] },
    { activity: 'Whistle-blowing & investigations', cells: ['I', 'I', 'I', 'I', 'I', 'I', 'A', 'C', 'I'] },
    { activity: 'Training of local purchasers', cells: ['A', 'R', 'C', 'C', 'I', 'I', 'C', 'I', 'I'] },
    { activity: 'KPI reporting & annual policy review', cells: ['A', 'R', 'C', 'I', 'C', 'C', 'R', 'C', 'I'] },
  ],
};

export const IMPLEMENTATION_EXTRAS = [
  ['Supplier communication & onboarding', 'Multilingual onboarding pack based on "How to do business with the ICRC"; supplier briefings at regional hubs.'],
  ['Supplier code of conduct & contractual obligations', 'Ethical articles of General Conditions in every PO/frame agreement; inspection rights; 3-month warning or cancellation clause.'],
  ['Due diligence procedures', 'Tiered by value and risk: rapid screening → full matrix → audit.'],
  ['Audit scheduling', 'Risk-based frequency (Critical/High annually; Moderate every 2 years); remote/third-party where insecure.'],
  ['Employee training', 'E-learning + regional seminars (training kits already exist per case); certification for local purchasers.'],
  ['Whistle-blowing & confidential reporting', 'External website mechanism (exists per case) extended to local languages and supplier workers.'],
  ['Escalation pathways', 'Defined in RACI; time limits (24h for neutrality/forced-labour allegations).'],
  ['Suspension & reinstatement', 'Suspend on confirmed violation; reinstate only after verified remediation and re-assessment.'],
  ['Collaboration with peers', 'Share audits and specifications with UNHCR, UNICEF, IFRC, IOM, MSF working group; joint tenders.'],
  ['Resource requirements', 'Regional ethical sourcing officers; third-party audit budget; database development (estimates to be prepared).'],
  ['Barriers & mitigation', 'Limited expertise → training; access → remote audits; cost → shared audits; urgency → pre-qualification.'],
];

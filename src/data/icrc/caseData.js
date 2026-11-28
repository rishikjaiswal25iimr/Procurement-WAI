// IMMUTABLE ORIGINAL CASE DATA — The International Committee of the Red Cross: Development of an Ethical
// Procurement Policy. Ivey Publishing, Product No. W24873 (Le Grand, Charpin & Rancourt, 2021).
// Short paraphrased facts and extracted exhibit values only; the case text is NOT reproduced.

export const CASE2_SOURCE = 'ICRC case (Ivey W24873)';

export const BLANKET = Object.freeze({ oldPrice: 4.65, newPrice: 2.86, firstOrder: 7000, annualVolume: 500000, source: 'p. 3', caseStatedSavings: 'almost CHF 900,000' });
export const CTP = Object.freeze({ from: 50, to: 150, fromYear: 2019, toYear: 2021, unit: 'CHF million', status: 'Planned (stated in 2019) — not a realised figure', source: 'p. 6' });

export const HISTORICAL_KPIS = Object.freeze([
  { id: 'local2009', label: 'Purchases made at local level by delegations', value: 53, unit: '%', year: 2009, qualifier: 'nearly', note: 'Mainly agricultural/veterinary inputs and construction materials; EHIs bought globally through traders.', source: 'p. 5' },
  { id: 'ethical2018', label: 'ICRC purchases from ethical global suppliers', value: 66, unit: '%', year: 2018, qualifier: 'about', note: 'Share of purchases (case definition; not identical to the proposed KPIs).', source: 'p. 6' },
  { id: 'ehi2018', label: 'Essential household items (EHIs) from ethical global suppliers', value: 97, unit: '%', year: 2018, qualifier: 'about', note: 'EHI share (case definition).', source: 'p. 6' },
  { id: 'catalogue', label: 'Standardised products in shared ICRC–IFRC online catalogue', value: 2400, unit: 'products', year: 2018, qualifier: 'more than', note: '', source: 'p. 5' },
  { id: 'audits', label: 'Manufacturers assessed/audited by ICRC at no cost to other organisations', value: 40, unit: 'manufacturers', year: '2015–16', qualifier: 'more than', note: '', source: 'pp. 4–5' },
  { id: 'countries', label: 'Countries with ICRC assistance', value: 100, unit: 'countries', year: 2019, qualifier: '', note: '80 countries in 2009.', source: 'pp. 1, 6' },
]);

// Exhibit 1 — Contributions 2019 (CHF '000). Slice-to-label mapping verified against the exhibit's colour legend.
export const CONTRIBUTIONS_2019 = Object.freeze([
  { name: 'Governments', value: 1582800, pct: 86.79 },
  { name: 'European Commission', value: 147300, pct: 8.08 },
  { name: 'Private sources', value: 37900, pct: 2.08 },
  { name: 'National societies', value: 29200, pct: 1.6 },
  { name: 'International & supranational organisations', value: 19300, pct: 1.06 },
  { name: 'Public sources', value: 7300, pct: 0.4 },
]);

// Exhibit 6 — number of EHI beneficiaries (data labels printed on the chart)
export const EHI_BENEFICIARIES = Object.freeze([
  { year: 2009, value: 4488102 }, { year: 2010, value: 4735328 }, { year: 2011, value: 3111486 }, { year: 2012, value: 2772750 },
  { year: 2013, value: 3466368 }, { year: 2014, value: 4263288 }, { year: 2015, value: 5608435 }, { year: 2016, value: 5498051 },
  { year: 2017, value: 5375228 }, { year: 2018, value: 5530641 }, { year: 2019, value: 4009014 },
]);

// Exhibit 6 — regional distribution of EHI beneficiaries (percent labels only; absolute bar heights are not labelled)
export const REGIONAL_SHARE = Object.freeze([
  { region: 'Africa', y2009: 36, y2019: 35 },
  { region: 'Europe & the Americas', y2009: 3, y2019: 3 },
  { region: 'Asia & the Pacific', y2009: 50, y2019: 11 },
  { region: 'Middle East & North Africa', y2009: 11, y2019: 51 },
]);

export const TIMELINE = Object.freeze([
  { year: '1863', event: 'ICRC founded by Henry Dunant.', source: 'p. 1' },
  { year: '2006', event: 'LOG threatened by high costs, inflexible logistics and uncertain quality; KYU Associés benchmarking commissioned.', source: 'p. 2' },
  { year: '2008', event: 'KYU recommends: ethical procurement; balance local vs global sourcing; identify surge suppliers. Otaegui hired.', source: 'p. 2' },
  { year: '2009', event: 'Blanket pilot from Delhi; frame agreements with two Indian manufacturers; first order 7,000 blankets at CHF 2.86 (from 4.65).', source: 'pp. 2–3, Exh. 5' },
  { year: '2010', event: 'Emergency stockpiles pre-positioned (Abidjan, Amman, Kuala Lumpur); working-condition & environmental articles added to purchasing conditions.', source: 'Exh. 5' },
  { year: '2011', event: 'Lifecycle analysis of relief items; inter-agency quality, social & environmental procurement working group created.', source: 'p. 4, Exh. 5' },
  { year: '2012', event: 'Global supply chain management centralised in Satigny; cash transfer programming introduced by EcoSec.', source: 'p. 5, Exh. 5' },
  { year: '2014', event: 'Stockpiles in Panama and Peshawar; environmental aspects of policy strengthened.', source: 'Exh. 5' },
  { year: '2016', event: 'Reference of Manufacturing Standards for Relief Items Production; "How to do business with the ICRC" guidelines.', source: 'p. 4, Exh. 5' },
  { year: '2017', event: 'Joint requests for tenders with other humanitarian organisations; general conditions updated.', source: 'p. 5, Exh. 5' },
  { year: '2018', event: 'Shared online catalogue with IFRC (2,400+ products); ~66% of purchases and ~97% of EHIs from ethical global suppliers.', source: 'pp. 5–6, Exh. 5' },
  { year: '2019', event: 'Otaegui retiring; challenge: extend the policy to delegations/sub-delegations for emergencies and cash transfer programmes.', source: 'p. 1, p. 6' },
]);

// Exhibit 3 — decision structure (historical rules, 2009-era case description)
export const EXHIBIT3 = Object.freeze({
  delegationGenevaAbove: 40000,
  regionalCentreGenevaAbove: 100000,
  localNoQuoteBelow: 2000,
  localQuoteRecommendedUpTo: 7500,
  localThreeQuotesUpTo: 40000,
  tenderMinSuppliers: 3,
  criteria: ['Total amount to be spent', 'Customs constraints', 'Market situation and local analysis', 'Lead time and product quality', 'Logistics infrastructure (warehouse, fleet)', 'Tendering: minimum of three suppliers'],
  localEhiNeedsGeneva: true,
  source: 'Exhibit 3; p. 5 (Geneva had to authorise local EHI sourcing in emergencies)',
});

export const FRAME_AGREEMENT = Object.freeze([
  { clause: 'Duration', detail: 'Two-year agreement, extendable by two years; validity subject to quality, social & environmental audit.', source: 'p. 3; Exh. 4 Art. 2' },
  { clause: 'Quality', detail: 'Quality scrupulously maintained; inspections at any time (24h notice at seller premises); AQL-based internal QC.', source: 'p. 3; Exh. 4 Art. 5' },
  { clause: 'Reserved stock', detail: 'About one full container load consigned at supplier, shippable within 48 hours.', source: 'p. 3; Exh. 4 Art. 6' },
  { clause: 'Price', detail: 'Tender price guaranteed for two years (fixed price).', source: 'p. 3; Exh. 4' },
  { clause: 'Use by others', detail: 'National Red Cross/Red Crescent Societies and IFRC may buy on the same terms.', source: 'Exh. 4 Art. 7' },
  { clause: 'Ethical purchasing', detail: 'Working-condition articles apply; breaches → 3-month improvement warning or immediate cancellation depending on gravity.', source: 'Exh. 4 Art. 9.3' },
]);

export const SUPPLIER_EVAL_PRACTICE = Object.freeze([
  'Corporate social performance against draft ISO 26000 guidance',
  'Working conditions against International Labour Organization (ILO) standards',
  'Environmental management (ISO 14001) and quality management (ISO 9001)',
  'Production capacity, financial strength and compliance with ICRC specifications',
  'Grade A (good), B (requires improvement), C (not acceptable)',
  'Samples tested by independent labs; shortlisted suppliers audited by UL LLC with ICRC staff present',
  'Corrective action plan + training; progress monitored during site visits',
  'Neutrality: no involvement in conflict or in production of land mines/weapons',
]);

export const CHALLENGES = Object.freeze([
  { id: 'surge', name: 'Emergency demand surges', evidence: 'Growing number of emergencies (urban conflict, climate-driven disasters) increases unplanned needs.', source: 'p. 5', ethical: 2, operational: 5 },
  { id: 'stock', name: 'Insufficient ready-to-ship and regional stocks', evidence: 'Ready-to-ship supplier quantities and hub stocks insufficient for sudden needs.', source: 'p. 6', ethical: 2, operational: 5 },
  { id: 'traders', name: 'Dependence on traders and intermediaries', evidence: 'EHIs were bought mainly through traders with no assurance of responsible sources.', source: 'pp. 2, 5', ethical: 4, operational: 3 },
  { id: 'trace', name: 'Limited supply chain traceability', evidence: 'No way to ensure items came from responsible sources when bought via traders.', source: 'p. 2', ethical: 5, operational: 3 },
  { id: 'identify', name: 'Difficulty identifying local ethical suppliers', evidence: 'Local purchasers struggle to find ethical suppliers in their regions.', source: 'p. 6', ethical: 4, operational: 4 },
  { id: 'access', name: 'Factory visits impossible in insecure areas', evidence: 'Security constraints restrict staff movement.', source: 'p. 6', ethical: 4, operational: 3 },
  { id: 'auditcost', name: 'Cost and time of audits and corrective plans', evidence: 'Assessments and corrective action plans are costly and time consuming.', source: 'p. 6', ethical: 3, operational: 4 },
  { id: 'skills', name: 'Low policy awareness and expertise locally', evidence: 'Many local purchasers unaware of the policy and lack expertise to enforce it.', source: 'p. 6', ethical: 4, operational: 4 },
  { id: 'inconsistent', name: 'Inconsistent local implementation', evidence: 'Policy integrated at global level but not adapted at sub-organisational levels.', source: 'p. 1, p. 6', ethical: 4, operational: 3 },
  { id: 'neutrality', name: 'Threats to neutrality and impartiality', evidence: 'Uneven quality can fuel community tensions; factory owners must not be involved in the conflict.', source: 'pp. 2, 6', ethical: 5, operational: 3 },
  { id: 'market', name: 'Local market shortages and price inflation', evidence: 'Local EHI buying can reduce availability for non-beneficiaries and raise costs.', source: 'p. 5', ethical: 4, operational: 3 },
  { id: 'ctp', name: 'Reduced visibility under cash transfer programmes', evidence: 'CTP prevents control over origin, quality, manufacturing conditions and trader margins.', source: 'p. 5', ethical: 5, operational: 2 },
  { id: 'quality', name: 'Quality failures and replacement', evidence: 'Undependable quality caused premature deterioration and repeat needs, contravening "do no harm".', source: 'p. 2', ethical: 4, operational: 4 },
]);

export const STAKEHOLDERS = Object.freeze([
  { id: 'beneficiaries', name: 'Humanitarian beneficiaries', interest: 'Timely, safe, durable, dignified assistance; choice under CTP.', concern: 'Poor-quality items, delays, tension from uneven aid.', conflict: 'Speed vs ethical verification.', influence: 2, impact: 5 },
  { id: 'communities', name: 'Local communities (non-beneficiaries)', interest: 'Stable local prices and availability; local jobs.', concern: 'Shortages and inflation from local buying/CTP.', conflict: 'Local sourcing benefits vs market disruption.', influence: 2, impact: 4 },
  { id: 'workers', name: 'Supplier workers', interest: 'Safe conditions, fair wages, no forced/child labour.', concern: 'Abrupt termination of contracts after violations harming livelihoods.', conflict: 'Low price pressure vs labour standards.', influence: 1, impact: 5 },
  { id: 'suppliers', name: 'Suppliers & local businesses', interest: 'Fair access to tenders, predictable volumes, capacity building.', concern: 'Audit costs, compliance burden, payment terms.', conflict: 'Compliance cost vs competitiveness.', influence: 3, impact: 4 },
  { id: 'donors', name: 'Donors (mainly governments)', interest: 'Cost-effectiveness, accountability, reputational safety.', concern: 'Scandals in the supply chain; inefficiency.', conflict: 'Lowest cost vs responsible sourcing.', influence: 5, impact: 3 },
  { id: 'hq', name: 'ICRC headquarters (Geneva / LOG)', interest: 'Consistent policy, neutrality, value for money.', concern: 'Losing control over decentralised buying.', conflict: 'Central control vs field agility.', influence: 5, impact: 4 },
  { id: 'regional', name: 'Regional procurement teams', interest: 'Prequalified supplier pools, clear rules.', concern: 'Workload of assessments.', conflict: 'Coverage vs depth of due diligence.', influence: 4, impact: 4 },
  { id: 'delegations', name: 'Delegations & sub-delegations', interest: 'Fast procurement close to needs.', concern: 'Approval delays, lack of tools and expertise.', conflict: 'Lead time vs compliance steps.', influence: 3, impact: 5 },
  { id: 'ecosec', name: 'Economic Security (EcoSec) unit', interest: 'Effective relief, livelihoods and CTP.', concern: 'Supply gaps, market failure.', conflict: 'Beneficiary autonomy vs control of goods.', influence: 4, impact: 4 },
  { id: 'auditors', name: 'Independent auditors (e.g., third-party inspectors)', interest: 'Access, independence, clear standards.', concern: 'Collusion risk; inaccessible sites.', conflict: 'Audit depth vs cost.', influence: 3, impact: 2 },
  { id: 'peers', name: 'Other humanitarian organisations', interest: 'Shared standards, joint tenders, audit sharing.', concern: 'Free-riding, inconsistent standards.', conflict: 'Collaboration vs competition for suppliers/donations.', influence: 3, impact: 3 },
]);

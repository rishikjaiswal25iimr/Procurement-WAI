// PROPOSED ANALYTICAL ASSUMPTIONS (Case 1). Everything in this file is NOT case data unless it is copied
// from caseData.js. Hypothetical values are clearly labelled and fully editable in the application.
import { CASE1_CRITERIA, CASE1_SUPPLIERS, CASE1_THRESHOLD } from './caseData.js';

export const CASE1_SCENARIOS = Object.freeze([
  { id: 'original', name: 'Original case', weights: { delivery: 30, quality: 30, terms: 10, support: 10, price: 20 }, kind: 'case', rationale: 'Derived from the case\'s 3:3:1:1:2 relative importance.' },
  { id: 'cost', name: 'Cost leadership', weights: { delivery: 20, quality: 20, terms: 10, support: 10, price: 40 }, kind: 'assumption', rationale: 'Margin pressure from cable-provider bundling makes purchase price the dominant concern.' },
  { id: 'quality', name: 'Quality first', weights: { delivery: 20, quality: 50, terms: 5, support: 15, price: 10 }, kind: 'assumption', rationale: 'Sensor failures in a security product create liability and brand damage.' },
  { id: 'delivery', name: 'Delivery first', weights: { delivery: 50, quality: 20, terms: 5, support: 15, price: 10 }, kind: 'assumption', rationale: 'Rapid demand growth makes supply continuity and on-time delivery critical.' },
  { id: 'service', name: 'Service & flexibility', weights: { delivery: 20, quality: 20, terms: 15, support: 35, price: 10 }, kind: 'assumption', rationale: 'Smart-home integration increases the need for technical support and flexible terms.' },
]);

// Carter's 10C model mapped to the case (qualitative — no fabricated scores for real suppliers)
export const CASE1_MISSING_CRITERIA = Object.freeze([
  { id: 'capacity', name: 'Production capacity', tenC: 'Capacity', why: 'Roberts\' possible capacity shortfall is the stated trigger for the whole review.', evidence: 'Qualitative only — "might not be able to meet the projected increase in demand" (p. 2). No figures for any vendor.', info: 'Annual capacity, current utilisation, ramp-up time, expansion plans.', impact: 'High — could make the top-scored vendor infeasible as a sole source.', action: 'Capacity audit and written capacity commitments in contracts.' },
  { id: 'financial', name: 'Financial stability', tenC: 'Cash', why: 'A failing supplier is a continuity risk regardless of its ratings.', evidence: 'None in the case.', info: 'Audited financials, credit rating, customer concentration.', impact: 'Medium–High — could disqualify an otherwise qualified vendor.', action: 'Credit check before awarding any volume.' },
  { id: 'continuity', name: 'Supply continuity / BCP', tenC: 'Control of process', why: 'Single-site suppliers expose Jilltronics to disruptions.', evidence: 'None in the case.', info: 'Number of plants, BCP documentation, recovery-time objectives.', impact: 'Medium.', action: 'Request BCP; include continuity clauses.' },
  { id: 'technology', name: 'Technological capability', tenC: 'Competency', why: 'Market moving to wireless, automation and remote monitoring (p. 1).', evidence: 'Market trend evidence only; no vendor-level evidence.', info: 'Product roadmap, R&D spend, wireless/IoT compatibility.', impact: 'Medium — matters for long-term frame agreements.', action: 'Technical qualification and roadmap review.' },
  { id: 'consistency', name: 'Quality consistency', tenC: 'Consistency', why: 'Quality rating is a point judgment; variability matters for security sensors.', evidence: 'Quality ratings only (Exhibit 1).', info: 'Defect PPM trend, ISO 9001 status, SPC data.', impact: 'Medium.', action: 'Trial lots with incoming inspection.' },
  { id: 'scalability', name: 'Scalability', tenC: 'Capacity', why: 'Demand is growing; vendors must scale with it.', evidence: 'None.', info: 'Lead time to add capacity, capital plans.', impact: 'Medium.', action: 'Scenario-based capacity commitments.' },
  { id: 'compliance', name: 'Regulatory compliance', tenC: 'Clean', why: 'Electronic sensors face safety, RoHS-type and radio regulations.', evidence: 'None.', info: 'Certifications, test reports.', impact: 'Low–Medium — usually a pass/fail gate.', action: 'Treat as a qualification gate, not a weighted criterion.' },
  { id: 'communication', name: 'Communication effectiveness', tenC: 'Communication', why: 'Multi-sourcing increases coordination needs (CEO concern, p. 1).', evidence: 'Support rating partially captures this.', info: 'EDI/portal capability, responsiveness.', impact: 'Low–Medium.', action: 'Include in supplier onboarding assessment.' },
  { id: 'concentration', name: 'Supplier concentration risk', tenC: 'Control of process', why: '100% dependence on Roberts today.', evidence: 'Case fact (p. 2).', info: 'Allocation shares (computed in the Cost & Sourcing tab).', impact: 'High — measured by HHI at portfolio level, not per supplier.', action: 'Measure at portfolio level (HHI) rather than as a vendor rating.' },
  { id: 'geography', name: 'Geographic & logistics exposure', tenC: 'Cost', why: 'Distance affects lead time, transport cost and disruption risk.', evidence: 'None — vendor locations not given.', info: 'Plant locations, Incoterms, transit times.', impact: 'Medium.', action: 'Collect in RFI and include in TCO.' },
  { id: 'culture', name: 'Cultural / strategic fit', tenC: 'Culture & Commitment', why: 'Long-term partnership with a growing firm requires commitment.', evidence: 'None.', info: 'Willingness to sign multi-year agreements, account management.', impact: 'Low–Medium.', action: 'Assess during negotiations.' },
]);

const caps = { roberts: 90000, williams: 40000, sg: 50000, builtright: 60000 };

export function defaultCase1State() {
  return {
    configuration: 'active', // 'active' | 'original' | `scenario:<id>`
    criteria: CASE1_CRITERIA.map((c) => ({
      id: c.id,
      name: c.name,
      isCase: true,
      weight: (c.relImportance / 10) * 100,
      relImportance: c.relImportance,
      scale: { type: 'rating' },
    })),
    suppliers: CASE1_SUPPLIERS.map((s) => ({ id: s.id, name: s.name, isCase: true, incumbent: s.incumbent, ratings: { ...s.ratings }, unitCost: s.unitCost })),
    threshold: CASE1_THRESHOLD,
    useCostScoreModel: false, // optional alternative model: replace Price rating with normalised unit cost
    locks: {},
    savedScenarios: [],
    sensitivity: { criterion: 'delivery', currentWeight: null, twoWayA: 'delivery', twoWayB: 'quality', twoWayStep: 2 },
    capacity: {
      baseDemand: 100000, growth: 20, buffer: 10,
      caps: { ...caps },
      note: 'All capacity and demand values are HYPOTHETICAL — the case gives no figures.',
    },
    cost: {
      mode: 'purchase', // 'purchase' | 'tco'
      volume: 100000, // hypothetical annual sensors
      perUnit: {
        roberts: { transport: 0.25, quality: 0.3, inventory: 0.15 },
        williams: { transport: 0.25, quality: 0.3, inventory: 0.15 },
        sg: { transport: 0.25, quality: 0.3, inventory: 0.15 },
        builtright: { transport: 0.25, quality: 0.3, inventory: 0.15 },
      },
      disruption: { prob: { roberts: 0.15, williams: 0.15, sg: 0.15, builtright: 0.15 }, lossPerUnit: 6, absorb: 0.6 },
      mgmtCostPerSupplier: 15000,
      onboardingPerNewSupplier: 10000,
      amortYears: 3,
      userAllocation: { roberts: 50, williams: 10, sg: 40, builtright: 0 },
    },
    optimization: {
      objective: 'minCost', // minCost | minTco | maxScore | minCostAtPerf
      qualifiedOnly: true,
      useCapacity: true,
      maxShareOn: true, maxShare: 60,
      minPerf: 74,
      minDelivery: 0,
      minQuality: 0,
      minActive: 1,
      minActiveShare: 5,
      moq: {},
      frontierSteps: 16,
    },
    monteCarlo: { n: 5000, seed: 2026, kappa: 60, ratingSd: 0, capacityEnabled: false, robertsCapMin: 60, robertsCapMax: 110 },
    tab: 'overview',
  };
}

export const SUPPLIER_COLORS = {
  roberts: '#257de0',
  sg: '#f47230',
  williams: '#00b894',
  builtright: '#6a4ce2',
};
export const EXTRA_COLORS = ['#ee7fac', '#008a17', '#f2a600', '#ec4647'];
export function supplierColor(id, index = 0) {
  return SUPPLIER_COLORS[id] || EXTRA_COLORS[index % EXTRA_COLORS.length];
}

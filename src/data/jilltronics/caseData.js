// IMMUTABLE ORIGINAL CASE DATA — Jilltronics Security Systems: Vendor Selection Using Multi-Factor Analysis
// Ivey Publishing, Product No. W16142 (Owen Hall & Kenneth Ko, 2016). Only the analytical inputs and
// short paraphrased facts needed for the models are recorded here — the case text itself is NOT reproduced.

export const CASE1_SOURCE = 'Jilltronics case (Ivey W16142)';

export const CASE1_CRITERIA = Object.freeze([
  { id: 'delivery', name: 'Delivery', relImportance: 3, source: 'p. 2 (relative importance) / Exhibit 1 (ratings)' },
  { id: 'quality', name: 'Quality', relImportance: 3, source: 'p. 2 / Exhibit 1' },
  { id: 'terms', name: 'Terms', relImportance: 1, source: 'p. 2 / Exhibit 1' },
  { id: 'support', name: 'Support', relImportance: 1, source: 'p. 2 / Exhibit 1' },
  { id: 'price', name: 'Price', relImportance: 2, source: 'p. 2 / Exhibit 1' },
]);

// Exhibit 1 preference matrix (0–100 performance ratings assigned by Scheer's technical staff
// based on previous performance) + actual unit cost in US$.
export const CASE1_SUPPLIERS = Object.freeze([
  { id: 'roberts', name: 'Roberts', ratings: { delivery: 90, quality: 80, terms: 50, support: 70, price: 70 }, unitCost: 10, incumbent: true },
  { id: 'williams', name: 'Williams', ratings: { delivery: 80, quality: 75, terms: 70, support: 60, price: 65 }, unitCost: 12, incumbent: false },
  { id: 'sg', name: 'S&G', ratings: { delivery: 85, quality: 75, terms: 60, support: 90, price: 65 }, unitCost: 11, incumbent: false },
  { id: 'builtright', name: 'Builtright', ratings: { delivery: 50, quality: 70, terms: 50, support: 70, price: 75 }, unitCost: 9, incumbent: false },
]);

export const CASE1_THRESHOLD = 70; // p. 2 — minimum weighted score to qualify as a supplier

export const CASE1_FACTS = Object.freeze([
  { id: 'f1', category: 'Business context', fact: 'Regional home-security company headquartered in Phoenix, Arizona; sales approaching US$100 million; EBIT expected around 20% next year.', source: 'p. 2', type: 'case' },
  { id: 'f2', category: 'Business problem', fact: 'All security sensors historically bought from Roberts Inc.; recent information suggests Roberts may not be able to meet the projected increase in demand.', source: 'p. 2', type: 'case-qualitative' },
  { id: 'f3', category: 'Board mandate', fact: 'CEO wants a more analytical supply-chain strategy that might expand the vendor base, while noting the risk of managing multiple suppliers.', source: 'p. 1', type: 'case-qualitative' },
  { id: 'f4', category: 'Method', fact: 'Chief analytics officer Nancy Scheer chose multi-factor analysis: criteria, ratings and relative weights combined into a weighted average.', source: 'p. 2', type: 'case' },
  { id: 'f5', category: 'Alternatives', fact: 'Three additional candidate suppliers (Williams, S&G, Builtright) identified from an industry best-practice review.', source: 'p. 2', type: 'case' },
  { id: 'f6', category: 'Criteria', fact: 'Five criteria (Delivery, Quality, Terms, Support, Price) chosen from discussions with colleagues.', source: 'p. 2', type: 'case' },
  { id: 'f7', category: 'Weights (managerial preference)', fact: 'Delivery and Quality are 3× as important as Terms or Support; Price is 2× as important as Terms or Support.', source: 'p. 2', type: 'case-judgment' },
  { id: 'f8', category: 'Ratings (managerial judgment)', fact: 'Each vendor rated 0–100 on each criterion by technical staff based on previous performance — these are judgments, not measured KPIs.', source: 'p. 2 / Exhibit 1', type: 'case-judgment' },
  { id: 'f9', category: 'Qualification rule', fact: 'Minimum weighted score of 70 for a vendor to qualify.', source: 'p. 2', type: 'case-rule' },
  { id: 'f10', category: 'Allocation rule', fact: 'Orders allocated to qualified vendors by the sum-of-the-digits formula (e.g., two qualified vendors → 2/3 and 1/3).', source: 'p. 2', type: 'case-rule' },
  { id: 'f11', category: 'Planned analyses', fact: 'Scheer planned a sensitivity analysis on key parameters (e.g., factor weights) and an assessment of benefits and costs.', source: 'p. 2', type: 'case' },
  { id: 'f12', category: 'Actual prices', fact: 'Unit cost: Roberts $10, Williams $12, S&G $11, Builtright $9.', source: 'Exhibit 1', type: 'case' },
  { id: 'f13', category: 'Market context', fact: 'US home-security market projected near US$50 billion by 2020; trends: automation, video surveillance, remote monitoring, wireless.', source: 'p. 1', type: 'case' },
]);

export const CASE1_MISSING_INFO = Object.freeze([
  { item: 'Supplier production capacity (units/year)', why: 'The central risk is Roberts\' capacity, yet no capacity figure is given for any vendor.', action: 'Request capacity statements, utilisation and expansion plans; conduct site visits.' },
  { item: 'Forecast sensor demand', why: 'Shortfall cannot be sized without a demand forecast and growth rate.', action: 'Obtain a 3-year demand forecast from sales/operations.' },
  { item: 'Annual purchase volume', why: 'Needed to convert unit-cost premiums into annual spend.', action: 'Pull last 12 months of sensor purchase history.' },
  { item: 'Measured on-time delivery, defect and return rates', why: 'Exhibit 1 ratings are judgments; objective KPIs would validate them.', action: 'Request OTIF/PPM data and references; run trial orders.' },
  { item: 'Definition of "Terms" and "Price" ratings', why: 'Price rating is not a simple transform of unit cost (Williams $12 and S&G $11 both rated 65).', action: 'Document the rating rubric to avoid double-counting cost.' },
  { item: 'Supplier financial stability', why: 'Multi-sourcing to a financially weak vendor adds rather than removes risk.', action: 'Credit reports, audited financials.' },
  { item: 'Logistics, location and lead times', why: 'Affects transport cost, inventory and disruption exposure.', action: 'Collect plant locations and quoted lead times.' },
  { item: 'Switching / onboarding and supplier-management costs', why: 'The CEO flagged the cost of managing multiple suppliers, but no figure is provided.', action: 'Estimate qualification, tooling, audit and SRM staffing costs.' },
  { item: 'Product compatibility / technology roadmap', why: 'Sensors must integrate with Jilltronics\' systems and smart-home trends.', action: 'Technical qualification tests and roadmap review.' },
]);

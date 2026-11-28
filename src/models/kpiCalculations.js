// Seven proposed KPIs for monitoring the ethical procurement policy.
import { mulberry32 } from './math.js';

export const KPIS = Object.freeze([
  { id: 'k1', name: 'Supplier compliance rate', short: 'Compliance', numerator: 'Assessed suppliers that are compliant (Grade A and mandatory screening cleared, i.e. fully approved)', denominator: 'Total assessed suppliers (all grades and statuses)', unit: '%', target: 95, frequency: 'Quarterly', owner: 'Regional procurement manager', source: 'Supplier database / REPF assessments', definition: 'Share of assessed suppliers that are fully compliant. Conditional (Grade B) suppliers are reported separately and do NOT count as compliant.', action: 'Prioritise corrective action plans for Grade B suppliers; replace persistent Grade C suppliers.' },
  { id: 'k2', name: 'Ethical sourcing coverage', short: 'Screening coverage', numerator: 'Procurement transactions that completed required ethical screening', denominator: 'Total in-scope procurement transactions', unit: '%', target: 95, frequency: 'Monthly', owner: 'Delegation logistics coordinator', source: 'ERP purchase orders + screening checklist', definition: 'Share of transactions for which the mandatory screening required for their value/route was completed before award. Mandatory screening applies to ALL in-scope transactions.', action: 'Block PO release without a screening record; retrain delegations below target.' },
  { id: 'k3', name: 'Supplier audit completion rate', short: 'Audit completion', numerator: 'Scheduled audits completed (on-site, third-party or approved remote)', denominator: 'Audits due in the period', unit: '%', target: 95, frequency: 'Quarterly', owner: 'Quality & compliance officer', source: 'Audit schedule', definition: 'Execution of the risk-based audit plan.', action: 'Use third-party/remote audits or shared humanitarian audit records where access is restricted.' },
  { id: 'k4', name: 'Corrective action closure rate', short: 'CAP closure', numerator: 'Corrective actions closed AND verified within the required timeline', denominator: 'Corrective actions due in the period', unit: '%', target: 90, frequency: 'Monthly', owner: 'Supplier development lead', source: 'Corrective action tracker', definition: 'Timely, verified closure of supplier non-conformities (self-reported progress is not closure).', action: 'Escalate overdue critical actions; consider suspension per frame agreement (3-month warning).' },
  { id: 'k5', name: 'Sustainable procurement spend', short: 'Sustainable spend', numerator: 'In-scope spend meeting sustainability requirements', denominator: 'Total in-scope procurement spend', unit: '%', target: 90, frequency: 'Quarterly', owner: 'Head of procurement (Geneva)', source: 'Spend analytics', definition: 'Spend qualifies when the supplier is Grade A/B with screening cleared AND has ISO 14001 or an approved environmental plan AND the item meets ICRC specifications.', action: 'Shift spend to qualifying frame agreements; supplier development for local suppliers.' },
  { id: 'k6', name: 'Emergency procurement compliance', short: 'Emergency compliance', numerator: 'Emergency transactions that completed mandatory ethical screening', denominator: 'Applicable emergency transactions', unit: '%', target: 100, frequency: 'Monthly (per emergency)', owner: 'Emergency logistics coordinator', source: 'Emergency procurement log', definition: 'Confirms that urgency never bypasses fundamental ethical prohibitions.', action: 'Root-cause review of every non-compliant emergency purchase; refresher training.' },
  { id: 'k7', name: 'On-time emergency delivery', short: 'Emergency OTD', numerator: 'Emergency orders delivered by the required date', denominator: 'Emergency orders due', unit: '%', target: 95, frequency: 'Monthly (per emergency)', owner: 'Emergency logistics coordinator', source: 'Delivery records', definition: 'Balances KPI 6: ethics must not come at the cost of responsiveness.', action: 'Pre-qualify more local suppliers; increase reserved stock in frame agreements.' },
]);

/** KPI value with validation. Returns { value|null, status, error }. */
export function computeKpi(num, den, target) {
  const n = Number(num);
  const d = Number(den);
  if (num === '' || den === '' || num == null || den == null || Number.isNaN(n) || Number.isNaN(d)) return { value: null, status: 'Missing data', error: null };
  if (n < 0 || d < 0) return { value: null, status: 'Invalid', error: 'Values cannot be negative.' };
  if (d === 0) return { value: null, status: 'Not applicable', error: null };
  if (n > d) return { value: null, status: 'Invalid', error: 'Numerator cannot exceed denominator.' };
  const value = (n / d) * 100;
  const variance = value - target;
  const status = value >= target - 1e-9 ? 'On target' : value >= target - 10 ? 'Near target' : 'Below target';
  return { value, variance, status, error: null };
}

export function defaultManualInputs() {
  return { k1: { num: 18, den: 24 }, k2: { num: 432, den: 450 }, k3: { num: 11, den: 14 }, k4: { num: 23, den: 30 }, k5: { num: 6.1, den: 8.4 }, k6: { num: 57, den: 60 }, k7: { num: 58, den: 60 } };
}

/** Explicitly SYNTHETIC monthly monitoring dataset (reproducible by seed) — illustrates implementation ramp-up. */
export function syntheticDataset(seed = 7, months = 12) {
  const rng = mulberry32(seed);
  const rows = [];
  for (let m = 1; m <= months; m++) {
    const ramp = Math.min(1, 0.55 + 0.04 * m); // improvement over the 12-month roadmap
    const jitter = () => (rng() - 0.5) * 0.08;
    const pick = (den, p) => Math.max(0, Math.min(den, Math.round(den * Math.min(1, Math.max(0, p)))));
    const suppliers = 20 + Math.round(rng() * 8);
    const tx = 300 + Math.round(rng() * 120);
    const auditsDue = 3 + Math.round(rng() * 3);
    const capDue = 6 + Math.round(rng() * 6);
    const spend = 5 + rng() * 3;
    const emerg = 15 + Math.round(rng() * 20);
    rows.push({
      month: `M${String(m).padStart(2, '0')}`,
      k1_num: pick(suppliers, ramp * 0.95 + jitter()), k1_den: suppliers,
      k2_num: pick(tx, ramp * 1.02 + jitter()), k2_den: tx,
      k3_num: pick(auditsDue, ramp + jitter()), k3_den: auditsDue,
      k4_num: pick(capDue, ramp * 0.92 + jitter()), k4_den: capDue,
      k5_num: Math.round(spend * Math.min(1, ramp * 0.97 + jitter()) * 100) / 100, k5_den: Math.round(spend * 100) / 100,
      k6_num: pick(emerg, ramp * 1.05 + jitter()), k6_den: emerg,
      k7_num: pick(emerg, 0.86 + jitter()), k7_den: emerg,
    });
  }
  return rows;
}

export function aggregateDataset(rows) {
  const out = {};
  KPIS.forEach((k) => {
    out[k.id] = { num: rows.reduce((a, r) => a + (Number(r[`${k.id}_num`]) || 0), 0), den: rows.reduce((a, r) => a + (Number(r[`${k.id}_den`]) || 0), 0) };
  });
  return out;
}

export const CSV_TEMPLATE_HEADER = ['month', ...KPIS.flatMap((k) => [`${k.id}_num`, `${k.id}_den`])];

export function parseKpiCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw new Error('CSV must have a header and at least one data row.');
  const header = lines[0].split(',').map((h) => h.trim());
  const missing = CSV_TEMPLATE_HEADER.filter((h) => !header.includes(h));
  if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`);
  return lines.slice(1).map((line, idx) => {
    const cells = line.split(',').map((c) => c.trim());
    const row = {};
    header.forEach((h, i) => { row[h] = h === 'month' ? cells[i] : Number(cells[i]); });
    KPIS.forEach((k) => {
      const n = row[`${k.id}_num`];
      const d = row[`${k.id}_den`];
      if (Number.isNaN(n) || Number.isNaN(d)) throw new Error(`Row ${idx + 2}: ${k.id} values must be numeric.`);
      if (n > d) throw new Error(`Row ${idx + 2}: ${k.id} numerator exceeds denominator.`);
      if (n < 0 || d < 0) throw new Error(`Row ${idx + 2}: negative values not allowed.`);
    });
    return row;
  });
}

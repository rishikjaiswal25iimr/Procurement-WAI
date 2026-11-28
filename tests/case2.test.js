import { describe, it, expect } from 'vitest';
import { defaultCase2State, SCENARIOS } from '../src/data/icrc/assumptions.js';
import { blanketSavings, ctpExpansion, computeCase2, runPolicyScenario } from '../src/models/case2Engine.js';
import { complianceScore, gradeFor, assessSupplier, mandatoryScreening, SCREENING_QUESTIONS } from '../src/models/ethicalScreening.js';
import { riskScore, classify, effectiveLevel } from '../src/models/riskAssessment.js';
import { computeKpi, parseKpiCsv, CSV_TEMPLATE_HEADER, syntheticDataset } from '../src/models/kpiCalculations.js';
import { quotationRule, approvalRule, runDecisionEngine } from '../src/models/procurementDecision.js';
import { correctiveActionStatus, scheduleRoadmap } from '../src/models/implementation.js';
import { DEFAULT_DECISION, DEFAULT_TASKS } from '../src/data/icrc/assumptions.js';

const W = { hr: 20, labour: 20, corruption: 15, env: 15, neutrality: 15, traceability: 15 };
const allOk = Object.fromEntries(SCREENING_QUESTIONS.map((q) => [q.id, { status: 'verified' }]));

describe('Case evidence', () => {
  it('blanket reduction 38.4946% and CHF 895,000', () => {
    const b = blanketSavings({ oldPrice: 4.65, newPrice: 2.86, volume: 500000 });
    expect(b.pctReduction * 100).toBeCloseTo(38.4946, 3);
    expect(b.annualSaving).toBeCloseTo(895000, 6);
  });
  it('CTP planned expansion = 200%', () => { expect(ctpExpansion().pct).toBeCloseTo(2, 12); });
});

describe('Compliance scoring', () => {
  it('weights sum to 100; max score 100', () => {
    expect(Object.values(W).reduce((a, b) => a + b, 0)).toBe(100);
    expect(complianceScore({ hr: 5, labour: 5, corruption: 5, env: 5, neutrality: 5, traceability: 5 }, W).score).toBeCloseTo(100, 10);
  });
  it('4,3,4,3,5,4 → 76 → Grade B', () => {
    const c = complianceScore({ hr: 4, labour: 3, corruption: 4, env: 3, neutrality: 5, traceability: 4 }, W);
    expect(c.score).toBeCloseTo(76, 10);
    expect(gradeFor(c.score)).toBe('B');
    expect(gradeFor(80)).toBe('A');
    expect(gradeFor(59.99)).toBe('C');
  });
  it('confirmed critical violation overrides a perfect score', () => {
    const a = assessSupplier({ ratings: { hr: 5, labour: 5, corruption: 5, env: 5, neutrality: 5, traceability: 5 }, screening: { ...allOk, forced: { status: 'confirmed' } }, residualRisk: 'low' }, W);
    expect(a.compliance.score).toBeCloseTo(100, 10);
    expect(a.status).toBe('rejected');
    expect(a.screening.actions.join(' ')).toMatch(/remediation/i);
  });
  it('missing mandatory evidence prevents approval', () => {
    const a = assessSupplier({ ratings: { hr: 5, labour: 5, corruption: 5, env: 5, neutrality: 5, traceability: 5 }, screening: { ...allOk, child: { status: 'unavailable' } }, residualRisk: 'low' }, W);
    expect(a.status).toBe('pending');
  });
  it('missing ratings produce a range, not a grade', () => {
    const c = complianceScore({ hr: 4, labour: null, corruption: 4, env: null, neutrality: 4, traceability: 3 }, W);
    expect(c.score).toBeNull();
    expect(c.upper - c.lower).toBeCloseTo(35, 10);
  });
  it('N/A without justification is treated as unavailable', () => {
    const s = mandatoryScreening({ ...allOk, weapons: { status: 'na', note: '' } });
    expect(s.outcome).toBe('pending');
  });
  it('critical residual risk blocks approval despite Grade A', () => {
    const a = assessSupplier({ ratings: { hr: 5, labour: 5, corruption: 5, env: 5, neutrality: 5, traceability: 5 }, screening: allOk, residualRisk: 'critical' }, W);
    expect(a.status).toBe('escalate');
  });
});

describe('Risk model', () => {
  it('5×5 = 25 critical; thresholds', () => {
    expect(riskScore(5, 5)).toBe(25);
    expect(classify(4)).toBe('Low'); expect(classify(5)).toBe('Moderate'); expect(classify(10)).toBe('High'); expect(classify(17)).toBe('Critical');
  });
  it('ethical override lifts low-likelihood severe human-rights risk', () => {
    const e = effectiveLevel('Child labour', 1, 5);
    expect(e.score).toBe(5);
    expect(e.level).toBe('High');
    expect(e.override).toBe(true);
    expect(effectiveLevel('Market', 1, 5).level).toBe('Moderate');
  });
});

describe('KPIs', () => {
  it('zero denominator → Not applicable; numerator > denominator invalid', () => {
    expect(computeKpi(0, 0, 95).status).toBe('Not applicable');
    expect(computeKpi(0, 0, 95).value).toBeNull();
    expect(computeKpi(5, 4, 95).status).toBe('Invalid');
    expect(computeKpi(19, 20, 95).value).toBeCloseTo(95, 10);
  });
  it('CSV parsing validates columns and values', () => {
    const rows = syntheticDataset(1, 2);
    const csv = [CSV_TEMPLATE_HEADER.join(','), ...rows.map((r) => CSV_TEMPLATE_HEADER.map((h) => r[h]).join(','))].join('\n');
    expect(parseKpiCsv(csv).length).toBe(2);
    expect(() => parseKpiCsv('month,k1_num\nM1,1')).toThrow();
  });
});

describe('Approval rules (Exhibit 3 boundaries)', () => {
  it('quotation bands', () => {
    expect(quotationRule(1999.99).required).toBe(0);
    expect(quotationRule(2000).recommended).toBe(1);
    expect(quotationRule(7499.99).required).toBe(0);
    expect(quotationRule(7500).required).toBe(3);
    expect(quotationRule(40000).required).toBe(3);
    expect(quotationRule(40000.01).text).toMatch(/Tender/);
  });
  it('Geneva thresholds strictly greater than 40,000 / 100,000', () => {
    expect(approvalRule(40000, 'delegation')[0].text).toMatch(/Delegation approval/);
    expect(approvalRule(40000.01, 'delegation')[0].text).toMatch(/Geneva/);
    expect(approvalRule(100000, 'regional')[0].text).toMatch(/Regional centre approval/);
    expect(approvalRule(100001, 'regional')[0].text).toMatch(/Geneva/);
    expect(approvalRule(1000, 'delegation', { isEHI: true, localSourcing: true }).some((a) => /EHI/.test(a.text))).toBe(true);
  });
});

describe('Decision engine', () => {
  it('emergency cannot override a confirmed prohibition', () => {
    const d = runDecisionEngine({ ...DEFAULT_DECISION, type: 'emergency', severity: 'catastrophic', screening: 'confirmed' });
    expect(d.status).toMatch(/Do not proceed/);
  });
  it('unsafe product blocked even in emergency', () => {
    const d = runDecisionEngine({ ...DEFAULT_DECISION, qualityVerified: false, criticality: 'life-saving' });
    expect(d.status).toMatch(/Do not proceed/);
  });
  it('sufficient stock → release without procurement', () => {
    expect(runDecisionEngine({ ...DEFAULT_DECISION, stock: 'sufficient' }).route).toMatch(/Release/);
  });
  it('unrestricted cash imposes no PO on beneficiaries', () => {
    const d = runDecisionEngine({ ...DEFAULT_DECISION, type: 'cash', cashModality: 'unrestricted', market: 'functional', inflation: 3 });
    expect(d.supplierNeeded).toBe(false);
    expect(d.path.some((p) => /No purchase-order/.test(p.result))).toBe(true);
  });
});

describe('Scenarios & consistency', () => {
  const st = defaultCase2State();
  it('all 7 policy scenarios produce the expected response', () => {
    SCENARIOS.forEach((s) => {
      const r = runPolicyScenario(st, s.id);
      expect(r.outcome, s.name).toBe(s.expected);
    });
  });
  it('scenario 1 supplier assessment is consistent with screening tab (rejected)', () => {
    const r = runPolicyScenario(st, 's1');
    expect(r.assessment.status).toBe('rejected');
  });
  it('computeCase2 runs; illustrative Beta is Grade B with 76', () => {
    const R = computeCase2(st);
    const beta = R.assessments.find((a) => a.profile.id === 'sup-beta');
    expect(beta.compliance.score).toBeCloseTo(76, 10);
    expect(beta.grade).toBe('B');
    expect(R.kpis.length).toBe(7);
  });
});

describe('Implementation', () => {
  it('100% progress without verification is not verified closed', () => {
    expect(correctiveActionStatus({ progress: 100, evidence: 'photo log', verified: false }).status).toBe('Awaiting independent verification');
    expect(correctiveActionStatus({ progress: 100, evidence: '', verified: true }).status).toBe('Awaiting closure evidence');
    expect(correctiveActionStatus({ progress: 100, evidence: 'photo log', verified: true }).status).toBe('Verified closed');
  });
  it('roadmap schedule respects dependencies', () => {
    const tasks = [{ id: 'a', startMonth: 1, duration: 3, dependsOn: [] }, { id: 'b', startMonth: 2, duration: 1, dependsOn: ['a'] }];
    const s = scheduleRoadmap(tasks, '2027-01-01', new Date('2027-01-15'));
    const b = s.rows.find((r) => r.id === 'b');
    expect(b.offset).toBe(3);
    expect(b.shifted).toBe(true);
  });
});

describe('Governance & roadmap defaults', async () => {
  const { RACI } = await import('../src/data/icrc/policy.js');
  it('RACI has exactly one Accountable per activity', () => {
    RACI.rows.forEach((r) => expect(r.cells.filter((c) => c === 'A').length, r.activity).toBe(1));
  });
  it('default roadmap fits 12 months without dependency shifts', () => {
    const s = scheduleRoadmap(DEFAULT_TASKS, '2027-01-01', new Date('2026-12-01'));
    expect(s.totalMonths).toBe(12);
    expect(s.rows.filter((r) => r.shifted).length).toBe(0);
  });
});

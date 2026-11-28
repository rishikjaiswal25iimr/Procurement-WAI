import { RotateCcw, Download, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { SCENARIOS, DEFAULT_DECISION } from '../../data/icrc/assumptions.js';
import { Card, PageHeader, Insights, Methodology, Status, Badge, Callout } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { DecisionPath, DecisionSummary } from '../../components/DecisionOutput.jsx';
import { DecisionInputs } from './Decision.jsx';
import { statusTone } from './Screening.jsx';
import { downloadJSON } from '../../exports/download.js';

const OUTCOME_LABEL = { reject: 'Reject / use alternative', conditional: 'Proceed with conditions', hold: 'Hold & escalate', reassess: 'Reassess modality', proceed: 'Proceed' };
const LEVEL_TONE = { Low: 'good', Moderate: 'warn', High: 'bad', Critical: 'bad' };

export default function Scenarios() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const selId = case2.scenario.selected;
  const res = R.scenarioResults.find((r) => r.scenario.id === selId);
  const sc = res.scenario;
  const setOverride = (patch) => update2((s) => ({ ...s, scenario: { ...s.scenario, overrides: { ...s.scenario.overrides, ...patch } } }));
  const select = (id) => update2((s) => ({ ...s, scenario: { selected: id, overrides: {} } }));
  const pass = R.scenarioResults.filter((r) => r.matchesExpected).length;
  const modified = Object.keys(case2.scenario.overrides || {}).length > 0;

  return (
    <div className="space-y-4">
      <PageHeader title="Scenario Testing – policy validation" objective="Seven realistic hypothetical situations are run through the SAME decision engine, screening model and risk model used elsewhere. Modify any input to see how and why the decision changes." task="2 & 4 – Validates the screening/risk matrix and the escalation design." />
      <Callout tone={pass === R.scenarioResults.length ? 'good' : 'warn'} title={`${pass} of ${R.scenarioResults.length} scenarios produce the expected policy response`}>Scenario inputs are hypothetical. Supplier assessments come from the (illustrative) profiles in Supplier Screening — editing those profiles changes results here too.</Callout>
      <div className="flex flex-wrap gap-2">
        {R.scenarioResults.map((r, i) => (
          <button key={r.scenario.id} type="button" onClick={() => select(r.scenario.id)} className={`rounded-lg border px-3 py-2 text-left text-sm ${r.scenario.id === selId ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
            <div className="flex items-center gap-1.5 font-medium">{r.matchesExpected ? <CheckCircle2 size={14} className="text-emerald-600" /> : <XCircle size={14} className="text-red-600" />}{i + 1}. {r.scenario.name}</div>
            <div className="text-[11px] muted">{OUTCOME_LABEL[r.outcome]}</div>
          </button>
        ))}
      </div>
      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-2" title={`Scenario ${SCENARIOS.findIndex((s) => s.id === selId) + 1}: ${sc.name}`} badge={modified ? 'modified' : 'illustrative'} actions={[<button key="r" type="button" className="btn-ghost btn-xs" onClick={() => select(selId)} disabled={!modified}><RotateCcw size={13} />Preloaded inputs</button>]}>
          <p className="text-sm">{sc.description}</p>
          <p className="text-sm mt-2"><b>Expected policy response:</b> {sc.expectedText}</p>
          <div className="mt-3 border-t pt-3"><DecisionInputs d={res.inputs} set={setOverride} /></div>
        </Card>
        <div className="xl:col-span-3 space-y-4">
          <Card title="Engine result" badge="calc" actions={[<button key="e" type="button" className="btn-secondary btn-xs" onClick={() => downloadJSON(`scenario-${sc.id}.json`, { scenario: sc.name, inputs: res.inputs, decision: res.decision, supplier: res.assessment && { name: res.assessment.profile.name, decision: res.assessment.decision, reasons: res.assessment.reasons }, risk: res.risk, outcome: res.outcome, matchesExpected: res.matchesExpected })}><Download size={13} />Export</button>]}>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-sm">Outcome class: <b>{OUTCOME_LABEL[res.outcome]}</b></span>
              {res.matchesExpected ? <Status tone="good">Matches expected response</Status> : <Status tone="bad">Differs from expected ({OUTCOME_LABEL[sc.expected]})</Status>}
            </div>
            <DecisionSummary d={res.decision} inputs={res.inputs} />
          </Card>
          <div className="grid md:grid-cols-2 gap-4">
            <Card title="Supplier screening outcome" badge="illustrative">
              {res.assessment ? (
                <div className="text-sm space-y-1">
                  <div><b>{res.assessment.profile.name}</b></div>
                  <div>Stage 1: {res.assessment.screening.label}</div>
                  <div>Score: {res.assessment.compliance.score != null ? `${res.assessment.compliance.score.toFixed(1)} (Grade ${res.assessment.grade})` : `${res.assessment.compliance.lower.toFixed(0)}–${res.assessment.compliance.upper.toFixed(0)} (pending)`}</div>
                  <Status tone={statusTone(res.assessment.status)}>{res.assessment.decision}</Status>
                  {res.assessment.reasons.length > 0 && <ul className="list-disc ml-5 text-xs">{res.assessment.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
                </div>
              ) : <p className="text-sm muted">Unrestricted cash — no supplier selected by ICRC.</p>}
            </Card>
            <Card title="Inherent vs residual risk" badge="illustrative">
              {res.risk && (
                <div className="text-sm space-y-2">
                  <div>Category: <b>{res.risk.category}</b></div>
                  <div className="flex gap-3"><span>Inherent: L{res.risk.inhL} × I{res.risk.inhI} = <Status tone={LEVEL_TONE[res.risk.inherentLevel]}>{res.risk.inherentScore} {res.risk.inherentLevel}</Status></span></div>
                  <div className="flex gap-3"><span>Residual: L{res.risk.resL} × I{res.risk.resI} = <Status tone={LEVEL_TONE[res.risk.residualLevel]}>{res.risk.residualScore} {res.risk.residualLevel}</Status></span></div>
                  {res.risk.residualOverride && <p className="text-xs text-red-700">Ethical-severity override applied.</p>}
                </div>
              )}
            </Card>
          </div>
          <Card title="Decision path – how and why" badge="calc"><DecisionPath path={res.decision.path} /></Card>
        </div>
      </div>
      <ChartCard id="c2-scenario-validation" title="Policy validation summary – all seven scenarios" badge="calc" height="auto">
        <DataTable filename="scenario-validation" columns={[
          { key: 'n', label: 'Scenario', render: (r) => <b>{r.scenario.name}</b>, value: (r) => r.scenario.name },
          { key: 'route', label: 'Route', render: (r) => <span className="text-xs">{r.decision.route}</span>, value: (r) => r.decision.route },
          { key: 'status', label: 'Engine status', render: (r) => <Status tone={r.decision.tone}>{r.decision.status}</Status>, value: (r) => r.decision.status },
          { key: 'sup', label: 'Supplier decision', render: (r) => <span className="text-xs">{r.assessment?.decision ?? 'n/a'}</span>, value: (r) => r.assessment?.decision ?? 'n/a' },
          { key: 'risk', label: 'Risk inh → res', render: (r) => (r.risk ? `${r.risk.inherentScore} → ${r.risk.residualScore}` : '—'), value: (r) => (r.risk ? `${r.risk.inherentScore}->${r.risk.residualScore}` : '') },
          { key: 'exp', label: 'Expected', render: (r) => OUTCOME_LABEL[r.scenario.expected], value: (r) => OUTCOME_LABEL[r.scenario.expected] },
          { key: 'ok', label: 'Valid', render: (r) => (r.matchesExpected ? <Status tone="good">pass</Status> : <Status tone="bad">differs</Status>), value: (r) => r.matchesExpected },
        ]} rows={R.scenarioResults} rowKey={(r) => r.scenario.id} />
      </ChartCard>
      <Insights items={[...R.insights.scenarios, 'Scenario 1 shows that a cost advantage cannot buy eligibility; Scenario 7 shows urgency cannot override product safety; Scenario 6 shows that procedure (independent approval) is the control for conflicts of interest.', 'Changing a single input (e.g., screening status, quality verification or inflation) changes the decision through the same transparent rules.']} filename="case2-scenario-insights.txt" />
      <Methodology what="Preloaded hypothetical inputs are merged with any user overrides and passed to runDecisionEngine, assessSupplier and assessRisk." why="Demonstrates that the policy behaves as intended in hard cases before it is rolled out." assumptions={['Expected responses derived from the policy principles', 'Outcome class maps engine status to reject / hold / conditional / reassess / proceed']} limitations={['Scenarios are illustrative, not historical ICRC events']} />
    </div>
  );
}

export { Badge, DEFAULT_DECISION };

import { Download, ShieldCheck, Gauge, AlertTriangle, ListChecks, Route } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { Card, Kpi, KpiRow, PageHeader, Insights, Methodology, Status, Badge } from '../../components/ui.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { downloadText } from '../../exports/download.js';
import { buildCase2Files } from '../../exports/reportBuilder.js';

export default function Recommendations({ onTab }) {
  const { case2, results2 } = useApp();
  const R = results2.R;
  const rec = R.recommendation;
  const onTarget = R.kpis.filter((k) => k.value != null && k.value >= k.target).length;
  const pass = R.scenarioResults.filter((s) => s.matchesExpected).length;
  const strat = [
    ['Routine procurement', 'Approved Grade A/B suppliers; competitive tendering per Exhibit 3; full matrix assessment above CHF 7,500; risk-based audits; frame agreements and supplier development.', 'decision'],
    ['Emergency procurement', 'Release stock → global frame-agreement reserved stock → pre-qualified local suppliers. Rapid mandatory screening, accelerated (≤48h) documented approval, quote exceptions with justification, post-purchase audit within 90 days. Ethical gates never waived.', 'decision'],
    ['Cash transfer programmes', 'Use cash where markets function, to preserve dignity and choice; vouchers with screened merchants where control is needed; switch to in-kind or hybrid when markets fail or inflation exceeds triggers. No purchase-order bureaucracy for beneficiaries; payment-partner due diligence and data protection.', 'decision'],
    ['Supplier screening & A/B/C classification', 'Two-stage screening; A ≥ 80 approved; B 60–80 conditional with CAP; C < 60 not approved; mandatory outcomes and critical residual risk override scores.', 'screening'],
    ['Risk-based due diligence', 'Depth of due diligence scales with value and residual risk; ethical-severity override for human rights, child/forced labour and neutrality.', 'risk'],
    ['Supplier development', 'Corrective action plans with training (as with blanket suppliers), shared audits with peer agencies, and a path from B to A.', 'implementation'],
    ['Escalation', 'Delegation → regional procurement → Geneva LOG / ethics & compliance; immediate escalation for confirmed prohibitions, neutrality concerns, undisclosed COI and critical risk; whistle-blowing channel.', 'implementation'],
    ['Governance & roadmap', '12-month programme: Design (M1–3), Pilot (M4–6), Expansion (M7–9), Review (M10–12); RACI with single accountability; annual policy review.', 'implementation'],
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Final Recommendations – extending ethical procurement to local operations" objective="Directly answers the case dilemma: how Otaegui's successor can extend the global ethical procurement policy to delegations and sub-delegations for emergency and cash-based procurement." task="All four Case 2 tasks consolidated." />
      <KpiRow>
        <Kpi label="Suppliers fully approved" value={`${R.assessments.filter((a) => a.status === 'approved').length} / ${R.assessments.length}`} sub="Illustrative profiles" badge="illustrative" icon={ShieldCheck} />
        <Kpi label="High/Critical residual risks" value={R.risks.highCriticalResidual} icon={AlertTriangle} tone={R.risks.highCriticalResidual ? 'warn' : 'good'} badge="illustrative" />
        <Kpi label="KPIs on target" value={`${onTarget} / 7`} sub={R.kpiSource === 'manual' ? 'Manual inputs' : 'Dataset'} icon={Gauge} tone={onTarget >= 5 ? 'good' : 'warn'} />
        <Kpi label="Scenario validation" value={`${pass} / ${R.scenarioResults.length}`} sub="Expected responses" icon={ListChecks} tone={pass === R.scenarioResults.length ? 'good' : 'warn'} />
        <Kpi label="Current request" value={R.decision.status.split(' — ')[0].split(' ').slice(0, 3).join(' ')} sub={R.decision.route.slice(0, 40)} icon={Route} tone={R.decision.tone === 'good' ? 'good' : R.decision.tone === 'warn' ? 'warn' : 'bad'} />
      </KpiRow>
      <Card title="Summary of existing procurement challenges" badge="case">
        <p className="text-sm">Global ethical sourcing works (≈66% of purchases, ≈97% of EHIs in 2018), but sudden emergencies exceed reserved and hub stocks, and the planned tripling of cash transfers pushes purchasing to local markets. There, purchasers struggle to identify ethical suppliers, cannot always visit factories for security reasons, find audits costly and slow, and are often unaware of the policy. Buying through traders weakens traceability; local buying can harm markets; uneven quality threatens neutrality and the "do no harm" principle.</p>
      </Card>
      <Card title="Recommended policy and procurement strategy" badge="assumption" actions={[<button key="d" type="button" className="btn-secondary btn-xs" onClick={() => downloadText('case2-recommendations.md', buildCase2Files(case2).files['case-2-icrc/09-recommendations/recommendations.md'])}><Download size={13} />Download .md</button>]}>
        <DataTable filename="case2-strategy" columns={[{ key: 'a', label: 'Element', render: (r) => <b>{r.a}</b>, value: (r) => r.a }, { key: 'b', label: 'Recommendation' }, { key: 'c', label: 'Detail', noExport: true, render: (r) => <button type="button" className="text-teal-700 underline text-xs" onClick={() => onTab(r.c)}>Open</button> }]} rows={strat.map(([a, b, c]) => ({ id: a, a, b, c }))} />
      </Card>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Fixed policy principles (non-negotiable)" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1">{rec.fixed.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        <Card title="Scenario-dependent managerial decisions (live)" badge="calc"><ul className="list-disc ml-5 text-sm space-y-1">{rec.dependent.map((x) => <li key={x}>{x}</li>)}</ul></Card>
      </div>
      <Card title="Balancing competing objectives" badge="assumption">
        <DataTable filename="case2-balance" columns={[{ key: 't', label: 'Objective', render: (r) => <b>{r.t}</b>, value: (r) => r.t }, { key: 'd', label: 'How REPF balances it' }]} rows={rec.balance} rowKey={(r) => r.t} />
      </Card>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Short-term recommendations (0–6 months)" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1">{rec.shortTerm.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        <Card title="Long-term recommendations (6–24 months)" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1">{rec.longTerm.map((x) => <li key={x}>{x}</li>)}</ul></Card>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Seven KPIs" badge="assumption"><ol className="list-decimal ml-5 text-sm space-y-0.5">{R.kpis.map((k) => <li key={k.id}>{k.name} — target {k.target}% {k.value != null && <Status tone={k.value >= k.target ? 'good' : 'warn'}>{k.value.toFixed(0)}%</Status>}</li>)}</ol></Card>
        <Card title="Expected benefits" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1"><li>Consistent ethical standards across all procurement levels.</li><li>Faster, documented emergency procurement without ethical compromise.</li><li>Lower reputational and donor risk; stronger neutrality.</li><li>Local supplier capability built over time (as with global suppliers, whose working conditions and competitiveness improved).</li><li>Evidence for donors through KPI reporting.</li></ul></Card>
        <Card title="Implementation limitations" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1"><li>Limited audit access in conflict zones — residual uncertainty remains.</li><li>Additional cost of assessments and training; resources must be budgeted.</li><li>Local supplier pools may be thin; some needs will still require global supply.</li><li>Thresholds and weights need calibration after the pilot.</li><li>Framework is an academic proposal; Exhibit 3 rules are historical.</li></ul></Card>
      </div>
      <Insights title="Executive summary (copy into report)" items={[...R.insights.overview.slice(0, 2), ...R.insights.screening.slice(0, 2), ...R.insights.risk.slice(0, 1), ...R.insights.decision.slice(0, 2), ...R.insights.kpi.slice(0, 1), ...R.insights.scenarios, ...R.insights.implementation.slice(0, 1)]} filename="case2-executive-summary.txt" />
      <Methodology what="Consolidates screening, risk, decision engine, KPIs, scenarios and roadmap into recommendations." why="Answers the case question for Otaegui's successor." assumptions={['Fixed principles do not change with inputs; dependent decisions update live']} limitations={['Recommendations are rule-based outputs of the app, not live AI']} />
      <p className="text-xs muted"><Badge kind="assumption" /> REPF and all thresholds are proposals for an academic assignment.</p>
    </div>
  );
}

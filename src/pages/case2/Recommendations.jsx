import { Download, ShieldCheck, Gauge, AlertTriangle, ListChecks, Route, Lock, SlidersHorizontal, CalendarRange } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { Card, Kpi, KpiRow, PageHeader, Insights, Methodology, Status, ActionCard, Collapsible } from '../../components/ui.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { downloadText } from '../../exports/download.js';
import { buildCase2Files } from '../../exports/reportBuilder.js';

const STRATEGY = [
  ['Routine', 'Grade A/B suppliers, Exhibit 3 tendering, full assessment above CHF 7,500, risk-based audits, frame agreements.', 'decision'],
  ['Emergency', 'Stock → reserved stock → pre-qualified local suppliers; rapid screening, ≤ 48h documented approval, post-purchase audit ≤ 90 days. Ethical gates never waived.', 'decision'],
  ['Cash transfer', 'Cash where markets function; vouchers with screened merchants; in-kind or hybrid when markets fail or inflation exceeds triggers. No PO process for beneficiaries.', 'decision'],
  ['Screening & A/B/C', 'Two-stage screening; A ≥ 80 approved, B 60–80 conditional, C < 60 not approved; prohibitions and critical risk override scores.', 'screening'],
  ['Due diligence', 'Depth scales with value and residual risk; ethical-severity override for human rights, child/forced labour and neutrality.', 'risk'],
  ['Supplier development', 'Corrective plans with training and shared audits; a path from Grade B to A.', 'implementation'],
  ['Escalation', 'Delegation → regional procurement → Geneva LOG / ethics & compliance; immediate for prohibitions, neutrality, undisclosed COI, critical risk.', 'implementation'],
  ['Governance & roadmap', '12 months: Design, Pilot, Expansion, Review; single accountability (RACI); annual policy review.', 'implementation'],
];

export default function Recommendations({ onTab }) {
  const { case2, results2 } = useApp();
  const R = results2.R;
  const rec = R.recommendation;
  const onTarget = R.kpis.filter((k) => k.value != null && k.value >= k.target).length;
  const pass = R.scenarioResults.filter((s) => s.matchesExpected).length;
  return (
    <div className="space-y-5">
      <PageHeader title="Recommendations" objective="How to extend ethical procurement to delegations, emergencies and cash programmes." />
      <KpiRow>
        <Kpi label="Suppliers approved" value={`${R.assessments.filter((a) => a.status === 'approved').length} / ${R.assessments.length}`} badge="illustrative" icon={ShieldCheck} />
        <Kpi label="High / Critical risks" value={R.risks.highCriticalResidual} sub="Residual" icon={AlertTriangle} tone={R.risks.highCriticalResidual ? 'warn' : 'good'} />
        <Kpi label="KPIs on target" value={`${onTarget} / 7`} icon={Gauge} tone={onTarget >= 5 ? 'good' : 'warn'} />
        <Kpi label="Scenario validation" value={`${pass} / ${R.scenarioResults.length}`} icon={ListChecks} tone={pass === R.scenarioResults.length ? 'good' : 'warn'} />
        <Kpi label="Current request" value={R.decision.status.split(' — ')[0]} sub={R.decision.route} icon={Route} tone={R.decision.tone === 'good' ? 'good' : R.decision.tone === 'warn' ? 'warn' : 'bad'} />
      </KpiRow>

      <div className="card grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {[
          ['Challenge', 'Global ethical sourcing works; local buying for emergencies and cash programmes does not yet follow the policy.'],
          ['Answer', 'A risk-based framework: non-negotiable ethical gates everywhere, with procedural speed varying by track.'],
          ['Outcome', 'Faster, documented local decisions; protected neutrality; measurable progress through seven KPIs.'],
        ].map(([t, d]) => <div key={t} className="p-4"><div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">{t}</div><p className="text-sm mt-1">{d}</p></div>)}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="section-title flex items-center gap-2"><ListChecks size={16} className="text-teal-700" />Prioritised actions</h3>
          <button type="button" className="btn-ghost btn-xs" onClick={() => downloadText('case2-recommendations.md', buildCase2Files(case2).files['case-2-icrc/09-recommendations/recommendations.md'])}><Download size={13} />.md</button>
        </div>
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">{rec.actions.map((a, i) => <ActionCard key={a.action} n={i + 1} {...a} />)}</div>
      </div>

      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-3" title="Policy and procurement strategy">
          <DataTable filename="case2-strategy" compact columns={[{ key: 'a', label: 'Element', render: (r) => <button type="button" className="font-semibold text-left hover:text-teal-700 whitespace-nowrap" onClick={() => onTab(r.c)} title="Open tab">{r.a}</button>, value: (r) => r.a }, { key: 'b', label: 'Recommendation', render: (r) => <span className="text-[13px]">{r.b}</span>, value: (r) => r.b }]} rows={STRATEGY.map(([a, b, c]) => ({ id: a, a, b, c }))} />
        </Card>
        <div className="xl:col-span-2 space-y-4">
          <Card title={<span className="flex items-center gap-2"><Lock size={15} className="text-slate-500" />Fixed principles</span>}><ul className="list-disc ml-5 text-[13px] space-y-1">{rec.fixed.map((x) => <li key={x}>{x}</li>)}</ul></Card>
          <Card title={<span className="flex items-center gap-2"><SlidersHorizontal size={15} className="text-slate-500" />Current situation</span>}><ul className="list-disc ml-5 text-[13px] space-y-1">{rec.dependent.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        </div>
      </div>

      <Card title={<span className="flex items-center gap-2"><CalendarRange size={15} className="text-slate-500" />Roadmap of recommendations</span>}>
        <div className="grid md:grid-cols-2 gap-6">
          {[['Short term · 0–6 months', rec.shortTerm, 'bg-teal-600'], ['Long term · 6–24 months', rec.longTerm, 'bg-indigo-600']].map(([h, items, c]) => (
            <div key={h}><div className="flex items-center gap-2 mb-2"><span className={`h-2.5 w-2.5 rounded-full ${c}`} /><h4 className="text-sm font-semibold">{h}</h4></div>
              <ol className="space-y-1.5">{items.map((x, i) => <li key={x} className="flex gap-2 text-[13px]"><span className="text-slate-400 tabular-nums w-4">{i + 1}.</span>{x}</li>)}</ol></div>
          ))}
        </div>
      </Card>

      <Card title="Balancing competing objectives">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">{rec.balance.map((b) => <div key={b.t} className="rounded-lg border border-slate-200 p-3"><div className="text-sm font-semibold">{b.t}</div><div className="text-[12.5px] text-slate-600 mt-1 leading-snug">{b.d}</div></div>)}</div>
      </Card>

      <Collapsible title="KPIs, expected benefits and implementation limitations" icon={Gauge}>
        <div className="grid md:grid-cols-3 gap-4">
          <div><h4 className="font-semibold mb-1">Seven KPIs</h4><ol className="list-decimal ml-5 space-y-0.5 text-[13px]">{R.kpis.map((k) => <li key={k.id}>{k.name} — {k.target}% {k.value != null && <Status tone={k.value >= k.target ? 'good' : 'warn'}>{k.value.toFixed(0)}%</Status>}</li>)}</ol></div>
          <div><h4 className="font-semibold mb-1">Expected benefits</h4><ul className="list-disc ml-5 space-y-0.5 text-[13px]"><li>Consistent standards across all levels.</li><li>Faster, documented emergency buying without ethical compromise.</li><li>Lower reputational and donor risk; stronger neutrality.</li><li>Local supplier capability built over time.</li><li>KPI evidence for donors.</li></ul></div>
          <div><h4 className="font-semibold mb-1">Limitations</h4><ul className="list-disc ml-5 space-y-0.5 text-[13px]"><li>Audit access in conflict zones remains limited.</li><li>Assessments and training add cost.</li><li>Thin local supplier pools for some items.</li><li>Thresholds need calibration after the pilot.</li><li>REPF is a proposal; Exhibit 3 rules are historical.</li></ul></div>
        </div>
      </Collapsible>

      <Insights title="Executive Summary" items={[...R.insights.overview.slice(0, 1), ...R.insights.screening.slice(0, 2), ...R.insights.risk.slice(0, 1), ...R.insights.decision.slice(0, 1), ...R.insights.kpi.slice(0, 1), ...R.insights.scenarios, ...R.insights.implementation.slice(0, 1)]} filename="case2-executive-summary.txt" max={6} />
      <Methodology what="Consolidates screening, risk, decision engine, KPIs, scenarios and roadmap into recommendations." why="Answers how the ethical policy can be extended to local operations." assumptions={['Fixed principles do not change with inputs; the current situation and actions update live']} limitations={['Supplier profiles, risk ratings and KPI values are illustrative']} />
    </div>
  );
}

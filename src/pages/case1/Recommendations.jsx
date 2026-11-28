import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Award, Medal, DollarSign, ShieldCheck, Factory, Download } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { Card, Kpi, KpiRow, PageHeader, Insights, Methodology, Callout, Status, Badge } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, TOOLTIP, LEGEND, colorOf } from '../../components/charts.jsx';
import { fmt, fmtMoney, fmtPct } from '../../utils/format.js';
import { downloadText } from '../../exports/download.js';
import { buildCase1Files } from '../../exports/reportBuilder.js';

export default function Recommendations() {
  const { case1, results1, mc } = useApp();
  const R = results1.R;
  const rec = R.recommendation;
  const orig = R.baseScored.topQualified?.name;
  const cur = R.scored.topQualified?.name;
  const alloc = R.scored.rows.map((r, i) => ({ name: r.name, id: r.id, i, value: (rec.allocation[r.id] || 0) * 100 })).filter((d) => d.value > 0.01);
  const thresholds = R.top3.flatMap((k) => R.sensitivity[R.model.criteria[k].id].qualifiedLeaderChanges.map((c) => `${R.model.criteria[k].name} ${(c.weight * 100).toFixed(2)}% (${c.from} → ${c.to})`));
  return (
    <div className="space-y-4">
      <PageHeader title="Final Recommendations – executive decision dashboard" objective="Consolidates every analysis into one defensible recommendation that distinguishes the highest-scoring vendor, the operationally feasible vendor, the preferred primary and the overall sourcing portfolio." task="5 – Recommend one vendor and explain cost, quality, delivery, service and multi-sourcing trade-offs." />
      <KpiRow>
        <Kpi label="Recommended primary vendor" value={rec.primary ?? 'None'} sub={rec.primary ? `Score ${R.scored.topQualified.score.toFixed(2)}` : 'No vendor qualifies'} icon={Award} tone="good" />
        <Kpi label="Recommended secondary" value={rec.secondary ?? '—'} sub={rec.tertiary ? `Back-up: ${rec.tertiary}` : ''} icon={Medal} />
        <Kpi label="Average unit cost (recommended mix)" value={fmtMoney(rec.allocMetrics.avgCost, 4)} sub={rec.premium != null ? `${rec.premium >= 0 ? '+' : ''}${fmtMoney(rec.premium, 4)} vs sole source` : ''} icon={DollarSign} />
        <Kpi label="Decision robustness" value={rec.robust ? 'Robust' : 'Sensitive'} sub={mc ? `MC: ${mc.winner} ${fmtPct(mc.winnerFreq, 0)}` : ''} icon={ShieldCheck} tone={rec.robust ? 'good' : 'warn'} />
        <Kpi label="Capacity feasibility" value={R.capacity.preferredCanSupplyAlone ? 'Primary alone OK' : 'Needs multi-sourcing'} sub="Hypothetical capacities" badge="assumption" icon={Factory} tone={R.capacity.preferredCanSupplyAlone ? 'good' : 'warn'} />
      </KpiRow>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Recommendation" badge="calc" actions={[<button key="d" type="button" className="btn-secondary btn-xs" onClick={() => downloadText('case1-recommendation.md', buildCase1Files(case1, { mcResult: mc }).files['case-1-jilltronics/08-recommendations/recommendation.md'])}><Download size={13} />Download .md</button>]}>
          <div className="text-sm space-y-3">
            {rec.primary ? (
              <p className="text-base">Select <b>{rec.primary}</b> as the preferred primary sensor vendor{rec.secondary ? <>, with <b>{rec.secondary}</b> as the secondary source</> : ''}{rec.tertiary ? <> and <b>{rec.tertiary}</b> as an additional qualified back-up</> : ''}. Adopt <b>{rec.strategy.toLowerCase()}</b> rather than continued single sourcing{R.capacity.multiSourcingNecessary ? ', because the primary vendor cannot cover required supply alone under the capacity assumptions' : ''}.</p>
            ) : <Callout tone="bad">No vendor meets the qualification threshold under the current configuration — do not place orders with unqualified vendors; revisit threshold, ratings or supplier development.</Callout>}
            <table className="tbl"><tbody>
              <tr><td className="w-64 muted">Highest-scoring vendor</td><td><b>{rec.highestScoring}</b></td></tr>
              <tr><td className="muted">Operationally feasible</td><td>{rec.operationallyFeasible}</td></tr>
              <tr><td className="muted">Preferred primary</td><td><b>{rec.primary ?? '—'}</b></td></tr>
              <tr><td className="muted">Recommended portfolio</td><td>{rec.strategy}</td></tr>
              <tr><td className="muted">Original case winner vs current</td><td>{orig} → {cur ?? 'none'} {orig === cur ? <Status tone="good">unchanged</Status> : <Status tone="warn">changed</Status>} <span className="text-xs muted">({R.label})</span></td></tr>
              <tr><td className="muted">Qualification status</td><td>{R.scored.rows.map((r) => <span key={r.id} className="mr-2"><Status tone={r.qualified ? 'good' : 'bad'}>{r.name} {r.score.toFixed(1)}</Status></span>)}</td></tr>
              <tr><td className="muted">Annual procurement cost</td><td>{rec.annualCost != null ? `$${fmt(rec.annualCost, 0)}` : '—'} at {case1.cost.volume.toLocaleString()} units <Badge kind="assumption">volume hypothetical</Badge></td></tr>
              <tr><td className="muted">Cost premium vs sole source</td><td>{rec.premium != null ? `${fmtMoney(rec.premium, 4)}/unit (${fmtPct(rec.premium / R.incumbent.unitCost, 2)}); $${fmt(rec.premium * case1.cost.volume, 0)}/yr` : '—'}</td></tr>
              <tr><td className="muted">Sensitivity thresholds (top-3)</td><td>{thresholds.length ? thresholds.join('; ') : 'None within 0–100%'}</td></tr>
              <tr><td className="muted">Builtright</td><td>{rec.unqualified.length ? `${rec.unqualified.join(', ')} — lowest cost but below threshold; monitor as cost benchmark / development candidate.` : 'All vendors qualified.'}</td></tr>
            </tbody></table>
            <Callout tone="warn">Do not single-source from {rec.primary ?? 'the top vendor'} without verifying capacity: the case itself flags that Roberts may not meet projected demand.</Callout>
          </div>
        </Card>
        <ChartCard id="c1-recommended-allocation" title="Proposed order allocation" subtitle={R.capacity.multiSourcingNecessary && R.optimized.status === 'optimal' ? 'Capacity-constrained LP optimum' : 'Case sum-of-digits rule'} config={R.label} height={300}>
          <ResponsiveContainer><PieChart>
            <Pie data={alloc} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="#fff" strokeWidth={2} label={(d) => `${d.name} ${d.value.toFixed(1)}%`} labelLine={false} {...NOANIM}>{alloc.map((d) => <Cell key={d.id} fill={colorOf(d.id, d.i)} />)}</Pie>
            <Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(2)}%`} /><Legend {...LEGEND} iconType="square" />
          </PieChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Card title="Managerial trade-offs" badge="calc">
        <DataTable filename="case1-tradeoffs" columns={[{ key: 't', label: 'Trade-off', render: (r) => <b>{r.t}</b>, value: (r) => r.t }, { key: 'd', label: 'Assessment' }]} rows={rec.tradeoffs} rowKey={(r) => r.t} />
      </Card>
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Supplier due-diligence requirements" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1">{rec.dueDiligence.map((d) => <li key={d}>{d}</li>)}</ul></Card>
        <Card title="Contracting recommendations" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1">{rec.contracting.map((d) => <li key={d}>{d}</li>)}</ul></Card>
        <Card title="Supplier relationship management" badge="assumption"><ul className="list-disc ml-5 text-sm space-y-1">{rec.srm.map((d) => <li key={d}>{d}</li>)}</ul></Card>
      </div>
      <Card title="Key operational risks" badge="assumption">
        <ul className="grid md:grid-cols-2 gap-x-6 list-disc ml-5 text-sm space-y-1">
          <li>Roberts capacity shortfall (case concern) — mitigated by qualified secondary sources.</li>
          <li>Judgment-based ratings may not reflect actual performance — validate with trial orders and KPIs.</li>
          <li>Narrow score gap ({R.scored.margin?.toFixed(2)} pts) — preference shifts can reverse the ranking.</li>
          <li>Coordination cost of multiple suppliers — dedicated SRM and clear allocation rules.</li>
          <li>Quality variation across suppliers — common specifications and incoming inspection.</li>
          <li>Price escalation as volumes shift — fixed-price frame agreements with indexation rules.</li>
        </ul>
      </Card>
      <Insights title="Executive summary (copy into report)" items={[
        `Recommendation: ${rec.primary ?? 'no qualified vendor'} as primary${rec.secondary ? `, ${rec.secondary} as secondary` : ''}${rec.tertiary ? `, ${rec.tertiary} as back-up` : ''}.`,
        ...R.insights.scorecard.slice(0, 2), ...R.insights.cost.slice(0, 2), ...R.insights.sensitivity.slice(0, 3),
        mc ? `Monte Carlo: ${mc.winner} is top qualified in ${fmtPct(mc.winnerFreq, 1)} of ${mc.n.toLocaleString()} simulated preference sets (stability ${mc.stability}).` : '',
        ...R.insights.optimization.slice(0, 1),
      ].filter(Boolean)} filename="case1-executive-summary.txt" />
      <Methodology what="Deterministic rules combine scorecard, sensitivity, capacity, cost, optimisation and simulation results." why="The professor requires one recommended vendor with explicit trade-offs." assumptions={['Primary = highest-scoring qualified vendor', 'Multi-sourcing recommended when the primary cannot meet required supply or more than one vendor qualifies', 'Robust = no top-3 weight change under 10 points alters the top qualified vendor']} limitations={['Rule-based, not live generative AI', 'Capacity and cost inputs are hypothetical']} />
    </div>
  );
}

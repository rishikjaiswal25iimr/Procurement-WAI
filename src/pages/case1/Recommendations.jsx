import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine, LabelList } from 'recharts';
import { Award, Medal, DollarSign, ShieldCheck, Factory, Download, ListChecks } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { Card, Kpi, KpiRow, PageHeader, Insights, Methodology, Callout, Status, Badge, ActionCard, Collapsible } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, TOOLTIP, LEGEND, GRID, AXIS, colorOf } from '../../components/charts.jsx';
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
  const thresholds = R.top3.flatMap((k) => R.sensitivity[R.model.criteria[k].id].qualifiedLeaderChanges.map((c) => ({ crit: R.model.criteria[k].name, base: R.sensitivity[R.model.criteria[k].id].originalWeight, w: c.weight, to: c.weight < R.sensitivity[R.model.criteria[k].id].originalWeight ? c.from : c.to })));
  const scores = R.scored.sorted.map((r, i) => ({ name: r.name, id: r.id, i, score: r.score, qualified: r.qualified }));
  return (
    <div className="space-y-5">
      <PageHeader title="Recommendations" objective="Vendor decision, sourcing portfolio and next actions." />
      <KpiRow>
        <Kpi label="Primary vendor" value={rec.primary ?? 'None'} sub={rec.primary ? `Score ${R.scored.topQualified.score.toFixed(2)}` : 'No vendor qualifies'} icon={Award} tone="good" />
        <Kpi label="Secondary vendor" value={rec.secondary ?? '—'} sub={rec.tertiary ? `Back-up: ${rec.tertiary}` : ''} icon={Medal} />
        <Kpi label="Portfolio unit cost" value={fmtMoney(rec.allocMetrics.avgCost, 4)} sub={rec.premium != null ? `${rec.premium >= 0 ? '+' : ''}${fmtMoney(rec.premium, 4)} vs sole source` : ''} icon={DollarSign} />
        <Kpi label="Decision robustness" value={rec.robust ? 'Robust' : 'Sensitive'} sub={mc ? `${mc.winner} wins ${fmtPct(mc.winnerFreq, 0)} of simulations` : ''} icon={ShieldCheck} tone={rec.robust ? 'good' : 'warn'} />
        <Kpi label="Capacity" value={R.capacity.preferredCanSupplyAlone ? 'Primary sufficient' : 'Multi-source needed'} badge="assumption" icon={Factory} tone={R.capacity.preferredCanSupplyAlone ? 'good' : 'warn'} />
      </KpiRow>

      {!rec.primary && <Callout tone="bad">No vendor meets the qualification threshold — do not place orders with unqualified vendors.</Callout>}

      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Decision summary" actions={[<button key="d" type="button" className="btn-ghost btn-xs" onClick={() => downloadText('case1-recommendation.md', buildCase1Files(case1, { mcResult: mc }).files['case-1-jilltronics/08-recommendations/recommendation.md'])}><Download size={13} />.md</button>]}>
          {rec.primary && <p className="text-[15px] leading-relaxed mb-3"><b>{rec.primary}</b> as primary{rec.secondary ? <>, <b>{rec.secondary}</b> as secondary</> : ''}{rec.tertiary ? <>, <b>{rec.tertiary}</b> as back-up</> : ''} — {rec.strategy.toLowerCase()}.</p>}
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {[
              ['Highest-scoring vendor', rec.highestScoring],
              ['Operationally feasible', rec.operationallyFeasible],
              ['Original vs current winner', <span key="w">{orig} → {cur ?? 'none'} {orig === cur ? <Status tone="good">unchanged</Status> : <Status tone="warn">changed</Status>}</span>],
              ['Annual purchase cost', rec.annualCost != null ? <span key="c">${fmt(rec.annualCost, 0)} <Badge kind="assumption">volume</Badge></span> : '—'],
              ['Premium vs sole source', rec.premium != null ? `${fmtMoney(rec.premium, 4)}/unit (${fmtPct(rec.premium / R.incumbent.unitCost, 2)})` : '—'],
              ['Unqualified', rec.unqualified.length ? rec.unqualified.join(', ') : 'None'],
            ].map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-slate-100 pb-1.5"><span className="muted">{k}</span><span className="text-right font-medium">{v}</span></div>)}
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-600 mb-1">Decision thresholds (top-3 criteria)</p>
            <div className="flex flex-wrap gap-1.5">{thresholds.length ? thresholds.map((t) => <span key={t.crit + t.w} className="text-xs rounded-full bg-amber-50 text-amber-900 ring-1 ring-amber-200 px-2 py-0.5">{t.crit} {t.w < t.base ? '<' : '>'} {(t.w * 100).toFixed(2)}% → {t.to}</span>) : <span className="text-xs muted">None within 0–100%</span>}</div>
          </div>
        </Card>
        <ChartCard id="c1-recommended-allocation" title="Recommended allocation" subtitle={R.capacity.multiSourcingNecessary && R.optimized.status === 'optimal' ? 'Capacity-constrained optimum' : 'Sum-of-digits rule'} config={R.label} height={280}>
          <ResponsiveContainer><PieChart>
            <Pie data={alloc} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="#fff" strokeWidth={2} label={(d) => `${d.value.toFixed(1)}%`} labelLine={false} {...NOANIM}>{alloc.map((d) => <Cell key={d.id} fill={colorOf(d.id, d.i)} />)}</Pie>
            <Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(2)}%`} /><Legend {...LEGEND} iconType="square" />
          </PieChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <div>
        <h3 className="section-title mb-2 flex items-center gap-2"><ListChecks size={16} className="text-teal-700" />Prioritised actions</h3>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{rec.actions.map((a, i) => <ActionCard key={a.action} n={i + 1} {...a} />)}</div>
      </div>

      <div className="grid xl:grid-cols-5 gap-4">
        <ChartCard className="xl:col-span-2" id="c1-final-scores" title="Final scores & qualification" config={R.label} height={260}>
          <ResponsiveContainer><BarChart data={scores} layout="vertical" margin={{ left: 10, right: 40 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" domain={[0, 100]} {...AXIS} /><YAxis type="category" dataKey="name" width={80} {...AXIS} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(2)} />
            <ReferenceLine x={R.model.threshold} stroke="#dc2626" strokeDasharray="5 4" label={{ value: `${R.model.threshold}`, position: 'top', fill: '#dc2626', fontSize: 10 }} />
            <Bar dataKey="score" name="Score" barSize={18} radius={[0, 4, 4, 0]} {...NOANIM}>{scores.map((d) => <Cell key={d.id} fill={colorOf(d.id, d.i)} fillOpacity={d.qualified ? 1 : 0.4} />)}<LabelList dataKey="score" position="right" formatter={(v) => v.toFixed(1)} fontSize={11} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <Card className="xl:col-span-3" title="Managerial trade-offs">
          <DataTable filename="case1-tradeoffs" compact columns={[{ key: 't', label: 'Trade-off', render: (r) => <b className="whitespace-nowrap">{r.t}</b>, value: (r) => r.t }, { key: 'd', label: 'Assessment', render: (r) => <span className="text-[13px]">{r.d}</span>, value: (r) => r.d }]} rows={rec.tradeoffs} rowKey={(r) => r.t} />
        </Card>
      </div>

      <Collapsible title="Implementation detail — due diligence, contracting, supplier relationship management, risks" icon={ListChecks}>
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[['Due diligence', rec.dueDiligence], ['Contracting', rec.contracting], ['Supplier relationship management', rec.srm], ['Key operational risks', [
            'Roberts capacity shortfall — mitigated by qualified secondary sources.',
            'Judgment-based ratings may not match actual performance.',
            `Narrow score gap (${R.scored.margin?.toFixed(2)} pts) — preferences can reverse the ranking.`,
            'Coordination cost of multiple suppliers.',
            'Quality variation across suppliers.',
            'Price escalation as volumes shift.',
          ]]].map(([h, items]) => <div key={h}><h4 className="font-semibold mb-1">{h}</h4><ul className="list-disc ml-5 space-y-1 text-[13px]">{items.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
        </div>
      </Collapsible>

      <Insights title="Executive Summary" items={[
        `${rec.primary ?? 'No qualified vendor'} as primary${rec.secondary ? `, ${rec.secondary} as secondary` : ''}${rec.tertiary ? `, ${rec.tertiary} as back-up` : ''}.`,
        ...R.insights.scorecard.slice(0, 2), ...R.insights.cost.slice(0, 1), ...R.insights.sensitivity.slice(0, 1),
        mc ? `${mc.winner} is recommended in ${fmtPct(mc.winnerFreq, 1)} of ${mc.n.toLocaleString()} simulated preference sets (stability ${mc.stability}).` : '',
        ...R.insights.optimization.slice(0, 1),
      ]} filename="case1-executive-summary.txt" max={6} />
      <Methodology what="Combines scorecard, sensitivity, capacity, cost, optimisation and simulation results into a recommendation." why="Turns the analyses into a single, defensible sourcing decision." assumptions={['Primary = highest-scoring qualified vendor', 'Multi-sourcing when the primary cannot meet required supply or more than one vendor qualifies', 'Robust = no top-3 weight change under 10 points alters the recommended vendor']} limitations={['Capacity and cost inputs are hypothetical']} />
    </div>
  );
}

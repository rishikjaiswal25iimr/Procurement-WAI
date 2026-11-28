import { useState } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter, LineChart, Line, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, LabelList } from 'recharts';
import { DollarSign, Percent, Layers, Scale, TrendingUp } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { breakEvenSensitivity } from '../../models/totalCostOwnership.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Toggle, Insights, Methodology, Badge, Field, Select, Callout, Status } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, colorOf, CAT } from '../../components/charts.jsx';
import { fmt, fmtMoney, fmtPct } from '../../utils/format.js';

export default function CostStrategy() {
  const { case1, update1, results1 } = useApp();
  const R = results1.R;
  const C = case1.cost;
  const tco = C.mode === 'tco';
  const [sel, setSel] = useState('sod');
  const strategies = R.strategies;
  const st = strategies.find((x) => x.id === sel) || strategies.find((x) => x.id === 'sod') || strategies[0];
  const be = st.breakEven;
  const setCost = (fn) => update1((s) => { fn(s.cost, s); return s; });
  const suppliers = case1.suppliers;
  const donut = R.scored.rows.map((r, i) => ({ name: r.name, id: r.id, value: R.sod.shares[r.id] * 100, i })).filter((d) => d.value > 0);
  const spend = strategies.map((x) => ({ name: x.name.replace(/ \(.*\)/, '').replace('Single source – ', '1× ').replace('Sum-of-digits – ', 'SOD '), full: x.name, value: tco ? x.tcoFull.total : x.tco.purchase, kind: x.kind }));
  const tcoBreak = strategies.map((x) => ({ name: x.name.replace(/ \(.*\)/, '').replace('Single source – ', '1× ').replace('Sum-of-digits – ', 'SOD '), Purchase: x.tcoFull.purchase, Transport: x.tcoFull.transport, Quality: x.tcoFull.quality, Inventory: x.tcoFull.inventory, Management: x.tcoFull.management, Onboarding: x.tcoFull.onboarding, Disruption: x.tcoFull.disruption }));
  const scatter = strategies.map((x, i) => ({ name: x.name, avgCost: x.avgCost, score: x.score, hhi: x.hhi, i }));
  const beSens = breakEvenSensitivity(st.shares, { [R.incumbent.id]: 1 }, suppliers, C, R.incumbent.id);
  const allocTotal = Object.values(C.userAllocation).reduce((a, b) => a + (Number(b) || 0), 0);

  return (
    <div className="space-y-4">
      <PageHeader title="Cost & Sourcing Strategy" objective="Quantify the cost of moving from sole-sourcing to the case's sum-of-digits allocation and alternative portfolios, in purchase-cost-only and assumption-based Total Cost of Ownership (TCO) modes, and find the break-even benefit of diversification." task="5 – Explain cost, quality, delivery, service and multi-sourcing trade-offs." />
      <KpiRow>
        <Kpi label="Sum-of-digits avg unit cost" value={fmtMoney(R.sodMetrics.avgCost, 4)} sub={`vs ${fmtMoney(R.incumbent.unitCost)} sole source`} />
        <Kpi label="Purchase premium" value={R.sodMetrics.avgCost != null ? fmtMoney(R.sodMetrics.avgCost - R.incumbent.unitCost, 4) : '—'} sub={R.sodMetrics.avgCost != null ? `${fmtPct((R.sodMetrics.avgCost - R.incumbent.unitCost) / R.incumbent.unitCost, 2)} per sensor` : ''} icon={Percent} tone="warn" />
        <Kpi label="Portfolio score (SOD)" value={R.sodMetrics.score != null ? R.sodMetrics.score.toFixed(4) : '—'} sub="Allocation-weighted" icon={TrendingUp} />
        <Kpi label="HHI (SOD)" value={R.sodMetrics.hhi != null ? R.sodMetrics.hhi.toFixed(3) : '—'} sub="1.000 = single source" icon={Layers} />
        <Kpi label="Break-even avoided cost" value={fmtMoney(be.breakEvenAvoidedPerUnit, 4)} sub={`per unit · ${st.name.slice(0, 26)}`} icon={Scale} />
      </KpiRow>

      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="Cost inputs" badge={['case', 'assumption']} className="xl:col-span-2" subtitle="Unit prices are case data (edit in Scorecard). All other costs are HYPOTHETICAL and per year; one-time onboarding is amortised.">
          <div className="flex flex-wrap gap-4 items-end mb-3">
            <Toggle checked={tco} onChange={(v) => setCost((c) => { c.mode = v ? 'tco' : 'purchase'; })} label={tco ? 'Mode: assumption-based TCO' : 'Mode: purchase cost only'} />
            <Field label="Annual volume (units, hypothetical)"><NumField width="w-32" min={1} max={1e9} value={C.volume} onChange={(v) => setCost((c) => { c.volume = v; })} /></Field>
            <Field label="Loss per unserved unit $"><NumField width="w-24" min={0} max={1e4} value={C.disruption.lossPerUnit} onChange={(v) => setCost((c) => { c.disruption.lossPerUnit = v; })} /></Field>
            <Field label="Absorbable share if ≥2 suppliers"><NumField width="w-24" min={0} max={1} step={0.05} value={C.disruption.absorb} onChange={(v) => setCost((c) => { c.disruption.absorb = v; })} /></Field>
          </div>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Vendor</th><th className="text-right">Price $ <Badge kind="case">case</Badge></th><th className="text-right">Transport $/u</th><th className="text-right">Quality failure $/u</th><th className="text-right">Inventory $/u</th><th className="text-right">P(disruption)/yr</th><th className="text-right">User alloc %</th></tr></thead>
              <tbody>{suppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td><td className="num">{fmt(s.unitCost)}</td>
                  {['transport', 'quality', 'inventory'].map((k) => <td key={k} className="num"><NumField width="w-20" min={0} max={1000} value={C.perUnit[s.id]?.[k] ?? 0} onChange={(v) => setCost((c) => { c.perUnit[s.id] = { ...(c.perUnit[s.id] || {}), [k]: v }; })} /></td>)}
                  <td className="num"><NumField width="w-20" min={0} max={1} step={0.01} value={C.disruption.prob[s.id] ?? 0} onChange={(v) => setCost((c) => { c.disruption.prob[s.id] = v; })} /></td>
                  <td className="num"><NumField width="w-20" min={0} max={100} value={C.userAllocation[s.id] ?? 0} onChange={(v) => setCost((c) => { c.userAllocation[s.id] = v; })} /></td>
                </tr>))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-4 mt-3">
            <Field label="Supplier management $/active supplier/yr"><NumField width="w-28" min={0} max={1e8} value={C.mgmtCostPerSupplier} onChange={(v) => setCost((c) => { c.mgmtCostPerSupplier = v; })} /></Field>
            <Field label="Onboarding $/new supplier (one-time)"><NumField width="w-28" min={0} max={1e8} value={C.onboardingPerNewSupplier} onChange={(v) => setCost((c) => { c.onboardingPerNewSupplier = v; })} /></Field>
            <Field label="Amortisation years"><NumField width="w-20" min={1} max={20} value={C.amortYears} onChange={(v) => setCost((c) => { c.amortYears = v; })} /></Field>
          </div>
          {Math.abs(allocTotal - 100) > 0.01 && <p className="text-xs text-amber-700 mt-2">User allocation totals {allocTotal.toFixed(1)}% — it is normalised to 100% in the comparison.</p>}
          <Callout tone="info">Unavailable costs are not verified zeros: defaults are illustrative and equal across vendors (no case evidence to differentiate). Recurring = purchase, transport, quality, inventory, management, expected disruption; one-time = onboarding (amortised).</Callout>
        </Card>
        <ChartCard id="c1-sod-donut" title="Case sum-of-digits order allocation" subtitle={`${R.sod.N} qualified vendors · digits N…1 over N(N+1)/2`} config={R.label} height={300}>
          {donut.length ? (
            <ResponsiveContainer><PieChart>
              <Pie data={donut} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="#fff" strokeWidth={2} label={(d) => `${d.name} ${d.value.toFixed(2)}%`} labelLine={false} {...NOANIM}>
                {donut.map((d) => <Cell key={d.id} fill={colorOf(d.id, d.i)} />)}
              </Pie><Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(2)}%`} /><Legend {...LEGEND} iconType="square" />
            </PieChart></ResponsiveContainer>
          ) : <p className="muted text-sm">No qualified vendor — no allocation.</p>}
        </ChartCard>
      </div>

      <Card title="Sourcing strategy comparison" badge={['calc', 'assumption']} subtitle="Builtright is shown only as an unqualified cost benchmark. Optimised allocation comes from the Allocation Optimization tab.">
        <DataTable filename="strategy-comparison" columns={[
          { key: 'name', label: 'Strategy', render: (r) => <span>{r.name}{r.kind === 'benchmark' && <span className="ml-1"><Status tone="bad">unqualified</Status></span>}</span>, value: (r) => r.name },
          { key: 'alloc', label: 'Allocation', render: (r) => Object.entries(r.shares).filter(([, v]) => v > 1e-6).map(([id, v]) => `${R.scored.rows.find((x) => x.id === id)?.name} ${(v * 100).toFixed(1)}%`).join(', '), value: (r) => JSON.stringify(r.shares) },
          { key: 'avgCost', label: 'Avg unit $', num: true, render: (r) => fmt(r.avgCost, 4), value: (r) => r.avgCost },
          { key: 'score', label: 'Portfolio score', num: true, render: (r) => fmt(r.score, 2), value: (r) => r.score },
          { key: 'purchase', label: 'Annual purchase $', num: true, render: (r) => fmt(r.tco.purchase, 0), value: (r) => r.tco.purchase },
          { key: 'tco', label: 'Annual TCO $', num: true, render: (r) => fmt(r.tcoFull.total, 0), value: (r) => r.tcoFull.total },
          { key: 'inc', label: 'Δ purchase vs sole $', num: true, render: (r) => fmt(r.breakEven.incrementalPurchase, 0), value: (r) => r.breakEven.incrementalPurchase },
          { key: 'net', label: 'Net benefit (TCO) $', num: true, render: (r) => <span className={r.breakEven.netBenefit >= 0 ? 'text-emerald-700' : 'text-red-700'}>{fmt(r.breakEven.netBenefit, 0)}</span>, value: (r) => r.breakEven.netBenefit },
          { key: 'hhi', label: 'HHI', num: true, render: (r) => fmt(r.hhi, 3), value: (r) => r.hhi },
          { key: 'active', label: 'Active', num: true },
        ]} rows={strategies} />
      </Card>

      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-expenditure-comparison" title={`Annual ${tco ? 'TCO' : 'purchase expenditure'} by strategy`} subtitle={`Volume ${C.volume.toLocaleString()} units/yr (hypothetical)`} config={R.label} height={320}>
          <ResponsiveContainer><BarChart data={spend} margin={{ top: 20, right: 10, left: 20, bottom: 40 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} angle={-20} textAnchor="end" interval={0} fontSize={10} /><YAxis {...AXIS} tickFormatter={(v) => `$${(v / 1e6).toFixed(2)}m`} /><Tooltip {...TOOLTIP} labelFormatter={(l, p) => p?.[0]?.payload.full} formatter={(v) => `$${fmt(v, 0)}`} />
            <Bar dataKey="value" name={tco ? 'Annual TCO' : 'Annual purchase cost'} radius={[4, 4, 0, 0]} {...NOANIM}>{spend.map((d) => <Cell key={d.full} fill={d.kind === 'benchmark' ? '#cbd5e1' : d.kind === 'case-rule' ? '#f47230' : d.kind === 'optimized' ? '#00b894' : '#257de0'} />)}</Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-tco-breakdown" title="Total Cost of Ownership breakdown (assumption-based)" subtitle="Annual, US$; disruption = expected value" badge="assumption" config={R.label} height={320}>
          <ResponsiveContainer><BarChart data={tcoBreak} margin={{ top: 10, right: 10, left: 20, bottom: 40 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} angle={-20} textAnchor="end" interval={0} fontSize={10} /><YAxis {...AXIS} tickFormatter={(v) => `$${(v / 1e6).toFixed(2)}m`} /><Tooltip {...TOOLTIP} formatter={(v) => `$${fmt(v, 0)}`} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            {['Purchase', 'Transport', 'Quality', 'Inventory', 'Management', 'Onboarding', 'Disruption'].map((k, j) => <Bar key={k} dataKey={k} stackId="t" fill={CAT[j]} stroke="#fff" strokeWidth={1} {...NOANIM} />)}
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c1-cost-vs-performance" title="Cost vs portfolio performance" subtitle="Lower-right is better" config={R.label} height={300}>
          <ResponsiveContainer><ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
            <CartesianGrid stroke="#e2e8f0" /><XAxis type="number" dataKey="score" name="Portfolio score" domain={['dataMin - 2', 'dataMax + 1']} {...AXIS} label={{ value: 'Portfolio score', position: 'insideBottom', offset: -10, fontSize: 11 }} tickFormatter={(v) => v.toFixed(0)} /><YAxis type="number" dataKey="avgCost" name="Avg unit cost" domain={['dataMin - 0.3', 'dataMax + 0.3']} {...AXIS} tickFormatter={(v) => `$${v.toFixed(1)}`} /><ZAxis range={[90, 90]} />
            <Tooltip {...TOOLTIP} formatter={(v, n) => (n === 'Avg unit cost' ? `$${v.toFixed(4)}` : v.toFixed(2))} labelFormatter={() => ''} content={({ payload }) => (payload?.length ? <div className="bg-white border rounded p-2 text-xs shadow"><b>{payload[0].payload.name}</b><br />Cost ${payload[0].payload.avgCost.toFixed(4)} · Score {payload[0].payload.score.toFixed(2)}</div> : null)} />
            <Scatter data={scatter} {...NOANIM}>{scatter.map((d) => <Cell key={d.name} fill={CAT[d.i % CAT.length]} stroke="#fff" strokeWidth={2} />)}<LabelList dataKey="name" position="right" fontSize={9} formatter={(v) => v.split(' ').slice(0, 3).join(' ')} /></Scatter>
          </ScatterChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-concentration" title="Supplier concentration (HHI)" subtitle="Dependence measure, not failure probability" config={R.label} height={300}>
          <ResponsiveContainer><BarChart data={strategies.map((x) => ({ name: x.name.replace(/ \(.*\)/, '').replace('Single source – ', '1× ').replace('Sum-of-digits – ', 'SOD '), hhi: x.hhi }))} layout="vertical" margin={{ left: 10, right: 30 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" domain={[0, 1]} {...AXIS} /><YAxis type="category" dataKey="name" width={150} {...AXIS} fontSize={10} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(3)} />
            <Bar dataKey="hhi" name="HHI" fill="#6a4ce2" barSize={14} radius={[0, 4, 4, 0]} {...NOANIM}><LabelList dataKey="hhi" position="right" formatter={(v) => v.toFixed(2)} fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-breakeven-sensitivity" title={`Break-even sensitivity – ${st.name.slice(0, 32)}`} subtitle={`Net benefit vs annual disruption probability of ${R.incumbent.name}`} badge="assumption" config={R.label} height={300}>
          <ResponsiveContainer><LineChart data={beSens} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
            <CartesianGrid {...GRID} /><XAxis type="number" dataKey="prob" unit="%" {...AXIS} label={{ value: `P(${R.incumbent.name} disruption)`, position: 'insideBottom', offset: -10, fontSize: 11 }} /><YAxis {...AXIS} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} /><Tooltip {...TOOLTIP} formatter={(v) => `$${fmt(v, 0)}`} labelFormatter={(v) => `P = ${v}%`} /><Legend {...LEGEND} verticalAlign="top" />
            <ReferenceLine y={0} stroke="#64748b" />
            <Line dataKey="avoided" name="Avoided disruption" stroke="#00b894" strokeWidth={2} dot={false} {...NOANIM} />
            <Line dataKey="incremental" name="Incremental cost" stroke="#f47230" strokeWidth={2} dot={false} {...NOANIM} />
            <Line dataKey="net" name="Net benefit" stroke="#257de0" strokeWidth={2} dot={false} {...NOANIM} />
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <Card title="Break-even analysis" badge={['calc', 'assumption']} actions={[<Select key="s" className="w-72" value={st.id} onChange={setSel} options={strategies.filter((x) => !x.id.startsWith('single-incumbent')).map((x) => ({ value: x.id, label: x.name }))} ariaLabel="Strategy for break-even" />]}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          {[
            ['Annual purchase spend (strategy)', `$${fmt(be.annualSpendStrategy, 0)}`], ['Annual purchase spend (sole source)', `$${fmt(be.annualSpendBaseline, 0)}`],
            ['Incremental purchase cost', `$${fmt(be.incrementalPurchase, 0)} (${fmtMoney(be.incrementalPurchasePerUnit, 4)}/unit, ${fmtPct(be.incrementalPurchasePct, 2)})`], ['Incremental mgmt + onboarding', `$${fmt(be.incrementalMgmt, 0)}`],
            ['Break-even avoided cost / yr', `$${fmt(be.breakEvenAvoidedPerYear, 0)}`], ['Break-even per unit', fmtMoney(be.breakEvenAvoidedPerUnit, 4)],
            ['Hypothetical avoided disruption', `$${fmt(be.avoidedDisruption, 0)}`], ['Net benefit / ROI', `$${fmt(be.netBenefit, 0)} / ${be.roi != null ? fmtPct(be.roi, 1) : 'n/a'}`],
          ].map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 p-3"><div className="text-xs muted">{k}</div><div className="font-semibold tabular-nums">{v}</div></div>)}
        </div>
        <p className="text-xs muted mt-2">Purchase-only break-even: diversification pays only if avoided disruption and other benefits exceed the per-unit premium. Disruption figures depend entirely on the hypothetical probabilities and loss values.</p>
      </Card>
      <Insights items={R.insights.cost} filename="case1-cost-insights.txt" />
      <Methodology what="Compares sourcing portfolios on purchase cost, assumption-based TCO, performance and concentration; computes break-even." why="The case asks for a benefit–cost assessment; the CEO highlighted the cost of managing multiple suppliers."
        formulas={['Sum-of-digits: share(r) = (N − r + 1)/[N(N+1)/2]', 'Avg cost = Σ share_i × price_i; Portfolio score = Σ share_i × S_i', 'HHI = Σ share_i²', 'E[disruption] = V × L × Σ p_i s_i (1 − a·1[≥2 active])', 'TCO = purchase + transport + quality + inventory + mgmt × active + disruption + onboarding/amortisation', 'Break-even avoided cost = Δ purchase + Δ other variable + Δ mgmt/onboarding']}
        assumptions={['One-year time basis', 'Tied vendors share digit points equally', 'Disruption model is illustrative']} limitations={['Only unit prices are case data', 'Disruption probabilities are not measured', 'HHI is not a probability of failure']} />
    </div>
  );
}

import { BarChart, Bar, ComposedChart, Line, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts';
import { Cpu, DollarSign, TrendingUp, Layers, AlertOctagon } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { OBJECTIVES } from '../../models/optimization.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Toggle, Insights, Methodology, Field, Select, Callout, Status } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND } from '../../components/charts.jsx';
import { fmt, fmtPct, fmtMoney } from '../../utils/format.js';

export default function Optimization() {
  const { case1, update1, results1 } = useApp();
  const R = results1.R;
  const O = R.optimized;
  const P = case1.optimization;
  const set = (patch) => update1((s) => ({ ...s, optimization: { ...s.optimization, ...patch } }));
  const ok = O.status === 'optimal';
  const compare = R.scored.rows.map((r) => ({ name: r.name, Optimised: ok ? O.shares[r.id] * 100 : 0, 'Sum-of-digits': R.sod.shares[r.id] * 100 }));
  const fmap = new Map();
  R.frontierRef.forEach((p) => fmap.set(p.target.toFixed(3), { target: p.target, ref: p.avgCost }));
  R.frontier.forEach((p) => { const k = p.target.toFixed(3); fmap.set(k, { ...(fmap.get(k) || { target: p.target }), cur: p.avgCost }); });
  if (R.sodMetrics.avgCost != null) fmap.set('sod', { target: R.sodMetrics.score, sod: R.sodMetrics.avgCost });
  if (ok) fmap.set('opt', { target: O.score, opt: O.avgCost });
  const frontierData = [...fmap.values()].sort((a, b) => a.target - b.target);

  return (
    <div className="space-y-4">
      <PageHeader title="Allocation Optimization – linear programming" objective="Find the allocation that best meets a chosen objective subject to demand, capacity, concentration and performance constraints — and show why the transparent sum-of-digits rule may not be optimal once costs and capacity are introduced." task="5 – Multi-sourcing trade-offs (decision support beyond the case rule)." />
      <KpiRow>
        <Kpi label="Solver status" value={ok ? 'Optimal' : 'Infeasible'} sub={`${O.subsetsEvaluated} supplier subsets evaluated`} tone={ok ? 'good' : 'bad'} icon={Cpu} />
        <Kpi label="Avg unit cost" value={ok ? fmtMoney(O.avgCost, 4) : '—'} sub={ok && R.sodMetrics.avgCost != null ? `${O.avgCost <= R.sodMetrics.avgCost ? 'Saves' : 'Costs'} ${fmtMoney(Math.abs(O.avgCost - R.sodMetrics.avgCost), 4)} vs SOD` : ''} icon={DollarSign} />
        <Kpi label="Annual procurement cost" value={ok ? `$${fmt(O.totalCost, 0)}` : '—'} sub={`${Math.round(O.demand).toLocaleString()} units (hypothetical demand)`} badge="assumption" />
        <Kpi label="Portfolio score" value={ok ? O.score.toFixed(2) : '—'} sub={`SOD ${R.sodMetrics.score?.toFixed(2) ?? '—'}`} icon={TrendingUp} />
        <Kpi label="HHI / active suppliers" value={ok ? `${O.hhi.toFixed(3)} / ${O.active}` : '—'} icon={Layers} />
      </KpiRow>

      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="Model set-up" badge={['case', 'assumption']} subtitle="Prices and scores from the case model; demand, capacities and limits are hypothetical.">
          <Field label="Objective function"><Select value={P.objective} onChange={(v) => set({ objective: v })} options={Object.entries(OBJECTIVES).map(([value, label]) => ({ value, label }))} /></Field>
          <div className="space-y-2 mt-3">
            <Toggle checked={P.qualifiedOnly} onChange={(v) => set({ qualifiedOnly: v })} label="Unqualified vendors receive zero" />
            <Toggle checked={P.useCapacity} onChange={(v) => set({ useCapacity: v })} label="Enforce supplier capacity" />
            <div className="flex items-center gap-2"><Toggle checked={P.maxShareOn} onChange={(v) => set({ maxShareOn: v })} label="Max share per supplier %" /><NumField width="w-20" min={1} max={100} value={P.maxShare} onChange={(v) => set({ maxShare: v })} disabled={!P.maxShareOn} /></div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <Field label="Min portfolio score" hint="0 = off (required for 'lowest cost meeting…')"><NumField width="w-full" min={0} max={100} value={P.minPerf} onChange={(v) => set({ minPerf: v })} /></Field>
            <Field label="Min active suppliers"><NumField width="w-full" min={1} max={10} step={1} value={P.minActive} onChange={(v) => set({ minActive: Math.round(v) })} /></Field>
            <Field label="Min portfolio Delivery rating"><NumField width="w-full" min={0} max={100} value={P.minDelivery} onChange={(v) => set({ minDelivery: v })} /></Field>
            <Field label="Min portfolio Quality rating"><NumField width="w-full" min={0} max={100} value={P.minQuality} onChange={(v) => set({ minQuality: v })} /></Field>
            <Field label="Min share of an active supplier %"><NumField width="w-full" min={0} max={100} value={P.minActiveShare} onChange={(v) => set({ minActiveShare: v })} /></Field>
            <Field label="Required supply (units)" hint="From capacity stress test"><NumField width="w-full" min={1} max={1e9} value={Math.round(R.capacity.required)} onChange={(v) => update1((s) => { s.capacity.baseDemand = v / ((1 + s.capacity.growth / 100) * (1 + s.capacity.buffer / 100)); return s; })} /></Field>
          </div>
          <p className="label mt-3">Capacity & minimum order quantity (units, hypothetical)</p>
          <table className="tbl"><thead><tr><th>Vendor</th><th className="text-right">Capacity</th><th className="text-right">MOQ</th></tr></thead>
            <tbody>{case1.suppliers.map((s) => <tr key={s.id}><td>{s.name}</td><td className="num"><NumField width="w-24" min={0} max={1e9} value={case1.capacity.caps[s.id] ?? 0} onChange={(v) => update1((st) => { st.capacity.caps[s.id] = v; return st; })} /></td><td className="num"><NumField width="w-20" min={0} max={1e9} value={P.moq?.[s.id] ?? 0} onChange={(v) => set({ moq: { ...(P.moq || {}), [s.id]: v } })} /></td></tr>)}</tbody></table>
        </Card>
        <div className="xl:col-span-2 space-y-4">
          {!ok && (
            <Callout tone="bad" title="Model infeasible — no constraints were relaxed automatically">
              <ul className="list-disc ml-5">{(O.diagnosis?.reasons || []).map((r) => <li key={r}>{r}</li>)}</ul>
              {O.diagnosis?.fixes?.length > 0 && <p className="mt-1">Any ONE of these changes would restore feasibility: <b>{O.diagnosis.fixes.map((f) => f.label).join('; ')}</b>.</p>}
            </Callout>
          )}
          {ok && (
            <Card title="Optimal allocation" badge="calc" subtitle={OBJECTIVES[P.objective]}>
              <DataTable filename="optimal-allocation" columns={[
                { key: 'name', label: 'Vendor' },
                { key: 'share', label: 'Optimal share', num: true, render: (r) => <b>{fmtPct(O.shares[r.id], 2)}</b>, value: (r) => O.shares[r.id] },
                { key: 'units', label: 'Units', num: true, render: (r) => fmt(O.units[r.id], 0), value: (r) => O.units[r.id] },
                { key: 'cap', label: 'Capacity', num: true, render: (r) => fmt(case1.capacity.caps[r.id] ?? 0, 0), value: (r) => case1.capacity.caps[r.id] },
                { key: 'util', label: 'Utilisation', num: true, render: (r) => (O.utilisation[r.id] == null ? '—' : fmtPct(O.utilisation[r.id], 1)), value: (r) => O.utilisation[r.id] },
                { key: 'sod', label: 'SOD share', num: true, render: (r) => fmtPct(R.sod.shares[r.id], 2), value: (r) => R.sod.shares[r.id] },
                { key: 'diff', label: 'Δ vs SOD', num: true, render: (r) => `${((O.shares[r.id] - R.sod.shares[r.id]) * 100).toFixed(2)} pts`, value: (r) => O.shares[r.id] - R.sod.shares[r.id] },
                { key: 'q', label: 'Qualified', render: (r) => <Status tone={r.qualified ? 'good' : 'bad'}>{r.qualified ? 'Yes' : 'No'}</Status>, value: (r) => r.qualified },
              ]} rows={R.scored.rows} />
            </Card>
          )}
          {ok && (
            <Card title="Constraints – slack and binding status" badge="calc">
              <DataTable filename="optimization-constraints" columns={[
                { key: 'name', label: 'Constraint' },
                { key: 'value', label: 'Value', num: true, render: (r) => (r.type === 'integer' || r.limit > 1.5 ? fmt(r.value, 2) : fmtPct(r.value, 2)), value: (r) => r.value },
                { key: 'limit', label: 'Limit', num: true, render: (r) => (r.type === 'integer' || r.limit > 1.5 ? fmt(r.limit, 2) : fmtPct(r.limit, 2)), value: (r) => r.limit },
                { key: 'slack', label: 'Slack', num: true, render: (r) => fmt(r.slack, 4), value: (r) => r.slack },
                { key: 'binding', label: 'Binding', render: (r) => (r.binding ? <Status tone="warn">binding</Status> : <span className="muted text-xs">slack</span>), value: (r) => r.binding },
              ]} rows={O.constraints} rowKey={(r, i) => `${r.name}-${i}`} />
            </Card>
          )}
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-optimal-vs-sod" title="Optimised allocation vs case sum-of-digits" config={`${R.label} · ${OBJECTIVES[P.objective]}`} height={300}>
          <ResponsiveContainer><BarChart data={compare} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(2)}%`} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="Sum-of-digits" fill="#f47230" radius={[4, 4, 0, 0]} {...NOANIM}><LabelList dataKey="Sum-of-digits" position="top" formatter={(v) => (v ? `${v.toFixed(1)}%` : '')} fontSize={10} /></Bar>
            <Bar dataKey="Optimised" fill="#00b894" radius={[4, 4, 0, 0]} {...NOANIM}><LabelList dataKey="Optimised" position="top" formatter={(v) => (v ? `${v.toFixed(1)}%` : '')} fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-efficient-frontier" title="Cost–performance efficient frontier" subtitle="Minimum average unit cost for each required portfolio score under the current constraints" config={R.label} height={300}
          note="Minimum average unit cost for each required portfolio score. The grey reference admits unqualified Builtright ($9) and ignores capacity — it shows the only genuine cost–performance trade-off. Missing points = infeasible targets.">
          <ResponsiveContainer><ComposedChart data={frontierData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
            <CartesianGrid stroke="#e2e8f0" /><XAxis type="number" dataKey="target" domain={['dataMin - 0.5', 'dataMax + 0.5']} {...AXIS} tickFormatter={(v) => v.toFixed(0)} label={{ value: 'Required / achieved portfolio score', position: 'insideBottom', offset: -10, fontSize: 11 }} /><YAxis {...AXIS} domain={['auto', 'auto']} tickFormatter={(v) => `$${v.toFixed(2)}`} /><Tooltip {...TOOLTIP} formatter={(v) => `$${Number(v).toFixed(4)}`} labelFormatter={(v) => `Score ${Number(v).toFixed(2)}`} /><Legend {...LEGEND} verticalAlign="top" />
            <Line dataKey="ref" name="Reference: all vendors, no limits" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth={2} dot={false} connectNulls type="linear" {...NOANIM} />
            <Line dataKey="cur" name="Frontier: current constraints" stroke="#257de0" strokeWidth={2} dot={{ r: 3 }} connectNulls type="linear" {...NOANIM} />
            <Scatter dataKey="sod" name="Sum-of-digits" fill="#f47230" shape="diamond" {...NOANIM} />
            <Scatter dataKey="opt" name="Current optimum" fill="#00b894" {...NOANIM} />
          </ComposedChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Insights items={[...R.insights.optimization, 'The case sum-of-digits rule is transparent and easy to explain to the board, but it ignores price differences, capacity and concentration; the LP makes those trade-offs explicit.']} filename="case1-optimization-insights.txt" />
      <Methodology what="Linear programme over allocation shares x_i, with exact enumeration of supplier subsets for discrete constraints." why="Shows whether a cost- or performance-optimal mix differs from the case's ranking-based allocation when capacity and concentration matter."
        formulas={['min Σ c_i x_i  (or max Σ S_i x_i)', 's.t. Σ x_i = 1; 0 ≤ x_i ≤ min(cap_i / D, max share)', 'Σ S_i x_i ≥ S_min; Σ Del_i x_i ≥ Del_min; Σ Q_i x_i ≥ Q_min', 'Active supplier i ∈ S: x_i ≥ max(min share, MOQ_i / D); |S| ≥ k (enumerated)', 'TCO objective: per-unit TCO_i plus (mgmt × |S| + onboarding)/D']}
        assumptions={['Demand, capacity, MOQ, max share and performance floors are hypothetical', 'Performance floors are portfolio-weighted averages', 'Costs and scores are not mixed in one objective (ε-constraint approach instead)']}
        limitations={['Deterministic; disruption risk is handled via TCO assumptions and Monte Carlo separately', 'Subset enumeration is exact but grows as 2^N (fine for ≤ 10 vendors)']} />
    </div>
  );
}

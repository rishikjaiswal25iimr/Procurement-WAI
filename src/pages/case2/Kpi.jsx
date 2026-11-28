import { useRef, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, Cell, LabelList } from 'recharts';
import { Upload, FileDown, Link2 } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { KPIS, computeKpi, CSV_TEMPLATE_HEADER, parseKpiCsv, defaultManualInputs } from '../../models/kpiCalculations.js';
import { HISTORICAL_KPIS } from '../../data/icrc/caseData.js';
import { Card, PageHeader, NumField, Toggle, Insights, Methodology, Field, Callout, Badge, Status } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Heatmap } from '../../components/Heatmap.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, CAT } from '../../components/charts.jsx';
import { downloadText } from '../../exports/download.js';
import { toCSV } from '../../utils/format.js';

const tone = (k) => (k.value == null ? 'pending' : k.status === 'On target' ? 'good' : k.status === 'Near target' ? 'warn' : 'bad');

export default function Kpi() {
  const { case2, update2, results2, setToast } = useApp();
  const R = results2.R;
  const K = case2.kpi;
  const fileRef = useRef(null);
  const [err, setErr] = useState(null);
  const setK = (fn) => update2((s) => { fn(s.kpi); return s; });
  const monthly = R.monthly.map((row) => ({ month: row.month, ...Object.fromEntries(KPIS.map((k) => [k.id, computeKpi(row[`${k.id}_num`], row[`${k.id}_den`], 0).value])) }));
  const avt = R.kpis.map((k) => ({ name: k.short, actual: k.value, target: k.target, k }));
  const srcLabel = K.mode === 'manual' ? 'Manual inputs (actual or hypothetical)' : K.mode === 'imported' ? 'Imported CSV' : `SYNTHETIC illustrative dataset (seed ${K.seed})`;
  const caRows = R.ca.rows;

  return (
    <div className="space-y-4">
      <PageHeader title="KPI Dashboard – seven policy implementation KPIs" objective="Monitor whether the ethical procurement policy is actually implemented at local level. Each KPI has a definition, formula, owner, frequency, data source and corrective action; zero denominators show Not Applicable." task="3 – Propose 5–7 KPIs with definitions and formulas." />
      <Card title="Data source" badge={K.mode === 'synthetic' ? 'illustrative' : 'modified'}>
        <div className="flex flex-wrap gap-2 items-center">
          {[['manual', 'Mode A: Manual inputs'], ['synthetic', 'Mode B: Illustrative monthly dataset'], ['imported', 'Imported CSV']].map(([m, l]) => <button key={m} type="button" className={K.mode === m ? 'btn-primary btn-xs' : 'btn-secondary btn-xs'} disabled={m === 'imported' && !K.imported} onClick={() => setK((k) => { k.mode = m; })}>{l}</button>)}
          {K.mode === 'synthetic' && <Field label="Seed"><NumField width="w-20" min={0} max={1e6} step={1} value={K.seed} onChange={(v) => setK((k) => { k.seed = Math.round(v); })} /></Field>}
          <button type="button" className="btn-ghost btn-xs" onClick={() => downloadText('kpi-template.csv', toCSV(R.monthly.slice(0, 3).map((r) => Object.fromEntries(CSV_TEMPLATE_HEADER.map((h) => [h, r[h]]))), CSV_TEMPLATE_HEADER))}><FileDown size={13} />CSV template</button>
          <button type="button" className="btn-ghost btn-xs" onClick={() => fileRef.current?.click()}><Upload size={13} />Import CSV</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { const rows = parseKpiCsv(await f.text()); setK((k) => { k.imported = rows; k.mode = 'imported'; }); setErr(null); setToast({ kind: 'ok', text: `Imported ${rows.length} monthly rows.` }); } catch (ex) { setErr(ex.message); }
            e.target.value = '';
          }} />
          <span className="ml-auto flex gap-4">
            <Toggle checked={K.linkK1} onChange={(v) => setK((k) => { k.linkK1 = v; })} label={<span className="inline-flex items-center gap-1"><Link2 size={13} />KPI 1 from Supplier Screening</span>} />
            <Toggle checked={K.linkK4} onChange={(v) => setK((k) => { k.linkK4 = v; })} label={<span className="inline-flex items-center gap-1"><Link2 size={13} />KPI 4 from CA tracker</span>} />
          </span>
        </div>
        {err && <Callout tone="bad">CSV error: {err}</Callout>}
        <p className="text-xs mt-2">Active source: <b>{srcLabel}</b>. {K.mode !== 'manual' && 'Totals aggregate all months.'} Synthetic values do <b>not</b> represent ICRC performance.</p>
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {R.kpis.map((k, i) => (
          <div key={k.id} className="card p-3">
            <div className="text-[11px] font-semibold text-slate-500">KPI {i + 1}</div>
            <div className="text-xs font-medium leading-tight h-8">{k.name}</div>
            <div className={`text-2xl font-semibold tabular-nums ${tone(k) === 'good' ? 'text-emerald-700' : tone(k) === 'warn' ? 'text-amber-700' : tone(k) === 'bad' ? 'text-red-700' : 'text-slate-500'}`}>{k.value != null ? `${k.value.toFixed(1)}%` : k.status === 'Not applicable' ? 'N/A' : '—'}</div>
            <div className="text-[11px] muted">Target {k.target}% · {k.value != null ? `${k.variance >= 0 ? '+' : ''}${k.variance.toFixed(1)} pts` : k.status}</div>
            <div className="mt-1"><Status tone={tone(k)}>{k.status}</Status></div>
          </div>
        ))}
      </div>

      <Card title="KPI methodology & inputs" badge={['assumption', 'modified']} subtitle="Edit numerators/denominators (Mode A) and targets. Numerator > denominator is rejected.">
        <DataTable filename="kpi-definitions" columns={[
          { key: 'name', label: 'KPI', render: (k) => <b>{k.name}</b>, value: (k) => k.name },
          { key: 'definition', label: 'Definition', render: (k) => <span className="text-xs">{k.definition}</span>, value: (k) => k.definition },
          { key: 'formula', label: 'Formula (numerator / denominator × 100)', render: (k) => <span className="text-xs"><b>N:</b> {k.numerator}<br /><b>D:</b> {k.denominator}</span>, value: (k) => `${k.numerator} / ${k.denominator} × 100` },
          { key: 'num', label: 'N', num: true, render: (k) => (K.mode === 'manual' && !((k.id === 'k1' && K.linkK1) || (k.id === 'k4' && K.linkK4)) ? <NumField width="w-20" min={0} max={1e9} value={K.manual[k.id]?.num ?? 0} onChange={(v) => setK((x) => { x.manual[k.id] = { ...x.manual[k.id], num: v }; })} /> : (k.input?.num ?? '—')), value: (k) => k.input?.num },
          { key: 'den', label: 'D', num: true, render: (k) => (K.mode === 'manual' && !((k.id === 'k1' && K.linkK1) || (k.id === 'k4' && K.linkK4)) ? <NumField width="w-20" min={0} max={1e9} value={K.manual[k.id]?.den ?? 0} onChange={(v) => setK((x) => { x.manual[k.id] = { ...x.manual[k.id], den: v }; })} /> : (k.input?.den ?? '—')), value: (k) => k.input?.den },
          { key: 'value', label: 'Current', num: true, render: (k) => (k.error ? <span className="text-red-700 text-xs">{k.error}</span> : k.value != null ? `${k.value.toFixed(1)}%` : k.status), value: (k) => k.value },
          { key: 'target', label: 'Target %', num: true, render: (k) => <NumField width="w-16" min={0} max={100} value={K.targets[k.id]} onChange={(v) => setK((x) => { x.targets[k.id] = v; })} />, value: (k) => k.target },
          { key: 'unit', label: 'Unit' }, { key: 'frequency', label: 'Frequency' }, { key: 'owner', label: 'Owner' }, { key: 'source', label: 'Data source' },
          { key: 'action', label: 'Corrective action if missed', render: (k) => <span className="text-xs">{k.action}</span>, value: (k) => k.action },
        ]} rows={R.kpis} />
        <button type="button" className="btn-ghost btn-xs mt-1" onClick={() => setK((k) => { k.manual = defaultManualInputs(); })}>Reset manual inputs</button>
      </Card>

      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c2-kpi-actual-vs-target" title="KPI actual vs target" config={srcLabel} badge={K.mode === 'synthetic' ? 'illustrative' : 'calc'} height={300}>
          <ResponsiveContainer><BarChart data={avt} margin={{ top: 20, right: 10, left: 0, bottom: 20 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} fontSize={10} interval={0} angle={-12} textAnchor="end" /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => (v == null ? 'N/A' : `${Number(v).toFixed(1)}%`)} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="actual" name="Actual" radius={[4, 4, 0, 0]} {...NOANIM}>{avt.map((d) => <Cell key={d.name} fill={{ good: '#15803d', warn: '#d97706', bad: '#dc2626', pending: '#94a3b8' }[tone(d.k)]} />)}<LabelList dataKey="actual" position="top" formatter={(v) => (v == null ? 'N/A' : `${v.toFixed(0)}%`)} fontSize={10} /></Bar>
            <Bar dataKey="target" name="Target" fill="#cbd5e1" radius={[4, 4, 0, 0]} {...NOANIM} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-kpi-trends" title="Monthly KPI trends" subtitle={K.mode === 'manual' ? 'Shown from the synthetic/imported monthly dataset' : ''} config={K.mode === 'imported' ? 'Imported CSV' : `Synthetic dataset seed ${K.seed}`} badge={K.mode === 'imported' ? 'modified' : 'illustrative'} height={300}>
          <ResponsiveContainer><LineChart data={monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="month" {...AXIS} /><YAxis {...AXIS} unit="%" domain={[40, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => (v == null ? 'N/A' : `${v.toFixed(1)}%`)} /><Legend {...LEGEND} wrapperStyle={{ fontSize: 10 }} />
            {KPIS.map((k, i) => <Line key={k.id} dataKey={k.id} name={k.short} stroke={CAT[i]} strokeWidth={2} dot={false} {...NOANIM} />)}
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <ChartCard id="c2-kpi-heatmap" title="Compliance performance heatmap (KPI × month)" subtitle="Value as % of target: green ≥ target, amber within 10 pts, red below" config={K.mode === 'imported' ? 'Imported CSV' : `Synthetic dataset seed ${K.seed}`} badge={K.mode === 'imported' ? 'modified' : 'illustrative'} height="auto">
        <Heatmap cols={monthly.map((m) => m.month)} cellW={62} labelW={170} rows={R.kpis.map((k) => ({ label: k.short, cells: monthly.map((m) => { const v = m[k.id]; return { value: v, text: v == null ? 'N/A' : v.toFixed(0), color: v == null ? '#f1f5f9' : v >= k.target ? '#bbf7d0' : v >= k.target - 10 ? '#fde68a' : '#fecaca' }; }) }))} />
      </ChartCard>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c2-ca-progress" title="Corrective action progress" subtitle="From the Implementation tab tracker" badge="illustrative" height={260}>
          <ResponsiveContainer><BarChart data={caRows.map((c) => ({ id: c.id, progress: c.progress, verified: c.status === 'Verified closed' }))} layout="vertical" margin={{ left: 10, right: 40 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" domain={[0, 100]} unit="%" {...AXIS} /><YAxis type="category" dataKey="id" width={40} {...AXIS} /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
            <Bar dataKey="progress" name="Progress" barSize={14} radius={[0, 4, 4, 0]} {...NOANIM}>{caRows.map((c) => <Cell key={c.id} fill={c.status === 'Verified closed' ? '#15803d' : c.overdue ? '#dc2626' : '#257de0'} />)}<LabelList dataKey="progress" position="right" formatter={(v) => `${v}%`} fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-audit-completion" title="Audit completion by month" config={K.mode === 'imported' ? 'Imported CSV' : `Synthetic seed ${K.seed}`} badge="illustrative" height={260}>
          <ResponsiveContainer><BarChart data={R.monthly.map((r) => ({ month: r.month, Completed: r.k3_num, Outstanding: r.k3_den - r.k3_num }))} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="month" {...AXIS} fontSize={10} /><YAxis {...AXIS} allowDecimals={false} /><Tooltip {...TOOLTIP} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="Completed" stackId="a" fill="#00b894" {...NOANIM} /><Bar dataKey="Outstanding" stackId="a" fill="#fca5a5" {...NOANIM} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-emergency-comparison" title="Emergency performance: compliance vs on-time" subtitle="KPI 6 vs KPI 7 — ethics must not cost responsiveness" config={K.mode === 'imported' ? 'Imported CSV' : `Synthetic seed ${K.seed}`} badge="illustrative" height={260}>
          <ResponsiveContainer><LineChart data={monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="month" {...AXIS} fontSize={10} /><YAxis {...AXIS} unit="%" domain={[50, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v?.toFixed(1)}%`} /><Legend {...LEGEND} verticalAlign="top" />
            <ReferenceLine y={K.targets.k6} stroke="#257de0" strokeDasharray="4 3" /><ReferenceLine y={K.targets.k7} stroke="#f47230" strokeDasharray="4 3" />
            <Line dataKey="k6" name="Emergency compliance" stroke="#257de0" strokeWidth={2} dot={{ r: 3 }} {...NOANIM} /><Line dataKey="k7" name="On-time emergency delivery" stroke="#f47230" strokeWidth={2} dot={{ r: 3 }} {...NOANIM} />
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Card title="Historical case sourcing figures (reported separately)" badge="case" subtitle="Their case definitions do not exactly match the proposed KPI definitions, so they are not used as KPI baselines.">
        <div className="flex flex-wrap gap-3 text-sm">{HISTORICAL_KPIS.filter((h) => h.unit === '%').map((h) => <div key={h.id} className="rounded-lg bg-slate-50 px-3 py-2"><b>{h.qualifier} {h.value}%</b> · {h.label} ({h.year}) <span className="muted text-xs">{h.source}</span></div>)}</div>
      </Card>
      <Insights items={R.insights.kpi} filename="case2-kpi-insights.txt" />
      <Methodology what="Seven ratio KPIs with targets, monitored manually or from a monthly dataset." why="The professor requested 5–7 KPIs with definitions/formulas; seven cover compliance, coverage, audits, corrective actions, sustainability, emergency ethics and emergency speed." formulas={KPIS.map((k) => `${k.name} = ${k.numerator} ÷ ${k.denominator} × 100`)} assumptions={['Targets are proposed (95/95/95/90/90/100/95%)', 'Compliant = Grade A AND screening cleared; Grade B reported separately', 'Sustainable spend qualification defined in KPI 5']} limitations={['Synthetic data illustrate mechanics only', 'Ratios can hide small denominators — always read with N and D']} />
    </div>
  );
}

export { Badge };

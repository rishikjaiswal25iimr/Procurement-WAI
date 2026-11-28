import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend, Cell, LabelList } from 'recharts';
import { Users, ListChecks, DollarSign, AlertTriangle, Gauge } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { CASE1_SUPPLIERS, CASE1_CRITERIA, CASE1_FACTS, CASE1_MISSING_INFO, CASE1_THRESHOLD } from '../../data/jilltronics/caseData.js';
import { Card, Kpi, KpiRow, PageHeader, Badge, Callout, Insights, Methodology, Note } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Heatmap } from '../../components/Heatmap.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, colorOf } from '../../components/charts.jsx';

const typeBadge = { case: 'case', 'case-qualitative': 'case', 'case-judgment': 'case', 'case-rule': 'case' };
const typeLabel = { case: 'Quantitative / factual', 'case-qualitative': 'Qualitative observation', 'case-judgment': 'Managerial judgment', 'case-rule': 'Case-defined rule' };

export default function Overview() {
  const { results1 } = useApp();
  const R = results1.R;
  const weights = CASE1_CRITERIA.map((c) => ({ name: c.name, weight: c.relImportance * 10, rel: c.relImportance }));
  const radar = CASE1_CRITERIA.map((c) => ({ criterion: c.name, ...Object.fromEntries(CASE1_SUPPLIERS.map((s) => [s.id, s.ratings[c.id]])) }));
  return (
    <div className="space-y-4">
      <PageHeader title="Overview" objective="Sensor sourcing decision: four vendors, five criteria, one capacity-constrained incumbent." />
      <KpiRow>
        <Kpi label="Candidate vendors" value="4" sub="Roberts + 3 new" badge="case" icon={Users} />
        <Kpi label="Decision criteria" value="5" sub="Delivery, Quality, Terms, Support, Price" badge="case" icon={ListChecks} />
        <Kpi label="Current unit cost" value="$10.00" sub="Roberts (sole source)" badge="case" icon={DollarSign} />
        <Kpi label="Supplier concentration" value="100%" sub="All sensors from Roberts" badge="case" tone="bad" icon={AlertTriangle} />
        <Kpi label="Qualification threshold" value={CASE1_THRESHOLD} sub="Weighted score ≥ 70" badge="case" icon={Gauge} />
      </KpiRow>
      <div className="card grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {[
          ['Problem', 'case', ['100% of sensors bought from Roberts', 'Roberts may not meet projected demand growth', 'CEO wants an analytical, possibly multi-vendor strategy']],
          ['Objective', 'assumption', ['Select best-fit vendor(s) transparently', 'Secure supply continuity at an acceptable premium', 'Test robustness and benefit–cost trade-offs']],
          ['Case decision rules', 'case', ['Weights Delivery 3 : Quality 3 : Terms 1 : Support 1 : Price 2', 'Qualify at weighted score ≥ 70', 'Allocate orders by sum-of-the-digits']],
        ].map(([t, b, items]) => (
          <div key={t} className="p-4">
            <div className="flex items-center gap-2 mb-1.5"><h3 className="section-title">{t}</h3><Badge kind={b} /></div>
            <ul className="text-sm space-y-1">{items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1 w-1 rounded-full bg-slate-400 shrink-0" />{x}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {R.baseScored.sorted.map((r) => {
          const s = CASE1_SUPPLIERS.find((x) => x.id === r.id);
          return (
            <div key={r.id} className="card p-4">
              <div className="flex items-center justify-between"><h4 className="font-semibold flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: colorOf(r.id) }} />{r.name}</h4><span className={`text-[10px] font-semibold uppercase tracking-wide ${s.incumbent ? 'text-teal-700' : 'text-slate-400'}`}>{s.incumbent ? 'Incumbent' : 'Candidate'}</span></div>
              <div className="mt-2 text-xs muted">Unit cost <b className="text-slate-800">${s.unitCost}</b> · Case score <b className="text-slate-800">{r.score.toFixed(1)}</b></div>
              <div className="mt-2 space-y-1">
                {CASE1_CRITERIA.map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-xs"><span className="w-14 text-slate-500">{c.name}</span><div className="flex-1 h-2 bg-slate-100 rounded"><div className="h-2 rounded" style={{ width: `${s.ratings[c.id]}%`, background: colorOf(r.id) }} /></div><span className="w-6 text-right tabular-nums">{s.ratings[c.id]}</span></div>
                ))}
              </div>
              <p className={`mt-2 text-xs font-medium ${r.qualified ? 'text-emerald-700' : 'text-red-700'}`}>{r.qualified ? '✓ Qualifies under case model' : '✗ Below 70 under case model'}</p>
            </div>
          );
        })}
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <Card title="Preference matrix (Exhibit 1)" badge="case">
          <DataTable filename="exhibit1-preference-matrix" columns={[{ key: 'criterion', label: 'Criteria' }, ...CASE1_SUPPLIERS.map((s) => ({ key: s.id, label: s.name, num: true }))]}
            rows={[...CASE1_CRITERIA.map((c) => ({ id: c.id, criterion: c.name, ...Object.fromEntries(CASE1_SUPPLIERS.map((s) => [s.id, s.ratings[c.id]])) })), { id: 'cost', criterion: 'Unit cost ($)', ...Object.fromEntries(CASE1_SUPPLIERS.map((s) => [s.id, s.unitCost])) }]} />
          <Note>Ratings (0–100) are expert judgments, not measured rates — Delivery 90 ≠ 90% on-time. "Price" is a rating distinct from unit cost (Williams $12 and S&amp;G $11 are both rated 65). Source: Exhibit 1.</Note>
        </Card>
        <ChartCard id="c1-criteria-weights" title="Criteria weights" subtitle="3:3:1:1:2 normalised to 100%" badge="case" height={280}>
          <ResponsiveContainer><BarChart data={weights} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} unit="%" domain={[0, 40]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
            <Bar dataKey="weight" name="Weight" fill="#257de0" radius={[4, 4, 0, 0]} barSize={42} {...NOANIM}><LabelList dataKey="weight" position="top" formatter={(v) => `${v}%`} fontSize={12} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-supplier-heatmap" title="Supplier ratings heatmap" subtitle="Exhibit 1 (darker = higher)" badge="case" height="auto">
          <Heatmap cols={CASE1_CRITERIA.map((c) => c.name)} rows={CASE1_SUPPLIERS.map((s) => ({ label: s.name, cells: CASE1_CRITERIA.map((c) => ({ value: s.ratings[c.id] })) }))} lo={40} hi={95} />
        </ChartCard>
        <ChartCard id="c1-radar" title="Supplier capability profile" badge="case" height={320}>
          <ResponsiveContainer><RadarChart data={radar} outerRadius="72%">
            <PolarGrid stroke="#e2e8f0" /><PolarAngleAxis dataKey="criterion" tick={{ fontSize: 12, fill: '#334155' }} /><PolarRadiusAxis domain={[40, 100]} tick={{ fontSize: 10 }} angle={90} />
            {CASE1_SUPPLIERS.map((s) => <Radar key={s.id} name={s.name} dataKey={s.id} stroke={colorOf(s.id)} fill={colorOf(s.id)} fillOpacity={0.06} strokeWidth={2} {...NOANIM} />)}
            <Legend {...LEGEND} /><Tooltip {...TOOLTIP} />
          </RadarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Card title="Evidence classification" badge="case" actions={Object.entries(CASE1_FACTS.reduce((m, f) => ({ ...m, [typeLabel[f.type]]: (m[typeLabel[f.type]] || 0) + 1 }), {})).map(([k, v]) => <span key={k} className="text-[11px] rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{k} · {v}</span>)}>
        <DataTable filename="evidence-classification" columns={[{ key: 'category', label: 'Category' }, { key: 'fact', label: 'Evidence (paraphrased)' }, { key: 'type', label: 'Classification', render: (r) => <span className={`text-[11px] rounded-full px-2 py-0.5 whitespace-nowrap ${r.type === 'case-judgment' ? 'bg-amber-50 text-amber-800' : r.type === 'case-rule' ? 'bg-indigo-50 text-indigo-800' : r.type === 'case-qualitative' ? 'bg-slate-100 text-slate-700' : 'bg-sky-50 text-sky-800'}`}>{typeLabel[r.type]}</span>, value: (r) => typeLabel[r.type] }, { key: 'source', label: 'Source' }]} rows={CASE1_FACTS.map((f) => ({ ...f, badge: typeBadge[f.type] }))} />
      </Card>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="Missing information" className="xl:col-span-2" subtitle="Not in the case — modelled only as labelled assumptions. Hover an item for why it matters.">
          <DataTable filename="missing-information" columns={[{ key: 'item', label: 'Missing item', render: (r) => <span title={r.why} className="font-medium cursor-help">{r.item}</span>, value: (r) => r.item }, { key: 'why', label: 'Why it matters', hidden: true }, { key: 'action', label: 'Due-diligence action' }]} rows={CASE1_MISSING_INFO.map((m, i) => ({ ...m, id: i }))} />
        </Card>
        <Card title="Single-sourcing exposure" badge="case">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Share from Roberts</span><b>100%</b></div>
            <div className="flex justify-between"><span>Herfindahl–Hirschman Index (HHI)</span><b>1.000</b></div>
            <div className="flex justify-between"><span>Back-up qualified suppliers</span><b>0 today · {R.baseScored.qualified.length - 1} available</b></div>
            <Callout tone="bad">A Roberts capacity shortfall directly caps growth in a rising market.</Callout>
          </div>
        </Card>
      </div>
      <Insights items={['No vendor dominates: Roberts leads Delivery and Quality, S&G leads Support (90), Williams leads Terms (70), Builtright is cheapest ($9).', `Under the case weights the top two differ by only ${R.baseScored.margin.toFixed(1)} point (${R.baseScored.sorted.slice(0, 2).map((r) => `${r.name} ${r.score.toFixed(1)}`).join(' vs ')}).`, 'The core risk — Roberts capacity — is not one of the five criteria and has no data in the case.', 'Ratings are expert judgments; only unit costs are hard numbers.']} filename="case1-overview-insights.txt" />
      <Methodology what="Extracts and classifies all case evidence used by later models." why="Separating hard data from judgments shows which conclusions are robust." interpret="Blue 'Case Data' badges are taken from the case with page/exhibit references; amber items are proposed or hypothetical." limitations={['Exhibit 1 ratings are judgments; no measured KPIs are provided', 'No capacity, demand or volume data are in the case']} />
    </div>
  );
}

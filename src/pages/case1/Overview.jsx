import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend, Cell, LabelList } from 'recharts';
import { Users, ListChecks, DollarSign, AlertTriangle, Gauge } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { CASE1_SUPPLIERS, CASE1_CRITERIA, CASE1_FACTS, CASE1_MISSING_INFO, CASE1_THRESHOLD } from '../../data/jilltronics/caseData.js';
import { Card, Kpi, KpiRow, PageHeader, Badge, Callout, Insights, Methodology, SourceNote } from '../../components/ui.jsx';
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
      <PageHeader title="Case Overview" objective="Understand the business problem, the vendor alternatives and the evidence in Exhibit 1 — separating measured facts from managerial judgments and identifying what is missing." task="1 – Extract vendor alternatives, decision criteria and case evidence; separate quantitative data from managerial judgments." />
      <KpiRow>
        <Kpi label="Candidate vendors" value="4" sub="Roberts + 3 new" badge="case" icon={Users} />
        <Kpi label="Decision criteria" value="5" sub="Delivery, Quality, Terms, Support, Price" badge="case" icon={ListChecks} />
        <Kpi label="Current unit cost" value="$10.00" sub="Roberts (sole source)" badge="case" icon={DollarSign} />
        <Kpi label="Supplier concentration" value="100%" sub="All sensors from Roberts" badge="case" tone="bad" icon={AlertTriangle} />
        <Kpi label="Qualification threshold" value={CASE1_THRESHOLD} sub="Weighted score ≥ 70" badge="case" icon={Gauge} />
      </KpiRow>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Business problem" badge="case">
          <p className="text-sm">Jilltronics, a regional home-security firm in Phoenix with sales approaching US$100 million, has bought <b>all</b> of its security sensors from Roberts Inc. Recent information suggests Roberts <b>may not be able to meet projected demand growth</b>. The CEO wants a more analytical supply strategy that may expand the vendor base, while recognising the risk and effort of managing several suppliers.</p>
          <SourceNote>Jilltronics case, pp. 1–2.</SourceNote>
        </Card>
        <Card title="Procurement objective" badge="assumption">
          <ul className="text-sm list-disc ml-5 space-y-1">
            <li>Select the best-fit vendor(s) using a transparent multi-factor (weighted) model.</li>
            <li>Qualify vendors at ≥ 70 and allocate orders by the sum-of-digits rule (case rules).</li>
            <li>Secure supply continuity against the Roberts capacity risk at an acceptable cost premium.</li>
            <li>Test robustness of the decision (sensitivity) and weigh benefits vs costs, as Scheer planned.</li>
          </ul>
        </Card>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {R.baseScored.sorted.map((r) => {
          const s = CASE1_SUPPLIERS.find((x) => x.id === r.id);
          return (
            <div key={r.id} className="card p-4">
              <div className="flex items-center justify-between"><h4 className="font-semibold flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: colorOf(r.id) }} />{r.name}</h4>{s.incumbent ? <Badge kind="case">Incumbent</Badge> : <Badge kind="case">Candidate</Badge>}</div>
              <div className="mt-2 text-xs muted">Unit cost <b className="text-slate-800">${s.unitCost}</b> · Case score <b className="text-slate-800">{r.score.toFixed(1)}</b> <Badge kind="calc">calc</Badge></div>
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
        <Card title="Original preference matrix (Exhibit 1)" badge="case" subtitle="0–100 ratings assigned by technical staff from past performance; unit cost in US$.">
          <DataTable filename="exhibit1-preference-matrix" columns={[{ key: 'criterion', label: 'Criteria' }, ...CASE1_SUPPLIERS.map((s) => ({ key: s.id, label: s.name, num: true }))]}
            rows={[...CASE1_CRITERIA.map((c) => ({ id: c.id, criterion: c.name, ...Object.fromEntries(CASE1_SUPPLIERS.map((s) => [s.id, s.ratings[c.id]])) })), { id: 'cost', criterion: 'Unit cost ($)', ...Object.fromEntries(CASE1_SUPPLIERS.map((s) => [s.id, s.unitCost])) }]} />
          <Callout tone="warn">A Delivery rating of 90 is a <b>judgment score</b>, not a verified 90% on-time delivery rate. "Price" is a rating, distinct from actual unit cost (Williams $12 and S&amp;G $11 are both rated 65).</Callout>
          <SourceNote>Jilltronics case, Exhibit 1.</SourceNote>
        </Card>
        <ChartCard id="c1-criteria-weights" title="Criteria weight distribution (case)" subtitle="Relative importance 3:3:1:1:2 normalised to 100%" badge="case" height={280}>
          <ResponsiveContainer><BarChart data={weights} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} unit="%" domain={[0, 40]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} />
            <Bar dataKey="weight" name="Weight" fill="#257de0" radius={[4, 4, 0, 0]} barSize={42} {...NOANIM}><LabelList dataKey="weight" position="top" formatter={(v) => `${v}%`} fontSize={12} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-supplier-heatmap" title="Supplier comparison heatmap" subtitle="Exhibit 1 ratings (darker = higher)" badge="case" height="auto">
          <Heatmap cols={CASE1_CRITERIA.map((c) => c.name)} rows={CASE1_SUPPLIERS.map((s) => ({ label: s.name, cells: CASE1_CRITERIA.map((c) => ({ value: s.ratings[c.id] })) }))} lo={40} hi={95} />
        </ChartCard>
        <ChartCard id="c1-radar" title="Supplier capability radar" subtitle="No vendor dominates on every criterion" badge="case" height={320}>
          <ResponsiveContainer><RadarChart data={radar} outerRadius="72%">
            <PolarGrid stroke="#e2e8f0" /><PolarAngleAxis dataKey="criterion" tick={{ fontSize: 12, fill: '#334155' }} /><PolarRadiusAxis domain={[40, 100]} tick={{ fontSize: 10 }} angle={90} />
            {CASE1_SUPPLIERS.map((s) => <Radar key={s.id} name={s.name} dataKey={s.id} stroke={colorOf(s.id)} fill={colorOf(s.id)} fillOpacity={0.06} strokeWidth={2} {...NOANIM} />)}
            <Legend {...LEGEND} /><Tooltip {...TOOLTIP} />
          </RadarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Card title="Evidence and data classification" badge="case" subtitle="Separates actual prices, judgments, preferences, rules and qualitative concerns.">
        <DataTable filename="evidence-classification" columns={[{ key: 'category', label: 'Category' }, { key: 'fact', label: 'Evidence (paraphrased)' }, { key: 'type', label: 'Classification', render: (r) => <span className="text-xs">{typeLabel[r.type]}</span>, value: (r) => typeLabel[r.type] }, { key: 'source', label: 'Source' }]} rows={CASE1_FACTS.map((f) => ({ ...f, badge: typeBadge[f.type] }))} />
      </Card>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="Important missing information" badge="assumption" className="xl:col-span-2" subtitle="Not in the case — must not be fabricated; treated as explicit hypothetical inputs where needed.">
          <DataTable filename="missing-information" columns={[{ key: 'item', label: 'Missing item' }, { key: 'why', label: 'Why it matters' }, { key: 'action', label: 'Due-diligence action' }]} rows={CASE1_MISSING_INFO.map((m, i) => ({ ...m, id: i }))} />
        </Card>
        <Card title="Current single-sourcing risk" badge={['case', 'calc']}>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Share from Roberts</span><b>100%</b></div>
            <div className="flex justify-between"><span>Herfindahl–Hirschman Index (HHI)</span><b>1.000</b></div>
            <div className="flex justify-between"><span>Back-up qualified suppliers</span><b>0 today · {R.baseScored.qualified.length - 1} available</b></div>
            <Callout tone="bad" title="Exposure">A Roberts capacity shortfall would directly limit Jilltronics' growth in a rising market. HHI measures dependence, not probability of failure.</Callout>
          </div>
        </Card>
      </div>
      <Insights items={[...R.insights.overview, `Under the case model, ${R.baseScored.sorted.map((r) => `${r.name} ${r.score.toFixed(1)}`).join(', ')}; the top two differ by only ${R.baseScored.margin.toFixed(1)} point.`, 'Builtright is cheapest ($9) but weakest on Delivery (50); S&G is strongest on Support (90); Roberts leads on Delivery and Quality.']} filename="case1-overview-insights.txt" />
      <Methodology what="Extracts and classifies all case evidence used by later models." why="The assignment requires separating quantitative data from managerial judgments before modelling." interpret="Blue 'Case Data' badges are taken from the case with page/exhibit references; amber items are proposed or hypothetical." limitations={['Exhibit 1 ratings are judgments; no measured KPIs are provided', 'No capacity, demand or volume data are in the case']} />
    </div>
  );
}

import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList, ReferenceLine } from 'recharts';
import { PiggyBank, Percent, Globe2, Banknote, MapPin } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { BLANKET, CTP, HISTORICAL_KPIS, CONTRIBUTIONS_2019, EHI_BENEFICIARIES, REGIONAL_SHARE, TIMELINE, CHALLENGES, STAKEHOLDERS } from '../../data/icrc/caseData.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Insights, Methodology, Field, Callout, SourceNote, Badge } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, CAT } from '../../components/charts.jsx';
import { fmt, fmtPct } from '../../utils/format.js';

export default function Overview() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const b = R.blanket;
  const setB = (k, v) => update2((s) => { s.blanket[k] = v; return s; });
  const modified = case2.blanket.oldPrice !== BLANKET.oldPrice || case2.blanket.newPrice !== BLANKET.newPrice || case2.blanket.volume !== BLANKET.annualVolume;
  return (
    <div className="space-y-4">
      <PageHeader title="Case Overview & Stakeholders" objective="The ICRC already has a successful global ethical procurement policy. The problem is extending it to delegations, sub-delegations and local purchasing during emergencies and cash transfer programmes." task="1 – Analyse existing procurement challenges; identify key ethical issues and stakeholder concerns." />
      <KpiRow>
        <Kpi label="Blanket unit price reduction" value={fmtPct(b.pctReduction, 2)} sub={`CHF ${case2.blanket.oldPrice} → ${case2.blanket.newPrice}`} badge={modified ? 'modified' : 'calc'} icon={Percent} />
        <Kpi label="Potential annual blanket savings" value={`CHF ${fmt(b.annualSaving, 0)}`} sub={`at ${fmt(case2.blanket.volume, 0)} blankets/yr (case: "almost CHF 900,000")`} badge={modified ? 'modified' : 'calc'} icon={PiggyBank} />
        <Kpi label="Local purchases (2009)" value="≈53%" sub="Delegations, mainly agri/vet & construction" badge="case" icon={MapPin} />
        <Kpi label="Ethical global sourcing (2018)" value="66% / 97%" sub="All purchases / EHIs" badge="case" icon={Globe2} />
        <Kpi label="Planned CTP expansion" value={fmtPct(R.ctp.pct, 0)} sub={`CHF ${CTP.from}m (2019) → ${CTP.to}m (2021) — plan, not realised`} badge="case" icon={Banknote} />
      </KpiRow>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Managerial problem definition" badge="case">
          <p className="text-sm">In April 2019 Marie Otaegui, Asia sourcing manager, was about to retire. Since 2009 she had built an ethical procurement system for mass-produced relief items: direct sourcing from audited manufacturers (bypassing traders), A/B/C supplier grading, independent lab tests, UL audits, corrective action plans and two-year frame agreements with reserved stock. By 2018 about 66% of all purchases and 97% of essential household items (EHIs) came from ethical global suppliers. <b>The remaining challenge</b>: global ready-to-ship stock and regional hubs cannot meet sudden emergency needs, and cash transfer programming is planned to triple. Both push buying to the <b>local level</b>, where purchasers struggle to find ethical suppliers, cannot always visit factories, lack expertise and are often unaware of the policy.</p>
          <SourceNote>ICRC case, pp. 1–6.</SourceNote>
        </Card>
        <Card title="Blanket savings calculator" badge={modified ? 'modified' : 'case'} subtitle="Defaults from the case (p. 3); edit to test.">
          <div className="grid grid-cols-3 gap-2">
            <Field label="Old price CHF"><NumField width="w-full" min={0} max={1000} value={case2.blanket.oldPrice} modified={case2.blanket.oldPrice !== BLANKET.oldPrice} onChange={(v) => setB('oldPrice', v)} /></Field>
            <Field label="New price CHF"><NumField width="w-full" min={0} max={1000} value={case2.blanket.newPrice} modified={case2.blanket.newPrice !== BLANKET.newPrice} onChange={(v) => setB('newPrice', v)} /></Field>
            <Field label="Units / year"><NumField width="w-full" min={0} max={1e9} value={case2.blanket.volume} modified={case2.blanket.volume !== BLANKET.annualVolume} onChange={(v) => setB('volume', v)} /></Field>
          </div>
          <table className="tbl mt-3"><tbody>
            <tr><td>Unit saving</td><td className="num">CHF {fmt(b.unitSaving, 2)}</td></tr>
            <tr><td>Reduction</td><td className="num">{fmtPct(b.pctReduction, 4)}</td></tr>
            <tr><td>Annual spend before / after</td><td className="num">CHF {fmt(b.oldSpend, 0)} / {fmt(b.newSpend, 0)}</td></tr>
            <tr><td><b>Annual saving</b></td><td className="num"><b>CHF {fmt(b.annualSaving, 0)}</b></td></tr>
          </tbody></table>
          <p className="text-[11px] muted mt-1">First ethical order: {BLANKET.firstOrder.toLocaleString()} blankets. Annual saving is derived (price gap × average volume).</p>
        </Card>
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c2-historical-sourcing" title="Ethical global sourcing coverage (case figures)" subtitle="Case definitions; reported separately from proposed KPIs" badge="case" height={260}>
          <ResponsiveContainer><BarChart data={[{ name: 'Local purchases 2009', v: 53 }, { name: 'Ethical – all 2018', v: 66 }, { name: 'Ethical – EHIs 2018', v: 97 }]} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} fontSize={10} interval={0} /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `≈${v}%`} />
            <Bar dataKey="v" name="Share" radius={[4, 4, 0, 0]} barSize={46} {...NOANIM}>{[0, 1, 2].map((i) => <Cell key={i} fill={['#94a3b8', '#257de0', '#00b894'][i]} />)}<LabelList dataKey="v" position="top" formatter={(v) => `≈${v}%`} fontSize={12} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-ctp-expansion" title="Cash transfer programming: planned expansion" subtitle="CHF million — 2021 is a PLAN stated in 2019" badge="case" height={260}>
          <ResponsiveContainer><BarChart data={[{ year: '2019 (actual base)', v: CTP.from }, { year: '2021 (planned)', v: CTP.to }]} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="year" {...AXIS} /><YAxis {...AXIS} /><Tooltip {...TOOLTIP} formatter={(v) => `CHF ${v}m`} />
            <Bar dataKey="v" name="CHF m" radius={[4, 4, 0, 0]} barSize={60} {...NOANIM}><Cell fill="#257de0" /><Cell fill="#a9cdf3" stroke="#257de0" strokeDasharray="4 3" /><LabelList dataKey="v" position="top" formatter={(v) => `CHF ${v}m`} fontSize={12} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-contributions" title="Contributions to the ICRC, 2019 (Exhibit 1)" subtitle="CHF '000" badge="case" height={260}>
          <ResponsiveContainer><PieChart>
            <Pie data={CONTRIBUTIONS_2019} dataKey="value" nameKey="name" innerRadius="50%" outerRadius="78%" stroke="#fff" strokeWidth={2} {...NOANIM}>{CONTRIBUTIONS_2019.map((d, i) => <Cell key={d.name} fill={CAT[i]} />)}</Pie>
            <Tooltip {...TOOLTIP} formatter={(v, n, p) => [`CHF ${fmt(v, 0)}k (${p.payload.pct}%)`, n]} /><Legend {...LEGEND} iconType="square" layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: 11 }} />
          </PieChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c2-ehi-beneficiaries" title="EHI beneficiaries 2009–2019 (Exhibit 6)" badge="case" height={280}>
          <ResponsiveContainer><LineChart data={EHI_BENEFICIARIES} margin={{ top: 20, right: 20, left: 10, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="year" {...AXIS} /><YAxis {...AXIS} tickFormatter={(v) => `${(v / 1e6).toFixed(1)}m`} /><Tooltip {...TOOLTIP} formatter={(v) => fmt(v, 0)} />
            <Line dataKey="value" name="Beneficiaries" stroke="#257de0" strokeWidth={2} dot={{ r: 4 }} {...NOANIM}><LabelList dataKey="value" position="top" formatter={(v) => `${(v / 1e6).toFixed(2)}m`} fontSize={9} /></Line>
          </LineChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-regional-shift" title="Geographic shift of EHI beneficiaries (Exhibit 6)" subtitle="Share of beneficiaries, 2009 vs 2019" badge="case" height={280}>
          <ResponsiveContainer><BarChart data={REGIONAL_SHARE} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="region" {...AXIS} fontSize={10} interval={0} /><YAxis {...AXIS} unit="%" /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="y2009" name="2009" fill="#a9cdf3" radius={[3, 3, 0, 0]} {...NOANIM}><LabelList dataKey="y2009" position="top" formatter={(v) => `${v}%`} fontSize={10} /></Bar>
            <Bar dataKey="y2019" name="2019" fill="#257de0" radius={[3, 3, 0, 0]} {...NOANIM}><LabelList dataKey="y2019" position="top" formatter={(v) => `${v}%`} fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Card title="Procurement challenge analysis" badge={['case', 'assumption']} subtitle="Evidence from the case; 1–5 ethical/operational severity ratings are proposed analytical judgments.">
        <DataTable filename="procurement-challenges" columns={[{ key: 'name', label: 'Challenge', render: (r) => <b>{r.name}</b>, value: (r) => r.name }, { key: 'evidence', label: 'Case evidence (paraphrased)' }, { key: 'source', label: 'Source' }, { key: 'ethical', label: 'Ethical sev.', num: true }, { key: 'operational', label: 'Operational sev.', num: true }]} rows={CHALLENGES} />
      </Card>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c2-challenge-risk-matrix" title="Challenge vs ethical-risk matrix" subtitle="x = operational severity, y = ethical severity (proposed ratings)" badge="assumption" height={340}>
          <ResponsiveContainer><ScatterChart margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
            <CartesianGrid stroke="#e2e8f0" /><XAxis type="number" dataKey="operational" domain={[1, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Operational severity', position: 'insideBottom', offset: -10, fontSize: 11 }} /><YAxis type="number" dataKey="ethical" domain={[1, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Ethical severity', angle: -90, position: 'insideLeft', fontSize: 11 }} /><ZAxis range={[80, 80]} />
            <ReferenceLine x={3.5} stroke="#cbd5e1" /><ReferenceLine y={3.5} stroke="#cbd5e1" />
            <Tooltip {...TOOLTIP} content={({ payload }) => (payload?.length ? <div className="bg-white border rounded p-2 text-xs shadow"><b>{payload[0].payload.name}</b><br />Ethical {payload[0].payload.ethical} · Operational {payload[0].payload.operational}</div> : null)} />
            <Scatter data={CHALLENGES.map((c, i) => ({ ...c, operational: c.operational + ((i % 3) - 1) * 0.08, ethical: c.ethical + ((i % 2) - 0.5) * 0.08 }))} fill="#6a4ce2" {...NOANIM}><LabelList dataKey="name" position="right" fontSize={9} formatter={(v) => (v.length > 26 ? `${v.slice(0, 24)}…` : v)} /></Scatter>
          </ScatterChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-stakeholder-matrix" title="Stakeholder priority matrix" subtitle="Influence on decisions vs impact of policy on stakeholder (proposed ratings)" badge="assumption" height={340}>
          <ResponsiveContainer><ScatterChart margin={{ top: 10, right: 40, left: 0, bottom: 20 }}>
            <CartesianGrid stroke="#e2e8f0" /><XAxis type="number" dataKey="influence" domain={[0.5, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Influence', position: 'insideBottom', offset: -10, fontSize: 11 }} /><YAxis type="number" dataKey="impact" domain={[0.5, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Impact on stakeholder', angle: -90, position: 'insideLeft', fontSize: 11 }} /><ZAxis range={[80, 80]} />
            <ReferenceLine x={3} stroke="#cbd5e1" /><ReferenceLine y={3} stroke="#cbd5e1" />
            <Tooltip {...TOOLTIP} content={({ payload }) => (payload?.length ? <div className="bg-white border rounded p-2 text-xs shadow max-w-xs"><b>{payload[0].payload.name}</b><br />{payload[0].payload.concern}</div> : null)} />
            <Scatter data={STAKEHOLDERS.map((s, i) => ({ ...s, influence: s.influence + ((i % 3) - 1) * 0.1, impact: s.impact + ((i % 2) - 0.5) * 0.12 }))} fill="#257de0" {...NOANIM}><LabelList dataKey="name" position="right" fontSize={9} formatter={(v) => v.split(' (')[0].slice(0, 24)} /></Scatter>
          </ScatterChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Card title="Stakeholder analysis" badge="assumption">
        <DataTable filename="stakeholders" columns={[{ key: 'name', label: 'Stakeholder', render: (r) => <b>{r.name}</b>, value: (r) => r.name }, { key: 'interest', label: 'Interests & responsibilities' }, { key: 'concern', label: 'Concerns' }, { key: 'conflict', label: 'Potential conflict' }, { key: 'influence', label: 'Influence', num: true }, { key: 'impact', label: 'Impact', num: true }]} rows={STAKEHOLDERS} />
      </Card>
      <div className="grid xl:grid-cols-2 gap-4">
        <Card title="Historical timeline (Exhibit 5 & text)" badge="case">
          <ol className="relative border-l border-slate-200 ml-2 space-y-2.5">{TIMELINE.map((t) => <li key={t.year + t.event} className="ml-4 text-sm"><span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-teal-600" /><b className="text-teal-800">{t.year}</b> — {t.event} <span className="text-[11px] muted">({t.source})</span></li>)}</ol>
        </Card>
        <Card title="Historical procurement KPIs (case)" badge="case" subtitle="Observations vs plans are distinguished; not identical to proposed KPI definitions.">
          <DataTable filename="historical-kpis" columns={[{ key: 'label', label: 'Indicator' }, { key: 'value', label: 'Value', num: true, render: (r) => `${r.qualifier ? `${r.qualifier} ` : ''}${r.value.toLocaleString()}${r.unit === '%' ? '%' : ` ${r.unit}`}`, value: (r) => r.value }, { key: 'year', label: 'Year' }, { key: 'source', label: 'Source' }]} rows={HISTORICAL_KPIS} />
          <Callout tone="info">CHF 150m CTP for 2021 is a stated plan, not a verified amount. Exhibit 6 regional bars give only percentages; absolute regional counts are not labelled and are therefore not reproduced.</Callout>
        </Card>
      </div>
      <Insights items={R.insights.overview.concat(['Ethical issues: labour and human rights in supplier factories, traceability through traders, neutrality of suppliers in conflict zones, local market harm, quality failures that breach "do no harm", and loss of control under cash programmes.', 'Key stakeholder tension: donors and HQ want cost-effective, reputation-safe buying; delegations need speed; communities need markets protected; workers need standards upheld without abrupt contract loss.'])} filename="case2-overview-insights.txt" />
      <Methodology what="Extracts case evidence, exhibits, challenges and stakeholders; computes blanket savings and planned CTP growth." why="Task 1 requires analysing current challenges, ethical issues and stakeholder concerns." formulas={['Unit saving = 4.65 − 2.86 = CHF 1.79; reduction = 1.79/4.65 = 38.49%', 'Annual saving = 1.79 × 500,000 = CHF 895,000', 'CTP growth = (150 − 50)/50 = 200% (planned)']} limitations={['Severity and stakeholder ratings are proposed judgments', 'Historical data end in 2019']} />
    </div>
  );
}

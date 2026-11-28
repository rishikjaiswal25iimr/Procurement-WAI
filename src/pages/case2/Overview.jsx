import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList, ReferenceLine } from 'recharts';
import { PiggyBank, Percent, Globe2, Banknote, MapPin, ListChecks, Users } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { BLANKET, CTP, HISTORICAL_KPIS, CONTRIBUTIONS_2019, EHI_BENEFICIARIES, REGIONAL_SHARE, TIMELINE, CHALLENGES, STAKEHOLDERS } from '../../data/icrc/caseData.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Insights, Methodology, Field, Note, Badge, Collapsible } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, CAT } from '../../components/charts.jsx';
import { fmt, fmtPct } from '../../utils/format.js';

/** Spread overlapping points on a small circle so numbered markers do not collide. */
function spread(rows, xk, yk) {
  const groups = {};
  rows.forEach((r, i) => { const k = `${r[xk]}-${r[yk]}`; (groups[k] = groups[k] || []).push(i); });
  return rows.map((r, i) => {
    const g = groups[`${r[xk]}-${r[yk]}`];
    const pos = g.indexOf(i);
    const ang = (2 * Math.PI * pos) / g.length;
    const rad = g.length > 1 ? 0.18 : 0;
    return { ...r, n: i + 1, [xk]: r[xk] + rad * Math.cos(ang), [yk]: r[yk] + rad * Math.sin(ang) };
  });
}
const numbered = (fill) => function Marker({ cx, cy, payload }) {
  return <g><circle cx={cx} cy={cy} r={9} fill={fill} stroke="#fff" strokeWidth={1.5} /><text x={cx} y={cy + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#fff">{payload.n}</text></g>;
};
function NumList({ items }) {
  return <span className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-0.5 text-[10.5px] text-slate-600">{items.map((x, i) => <span key={x} className="truncate" title={x}><b className="text-slate-800">{i + 1}</b> {x}</span>)}</span>;
}

export default function Overview() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const b = R.blanket;
  const setB = (k, v) => update2((s) => { s.blanket[k] = v; return s; });
  const modified = case2.blanket.oldPrice !== BLANKET.oldPrice || case2.blanket.newPrice !== BLANKET.newPrice || case2.blanket.volume !== BLANKET.annualVolume;
  return (
    <div className="space-y-4">
      <PageHeader title="Overview & Stakeholders" objective="Extending a proven global ethical procurement policy to local, emergency and cash-based buying." />
      <KpiRow>
        <Kpi label="Blanket unit price reduction" value={fmtPct(b.pctReduction, 2)} sub={`CHF ${case2.blanket.oldPrice} → ${case2.blanket.newPrice}`} badge={modified ? 'modified' : 'calc'} icon={Percent} />
        <Kpi label="Potential annual blanket savings" value={`CHF ${fmt(b.annualSaving, 0)}`} sub={`${fmt(case2.blanket.volume, 0)} blankets/yr`} badge={modified ? 'modified' : 'calc'} icon={PiggyBank} />
        <Kpi label="Local purchases (2009)" value="≈53%" sub="Delegation purchases" badge="case" icon={MapPin} />
        <Kpi label="Ethical global sourcing (2018)" value="66% / 97%" sub="All purchases / EHIs" badge="case" icon={Globe2} />
        <Kpi label="Planned CTP expansion" value={fmtPct(R.ctp.pct, 0)} sub={`CHF ${CTP.from}m → ${CTP.to}m (plan)`} badge="case" icon={Banknote} />
      </KpiRow>
      <div className="grid xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 card grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {[
            ['Situation', ['Ethical global sourcing since 2009: direct, audited manufacturers', 'A/B/C grading, lab tests, UL audits, corrective plans', '≈66% of purchases and ≈97% of EHIs ethically sourced (2018)']],
            ['Complication', ['Emergencies exceed reserved and hub stocks', 'Cash transfers set to triple (plan), shifting buying to local markets', 'Local buyers lack suppliers, factory access, expertise and policy awareness']],
            ['Key question', ['How can the successor extend the ethical policy to delegations and sub-delegations — fast enough for emergencies, workable under cash programmes, without compromising principles?']],
          ].map(([t, items]) => (
            <div key={t} className="p-4">
              <div className="flex items-center gap-2 mb-1.5"><h3 className="section-title">{t}</h3>{t !== 'Key question' && <Badge kind="case" />}</div>
              <ul className="text-sm space-y-1">{items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1 w-1 rounded-full bg-slate-400 shrink-0" />{x}</li>)}</ul>
            </div>
          ))}
        </div>
        <Card title="Blanket savings calculator" badge={modified ? 'modified' : 'case'}>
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
          <Note>First ethical order: {BLANKET.firstOrder.toLocaleString()} blankets. Saving = price gap × average volume (case p. 3).</Note>
        </Card>
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c2-historical-sourcing" title="Sourcing coverage" badge="case" height={260}>
          <ResponsiveContainer><BarChart data={[{ name: "Local '09", v: 53 }, { name: "Ethical all '18", v: 66 }, { name: "Ethical EHI '18", v: 97 }]} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} fontSize={10} interval={0} /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `≈${v}%`} />
            <Bar dataKey="v" name="Share" radius={[4, 4, 0, 0]} barSize={46} {...NOANIM}>{[0, 1, 2].map((i) => <Cell key={i} fill={['#94a3b8', '#257de0', '#00b894'][i]} />)}<LabelList dataKey="v" position="top" formatter={(v) => `≈${v}%`} fontSize={12} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-ctp-expansion" title="Cash transfer programming" subtitle="CHF million · 2021 = plan" badge="case" height={260}>
          <ResponsiveContainer><BarChart data={[{ year: '2019 (base)', v: CTP.from }, { year: '2021 (plan)', v: CTP.to }]} margin={{ top: 26, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="year" {...AXIS} /><YAxis {...AXIS} domain={[0, 180]} /><Tooltip {...TOOLTIP} formatter={(v) => `CHF ${v}m`} />
            <Bar dataKey="v" name="CHF m" radius={[4, 4, 0, 0]} barSize={60} {...NOANIM}><Cell fill="#257de0" /><Cell fill="#a9cdf3" stroke="#257de0" strokeDasharray="4 3" /><LabelList dataKey="v" position="top" offset={8} formatter={(v) => `CHF ${v}m`} fontSize={12} fill="#0f172a" /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-contributions" title="Contributions 2019" subtitle="CHF '000 · Exhibit 1" badge="case" height={260}>
          <ResponsiveContainer><PieChart>
            <Pie data={CONTRIBUTIONS_2019} dataKey="value" nameKey="name" cx="50%" cy="42%" innerRadius={42} outerRadius={70} stroke="#fff" strokeWidth={2} label={(d) => (d.pct > 5 ? `${d.pct}%` : '')} labelLine={false} {...NOANIM}>{CONTRIBUTIONS_2019.map((d, i) => <Cell key={d.name} fill={CAT[i]} />)}</Pie>
            <Tooltip {...TOOLTIP} formatter={(v, n, p) => [`CHF ${fmt(v, 0)}k (${p.payload.pct}%)`, n]} /><Legend {...LEGEND} iconType="square" wrapperStyle={{ fontSize: 10, lineHeight: '14px' }} />
          </PieChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c2-ehi-beneficiaries" title="EHI beneficiaries 2009–2019" subtitle="Exhibit 6" badge="case" height={280}>
          <ResponsiveContainer><LineChart data={EHI_BENEFICIARIES} margin={{ top: 20, right: 20, left: 10, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="year" {...AXIS} /><YAxis {...AXIS} tickFormatter={(v) => `${(v / 1e6).toFixed(1)}m`} /><Tooltip {...TOOLTIP} formatter={(v) => fmt(v, 0)} />
            <Line dataKey="value" name="Beneficiaries" stroke="#257de0" strokeWidth={2} dot={{ r: 4 }} {...NOANIM}><LabelList dataKey="value" position="top" formatter={(v) => `${(v / 1e6).toFixed(2)}m`} fontSize={9} /></Line>
          </LineChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-regional-shift" title="Regional shift of beneficiaries" subtitle="Share, 2009 vs 2019 · Exhibit 6" badge="case" height={280}>
          <ResponsiveContainer><BarChart data={REGIONAL_SHARE.map((r) => ({ ...r, short: { 'Africa': 'Africa', 'Europe & the Americas': 'Europe & Americas', 'Asia & the Pacific': 'Asia-Pacific', 'Middle East & North Africa': 'MENA' }[r.region] }))} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="short" {...AXIS} fontSize={11} interval={0} /><YAxis {...AXIS} unit="%" /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="y2009" name="2009" fill="#a9cdf3" radius={[3, 3, 0, 0]} {...NOANIM}><LabelList dataKey="y2009" position="top" formatter={(v) => `${v}%`} fontSize={10} /></Bar>
            <Bar dataKey="y2019" name="2019" fill="#257de0" radius={[3, 3, 0, 0]} {...NOANIM}><LabelList dataKey="y2019" position="top" formatter={(v) => `${v}%`} fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c2-challenge-risk-matrix" title="Procurement challenges: ethical vs operational severity" subtitle="Top-right = priority" badge="assumption" height={300} note={<NumList items={CHALLENGES.map((c) => c.name)} />}>
          <ResponsiveContainer><ScatterChart margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
            <CartesianGrid stroke="#e2e8f0" /><XAxis type="number" dataKey="operational" domain={[1, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Operational severity', position: 'insideBottom', offset: -10, fontSize: 11 }} /><YAxis type="number" dataKey="ethical" domain={[1, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Ethical severity', angle: -90, position: 'insideLeft', fontSize: 11 }} /><ZAxis range={[80, 80]} />
            <ReferenceLine x={3.5} stroke="#cbd5e1" /><ReferenceLine y={3.5} stroke="#cbd5e1" />
            <Tooltip {...TOOLTIP} content={({ payload }) => (payload?.length ? <div className="bg-white border rounded p-2 text-xs shadow"><b>{payload[0].payload.name}</b><br />Ethical {payload[0].payload.ethical} · Operational {payload[0].payload.operational}</div> : null)} />
            <Scatter data={spread(CHALLENGES, 'operational', 'ethical')} shape={numbered('#6a4ce2')} {...NOANIM} />
          </ScatterChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-stakeholder-matrix" title="Stakeholder matrix" subtitle="Influence vs impact of the policy" badge="assumption" height={300} note={<NumList items={STAKEHOLDERS.map((c) => c.name.split(' (')[0])} />}>
          <ResponsiveContainer><ScatterChart margin={{ top: 10, right: 40, left: 0, bottom: 20 }}>
            <CartesianGrid stroke="#e2e8f0" /><XAxis type="number" dataKey="influence" domain={[0.5, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Influence', position: 'insideBottom', offset: -10, fontSize: 11 }} /><YAxis type="number" dataKey="impact" domain={[0.5, 5.5]} ticks={[1, 2, 3, 4, 5]} {...AXIS} label={{ value: 'Impact on stakeholder', angle: -90, position: 'insideLeft', fontSize: 11 }} /><ZAxis range={[80, 80]} />
            <ReferenceLine x={3} stroke="#cbd5e1" /><ReferenceLine y={3} stroke="#cbd5e1" />
            <Tooltip {...TOOLTIP} content={({ payload }) => (payload?.length ? <div className="bg-white border rounded p-2 text-xs shadow max-w-xs"><b>{payload[0].payload.name}</b><br />{payload[0].payload.concern}</div> : null)} />
            <Scatter data={spread(STAKEHOLDERS, 'influence', 'impact')} shape={numbered('#257de0')} {...NOANIM} />
          </ScatterChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <Collapsible title={`Challenge evidence (${CHALLENGES.length})`} icon={ListChecks}>
          <DataTable filename="procurement-challenges" compact columns={[{ key: 'name', label: 'Challenge', render: (r) => <b title={r.evidence} className="cursor-help">{r.name}</b>, value: (r) => r.name }, { key: 'evidence', label: 'Case evidence', hidden: true }, { key: 'source', label: 'Source' }, { key: 'ethical', label: 'Ethical', num: true }, { key: 'operational', label: 'Operational', num: true }]} rows={CHALLENGES} />
        </Collapsible>
        <Collapsible title={`Stakeholder interests & conflicts (${STAKEHOLDERS.length})`} icon={Users}>
          <DataTable filename="stakeholders" compact columns={[{ key: 'name', label: 'Stakeholder', render: (r) => <b>{r.name}</b>, value: (r) => r.name }, { key: 'interest', label: 'Interests', hidden: true }, { key: 'concern', label: 'Main concern', render: (r) => <span className="text-xs">{r.concern}</span>, value: (r) => r.concern }, { key: 'conflict', label: 'Tension', render: (r) => <span className="text-xs">{r.conflict}</span>, value: (r) => r.conflict }, { key: 'influence', label: 'Infl.', num: true }, { key: 'impact', label: 'Impact', num: true }]} rows={STAKEHOLDERS} />
        </Collapsible>
      </div>
      <Card title="Policy evolution" badge="case" subtitle="Exhibit 5 and case text">
        <div className="overflow-x-auto"><ol className="flex gap-0 min-w-[1100px]">{TIMELINE.slice(1).map((t, i) => (
          <li key={t.year + t.event} className="flex-1 relative pt-6 pr-3">
            <span className="absolute top-2 left-0 right-0 h-0.5 bg-slate-200" /><span className={`absolute top-0.5 left-0 h-3.5 w-3.5 rounded-full ring-2 ring-white ${i === TIMELINE.length - 2 ? 'bg-amber-500' : 'bg-teal-600'}`} />
            <div className="text-xs font-bold text-teal-800">{t.year}</div><div className="text-[11.5px] text-slate-600 leading-snug mt-0.5" title={`Source: ${t.source}`}>{t.event}</div>
          </li>))}</ol></div>
      </Card>
      <Collapsible title="Historical case figures & sources" icon={ListChecks}>
        <DataTable filename="historical-kpis" compact columns={[{ key: 'label', label: 'Indicator' }, { key: 'value', label: 'Value', num: true, render: (r) => `${r.qualifier ? `${r.qualifier} ` : ''}${r.value.toLocaleString()}${r.unit === '%' ? '%' : ` ${r.unit}`}`, value: (r) => r.value }, { key: 'year', label: 'Year' }, { key: 'source', label: 'Source' }]} rows={HISTORICAL_KPIS} />
        <Note>CHF 150m for 2021 is a stated plan, not a realised amount. Exhibit 6 regional bars are labelled with percentages only, so absolute regional counts are not reproduced.</Note>
      </Collapsible>
      <Insights items={[`Ethical sourcing and savings coexisted: blanket price fell ${(R.blanket.pctReduction * 100).toFixed(1)}% (≈CHF ${Math.round(R.blanket.annualSaving / 1000)}k a year).`, 'The gap is local, not global: emergencies and cash programmes push buying to markets where the policy is not operational.', 'Priority ethical issues: traceability via traders, neutrality in conflict zones, labour conditions, local market harm and loss of control under cash transfers.', 'Core stakeholder tension: delegations need speed; donors and HQ need accountability; communities need markets protected.', 'Needs shifted from Asia-Pacific (50% in 2009) to the Middle East & North Africa (51% in 2019), demanding regional agility.']} filename="case2-overview-insights.txt" />
      <Methodology what="Extracts case evidence, exhibits, challenges and stakeholders; computes blanket savings and planned CTP growth." why="Task 1 requires analysing current challenges, ethical issues and stakeholder concerns." formulas={['Unit saving = 4.65 − 2.86 = CHF 1.79; reduction = 1.79/4.65 = 38.49%', 'Annual saving = 1.79 × 500,000 = CHF 895,000', 'CTP growth = (150 − 50)/50 = 200% (planned)']} limitations={['Severity and stakeholder ratings are proposed judgments', 'Historical data end in 2019']} />
    </div>
  );
}

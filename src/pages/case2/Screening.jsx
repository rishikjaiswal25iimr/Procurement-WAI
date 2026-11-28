import { useState } from 'react';
import { BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell, LabelList, ReferenceLine } from 'recharts';
import { Plus, Trash2, RotateCcw, Download, UserCheck, ShieldX, Hourglass, BadgeCheck } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { SCREENING_QUESTIONS, DIMENSIONS, SCREEN_STATUS, RATING_SCALE } from '../../models/ethicalScreening.js';
import { ILLUSTRATIVE_SUPPLIERS } from '../../data/icrc/assumptions.js';
import { uid } from '../../models/math.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Insights, Methodology, Field, Select, Callout, Status, Badge } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Heatmap } from '../../components/Heatmap.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, CAT } from '../../components/charts.jsx';
import { downloadJSON } from '../../exports/download.js';
import { fmtPct } from '../../utils/format.js';

export const statusTone = (s) => ({ approved: 'good', conditional: 'warn', pending: 'pending', escalate: 'bad', rejected: 'bad', 'not-approved': 'bad' }[s] || 'info');
const statusLabel = { approved: 'Approved', conditional: 'Conditional', pending: 'Pending', escalate: 'Escalate', rejected: 'Rejected', 'not-approved': 'Not approved' };

export default function Screening() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const [showDefs, setShowDefs] = useState(false);
  const selId = case2.suppliers.some((s) => s.id === case2.selectedSupplier) ? case2.selectedSupplier : case2.suppliers[0]?.id;
  const sup = case2.suppliers.find((s) => s.id === selId);
  const A = R.assessments.find((a) => a.profile.id === selId);
  const setSup = (fn) => update2((s) => { fn(s.suppliers.find((x) => x.id === selId)); return s; });
  const wTotal = Object.values(case2.dimensionWeights).reduce((a, b) => a + (Number(b) || 0), 0);
  const addSupplier = () => update2((s) => {
    const id = uid('sup');
    s.suppliers.push({ id, name: 'New supplier', location: '', type: 'Manufacturer', illustrative: false, archetype: 'User-entered', unitPrice: null, ratings: Object.fromEntries(DIMENSIONS.map((d) => [d.id, null])), evidence: {}, screening: Object.fromEntries(SCREENING_QUESTIONS.map((q) => [q.id, { status: 'unavailable', note: '' }])), residualRisk: 'moderate', notes: '', correctiveDeadline: '' });
    s.selectedSupplier = id;
    return s;
  });
  const del = (id) => update2((s) => ({ ...s, suppliers: s.suppliers.filter((x) => x.id !== id), selectedSupplier: s.suppliers.find((x) => x.id !== id)?.id }));
  const resetIllustrative = () => update2((s) => ({ ...s, suppliers: [...JSON.parse(JSON.stringify(ILLUSTRATIVE_SUPPLIERS)), ...s.suppliers.filter((x) => !x.illustrative)], selectedSupplier: 'sup-beta' }));
  const counts = (st) => R.assessments.filter((a) => a.status === st).length;

  const radar = DIMENSIONS.map((d) => ({ dim: d.name.split(' ')[0], ...Object.fromEntries(R.assessments.map((a) => [a.profile.id, a.compliance.rows.find((r) => r.id === d.id).rating ?? 0])) }));
  const contrib = A ? A.compliance.rows.map((r) => ({ name: r.name, contribution: r.contribution ?? 0, max: r.weight, missing: r.missing })) : [];
  const completeness = R.assessments.map((a, i) => ({ name: a.profile.name.replace(' (illustrative)', ''), value: a.compliance.completeness * 100, i }));

  return (
    <div className="space-y-4">
      <PageHeader title="Ethical Supplier Screening" objective="Two-stage engine: (1) non-compensatory mandatory screening of prohibited practices, then (2) a weighted 0–5 compliance matrix with A/B/C grading. Mandatory outcomes and unacceptable residual risk override any score." task="2 – Ethical supplier-screening and risk-assessment matrix (human rights, labour, corruption, environment, conflicts of interest, compliance)." />
      <KpiRow>
        <Kpi label="Approved (Grade A)" value={counts('approved')} sub={`of ${R.assessments.length} assessed`} icon={BadgeCheck} tone="good" />
        <Kpi label="Conditional (CAP)" value={counts('conditional')} sub="Corrective action plan" icon={UserCheck} tone="warn" />
        <Kpi label="Pending / on hold" value={counts('pending')} sub="Evidence or investigation" icon={Hourglass} />
        <Kpi label="Rejected / escalated / C" value={counts('rejected') + counts('escalate') + counts('not-approved')} icon={ShieldX} tone="bad" />
        <Kpi label="Selected supplier score" value={A?.compliance.score != null ? A.compliance.score.toFixed(1) : `${A?.compliance.lower.toFixed(0)}–${A?.compliance.upper.toFixed(0)}`} sub={A?.grade ? `Grade ${A.grade}` : 'Grade pending'} />
      </KpiRow>

      <div className="grid xl:grid-cols-4 gap-4">
        <Card title="Supplier profiles" badge="illustrative" actions={[<button key="a" type="button" className="btn-secondary btn-xs" onClick={addSupplier}><Plus size={13} />New</button>, <button key="r" type="button" className="btn-ghost btn-xs" onClick={resetIllustrative} title="Reset illustrative profiles"><RotateCcw size={13} /></button>]}>
          <div className="space-y-1.5">
            {R.assessments.map((a) => (
              <button key={a.profile.id} type="button" onClick={() => update2((s) => ({ ...s, selectedSupplier: a.profile.id }))} className={`w-full text-left rounded-lg border px-3 py-2 ${a.profile.id === selId ? 'border-teal-500 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <div className="flex justify-between items-start gap-2"><span className="text-sm font-medium">{a.profile.name}</span><Status tone={statusTone(a.status)}>{statusLabel[a.status]}</Status></div>
                <div className="text-xs muted mt-0.5">{a.profile.archetype} · {a.compliance.score != null ? `${a.compliance.score.toFixed(0)}/100` : `${a.compliance.lower.toFixed(0)}–${a.compliance.upper.toFixed(0)}`} · Grade {a.grade ?? '—'}</div>
              </button>
            ))}
          </div>
          <p className="text-[11px] muted mt-2">Illustrative profiles are hypothetical and are not linked to real suppliers in the case. Assessments are saved in your browser.</p>
        </Card>

        {sup && A && (
          <Card className="xl:col-span-3" title={`Assessment – ${sup.name}`} badge={sup.illustrative ? 'illustrative' : 'modified'} actions={[
            <button key="e" type="button" className="btn-secondary btn-xs" onClick={() => downloadJSON(`assessment-${sup.name.replace(/\W+/g, '-')}.json`, { supplier: sup, result: { screening: A.screening.label, compliance: A.compliance, grade: A.grade, decision: A.decision, reasons: A.reasons, correctiveActions: A.correctiveActions } })}><Download size={13} />Export</button>,
            <button key="d" type="button" className="btn-ghost btn-xs text-red-600" onClick={() => del(sup.id)}><Trash2 size={13} />Delete</button>]}>
            <div className="grid md:grid-cols-5 gap-2 mb-3">
              <Field label="Name"><input className="input" value={sup.name} onChange={(e) => setSup((x) => { x.name = e.target.value; })} /></Field>
              <Field label="Location"><input className="input" value={sup.location} onChange={(e) => setSup((x) => { x.location = e.target.value; })} /></Field>
              <Field label="Supplier type"><Select value={sup.type} onChange={(v) => setSup((x) => { x.type = v; })} options={['Manufacturer', 'Trader', 'Local workshop', 'Merchant (voucher)', 'Service provider']} /></Field>
              <Field label="Residual ethical risk"><Select value={sup.residualRisk} onChange={(v) => setSup((x) => { x.residualRisk = v; })} options={['low', 'moderate', 'high', 'critical']} /></Field>
              <Field label="Corrective action deadline"><input type="date" className="input" value={sup.correctiveDeadline || ''} onChange={(e) => setSup((x) => { x.correctiveDeadline = e.target.value; })} /></Field>
            </div>
            <div className={`rounded-lg p-3 mb-3 border ${statusTone(A.status) === 'good' ? 'bg-emerald-50 border-emerald-200' : statusTone(A.status) === 'warn' ? 'bg-amber-50 border-amber-200' : statusTone(A.status) === 'bad' ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex flex-wrap items-center gap-2"><Status tone={statusTone(A.status)}>{statusLabel[A.status]}</Status><b className="text-sm">{A.decision}</b></div>
              <div className="text-xs mt-1 text-slate-700">Stage 1: {A.screening.label} · Stage 2: {A.compliance.score != null ? `${A.compliance.score.toFixed(2)}/100 → Grade ${A.grade}` : `range ${A.compliance.lower.toFixed(1)}–${A.compliance.upper.toFixed(1)} (evidence ${fmtPct(A.compliance.completeness, 0)})`} · Residual risk: {A.residual}</div>
              {A.reasons.length > 0 && <ul className="list-disc ml-5 text-xs mt-1">{A.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
              {A.screening.actions.length > 0 && <ul className="list-disc ml-5 text-xs mt-1">{A.screening.actions.map((r) => <li key={r}>{r}</li>)}</ul>}
            </div>
            <div className="grid 2xl:grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-semibold mb-1">Stage 1 – Mandatory ethical screening <Badge kind="assumption">non-compensatory</Badge></h4>
                <table className="tbl"><thead><tr><th>Prohibition</th><th>Status</th><th>Evidence / justification</th></tr></thead>
                  <tbody>{A.screening.items.map((q) => (
                    <tr key={q.id} className={q.status === 'confirmed' ? 'bg-red-50' : q.status === 'suspected' ? 'bg-amber-50' : ''}>
                      <td className="text-xs">{q.label}<div className="text-[10px] muted">{q.severity} · {q.ref}</div>{q.flag && <div className="text-[10px] text-amber-700">{q.flag}</div>}</td>
                      <td><select className="input text-xs w-36" value={sup.screening[q.id]?.status || 'unavailable'} onChange={(e) => setSup((x) => { x.screening[q.id] = { ...(x.screening[q.id] || {}), status: e.target.value }; })} aria-label={`${q.label} status`}>{Object.entries(SCREEN_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
                      <td><input className="input text-xs" value={sup.screening[q.id]?.note || ''} onChange={(e) => setSup((x) => { x.screening[q.id] = { ...(x.screening[q.id] || { status: 'unavailable' }), note: e.target.value }; })} placeholder="Evidence / note" aria-label={`${q.label} note`} /></td>
                    </tr>))}</tbody></table>
              </div>
              <div>
                <h4 className="text-sm font-semibold mb-1 flex items-center justify-between">Stage 2 – Weighted compliance matrix <button type="button" className="btn-ghost btn-xs" onClick={() => setShowDefs(!showDefs)}>{showDefs ? 'Hide' : 'Show'} definitions</button></h4>
                <table className="tbl"><thead><tr><th>Dimension</th><th className="text-right">Weight %</th><th>Rating (0–5)</th><th className="text-right">Points</th></tr></thead>
                  <tbody>{DIMENSIONS.map((d) => {
                    const row = A.compliance.rows.find((r) => r.id === d.id);
                    return (
                      <tr key={d.id}>
                        <td className="text-xs"><b>{d.name}</b>{showDefs && <div className="text-[11px] muted mt-0.5">{d.definition}<br /><i>Questions:</i> {d.questions.join(' ')}<br /><i>Evidence:</i> {d.evidence}</div>}
                          <input className="input text-xs mt-1" placeholder="Evidence reviewed" value={sup.evidence?.[d.id] || ''} onChange={(e) => setSup((x) => { x.evidence = { ...(x.evidence || {}), [d.id]: e.target.value }; })} aria-label={`${d.name} evidence`} /></td>
                        <td className="num"><NumField width="w-14" min={0} max={100} value={case2.dimensionWeights[d.id]} onChange={(v) => update2((s) => { s.dimensionWeights[d.id] = v; return s; })} ariaLabel={`${d.name} weight`} /></td>
                        <td><select className="input text-xs w-36" value={sup.ratings[d.id] == null ? 'missing' : String(sup.ratings[d.id])} onChange={(e) => setSup((x) => { x.ratings[d.id] = e.target.value === 'missing' ? null : Number(e.target.value); })} aria-label={`${d.name} rating`}>
                          <option value="missing">Missing evidence</option>{RATING_SCALE.map((r) => <option key={r.v} value={r.v}>{r.v} – {r.label}</option>)}</select></td>
                        <td className="num">{row.contribution != null ? row.contribution.toFixed(1) : <span className="text-amber-700 text-xs">n/a</span>}</td>
                      </tr>);
                  })}
                    <tr><td className="font-semibold">Total</td><td className={`num font-semibold ${Math.abs(wTotal - 100) > 0.01 ? 'text-red-700' : ''}`}>{wTotal.toFixed(0)}%</td><td /><td className="num font-semibold">{A.compliance.score != null ? A.compliance.score.toFixed(1) : `${A.compliance.lower.toFixed(1)}–${A.compliance.upper.toFixed(1)}`}</td></tr></tbody></table>
                {Math.abs(wTotal - 100) > 0.01 && <p className="text-xs text-amber-700 mt-1">Weights total {wTotal.toFixed(1)}% — scores are rescaled to 100 automatically. <button type="button" className="underline" onClick={() => update2((s) => { const t = Object.values(s.dimensionWeights).reduce((a, b) => a + b, 0) || 1; Object.keys(s.dimensionWeights).forEach((k) => { s.dimensionWeights[k] = (s.dimensionWeights[k] / t) * 100; }); return s; })}>Normalise to 100%</button></p>}
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <Field label="Grade A threshold (proposed)"><NumField width="w-full" min={0} max={100} value={case2.thresholds.A} onChange={(v) => update2((s) => { s.thresholds.A = Math.max(v, s.thresholds.B); return s; })} /></Field>
                  <Field label="Grade B threshold (proposed)"><NumField width="w-full" min={0} max={100} value={case2.thresholds.B} onChange={(v) => update2((s) => { s.thresholds.B = Math.min(v, s.thresholds.A); return s; })} /></Field>
                </div>
                <Field label="Notes"><textarea className="input text-xs mt-1" rows={2} value={sup.notes || ''} onChange={(e) => setSup((x) => { x.notes = e.target.value; })} /></Field>
                {A.correctiveActions.length > 0 && <div className="mt-2"><p className="text-xs font-semibold">Recommended corrective actions</p><ul className="list-disc ml-5 text-xs">{A.correctiveActions.map((c) => <li key={c.dimension}><b>{c.dimension}</b> ({c.rating}/5): {c.action}</li>)}</ul></div>}
              </div>
            </div>
          </Card>
        )}
      </div>

      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c2-compliance-radar" title="Ethical compliance radar" subtitle="Ratings 0–5 (missing shown as 0)" badge="illustrative" height={320}>
          <ResponsiveContainer><RadarChart data={radar} outerRadius="70%">
            <PolarGrid stroke="#e2e8f0" /><PolarAngleAxis dataKey="dim" tick={{ fontSize: 11, fill: '#334155' }} /><PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 9 }} angle={90} />
            {R.assessments.map((a, i) => <Radar key={a.profile.id} name={a.profile.name.replace(' (illustrative)', '')} dataKey={a.profile.id} stroke={CAT[i % CAT.length]} fill={CAT[i % CAT.length]} fillOpacity={a.profile.id === selId ? 0.18 : 0.02} strokeWidth={a.profile.id === selId ? 3 : 1.5} {...NOANIM} />)}
            <Legend {...LEGEND} /><Tooltip {...TOOLTIP} />
          </RadarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-weighted-contribution" title={`Weighted contribution – ${sup?.name ?? ''}`} subtitle="Points earned vs maximum per dimension" badge="calc" height={320}>
          <ResponsiveContainer><BarChart data={contrib} layout="vertical" margin={{ left: 20, right: 30 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" domain={[0, 25]} {...AXIS} /><YAxis type="category" dataKey="name" width={120} {...AXIS} fontSize={10} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(1)} /><Legend {...LEGEND} iconType="square" />
            <Bar dataKey="max" name="Maximum (weight)" fill="#e2e8f0" barSize={16} {...NOANIM} />
            <Bar dataKey="contribution" name="Earned" barSize={16} radius={[0, 4, 4, 0]} {...NOANIM}>{contrib.map((c) => <Cell key={c.name} fill={c.missing ? '#f2a600' : '#257de0'} />)}<LabelList dataKey="contribution" position="right" formatter={(v) => v.toFixed(1)} fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-evidence-completeness" title="Evidence completeness" subtitle="Share of the 6 dimensions with rated evidence" badge="calc" height={320}>
          <ResponsiveContainer><BarChart data={completeness} margin={{ top: 20, right: 10, left: 0, bottom: 20 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} fontSize={10} interval={0} /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(0)}%`} />
            <ReferenceLine y={100} stroke="#15803d" strokeDasharray="4 3" />
            <Bar dataKey="value" name="Completeness" radius={[4, 4, 0, 0]} {...NOANIM}>{completeness.map((c) => <Cell key={c.name} fill={c.value >= 100 ? '#00b894' : '#f2a600'} />)}<LabelList dataKey="value" position="top" formatter={(v) => `${v.toFixed(0)}%`} fontSize={11} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <ChartCard id="c2-supplier-heatmap" title="Supplier comparison heatmap" subtitle="Dimension ratings (0–5), score, grade and decision" badge="illustrative" height="auto">
        <Heatmap cols={[...DIMENSIONS.map((d) => d.name.split(' ')[0]), 'Score', 'Decision']} cellW={104} labelW={200}
          rows={R.assessments.map((a) => ({ label: a.profile.name.replace(' (illustrative)', ''), cells: [
            ...a.compliance.rows.map((r) => ({ value: r.rating, text: r.rating == null ? 'missing' : String(r.rating), color: r.rating == null ? '#fef3c7' : undefined })),
            { value: null, text: a.compliance.score != null ? `${a.compliance.score.toFixed(0)} (${a.grade})` : `${a.compliance.lower.toFixed(0)}–${a.compliance.upper.toFixed(0)}`, color: '#f8fafc' },
            { value: null, text: statusLabel[a.status], color: { good: '#bbf7d0', warn: '#fde68a', bad: '#fecaca', pending: '#e2e8f0', info: '#e2e8f0' }[statusTone(a.status)] },
          ] }))} lo={0} hi={5} />
      </ChartCard>
      <Card title="Comparative assessment" badge="calc">
        <DataTable filename="supplier-assessments" columns={[
          { key: 'n', label: 'Supplier', render: (a) => a.profile.name, value: (a) => a.profile.name },
          { key: 't', label: 'Type', render: (a) => a.profile.type, value: (a) => a.profile.type },
          { key: 'scr', label: 'Stage 1 screening', render: (a) => a.screening.label, value: (a) => a.screening.label },
          { key: 's', label: 'Score', num: true, render: (a) => (a.compliance.score != null ? a.compliance.score.toFixed(1) : `${a.compliance.lower.toFixed(0)}–${a.compliance.upper.toFixed(0)}`), value: (a) => a.compliance.score ?? `${a.compliance.lower}-${a.compliance.upper}` },
          { key: 'g', label: 'Grade', render: (a) => a.grade ?? 'pending', value: (a) => a.grade ?? 'pending' },
          { key: 'r', label: 'Residual risk', render: (a) => a.residual, value: (a) => a.residual },
          { key: 'd', label: 'Decision', render: (a) => <Status tone={statusTone(a.status)}>{a.decision}</Status>, value: (a) => a.decision },
          { key: 'cap', label: 'CAP deadline', render: (a) => a.profile.correctiveDeadline || '—', value: (a) => a.profile.correctiveDeadline },
        ]} rows={R.assessments} rowKey={(a) => a.profile.id} />
      </Card>
      <Insights items={[...R.insights.screening, 'Emergency procurement may use a rapid version of Stage 1, but never skips it.']} filename="case2-screening-insights.txt" />
      <Methodology what="Mandatory pass/fail screening followed by a weighted compliance score and A/B/C grade." why="Reflects the case's A/B/C practice while making it usable by local purchasers and preventing compensation of grave violations by good scores."
        formulas={['Compliance score = Σ Weight_d × Rating_d / 5 (out of 100)', 'Missing evidence: lower bound (missing = 0) to upper bound (missing = 5); no grade until complete', 'Grade A ≥ 80; B 60–<80; C < 60 (proposed)']}
        assumptions={['Weights 20/20/15/15/15/15 are proposed', 'Any dimension rated 0 → escalate; rated 1 caps at conditional', 'Critical residual risk → not approved; high → mitigation required', '"Not applicable" needs a written justification']}
        limitations={['Ratings rely on available evidence, which may be remote in conflict zones', 'Thresholds should be calibrated after the pilot']} task="Task 2 — screening & risk matrix covering human rights, labour, corruption, environment, conflicts of interest and supplier compliance." />
    </div>
  );
}

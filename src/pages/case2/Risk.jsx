import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList, Cell } from 'recharts';
import { Plus, Trash2, AlertTriangle, ShieldCheck, Clock, TrendingDown, RotateCcw } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { LIKELIHOOD, IMPACT, RISK_CATEGORIES, PROHIBITED_CATEGORIES } from '../../models/riskAssessment.js';
import { DEFAULT_RISKS } from '../../data/icrc/assumptions.js';
import { Card, Kpi, KpiRow, PageHeader, Insights, Methodology, Select, Status, Toggle, Callout } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND } from '../../components/charts.jsx';
import { fmtPct } from '../../utils/format.js';

export const LEVEL_COLOR = { Low: '#bbf7d0', Moderate: '#fde68a', High: '#fdba74', Critical: '#fca5a5' };
const levelTone = { Low: 'good', Moderate: 'warn', High: 'bad', Critical: 'bad' };
const cellLevel = (s) => (s >= 17 ? 'Critical' : s >= 10 ? 'High' : s >= 5 ? 'Moderate' : 'Low');

function RiskMatrix({ summary, mode, onSelect, selected }) {
  const m = summary.matrix(mode);
  const cw = 92; const ch = 62; const L = 120; const T = 30;
  return (
    <svg viewBox={`0 0 ${L + 5 * cw + 10} ${T + 5 * ch + 50}`} width="100%" style={{ maxWidth: 620 }} role="img" aria-label="5 by 5 risk heatmap">
      {[5, 4, 3, 2, 1].map((l, ri) => (
        <g key={l}>
          <text x={L - 8} y={T + ri * ch + ch / 2 + 4} fontSize="11" textAnchor="end" fill="#334155">{l} {LIKELIHOOD[l - 1]}</text>
          {[1, 2, 3, 4, 5].map((i) => {
            const items = m[l - 1][i - 1];
            const sel = selected && selected[0] === l && selected[1] === i;
            return (
              <g key={i} onClick={() => onSelect(sel ? null : [l, i])} style={{ cursor: 'pointer' }}>
                <title>{`L${l} × I${i} = ${l * i} (${cellLevel(l * i)}): ${items.map((r) => r.id).join(', ') || 'no risks'}`}</title>
                <rect x={L + (i - 1) * cw + 1} y={T + ri * ch + 1} width={cw - 2} height={ch - 2} rx="5" fill={LEVEL_COLOR[cellLevel(l * i)]} stroke={sel ? '#0f172a' : '#fff'} strokeWidth={sel ? 2.5 : 1} />
                <text x={L + (i - 1) * cw + 8} y={T + ri * ch + 15} fontSize="10" fill="#475569">{l * i}</text>
                {items.length > 0 && <><circle cx={L + (i - 0.5) * cw} cy={T + ri * ch + ch / 2 + 2} r={13} fill="#0f172a" /><text x={L + (i - 0.5) * cw} y={T + ri * ch + ch / 2 + 6} fontSize="12" textAnchor="middle" fill="#fff" fontWeight="600">{items.length}</text></>}
              </g>
            );
          })}
        </g>
      ))}
      {[1, 2, 3, 4, 5].map((i) => <text key={i} x={L + (i - 0.5) * cw} y={T + 5 * ch + 16} fontSize="10.5" textAnchor="middle" fill="#334155">{i} {IMPACT[i - 1]}</text>)}
      <text x={L + 2.5 * cw} y={T + 5 * ch + 38} fontSize="12" textAnchor="middle" fill="#0f172a" fontWeight="600">Impact →</text>
      <text x={10} y={18} fontSize="12" fill="#0f172a" fontWeight="600">Likelihood ↑</text>
    </svg>
  );
}

export default function Risk() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const S = R.risks;
  const [mode, setMode] = useState('residual');
  const [cell, setCell] = useState(null);
  const [editAll, setEditAll] = useState(false);
  const setRisk = (id, k, v) => update2((s) => { s.risks.find((r) => r.id === id)[k] = v; return s; });
  const addRisk = () => update2((s) => { const n = s.risks.length + 1; s.risks.push({ id: `R${String(n).padStart(2, '0')}${Math.random().toString(36).slice(2, 4)}`, category: 'Supply', description: 'New risk', cause: '', stakeholders: '', inhL: 3, inhI: 3, controls: '', mitigation: '', resL: 2, resI: 2, owner: '', dueDate: '', status: 'Open', notes: '' }); return s; });
  const filtered = cell ? S.assessed.filter((r) => (mode === 'inherent' ? r.inhL : r.resL) === cell[0] && (mode === 'inherent' ? r.inhI : r.resI) === cell[1]) : S.assessed;
  const byRisk = S.priority.map((r) => ({ id: r.id, Inherent: r.inherentScore, Residual: r.residualScore }));
  const byCat = S.byCategory.map((c) => ({ ...c, name: c.category })).sort((a, b) => b.residual - a.residual);
  const eff = S.assessed.map((r) => ({ id: r.id, reduction: r.reduction * 100 })).sort((a, b) => b.reduction - a.reduction);
  const sel = (r, k, opts) => <select className={`input text-xs ${typeof opts[0] === 'number' ? 'w-14' : k === 'category' ? 'w-36' : 'w-28'}`} value={r[k]} onChange={(e) => setRisk(r.id, k, typeof opts[0] === 'number' ? Number(e.target.value) : e.target.value)} aria-label={`${r.id} ${k}`}>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  const txt = (r, k, w = 'w-40') => <input className={`input text-xs ${w}`} value={r[k] || ''} onChange={(e) => setRisk(r.id, k, e.target.value)} aria-label={`${r.id} ${k}`} />;

  return (
    <div className="space-y-4">
      <PageHeader title="Ethical Risk Assessment & Register" objective="Score inherent and residual risk on a 5×5 likelihood × impact matrix. Residual risk uses revised, justified likelihood and impact — never an automatic percentage cut. A severe human-rights or neutrality impact cannot be hidden by a low likelihood." task="2 – Risk-assessment matrix." />
      <Callout tone="info">All initial ratings, owners and dates are <b>hypothetical demonstration values</b> unless the description cites case evidence. Classification thresholds (1–4 Low, 5–9 Moderate, 10–16 High, 17–25 Critical) are proposed.</Callout>
      <KpiRow>
        <Kpi label="Risks in register" value={S.assessed.length} badge="illustrative" />
        <Kpi label="High / Critical (residual)" value={S.highCriticalResidual} sub={`Inherent: ${S.counts.inherent.High + S.counts.inherent.Critical}`} icon={AlertTriangle} tone={S.highCriticalResidual ? 'bad' : 'good'} />
        <Kpi label="Critical (residual)" value={S.criticalResidual} icon={ShieldCheck} tone={S.criticalResidual ? 'bad' : 'good'} />
        <Kpi label="Portfolio risk reduction" value={fmtPct(S.portfolioReduction, 0)} sub="Σ inherent → Σ residual" icon={TrendingDown} />
        <Kpi label="Overdue mitigations" value={S.overdue.length} icon={Clock} tone={S.overdue.length ? 'warn' : 'good'} />
      </KpiRow>
      <div className="grid xl:grid-cols-5 gap-4">
        <ChartCard className="xl:col-span-3" id={`c2-risk-heatmap-${mode}`} title={`Interactive 5×5 risk heatmap – ${mode}`} subtitle="Number = count of risks; click a cell to filter the register" badge="illustrative" height="auto">
          <div className="flex gap-2 mb-2" data-export-ignore="true">{['inherent', 'residual'].map((m) => <button key={m} type="button" className={m === mode ? 'btn-primary btn-xs' : 'btn-secondary btn-xs'} onClick={() => { setMode(m); setCell(null); }}>{m}</button>)}{cell && <button type="button" className="btn-ghost btn-xs" onClick={() => setCell(null)}>Clear filter (L{cell[0]}×I{cell[1]})</button>}</div>
          <RiskMatrix summary={S} mode={mode} onSelect={setCell} selected={cell} />
        </ChartCard>
        <Card className="xl:col-span-2" title={cell ? `Risks in L${cell[0]} × I${cell[1]}` : 'Risk priority ranking (residual)'} badge="calc">
          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">{(cell ? filtered : S.priority).map((r) => (
            <div key={r.id} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <div className="flex justify-between gap-2"><span><b>{r.id}</b> · {r.description}</span><Status tone={levelTone[r.residualLevel]}>{r.residualLevel} {r.residualScore}</Status></div>
              <div className="text-xs muted">{r.category} · inherent {r.inherentScore} ({r.inherentLevel}){r.residualOverride ? ' · ethical override applied' : ''}{r.overdue ? ' · OVERDUE' : ''}</div>
            </div>))}{cell && !filtered.length && <p className="muted text-sm">No risks in this cell.</p>}</div>
        </Card>
      </div>
      <Card title="Interactive risk register" badge={['illustrative', 'modified']} actions={[<Toggle key="t" checked={editAll} onChange={setEditAll} label="Show all fields" />, <button key="a" type="button" className="btn-secondary btn-xs" onClick={addRisk}><Plus size={13} />Add risk</button>, <button key="r" type="button" className="btn-ghost btn-xs" onClick={() => update2((s) => ({ ...s, risks: JSON.parse(JSON.stringify(DEFAULT_RISKS)) }))}><RotateCcw size={13} />Reset</button>]}>
        <DataTable filename="risk-register" maxHeight={560} columns={[
          { key: 'id', label: 'ID' },
          { key: 'category', label: 'Category', render: (r) => sel(r, 'category', RISK_CATEGORIES) },
          { key: 'description', label: 'Description', render: (r) => txt(r, 'description', 'w-56') },
          ...(editAll ? [{ key: 'cause', label: 'Cause', render: (r) => txt(r, 'cause') }, { key: 'stakeholders', label: 'Affected stakeholders', render: (r) => txt(r, 'stakeholders') }, { key: 'controls', label: 'Existing controls', render: (r) => txt(r, 'controls') }] : []),
          { key: 'inhL', label: 'Inh. L', render: (r) => sel(r, 'inhL', [1, 2, 3, 4, 5]) },
          { key: 'inhI', label: 'Inh. I', render: (r) => sel(r, 'inhI', [1, 2, 3, 4, 5]) },
          { key: 'inherentScore', label: 'Inherent', render: (r) => <Status tone={levelTone[r.inherentLevel]}>{r.inherentScore} {r.inherentLevel}</Status>, value: (r) => `${r.inherentScore} ${r.inherentLevel}` },
          { key: 'mitigation', label: 'Proposed mitigation', render: (r) => txt(r, 'mitigation', 'w-56') },
          { key: 'resL', label: 'Res. L', render: (r) => sel(r, 'resL', [1, 2, 3, 4, 5]) },
          { key: 'resI', label: 'Res. I', render: (r) => sel(r, 'resI', [1, 2, 3, 4, 5]) },
          { key: 'residualScore', label: 'Residual', render: (r) => <span><Status tone={levelTone[r.residualLevel]}>{r.residualScore} {r.residualLevel}</Status>{r.residualOverride && <span className="block text-[10px] text-red-700">ethical override</span>}{r.residualAboveInherent && <span className="block text-[10px] text-amber-700">residual &gt; inherent?</span>}</span>, value: (r) => `${r.residualScore} ${r.residualLevel}` },
          { key: 'owner', label: 'Owner', render: (r) => txt(r, 'owner', 'w-36') },
          { key: 'dueDate', label: 'Target date', render: (r) => <input type="date" className={`input text-xs w-32 ${r.overdue ? 'input-invalid' : ''}`} value={r.dueDate || ''} onChange={(e) => setRisk(r.id, 'dueDate', e.target.value)} aria-label={`${r.id} due date`} /> },
          { key: 'status', label: 'Status', render: (r) => sel(r, 'status', ['Open', 'In progress', 'Closed']) },
          ...(editAll ? [{ key: 'notes', label: 'Evidence & notes', render: (r) => txt(r, 'notes') }] : []),
          { key: 'del', label: '', noExport: true, render: (r) => <button type="button" className="btn-ghost btn-xs text-red-600" onClick={() => update2((s) => ({ ...s, risks: s.risks.filter((x) => x.id !== r.id) }))} aria-label={`Delete ${r.id}`}><Trash2 size={13} /></button> },
        ]} rows={S.assessed} />
        <p className="text-xs muted mt-1">Prohibited categories with override: {PROHIBITED_CATEGORIES.join(', ')} — impact ≥ 4 ⇒ at least High; impact 5 with likelihood ≥ 3 ⇒ Critical.</p>
      </Card>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c2-inherent-vs-residual" title="Inherent vs residual risk score by risk" badge="illustrative" height={340}>
          <ResponsiveContainer><BarChart data={byRisk} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="id" {...AXIS} fontSize={10} interval={0} /><YAxis {...AXIS} domain={[0, 25]} /><Tooltip {...TOOLTIP} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="Inherent" fill="#fdba74" radius={[3, 3, 0, 0]} {...NOANIM} /><Bar dataKey="Residual" fill="#257de0" radius={[3, 3, 0, 0]} {...NOANIM} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-risk-by-category" title="Risk exposure by category (Σ scores)" badge="illustrative" height={340}>
          <ResponsiveContainer><BarChart data={byCat} layout="vertical" margin={{ left: 20, right: 30 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" {...AXIS} /><YAxis type="category" dataKey="name" width={130} {...AXIS} fontSize={10} /><Tooltip {...TOOLTIP} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="inherent" name="Inherent" fill="#fdba74" barSize={9} {...NOANIM} /><Bar dataKey="residual" name="Residual" fill="#257de0" barSize={9} {...NOANIM} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c2-risk-level-counts" title="High & critical risk count" subtitle="Number of risks by level" badge="calc" height={260}>
          <ResponsiveContainer><BarChart data={['Low', 'Moderate', 'High', 'Critical'].map((l) => ({ level: l, Inherent: S.counts.inherent[l], Residual: S.counts.residual[l] }))} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="level" {...AXIS} /><YAxis {...AXIS} allowDecimals={false} /><Tooltip {...TOOLTIP} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="Inherent" fill="#cbd5e1" radius={[3, 3, 0, 0]} {...NOANIM}><LabelList dataKey="Inherent" position="top" fontSize={10} /></Bar>
            <Bar dataKey="Residual" radius={[3, 3, 0, 0]} {...NOANIM}>{['Low', 'Moderate', 'High', 'Critical'].map((l) => <Cell key={l} fill={{ Low: '#15803d', Moderate: '#d97706', High: '#ea580c', Critical: '#dc2626' }[l]} />)}<LabelList dataKey="Residual" position="top" fontSize={10} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c2-mitigation-effectiveness" title="Mitigation effectiveness" subtitle="(inherent − residual) / inherent" badge="calc" height={260}>
          <ResponsiveContainer><BarChart data={eff} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="id" {...AXIS} fontSize={9} interval={0} angle={-60} textAnchor="end" height={40} /><YAxis {...AXIS} unit="%" /><Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(0)}%`} />
            <Bar dataKey="reduction" name="Reduction" fill="#00b894" radius={[3, 3, 0, 0]} {...NOANIM} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <Card title="Risk owner summary & overdue actions" badge="calc">
          <DataTable filename="risk-owners" compact columns={[{ key: 'owner', label: 'Owner' }, { key: 'total', label: 'Risks', num: true }, { key: 'highCritical', label: 'High/Crit', num: true }, { key: 'overdue', label: 'Overdue', num: true, render: (r) => (r.overdue ? <span className="text-red-700 font-semibold">{r.overdue}</span> : 0), value: (r) => r.overdue }]} rows={S.owners} rowKey={(r) => r.owner} />
          {S.overdue.length > 0 && <p className="text-xs text-red-700 mt-2">Overdue: {S.overdue.map((r) => `${r.id} (${r.dueDate})`).join(', ')}</p>}
        </Card>
      </div>
      <Insights items={R.insights.risk} filename="case2-risk-insights.txt" />
      <Methodology what="Risk register with inherent and residual 5×5 scoring, ethical-severity override and action tracking." why="Lets local purchasers prioritise due diligence while preventing low-probability grave harms from being dismissed."
        formulas={['Risk score = Likelihood × Impact (1–25)', '1–4 Low · 5–9 Moderate · 10–16 High · 17–25 Critical (proposed)', 'Mitigation effectiveness = (inherent − residual)/inherent', 'Overdue = target date passed and status ≠ Closed']}
        assumptions={['Residual ratings are entered explicitly with justification', 'Override applies to human rights, child/forced labour and neutrality']} limitations={['Likelihood/impact ratings are subjective', 'Ordinal scales multiplied together are a convention, not a measurement']} />
    </div>
  );
}

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell } from 'recharts';
import { Plus, Trash2, RotateCcw, CalendarClock, ListTodo, AlertCircle, ShieldCheck } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { DEFAULT_TASKS, DEFAULT_CAS } from '../../data/icrc/assumptions.js';
import { RACI, IMPLEMENTATION_EXTRAS } from '../../data/icrc/policy.js';
import { fmtDate, addMonths } from '../../models/implementation.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Insights, Methodology, Field, Status, Callout } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP } from '../../components/charts.jsx';

const PHASE_COLOR = { Design: '#257de0', Pilot: '#f47230', Expansion: '#00b894', Review: '#6a4ce2' };
const RACI_COLOR = { R: '#257de0', A: '#0f172a', C: '#f2a600', I: '#cbd5e1' };

function Gantt({ sched, startDate }) {
  const rows = sched.rows;
  const months = Math.ceil(sched.totalMonths);
  const L = 300; const mw = 52; const rh = 22; const T = 34;
  const W = L + months * mw + 10; const H = T + rows.length * rh + 10;
  const todayOffset = (() => { const s = new Date(startDate); const t = new Date(); return (t.getFullYear() - s.getFullYear()) * 12 + (t.getMonth() - s.getMonth()) + (t.getDate() - s.getDate()) / 30; })();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 720 }} role="img" aria-label="Implementation Gantt chart">
      {[...Array(months)].map((_, m) => { const d = addMonths(startDate, m); return <g key={m}><rect x={L + m * mw} y={T - 4} width={mw} height={H - T} fill={m % 2 ? '#f8fafc' : '#ffffff'} /><text x={L + m * mw + mw / 2} y={14} fontSize="10" textAnchor="middle" fill="#334155">M{m + 1}</text><text x={L + m * mw + mw / 2} y={26} fontSize="9" textAnchor="middle" fill="#94a3b8">{d ? d.toLocaleString('en', { month: 'short', year: '2-digit' }) : ''}</text></g>; })}
      {rows.map((r, i) => {
        const y = T + i * rh;
        const x = L + r.offset * mw;
        const w = Math.max(4, r.dur * mw - 2);
        return (
          <g key={r.id}>
            <title>{`${r.name}\n${r.startStr} → ${r.endStr}\nOwner: ${r.owner}\nProgress ${r.progress}% · ${r.status}${r.dependsOn?.length ? `\nDepends on: ${r.dependsOn.join(', ')}` : ''}`}</title>
            <text x={6} y={y + 14} fontSize="10.5" fill={r.overdue ? '#dc2626' : '#334155'}>{r.id} {r.name.length > 46 ? `${r.name.slice(0, 44)}…` : r.name}</text>
            <rect x={x} y={y + 3} width={w} height={rh - 7} rx="4" fill={PHASE_COLOR[r.phase] || '#64748b'} fillOpacity={0.25} stroke={r.overdue ? '#dc2626' : PHASE_COLOR[r.phase]} strokeWidth={r.overdue ? 2 : 1} />
            <rect x={x} y={y + 3} width={(w * r.progress) / 100} height={rh - 7} rx="4" fill={PHASE_COLOR[r.phase] || '#64748b'} />
          </g>
        );
      })}
      {todayOffset >= 0 && todayOffset <= months && <g><line x1={L + todayOffset * mw} x2={L + todayOffset * mw} y1={T - 6} y2={H} stroke="#dc2626" strokeDasharray="4 3" /><text x={L + todayOffset * mw + 3} y={T - 8} fontSize="9" fill="#dc2626">today</text></g>}
    </svg>
  );
}

export default function Implementation() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const S = R.roadmap;
  const setTask = (id, k, v) => update2((s) => { s.roadmap.tasks.find((t) => t.id === id)[k] = v; return s; });
  const setCA = (id, k, v) => update2((s) => { s.correctiveActions.find((c) => c.id === id)[k] = v; return s; });
  const phases = ['Design', 'Pilot', 'Expansion', 'Review'].map((p) => { const rs = S.rows.filter((r) => r.phase === p); const end = rs.reduce((m, r) => (r.end > m ? r.end : m), new Date(0)); return { phase: p, progress: rs.length ? rs.reduce((a, r) => a + r.progress * r.dur, 0) / rs.reduce((a, r) => a + r.dur, 0) : 0, end: fmtDate(end), n: rs.length, overdue: rs.filter((r) => r.overdue).length }; });
  const txt = (r, k, w = 'w-40', setter = setTask) => <input className={`input text-xs ${w}`} value={r[k] || ''} onChange={(e) => setter(r.id, k, e.target.value)} aria-label={`${r.id} ${k}`} />;
  const sel = (r, k, opts, setter = setTask) => <select className="input text-xs w-28" value={r[k]} onChange={(e) => setter(r.id, k, e.target.value)} aria-label={`${r.id} ${k}`}>{opts.map((o) => <option key={o}>{o}</option>)}</select>;

  return (
    <div className="space-y-4">
      <PageHeader title="Implementation Roadmap & Governance" objective="A 12-month programme (design → pilot → expansion → review) with owners, dependencies, governance roles, escalation and verified corrective-action tracking." task="4 – Implementation roadmap: governance, supplier communication, due diligence, training, monitoring/audits, escalation and periodic review." />
      <KpiRow>
        <Kpi label="Overall progress" value={`${S.overall.toFixed(0)}%`} sub="Duration-weighted" icon={ListTodo} />
        <Kpi label="Activities" value={S.rows.length} sub="4 phases" badge="assumption" />
        <Kpi label="Overdue activities" value={S.overdue.length} icon={AlertCircle} tone={S.overdue.length ? 'bad' : 'good'} />
        <Kpi label="Programme end" value={fmtDate(addMonths(case2.roadmap.startDate, S.totalMonths))} sub={`${S.totalMonths.toFixed(1)} months`} icon={CalendarClock} />
        <Kpi label="CAs verified closed" value={`${R.ca.verified} / ${R.ca.rows.length}`} sub={`${R.ca.awaiting} awaiting verification`} icon={ShieldCheck} />
      </KpiRow>
      <Card title="Roadmap settings & activities" badge={['assumption', 'modified']} actions={[
        <Field key="d" label=""><input type="date" className="input text-xs" value={case2.roadmap.startDate} onChange={(e) => update2((s) => { s.roadmap.startDate = e.target.value || s.roadmap.startDate; return s; })} aria-label="Start date" /></Field>,
        <button key="a" type="button" className="btn-secondary btn-xs" onClick={() => update2((s) => { s.roadmap.tasks.push({ id: `t${s.roadmap.tasks.length + 1}${Math.random().toString(36).slice(2, 4)}`, phase: 'Expansion', name: 'New activity', startMonth: 7, duration: 1, owner: '', progress: 0, status: 'Not started', priority: 'Medium', dependsOn: [] }); return s; })}><Plus size={13} />Activity</button>,
        <button key="r" type="button" className="btn-ghost btn-xs" onClick={() => update2((s) => { s.roadmap.tasks = JSON.parse(JSON.stringify(DEFAULT_TASKS)); return s; })}><RotateCcw size={13} />Reset</button>]}>
        <DataTable filename="implementation-roadmap" maxHeight={460} columns={[
          { key: 'id', label: 'ID' },
          { key: 'phase', label: 'Phase', render: (r) => sel(r, 'phase', ['Design', 'Pilot', 'Expansion', 'Review']) },
          { key: 'name', label: 'Activity', render: (r) => txt(r, 'name', 'w-72') },
          { key: 'startMonth', label: 'Start M', num: true, render: (r) => <NumField width="w-14" min={1} max={36} step={1} value={r.startMonth} onChange={(v) => setTask(r.id, 'startMonth', Math.round(v))} /> },
          { key: 'duration', label: 'Dur (m)', num: true, render: (r) => <NumField width="w-14" min={0.5} max={36} step={0.5} value={r.duration} onChange={(v) => setTask(r.id, 'duration', v)} /> },
          { key: 'dates', label: 'Scheduled', render: (r) => <span className="text-xs whitespace-nowrap">{r.startStr} → {r.endStr}{r.shifted && <span className="block text-[10px] text-amber-700">shifted by dependency</span>}</span>, value: (r) => `${r.startStr} to ${r.endStr}` },
          { key: 'owner', label: 'Owner', render: (r) => txt(r, 'owner', 'w-44') },
          { key: 'dependsOn', label: 'Depends on', render: (r) => <input className="input text-xs w-20" value={(r.dependsOn || []).join(' ')} onChange={(e) => setTask(r.id, 'dependsOn', e.target.value.split(/[\s,]+/).filter(Boolean))} aria-label={`${r.id} dependencies`} />, value: (r) => (r.dependsOn || []).join(' ') },
          { key: 'progress', label: 'Progress %', num: true, render: (r) => <NumField width="w-14" min={0} max={100} value={r.progress} onChange={(v) => setTask(r.id, 'progress', v)} /> },
          { key: 'status', label: 'Status', render: (r) => sel(r, 'status', ['Not started', 'In progress', 'Done', 'Blocked']) },
          { key: 'priority', label: 'Priority', render: (r) => sel(r, 'priority', ['High', 'Medium', 'Low']) },
          { key: 'flag', label: '', render: (r) => (r.overdue ? <Status tone="bad">overdue</Status> : r.behind ? <Status tone="warn">behind</Status> : null), value: (r) => (r.overdue ? 'overdue' : r.behind ? 'behind' : '') },
          { key: 'del', label: '', noExport: true, render: (r) => <button type="button" className="btn-ghost btn-xs text-red-600" onClick={() => update2((s) => { s.roadmap.tasks = s.roadmap.tasks.filter((t) => t.id !== r.id); return s; })} aria-label={`Delete ${r.id}`}><Trash2 size={13} /></button> },
        ]} rows={S.rows} />
      </Card>
      <ChartCard id="c2-gantt" title="Implementation Gantt chart" subtitle="Filled portion = progress; red outline = overdue; dependencies shift start dates" config={`Start ${case2.roadmap.startDate}`} badge="assumption" height="auto">
        <div className="overflow-x-auto"><Gantt sched={S} startDate={case2.roadmap.startDate} /></div>
        <div className="flex gap-4 text-xs mt-2">{Object.entries(PHASE_COLOR).map(([p, c]) => <span key={p} className="flex items-center gap-1"><span className="h-3 w-3 rounded-sm" style={{ background: c }} />{p}</span>)}</div>
      </ChartCard>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard id="c2-phase-progress" title="Progress dashboard by phase" badge="calc" height={240}>
          <ResponsiveContainer><BarChart data={phases} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="phase" {...AXIS} /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(0)}%`} />
            <Bar dataKey="progress" name="Progress" radius={[4, 4, 0, 0]} {...NOANIM}>{phases.map((p) => <Cell key={p.phase} fill={PHASE_COLOR[p.phase]} />)}<LabelList dataKey="progress" position="top" formatter={(v) => `${v.toFixed(0)}%`} fontSize={11} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <Card title="Milestone tracker" badge="assumption">
          <table className="tbl"><thead><tr><th>Milestone</th><th>Due</th><th>Status</th></tr></thead><tbody>
            {phases.map((p) => <tr key={p.phase}><td>{p.phase} complete ({p.n} activities)</td><td className="text-xs">{p.end}</td><td><Status tone={p.progress >= 100 ? 'good' : p.overdue ? 'bad' : 'pending'}>{p.progress >= 100 ? 'Achieved' : p.overdue ? `${p.overdue} overdue` : `${p.progress.toFixed(0)}%`}</Status></td></tr>)}
          </tbody></table>
        </Card>
        <Card title="Overdue / behind-schedule summary" badge="calc">
          {S.overdue.length + S.behind.length === 0 ? <p className="text-sm muted">No overdue or behind-schedule activities as of today.</p> : (
            <ul className="text-sm space-y-1">{S.overdue.map((r) => <li key={r.id}><Status tone="bad">overdue</Status> {r.id} {r.name} (end {r.endStr}, {r.progress}%)</li>)}{S.behind.map((r) => <li key={r.id}><Status tone="warn">behind</Status> {r.id} {r.name} ({r.progress}%)</li>)}</ul>
          )}
          <p className="text-xs muted mt-2">"Behind" = progress more than 15 points below elapsed time share.</p>
        </Card>
      </div>
      <Card title="Governance model – RACI matrix" badge="assumption" subtitle="Exactly one Accountable (A) per activity; Responsible (R) may be shared.">
        <div className="overflow-x-auto">
          <table className="tbl"><thead><tr><th>Activity</th>{RACI.roles.map((r) => <th key={r} className="text-center text-[10px] whitespace-normal w-20">{r}</th>)}</tr></thead>
            <tbody>{RACI.rows.map((row) => <tr key={row.activity}><td className="text-sm">{row.activity}</td>{row.cells.map((c, i) => <td key={i} className="text-center"><span className="inline-grid place-items-center h-6 w-6 rounded text-xs font-bold" style={{ background: RACI_COLOR[c], color: c === 'A' ? '#fff' : '#0f172a' }}>{c}</span></td>)}</tr>)}</tbody>
          </table>
        </div>
        <div className="grid md:grid-cols-3 gap-3 mt-3 text-sm">
          <div><b>Geneva HQ (LOG)</b> owns policy, thresholds, Geneva approvals and the supplier database. <b>Ethics & compliance</b> owns investigations, whistle-blowing and policy review drafting.</div>
          <div><b>Regional procurement teams</b> are accountable for screening quality, audits and corrective actions in their region; <b>delegations/sub-delegations</b> request, screen (rapid) and buy within limits; <b>procurement officers</b> execute.</div>
          <div><b>EcoSec</b> owns cash/voucher market assessments; <b>independent auditors</b> verify; <b>suppliers</b> are responsible for remediation and disclosure.</div>
        </div>
      </Card>
      <Card title="Additional implementation requirements" badge="assumption">
        <DataTable filename="implementation-requirements" columns={[{ key: 'k', label: 'Requirement', render: (r) => <b>{r.k}</b>, value: (r) => r.k }, { key: 'v', label: 'Proposed approach' }]} rows={IMPLEMENTATION_EXTRAS.map(([k, v]) => ({ id: k, k, v }))} />
      </Card>
      <Card title="Corrective action tracker" badge={['illustrative', 'modified']} subtitle="An action is 'Verified closed' only with 100% progress + closure evidence + independent verification." actions={[
        <button key="a" type="button" className="btn-secondary btn-xs" onClick={() => update2((s) => { s.correctiveActions.push({ id: `CA${s.correctiveActions.length + 1}`, supplier: '', issue: '', severity: 'Major', action: '', owner: '', dueDate: '', progress: 0, evidence: '', verified: false, closedDate: '' }); return s; })}><Plus size={13} />Action</button>,
        <button key="r" type="button" className="btn-ghost btn-xs" onClick={() => update2((s) => ({ ...s, correctiveActions: JSON.parse(JSON.stringify(DEFAULT_CAS)) }))}><RotateCcw size={13} />Reset</button>]}>
        <DataTable filename="corrective-actions" columns={[
          { key: 'id', label: 'ID' },
          { key: 'supplier', label: 'Supplier', render: (r) => txt(r, 'supplier', 'w-44', setCA) },
          { key: 'issue', label: 'Non-compliance', render: (r) => txt(r, 'issue', 'w-48', setCA) },
          { key: 'severity', label: 'Severity', render: (r) => sel(r, 'severity', ['Minor', 'Major', 'Critical'], setCA) },
          { key: 'action', label: 'Corrective action', render: (r) => txt(r, 'action', 'w-48', setCA) },
          { key: 'owner', label: 'Owner', render: (r) => txt(r, 'owner', 'w-36', setCA) },
          { key: 'dueDate', label: 'Due', render: (r) => <input type="date" className={`input text-xs w-32 ${r.overdue ? 'input-invalid' : ''}`} value={r.dueDate || ''} onChange={(e) => setCA(r.id, 'dueDate', e.target.value)} aria-label={`${r.id} due`} /> },
          { key: 'progress', label: 'Progress', num: true, render: (r) => <NumField width="w-14" min={0} max={100} value={r.progress} onChange={(v) => setCA(r.id, 'progress', v)} /> },
          { key: 'evidence', label: 'Evidence of closure', render: (r) => txt(r, 'evidence', 'w-44', setCA) },
          { key: 'verified', label: 'Verified', render: (r) => <input type="checkbox" className="accent-teal-600 h-4 w-4" checked={!!r.verified} onChange={(e) => setCA(r.id, 'verified', e.target.checked)} aria-label={`${r.id} verified`} /> },
          { key: 'status', label: 'Verification status', render: (r) => <Status tone={r.status === 'Verified closed' ? 'good' : r.status === 'Overdue' ? 'bad' : r.status.startsWith('Awaiting') ? 'warn' : 'pending'}>{r.status}</Status> },
          { key: 'escalation', label: 'Escalation', render: (r) => <span className="text-xs">{r.escalation}</span> },
          { key: 'del', label: '', noExport: true, render: (r) => <button type="button" className="btn-ghost btn-xs text-red-600" onClick={() => update2((s) => ({ ...s, correctiveActions: s.correctiveActions.filter((c) => c.id !== r.id) }))} aria-label={`Delete ${r.id}`}><Trash2 size={13} /></button> },
        ]} rows={R.ca.rows} />
        <Callout tone="info">Escalation path: supplier reminder → regional procurement manager (Major, overdue) → Geneva ethics &amp; compliance with suspension option (Critical, overdue), consistent with the frame agreement's 3-month warning or immediate cancellation clause (Exhibit 4, Art. 9.3).</Callout>
      </Card>
      <Insights items={[...R.insights.implementation, 'Pilot in 2–3 delegations before scaling, because local expertise and supplier availability vary strongly across regions.', 'Periodic review: annual policy review plus ad-hoc review after major incidents, using KPI trends, audit findings and whistle-blowing data.']} filename="case2-implementation-insights.txt" />
      <Methodology what="Dependency-aware schedule, RACI governance and evidence-based corrective-action verification." why="The professor asks for a roadmap covering governance, communication, due diligence, training, monitoring/audits, escalation and review." formulas={['Start = max(planned start, end of predecessors)', 'Overall progress = Σ progress × duration / Σ duration', 'Verified closed ⇔ progress = 100% ∧ evidence ∧ independent verification']} assumptions={['12-month default programme', 'Owners and durations are proposals']} limitations={['Resource estimates are qualitative', 'Dates assume the start date entered']} />
    </div>
  );
}

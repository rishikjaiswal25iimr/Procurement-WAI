import { ArrowDown, Download, ShieldAlert, ClipboardCheck, Gauge, Briefcase, Route, Activity, Landmark, FileText } from 'lucide-react';
import { REPF_COMPONENTS, PRINCIPLES, STANDARDS, REPF_POLICY } from '../../data/icrc/policy.js';
import { Card, PageHeader, Badge, Methodology, Insights, Collapsible, Note } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { downloadText } from '../../exports/download.js';
import { policyMarkdown } from '../../exports/reportBuilder.js';

const ICONS = [ShieldAlert, ClipboardCheck, Gauge, Briefcase, Route, Activity, Landmark];

export default function Framework({ onTab }) {
  return (
    <div className="space-y-4">
      <PageHeader title="Ethical Procurement Framework" objective="Risk-Based Ethical Procurement Framework (REPF) — builds on ICRC global practice and extends it to local, emergency and cash-based buying." />
      <ChartCard id="c2-repf-flowchart" title="REPF process" subtitle="Ethical gates first; commercial evaluation only for suppliers that pass. Click a step to open its tab." badge="assumption" height="auto">
        <div className="grid md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
          <div className="space-y-2">
            {REPF_COMPONENTS.slice(0, 4).map((c, i) => {
              const I = ICONS[i];
              return (
                <div key={c.id}>
                  <button type="button" onClick={() => onTab(c.tab)} className="w-full text-left rounded-lg border-2 px-3 py-2.5 hover:shadow" style={{ borderColor: i < 3 ? '#257de0' : '#00b894', background: i < 3 ? '#eef6fd' : '#ecfdf5' }}>
                    <div className="flex items-center gap-2 font-semibold text-sm"><I size={16} />{c.id}. {c.name}</div>
                    <p className="text-xs text-slate-600 mt-0.5">{c.desc}</p>
                  </button>
                  {i < 3 && <div className="flex justify-center text-slate-400"><ArrowDown size={16} /></div>}
                </div>
              );
            })}
          </div>
          <div className="hidden md:flex flex-col justify-center items-center text-xs text-slate-500 px-2">
            <div className="rounded-lg bg-red-50 text-red-700 ring-1 ring-red-200 px-2 py-1 mb-2 text-center">Fail 1–3 →<br />reject / hold /<br />escalate</div>
            <span className="text-2xl">→</span>
          </div>
          <div className="space-y-2">
            {REPF_COMPONENTS.slice(4).map((c, i) => {
              const I = ICONS[i + 4];
              return (
                <div key={c.id}>
                  <button type="button" onClick={() => onTab(c.tab)} className="w-full text-left rounded-lg border-2 px-3 py-2.5 hover:shadow" style={{ borderColor: i === 0 ? '#f47230' : '#6a4ce2', background: i === 0 ? '#fff4ed' : '#f3f0fd' }}>
                    <div className="flex items-center gap-2 font-semibold text-sm"><I size={16} />{c.id}. {c.name}</div>
                    <p className="text-xs text-slate-600 mt-0.5">{c.desc}</p>
                  </button>
                  {i < 2 && <div className="flex justify-center text-slate-400"><ArrowDown size={16} /></div>}
                </div>
              );
            })}
            <div className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600">↺ KPIs, audits and whistle-blowing reports feed the annual review (7), which recalibrates steps 1–5.</div>
          </div>
        </div>
      </ChartCard>
      <Card title="Policy principles" badge="assumption">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
          {PRINCIPLES.map(([p, d], i) => (
            <div key={p} className={`rounded-lg border p-3 ${i < 4 ? 'border-teal-200 bg-teal-50/50' : 'border-slate-200'}`} title={d}>
              <div className="text-sm font-semibold leading-tight">{p}</div>
              <div className="text-[11.5px] text-slate-600 mt-1 leading-snug">{d}</div>
            </div>
          ))}
        </div>
        <Note>Highlighted: humanitarian principles that override cost and speed.</Note>
      </Card>
      <Card title="Standards & references" subtitle="ISO 26000 is guidance — not certifiable.">
        <DataTable filename="standards" compact columns={[{ key: 'name', label: 'Standard', render: (r) => <b>{r.name}</b>, value: (r) => r.name }, { key: 'type', label: 'Nature', render: (r) => <span className="text-xs">{r.type}</span>, value: (r) => r.type }, { key: 'use', label: 'Use in REPF', render: (r) => <span className="text-xs">{r.use}</span>, value: (r) => r.use }, { key: 'inCase', label: 'Source', render: (r) => (r.inCase ? <Badge kind="case">In case</Badge> : <Badge kind="assumption">Additional</Badge>), value: (r) => (r.inCase ? 'Discussed in case' : 'Additional framework') }]} rows={STANDARDS.map((s) => ({ ...s, id: s.name }))} />
      </Card>
      <Collapsible title="Full policy text — objective, scope, obligations, exceptions, approvals, escalation, review" icon={FileText} right={<button type="button" className="btn-ghost btn-xs" onClick={() => downloadText('repf-policy.md', policyMarkdown())}><Download size={13} />.md</button>}>
        <p className="text-xs muted">{REPF_POLICY.title}. Proposed framework — not official ICRC policy.</p>
        <div className="grid md:grid-cols-2 gap-x-8 gap-y-3">
          {REPF_POLICY.sections.map((sec) => (
            <div key={sec.heading}><h4 className="font-semibold text-slate-900 mb-1">{sec.heading}</h4><ul className="list-disc ml-5 space-y-0.5 text-[13px]">{sec.items.map((x) => <li key={x}>{x}</li>)}</ul></div>
          ))}
        </div>
      </Collapsible>
      <Insights items={['Keeps what works globally — A/B/C grading, audits, corrective plans, frame agreements.', 'Adds what local buying lacks: a fast mandatory screen, risk-based due diligence, emergency and cash tracks.', 'Ethical prohibitions are non-compensatory: price, speed or a high score never offset them.', 'Missing evidence is treated as uncertainty, never as compliance.']} filename="case2-framework-insights.txt" />
      <Methodology what="Defines the policy architecture used by every Case 2 model." why="A consistent framework ensures the screening, risk, decision engine and KPIs apply the same rules." assumptions={['REPF is a proposed framework, not official ICRC policy', 'Historical case practices are cited where they inspired a component']} limitations={['Requires validation with ICRC procurement and legal teams']} />
    </div>
  );
}

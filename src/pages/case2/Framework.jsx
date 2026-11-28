import { ArrowDown, Download, ShieldAlert, ClipboardCheck, Gauge, Briefcase, Route, Activity, Landmark } from 'lucide-react';
import { REPF_COMPONENTS, PRINCIPLES, STANDARDS, REPF_POLICY } from '../../data/icrc/policy.js';
import { Card, PageHeader, Callout, Badge, Methodology, Insights } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { downloadText } from '../../exports/download.js';
import { policyMarkdown } from '../../exports/reportBuilder.js';

const ICONS = [ShieldAlert, ClipboardCheck, Gauge, Briefcase, Route, Activity, Landmark];

export default function Framework({ onTab }) {
  return (
    <div className="space-y-4">
      <PageHeader title="ICRC Risk-Based Ethical Procurement Framework (REPF)" objective="A proposed academic framework that builds on the ICRC's existing global practice (A/B/C grading, ISO/ILO references, audits, corrective plans) and adapts it to decentralised, emergency and cash-based procurement." task="2 & 4 – Ethical screening logic and policy architecture." />
      <Callout tone="warn">REPF is a <b>proposed academic framework</b> for this assignment — it is not an official ICRC policy.</Callout>
      <ChartCard id="c2-repf-flowchart" title="REPF – how the seven components connect" subtitle="Non-compensatory gates first; commercial evaluation only for suppliers that pass" badge="assumption" height="auto">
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
            <div className="rounded-full bg-red-50 text-red-700 ring-1 ring-red-200 px-2 py-1 mb-2 text-center">Fail at 1–3 →<br />reject / hold /<br />escalate</div>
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
            <div className="rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600">Feedback loop: KPI results, audit findings and whistle-blowing reports feed the annual review (7), which recalibrates thresholds in 1–5.</div>
          </div>
        </div>
      </ChartCard>
      <div className="grid xl:grid-cols-2 gap-4">
        <Card title="Policy principles" badge="assumption">
          <DataTable filename="repf-principles" columns={[{ key: 'p', label: 'Principle', render: (r) => <b>{r.p}</b>, value: (r) => r.p }, { key: 'd', label: 'Application in procurement' }]} rows={PRINCIPLES.map(([p, d]) => ({ id: p, p, d }))} />
        </Card>
        <Card title="Standards & reference frameworks" badge={['case', 'assumption']} subtitle="ISO 26000 is guidance — it is not certifiable.">
          <DataTable filename="standards" columns={[{ key: 'name', label: 'Standard', render: (r) => <b>{r.name}</b>, value: (r) => r.name }, { key: 'type', label: 'Nature' }, { key: 'use', label: 'Use in REPF' }, { key: 'inCase', label: 'Source', render: (r) => (r.inCase ? <Badge kind="case">In case</Badge> : <Badge kind="assumption">Additional</Badge>), value: (r) => (r.inCase ? 'Discussed in case' : 'Additional framework') }]} rows={STANDARDS.map((s) => ({ ...s, id: s.name }))} />
        </Card>
      </div>
      <Card title={REPF_POLICY.title} badge="assumption" subtitle={REPF_POLICY.disclaimer} actions={[<button key="d" type="button" className="btn-secondary btn-xs" onClick={() => downloadText('repf-policy.md', policyMarkdown())}><Download size={13} />Download policy (.md)</button>]}>
        <div className="grid md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          {REPF_POLICY.sections.map((s) => (
            <div key={s.heading}><h4 className="font-semibold text-slate-900 mb-1">{s.heading}</h4><ul className="list-disc ml-5 space-y-0.5 text-slate-700">{s.items.slice(0, s.heading.startsWith('3') ? 6 : 10).map((i) => <li key={i}>{i}</li>)}{s.heading.startsWith('3') && <li className="muted">…and {s.items.length - 6} more (see Principles table)</li>}</ul></div>
          ))}
        </div>
      </Card>
      <Insights items={['REPF keeps what already works globally (A/B/C grading, audits, corrective plans, frame agreements) and adds what decentralised buying lacks: a fast mandatory screen, risk-based depth of due diligence, explicit emergency and cash tracks, and verified closure of corrective actions.', 'Ethical prohibitions are non-compensatory: price, speed or a high weighted score can never offset them.', 'Missing evidence is reported as uncertainty (score range) rather than assumed compliance.']} filename="case2-framework-insights.txt" />
      <Methodology what="Defines the policy architecture used by every Case 2 model." why="A consistent framework ensures the screening, risk, decision engine and KPIs apply the same rules." assumptions={['Framework, thresholds and wording are proposals', 'Historical case practices are cited where they inspired a component']} limitations={['Requires validation with ICRC procurement and legal teams']} />
    </div>
  );
}

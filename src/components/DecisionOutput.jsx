import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { Status, Badge } from './ui.jsx';
import { LEVELS } from '../models/procurementDecision.js';

const ICON = { good: CheckCircle2, warn: AlertTriangle, bad: XCircle, info: Info };
const TONE = { good: 'text-emerald-600', warn: 'text-amber-600', bad: 'text-red-600', info: 'text-slate-400' };

export function DecisionPath({ path }) {
  return (
    <ol className="space-y-1.5">
      {path.map((p, i) => {
        const I = ICON[p.tone] || Info;
        return (
          <li key={`${p.step}-${i}`} className="flex gap-2 text-sm">
            <I size={16} className={`mt-0.5 shrink-0 ${TONE[p.tone]}`} />
            <div><b>{i + 1}. {p.step}</b> <Badge kind={p.basis === 'case' ? 'historical' : 'assumption'}>{p.basis === 'case' ? 'case rule' : 'proposed'}</Badge><div className="text-xs text-slate-600">{p.finding} → <span className="text-slate-800">{p.result}</span></div></div>
          </li>
        );
      })}
    </ol>
  );
}

const List = ({ title, items, empty = 'None' }) => (
  <div><p className="text-xs font-semibold text-slate-600 mb-0.5">{title}</p>{items.length ? <ul className="list-disc ml-5 text-sm space-y-0.5">{items.map((i) => <li key={typeof i === 'string' ? i : i.text}>{typeof i === 'string' ? i : <>{i.text} <Badge kind={i.basis === 'case' ? 'historical' : 'assumption'}>{i.basis === 'case' ? 'case' : 'proposed'}</Badge></>}</li>)}</ul> : <p className="text-sm muted">{empty}</p>}</div>
);

export function DecisionSummary({ d, inputs }) {
  return (
    <div className="space-y-3">
      <div className={`rounded-lg border p-3 ${d.tone === 'good' ? 'bg-emerald-50 border-emerald-200' : d.tone === 'warn' ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'}`}>
        <div className="text-xs muted">{d.track}{inputs ? ` · ${LEVELS[inputs.level]} · CHF ${Number(inputs.amount).toLocaleString()}` : ''}</div>
        <div className="font-semibold mt-0.5">{d.route}</div>
        <div className="mt-1"><Status tone={d.tone}>{d.status}</Status> {d.supplierNeeded && d.supplierEligible != null && <Status tone={d.supplierEligible ? 'good' : 'bad'}>{d.supplierEligible ? 'Supplier eligible' : 'Supplier not eligible'}</Status>}</div>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <List title="Required approvals" items={d.approvals} />
        <div><p className="text-xs font-semibold text-slate-600 mb-0.5">Quotation requirement</p><p className="text-sm">{d.quotes.text} <span className="muted">({d.quotes.band})</span>{d.quotes.provided != null && d.supplierNeeded ? ` · provided ${d.quotes.provided}` : ''} {d.quotes.met ? <Status tone="good">met</Status> : <Status tone="warn">not met</Status>}</p></div>
        <List title="Required due diligence" items={d.dueDiligence} />
        <List title="Audit requirements" items={d.audits} />
        <List title="Applicable (documented) exceptions" items={d.exceptions} />
        <List title="Escalation" items={d.escalation} />
        <List title="Conditions before procurement can proceed" items={d.conditions} />
        <List title="Recommended mitigation" items={d.mitigation} />
        <List title="Post-procurement monitoring" items={d.monitoring} />
        <List title="Alternative routes" items={d.alternatives} />
      </div>
    </div>
  );
}

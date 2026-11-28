import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Copy, Download, Info, Check, AlertTriangle, XCircle, CheckCircle2, CircleDashed } from 'lucide-react';
import { downloadText } from '../exports/download.js';

export const BADGES = {
  case: { label: 'Case Data', cls: 'bg-sky-50 text-sky-800 ring-sky-200' },
  calc: { label: 'Calculated Result', cls: 'bg-indigo-50 text-indigo-800 ring-indigo-200' },
  assumption: { label: 'Proposed Assumption', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
  illustrative: { label: 'Illustrative Data', cls: 'bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200' },
  modified: { label: 'User-Modified Input', cls: 'bg-teal-50 text-teal-800 ring-teal-200' },
  historical: { label: 'Historical Case Rule', cls: 'bg-slate-100 text-slate-700 ring-slate-300' },
};

export function Badge({ kind, children, title }) {
  const b = BADGES[kind] || BADGES.calc;
  return <span title={title} className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset whitespace-nowrap ${b.cls}`}>{children || b.label}</span>;
}

export function BadgeLegend() {
  return (
    <div className="flex flex-wrap gap-1.5 items-center text-xs">
      <span className="muted mr-1">Data labels:</span>
      {['case', 'calc', 'assumption', 'illustrative', 'modified'].map((k) => <Badge key={k} kind={k} />)}
    </div>
  );
}

const TONE = {
  good: { cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200', Icon: CheckCircle2 },
  warn: { cls: 'bg-amber-50 text-amber-900 ring-amber-200', Icon: AlertTriangle },
  bad: { cls: 'bg-red-50 text-red-800 ring-red-200', Icon: XCircle },
  info: { cls: 'bg-slate-100 text-slate-700 ring-slate-200', Icon: Info },
  pending: { cls: 'bg-slate-100 text-slate-700 ring-slate-300', Icon: CircleDashed },
};
export function Status({ tone = 'info', children }) {
  const t = TONE[tone] || TONE.info;
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${t.cls}`}><t.Icon size={12} aria-hidden />{children}</span>;
}

export function Card({ title, subtitle, badge, actions, children, className = '', pad = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 px-4 sm:px-5 pt-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap"><h3 className="section-title">{title}</h3>{badge && (Array.isArray(badge) ? badge.map((b) => <Badge key={b} kind={b} />) : <Badge kind={badge} />)}</div>
            {subtitle && <p className="text-xs muted mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex gap-1.5 flex-wrap no-print">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'card-pad' : ''}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, sub, tone, badge = 'calc', icon: Icon }) {
  const toneCls = tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-700' : tone === 'warn' ? 'text-amber-700' : 'text-slate-900';
  return (
    <div className="card p-3.5 flex flex-col gap-1 min-w-0">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-slate-500 truncate">{label}</span>{Icon && <Icon size={15} className="text-slate-400 shrink-0" aria-hidden />}</div>
      <div className={`text-xl font-semibold tabular-nums ${toneCls}`}>{value}</div>
      <div className="flex items-center gap-1.5 flex-wrap">{sub && <span className="text-xs muted">{sub}</span>}{badge && <Badge kind={badge} />}</div>
    </div>
  );
}

export function KpiRow({ children }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">{children}</div>;
}

export function PageHeader({ title, objective, task }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-slate-600 mt-1 max-w-4xl">{objective}</p>
      {task && <p className="text-xs mt-1.5 text-teal-800 bg-teal-50 inline-block rounded px-2 py-1">Addresses professor task: {task}</p>}
    </div>
  );
}

/** Numeric input with validation; commits only valid numbers. */
export function NumField({ value, onChange, min = -Infinity, max = Infinity, step = 'any', className = '', modified = false, ariaLabel, width = 'w-20', disabled }) {
  const [txt, setTxt] = useState(value ?? '');
  useEffect(() => { setTxt(value ?? ''); }, [value]);
  const n = Number(txt);
  const invalid = txt === '' || Number.isNaN(n) || n < min || n > max;
  return (
    <input
      type="number" aria-label={ariaLabel} step={step} min={Number.isFinite(min) ? min : undefined} max={Number.isFinite(max) ? max : undefined}
      disabled={disabled}
      className={`input num ${width} ${invalid ? 'input-invalid' : ''} ${modified ? 'bg-teal-50 border-teal-400' : ''} ${className}`}
      value={txt}
      title={invalid ? `Enter a number between ${min} and ${max}` : modified ? 'User-modified input (differs from default)' : undefined}
      onChange={(e) => { setTxt(e.target.value); const v = Number(e.target.value); if (e.target.value !== '' && !Number.isNaN(v) && v >= min && v <= max) onChange(v); }}
      onBlur={() => { if (invalid) setTxt(value ?? ''); }}
    />
  );
}

export function Field({ label, children, hint }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="block text-[11px] muted mt-0.5">{hint}</span>}</label>;
}

export function Select({ value, onChange, options, className = '', ariaLabel }) {
  return (
    <select aria-label={ariaLabel} className={`input ${className}`} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-sm">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative shrink-0 h-5 w-9 rounded-full transition-colors ${checked ? 'bg-teal-600' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
      <span>{label}</span>
    </label>
  );
}

export function Slider({ value, onChange, min = 0, max = 100, step = 0.5, ariaLabel }) {
  return <input type="range" aria-label={ariaLabel} className="w-full accent-teal-600" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />;
}

export function Collapsible({ title, children, defaultOpen = false, icon: Icon = Info, tone = 'slate' }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-xl border ${tone === 'teal' ? 'border-teal-200 bg-teal-50/40' : 'border-slate-200 bg-white'}`}>
      <button type="button" className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}<Icon size={15} className="text-teal-700" />{title}
      </button>
      {open && <div className="px-4 pb-4 text-sm text-slate-700 space-y-2">{children}</div>}
    </div>
  );
}

/** Standard methodology panel. */
export function Methodology({ what, why, inputs, formulas = [], interpret, assumptions = [], limitations = [], task }) {
  return (
    <Collapsible title="Methodology, assumptions & limitations">
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-2">
        <div><b>What the model does.</b> {what}</div>
        <div><b>Why it is used.</b> {why}</div>
        {inputs && <div><b>Required inputs.</b> {inputs}</div>}
        {interpret && <div><b>How to interpret.</b> {interpret}</div>}
        {task && <div className="md:col-span-2"><b>Professor's assignment.</b> {task}</div>}
      </div>
      {formulas.length > 0 && <div className="mt-2"><b>Formulas</b><ul className="mt-1 space-y-1">{formulas.map((f) => <li key={f}><code className="text-[12.5px] bg-slate-100 rounded px-1.5 py-0.5">{f}</code></li>)}</ul></div>}
      <div className="grid md:grid-cols-2 gap-6 mt-2">
        {assumptions.length > 0 && <div><b>Assumptions</b><ul className="list-disc ml-5 mt-1 space-y-0.5">{assumptions.map((a) => <li key={a}>{a}</li>)}</ul></div>}
        {limitations.length > 0 && <div><b>Limitations</b><ul className="list-disc ml-5 mt-1 space-y-0.5">{limitations.map((a) => <li key={a}>{a}</li>)}</ul></div>}
      </div>
    </Collapsible>
  );
}

/** Report-ready dynamic insights with copy/download. */
export function Insights({ title = 'Report-ready managerial insights', items = [], filename = 'insights.txt', extra }) {
  const [copied, setCopied] = useState(false);
  const text = `${title}\n\n${items.map((i) => `• ${i}`).join('\n')}${extra ? `\n\n${extra}` : ''}`;
  return (
    <Card title={title} badge="calc" subtitle="Generated by deterministic rules from the current results (not live AI) — updates when inputs change." actions={[
      <button key="c" type="button" className="btn-secondary btn-xs" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? 'Copied' : 'Copy'}</button>,
      <button key="d" type="button" className="btn-secondary btn-xs" onClick={() => downloadText(filename, text)}><Download size={13} />.txt</button>,
    ]}>
      <ul className="space-y-1.5 text-sm">{items.map((i) => <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-teal-600 shrink-0" />{i}</li>)}</ul>
      {extra && <div className="mt-3 text-sm">{extra}</div>}
    </Card>
  );
}

export function Callout({ tone = 'info', title, children }) {
  const cls = { info: 'border-sky-200 bg-sky-50 text-sky-900', warn: 'border-amber-200 bg-amber-50 text-amber-900', bad: 'border-red-200 bg-red-50 text-red-900', good: 'border-emerald-200 bg-emerald-50 text-emerald-900' }[tone];
  return <div className={`rounded-lg border px-3.5 py-2.5 text-sm ${cls}`}>{title && <div className="font-semibold mb-0.5">{title}</div>}{children}</div>;
}

export function SourceNote({ children }) {
  return <p className="text-[11px] text-slate-500 mt-2">Source: {children}</p>;
}

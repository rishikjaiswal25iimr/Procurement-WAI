import { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Copy, Download, Info, Check, AlertTriangle, XCircle, CheckCircle2, CircleDashed, BookOpen } from 'lucide-react';
import { downloadText } from '../exports/download.js';

// Compact data-integrity labels. 'calc' is the default state of every result and is therefore NOT rendered in headers.
export const BADGES = {
  case: { label: 'Case Data', cls: 'bg-sky-50 text-sky-800 ring-sky-200', tip: 'Taken directly from the case document' },
  calc: { label: 'Calculated', cls: 'bg-indigo-50 text-indigo-800 ring-indigo-200', tip: 'Calculated from the inputs' },
  assumption: { label: 'Assumption', cls: 'bg-amber-50 text-amber-900 ring-amber-200', tip: 'Proposed or hypothetical value — not case data' },
  illustrative: { label: 'Illustrative', cls: 'bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200', tip: 'Hypothetical data used to demonstrate the model' },
  modified: { label: 'User Input', cls: 'bg-teal-50 text-teal-800 ring-teal-200', tip: 'Editable input' },
  historical: { label: 'Historical Rule', cls: 'bg-slate-100 text-slate-700 ring-slate-300', tip: 'Rule described in the case for the period studied' },
};

export function Badge({ kind, children, title }) {
  const b = BADGES[kind] || BADGES.calc;
  return <span title={title || b.tip} className={`inline-flex items-center rounded-full px-1.5 py-px text-[10px] font-semibold ring-1 ring-inset whitespace-nowrap ${b.cls}`}>{children || b.label}</span>;
}
const shownBadges = (badge) => (badge ? (Array.isArray(badge) ? badge : [badge]).filter((b) => b !== 'calc') : []);

export function BadgeLegend() {
  return (
    <div className="flex flex-wrap gap-1.5 items-center text-xs">
      {['case', 'calc', 'assumption', 'illustrative', 'modified', 'historical'].map((k) => <span key={k} className="flex items-center gap-1"><Badge kind={k} /><span className="muted">{BADGES[k].tip}</span></span>)}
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
  const b = shownBadges(badge);
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 px-4 sm:px-5 pt-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap"><h3 className="section-title">{title}</h3>{b.map((k) => <Badge key={k} kind={k} />)}</div>
            {subtitle && <p className="text-xs muted mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex gap-1.5 flex-wrap items-center no-print">{actions}</div>}
        </header>
      )}
      <div className={pad ? 'card-pad' : ''}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, sub, tone, badge = null, icon: Icon }) {
  const toneCls = tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-red-700' : tone === 'warn' ? 'text-amber-700' : 'text-slate-900';
  const bar = tone === 'good' ? 'before:bg-emerald-500' : tone === 'bad' ? 'before:bg-red-500' : tone === 'warn' ? 'before:bg-amber-500' : 'before:bg-teal-600';
  const b = shownBadges(badge);
  return (
    <div className={`card relative overflow-hidden pl-4 pr-3 py-3 flex flex-col gap-0.5 min-w-0 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 ${bar}`}>
      <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 truncate">{label}</span>{Icon && <Icon size={14} className="text-slate-400 shrink-0" aria-hidden />}</div>
      <div className={`text-xl font-semibold tabular-nums leading-tight truncate ${toneCls}`} title={typeof value === 'string' ? value : undefined}>{value}</div>
      <div className="flex items-center gap-1.5 flex-wrap min-h-[16px]">{sub && <span className="text-xs muted truncate">{sub}</span>}{b.map((k) => <Badge key={k} kind={k} />)}</div>
    </div>
  );
}

export function KpiRow({ children }) {
  return <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">{children}</div>;
}

/** Concise page heading (one-line description). */
export function PageHeader({ title, objective }) {
  return (
    <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {objective && <p className="text-sm text-slate-500 mt-0.5 max-w-3xl">{objective}</p>}
      </div>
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
      title={invalid ? `Enter a number between ${min} and ${max}` : modified ? 'Changed from the default value' : undefined}
      onChange={(e) => { setTxt(e.target.value); const v = Number(e.target.value); if (e.target.value !== '' && !Number.isNaN(v) && v >= min && v <= max) onChange(v); }}
      onBlur={() => { if (invalid) setTxt(value ?? ''); }}
    />
  );
}

export function Field({ label, children, hint }) {
  return <label className="block"><span className="label" title={hint}>{label}{hint && <Info size={11} className="inline ml-1 text-slate-400 -mt-0.5" aria-hidden />}</span>{children}</label>;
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
        <span className={`absolute left-0 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
      <span>{label}</span>
    </label>
  );
}

export function Slider({ value, onChange, min = 0, max = 100, step = 0.5, ariaLabel }) {
  return <input type="range" aria-label={ariaLabel} className="w-full accent-teal-600" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />;
}

export function Collapsible({ title, children, defaultOpen = false, icon: Icon = Info, tone = 'slate', right }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-xl border ${tone === 'teal' ? 'border-teal-200 bg-teal-50/40' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-center">
        <button type="button" className="flex-1 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}<Icon size={15} className="text-teal-700" />{title}
        </button>
        {right && <div className="pr-3 no-print">{right}</div>}
      </div>
      {open && <div className="px-4 pb-4 text-sm text-slate-700 space-y-2">{children}</div>}
    </div>
  );
}

/** Methodology panel — collapsed by default. */
export function Methodology({ what, why, inputs, formulas = [], interpret, assumptions = [], limitations = [] }) {
  return (
    <Collapsible title="Methodology & assumptions" icon={BookOpen}>
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-2">
        <div><b>Model.</b> {what}</div>
        <div><b>Purpose.</b> {why}</div>
        {inputs && <div><b>Inputs.</b> {inputs}</div>}
        {interpret && <div><b>Reading the results.</b> {interpret}</div>}
      </div>
      {formulas.length > 0 && <div className="mt-2"><b>Formulas</b><ul className="mt-1 space-y-1">{formulas.map((f) => <li key={f}><code className="text-[12.5px] bg-slate-100 rounded px-1.5 py-0.5">{f}</code></li>)}</ul></div>}
      <div className="grid md:grid-cols-2 gap-6 mt-2">
        {assumptions.length > 0 && <div><b>Assumptions</b><ul className="list-disc ml-5 mt-1 space-y-0.5">{assumptions.map((a) => <li key={a}>{a}</li>)}</ul></div>}
        {limitations.length > 0 && <div><b>Limitations</b><ul className="list-disc ml-5 mt-1 space-y-0.5">{limitations.map((a) => <li key={a}>{a}</li>)}</ul></div>}
      </div>
    </Collapsible>
  );
}

/** Concise, dynamic managerial insights: first `max` visible, rest expandable. Copy / download include all. */
export function Insights({ title = 'Managerial Insights', items = [], filename = 'insights.txt', max = 5 }) {
  const [copied, setCopied] = useState(false);
  const [all, setAll] = useState(false);
  const list = items.filter(Boolean);
  const text = `${title}\n\n${list.map((i) => `• ${i}`).join('\n')}`;
  const shown = all ? list : list.slice(0, max);
  return (
    <Card title={title} actions={[
      <button key="c" type="button" className="btn-ghost btn-xs" title="Copy to clipboard" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? 'Copied' : 'Copy'}</button>,
      <button key="d" type="button" className="btn-ghost btn-xs" title="Download as text" onClick={() => downloadText(filename, text)}><Download size={13} />TXT</button>,
    ]}>
      <ul className="space-y-1.5 text-sm">{shown.map((i) => <li key={i} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-teal-600 shrink-0" />{i}</li>)}</ul>
      {list.length > max && <button type="button" className="text-xs text-teal-700 mt-2 hover:underline" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show ${list.length - max} more`}</button>}
    </Card>
  );
}

export function Callout({ tone = 'info', title, children }) {
  const cls = { info: 'border-sky-200 bg-sky-50 text-sky-900', warn: 'border-amber-200 bg-amber-50 text-amber-900', bad: 'border-red-200 bg-red-50 text-red-900', good: 'border-emerald-200 bg-emerald-50 text-emerald-900' }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>{title && <div className="font-semibold mb-0.5">{title}</div>}{children}</div>;
}

/** One-line footnote (replaces large info banners). */
export function Note({ children }) {
  return <p className="text-[11px] text-slate-500 mt-2 leading-snug">{children}</p>;
}

export function SourceNote({ children }) {
  return <p className="text-[11px] text-slate-400 mt-2">Source: {children}</p>;
}

/** Prioritised action card: action, justification, benefit, trade-off. */
export function ActionCard({ n, action, why, benefit, tradeoff, priority = 'High', tone }) {
  const pc = priority === 'High' ? 'bg-teal-600' : priority === 'Medium' ? 'bg-sky-600' : 'bg-slate-500';
  return (
    <div className={`card p-4 flex flex-col gap-2 ${tone === 'warn' ? 'ring-1 ring-amber-300' : ''}`}>
      <div className="flex items-start gap-2.5">
        <span className={`h-6 w-6 shrink-0 rounded-full text-white text-xs font-bold grid place-items-center ${pc}`}>{n}</span>
        <div className="font-semibold text-sm leading-snug">{action}</div>
      </div>
      <dl className="text-xs space-y-1 text-slate-600 pl-8">
        {why && <div><dt className="inline font-semibold text-slate-700">Why: </dt><dd className="inline">{why}</dd></div>}
        {benefit && <div><dt className="inline font-semibold text-emerald-700">Benefit: </dt><dd className="inline">{benefit}</dd></div>}
        {tradeoff && <div><dt className="inline font-semibold text-amber-700">Trade-off: </dt><dd className="inline">{tradeoff}</dd></div>}
      </dl>
    </div>
  );
}

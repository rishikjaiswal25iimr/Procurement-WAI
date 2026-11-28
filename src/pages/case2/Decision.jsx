import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts';
import { Route, RotateCcw } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { DEFAULT_DECISION, ROUTE_CRITERIA, DEFAULT_ROUTES, DEFAULT_ROUTE_WEIGHTS } from '../../data/icrc/assumptions.js';
import { LEVELS, quotationRule, PROPOSED } from '../../models/procurementDecision.js';
import { EXHIBIT3 } from '../../data/icrc/caseData.js';
import { Card, PageHeader, NumField, Toggle, Insights, Methodology, Field, Select, Callout, Badge, Status } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { DecisionPath, DecisionSummary } from '../../components/DecisionOutput.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, CAT } from '../../components/charts.jsx';
import { fmt } from '../../utils/format.js';

export function DecisionInputs({ d, set }) {
  const sel = (k, label, opts) => <Field label={label}><Select value={String(d[k])} onChange={(v) => set({ [k]: v })} options={opts} /></Field>;
  const tog = (k, label) => <Toggle checked={!!d[k]} onChange={(v) => set({ [k]: v })} label={label} />;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {sel('type', 'Procurement type', [{ value: 'routine', label: 'Routine' }, { value: 'emergency', label: 'Emergency' }, { value: 'cash', label: 'Cash transfer programme' }])}
        {d.type === 'cash' ? sel('cashModality', 'Assistance modality', [{ value: 'unrestricted', label: 'Unrestricted cash' }, { value: 'voucher', label: 'Vouchers (merchants)' }, { value: 'direct', label: 'Direct ICRC purchase' }]) : sel('severity', 'Emergency severity', ['none', 'moderate', 'severe', 'catastrophic'])}
        <Field label="Amount (CHF)"><NumField width="w-full" min={0} max={1e9} value={d.amount} onChange={(v) => set({ amount: v })} /></Field>
        {sel('level', 'Organisational level', Object.entries(LEVELS).map(([value, label]) => ({ value, label })))}
        {sel('criticality', 'Product criticality', ['low', 'medium', 'high', 'life-saving'])}
        <Field label="Required delivery (days)"><NumField width="w-full" min={0} max={365} value={d.requiredDays} onChange={(v) => set({ requiredDays: v })} /></Field>
        {sel('stock', 'Existing ICRC stock', ['none', 'partial', 'sufficient'])}
        <Field label="Global lead time (days)"><NumField width="w-full" min={0} max={365} value={d.globalLeadDays} onChange={(v) => set({ globalLeadDays: v })} /></Field>
        {sel('supplierGrade', 'Supplier compliance grade', ['A', 'B', 'C', 'unassessed'])}
        {sel('screening', 'Mandatory screening status', ['cleared', 'pending', 'suspected', 'confirmed'])}
        {sel('residualRisk', 'Residual ethical risk', ['low', 'moderate', 'high', 'critical'])}
        {sel('audit', 'Audit evidence available', [{ value: 'onsite', label: 'On-site audit' }, { value: 'third-party', label: 'Third-party verification' }, { value: 'remote', label: 'Remote assessment' }, { value: 'none', label: 'None' }])}
        {sel('market', 'Local market functionality', [{ value: 'functional', label: 'Functional' }, { value: 'partial', label: 'Partially functional' }, { value: 'not', label: 'Not functional' }])}
        <Field label="Local price inflation (%)"><NumField width="w-full" min={0} max={1000} value={d.inflation} onChange={(v) => set({ inflation: v })} /></Field>
        <Field label="Quotations obtained"><NumField width="w-full" min={0} max={20} step={1} value={d.quotes} onChange={(v) => set({ quotes: Math.round(v) })} /></Field>
        {sel('coi', 'Conflict of interest', [{ value: 'none', label: 'None identified' }, { value: 'declared', label: 'Declared' }, { value: 'undisclosed', label: 'Undisclosed (found)' }])}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {tog('isEHI', 'Essential household item (EHI)')}
        {tog('globalStock', 'Global supplier stock ready')}
        {tog('localAvailable', 'Local supplier available')}
        {tog('customs', 'Customs restrictions on imports')}
        {tog('transport', 'Transport available')}
        {tog('qualityVerified', 'Product quality/safety verified')}
      </div>
    </div>
  );
}

export default function Decision() {
  const { case2, update2, results2 } = useApp();
  const R = results2.R;
  const d = case2.decision;
  const set = (patch) => update2((s) => ({ ...s, decision: { ...s.decision, ...patch } }));
  const routes = R.routes;
  const q = quotationRule(d.amount);
  const chart = routes.map((r) => ({ name: r.name, ...Object.fromEntries(ROUTE_CRITERIA.map((c) => [c.id, r.contributions[c.id]])), total: r.total }));
  const setRoute = (id, k, v) => update2((s) => { const r = s.routes.find((x) => x.id === id); if (k in r.scores) r.scores[k] = v; else r[k] = v; return s; });

  return (
    <div className="space-y-4">
      <PageHeader title="Procurement Decision Engine" objective="Determines the procurement route, supplier eligibility, approvals, quotations, due diligence, audits, exceptions and escalation for a request — combining the historical Exhibit 3 rules with proposed REPF rules. The decision path explains every step." task="4 – Governance, due diligence and escalation mechanisms in operation." />
      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-2" title="Request inputs" badge="modified" actions={[<button key="r" type="button" className="btn-ghost btn-xs" onClick={() => set(DEFAULT_DECISION)}><RotateCcw size={13} />Default request</button>]}>
          <DecisionInputs d={d} set={set} />
        </Card>
        <div className="xl:col-span-3 space-y-4">
          <Card title="Decision" badge="calc"><DecisionSummary d={R.decision} inputs={d} /></Card>
          <Card title="Explainable decision path" badge="calc"><DecisionPath path={R.decision.path} /></Card>
        </div>
      </div>
      <Card title="Historical case approval rules (Exhibit 3)" badge="historical" subtitle="Rules described in the case for the period studied — not verified current ICRC procedure.">
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <table className="tbl"><thead><tr><th>Rule</th><th>Threshold</th><th>Basis</th></tr></thead><tbody>
            <tr><td>Geneva approval – delegation</td><td>&gt; CHF {EXHIBIT3.delegationGenevaAbove.toLocaleString()}</td><td><Badge kind="case">Exh. 3</Badge></td></tr>
            <tr><td>Geneva approval – regional centre</td><td>&gt; CHF {EXHIBIT3.regionalCentreGenevaAbove.toLocaleString()}</td><td><Badge kind="case">Exh. 3</Badge></td></tr>
            <tr><td>Local purchase – no quotation</td><td>&lt; CHF 2,000</td><td><Badge kind="case">Exh. 3</Badge></td></tr>
            <tr><td>Local purchase – quotation recommended</td><td>CHF 2,000 – &lt;7,500</td><td><Badge kind="case">Exh. 3</Badge></td></tr>
            <tr><td>Local purchase – three quotations</td><td>CHF 7,500 – 40,000</td><td><Badge kind="case">Exh. 3</Badge></td></tr>
            <tr><td>Tendering</td><td>min. three suppliers</td><td><Badge kind="case">Exh. 3</Badge></td></tr>
            <tr><td>Local EHI sourcing</td><td>Geneva authorisation (any amount)</td><td><Badge kind="case">p. 5</Badge></td></tr>
          </tbody></table>
          <div className="space-y-2">
            <Callout tone="info" title="Boundary convention (disclosed)">The exhibit lists "2,000–7,500" and "7,500–40,000", so CHF 7,500 sits in both bands. ProcureIQ applies the stricter rule (three quotations) at exactly 7,500; CHF 2,000 falls in "quote recommended" (the lower band is "&lt; 2,000"); Geneva approval applies strictly above 40,000 / 100,000.</Callout>
            <Callout tone="warn" title="Not specified in the case">Monetary approval limits for sub-delegations and field offices, and approval for regional-centre purchases between CHF 40,000 and 100,000, are not stated; the engine labels any rule it applies there as <b>proposed</b>.</Callout>
            <p>Current request: <b>{q.text}</b> ({q.band}). Proposed triggers: inflation ≥ {PROPOSED.inflationReassess}% → market reassessment; ≥ {PROPOSED.inflationSwitch}% → modality switch; emergency approval ≤ {PROPOSED.emergencyApprovalHours}h; post-purchase audit within {PROPOSED.postAuditDays} days.</p>
          </div>
        </div>
      </Card>
      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-3" title="Local vs global sourcing – transparent trade-off analysis" badge="assumption" subtitle="Hypothetical 1–5 scores and costs; no route is assumed to be always better. Ethics score ≤ 1 fails the gate regardless of total." actions={[<button key="r" type="button" className="btn-ghost btn-xs" onClick={() => update2((s) => ({ ...s, routes: JSON.parse(JSON.stringify(DEFAULT_ROUTES)), routeWeights: { ...DEFAULT_ROUTE_WEIGHTS } }))}><RotateCcw size={13} />Reset</button>]}>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Route</th><th className="text-right">Unit CHF</th><th className="text-right">Transport</th><th className="text-right">Lead d</th>{ROUTE_CRITERIA.map((c) => <th key={c.id} className="text-right" title={c.name}>{c.name.split(' ')[0]}</th>)}<th className="text-right">Score</th><th>Gate</th></tr></thead>
              <tbody>
                <tr className="bg-slate-50"><td className="text-xs font-semibold">Weights %</td><td /><td /><td />{ROUTE_CRITERIA.map((c) => <td key={c.id} className="num"><NumField width="w-14" min={0} max={100} value={case2.routeWeights[c.id]} onChange={(v) => update2((s) => { s.routeWeights[c.id] = v; return s; })} /></td>)}<td className="num text-xs">{Object.values(case2.routeWeights).reduce((a, b) => a + b, 0)}%</td><td /></tr>
                {case2.routes.map((r) => { const res = routes.find((x) => x.id === r.id); return (
                  <tr key={r.id}><td className="text-sm whitespace-nowrap">{r.name}</td>
                    <td className="num"><NumField width="w-16" min={0} max={1000} value={r.unitCost} onChange={(v) => setRoute(r.id, 'unitCost', v)} /></td>
                    <td className="num"><NumField width="w-16" min={0} max={1000} value={r.transport} onChange={(v) => setRoute(r.id, 'transport', v)} /></td>
                    <td className="num"><NumField width="w-14" min={0} max={365} value={r.leadDays} onChange={(v) => setRoute(r.id, 'leadDays', v)} /></td>
                    {ROUTE_CRITERIA.map((c) => <td key={c.id} className="num"><NumField width="w-12" min={1} max={5} step={1} value={r.scores[c.id]} onChange={(v) => setRoute(r.id, c.id, v)} /></td>)}
                    <td className="num font-semibold">{res.total.toFixed(2)}</td><td><Status tone={res.gate === 'Passes' ? 'good' : 'bad'}>{res.gate}</Status></td></tr>); })}
              </tbody>
            </table>
          </div>
          <p className="text-xs muted mt-1">Landed unit cost: {routes.map((r) => `${r.name} CHF ${fmt(r.landed)}`).join(' · ')}</p>
        </Card>
        <ChartCard className="xl:col-span-2" id="c2-route-comparison" title="Sourcing route comparison" subtitle="Weighted contribution by criterion (score out of 5)" badge="assumption" height={340}>
          <ResponsiveContainer><BarChart data={chart} layout="vertical" margin={{ left: 20, right: 30 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" domain={[0, 5]} {...AXIS} /><YAxis type="category" dataKey="name" width={140} {...AXIS} fontSize={10} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(2)} /><Legend {...LEGEND} iconType="square" wrapperStyle={{ fontSize: 10 }} />
            {ROUTE_CRITERIA.map((c, j) => <Bar key={c.id} dataKey={c.id} name={c.name} stackId="r" fill={CAT[j]} stroke="#fff" {...NOANIM} />)}
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Insights items={[...R.insights.decision, 'Local procurement improves responsiveness and supports local businesses, but can create market disruption and traceability risks; global frame agreements give audited quality but slower delivery when stocks are short.']} filename="case2-decision-insights.txt" />
      <Methodology what="Rule-based decision tree: track → stock/global/local route → supplier eligibility → non-waivable ethical gates → approvals/quotations → due diligence/audits → status." why="Local purchasers need a consistent, explainable procedure, especially under emergency pressure."
        formulas={['Global route feasible ⇔ ready stock ∧ no customs block ∧ lead time ≤ required ∧ transport', 'Status priority: blocked > ineligible supplier > hold > reassess > conditions > proceed']}
        assumptions={['Emergency exceptions are procedural only (quotes, approval speed, deferred full assessment)', 'Unassessed suppliers are eligible only in emergencies after rapid screening', 'Unrestricted cash: no supplier selection by ICRC']}
        limitations={['Historical thresholds may differ from today', 'Engine supports — does not replace — the judgment of logistics coordinators']} />
    </div>
  );
}

export { Route };

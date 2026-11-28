import { useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, LabelList } from 'recharts';
import { Plus, Trash2, Save, Download, Factory } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { CASE1_SCENARIOS, CASE1_MISSING_CRITERIA } from '../../data/jilltronics/assumptions.js';
import { uid } from '../../models/math.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Callout, Insights, Methodology, Badge, Field, Status } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Heatmap } from '../../components/Heatmap.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, colorOf, CAT } from '../../components/charts.jsx';
import { downloadText } from '../../exports/download.js';
import { buildCase1Files } from '../../exports/reportBuilder.js';

export default function Refinement({ onTab }) {
  const { case1, update1, results1 } = useApp();
  const R = results1.R;
  const crit = R.state.criteria;
  const [draft, setDraft] = useState(() => ({ name: 'My scenario', weights: Object.fromEntries(case1.criteria.map((c) => [c.id, Math.round(c.weight)])) }));
  const draftTotal = Object.values(draft.weights).reduce((a, b) => a + (Number(b) || 0), 0);
  const res = R.scenarios.results;

  const addHypCriterion = (m) => {
    update1((s) => {
      const id = uid('crit');
      s.criteria.push({ id, name: `${m.name} (hypothetical)`, isCase: false, weight: 0, relImportance: 0, scale: { type: 'rating' } });
      s.suppliers.forEach((x) => { x.ratings[id] = 50; });
      return s;
    });
    onTab('scorecard');
  };
  const saveScenario = () => {
    if (Math.abs(draftTotal - 100) > 0.01) return;
    update1((s) => ({ ...s, savedScenarios: [...(s.savedScenarios || []), { id: uid('sc'), name: draft.name || 'Custom', weights: { ...draft.weights }, kind: 'user' }] }));
  };
  const removeScenario = (id) => update1((s) => ({ ...s, savedScenarios: s.savedScenarios.filter((x) => x.id !== id), configuration: s.configuration === `scenario:${id}` ? 'active' : s.configuration }));

  const scoreData = res.map((r) => ({ scenario: r.scenario.name, ...Object.fromEntries(r.scored.rows.map((x) => [x.id, x.score])) }));
  const bump = res.map((r) => ({ scenario: r.scenario.name, ...Object.fromEntries(r.scored.rows.map((x) => [x.id, x.rank])) }));
  const weightData = res.map((r) => ({ scenario: r.scenario.name, ...Object.fromEntries(crit.map((c) => [c.id, r.scenario.weights[c.id] ?? 0])) }));
  const cap = R.capacity;
  const capChart = [{ name: 'Required supply', required: cap.required }, ...cap.fill.map((f) => ({ name: f.name, capacity: f.capacity, allocated: f.allocated }))];
  const S = R.scenarios.stability;

  return (
    <div className="space-y-4">
      <PageHeader title="Model Refinement & Alternative Scenarios" objective="Use AI-assisted critique to test missing criteria, alternative strategic weightings and the central capacity risk — without inventing case facts." task="3 – Use GenAI to test alternative criteria/weights, identify missing risks and improve the decision logic." />
      <KpiRow>
        <Kpi label="Modal winner across scenarios" value={S.modalWinner} sub={`${Math.round(S.modalShare * res.length)} of ${res.length} scenarios`} tone={S.modalShare >= 0.8 ? 'good' : 'warn'} />
        <Kpi label="Distinct winners" value={S.distinctWinners} sub="Recommendation stability" tone={S.distinctWinners === 1 ? 'good' : 'warn'} />
        <Kpi label="Hypothetical shortfall" value={`${Math.round(cap.shortfall).toLocaleString()} units`} sub={`${cap.preferred ?? '—'} vs required supply`} badge="assumption" tone={cap.shortfall > 0 ? 'bad' : 'good'} icon={Factory} />
        <Kpi label="Multi-sourcing needed?" value={cap.multiSourcingNecessary ? 'Yes' : 'No'} sub="Capacity stress test" badge="assumption" tone={cap.multiSourcingNecessary ? 'warn' : 'good'} />
        <Kpi label="Missing 10C criteria reviewed" value={CASE1_MISSING_CRITERIA.length} sub="No fabricated scores" badge="assumption" />
      </KpiRow>

      <Card title="Part A – Missing supplier evaluation criteria (Carter's 10C lens)" badge="assumption" subtitle="Assessment of what the case model omits. Scores are NOT assigned to real vendors; you may add a criterion with explicitly hypothetical ratings.">
        <DataTable filename="missing-criteria-10c" columns={[
          { key: 'name', label: 'Potential criterion', render: (r) => <b>{r.name}</b>, value: (r) => r.name },
          { key: 'tenC', label: '10C' },
          { key: 'why', label: 'Why it matters' },
          { key: 'evidence', label: 'Evidence in case' },
          { key: 'info', label: 'Information required' },
          { key: 'impact', label: 'Decision impact' },
          { key: 'action', label: 'Due-diligence action' },
          { key: 'add', label: '', noExport: true, render: (r) => <button type="button" className="btn-ghost btn-xs" onClick={() => addHypCriterion(r)} title="Add as hypothetical criterion in the scorecard"><Plus size={13} />Add</button> },
        ]} rows={CASE1_MISSING_CRITERIA} />
      </Card>

      <div className="grid xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Part B – Strategic weighting scenarios" badge={['case', 'assumption']} subtitle="Original case vs four proposed strategic priorities, plus your saved scenarios. Rankings use the active ratings.">
          <DataTable filename="scenario-summary" columns={[
            { key: 'name', label: 'Scenario', render: (r) => <span>{r.scenario.name} {r.scenario.kind === 'case' ? <Badge kind="case">case</Badge> : r.scenario.kind === 'user' ? <Badge kind="modified">user</Badge> : <Badge kind="assumption">proposed</Badge>}</span>, value: (r) => r.scenario.name },
            ...crit.map((c) => ({ key: `w_${c.id}`, label: c.name, num: true, render: (r) => `${(r.scenario.weights[c.id] ?? 0).toFixed(0)}%`, value: (r) => r.scenario.weights[c.id] ?? 0 })),
            { key: 'winner', label: 'Top qualified', render: (r) => <b>{r.winner}</b>, value: (r) => r.winner },
            { key: 'q', label: 'Qualified', num: true, render: (r) => r.qualifiedCount, value: (r) => r.qualifiedCount },
            { key: 'alloc', label: 'Sum-of-digits allocation', render: (r) => Object.entries(r.allocation).filter(([, v]) => v > 0).map(([id, v]) => `${r.scored.rows.find((x) => x.id === id).name} ${(v * 100).toFixed(0)}%`).join(', '), value: (r) => JSON.stringify(r.allocation) },
            { key: 'chg', label: 'vs original', render: (r) => (r.winner === res[0].winner ? <Status tone="good">same</Status> : <Status tone="warn">changes</Status>), value: (r) => (r.winner === res[0].winner ? 'same' : 'changes') },
            { key: 'apply', label: '', noExport: true, render: (r) => <span className="whitespace-nowrap"><button type="button" className="btn-ghost btn-xs" onClick={() => update1((s) => ({ ...s, configuration: r.scenario.id === 'original' ? 'active' : `scenario:${r.scenario.id}` }))}>View</button>{r.scenario.kind === 'user' && <button type="button" className="btn-ghost btn-xs text-red-600" onClick={() => removeScenario(r.scenario.id)} aria-label="Delete scenario"><Trash2 size={13} /></button>}</span> },
          ]} rows={res} rowKey={(r) => r.scenario.id} />
        </Card>
        <Card title="Create custom scenario" badge="modified" subtitle="Weights must total exactly 100%.">
          <Field label="Scenario name"><input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {case1.criteria.map((c) => <Field key={c.id} label={c.name}><NumField width="w-full" min={0} max={100} value={draft.weights[c.id] ?? 0} onChange={(v) => setDraft({ ...draft, weights: { ...draft.weights, [c.id]: v } })} /></Field>)}
          </div>
          <p className={`text-sm mt-2 ${Math.abs(draftTotal - 100) > 0.01 ? 'text-red-700' : 'text-emerald-700'}`}>Total: {draftTotal.toFixed(1)}%</p>
          <button type="button" className="btn-primary mt-2" disabled={Math.abs(draftTotal - 100) > 0.01} onClick={saveScenario}><Save size={14} />Save &amp; compare</button>
        </Card>
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-scenario-scores" title="Vendor scores by weighting scenario" subtitle="Threshold line = qualification" config="Active ratings" height={320}>
          <ResponsiveContainer><BarChart data={scoreData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="scenario" {...AXIS} angle={-12} textAnchor="end" interval={0} fontSize={11} /><YAxis {...AXIS} domain={[40, 90]} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(2)} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <ReferenceLine y={R.model.threshold} stroke="#dc2626" strokeDasharray="6 4" />
            {R.model.suppliers.map((s, i) => <Bar key={s.id} dataKey={s.id} name={s.name} fill={colorOf(s.id, i)} radius={[3, 3, 0, 0]} {...NOANIM} />)}
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-scenario-bump" title="Rank movement across scenarios (bump chart)" subtitle="Rank 1 at top" config="Active ratings" height={320}>
          <ResponsiveContainer><LineChart data={bump} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="scenario" {...AXIS} angle={-12} textAnchor="end" interval={0} fontSize={11} /><YAxis {...AXIS} reversed domain={[1, R.model.suppliers.length]} allowDecimals={false} label={{ value: 'Rank', angle: -90, position: 'insideLeft', fontSize: 11 }} /><Tooltip {...TOOLTIP} /><Legend {...LEGEND} verticalAlign="top" />
            {R.model.suppliers.map((s, i) => <Line key={s.id} type="linear" dataKey={s.id} name={s.name} stroke={colorOf(s.id, i)} strokeWidth={2} dot={{ r: 5, strokeWidth: 2, fill: '#fff' }} {...NOANIM} />)}
          </LineChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-scenario-rank-heatmap" title="Scenario ranking heatmap" subtitle="Cell = rank (1 = best); darker = better" config="Active ratings" height="auto">
          <Heatmap cols={res.map((r) => r.scenario.name.replace(' & ', '/'))} rows={R.model.suppliers.map((s) => ({ label: s.name, cells: res.map((r) => { const x = r.scored.rows.find((y) => y.id === s.id); return { value: R.model.suppliers.length + 1 - x.rank, text: `#${x.rank}${x.qualified ? '' : ' ✗'}` }; }) }))} lo={1} hi={R.model.suppliers.length} cellW={96} />
          <p className="text-[11px] muted mt-1">✗ = below qualification threshold in that scenario.</p>
        </ChartCard>
        <ChartCard id="c1-scenario-weights" title="Weight distribution by scenario" config="Proposed scenarios" height={300}>
          <ResponsiveContainer><BarChart data={weightData} layout="vertical" margin={{ left: 20, right: 10 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" domain={[0, 100]} unit="%" {...AXIS} /><YAxis type="category" dataKey="scenario" width={130} {...AXIS} fontSize={11} /><Tooltip {...TOOLTIP} formatter={(v) => `${v}%`} /><Legend {...LEGEND} iconType="square" />
            {crit.map((c, j) => <Bar key={c.id} dataKey={c.id} name={c.name} stackId="w" fill={CAT[(j + 4) % CAT.length]} stroke="#fff" {...NOANIM} />)}
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-2" title="Part C – Capacity risk stress test" badge="assumption" subtitle="All demand and capacity values are HYPOTHETICAL — the case provides none. Capacity is never inferred from delivery ratings.">
          <div className="grid grid-cols-3 gap-2">
            <Field label="Base demand (units/yr)"><NumField width="w-full" min={0} max={1e9} value={case1.capacity.baseDemand} onChange={(v) => update1((s) => { s.capacity.baseDemand = v; return s; })} /></Field>
            <Field label="Demand growth %"><NumField width="w-full" min={-100} max={1000} value={case1.capacity.growth} onChange={(v) => update1((s) => { s.capacity.growth = v; return s; })} /></Field>
            <Field label="Supply buffer %"><NumField width="w-full" min={0} max={500} value={case1.capacity.buffer} onChange={(v) => update1((s) => { s.capacity.buffer = v; return s; })} /></Field>
          </div>
          <p className="label mt-3">Maximum annual capacity by vendor (hypothetical)</p>
          <div className="grid grid-cols-2 gap-2">
            {case1.suppliers.map((s) => <Field key={s.id} label={s.name}><NumField width="w-full" min={0} max={1e9} value={case1.capacity.caps[s.id] ?? 0} onChange={(v) => update1((st) => { st.capacity.caps[s.id] = v; return st; })} /></Field>)}
          </div>
          <div className="mt-3 text-sm space-y-1">
            <div className="flex justify-between"><span>Forecast demand</span><b>{Math.round(cap.forecast).toLocaleString()}</b></div>
            <div className="flex justify-between"><span>Required supply (with buffer)</span><b>{Math.round(cap.required).toLocaleString()}</b></div>
            <div className="flex justify-between"><span>{cap.preferred ?? 'Preferred'} can supply alone?</span><b className={cap.preferredCanSupplyAlone ? 'text-emerald-700' : 'text-red-700'}>{cap.preferredCanSupplyAlone ? 'Yes' : 'No'}</b></div>
            <div className="flex justify-between"><span>Additional capacity required</span><b>{Math.round(cap.additionalNeeded).toLocaleString()}</b></div>
            <div className="flex justify-between"><span>Feasible with qualified vendors?</span><b className={cap.feasibleWithQualified ? 'text-emerald-700' : 'text-red-700'}>{cap.feasibleWithQualified ? 'Yes' : `No — ${Math.round(cap.unmet).toLocaleString()} unmet`}</b></div>
          </div>
        </Card>
        <ChartCard className="xl:col-span-3" id="c1-capacity-stress" title="Capacity stress test – feasible allocation in rank order" subtitle="Greedy fill of qualified vendors by score up to their (hypothetical) capacity" badge="assumption" height={300}>
          <ResponsiveContainer><BarChart data={capChart} margin={{ top: 20, right: 20, left: 10, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} tickFormatter={(v) => `${Math.round(v / 1000)}k`} /><Tooltip {...TOOLTIP} formatter={(v) => Math.round(v).toLocaleString()} /><Legend {...LEGEND} iconType="square" />
            <Bar dataKey="required" name="Required supply" fill="#475569" radius={[4, 4, 0, 0]} {...NOANIM}><LabelList dataKey="required" position="top" formatter={(v) => (v ? Math.round(v).toLocaleString() : '')} fontSize={11} /></Bar>
            <Bar dataKey="capacity" name="Capacity (hypothetical)" fill="#a9cdf3" radius={[4, 4, 0, 0]} {...NOANIM} />
            <Bar dataKey="allocated" name="Allocated" fill="#257de0" radius={[4, 4, 0, 0]} {...NOANIM}><LabelList dataKey="allocated" position="top" formatter={(v) => (v ? Math.round(v).toLocaleString() : '')} fontSize={11} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <Card title="Part D – Documented AI-assisted refinement" badge="assumption" actions={[<button key="d" type="button" className="btn-secondary btn-xs" onClick={() => downloadText('ai-refinement-record.md', buildCase1Files(case1).files['case-1-jilltronics/03-model-refinement/ai-refinement-record.md'])}><Download size={13} />Download .md</button>]}>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div><h4 className="font-semibold mb-1">Original logic</h4><p>WSM with 5 criteria (30/30/10/10/20), 0–100 ratings, threshold 70, sum-of-digits allocation.</p>
            <h4 className="font-semibold mt-3 mb-1">AI-assisted criticism</h4><ul className="list-disc ml-5 space-y-0.5"><li>Capacity — the trigger of the review — is not a criterion.</li><li>1-point lead is within rating error.</li><li>Price rating vs unit cost risks double-counting.</li><li>Allocation ignores capacity, cost and concentration.</li></ul></div>
          <div><h4 className="font-semibold mb-1">Improvements implemented</h4><ul className="list-disc ml-5 space-y-0.5"><li>Exact sensitivity thresholds + two-way regions + Monte Carlo.</li><li>Strategic scenarios (labelled proposed).</li><li>Capacity stress test and capacity-constrained LP.</li><li>Optional unit-cost scoring model.</li><li>TCO and break-even for multi-sourcing.</li></ul>
            <h4 className="font-semibold mt-3 mb-1">Rejected (no evidence)</h4><ul className="list-disc ml-5 space-y-0.5"><li>Inferring capacity from Delivery ratings.</li><li>Scoring real vendors on financial strength or technology.</li><li>Reading ratings as measured percentages.</li></ul></div>
          <div><h4 className="font-semibold mb-1">Final decision rules</h4><ul className="list-disc ml-5 space-y-0.5"><li>Qualify at ≥ threshold; never allocate to unqualified vendors.</li><li>Primary = top qualified; volume capped by verified capacity.</li><li>Diversify when capacity is short or avoided disruption &gt; break-even premium.</li></ul>
            <Callout tone="warn" title="Human verification required (not yet performed)">Validate capacities, demand, costs and ratings with Jilltronics data; faculty review of proposed scenarios.</Callout></div>
        </div>
      </Card>
      <Insights items={[...R.insights.scenarios, ...(cap.multiSourcingNecessary ? [`Capacity test (hypothetical): ${cap.preferred} covers ${Math.round(cap.preferredCapacity).toLocaleString()} of ${Math.round(cap.required).toLocaleString()} units; ${cap.suppliersNeeded} qualified vendors are needed.`] : [`Capacity test (hypothetical): ${cap.preferred} can meet required supply alone.`])]} filename="case1-refinement-insights.txt" />
      <Methodology what="Re-runs the same WSM under alternative weight sets, reviews omitted criteria and stress-tests capacity." why="The professor requires GenAI-assisted testing of criteria, weights and missing risks without inventing facts." formulas={['Required supply = Base demand × (1 + growth) × (1 + buffer)', 'Shortfall = max(0, Required − Capacity of top qualified vendor)']} assumptions={['Scenario weights are proposed priorities, not case facts', 'All capacities and demand are hypothetical defaults — replace with real data']} limitations={['Carter 10C criteria are discussed qualitatively; adding them requires real vendor data']} />
    </div>
  );
}

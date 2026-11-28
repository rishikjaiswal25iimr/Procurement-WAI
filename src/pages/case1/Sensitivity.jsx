import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import { Crosshair, ShieldCheck, Target, Activity } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { sensitivitySeries, scoresAtWeight, proportionalWeights, twoWayGrid } from '../../models/sensitivityAnalysis.js';
import { Card, Kpi, KpiRow, PageHeader, Select, Slider, NumField, Insights, Methodology, Status, Field, Badge } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, colorOf } from '../../components/charts.jsx';

function SensChart({ R, k, currentW, id }) {
  const s = R.sensitivity[R.model.criteria[k].id];
  const marks = [...s.qualifiedLeaderChanges.map((c) => ({ w: c.weight, label: `${(c.weight * 100).toFixed(2)}%: ${c.to} leads`, color: '#0f172a' })), ...s.thresholdCrossings.filter((t) => t.weight > 1e-4 && t.weight < 1 - 1e-4).map((t) => ({ w: t.weight, label: `${t.name} = ${R.model.threshold} @ ${(t.weight * 100).toFixed(2)}%`, color: '#dc2626' }))];
  const data = sensitivitySeries(R.model, k, 1, [...marks.map((m) => m.w), ...s.pairwise.filter((p) => p.weight != null).map((p) => p.weight)]);
  const ys = data.flatMap((row) => R.model.suppliers.map((sp) => row[sp.id])).concat([R.model.threshold]);
  const yLo = Math.max(0, Math.floor(Math.min(...ys) / 5) * 5);
  const yHi = Math.min(100, Math.ceil(Math.max(...ys) / 5) * 5);
  const yTicks = []; for (let t = yLo; t <= yHi; t += 5) yTicks.push(t);
  return (
    <ChartCard id={id} title={`${s.criterion.name} weight vs supplier scores`} subtitle={`Case/active weight ${(s.originalWeight * 100).toFixed(1)}% · others re-weighted proportionally`} config={R.label} height={360}
      note={marks.length ? `Thresholds: ${marks.map((m) => m.label).join(' · ')}` : 'No change of top qualified supplier or qualification over 0–100%.'}>
      <ResponsiveContainer><LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 14 }}>
        <CartesianGrid {...GRID} />
        <XAxis type="number" dataKey="weight" domain={[0, 100]} ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]} unit="%" {...AXIS} label={{ value: `${s.criterion.name} weight (%)`, position: 'insideBottom', offset: -8, fontSize: 11, fill: '#475569' }} />
        <YAxis {...AXIS} domain={[yLo, yHi]} ticks={yTicks} label={{ value: 'Weighted score', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#475569' }} />
        <Tooltip {...TOOLTIP} labelFormatter={(v) => `${s.criterion.name} weight ${Number(v).toFixed(2)}%`} formatter={(v) => v.toFixed(2)} />
        <Legend {...LEGEND} verticalAlign="bottom" wrapperStyle={{ fontSize: 12, paddingTop: 14 }} />
        <ReferenceLine y={R.model.threshold} stroke="#dc2626" strokeDasharray="6 4" label={{ value: `Qualification ${R.model.threshold}`, position: 'insideBottomRight', fill: '#dc2626', fontSize: 10 }} />
        <ReferenceLine x={s.originalWeight * 100} stroke="#64748b" strokeDasharray="2 3" label={{ value: 'Base', position: 'insideTopRight', fontSize: 10, fill: '#475569' }} />
        {currentW != null && Math.abs(currentW - s.originalWeight * 100) > 0.01 && <ReferenceLine x={currentW} stroke="#0d9488" strokeWidth={2} label={{ value: 'Selected', position: 'insideTopLeft', fontSize: 10, fill: '#0d9488' }} />}
        {marks.map((m) => <ReferenceLine key={m.label} x={m.w * 100} stroke={m.color} strokeDasharray="4 3" strokeOpacity={0.7} />)}
        {R.model.suppliers.map((sp, i) => <Line key={sp.id} type="linear" dataKey={sp.id} name={sp.name} stroke={colorOf(sp.id, i)} strokeWidth={2} dot={false} {...NOANIM} />)}
      </LineChart></ResponsiveContainer>
    </ChartCard>
  );
}

function TwoWay({ R, a, b, step, currentA, currentB }) {
  const cells = useMemo(() => twoWayGrid(R.model, a, b, step), [R.model, a, b, step]);
  const n = Math.round(100 / step) + 1;
  const size = 440;
  const cs = size / n;
  const pad = 46;
  const names = Object.fromEntries(R.model.suppliers.map((s, i) => [s.id, { name: s.name, color: colorOf(s.id, i) }]));
  const winners = [...new Set(cells.filter((c) => c.feasible).map((c) => c.winner ?? 'none'))];
  return (
    <ChartCard id="c1-two-way-sensitivity" title={`Two-way decision regions: ${R.model.criteria[a].name} × ${R.model.criteria[b].name}`} subtitle="Colour = top qualified vendor; remaining weight shared proportionally by the other criteria" config={R.label} height="auto">
      <div className="flex flex-wrap gap-4 items-start">
        <svg viewBox={`0 0 ${size + pad + 10} ${size + pad + 10}`} width="100%" style={{ maxWidth: 520 }} role="img" aria-label="Two-way sensitivity heatmap">
          <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#f1f5f9" /><line x1="0" y1="0" x2="0" y2="6" stroke="#cbd5e1" strokeWidth="2" /></pattern></defs>
          {cells.map((c) => {
            const x = pad + (c.pa / step) * cs;
            const y = size - (c.pb / step) * cs - cs + 4;
            const fill = !c.feasible ? 'url(#hatch)' : c.winner ? names[c.winner].color : '#e2e8f0';
            return <rect key={`${c.pa}-${c.pb}`} x={x} y={y} width={cs} height={cs} fill={fill} fillOpacity={c.tie ? 0.4 : 0.85} stroke="#fff" strokeWidth={0.5}><title>{`${R.model.criteria[a].name} ${c.pa}%, ${R.model.criteria[b].name} ${c.pb}%: ${!c.feasible ? 'infeasible (sum > 100%)' : c.winner ? `${names[c.winner].name}${c.tie ? ' (tie)' : ''} ${c.best.toFixed(2)}` : 'no qualified vendor'}`}</title></rect>;
          })}
          {[0, 25, 50, 75, 100].map((t) => <g key={t}><text x={pad + (t / step) * cs + cs / 2} y={size + 20} fontSize="11" textAnchor="middle" fill="#475569">{t}%</text><text x={pad - 6} y={size - (t / step) * cs - cs / 2 + 8} fontSize="11" textAnchor="end" fill="#475569">{t}%</text></g>)}
          <text x={pad + size / 2} y={size + 40} fontSize="12" textAnchor="middle" fill="#334155">{R.model.criteria[a].name} weight</text>
          <text transform={`translate(12 ${size / 2}) rotate(-90)`} fontSize="12" textAnchor="middle" fill="#334155">{R.model.criteria[b].name} weight</text>
          <circle cx={pad + (currentA / step) * cs + cs / 2} cy={size - (currentB / step) * cs - cs / 2 + 4} r={6} fill="#fff" stroke="#0f172a" strokeWidth={2.5}><title>Current weights</title></circle>
        </svg>
        <div className="text-sm space-y-1.5">
          <p className="font-semibold">Legend</p>
          {winners.map((w) => <div key={w} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: w === 'none' ? '#e2e8f0' : names[w].color }} />{w === 'none' ? 'No qualified vendor' : names[w].name}</div>)}
          <div className="flex items-center gap-2"><svg width="12" height="12"><rect width="12" height="12" fill="url(#hatch)" /></svg>Infeasible (sum &gt; 100%)</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-slate-900 bg-white" />Current weights</div>
          <p className="text-xs muted max-w-[220px]">Faded cells = exact tie between top vendors. Hover a cell for the score.</p>
        </div>
      </div>
    </ChartCard>
  );
}

export default function Sensitivity() {
  const { case1, update1, results1 } = useApp();
  const R = results1.R;
  const crit = R.model.criteria;
  const selId = crit.some((c) => c.id === case1.sensitivity.criterion) ? case1.sensitivity.criterion : crit[0].id;
  const k = crit.findIndex((c) => c.id === selId);
  const s = R.sensitivity[selId];
  const w0 = s.originalWeight * 100;
  const cur = case1.sensitivity.currentWeight ?? w0;
  const at = scoresAtWeight(R.model, k, cur / 100).map((x) => ({ ...x, qualified: x.score >= R.model.threshold - 1e-9 })).sort((p, q) => q.score - p.score);
  const wDist = proportionalWeights(R.model.weights, k, cur / 100);
  const leader = at[0];
  const qLeader = at.find((x) => x.qualified);
  const setSens = (patch) => update1((st) => ({ ...st, sensitivity: { ...st.sensitivity, ...patch } }));
  const ia = Math.max(0, crit.findIndex((c) => c.id === case1.sensitivity.twoWayA));
  let ib = crit.findIndex((c) => c.id === case1.sensitivity.twoWayB);
  if (ib < 0 || ib === ia) ib = ia === 0 ? 1 : 0;
  const thresholdRows = [
    ...s.pairwise.map((p) => ({ type: 'Pairwise rank reversal', subject: `${p.a} vs ${p.b}`, weight: p.weight, detail: p.identical ? p.note : `${p.aboveLeader} ahead above; ${p.belowLeader} ahead below${Math.abs(p.weight - s.originalWeight) < 1e-9 ? ' (tie at base)' : ''}`, score: p.score })),
    ...s.thresholdCrossings.map((t) => ({ type: 'Qualification threshold', subject: t.name, weight: t.weight, detail: t.direction, score: R.model.threshold })),
    ...s.leaderChanges.map((c) => ({ type: 'Highest-ranked supplier changes', subject: `${c.from} → ${c.to}`, weight: c.weight, detail: '', score: null })),
    ...s.qualifiedLeaderChanges.map((c) => ({ type: 'Highest-ranked QUALIFIED supplier changes', subject: `${c.from} → ${c.to}`, weight: c.weight, detail: 'Decision threshold', score: null })),
  ].sort((x, y) => (x.weight ?? 2) - (y.weight ?? 2));
  const robust = R.robustness;
  const nearest = s.nearestChange;

  return (
    <div className="space-y-4">
      <PageHeader title="Sensitivity Analysis – exact rank-reversal thresholds" objective="Find how far each weight must move before the ranking, the qualified winner or a vendor's qualification changes. Thresholds are solved algebraically, not read off charts." task="4 – Sensitivity analysis on the three most influential criteria; identify rank reversals and decision thresholds." />
      <KpiRow>
        <Kpi label={`Leader at ${cur.toFixed(1)}% ${s.criterion.name}`} value={leader.name} sub={`Score ${leader.score.toFixed(2)}`} icon={Crosshair} />
        <Kpi label="Top qualified" value={qLeader?.name ?? 'None'} sub={at[1] ? `Gap to #2: ${(at[0].score - at[1].score).toFixed(2)} pts` : ''} icon={Target} tone={qLeader ? 'good' : 'bad'} />
        <Kpi label="Nearest decision threshold" value={nearest ? `${(nearest.weight * 100).toFixed(2)}%` : 'None'} sub={nearest ? `${nearest.from} → ${nearest.to}` : '0–100% robust'} icon={Activity} tone={nearest && nearest.distance < 0.1 ? 'warn' : 'good'} />
        <Kpi label="Distance from base weight" value={nearest ? `${(nearest.distance * 100).toFixed(2)} pts` : '—'} sub={`${s.criterion.name} base ${w0.toFixed(1)}%`} icon={ShieldCheck} />
        <Kpi label="Qualified vendors at selection" value={at.filter((x) => x.qualified).length} sub={`of ${at.length}`} />
      </KpiRow>

      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-2" title="One-way sensitivity controls" badge="modified">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Criterion to vary"><Select value={selId} onChange={(v) => setSens({ criterion: v, currentWeight: null })} options={crit.map((c) => ({ value: c.id, label: c.name }))} /></Field>
            <Field label="Selected weight (%)"><NumField width="w-full" min={0} max={100} value={Math.round(cur * 100) / 100} onChange={(v) => setSens({ currentWeight: v })} /></Field>
          </div>
          <div className="mt-3"><Slider value={cur} min={0} max={100} step={0.5} onChange={(v) => setSens({ currentWeight: v })} ariaLabel="Selected weight" /></div>
          <button type="button" className="btn-ghost btn-xs mt-1" onClick={() => setSens({ currentWeight: null })}>Return to base weight ({w0.toFixed(1)}%)</button>
          <table className="tbl mt-3">
            <thead><tr><th>Vendor</th><th className="text-right">Score</th><th>Status</th></tr></thead>
            <tbody>{at.map((x, i) => <tr key={x.id}><td><span className="inline-block h-2.5 w-2.5 rounded-sm mr-1.5" style={{ background: colorOf(x.id, i) }} />{x.name}</td><td className="num">{x.score.toFixed(2)}</td><td><Status tone={x.qualified ? 'good' : 'bad'}>{x.qualified ? 'Qualified' : 'Not qualified'}</Status></td></tr>)}</tbody>
          </table>
          <p className="text-xs font-semibold text-slate-600 mt-3 mb-1">Weight distribution at selection</p>
          <div className="flex h-5 rounded overflow-hidden">{crit.map((c, j) => <div key={c.id} title={`${c.name} ${(wDist[j] * 100).toFixed(1)}%`} style={{ width: `${wDist[j] * 100}%`, background: ['#257de0', '#f47230', '#00b894', '#6a4ce2', '#ee7fac', '#008a17'][j % 6] }} />)}</div>
          <div className="flex flex-wrap gap-x-3 text-[11px] mt-1">{crit.map((c, j) => <span key={c.id}>{c.name} {(wDist[j] * 100).toFixed(1)}%</span>)}</div>
        </Card>
        <div className="xl:col-span-3"><SensChart R={R} k={k} currentW={cur} id={`c1-sensitivity-selected-${selId}`} /></div>
      </div>

      <Card title={`Exact thresholds – ${s.criterion.name}`} badge="calc" subtitle="Score lines S_i(w) = B_i + (r_ik − B_i)·w; crossovers solved in closed form. Pairwise reversals ≠ change of winner.">
        <DataTable filename={`thresholds-${selId}`} columns={[
          { key: 'type', label: 'Type' }, { key: 'subject', label: 'Vendors' },
          { key: 'weight', label: `${s.criterion.name} weight`, num: true, render: (r) => (r.weight == null ? '—' : `${(r.weight * 100).toFixed(4)}%`), value: (r) => (r.weight == null ? '' : r.weight * 100) },
          { key: 'score', label: 'Score at point', num: true, render: (r) => (r.score == null ? '—' : r.score.toFixed(3)), value: (r) => r.score },
          { key: 'detail', label: 'Interpretation' },
        ]} rows={thresholdRows} rowKey={(r, i) => `${r.type}-${r.subject}-${i}`} rowClass={(r) => (r.type.includes('QUALIFIED') ? 'bg-amber-50/60' : '')} />
        <p className="text-xs muted mt-2">Interval map (top qualified): {s.qualifiedLeaderIntervals.map((iv) => `${(iv.from * 100).toFixed(2)}–${(iv.to * 100).toFixed(2)}% → ${iv.label}`).join(' | ')}</p>
      </Card>

      <div>
        <h3 className="section-title mb-2">Report-ready charts – three most influential criteria <Badge kind="calc" /></h3>
        <div className="grid xl:grid-cols-3 gap-4">{R.top3.map((kk) => <SensChart key={kk} R={R} k={kk} currentW={kk === k ? cur : null} id={`c1-sensitivity-${crit[kk].id}`} />)}</div>
      </div>

      <Card title="Robustness summary – all criteria" badge="calc" subtitle="How far each weight must move (alone, others proportional) before the top qualified vendor changes.">
        <DataTable filename="robustness-summary" columns={[
          { key: 'criterion', label: 'Criterion' },
          { key: 'originalWeight', label: 'Base weight', num: true, render: (r) => `${(r.originalWeight * 100).toFixed(1)}%`, value: (r) => r.originalWeight * 100 },
          { key: 'leader', label: 'Top qualified now' },
          { key: 'decreaseTo', label: 'Changes if weight falls below', num: true, render: (r) => (r.decreaseTo == null ? 'never' : `${(r.decreaseTo * 100).toFixed(2)}% → ${r.decreaseLeader}`), value: (r) => r.decreaseTo },
          { key: 'increaseTo', label: 'Changes if weight rises above', num: true, render: (r) => (r.increaseTo == null ? 'never' : `${(r.increaseTo * 100).toFixed(2)}% → ${r.increaseLeader}`), value: (r) => r.increaseTo },
          { key: 'minAbsChange', label: 'Min change needed', num: true, render: (r) => (Number.isFinite(r.minAbsChange) ? <Status tone={r.minAbsChange < 0.1 ? 'warn' : 'good'}>{(r.minAbsChange * 100).toFixed(2)} pts</Status> : <Status tone="good">robust</Status>), value: (r) => (Number.isFinite(r.minAbsChange) ? r.minAbsChange * 100 : '') },
        ]} rows={robust} rowKey={(r) => r.criterion} />
      </Card>

      <div className="grid xl:grid-cols-4 gap-4">
        <Card title="Two-way controls" badge="modified">
          <Field label="Criterion A (x-axis)"><Select value={crit[ia].id} onChange={(v) => setSens({ twoWayA: v })} options={crit.map((c) => ({ value: c.id, label: c.name }))} /></Field>
          <div className="h-2" />
          <Field label="Criterion B (y-axis)"><Select value={crit[ib].id} onChange={(v) => setSens({ twoWayB: v })} options={crit.filter((c, j) => j !== ia).map((c) => ({ value: c.id, label: c.name }))} /></Field>
          <div className="h-2" />
          <Field label="Grid step"><Select value={String(case1.sensitivity.twoWayStep)} onChange={(v) => setSens({ twoWayStep: Number(v) })} options={[{ value: '1', label: '1% (fine)' }, { value: '2', label: '2%' }, { value: '5', label: '5%' }]} /></Field>
          <p className="text-xs muted mt-3">Constraint: w_A + w_B ≤ 100%. The other criteria share the remainder in proportion to their base weights.</p>
        </Card>
        <div className="xl:col-span-3"><TwoWay R={R} a={ia} b={ib} step={case1.sensitivity.twoWayStep} currentA={Math.round((R.model.weights[ia] * 100) / case1.sensitivity.twoWayStep) * case1.sensitivity.twoWayStep} currentB={Math.round((R.model.weights[ib] * 100) / case1.sensitivity.twoWayStep) * case1.sensitivity.twoWayStep} /></div>
      </div>

      <Insights items={[...R.insights.sensitivity,
        R.recommendation.robust ? 'The recommendation is robust: no ±10-point change in any top-3 weight alters the top qualified vendor.' : 'The recommendation is sensitive: a change of less than 10 points in at least one top-3 weight alters the top qualified vendor.',
        'Management should reconsider the primary vendor if service/support or commercial terms become strategic priorities, or if price dominates (Builtright) — see thresholds above.']} filename="case1-sensitivity-insights.txt" />
      <Methodology what="One-way and two-way weight sensitivity with exact crossover solutions." why="The 1-point gap between Roberts and S&G makes the decision potentially fragile; the professor asks for rank reversals and thresholds."
        formulas={['New weight(j) = Original weight(j) × (100 − W1)/(100 − W0), j ≠ k', 'S_i(w) = w·r_ik + (1 − w)·B_i, B_i = Σ_{j≠k} w_j r_ij /(1 − w_k0)', 'Pairwise tie: w* = (B_j − B_i)/[(r_ik − B_i) − (r_jk − B_j)]', 'Qualification: w* = (T − B_i)/(r_ik − B_i)']}
        assumptions={['If all other weights are zero, the remainder is shared equally (edge case)', 'Thresholds outside 0–100% are ignored']}
        limitations={['Proportional redistribution is one convention; the two-way map and Monte Carlo explore others', 'Ratings are held fixed in the one-way analysis']} task="Task 4 — sensitivity on Delivery, Quality and Price (the three highest weights) with exact rank-reversal thresholds." />
    </div>
  );
}

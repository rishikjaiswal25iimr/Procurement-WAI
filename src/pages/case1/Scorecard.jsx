import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, Cell, LabelList } from 'recharts';
import { Trophy, Scale, CheckCircle2, ArrowUpDown, Lock, Unlock, Plus, Trash2, RotateCcw } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { defaultCase1State } from '../../data/jilltronics/assumptions.js';
import { rebalanceWeights, weightsFromRelative, validateCase1 } from '../../models/weightedScorecard.js';
import { uid } from '../../models/math.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Toggle, Callout, Insights, Methodology, Badge, Select, Field, Status } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Heatmap } from '../../components/Heatmap.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, colorOf, CAT } from '../../components/charts.jsx';
import { fmt } from '../../utils/format.js';

const D = defaultCase1State();
const defRating = (sid, cid) => D.suppliers.find((s) => s.id === sid)?.ratings[cid];
const defCost = (sid) => D.suppliers.find((s) => s.id === sid)?.unitCost;
const defWeight = (cid) => D.criteria.find((c) => c.id === cid)?.weight;

export default function Scorecard() {
  const { case1, update1, results1 } = useApp();
  const R = results1.R;
  const S = case1;
  const errors = validateCase1(S);
  const [newCrit, setNewCrit] = useState({ name: '', type: 'rating', direction: 'higher' });
  const [cmp, setCmp] = useState(['roberts', 'sg']);
  const crit = R.model.criteria;

  const setWeight = (id, v) => update1((s) => {
    const w = Object.fromEntries(s.criteria.map((c) => [c.id, c.weight]));
    const nw = rebalanceWeights(w, id, v, s.locks || {});
    s.criteria.forEach((c) => { c.weight = nw[c.id]; });
    return s;
  });
  const applyRelative = () => update1((s) => {
    const w = weightsFromRelative(Object.fromEntries(s.criteria.map((c) => [c.id, c.relImportance ?? 0])));
    s.criteria.forEach((c) => { c.weight = w[c.id]; });
    return s;
  });
  const setRel = (id, v) => update1((s) => { s.criteria.find((c) => c.id === id).relImportance = v; return s; });
  const toggleLock = (id) => update1((s) => ({ ...s, locks: { ...(s.locks || {}), [id]: !(s.locks || {})[id] } }));
  const setRating = (sid, cid, v) => update1((s) => { s.suppliers.find((x) => x.id === sid).ratings[cid] = v; return s; });
  const setCost = (sid, v) => update1((s) => { s.suppliers.find((x) => x.id === sid).unitCost = v; return s; });
  const addSupplier = () => update1((s) => {
    const id = uid('hyp');
    s.suppliers.push({ id, name: `Hypothetical ${s.suppliers.filter((x) => !x.isCase).length + 1}`, isCase: false, incumbent: false, ratings: Object.fromEntries(s.criteria.map((c) => [c.id, 70])), unitCost: 10.5 });
    s.capacity.caps[id] = 30000;
    s.cost.perUnit[id] = { transport: 0.25, quality: 0.3, inventory: 0.15 };
    s.cost.disruption.prob[id] = 0.15;
    s.cost.userAllocation[id] = 0;
    return s;
  });
  const removeSupplier = (id) => update1((s) => ({ ...s, suppliers: s.suppliers.filter((x) => x.id !== id) }));
  const renameSupplier = (id, name) => update1((s) => { s.suppliers.find((x) => x.id === id).name = name; return s; });
  const addCriterion = () => {
    if (!newCrit.name.trim()) return;
    update1((s) => {
      const id = uid('crit');
      s.criteria.push({ id, name: `${newCrit.name.trim()} (hypothetical)`, isCase: false, weight: 0, relImportance: 0, scale: newCrit.type === 'rating' ? { type: 'rating' } : { type: 'raw', direction: newCrit.direction } });
      s.suppliers.forEach((x) => { x.ratings[id] = newCrit.type === 'rating' ? 50 : 1; });
      return s;
    });
    setNewCrit({ name: '', type: 'rating', direction: 'higher' });
  };
  const removeCriterion = (id) => update1((s) => {
    const rest = s.criteria.filter((c) => c.id !== id);
    const tot = rest.reduce((a, c) => a + c.weight, 0);
    rest.forEach((c) => { c.weight = tot > 0 ? (c.weight / tot) * 100 : 100 / rest.length; });
    s.suppliers.forEach((x) => { delete x.ratings[id]; });
    return { ...s, criteria: rest };
  });
  const resetTab = () => update1((s) => ({ ...s, criteria: D.criteria, suppliers: D.suppliers, threshold: D.threshold, locks: {}, useCostScoreModel: false }));

  const L = R.scored.leader;
  const stacked = R.scored.sorted.map((r) => ({ name: r.name, id: r.id, ...Object.fromEntries(crit.map((c, j) => [c.id, r.contributions[j]])), total: r.score }));
  const scoreBars = R.scored.sorted.map((r) => ({ name: r.name, id: r.id, score: r.score, qualified: r.qualified }));
  const [a, b] = cmp;
  const ia = R.model.suppliers.findIndex((x) => x.id === a);
  const ib = R.model.suppliers.findIndex((x) => x.id === b);
  const diff = ia >= 0 && ib >= 0 ? crit.map((c, j) => ({ name: c.name, diff: (R.model.matrix[ia][j] - R.model.matrix[ib][j]), wdiff: R.model.weights[j] * (R.model.matrix[ia][j] - R.model.matrix[ib][j]) })) : [];

  return (
    <div className="space-y-4">
      <PageHeader title="Vendor Scorecard – Weighted Sum Model" objective="Combine the five criteria into one transparent weighted score, apply the case qualification rule, and see exactly which criteria drive each vendor's result." task="2 – Construct a weighted scorecard, define measurement scales, normalise where required and ensure weights total 100%." />
      <KpiRow>
        <Kpi label="Top-ranked vendor" value={L?.name ?? '—'} sub={L ? `Score ${L.score.toFixed(2)}` : ''} icon={Trophy} tone="good" />
        <Kpi label="Lead over #2" value={R.scored.margin != null ? `${R.scored.margin.toFixed(2)} pts` : '—'} sub={R.scored.runnerUp ? `vs ${R.scored.runnerUp.name}` : ''} icon={ArrowUpDown} tone={R.scored.margin < 2 ? 'warn' : undefined} />
        <Kpi label="Qualified vendors" value={`${R.scored.qualified.length} / ${R.scored.rows.length}`} sub={`Threshold ${R.model.threshold}`} icon={CheckCircle2} />
        <Kpi label="Weights total" value={`${(R.scored.weightSum * 100).toFixed(1)}%`} sub={errors.length ? 'Check inputs' : 'Valid'} tone={errors.length ? 'bad' : 'good'} icon={Scale} />
        <Kpi label="Top qualified unit cost" value={R.scored.topQualified ? `$${fmt(R.scored.topQualified.unitCost)}` : '—'} sub="Actual price (case)" badge="case" />
      </KpiRow>
      {errors.length > 0 && <Callout tone="bad" title="Input validation">{errors.join(' ')}</Callout>}

      <div className="grid xl:grid-cols-5 gap-4">
        <Card className="xl:col-span-2" title="Criterion weights" badge={['case', 'modified']} subtitle="Slider = proportional re-balancing (locked criteria stay fixed). Or enter relative importance points and apply." actions={[<button key="r" type="button" className="btn-secondary btn-xs" onClick={applyRelative}>Apply relative importance</button>]}>
          <table className="tbl">
            <thead><tr><th>Criterion</th><th className="text-right">Rel.</th><th>Weight</th><th className="text-right">%</th><th /></tr></thead>
            <tbody>
              {S.criteria.map((c) => (
                <tr key={c.id}>
                  <td className="text-sm font-medium">{c.name}{!c.isCase && <span className="ml-1"><Badge kind="illustrative">custom</Badge></span>}</td>
                  <td className="num"><NumField width="w-14" min={0} max={100} value={c.relImportance ?? 0} onChange={(v) => setRel(c.id, v)} ariaLabel={`${c.name} relative importance`} /></td>
                  <td className="w-40"><input type="range" aria-label={`${c.name} weight`} className="w-full accent-teal-600" min={0} max={100} step={0.5} value={c.weight} disabled={(S.locks || {})[c.id]} onChange={(e) => setWeight(c.id, Number(e.target.value))} /></td>
                  <td className="num"><NumField width="w-16" min={0} max={100} value={Math.round(c.weight * 100) / 100} modified={Math.abs((defWeight(c.id) ?? 0) - c.weight) > 0.01} onChange={(v) => setWeight(c.id, v)} ariaLabel={`${c.name} weight percent`} disabled={(S.locks || {})[c.id]} /></td>
                  <td className="whitespace-nowrap">
                    <button type="button" className="btn-ghost btn-xs" title={(S.locks || {})[c.id] ? 'Unlock' : 'Lock weight'} onClick={() => toggleLock(c.id)}>{(S.locks || {})[c.id] ? <Lock size={13} /> : <Unlock size={13} />}</button>
                    {!c.isCase && <button type="button" className="btn-ghost btn-xs text-red-600" title="Remove criterion" onClick={() => removeCriterion(c.id)}><Trash2 size={13} /></button>}
                  </td>
                </tr>
              ))}
              <tr><td className="font-semibold">Total</td><td /><td /><td className="num font-semibold">{S.criteria.reduce((x, c) => x + c.weight, 0).toFixed(1)}%</td><td /></tr>
            </tbody>
          </table>
          <div className="mt-3 grid grid-cols-2 gap-3 items-end">
            <Field label="Qualification threshold (case: 70)"><NumField min={0} max={100} value={S.threshold} modified={S.threshold !== 70} onChange={(v) => update1((s) => ({ ...s, threshold: v }))} /></Field>
            <Toggle checked={S.useCostScoreModel} onChange={(v) => update1((s) => ({ ...s, useCostScoreModel: v }))} label="Alternative model: Price rating → normalised unit cost" />
          </div>
          {S.useCostScoreModel && <Callout tone="warn">Alternative (non-case) model active: Price column uses 100 × min cost / cost (Builtright 100, Roberts 90, S&amp;G 81.8, Williams 75). Compare with the original by switching off.</Callout>}
          <div className="mt-3 border-t pt-3">
            <p className="text-xs font-semibold text-slate-600 mb-1.5">Add custom criterion (explicitly hypothetical)</p>
            <div className="flex flex-wrap gap-2 items-end">
              <input className="input w-40" placeholder="e.g. Capacity" value={newCrit.name} onChange={(e) => setNewCrit({ ...newCrit, name: e.target.value })} aria-label="New criterion name" />
              <Select className="w-36" value={newCrit.type} onChange={(v) => setNewCrit({ ...newCrit, type: v })} options={[{ value: 'rating', label: '0–100 rating' }, { value: 'raw', label: 'Raw value (normalised)' }]} />
              {newCrit.type === 'raw' && <Select className="w-32" value={newCrit.direction} onChange={(v) => setNewCrit({ ...newCrit, direction: v })} options={[{ value: 'higher', label: 'Higher better' }, { value: 'lower', label: 'Lower better' }]} />}
              <button type="button" className="btn-primary btn-xs" onClick={addCriterion}><Plus size={13} />Add</button>
            </div>
            <p className="text-[11px] muted mt-1">Raw values are min–max normalised to 0–100 across vendors: (x − min)/(max − min), inverted when lower is better. New criteria start at 0% weight.</p>
          </div>
        </Card>

        <Card className="xl:col-span-3" title="Performance ratings & unit costs" badge={['case', 'modified']} subtitle="Teal cells differ from Exhibit 1. Ratings must be 0–100." actions={[
          <button key="a" type="button" className="btn-secondary btn-xs" onClick={addSupplier}><Plus size={13} />Hypothetical vendor</button>,
          <button key="r" type="button" className="btn-secondary btn-xs" onClick={resetTab}><RotateCcw size={13} />Reset tab</button>]}>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Vendor</th>{S.criteria.map((c) => <th key={c.id} className="text-right">{c.name}{c.scale?.type === 'raw' ? ` (${c.scale.direction === 'lower' ? '↓' : '↑'})` : ''}</th>)}<th className="text-right">Unit cost $</th><th /></tr></thead>
              <tbody>
                {S.suppliers.map((s, i) => (
                  <tr key={s.id}>
                    <td className="whitespace-nowrap"><span className="inline-block h-2.5 w-2.5 rounded-sm mr-1.5" style={{ background: colorOf(s.id, i) }} />{s.isCase ? <b>{s.name}</b> : <input className="input w-32 inline" value={s.name} onChange={(e) => renameSupplier(s.id, e.target.value)} aria-label="Vendor name" />}{!s.isCase && <Badge kind="illustrative">hyp.</Badge>}</td>
                    {S.criteria.map((c) => <td key={c.id} className="num"><NumField width="w-16" min={c.scale?.type === 'raw' ? -1e9 : 0} max={c.scale?.type === 'raw' ? 1e9 : 100} value={s.ratings[c.id]} modified={s.isCase && c.isCase && defRating(s.id, c.id) !== s.ratings[c.id]} onChange={(v) => setRating(s.id, c.id, v)} ariaLabel={`${s.name} ${c.name}`} /></td>)}
                    <td className="num"><NumField width="w-16" min={0.01} max={1e6} value={s.unitCost} modified={s.isCase && defCost(s.id) !== s.unitCost} onChange={(v) => setCost(s.id, v)} ariaLabel={`${s.name} unit cost`} /></td>
                    <td>{!s.isCase && <button type="button" className="btn-ghost btn-xs text-red-600" onClick={() => removeSupplier(s.id)} aria-label="Remove vendor"><Trash2 size={13} /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <h4 className="text-sm font-semibold mb-1">Results <Badge kind="calc" /></h4>
            <DataTable filename="weighted-scores" columns={[
              { key: 'rank', label: 'Rank', num: true },
              { key: 'name', label: 'Vendor' },
              { key: 'score', label: 'Weighted score', num: true, render: (r) => <b>{r.score.toFixed(2)}</b>, value: (r) => r.score },
              { key: 'qualified', label: 'Qualification', render: (r) => <Status tone={r.qualified ? 'good' : 'bad'}>{r.qualified ? 'Qualified' : 'Not qualified'}</Status>, value: (r) => (r.qualified ? 'Qualified' : 'Not qualified') },
              { key: 'chg', label: 'Δ rank vs case', num: true, render: (r) => { const c = R.changes[r.id]; return c == null ? 'new' : c === 0 ? '–' : c > 0 ? <span className="text-emerald-700">▲{c}</span> : <span className="text-red-700">▼{-c}</span>; }, value: (r) => R.changes[r.id] },
              ...crit.map((c, j) => ({ key: `c_${c.id}`, label: `${c.name} pts`, num: true, render: (r) => r.contributions[j].toFixed(1), value: (r) => r.contributions[j] })),
            ]} rows={R.scored.sorted} />
          </div>
        </Card>
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-score-threshold" title="Weighted vendor scores vs qualification threshold" config={R.label} height={300} table={null}>
          <ResponsiveContainer><BarChart data={scoreBars} margin={{ top: 22, right: 92, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} domain={[0, 100]} label={{ value: 'Weighted score', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#475569' }} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(2)} />
            <ReferenceLine y={R.model.threshold} stroke="#dc2626" strokeDasharray="6 4" label={{ value: `Threshold ${R.model.threshold}`, position: 'right', fill: '#dc2626', fontSize: 11 }} />
            <Bar dataKey="score" name="Weighted score" radius={[4, 4, 0, 0]} barSize={48} {...NOANIM}>{scoreBars.map((d, i) => <Cell key={d.id} fill={colorOf(d.id, i)} fillOpacity={d.qualified ? 1 : 0.45} />)}<LabelList dataKey="score" position="top" formatter={(v) => v.toFixed(2)} fontSize={12} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-contribution-stacked" title="Weighted contribution by criterion" subtitle="Each segment = weight × rating" config={R.label} height={300}>
          <ResponsiveContainer><BarChart data={stacked} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(2)} /><Legend {...LEGEND} iconType="square" />
            {crit.map((c, j) => <Bar key={c.id} dataKey={c.id} name={c.name} stackId="a" fill={CAT[(j + 4) % CAT.length]} stroke="#fff" strokeWidth={1} {...NOANIM} />)}
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-performance-heatmap" title="Performance heatmap (effective 0–100 ratings)" config={R.label} height="auto">
          <Heatmap cols={crit.map((c) => c.name)} rows={R.model.suppliers.map((s, i) => ({ label: s.name, cells: crit.map((c, j) => ({ value: R.model.matrix[i][j], text: R.model.matrix[i][j].toFixed(0) })) }))} lo={40} hi={100} cellW={80} />
        </ChartCard>
        <ChartCard id="c1-pairwise-comparison" title={`Interactive comparison: ${R.model.suppliers[ia]?.name ?? '?'} minus ${R.model.suppliers[ib]?.name ?? '?'}`} subtitle="Weighted difference by criterion (points of total score)" config={R.label} height={280}>
          <div className="flex gap-2 mb-2" data-export-ignore="true">
            <Select className="w-40" value={a} onChange={(v) => setCmp([v, b])} options={R.model.suppliers.map((s) => ({ value: s.id, label: s.name }))} ariaLabel="Vendor A" />
            <span className="text-sm self-center">vs</span>
            <Select className="w-40" value={b} onChange={(v) => setCmp([a, v])} options={R.model.suppliers.map((s) => ({ value: s.id, label: s.name }))} ariaLabel="Vendor B" />
          </div>
          <ResponsiveContainer height={230}><BarChart data={diff} layout="vertical" margin={{ left: 10, right: 30 }}>
            <CartesianGrid stroke="#e2e8f0" horizontal={false} /><XAxis type="number" {...AXIS} /><YAxis type="category" dataKey="name" width={80} {...AXIS} /><Tooltip {...TOOLTIP} formatter={(v) => v.toFixed(2)} /><ReferenceLine x={0} stroke="#64748b" />
            <Bar dataKey="wdiff" name="Weighted difference" barSize={18} radius={[0, 4, 4, 0]} {...NOANIM}>{diff.map((d) => <Cell key={d.name} fill={d.wdiff >= 0 ? colorOf(a) : colorOf(b)} />)}<LabelList dataKey="wdiff" position="right" formatter={(v) => v.toFixed(1)} fontSize={11} /></Bar>
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <Insights items={R.insights.scorecard} filename="case1-scorecard-insights.txt" extra={L && <span><b>Why {L.name} is preferred:</b> highest weighted score driven by the two most heavily weighted criteria. <b>Weaknesses:</b> see the lowest-rated criterion above; Terms (50) is Roberts' weakest area in the case data, and its capacity is unverified.</span>} />
      <Methodology what="Weighted Sum Model (WSM): each vendor's score is the weighted average of its criterion ratings." why="Matches the case's multi-factor analysis and is transparent for board presentation." inputs="Ratings 0–100 per criterion, weights (sum 100%), qualification threshold."
        formulas={['S(i) = Σ_j Weight(j) × Rating(i, j)', 'Weights: Delivery 3, Quality 3, Terms 1, Support 1, Price 2 → 30/30/10/10/20%', 'Slider rebalancing: New w_j = w_j × (100 − W1 − locked)/(100 − W0 − locked)', 'Custom raw criterion: 100 × (x − min)/(max − min), inverted if lower is better', 'Optional unit-cost score: 100 × min(cost)/cost']}
        assumptions={['Exhibit 1 ratings are on a common 0–100 scale — not re-normalised', 'Actual unit cost is analysed separately (Cost tab) to avoid double counting with the Price rating', 'Ties share the same rank']}
        limitations={['Additive model allows compensation between criteria (weak delivery offset by low price)', 'Ratings are subjective and unverified', 'Threshold of 70 is a managerial choice']} task="Task 2 — scorecard with measurement scales, normalisation rules and weights totalling 100%." />
    </div>
  );
}

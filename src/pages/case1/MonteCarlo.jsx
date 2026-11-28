import { useState, useEffect } from 'react';
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine, Cell, LabelList } from 'recharts';
import { Play, Dice5, Trophy, ShieldCheck, Ban, Loader2 } from 'lucide-react';
import { useApp } from '../../state/AppState.jsx';
import { MC_MAX_RUNS } from '../../models/monteCarlo.js';
import { Card, Kpi, KpiRow, PageHeader, NumField, Toggle, Insights, Methodology, Field, Select, Callout } from '../../components/ui.jsx';
import { ChartCard } from '../../components/ChartCard.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Heatmap } from '../../components/Heatmap.jsx';
import { NOANIM, GRID, AXIS, TOOLTIP, LEGEND, colorOf } from '../../components/charts.jsx';
import { fmtPct } from '../../utils/format.js';

function BoxPlot({ data, threshold }) {
  const W = 640; const rowH = 46; const L = 110; const Rr = 30; const H = data.length * rowH + 40;
  const lo = Math.floor(Math.min(...data.map((d) => d.min), threshold) / 5) * 5;
  const hi = Math.ceil(Math.max(...data.map((d) => d.max), threshold) / 5) * 5;
  const x = (v) => L + ((v - lo) / Math.max(1, hi - lo)) * (W - L - Rr);
  const ticks = [];
  for (let t = lo; t <= hi; t += 5) ticks.push(t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Score distribution box plot">
      {ticks.map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={10} y2={H - 26} stroke="#e2e8f0" /><text x={x(t)} y={H - 10} fontSize="11" textAnchor="middle" fill="#475569">{t}</text></g>)}
      <line x1={x(threshold)} x2={x(threshold)} y1={6} y2={H - 26} stroke="#dc2626" strokeDasharray="5 4" /><text x={x(threshold) + 4} y={14} fontSize="10" fill="#dc2626">Threshold {threshold}</text>
      {data.map((d, i) => {
        const y = 22 + i * rowH; const c = colorOf(d.id, i);
        return (
          <g key={d.id}>
            <title>{`${d.name}: P5 ${d.p5.toFixed(2)}, P25 ${d.p25.toFixed(2)}, median ${d.p50.toFixed(2)}, P75 ${d.p75.toFixed(2)}, P95 ${d.p95.toFixed(2)}`}</title>
            <text x={L - 10} y={y + 15} fontSize="12" textAnchor="end" fill="#334155">{d.name}</text>
            <line x1={x(d.p5)} x2={x(d.p95)} y1={y + 11} y2={y + 11} stroke={c} strokeWidth={2} />
            <line x1={x(d.p5)} x2={x(d.p5)} y1={y + 4} y2={y + 18} stroke={c} strokeWidth={2} /><line x1={x(d.p95)} x2={x(d.p95)} y1={y + 4} y2={y + 18} stroke={c} strokeWidth={2} />
            <rect x={x(d.p25)} y={y} width={Math.max(2, x(d.p75) - x(d.p25))} height={22} rx={4} fill={c} fillOpacity={0.25} stroke={c} strokeWidth={2} />
            <line x1={x(d.p50)} x2={x(d.p50)} y1={y} y2={y + 22} stroke="#0f172a" strokeWidth={2} />
          </g>
        );
      })}
      <text x={W - 4} y={H - 10} fontSize="10" textAnchor="end" fill="#64748b">Box = P25–P75, line = median, whiskers = P5–P95</text>
    </svg>
  );
}

export default function MonteCarlo() {
  const { case1, update1, mc, results1 } = useApp();
  const R = results1.R;
  const [draft, setDraft] = useState(case1.monteCarlo);
  const [running, setRunning] = useState(false);
  useEffect(() => { setDraft(case1.monteCarlo); }, [case1.monteCarlo]);
  useEffect(() => { setRunning(false); }, [mc]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(case1.monteCarlo);
  const run = () => { setRunning(true); setTimeout(() => update1((s) => ({ ...s, monteCarlo: { ...draft, n: Math.min(MC_MAX_RUNS, draft.n) } })), 30); if (!dirty) setTimeout(() => setRunning(false), 200); };
  if (!mc) return null;
  const ps = mc.perSupplier;
  const freq = ps.map((p, i) => ({ name: p.name, id: p.id, i, 'Rank 1 overall': p.firstFreq * 100, 'Top qualified': p.firstQualifiedFreq * 100, Qualified: p.qualifiedFreq * 100 }));

  return (
    <div className="space-y-4">
      <PageHeader title="Monte Carlo Simulation – robustness to preference uncertainty" objective="Sample thousands of plausible weight sets around the case weights (and optionally noisy ratings) to see how often each vendor wins. This tests decision robustness — it is not a forecast of supplier performance." task="4 – Robustness of rank reversals beyond one-at-a-time sensitivity." />
      <KpiRow>
        <Kpi label="Most frequent top qualified" value={mc.winner} sub={`${fmtPct(mc.winnerFreq, 1)} of runs`} icon={Trophy} tone="good" />
        <Kpi label="Recommendation stability" value={mc.stability} sub="≥80% High · ≥60% Moderate" icon={ShieldCheck} tone={mc.stability === 'High' ? 'good' : mc.stability === 'Moderate' ? 'warn' : 'bad'} />
        <Kpi label="Runs with no qualified vendor" value={mc.noQualified.toLocaleString()} sub={fmtPct(mc.noQualifiedFreq, 2)} icon={Ban} />
        <Kpi label="Simulations" value={mc.n.toLocaleString()} sub={`Seed ${mc.seed} · κ ${mc.kappa}`} icon={Dice5} badge="assumption" />
        <Kpi label="Rating noise (σ)" value={mc.ratingSd} sub="points, bounded 0–100" badge="assumption" />
      </KpiRow>
      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="Simulation settings" badge="assumption" subtitle="Frequencies depend entirely on these uncertainty assumptions.">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Number of simulations"><Select value={String(draft.n)} onChange={(v) => setDraft({ ...draft, n: Number(v) })} options={['1000', '5000', '10000', '20000']} /></Field>
            <Field label="Random seed"><NumField width="w-full" min={0} max={1e9} step={1} value={draft.seed} onChange={(v) => setDraft({ ...draft, seed: Math.round(v) })} /></Field>
            <Field label="Concentration κ" hint="Higher = weights stay closer to case weights"><NumField width="w-full" min={1} max={2000} value={draft.kappa} onChange={(v) => setDraft({ ...draft, kappa: v })} /></Field>
            <Field label="Rating noise σ (points)" hint="0 = ratings fixed"><NumField width="w-full" min={0} max={30} value={draft.ratingSd} onChange={(v) => setDraft({ ...draft, ratingSd: v })} /></Field>
          </div>
          <div className="mt-3 space-y-2">
            <Toggle checked={draft.capacityEnabled} onChange={(v) => setDraft({ ...draft, capacityEnabled: v })} label="Hypothetical Roberts capacity scenario" />
            {draft.capacityEnabled && <div className="grid grid-cols-2 gap-2"><Field label="Capacity min (% of demand)"><NumField width="w-full" min={0} max={300} value={draft.robertsCapMin} onChange={(v) => setDraft({ ...draft, robertsCapMin: v })} /></Field><Field label="Capacity max (% of demand)"><NumField width="w-full" min={0} max={300} value={draft.robertsCapMax} onChange={(v) => setDraft({ ...draft, robertsCapMax: Math.max(v, draft.robertsCapMin) })} /></Field></div>}
          </div>
          <button type="button" className="btn-primary mt-3" onClick={run} disabled={running}>{running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}{running ? 'Running…' : dirty ? 'Run simulation' : 'Re-run (same seed = same result)'}</button>
          <p className="text-xs muted mt-2">Implied weight standard deviations: {R.model.criteria.map((c, j) => `${c.name} ±${(mc.weightSd[j] * 100).toFixed(1)}`).join(', ')} pts.</p>
          {mc.capacity && <Callout tone="warn" title="Capacity scenario (hypothetical)">Roberts below 100% of demand in {fmtPct(mc.capacity.shortFreq, 1)} of runs; multi-sourcing needed while Roberts is the top qualified vendor in {fmtPct(mc.capacity.multiSourceFreq, 1)}.</Callout>}
        </Card>
        <ChartCard className="xl:col-span-2" id="c1-mc-rank1" title="How often each vendor wins" subtitle="Rank 1 overall, top qualified, and qualification frequency" config={`${R.label} · n=${mc.n}, seed ${mc.seed}, κ=${mc.kappa}, σ=${mc.ratingSd}`} height={300}>
          <ResponsiveContainer><BarChart data={freq} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="name" {...AXIS} /><YAxis {...AXIS} unit="%" domain={[0, 100]} /><Tooltip {...TOOLTIP} formatter={(v) => `${v.toFixed(1)}%`} /><Legend {...LEGEND} iconType="square" verticalAlign="top" />
            <Bar dataKey="Rank 1 overall" fill="#94a3b8" radius={[3, 3, 0, 0]} {...NOANIM} />
            <Bar dataKey="Top qualified" fill="#257de0" radius={[3, 3, 0, 0]} {...NOANIM}><LabelList dataKey="Top qualified" position="top" formatter={(v) => `${v.toFixed(1)}%`} fontSize={10} /></Bar>
            <Bar dataKey="Qualified" fill="#00b894" radius={[3, 3, 0, 0]} {...NOANIM} />
          </BarChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-mc-histogram" title="Score distribution histogram" subtitle="Share of simulations per score bin" config={`n=${mc.n}, seed ${mc.seed}`} height={300}>
          <ResponsiveContainer><AreaChart data={mc.histogram.map((h) => ({ ...h, ...Object.fromEntries(ps.map((p) => [p.id, h[p.id] * 100])) }))} margin={{ top: 10, right: 10, left: 0, bottom: 14 }}>
            <CartesianGrid {...GRID} /><XAxis dataKey="bin" type="number" domain={['dataMin', 'dataMax']} tickFormatter={(v) => v.toFixed(0)} {...AXIS} label={{ value: 'Weighted score', position: 'insideBottom', offset: -8, fontSize: 11 }} /><YAxis {...AXIS} unit="%" /><Tooltip {...TOOLTIP} labelFormatter={(v) => `Score ≈ ${Number(v).toFixed(1)}`} formatter={(v) => `${v.toFixed(2)}%`} /><Legend {...LEGEND} verticalAlign="top" />
            <ReferenceLine x={R.model.threshold} stroke="#dc2626" strokeDasharray="5 4" />
            {ps.map((p, i) => <Area key={p.id} type="step" dataKey={p.id} name={p.name} stroke={colorOf(p.id, i)} fill={colorOf(p.id, i)} fillOpacity={0.12} strokeWidth={2} {...NOANIM} />)}
          </AreaChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard id="c1-mc-boxplot" title="Score percentile ranges (box plot)" config={`n=${mc.n}, seed ${mc.seed}`} height="auto"><BoxPlot data={ps} threshold={R.model.threshold} /></ChartCard>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard id="c1-mc-rank-heatmap" title="Rank frequency heatmap" subtitle="Share of runs each vendor finishes in each position" config={`n=${mc.n}`} height="auto">
          <Heatmap cols={ps.map((_, i) => `Rank ${i + 1}`)} rows={ps.map((p) => ({ label: p.name, cells: p.rankFreq.map((f) => ({ value: f, text: `${(f * 100).toFixed(1)}%` })) }))} lo={0} hi={1} cellW={100} />
        </ChartCard>
        <Card title="Score statistics" badge="calc">
          <DataTable filename="monte-carlo-summary" columns={[
            { key: 'name', label: 'Vendor' },
            { key: 'firstQualifiedFreq', label: 'Top qualified', num: true, render: (r) => fmtPct(r.firstQualifiedFreq, 1), value: (r) => r.firstQualifiedFreq },
            { key: 'qualifiedFreq', label: 'Qualified', num: true, render: (r) => fmtPct(r.qualifiedFreq, 1), value: (r) => r.qualifiedFreq },
            { key: 'mean', label: 'Mean', num: true, render: (r) => r.mean.toFixed(2), value: (r) => r.mean },
            { key: 'sd', label: 'SD', num: true, render: (r) => r.sd.toFixed(2), value: (r) => r.sd },
            { key: 'p5', label: 'P5', num: true, render: (r) => r.p5.toFixed(2), value: (r) => r.p5 },
            { key: 'p50', label: 'Median', num: true, render: (r) => r.p50.toFixed(2), value: (r) => r.p50 },
            { key: 'p95', label: 'P95', num: true, render: (r) => r.p95.toFixed(2), value: (r) => r.p95 },
          ]} rows={ps} />
        </Card>
      </div>
      <Insights items={[
        `${mc.winner} is the top qualified vendor in ${fmtPct(mc.winnerFreq, 1)} of ${mc.n.toLocaleString()} simulated preference sets (κ = ${mc.kappa}${mc.ratingSd ? `, rating noise σ = ${mc.ratingSd}` : ''}); stability is ${mc.stability}.`,
        ...ps.filter((p) => p.name !== mc.winner && p.firstQualifiedFreq > 0.05).map((p) => `${p.name} wins in ${fmtPct(p.firstQualifiedFreq, 1)} of runs — a credible alternative, consistent with its small score gap.`),
        ...ps.filter((p) => p.qualifiedFreq < 0.5).map((p) => `${p.name} qualifies in only ${fmtPct(p.qualifiedFreq, 1)} of runs.`),
        'Lower κ (more preference disagreement) or rating noise widens the distributions; results reflect assumptions, not observed supplier behaviour.',
      ]} filename="case1-montecarlo-insights.txt" />
      <Methodology what="Draws random weight vectors from a Dirichlet distribution centred on the active weights, optionally perturbs ratings, and recomputes rankings." why="One-way sensitivity changes one weight at a time; Monte Carlo varies all simultaneously."
        formulas={['w ~ Dirichlet(κ·w0): E[w_j] = w0_j, Var = w0_j(1 − w0_j)/(κ + 1)', 'r̃_ij = clamp(r_ij + σ·Z, 0, 100), Z ~ N(0,1)', 'Seeded Mulberry32 PRNG → reproducible results']}
        assumptions={['Weights non-negative and sum to 100% in every run', 'Zero-weight criteria stay at zero', 'Capacity scenario (optional) is hypothetical']} limitations={['Not a forecast of supplier performance', 'Results depend on κ and σ']} />
    </div>
  );
}

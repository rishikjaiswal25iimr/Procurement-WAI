import { ClipboardCheck } from 'lucide-react';
import { Collapsible, BadgeLegend, Select } from './ui.jsx';
import { useApp } from '../state/AppState.jsx';
import { CASE1_SCENARIOS } from '../data/jilltronics/assumptions.js';

export function CaseLayout({ caseId, tabs, tab, onTab, children }) {
  const { case1, update1, results1, results2 } = useApp();
  const isC1 = caseId === 'case1';
  const cfgOptions = [
    { value: 'active', label: 'Active (user-modified) inputs' },
    { value: 'original', label: 'Original case data' },
    ...CASE1_SCENARIOS.filter((s) => s.id !== 'original').map((s) => ({ value: `scenario:${s.id}`, label: `Scenario: ${s.name}` })),
    ...(case1.savedScenarios || []).map((s) => ({ value: `scenario:${s.id}`, label: `Saved: ${s.name}` })),
  ];
  return (
    <div className="flex-1 min-w-0">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="px-4 sm:px-6 pt-4 pl-16 lg:pl-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-teal-700">{isC1 ? 'CASE 1 · IVEY W16142' : 'CASE 2 · IVEY W24873'}</p>
              <h1 className="text-lg sm:text-xl font-semibold">{isC1 ? 'Jilltronics Security Systems – Vendor Selection' : 'ICRC – Ethical Procurement Policy'}</h1>
            </div>
            {isC1 && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-xs muted">Analysis uses:</span>
                <Select ariaLabel="Input configuration" className="w-64" value={case1.configuration} onChange={(v) => update1((s) => ({ ...s, configuration: v }))} options={cfgOptions} />
              </div>
            )}
          </div>
          <nav className="flex gap-1 overflow-x-auto mt-3 -mb-px" role="tablist">
            {tabs.map((t, i) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => onTab(t.id)}
                className={`whitespace-nowrap px-3 py-2 text-sm border-b-2 transition-colors ${tab === t.id ? 'border-teal-600 text-teal-800 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
                <span className="text-slate-400 mr-1">{i + 1}.</span>{t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="px-4 sm:px-6 py-5 space-y-4 max-w-[1500px]">
        {isC1 && case1.configuration !== 'active' && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm px-3 py-2">Viewing results for <b>{cfgOptions.find((o) => o.value === case1.configuration)?.label}</b>. Edits to inputs are saved to the active configuration and will show when you switch back to "Active".</div>
        )}
        {(isC1 ? !results1.ok : !results2.ok) ? (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-900 p-4 text-sm">A calculation error occurred: {(isC1 ? results1 : results2).error}. Use "Reset current case" in the sidebar to restore valid inputs.</div>
        ) : children}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2"><BadgeLegend /></div>
        <Coverage caseId={caseId} onTab={onTab} />
      </main>
    </div>
  );
}

function Coverage({ caseId, onTab }) {
  const { results1, results2 } = useApp();
  const rows = caseId === 'case1' && results1.ok
    ? (() => {
      const R = results1.R;
      const nThr = Object.values(R.sensitivity).reduce((a, s) => a + s.pairwise.length + s.thresholdCrossings.length, 0);
      return [
        ['1. Extract alternatives, criteria & evidence; separate data from judgments', 'overview', `4 vendors, ${R.model.criteria.length} criteria, evidence table with data/judgment/rule classification and missing-information list`],
        ['2. Weighted scorecard, scales, normalisation, weights = 100%', 'scorecard', `WSM with contributions; weight total ${(R.scored.weightSum * 100).toFixed(1)}%; normalisation for custom criteria; optional unit-cost model`],
        ['3. GenAI: alternative criteria/weights, missing risks, improved logic', 'refinement', `${R.scenarios.results.length} weighting scenarios, Carter 10C gap analysis, capacity stress test, documented AI refinement record`],
        ['4. Sensitivity on top-3 criteria; rank reversals & thresholds', 'sensitivity', `Exact crossovers for all criteria (${nThr} thresholds found), two-way decision map, Monte Carlo robustness`],
        ['5. Recommend one vendor; cost/quality/delivery/service/multi-sourcing trade-offs', 'recommendations', `Primary: ${R.recommendation.primary ?? '—'}; strategy, TCO/break-even, LP optimisation and trade-off matrix`],
      ];
    })()
    : caseId === 'case2' && results2.ok ? [
      ['1. Existing challenges, ethical issues, stakeholder concerns', 'overview', '13 evidence-referenced challenges, 11-stakeholder impact matrix, case KPIs & exhibits'],
      ['2. GenAI-refined screening & risk matrix (human rights, labour, corruption, environment, COI, compliance)', 'screening', `Two-stage screening (10 prohibitions + 6 weighted dimensions) and ${results2.R.risks.assessed.length}-risk 5×5 register`],
      ['3. 5–7 KPIs with definitions/formulas', 'kpi', '7 KPIs with numerator/denominator, targets, owners, frequency, N/A handling'],
      ['4. Implementation roadmap: governance, communication, due diligence, training, audits, escalation, review', 'implementation', `${results2.R.roadmap.rows.length}-activity 12-month Gantt, RACI, corrective-action tracker, escalation & review`],
    ] : [];
  return (
    <Collapsible title="Assignment task coverage tracker" icon={ClipboardCheck} tone="teal">
      <table className="tbl">
        <thead><tr><th>Professor task</th><th>Where</th><th>Substantive analysis delivered (live)</th></tr></thead>
        <tbody>{rows.map(([t, tab, e]) => <tr key={t}><td className="font-medium">{t}</td><td><button type="button" className="text-teal-700 underline text-xs" onClick={() => onTab(tab)}>Open tab</button></td><td className="text-slate-600">{e}</td></tr>)}</tbody>
      </table>
    </Collapsible>
  );
}

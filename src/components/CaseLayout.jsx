import { useState } from 'react';
import { Tags, Download, RotateCcw } from 'lucide-react';
import { BadgeLegend, Select } from './ui.jsx';
import { useApp } from '../state/AppState.jsx';
import { CASE1_SCENARIOS } from '../data/jilltronics/assumptions.js';

export function CaseLayout({ caseId, tabs, tab, onTab, onExport, children }) {
  const { case1, update1, results1, results2, resetCase1, resetCase2, setToast } = useApp();
  const [legend, setLegend] = useState(false);
  const isC1 = caseId === 'case1';
  const cfgOptions = [
    { value: 'active', label: 'Active inputs' },
    { value: 'original', label: 'Original case data' },
    ...CASE1_SCENARIOS.filter((s) => s.id !== 'original').map((s) => ({ value: `scenario:${s.id}`, label: `Scenario: ${s.name}` })),
    ...(case1.savedScenarios || []).map((s) => ({ value: `scenario:${s.id}`, label: `Saved: ${s.name}` })),
  ];
  const reset = () => {
    if (window.confirm(`Reset all ${isC1 ? 'Jilltronics' : 'ICRC'} inputs to defaults? The other case is not affected.`)) {
      (isC1 ? resetCase1 : resetCase2)();
      setToast({ kind: 'ok', text: 'Inputs reset to defaults.' });
    }
  };
  return (
    <div className="flex-1 min-w-0">
      <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="px-4 sm:px-6 pt-3 pl-16 lg:pl-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wider text-teal-700 uppercase">{isC1 ? 'Vendor selection' : 'Ethical procurement'}</p>
              <h1 className="text-lg font-semibold truncate">{isC1 ? 'Jilltronics Security Systems' : 'International Committee of the Red Cross'}</h1>
            </div>
            <div className="flex items-center gap-1.5 text-sm">
              {isC1 && <Select ariaLabel="Input configuration" className="w-56" value={case1.configuration} onChange={(v) => update1((s) => ({ ...s, configuration: v }))} options={cfgOptions} />}
              <div className="relative">
                <button type="button" className="btn-ghost btn-xs" onClick={() => setLegend(!legend)} title="Data labels" aria-expanded={legend}><Tags size={14} /><span className="hidden sm:inline">Labels</span></button>
                {legend && <div className="absolute right-0 mt-1 w-[360px] card p-3 z-40 shadow-lg" onMouseLeave={() => setLegend(false)}><p className="text-xs font-semibold mb-2">Data labels</p><div className="space-y-1.5 [&>div]:flex-col [&>div]:items-start"><BadgeLegend /></div></div>}
              </div>
              <button type="button" className="btn-ghost btn-xs" onClick={reset} title="Reset this case to defaults"><RotateCcw size={14} /><span className="hidden sm:inline">Reset</span></button>
              <button type="button" className="btn-secondary btn-xs" onClick={() => onExport(caseId)} title="Download all results for this case (ZIP)"><Download size={14} /><span className="hidden sm:inline">Export</span></button>
            </div>
          </div>
          <nav className="flex gap-0.5 overflow-x-auto mt-2 -mb-px scrollbar-thin" role="tablist">
            {tabs.map((t, i) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => onTab(t.id)}
                className={`whitespace-nowrap px-3 py-2 text-sm border-b-2 transition-colors ${tab === t.id ? 'border-teal-600 text-teal-800 font-semibold bg-teal-50/60' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}>
                <span className={`mr-1.5 text-xs ${tab === t.id ? 'text-teal-600' : 'text-slate-400'}`}>{i + 1}</span>{t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="px-4 sm:px-6 py-5 space-y-5 max-w-[1500px]">
        {isC1 && case1.configuration !== 'active' && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm px-3 py-1.5">
            Showing <b>{cfgOptions.find((o) => o.value === case1.configuration)?.label}</b>.
            <button type="button" className="underline text-xs" onClick={() => update1((s) => ({ ...s, configuration: 'active' }))}>Return to active inputs</button>
          </div>
        )}
        {(isC1 ? !results1.ok : !results2.ok) ? (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-900 p-4 text-sm">Calculation error: {(isC1 ? results1 : results2).error}. Use Reset to restore valid inputs.</div>
        ) : children}
      </main>
    </div>
  );
}

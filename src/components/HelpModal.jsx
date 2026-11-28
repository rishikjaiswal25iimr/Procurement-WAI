import { X } from 'lucide-react';
import { BadgeLegend } from './ui.jsx';

export function HelpModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4" onClick={onClose}>
      <div className="card max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 text-sm space-y-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Help">
        <div className="flex justify-between items-start"><h2 className="text-lg font-semibold">Help</h2><button type="button" className="btn-ghost" onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        <section>
          <h3 className="font-semibold mb-1">Using ProcureIQ</h3>
          <ul className="list-disc ml-5 space-y-1 text-slate-700">
            <li>Choose a case in the sidebar and work through the tabs. Each case keeps its own inputs.</li>
            <li>Edit any input — rankings, thresholds, charts and recommendations update immediately. Changed values are highlighted in teal.</li>
            <li>Jilltronics: the selector at the top switches between active inputs, the original case and saved scenarios.</li>
            <li>Download charts (PNG/SVG) and tables (CSV/JSON) from their icons, or everything as a ZIP with <i>Export</i>.</li>
            <li>Inputs are saved automatically. <i>Save inputs</i> creates a file you can load later.</li>
          </ul>
        </section>
        <section>
          <h3 className="font-semibold mb-1.5">Data labels</h3>
          <div className="[&>div]:flex-col [&>div]:items-start [&>div]:gap-1.5"><BadgeLegend /></div>
        </section>
        <section>
          <h3 className="font-semibold mb-1">Key limitations</h3>
          <ul className="list-disc ml-5 space-y-0.5 text-slate-700">
            <li>Jilltronics supplier ratings are expert judgments; weights reflect stated managerial preferences.</li>
            <li>Capacities, demand and non-price costs are hypothetical.</li>
            <li>The ICRC framework, thresholds, risk ratings, KPI targets and supplier profiles are proposals or illustrations, not ICRC policy or performance; Exhibit 3 rules are historical.</li>
          </ul>
        </section>
        <p className="text-xs muted">Full methodology, formulas and source references are included in every tab's <i>Methodology</i> panel and in the exported files.</p>
      </div>
    </div>
  );
}

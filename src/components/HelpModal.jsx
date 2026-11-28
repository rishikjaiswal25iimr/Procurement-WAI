import { X } from 'lucide-react';
import { BadgeLegend } from './ui.jsx';

export function HelpModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4" onClick={onClose}>
      <div className="card max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 text-sm space-y-3" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Methodology and help">
        <div className="flex justify-between items-start"><h2 className="text-lg font-semibold">ProcureIQ – Methodology &amp; help</h2><button type="button" className="btn-ghost" onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        <p>ProcureIQ is an interactive decision-support application for two Ivey cases used in the Procurement Management and Global Sourcing (PMGS) course. Every number on screen is recalculated in your browser from the inputs; nothing is sent to a server.</p>
        <h3 className="font-semibold">How to use</h3>
        <ol className="list-decimal ml-5 space-y-1">
          <li>Choose a case in the sidebar; each case keeps its own inputs (switching never resets the other case).</li>
          <li>Work through the tabs left to right. Edit any input; charts, rankings, thresholds and recommendations update immediately.</li>
          <li>For Case 1, the selector at the top right switches between active inputs, the original case and saved scenarios.</li>
          <li>Export individual charts (PNG/SVG) and tables (CSV/JSON), or a full ZIP from <i>Export results</i>. The ZIP includes PNG images of every chart.</li>
          <li>Inputs persist in your browser (localStorage). Use <i>Save application state</i> to keep a JSON copy; the same file can be used with <code>npm run export:scenario</code>.</li>
        </ol>
        <h3 className="font-semibold">Data integrity labels</h3>
        <BadgeLegend />
        <p className="text-slate-600">Case data is copied from the case documents with page or exhibit references. Proposed assumptions and illustrative data are hypothetical and must not be read as company facts. Inputs that differ from defaults are highlighted in teal.</p>
        <h3 className="font-semibold">Responsible use of AI</h3>
        <p>Generative AI (Claude) was used to understand the case problems, identify limitations of the case decision model, develop alternative criteria and hypothetical scenarios, refine the ethical screening logic, generate the application code and help draft interpretations. The application itself contains <b>no live AI</b>: every recommendation is produced by transparent, deterministic rules over the calculated results. No prompt logs or human reviews are claimed here. Human verification of all assumptions is still required.</p>
        <h3 className="font-semibold">Key limitations</h3>
        <ul className="list-disc ml-5 space-y-0.5">
          <li>Jilltronics supplier ratings are subjective judgments; weights reflect stated managerial preferences.</li>
          <li>Capacities, demand and all non-price costs in Case 1 are hypothetical.</li>
          <li>The REPF framework, thresholds, risk ratings, KPI targets and supplier profiles in Case 2 are proposals or illustrations, not ICRC policy or performance.</li>
          <li>The Exhibit 3 rules describe the historical case situation, not current ICRC procedure.</li>
          <li>Synthetic KPI monitoring data is illustrative only.</li>
        </ul>
      </div>
    </div>
  );
}

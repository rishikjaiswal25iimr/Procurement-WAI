import { useRef, useState } from 'react';
import { ShieldCheck, Boxes, Download, RotateCcw, HelpCircle, Save, Upload, Menu, X, PackageOpen } from 'lucide-react';
import { useApp } from '../state/AppState.jsx';
import { downloadJSON, stamp } from '../exports/download.js';

export function Sidebar({ route, onCase, onExport, onHelp }) {
  const { resetCase1, resetCase2, resetAll, exportState, importState, setToast } = useApp();
  const fileRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const caseBtn = (id, label, sub, Icon) => (
    <button type="button" onClick={() => { onCase(id); setOpen(false); }}
      className={`w-full text-left rounded-lg px-3 py-2.5 flex gap-2.5 items-start transition-colors ${route.caseId === id ? 'bg-teal-600/15 text-white ring-1 ring-teal-500/40' : 'text-slate-300 hover:bg-white/5'}`}>
      <Icon size={18} className={route.caseId === id ? 'text-teal-400 mt-0.5' : 'text-slate-400 mt-0.5'} />
      <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-slate-400">{sub}</span></span>
    </button>
  );
  const util = 'w-full flex items-center gap-2 rounded-md px-3 py-1.5 text-sm text-slate-300 hover:bg-white/5';
  return (
    <>
      <button type="button" className="lg:hidden fixed top-3 left-3 z-40 btn bg-navy-900 text-white" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={18} /></button>
      {open && <div className="lg:hidden fixed inset-0 bg-black/40 z-40" onClick={() => setOpen(false)} />}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 shrink-0 bg-navy-900 flex flex-col transition-transform ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-5 pt-5 pb-4 border-b border-white/10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2"><div className="h-8 w-8 rounded-lg bg-teal-500/20 grid place-items-center"><Boxes size={18} className="text-teal-400" /></div><span className="text-white font-bold tracking-wide text-lg">PROCUREIQ</span></div>
            <p className="text-xs text-slate-400 mt-1.5">Procurement Decision Intelligence</p>
            <p className="text-[11px] text-teal-300/80 mt-1">Evaluate Suppliers. Optimize Decisions. Procure Responsibly.</p>
          </div>
          <button type="button" className="lg:hidden text-slate-400" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="px-3 py-4 space-y-1.5 flex-1 overflow-y-auto">
          <p className="px-2 text-[10.5px] font-semibold tracking-widest text-slate-500 mb-1">CASE STUDIES</p>
          {caseBtn('case1', 'Case 1: Jilltronics', 'Vendor Selection', Boxes)}
          {caseBtn('case2', 'Case 2: ICRC', 'Ethical Procurement', ShieldCheck)}
        </nav>
        <div className="px-3 pb-4 pt-3 border-t border-white/10 space-y-0.5">
          <div className="relative">
            <button type="button" className={util} onClick={() => setExportOpen(!exportOpen)}><Download size={15} />Export results</button>
            {exportOpen && (
              <div className="ml-6 mb-1 space-y-0.5">
                {[['case1', 'All Case 1 results (ZIP)'], ['case2', 'All Case 2 results (ZIP)'], ['all', 'Entire project (ZIP)']].map(([s, l]) => (
                  <button key={s} type="button" className={`${util} text-xs`} onClick={() => { setExportOpen(false); setOpen(false); onExport(s); }}><PackageOpen size={13} />{l}</button>
                ))}
                <button type="button" className={`${util} text-xs`} onClick={() => downloadJSON(`application-state_${stamp()}.json`, exportState())}><Save size={13} />Save application state (JSON)</button>
                <button type="button" className={`${util} text-xs`} onClick={() => fileRef.current?.click()}><Upload size={13} />Import application state</button>
              </div>
            )}
          </div>
          <button type="button" className={util} onClick={() => { if (window.confirm(`Reset all ${route.caseId === 'case1' ? 'Case 1 (Jilltronics)' : 'Case 2 (ICRC)'} inputs to case defaults? The other case is not affected.`)) { (route.caseId === 'case1' ? resetCase1 : resetCase2)(); setToast({ kind: 'ok', text: 'Current case reset to defaults.' }); } }}><RotateCcw size={15} />Reset current case</button>
          <button type="button" className={util} onClick={() => { if (window.confirm('Reset the ENTIRE application (both cases, all saved assessments)? This cannot be undone.')) { resetAll(); setToast({ kind: 'ok', text: 'Application reset.' }); } }}><RotateCcw size={15} className="text-red-400" />Reset entire application</button>
          <button type="button" className={util} onClick={onHelp}><HelpCircle size={15} />Methodology &amp; help</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { importState(JSON.parse(await f.text())); } catch { setToast({ kind: 'bad', text: 'Could not read that file — is it a ProcureIQ application-state JSON?' }); }
            e.target.value = '';
          }} />
          <p className="px-3 pt-2 text-[10.5px] text-slate-500 leading-snug">IIM Ranchi · PMGS WAI project. All calculations run in your browser; data saved locally.</p>
        </div>
      </aside>
    </>
  );
}

import { useCallback, useEffect, useState, Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { useApp } from './state/AppState.jsx';
import { useRoute, CASE1_TABS, CASE2_TABS } from './state/router.js';
import { Sidebar } from './components/Sidebar.jsx';
import { CaseLayout } from './components/CaseLayout.jsx';
import { HelpModal } from './components/HelpModal.jsx';
import { captureNode, dataUrlToBlob } from './components/ChartCard.jsx';
import { exportZip } from './exports/browserZip.js';
import { slug } from './utils/format.js';

import C1Overview from './pages/case1/Overview.jsx';
import C1Scorecard from './pages/case1/Scorecard.jsx';
import C1Refinement from './pages/case1/Refinement.jsx';
import C1Sensitivity from './pages/case1/Sensitivity.jsx';
import C1Cost from './pages/case1/CostStrategy.jsx';
import C1Optimization from './pages/case1/Optimization.jsx';
import C1MonteCarlo from './pages/case1/MonteCarlo.jsx';
import C1Recommendations from './pages/case1/Recommendations.jsx';
import C2Overview from './pages/case2/Overview.jsx';
import C2Framework from './pages/case2/Framework.jsx';
import C2Screening from './pages/case2/Screening.jsx';
import C2Risk from './pages/case2/Risk.jsx';
import C2Decision from './pages/case2/Decision.jsx';
import C2Kpi from './pages/case2/Kpi.jsx';
import C2Scenarios from './pages/case2/Scenarios.jsx';
import C2Implementation from './pages/case2/Implementation.jsx';
import C2Recommendations from './pages/case2/Recommendations.jsx';

const PAGES = {
  case1: { overview: C1Overview, scorecard: C1Scorecard, refinement: C1Refinement, sensitivity: C1Sensitivity, cost: C1Cost, optimization: C1Optimization, montecarlo: C1MonteCarlo, recommendations: C1Recommendations },
  case2: { overview: C2Overview, framework: C2Framework, screening: C2Screening, risk: C2Risk, decision: C2Decision, kpi: C2Kpi, scenarios: C2Scenarios, implementation: C2Implementation, recommendations: C2Recommendations },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const { case1, case2, update1, update2, mc, toast, setToast, busy, setBusy } = useApp();
  const [route, navigate] = useRoute();
  const [help, setHelp] = useState(false);
  const tabs = route.caseId === 'case1' ? CASE1_TABS : CASE2_TABS;
  const stored = route.caseId === 'case1' ? case1.tab : case2.tab;
  const tab = route.tab || (tabs.some((t) => t.id === stored) ? stored : 'overview');

  useEffect(() => { if (!route.tab) window.history.replaceState({}, '', `/${route.caseId}/${tab}`); }, [route.tab, route.caseId, tab]);

  const onTab = useCallback((t) => {
    navigate(route.caseId, t);
    (route.caseId === 'case1' ? update1 : update2)((s) => ({ ...s, tab: t }));
  }, [route.caseId, navigate, update1, update2]);
  const onCase = useCallback((c) => navigate(c, (c === 'case1' ? case1.tab : case2.tab) || 'overview'), [navigate, case1.tab, case2.tab]);

  const onExport = useCallback(async (scope) => {
    const start = { ...route, tab };
    const chartFiles = {};
    const plan = [];
    if (scope !== 'case2') CASE1_TABS.forEach((t) => plan.push(['case1', t, 'case-1-jilltronics']));
    if (scope !== 'case1') CASE2_TABS.forEach((t) => plan.push(['case2', t, 'case-2-icrc']));
    try {
      for (let i = 0; i < plan.length; i++) {
        const [c, t, folder] = plan[i];
        setBusy(`Preparing charts: ${c === 'case1' ? 'Jilltronics' : 'ICRC'} – ${t.label} (${i + 1}/${plan.length})`);
        navigate(c, t.id);
        await wait(700);
        const nodes = [...document.querySelectorAll('[data-chart-id]')];
        for (const n of nodes) {
          try {
            const url = await captureNode(n, 'png');
            chartFiles[`${folder}/${t.folder}/charts/${slug(n.dataset.chartId)}.png`] = await dataUrlToBlob(url);
          } catch (e) { console.warn('chart capture failed', n.dataset.chartId, e); }
        }
      }
      setBusy('Building ZIP…');
      const r = await exportZip({ scope, case1, case2, mc, chartFiles });
      setToast({ kind: 'ok', text: `Downloaded ${r.name} (${r.files} files).` });
    } catch (e) {
      setToast({ kind: 'bad', text: `Export failed: ${e.message}` });
    } finally {
      setBusy(null);
      navigate(start.caseId, start.tab);
    }
  }, [route, tab, navigate, case1, case2, mc, setBusy, setToast]);

  const Page = PAGES[route.caseId][tab] || PAGES[route.caseId].overview;
  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar route={route} onCase={onCase} onExport={onExport} onHelp={() => setHelp(true)} />
      <CaseLayout caseId={route.caseId} tabs={tabs} tab={tab} onTab={onTab} onExport={onExport}>
        <Suspense fallback={<div className="p-6 muted">Loading…</div>}><Page onTab={onTab} /></Suspense>
      </CaseLayout>
      {help && <HelpModal onClose={() => setHelp(false)} />}
      {busy && (
        <div className="fixed inset-0 z-[70] bg-white/70 backdrop-blur-[1px] grid place-items-center">
          <div className="card px-6 py-4 flex items-center gap-3 text-sm"><Loader2 className="animate-spin text-teal-600" size={18} />{busy}</div>
        </div>
      )}
      {toast && (
        <div role="status" className={`fixed bottom-4 right-4 z-[80] max-w-md rounded-lg px-4 py-2.5 text-sm shadow-lg ${toast.kind === 'bad' ? 'bg-red-600 text-white' : toast.kind === 'warn' ? 'bg-amber-500 text-white' : 'bg-slate-900 text-white'}`}>{toast.text}</div>
      )}
    </div>
  );
}


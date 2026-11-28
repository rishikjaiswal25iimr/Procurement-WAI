// Tiny path router (no dependency). URLs: /case1/<tab>, /case2/<tab>. Netlify redirect serves index.html for all paths.
import { useEffect, useState, useCallback } from 'react';

export const CASE1_TABS = [
  { id: 'overview', label: 'Case Overview', folder: '01-case-overview' },
  { id: 'scorecard', label: 'Vendor Scorecard', folder: '02-vendor-scorecard' },
  { id: 'refinement', label: 'Model Refinement & Scenarios', folder: '03-model-refinement' },
  { id: 'sensitivity', label: 'Sensitivity Analysis', folder: '04-sensitivity-analysis' },
  { id: 'cost', label: 'Cost & Sourcing Strategy', folder: '05-cost-sourcing-strategy' },
  { id: 'optimization', label: 'Allocation Optimization', folder: '06-allocation-optimization' },
  { id: 'montecarlo', label: 'Monte Carlo Simulation', folder: '07-monte-carlo-simulation' },
  { id: 'recommendations', label: 'Final Recommendations', folder: '08-recommendations' },
];
export const CASE2_TABS = [
  { id: 'overview', label: 'Overview & Stakeholders', folder: '01-case-overview' },
  { id: 'framework', label: 'Ethical Framework', folder: '02-ethical-framework' },
  { id: 'screening', label: 'Supplier Screening', folder: '03-supplier-screening' },
  { id: 'risk', label: 'Risk Assessment', folder: '04-risk-assessment' },
  { id: 'decision', label: 'Procurement Decision Engine', folder: '05-procurement-decision' },
  { id: 'kpi', label: 'KPI Dashboard', folder: '06-kpi-dashboard' },
  { id: 'scenarios', label: 'Scenario Testing', folder: '07-scenario-testing' },
  { id: 'implementation', label: 'Implementation & Governance', folder: '08-implementation' },
  { id: 'recommendations', label: 'Final Recommendations', folder: '09-recommendations' },
];

function parse(pathname) {
  const [, c, t] = pathname.split('/');
  const caseId = c === 'case2' ? 'case2' : 'case1';
  const tabs = caseId === 'case1' ? CASE1_TABS : CASE2_TABS;
  const tab = tabs.some((x) => x.id === t) ? t : null;
  return { caseId, tab };
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(window.location.pathname));
  useEffect(() => {
    const on = () => setRoute(parse(window.location.pathname));
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const navigate = useCallback((caseId, tab) => {
    const url = `/${caseId}/${tab}`;
    if (window.location.pathname !== url) window.history.pushState({}, '', url);
    setRoute({ caseId, tab });
    window.scrollTo?.({ top: 0 });
  }, []);
  return [route, navigate];
}

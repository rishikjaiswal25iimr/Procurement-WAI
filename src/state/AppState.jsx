import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { defaultCase1State } from '../data/jilltronics/assumptions.js';
import { defaultCase2State } from '../data/icrc/assumptions.js';
import { SCHEMA_VERSION, STORAGE_KEY, validateAppState } from './schema.js';
import { computeCase1 } from '../models/case1Engine.js';
import { computeCase2 } from '../models/case2Engine.js';
import { runMonteCarlo } from '../models/monteCarlo.js';

const Ctx = createContext(null);

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: { schemaVersion: SCHEMA_VERSION, case1: defaultCase1State(), case2: defaultCase2State() }, warnings: [] };
    return validateAppState(JSON.parse(raw));
  } catch {
    return { state: { schemaVersion: SCHEMA_VERSION, case1: defaultCase1State(), case2: defaultCase2State() }, warnings: ['Saved data was corrupted and has been reset to defaults.'] };
  }
}

export function AppStateProvider({ children }) {
  const initial = useRef(loadInitial());
  const [case1, setCase1] = useState(initial.current.state.case1);
  const [case2, setCase2] = useState(initial.current.state.case2);
  const [toast, setToast] = useState(initial.current.warnings.length ? { kind: 'warn', text: initial.current.warnings.join(' ') } : null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, case1, case2 })); } catch { /* storage unavailable */ }
    }, 250);
    return () => clearTimeout(t);
  }, [case1, case2]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const update1 = useCallback((fn) => setCase1((s) => (typeof fn === 'function' ? fn(structuredClone(s)) : { ...s, ...fn })), []);
  const update2 = useCallback((fn) => setCase2((s) => (typeof fn === 'function' ? fn(structuredClone(s)) : { ...s, ...fn })), []);

  const results1 = useMemo(() => {
    try { return { ok: true, R: computeCase1(case1) }; } catch (e) { console.error(e); return { ok: false, error: e.message }; }
  }, [case1]);
  const results2 = useMemo(() => {
    try { return { ok: true, R: computeCase2(case2) }; } catch (e) { console.error(e); return { ok: false, error: e.message }; }
  }, [case2]);

  const mcKey = results1.ok ? JSON.stringify([results1.R.model.matrix, results1.R.model.weights, results1.R.model.threshold, case1.monteCarlo]) : '';
  const mc = useMemo(() => (results1.ok ? runMonteCarlo(results1.R.model, case1.monteCarlo) : null), [mcKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetCase1 = useCallback((keepTab = true) => setCase1((s) => ({ ...defaultCase1State(), tab: keepTab ? s.tab : 'overview' })), []);
  const resetCase2 = useCallback((keepTab = true) => setCase2((s) => ({ ...defaultCase2State(), tab: keepTab ? s.tab : 'overview' })), []);
  const resetAll = useCallback(() => { setCase1(defaultCase1State()); setCase2(defaultCase2State()); }, []);

  const exportState = useCallback(() => ({ schemaVersion: SCHEMA_VERSION, app: 'ProcureIQ', exported: new Date().toISOString(), case1, case2 }), [case1, case2]);
  const importState = useCallback((obj) => {
    const { state, warnings } = validateAppState(obj);
    setCase1(state.case1);
    setCase2(state.case2);
    setToast({ kind: warnings.length ? 'warn' : 'ok', text: warnings.length ? `Imported with adjustments: ${warnings.slice(0, 3).join('; ')}` : 'Application state imported.' });
  }, []);

  const value = { case1, case2, update1, update2, results1, results2, mc, resetCase1, resetCase2, resetAll, exportState, importState, toast, setToast, busy, setBusy };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

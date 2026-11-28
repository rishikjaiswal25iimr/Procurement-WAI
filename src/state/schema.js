// Application state schema: versioning, validation and graceful recovery from corrupted saved data.
import { defaultCase1State } from '../data/jilltronics/assumptions.js';
import { defaultCase2State } from '../data/icrc/assumptions.js';

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'procureiq-state';

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

/** Merge saved values onto defaults: keeps only known keys, keeps types, arrays replaced wholesale when valid. */
function mergeKnown(def, saved, warnings, pathStr) {
  if (!isObj(saved)) return def;
  const out = Array.isArray(def) ? [...def] : { ...def };
  for (const key of Object.keys(def)) {
    if (!(key in saved)) continue;
    const d = def[key];
    const s = saved[key];
    if (Array.isArray(d)) {
      if (Array.isArray(s)) out[key] = s;
      else warnings.push(`${pathStr}.${key}: expected array — default used`);
    } else if (isObj(d)) {
      // open maps (ids as keys) are accepted as-is if objects
      out[key] = isObj(s) ? (Object.keys(d).length === 0 ? s : { ...mergeKnown(d, s, warnings, `${pathStr}.${key}`), ...Object.fromEntries(Object.entries(s).filter(([k]) => !(k in d))) }) : d;
      if (!isObj(s)) warnings.push(`${pathStr}.${key}: expected object — default used`);
    } else if (d === null || typeof s === typeof d) {
      out[key] = s;
    } else warnings.push(`${pathStr}.${key}: wrong type — default used`);
  }
  return out;
}

function checkCase1(c) {
  if (!Array.isArray(c.criteria) || !c.criteria.length || !Array.isArray(c.suppliers) || !c.suppliers.length) return false;
  return c.criteria.every((k) => typeof k.id === 'string' && typeof k.weight === 'number') && c.suppliers.every((s) => typeof s.id === 'string' && isObj(s.ratings) && typeof s.unitCost === 'number');
}
function checkCase2(c) {
  return Array.isArray(c.suppliers) && Array.isArray(c.risks) && isObj(c.decision) && isObj(c.kpi) && isObj(c.roadmap) && Array.isArray(c.roadmap.tasks);
}

export function validateAppState(raw) {
  const warnings = [];
  const d1 = defaultCase1State();
  const d2 = defaultCase2State();
  if (!isObj(raw)) return { state: { schemaVersion: SCHEMA_VERSION, case1: d1, case2: d2 }, warnings: ['Saved state unreadable — defaults restored'], recovered: true };
  if (raw.schemaVersion !== SCHEMA_VERSION) warnings.push(`Schema version ${raw.schemaVersion} differs from ${SCHEMA_VERSION}; known fields migrated`);
  let case1 = mergeKnown(d1, raw.case1, warnings, 'case1');
  let case2 = mergeKnown(d2, raw.case2, warnings, 'case2');
  if (!checkCase1(case1)) { warnings.push('Case 1 data invalid — Case 1 reset to defaults'); case1 = d1; }
  if (!checkCase2(case2)) { warnings.push('Case 2 data invalid — Case 2 reset to defaults'); case2 = d2; }
  return { state: { schemaVersion: SCHEMA_VERSION, case1, case2 }, warnings, recovered: warnings.length > 0 };
}

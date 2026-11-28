// Shared Recharts conventions: thin marks, recessive grid, no animation (reliable exports), consistent tooltip.
import { supplierColor } from '../data/jilltronics/assumptions.js';

export const NOANIM = { isAnimationActive: false };
export const GRID = { stroke: '#e2e8f0', strokeDasharray: '0', vertical: false };
export const AXIS = { stroke: '#94a3b8', tickLine: false, axisLine: { stroke: '#cbd5e1' } };
export const TOOLTIP = { contentStyle: { borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 12px rgba(15,23,42,.08)' }, labelStyle: { fontWeight: 600, color: '#0f172a' } };
export const LEGEND = { wrapperStyle: { fontSize: 12, paddingTop: 6 }, iconType: 'plainline' };
export const colorOf = (id, i) => supplierColor(id, i);
export const CAT = ['#257de0', '#f47230', '#00b894', '#6a4ce2', '#ee7fac', '#008a17', '#f2a600', '#ec4647'];
export const STATUS = { good: '#15803d', warn: '#d97706', bad: '#dc2626', neutral: '#64748b' };
export const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : v);

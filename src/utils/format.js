// Presentation formatting + CSV serialisation (pure; used in browser and Node).
export const fmt = (x, dp = 2) => (x == null || Number.isNaN(x) ? '—' : Number(x).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }));
export const fmtPct = (x, dp = 1) => (x == null || Number.isNaN(x) ? '—' : `${(x * 100).toFixed(dp)}%`);
export const fmtMoney = (x, dp = 2, cur = '$') => (x == null || Number.isNaN(x) ? '—' : `${cur}${fmt(x, dp)}`);
export const fmtChf = (x, dp = 0) => (x == null || Number.isNaN(x) ? '—' : `CHF ${fmt(x, dp)}`);

function cell(v) {
  if (v == null) return '';
  const s = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** rows: array of objects; columns: [{key, label}] or string keys. Returns CSV with BOM-free UTF-8 text. */
export function toCSV(rows, columns) {
  const cols = (columns || Object.keys(rows[0] || {})).map((c) => (typeof c === 'string' ? { key: c, label: c } : c));
  const head = cols.map((c) => cell(c.label)).join(',');
  const body = rows.map((r) => cols.map((c) => cell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','));
  return [head, ...body].join('\r\n');
}

export const slug = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

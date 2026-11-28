// Generic SVG heatmap (single-hue sequential scale by default). Cells can carry custom colours (e.g., risk levels).
const seq = ['#eef6fd', '#d4e7fa', '#a9cdf3', '#73ace8', '#3f87d8', '#1f63b4', '#164a88'];

export function seqColor(v, lo, hi) {
  if (v == null || Number.isNaN(v)) return '#f1f5f9';
  const t = hi > lo ? Math.min(1, Math.max(0, (v - lo) / (hi - lo))) : 0.5;
  return seq[Math.min(seq.length - 1, Math.floor(t * seq.length))];
}
const inkFor = (hex) => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#0f172a' : '#ffffff';
};

/**
 * rows: [{label, cells:[{value, text?, color?, title?}]}], cols: [label]
 */
export function Heatmap({ rows, cols, lo, hi, cellW = 90, cellH = 34, labelW = 140, fmt = (v) => v, onCellClick, selected }) {
  const values = rows.flatMap((r) => r.cells.map((c) => c.value)).filter((v) => typeof v === 'number');
  const min = lo ?? Math.min(...values);
  const max = hi ?? Math.max(...values);
  const W = labelW + cols.length * cellW;
  const H = 28 + rows.length * cellH;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" aria-label="Heatmap" className="font-sans">
      {cols.map((c, j) => <text key={c} x={labelW + j * cellW + cellW / 2} y={18} textAnchor="middle" fontSize="11" fill="#475569">{c}</text>)}
      {rows.map((r, i) => (
        <g key={r.label}>
          <text x={labelW - 8} y={28 + i * cellH + cellH / 2 + 4} textAnchor="end" fontSize="12" fill="#334155">{r.label}</text>
          {r.cells.map((c, j) => {
            const fill = c.color || seqColor(c.value, min, max);
            const isSel = selected && selected[0] === i && selected[1] === j;
            return (
              <g key={j} onClick={onCellClick ? () => onCellClick(i, j, c) : undefined} style={{ cursor: onCellClick ? 'pointer' : 'default' }}>
                <title>{c.title || `${r.label} – ${cols[j]}: ${c.text ?? fmt(c.value)}`}</title>
                <rect x={labelW + j * cellW + 1} y={28 + i * cellH + 1} width={cellW - 2} height={cellH - 2} rx="4" fill={fill} stroke={isSel ? '#0f172a' : 'none'} strokeWidth={isSel ? 2 : 0} />
                <text x={labelW + j * cellW + cellW / 2} y={28 + i * cellH + cellH / 2 + 4} textAnchor="middle" fontSize="12" fill={inkFor(fill)} fontWeight="500">{c.text ?? fmt(c.value)}</text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

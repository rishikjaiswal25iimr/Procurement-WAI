// Minimal dependency-free SVG chart writers used by the Node export scripts (report-ready, white background).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const W = 900;
const H = 520;
const M = { t: 60, r: 170, b: 70, l: 70 };

function frame(title, inner) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#ffffff"/><text x="${M.l}" y="32" font-size="18" font-weight="700" fill="#0f172a">${esc(title)}</text>${inner}<text x="${W - 10}" y="${H - 8}" font-size="10" text-anchor="end" fill="#94a3b8">ProcureIQ</text></svg>`;
}

export function svgBarChart({ title, data, threshold, yLabel = '' }) {
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const max = 100;
  const bw = pw / data.length;
  const y = (v) => M.t + ph - (v / max) * ph;
  let g = '';
  for (let v = 0; v <= 100; v += 20) g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/><text x="${M.l - 8}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#475569">${v}</text>`;
  data.forEach((d, i) => {
    const x = M.l + i * bw + bw * 0.2;
    g += `<rect x="${x}" y="${y(d.value)}" width="${bw * 0.6}" height="${y(0) - y(d.value)}" rx="4" fill="${d.color || '#257de0'}"/><text x="${x + bw * 0.3}" y="${y(d.value) - 6}" font-size="12" text-anchor="middle" fill="#0f172a">${d.value.toFixed(2)}</text><text x="${x + bw * 0.3}" y="${y(0) + 18}" font-size="12" text-anchor="middle" fill="#334155">${esc(d.label)}</text>`;
  });
  if (threshold != null) g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${y(threshold)}" y2="${y(threshold)}" stroke="#dc2626" stroke-dasharray="6 4" stroke-width="2"/><text x="${M.l + pw + 6}" y="${y(threshold) + 4}" font-size="12" fill="#dc2626">Threshold ${threshold}</text>`;
  g += `<text transform="translate(20 ${M.t + ph / 2}) rotate(-90)" font-size="12" text-anchor="middle" fill="#334155">${esc(yLabel)}</text>`;
  return frame(title, g);
}

export function svgLineChart({ title, series, xLabel, yLabel, threshold, markers = [] }) {
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const ys = series.flatMap((s) => s.points.map((p) => p[1]));
  const lo = Math.floor(Math.min(...ys, threshold ?? 100) / 5) * 5;
  const hi = Math.ceil(Math.max(...ys, threshold ?? 0) / 5) * 5;
  const x = (v) => M.l + (v / 100) * pw;
  const y = (v) => M.t + ph - ((v - lo) / Math.max(1, hi - lo)) * ph;
  let g = '';
  for (let v = lo; v <= hi; v += 5) g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/><text x="${M.l - 8}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#475569">${v}</text>`;
  for (let v = 0; v <= 100; v += 10) g += `<text x="${x(v)}" y="${M.t + ph + 18}" font-size="11" text-anchor="middle" fill="#475569">${v}</text>`;
  if (threshold != null) g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${y(threshold)}" y2="${y(threshold)}" stroke="#dc2626" stroke-dasharray="6 4" stroke-width="1.5"/><text x="${M.l + 4}" y="${y(threshold) - 5}" font-size="11" fill="#dc2626">Qualification ${threshold}</text>`;
  markers.forEach((m, i) => { g += `<line x1="${x(m.x)}" x2="${x(m.x)}" y1="${M.t}" y2="${M.t + ph}" stroke="#64748b" stroke-dasharray="3 3"/><text x="${x(m.x) + 4}" y="${M.t + 12 + i * 13}" font-size="10" fill="#334155">${esc(m.label)}</text>`; });
  series.forEach((s, i) => {
    g += `<polyline fill="none" stroke="${s.color}" stroke-width="2" points="${s.points.map((p) => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}"/>`;
    g += `<rect x="${M.l + pw + 16}" y="${M.t + i * 22}" width="14" height="4" y2="0" fill="${s.color}"/><text x="${M.l + pw + 36}" y="${M.t + i * 22 + 6}" font-size="12" fill="#334155">${esc(s.name)}</text>`;
  });
  g += `<text x="${M.l + pw / 2}" y="${H - 22}" font-size="12" text-anchor="middle" fill="#334155">${esc(xLabel)}</text><text transform="translate(20 ${M.t + ph / 2}) rotate(-90)" font-size="12" text-anchor="middle" fill="#334155">${esc(yLabel)}</text>`;
  return frame(title, g);
}

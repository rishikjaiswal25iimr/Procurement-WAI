import { useRef, useState } from 'react';
import { Image, FileCode2, Table2 } from 'lucide-react';
import { toPng, toSvg } from 'html-to-image';
import { downloadBlob } from '../exports/download.js';
import { slug } from '../utils/format.js';
import { Badge } from './ui.jsx';

const filter = (node) => !(node.dataset && node.dataset.exportIgnore === 'true');

export async function captureNode(node, kind = 'png') {
  const opts = { backgroundColor: '#ffffff', pixelRatio: 3, filter, cacheBust: true };
  return kind === 'svg' ? toSvg(node, opts) : toPng(node, opts);
}

export async function dataUrlToBlob(url) {
  const res = await fetch(url);
  return res.blob();
}

/**
 * Chart wrapper. The exported image contains title, configuration label, the chart, legend and note,
 * on a white background — buttons are excluded via data-export-ignore.
 */
export function ChartCard({ id, title, subtitle, config, badge = 'calc', children, note, table, height = 320, className = '' }) {
  const ref = useRef(null);
  const [showTable, setShowTable] = useState(false);
  const [err, setErr] = useState(null);
  const exp = async (kind) => {
    try {
      setErr(null);
      const url = await captureNode(ref.current, kind);
      downloadBlob(`${slug(id || title)}.${kind}`, await dataUrlToBlob(url));
    } catch (e) { setErr(`Export failed: ${e.message}`); }
  };
  return (
    <section className={`card ${className}`}>
      <div ref={ref} data-chart-id={id} data-chart-title={title} className="bg-white rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <h3 className="section-title">{title}</h3>
            <p className="text-xs muted">{subtitle}{subtitle && config ? ' · ' : ''}{config && <span className="text-slate-400">{config}</span>}</p>
          </div>
          <div className="flex items-center gap-1.5" data-export-ignore="true">
            {badge && badge !== 'calc' && <Badge kind={badge} />}
            {table && <button type="button" className="btn-ghost btn-xs" onClick={() => setShowTable(!showTable)} title="Show data table"><Table2 size={13} /></button>}
            <button type="button" className="btn-ghost btn-xs px-1.5" onClick={() => exp('png')} title="Download chart (PNG)" aria-label="Download chart as PNG"><Image size={14} /></button>
            <button type="button" className="btn-ghost btn-xs px-1.5" onClick={() => exp('svg')} title="Download chart (SVG)" aria-label="Download chart as SVG"><FileCode2 size={14} /></button>
          </div>
        </div>
        <div style={{ height }} className="w-full">{children}</div>
        {note && <div className="text-[11px] text-slate-500 mt-2">{note}</div>}
        {err && <p className="text-xs text-red-600" data-export-ignore="true">{err}</p>}
      </div>
      {showTable && table && <div className="px-4 pb-4 overflow-x-auto" data-export-ignore="true">{table}</div>}
    </section>
  );
}

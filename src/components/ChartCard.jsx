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
 * Report-ready chart wrapper. The exported image contains title, configuration label, the chart, legend and note,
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
            <p className="text-xs muted">{subtitle}{subtitle && config ? ' · ' : ''}{config && <span>Configuration: {config}</span>}</p>
          </div>
          <div className="flex items-center gap-1.5" data-export-ignore="true">
            <Badge kind={badge} />
            {table && <button type="button" className="btn-ghost btn-xs" onClick={() => setShowTable(!showTable)} title="Show data table"><Table2 size={13} />Data</button>}
            <button type="button" className="btn-ghost btn-xs" onClick={() => exp('png')} title="Download high-resolution PNG"><Image size={13} />PNG</button>
            <button type="button" className="btn-ghost btn-xs" onClick={() => exp('svg')} title="Download SVG"><FileCode2 size={13} />SVG</button>
          </div>
        </div>
        <div style={{ height }} className="w-full">{children}</div>
        {note && <p className="text-[11px] text-slate-500 mt-2">{note}</p>}
        {err && <p className="text-xs text-red-600" data-export-ignore="true">{err}</p>}
      </div>
      {showTable && table && <div className="px-4 pb-4 overflow-x-auto" data-export-ignore="true">{table}</div>}
    </section>
  );
}

import { FileSpreadsheet, Braces } from 'lucide-react';
import { downloadCSV, downloadJSON } from '../exports/download.js';
import { Card } from './ui.jsx';

/**
 * columns: [{ key, label, render?(row), value?(row) for export, num?:bool, className? }]
 */
export function DataTable({ columns: allColumns, rows, filename = 'table', compact = false, maxHeight, rowKey = (r, i) => r.id ?? i, rowClass }) {
  const columns = allColumns.filter((c) => !c.hidden);
  return (
    <div className={`overflow-auto ${maxHeight ? '' : ''}`} style={maxHeight ? { maxHeight } : undefined}>
      <table className="tbl">
        <thead className="sticky top-0 z-10"><tr>{columns.map((c) => <th key={c.key} className={c.num ? 'text-right' : ''}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={rowKey(r, i)} className={rowClass ? rowClass(r) : ''}>
              {columns.map((c) => <td key={c.key} className={`${c.num ? 'num' : ''} ${compact ? 'py-1' : ''} ${c.className || ''}`}>{c.render ? c.render(r, i) : r[c.key]}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={columns.length} className="text-center muted py-4">No rows</td></tr>}
        </tbody>
      </table>
      <ExportButtons filename={filename} rows={rows} columns={allColumns} />
    </div>
  );
}

export function ExportButtons({ filename, rows, columns }) {
  const exportCols = columns.filter((c) => !c.noExport).map((c) => ({ key: c.key, label: c.label, value: c.value || ((r) => { const v = r[c.key]; return typeof v === 'object' ? JSON.stringify(v) : v; }) }));
  const plain = () => rows.map((r) => Object.fromEntries(exportCols.map((c) => [c.label, c.value(r)])));
  return (
    <div className="flex gap-1 justify-end mt-1 no-print">
      <button type="button" className="btn-ghost btn-xs text-slate-500" title="Download table (CSV)" onClick={() => downloadCSV(`${filename}.csv`, rows, exportCols)}><FileSpreadsheet size={13} />CSV</button>
      <button type="button" className="btn-ghost btn-xs text-slate-500" title="Download table (JSON)" onClick={() => downloadJSON(`${filename}.json`, plain())}><Braces size={13} />JSON</button>
    </div>
  );
}

export function TableCard({ title, subtitle, badge, ...rest }) {
  return <Card title={title} subtitle={subtitle} badge={badge}><DataTable {...rest} /></Card>;
}

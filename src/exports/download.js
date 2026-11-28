// Browser download helpers.
import { toCSV } from '../utils/format.js';

export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const downloadText = (filename, text, type = 'text/plain;charset=utf-8') => downloadBlob(filename, new Blob([text], { type }));
export const downloadJSON = (filename, obj) => downloadText(filename, JSON.stringify(obj, null, 2), 'application/json');
export const downloadCSV = (filename, rows, columns) => downloadText(filename, `﻿${toCSV(rows, columns)}`, 'text/csv;charset=utf-8');
export const stamp = () => { const d = new Date(); const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}`; };

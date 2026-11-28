// Browser ZIP export: text outputs from reportBuilder (shared with the Node script) + PNG charts captured from the UI.
import JSZip from 'jszip';
import { buildAllFiles } from './reportBuilder.js';
import { downloadBlob, stamp } from './download.js';

/**
 * @param scope 'case1' | 'case2' | 'all'
 * @param chartFiles { [path]: Blob } captured PNGs
 */
export async function exportZip({ scope, case1, case2, mc, chartFiles = {} }) {
  const all = buildAllFiles(case1, case2, { mcResult: mc });
  const keep = (p) => {
    if (scope === 'all') return true;
    if (p.startsWith('case-1-')) return scope === 'case1';
    if (p.startsWith('case-2-')) return scope === 'case2';
    return true; // registers, manifest, methodology, state
  };
  const zip = new JSZip();
  const root = zip.folder('outputs');
  Object.entries(all).filter(([p]) => keep(p)).forEach(([p, content]) => root.file(p, content));
  Object.entries(chartFiles).filter(([p]) => keep(p)).forEach(([p, blob]) => root.file(p, blob));
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const name = scope === 'all' ? `ProcureIQ_outputs_${stamp()}.zip` : `ProcureIQ_${scope === 'case1' ? 'Case1_Jilltronics' : 'Case2_ICRC'}_${stamp()}.zip`;
  downloadBlob(name, blob);
  return { files: Object.keys(all).filter(keep).length + Object.keys(chartFiles).filter(keep).length, name };
}

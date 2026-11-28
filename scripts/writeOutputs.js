// Shared writer for the Node export scripts. Uses exactly the same model/report functions as the web app.
import fs from 'node:fs';
import path from 'node:path';
import { buildAllFiles } from '../src/exports/reportBuilder.js';

export function writeOutputs(state1, state2, outDir) {
  const files = buildAllFiles(state1, state2);
  let count = 0;
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
    count++;
  }
  // Ensure every expected tab folder exists (some tabs are UI-only for charts, e.g. PNG exports from the browser)
  ['case-1-jilltronics/01-case-overview', 'case-1-jilltronics/08-recommendations', 'case-2-icrc/02-ethical-framework', 'case-2-icrc/09-recommendations']
    .forEach((d) => fs.mkdirSync(path.join(outDir, d), { recursive: true }));
  return count;
}

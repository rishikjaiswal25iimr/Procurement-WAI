#!/usr/bin/env node
// Re-generates outputs from an application-state JSON exported by the web app (Sidebar → Save state).
// Usage: npm run export:scenario -- path/to/application-state.json [outputs/scenario-name]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAppState } from '../src/state/schema.js';
import { writeOutputs } from './writeOutputs.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
if (!input) {
  console.error('Usage: npm run export:scenario -- <application-state.json> [output-folder]');
  process.exit(1);
}
const raw = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8'));
const { state, warnings } = validateAppState(raw);
warnings.forEach((w) => console.warn(`warning: ${w}`));
const out = path.resolve(process.argv[3] || path.join(root, 'outputs', `scenario-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}`));
const n = writeOutputs(state.case1, state.case2, out);
console.log(`ProcureIQ scenario export: ${n} files written to ${out}`);

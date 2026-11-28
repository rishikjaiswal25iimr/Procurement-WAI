#!/usr/bin/env node
// Writes baseline (original case + default proposed assumptions) outputs into ./outputs
// Usage: npm run export:baseline
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultCase1State } from '../src/data/jilltronics/assumptions.js';
import { defaultCase2State } from '../src/data/icrc/assumptions.js';
import { writeOutputs } from './writeOutputs.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'outputs');
const n = writeOutputs(defaultCase1State(), defaultCase2State(), out);
console.log(`ProcureIQ baseline export: ${n} files written to ${out}`);

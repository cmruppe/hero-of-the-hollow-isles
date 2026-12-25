// Shared test helpers: load src modules into a fresh VM context (no DOM).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');

// Load all src modules except DOM-only ones; returns the HH namespace.
export function loadHH(opts = {}) {
  const skip = new Set(opts.skip || ['99_main.js']);
  // A fixed clock makes the gameplay RNG (seeded from Date.now) identical on every test run.
  class FixedDate extends Date { static now() { return opts.now || +(globalThis.process && process.env.HH_SEED) || 1700000000000; } }
  const ctx = { console, Math, Date: FixedDate, JSON, Array, Object, Map, Set, Uint8Array, Uint16Array, Int16Array, Float32Array, Error, Number, String, Boolean, RegExp, Symbol, Promise, setTimeout, unescape, escape, encodeURIComponent, decodeURIComponent, performance };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const files = fs.readdirSync(srcDir).filter(f => /^\d\d_.*\.js$/.test(f)).sort().filter(f => !skip.has(f));
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(srcDir, f), 'utf8'), ctx, { filename: f });
  return ctx.HH;
}

let passed = 0, failed = 0;
const failures = [];
export function test(name, fn) {
  try { fn(); passed++; }
  catch (e) { failed++; failures.push(name + ': ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
}
export function eq(a, b, msg) { if (a !== b) throw new Error(`${msg || 'eq'}: expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); }
export function ok(v, msg) { if (!v) throw new Error(msg || 'not ok'); }
export function report(label) {
  console.log(`${label}: ${passed} passed, ${failed} failed`);
  for (const f of failures) console.log('  FAIL ' + f);
  return failed;
}

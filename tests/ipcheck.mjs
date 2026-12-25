// IP check: scans the shipped build for names and phrases from the classic game it is inspired by.
// Usage: node tests/ipcheck.mjs  (also run from tests/run.mjs). Exits non-zero on a hit.
import fs from 'node:fs';
import path from 'node:path';
import { root } from './lib.mjs';
import { build } from '../tools/build.mjs';

// Distinctive names: matched case-insensitively as whole words anywhere in the build.
const NAMES = ['zelda', 'ganon', 'ganondorf', 'hyrule', 'triforce', 'rupee', 'rupees', 'octorok', 'moblin', 'tektite', 'leever', 'peahat',
  'armos', 'zora', 'keese', 'stalfos', 'gibdo', 'darknut', 'wizzrobe', 'lynel', 'goriya', 'wallmaster', 'likelike', 'pols voice', 'vire', 'gohma',
  'dodongo', 'manhandla', 'gleeok', 'digdogger', 'aquamentus', 'patra', 'moldorm', 'lanmola', 'ghini', 'gel', 'zol', 'ropes', 'bubble', 'nintendo', 'impa', 'kakariko', 'gerudo', 'navi', 'epona'];
// Game text: matched case-sensitively in upper case (all in-game text is upper case), so code words do not trip it.
const TEXT = ['LINK', 'MASTER SWORD', 'WHITE SWORD', 'MAGICAL SWORD', 'WOODEN SWORD', 'RECORDER', 'POWER BRACELET', 'MAGIC SHIELD', 'BLUE RING', 'RED RING',
  'BLUE CANDLE', 'RED CANDLE', 'SILVER ARROW', 'MAGICAL ROD', 'BOOK OF MAGIC', 'HEART CONTAINER', 'MAGICAL KEY', 'STEPLADDER', 'MAGICAL BOOMERANG',
  'LIFE POTION', 'LETTER TO', 'DANGEROUS TO GO ALONE', 'TAKE THIS', 'SECRET TO EVERYBODY', 'DOOR REPAIR', 'BUY SOMETHIN', 'GRUMBLE', 'MONEY MAKING GAME',
  'EASTMOST PENINSULA', 'DODONGO DISLIKES SMOKE', 'MASTER USING IT', 'LEVEL-'];
// Words in NAMES that are also ordinary English or code identifiers: only flagged in upper-case game text.
const SOFT = new Set(['gel', 'zol', 'ropes', 'bubble', 'vire', 'patra', 'navi', 'impa', 'zora']);

export function scan(text) {
  const hits = [];
  for (const n of NAMES) {
    const re = SOFT.has(n) ? new RegExp('\\b' + n.toUpperCase() + '\\b') : new RegExp('\\b' + n.replace(' ', '\\s*') + '\\b', 'i');
    if (re.test(text)) hits.push(n);
  }
  for (const t of TEXT) if (new RegExp('\\b' + t.replace(/ /g, '\\s+') + (t.endsWith('-') ? '' : '\\b')).test(text)) hits.push(t);
  return hits;
}

export async function run() {
  build();
  const html = fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8');
  const hits = scan(html);
  const { test, ok } = await import('./lib.mjs');
  test('ipcheck: no protected names or phrases in the build', () => ok(!hits.length, 'found: ' + hits.join(', ')));
  test('ipcheck: scanner catches a planted name', () => ok(scan('THE TRIFORCE OF ').length && scan('IT IS A SECRET TO EVERYBODY').length, 'scanner'));
}

if (process.argv[1] && process.argv[1].endsWith('ipcheck.mjs')) {
  build();
  const hits = scan(fs.readFileSync(path.join(root, 'docs', 'index.html'), 'utf8'));
  console.log(hits.length ? 'ipcheck FAIL: ' + hits.join(', ') : 'ipcheck: clean');
  process.exit(hits.length ? 1 : 0);
}

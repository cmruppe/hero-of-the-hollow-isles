// One-off: doubles the 16x8 overworld into 32x16 (Phase 9). Each old screen becomes a 2x2 block.
// Gates keep one crossing per old edge, so every route and item gate stays the same; blocks are
// always connected inside. Features move to one screen of their block. Prints a report; with
// --write it rewrites the macro and every screen coordinate in the quest files.
// node tools/upscale.mjs [--write]
import fs from 'node:fs';
import path from 'node:path';
import { loadHH, root } from '../tests/lib.mjs';

const HH = loadHH();
const QS = HH.quests;
const OLD = HH.ow.parseMacro(QS.MACRO_Q1);
if (OLD.cols !== 16) { console.log('already upscaled'); process.exit(0); }
const W = 32, H = 16;
const h = (s) => HH.hash('up:' + s);
const OLD_START = [7, 7], START = [14, 15];

// ---------- features: one screen per feature, per quest ----------
const quests = {
  q1: { caves: Object.assign({}, QS.CAVES_Q1, QS.CAVES_Q1_EX), dungeons: QS.DUNGEONS_Q1 },
  q2: { caves: Object.assign({}, QS.CAVES_Q2, QS.CAVES_Q2_EX), dungeons: QS.DUNGEONS_Q2 },
};
const moved = {}; // quest -> { 'c:id' | 'd:n' : [x, y] }
const featureScreens = new Map(); // 'x,y' -> old biome (keeps its biome)
for (const [q, D] of Object.entries(quests)) {
  moved[q] = {};
  const list = [];
  for (const [id, c] of Object.entries(D.caves)) if (c.at) list.push(['c:' + id, c.at]);
  for (const [n, at] of Object.entries(D.dungeons)) list.push(['d:' + n, at]);
  const taken = new Set();
  for (const [key, [ox, oy]] of list) {
    const subs = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([ix, iy]) => [ox * 2 + ix, oy * 2 + iy]);
    const near = Math.abs(ox - OLD_START[0]) + Math.abs(oy - OLD_START[1]) <= 1;
    if (near) subs.sort((a, b) => (Math.abs(a[0] - START[0]) + Math.abs(a[1] - START[1])) - (Math.abs(b[0] - START[0]) + Math.abs(b[1] - START[1])));
    else subs.sort((a, b) => h(q + key + a) - h(q + key + b));
    if (key.startsWith('d:')) subs.sort((a, b) => (a[1] & 1) - (b[1] & 1)); // a vault facade sits under its screen's top wall, so keep the old top edge
    if (ox === OLD_START[0] && oy === OLD_START[1]) subs.unshift(START.slice());
    const pick = subs.find(s => !taken.has(s + '')) || subs[0];
    taken.add(pick + '');
    moved[q][key] = pick;
    featureScreens.set(pick + '', OLD.biome[oy][ox]);
  }
}
featureScreens.set(START + '', OLD.biome[OLD_START[1]][OLD_START[0]]);

// ---------- biomes ----------
const CODE = Object.fromEntries(Object.entries(HH.ow.BIOME_CODES).map(([k, v]) => [v, k]));
const biome = [];
for (let y = 0; y < H; y++) {
  biome.push([]);
  for (let x = 0; x < W; x++) {
    const bx = x >> 1, by = y >> 1, ix = x & 1, iy = y & 1;
    let b = OLD.biome[by][bx];
    if (!featureScreens.has(x + ',' + y)) {
      // a filler screen on a block's outer side may take its neighbour's land, so regions blend
      const nb = [];
      const nx = bx + (ix ? 1 : -1), ny = by + (iy ? 1 : -1);
      if (nx >= 0 && nx < OLD.cols && OLD.biome[by][nx] !== b) nb.push(OLD.biome[by][nx]);
      if (ny >= 0 && ny < OLD.rows && OLD.biome[ny][bx] !== b) nb.push(OLD.biome[ny][bx]);
      if (nb.length && h('b' + x + ',' + y) % 100 < 30) b = nb[h('n' + x + ',' + y) % nb.length];
    }
    biome[y].push(b);
  }
}

// ---------- edges ----------
const hEdge = [...Array(H)].map(() => Array(W - 1).fill('#'));
const vEdge = [...Array(H - 1)].map(() => Array(W).fill('#'));
for (let by = 0; by < OLD.rows; by++) for (let bx = 0; bx < OLD.cols; bx++) {
  const x0 = bx * 2, y0 = by * 2;
  // inside the block: a ring of four edges, at most one closed (always connected)
  const ring = [['h', y0, x0], ['h', y0 + 1, x0], ['v', y0, x0], ['v', y0, x0 + 1]];
  const shut = h('ring' + bx + ',' + by) % 100 < 45 ? h('which' + bx + ',' + by) % 4 : -1;
  ring.forEach(([k, a, b], i) => { if (k === 'h') hEdge[a][b] = i === shut ? '#' : '.'; else vEdge[a][b] = i === shut ? '#' : '.'; });
  // to the right neighbour
  if (bx < OLD.cols - 1) {
    const e = OLD.hEdge[by][bx];
    const pair = [[y0, x0 + 1], [y0 + 1, x0 + 1]];
    setPair(e, pair, (p, c) => { hEdge[p[0]][p[1]] = c; }, 'h' + bx + ',' + by);
  }
  if (by < OLD.rows - 1) {
    const e = OLD.vEdge[by][bx];
    const pair = [[y0 + 1, x0], [y0 + 1, x0 + 1]];
    setPair(e, pair, (p, c) => { vEdge[p[0]][p[1]] = c; }, 'v' + bx + ',' + by);
  }
}
function setPair(e, pair, put, salt) {
  const first = h('pick' + salt) % 2;
  if (e === '#') { put(pair[0], '#'); put(pair[1], '#'); return; }
  if (e === '.') {
    const both = h('both' + salt) % 100 < 60;
    put(pair[first], '.'); put(pair[1 - first], both ? '.' : '#');
    return;
  }
  put(pair[first], e); put(pair[1 - first], '#'); // a gate: one crossing, the twin edge walled
}

// A vault facade fills the top of its screen, so its top edge stays shut: the crossing moves to the twin edge.
const vaultScreens = new Set();
for (const q of Object.values(moved)) for (const [k, p] of Object.entries(q)) if (k.startsWith('d:')) vaultScreens.add(p + '');
for (const k of vaultScreens) {
  const [x, y] = k.split(',').map(Number);
  if (y === 0 || vEdge[y - 1][x] === '#') continue;
  const tw = x ^ 1;
  if (vEdge[y - 1][tw] === '#' && !vaultScreens.has(tw + ',' + y)) vEdge[y - 1][tw] = vEdge[y - 1][x];
  else if (vEdge[y - 1][x] !== '.' || vEdge[y - 1][tw] !== '.') { console.log('cannot move the crossing above vault', k); continue; }
  vEdge[y - 1][x] = '#';
}

// ---------- text ----------
let text = '';
for (let y = 0; y < H; y++) {
  let row = '';
  for (let x = 0; x < W; x++) { row += CODE[biome[y][x]]; if (x < W - 1) row += hEdge[y][x]; }
  text += row + '\n';
  if (y < H - 1) text += vEdge[y].join(' ') + '\n';
}

// check: the new macro keeps every old route (block graph)
const NEW = HH.ow.parseMacro(text);
let bad = 0;
for (let by = 0; by < OLD.rows; by++) for (let bx = 0; bx < OLD.cols; bx++) for (const d of ['right', 'down']) {
  const e = HH.ow.edge(OLD, bx, by, d);
  if (e === null) continue;
  const got = [];
  for (let i = 0; i < 2; i++) {
    const x = bx * 2 + (d === 'right' ? 1 : i), y = by * 2 + (d === 'down' ? 1 : i);
    const n = HH.ow.edge(NEW, x, y, d); if (n !== '#') got.push(n);
  }
  const ok = e === '#' ? got.length === 0 : e === '.' ? got.length >= 1 && got.every(c => c === '.') : got.length === 1 && got[0] === e;
  if (!ok) { bad++; console.log('edge mismatch', bx, by, d, e, got); }
}
console.log('route check:', bad ? bad + ' BAD' : 'ok');
console.log(text);

if (process.argv.includes('--write')) {
  const rd = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
  const wr = (f, s) => fs.writeFileSync(path.join(root, 'src', f), s);
  let s = rd('61_quests.js');
  s = s.replace(/QS\.MACRO_Q1 = `[^`]*`/, 'QS.MACRO_Q1 = `\n' + text + '`');
  s = s.replace('sx === 7 && sy === 7', `sx === ${START[0]} && sy === ${START[1]}`).replace('start: { sx: 7, sy: 7,', `start: { sx: ${START[0]}, sy: ${START[1]},`);
  wr('61_quests.js', s);
  for (const [q, f] of [['q1', '62_q1.js'], ['q2', '66_q2.js']]) {
    let t = rd(f);
    const M = moved[q];
    // caves: "  id: { at: [x, y]"
    t = t.replace(/^(\s*)(\w+):(\s*)\{ at: \[(\d+), (\d+)\]/gm, (m, a, id, b, x, y) => {
      const n = M['c:' + id]; if (!n) { console.log('unmapped cave', q, id); return m; }
      return `${a}${id}:${b}{ at: [${n[0]}, ${n[1]}]`;
    });
    // dungeon table
    t = t.replace(/(QS\.DUNGEONS_Q[12] = \{)([\s\S]*?)(\n\};)/, (m, a, body, c) => a + body.replace(/(\d+): \[(\d+), (\d+)\]/g, (mm, n) => { const p = M['d:' + n]; return `${n}: [${p[0]}, ${p[1]}]`; }) + c);
    t = t.replace(/start: \{ sx: 7, sy: 7,/, `start: { sx: ${START[0]}, sy: ${START[1]},`).replace('sx === 7 && sy === 7', `sx === ${START[0]} && sy === ${START[1]}`);
    wr(f, t);
  }
  let c = rd('68_custom.js');
  c = c.replace("caves.sword = { at: [7, 7]", `caves.sword = { at: [${START[0]}, ${START[1]}]`).replace('sx === 7 && sy === 7', `sx === ${START[0]} && sy === ${START[1]}`);
  wr('68_custom.js', c);
  console.log('written');
}

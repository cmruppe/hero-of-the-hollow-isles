// Graphics: palettes, procedural tiles, sprite cache, pixel font, layout and scaling.
(function (HH) {
'use strict';

const G = HH.gfx = {};

// ---------- master palette (original colours) ----------
const BASE = {
  k: '#0b0a12', w: '#f6f4ea', g1: '#c4c2bc', g2: '#86848c', g3: '#4a4852', g4: '#2a2833',
  s1: '#f2e2b0', s2: '#dcb878', s3: '#b0804a', s4: '#6e4a26', s5: '#3e2814',
  m1: '#d6e8a2', m2: '#a8cc6c', l1: '#9adc62', l2: '#4eae3e', l3: '#22743a', l4: '#103e2a',
  b1: '#a6e2f4', b2: '#4ca2ea', b3: '#2462c0', b4: '#14306e',
  r1: '#f8b0a0', r2: '#e84a3a', r3: '#a42430', r4: '#5a1424',
  y1: '#faf09a', y2: '#f4c838', o1: '#f49a3a', o2: '#c25e1c',
  p1: '#e2b4f4', p2: '#a868d8', p3: '#6a38a8', p4: '#36205e',
  t1: '#9cf0d8', t2: '#36b8a0', t3: '#1a7670', t4: '#0e3c40',
  sk: '#f0c49a', sk2: '#c88a5c', v1: '#cfc6e8', v2: '#8e86b4', v3: '#5a5480',
  n1: '#e8eef4', n2: '#b8c8d8', n3: '#7890ac',
};
// Colour-blind palette: separate red/green roles by value and hue (blue/orange).
const CB = Object.assign({}, BASE, {
  r1: '#ffd0a0', r2: '#f08a1a', r3: '#a85008', r4: '#5a2a04',
  l1: '#b8e8f8', l2: '#3aa0d8', l3: '#1e5c9a', l4: '#0e2e54',
});
G.colors = BASE;
G.setColorBlind = function (on) { G.colors = on ? CB : BASE; G.clearCaches(); };
const C = (k) => { const c = G.colors[k] || k; return G.snap ? G.snap(c) : c; }; // G.snap: Blocky's 16 colours

// ---------- sprite palettes: [transparent, c1, c2, c3] ----------
G.PAL = {
  hero: ['', 'g4', 't2', 'sk'], hero2: ['', 'g4', 'p2', 'sk'], hero3: ['', 'g4', 'r2', 'sk'],
  red: ['', 'r4', 'r2', 'y1'], blue: ['', 'b4', 'b2', 'w'], green: ['', 'l4', 'l2', 'y1'],
  orange: ['', 's5', 'o1', 'y1'], purple: ['', 'p4', 'p2', 'p1'], gray: ['', 'g4', 'g2', 'w'],
  gold: ['', 's5', 'y2', 'y1'], white: ['', 'g3', 'w', 'g1'], teal: ['', 't4', 't2', 't1'],
  brown: ['', 's5', 's3', 's1'], bone: ['', 'g4', 's1', 'w'], fire: ['', 'r3', 'o1', 'y1'],
  ghost: ['', 'v3', 'v1', 'w'], dark: ['', 'k', 'g4', 'r2'], item: ['', 's5', 'b2', 'w'],
  heart: ['', 'r4', 'r2', 'w'], shell: ['', 's4', 'y2', 'y1'], key: ['', 's5', 'y2', 'w'],
  npc: ['', 'g4', 'v2', 'sk'], npc2: ['', 's5', 'o2', 'sk'], flash1: ['', 'w', 'r2', 'y1'], flash2: ['', 'k', 'b2', 'w'],
  silver: ['', 'g3', 'n2', 'w'], magic: ['', 'b4', 'p2', 'w'], slime: ['', 't4', 't2', 't1'], ember: ['', 'r4', 'o1', 'y2'],
  lavarock: ['', 'k', 'g3', 'o1'], lavarock2: ['', 'k', 's4', 'y1'], // Cinderback: dark rock with glowing cracks
};

// ---------- tile palettes per biome: tile palette = [ground, c1, c2, c3] by role ----------
G.BIOMES = {
  meadow:    { ground: 'm1', flora: ['l4', 'l2', 'l1'], stone: ['s5', 's3', 's2'], water: ['b4', 'b2', 'b1'], wood: ['s5', 's3', 's1'], accent: ['r3', 'y2', 'w'], sand: ['s3', 's2', 's1'], name: 'meadow' },
  forest:    { ground: 'm2', flora: ['l4', 'l3', 'l2'], stone: ['s5', 's4', 's3'], water: ['b4', 'b3', 'b1'], wood: ['s5', 's3', 's1'], accent: ['p3', 'p1', 'w'], sand: ['s3', 's2', 's1'] },
  highland:  { ground: 's1', flora: ['l4', 'l3', 'm2'], stone: ['s5', 's4', 's2'], water: ['b4', 'b2', 'b1'], wood: ['s5', 's3', 's1'], accent: ['r3', 'o1', 'y1'], sand: ['s3', 's2', 's1'] },
  graveyard: { ground: 'v1', flora: ['g4', 'v3', 'v2'], stone: ['g4', 'g2', 'g1'], water: ['p4', 'p3', 'v2'], wood: ['g4', 'g3', 'g2'], accent: ['p3', 'p2', 'w'], sand: ['v3', 'v2', 'g1'] },
  lake:      { ground: 's1', flora: ['t4', 't3', 't2'], stone: ['g4', 'g3', 'g1'], water: ['b4', 'b3', 'b2'], wood: ['s5', 's4', 's2'], accent: ['r2', 'y2', 'w'], sand: ['s3', 's2', 's1'] },
  desert:    { ground: 'y1', flora: ['s5', 'o2', 's2'], stone: ['s5', 'o2', 'o1'], water: ['b4', 'b2', 'b1'], wood: ['s5', 's3', 's1'], accent: ['r3', 'o1', 'w'], sand: ['s3', 's2', 'y2'] },
  volcano:   { ground: 'g3', flora: ['k', 'g4', 's4'], stone: ['k', 'r4', 'r3'], water: ['r4', 'r2', 'o1'], wood: ['k', 's5', 's4'], accent: ['r3', 'o1', 'y1'], sand: ['g4', 's4', 's3'] },
  summit:    { ground: 'n1', flora: ['t4', 't3', 'n3'], stone: ['g4', 'n3', 'n2'], water: ['b4', 'b2', 'b1'], wood: ['g4', 'n3', 'n2'], accent: ['p3', 'p2', 'w'], sand: ['n3', 'n2', 'w'] },
  swamp:     { ground: 'l2', flora: ['l4', 'l3', 't2'], stone: ['l4', 's4', 's3'], water: ['t4', 't3', 't2'], wood: ['s5', 's4', 's3'], accent: ['p3', 'p2', 'y1'], sand: ['l3', 'm2', 'm1'] },
  cave:      { ground: 'k', flora: ['k', 'g4', 'g3'], stone: ['k', 's5', 's4'], water: ['b4', 'b3', 'b2'], wood: ['s5', 's3', 's1'], accent: ['r3', 'o1', 'y1'], sand: ['g4', 'g3', 'g2'] },
};
// Dungeon palettes: wall, floor tones.
G.DPAL = [
  { ground: 'b4', wall: ['k', 'b3', 'b2'], floor: ['b4', 'b3', 'b2'], block: ['k', 'b3', 'b1'], water: ['k', 'b3', 'b1'] },
  { ground: 'l4', wall: ['k', 'l3', 'l2'], floor: ['l4', 'l3', 't3'], block: ['k', 'l3', 'l1'], water: ['k', 'b3', 'b2'] },
  { ground: 's5', wall: ['k', 's4', 's3'], floor: ['s5', 's4', 's3'], block: ['k', 's3', 's1'], water: ['k', 'b3', 'b2'] },
  { ground: 't4', wall: ['k', 't3', 't2'], floor: ['t4', 't3', 't2'], block: ['k', 't3', 't1'], water: ['k', 'b3', 'b2'] },
  { ground: 'g4', wall: ['k', 'g3', 'y2'], floor: ['g4', 'g3', 's2'], block: ['k', 's3', 'y1'], water: ['k', 'b3', 'b2'] },
  { ground: 'p4', wall: ['k', 'p3', 'p2'], floor: ['p4', 'p3', 'p2'], block: ['k', 'p3', 'p1'], water: ['k', 'b3', 'b2'] },
  { ground: 'r4', wall: ['k', 'r3', 'o2'], floor: ['r4', 'r3', 'o2'], block: ['k', 'r3', 'o1'], water: ['k', 'o2', 'o1'] },
  { ground: 'g4', wall: ['k', 'g3', 'g2'], floor: ['g4', 'g3', 'g2'], block: ['k', 'g2', 'w'], water: ['k', 'b3', 'b2'] },
  { ground: 'k', wall: ['k', 'p4', 'r3'], floor: ['k', 'g4', 'p4'], block: ['k', 'r3', 'p2'], water: ['k', 'r4', 'r3'] },
];

// ---------- procedural tile art ----------
// Each painter fills a 16x16 index grid (0..3).
function grid() { return new Uint8Array(256); }
function px(g, x, y, c) { if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y * 16 + x] = c; }
function rect(g, x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px(g, x, y, c); }
function disc(g, cx, cy, r, c) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy <= r * r) px(g, x, y, c); } }
function speck(g, seed, n, c) { const r = HH.rng(seed); for (let i = 0; i < n; i++) px(g, r.int(16), r.int(16), c); }
function fromRows(rows) { const g = grid(); rows.forEach((row, y) => { for (let x = 0; x < 16; x++) { const ch = row[x]; g[y * 16 + x] = ch === '.' || ch === undefined ? 0 : (ch.charCodeAt(0) - 48); } }); return g; }

const PAINT = {
  ground(g) { speck(g, 11, 5, 3); },
  sand(g) { speck(g, 12, 10, 2); speck(g, 13, 5, 3); },
  flowers(g) { speck(g, 14, 3, 3); [[3, 4], [11, 3], [6, 11], [12, 12]].forEach(([x, y]) => { px(g, x, y, 1); px(g, x - 1, y, 2); px(g, x + 1, y, 2); px(g, x, y - 1, 2); px(g, x, y + 1, 2); }); },
  tree(g) {
    disc(g, 8, 7, 7.6, 1); disc(g, 8, 6.6, 6.6, 2);
    disc(g, 5.5, 4.5, 2.2, 3); disc(g, 10.5, 7.5, 1.6, 3); disc(g, 6, 9.5, 1.2, 3);
    rect(g, 6, 13, 4, 3, 1); px(g, 7, 13, 2);
  },
  bush(g) { disc(g, 8, 9, 6.5, 1); disc(g, 8, 8.5, 5.4, 2); disc(g, 6, 6.5, 1.8, 3); disc(g, 10.5, 9.5, 1.3, 3); },
  thicket(g) { for (let i = 0; i < 4; i++) { const x = (i % 2) * 8 + 4, y = (i >> 1) * 8 + 4; disc(g, x, y, 4, 1); disc(g, x, y - 0.3, 3, 2); px(g, x - 1, y - 2, 3); } },
  rock(g) {
    rect(g, 0, 0, 16, 16, 2);
    for (let i = 0; i < 16; i++) { px(g, i, 15, 1); px(g, 15, i, 1); }
    disc(g, 4, 4, 2.5, 3); rect(g, 9, 2, 4, 1, 1); rect(g, 3, 9, 1, 5, 1); rect(g, 4, 9, 6, 1, 1); rect(g, 11, 7, 1, 6, 1); px(g, 10, 12, 3); px(g, 6, 12, 3);
  },
  boulder(g) { disc(g, 8, 8.5, 7.6, 1); disc(g, 7.6, 8, 6.6, 2); disc(g, 5.5, 5.5, 2.4, 3); rect(g, 9, 9, 3, 1, 1); rect(g, 11, 6, 1, 3, 1); },
  lightrock(g) { disc(g, 8, 10, 5.5, 1); disc(g, 7.8, 9.6, 4.6, 2); disc(g, 6, 8, 1.6, 3); },
  cracked(g) {
    PAINT.rock(g);
    const p = [[8, 0], [8, 2], [7, 4], [9, 6], [8, 8], [6, 10], [7, 12], [5, 14], [9, 7], [11, 9], [12, 11]];
    p.forEach(([x, y]) => { px(g, x, y, 1); px(g, x, y + 1, 1); });
  },
  water(g, f) {
    rect(g, 0, 0, 16, 16, 2);
    const o = f ? 4 : 0;
    for (let k = 0; k < 2; k++) { const y = 3 + k * 8, x0 = (k * 7 + o) % 16; for (let i = 0; i < 5; i++) { px(g, (x0 + i) % 16, y + (i === 0 || i === 4 ? 1 : 0), 3); } }
    speck(g, 21 + (f ? 1 : 0), 3, 1);
  },
  chasm(g) { rect(g, 0, 0, 16, 16, 1); rect(g, 0, 0, 16, 2, 2); speck(g, 33, 4, 2); },
  bridge(g) { rect(g, 0, 0, 16, 16, 2); for (let y = 0; y < 16; y += 4) rect(g, 0, y, 16, 1, 1); rect(g, 0, 0, 1, 16, 1); rect(g, 15, 0, 1, 16, 1); speck(g, 41, 6, 3); },
  dock(g) { rect(g, 0, 0, 16, 16, 2); for (let x = 0; x < 16; x += 4) rect(g, x, 0, 1, 16, 1); rect(g, 1, 2, 2, 1, 3); rect(g, 9, 10, 2, 1, 3); },
  door(g) {
    rect(g, 0, 0, 16, 16, 2); for (let i = 0; i < 16; i++) { px(g, i, 15, 1); }
    disc(g, 8, 10, 6, 0); rect(g, 2, 10, 12, 6, 0);
    // dark opening uses colour index 1 drawn over ground index 0 later; mark with 1
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x + 0.5 - 8, dy = y + 0.5 - 10; if ((dx * dx + dy * dy <= 30 || (y >= 10 && x >= 3 && x <= 12))) px(g, x, y, 1); }
  },
  // the left and right halves of a two-wide cave mouth: one arch across both (H1)
  doorL(g) { wideDoor(g, 16); },
  doorR(g) { wideDoor(g, 0); },
  stairs(g) { rect(g, 0, 0, 16, 16, 1); for (let i = 0; i < 4; i++) { rect(g, 2 + i, 2 + i * 3, 12 - i * 2, 2, i % 2 ? 2 : 3); } },
  grave(g) {
    rect(g, 3, 4, 10, 11, 1); rect(g, 4, 2, 8, 2, 1); rect(g, 4, 4, 8, 10, 2); rect(g, 5, 3, 6, 1, 2);
    rect(g, 7, 5, 2, 7, 3); rect(g, 5, 7, 6, 2, 3); rect(g, 2, 14, 12, 2, 1);
  },
  statue(g) {
    rect(g, 3, 12, 10, 4, 1); rect(g, 4, 11, 8, 4, 2);
    disc(g, 8, 6, 5, 1); disc(g, 8, 6, 4, 2); px(g, 6, 5, 1); px(g, 10, 5, 1); rect(g, 6, 8, 4, 1, 1); disc(g, 6.5, 3.5, 1.2, 3);
  },
  // a hooded stone watcher, hands folded on its robe, its eyes shut; awake, its eyes open (H1)
  watcher(g) { watcherArt(g, false); },
  watcherup(g) { watcherArt(g, true); },
  post(g) { rect(g, 6, 3, 4, 12, 1); rect(g, 7, 3, 2, 11, 2); disc(g, 8, 3, 3, 1); disc(g, 8, 3, 2, 3); },
  entrance(g) {
    rect(g, 0, 0, 16, 16, 2); rect(g, 0, 0, 16, 1, 1); rect(g, 0, 15, 16, 1, 1);
    rect(g, 3, 3, 10, 13, 1); disc(g, 8, 4, 5, 1); rect(g, 4, 6, 8, 10, 0); disc(g, 8, 6, 4, 0);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g[y * 16 + x] === 0) g[y * 16 + x] = 1;
    px(g, 2, 2, 3); px(g, 13, 2, 3);
  },
  // a ruin's archway on the land (R1). Index 1-3: the region's ruin stone, dark to light (archshade and
  // archway use black for 1, so the way in is a dark hole in every mode, Blocky too)
  lintel(g) { // cut stones across the column tops, down to the tile's foot so the columns carry it
    rect(g, 0, 3, 16, 13, 1); rect(g, 0, 4, 16, 11, 2); rect(g, 0, 4, 16, 1, 3); rect(g, 7, 5, 1, 10, 1);
    px(g, 3, 9, 1); px(g, 12, 7, 1); px(g, 13, 8, 1);
  },
  lintelend(g) { // the right end: a corner broken away, a crack running down from it
    rect(g, 0, 3, 16, 13, 1); rect(g, 0, 4, 15, 11, 2); rect(g, 0, 4, 9, 1, 3); rect(g, 6, 5, 1, 10, 1);
    for (let x = 9; x < 16; x++) { const d = Math.min(9, (x - 8) * 2); rect(g, x, 0, 1, 3 + d, 0); px(g, x, 3 + d, 1); if (x < 15) px(g, x, 4 + d, 3); }
    px(g, 10, 9, 1); px(g, 11, 10, 1); px(g, 11, 11, 1); px(g, 12, 12, 1); px(g, 3, 8, 1);
  },
  colshaft(g) { rect(g, 4, 0, 8, 16, 1); rect(g, 5, 0, 6, 16, 2); rect(g, 5, 0, 1, 16, 3); rect(g, 8, 0, 1, 16, 1); px(g, 9, 6, 1); px(g, 6, 11, 1); },
  colbase(g) {
    rect(g, 4, 0, 8, 12, 1); rect(g, 5, 0, 6, 12, 2); rect(g, 5, 0, 1, 12, 3); rect(g, 8, 0, 1, 12, 1);
    rect(g, 3, 11, 10, 5, 1); rect(g, 4, 12, 8, 3, 2); rect(g, 4, 12, 8, 1, 3); px(g, 11, 13, 1);
  },
  // the ruin's floor seen through the arch: the lintel's shadow, then sunlit flagstones with grass (0) in the seams
  archshade(g) { rect(g, 0, 0, 16, 16, 3); rect(g, 0, 0, 16, 4, 1); rect(g, 0, 4, 16, 1, 2); rect(g, 0, 10, 16, 1, 0); rect(g, 6, 4, 1, 6, 0); rect(g, 12, 11, 1, 5, 0); rect(g, 3, 11, 1, 5, 2); px(g, 9, 7, 2); },
  archway(g) { rect(g, 0, 0, 16, 16, 3); rect(g, 0, 5, 16, 1, 0); rect(g, 9, 0, 1, 5, 0); rect(g, 4, 6, 1, 10, 0); rect(g, 0, 12, 16, 1, 2); px(g, 12, 9, 2); px(g, 1, 2, 2); },
  // a broken wall: its jagged top (alone, a low wall on the ground) and a full course under a higher top
  ruintop(g) {
    const top = [7, 6, 6, 5, 6, 8, 9, 9, 7, 5, 4, 4, 5, 7, 8, 7];
    for (let x = 0; x < 16; x++) { rect(g, x, top[x], 1, 16 - top[x], 2); px(g, x, top[x], 1); px(g, x, top[x] + 1, 3); }
    rect(g, 0, 11, 16, 1, 1); rect(g, 5, 12, 1, 4, 1); rect(g, 12, 12, 1, 4, 1); rect(g, 9, 6, 1, 5, 1); rect(g, 0, 15, 16, 1, 1);
  },
  ruincourse(g) { rect(g, 0, 0, 16, 16, 2); for (const y of [4, 10, 15]) rect(g, 0, y, 16, 1, 1); rect(g, 0, 5, 16, 1, 3); rect(g, 0, 11, 16, 1, 3); rect(g, 3, 0, 1, 4, 1); rect(g, 10, 5, 1, 5, 1); rect(g, 6, 11, 1, 4, 1); px(g, 13, 7, 1); },
  rubble(g) { disc(g, 5, 11, 4, 1); disc(g, 5, 10.5, 3.2, 2); disc(g, 11, 12, 3.5, 1); disc(g, 11, 11.5, 2.7, 2); disc(g, 8, 6.5, 3.2, 1); disc(g, 8, 6, 2.5, 2); px(g, 4, 9, 3); px(g, 10, 10, 3); px(g, 7, 5, 3); },
  pot(g) { disc(g, 8, 10, 5.5, 1); disc(g, 8, 9.8, 4.6, 2); rect(g, 5, 3, 6, 3, 1); rect(g, 6, 4, 4, 1, 2); px(g, 6, 8, 3); px(g, 7, 7, 3); },
  // dungeon
  wall(g) { rect(g, 0, 0, 16, 16, 2); for (let y = 0; y < 16; y += 4) { rect(g, 0, y, 16, 1, 1); const o = (y / 4) % 2 ? 4 : 0; for (let x = o; x < 16; x += 8) rect(g, x, y, 1, 4, 1); } speck(g, 51, 5, 3); },
  // ruins (R1): weathered stones on the region's ground, some fallen away; flagstones with grass in the seams
  ruinwall(g) {
    rect(g, 0, 0, 16, 16, 0);
    // four big weathered stones, set a little askew, the ground between them
    for (const [x, y, w, h] of [[0, 0, 8, 7], [9, 1, 7, 6], [1, 8, 7, 7], [9, 9, 6, 6]]) {
      rect(g, x, y, w, h, 1); rect(g, x, y, w - 1, h - 1, 2); rect(g, x + 1, y, w - 3, 1, 3); px(g, x, y, 0);
    }
    px(g, 3, 4, 1); px(g, 12, 11, 1); px(g, 8, 7, 1); px(g, 15, 0, 1);
  },
  ruinfloor(g) {
    rect(g, 0, 0, 16, 16, 2);
    rect(g, 0, 0, 16, 1, 1); rect(g, 0, 0, 1, 16, 1); rect(g, 8, 0, 1, 8, 1); rect(g, 0, 8, 16, 1, 1); rect(g, 5, 8, 1, 8, 1);
    for (let x = 9; x < 16; x += 2) px(g, x, 8, 3); px(g, 10, 7, 3); px(g, 13, 9, 3); px(g, 0, 4, 3); px(g, 0, 12, 3); px(g, 1, 11, 3);
    rect(g, 12, 12, 4, 4, 0); px(g, 12, 12, 1); px(g, 13, 13, 3); px(g, 15, 12, 3);
    px(g, 3, 3, 1); px(g, 11, 4, 1);
  },
  floor(g) { rect(g, 0, 0, 16, 16, 0); rect(g, 0, 0, 16, 1, 1); rect(g, 0, 0, 1, 16, 1); px(g, 4, 4, 2); px(g, 11, 10, 2); },
  block(g) {
    rect(g, 0, 0, 16, 16, 2); rect(g, 0, 15, 16, 1, 1); rect(g, 15, 0, 1, 16, 1); rect(g, 0, 0, 16, 1, 3); rect(g, 0, 0, 1, 16, 3);
    rect(g, 3, 3, 10, 10, 1); rect(g, 4, 4, 8, 8, 2); rect(g, 4, 4, 8, 1, 3);
  },
  hole(g) { rect(g, 0, 0, 16, 16, 1); rect(g, 1, 1, 14, 3, 2); for (let i = 0; i < 16; i += 3) px(g, i, 15, 2); },
  ice(g) { rect(g, 0, 0, 16, 16, 3); rect(g, 0, 15, 16, 1, 2); for (let i = 0; i < 5; i++) px(g, 3 + i, 9 - i, 2); for (let i = 0; i < 3; i++) px(g, 10 + i, 13 - i, 2); },
  conv(g, f) { rect(g, 0, 0, 16, 16, 1); for (let k = 0; k < 2; k++) { const y0 = ((k * 8 + (f ? 4 : 0)) % 16); for (let i = 0; i < 4; i++) { rect(g, 4 + i, y0 + i, 1, 1, 3); rect(g, 11 - i, y0 + i, 1, 1, 3); } } rect(g, 0, 0, 2, 16, 2); rect(g, 14, 0, 2, 16, 2); },
  crystalUp(g) { rect(g, 0, 0, 16, 16, 1); rect(g, 1, 1, 14, 14, 2); rect(g, 3, 3, 10, 10, 3); rect(g, 5, 5, 6, 6, 2); },
  crystalDown(g) { rect(g, 0, 0, 16, 16, 0); rect(g, 2, 2, 12, 12, 1); for (let i = 2; i < 14; i += 3) { px(g, i, 7, 2); px(g, 7, i, 2); } },
  crystal(g) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 8); if (d < 7) px(g, x, y, d < 5 ? (x < 8 ? 3 : 2) : 1); } },
  dark(g) { rect(g, 0, 0, 16, 16, 1); },
  brazier(g) { rect(g, 4, 9, 8, 6, 1); rect(g, 5, 10, 6, 4, 2); disc(g, 8, 6, 3.6, 2); disc(g, 8, 6.5, 2.2, 3); },
  black(g) { rect(g, 0, 0, 16, 16, 1); },
  // locked vault door: heavy planks with a keyhole plate
  lockdoor(g) { rect(g, 0, 0, 16, 16, 1); rect(g, 1, 1, 14, 14, 2); for (let x = 1; x < 15; x += 4) rect(g, x, 1, 1, 14, 1); rect(g, 5, 5, 6, 7, 3); rect(g, 7, 7, 2, 2, 1); rect(g, 7, 9, 2, 2, 1); },
  // shutter: iron bars
  shutter(g) { rect(g, 0, 0, 16, 16, 1); for (let x = 1; x < 16; x += 3) rect(g, x, 0, 2, 16, 3); rect(g, 0, 3, 16, 2, 2); rect(g, 0, 11, 16, 2, 2); },
};
function wideDoor(g, cx) {
  rect(g, 0, 0, 16, 16, 2); for (let i = 0; i < 16; i++) px(g, i, 15, 1);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - 10; if (dx * dx + dy * dy <= 90 || (y >= 10 && Math.abs(dx) <= 11)) px(g, x, y, 1); }
}
function watcherArt(g, up) {
  rect(g, 2, 13, 12, 3, 1); rect(g, 3, 13, 10, 2, 3);
  for (let y = 7; y < 14; y++) { const h = 3 + ((y - 7) >> 1); rect(g, 7 - h, y, 2 * h + 2, 1, 1); rect(g, 8 - h, y, 2 * h, 1, 2); }
  disc(g, 8, 5, 4.6, 1); disc(g, 8, 5, 3.6, 2); rect(g, 6, 4, 4, 4, 1);
  if (up) { px(g, 6, 5, 3); px(g, 9, 5, 3); px(g, 6, 6, 3); px(g, 9, 6, 3); } else { rect(g, 6, 6, 1, 1, 2); rect(g, 9, 6, 1, 1, 2); }
  rect(g, 7, 10, 2, 2, 3); px(g, 8, 12, 1); px(g, 5, 2, 3); px(g, 4, 3, 3);
}
G.PAINT = PAINT;

// Tile kinds -> painter + palette role. role picks [ground, ...triple].
G.TILEART = {
  ground: ['ground', 'flora'], sand: ['sand', 'sand'], flowers: ['flowers', 'accent'], tree: ['tree', 'flora'], bush: ['bush', 'flora'],
  thicket: ['thicket', 'flora'], rock: ['rock', 'stone'], boulder: ['boulder', 'stone'], lightrock: ['lightrock', 'stone'], cracked: ['cracked', 'stone'],
  water: ['water', 'water'], chasm: ['chasm', 'stone'], bridge: ['bridge', 'wood'], dock: ['dock', 'wood'], door: ['door', 'stone'], doorL: ['doorL', 'stone'], doorR: ['doorR', 'stone'],
  stairs: ['stairs', 'stone'], grave: ['grave', 'stone'], statue: ['statue', 'stone'], watcher: ['watcher', 'stone'], watcherup: ['watcherup', 'stone'], post: ['post', 'wood'], entrance: ['entrance', 'stone'], pot: ['pot', 'wood'],
  lintel: ['lintel', 'ruinstone'], lintelend: ['lintelend', 'ruinstone'], colshaft: ['colshaft', 'ruinstone'], colbase: ['colbase', 'ruinstone'],
  archshade: ['archshade', 'ruinstone'], archway: ['archway', 'ruinstone'], rubble: ['rubble', 'ruinstone'], ruintop: ['ruintop', 'ruinstone'], ruincourse: ['ruincourse', 'ruinstone'],
  black: ['black', 'stone'], brazier: ['brazier', 'accent'],
  wall: ['wall', 'wall'], floor: ['floor', 'floor'], block: ['block', 'block'], dwater: ['water', 'water'], hole: ['hole', 'floor'], ice: ['ice', 'water'],
  conv: ['conv', 'floor'], crystalUp: ['crystalUp', 'block'], crystalDown: ['crystalDown', 'floor'], crystal: ['crystal', 'water'], dstatue: ['statue', 'block'], dstairs: ['stairs', 'floor'], lockdoor: ['lockdoor', 'block'], shutter: ['shutter', 'block'],
};

const tileCache = new Map();
const spriteCache = new Map();
G.clearCaches = function () { tileCache.clear(); spriteCache.clear(); glyphCache.clear(); tinyCache.clear(); if (HH.world && HH.world.clearScreenCache) HH.world.clearScreenCache(); };

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && !HH.forceDomCanvas) { try { return new OffscreenCanvas(w, h); } catch (e) { /* fallthrough */ } }
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
G.makeCanvas = makeCanvas;

function paintIndexed(idx, cols, w, h, flipX, rot) {
  const cv = makeCanvas(w, h);
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const img = cx.createImageData(w, h);
  const rgb = cols.map(c => {
    if (!c) return null;
    const hex = C(c);
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sx = flipX ? w - 1 - x : x, sy = y;
      if (rot === 1) { sx = y; sy = w - 1 - x; }        // rotate 90 cw (square only)
      if (rot === 2) { sx = w - 1 - x; sy = h - 1 - y; }
      if (rot === 3) { sx = h - 1 - y; sy = x; }
      const v = idx[sy * w + sx];
      const col = rgb[v];
      if (!col) continue;
      const o = (y * w + x) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  cx.putImageData(img, 0, 0);
  cv.pixels = img; // kept so the modern renderer can repaint it without reading the canvas back
  return cv;
}

// palette: {ground, roles...}; frame for animated tiles.
G.tile = function (kind, pal, frame, rot) {
  const key = kind + '|' + (pal.name || pal.ground + pal.flora) + '|' + (frame || 0) + '|' + (rot || 0);
  let cv = tileCache.get(key);
  if (cv) return cv;
  const art = G.TILEART[kind] || G.TILEART.ground;
  const g = grid();
  PAINT[(pal.ruin && G.RUINART[kind]) || art[0]](g, frame || 0);
  const tri = pal[art[1]] || pal.stone || ['k', 'g3', 'g1'];
  cv = paintIndexed(g, [pal.ground, tri[0], tri[1], tri[2]], 16, 16, false, rot || 0);
  tileCache.set(key, cv);
  return cv;
};
// give each palette object a stable cache name
Object.keys(G.BIOMES).forEach(k => { G.BIOMES[k].name = 'b_' + k; });
// Ruins (R1): a palette from the region's own: its ground about the stones, weathered stone, moss.
// RUINSTONE: the stone of each region's ruins (dark, mid, light)
G.RUINSTONE = { desert: ['s4', 's3', 's1'], volcano: ['g4', 'g3', 'g2'], summit: ['g4', 'n3', 'n1'], swamp: ['l4', 'g3', 'g2'], graveyard: ['g4', 'g2', 'v1'], highland: ['s5', 's3', 's2'] };
for (const [k, b] of Object.entries(G.BIOMES)) { b.ruinstone = G.RUINSTONE[k] || ['g4', 'g2', 'g1']; } // the archway on the land
const ruinPals = {};
G.ruinPal = function (biome) {
  if (ruinPals[biome]) return ruinPals[biome];
  const b = G.BIOMES[biome] || G.BIOMES.meadow, st = G.RUINSTONE[biome] || ['g4', 'g2', 'g1'];
  const p = { name: 'ruin_' + biome, ruin: biome, ground: b.ground, wall: st, floor: [st[0], st[2], b.flora[1]], block: st, water: b.water,
    flora: b.flora, stone: st, wood: b.wood, accent: b.accent, sand: b.sand };
  return (ruinPals[biome] = p);
};
G.RUINART = { wall: 'ruinwall', floor: 'ruinfloor' };
G.DPAL.forEach((p, i) => { p.name = 'd_' + i; p.flora = p.floor; p.stone = p.wall; p.wood = p.block; p.accent = ['r3', 'o1', 'y1']; p.sand = p.floor; });

// ---------- sprites ----------
G.SPR = {}; // name -> {w,h,idx}
G.defSprite = function (name, rows, opts) {
  opts = opts || {};
  let r = rows.trim().split(/\s+/);
  if (opts.mirror) r = r.map(s => s + s.split('').reverse().join(''));
  const h = r.length, w = r[0].length;
  const idx = new Uint8Array(w * h);
  r.forEach((row, y) => { for (let x = 0; x < w; x++) { const ch = row[x]; idx[y * w + x] = (ch === '.' || !ch) ? 0 : ch.charCodeAt(0) - 48; } });
  G.SPR[name] = { w, h, idx };
};
// Procedural sprite: painter(g, P) draws into a w*h index grid with helpers P.
G.defPaint = function (name, painter, w, h) {
  w = w || 16; h = h || 16;
  const idx = new Uint8Array(w * h);
  const P = {
    px: (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) idx[y * w + x] = c; },
    rect: (x0, y0, rw, rh, c) => { for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) P.px(x, y, c); },
    disc: (cx, cy, r, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy <= r * r) idx[y * w + x] = c; } },
    ell: (cx, cy, rx, ry, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) idx[y * w + x] = c; } },
    line: (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) P.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); },
    outline: (c) => { const src = idx.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (src[y * w + x]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && src[ny * w + nx] && src[ny * w + nx] !== c) { idx[y * w + x] = c; break; } } } },
    mirror: () => { for (let y = 0; y < h; y++) for (let x = 0; x < w / 2; x++) idx[y * w + (w - 1 - x)] = idx[y * w + x]; },
    w, h,
  };
  painter(P);
  G.SPR[name] = { w, h, idx };
};
G.paintIndexed = (...a) => paintIndexed(...a);
G.sprite = function (name, pal, flipX, rot) {
  const key = name + '|' + pal + '|' + (flipX ? 1 : 0) + '|' + (rot || 0);
  let cv = spriteCache.get(key);
  if (cv) return cv;
  const s = G.SPR[name];
  if (!s) return null;
  const p = G.PAL[pal] || pal;
  cv = paintIndexed(s.idx, Array.isArray(p) ? p : G.PAL.gray, s.w, s.h, flipX, rot || 0);
  spriteCache.set(key, cv);
  return cv;
};
// Hooks for the modern renderer: G.capture records draws instead of painting them, and
// G.drawHi / G.textHi / G.fillHi replace the pixel versions on the high-resolution canvas.
G.draw = function (ctx, name, x, y, pal, flipX, rot) {
  if (G.capture) { G.capture.push({ k: 'd', name, x, y, pal, flipX, rot: rot || 0, a: ctx.globalAlpha }); return; }
  if (G.R > 1 && G.drawHi && G.drawHi(ctx, name, x, y, pal, flipX, rot)) return;
  const cv = G.sprite(name, pal, flipX, rot);
  if (cv) ctx.drawImage(cv, Math.round(x), Math.round(y));
};

// ---------- pixel font (original 5x7 glyphs) ----------
const FONT = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 11110 10001 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 11110 10000 10000 10000 11111', F: '11111 10000 11110 10000 10000 10000 10000',
  G: '01111 10000 10000 10111 10001 10001 01111', H: '10001 10001 11111 10001 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111',
  J: '00111 00010 00010 00010 10010 10010 01100', K: '10001 10010 11100 10010 10001 10001 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10010 10001 10001',
  S: '01111 10000 01110 00001 00001 10001 01110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 01010 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 01010 00100 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00010 00100 01000 10000 10000 11111',
  0: '01110 10011 10101 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 01100 00100 01000', '!': '00100 00100 00100 00100 00100 00000 00100',
  '?': '01110 10001 00010 00100 00100 00000 00100', "'": '00100 00100 01000 00000 00000 00000 00000', '-': '00000 00000 00000 01110 00000 00000 00000',
  ':': '00000 01100 01100 00000 01100 01100 00000', '/': '00001 00010 00010 00100 01000 01000 10000', '(': '00010 00100 01000 01000 01000 00100 00010',
  ')': '01000 00100 00010 00010 00010 00100 01000', '+': '00000 00100 00100 11111 00100 00100 00000', '%': '11001 11010 00010 00100 01000 01011 10011',
  '"': '01010 01010 00000 00000 00000 00000 00000', '=': '00000 00000 11111 00000 11111 00000 00000', '<': '00010 00100 01000 10000 01000 00100 00010',
  '>': '01000 00100 00010 00001 00010 00100 01000', '#': '01010 11111 01010 01010 11111 01010 00000', '*': '00000 10101 01110 11111 01110 10101 00000',
  '_': '00000 00000 00000 00000 00000 00000 11111', '@': '01110 10001 10111 10101 10111 10000 01111',
  '^': '00100 01110 10101 00100 00100 00100 00100', '~': '00100 00100 00100 00100 10101 01110 00100', // arrows up/down used in menus
  '{': '00010 00110 01110 11110 01110 00110 00010', '}': '01000 01100 01110 01111 01110 01100 01000', // left/right triangles
  '$': '00100 01110 11011 10001 11011 01110 00100', // shell icon glyph
  '&': '01010 11111 11111 11111 01110 00100 00000', // heart glyph
};
const glyphCache = new Map();
G.glyph = function (ch, col) {
  const key = ch + col;
  let cv = glyphCache.get(key);
  if (cv) return cv;
  const rows = FONT[ch];
  if (!rows) return null;
  const idx = new Uint8Array(6 * 8);
  rows.split(' ').forEach((r, y) => { for (let x = 0; x < 5; x++) if (r[x] === '1') idx[y * 6 + x] = 1; });
  cv = paintIndexed(idx, [null, col], 6, 8);
  glyphCache.set(key, cv);
  return cv;
};
G.text = function (ctx, str, x, y, col, maxW) { // maxW (optional): Blocky closes letters up to fit
  col = col || 'w';
  if (G.capture) { G.capture.push({ k: 't', str, x, y, col }); return; }
  if (G.R > 1 && G.textHi) { G.textHi(ctx, str, x, y, col); return; }
  str = String(str).toUpperCase();
  for (const line of str.split('\n')) {
    // Blocky's wider letters close up, down to Classic's 6, when a line would run off the screen
    let adv = G.adv, lx = x;
    if (adv > 6 && line.length) {
      const w = line.length * adv;
      if (lx < 0) { const mid = lx + w / 2; adv = Math.max(6, Math.floor(252 / line.length)); lx = Math.round(mid - line.length * adv / 2); } // centred and too wide
      else if (lx + w > Math.min(254, maxW ? lx + maxW : 254)) adv = Math.max(6, Math.floor((Math.min(254, maxW ? lx + maxW : 254) - lx) / line.length));
    }
    let cx = lx;
    for (const ch of line) {
      if (ch !== ' ') { const g = G.glyph(ch, col); if (g) ctx.drawImage(g, cx, y); }
      cx += adv;
    }
    y += 10;
  }
};
G.adv = 6; // letter advance: 7 for Blocky's bold font
G.textW = (str) => String(str).length * G.adv;
G.textC = function (ctx, str, cx, y, col) { G.text(ctx, str, Math.round(cx - G.textW(str) / 2), y, col); };
G.wrap = function (str, maxChars) {
  const out = [];
  String(str).split('\n').forEach(para => {
    let line = '';
    para.split(' ').forEach(w => {
      if ((line + (line ? ' ' : '') + w).length > maxChars) { if (line) out.push(line); line = w; }
      else line += (line ? ' ' : '') + w;
    });
    out.push(line);
  });
  return out;
};
G.fillRect = function (ctx, x, y, w, h, col) {
  if (G.capture) { G.capture.push({ k: 'r', x, y, w, h, col, a: ctx.globalAlpha }); return; }
  if (G.R > 1 && G.fillHi && G.fillHi(ctx, x, y, w, h, col)) return;
  ctx.fillStyle = C(col); ctx.fillRect(x, y, w, h);
};
G.col = C;

// ---------- tiny 3x5 font (original glyphs) for key names in the HUD and the badges ----------
const TINY = {
  A: '010 101 111 101 101', B: '110 101 110 101 110', C: '011 100 100 100 011', D: '110 101 101 101 110', E: '111 100 110 100 111',
  F: '111 100 110 100 100', G: '011 100 101 101 011', H: '101 101 111 101 101', I: '111 010 010 010 111', J: '001 001 001 101 010',
  K: '101 101 110 101 101', L: '100 100 100 100 111', M: '101 111 111 101 101', N: '110 101 101 101 101', O: '010 101 101 101 010',
  P: '110 101 110 100 100', Q: '010 101 101 110 011', R: '110 101 110 101 101', S: '011 100 010 001 110', T: '111 010 010 010 010',
  U: '101 101 101 101 111', V: '101 101 101 101 010', W: '101 101 111 111 101', X: '101 101 010 101 101', Y: '101 101 010 010 010',
  Z: '111 001 010 100 111', 0: '111 101 101 101 111', 1: '010 110 010 010 111', 2: '110 001 010 100 111', 3: '110 001 010 001 110',
  4: '101 101 111 001 001', 5: '111 100 110 001 110', 6: '011 100 111 101 111', 7: '111 001 010 010 010', 8: '111 101 111 101 111',
  9: '111 101 111 001 110', '-': '000 000 111 000 000', '/': '001 001 010 100 100', '+': '000 010 111 010 000', '.': '000 000 000 000 010',
  "'": '010 010 000 000 000', '^': '010 111 010 010 010', '~': '010 010 010 111 010', '{': '000 010 111 010 000', '}': '000 010 111 010 000',
};
const tinyCache = new Map();
function tinyGlyph(ch, col) {
  const key = ch + col;
  let cv = tinyCache.get(key);
  if (cv) return cv;
  const rows = TINY[ch];
  if (!rows) return null;
  const idx = new Uint8Array(4 * 5);
  rows.split(' ').forEach((r, y) => { for (let x = 0; x < 3; x++) if (r[x] === '1') idx[y * 4 + x] = 1; });
  cv = paintIndexed(idx, [null, col], 4, 5);
  tinyCache.set(key, cv);
  return cv;
}
// widths: the pixel fonts are fixed-pitch; the modern renderer's text is measured
let measureCtx = null;
const measure = (str, font) => { if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d'); measureCtx.font = font; return measureCtx.measureText(String(str).toUpperCase()).width; };
const TINY_HI = '800 5.6px "Trebuchet MS", "Segoe UI", system-ui, sans-serif', TEXT_HI = '700 7.4px "Trebuchet MS", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
G.tinyW = (str) => (G.R > 1 && HH.hasDOM ? Math.ceil(measure(str, TINY_HI)) : Math.max(0, String(str).length * 4 - 1));
G.capTextW = (str) => (G.R > 1 && HH.hasDOM ? Math.ceil(measure(str, TEXT_HI)) : G.textW(str));
// 3x5 letters at 4px a character; the modern renderer draws them as small vector text in the same box
G.tiny = function (ctx, str, x, y, col) {
  str = String(str).toUpperCase();
  if (G.R > 1) {
    ctx.save(); ctx.font = TINY_HI; ctx.textBaseline = 'top'; ctx.fillStyle = C(col);
    ctx.fillText(str, x, y - 0.6, G.tinyW(str) + 0.5); ctx.restore(); return;
  }
  let cx = x;
  for (const ch of str) { if (ch !== ' ') { const g = tinyGlyph(ch, col); if (g) ctx.drawImage(g, cx, y); } cx += 4; }
};
// outline of a box: crisp 1px lines in pixel art, a thin rounded line in the modern renderer
function frame(ctx, x, y, w, h, col, fill, r) {
  if (G.R > 1) {
    ctx.save(); ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x + 0.3, y + 0.3, w - 0.6, h - 0.6, r == null ? 1.6 : r); else ctx.rect(x + 0.3, y + 0.3, w - 0.6, h - 0.6);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = 0.6; ctx.strokeStyle = C(col); ctx.stroke(); ctx.restore(); return;
  }
  ctx.fillStyle = C('k'); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C(col); ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
}
G.frame = frame;
// A key on screen: its name in a box. y is the text's top, as for G.text. Returns the width.
G.keycap = function (ctx, label, x, y, col) {
  const w = G.capTextW(label) + 4;
  frame(ctx, x - 1, y - 2, w + 1, 11, col || 'y1', G.R > 1 ? 'rgba(24,32,52,0.85)' : null);
  G.text(ctx, label, x + 2, y, col || 'y1');
  return w + 1;
};
// A row of [keys, joiner, what] entries centred on cx: keys in boxes, the action beside them in a dim colour
G.keyRowW = function (items, gap) {
  gap = gap == null ? 10 : gap;
  return items.reduce((s, [ks, j, w]) => s + ks.reduce((a, k) => a + G.capTextW(k) + 5, 0) + Math.max(0, ks.length - 1) * (G.capTextW(j) + 2) + (w ? 3 + G.capTextW(w) : 0), 0) + gap * (items.length - 1);
};
G.keyRow = function (ctx, items, cx, y, gap) {
  gap = gap == null ? 10 : gap;
  let x = Math.round(cx - G.keyRowW(items, gap) / 2);
  for (const [ks, j, w] of items) {
    ks.forEach((k, n) => {
      x += G.keycap(ctx, k, x, y);
      if (n < ks.length - 1) { x += 1; G.text(ctx, j, x, y, 'g3'); x += G.capTextW(j) + 1; }
    });
    if (w) { G.text(ctx, w, x + 3, y, 'g2'); x += 3 + G.capTextW(w); }
    x += gap;
  }
};
// Badges for a save's quest (only past the first quest).
G.BADGES = {
  q2: { t: 'SECOND QUEST', col: 'r1', fill: 'rgba(90,20,36,0.75)', icon: 'two' },
  cq: { t: 'CUSTOM QUEST', col: 'p1', fill: 'rgba(54,32,94,0.75)', icon: 'die' },
};
G.badgesFor = (save) => save && save.custom ? ['cq'] : save && save.quest === 2 ? ['q2'] : [];
G.badgeW = (k) => G.tinyW(G.BADGES[k].t) + 14;
function badgeIcon(ctx, kind, x, y, col) {
  ctx.fillStyle = C(col);
  if (G.R > 1) {
    const cx = x + 2.5, cy = y + 2.5;
    ctx.save(); ctx.strokeStyle = C(col); ctx.lineWidth = 0.7; ctx.beginPath();
    if (kind === 'diamond') { ctx.moveTo(cx, cy - 2.4); ctx.lineTo(cx + 2.4, cy); ctx.lineTo(cx, cy + 2.4); ctx.lineTo(cx - 2.4, cy); ctx.closePath(); ctx.stroke(); }
    else if (kind === 'star') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i & 1 ? 0.9 : 2.8; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
    else if (kind === 'two') { ctx.fillRect(cx - 1.7, cy - 2.2, 1.1, 4.4); ctx.fillRect(cx + 0.6, cy - 2.2, 1.1, 4.4); }
    else if (kind === 'die') { ctx.rect(cx - 2.2, cy - 2.2, 4.4, 4.4); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 0.7, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore(); return;
  }
  const px = (a, b) => ctx.fillRect(x + a, y + b, 1, 1);
  if (kind === 'diamond') { px(2, 0); px(1, 1); px(3, 1); px(0, 2); px(4, 2); px(1, 3); px(3, 3); px(2, 4); }
  else if (kind === 'star') { px(2, 0); px(2, 1); px(0, 2); px(1, 2); px(2, 2); px(3, 2); px(4, 2); px(2, 3); px(2, 4); px(1, 1); px(3, 1); px(1, 3); px(3, 3); }
  else if (kind === 'two') { for (let b = 0; b < 5; b++) { px(1, b); px(3, b); } }
  else if (kind === 'die') { for (let a = 0; a < 5; a++) { px(a, 0); px(a, 4); px(0, a); px(4, a); } px(2, 2); }
}
// y is the badge's top; 9px tall. Returns the width.
G.badge = function (ctx, k, x, y, dim) {
  const B = G.BADGES[k], w = G.badgeW(k);
  ctx.save();
  if (dim) ctx.globalAlpha = 0.35;
  if (G.R > 1 && B.glow && !dim) { ctx.shadowColor = B.glow; ctx.shadowBlur = 3; }
  frame(ctx, x, y, w, 9, B.col, G.R > 1 ? B.fill : null, 4.5);
  ctx.shadowBlur = 0;
  badgeIcon(ctx, B.icon, x + 3, y + 2, B.col);
  G.tiny(ctx, B.t, x + 10, y + 2, B.col === 's1' ? 'w' : B.col);
  ctx.restore();
  return w;
};

// ---------- canvases and layout ----------
G.init = function () {
  G.screen = document.getElementById('screen');
  G.msgCanvas = document.getElementById('msg');
  G.ctx = G.screen.getContext('2d', { alpha: true }); // transparent play area lets the modern renderer show through
  G.mctx = G.msgCanvas.getContext('2d', { alpha: false });
  G.ctx.imageSmoothingEnabled = false;
  G.mctx.imageSmoothingEnabled = false;
  G.layout();
  window.addEventListener('resize', G.layout);
  window.addEventListener('orientationchange', () => setTimeout(G.layout, 50));
};

HH.layout = { mode: 'desktop', hudH: 64, hudFrac: 64 / 240, scale: 1 };
G.isTouch = function () {
  if (HH.options && HH.options.controls === 'touch') return true;
  if (HH.options && HH.options.controls === 'keys') return false;
  try { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0; } catch (e) { return false; }
};

G.layout = function () {
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const touch = G.isTouch();
  const landscape = W > H;
  const L = HH.layout;
  const pad = document.getElementById('pad');
  const st = G.screen.style, ms = G.msgCanvas.style;
  // pick the largest scale whose device-pixel size is an integer multiple
  const fit = (availW, availH, gw, gh) => {
    let k = Math.floor(Math.min(availW / gw, availH / gh) * dpr);
    if (k >= 1) return k / dpr;
    return Math.min(availW / gw, availH / gh);
  };
  let s;
  if (touch && landscape) {
    L.mode = 'landscape'; L.hudH = 0;
    const side = Math.max(150, W * 0.2);
    s = fit(W - side * 2, H, 256, 176);
    if (s * 176 < H * 0.85) s = Math.min((W - side * 2) / 256, H / 176); // fill more height on landscape
    setCanvas(256, 176);
    const cw = 256 * s, ch = 176 * s;
    place(st, (W - cw) / 2, (H - ch) / 2, cw, ch);
    ms.display = 'none';
    pad.style.display = 'block';
    pad.className = 'land' + zonesClass();
    place(pad.style, 0, 0, W, H);
    placePadLand(W, H, (W - cw) / 2);
  } else if (touch) {
    L.mode = 'portrait'; L.hudH = 64;
    const padMin = Math.max(200, H * 0.3);
    s = Math.min(W / 256, (H - padMin) / 272); // full width (spec), may be fractional
    setCanvas(256, 240);
    const cw = 256 * s, ch = 240 * s, mh = 32 * s;
    const top = Math.max(0, Math.min(8, (H - padMin - ch - mh) / 2));
    place(st, (W - cw) / 2, top, cw, ch);
    ms.display = 'block';
    place(ms, (W - cw) / 2, top + ch, cw, mh);
    pad.style.display = 'block';
    pad.className = 'port' + zonesClass();
    const py = top + ch + mh;
    place(pad.style, 0, py, W, H - py);
    placePadPort(W, H - py);
  } else {
    L.mode = 'desktop'; L.hudH = 64;
    s = fit(W - 16, H - 16, 256, 240 + 32);
    setCanvas(256, 240);
    const cw = 256 * s, ch = 240 * s, mh = 32 * s;
    // keyboard players get a strip of keys under the game when there is room for it
    const kb = HH.keybar, barH = kb ? kb.height() : 0, free = H - ch - mh;
    const bar = !!kb && kb.wanted() && free >= barH + 8;
    const top = Math.max(0, bar ? (free - barH) / 2 : free / 2);
    place(st, (W - cw) / 2, top, cw, ch);
    ms.display = 'block';
    place(ms, (W - cw) / 2, top + ch, cw, mh);
    pad.style.display = 'none';
    if (kb) kb.place(bar, top + ch + mh + 6, W);
  }
  if (HH.input && HH.input.drawZones) HH.input.drawZones();
  if (L.mode !== 'desktop' && HH.keybar) HH.keybar.place(false);
  L.scale = s;
  L.hudFrac = L.hudH / (L.hudH + 176);
  HH.hudH = L.hudH;
  G.ctx.imageSmoothingEnabled = G.R > 1;
  if (HH.state && HH.render) HH.render();
};
// G.R: backing pixels per game pixel. 1 for classic pixel art, 4 for the modern renderer.
G.R = 1;
G.wantR = () => (HH.hd && HH.hd.wanted && HH.hd.wanted() ? 4 : 1);
function setCanvas(w, h) {
  const R = G.R = G.wantR();
  if (G.screen.width !== w * R || G.screen.height !== h * R) { G.screen.width = w * R; G.screen.height = h * R; }
  if (G.msgCanvas.width !== 256 * R || G.msgCanvas.height !== 32 * R) { G.msgCanvas.width = 256 * R; G.msgCanvas.height = 32 * R; }
  for (const [c, cx] of [[G.screen, G.ctx], [G.msgCanvas, G.mctx]]) {
    cx.setTransform(R, 0, 0, R, 0, 0);
    cx.imageSmoothingEnabled = R > 1;
    c.style.imageRendering = R > 1 ? 'auto' : '';
  }
  G.logicalH = h;
}
function place(st, x, y, w, h) { st.left = Math.round(x) + 'px'; st.top = Math.round(y) + 'px'; st.width = Math.round(w) + 'px'; st.height = Math.round(h) + 'px'; }
function placePadPort(W, H) {
  const z = document.getElementById('dpadZone').style;
  place(z, 0, 34, W * 0.5, H - 34);
  HH.layout.zone = { x: W * 0.5, y: 34, w: W * 0.5, h: H - 34 }; // the button side, under the pills
  const b = Math.max(60, Math.min(80, W * 0.17));
  const bx = W - 16 - b, by = 34 + (H - 34) / 2 - b / 2;
  placeBtn('A', bx, by - b * 0.35, b);
  placeBtn('B', bx - b * 1.15, by + b * 0.35, b);
  placeBtn('C', bx - b * 0.3, by - b * 1.25, Math.max(56, b * 0.8));
  placePill('start', W / 2 - 42, 6);
}
function placePadLand(W, H, side) {
  const z = document.getElementById('dpadZone').style;
  place(z, 0, H * 0.25, side, H * 0.75);
  HH.layout.zone = { x: W - side, y: 40, w: side, h: H - 40 }; // the right panel, under START
  const b = Math.max(56, Math.min(76, side * 0.36));
  const cx = W - side / 2;
  placeBtn('A', cx + b * 0.05, H * 0.55 - b / 2, b);
  placeBtn('B', cx - b * 1.1, H * 0.55 + b * 0.25, b);
  placeBtn('C', cx - b * 0.5, H * 0.55 - b * 1.45, Math.max(56, b * 0.8));
  placePill('start', W - 92, 8);
}
function zonesClass() { return HH.options && HH.options.touchStyle === 'zones' ? ' zones' : ''; }
function placeBtn(k, x, y, size) { const el = document.querySelector(`[data-btn="${k}"]`); if (el) place(el.style, x, y, size, size); }
function placePill(k, x, y) { const el = document.querySelector(`[data-btn="${k}"]`); if (el) place(el.style, x, y, 84, 26); }

})(globalThis.HH = globalThis.HH || {});

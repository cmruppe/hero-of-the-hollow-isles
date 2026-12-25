// More vault room layouts (Phase 11), all original, in the same 12x7 format as 63_vaults.js, and the
// checker every layout must pass: its doorway tiles are floor, and all its walkable tiles join up, so
// every doorway reaches every other one and nothing (foe, key or treasure) sits in a sealed pocket.
// Sets: QS.ROOMSETS.plain (blocks and statues), water, holes, ice, belts, mixed, item (layouts that
// favour one item, always with a way around on foot), arena (open middles for guardians).
(function (HH) {
'use strict';
const QS = HH.quests, T = QS.TEMPLATES;

const ADD = {
  // ---- blocks ----
  gallery:   ['____________', '_B_B_B_B_B__', '____________', '____________', '____________', '__B_B_B_B_B_', '____________'],
  alcoves:   ['BB__B__B__BB', '____________', '____________', '____________', '____________', '____________', 'BB__B__B__BB'],
  quads:     ['____________', '_BB__BB__BB_', '_BB______BB_', '____________', '_BB______BB_', '_BB__BB__BB_', '____________'],
  spiral:    ['____________', '_BBBBBBBBB__', '_B_______B__', '_B_BBBB__B__', '_B______BB__', '_BBBB_______', '____________'],
  arches:    ['____________', '__BBB__BBB__', '__B______B__', '____________', '__B______B__', '__BBB__BBB__', '____________'],
  comb:      ['____________', '_B__B__B__B_', '_B__B__B__B_', '____________', '____________', '____________', '____________'],
  teeth:     ['____________', '____________', '____________', '____________', '_B__B__B__B_', '_B__B__B__B_', '____________'],
  stagger:   ['____________', '_B___B___B__', '___B___B___B', '____________', '_B___B___B__', '___B___B___B', '____________'],
  chevron:   ['____________', '_B________B_', '__B______B__', '___B____B___', '____B__B____', '____________', '____________'],
  frame:     ['____________', '_BBBB__BBBB_', '_B________B_', '____________', '_B________B_', '_BBBB__BBBB_', '____________'],
  hourglass: ['____________', '_BBB____BBB_', '___BB__BB___', '____________', '___BB__BB___', '_BBB____BBB_', '____________'],
  plus:      ['____________', '_____BB_____', '_____BB_____', '___BBBBBB___', '_____BB_____', '_____BB_____', '____________'],
  ushape:    ['____________', '__B______B__', '__B______B__', '__B______B__', '__BBBBBBBB__', '____________', '____________'],
  brackets:  ['____________', '_BB______BB_', '_B________B_', '____________', '_B________B_', '_BB______BB_', '____________'],
  dots:      ['____________', '__B__B__B___', '____________', '___B__B__B__', '____________', '__B__B__B___', '____________'],
  scatter:   ['____________', '_B______B___', '____B______B', '__B_____B___', '______B_____', '_B__B_____B_', '____________'],
  pens:      ['____________', '_BB_B__B_BB_', '_B__B__B__B_', '____________', '_B__B__B__B_', '_BB_B__B_BB_', '____________'],
  columns:   ['____________', '__B__B__B__B', '__B__B__B__B', '____________', 'B__B__B__B__', 'B__B__B__B__', '____________'],
  nave:      ['_B_B____B_B_', '_B_B____B_B_', '____________', '____________', '____________', '_B_B____B_B_', '_B_B____B_B_'],
  aisles:    ['____________', '_BBBB__BBBB_', '____________', '____________', '____________', '_BBBB__BBBB_', '____________'],
  switchback:['____________', '_BBBBBBBB___', '____________', '___BBBBBBBB_', '____________', '_BBBBBBBB___', '____________'],
  crown:     ['____________', '_B__B__B__B_', '_BBBB__BBBB_', '____________', '____________', '____________', '____________'],
  anchor:    ['____________', '_____BB_____', '_____BB_____', '____________', '_B___BB___B_', '_BBBBBBBBBB_', '____________'],
  keyhole:   ['____________', '___BB__BB___', '__B______B__', '__B______B__', '___B____B___', '____BBBB____', '____________'],
  lattice:   ['____________', '_B_B_BB_B_B_', '____________', '_B_B____B_B_', '____________', '_B_B_BB_B_B_', '____________'],
  stepsL:    ['____________', '_B__________', '_BB_________', '_BBB________', '_BBBB_______', '_BBBBB______', '____________'],
  stepsR:    ['____________', '__________B_', '_________BB_', '________BBB_', '_______BBBB_', '______BBBBB_', '____________'],
  pinwheel:  ['____________', '_BBB________', '___B____B___', '___B____B___', '___B____B___', '________BBB_', '____________'],
  wedge:     ['____________', '____________', '__BBBBBBBB__', '___BBBBBB___', '____BBBB____', '____________', '____________'],
  cells:     ['____________', '_B_BB__BB_B_', '_B________B_', '____________', '_B________B_', '_B_BB__BB_B_', '____________'],
  rubble:    ['____________', '__B____B____', '_____B___B__', '_B_______B__', '____B_______', '_B_____B__B_', '____________'],
  gate:      ['____________', '____________', 'BBBBB__BBBBB', '____________', 'BBBBB__BBBBB', '____________', '____________'],
  // ---- statues ----
  vigil:     ['____________', '_A________A_', '____________', '____________', '____________', '_A________A_', '____________'],
  sentries:  ['____________', '____A__A____', '____________', '_A________A_', '____________', '____A__A____', '____________'],
  avenue:    ['____________', '_A_A_A_A_A__', '____________', '____________', '____________', '__A_A_A_A_A_', '____________'],
  circleA:   ['____________', '____A__A____', '__A______A__', '____________', '__A______A__', '____A__A____', '____________'],
  watch:     ['A__________A', '____________', '___A____A___', '____________', '___A____A___', '____________', 'A__________A'],
  shrine:    ['____________', '____AAAA____', '____A__A____', '____________', '____________', '____________', '____________'],
  // ---- water ----
  canal:     ['____________', '____________', 'wwwww__wwwww', '____________', 'wwwww__wwwww', '____________', '____________'],
  fountain:  ['____________', '____________', '_____ww_____', '____wwww____', '_____ww_____', '____________', '____________'],
  basins:    ['____________', '_ww_ww_ww_ww', '_ww_ww_ww_ww', '____________', '____________', '____________', '____________'],
  riverbend: ['____________', '__wwwwww____', '__w_________', '__w____wwww_', '__wwwwww____', '____________', '____________'],
  ponds:     ['____________', '_ww_____ww__', '_ww_____ww__', '____________', '___ww_____ww', '___ww_____ww', '____________'],
  lagoon:    ['____________', '_wwww__wwww_', '_ww______ww_', '____________', '_ww______ww_', '_wwww__wwww_', '____________'],
  ditch:     ['____________', '____________', '____________', '____________', '_wwwwwwwwww_', '____________', '____________'],
  wells:     ['____________', '__w_____w___', '____________', '_____w______', '____________', '__w_____w___', '____________'],
  cistern:   ['____________', '_wwww__wwww_', '_wwww__wwww_', '____________', '_wwww__wwww_', '_wwww__wwww_', '____________'],
  tide:      ['____________', 'www______www', 'ww________ww', '____________', 'ww________ww', 'www______www', '____________'],
  causeway:  ['____________', 'wwwww__wwwww', 'wwwww__wwwww', '____________', 'wwwww__wwwww', 'wwwww__wwwww', '____________'],
  delta:     ['____________', '_w___ww___w_', '_ww______ww_', '____________', '_ww______ww_', '_w___ww___w_', '____________'],
  // ---- holes (gaps to hop or go round) ----
  sinkholes: ['____________', '_hh___hh____', '_hh___hh____', '____________', '____hh___hh_', '____hh___hh_', '____________'],
  pitring:   ['____________', '___hhhhhh___', '___h____h___', '____________', '___h____h___', '___hhhhhh___', '____________'],
  stepping:  ['____________', '_h_h_h_h_h__', '____________', '__h_h__h_h__', '____________', '__h_h_h_h_h_', '____________'],
  gaprow:    ['____________', '____________', 'hhhhh__hhhhh', '____________', 'hhhhh__hhhhh', '____________', '____________'],
  broken:    ['____________', '_hh__h___hh_', '__h______h__', '____________', '_h___hh___h_', '_hh_______h_', '____________'],
  craters:   ['____________', '__hh____hh__', '_hhhh__hhhh_', '__hh____hh__', '____________', '____hhhh____', '____________'],
  trench:    ['____________', '____________', '__hhhhhhhh__', '____________', '__hhhhhhhh__', '____________', '____________'],
  crevasse:  ['____________', '_hhh____hhh_', '___hh__hh___', '____________', '___hh__hh___', '_hhh____hhh_', '____________'],
  // ---- ice ----
  rink:      ['____________', '_iiiiiiiiii_', '_iiiiiiiiii_', '_iiiiiiiiii_', '_iiiiiiiiii_', '_iiiiiiiiii_', '____________'],
  icelanes:  ['____________', 'iiiiiiiiiiii', '____________', '_iiiiiiiiii_', '____________', 'iiiiiiiiiiii', '____________'],
  frost:     ['iii______iii', 'iii______iii', '____________', '____________', '____________', 'iii______iii', 'iii______iii'],
  glacier:   ['____________', '_iiiBiiBiii_', '_iiiiiiiiii_', '_iiBiiiiBii_', '_iiiiiiiiii_', '_iiiBiiBiii_', '____________'],
  slick:     ['____________', '_iiii__iiii_', '_iBii__iiBi_', '____________', '_iBii__iiBi_', '_iiii__iiii_', '____________'],
  frozenpond:['____________', '_iiiiiiiiii_', '_iiwwwwwwii_', '_iiwwwwwwii_', '_iiwwwwwwii_', '_iiiiiiiiii_', '____________'],
  // ---- conveyor belts ----
  loop:      ['____________', '_>>>>>>>>>v_', '_^_______v__', '_^_______v__', '_^_______v__', '_^<<<<<<<<<_', '____________'],
  crossbelts:['____________', '__v_____^___', '__v_____^___', '____________', '__v_____^___', '__v_____^___', '____________'],
  mill:      ['____________', '_>>>>__<<<<_', '_B________B_', '____________', '_B________B_', '_<<<<__>>>>_', '____________'],
  currents:  ['____________', '>>>>>>>>>>>>', '____________', '____________', '____________', '<<<<<<<<<<<<', '____________'],
  feeder:    ['____________', '__^^____vv__', '__^^____vv__', '____________', '__^^____vv__', '__^^____vv__', '____________'],
  spinwheel: ['____________', '___>>>>v____', '___^___v____', '___^___v____', '___^<<<<____', '____________', '____________'],
  // ---- mixed ----
  garden:    ['____________', '_A_ww__ww_A_', '___ww__ww___', '____________', '___ww__ww___', '_A_ww__ww_A_', '____________'],
  ruins:     ['____________', '_B_hh__B____', '___hh__B_hh_', '____________', '_hh_B__hh___', '____B__hh_B_', '____________'],
  forge:     ['____________', '_BB_hhhh_BB_', '____hhhh____', '____________', '____hhhh____', '_BB_hhhh_BB_', '____________'],
  bath:      ['____________', '__A_wwww_A__', '____wwww____', '____________', '____wwww____', '__A_wwww_A__', '____________'],
  thaw:      ['____________', '_iiiww__ww__', '_iiiww__wwii', '____________', '__ww__wwiii_', 'ii_ww__wwiii', '____________'],
  quarry:    ['____________', '_B__hh__B___', '_BB_hh__BB__', '____________', '__BB__hh_BB_', '___B__hh__B_', '____________'],
  wharf:     ['____________', 'ww__B__B__ww', 'ww________ww', '____________', 'ww________ww', 'ww__B__B__ww', '____________'],
  conduit:   ['____________', '_BBBB__BBBB_', '_>>>>__<<<<_', '____________', '_<<<<__>>>>_', '_BBBB__BBBB_', '____________'],
  // ---- favouring an item (each has a way around on foot) ----
  runway:    ['____________', '_BBBBBBBBBB_', '____________', '____________', '____________', '_BBBBBBBBBB_', '____________'],
  racetrack: ['____________', '_BBBBBBBBBB_', '_B________B_', '____________', '_B________B_', '_BBBBBBBBBB_', '____________'],
  range:     ['____________', '_A_A_A_A_A_A', '____________', '____________', '____________', '____________', '____________'],
  targets:   ['A_A_A__A_A_A', '____________', '____________', '____________', '____________', '____________', '____________'],
  hookgap:   ['____________', '__P____hhhh_', '_______hhhh_', '__________h_', '_______hhhh_', '__P____hhhh_', '____________'],
  posts:     ['____________', '_P___hh___P_', '_____hh_____', '____________', '_____hh_____', '_P___hh___P_', '____________'],
  leap:      ['____________', '_hh______hh_', '_hh_hhhh_hh_', '____________', '_hh_hhhh_hh_', '_hh______hh_', '____________'],
  // ---- arenas for guardians (the middle stays open) ----
  colosseum: ['A__________A', '____________', '____________', '____________', '____________', '____________', 'A__________A'],
  arenaring: ['__B______B__', '_B________B_', '____________', '____________', '____________', '_B________B_', '__B______B__'],
  arenawater:['ww________ww', 'w__________w', '____________', '____________', '____________', 'w__________w', 'ww________ww'],
  arenapits: ['hh________hh', 'h__________h', '____________', '____________', '____________', 'h__________h', 'hh________hh'],
  arenaice:  ['____________', '_iiiiiiiiii_', '_iiiiiiiiii_', '_iiiiiiiiii_', '_iiiiiiiiii_', '_iiiiiiiiii_', '____________'],
  arenahall: ['AA________AA', '____________', '____________', '____________', '____________', '____________', 'AA________AA'],
};
for (const [k, v] of Object.entries(ADD)) if (!T[k]) T[k] = v;

// The sets the vault generator draws from (the Quest 1 and Quest 2 vaults keep their own rooms).
QS.ROOMSETS = {
  plain: ['empty', 'pillars', 'corners', 'statues', 'ring', 'center', 'rows', 'maze', 'diamond', 'bars', 'zig', 'hall', 'cross', 'checker',
    'gallery', 'alcoves', 'quads', 'spiral', 'arches', 'comb', 'teeth', 'stagger', 'chevron', 'frame', 'hourglass', 'plus', 'ushape',
    'brackets', 'dots', 'scatter', 'pens', 'columns', 'nave', 'aisles', 'switchback', 'crown', 'anchor', 'keyhole', 'lattice', 'stepsL',
    'stepsR', 'pinwheel', 'wedge', 'cells', 'rubble', 'gate', 'vigil', 'sentries', 'avenue', 'circleA', 'watch', 'shrine'],
  water: ['moat', 'pool', 'islands', 'lanes', 'canal', 'fountain', 'basins', 'riverbend', 'ponds', 'lagoon', 'ditch', 'wells', 'cistern', 'tide', 'causeway', 'delta'],
  holes: ['pits', 'sinkholes', 'pitring', 'stepping', 'gaprow', 'broken', 'craters', 'trench', 'crevasse'],
  ice: ['icefield', 'rink', 'icelanes', 'frost', 'glacier', 'slick', 'frozenpond'],
  belts: ['belts', 'loop', 'crossbelts', 'mill', 'currents', 'feeder', 'spinwheel'],
  mixed: ['garden', 'ruins', 'forge', 'bath', 'thaw', 'quarry', 'wharf', 'conduit'],
  item: ['runway', 'racetrack', 'range', 'targets', 'hookgap', 'posts', 'leap'],
  arena: ['boss', 'colosseum', 'arenaring', 'arenawater', 'arenapits', 'arenaice', 'arenahall'],
};
// layouts that are not general rooms: the forge's own, the cellar puzzles, the shard room
QS.SPECIAL_ROOMS = ['chasm', 'keyisle', 'push', 'pushrow', 'shard'];

// Check one layout. Returns a list of problems (empty when it passes).
const WALK = new Set(['_', 'i', '<', '>', '^', 'v']);
const KNOWN = new Set(['_', 'B', 'w', 'A', 'h', 'i', '<', '>', '^', 'v', 'P']);
QS.DOORWAYS = { up: [[5, 0], [6, 0]], down: [[5, 6], [6, 6]], left: [[0, 3]], right: [[11, 3]] };
QS.checkTemplate = function (rows) {
  const bad = [];
  if (!Array.isArray(rows) || rows.length !== 7 || rows.some(r => r.length !== 12)) return ['not 12x7'];
  for (const r of rows) for (const ch of r) if (!KNOWN.has(ch)) { bad.push('unknown tile ' + ch); break; }
  for (const [d, cells] of Object.entries(QS.DOORWAYS)) for (const [x, y] of cells) if (rows[y][x] !== '_') bad.push(d + ' doorway not floor');
  // every walkable tile joins the up doorway's
  const seen = new Set(['5,0']), q = [[5, 0]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx > 11 || ny > 6 || seen.has(k) || !WALK.has(rows[ny][nx])) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  let pockets = 0;
  for (let y = 0; y < 7; y++) for (let x = 0; x < 12; x++) if (WALK.has(rows[y][x]) && !seen.has(x + ',' + y)) pockets++;
  if (pockets) bad.push(pockets + ' walkable tiles cut off');
  // room to fight in: at least half the floor walkable
  let walk = 0;
  for (const r of rows) for (const ch of r) if (WALK.has(ch)) walk++;
  if (walk < 42) bad.push('too cramped (' + walk + ' walkable tiles)');
  return bad;
};

})(globalThis.HH = globalThis.HH || {});

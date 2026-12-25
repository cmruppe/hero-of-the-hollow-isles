// Vault (dungeon) data: room templates and the First Quest vaults (original layouts).
(function (HH) {
'use strict';
const QS = HH.quests;

// Room interiors are 12x7 (tile cols 2-13, rows 2-8). The tiles next to each doorway must stay open:
// row 0 cols 5-6 (up), row 6 cols 5-6 (down), row 3 col 0 (left), row 3 col 11 (right).
// _ floor  B block  w water  A statue  # wall  h hole (a gap: hop it or claw across)  P post  i ice  < > ^ v conveyors  U V crystal blocks  c crystal switch
QS.TEMPLATES = {
  empty:    ['____________', '____________', '____________', '____________', '____________', '____________', '____________'],
  pillars:  ['____________', '_BB______BB_', '_BB______BB_', '____________', '_BB______BB_', '_BB______BB_', '____________'],
  corners:  ['B__________B', '____________', '____________', '____________', '____________', '____________', 'B__________B'],
  statues:  ['____________', '__A______A__', '____________', '____________', '____________', '__A______A__', '____________'],
  ring:     ['____________', '___BBBBBB___', '___B____B___', '____________', '___B____B___', '___BBBBBB___', '____________'],
  center:   ['____________', '____________', '____BBBB____', '____BBBB____', '____BBBB____', '____________', '____________'],
  moat:     ['____________', '_wwwwwwwwww_', '_w________w_', '____________', '_w________w_', '_wwwwwwwwww_', '____________'],
  pool:     ['____________', '____________', '___wwwwww___', '___wwwwww___', '___wwwwww___', '____________', '____________'],
  rows:     ['____________', '_BBBB__BBBB_', '____________', '____________', '____________', '_BBBB__BBBB_', '____________'],
  maze:     ['____________', '_B_B_BB_B_B_', '_B_B____B_B_', '____________', '_B_B____B_B_', '_B_B_BB_B_B_', '____________'],
  diamond:  ['____________', '_____BB_____', '____B__B____', '____________', '____B__B____', '_____BB_____', '____________'], // open at both sides: its middle was once sealed off
  push:     ['____________', '____________', '____________', '_____B______', '____________', '____________', '____________'],
  pushrow:  ['____________', '____________', '__AAAA_AAA__', '______B_____', '__AAAA_AAA__', '____________', '____________'],
  bars:     ['____________', '__B______B__', '__B______B__', '____________', '__B______B__', '__B______B__', '____________'],
  zig:      ['____________', '_BBBB_______', '_______BBBB_', '____________', '_BBBB_______', '_______BBBB_', '____________'],
  islands:  ['____________', '_ww______ww_', '_ww__BB__ww_', '_____BB_____', '_ww______ww_', '_ww______ww_', '____________'],
  lanes:    ['____________', '_wwww__wwww_', '____________', '____________', '____________', '_wwww__wwww_', '____________'],
  hall:     ['AAAAA__AAAAA', '____________', '____________', '____________', '____________', '____________', 'AAAAA__AAAAA'],
  // the Sunken Forge: a chasm crossed by the claw between two posts, and a key on an island
  chasm:    ['________P___', '____________', 'hhhhhhhhhhhh', '_hhhhhhhhhh_', 'hhhhhhhhhhhh', '____________', '________P___'],
  keyisle:  ['____________', '___hhhhhh___', '___hhhhhh___', '___hh__hh___', '___hhhhhh___', '___hhhhhh___', '____________'],
  // Second Quest rooms: crosses, checkers, pits, and the floor hazards (ice, conveyor belts)
  cross:    ['____________', '_BBB____BBB_', '_B________B_', '____________', '_B________B_', '_BBB____BBB_', '____________'],
  checker:  ['____________', '__B_B__B_B__', '_B_B____B_B_', '____________', '_B_B____B_B_', '__B_B__B_B__', '____________'],
  pits:     ['____________', '_hh______hh_', '_hh__BB__hh_', '____________', '_hh__BB__hh_', '_hh______hh_', '____________'],
  icefield: ['____________', '_iiiiiiiiii_', '_iiiBiiBiii_', '_iiiiiiiiii_', '_iiiBiiBiii_', '_iiiiiiiiii_', '____________'],
  belts:    ['____________', '_>>>>>>>>>>_', '____________', '_B___BB___B_', '____________', '_<<<<<<<<<<_', '____________'],
  boss:     ['____________', '____________', '____________', '____________', '____________', '____________', '____________'],
  shard:    ['____________', '__A______A__', '____________', '____________', '____________', '__A______A__', '____________'],
};

// Vault definitions. rooms keyed 'x,y' on an 8x8 grid. doors: list of [x, y, dir, kind] where
// kind is o (open), k (locked), b (bombable), w (looks like wall, walk through it); the neighbour gets the same door.
// Room fields: t template, e enemies [[type, variant, count]], item (key|map|compass|major id|container|shard),
// how (floor|clear) for the item, shut [dirs] closed from inside until cleared (opens: clear|push),
// push [tx,ty] the block that moves, stairs [tx,ty] revealed by the push leading to cellar id, boss type.
QS.VAULTS_Q1 = {};

// Quest 1's vaults (V3) are drawn as maps, one per floor (65_vaults_q1.js). In a floor's lines the rooms
// stand on even lines at even columns, one letter each (E is the entry); between two rooms side by side,
// on the same line, '-' is an open door, 'k' locked, 'b' cracked (bomb it), 'w' a wall to walk through;
// between two rooms one above the other, on the odd line between, '|' is an open door and k, b, w as before.
//   spec = { name, pal, major, ..., at: [x, y] (the main floor's top-left screen under the map),
//            floors: [{ name, level, map: [lines] }, ...]  (floor 0 is the main floor),
//            rooms: { letter: room fields }, (miniHere: true marks the mini-boss's room)
//            links: [['stairs', a, [tx, ty], b, [tx, ty]], ['hole', a, [[tx, ty], ...], b]],
//            water: { lever: letter, at: [tx, ty], floor, start, doors: [[letter, dir, need]] }, cellars }
// The result is an ordinary vault table, with its under-the-map table (def.underMap, the main floor only).
const DOOR_CH = { '-': 'o', '|': 'o', k: 'k', b: 'b', w: 'w' };
QS.drawVault = function (s) {
  const def = { name: s.name, pal: s.pal, entry: null, major: s.major };
  for (const k of ['req', 'final', 'needs', 'short', 'side', 'prize', 'ruin']) if (s[k] !== undefined) def[k] = s[k];
  const where = {}, doors = [], at = (x, y, i) => x + ',' + (y + i * 16);
  s.floors.forEach((f, i) => f.map.forEach((line, ln) => {
    for (let col = 0; col < line.length; col++) {
      const ch = line[col], rx = col >> 1, ry = ln >> 1;
      if (ch === ' ' || ch === '.') continue;
      if (ln % 2 === 0 && col % 2 === 0) {
        if (where[ch]) throw new Error(s.name + ': room ' + ch + ' twice');
        if (!s.rooms[ch]) throw new Error(s.name + ': no room ' + ch);
        where[ch] = at(rx, ry, i);
      } else if (DOOR_CH[ch] && (ln % 2 === 0) !== (col % 2 === 0)) doors.push([rx, ry + i * 16, ln % 2 === 0 ? 'right' : 'down', DOOR_CH[ch]]);
      else throw new Error(s.name + ': what is ' + ch + ' on line ' + ln + ' of floor ' + i);
    }
  }));
  def.rooms = {};
  for (const [ch, k] of Object.entries(where)) def.rooms[k] = JSON.parse(JSON.stringify(s.rooms[ch]));
  for (const d of doors) {
    const [dx, dy] = d[2] === 'right' ? [1, 0] : [0, 1];
    if (!def.rooms[d[0] + ',' + d[1]] || !def.rooms[(d[0] + dx) + ',' + (d[1] + dy)]) throw new Error(s.name + ': a door at ' + d + ' joins no two rooms');
  }
  def.doors = doors;
  def.entry = where.E.split(',').map(Number);
  def.cellars = JSON.parse(JSON.stringify(s.cellars || {}));
  if (s.floors.length > 1) def.floors = s.floors.map(f => ({ name: f.name, level: f.level }));
  if (s.links) def.links = s.links.map(l => l[0] === 'stairs'
    ? { kind: 'stairs', a: where[l[1]], at: l[2], b: where[l[3]], bt: l[4] }
    : { kind: 'hole', a: where[l[1]], at: l[2], b: where[l[3]] });
  if (s.water) {
    const w = s.water;
    def.water = { lever: where[w.lever], at: w.at, floor: w.floor, start: w.start, doors: w.doors.map(([ch, dir, need]) => [...where[ch].split(',').map(Number), dir, need]) };
  }
  if (s.ruin) { def.ruin = s.ruin; def.letters = where; return def; } // a ruin lies under no land (97_ruins.js)
  def.underMap = {};
  for (const k of Object.values(where)) { const [x, y] = k.split(',').map(Number); if (y < 16) def.underMap[k] = (x + s.at[0]) + ',' + (y + s.at[1]); }
  def.letters = where; // (for tests and the map sheet)
  return def;
};

})(globalThis.HH = globalThis.HH || {});

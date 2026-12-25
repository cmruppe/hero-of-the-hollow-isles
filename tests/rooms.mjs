// Phase 11 tests: every room layout passes the checker (doorways open, no sealed pockets), and every
// real vault room, built with its doors, lets the hero walk between all its doorways and reach its
// item, its ladder and its cellar stair: Quest 1, Quest 2 and 200 Custom Quest seeds.
import { loadHH, test, eq, ok } from './lib.mjs';

const DOOR_TILES = { up: [7, 1], down: [7, 9], left: [1, 5], right: [14, 5] };
const PASS = new Set(['=', '%', '|', '\u2261']); // doors: locked, cracked, shutters, the gold big-key door

// Problems in one built room (empty when it is sound).
function roomProblems(HH, room, def, k, n) {
  const W = HH.world, D = HH.dungeon, rd = room.rdef, out = [];
  const walk = (x, y) => { const ch = room.get(x, y); return ch !== null && (PASS.has(ch) || !W.tt(ch).solid); };
  // a door with a water band before it (V2b) opens and shuts with the water: the solver walks those
  const banded = new Set(def.water ? def.water.doors.filter(d => d[0] + ',' + d[1] === k).map(d => d[2]) : []);
  const doors = Object.keys(room.doors).filter(d => !banded.has(d));
  const starts = doors.map(d => DOOR_TILES[d]);
  // stairways and holes (V2): a room on another floor may have no door at all
  const links = HH.floors ? HH.floors.tiles(def, k) : [];
  for (const t of links) starts.push([t.tx, t.ty]);
  if (!starts.length) starts.push(rd.drop ? [5, 6] : [7, 5]);
  const seen = new Set([starts[0].join(',')]), q = [starts[0]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, c = nx + ',' + ny;
      if (nx < 1 || ny < 1 || nx > 14 || ny > 9 || seen.has(c) || !walk(nx, ny)) continue;
      seen.add(c); q.push([nx, ny]);
    }
  }
  const reach = (t, what) => { if (!seen.has(t.join(','))) out.push(what + ' at ' + t + ' cut off'); };
  for (const t of links) reach([t.tx, t.ty], 'stairway or hole');
  for (const d of doors) reach(DOOR_TILES[d], d + ' door');
  if (rd.item || rd.boss) reach(D.itemSpot(room), 'item spot');
  if (rd.stairs) reach(rd.stairs, 'cellar stair');
  const L = def.under && def.under.ladder;
  if (L && L.k === k) reach([L.tile[0], L.tile[1] + 1], 'ladder foot');
  return out;
}
function checkQuest(HH, Q, label) {
  const G = HH.game, D = HH.dungeon, saved = G.Q;
  G.Q = Q;
  let rooms = 0;
  try {
    for (const [n, def] of Object.entries(Q.vaults)) {
      if (!Q.dungeons[n]) continue;
      for (const [k, rd] of Object.entries(def.rooms)) {
        if (rd.gate || HH.quests.SPECIAL_ROOMS.includes(rd.t) && rd.t !== 'shard' && !rd.push) continue;
        if (rd.push) continue; // push puzzles are walked in vaults.mjs
        const [x, y] = k.split(',').map(Number);
        const room = D.makeRoom(+n, x, y);
        if (rd.elGates) { room.gateSpecs = null; room.gm = null; } // an element gate in a doorway opens (gates.mjs); the room itself must still be crossable
        const p = roomProblems(HH, room, def, k, +n);
        ok(!p.length, label + ' vault ' + n + ' room ' + k + ' (' + rd.t + '): ' + p.join('; '));
        rooms++;
      }
    }
  } finally { G.Q = saved; }
  return rooms;
}

export async function run() {
  const HH = loadHH();
  const QS = HH.quests;

  test('about 120 room layouts, all sound: doorways open, every walkable tile joined, room to fight in', () => {
    const T = QS.TEMPLATES, names = Object.keys(T);
    ok(names.length >= 115, 'layouts: ' + names.length);
    for (const k of names) {
      if (QS.SPECIAL_ROOMS.includes(k)) continue;
      const bad = QS.checkTemplate(T[k]);
      ok(!bad.length, k + ': ' + bad.join('; '));
    }
    // every general layout belongs to a set the generator draws from, and every set name is a layout
    const sets = Object.values(QS.ROOMSETS).flat();
    eq(new Set(sets).size, sets.length, 'no layout in two sets');
    for (const k of sets) ok(T[k], 'set names a layout: ' + k);
    for (const k of names) ok(sets.includes(k) || QS.SPECIAL_ROOMS.includes(k), k + ' is in a set');
    // the checker catches what it should
    ok(QS.checkTemplate(['____________', '_____BB_____', '____B__B____', '___B____B___', '____B__B____', '_____BB_____', '____________']).length, 'a sealed middle fails');
    ok(QS.checkTemplate(['_____B______', '____________', '____________', '____________', '____________', '____________', '____________']).length, 'a blocked doorway fails');
  });

  test('every Quest 1 and Quest 2 vault room, doors and all, can be crossed and its treasure reached', () => {
    HH.quickStart();
    ok(checkQuest(HH, QS.q1(), 'q1') > 100, 'q1 rooms');
    ok(checkQuest(HH, QS.q2(), 'q2') > 100, 'q2 rooms');
  });

  test('generated vaults use the new layouts (hazards deeper down, arenas for guardians) and every room is sound', () => {
    HH.quickStart();
    const C = HH.custom, used = new Set(), byVault = {};
    let arenas = 0;
    for (let i = 0; i < 200; i++) {
      const g = C.generate(C.encode(Object.assign(C.defaults(), { lay: 3 }), 'ROOM' + i));
      ok(!g.error, 'seed ' + i);
      checkQuest(HH, g.Q, 'seed ' + i);
      for (const [n, def] of Object.entries(g.Q.vaults)) for (const rd of Object.values(def.rooms)) {
        used.add(rd.t);
        (byVault[n] = byVault[n] || new Set()).add(rd.t);
        if (rd.boss && QS.ROOMSETS.arena.includes(rd.t)) arenas++;
      }
    }
    const general = Object.values(QS.ROOMSETS).flat();
    const unused = general.filter(t => !used.has(t));
    ok(unused.length === 0, 'layouts never used: ' + unused.join(', '));
    ok(![...byVault[1]].some(t => QS.ROOMSETS.ice.includes(t) || QS.ROOMSETS.belts.includes(t)), 'no ice or belts in vault 1');
    ok([...byVault[8]].some(t => QS.ROOMSETS.belts.includes(t)), 'belts deeper down');
    ok(arenas > 1000, 'guardians in arenas: ' + arenas);
  });
}

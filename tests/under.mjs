// Phase 10 tests: the vaults under the map, the shortcut ladders and hatches, the skylights, the
// echoes between the layers, the drop-ins, and saves made before the vaults moved underground.
import { loadHH, test, eq, ok } from './lib.mjs';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// The rules every laid-out quest keeps. raw: the vault tables as drawn (before the layout).
function checkLayout(HH, Q, raw, label) {
  const U = HH.under, M = Q.macro || HH.ow.parseMacro(Q.macroText);
  const used = new Map();
  let drops = 0;
  const caves = new Set(Object.values(Q.caves).map(c => c.at.join(',')));
  const F = HH.floors;
  for (let [n, def] of Object.entries(Q.vaults).filter(([, d]) => !d.ruin)) {
    if (!Q.dungeons[n]) continue;
    ok(def.under, label + ' vault ' + n + ' is laid out');
    // (only the main floor lies under the map; other floors are 16 rows down a floor, V2)
    const mainKeys = Object.keys(def.rooms).filter(k => F.main(k));
    eq(U.screenOf(def, def.entry.join(',')).join(','), Q.dungeons[n].join(','), label + ' vault ' + n + ' entry under its entrance');
    const xs = mainKeys.map(k => k.split(',').map(Number));
    ok(xs.every(([x, y]) => x >= 0 && y >= 0 && x < 8 && y < 8), label + ' vault ' + n + ' fits its 8x8 block');
    for (const k of mainKeys) {
      const [x, y] = U.screenOf(def, k), c = x + ',' + y;
      ok(x >= 0 && y >= 0 && x < M.cols && y < M.rows, label + ' vault ' + n + ' room ' + k + ' inside the map');
      ok(!used.has(c), label + ' vault ' + n + ' room ' + k + ' overlaps vault ' + used.get(c));
      ok(!caves.has(c), label + ' vault ' + n + ' room ' + k + ' lies under a cave at ' + c);
      used.set(c, n);
      if (def.rooms[k].drop) drops++;
    }
    // the same rooms and doors, only turned: every door joins neighbours, and the counts match
    for (const [x, y, dir] of def.doors) ok(def.rooms[(x + DIRS[dir][0]) + ',' + (y + DIRS[dir][1])], label + ' vault ' + n + ' door ' + [x, y, dir] + ' leads to a room');
    // a drop-in room: beside a room walked to through open doors only, joined by its barred door alone
    const dr = def.under.drop;
    if (dr) {
      ok(def.rooms[dr.k] && def.rooms[dr.k].drop && def.rooms[dr.k].item, label + ' vault ' + n + ' drop-in room and its stash');
      ok(U.plainDist(def)[dr.from] !== undefined, label + ' vault ' + n + ' drop-in exit walks out');
      eq(def.doors.filter(d => d[3] === 'x').length, 1, label + ' vault ' + n + ' one barred door');
      ok(!HH.logic.vault(def, { bombs: true, tok: new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean)) }).reach.has(dr.k), label + ' vault ' + n + ' drop-in room sealed from the vault side');
      eq(U.screenOf(def, dr.k).join(','), dr.at.join(','), label + ' vault ' + n + ' thin ground above the room');
      ok(Q.featuresAt(...dr.at).some(f => f.thin === +n), label + ' vault ' + n + ' thin ground on its screen');
      ok(!Q.featuresAt(...dr.at).some(f => f.cave || f.dungeon || f.hatch || f.grate), label + ' vault ' + n + ' thin ground alone on its screen');
    }
    if (raw && raw[n]) {
      def = Object.assign({}, def, { rooms: Object.fromEntries(Object.entries(def.rooms).filter(([, r]) => !r.drop)), doors: def.doors.filter(d => d[3] !== 'x') });
      eq(Object.keys(def.rooms).length, Object.keys(raw[n].rooms).length, label + ' vault ' + n + ' room count');
      eq(def.doors.length, raw[n].doors.length, label + ' vault ' + n + ' door count');
      // the champion's gold door (V1) was an open doorway or a small-key lock in the raw layout
      const left = raw[n].doors.map(x => x[3]);
      for (const x of def.doors) if (x[3] !== 'K') { const i = left.indexOf(x[3]); if (i >= 0) left.splice(i, 1); }
      const kinds = (d) => d.doors.filter(x => x[3] !== 'K').map(x => x[3]).sort().join('');
      eq(def.doors.filter(x => x[3] === 'K').length, left.length, label + ' vault ' + n + ' one gold door for each door left over');
      ok(left.every(k => k === 'o' || k === 'k'), label + ' vault ' + n + ' gold doors replace open or locked doors');
      eq(kinds(def), kinds({ doors: raw[n].doors.filter(x => { const i = left.indexOf(x[3]); if (i >= 0) { left.splice(i, 1); return false; } return true; }) }), label + ' vault ' + n + ' door kinds');
      const items = (d) => Object.values(d.rooms).map(r => (r.item || '') + (r.boss || '') + (r.cellar || '')).sort().join(',');
      eq(items(def), items(raw[n]), label + ' vault ' + n + ' contents');
    }
    // the exit stair sits on a wall with no door
    const ex = HH.dungeon.exitDir(def);
    ok(!HH.dungeon.doorTable(def)[def.entry.join(',') + ',' + ex], label + ' vault ' + n + ' exit side is free');
    // its key logic still holds
    ok(HH.logic.vault(def, { bombs: true, tok: new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean)) }).boss, label + ' vault ' + n + ' guardian reachable');
  }
  return used.size - drops;
}

export async function run() {
  const HH = loadHH();
  const QS = HH.quests, U = HH.under, G = HH.game, D = HH.dungeon, SV = HH.saves;

  test('Quest 1 and Quest 2 vaults lie under the map: inside it, under their doors, never overlapping or under a cave', () => {
    eq(checkLayout(HH, QS.q1(), QS.VAULTS_Q1, 'q1'), Object.values(QS.VAULTS_Q1).reduce((a, d) => a + Object.keys(d.rooms).filter(k => HH.floors.main(k)).length, 0), 'q1 rooms placed');
    eq(checkLayout(HH, QS.q2(), QS.VAULTS_Q2, 'q2'), Object.values(QS.VAULTS_Q2).reduce((a, d) => a + Object.keys(d.rooms).filter(k => HH.floors.main(k)).length, 0), 'q2 rooms placed');
  });

  test('the fixed layouts: the same every time, and the occupancy table agrees with them', () => {
    const a = QS.q1(), b = QS.q1();
    eq(JSON.stringify(Object.values(a.vaults).filter(d => !d.ruin).map(d => d.under.at)), JSON.stringify(Object.values(b.vaults).filter(d => !d.ruin).map(d => d.under.at)), 'stable');
    for (const [n, def] of Object.entries(a.vaults).filter(([, d]) => !d.ruin)) for (const k of Object.keys(def.rooms).filter(HH.floors.main)) {
      const u = U.at(a, ...U.screenOf(def, k));
      ok(u && u.n === +n && u.k === k, 'under ' + U.screenOf(def, k));
    }
    for (const [id, c] of Object.entries(a.caves)) { const u = U.at(a, ...c.at); ok(u && u.cave === id, 'cave ' + id + ' under its screen'); }
  });

  test('Custom Quest lays its vaults out too: 150 seeds keep the rules, and a seed always gives the same layout', () => {
    const C = HH.custom;
    for (let i = 0; i < 150; i++) {
      const code = C.encode(Object.assign(C.defaults(), { lay: i % 4, ent: i % 2 }), 'UNDR' + i);
      const g = C.generate(code);
      ok(!g.error, code + ' ' + g.error);
      checkLayout(HH, g.Q, null, code);
    }
    const code = C.encode(C.defaults(), 'SAMEAGAIN');
    const a = loadHH().custom.generate(code).Q, b = loadHH().custom.generate(code).Q;
    eq(JSON.stringify(Object.values(a.vaults).filter(d => !d.ruin).map(d => [d.under.at, Object.keys(d.rooms)])), JSON.stringify(Object.values(b.vaults).filter(d => !d.ruin).map(d => [d.under.at, Object.keys(d.rooms)])), 'deterministic');
    eq(JSON.stringify(Object.values(a.caves).map(c => c.at)), JSON.stringify(Object.values(b.caves).map(c => c.at)), 'same cave sites');
  });

  test('ladders and skylights: placed on plain screens, joined to their vault door with no gate between', () => {
    for (const q of ['q1', 'q2']) {
      const Q = QS[q](), M = Q.macro;
      let ladders = 0, skies = 0;
      for (const [n, def] of Object.entries(Q.vaults).filter(([, d]) => !d.ruin)) {
        const L = def.under.ladder;
        if (L) {
          ladders++;
          ok(def.rooms[L.k] && !def.rooms[L.k].boss, q + ' vault ' + n + ' ladder room');
          eq(L.at.join(','), U.screenOf(def, L.k).join(','), q + ' vault ' + n + ' hatch above the ladder');
          ok(Q.featuresAt(...L.at).some(f => f.hatch === +n), q + ' vault ' + n + ' hatch on its screen');
          const sc = QS.overworld(Q).get(...L.at);
          ok(sc.info.hatch && !HH.world.tt(sc.rows[sc.info.hatch.y + 1][sc.info.hatch.x]).solid, q + ' vault ' + n + ' walkable below the hatch');
          // joined by plain edges
          const seen = new Set([Q.dungeons[n].join(',')]), st = [Q.dungeons[n]];
          while (st.length) { const [x, y] = st.pop(); for (const d of HH.DIR_LIST) { if (HH.ow.edge(M, x, y, d) !== '.') continue; const k = (x + DIRS[d][0]) + ',' + (y + DIRS[d][1]); if (!seen.has(k)) { seen.add(k); st.push(k.split(',').map(Number)); } } }
          ok(seen.has(L.at.join(',')), q + ' vault ' + n + ' hatch is reachable without a gate');
        }
        if (def.under.sky) {
          skies++;
          ok(U.dark(+n, def, def.under.sky.k), q + ' vault ' + n + ' skylight over a dark room');
          ok(Q.featuresAt(...def.under.sky.at).some(f => f.grate === +n), q + ' vault ' + n + ' grate on its screen');
        }
      }
      ok(ladders >= 8, q + ' ladders: ' + ladders);
      ok(skies >= 5, q + ' skylights: ' + skies);
    }
  });

  test('climbing a ladder unbolts its hatch; the hatch then leads straight back down', () => {
    HH.quickStart();
    const n = Object.keys(G.Q.vaults).find(k => G.Q.vaults[k].under && G.Q.vaults[k].under.ladder), def = G.Q.vaults[n], L = def.under.ladder;
    D.open(+n, U.mainDoor(n)); HH.runFrames(5); G.msg = null;
    const [x, y] = L.k.split(',').map(Number);
    G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(+n, x, y)); G.ents = []; G.msg = null; G.transition = null;
    const p = G.player; p.x = L.tile[0] * 16; p.y = (L.tile[1] + 1) * 16; p.dir = 'up'; p.state = 'walk'; p.kb = null;
    HH.runFrames(30, { up: true }); HH.runFrames(60);
    eq(G.area, 'ow', 'out on the overworld');
    eq(G.sx + ',' + G.sy, L.at.join(','), 'on the screen above');
    ok(G.s.flags['hatch:' + n], 'hatch unbolted');
    const h = G.room.screen.info.hatch;
    eq(G.room.get(h.x, h.y), 'S', 'the hatch is an open stair');
    // walk back onto it
    G.msg = null; p.x = h.x * 16; p.y = (h.y + 1) * 16 + 4; p.dir = 'up';
    HH.runFrames(12, { up: true }); HH.runFrames(60);
    eq(G.area, 'dungeon', 'down the hatch');
    eq(G.vault.n, +n, 'into the same vault');
    eq(G.sx + ',' + G.sy, L.k, 'at the ladder');
    // the vault's front door is still where the hero leaves by
    eq(G.vault.ret.sx + ',' + G.vault.ret.sy, G.Q.dungeons[n].join(','), 'leaving returns to the front door');
    // a fresh game: the hatch is bolted and says so
    HH.quickStart();
    G.teleport(...L.at); G.ents = [];
    const h2 = G.room.screen.info.hatch;
    ok(G.room.get(h2.x, h2.y) !== 'S', 'bolted in a new game');
    G.player.x = h2.x * 16; G.player.y = h2.y * 16 - 4; HH.runFrames(3);
    ok(G.msg && /BOLTED/.test(G.msg.lines.join(' ')), 'a bolted hatch is described');
    eq(G.area, 'ow', 'and goes nowhere');
  });

  test('cutting the moss off a grate lights the dark room below', () => {
    HH.quickStart();
    const n = Object.keys(G.Q.vaults).find(k => G.Q.vaults[k].under && G.Q.vaults[k].under.sky), def = G.Q.vaults[n], sky = def.under.sky;
    const [x, y] = sky.k.split(',').map(Number);
    D.open(+n, U.mainDoor(n)); HH.runFrames(5);
    const room = D.makeRoom(+n, x, y);
    ok(G.isDark(room) && !G.isLit(room) || G.s.items.lantern, 'dark before');
    G.vault = null;
    G.teleport(...sky.at); G.ents = []; G.msg = null;
    const gr = G.room.screen.info.grate;
    ok(gr, 'a grate on the screen');
    const p = G.player; p.x = gr.x * 16; p.y = (gr.y + 1) * 16; p.dir = 'up'; p.state = 'walk';
    p.startAttack(); HH.runFrames(12);
    ok(G.s.flags['sky:' + n], 'moss cut');
    D.open(+n, U.mainDoor(n)); HH.runFrames(5);
    ok(G.isLit(D.makeRoom(+n, x, y)), 'lit by daylight');
  });

  test('echoes: rooms take on the land above; the land shows cracks over a vault and a vent over its guardian', () => {
    const Q = (HH.quickStart(), G.Q);
    const found = {};
    for (const [n, def] of Object.entries(Q.vaults).filter(([, d]) => !d.ruin)) {
      D.open(+n, U.mainDoor(n));
      for (const k of Object.keys(def.rooms)) {
        const [x, y] = k.split(',').map(Number), r = D.makeRoom(+n, x, y);
        G.room = r;
        const e = U.echoOf(r);
        for (const it of e.list) (found[e.biome] = found[e.biome] || new Set()).add(it.k);
      }
    }
    ok(found.lake && found.lake.has('drip'), 'drips under the lake');
    ok(found.forest && found.forest.has('roots'), 'roots under the woods');
    ok(found.desert && found.desert.has('sand'), 'sand under the desert');
    ok(found.graveyard && found.graveyard.has('web'), 'webs under the graves');
    G.vault = null;
    let vents = 0, cracks = 0;
    for (const [n, def] of Object.entries(Q.vaults).filter(([, d]) => !d.ruin)) for (const k of Object.keys(def.rooms).filter(HH.floors.main)) {
      if (k === def.entry.join(',')) continue;
      const [sx, sy] = U.screenOf(def, k);
      G.teleport(sx, sy); const e = U.echoOf(G.room);
      if (e.list.some(i => i.k === 'vent')) vents++;
      if (e.list.some(i => i.k === 'crack')) cracks++;
    }
    // (a guardian on another floor, down in a crypt or up a tower, lies under no screen)
    eq(vents, Object.values(Q.vaults).filter(d => !d.ruin).filter(d => HH.floors.main(Object.keys(d.rooms).find(k => d.rooms[k].boss))).length, 'a vent over every guardian on the main floor');
    ok(cracks > 60, 'cracks over vault rooms: ' + cracks);
  });

  test('saves from before the vaults moved: room keys follow their rooms, and moved caves stay open', () => {
    // a Phase 9 (w 2) Quest 1 save that beat vault 1's first lock and opened a moved hidden cave
    const s = G.newSave('DEEP', { quest: 1 });
    s.w = 2; delete s.vl; // (saves this old knew neither)
    s.visited = { 'ow:14,15': 1, 'v1:3,7': 1, 'v1:3,5': 1 };
    s.flags[D.doorKey(1, 3, 5, 'up')] = 1;
    s.flags['boss:1:3,2'] = 1;
    s.got['vi:1:2,6'] = 1; s.got['vi:1:3,2:hc'] = 1; s.got['vi:1:cellar:c1'] = 1;
    s.flags['o:2,2'] = { 17: 'D' }; // the Quest 1 cache that moved from 2,2 to 1,2, blown open
    SV.startFrom(s);
    eq(G.s.w, 3, 'converted');
    // vault 1 was redrawn since (V3, 85_saves_v3.js): unfinished, it starts fresh, but the guardian's heart
    // and the big chest (read through the old layout) stay taken in the new one
    eq(G.s.vl, 2, 'and onto the redrawn vaults');
    const V = G.Q.vaults[1], bossKey = Object.keys(V.rooms).find(k => V.rooms[k].boss);
    ok(!Object.keys(G.s.visited).some(k => k.startsWith('v1:')), 'rooms unseen');
    ok(!Object.keys(G.s.flags).some(f => /^(dr|boss):1:/.test(f)), 'doors shut, the guardian back');
    ok(G.s.got['vi:1:' + bossKey + ':hc'] && G.s.got['vi:1:cellar:c1'], 'treasures stay taken');
    ok(!Object.keys(G.s.got).some(g => g.startsWith('vi:1:') && V.rooms[g.split(':')[2]] && V.rooms[g.split(':')[2]].item === 'key'), 'keys come back with their locks');
    ok(!G.s.flags['o:2,2'], 'old tile change dropped');
    const cave = Object.entries(G.Q.caves).find(([, c]) => c.at.join(',') === '1,2');
    ok(cave && cave[1].hidden, 'the moved cache is hidden');
    G.teleport(1, 2);
    const d = G.doors().find(x => x.ref === cave[0]);
    eq(G.room.get(d.x, d.y), cave[1].hidden === 'bomb' ? 'D' : 'S', 'and is still open on its new screen');
  });

  test('drop-ins: three per quest; a blast pod opens the thin ground, the hole drops into the stash, the bar opens into the vault', () => {
    for (const q of ['q1', 'q2']) eq(Object.values(QS[q]().vaults).filter(d => d.under && d.under.drop).length, 3, q + ' drop-ins');
    HH.quickStart();
    const n = +Object.keys(G.Q.vaults).find(k => G.Q.vaults[k].under && G.Q.vaults[k].under.drop), def = G.Q.vaults[n], dr = def.under.drop;
    // stays solved: the drop-in's stash is a side reward the solver reaches with blast pods
    const chk = HH.logic.check(G.Q);
    ok(chk.ok, 'quest still solves: ' + chk.missing);
    ok(HH.logic.build(G.Q).locs.some(l => l.id === 'drop:' + n && l.needs.includes('bombs')), 'a solver location needing blast pods');
    G.teleport(...dr.at); G.ents = []; G.msg = null;
    const th = G.room.screen.info.thin;
    ok(th && th.n === n, 'thin ground on the screen');
    ok(G.room.get(th.x, th.y) !== 'S', 'closed in a new game');
    // stepping on it only sounds hollow
    G.player.x = th.x * 16; G.player.y = th.y * 16 - 4; HH.runFrames(3);
    ok(G.msg && /HOLLOW/.test(G.msg.lines.join(' ')), 'it sounds hollow');
    eq(G.area, 'ow', 'and holds');
    // a blast beside it breaks it
    G.msg = null; G.player.x = th.x * 16; G.player.y = (th.y + 2) * 16;
    G.bombAt(th.x * 16 + 8, th.y * 16 + 20);
    ok(G.s.flags['thin:' + n], 'broken open');
    eq(G.room.get(th.x, th.y), 'S', 'a hole');
    G.teleport(...dr.at);
    eq(G.room.get(th.x, th.y), 'S', 'still a hole on coming back');
    // down it
    G.msg = null; G.player.x = th.x * 16; G.player.y = (th.y + 1) * 16 + 4; G.player.dir = 'up';
    HH.runFrames(12, { up: true }); HH.runFrames(60);
    eq(G.area, 'dungeon', 'fell into the vault');
    eq(G.vault.n, n, 'the vault below');
    eq(G.sx + ',' + G.sy, dr.k, 'into the sealed room');
    ok(G.ents.some(e => e.vaultItem === 'purse'), 'the stash is there');
    eq(G.room.get(...{ up: [7, 1], down: [7, 9], left: [1, 5], right: [14, 5] }[{ up: 'down', down: 'up', left: 'right', right: 'left' }[dr.dir]]), '=', 'a barred door');
    // the other side shows only wall until the bar is lifted
    const [fx, fy] = dr.from.split(',').map(Number);
    const wallSide = D.makeRoom(n, fx, fy);
    ok(!wallSide.doors[dr.dir], 'no door from the vault side');
    // lift the bar
    const opp = { up: 'down', down: 'up', left: 'right', right: 'left' }[dr.dir];
    D.tryUnlock(opp);
    ok(G.room.doors[opp].open, 'the bar lifts');
    ok(D.makeRoom(n, fx, fy).doors[dr.dir] && D.makeRoom(n, fx, fy).doors[dr.dir].open, 'open from the vault side too');
    // the world map and the HUD map keep the room secret until it is seen
    G.s.flags['map:' + n] = 1;
    ok(U.known()[dr.at.join(',')], 'seen now, so on the map');
    delete G.s.visited['v' + n + ':' + dr.k];
    ok(!U.known()[dr.at.join(',')], 'a vault map alone does not show it');
  });

  test('Custom Quest drop-ins: three per seed, alone on their screens, each quest still solved', () => {
    const C = HH.custom;
    for (let i = 0; i < 60; i++) {
      const g = C.generate(C.encode(C.defaults(), 'HOLE' + i));
      eq(Object.values(g.Q.vaults).filter(d => d.under && d.under.drop).length, 3, 'seed ' + i);
      ok(HH.logic.check(g.Q).ok, 'seed ' + i + ' solves');
    }
  });

  test('statue foes never wall in a door or a hidden stair', () => {
    HH.quickStart({ quest: 2 });
    for (let i = 0; i < 30; i++) {
      G.teleport(4, 3);
      for (const sl of G.room.sleepers || []) for (const d of G.doors()) ok(sl.tx < d.x - 1 || sl.tx > d.x + (d.w || 1) || sl.ty < d.y - 1 || sl.ty > d.y + 2, 'statue at ' + sl.tx + ',' + sl.ty + ' beside a door');
    }
  });
}

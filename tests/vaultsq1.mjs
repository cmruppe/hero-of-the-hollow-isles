// V3a: Quest 1's vaults redrawn by hand (65_vaults_q1.js): mini-bosses and big chests placed by hand,
// floors in vaults 6-9, the Fen Stone's water; every vault on the screens it had under the map; and
// saves made before the redraw (85_saves_v3.js).
import { loadHH, test, eq, ok } from './lib.mjs';

// the screens each vault lay on before V3 (its top-left screen; its rooms' keys are offsets from it)
const OLD_AT = { 1: [9, 6], 2: [2, 6], 3: [7, 0], 4: [21, 6], 5: [27, 0], 6: [2, 0], 7: [0, 11], 8: [22, 0], 9: [14, 0] };

export function run() {
  const HH = loadHH();
  const QS = HH.quests, F = HH.floors, WA = HH.water, L = HH.logic, U = HH.under, SV = HH.saves, G = HH.game, D = HH.dungeon;
  const Q = QS.q1();
  const letter = (n, ch) => QS.VAULTS_Q1[n].letters[ch];

  test('Quest 1 vaults: drawn on the screens they had, the entry under its door', () => {
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n], old = new Set(Object.values(SV.OLD_VAULTS[1][n].remap).map(k => { const [x, y] = k.split(',').map(Number); return (x + OLD_AT[n][0]) + ',' + (y + OLD_AT[n][1]); }));
      for (const k of Object.keys(d.rooms).filter(F.main)) if (!d.rooms[k].drop) ok(old.has(U.screenOf(d, k).join(',')), 'vault ' + n + ' room ' + k + ' on one of its old screens');
      eq(U.screenOf(d, d.entry.join(',')).join(','), Q.dungeons[n].join(','), 'vault ' + n + ' entry');
      eq(d.entry.join(','), U.screenOf(d, d.entry.join(',')).map((v, i) => v - d.under.at[i]).join(','), 'vault ' + n + ' drawn as it lies');
    }
  });

  test('Quest 1 vaults: sound: floors, water, the guardian with no pods, every treasure with them', () => {
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n];
      eq(F.check(d).join('; '), '', 'vault ' + n + ' floors');
      if (d.water) eq(WA.check(d).join('; '), '', 'vault ' + n + ' water');
      ok(L.vault(d).boss, 'vault ' + n + ' guardian');
      const all = L.vault(d, { bombs: true });
      for (const [k, r] of Object.entries(d.rooms)) if ((r.item || r.cellar || r.mini) && !r.drop) ok(all.reach.has(k), 'vault ' + n + ' ' + k + ' ' + (r.item || r.cellar || r.mini));
      const locks = d.doors.filter(x => x[3] === 'k').length, keys = Object.values(d.rooms).filter(r => r.item === 'key').length;
      ok(keys >= locks, 'vault ' + n + ' a key for every lock');
      eq(d.doors.filter(x => x[3] === 'K').length, 1, 'vault ' + n + ' one gold door');
      eq(Object.values(d.rooms).filter(r => r.cellar).length, 1, 'vault ' + n + ' one big chest');
      ok(d.cellars.c1.big && d.cellars.c1.item === d.major, 'vault ' + n + ' the major item in the big chest');
    }
  });

  test('Quest 1 vaults: each mini-boss where it was drawn, along the way to the guardian', () => {
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n], raw = QS.VAULTS_Q1[n];
      const drawn = Object.entries(raw.letters).find(([, k]) => raw.rooms[k].miniHere);
      ok(drawn, 'vault ' + n + ' a room drawn for it');
      const k = Object.keys(d.rooms).find(x => d.rooms[x].mini);
      eq(k, d.under.remap[drawn[1]], 'vault ' + n + ' the champion in that room');
      const path = QS.mainPath(d), i = path.indexOf(k);
      ok(i > 0 && i < path.length - 1, 'vault ' + n + ' on the main path');
      ok(i >= (path.length - 1) / 4 && i <= (path.length - 1) * 3 / 4, 'vault ' + n + ' near halfway: ' + i + ' of ' + (path.length - 1));
      ok(!d.rooms[k].miniHere, 'vault ' + n + ' the drawing mark is gone');
    }
  });

  test('Quest 1 vaults: the floors as planned: a crypt, a basement with the lever, a forge and tower, the summit', () => {
    const guardianFloor = (n) => { const d = Q.vaults[n]; return F.name(d, F.idx(Object.keys(d.rooms).find(k => d.rooms[k].boss))); };
    const chestFloor = (n) => { const d = Q.vaults[n]; return F.name(d, F.idx(Object.keys(d.rooms).find(k => d.rooms[k].cellar))); };
    eq([6, 7, 8, 9].map(n => Q.vaults[n].floors.map(f => f.name).join('/')).join(' '), '1F/B1 1F/B1 1F/B1/2F 1F/2F/3F');
    eq(guardianFloor(6), 'B1', 'the Graveward guardian in the crypt');
    eq(guardianFloor(9), '3F', 'the Summit guardian at the top');
    eq(chestFloor(8), '2F', 'the Ember big chest up the tower');
    ok(F.links(Q.vaults[6]).some(l => l.kind === 'hole'), 'a hole into the crypt');
    const w = Q.vaults[7].water;
    ok(w, 'the Fen Stone has water');
    eq(F.name(Q.vaults[7], F.idx(w.lever)), 'B1', 'its lever in the basement');
    eq(w.floor, 0, 'its water on the main floor'); eq(w.start, 'high', 'flooded at first');
    // the guardian's door stands behind a channel: drained first
    const bk = Object.keys(Q.vaults[7].rooms).find(k => Q.vaults[7].rooms[k].boss);
    ok(w.doors.some(([x, y, dir, need]) => need === 'low' && D.DOOR[dir] && (x + D.DOOR[dir].d[0]) + ',' + (y + D.DOOR[dir].d[1]) === bk), 'the guardian behind water');
    for (let n = 1; n <= 5; n++) eq(F.count(Q.vaults[n]), 1, 'vault ' + n + ' one floor');
  });

  // ---- saves from before the redraw ----
  const oldSave = () => { const s = G.newSave('OLDIE', { quest: 1 }); delete s.vl; return s; };
  const spotOld = (n, item) => Object.entries(Object.fromEntries(SV.OLD_VAULTS[1][n].spots.split(' ').map(p => p.split('=')))).filter(([, it]) => it === item).map(([k]) => k);
  const spotNew = (n, pred) => Object.keys(Q.vaults[n].rooms).filter(k => pred(Q.vaults[n].rooms[k]));

  test('old saves: a vault left half done starts fresh, keeping what was taken from it', () => {
    const s = oldSave();
    s.got['vi:2:' + spotOld(2, 'map')[0]] = 1; s.flags['map:2'] = 1;
    s.got['vi:2:' + spotOld(2, 'bottle')[0]] = 1; s.items.bottle = 1;
    s.got['vi:2:' + spotOld(2, 'key')[0]] = 1; s.keys[2] = 1;
    s.flags['dr:2:1,1,down'] = 1; s.flags['vp:2:0,3'] = 1; s.visited['v2:1,1'] = 1; s.flags['bk:2'] = 1; s.flags['mini:2:1,2'] = 1;
    SV.startFrom(s);
    const g = G.s;
    eq(g.vl, 2, 'updated');
    eq(g.keys[2], 0, 'its small keys gone (they lie in their chests again)');
    ok(g.flags['map:2'], 'the map still known');
    ok(g.got['vi:2:' + spotNew(2, r => r.item === 'map')[0]], 'the new map chest counts as opened');
    ok(g.got['vi:2:' + spotNew(2, r => r.item === 'bottle')[0]], 'and the bottle: no second one');
    ok(!spotNew(2, r => r.item === 'key').some(k => g.got['vi:2:' + k]), 'no key chest opened');
    ok(!Object.keys(g.flags).some(f => /^(dr|vp|mini):2:/.test(f)) && !g.flags['bk:2'], 'doors shut, blocks back, the champion back');
    ok(!Object.keys(g.visited).some(k => k.startsWith('v2:')), 'rooms unseen');
    eq(g.items.bottle, 1, 'the bag unchanged');
  });

  test('old saves: a finished vault stays finished: beaten, open, its treasure taken', () => {
    const s = oldSave();
    s.flags['done:1'] = 1; s.shards = 1; s.items.boom = 1;
    for (const it of ['shard', 'container', 'boom1', 'compass', 'map', 'bombs4']) s.got['vi:1:' + spotOld(1, it)[0]] = 1;
    s.flags['boss:1:2,4'] = 1; s.flags['map:1'] = 1; s.flags['compass:1'] = 1;
    SV.startFrom(s);
    const g = G.s, d = G.Q.vaults[1];
    const bk = spotNew(1, r => r.boss)[0], mk = spotNew(1, r => r.mini)[0];
    ok(g.flags['boss:1:' + bk] && g.flags['mini:1:' + mk] && g.flags['bk:1'], 'guardian and champion beaten, big key held');
    ok(g.got['vi:1:' + bk + ':hc'] && g.got['vi:1:cellar:c1'] && g.got['vi:1:' + spotNew(1, r => r.item === 'shard')[0]], 'heart, big chest and shard taken');
    for (const [x, y, dir, kind] of d.doors) if (kind !== 'o') ok(g.flags[D.doorKey(1, x, y, dir)], 'door ' + [x, y, dir, kind] + ' open');
    for (const k of spotNew(1, r => r.push)) ok(g.flags['vp:1:' + k], 'block pushed');
    ok(g.got['vi:1:' + spotNew(1, r => r.item === 'map')[0]] && g.got['vi:1:' + spotNew(1, r => r.item === 'compass')[0]], 'map and compass chests opened');
    ok(!spotNew(1, r => r.item === 'key').some(k => g.got['vi:1:' + k]), 'the keys it never took are still there');
  });

  test('old saves: older still (before the vaults moved under the map), and by save code', () => {
    const s = oldSave(); s.w = 2;
    s.got['vi:1:4,6'] = 1; s.flags['compass:1'] = 1; // vault 1's compass room as the old table drew it
    SV.startFrom(s);
    ok(G.s.got['vi:1:' + spotNew(1, r => r.item === 'compass')[0]], 'the compass chest, read through the old layout');
    const t = oldSave();
    t.got['vi:4:' + spotOld(4, 'ladder')[0]] = 1; t.items.ladder = 1;
    const dec = SV.decode(SV.encode(t));
    ok(!dec.error, dec.error);
    SV.startFrom(dec.save);
    eq(G.s.vl, 2, 'a code is updated as it loads');
    ok(G.s.got['vi:4:cellar:c1'], 'the big chest with the ladder counts as opened');
  });

  test('new saves are made on the new layout and left alone', () => {
    const s = G.newSave('NEW', { quest: 1 });
    eq(s.vl, 2);
    s.got['vi:3:' + spotNew(3, r => r.item === 'key')[0]] = 1; s.keys[3] = 1;
    SV.startFrom(s);
    eq(G.s.keys[3], 1, 'keys kept'); ok(G.s.got['vi:3:' + spotNew(3, r => r.item === 'key')[0]], 'chest kept');
    eq(G.newSave('Q2', { quest: 2 }).vl, 2, 'Quest 2 on its new layout too (V3b)');
  });

  test('the Fen Stone plays: down the stairs, the lever drains the fen, the guardian door clears', () => {
    const H2 = loadHH(), G2 = H2.game, D2 = H2.dungeon, W2 = H2.water;
    H2.quickStart(); G2.hurtPlayer = () => {}; G2.say = () => {};
    const def = G2.Q.vaults[7], p = G2.player;
    D2.open(7, H2.under.mainDoor(7)); H2.runFrames(20); G2.msg = null;
    const go = (k) => { const [x, y] = k.split(',').map(Number); G2.sx = x; G2.sy = y; p.x = 120; p.y = 120; G2.enterRoom(D2.makeRoom(7, x, y)); H2.runFrames(3); G2.ents = G2.ents.filter(e => !e.isEnemy); G2.msg = null; };
    const st = H2.floors.links(def).find(l => l.kind === 'stairs');
    go(st.a);
    const [tx, ty] = st.at;
    p.x = tx * 16; p.y = (ty - 1) * 16; p.dir = 'down'; p.state = 'walk';
    for (let i = 0; i < 15 && p.state === 'walk' && G2.sx + ',' + G2.sy === st.a; i++) H2.runFrames(2, { down: true });
    H2.runFrames(90); G2.msg = null;
    eq(G2.sx + ',' + G2.sy, st.b, 'down in the basement');
    eq(W2.now(7), 'high', 'the fen is full');
    const w = def.water;
    go(w.lever);
    const side = [[-1, 0, 'right'], [1, 0, 'left'], [0, 1, 'up'], [0, -1, 'down']].find(([dx, dy]) => !G2.room.solidAt(w.at[0] + dx, w.at[1] + dy));
    p.x = (w.at[0] + side[0]) * 16; p.y = (w.at[1] + side[1]) * 16; p.dir = side[2]; p.state = 'walk';
    p.startAttack(); H2.runFrames(20);
    eq(W2.now(7), 'low', 'the lever lets the water out');
    const [bx, by, bdir] = w.doors.find(x => x[3] === 'low');
    go(bx + ',' + by);
    const line = W2.band(bdir).line;
    ok(line.every(([x, y]) => !G2.room.solidAt(x, y)), 'the channel before the guardian door is dry stone');
  });
}

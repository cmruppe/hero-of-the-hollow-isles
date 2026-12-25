// V3b: Quest 2's vaults redrawn by hand (67_vaults_q2.js): mini-bosses and big chests placed by hand,
// floors in vaults 4-9, water switches in the Tideglass, Sandglass and Crown; every vault on the screens
// it had under the map, the element gates where drawn; and saves made before the redraw (85_saves_v3.js).
import { loadHH, test, eq, ok } from './lib.mjs';

// the screens each vault lay on before V3b (its top-left screen; its rooms' keys are offsets from it)
const OLD_AT = { 1: [6, 12], 2: [1, 9], 3: [8, 0], 4: [2, 3], 5: [25, 8], 6: [18, 1], 7: [28, 1], 8: [12, 0], 9: [0, 0] };

export function run() {
  const HH = loadHH();
  const QS = HH.quests, F = HH.floors, WA = HH.water, L = HH.logic, U = HH.under, SV = HH.saves, G = HH.game, D = HH.dungeon;
  const Q = QS.q2();
  const gates = (d) => new Set(Object.values(d.rooms).map(r => r.gate).filter(Boolean));

  test('Quest 2 vaults: drawn on the screens they had, the entry under its door', () => {
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n], old = new Set(Object.values(SV.OLD_VAULTS[2][n].remap).map(k => { const [x, y] = k.split(',').map(Number); return (x + OLD_AT[n][0]) + ',' + (y + OLD_AT[n][1]); }));
      for (const k of Object.keys(d.rooms).filter(F.main)) if (!d.rooms[k].drop) ok(old.has(U.screenOf(d, k).join(',')), 'vault ' + n + ' room ' + k + ' on one of its old screens');
      eq(U.screenOf(d, d.entry.join(',')).join(','), Q.dungeons[n].join(','), 'vault ' + n + ' entry');
    }
  });

  test('Quest 2 vaults: sound: floors, water, the guardian with no pods, every treasure with them and the elements', () => {
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n];
      eq(F.check(d).join('; '), '', 'vault ' + n + ' floors');
      if (d.water) eq(WA.check(d).join('; '), '', 'vault ' + n + ' water');
      const plain = L.vault(d);
      ok(plain.boss, 'vault ' + n + ' guardian');
      ok(plain.items.includes(d.major), 'vault ' + n + ' big chest without pods');
      const all = L.vault(d, { bombs: true, tok: gates(d) });
      for (const [k, r] of Object.entries(d.rooms)) if (!r.drop) ok(all.reach.has(k), 'vault ' + n + ' room ' + k);
      const locks = d.doors.filter(x => x[3] === 'k').length, keys = Object.values(d.rooms).filter(r => r.item === 'key').length;
      ok(keys >= locks, 'vault ' + n + ' a key for every lock');
      ok(d.doors.some(x => x[3] === 'w'), 'vault ' + n + ' a wall to walk through');
      eq(d.doors.filter(x => x[3] === 'K').length, 1, 'vault ' + n + ' one gold door');
      eq(Object.values(d.rooms).filter(r => r.cellar).length, 1, 'vault ' + n + ' one big chest');
      ok(d.cellars.c1.big && d.cellars.c1.item === d.major, 'vault ' + n + ' the major item in the big chest');
    }
    eq(Object.values(Q.vaults[3].rooms).filter(r => r.item === 'bottle').length, 1, 'the Cragspire keeps its bottle');
  });

  test('Quest 2 vaults: the element gates stand where drawn, before a dead end with the pods', () => {
    for (const [n, behind, at, door, k] of QS.EL_VAULTS_Q2) {
      const d = Q.vaults[n], rk = (ch) => d.under.remap[QS.VAULTS_Q2[n].letters[ch]];
      const b = d.rooms[rk(behind)], a = d.rooms[rk(at)];
      eq(b.gateKind, k, 'vault ' + n + ' behind the ' + k + ' gate'); eq(b.item, 'bombs4', 'vault ' + n + ' the pods behind it');
      eq(JSON.stringify(a.elGates), JSON.stringify([{ k, door }]), 'vault ' + n + ' the gate in its doorway');
      const touches = d.doors.filter(([x, y, dir]) => x + ',' + y === rk(behind) || (x + D.DOOR[dir].d[0]) + ',' + (y + D.DOOR[dir].d[1]) === rk(behind));
      eq(touches.length, 1, 'vault ' + n + ' a dead end');
    }
  });

  test('Quest 2 vaults: each mini-boss where it was drawn, along the way to the guardian', () => {
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n], raw = QS.VAULTS_Q2[n];
      const drawn = Object.entries(raw.letters).find(([, k]) => raw.rooms[k].miniHere);
      ok(drawn, 'vault ' + n + ' a room drawn for it');
      const k = Object.keys(d.rooms).find(x => d.rooms[x].mini);
      eq(k, d.under.remap[drawn[1]], 'vault ' + n + ' the champion in that room');
      eq(d.rooms[k].mini, QS.MINIS_Q2[n], 'vault ' + n + ' its champion');
      const path = QS.mainPath(d), i = path.indexOf(k);
      ok(i >= (path.length - 1) / 4 && i <= (path.length - 1) * 3 / 4, 'vault ' + n + ' near halfway: ' + i + ' of ' + (path.length - 1));
    }
  });

  test('Quest 2 vaults: the floors as planned, and three water switches', () => {
    const floorOf = (n, pred) => { const d = Q.vaults[n]; return F.name(d, F.idx(Object.keys(d.rooms).find(k => pred(d.rooms[k])))); };
    eq([1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => Q.vaults[n].floors ? Q.vaults[n].floors.map(f => f.name).join('/') : '1F').join(' '),
      '1F 1F 1F 1F/B1 1F/B1 1F/B1/B2 1F/2F 1F/2F/3F 1F/B1/2F');
    eq([4, 5, 6, 7, 8, 9].map(n => floorOf(n, r => r.boss)).join(), '1F,B1,B2,1F,2F,2F', 'the guardians');
    eq([4, 5, 6, 7, 8, 9].map(n => floorOf(n, r => r.cellar)).join(), 'B1,B1,B1,1F,3F,B1', 'the big chests');
    eq([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => Q.vaults[n].water).join(), '5,7,9', 'water switches');
    const lw = (n) => { const w = Q.vaults[n].water; return F.name(Q.vaults[n], F.idx(w.lever)) + '>' + Q.vaults[n].floors[w.floor].name + ':' + w.start; };
    eq([5, 7, 9].map(lw).join(' '), '1F>B1:high 2F>1F:low B1>2F:high', 'each lever, the floor it floods, and how it starts');
    for (const n of [5, 7, 9]) {
      const w = Q.vaults[n].water;
      ok(w.doors.some(x => x[3] === 'low') && w.doors.some(x => x[3] === 'high'), 'vault ' + n + ' a channel and a pontoon');
    }
    ok(F.links(Q.vaults[6]).some(l => l.kind === 'hole') && F.links(Q.vaults[7]).some(l => l.kind === 'hole') && F.links(Q.vaults[8]).some(l => l.kind === 'hole'), 'holes in the Cinderdeep, Sandglass and Skyward');
  });

  // ---- saves from before the redraw ----
  const oldSave = () => { const s = G.newSave('OLDIE', { quest: 2 }); delete s.vl; return s; };
  const spotOld = (n, item) => Object.entries(Object.fromEntries(SV.OLD_VAULTS[2][n].spots.split(' ').map(p => p.split('=')))).filter(([, it]) => it === item).map(([k]) => k);
  const spotNew = (n, pred) => Object.keys(Q.vaults[n].rooms).filter(k => pred(Q.vaults[n].rooms[k]));

  test('Quest 2 old saves: a vault left half done starts fresh, keeping what was taken from it', () => {
    const s = oldSave();
    s.got['vi:3:' + spotOld(3, 'map')[0]] = 1; s.flags['map:3'] = 1;
    s.got['vi:3:' + spotOld(3, 'bottle')[0]] = 1; s.items.bottle = 1;
    s.got['vi:3:' + spotOld(3, 'key')[0]] = 1; s.keys[3] = 1;
    s.flags['dr:3:1,1,down'] = 1; s.visited['v3:1,1'] = 1; s.flags['bk:3'] = 1;
    SV.startFrom(s);
    const g = G.s;
    eq(g.vl, 2, 'updated');
    eq(g.keys[3], 0, 'its small keys gone');
    ok(g.got['vi:3:' + spotNew(3, r => r.item === 'map')[0]], 'the new map chest counts as opened');
    ok(g.got['vi:3:' + spotNew(3, r => r.item === 'bottle')[0]], 'and the bottle');
    ok(!spotNew(3, r => r.item === 'key').some(k => g.got['vi:3:' + k]), 'no key chest opened');
    ok(!g.flags['dr:3:1,1,down'] && !g.flags['bk:3'] && !Object.keys(g.visited).some(k => k.startsWith('v3:')), 'doors shut, rooms unseen');
  });

  test('Quest 2 old saves: a finished vault stays finished, the last one too', () => {
    const s = oldSave();
    s.flags['done:6'] = 1; s.shards = 1; s.items.horn = 1;
    for (const it of ['shard', 'container', 'horn', 'compass', 'map']) s.got['vi:6:' + spotOld(6, it)[0]] = 1;
    s.got['vi:9:' + spotOld(9, 'ring2')[0]] = 1;
    SV.startFrom(s);
    const g = G.s, d = G.Q.vaults[6];
    const bk = spotNew(6, r => r.boss)[0], mk = spotNew(6, r => r.mini)[0];
    ok(g.flags['boss:6:' + bk] && g.flags['mini:6:' + mk] && g.flags['bk:6'], 'guardian and champion beaten, big key held');
    ok(g.got['vi:6:' + bk + ':hc'] && g.got['vi:6:cellar:c1'] && g.got['vi:6:' + spotNew(6, r => r.item === 'shard')[0]], 'heart, big chest and shard taken');
    for (const [x, y, dir, kind] of d.doors) if ('kbK'.includes(kind)) ok(g.flags[D.doorKey(6, x, y, dir)], 'door ' + [x, y, dir, kind] + ' open');
    ok(g.got['vi:9:cellar:c1'], 'the Crown big chest taken');
  });

  test('Quest 2 old saves: by save code', () => {
    const t = oldSave();
    t.got['vi:5:' + spotOld(5, 'bracer')[0]] = 1; t.items.bracer = 1;
    const dec = SV.decode(SV.encode(t));
    ok(!dec.error, dec.error);
    SV.startFrom(dec.save);
    eq(G.s.vl, 2, 'a code is updated as it loads');
    ok(G.s.got['vi:5:cellar:c1'], 'the big chest with the bracer counts as opened');
  });

  test('the Tideglass plays: the lever in the halls drains the cistern, the channel to the guardian dries', () => {
    const H2 = loadHH(), G2 = H2.game, D2 = H2.dungeon, W2 = H2.water;
    H2.quickStart({ quest: 2 }); G2.hurtPlayer = () => {}; G2.say = () => {};
    const def = G2.Q.vaults[5], p = G2.player, w = def.water;
    D2.open(5, H2.under.mainDoor(5)); H2.runFrames(20); G2.msg = null;
    const go = (k) => { const [x, y] = k.split(',').map(Number); G2.sx = x; G2.sy = y; p.x = 120; p.y = 120; G2.enterRoom(D2.makeRoom(5, x, y)); H2.runFrames(3); G2.ents = G2.ents.filter(e => !e.isEnemy); G2.msg = null; };
    eq(W2.now(5), 'high', 'the cistern is full');
    go(w.lever);
    const side = [[-1, 0, 'right'], [1, 0, 'left'], [0, 1, 'up'], [0, -1, 'down']].find(([dx, dy]) => !G2.room.solidAt(w.at[0] + dx, w.at[1] + dy));
    p.x = (w.at[0] + side[0]) * 16; p.y = (w.at[1] + side[1]) * 16; p.dir = side[2]; p.state = 'walk';
    p.startAttack(); H2.runFrames(20);
    eq(W2.now(5), 'low', 'the lever lets the water out');
    const [bx, by, bdir] = w.doors.find(x => x[3] === 'low');
    go(bx + ',' + by);
    ok(W2.band(bdir).line.every(([x, y]) => !G2.room.solidAt(x, y)), 'the channel toward the guardian is dry stone');
  });
}

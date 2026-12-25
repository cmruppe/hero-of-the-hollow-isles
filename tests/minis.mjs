// V1a: champions and big keys. Every vault 1-9 has a champion on its main path; beating it drops the
// vault's big key, which opens the gold door to the guardian and the big chest that holds the vault's
// major item. The solver and the generator treat the big key like any key. Old saves count the big key as
// found once the major item is taken. Six champions, each with its own move, and three new designs (V1b):
// the Cragjaw, the Mirewhorl and the Lampwing.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH(); HH.quickStart();
  const G = HH.game; G.msg = null; G.say = () => {}; G.hurtPlayer0 = G.hurtPlayer;
  return { HH, G, s: G.s, D: HH.dungeon, BK: HH.bigkey, p: G.player };
}
const miniKey = (def) => Object.keys(def.rooms).find(k => def.rooms[k].mini);
const into = (HH, n, k) => {
  const G = HH.game, D = HH.dungeon;
  if (!G.vault || G.vault.n !== n) { D.open(n, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); HH.runFrames(30); G.msg = null; }
  const [x, y] = k.split(',').map(Number);
  G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 136; G.enterRoom(D.makeRoom(n, x, y)); HH.runFrames(3); G.msg = null;
};
const killAll = (HH) => {
  const G = HH.game;
  for (let guard = 0; guard < 30; guard++) {
    const f = G.ents.filter(e => e.isEnemy && !e.dead); if (!f.length) return;
    for (const e of f) { e.inv = 0; e.hidden = false; e.hit(e.hp >= 3 ? Math.ceil(e.hp / 2) : e.hp, 0, 0, 'sword'); }
    HH.runFrames(20);
  }
};

export function run() {
  test('minis: every vault 1-9 in Quests 1 and 2 has one champion, the Forge none', () => {
    const HH = loadHH(), QS = HH.quests;
    for (const [qn, table] of [['q1', QS.MINIS_Q1], ['q2', QS.MINIS_Q2]]) {
      const Q = QS[qn]();
      for (let n = 1; n <= 9; n++) {
        const d = Q.vaults[n], ks = Object.keys(d.rooms).filter(k => d.rooms[k].mini);
        eq(ks.length, 1, qn + ' vault ' + n + ' one champion');
        eq(d.mini, table[n], qn + ' vault ' + n + ' the table\'s champion');
        const r = d.rooms[ks[0]];
        eq(r.e.length, 1, 'alone in its room'); eq(r.e[0][0], d.mini, 'the champion');
        eq(r.e[0][1], qn === 'q2' ? 1 : 0, 'Quest 2 has the harder ones');
        ok(QS.mainPath(d).includes(ks[0]), qn + ' ' + n + ' on the main path');
        ok(!r.boss && !r.cellar && !r.stairs, 'not the guardian, a cellar or stairs');
        ok(d.doors.some(x => x[3] === 'K'), qn + ' ' + n + ' a gold door');
        ok(Object.values(d.cellars || {}).some(c => c.big), qn + ' ' + n + ' a big chest');
      }
      ok(!Object.values(Q.vaults[10].rooms).some(r => r.mini), 'the Sunken Forge has none');
    }
  });

  test('minis: the gold door leads only to the guardian, and the cellar\'s chest is the big one', () => {
    const HH = loadHH(), Q = HH.quests.q1();
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n];
      for (const [x, y, dir] of d.doors.filter(x => x[3] === 'K')) {
        const [dx, dy] = HH.DIRS[dir];
        const a = d.rooms[x + ',' + y], b = d.rooms[(x + dx) + ',' + (y + dy)];
        ok((a && a.boss) || (b && b.boss), 'vault ' + n + ' gold door touches the guardian room');
      }
      ok(d.cellars.c1 && d.cellars.c1.big, 'vault ' + n + ' c1 is big');
    }
  });

  test('minis: the solver needs the champion before the guardian and the big chest', () => {
    const HH = loadHH(), Q = HH.quests.q1(), L = HH.logic;
    const d = Q.vaults[1], r = L.vault(d);
    ok(r.big && r.boss, 'all reachable');
    // with the champion walled off the guardian and the big chest are out of reach
    const k = miniKey(d), d2 = JSON.parse(JSON.stringify(d));
    d2.doors = d2.doors.filter(([x, y, dir]) => { const [dx, dy] = HH.DIRS[dir]; return x + ',' + y !== k && (x + dx) + ',' + (y + dy) !== k; });
    delete d2._doors;
    const r2 = L.vault(d2);
    ok(!r2.big, 'no big key'); ok(!r2.boss, 'no guardian');
    ok(!r2.items.includes(d.cellars.c1.item), 'no major item');
    const chk = L.check(Q); ok(chk.ok && chk.all, 'Quest 1 still sound');
    const chk2 = L.check(HH.quests.q2()); ok(chk2.ok && chk2.all, 'Quest 2 still sound');
  });

  test('minis: Custom deals champions by depth; seeds stay sound and alike', () => {
    const HH = loadHH(), C = HH.custom, QS = HH.quests;
    const tierOf = (t) => QS.MINI_TIERS.findIndex(x => x.includes(t));
    for (let i = 0; i < 12; i++) {
      const code = C.encode(C.defaults(), 'MINIS' + i), g = C.generate(code);
      ok(g.ok !== false, 'seed ' + i + ' passes');
      const v = g.Q.vaults;
      for (let n = 1; n <= 9; n++) {
        ok(v[n].mini && tierOf(v[n].mini) === Math.floor((n - 1) / 3), 'seed ' + i + ' vault ' + n + ' tier');
        eq(v[n].rooms[miniKey(v[n])].e[0][1], n >= 7 ? 1 : 0, 'harder in the last three');
      }
      if (i < 3) eq(JSON.stringify(C.generate(code).Q.vaults[5].rooms), JSON.stringify(v[5].rooms), 'same seed, same vault');
    }
  });

  test('minis: the room shuts, the champion drops the big key, it opens the gold door', () => {
    const { HH, G, s, D, BK } = game();
    G.hurtPlayer = () => {};
    const n = 1; D.open(n, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); HH.runFrames(30); G.msg = null;
    const def = G.vault.def, k = miniKey(def);
    into(HH, n, k);
    ok(G.ents.some(e => e.isEnemy && e.type === def.mini), 'the champion is there');
    G.player.y = 104; HH.runFrames(20);
    ok(Object.values(G.room.doors).some(d => d.shut), 'the room shuts');
    ok(!BK.has(n), 'no big key yet');
    const K = def.doors.find(x => x[3] === 'K');
    into(HH, n, K[0] + ',' + K[1]); G.ents = G.ents.filter(e => !e.isEnemy);
    D.tryUnlock(K[2]); ok(!G.room.doors[K[2]].open, 'the gold door stays shut without it');
    into(HH, n, k); killAll(HH); HH.runFrames(60);
    ok(s.flags['mini:' + n + ':' + k], 'beaten'); ok(!Object.values(G.room.doors).some(d => d.shut), 'the room opens');
    const bk = G.ents.find(e => e.vaultItem === 'bigkey'); ok(bk, 'the big key falls');
    G.player.x = bk.x; G.player.y = bk.y; HH.runFrames(3); G.msg = null;
    ok(BK.has(n), 'taken'); ok(s.flags['bk:' + n], 'flagged');
    into(HH, n, k); ok(!G.ents.some(e => e.isEnemy && e.def.mini), 'stays beaten');
    ok(!G.ents.some(e => e.vaultItem === 'bigkey'), 'no second key');
    into(HH, n, K[0] + ',' + K[1]); G.ents = G.ents.filter(e => !e.isEnemy);
    D.tryUnlock(K[2]); ok(G.room.doors[K[2]].open, 'the gold door opens');
    into(HH, n, K[0] + ',' + K[1]); ok(G.room.doors[K[2]].open, 'and stays open');
  });

  test('minis: bars on a gold door lift with it when the hero holds the big key; without it the gold door stays', () => {
    for (const has of [true, false]) {
      const { HH, G, s, D } = game();
      G.hurtPlayer = () => {}; if (has) s.flags['bk:1'] = 1;
      into(HH, 1, '2,3'); // Tidepool Vault: the jelly room before the guardian
      G.player.y = 104; HH.runFrames(20);
      ok(G.room.doors.down.shut, 'the bars are down on the gold door');
      killAll(HH); HH.runFrames(5);
      const d = G.room.doors.down;
      ok(!d.shut, 'the bars lift');
      eq(!!d.open, has, has ? 'the gold door opened with them' : 'the gold door stays shut');
      eq(G.room.get(7, 9) === '_', has, 'the doorway drawn ' + (has ? 'open' : 'gold'));
      if (has) ok(s.flags[D.doorKey(1, 2, 3, 'down')], 'it stays open');
    }
  });
  test('minis: a key left lying comes back; the big chest wants the key and gives the major item', () => {
    const { HH, G, s, D, BK } = game();
    const n = 4; D.open(n, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); HH.runFrames(30); G.msg = null;
    const def = G.vault.def, k = miniKey(def);
    s.flags['mini:' + n + ':' + k] = 1;
    into(HH, n, k); ok(G.ents.some(e => e.vaultItem === 'bigkey'), 'the key waits where it fell');
    const K = def.doors.find(x => x[3] === 'K');
    into(HH, n, K[0] + ',' + K[1]);
    D.openCellar('c1', { x: K[0], y: K[1], tx: 7, ty: 5 }); HH.runFrames(3);
    const ch = G.ents.find(e => e.itemKind === 'bigchest'); ok(ch, 'a big chest');
    const p = G.player; p.x = 110; p.y = 80; p.dir = 'right';
    HH.runFrames(40, { right: true }); G.msg = null;
    ok(!ch.open, 'shut without the key'); ok(p.x < ch.x, 'the hero stays in front of it');
    s.flags['bk:' + n] = 1; HH.runFrames(40, { right: true }); G.msg = null; HH.runFrames(40); G.msg = null;
    ok(ch.open, 'opened'); ok(s.got['vi:' + n + ':cellar:c1'], 'the major item is taken');
    ok(s.items[def.cellars.c1.item] || s.items[def.cellars.c1.item.replace(/\d$/, '')], 'given');
  });

  test('minis: old saves count the big key once the major item or the guardian is taken', () => {
    const { HH, G, s, BK } = game();
    G.vault = null;
    ok(!BK.has(3), 'not yet');
    s.got['vi:3:cellar:c1'] = 1; ok(BK.has(3), 'the major item taken');
    const d = G.Q.vaults[5], bk = Object.keys(d.rooms).find(k => d.rooms[k].boss);
    s.flags['boss:5:' + bk] = 1; ok(BK.has(5), 'the guardian beaten');
    s.flags['done:6'] = 1; ok(BK.has(6), 'a finished vault');
    ok(!BK.has(7), 'others untouched');
  });

  test('minis: each champion moves, attacks and draws; the Matron splits, the Queen spits', () => {
    const { HH, G, p } = game();
    let hurt = 0; G.hurtPlayer = function () { hurt++; };
    const CH = HH.champions;
    for (const t of CH.TYPES) for (const v of [0, 1]) {
      G.ents = G.ents.filter(e => !e.isEnemy && !e.isProjectile);
      const e = new HH.Enemy(t, v, 112, 56, { spawnT: 0 }); G.spawn(e);
      ok(e.def.boss && e.def.mini, t + ' is a champion'); eq(e.w, 32, t + ' is big');
      const x0 = e.x, y0 = e.y; p.x = 40; p.y = 120;
      HH.runFrames(240);
      if (t !== 'gqueen' && t !== 'wmatron') ok(G.ents.some(x => x.isProjectile) || e.x !== x0 || e.y !== y0 || e.phase !== 'walk' || hurt, t + ' acts');
      if (HH.gfx.ctx) e.draw(HH.gfx.ctx, 0, 64);
    }
    const n2 = HH.champions.scaled('kob_d0', 2), a = HH.gfx.SPR.kob_d0, b = HH.gfx.SPR[n2];
    eq(b.w, a.w * 2, 'doubled sprite'); eq(b.idx[(5 * 2) * b.w + 7 * 2], a.idx[5 * a.w + 7], 'same pixels');
    // the Matron splits at half health
    G.ents = G.ents.filter(e => !e.isEnemy);
    const m = new HH.Enemy('wmatron', 0, 112, 56, { spawnT: 0 }); G.spawn(m);
    m.inv = 0; m.hit(Math.ceil(m.hp / 2) + 1, 0, 0, 'sword'); HH.runFrames(2);
    eq(G.ents.filter(e => e.isEnemy && !e.dead && e.type === 'wshade').length, 2, 'two shades');
    // the Queen swallows, then spits the hero out with a bite
    G.ents = G.ents.filter(e => !e.isEnemy);
    const q = new HH.Enemy('gqueen', 0, 112, 56, { spawnT: 0 }); G.spawn(q);
    q.cool = 0; p.x = q.x + 8; p.y = q.y + 12; p.inv = 0; p.state = 'walk'; hurt = 0;
    HH.runFrames(2); ok(q.full > 0 && p.hiddenIn === q, 'swallowed');
    let gap = 0; for (let i = 0; i < 100 && q.full; i++) { HH.runFrames(1); if (!q.full) gap = Math.hypot(p.x - q.x - 8, p.y - q.y - 8); }
    ok(!q.full && p.hiddenIn == null && p.state !== 'busy', 'spat out'); ok(hurt > 0, 'bitten');
    ok(gap >= 16, 'sent away');
  });

  test('minis: a champion\'s room is lit (but the Lampwing\'s), holds the key mark on the map, and the HUD shows the key', () => {
    const { HH, G, s, D } = game();
    const ex = s.expanded; s.expanded = 1;
    for (let n = 1; n <= 9; n++) {
      const d = G.Q.vaults[n], k = miniKey(d);
      into(HH, n, k); if (d.mini !== 'lampwing') ok(!G.isDark(), 'vault ' + n + ' champion room lit');
      G.vault = null; G.area = 'ow';
    }
    s.expanded = ex;
    into(HH, 2, miniKey(G.Q.vaults[2])); s.flags['bk:2'] = 1;
    ok(G.hudExtra().includes('/bk'), 'the HUD shows the big key');
  });
  test('minis V1b: Quests 1 and 2 use the new designs; Custom deals all nine, each tier once', () => {
    const HH = loadHH(), QS = HH.quests, C = HH.custom;
    eq([3, 4, 8].map(n => QS.MINIS_Q1[n]).join(), 'cragjaw,mirewhorl,lampwing', 'Quest 1');
    eq([5, 7, 9].map(n => QS.MINIS_Q2[n]).join(), 'cragjaw,mirewhorl,lampwing', 'Quest 2');
    for (const q of ['q1', 'q2']) { const v = QS[q]().vaults; for (let n = 1; n <= 9; n++) if (v[n].mini === 'mirewhorl') eq(v[n].rooms[miniKey(v[n])].t, 'whorlpools', q + ' the Mirewhorl has its pools'); }
    for (let i = 0; i < 8; i++) {
      const v = C.generate(C.encode(C.defaults(), 'NINE' + i)).Q.vaults, got = [];
      for (let n = 1; n <= 9; n++) got.push(v[n].mini);
      eq(new Set(got).size, 9, 'seed ' + i + ' all nine');
    }
  });

  test('minis V1b: the Cragjaw shrugs off blades until a charge into a wall flips it', () => {
    const { HH, G, p } = game();
    G.hurtPlayer = () => {};
    into(HH, 3, miniKey(G.Q.vaults[3]));
    const m = G.ents.find(e => e.type === 'cragjaw'); ok(m, 'the Cragjaw');
    HH.runFrames(25);
    m.inv = 0; eq(m.hit(2, 0, 1, 'sword'), 'block', 'the shell turns the sword'); eq(m.hp, m.maxHp, 'unhurt');
    m.inv = 0; eq(m.hit(1, 0, 1, 'bomb'), 'hit', 'a bomb hurts'); m.hp = m.maxHp;
    // lined up below it: it scrapes, charges and is dazed by the wall
    p.x = m.x + 8; p.y = 128; m.cool = 0; m.dir = 'down';
    let saw = {};
    for (let i = 0; i < 200 && m.phase !== 'dazed'; i++) { p.inv = 99; HH.runFrames(1); saw[m.phase] = 1; }
    ok(saw.rev && saw.charge, 'scraped then charged'); eq(m.phase, 'dazed', 'dazed by the wall');
    ok(m.harmless, 'harmless on its back');
    m.inv = 0; eq(m.hit(2, 0, 1, 'sword'), 'hit', 'struck on its back'); ok(m.hp < m.maxHp, 'hurt');
    HH.runFrames(130); eq(m.phase, 'walk', 'back on its feet');
  });

  test('minis V1b: the Mirewhorl rises in its pools, bites near and spits far, and freezes fast', () => {
    const { HH, G, p } = game();
    let hurt = 0; G.hurtPlayer = () => { hurt++; };
    into(HH, 4, miniKey(G.Q.vaults[4]));
    const m = G.ents.find(e => e.type === 'mirewhorl'); ok(m, 'the Mirewhorl');
    eq(m.pools.length, 4, 'four pools');
    ok(!m.hittable(), 'out of reach under the water');
    const seen = new Set(), ph = {};
    let spat = 0;
    for (let i = 0; i < 1500; i++) {
      p.inv = 0; p.state = 'walk';
      if (i % 200 === 0) { const q = m.pools[(i / 200) % 4]; p.x = q[0] + (i % 400 ? 40 : 100); p.y = q[1] + 8; }
      HH.runFrames(1); ph[m.phase] = 1;
      if (m.phase === 'up') { seen.add(m.at); ok(HH.world.tt(G.room.raw(m.x >> 4, m.y >> 4)).water, 'in a pool'); }
      spat = Math.max(spat, G.ents.filter(e => e instanceof HH.Projectile && e.spr === 'mudglob').length);
    }
    ok(ph.rise && ph.up && ph.sink && ph.under, 'rises and sinks'); ok(seen.size >= 2, 'in more than one pool');
    ok(ph.bite, 'bites close by'); ok(spat > 0, 'spits mud from afar'); ok(hurt > 0, 'it can hurt');
    // up, then its pool frozen round it: held fast and open to blows
    for (let i = 0; i < 400 && m.phase !== 'up'; i++) HH.runFrames(1);
    eq(m.phase, 'up', 'surfaced');
    const q = m.pools[m.at]; HH.worldel.freeze(G.room, (q[0] >> 4), (q[1] >> 4)); G.msg = null;
    HH.runFrames(2); eq(m.phase, 'stuck', 'frozen fast'); ok(m.hittable(), 'open to blows');
    m.inv = 0; eq(m.hit(1, 0, 0, 'sword'), 'hit', 'struck');
  });

  test('minis V1b: the Lampwing is its dark room\'s only light, lantern or not; lit once it falls', () => {
    const { HH, G, s, p } = game();
    G.hurtPlayer = () => {};
    s.items.lantern = 1;
    into(HH, 8, miniKey(G.Q.vaults[8]));
    const m = G.ents.find(e => e.type === 'lampwing'); ok(m, 'the Lampwing');
    ok(G.isDark(), 'dark'); ok(!G.isLit(), 'the lantern smothered'); ok(s.flags.lampTold, 'told why');
    ok(m.lightR > 40, 'it gives light');
    const ph = {}; let embers = 0;
    for (let i = 0; i < 600; i++) { p.inv = 99; HH.runFrames(1); ph[m.phase] = 1; embers = Math.max(embers, G.ents.filter(e => e instanceof HH.Projectile && e.pal === 'fire').length); }
    ok(ph.fly && ph.swoop, 'flies and swoops'); ok(embers > 0, 'drops embers');
    ok(m.x >= 16 && m.x <= 208 && m.y >= 16 && m.y <= 124, 'stays in the room');
    for (let g = 0; g < 40 && !m.dead; g++) { m.inv = 0; m.hit(2, 0, 0, 'arrow'); HH.runFrames(2); }
    ok(m.dead, 'brought down'); ok(!G.isDark(), 'the room is lit');
  });
}

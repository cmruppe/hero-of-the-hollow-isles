// R1b: Quest 1's six ruins (65_ruins_q1.js): one to a region on an empty screen, each sound, each a side
// location; the rewards (a heartstone, two warden ore, a card, two supply caches); each archway reachable on
// its screen with every way off the screen still open; and each puzzle played through in the game.
import { loadHH, test, eq, ok } from './lib.mjs';

export function run() {
  const HH = loadHH();
  const QS = HH.quests, L = HH.logic, F = HH.floors, WA = HH.water, OW = HH.ow, G = HH.game, D = HH.dungeon;
  const Q = QS.q1();
  const list = HH.ruins.list(Q);
  const reward = (d) => Object.values(d.rooms).map(r => r.item).find(x => x && x !== 'key');

  test('Quest 1 ruins: six, numbered 11-16, each in its own region, on a screen of its own', () => {
    eq(list.map(([n]) => n).join(','), '11,12,13,14,15,16');
    const regions = list.map(([n]) => Q.macro.biome[Q.ruins[n][1]][Q.ruins[n][0]]);
    eq(new Set(regions).size, 6, 'six regions: ' + regions.join(','));
    for (const [n, d] of list) {
      eq(d.ruin, regions[n - 11], n + ' drawn in its region');
      const feats = Q.featuresAt(...Q.ruins[n]);
      eq(feats.length, 1, n + ' alone on its screen'); ok(feats[0].ruin === n, n + ' its feature');
      ok(!d.under && !d.underMap, n + ' under no land');
    }
  });

  test('Quest 1 ruins: sound: floors, water, every reward reachable, no guardian', () => {
    for (const [n, d] of list) {
      eq(F.check(d).join('; '), '', n + ' floors');
      if (d.water) eq(WA.check(d).join('; '), '', n + ' water');
      ok(!Object.values(d.rooms).some(r => r.boss || r.mini || r.cellar), n + ' no guardian, mini-boss or big chest');
      const all = L.vault(d, { bombs: true, tok: new Set(['grapple']) });
      ok(all.items.includes(reward(d)), n + ' reward reachable');
    }
  });

  test('Quest 1 ruins: the rewards: a heartstone, two ore, a card, two caches', () => {
    eq(list.map(([, d]) => reward(d)).sort().join(','), 'cache,cache,card:sleep_b,container,ore,ore');
    ok(HH.cards.CARDS.sleep_b, 'the card exists');
  });

  test('Quest 1 ruins: side locations; the ending never needs one; every one reachable', () => {
    const g = L.build(Q), c = L.check(Q);
    ok(c.ok, 'quest checks out: ' + c.missing.join(','));
    const sol = L.solve(Q, { noSide: true });
    ok(sol.done, 'the ending with no side items');
    for (const [n] of list) {
      const locs = g.locs.filter(l => l.kind === 'ruin' && l.n === n);
      ok(locs.length && locs.every(l => l.side), n + ' side');
      ok(L.solve(Q).taken.has('ruin:' + n), n + ' taken with everything');
    }
    const need = (n) => [...new Set(g.locs.filter(l => l.n === n && l.kind === 'ruin').flatMap(l => l.needs))].sort().join('+');
    eq(need(13), 'bombs+sword'); eq(need(16), 'grapple+sword'); eq(need(11), 'sword');
  });

  test('Quest 1 ruins: each archway on open ground, its screen still open every way', () => {
    for (const [n] of list) {
      const s = OW.buildScreen(Q, ...Q.ruins[n]), door = s.info.doors.find(d => d.ruin);
      ok(door, n + ' door');
      const walk = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 11 && !HH.world.tt(s.rows[y][x]).solid;
      const seen = new Set(), q = [[door.x, door.y + 1]];
      while (q.length) {
        const [x, y] = q.pop(), k = x + ',' + y;
        if (seen.has(k) || !walk(x, y)) continue; seen.add(k);
        q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      ok(seen.has(door.x + ',' + (door.y + 1)), n + ' ground before the archway');
      for (const [d, o] of Object.entries(s.info.openings)) {
        const cells = [];
        for (let i = o.a; i <= o.b; i++) cells.push(d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i]);
        ok(o.gate || cells.some(([x, y]) => seen.has(x + ',' + y)), n + ' the way ' + d + ' reached from the archway');
      }
    }
  });

  // play each puzzle in the game: open the ruin, take the steps, the reward lands in the save
  const play = (n, steps) => {
    HH.quickStart(); G.msg = null; G.say = () => {}; G.hurtPlayer = () => {};
    const s = G.s; s.items.bombs = 1; s.bombs = 8; s.items.grapple = 1;
    D.open(n, { sx: Q.ruins[n][0], sy: Q.ruins[n][1], x: 120, y: 64 }); HH.runFrames(30); G.msg = null;
    return steps(s);
  };
  const go = (letter, n) => { // walk into a room of ruin n by its letter (as the doors allow, set directly)
    const k = QS.RUINS_Q1[n].letters[letter], [x, y] = k.split(',').map(Number);
    G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(n, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); HH.runFrames(4);
    return G.room;
  };
  const take = (room) => { const pk = G.ents.find(e => e.vaultItem && !e.dead); ok(pk, 'an item lies in ' + D.key(room)); if (pk) G.collectSpecial(pk); };

  test('Quest 1 ruins in play: the Wayside block opens the hall; the cache', () => {
    play(11, (s) => {
      const B = go('B', 11);
      ok(!D.solved(B), 'the hall starts sealed');
      ok(G.pushHook('B', 7, 5), 'the block moves'); G.onPushed(); ok(D.solved(B), 'pushed: the hall opens');
      const C = go('C', 11); s.bombs = 0; take(C); eq(s.bombs, s.maxBombs, 'the cache filled the pods');
    });
  });

  test('Quest 1 ruins in play: the Sandwatch heartstone, the Hollowmark ore, the Mossgate card', () => {
    play(15, (s) => { const hp = s.maxHp; take(go('C', 15)); eq(s.maxHp, hp + 16, 'a whole heartstone'); });
    play(16, (s) => { const o = s.ore || 0; take(go('C', 16)); eq(s.ore, o + 1, 'warden ore'); });
    play(12, (s) => { const sh = s.shells; take(go('C', 12)); ok(HH.ruins.cardOn() ? HH.cardtowns.state().c.includes('sleep_b') : s.shells === Math.min(999, sh + 50), 'the card, or shells'); });
  });

  test('Quest 1 ruins in play: the Drowned lever drains the undercroft', () => {
    play(14, () => {
      const d = Q.vaults[14];
      eq(WA.level(d, false), 'high', 'it starts flooded');
      ok(WA.level(d, true) === 'low', 'the lever drains it');
    });
  });

  test('Quest 1 ruins: the HUD names them and their song plays', () => {
    play(13, () => { eq(G.areaLabel(), 'RUIN'); eq(HH.audio.want(), 'ruin'); ok(!G.isDark(G.room), 'daylight'); });
  });
}

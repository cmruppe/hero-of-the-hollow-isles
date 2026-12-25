// E5b: rain basins. An old stone basin fills in its region's storm and drains after; full, a chest
// basin's sunken chest floats up (open it once), a vine trough's vine climbs to a ledge cache, and any
// full basin fills a bottle. Four per quest in rainy regions, all side rewards the solver reaches.
import { loadHH, test, eq, ok } from './lib.mjs';

// the hero on a basin's screen, the basin dry or full
function on(HH, id, full) {
  const G = HH.game, Q = G.Q, BS = HH.basins, d = Q.basins[id];
  const biome = Q.macro.biome[d.at[1]][d.at[0]];
  Object.assign(G.s.flags, { bsTold: 1, 'bsFull:chest': 1, 'bsFull:vine': 1 });
  G.s.frames = full ? BS.fullAt(biome) : BS.dryAt(biome);
  G.teleport(d.at[0], d.at[1], 120, 120); HH.runFrames(3); G.msg = null;
  G.s.frames = full ? BS.fullAt(biome) : BS.dryAt(biome);
  G.ents = G.ents.filter(e => !e.isEnemy);
  return { G, BS, b: G.room.screen.info.basin, p: G.player, biome };
}
const kindOf = (Q, k) => Object.keys(Q.basins).find(id => Q.basins[id].k === k);

export function run() {
  test('basins: the water rises in the storm and drains after', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game, BS = HH.basins, WX = HH.weather;
    for (const biome of ['graveyard', 'swamp', 'lake']) {
      const off = WX.BIOME[biome].off, at = (t) => { G.s.frames = (WX.CYCLE * 4 + t - off) % WX.CYCLE; return BS.level(biome); };
      eq(at(0), 0, biome + ' dry as the storm starts');
      ok(at(BS.FILL_AT + BS.FILL / 2) > 0.3 && at(BS.FILL_AT + BS.FILL / 2) < 0.75, biome + ' filling');
      eq(at(WX.STORM - 1), 1, biome + ' brim-full in the storm');
      ok(at(WX.STORM + 300) >= BS.FULL, biome + ' still full a while after');
      ok(at(WX.STORM + 900) < BS.FULL, biome + ' draining later');
      eq(at(WX.CYCLE - 10), 0, biome + ' dry before the next storm');
      ok(BS.level(biome) === at(WX.CYCLE - 10), 'the same at the same play time');
    }
    eq(BS.level('meadow'), 0, 'no rain, no water');
  });

  test('basins: a sunken chest floats up when full; opened once, it stays empty', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {};
    const id = kindOf(G.Q, 'chest');
    let { BS, b, p } = on(HH, id, false);
    ok(G.room.solidAt(b.x, b.y) && G.room.solidAt(b.x + 2, b.y + 1), 'the basin is solid');
    ok(G.ents.some(e => e.itemKind === 'basin'), 'basin drawn');
    const below = () => { p.x = b.chest[0] * 16; p.y = (b.chest[1] + 1) * 16 + 2; p.dir = 'up'; p.state = 'walk'; G.msg = null; };
    below(); HH.runFrames(3);
    ok(!G.s.got['bs:' + id], 'dry: the chest is out of reach');
    ({ BS, b, p } = on(HH, id, true)); ok(BS.full(G.room), 'full');
    G.s.shells = 0; const shells = 0;
    below(); HH.runFrames(3);
    ok(G.s.got['bs:' + id], 'opened');
    const item = G.Q.basins[id].item;
    eq(G.s.shells - shells, item === 'purse' ? 200 : 50, 'gave ' + item);
    const shells2 = G.s.shells;
    HH.runFrames(80); G.msg = null; below(); HH.runFrames(3);
    eq(G.s.shells, shells2, 'nothing more from it');
    ({ BS, b, p } = on(HH, id, true)); below(); HH.runFrames(3);
    eq(G.s.shells, shells2, 'empty in the next storm');
  });

  test('basins: a vine climbs from the full trough to the ledge and holds while the hero is up there', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.hurtPlayer = () => {};
    const id = kindOf(G.Q, 'vine');
    let { BS, b, p, biome } = on(HH, id, false);
    const [vx, vy] = b.vine;
    ok(G.room.solidAt(vx, vy), 'dry: rock where the vine grows');
    ok(G.room.solidAt(b.x, b.y), 'the trough is solid');
    const cache = G.ents.find(e => e.basinId === id);
    ok(cache, 'the cache waits on the ledge');
    // standing below the rock, walk up: blocked while dry
    p.x = vx * 16; p.y = (vy + 1) * 16; p.dir = 'up';
    HH.runFrames(30, { up: true });
    ok(p.y > vy * 16 + 4, 'cannot climb dry rock (y ' + p.y + ')');
    ({ BS, b, p } = on(HH, id, true));
    ok(!G.room.solidAt(vx, vy), 'full: the vine is a way up');
    p.x = vx * 16; p.y = (vy + 1) * 16; p.dir = 'up'; G.msg = null;
    HH.runFrames(40, { up: true }); HH.runFrames(2);
    ok(p.y < vy * 16, 'up on the ledge (y ' + p.y + ')');
    ok(G.room.bsHold, 'the vine holds');
    G.s.frames = BS.dryAt(biome); HH.runFrames(2);
    ok(!BS.full(G.room) && !G.room.solidAt(vx, vy), 'drained, but the vine still holds the way down');
    ok(G.s.got['bs:' + id], 'the cache was picked up on the way');
    HH.runFrames(40, { down: true }); HH.runFrames(2);
    ok(p.y > vy * 16 + 4, 'back down (y ' + p.y + ')');
    ok(!G.room.bsHold && G.room.solidAt(vx, vy), 'the vine is gone once the hero is down and the water is gone');
    ({ BS, b, p } = on(HH, id, true));
    ok(!G.ents.some(e => e.basinId === id), 'the cache stays taken');
  });

  test('basins: an empty bottle fills from a full basin, even in the swamp', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game, IT = HH.items, HS = HH.herostatus; G.hurtPlayer = () => {};
    const id = Object.keys(G.Q.basins).find(k => G.Q.macro.biome[G.Q.basins[k].at[1]][G.Q.basins[k].at[0]] === 'swamp');
    ok(id, 'a swamp basin in Quest 1');
    IT.give('bottle'); G.s.bSel = 'bt1';
    let { b, p } = on(HH, id, false);
    const face = () => { p.x = b.x * 16; p.y = (b.y + b.h) * 16 + 1; p.dir = 'up'; };
    face(); eq(HS.use(0), null, 'nothing in a dry basin');
    ({ b, p } = on(HH, id, true)); face();
    eq(HS.use(0), 'scoop', 'a full basin fills it');
    G.msg = null; HH.runFrames(1, { B: true }); HH.runFrames(40);
    eq(G.s.bottles[0], 'water', 'clean water');
  });

  test('basins: no foe starts on the ledge or beside the basin', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game;
    for (const id of Object.keys(G.Q.basins)) {
      const { b } = on(HH, id, false);
      for (let i = 0; i < 200; i++) {
        const t = G.randomTile(() => true); if (!t) break;
        const [tx, ty] = t.length ? t : [Math.floor(t.x / 16), Math.floor(t.y / 16)];
        ok(!(tx >= b.x - 1 && tx <= b.x + b.w && ty >= b.y - 1 && ty <= b.y + b.h), id + ' not beside the basin');
        if (b.ledge) ok(!(tx >= b.ledge[0] && tx < b.ledge[0] + b.ledge[2] && ty >= b.ledge[1] && ty <= b.ledge[1] + b.ledge[3]), id + ' not on the ledge');
      }
    }
  });

  test('basins: four in each quest, sound where they stand, all reached by the solver as side rewards', () => {
    const HH = loadHH(), QS = HH.quests, L = HH.logic, OW = HH.ow;
    for (const qn of ['q1', 'q2']) {
      const Q = QS[qn](); Q.macro = Q.macro || OW.parseMacro(Q.macroText);
      const ids = Object.keys(Q.basins);
      eq(ids.length, 4, qn + ' four basins');
      eq(ids.filter(id => Q.basins[id].k === 'chest').length, 2, qn + ' two chests');
      const sol = L.solve(Q, {});
      for (const id of ids) {
        const d = Q.basins[id];
        ok(QS.BASIN_BIOMES.includes(Q.macro.biome[d.at[1]][d.at[0]]), qn + ' ' + id + ' rains there');
        ok(QS.basinSound(OW.buildScreen(Q, d.at[0], d.at[1])), qn + ' ' + id + ' sound');
        ok(sol.taken.has('basin:' + id), qn + ' ' + id + ' reached');
      }
      const end = L.solve(Q, { noSide: true });
      ok(end.done, qn + ' the ending needs no basin');
    }
    const Q2 = QS.q2();
    ok(!Q2.openPieces[QS.BASIN_DROP_Q2], 'the open piece moved into the basin');
    ok(Object.values(Q2.basins).some(b => b.item === 'piece'), 'a heart piece in a Quest 2 basin');
    eq((HH.pieces.total(Q2) - HH.logic.build(Q2).locs.filter(l => l.kind === 'ruin' || l.id.startsWith('cave:watch')).reduce((a, l) => a + l.gives.filter(x => x === 'piece').length, 0)), 52, '52 pieces still, besides the ruins\'');
    ok(!Object.values(QS.q1().basins).some(b => b.item === 'piece'), 'no pieces in Quest 1');
  });

  test('basins: Custom Quest places them by seed, sound and the same each time', () => {
    const HH = loadHH(), C = HH.custom, QS = HH.quests, OW = HH.ow;
    let four = 0;
    for (let i = 0; i < 12; i++) {
      const code = C.encode(C.defaults(), 'BSN' + String(i).padStart(3, '0'));
      const Q = C.generate(code).Q, ids = Object.keys(Q.basins || {});
      ok(ids.length >= 2, 'seed ' + i + ' has basins');
      if (ids.length === 4) four++;
      for (const id of ids) {
        const d = Q.basins[id];
        ok(QS.BASIN_BIOMES.includes(Q.macro.biome[d.at[1]][d.at[0]]), 'seed ' + i + ' ' + id + ' rains there');
        ok(QS.basinSound(OW.buildScreen(Q, d.at[0], d.at[1])), 'seed ' + i + ' ' + id + ' sound');
      }
      if (i < 3) eq(JSON.stringify(C.generate(code).Q.basins), JSON.stringify(Q.basins), 'seed ' + i + ' deterministic');
      if (i === 0) ok(/RAIN BASINS/.test(C.spoiler(code)), 'in the spoiler log');
    }
    ok(four >= 10, 'mostly four (' + four + '/12)');
  });
}

// R1a: ruins, the engine (97_ruins.js): a ruin is a vault table with ruin: biome, entered by an archway
// on the land, a side location for the solver, never dark, never under the map; its rewards.
import { loadHH, test, eq, ok } from './lib.mjs';

// a small test ruin: an entry court, a key room, a locked door to the reward
export const TEST_RUIN = (QS) => QS.drawVault({
  name: 'TEST RUIN', pal: 0, ruin: 'meadow',
  floors: [{ name: '1F', level: 0, map: ['A-BkC', '  |', '  E'] }],
  rooms: { E: { t: 'corners' }, B: { t: 'pillars' }, A: { t: 'empty', e: [['blob', 0, 2]], item: 'key', how: 'clear' }, C: { t: 'statues', item: 'piece', how: 'floor' } },
});

export function withRuin(HH, at) {
  const QS = HH.quests, Q0 = QS.q1();
  const def = Object.assign({}, Q0, { vaults: Object.assign({}, Q0.vaults, { 11: TEST_RUIN(QS) }), ruins: { 11: at },
    caves: Object.fromEntries(Object.entries(Q0.caves).filter(([, c]) => !c.watch)) }); // (no ruin here carries the Waking tune, so no watcher caves, H1)
  delete def.featuresAt;
  return QS.makeQuest(def);
}

export function run() {
  const HH = loadHH();
  const QS = HH.quests, L = HH.logic, OW = HH.ow, G = HH.game, D = HH.dungeon, R = HH.ruins;
  const AT = [15, 14];
  const Q = withRuin(HH, AT);

  test('ruins: drawn with a biome, under no land', () => {
    const d = Q.vaults[11];
    eq(d.ruin, 'meadow'); ok(!d.underMap && !d.under, 'no under-the-map table');
    ok(R.is(d) && !R.is(Q.vaults[1]), 'R.is');
    eq(R.list(Q).map(([n]) => n).join(','), '11');
  });

  test('ruins: the archway on its screen opens the ruin', () => {
    ok(Q.featuresAt(...AT).some(f => f.ruin === 11), 'a ruin feature');
    const s = OW.buildScreen(Q, ...AT), door = s.info.doors.find(d => d.ruin);
    ok(door && door.kind === 'dungeon' && door.ref === 11, 'a vault door to ruin 11');
    eq(s.rows[door.y][door.x] + s.rows[door.y][door.x + 1], 'aa', 'the archway tiles');
    eq(HH.world.tt('a').trig, 'dungeon'); ok(['f', 'y', 'g', 'm', 't', 'r', 'k', 'q'].every(c => HH.world.tt(c).solid), 'lintel, columns, walls and stones are solid');
    ok(s.rows[door.y + 1][door.x] !== undefined && !HH.world.tt(s.rows[door.y + 1][door.x]).solid, 'open ground below the archway');
  });

  test('ruins: a side location; the ending never needs one; everything still reachable', () => {
    const g = L.build(Q), loc = g.locs.find(l => l.id === 'ruin:11');
    ok(loc && loc.side, 'ruin:11 is a side location');
    ok(loc.gives.includes('piece') && loc.gives.includes('rn:11'), 'gives its reward and its token');
    ok(L.isSide('rn:11'), 'its token is side');
    const c = L.check(Q);
    ok(c.ok, 'quest checks out: ' + c.missing.join(','));
    const plain = L.check(QS.q1());
    eq(g.locs.filter(l => l.kind === 'piece' || l.gives.includes('piece')).length, L.build(QS.q1()).locs.filter(l => l.gives.includes('piece')).length + 1, 'one more heart piece');
    ok(plain.ok, 'Quest 1 untouched');
  });

  test('ruins: walking under the archway opens the ruin; leaving comes back out below it', () => {
    HH.quickStart(); G.msg = null; G.say = () => {};
    G.Q = Q; G.ow = QS.overworld(Q); G.area = 'ow'; G.sx = AT[0]; G.sy = AT[1]; G.enterRoom(G.makeRoom(...AT));
    const door = G.room.screen.info.doors.find(d => d.ruin);
    G.player.x = door.x * 16; G.player.y = door.y * 16; G.onTrigger('dungeon', door.x, door.y); HH.runFrames(60);
    eq(G.area, 'dungeon'); eq(G.vault && G.vault.n, 11);
    D.leave(); HH.runFrames(60);
    eq(G.area, 'ow'); eq(G.sx + ',' + G.sy, AT.join(','));
    ok(G.player.y >= (door.y + 1) * 16 - 8, 'below the archway');
  });

  test('ruins: never dark, the ruin label and song', () => {
    HH.quickStart(); G.msg = null; G.say = () => {};
    G.Q = Q;
    const ret = { sx: AT[0], sy: AT[1], x: 120, y: 64 };
    D.open(11, ret);
    eq(G.area, 'dungeon'); eq(G.room.ruin, 'meadow', 'the room knows its biome');
    ok(!G.isDark(G.room), 'not dark');
    eq(G.areaLabel(), 'RUIN');
    eq(HH.audio.want(), 'ruin');
    eq(G.room.pal.ruin, 'meadow', 'the ruin palette');
  });

  test('ruins: rewards: a card (or shells), the supply cache', () => {
    const s = G.s;
    s.items.bombs = 1; s.bombs = 0; s.items.bow = 1; s.arrows = 0; s.ammo = { fire: 2 }; s.bottles = ['empty', 'water'];
    HH.items.give('cache');
    eq(s.bombs, s.maxBombs); eq(s.arrows, s.maxArrows); eq(s.ammo.fire, HH.elements.MAX); eq(s.bottles.join(','), 'anti,water');
    const shells = s.shells;
    G.collectSpecial({ vaultItem: 'card:child', kind: 'card', card: 'child' });
    ok(HH.ruins.cardOn() ? (HH.cardtowns.state().c.includes('child')) : s.shells === Math.min(999, shells + 50), 'a card, or shells with the card game off');
  });
}

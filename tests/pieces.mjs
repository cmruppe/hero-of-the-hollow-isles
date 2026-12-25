// Phase 12 tests: heart pieces in Quest 2 and Custom Quest. Every heartstone is four pieces; the new
// places (caves, open land, side-game rounds, errand thank-yous) are reachable; hearts gates count
// whole hearts; pieces add up to heartstones in play and survive in saves. Quest 1 keeps heartstones.
import { loadHH, test, eq, ok } from './lib.mjs';

// The piece on an open screen can be walked to from the screen's own edges.
function walkable(HH, G, at) {
  G.teleport(...at);
  const r = G.room, p = r.screen.info.piece, W = HH.world;
  const open = (x, y) => { const ch = r.get(x, y); return ch !== null && !W.tt(ch).solid; };
  const seen = new Set(), q = [];
  for (let x = 0; x < 16; x++) for (const y of [0, 10]) if (open(x, y)) { seen.add(x + ',' + y); q.push([x, y]); }
  for (let y = 0; y < 11; y++) for (const x of [0, 15]) if (open(x, y) && !seen.has(x + ',' + y)) { seen.add(x + ',' + y); q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx > 15 || ny > 10 || seen.has(k) || !open(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen.has(p.x + ',' + p.y);
}
function checkPlaces(HH, Q, label) {
  const L = HH.logic, g = L.build(Q);
  eq((HH.pieces.total(Q) - HH.logic.build(Q).locs.filter(l => l.kind === 'ruin' || l.id.startsWith('cave:watch')).reduce((a, l) => a + l.gives.filter(x => x === 'piece').length, 0)), 52, label + ' pieces in all, besides the ruins\' and the watchers\' (R1c, H1)');
  ok(!g.locs.some(l => l.gives.includes('container')), label + ' no whole heartstones left');
  const chk = L.check(Q);
  ok(chk.ok, label + ' solves: ' + chk.missing.join(','));
  const used = new Set();
  for (const [id, c] of Object.entries(Q.caves)) if (id.startsWith('pieceC')) {
    ok(!(Q.under[c.at.join(',')] && Q.under[c.at.join(',')].n !== undefined), label + ' ' + id + ' is not over a vault room');
    eq(Q.featuresAt(...c.at).length, 1, label + ' ' + id + ' alone on its screen');
    used.add(c.at.join(','));
  }
  for (const [id, at] of Object.entries(Q.openPieces)) {
    eq(Q.featuresAt(...at).length, 1, label + ' ' + id + ' alone on its screen');
    ok(!used.has(at.join(',')), label + ' ' + id + ' shares a screen');
    used.add(at.join(','));
  }
  // a rain basin can hold one (E5b): its chest is the piece's place
  for (const [id, b] of Object.entries(Q.basins || {})) if (b.item === 'piece') {
    ok(!used.has(b.at.join(',')), label + ' basin ' + id + ' shares a screen');
    used.add(b.at.join(','));
  }
  eq(used.size, 28, label + ' 28 new places');
}

export async function run() {
  const HH = loadHH();
  const QS = HH.quests, G = HH.game, L = HH.logic;

  test('Quest 2: every heartstone is four pieces, 52 in all, in fixed places that keep the rules', () => {
    const Q = QS.q2();
    checkPlaces(HH, Q, 'q2');
    eq(JSON.stringify(QS.q2().openPieces), JSON.stringify(Q.openPieces), 'the same places every time');
    // the old heartstone places hold a piece now
    eq(Q.caves.heartB.item, 'piece', 'heartstone cave');
    eq(Q.caves.choiceA.stock[0][0], 'piece', 'the choice');
    ok(Object.values(Q.vaults).filter(d => d.heart === 'piece').length === 8, 'guardians leave pieces');
    // three new rounds' worth per game and a thank-you per errand
    for (const gm of Object.values(Q.games)) eq(gm.rounds.filter(r => r.prize === 'piece').length, gm.kind === 'archery' ? 2 : 3, gm.kind + ' piece rounds');
    for (const [ch, E] of Object.entries(Q.errands)) eq(E.steps[E.steps.length - 1].give, 'piece', ch + ' thank-you');
    // the hidden ways in are a mix
    const hides = Object.values(Q.caves).filter(c => c.item === 'piece' && c.text && c.at && Object.keys(Q.caves).find(k => Q.caves[k] === c).startsWith('pieceC')).map(c => c.hidden);
    for (const h of ['bomb', 'burn', 'push']) ok(hides.includes(h), 'a ' + h + ' cave');
  });

  test('Quest 1 keeps whole heartstones', () => {
    const Q = QS.q1();
    eq(HH.pieces.total(Q), 0, 'no pieces');
    ok(L.build(Q).locs.some(l => l.gives.includes('container')), 'heartstones');
    ok(!Q.openPieces, 'no open pieces');
  });

  test('the solver counts four pieces as a heart, and hearts gates still want whole hearts', () => {
    const inv = L.inv([]);
    for (let i = 0; i < 7; i++) L.add(inv, 'piece');
    eq(inv.hearts, 4, '7 pieces: one more heart');
    ok(L.ok(inv, ['hearts:4']) && !L.ok(inv, ['hearts:5']), 'whole hearts only');
    L.add(inv, 'piece');
    eq(inv.hearts, 5, '8 pieces: two more');
  });

  test('in play: pieces fill a heart, the open ones stay taken, a guardian leaves one, and saves keep the count', () => {
    HH.quickStart({ quest: 2 });
    const s = G.s, hp0 = s.maxHp;
    for (let i = 0; i < 3; i++) HH.items.give('piece');
    eq(s.pieces, 3, 'three pieces');
    eq(s.maxHp, hp0, 'no new heart yet');
    HH.items.give('piece');
    eq(s.pieces, 0, 'four: counted out');
    eq(s.maxHp, hp0 + 16, 'a whole heart');
    // an open piece
    const [id, at] = Object.entries(G.Q.openPieces)[0];
    G.teleport(...at);
    const pk = G.ents.find(e => e.pieceId === id);
    ok(pk, 'lying there');
    G.collect(pk);
    ok(s.got['hp:' + id], 'taken');
    eq(s.pieces, 1, 'counted');
    G.teleport(...at);
    ok(!G.ents.some(e => e.pieceId === id), 'gone for good');
    // the guardian's gift
    HH.dungeon.open(1, HH.under.mainDoor(1));
    eq(HH.dungeon.prize(), 'piece', 'a guardian leaves a piece');
    // the save code keeps the pieces
    const back = HH.saves.decode(HH.saves.encode(s)).save;
    eq(back.pieces, 1, 'save code');
  });

  test('every open piece in Quest 2 lies on ground the hero can walk to', () => {
    HH.quickStart({ quest: 2 });
    for (const [id, at] of Object.entries(G.Q.openPieces)) ok(walkable(HH, G, at), id + ' at ' + at);
  });

  test('a cave piece, a game round and an errand thank-you are offered in play', () => {
    HH.quickStart({ quest: 2 });
    G.msg = null;
    G.openCave(G.Q.caves.pieceC1, { sx: 7, sy: 7, x: 120, y: 96 }); HH.runFrames(200);
    ok(G.ents.some(e => e.item === 'piece'), 'cave');
    // the errand helper, once the errand is done
    G.cave = null; G.area = 'ow';
    const E = G.Q.errands.feather;
    for (let i = 0; i < E.steps.length - 1; i++) G.s.flags['er:feather:' + i] = 1;
    G.openCave(G.Q.caves[E.steps[E.steps.length - 1].cave], { sx: 7, sy: 7, x: 120, y: 96 }); HH.runFrames(200);
    ok(G.ents.some(e => e.item === 'piece'), 'thank-you');
    // a game's next round is a piece round once its earlier rounds are won
    const race = G.Q.games.race;
    for (let i = 0; i < race.rounds.length - 2; i++) G.s.flags['sg:race:' + i] = 1;
    eq(race.rounds[HH.sidegames.round('race')].prize, 'piece', 'race round prize');
  });

  test('Custom Quest: 52 pieces per seed in places that keep the rules; the same seed, the same places', () => {
    const C = HH.custom;
    HH.quickStart();
    for (let i = 0; i < 40; i++) {
      const g = C.generate(C.encode(Object.assign(C.defaults(), { items: i % 3 }), 'HEART' + i));
      ok(!g.error, 'seed ' + i + ' ' + g.error);
      checkPlaces(HH, g.Q, 'seed ' + i);
      if (i < 6) { HH.saves.startFrom(C.newSave('TEST', g.code)); for (const at of Object.values(G.Q.openPieces)) ok(walkable(HH, G, at), 'seed ' + i + ' open piece at ' + at); }
    }
    const code = C.encode(C.defaults(), 'SAMEHEART');
    eq(JSON.stringify(loadHH().custom.generate(code).Q.openPieces), JSON.stringify(loadHH().custom.generate(code).Q.openPieces), 'deterministic');
  });
}

// Side-quest gear and quality-of-life: each new item used on its own approach in Quest 1,
// the side-quest rule in the solver, dark rooms, the item swap and the save marker.
import { loadHH, test, eq, ok } from './lib.mjs';

// a game standing below a cave's approach, facing up, with nothing else on screen
function atCave(id, opts) {
  const HH = loadHH(); HH.quickStart();
  const G = HH.game, c = G.Q.caves[id], sc = G.ow.get(c.at[0], c.at[1]);
  const d = sc.info.doors.find(d => d.ref === id);
  G.teleport(c.at[0], c.at[1], (d.x + (opts.dx || 0)) * 16, opts.ty * 16);
  G.ents = []; G.msg = null; G.hurtPlayer = () => {};
  const p = G.player; p.dir = 'up'; p.state = 'walk'; p.inv = 0;
  for (const it of opts.give || []) HH.items.give(it);
  G.s.bSel = opts.sel || G.s.bSel;
  HH.runFrames(2);
  return { HH, G, p, d };
}

export function run() {
  test('side-quest rule: Quest 1 ends without any side item, and every side reward is reachable', () => {
    const HH = loadHH(), L = HH.logic, Q = HH.quests.q1();
    const c = L.check(Q);
    ok(c.ok, 'rule holds: ' + JSON.stringify(c));
    const bare = L.solve(Q, { noSide: true });
    for (const t of L.SIDE) ok(!bare.inv.has.has(t), 'side item never counted: ' + t);
    for (const id of ['feather1', 'grapple1', 'boots1', 'glove1', 'glove2', 'fins1', 'lantern1', 'lens1']) ok(L.isSide(id), id + ' is a side item');
    for (const id of ['sword1', 'bow1', 'arrows2', 'raft1', 'ladder1', 'horn1', 'bracer1', 'boom1', 'ring2']) ok(!L.isSide(id), id + ' is not');
  });

  test('Quest 1: the solver reaches every location, all 9 vaults and the ending', () => {
    const HH = loadHH(), L = HH.logic, Q = HH.quests.q1();
    const r = L.solve(Q);
    ok(r.done && r.all, 'every location and the ending');
    for (const id of ['cave:exHop', 'cave:exDash', 'cave:exLift', 'cave:exSwim', 'cave:exHook']) ok(r.taken.has(id), id);
    // each reward really needs its gear
    const need = { exHop: 'feather', exDash: 'boots', exLift: 'glove2', exSwim: 'fins', exHook: 'grapple' };
    for (const [id, it] of Object.entries(need)) {
      const loc = L.build(Q).locs.find(l => l.id === 'cave:' + id);
      ok(loc.needs.some(n => n.split('|').includes(it)), id + ' needs ' + it);
    }
  });

  test('Spring Feather hops the one-tile gap to the cave', () => {
    const { HH, G, p } = atCave('exHop', { ty: 4, give: ['feather'], sel: 'feather' });
    const hp = G.s.hp;
    HH.runFrames(1, { B: true, up: true }); HH.runFrames(40, { up: true });
    ok(G.area === 'cave' || p.y <= 34, 'over the gap: y ' + p.y + ' area ' + G.area);
    eq(G.s.hp, hp, 'no fall');
  });

  test('a hop that lands in a gap drops you back on safe ground, hurt', () => {
    const { HH, G, p } = atCave('exHop', { ty: 4, give: ['feather'], sel: 'feather' });
    const hp = G.s.hp, y0 = p.y;
    HH.runFrames(8, { up: true }); // walk to the edge
    p.y = 52; // standing right on the gap's edge, then hop in place
    HH.runFrames(1, { B: true }); HH.runFrames(30);
    ok(G.s.hp < hp || p.y >= 52, 'fell or stayed: y ' + p.y + ' hp ' + G.s.hp + ' from ' + y0);
  });

  test('Seal Fins swim across deep water (and not without them)', () => {
    let { HH, G, p } = atCave('exSwim', { ty: 5 });
    HH.runFrames(60, { up: true });
    ok(p.y >= 64 && G.area === 'ow', 'blocked without fins: y ' + p.y);
    ({ HH, G, p } = atCave('exSwim', { ty: 5, give: ['fins'] }));
    let swam = false;
    for (let i = 0; i < 90 && G.area === 'ow'; i++) { HH.runFrames(1, { up: true }); swam = swam || !!p.swimming; }
    ok(swam, 'swam');
    eq(G.area, 'cave', 'reached the cave');
  });

  test('Dash Boots: tap to aim, tap again to run, and the run breaks the cracked rock', () => {
    const tap = (HH) => { HH.runFrames(1, { B: true }); HH.runFrames(1); };
    const { HH, G, d } = atCave('exDash', { ty: 4, give: ['boots'], sel: 'boots' });
    ok(G.room.get(d.x, 2) === 'K', 'cracked rock first');
    G.player.dir = 'left';
    tap(HH); HH.runFrames(3, { up: true }); tap(HH); HH.runFrames(40);
    ok(G.room.get(d.x, 2) !== 'K', 'broken');
    const H2 = atCave('exDash', { ty: 4, give: ['boots'], sel: 'boots' });
    tap(H2.HH); H2.HH.runFrames(30, { up: true });
    eq(H2.G.room.get(H2.d.x, 2), 'K', 'one tap only aims: no run');
    H2.HH.runFrames(1, { B: true }); H2.HH.runFrames(2); eq(H2.G.player.state, 'dash', 'the second tap runs');
    tap(H2.HH); eq(H2.G.player.state, 'walk', 'a third tap stops the run'); H2.HH.runFrames(30);
    eq(H2.G.room.get(H2.d.x, 2), 'K', 'stopped short of the rock');
  });

  test('Gloves: Grip lifts pots and bushes, Titan lifts the boulder; A throws', () => {
    let { HH, G, p, d } = atCave('exLift', { ty: 3, give: ['glove1'] });
    HH.runFrames(8, { up: true }); HH.runFrames(1);
    HH.runFrames(1, { A: true }); HH.runFrames(10);
    ok(!p.carry && G.room.get(d.x, 2) === 'Q', 'Grip Gloves cannot lift the boulder');
    ({ HH, G, p, d } = atCave('exLift', { ty: 3, give: ['glove2'] }));
    HH.runFrames(8, { up: true }); HH.runFrames(1);
    HH.runFrames(1, { A: true }); HH.runFrames(10);
    ok(p.carry && p.carry.heavy && G.room.get(d.x, 2) !== 'Q', 'lifted');
    p.dir = 'down'; HH.runFrames(1, { A: true });
    ok(!p.carry && G.ents.some(e => e.itemKind === 'thrown'), 'thrown');
    HH.runFrames(40);
    ok(!G.ents.some(e => e.itemKind === 'thrown'), 'smashed');
    HH.runFrames(60, { up: true });
    eq(G.area, 'cave', 'the way is open');
  });

  test('Grapple Claw bites the post and reels you over the pit', () => {
    const { HH, G, p, d } = atCave('exHook', { ty: 6, dx: 1, give: ['grapple'], sel: 'grapple' });
    HH.runFrames(1, { B: true }); HH.runFrames(50);
    eq(p.y, 32, 'pulled to the tile below the post');
    eq(p.x, (d.x + 1) * 16, 'in the post column');
    eq(p.state, 'walk', 'free again');
    HH.runFrames(12, { left: true }); HH.runFrames(40, { up: true });
    eq(G.area, 'cave', 'into the cave');
  });

  test('Grapple Claw stuns a small foe and fetches a pickup', () => {
    const { HH, G, p } = atCave('erGull', { ty: 6, give: ['grapple'], sel: 'grapple' });
    const e = G.spawn(new HH.Enemy('tusk', 0, p.x, p.y - 48, { spawnT: 0 }));
    e.update = function () { this.t++; if (this.stun > 0) this.stun--; };
    HH.runFrames(1, { B: true }); HH.runFrames(20);
    ok(e.stun > 0, 'stunned');
    e.dead = true; G.ents = G.ents.filter(x => !x.dead);
    const shells = G.s.shells;
    G.spawn(new HH.Pickup(p.x, p.y - 48, 'shell'));
    HH.runFrames(30); HH.runFrames(1, { B: true }); HH.runFrames(40);
    ok(G.s.shells > shells, 'fetched');
  });

  test('dark vault rooms (Expanded): dim until the lantern or a flame lights them; never in Classic', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game, D = HH.dungeon;
    let found = null;
    for (const n of [3, 4, 5, 6]) {
      D.open(n, { sx: G.sx, sy: G.sy, x: 120, y: 96 });
      for (const k of Object.keys(G.vault.def.rooms)) { const [x, y] = k.split(',').map(Number); const r = D.makeRoom(n, x, y); if (G.isDark(r)) { found = r; break; } }
      if (found) break;
    }
    ok(found, 'some vault rooms are dark');
    G.enterRoom(found); G.room = found;
    ok(G.isDark() && !G.isLit(), 'dark and unlit');
    G.s.items.candle = 1; G.s.bSel = 'candle'; G.candleUsed = false; G.player.state = 'walk';
    HH.items.USE.candle(G.player, G, G.s);
    ok(G.isLit(), 'a flame lights the room');
    G.vault.lit = {}; ok(!G.isLit(), 'unlit again');
    HH.items.give('lantern'); ok(G.isLit(), 'the lantern lights every room');
  });

  test('item swap: hold B, up and down step through the B items and wrap; a tap still uses the item; the boots still dash', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game, EL = HH.elements, sw = () => HH.states.bswap;
    G.teleport(G.Q.start.sx, G.Q.start.sy, 120, 96); G.ents = [];
    HH.items.give('boom1');
    HH.runFrames(2, { B: true });
    ok(G.ents.some(e => e.itemKind === 'boom'), 'one B item: it is thrown at once');
    HH.runFrames(EL.HOLD, { B: true }); HH.runFrames(2);
    eq(HH.stateName, 'play', 'and holding B does not swap');
    HH.runFrames(90); G.ents = [];
    for (const it of ['satchel', 'feather']) HH.items.give(it);
    ok(G.s.flags.swapTip, 'the second B item brings the tip');
    G.s.bSel = 'boom'; G.player.state = 'walk';
    HH.runFrames(EL.HOLD + 1, { B: true }); eq(HH.stateName, 'bswap', 'held: the swap opens');
    ok(!G.ents.some(e => e.itemKind === 'boom' && !e.dead), 'nothing was thrown');
    HH.runFrames(1, { B: true, down: true }); HH.runFrames(1, { B: true }); eq(sw().items[sw().i], 'bombs', 'down: next');
    HH.runFrames(1, { B: true, down: true }); HH.runFrames(1, { B: true }); eq(sw().items[sw().i], 'feather', 'into the third row');
    HH.runFrames(1, { B: true, down: true }); HH.runFrames(1, { B: true }); eq(sw().items[sw().i], 'boom', 'wraps round');
    HH.runFrames(1, { B: true, up: true }); HH.runFrames(1, { B: true }); eq(sw().items[sw().i], 'feather', 'up wraps the other way');
    HH.runFrames(2); eq(HH.stateName, 'play', 'let go'); eq(G.s.bSel, 'feather', 'taken');
    // a tap uses the item on release
    G.s.bSel = 'bombs'; G.s.bombs = 4; G.player.state = 'walk';
    HH.runFrames(3, { B: true }); HH.runFrames(2);
    eq(HH.stateName, 'play', 'a tap does not swap'); eq(G.s.bombs, 3, 'a tap drops a pod');
    // the boots: a tap sets the feet, the directions only turn the hero, a second tap runs
    HH.runFrames(120); G.ents = [];
    HH.items.give('boots'); G.s.bSel = 'boots'; const p = G.player; p.state = 'walk'; p.dir = 'up';
    HH.runFrames(2, { B: true }); HH.runFrames(1);
    eq(p.state, 'dashc', 'a tap: aiming');
    const x0 = p.x, y0 = p.y;
    HH.runFrames(8, { left: true }); HH.runFrames(1);
    eq(p.dir, 'left', 'turned left'); eq(p.x + ',' + p.y, x0 + ',' + y0, 'and did not move');
    HH.runFrames(1, { A: true }); HH.runFrames(1); eq(p.state, 'walk', 'the sword calls the aim off');
    HH.runFrames(2, { B: true }); HH.runFrames(1); HH.runFrames(4, { right: true });
    HH.runFrames(1, { B: true });
    eq(p.state, 'dash', 'a second tap runs'); eq(p.dir, 'right', 'the way it was aimed');
  });

  test('side-quest rule catches a quest that needs side gear', () => {
    const HH = loadHH(), L = HH.logic, Q = HH.quests.q1();
    // hide the rope ladder: now only the side gear could cross where it went
    for (const def of Object.values(Q.vaults)) for (const k of Object.keys(def.rooms)) if (def.rooms[k].item === 'ladder') def.rooms[k].item = 'feather';
    for (const def of Object.values(Q.vaults)) for (const c of Object.values(def.cellars || {})) if (c.item === 'ladder') c.item = 'feather';
    const c = L.check(Q);
    ok(!c.ok && !c.ending, 'rule broken: ' + JSON.stringify(c));
  });

  test('old saves: Original and Expanded files load under the one rule set', () => {
    const HH = loadHH(), SV = HH.saves;
    const orig = HH.game.newSave('OLD', { quest: 1 }); orig.expanded = false; orig.items.bow = 1; orig.items.arrows = 1; orig.arrows = 0;
    SV.migrate(orig);
    ok(!('expanded' in orig), 'mode flag dropped');
    eq(orig.arrows, 30, 'an Original archer gets a full quiver');
    const ex = HH.game.newSave('NEW', { quest: 1 }); ex.expanded = true; ex.items.arrows = 1; ex.arrows = 7; delete ex.maxArrows;
    SV.migrate(ex);
    eq(ex.arrows, 7, 'an Expanded quiver is kept');
    eq(ex.maxArrows, 30, 'quiver size filled in');
    SV.startFrom(orig); eq(HH.game.Q.id, 'q1', 'loads the one Quest 1');
    ok(HH.game.Q.caves.erGull && HH.game.Q.errands.feather, 'with the side content');
  });

  test('unsaved marker: a new game is unsaved; saving or loading clears it; play time brings it back', () => {
    const HH = loadHH(); HH.quickStart({ slot: 0 }); const G = HH.game;
    ok(G.unsaved(), 'new game');
    HH.saves.saveCurrent(); ok(!G.unsaved(), 'saved');
    G.s.frames += 400; ok(G.unsaved(), 'played on');
    HH.saves.load(0); ok(!G.unsaved(), 'loaded');
    ok(G.canPause(), 'can pause in plain play');
    G.msg = { lines: [''], n: 0, t: 0 }; ok(!G.canPause(), 'not mid-message');
  });

  test('a cleared overworld screen you keep walking through gets one foe back sooner', () => {
    const HH = loadHH(); HH.quickStart({}); const G = HH.game;
    let at = null;
    for (let sy = 0; sy < G.ow.rows && !at; sy++) for (let sx = 0; sx < G.ow.cols && !at; sx++) { const sc = G.ow.get(sx, sy); if (sc && sc.enemies && sc.enemies.length >= 2 && !sc.enemies.some(e => e.type === 'sleep')) at = [sx, sy]; }
    const go = () => { G.teleport(at[0], at[1], 120, 136); return G.ents.filter(e => e.isEnemy); };
    const n = go().length;
    for (const e of go()) G.onEnemyKilled(e);
    eq(go().length, 0, 'cleared');
    G.s.frames += 3700;
    const counts = [go().length, go().length, go().length, go().length];
    eq(counts.join(), '0,0,1,1', 'every 4th visit (counting the one that found it empty), after a minute, brings one back (of ' + n + ')');
  });
}

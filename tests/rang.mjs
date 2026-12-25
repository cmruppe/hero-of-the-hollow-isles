// E3b: the element-catching boomerang (world sources, what it catches from and what it gives) and
// blade oils (the Cragwell smith's wares, strikes, the beam and spin, the HUD, saves).
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, s = G.s; G.msg = null;
  s.items.boom = 1; s.items.sword = 1; s.bSel = 'boom'; s.shells = 500;
  s.flags.rangTold = 1;
  for (const el of ['poison', 'fire', 'frost', 'shock']) s.flags['st:' + el] = 1;
  return { HH, G, s, SR: HH.sources, OL: HH.oils, EL: HH.elements, PD: HH.pods };
}
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
function open(HH) {
  const G = HH.game;
  G.cave = null; G.area = 'ow'; G.sx = 7; G.sy = 7; G.msg = null;
  G.enterRoom(G.makeRoom(7, 7));
  G.ents = G.ents.filter(e => !e.isEnemy && e.itemKind !== 'source');
  G.room.source = null;
  for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) G.room.set(tx, ty, '.');
  const p = G.player; p.x = 120; p.y = 120; p.state = 'walk'; p.inv = 0; p.dir = 'up'; p.kb = null; p.sts = {};
  return p;
}
function foe(HH, type, x, y) {
  const e = new HH.Enemy(type, 0, x, y); e.spawnT = 0; e.hp = 40; e.update = function () { this.t++; }; HH.game.spawn(e); return e;
}
// throw straight up from the hero
const toss = (HH) => HH.game.spawn(new HH.items.Boomerang(HH.game.player, 0, -1, 2));

export function run() {
  test('rang: world sources sit on a blocking tile of their biome, on a fixed rule, the same every time', () => {
    const { HH, G, SR } = game();
    const M = G.Q.macro, seen = {};
    for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) {
      const r = G.makeRoom(sx, sy), s = SR.siteFor(r);
      if (!s) continue;
      seen[s.kind] = (seen[s.kind] || 0) + 1;
      eq(s.el, SR.BIOME[M.biome[sy][sx]], 'the biome\'s element at ' + sx + ',' + sy);
      ok(HH.world.tt(r.get(s.tx, s.ty)).solid, 'on a tile that already blocks the way');
      eq(JSON.stringify(SR.siteFor(G.makeRoom(sx, sy))), JSON.stringify(s), 'the same again');
      ok(!(r.screen.info && r.screen.info.town), 'not in a town');
    }
    for (const k of ['lantern', 'crystal', 'coil', 'bog']) ok(seen[k] > 2, 'Quest 1 has ' + k + 's: ' + JSON.stringify(seen));
    // entering the screen puts it there
    let at = null;
    for (let sy = 0; sy < M.rows && !at; sy++) for (let sx = 0; sx < M.cols && !at; sx++) if (SR.siteFor(G.makeRoom(sx, sy))) at = [sx, sy];
    G.area = 'ow'; G.sx = at[0]; G.sy = at[1]; G.enterRoom(G.makeRoom(at[0], at[1]));
    ok(G.ents.some(e => e instanceof SR.Source), 'spawned on entering');
  });

  test('rang: thrown through a source it carries the element and gives it to the first foe it strikes', () => {
    const { HH, G, SR, EL } = game();
    open(HH);
    G.room.set(8, 4, 'R'); G.room.source = { el: 'frost', kind: 'crystal', tx: 8, ty: 4 };
    const b = toss(HH);
    HH.runFrames(16);
    eq(b.el, 'frost', 'caught frost off the crystal');
    const e = foe(HH, 'tusk', b.x, b.y + 10);
    HH.runFrames(2);
    eq(e.elSt && e.elSt.el, 'frost', 'the foe is frozen'); ok(EL.knows('tusk', 'frost'), 'learned');
    eq(b.el, null, 'and the boomerang is plain again');
    // the first catch explains itself
    const { HH: H2, G: G2 } = game(); G2.s.flags.rangTold = 0; open(H2);
    G2.room.set(8, 4, 'F'); const b2 = toss(H2); H2.runFrames(40);
    eq(b2.el, 'fire', 'a brazier gives fire'); ok(/CARRIES THE FIRE/.test(said(G2)), said(G2));
  });

  test('rang: lava, burning ground and a flame give fire; gas gives poison', () => {
    const { HH, G, PD } = game();
    open(HH);
    const at = (fn) => { open(HH); fn(); const b = toss(HH); HH.runFrames(30); return b.el || null; };
    eq(at(() => { G.room.pal = Object.assign({}, G.room.pal, { water: ['r3', 'o1', 'r2', 'o2'] }); G.room.set(8, 4, 'W'); }), 'fire', 'lava');
    eq(at(() => { G.room.set(8, 4, 'W'); }), null, 'plain water gives nothing');
    eq(at(() => G.spawn(new PD.Ground(128, 72))), 'fire', 'burning ground');
    eq(at(() => G.spawn(new HH.items.Flame(120, 64, 0, 0))), 'fire', 'a candle\'s flame');
    eq(at(() => { const g = G.spawn(new PD.Gas(128, 72)); g.t = 5; }), 'poison', 'a gas cloud');
  });

  test('rang: fire burns the bush it strikes and sets gas ablaze; frost puts out burning ground', () => {
    const { HH, G, PD } = game();
    open(HH);
    G.room.set(8, 2, 'H');
    let b = toss(HH); b.el = 'fire'; b.owner = 'player';
    HH.runFrames(40);
    ok(G.room.get(8, 2) !== 'H', 'the bush burned'); eq(b.el, null, 'and the boomerang is plain');
    open(HH);
    const gas = G.spawn(new PD.Gas(128, 72)); gas.t = 5;
    b = toss(HH); b.el = 'fire'; b.owner = 'player'; HH.runFrames(12);
    ok(gas.dead, 'the gas went up'); ok(G.ents.some(x => x instanceof PD.ElBlast && x.big), 'in a big fire blast');
    open(HH);
    const gr = G.spawn(new PD.Ground(128, 72));
    b = toss(HH); b.el = 'frost'; b.owner = 'player'; HH.runFrames(30);
    ok(gr.dead, 'frost put out the fire'); eq(b.el, null, 'used up');
  });

  test('oils: the Cragwell smith lays out four oils under the tempering, for a hero with a sword', () => {
    const { HH, G, s, OL } = game();
    const sm = HH.quests.townBuildings().find(b => b.kind === 'smithy' && b.town === 'cragwell');
    G.cave = null; G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(2);
    const oils = G.ents.filter(e => e.shop && !e.dead && /_oil$/.test(e.item));
    eq(oils.map(e => e.item).join(), 'fire_oil,frost_oil,shock_oil,poison_oil', 'four oils');
    ok(oils.every(e => e.y === 120 && e.shop.price === OL.PRICE), 'below, at ' + OL.PRICE);
    ok(G.ents.some(e => e.temper), 'the tempering still there');
    const xs = G.ents.filter(e => e.shop && !e.dead).map(e => e.x + ',' + e.y); eq(new Set(xs).size, xs.length, 'no two in one place');
    s.items.sword = 0; G.cave = null; G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(2);
    ok(!G.ents.some(e => e.shop && /_oil$/.test(e.item || '')), 'none without a sword');
    // buying one
    s.items.sword = 1;
    eq(HH.items.give('shock_oil'), 'SHOCK OIL', 'named'); eq(JSON.stringify(s.oil), '{"el":"shock","n":20}', 'coated');
    const pk = { item: 'shock_oil', shop: { price: 40 } }; s.shells = 100; G.buy(pk);
    eq(s.shells, 100, 'already coated: nothing taken'); ok(/ALREADY COATED IN SHOCK/.test(said(G)), said(G));
  });

  test('oils: each strike that lands gives the element and uses one; the last wears off', () => {
    const { HH, G, s, OL, EL } = game();
    const p = open(HH);
    s.hp = 1; // no beam
    OL.coat('fire'); s.oil.n = 2;
    const e = foe(HH, 'tusk', 120, 100);
    p.startAttack(); HH.runFrames(14);
    eq(e.elSt && e.elSt.el, 'fire', 'the foe burns'); ok(EL.knows('tusk', 'fire'), 'learned'); eq(s.oil.n, 1, 'one used');
    eq(40 - e.hp, HH.swordDmg(s) * 2, 'weak to fire: double damage');
    // a miss uses nothing
    e.x = 200; p.startAttack(); HH.runFrames(14); eq(s.oil.n, 1, 'a miss: none used');
    e.x = 120; e.inv = 0; e.elSt = null; p.state = 'walk'; p.startAttack(); HH.runFrames(14);
    eq(s.oil, null, 'the last'); ok(/FIRE OIL HAS WORN OFF/.test(said(G)), said(G));
  });

  test('oils: the sword beam carries it, and so does the spin', () => {
    const { HH, G, s, OL } = game();
    const p = open(HH);
    s.hp = s.maxHp; OL.coat('frost');
    p.startAttack(); HH.runFrames(4);
    const beam = G.ents.find(e => e.isBeam);
    ok(beam && beam.el === 'frost' && beam.pal === 'el_frost', 'the beam is frosted');
    const e = foe(HH, 'kobold', beam.x, beam.y - 8);
    HH.runFrames(6);
    eq(e.elSt && e.elSt.el, 'frost', 'its foe freezes'); eq(s.oil.n, 19, 'one used');
    open(HH); s.hp = 1; OL.coat('poison');
    const a = foe(HH, 'kobold', 100, 120), b = foe(HH, 'tusk', 140, 120);
    p.state = 'spin'; p.timer = 0; p.hitSet = new Set(); HH.runFrames(16);
    ok(a.elSt && a.elSt.el === 'poison' && b.elSt && b.elSt.el === 'poison', 'the spin poisons both');
    eq(s.oil.n, 18, 'two used');
  });

  test('oils: the HUD shows the oil and the strikes left; it survives a save code', () => {
    const { HH, G, OL } = game();
    open(HH); OL.coat('shock');
    const calls = [], G2 = HH.gfx, d0 = G2.draw, t0 = G2.text;
    G2.draw = function (ctx, name, x, y, pal) { calls.push(name + ':' + pal); };
    G2.text = function (ctx, t) { calls.push('t:' + t); };
    const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
    try { OL.drawCount(ctx, 160, 47); } finally { G2.draw = d0; G2.text = t0; }
    ok(calls.includes('elg_shock:el_shock') && calls.includes('t:20'), calls.join());
    ok(/oil:shock20/.test(G.hudExtra()), 'the HD HUD key follows it');
    const s = HH.saves.decode(HH.saves.encode(HH.saves.snapshot())).save;
    eq(JSON.stringify(s.oil), '{"el":"shock","n":20}', 'saved');
  });
}

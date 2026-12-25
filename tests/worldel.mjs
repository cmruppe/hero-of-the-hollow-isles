// E3c: elements in the world. Dry grass burns and spreads, shock runs through water, swamp pools
// poison, frost vents freeze, frost turns ponds to ice for 6 s (never a way past a gate), embers flare.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, s = G.s; G.msg = null;
  s.flags.iceTold = 1; s.flags.rangTold = 1;
  for (const el of ['poison', 'fire', 'frost', 'shock']) s.flags['st:' + el] = 1;
  return { HH, G, s, WE: HH.worldel, EL: HH.elements, PD: HH.pods, HS: HH.herostatus };
}
// screen 7,7 with its middle cleared to ground; the hero low in the middle
function open(HH) {
  const G = HH.game;
  G.cave = null; G.area = 'ow'; G.sx = 7; G.sy = 7; G.msg = null;
  G.enterRoom(G.makeRoom(7, 7));
  G.ents = G.ents.filter(e => !e.isEnemy && e.itemKind !== 'source' && e.itemKind !== 'worldfx');
  const r = G.room; r.source = null; r.grass = null; r.embers = null; r.vent = null; r.ice = null;
  for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) r.set(tx, ty, '.');
  const p = G.player; p.x = 120; p.y = 136; p.state = 'walk'; p.inv = 0; p.dir = 'up'; p.kb = null; p.sts = {}; p.swimming = false; p.speedMul = null;
  p.safe = { x: 120, y: 136 };
  return p;
}
const pond = (G, x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) G.room.set(x, y, 'W'); };
function foe(HH, type, x, y) {
  const e = new HH.Enemy(type, 0, x, y); e.spawnT = 0; e.hp = 40; e.update = function () { this.t++; }; HH.game.spawn(e); return e;
}
const arrow = (HH, el, x, y, vx, vy) => HH.game.spawn(new HH.Projectile(x, y, vx, vy, { owner: 'player', hits: true, dmg: 2, spr: 'arrow', kind: 'arrow', itemKind: 'arrow', el }));
function withFx(HH, room) { HH.game.spawn(new HH.worldel.WorldFx(room)); }

export function run() {
  test('world: grass, embers and vents lie on a fixed rule, on open ground away from doors', () => {
    const { HH, G, WE } = game();
    const M = G.Q.macro, n = { grass: 0, embers: 0, vent: 0 };
    for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) {
      const r = G.makeRoom(sx, sy), b = M.biome[sy][sx];
      const g = WE.grassFor(r), e = WE.embersFor(r), v = WE.ventFor(r);
      if (g) { n.grass++; ok(['meadow', 'highland', 'desert'].includes(b), 'grass in ' + b); for (const [x, y] of g) ok(!HH.world.tt(r.raw(x, y)).solid, 'grass on open ground'); eq(JSON.stringify(WE.grassFor(G.makeRoom(sx, sy))), JSON.stringify(g), 'the same again'); }
      if (e) { n.embers++; eq(b, 'volcano', 'embers in the volcano'); }
      if (v) { n.vent++; eq(b, 'summit', 'vents on the summit'); eq(r.raw(v.tx, v.ty), 'R', 'in a rock'); ok(!HH.world.tt(r.raw(v.tx + v.dx, v.ty + v.dy)).solid, 'blowing onto open ground'); }
    }
    ok(n.grass > 10 && n.embers > 3 && n.vent > 3, JSON.stringify(n));
  });

  test('world: fire lights dry grass; it spreads, burns out, and sets foes and the hero alight', () => {
    const { HH, G, WE, HS } = game();
    const p = open(HH), r = G.room;
    r.grass = new Map([[5 * 16 + 4, { s: 0, t: 0 }], [5 * 16 + 5, { s: 0, t: 0 }], [5 * 16 + 6, { s: 0, t: 0 }], [5 * 16 + 7, { s: 0, t: 0 }]]);
    withFx(HH, r);
    const e = foe(HH, 'tusk', 6 * 16, 5 * 16);
    arrow(HH, 'fire', 2 * 16, 5 * 16, 4, 0); HH.runFrames(6);
    eq(r.grass.get(5 * 16 + 4).s, 1, 'the arrow lit the first tuft');
    HH.runFrames(WE.GRASS_SPREAD * 3);
    ok([...r.grass.values()].every(g => g.s >= 1), 'it spread along the patch');
    eq(e.elSt && e.elSt.el, 'fire', 'a foe in it catches fire');
    p.x = 7 * 16; p.y = 5 * 16 - 4; HH.runFrames(2); ok(HS.has('fire'), 'so does the hero');
    HS.clear(); p.x = 120; p.y = 136;
    HH.runFrames(WE.GRASS_BURN + 10);
    ok([...r.grass.values()].every(g => g.s === 2), 'burned out to scorched ground');
    // a candle's flame (anything that burns a tile)
    open(HH); G.room.grass = new Map([[3 * 16 + 3, { s: 0, t: 0 }]]);
    G.burnAt(3, 3); eq(G.room.grass.get(3 * 16 + 3).s, 1, 'burnAt lights it');
  });

  test('world: shock in water runs through the whole pool: foes in it, a swimming hero', () => {
    const { HH, G, s, WE, HS } = game();
    const p = open(HH);
    pond(G, 3, 3, 8, 3);
    const a = foe(HH, 'kobold', 9 * 16, 4 * 16), dry = foe(HH, 'kobold', 9 * 16, 7 * 16);
    s.items.fins = 1; p.x = 4 * 16; p.y = 4 * 16 - 4; HH.runFrames(2); ok(p.swimming, 'swimming');
    const ar = arrow(HH, 'shock', 6 * 16, 7 * 16, 0, -4); HH.runFrames(12);
    ok(ar.dead, 'the arrow gave itself to the water');
    ok(G.ents.some(e => e instanceof WE.Charge), 'the pool is charged');
    eq(a.elSt && a.elSt.el, 'shock', 'a foe in the pool is struck'); ok(!dry.elSt, 'one on land is not');
    ok(HS.has('shock'), 'the swimming hero is stunned');
    // a shock pod beside water
    open(HH); pond(G, 3, 3, 4, 2); const b = foe(HH, 'kobold', 3 * 16, 3 * 16);
    G.spawn(new HH.pods.ElBlast(7 * 16 + 4, 3 * 16, 'shock')); HH.runFrames(1);
    eq(b.elSt && b.elSt.el, 'shock', 'a shock pod runs into the water');
  });

  test('world: swamp pools poison a swimmer and do not wash', () => {
    const { HH, G, s, WE, HS } = game();
    const M = G.Q.macro;
    let at = null;
    for (let sy = 0; sy < M.rows && !at; sy++) for (let sx = 0; sx < M.cols && !at; sx++) if (M.biome[sy][sx] === 'swamp') at = [sx, sy];
    const p = open(HH);
    G.room.screen = Object.assign({}, G.room.screen, { biome: 'swamp', info: {} });
    ok(HS.foul(G.room), 'a swamp screen\'s water is foul');
    pond(G, 3, 3, 6, 4);
    s.items.fins = 1; p.x = 4 * 16; p.y = 4 * 16; HH.runFrames(2); ok(p.swimming, 'swimming');
    HH.runFrames(WE.FOUL_T + 2); ok(HS.has('poison'), 'poisoned');
    const t = HS.sts(p).poison.t; HH.runFrames(5); ok(!HS.sts(p).poison.washed && HS.sts(p).poison.t < t, 'and the water does not wash it');
    ok(!HS.waterNear(p), 'no scooping foul water');
    ok(at, 'Quest 1 has swamp screens');
  });

  test('world: a frost vent puffs cold over the ground in front: the hero and foes freeze, water ices', () => {
    const { HH, G, WE, HS } = game();
    const p = open(HH), r = G.room;
    r.set(4, 4, 'R'); r.vent = { tx: 4, ty: 4, dx: 1, dy: 0 }; r.set(6, 4, 'W'); r.set(6, 5, 'W');
    withFx(HH, r);
    const e = foe(HH, 'kobold', 5 * 16, 4 * 16);
    p.x = 6 * 16; p.y = 3 * 16 - 2;
    HH.runFrames(WE.VENT_EVERY - WE.VENT_PUFF + 2);
    eq(e.elSt && e.elSt.el, 'frost', 'the foe in front froze');
    ok(WE.frozen(r, 6, 4), 'the water two tiles out iced over');
    p.x = 5 * 16; p.y = 4 * 16 - 4; HH.runFrames(2); ok(HS.has('frost'), 'the hero froze');
  });

  test('world: frost ices a pond for 6 s; the hero walks on it; it melts and drops the hero back', () => {
    const { HH, G, s, WE } = game();
    const p = open(HH), r = G.room;
    pond(G, 4, 4, 6, 2);
    arrow(HH, 'frost', 2 * 16, 4 * 16, 4, 0); HH.runFrames(30);
    ok([4, 5, 6, 7, 8, 9].every(x => WE.frozen(r, x, 4)), 'a strip along the arrow\'s path');
    ok(!WE.frozen(r, 5, 5), 'only where it flew');
    eq(r.get(5, 4), '@', 'the room reads it as floor'); eq(r.raw(5, 4), 'W', 'the water is still under it');
    ok(!r.solidAt(5, 4, p), 'the hero can stand on it');
    p.x = 5 * 16; p.y = 4 * 16 - 6; p.safe = { x: 5 * 16, y: 2 * 16 }; const hp = s.hp;
    HH.runFrames(WE.ICE_T);
    ok(!WE.frozen(r, 5, 4), 'melted');
    eq(p.y, 2 * 16, 'the hero dropped back to dry ground'); ok(s.hp < hp, 'a little hurt');
    // fire melts it at once; a frost pod freezes all the water in reach
    open(HH); pond(G, 4, 4, 3, 3);
    G.spawn(new HH.pods.ElBlast(5 * 16, 5 * 16, 'frost')); HH.runFrames(1);
    ok(WE.frozen(G.room, 4, 4) && WE.frozen(G.room, 6, 6), 'a frost pod freezes the pond');
    G.burnAt(5, 5); HH.runFrames(2); ok(!WE.frozen(G.room, 5, 5), 'fire melts it');
  });

  test('world: ice never opens a way: not a pond at the screen\'s edge, a river, or one joining two pieces of land', () => {
    const { HH, G, WE } = game();
    open(HH); const r = G.room;
    for (let ty = 0; ty < 11; ty++) r.set(8, ty, ty === 5 ? 'W' : 'R');
    ok(!WE.canFreeze(r, 8, 5), 'a pond joining two pieces of land');
    ok(!WE.freeze(r, 8, 5), 'stays water');
    open(HH); for (let tx = 0; tx < 4; tx++) G.room.set(tx, 5, 'W');
    ok(!WE.canFreeze(G.room, 2, 5), 'a pond out to the next screen');
    open(HH); G.room.set(5, 5, 'l'); ok(!WE.canFreeze(G.room, 5, 5), 'a river gate');
    open(HH); pond(G, 5, 5, 2, 2); ok(WE.canFreeze(G.room, 5, 5), 'a pond in open ground freezes');
    // Quest 1: no pond that freezes joins two pieces of land
    const M = G.Q.macro;
    for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) {
      const rm = G.makeRoom(sx, sy), comp = WE.land(rm);
      for (let i = 0; i < 176; i++) {
        const P = WE.pond(rm, i % 16, (i / 16) | 0);
        if (!P || !P.ok) continue;
        const near = new Set();
        for (const j of P.tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = j % 16 + dx, y = ((j / 16) | 0) + dy; if (x >= 0 && y >= 0 && x < 16 && y < 11 && comp[y * 16 + x] >= 0) near.add(comp[y * 16 + x]); }
        ok(near.size <= 1, 'screen ' + sx + ',' + sy);
      }
    }
  });

  test('world: embers flare and set the hero alight; frost puts them out', () => {
    const { HH, G, WE, HS } = game();
    const p = open(HH), r = G.room;
    r.embers = new Map([[5 * 16 + 5, { out: false }], [5 * 16 + 9, { out: false }]]);
    withFx(HH, r);
    const fx = G.ents.find(e => e instanceof WE.WorldFx);
    p.x = 5 * 16; p.y = 5 * 16 - 4;
    for (let k = 0; k < WE.EMBER_EVERY && !HS.has('fire'); k++) HH.runFrames(1);
    ok(HS.has('fire'), 'a flare set the hero alight');
    ok(fx.flare(5 * 16 + 5), 'while it flared');
    G.spawn(new HH.pods.ElBlast(9 * 16, 5 * 16, 'frost')); HH.runFrames(1);
    ok(r.embers.get(5 * 16 + 9).out, 'frost put them out');
  });

  test('world: the boomerang and an oiled blade carry their element into the world', () => {
    const { HH, G, s, WE } = game();
    const p = open(HH), r = G.room;
    pond(G, 7, 3, 3, 2);
    const b = G.spawn(new HH.items.Boomerang(p, 0, -1, 2)); b.el = 'frost'; b.owner = 'player';
    HH.runFrames(20);
    ok(WE.frozen(r, 8, 4), 'a frosted boomerang ices the first water it meets'); eq(b.el, null, 'and is plain');
    // a lake crystal: it keeps the frost it caught over the crystal's own tile
    open(HH); pond(G, 7, 3, 3, 3); G.room.source = { el: 'frost', kind: 'crystal', tx: 8, ty: 4 };
    const b2 = G.spawn(new HH.items.Boomerang(p, 0, -1, 2)); HH.runFrames(24);
    ok(WE.frozen(G.room, 8, 3) || b2.el === 'frost', 'caught, and carried off the crystal');
    // a fire-oiled swing over grass
    open(HH); G.room.grass = new Map([[7 * 16 + 7, { s: 0, t: 0 }]]);
    s.items.sword = 1; HH.oils.coat('fire'); p.x = 7 * 16; p.y = 8 * 16; p.dir = 'up'; s.hp = 1;
    p.startAttack(); HH.runFrames(12);
    eq(G.room.grass.get(7 * 16 + 7).s, 1, 'the burning blade lit the grass');
  });
}

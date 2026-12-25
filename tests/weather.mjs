// E3d: weather that changes play. The cycle per region; rain (burns go out sooner, fire arrows fizzle
// in a downpour, shock runs through puddles); wind (gusts push the hero and arrows); sandstorms
// (sight, drift); cold (frost longer, fire shorter, chill when still); heat (frost shorter, falling embers).
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, s = G.s; G.msg = null;
  for (const el of ['poison', 'fire', 'frost', 'shock']) s.flags['st:' + el] = 1;
  for (const k of ['rain', 'sand', 'wind', 'blizzard', 'embers', 'chill']) s.flags['wx:' + k] = 1;
  return { HH, G, s, WX: HH.weather, EL: HH.elements, HS: HH.herostatus, PD: HH.pods };
}
// screen 7,7 cleared, dressed as a biome, at a point in the cycle: storm (25 s in) or calm
function place(HH, biome, storm) {
  const G = HH.game, WX = HH.weather;
  G.cave = null; G.area = 'ow'; G.sx = 7; G.sy = 7; G.msg = null;
  G.enterRoom(G.makeRoom(7, 7));
  G.ents = G.ents.filter(e => !e.isEnemy && e.itemKind !== 'source' && e.itemKind !== 'worldfx');
  const r = G.room;
  r.screen = Object.assign({}, r.screen, { biome, info: {} });
  for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) r.set(tx, ty, '.');
  const B = WX.BIOME[biome], off = B ? B.off : 0;
  G.s.frames = ((WX.CYCLE - off) % WX.CYCLE) + (storm ? 600 : WX.STORM + 200);
  const p = G.player; p.x = 120; p.y = 120; p.state = 'walk'; p.inv = 0; p.dir = 'up'; p.kb = null; p.sts = {}; p.chillT = 0; p.stillT = 0;
  return p;
}
function foe(HH, type, x, y) {
  const e = new HH.Enemy(type, 0, x, y); e.spawnT = 0; e.hp = 40; e.update = function () { this.t++; }; HH.game.spawn(e); return e;
}
const arrow = (HH, el, x, y, vx, vy) => HH.game.spawn(new HH.Projectile(x, y, vx, vy, { owner: 'player', hits: true, dmg: 2, spr: 'arrow', kind: 'arrow', itemKind: 'arrow', el }));
// let the frames run with the cycle held where it is (s.frames moves on with play)
const hold = (HH, n) => { const f = HH.game.s.frames; for (let i = 0; i < n; i++) { HH.game.s.frames = f; HH.runFrames(1); } };

export function run() {
  test('weather: each region\'s cycle on play time: storms come and go; meadows and indoors have none', () => {
    const { HH, G, WX } = game();
    place(HH, 'graveyard', false); let w = WX.at();
    eq(w.rain, 1, 'graveyard: rain when calm'); ok(!w.heavy, 'not a downpour');
    place(HH, 'graveyard', true); w = WX.at(); ok(w.heavy && w.k === 1, 'a downpour in its storm');
    place(HH, 'lake', false); eq(WX.at().rain, 0, 'the lake is dry when calm');
    place(HH, 'lake', true); ok(WX.at().heavy && WX.at().wind > 0.6, 'and stormy in its storm');
    place(HH, 'desert', false); eq(WX.at().sand, 0, 'desert calm'); place(HH, 'desert', true); eq(WX.at().sand, 1, 'a sandstorm');
    place(HH, 'meadow', true); eq(WX.at(), null, 'meadows have no weather');
    // the storm ramps in and out, and lasts WX.STORM frames in every WX.CYCLE
    place(HH, 'swamp', true); const B = WX.BIOME.swamp;
    let n = 0; for (let f = 0; f < WX.CYCLE; f += 10) { G.s.frames = f; if (WX.at().k > 0) n += 10; }
    ok(Math.abs(n - WX.STORM) <= 20, 'storm time ' + n);
    G.s.frames = (WX.CYCLE - B.off) % WX.CYCLE + 30; ok(WX.at().k > 0 && WX.at().k < 1, 'ramping in');
    ok(WX.storm('swamp'), 'WX.storm');
  });

  test('weather: cold makes frost last longer and fire shorter; heat makes frost shorter (hero and foes)', () => {
    const { HH, G, HS, EL } = game();
    place(HH, 'meadow', false); HS.inflict('frost'); const f0 = HS.sts().frost.t; HS.clear(); HS.inflict('fire'); const b0 = HS.sts().fire.t; HS.clear();
    const e = foe(HH, 'kobold', 40, 40); EL.inflict(e, 'frost', 'N'); const ef0 = e.elSt.t;
    place(HH, 'summit', false);
    HS.inflict('frost'); eq(HS.sts().frost.t, Math.round(f0 * 1.5), 'summit: frost half again'); HS.clear();
    HS.inflict('fire'); eq(HS.sts().fire.t, Math.round(b0 * 0.5), 'summit: fire half'); HS.clear();
    const e2 = foe(HH, 'kobold', 40, 40); EL.inflict(e2, 'frost', 'N'); eq(e2.elSt.t, Math.round(ef0 * 1.5), 'a foe too');
    place(HH, 'volcano', false);
    HS.inflict('frost'); eq(HS.sts().frost.t, Math.round(f0 * 0.5), 'volcano: frost half');
  });

  test('weather: rain puts burns out twice as fast; a downpour fizzles fire arrows; shock runs through puddles', () => {
    const { HH, G, HS, WX, PD } = game();
    place(HH, 'swamp', false); HS.inflict('fire'); const t0 = HS.sts().fire.t;
    hold(HH, 10); eq(HS.sts().fire.t, t0 - 20, 'two frames off each frame');
    place(HH, 'swamp', true);
    const a = arrow(HH, 'fire', 40, 40, 0, 0.1); hold(HH, WX.FIZZLE + 1);
    eq(a.el, null, 'the fire arrow fizzled');
    place(HH, 'swamp', false); const a2 = arrow(HH, 'fire', 40, 40, 0, 0.1); hold(HH, WX.FIZZLE + 1); eq(a2.el, 'fire', 'not in light rain');
    // shock in a downpour: a shock arrow comes down by a foe and the hero
    const p = place(HH, 'graveyard', true);
    const e = foe(HH, 'kobold', 100, 40), far = foe(HH, 'kobold', 200, 140);
    arrow(HH, 'shock', 84, 40, 4, 0).life = 4;
    p.x = 110; p.y = 56; hold(HH, 6);
    ok(G.ents.some(x => x instanceof WX.Puddle), 'the puddles carry it');
    eq(e.elSt && e.elSt.el, 'shock', 'a foe nearby is struck'); ok(!far.elSt, 'one far off is not');
    ok(HS.has('shock'), 'so is the hero standing in it');
    // a shock pod in a downpour
    place(HH, 'graveyard', true); const e3 = foe(HH, 'kobold', 76, 100);
    G.spawn(new PD.ElBlast(100, 100, 'shock')); eq(e3.elSt && e3.elSt.el, 'shock', 'a shock pod reaches through the puddles');
  });

  test('weather: gusts push the hero and arrows east, and curve the boomerang', () => {
    const { HH, G, WX } = game();
    const p = place(HH, 'highland', true);
    let f = 0; while (WX.gust() < 0.9 && f < WX.GUST) G.s.frames = G.s.frames + (++f > 0 ? 1 : 0);
    ok(WX.push() > 0.5, 'a gust: ' + WX.push());
    const x0 = p.x; hold(HH, 10); ok(p.x > x0 + 4, 'the hero pushed east: ' + (p.x - x0));
    { const f0 = G.s.frames, ux = p.x; for (let i = 0; i < 10; i++) { G.s.frames = f0; HH.runFrames(1, { up: true }); } eq(p.x % 8, 0, 'not pushed while walking north: on the grid at ' + p.x + ' from ' + ux); p.y = 120; }
    { const f0 = G.s.frames; p.x = 100; let x = p.x; for (let i = 0; i < 10; i++) { G.s.frames = f0; HH.runFrames(1, { right: true }); } const withW = p.x - x; WX.PUSH = 0; x = p.x = 100; for (let i = 0; i < 10; i++) { G.s.frames = f0; HH.runFrames(1, { right: true }); } WX.PUSH = 0.9; ok(withW > p.x - x + 3, 'faster with the wind: ' + withW + ' vs ' + (p.x - x)); p.x = 120; }
    const a = arrow(HH, null, 60, 150, 0, -4); const ax = a.x; hold(HH, 6); ok(a.x > ax + 2, 'an arrow drifts');
    p.x = 120; p.y = 120; const b = G.spawn(new HH.items.Boomerang(p, 0, -1, 2)); hold(HH, 8); ok(b.x > 122, 'the boomerang curves');
    place(HH, 'meadow', true); const q = G.player, qx = q.x; hold(HH, 10); eq(q.x, qx, 'no wind in the meadow');
  });

  test('weather: a sandstorm shrinks sight to a circle, and arrows drift', () => {
    const { HH, G, WX } = game();
    place(HH, 'desert', true);
    const calls = [];
    const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createRadialGradient' ? (...a) => { calls.push(a); return { addColorStop() {} }; } : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
    WX.drawSight(ctx, 0, WX.at());
    ok(calls.length === 1 && calls[0][5] <= WX.SIGHT + 16, 'a circle about the hero: ' + JSON.stringify(calls[0]));
    const a = arrow(HH, null, 60, 150, 0, -4); const ax = a.x; hold(HH, 6); ok(a.x > ax + 2, 'arrows drift');
    place(HH, 'desert', false); calls.length = 0; WX.drawSight(ctx, 0, WX.at()); eq(calls.length, 0, 'no circle when calm');
  });

  test('weather: on the summit, standing still chills: the hero walks slower for a while', () => {
    const { HH, G, WX } = game();
    const p = place(HH, 'summit', false);
    hold(HH, WX.STILL + 1);
    ok(p.chillT > 0, 'chilled after standing still');
    const x0 = p.x; HH.runFrames(10, { left: true }); const slow = x0 - p.x;
    p.chillT = 0; const x1 = p.x; HH.runFrames(10, { left: true }); const fast = x1 - p.x;
    ok(slow < fast * 0.8, 'slower while chilled: ' + slow + ' vs ' + fast);
    place(HH, 'summit', true); hold(HH, WX.STILL_BLIZZARD + 1); ok(G.player.chillT > 0, 'sooner in a blizzard');
  });

  test('weather: in the volcano\'s storms embers fall where their shadows show, and set the hero alight', () => {
    const { HH, G, WX, HS } = game();
    const p = place(HH, 'volcano', true);
    G.s.frames += WX.EMBER_EVERY - (G.s.frames % WX.EMBER_EVERY) - 1; HH.runFrames(1);
    const em = G.ents.find(e => e instanceof WX.Ember); ok(em, 'an ember falls');
    em.cx0 = p.x + 8; em.cy0 = p.y + 10;
    for (let i = 0; i < WX.EMBER_FALL && !em.dead; i++) HH.runFrames(1);
    ok(em.dead && HS.has('fire'), 'it landed on the hero');
    place(HH, 'volcano', false); G.s.frames += WX.EMBER_EVERY - (G.s.frames % WX.EMBER_EVERY) - 1; HH.runFrames(1);
    ok(!G.ents.some(e => e instanceof WX.Ember), 'none when calm');
  });

  test('weather: Ultra\'s air swells in a storm; the first storm of each kind says what it does', () => {
    const { HH, G, WX, s } = game();
    place(HH, 'summit', false); const calm = WX.fx('summit').snow;
    place(HH, 'summit', true); ok(WX.fx('summit').snow > calm, 'more snow in a blizzard');
    eq(WX.fx('meadow'), null, 'no change in the meadow');
    s.flags['wx:sand'] = 0; place(HH, 'desert', true); HH.runFrames(2);
    ok(/SANDSTORM/.test(G.msg ? G.msg.lines.join(' ') : ''), 'the sandstorm is announced');
  });
}

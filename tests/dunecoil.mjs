// W3a and W3b: Dunecoil, the last warden. It sleeps until the other four fall: its lair shows a shed skin
// and a sealed hollow, the poster says it hasn't woken, and the solver needs the other four first.
// The fourth warden's fall wakes it (a tremor and a line), and the towns talk of it. Its art exists
// in every mode. W3b: the fight: it hunts below, erupts under the hero and leaves a hole; plain blows
// do 1; shatter (frost, then shock), firestorm (fire in a poison cloud) and glassing (fire on its hole)
// hurt it most; below half it hunts twice in a row; a bot beats it each way.
import { loadHH, test, eq, ok } from './lib.mjs';

function game(quest) {
  const HH = loadHH();
  HH.quickStart({ quest: quest || 1 });
  const G = HH.game; G.msg = null; G.hurtPlayer = () => {};
  return { HH, G, s: G.s, WD: HH.wardens, QS: HH.quests };
}
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
function goTo(HH, x, y) { const G = HH.game; G.cave = null; G.area = 'ow'; G.msg = null; G.teleport(x, y, 120, 136); HH.runFrames(3); }
const WDactive = (HH) => HH.wardens.active();
const OTHERS = ['reedmaw', 'galebeak', 'brinehorn', 'cinderback'];

export function run() {
  test('dunecoil: lairs deep in the desert in Quests 1 and 2, alone; Custom Quest gives it one too', () => {
    const { HH, QS } = game();
    eq(QS.q1().wardenSites.dunecoil.join(','), '29,3', 'Quest 1');
    eq(QS.q2().wardenSites.dunecoil.join(','), '30,4', 'Quest 2');
    const C = HH.custom;
    for (let i = 0; i < 6; i++) {
      const Q = C.generate(C.encode(C.defaults(), 'DUNE' + i)).Q, at = Q.wardenSites.dunecoil;
      ok(at && Q.macro.biome[at[1]][at[0]] === 'desert', 'in the desert: ' + at);
    }
  });

  test('dunecoil: asleep, its lair shows a shed skin and a sealed hollow, and nothing fights', () => {
    const { HH, G, WD } = game();
    goTo(HH, 29, 3);
    ok(!WD.awake('dunecoil'), 'asleep');
    ok(!G.ents.some(e => e.isEnemy && !e.dead), 'no foe');
    const decals = G.ents.filter(e => e.decal).map(e => e.spr).sort().join(',');
    eq(decals, 'dc_hollow,dc_skin', 'skin and hollow');
    ok(/SOMETHING SLEEPS/.test(said(G)), said(G));
    ok(!WD.active(), 'no health bar');
    // no trail on a neighbouring screen while it sleeps
    const sc = G.ow.get(29, 3), d = Object.keys(sc.info.openings)[0], [dx, dy] = HH.DIRS[d];
    goTo(HH, 29 + dx, 3 + dy);
    ok(!G.ents.some(e => e.decal && e.spr === 'wdsand'), 'no furrows while it sleeps');
  });

  test('dunecoil: the solver needs the other four wardens first, and the ending never needs it', () => {
    const { HH, QS } = game(), L = HH.logic;
    for (const Q of [QS.q1(), QS.q2()]) {
      const loc = L.build(Q).locs.find(l => l.id === 'warden:dunecoil');
      ok(loc && loc.side, Q.id + ': a side location');
      for (const o of OTHERS) ok(loc.needs.includes('wd:' + o), Q.id + ' needs ' + o);
      const sol = L.solve(Q), i = sol.order.findIndex(o => o.id === 'warden:dunecoil');
      ok(i > 0, Q.id + ': reached');
      for (const o of OTHERS) ok(sol.order.findIndex(x => x.id === 'warden:' + o) < i, Q.id + ': after ' + o);
      ok(L.solve(Q, { noSide: true }).done, Q.id + ': the ending without it');
    }
  });

  test('dunecoil: the posters say it sleeps until the other four fall, then that it hunts', () => {
    const { HH, G, WD, s } = game();
    ok(/ASLEEP IN THE DEEP DESERT\. IT WAKES WHEN THE OTHER FOUR FALL/.test(WD.poster('dunecoil')), WD.poster('dunecoil'));
    for (const o of OTHERS) s.flags['wd:' + o] = 1;
    ok(WD.awake('dunecoil'), 'awake once the four are down');
    ok(/PLAIN BLOWS BARELY SCRATCH IT\. IT HUNTS IN THE DEEP DESERT\. BOUNTY 250/.test(WD.poster('dunecoil')), WD.poster('dunecoil'));
    const W = HH.quests.WARDENS.dunecoil;
    for (const l of [W.sleep, W.wake, W.rumour, W.warn, W.enter, W.down, WD.poster('dunecoil')]) ok(HH.gfx.wrap(l, 40).length <= 3 && l === l.toUpperCase(), 'fits: ' + l);
    for (const o of OTHERS) s.flags['wd:' + o] = 0;
    const s2 = WD.poster('dunecoil'); ok(/ASLEEP/.test(s2), 'asleep again');
  });

  test('dunecoil: the fourth warden down wakes it; the towns talk of it; a trail leads to it', () => {
    const { HH, G, WD, s } = game();
    for (const o of OTHERS.slice(0, 3)) s.flags['wd:' + o] = 1;
    ok(!WD.awake('dunecoil'), 'three down: asleep');
    G.onWardenDown({ warden: 'cinderback', type: 'cinderback' });
    ok(WD.awake('dunecoil'), 'four down: awake');
    eq(s.flags['wdwake:dunecoil'], 1, 'woken once');
    let woke = false; for (let i = 0; i < 400 && !woke; i++) { HH.runFrames(1); woke = /THE DESERT SHAKES/.test(said(G)); if (G.msg && !/DESERT/.test(said(G))) G.msg = null; }
    ok(woke, 'the tremor is felt');
    // a town walker leads with the rumour
    goTo(HH, 26, 0);
    const w = G.ents.find(e => e.folk && e.lines);
    ok(w && w.lines[0] === HH.quests.WARDENS.dunecoil.rumour, 'the rumour: ' + (w && w.lines[0]));
    // the furrows on a neighbouring screen
    const sc = G.ow.get(29, 3), d = Object.keys(sc.info.openings)[0], [dx, dy] = HH.DIRS[d];
    goTo(HH, 29 + dx, 3 + dy);
    ok(G.ents.some(e => e.decal && e.spr === 'wdsand'), 'furrows toward the lair');
  });

  test('dunecoil: its art is drawn in Classic, Blocky and Ultra; a fallen wyrm leaves its spine', () => {
    const { HH, G, s } = game();
    for (const n of ['dc_head0', 'dc_head1', 'dc_seg', 'dc_hole', 'dc_glass', 'dc_ripple0', 'dc_ripple1', 'dc_crack0', 'dc_crack1', 'dc_skin', 'dc_hollow', 'wdmark_dunecoil', 'wdsand']) {
      ok(HH.gfx.SPR[n], 'classic ' + n);
      const A = HH.blocky.ART[n]; ok(A && A.every(r => r.length === A[0].length), 'blocky ' + n);
    }
    ok(HH.hdmodels && HH.hdmodels._.PAINT.dunecoil && HH.hdmodels.draw.dunecoil, 'an Ultra model');
    // the chain reaches from the hole up to the head
    const e = new HH.Enemy('dunecoil', 0, 0, 0, { posed: 1, hx: 100, hy: 120, rise: 1, sway: 6 });
    eq(e.cx() > 100 && e.cy() < 100, true, 'the head rears above its hole: ' + e.cx() + ',' + e.cy());
    e.rise = 0; HH.dunecoil.headAt(e); ok(e.cy() > 100, 'and sinks into it');
    s.flags['wd:dunecoil'] = 1; goTo(HH, 29, 3);
    ok(G.ents.some(e => e.decal && e.spr === 'wdmark_dunecoil'), 'its spine in the sand');
  });

  // ---------- W3b: the fight ----------
  // the four other wardens down, the hero in the lair; the wyrm, and a count of the hero's hurts
  function fight(quest) {
    const g = game(quest), { HH, G, s } = g;
    for (const o of OTHERS) s.flags['wd:' + o] = 1;
    s.flags['wdwake:dunecoil'] = 1;
    g.hurts = []; G.hurtPlayer = (n) => g.hurts.push(n);
    const [x, y] = G.Q.wardenSites.dunecoil;
    goTo(HH, x, y);
    G.s.frames = calm(HH);
    g.w = G.ents.find(e => e.type === 'dunecoil' && !e.dead);
    g.DC = HH.dunecoil;
    return g;
  }
  const calm = (HH) => { for (let f = 0; f < 4800; f += 50) { HH.game.s.frames = f; if (!HH.weather.storm('desert')) return f; } return 0; };
  // let it erupt at x, y and rear up; then hold it there, past its spit and lunge
  function surface(HH, w, x, y, hold) {
    w.state = 'crack'; w.rx = x; w.ry = y; w.timer = 1; w.st = 0; w.wait = 0;
    for (let i = 0; i < 80 && w.state !== 'up'; i++) HH.runFrames(1);
    const t = w.timer;
    if (hold !== false) { w.timer = 999; w.st = 200; }
    w.inv = 0;
    return t;
  }
  const blow = (w, src, el) => { w.inv = 0; const hp = w.hp; w.hit(2, 0, -1, src || 'sword', el ? { owner: 'player', el } : null); return hp - w.hp; };

  test('dunecoil W3b: awake, it hunts below, erupts under the hero, leaves a hole, rears up and dives', () => {
    const { HH, G, w, DC, hurts } = fight();
    ok(w, 'a wyrm in the lair'); eq(w.state, 'under', 'it starts below');
    ok(WDactive(HH), 'its health shows');
    eq(w.hit(4, 0, -1, 'sword'), 'ignore', 'nothing reaches it below');
    const p = G.player; p.x = 120; p.y = 120;
    let i = 0; for (; i < 400 && w.state === 'under'; i++) HH.runFrames(1);
    eq(w.state, 'crack', 'it stops and the ground cracks');
    ok(Math.hypot(w.rx - (p.x + 8), w.ry - (p.y + 12)) < 8, 'right under the hero: ' + [w.rx, w.ry]);
    for (i = 0; i < 80 && w.state === 'crack'; i++) HH.runFrames(1);
    eq(w.state, 'rise', 'it erupts');
    eq(hurts.length, 1, 'the hero on the ring is hurt'); eq(hurts[0], w.dmg, 'by its bite');
    const holes = G.ents.filter(e => e instanceof DC.Hole && !e.dead);
    eq(holes.length, 1, 'a hole'); ok(w.hole === holes[0], 'its own');
    for (i = 0; i < 40 && w.state !== 'up'; i++) HH.runFrames(1);
    eq(w.state, 'up', 'reared up'); ok(w.cy() < w.hy - 20, 'the head above its hole');
    ok(!w.harmless, 'its head bites');
    // it spits sand, three grains
    for (i = 0; i < 50 && !G.ents.some(e => e.owner === 'enemy' && e.spr === 'pebble'); i++) HH.runFrames(1);
    eq(G.ents.filter(e => e.owner === 'enemy' && e.spr === 'pebble').length, 3, 'a spray of sand');
    for (i = 0; i < 300 && w.state !== 'under'; i++) HH.runFrames(1);
    eq(w.state, 'under', 'back down to hunt again');
    eq(G.ents.filter(e => e instanceof DC.Hole && !e.dead).length, 1, 'its hole stays');
  });

  test('dunecoil W3b: plain blows do 1 whatever the weapon, the boomerang does not stun it, and it recoils', () => {
    const { HH, w } = fight();
    surface(HH, w, 128, 100);
    eq(blow(w, 'sword'), 1, 'sword'); eq(blow(w, 'arrow'), 1, 'arrow'); eq(blow(w, 'bomb'), 1, 'pod'); eq(blow(w, 'beam'), 1, 'beam');
    eq(blow(w, 'boomerang'), 1, 'boomerang'); ok(!(w.stun > 0), 'not stunned');
    eq(w.inv, HH.dunecoil.PLAIN_INV, 'a long recoil');
    w.inv = 0; w.rise = 0.3; eq(w.hit(2, 0, -1, 'sword'), 'ignore', 'not while it is still in the sand');
  });

  test('dunecoil W3b: shatter: frost holds it up, plain blows leave the ice, a shock hit breaks it for 8', () => {
    const { HH, w, DC } = fight();
    surface(HH, w, 128, 100);
    eq(blow(w, 'arrow', 'frost'), 1, 'the frost arrow');
    ok(w.elSt && w.elSt.el === 'frost', 'frozen'); eq(w.elSt.t, DC.FROZEN_T, 'for long');
    const st = w.st; HH.runFrames(100);
    eq(w.state, 'up', 'held up'); eq(w.st, st, 'its moves stop');
    eq(blow(w, 'sword'), 1, 'a plain blow'); ok(w.elSt && w.elSt.el === 'frost', 'the ice holds');
    eq(blow(w, 'arrow', 'shock'), DC.SHATTER, 'shattered'); eq(w.lastCombo, 'shatter', 'the combo');
    ok(!w.elSt, 'free, and not stunned');
    eq(blow(w, 'arrow', 'shock'), 1, 'shock alone: a plain blow');
  });

  test('dunecoil W3b: firestorm: fire on it in a poison cloud burns it for long; fire alone does not', () => {
    const { HH, G, w, DC } = fight();
    surface(HH, w, 128, 110);
    // fire with no cloud: one blow and a short warden's burn
    eq(blow(w, 'arrow', 'fire'), 1, 'fire alone'); ok(!(w.burnT > 0), 'no firestorm');
    w.elSt = null;
    // a poison cloud round its head, set ablaze by a fire arrow through it
    const gas = G.spawn(new HH.pods.Gas(w.cx(), w.cy())); HH.runFrames(4);
    ok(w.gasT > 0, 'in the cloud');
    w.inv = 0;
    G.spawn(new HH.Projectile(gas.cx0 - 24, gas.cy0 - 8, 0, 0, { owner: 'player', hits: true, dmg: 2, kind: 'arrow', itemKind: 'arrow', el: 'fire', spr: 'arrow', pal: 'el_fire' }));
    HH.runFrames(3);
    ok(!G.ents.some(e => e instanceof HH.pods.Gas && !e.dead), 'the cloud goes up');
    ok(w.burnT > 0 && w.lastCombo === 'firestorm', 'a firestorm');
    const hp = w.hp; HH.runFrames(DC.BURN_T);
    ok(hp - w.hp >= DC.BURN_T / DC.BURN_EVERY - 1, 'burns for long: ' + (hp - w.hp));
    eq(w.burnT, 0, 'then goes out');
    // just out of a cloud still counts
    w.inv = 0; w.elSt = null; G.spawn(new HH.pods.Gas(w.cx(), w.cy())); HH.runFrames(3);
    for (const e of G.ents) if (e instanceof HH.pods.Gas) e.dead = true;
    HH.runFrames(DC.GAS_MEMORY - 10);
    blow(w, 'arrow', 'fire'); eq(w.lastCombo, 'firestorm', 'fire just after the cloud');
  });

  test('dunecoil W3b: glassing: fire on its hole while it is up strands it; plain blows do 2; it digs out', () => {
    const { HH, G, w, DC } = fight();
    surface(HH, w, 100, 110);
    const h = w.hole;
    G.spawn(new HH.pods.Ground(h.cx0, h.cy0)); HH.runFrames(2);
    for (const e of G.ents) if (e instanceof HH.pods.Ground) e.dead = true;
    ok(h.glass, 'the hole turns to glass'); eq(w.state, 'strand', 'stranded');
    ok(!w.harmless, 'thrashing');
    eq(blow(w, 'sword'), 2, 'plain blows do 2');
    for (let i = 0; i < DC.STRAND_T + 2 && w.state === 'strand'; i++) HH.runFrames(1);
    eq(w.state, 'dive', 'it bores a new way down');
    ok(w.hole !== h && !w.hole.glass, 'a new hole beside the glass');
    for (let i = 0; i < 40 && w.state !== 'under'; i++) HH.runFrames(1);
    eq(w.state, 'under', 'and hunts again');
    ok(h.glass && !h.dead, 'the glass stays');
    // fire on a hole while it is below does nothing
    const h2 = w.hole; G.spawn(new HH.pods.Ground(h2.cx0, h2.cy0)); HH.runFrames(2);
    ok(!h2.glass, 'no glass with no wyrm in it');
    // a fire arrow onto its hole works too
    for (const e of G.ents) if (e instanceof HH.pods.Ground) e.dead = true;
    surface(HH, w, 160, 100);
    G.spawn(new HH.Projectile(w.hole.cx0 - 8, w.hole.cy0 - 8, 0, 0, { owner: 'player', hits: false, dmg: 2, kind: 'arrow', itemKind: 'arrow', el: 'fire', spr: 'arrow', pal: 'el_fire' }));
    HH.runFrames(2);
    ok(w.hole.glass && w.state === 'strand', 'a fire arrow glasses it');
  });

  test('dunecoil W3b: below half health it hunts twice in a row; a sandstorm speeds the ripple', () => {
    const { HH, G, w, DC } = fight();
    w.hp = w.maxHp / 2; w.rounds = 0;
    eq(surface(HH, w, 128, 100, false), DC.SHORT_T, 'a short surfacing');
    for (let i = 0; i < 200 && w.state !== 'under'; i++) HH.runFrames(1);
    eq(w.state, 'under', 'down'); eq(w.wait, 0, 'and straight back to the hunt');
    eq(surface(HH, w, 128, 100, false), DC.UP_T[0], 'then a full one');
    const calmSp = DC.speed(w);
    for (let f = 0; f < 4800; f += 25) { G.s.frames = f; if (HH.weather.storm('desert')) break; }
    ok(HH.weather.storm('desert'), 'a sandstorm');
    eq(Math.round(DC.speed(w) / calmSp * 10), 16, 'the ripple runs faster');
  });

  test('dunecoil W3b: a fight bot beats it with plain blows, and with each combo; it gives the Sun Charm and ore', () => {
    for (const how of ['plain', 'shatter', 'firestorm', 'glass']) {
      const { HH, G, w, DC, s } = fight();
      const p = G.player;
      let surfacings = 0, last = null, frames = 0;
      for (; frames < 60 * 240 && !w.dead; frames++) {
        if (w.state !== last && (w.state === 'up')) surfacings++;
        last = w.state;
        if (w.state === 'under') { p.x = 64 + (surfacings % 3) * 48; p.y = 120; }
        if ((w.state === 'up' || w.state === 'strand') && w.inv === 0) {
          if (how === 'shatter') w.hit(2, 0, -1, 'arrow', { owner: 'player', el: w.elSt && w.elSt.el === 'frost' ? 'shock' : 'frost' });
          else if (how === 'firestorm' && !(w.burnT > 0)) { if (!G.ents.some(e => e instanceof HH.pods.Gas && !e.dead)) G.spawn(new HH.pods.Gas(w.cx(), w.cy())); else if (w.gasT > 0) w.hit(2, 0, -1, 'arrow', { owner: 'player', el: 'fire' }); }
          else if (how === 'glass' && w.state === 'up' && w.hole && !w.hole.glass) G.spawn(new HH.pods.Ground(w.hole.cx0, w.hole.cy0));
          else w.hit(2, 0, -1, 'sword');
        }
        HH.runFrames(1);
      }
      ok(w.dead, how + ': beaten (' + surfacings + ' surfacings, ' + Math.round(frames / 60) + ' s)');
      if (how === 'plain') ok(surfacings >= 4, 'plain blows take a while: ' + surfacings);
      else ok(surfacings <= 4, how + ' is quicker: ' + surfacings);
      HH.runFrames(70);
      eq(G.ents.filter(e => e.wprize).map(e => e.item).sort().join(','), 'ore,suncharm', how + ': prizes');
      eq(s.flags['wd:dunecoil'], 1, 'down for good');
      ok(!G.ents.some(e => e instanceof DC.Hole && !e.dead), 'its holes close');
    }
  });

  test('dunecoil W3c: Quest 2\'s wyrm is tougher and quicker, and a decoy ripple hunts beside it', () => {
    const { HH, G, w, DC, hurts } = fight(2);
    ok(w && w.v === 1, 'the harder wyrm'); eq(w.maxHp, 32, 'more health');
    ok(DC.speed(w) > DC.HUNT[0], 'a faster ripple');
    const d = w.decoy;
    ok(d && !d.dead && d instanceof DC.Decoy, 'a decoy');
    ok(Math.abs(d.rx - w.rx) >= 48, 'from well away: ' + d.rx + ' vs ' + w.rx);
    const p = G.player; p.x = 120; p.y = 110;
    for (let i = 0; i < 400 && w.state === 'under'; i++) HH.runFrames(1);
    eq(w.state, 'crack', 'the real one cracks'); HH.runFrames(1); eq(d.state, 'crack', 'and so does the decoy');
    ok(Math.hypot(d.rx - w.rx, d.ry - w.ry) > 16, 'somewhere else');
    for (let i = 0; i < 80 && w.state === 'crack'; i++) HH.runFrames(1);
    HH.runFrames(1); ok(d.dead, 'the decoy caves in at the eruption');
    eq(hurts.length, 1, 'only the real one bites');
    eq(G.ents.filter(e => e instanceof DC.Hole && !e.dead).length, 1, 'one hole');
    // the next hunt sends another
    for (let i = 0; i < 400 && w.state !== 'under'; i++) HH.runFrames(1);
    ok(w.decoy && !w.decoy.dead && w.decoy !== d, 'a new decoy each hunt');
    // when it falls, the decoy goes too
    w.state = 'up'; w.rise = 1; w.inv = 0; w.hp = 1; w.hit(2, 0, -1, 'sword');
    ok(w.dead && w.decoy.dead, 'gone with it');
  });

  test('dunecoil W3c: Quest 1 has no decoy', () => {
    const { w } = fight(1);
    ok(!w.decoy, 'none in Quest 1');
  });
}

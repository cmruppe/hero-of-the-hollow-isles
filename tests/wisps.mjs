// F1: wisps in bottles. A free wisp cures every status and mends 8 hearts (6 with a status); an empty
// bottle catches one; drunk it cures poison and burning; one comes out by itself when the hero falls.
// Foes drop one 1% of the time; three wisp hollows per quest, no foes there, the wisps come back.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH(); HH.quickStart();
  const G = HH.game, s = G.s, HS = HH.herostatus, IT = HH.items, WP = HH.wisps;
  s.maxHp = 16 * 12; s.hp = 16; G.msg = null; G.say = () => {};
  return { HH, G, s, HS, IT, WP, p: G.player };
}
const wispAt = (HH, x, y, opts) => HH.game.spawn(new HH.Pickup(x, y, 'wisp', Object.assign({ timed: false }, opts || {})));
const toHollow = (HH, id) => { const G = HH.game, at = G.Q.hollows[id]; G.teleport(at[0], at[1], 120, 140); HH.runFrames(3); G.msg = null; };

export function run() {
  test('wisps: a free wisp cures every status, then mends 8 hearts (6 with a status)', () => {
    const { HH, G, s, HS, WP } = game();
    G.collect(wispAt(HH, 0, 0)); eq(s.hp, 16 + WP.HEAL, '8 hearts');
    s.hp = 16; HS.inflict('poison'); HS.inflict('frost'); ok(HS.has('poison') && HS.has('frost'), 'two statuses');
    G.collect(wispAt(HH, 0, 0));
    ok(!HS.any(), 'all cured'); eq(s.hp, 16 + WP.HEAL_STS, '6 hearts, not halved by the poison');
    s.hp = s.maxHp; const w = wispAt(HH, 0, 0); G.collect(w);
    ok(!w.dead, 'at full health it drifts on by');
  });

  test('wisps: an empty bottle catches a wisp within a tile and a half', () => {
    const { HH, G, s, HS, IT, p } = game();
    IT.give('bottle'); s.bSel = 'bt1';
    const w = wispAt(HH, p.x + 40, p.y);
    eq(HS.use(0), HS.waterNear(p) ? 'scoop' : null, 'too far to catch');
    w.x = p.x + 18; w.y = p.y + 6;
    eq(HS.use(0), 'catch', 'near enough');
    HH.runFrames(1, { B: true }); HH.runFrames(2);
    eq(s.bottles[0], 'wisp', 'caught'); ok(w.dead, 'gone from the field');
    eq(IT.name('bt1'), 'BOTTLED WISP', 'named');
  });

  test('wisps: a bottled wisp drunk cures poison and burning only; never while frozen or stunned', () => {
    const { HH, G, s, HS, IT, WP, p } = game();
    IT.give('bottle'); s.bottles[0] = 'wisp'; s.bSel = 'bt1';
    s.hp = s.maxHp; eq(HS.use(0), null, 'fine: keep it');
    HS.inflict('poison'); eq(HS.use(0), 'drink', 'poisoned: drink');
    HS.cure('poison', true); s.hp = 16;
    HS.inflict('frost'); eq(HS.use(0), null, 'frozen: no');
    HS.cure('frost', true); HS.inflict('shock'); eq(HS.use(0), null, 'stunned: no');
    HS.cure('shock', true);
    HS.inflict('fire'); HS.useBottle(p, 0);
    ok(!HS.has('fire'), 'burning cured'); eq(s.hp, 16 + WP.HEAL_STS, '6 hearts with a status'); eq(s.bottles[0], 'empty', 'drunk');
    // from the pause menu
    s.bottles[0] = 'wisp'; s.hp = 16; HH.setState('menu'); HH.runFrames(6);
    const m = HH.states.menu; m.zone = 'items'; m.sel = IT.BSLOTS.indexOf('bt1'); HH.runFrames(6);
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    eq(HH.stateName, 'play', 'back to play'); eq(s.bottles[0], 'empty', 'drunk from the menu'); eq(s.hp, 16 + WP.HEAL, '8 hearts');
  });

  test('wisps: a fall lets one bottled wisp out, which cures every status', () => {
    const { HH, G, s, HS, IT, WP, p } = game();
    IT.give('bottle'); IT.give('bottle'); s.bottles = ['wisp', 'wisp'];
    s.hp = 4; HS.inflict('poison'); p.inv = 0;
    G.hurtPlayer(16, p.x + 8, p.y);
    ok(!G.dying, 'saved'); eq(s.hp, WP.HEAL_STS, 'mended'); ok(!HS.any(), 'cured'); ok(p.inv >= 60, 'a moment of safety');
    eq(s.bottles.join(), 'empty,wisp', 'one wisp per fall');
    // a status can kill too: the wisp still comes out
    p.inv = 0; s.hp = 1; HS.inflict('poison'); HS.sts().poison.n = 89; HH.runFrames(1);
    ok(!G.dying, 'saved from the poison'); eq(s.bottles.join(), 'empty,empty', 'the second wisp');
    p.inv = 0; s.hp = 4; G.hurtPlayer(16, p.x + 8, p.y);
    ok(G.dying, 'no wisp left: the hero falls');
  });

  test('wisps: foes drop one 1% of the time', () => {
    const { HH, G } = game();
    const drop = (r) => { G.ents = []; const g0 = HH.grand; HH.grand = () => r; G.kills = 1; G.onEnemyKilled({ x: 50, y: 50, type: 'crab' }); HH.grand = g0; const d = G.ents.find(e => e.kind); return d && d.kind; };
    eq(drop(0.905), undefined, 'none at 0.905');
    eq(drop(0.915), 'wisp', 'a wisp at 0.915');
    eq(drop(0.925), undefined, 'none at 0.925');
  });

  test('wisps: a hollow has three wisps over its pond and no foes; they come back as foes do', () => {
    const { HH, G, s, IT, WP, p } = game();
    s.hp = s.maxHp; // a hurt hero would take a drifting wisp
    toHollow(HH, 'hollow2');
    let ws = G.ents.filter(e => e.kind === 'wisp');
    eq(ws.length, 3, 'three wisps'); eq(G.ents.filter(e => e.isEnemy).length, 0, 'no foes');
    HH.runFrames(600);
    const home = ws[0].home;
    ok(ws.every(w => !w.dead && Math.abs(w.x - home[0]) < 64 && Math.abs(w.y - home[1]) < 48), 'they stay by the pond');
    IT.give('bottle'); s.bSel = 'bt1'; p.x = ws[0].x + 10; p.y = ws[0].y; G.msg = null;
    HH.runFrames(1, { B: true }); HH.runFrames(2); eq(s.bottles[0], 'wisp', 'caught one');
    toHollow(HH, 'hollow1'); toHollow(HH, 'hollow2');
    eq(G.ents.filter(e => e.kind === 'wisp').length, 2, 'two left a moment later');
    s.frames += G.OW_RETURN.maxFrames + 1;
    toHollow(HH, 'hollow1'); toHollow(HH, 'hollow2');
    eq(G.ents.filter(e => e.kind === 'wisp').length, 3, 'all back later');
  });

  test('wisps: three hollows per quest, by still water, reached by the solver as side content', () => {
    const HH = loadHH(), QS = HH.quests, L = HH.logic, OW = HH.ow, C = HH.custom;
    for (const qn of ['q1', 'q2']) {
      const Q = QS[qn](), ids = Object.keys(Q.hollows);
      eq(ids.length, 3, qn + ' three');
      const sol = L.solve(Q, {});
      for (const id of ids) {
        const at = Q.hollows[id];
        ok(QS.pondOf(OW.buildScreen(Q, at[0], at[1]).rows), qn + ' ' + id + ' by still water');
        eq(Q.featuresAt(at[0], at[1]).length, 0, qn + ' ' + id + ' nothing else there');
        ok(sol.taken.has('hollow:' + id), qn + ' ' + id + ' reached');
      }
      ok(L.check(Q).ok, qn + ' still solves');
    }
    for (let i = 0; i < 8; i++) {
      const code = C.encode(C.defaults(), 'WSP' + String(i).padStart(3, '0')), Q = C.generate(code).Q, ids = Object.keys(Q.hollows || {});
      eq(ids.length, 3, 'seed ' + i + ' three');
      for (const id of ids) ok(QS.pondOf(OW.buildScreen(Q, ...Q.hollows[id]).rows), 'seed ' + i + ' ' + id + ' by still water');
      if (i < 2) eq(JSON.stringify(C.generate(code).Q.hollows), JSON.stringify(Q.hollows), 'seed ' + i + ' deterministic');
      if (i === 0) ok(/WISP HOLLOWS/.test(C.spoiler(code)), 'in the spoiler log');
    }
  });
}

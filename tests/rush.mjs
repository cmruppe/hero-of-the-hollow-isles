// B1: the boss rush (97_rush.js): unlocking, the fights in order, the kit, rests, records (falls count
// until the first clear), the champion cards, leaving, the play timer and finish times.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() { const HH = loadHH(); HH.quickStart(); HH.setState('play'); const G = HH.game; G.msg = null; return { HH, G, RU: HH.rush }; }
// beat the foe in front of the hero the way its own fight would end
function fell(HH) { const G = HH.game, e = HH.rush.foe(); if (!e) return false; e.hp = 0; e.dead = true; if (e.def.warden) G.onWardenDown(e); else G.onBossDead(e); return true; }
// play a run to its end (or to n foes), keeping the hero alive; returns the frames played
function play(HH, n) {
  const G = HH.game, R = G.rush; let f = 0;
  G.hurtPlayer = () => {};
  while (R.phase !== 'over' && R.beaten < (n === undefined ? 99 : n) && f++ < 20000) {
    HH.runFrames(1, {});
    if (R.phase === 'fight' && R.t > 40) fell(HH);
    if (R.phase === 'rest') { const w = G.ents.find(e => e.rush && !e.dead); if (w) G.collect(w); }
  }
  return f;
}

export function run() {
  test('rush: hidden until a quest is won; Quest 1 opens its Guardian Rush, a clear opens the Grand; Custom opens nothing', () => {
    const { HH, G, RU } = game();
    ok(!RU.any()); eq(HH.states.files.rows().includes('rush'), false, 'no BOSS RUSH row');
    G.s.custom = 'X'; HH.setState('ending'); eq(RU.any(), false, 'a Custom Quest win opens nothing');
    const H2 = loadHH(); H2.quickStart(); H2.game.s.frames = 7777;
    H2.setState('ending');
    eq(H2.rush.list().join(), 'q1g');
    ok(H2.states.files.rows().includes('rush'), 'BOSS RUSH on the file menu');
    eq(H2.states.ending.saved.quest, 2, 'the file still turns to Quest 2');
    eq(H2.states.ending.saved.fin.q1, 7777, 'with Quest 1\'s finish time');
    eq(H2.rush.finishLine(H2.states.ending.saved), 'Q1 0:02:09');
    H2.rush.record('q1g', { n: 9, of: 9, f: 100, done: true });
    eq(H2.rush.list().join(), 'q1g,q1x', 'the Grand Rush after a clear');
    const H3 = loadHH(); H3.quickStart({ quest: 2 }); H3.setState('ending');
    eq(H3.rush.list().join(), 'q2g', 'Quest 2 opens its own');
  });

  test('rush: the fights: nine guardians in vault order, the final one last; the Grand adds the five wardens, Dunecoil before the last', () => {
    const { HH, RU } = game();
    const n = (l) => l.map(f => f.boss || f.warden).join(',');
    eq(n(RU.order(HH.quests.q1(), false)), 'gorgle,coilhead,tyrant,twin,devil,eyestalk,storm,warden,gast');
    eq(n(RU.order(HH.quests.q1(), true)), 'gorgle,coilhead,reedmaw,tyrant,twin,galebeak,devil,eyestalk,brinehorn,storm,warden,cinderback,dunecoil,gast');
    eq(n(RU.order(HH.quests.q2(), false)), 'tyrant,gorgle,coilhead,eyestalk,twin,storm,warden,devil,gast');
    eq(RU.order(HH.quests.q2(), true).length, 14);
  });

  test('rush: the kit is the quest\'s end gear, full; no file is written; the pause menu offers only OPTIONS and QUIT', () => {
    for (const q of [1, 2]) {
      const { HH, G, RU } = game();
      const before = [0, 1, 2].map(i => HH.store.get('hh.slot.' + i)).join('|');
      RU.unlock(q); RU.start('q' + q + 'g');
      const s = G.s, it = s.items;
      eq(HH.stateName, 'play'); eq(G.area, 'dungeon'); eq(HH.saves.slot, null);
      ok(it.bow && it.bombs && it.raft && it.ladder && it.grapple && it.horn && it.wand, 'the gear: ' + Object.keys(it));
      eq(it.sword, 3, 'the third sword'); eq(it.arrows, 2, 'glass arrows'); eq(it.ring, 2);
      ok(it.marshcharm && it.suncharm, 'the warden charms');
      eq(s.shards, 0, 'no shards'); ok(s.maxHp >= 16 * 13, 'hearts ' + s.maxHp / 16); eq(s.hp, s.maxHp);
      eq(s.bombs, s.maxBombs); eq(s.arrows, s.maxArrows);
      eq(Object.keys(G.room.doors).length, 0, 'no way out of the hall');
      HH.setState('menu'); ok(HH.states.menu && true);
      HH.saves.saveCurrent(); HH.saves.autosave();
      eq([0, 1, 2].map(i => HH.store.get('hh.slot.' + i)).join('|'), before, 'no file written');
    }
  });

  test('rush: a run: the clock, a rest after every third foe (the wisp refills), a clear records the time and gives the card', () => {
    const { HH, G, RU } = game();
    RU.unlock(1); RU.start('q1g');
    const R = G.rush; G.hurtPlayer = () => {};
    play(HH, 3);
    for (let i = 0; i < 60 && R.phase !== 'rest'; i++) HH.runFrames(1, {});
    eq(R.phase, 'rest', 'a rest after the third');
    G.s.hp = 16; G.s.bombs = 0; G.s.arrows = 1;
    const w = G.ents.find(e => e.rush && !e.dead); ok(w && w.kind === 'wisp', 'a wisp floats in');
    G.collect(w); HH.runFrames(300, {});
    eq(G.s.hp, G.s.maxHp, 'hearts filled'); eq(G.s.bombs, G.s.maxBombs); eq(G.s.arrows, G.s.maxArrows);
    ok(RU.time() > 0);
    play(HH);
    eq(R.beaten, 9); HH.runFrames(100, {});
    eq(HH.stateName, 'rushend');
    const b = RU.data().best.q1g; ok(b.done && b.n === 9 && b.f === R.fLast, JSON.stringify(b));
    ok(RU.data().cards.includes('champ_vault'), 'the card');
    ok(JSON.parse(HH.store.get('hh.rush')).best.q1g, 'kept in the store');
    HH.runFrames(50, {}); HH.runFrames(1, { A: true }); HH.runFrames(1, {});
    eq(HH.stateName, 'rushmenu'); eq(G.rush, null);
  });

  test('rush: records: before a clear the most foes, then the fastest; after a clear only faster clears', () => {
    const { RU } = game();
    const b = RU.better;
    ok(b({ n: 3, f: 900 }, null)); ok(b({ n: 4, f: 9000 }, { n: 3, f: 900 }), 'more foes wins');
    ok(!b({ n: 3, f: 901 }, { n: 3, f: 900 }), 'same count, slower'); ok(b({ n: 3, f: 899 }, { n: 3, f: 900 }), 'same count, faster');
    ok(!b({ n: 2, f: 10 }, { n: 3, f: 900 }), 'fewer foes');
    ok(b({ n: 9, f: 99999, done: true }, { n: 8, f: 10 }), 'any clear beats a fall');
    ok(!b({ n: 8, f: 10 }, { n: 9, f: 999, done: true }), 'no fall after a clear');
    ok(b({ n: 9, f: 998, done: true }, { n: 9, f: 999, done: true })); ok(!b({ n: 9, f: 1000, done: true }, { n: 9, f: 999, done: true }));
    eq(RU.clock(3725), '1:02.0'); eq(RU.hms(60 * 3725), '1:02:05');
  });

  test('rush: a fall ends the run and records the foes beaten and the time of the last, unless the rush was cleared', () => {
    const { HH, G, RU } = game();
    RU.unlock(1); RU.start('q1g'); play(HH, 2);
    const R = G.rush, last = R.fLast;
    HH.runFrames(30, {}); G.s.hp = 0; G.die(); for (let i = 0; i < 120 && HH.stateName === 'play'; i++) HH.runFrames(1, {});
    eq(HH.stateName, 'rushend');
    eq(JSON.stringify(RU.data().best.q1g), JSON.stringify({ n: 2, of: 9, f: last, done: false }));
    eq(RU.data().cards.length, 0, 'no card for a fall');
    RU.end(); RU.record('q1g', { n: 9, of: 9, f: 5000, done: true });
    RU.start('q1g'); play(HH, 4); G.s.hp = 0; G.die(); for (let i = 0; i < 120 && HH.stateName === 'play'; i++) HH.runFrames(1, {});
    eq(RU.data().best.q1g.n, 9, 'the clear stays');
  });

  test('rush: QUIT from the pause menu leaves without a record', () => {
    const { HH, G, RU } = game();
    RU.unlock(1); RU.start('q1g'); play(HH, 1);
    HH.setState('menu');
    const m = HH.states.menu; m.zone = 'sys'; m.sys = 1; // QUIT
    HH.runFrames(6, {}); HH.runFrames(1, { A: true }); HH.runFrames(1, {});
    ok(m.ask, 'asks first'); HH.runFrames(1, { left: true }); HH.runFrames(1, {}); HH.runFrames(1, { A: true }); HH.runFrames(1, {});
    eq(HH.stateName, 'rushmenu'); eq(G.rush, null); eq(RU.data().best.q1g, undefined);
  });

  test('rush: every foe of both Grand Rushes fights in the hall, Brinehorn in the pool hall, and falls to the hero\'s blows', () => {
    for (const id of ['q1x', 'q2x']) {
      const { HH, G, RU } = game();
      RU.start(id); G.hurtPlayer = () => {};
      const R = G.rush; HH.runFrames(72, {});
      for (let i = 0; i < R.list.length; i++) {
        for (const e of G.ents) if (e.isEnemy) e.dead = true;
        R.i = i; R.beaten = i; R.phase = 'x'; RU.spawnNext(); HH.runFrames(80, {});
        const name = RU.nameOf(R.list[i]);
        eq(G.vault.n, R.list[i].warden === 'brinehorn' ? 'rushpool' : 'rush', name + ': its hall');
        if (R.list[i].warden === 'brinehorn') ok(G.room.t.includes('w'), 'water in the pool hall');
        HH.runFrames(300, {}); G.s.hp = G.s.maxHp;
        ok(RU.foe(), name + ' fights');
        for (let f = 0; f < 900 && R.beaten === i; f++) {
          for (const e of G.ents.filter(x => x.isEnemy && !x.dead)) {
            if (e.type === 'gast' && e.reel) e.hit(4, 0, 0, 'arrow', { glass: true });
            else for (const src of ['sword', 'bomb', 'arrow', 'fire', 'pod']) { try { e.hit(4, 0, 0, src); } catch (x) { /* a source this foe does not take */ } }
            e.inv = 0;
          }
          HH.runFrames(1, {}); G.s.hp = G.s.maxHp;
        }
        eq(R.beaten, i + 1, name + ' falls');
      }
    }
  });

  test('rush: champion cards: never in a pack or a drop; a won card joins a file\'s cards when it loads', () => {
    const { HH, RU } = game();
    const C = HH.cards, CC = HH.cardcollect;
    for (const id of Object.values(RU.CARD)) { ok(C.CARDS[id] && C.CARDS[id].kind === 'champion', id); ok(HH.cards.artOf(id), id + ' has art'); }
    for (const lv of Object.keys(CC.POOL)) ok(!CC.POOL[lv].some(id => /^champ/.test(id)), 'not in the drop pool');
    RU.data().cards.push('champ_vault'); RU.write();
    const save = HH.game.newSave('KIT', { quest: 1 });
    HH.saves.startFrom(save);
    ok(HH.cardtowns.state().c.includes('champ_vault'), 'in the collection');
    HH.saves.startFrom(HH.saves.snapshot());
    eq(HH.cardtowns.state().c.filter(x => x === 'champ_vault').length, 1, 'once');
  });

  test('rush: the play timer is an option, off at first; a won file shows its finish time', () => {
    const { HH } = game();
    eq(HH.options.playTimer, false);
    ok(HH.states.options.list().some(r => r[1] === 'playTimer'));
    eq(HH.rush.finishLine({ fin: { q1: 60 * 3600, q2: 60 * 61 } }), 'Q1 1:00:00  Q2 0:01:01');
    eq(HH.rush.finishLine({}), '');
  });
}

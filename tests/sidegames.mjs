// Side games, Phase C: the footrace, the archery range and the blast course, each played round by round
// by a simple bot (tests/sgbot.mjs): fees, prizes, the shell payout once every prize is won, losing on
// time, the ammunition handed back, and the solver's rounds.
import { loadHH, test, eq, ok } from './lib.mjs';
import * as B from './sgbot.mjs';

function game(give) { const HH = loadHH(); HH.quickStart(); const G = HH.game; G.s.shells = 500; for (const g of give || []) HH.items.give(g); G.msg = null; return { HH, G }; }
const play = { race: (HH) => B.race(HH, {}), archery: B.archery, blast: B.blast };
const CAVE = { race: 'gameRace', archery: 'gameArrow', blast: 'gameBlast' };

export function run() {
  runLines();
  test('side games: every round of every game is won in time, and pays its prize once', () => {
    for (const [id, gear] of [['race', []], ['archery', ['bow']], ['blast', ['satchel']]]) {
      const { HH, G } = game(gear), SG = HH.sidegames, rounds = G.Q.games[id].rounds;
      const arrows = G.s.arrows, bombs = G.s.bombs, bSel = G.s.bSel;
      rounds.forEach((rd, r) => {
        eq(SG.round(id), r, id + ': round ' + r + ' is next');
        const sh = G.s.shells;
        ok(B.startRun(HH, CAVE[id]), id + ' ' + r + ': started');
        eq(G.s.shells, sh - G.Q.games[id].fee, id + ' ' + r + ': fee paid');
        const res = play[id](HH);
        ok(res.win && res.t < rd.time, id + ' ' + r + ': won in ' + res.t + ' of ' + rd.time);
        eq(G.area, 'cave', id + ' ' + r + ': back with the host');
        ok(SG.won(id, r), id + ' ' + r + ': marked won');
      });
      eq(G.s.arrows, id === 'archery' ? 99 : arrows, id + ': arrows handed back (or the great quiver filled)');
      if (id === 'blast') eq(G.s.maxBombs, 16, 'two bigger satchels');
      else eq(G.s.bombs, bombs, id + ': pods handed back');
      if (id !== 'race') eq(G.s.bSel, bSel, id + ': item handed back'); // the race's boots are picked up into an empty slot
      if (id === 'race') ok(G.s.items.boots, 'Dash Boots');
      if (id === 'archery') eq(G.s.maxArrows, 99, 'great quiver');
      // all won: the last round pays shells
      const hp = G.s.maxHp, sh = G.s.shells;
      ok(B.startRun(HH, CAVE[id]), id + ': replay');
      ok(play[id](HH).win, id + ': replay won');
      eq(G.s.shells, sh - G.Q.games[id].fee + G.Q.games[id].payout, id + ': payout');
      eq(G.s.maxHp, hp, id + ': no second prize');
    }
  });

  test('side games: heartstones from the race and the blast course; sixteen hearts in all', () => {
    const { HH, G } = game(['satchel']);
    const hp = G.s.maxHp;
    for (let r = 0; r < 2; r++) { B.startRun(HH, 'gameRace'); B.race(HH, {}); }
    for (let r = 0; r < 3; r++) { B.startRun(HH, 'gameBlast'); B.blast(HH); }
    eq(G.s.maxHp, hp + 32, 'two heartstones');
  });

  test('side games: time runs out, no prize; no fee, no run; no bow or satchel, no ticket', () => {
    const { HH, G } = game();
    ok(B.startRun(HH, 'gameRace'), 'started');
    for (let i = 0; i < 1000 && G.sg; i++) HH.runFrames(1);
    for (let i = 0; i < 200 && G.transition; i++) HH.runFrames(1);
    ok(!HH.sidegames.won('race', 0) && !G.s.items.boots, 'lost: no boots');
    ok(/TOO SLOW/.test(G.msg ? G.msg.lines.join(' ') : ''), 'the host says so');
    G.s.shells = 5;
    const t = B.enterHost(HH, 'gameRace'); G.buy(t);
    ok(!G.sg && !t.dead, 'not enough shells');
    eq(B.enterHost(HH, 'gameArrow'), undefined, 'no bow, no ticket');
    eq(B.enterHost(HH, 'gameBlast'), undefined, 'no satchel, no ticket');
    // an old save that owns the boots is paid shells for the first race instead
    const g2 = game(['boots']), sh = g2.G.s.shells;
    B.startRun(g2.HH, 'gameRace'); B.race(g2.HH, {});
    eq(g2.G.s.shells, sh - 10 + 50, 'shells for boots already owned');
  });

  test('the solver plays the rounds in order; their prizes never count toward the ending', () => {
    const HH = loadHH(), L = HH.logic, Q = HH.quests.q1();
    const g = L.build(Q), loc = (id) => g.locs.find(l => l.id === id);
    ok(loc('game:blast:2').needs.includes('gm:blast:1') && loc('game:blast:2').needs.includes('bombs'), 'round 3 after round 2, with pods');
    ok(loc('game:archery:0').needs.includes('bow'), 'the range needs a bow');
    ok(loc('game:race:0').gives.includes('boots') && loc('game:race:1').gives.includes('container'), 'race prizes');
    const c = L.check(Q); ok(c.ok, JSON.stringify(c));
    const bare = L.solve(Q, { noSide: true });
    eq(bare.inv.hearts, 3 + 8 + 3, 'the ending counts on 14 hearts at most, none from side games');
  });
}

// Every side-quest line fits the three-line message band (40 characters a line).
export function runLines() {
  test('quest text (both quests): every line the hosts, errand people, guides and gift caves say fits three lines', () => {
    const HH = loadHH(), w = (t) => HH.gfx.wrap(t, 40).length, SG = HH.sidegames, IT = HH.items;
    HH.quickStart();
    const bad = [];
    for (const Q of [HH.quests.q1(), HH.quests.q2()]) {
    const chk = (id, t) => { if (t && w(t) > 3) bad.push(id + ': ' + t); };
    for (const [id, c] of Object.entries(Q.caves)) for (const k of ['text', 'refuse', 'refuseItem']) chk(id, c[k]);
    for (const [id, E] of Object.entries(Q.errands)) E.steps.forEach((s, i) => { for (const k of ['text', 'ask', 'after', 'refuse']) chk(id + i, s[k]); if (s.after) chk(id + i, s.after + ' (ERRAND DONE: ' + E.title + ')'); });
    for (const [id, G] of Object.entries(Q.games)) {
      chk(id, G.text); chk(id, G.need); chk(id, G.lose + ' ' + G.again);
      G.rounds.forEach((rd, r) => {
        chk(id + r, 'ROUND ' + (r + 1) + ': ' + SG.goalText(G, rd) + '. PRIZE: ' + IT.name(rd.prize) + '.');
        const nx = G.rounds[r + 1];
        chk(id + r, G.well + ' ' + IT.name(rd.prize) + '!' + (nx ? ' NEXT: ' + SG.goalText(G, nx) + '.' : ''));
      });
      chk(id, G.replay + ' ' + SG.goalText(G, G.rounds[G.rounds.length - 1]) + ' FOR ' + G.payout + ' SHELLS.');
    }
    for (const c of Object.values(Q.caves)) { for (const t of Object.values(c.guide || {})) chk(Q.id + ' guide', t); for (const t of c.hints || []) chk(Q.id + ' hint', t); }
    }
    ok(!bad.length, bad.join(' ; '));
  });
}

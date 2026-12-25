// Side quests, Phase B: errand chains played in the game, the Tide Whirl, the Titan Gloves gate,
// the Sunken Forge (an optional vault built around the Grapple Claw) and the Field Notes errand pages.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() { const HH = loadHH(); HH.quickStart(); const G = HH.game; G.msg = null; return { HH, G }; }
// walk into a cave and return the wares on offer and what was said
function visit(HH, id) {
  const G = HH.game;
  if (G.cave) { G.cave = null; G.area = 'ow'; }
  G.openCave(G.Q.caves[id], { sx: 7, sy: 7, x: 120, y: 96 });
  const said = G.msg ? G.msg.lines.join(' ') : '';
  return { said, wares: G.ents.filter(e => e.shop && !e.dead) };
}
const take = (HH, w) => { HH.game.buy(w); HH.game.msg = null; };

export function run() {
  test('errands: every chain plays through in order, handing tokens on, and pays its reward', () => {
    const { HH, G } = game(), Q = G.Q, E = HH.errands;
    eq(Object.keys(Q.errands).join(','), 'feather,glove,fins,lantern,spin', 'five chains');
    HH.items.give('sword1');
    for (const [ch, C] of Object.entries(Q.errands)) {
      ok(!G.s.items[IT(HH, C.reward)], ch + ': reward not owned yet');
      C.steps.forEach((st, i) => {
        const v = visit(HH, st.cave);
        ok(v.said.length > 0, ch + ' step ' + i + ' says something');
        if (st.give) { eq(v.wares.length, 1, ch + ' step ' + i + ' offers one thing'); eq(v.wares[0].item, st.give, ch + ' step ' + i + ' gift'); take(HH, v.wares[0]); }
        else eq(v.wares.length, 0, ch + ' step ' + i + ' only talks');
        ok(E.done(ch, i), ch + ' step ' + i + ' done');
        if (st.want) ok(!G.s.items[st.want], ch + ' step ' + i + ' takes the ' + st.want);
      });
      ok(E.finished(ch), ch + ' finished');
      ok(G.s.items[IT(HH, C.reward)], ch + ': reward owned');
      for (const t of E.TOKENS) ok(!G.s.items[t], ch + ': no tokens left over (' + t + ')');
      // coming back: the people remember, and give nothing more
      for (const st of C.steps) eq(visit(HH, st.cave).wares.length, 0, ch + ' nothing more at ' + st.cave);
    }
  });

  test('errands: out of order, people only point the way', () => {
    const { HH, G } = game(), E = HH.errands;
    // the net-mender before the gull-keeper has asked: no net yet
    let v = visit(HH, 'erNet');
    eq(v.wares.length, 0, 'no net before the asking');
    ok(/GULL-KEEPER/.test(v.said), 'mentions who would ask: ' + v.said);
    ok(E.met('feather') && !E.done('feather', 0), 'met, not started');
    // the gull-keeper asks, then waits for the net
    visit(HH, 'erGull'); ok(E.done('feather', 0), 'asked');
    v = visit(HH, 'erGull'); eq(v.wares.length, 0, 'waits'); ok(/NET-MENDER/.test(v.said), 'says where to go: ' + v.said);
    // the swordmaster turns away a hero with no blade
    delete G.s.items.sword;
    v = visit(HH, 'erMaster'); ok(!E.done('spin', 0), 'no lesson without a sword'); ok(/BLADE/.test(v.said), v.said);
    // an old save that already owns the reward gets shells instead
    HH.items.give('feather');
    take(HH, visit(HH, 'erNet').wares[0]);
    const w = visit(HH, 'erGull').wares[0];
    eq(w.item, 'shells50', 'shells for a reward already owned');
    const sh = G.s.shells; take(HH, w); eq(G.s.shells, Math.min(999, sh + 50), 'paid');
    ok(E.finished('feather') && !G.s.items.net, 'chain closed, net handed over');
  });

  test('the solver follows the errands step by step', () => {
    const HH = loadHH(), L = HH.logic, Q = HH.quests.q1();
    const g = L.build(Q), loc = (id) => g.locs.find(l => l.id === id);
    ok(loc('errand:feather:2').needs.includes('er:feather:1') && loc('errand:feather:2').needs.includes('net'), 'needs the step before and the net');
    ok(loc('errand:spin:2').needs.includes('sword'), 'the Tide Whirl needs a sword');
    ok(loc('cave:exGlove2').needs.includes('glove') && loc('cave:exGlove2').needs.includes('hearts:8'), 'Titan Gloves: grip gloves and eight hearts');
    // a chain with a missing helper can never pay out, and the rule check says so
    const Q2 = HH.quests.q1(); Q2.errands.glove.steps[1].needs = ['nothing'];
    const c = L.check(Q2);
    ok(c.ending && !c.all && c.missing.includes('errand:glove:1') && c.missing.includes('errand:glove:2'), 'a stuck helper is caught: ' + JSON.stringify(c));
    for (const t of ['net', 'oldpick', 'newpick', 'pearl', 'flask', 'oil', 'scroll', 'er:spin:1']) ok(L.isSide(t), t + ' counts as side');
  });

  test('Tide Whirl: holding the sword charges a spin only once it is learned', () => {
    const { HH, G } = game();
    HH.items.give('sword1');
    const p = G.player; G.ents = []; p.state = 'walk';
    HH.runFrames(60, { A: true }); HH.runFrames(2);
    ok(p.state !== 'spin' && p.state !== 'charge', 'no charge without the whirl: ' + p.state);
    HH.runFrames(20);
    HH.items.give('spin'); p.state = 'walk';
    HH.runFrames(60, { A: true });
    eq(p.state, 'charge', 'charging');
    HH.runFrames(1);
    eq(p.state, 'spin', 'released into a spin');
  });

  test('Titan Gloves: refused without Grip Gloves, then without eight hearts', () => {
    const { HH, G } = game();
    let v = visit(HH, 'exGlove2'); eq(v.wares.length, 0, 'no grip gloves'); ok(/GRIP GLOVES/.test(v.said), v.said);
    HH.items.give('glove1');
    v = visit(HH, 'exGlove2'); eq(v.wares.length, 0, 'three hearts'); ok(/EIGHT/.test(v.said), v.said);
    G.s.maxHp = 8 * 16;
    v = visit(HH, 'exGlove2'); eq(v.wares.length, 1, 'offered'); take(HH, v.wares[0]); eq(G.s.items.glove, 2, 'Titan Gloves');
  });

  test('Sunken Forge: the claw lies halfway, crosses the chasm, fetches the island key; the guardian pays a purse', () => {
    const { HH, G } = game(), D = HH.dungeon;
    ok(G.Q.vaults[10].side && G.Q.dungeons[10], 'an optional vault on the map');
    const ow = G.ow.get(...G.Q.dungeons[10]);
    ok(ow.info.doors.some(d => d.kind === 'dungeon' && d.ref === 10), 'its door is on its screen');
    D.open(10, { sx: 4, sy: 2, x: 120, y: 96 });
    eq(G.areaLabel(), 'FORGE', 'HUD label');
    // the chasm room: the claw reels the hero from the south bank to the north bank and back
    const go = (x, y) => { [x, y] = D.tableRoom(10, x, y); G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(10, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); };
    go(3, 4);
    HH.items.give('grapple'); G.s.bSel = 'grapple';
    const p = G.player; p.x = 10 * 16; p.y = 7 * 16; p.dir = 'up'; p.state = 'walk'; p.kb = null;
    HH.runFrames(1, { B: true }); HH.runFrames(60);
    eq(p.y, 3 * 16, 'across to the far bank');
    p.dir = 'down'; HH.runFrames(1, { B: true }); HH.runFrames(60);
    eq(p.y, 7 * 16, 'and back');
    // walking into the chasm is not possible
    ok(!p.canPass('h', HH.world.tt('h'), 10, 5), 'holes block walking');
    // the island key: fetched by the claw from the near side
    go(3, 3);
    const key = G.ents.find(e => e.vaultItem === 'key');
    ok(key, 'the key sits on the island');
    p.x = key.x; p.y = 8 * 16; p.dir = 'up'; p.state = 'walk';
    const k0 = G.s.keys[10] || 0;
    HH.runFrames(1, { B: true }); HH.runFrames(60);
    eq(G.s.keys[10], k0 + 1, 'fetched');
    // the guardian's prize, then the way out
    { const [x, y] = D.tableRoom(10, 3, 2); G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(10, x, y)); }
    const boss = G.ents.find(e => e.isEnemy && e.def.boss);
    ok(boss && boss.type === 'tyrant', 'the guardian');
    G.onBossDead(boss); HH.runFrames(45);
    const purse = G.ents.find(e => e.vaultItem === 'purse');
    ok(purse, 'a purse, not a heartstone');
    const sh = G.s.shells, hp = G.s.maxHp;
    G.collect(purse);
    eq(G.s.shells, Math.min(999, sh + 200), '200 shells'); eq(G.s.maxHp, hp, 'no heart');
    HH.runFrames(260);
    eq(G.area, 'ow', 'back outside');
  });

  test('Field Notes: an ERRANDS tab follows each chain', () => {
    const { HH, G } = game(), L = HH.lore, E = HH.errands;
    HH.items.give('lens');
    eq(L.TABS().join(''), 'eiq', 'three tabs');
    ok(!E.met('lantern'), 'not met');
    take(HH, visit(HH, 'erLamp').wares[0]);
    ok(E.met('lantern'), 'met');
    let lines = E.pageLines('lantern').map(l => l.text || '').join(' ');
    ok(/LAMP-MAKER/.test(lines) && /OIL PRESS/.test(lines), 'next: the oil press: ' + lines);
    take(HH, visit(HH, 'erOil').wares[0]); take(HH, visit(HH, 'erLamp').wares[0]);
    lines = E.pageLines('lantern').map(l => l.text || '').join(' ');
    ok(/REWARD/.test(lines) && /STORM LANTERN/.test(lines), 'done: ' + lines);
    for (const l of E.pageLines('glove').concat(E.pageLines('lantern'))) if (l) ok(l.text.length <= L.WRAP + 4, 'fits: ' + l.text);
    // each tab lists its pages (drawing is checked in the browser suite)
    const B = HH.states.book;
    for (const t of L.TABS()) { B.tab = t; B.enter(); eq(B.tab, t, 'tab kept'); ok(B.list().length > 0, t + ' pages'); }
    eq(B.listOf('q').length, 5, 'five errand pages');
  });
}

// the item key a reward id fills in
function IT(HH, id) { return HH.items.split(id)[0]; }

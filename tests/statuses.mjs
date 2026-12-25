// Statuses on the hero (E2): poisoned, on fire, frozen and stunned, with their ticks, counters,
// what makes each worse, and their causes; combining without stacking, fire against frost; charms;
// statuses that kill; the four bottles (water, antidotes, where each quest hides them, the solver's
// side locations); antidotes in town shops; the pause menu's bottle row; saves.
import { loadHH, test, eq, ok } from './lib.mjs';

function game(q) {
  const HH = loadHH();
  if (q === 'q2') HH.quickStart({ quest: 2 }); else HH.quickStart();
  const G = HH.game; G.msg = null;
  open(HH);
  return { HH, G, HS: HH.herostatus, p: G.player, s: G.s };
}
// an empty open screen, the hero in the middle facing up
function open(HH, sx, sy) {
  const G = HH.game;
  G.cave = null; G.area = 'ow'; G.sx = sx ?? 7; G.sy = sy ?? 7; G.msg = null;
  G.enterRoom(G.makeRoom(G.sx, G.sy));
  G.ents = G.ents.filter(e => !e.isEnemy);
  const p = G.player; p.x = 120; p.y = 96; p.state = 'walk'; p.inv = 0; p.dir = 'up'; p.kb = null; p.sts = {}; p.swimming = false;
}
const quiet = (HH) => { for (const el of ['poison', 'fire', 'frost', 'shock']) HH.game.s.flags['st:' + el] = 1; };
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
const kinds = (HS) => HS.list().map(st => st.el).join(',');

export function run() {
  test('statuses: poison takes a quarter heart every 1.5 s for 8 s, then wears off', () => {
    const { HH, HS, s } = game(); quiet(HH);
    s.hp = s.maxHp = 3 * 16;
    ok(HS.inflict('poison'), 'poisoned');
    HH.runFrames(89); eq(s.hp, 48, 'nothing before the first tick');
    HH.runFrames(1); eq(s.hp, 44, 'a quarter heart');
    HH.runFrames(480 - 90 - 1); ok(HS.has('poison'), 'still poisoned just before 8 s');
    HH.runFrames(1); ok(!HS.has('poison'), 'worn off at 8 s');
    eq(s.hp, 48 - 4 * 5, 'five ticks in 8 s');
  });
  test('statuses: poisoned, hearts heal half as much; swimming washes out half and stains the water', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    s.hp = 16; s.maxHp = 48;
    HS.inflict('poison'); G.heal(16); eq(s.hp, 24, 'half a heart from a heart');
    HS.cure('poison', true); G.heal(16); eq(s.hp, 40, 'a whole one again');
    HS.inflict('poison'); p.swimming = true; HH.runFrames(1);
    ok(HS.sts().poison.t <= 241, 'halved: ' + HS.sts().poison.t);
    ok(G.ents.some(e => e instanceof HS.Stain), 'green rings on the water');
    const t = HS.sts().poison.t; HH.runFrames(10); eq(HS.sts().poison.t, t - 10, 'only once a poisoning');
  });
  test('statuses: fire lasts 4 s whatever you do, but moving and dashing fan it', () => {
    const { HH, HS, p, s } = game(); quiet(HH);
    s.hp = s.maxHp = 6 * 16;
    HS.inflict('fire'); HH.runFrames(240);
    ok(!HS.has('fire'), 'out after 4 s'); eq(96 - s.hp, 8, 'standing still: a quarter heart every 1.5 s');
    open(HH); s.hp = 96; HS.inflict('fire');
    for (let i = 0; i < 240; i++) { HH.runFrames(1, { left: i % 120 < 60, right: i % 120 >= 60 }); }
    ok(!HS.has('fire'), 'still 4 s'); ok(96 - s.hp >= 12, 'walking: about every second: ' + (96 - s.hp));
    open(HH); s.hp = 96; HS.inflict('fire'); p.state = 'dash'; HS.step(p); for (let i = 0; i < 89; i++) HS.step(p);
    eq(96 - s.hp, 4 * 3 - 4 * 0, 'dashing: three times as fast: ' + (96 - s.hp));
    open(HH); HS.inflict('fire'); p.swimming = true; HH.runFrames(1); ok(!HS.has('fire'), 'water puts it out');
  });
  test('statuses: frozen holds the hero; turning and buttons chip the ice; a hit shatters it for more', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    s.hp = s.maxHp = 3 * 16; HH.items.give('sword1');
    HS.inflict('frost');
    const x = p.x; HH.runFrames(20, { left: true }); eq(p.x, x, 'cannot move');
    HH.runFrames(1, { A: true }); ok(p.state !== 'attack', 'cannot swing');
    const t = HS.sts().frost.t;
    HH.runFrames(1, { right: true }); HH.runFrames(1, { up: true }); HH.runFrames(1, { B: true });
    ok(HS.sts().frost.t <= t - 3 * HS.CHIP, 'turning and B chip the ice: ' + t + ' -> ' + HS.sts().frost.t);
    for (let i = 0; i < 40 && HS.has('frost'); i++) { HH.runFrames(1, { A: true }); HH.runFrames(1); }
    ok(!HS.has('frost'), 'shaken free');
    HS.inflict('frost'); G.hurtPlayer(8, 0, 0);
    ok(!HS.has('frost'), 'a hit breaks the ice'); eq(s.hp, 48 - 8 - 4, 'with a quarter heart more');
    HS.inflict('frost'); HS.sts().frost.t = 50; HS.inflict('frost'); eq(HS.sts().frost.t, 180, 'more frost: back to full, not stacked');
  });
  test('statuses: stunned, no moving or acting for 2 s, nothing ends it early', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    HH.items.give('sword1'); HH.items.give('bombs4'); s.bSel = 'bombs';
    s.hp = s.maxHp = 48;
    HS.inflict('shock');
    const x = p.x; HH.runFrames(10, { left: true }); eq(p.x, x, 'cannot move');
    HH.runFrames(1, { A: true }); ok(p.state !== 'attack', 'no sword');
    const pods = s.bombs; HH.runFrames(1, { B: true }); HH.runFrames(2); eq(s.bombs, pods, 'no items');
    HH.runFrames(2); eq(s.hp, 44, 'the shock takes a quarter heart in the first half second');
    const t = HS.sts().shock.t; HH.runFrames(1, { A: true, B: true, C: true }); eq(HS.sts().shock.t, t - 1, 'presses do not shorten it');
    HH.runFrames(120); ok(!HS.has('shock'), 'gone after 2 s');
    HH.runFrames(10, { left: true }); ok(p.x < x, 'moving again');
  });
  test('statuses: stunned, blows land with no knockback and only a short gap', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    s.hp = s.maxHp = 10 * 16;
    G.hurtPlayer(8, 120, 60, { el: 'shock' });
    ok(HS.has('shock'), 'stunned by a shock arrow'); eq(p.kb, null, 'no knockback'); ok(p.inv <= HS.STUN_GAP, 'little mercy: ' + p.inv);
    HH.runFrames(HS.STUN_GAP + 1); const hp = s.hp;
    G.hurtPlayer(8, 120, 60); eq(s.hp, hp - 8, 'the next blow lands'); eq(p.kb, null, 'still no knockback');
    open(HH); s.hp = 160; p.swimming = true; G.hurtPlayer(8, 120, 60, { el: 'shock' }); eq(s.hp, 160 - 16, 'in water a shock does double');
  });
  test('statuses: they combine but never stack; fire and frost halve each other', () => {
    const { HH, HS, s } = game(); quiet(HH);
    HS.inflict('poison'); HS.inflict('fire'); HS.inflict('shock');
    eq(kinds(HS), 'poison,fire,shock', 'three at once');
    HS.sts().poison.t = 100; HS.inflict('poison'); eq(HS.sts().poison.t, 480, 'poison again: back to 8 s');
    eq(kinds(HS), 'poison,fire,shock', 'still one of each');
    HS.sts().fire.t = 200; HS.inflict('frost'); eq(HS.sts().fire.t, 100, 'frost on fire halves what is left'); ok(!HS.has('frost'), 'and does not freeze');
    HS.cure('fire', true); HS.inflict('frost'); HS.sts().frost.t = 160; HS.inflict('fire'); eq(HS.sts().frost.t, 80, 'fire on ice halves it'); ok(!HS.has('fire'), 'and does not catch');
  });
  test('statuses: a charm halves its element\'s damage and time; the Sun Charm halves every time', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    const WD = HH.wardens;
    s.items.marshcharm = 1; WD.wear('marshcharm');
    HS.inflict('poison'); eq(HS.sts().poison.t, 240, 'poison lasts half as long');
    s.hp = 48; HH.runFrames(90); eq(s.hp, 46, 'and each tick takes half');
    HS.inflict('fire'); eq(HS.sts().fire.t, 240, 'fire as usual');
    s.items.suncharm = 1; WD.wear('suncharm'); HS.clear();
    HS.inflict('frost'); eq(HS.sts().frost.t, 90, 'the Sun Charm: ice for half as long');
    HS.clear(); p.inv = 0; s.hp = 48;
    s.items.cindercharm = 1; WD.wear('cindercharm');
    G.hurtPlayer(16, 0, 0, { pal: 'fire' }); eq(s.hp, 40, 'the Cinder Charm halves a fireball');
  });
  test('statuses: they can kill', () => {
    const { HH, G, HS, s } = game(); quiet(HH);
    s.hp = 4; HS.inflict('poison'); HH.runFrames(91);
    ok(G.dying, 'the last quarter heart goes to poison'); ok(!HS.any(), 'cleared on death');
  });
  test('statuses: causes: elemental arrows always, fire foes, bites by chance, a warden\'s blows', () => {
    const { HH, G, HS } = game(); quiet(HH);
    eq(HS.causeOf({ el: 'frost' }).join(), 'frost,1', 'a frost arrow always freezes');
    eq(HS.causeOf({ type: 'cinder' })[0], 'fire', 'a Cinderling burns');
    eq(HS.causeOf({ type: 'snake' })[0], 'poison', 'a Coilsnake bites');
    eq(HS.causeOf({ pal: 'fire' })[0], 'fire', 'fireballs');
    eq(HS.causeOf({ type: 'crab' }), null, 'a Spitcrab carries nothing');
    G.hurtPlayer(8, 120, 60, { el: 'frost' }); ok(HS.has('frost'), 'frozen by the arrow');
    open(HH); const w = new HH.Enemy('reedmaw', 0, 48, 48); w.spawnT = 0; G.spawn(w);
    eq(HS.causeOf(null)[0], 'poison', 'Reedmaw\'s blows poison');
  });
  test('statuses: the first of each kind says what to do; icons by the hearts and pieces on the hero', () => {
    const { HH, G, HS } = game();
    HS.inflict('frost'); HH.runFrames(4);
    ok(/SHAKE THE ICE/.test(said(G)), said(G));
    G.msg = null; HS.inflict('poison');
    eq(G.ents.filter(e => e instanceof HS.HeroFx && !e.dead).length, 1, 'one effect draws them all');
    ok(/^poison\d+,frost\d+\//.test(G.hudExtra()), 'the HUD follows both: ' + G.hudExtra());
  });

  test('bottles: a bottle is a B item in the grid\'s fourth row; it scoops water facing a pool', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    const IT = HH.items;
    eq(IT.BSLOTS.length, 16, 'four rows'); eq(IT.BSLOTS.slice(12).join(), 'bt1,bt2,bt3,bt4', 'the fourth row');
    ok(!IT.owned('bt1'), 'none yet');
    IT.give('bottle'); ok(IT.owned('bt1') && !IT.owned('bt2'), 'one bottle'); eq(IT.name('bt1'), 'EMPTY BOTTLE', 'empty');
    s.bSel = 'bt1';
    HH.runFrames(1, { B: true }); HH.runFrames(2); eq(s.bottles[0], 'empty', 'nothing to scoop on dry land');
    // lava (screen 20,0, tile 6,6, in the volcano) is no water
    open(HH, 20, 0); ok(HS.lava(G.room), 'the volcano draws its water as lava');
    p.x = 6 * 16; p.y = 7 * 16; p.dir = 'up'; eq(HS.use(0), null, 'no scooping lava');
    // face the oasis on screen 26,0 (tile 6,7), standing on the sand below it
    open(HH, 26, 0);
    ok(HS.wet(G.room, G.room.get(6, 7)), 'water at 6,7');
    p.x = 6 * 16; p.y = 8 * 16; p.dir = 'up';
    G.msg = null; HH.runFrames(1, { B: true }); HH.runFrames(40);
    eq(s.bottles[0], 'water', 'scooped'); eq(IT.name('bt1'), 'BOTTLE OF WATER', 'named');
  });
  test('bottles: water puts out a burn and washes out poison; an antidote cures poison only', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    const IT = HH.items;
    HH.options.autoCure = false;
    IT.give('bottle'); IT.give('bottle'); s.bottles = ['water', 'anti']; s.bSel = 'bt2';
    HS.inflict('fire'); G.msg = null; HH.runFrames(1, { B: true }); HH.runFrames(2);
    ok(HS.has('fire'), 'an antidote does not put out fire'); eq(s.bottles[1], 'anti', 'kept'); ok(/SAVE THE ANTIDOTE/.test(said(G)), said(G));
    s.bSel = 'bt1'; HH.runFrames(1, { B: true }); HH.runFrames(2);
    ok(!HS.has('fire'), 'water puts out the burn'); eq(s.bottles[0], 'empty', 'the water is gone');
    s.bottles[0] = 'water'; HS.inflict('frost'); HH.runFrames(1, { B: true }); HH.runFrames(1);
    ok(HS.has('frost'), 'water does not thaw ice'); eq(s.bottles[0], 'water', 'B only chips it'); HS.clear();
    HS.inflict('poison'); HS.sts().poison.t = 400; HH.runFrames(1, { B: true }); HH.runFrames(2);
    ok(HS.sts().poison.t <= 200, 'water washes out half the poison'); eq(s.bottles[0], 'empty', 'used');
    HH.runFrames(40); ok(HS.has('poison'), 'not drunk by itself with the option off');
    s.bSel = 'bt2'; HH.runFrames(1, { B: true }); HH.runFrames(2); ok(!HS.has('poison'), 'drunk'); eq(s.bottles[1], 'empty', 'antidote used');
    HH.options.autoCure = true; s.bottles[1] = 'anti';
    HS.inflict('poison'); HH.runFrames(31); ok(!HS.has('poison'), 'drunk by itself when poisoned'); eq(s.bottles[1], 'empty', 'used');
  });
  test('bottles: the pause menu drinks a bottle that helps now, and otherwise puts it on B', () => {
    const { HH, G, HS, p, s } = game(); quiet(HH);
    HH.options.autoCure = false;
    HH.items.give('bottle'); s.bottles = ['anti']; s.bSel = null;
    HS.inflict('poison');
    HH.setState('menu'); HH.runFrames(6);
    const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bt1');
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    eq(HH.stateName, 'play', 'back to play'); ok(!HS.has('poison'), 'cured'); eq(s.bottles[0], 'empty', 'drunk');
    HH.setState('menu'); HH.runFrames(6); m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bt1');
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    eq(s.bSel, 'bt1', 'equipped'); eq(s.bottles[0], 'empty', 'still empty');
    HH.options.autoCure = true;
  });
  test('bottles: town shops sell antidotes into an empty bottle once the hero has one', () => {
    const { HH, G, s } = game(); quiet(HH);
    const TW = HH.towns;
    ok(!TW.stock('cragwell').some(([id]) => id === 'anti'), 'no antidotes without a bottle');
    eq(TW.stock('saltmere').filter(([id]) => id === 'bottle').map(r => r[1]).join(), '60', 'Saltmere\'s stall sells a bottle');
    HH.items.give('bottle'); s.bottles = ['water'];
    const row = TW.stock('cragwell').find(([id]) => id === 'anti'); ok(row && row[1] === 30, 'an antidote for 30');
    const pk = { item: 'anti', shop: { price: 30 } }; s.shells = 100;
    G.buy(pk); eq(s.shells, 100, 'refused with no empty bottle'); ok(/EMPTY BOTTLE/.test(said(G)), said(G));
    s.bottles = ['water', 'empty']; G.msg = null;
    const shop = 'town:saltmere:19,12:0';
    G.openCave(G.caveDef(shop), { sx: 19, sy: 12, x: 160, y: 64 });
    const wares = G.ents.filter(e => e.shop && !e.dead && !e.rest);
    const anti = wares.find(e => e.item === 'anti'), bottle = wares.find(e => e.item === 'bottle');
    ok(anti && bottle, 'both on the counter: ' + wares.map(e => e.item).join());
    G.buy(anti); eq(s.bottles.join(), 'water,anti', 'filled the empty bottle'); eq(s.shells, 70, 'paid 30');
    G.buy(bottle); eq(s.bottles.length, 3, 'a third bottle'); eq(s.flags['bt:shop'], 1, 'bought once');
    ok(!TW.stock('saltmere').some(([id]) => id === 'bottle'), 'not sold again');
  });
  test('bottles: an errand\'s end and a warden\'s bounty each give one', () => {
    const { HH, G, s } = game(); quiet(HH);
    HH.items.give('sword1');
    const C = G.Q.errands.lantern;
    for (const st of C.steps) {
      G.cave = null; G.area = 'ow';
      G.openCave(G.Q.caves[st.cave], { sx: 7, sy: 7, x: 120, y: 96 });
      const w = G.ents.find(e => e.shop && !e.dead);
      if (st.give) { G.buy(w); G.msg = null; }
    }
    eq((s.bottles || []).length, 1, 'the lamp-maker adds a bottle'); eq(s.flags['bt:errand'], 1, 'once');
    s.flags['wd:reedmaw'] = 1; G.boardW = 0;
    const t = HH.towns.boardText();
    ok(/BOUNTY PAID/.test(t) && /A BOTTLE TOO/.test(t), t);
    eq(s.bottles.length, 2, 'and the bounty another');
  });
  test('bottles: four in each quest, all side locations the solver reaches; never needed for the ending', () => {
    const HH = loadHH(), L = HH.logic, QS = HH.quests;
    for (const [name, Q] of [['q1', QS.q1()], ['q2', QS.q2()]]) {
      const g = L.build(Q);
      const locs = g.locs.filter(l => l.gives.includes('bottle'));
      eq(locs.length, 4, name + ': four bottle places: ' + locs.map(l => l.id).join(' '));
      ok(locs.some(l => l.id === 'bottle:shop' && l.kind === 'stall') && locs.some(l => l.kind === 'errand') && locs.some(l => l.kind === 'warden') && locs.some(l => l.kind === 'vault'), name + ': a stall, an errand, a warden and a vault');
      ok(L.isSide('bottle'), 'a side item');
      const c = L.check(Q); ok(c.ok, name + ': ' + JSON.stringify(c));
    }
    const q1 = L.bottles(QS.q1()), q2 = L.bottles(QS.q2());
    ok(q1.shop !== q2.shop && q1.errand !== q2.errand && q1.warden !== q2.warden && q1.vault[0] !== q2.vault[0], 'Quest 2 moves them all');
  });
  test('bottles: Custom Quest keeps four, its vault bottle shuffled with the other items', () => {
    const HH = loadHH(), C = HH.custom, L = HH.logic;
    const spots = new Set();
    for (const seed of ['BOTTLE1', 'BOTTLE2', 'BOTTLE3', 'BOTTLE4']) {
      const g = C.generate(C.encode(C.defaults(), seed));
      ok(g.ok !== false && g.Q, seed + ' generated');
      const n = L.build(g.Q).locs.reduce((a, l) => a + l.gives.filter(x => x === 'bottle').length, 0);
      eq(n, 4, seed + ': four bottles');
      const sl = (g.Q.slots || []).find(x => x.item === 'bottle'); if (sl) spots.add(sl.id);
    }
    ok(spots.size >= 2, 'the vault bottle moves between seeds: ' + [...spots].join(' '));
  });
  test('statuses: the meadow is clean: no foe\'s blow brings a status there, or in its caves and ruins, in every quest', () => {
    const burns = (HH) => { const G = HH.game, p = G.player; HH.herostatus.clear && HH.herostatus.clear(); p.sts = {}; G.s.hp = G.s.maxHp = 10 * 16; for (let i = 0; i < 30; i++) { p.inv = 0; G.hurtPlayer(4, p.x, p.y + 20, { type: 'cinder' }); } return kinds(HH.herostatus); };
    for (const q of ['q1', 'q2', 'cq']) {
      const { HH, G, HS, s } = game(q === 'q2' ? 'q2' : undefined);
      if (q === 'cq') { const C = HH.custom; G.Q = C.questFor(C.encode(C.defaults(), 'MEADOW')); }
      quiet(HH);
      const st = G.Q.start, M = G.Q.macro;
      eq(M.biome[st.sy][st.sx], 'meadow', q + ': the quest starts in the meadow');
      open(HH, st.sx, st.sy); ok(HS.clean(), q + ': the start screen is clean');
      eq(burns(HH), '', q + ': a Cinderling\'s touch burns nothing there');
      ok(s.hp < s.maxHp, 'the blows still hurt');
      G.area = 'cave'; G.cave = { def: {}, ret: { sx: st.sx, sy: st.sy, x: 120, y: 96 } };
      ok(HS.clean(), q + ': a cave entered from the meadow is clean');
      G.cave = null; G.area = 'dungeon'; G.vault = { def: { ruin: 1 }, ret: { sx: st.sx, sy: st.sy } };
      ok(HS.clean(), q + ': a ruin entered from the meadow is clean');
      G.vault = { def: {}, ret: { sx: st.sx, sy: st.sy } };
      ok(!HS.clean(), q + ': a vault is never clean');
      G.vault = null;
      open(HH, 7, 7); eq(M.biome[7][7] === 'meadow', false, 'the forest screen');
      ok(!HS.clean(), q + ': outside the meadow');
      eq(burns(HH), 'fire', q + ': there it burns');
      G.area = 'cave'; G.cave = { def: {}, ret: { sx: 7, sy: 7, x: 120, y: 96 } };
      ok(!HS.clean(), q + ': a forest cave is not clean');
      G.cave = null; G.area = 'ow';
    }
  });

  test('statuses: while a status is on the hero, beaten foes drop hearts half the time', () => {
    const { HH, G, HS } = game(); quiet(HH);
    const count = () => { let n = 0; for (let i = 0; i < 400; i++) { G.ents = G.ents.filter(e => e.kind !== 'heart'); G.onEnemyKilled(new HH.Enemy('crab', 0, 100, 80)); if (G.ents.some(e => e.kind === 'heart')) n++; } return n; };
    const plain = count();
    HS.inflict('poison'); const pois = count();
    ok(plain > 20 && plain < 100, 'about one kill in seven drops a heart: ' + plain);
    ok(pois > 200 && pois < 300, 'poisoned: more than half: ' + pois);
  });

  test('bottles: kept in saves and save codes', () => {
    const { HH, G, s } = game();
    HH.items.give('bottle'); HH.items.give('bottle'); s.bottles = ['water', 'anti'];
    const SV = HH.saves, code = SV.encode(SV.snapshot()), back = SV.decode(code);
    eq((back.save || back).bottles.join(), 'water,anti', 'through a save code');
  });
}

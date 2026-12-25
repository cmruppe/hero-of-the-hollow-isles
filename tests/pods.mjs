// Filled blast pods (E3a): stock and buying, placing one, what each element's blast does and leaves
// behind (burning ground, gas), the combos (fire sets gas ablaze, shock shatters ice, frost puts out
// burning ground), choosing pods (pause menu and the hold-B swap), the HUD, a shop's second row, saves.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, s = G.s; G.msg = null;
  s.items.bombs = 1; s.bombs = 8; s.bSel = 'bombs'; s.shells = 500;
  for (const el of ['poison', 'fire', 'frost', 'shock']) s.flags['st:' + el] = 1;
  return { HH, G, s, PD: HH.pods, EL: HH.elements, HS: HH.herostatus };
}
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
// an open screen; the hero low in the middle facing up, foes cleared
function open(HH) {
  const G = HH.game;
  G.cave = null; G.area = 'ow'; G.sx = 7; G.sy = 7; G.msg = null;
  G.enterRoom(G.makeRoom(7, 7));
  G.ents = G.ents.filter(e => !e.isEnemy);
  const p = G.player; p.x = 120; p.y = 120; p.state = 'walk'; p.inv = 0; p.dir = 'up'; p.kb = null; p.sts = {};
  return p;
}
function foe(HH, type, x, y) {
  const e = new HH.Enemy(type, 0, x, y); e.spawnT = 0; e.hp = 40; e.update = function () { this.t++; }; HH.game.spawn(e); return e;
}
const blast = (HH, el, x, y) => HH.game.spawn(new HH.pods.ElBlast(x, y, el));

export function run() {
  test('pods: the towns that sell an element\'s arrows sell its pods, four for 60, with the satchel', () => {
    const { HH, G, s, PD } = game();
    const TW = HH.towns, ids = (t) => TW.stock(t).map(r => r[0]);
    ok(ids('cragwell').includes('fire_pods') && ids('cragwell').includes('shock_pods'), 'Cragwell: fire and shock: ' + ids('cragwell'));
    ok(ids('saltmere').includes('frost_pods'), 'Saltmere: frost'); ok(ids('palmrest').includes('poison_pods'), 'Palmrest: poison');
    eq(TW.stock('cragwell').find(r => r[0] === 'fire_pods')[1], 60, 'price');
    s.items.bombs = 0; ok(!ids('cragwell').includes('fire_pods'), 'none without the satchel');
    s.items.bombs = 1;
    eq(HH.items.give('fire_pods'), '4 FIRE PODS', 'named'); eq(PD.count('fire'), 4, 'four');
    const pk = { item: 'fire_pods', shop: { price: 60 } }; G.buy(pk);
    eq(s.shells, 500, 'a full satchel: nothing taken'); ok(/NO MORE FIRE PODS/.test(said(G)), said(G));
  });

  test('pods: B places the one in the satchel; it blasts with its element; the last one goes back to plain', () => {
    const { HH, G, s, PD, EL } = game();
    const p = open(HH);
    PD.add('frost', 2); PD.equip('frost');
    const e = foe(HH, 'tusk', 120, 90);
    HH.runFrames(1, { B: true }); HH.runFrames(2);
    eq(PD.count('frost'), 1, 'one used'); eq(s.bombs, 8, 'not a plain pod');
    ok(G.ents.some(x => x instanceof PD.Pod && !x.dead), 'placed');
    HH.runFrames(50);
    eq(e.elSt && e.elSt.el, 'frost', 'the foe is frozen'); ok(EL.knows('tusk', 'frost'), 'and its stance learned');
    p.state = 'walk'; HH.runFrames(1, { B: true }); HH.runFrames(2);
    eq(PD.count('frost'), 0, 'the last'); eq(PD.equipped(), null, 'back to plain'); ok(/OUT OF FROST PODS/.test(said(G)), said(G));
  });

  test('pods: fire leaves burning ground that sets foes and the hero alight, and burns bushes', () => {
    const { HH, G, PD, HS } = game();
    const p = open(HH);
    blast(HH, 'fire', 112, 40);
    const gr = G.ents.find(x => x instanceof PD.Ground);
    ok(gr, 'burning ground');
    const e = foe(HH, 'kobold', 112, 40); HH.runFrames(2);
    eq(e.elSt && e.elSt.el, 'fire', 'a foe walking in catches fire');
    p.x = 112; p.y = 40; HH.runFrames(2); ok(HS.has('fire'), 'so does the hero');
    HH.runFrames(PD.GROUND_T); ok(gr.dead, 'out after 3 s');
    // a burnable bush in the blast
    open(HH); G.room.set(3, 3, 'H'); blast(HH, 'fire', 3 * 16, 3 * 16);
    ok(G.room.get(3, 3) !== 'H', 'the bush burned');
  });

  test('pods: poison leaves a gas cloud; it poisons foes (not the immune) and the hero', () => {
    const { HH, G, PD, HS } = game();
    const p = open(HH);
    blast(HH, 'poison', 112, 40);
    const gas = G.ents.find(x => x instanceof PD.Gas); ok(gas, 'a cloud');
    const a = foe(HH, 'kobold', 200, 40), b = foe(HH, 'bone', 200, 40);
    HH.runFrames(2); ok(!a.elSt, 'out of the cloud: nothing');
    a.x = b.x = 112; HH.runFrames(2);
    eq(a.elSt && a.elSt.el, 'poison', 'walked in: poisoned'); ok(!(b.elSt && b.elSt.el === 'poison'), 'a bone foe is immune');
    p.x = 110; p.y = 44; HH.runFrames(2); ok(HS.has('poison'), 'the hero too');
    HH.runFrames(PD.GAS_T); ok(gas.dead, 'gone after 4 s');
  });

  test('pods: combos: fire sets gas ablaze, shock shatters ice for double, frost puts out burning ground', () => {
    const { HH, G, PD, EL } = game();
    open(HH);
    blast(HH, 'poison', 60, 40); HH.runFrames(4);
    const gas = G.ents.find(x => x instanceof PD.Gas);
    blast(HH, 'fire', 90, 40); HH.runFrames(1);
    ok(gas.dead, 'the cloud went up'); ok(G.ents.some(x => x instanceof PD.ElBlast && x.big), 'in a bigger fire blast');
    // a fire arrow through a cloud
    open(HH); blast(HH, 'poison', 60, 40); HH.runFrames(4);
    const g2 = G.ents.find(x => x instanceof PD.Gas && !x.dead);
    G.spawn(new HH.Projectile(56, 36, 0, 0, { owner: 'player', hits: true, dmg: 2, spr: 'arrow', kind: 'arrow', itemKind: 'arrow', el: 'fire' }));
    HH.runFrames(1); ok(g2.dead, 'a fire arrow sets it ablaze');
    // shock on a frozen foe
    open(HH);
    const e = foe(HH, 'kobold', 120, 40); EL.inflict(e, 'frost', 'N'); e.inv = 0;
    const src = { owner: 'player', el: 'shock' };
    e.hit(2, 0, 0, 'arrow', src);
    eq(40 - e.hp, 4, 'double damage'); eq(e.elSt, null, 'shattered, not stunned');
    // frost on burning ground
    open(HH); blast(HH, 'fire', 100, 40); const gr = G.ents.find(x => x instanceof PD.Ground);
    blast(HH, 'frost', 104, 44); ok(gr.dead, 'frost puts it out');
  });

  test('pods: the pause menu and the hold-B swap choose pods', () => {
    const { HH, G, s, PD, EL } = game();
    open(HH);
    const press = (k) => { HH.runFrames(1, { [k]: true }); HH.runFrames(2); };
    PD.add('shock', 4);
    ok(EL.rack('bombs'), 'the satchel has a rack once it holds a filled pod');
    HH.setState('menu'); HH.runFrames(6);
    const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bombs');
    press('A'); eq(m.zone, 'quiver', 'A on the pods opens their row'); eq(m.rackId, 'bombs', 'the satchel\'s');
    press('right'); press('right'); press('right'); eq(EL.TYPES[m.q], 'shock', 'shock chosen');
    press('A'); eq(HH.stateName, 'play', 'resumed'); eq(PD.equipped(), 'shock', 'in the satchel'); eq(s.bSel, 'bombs', 'on B');
    // the swap: hold B, left back to plain, let go
    s.items.bow = 1; s.arrows = 10; G.player.state = 'walk';
    const sw = HH.states.bswap, step = (k) => { HH.runFrames(1, { B: true, [k]: true }); HH.runFrames(1, { B: true }); };
    HH.runFrames(EL.HOLD + 1, { B: true }); eq(HH.stateName, 'bswap', 'the swap opens');
    eq(EL.TYPES[sw.q], 'shock', 'starts on the pod in the satchel');
    step('left'); step('left'); step('left'); eq(EL.TYPES[sw.q], null, 'plain');
    HH.runFrames(1); eq(HH.stateName, 'play', 'let go'); eq(PD.equipped(), null, 'plain pods');
    eq(EL.equipped(), null, 'the bow untouched');
  });

  test('pods: the HUD shows the pod in the satchel and its count', () => {
    const { HH, G, PD } = game();
    open(HH);
    PD.add('poison', 3); PD.equip('poison');
    const calls = [], G2 = HH.gfx, d0 = G2.draw, t0 = G2.text;
    G2.draw = function (ctx, name, x, y, pal) { calls.push(name + ':' + pal); };
    G2.text = function (ctx, t) { calls.push('t:' + t); };
    const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
    try { HH.items.drawIcon(ctx, 'bombs', 0, 0); G.drawAmmo(ctx, 134); } finally { G2.draw = d0; G2.text = t0; }
    ok(calls.includes('bomb:el_poison'), 'the B slot shows a poison pod');
    ok(calls.includes('elg_poison:el_poison') && calls.includes('t:3'), 'and its count: ' + calls.filter(c => /elg|t:\d$/.test(c)));
    ok(/poison/.test(G.hudExtra()), 'the HD HUD key follows it');
  });

  test('pods: a shop with more than six wares puts the rest in a lower row', () => {
    const { HH, G, s } = game();
    s.items.bow = 1; s.items.letter = 1; s.potion = 0; HH.items.give('bottle'); s.flags['bt:shop'] = 1;
    const st = HH.towns.stock('cragwell'); eq(st.length, 8, 'eight wares: ' + st.map(r => r[0]));
    const sm = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell');
    G.cave = null; G.openCave(G.caveDef(sm.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(2);
    const wares = G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack');
    eq(wares.filter(e => e.y === 88).length, 6, 'six in the top row');
    eq(wares.filter(e => e.y === 120).map(e => e.item).join(), 'fire_pods,shock_pods', 'the pods below');
    const xs = wares.map(e => e.x + ',' + e.y); eq(new Set(xs).size, xs.length, 'no two in one place');
  });

  test('pods: what the satchel holds survives a save code', () => {
    const { HH, PD } = game();
    PD.add('fire', 3); PD.equip('fire');
    const s = HH.saves.decode(HH.saves.encode(HH.saves.snapshot())).save;
    eq(s.pods.fire, 3, 'pods'); eq(s.podEl, 'fire', 'in the satchel');
    const { HH: H2 } = game(); delete H2.game.s.pods; delete H2.game.s.podEl;
    eq(H2.pods.count('fire'), 0, 'an old save: none'); eq(H2.pods.equipped(), null, 'plain');
  });
}

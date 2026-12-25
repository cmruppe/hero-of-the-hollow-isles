// Elements on foes (E1): quivers and town stock, shooting, each foe's weaknesses, statuses on
// foes, learning them (hits and the Lore Lens), choosing arrows (pause menu and the hold-B ring),
// elemental Thornbows in Quest 2 and Custom Quest, and saves.
import { loadHH, test, eq, ok } from './lib.mjs';

function game(q) {
  const HH = loadHH();
  if (q === 'q2') HH.quickStart({ quest: 2 }); else HH.quickStart();
  const G = HH.game; G.msg = null;
  G.s.items.bow = 1; G.s.arrows = 10; G.s.bSel = 'bow';
  return { HH, G, EL: HH.elements };
}
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
// an open screen with one foe lined up above the hero
function range(HH, type, opts) {
  const G = HH.game;
  G.cave = null; G.area = 'ow'; G.sx = 7; G.sy = 7; G.msg = null;
  G.player.x = 120; G.player.y = 120; G.player.state = 'walk'; G.player.inv = 0; G.player.dir = 'up';
  G.enterRoom(G.makeRoom(7, 7));
  G.ents.forEach(e => { if (e.isEnemy) e.dead = true; }); HH.runFrames(1);
  const e = new HH.Enemy(type, 0, 120, 56, opts); e.spawnT = 0; G.spawn(e);
  return e;
}
const hold = (e) => { e.x = 120; e.y = 56; };
function shoot(HH, e) { HH.runFrames(1, { B: true }); for (let i = 0; i < 30; i++) { HH.runFrames(1); hold(e); } }

export function run() {
  const H0 = loadHH(), EL0 = H0.elements;

  test('elements: every foe has a stance on every element; each warden is immune to its charm\'s', () => {
    const miss = Object.keys(H0.ENEMIES).filter(t => !H0.ENEMIES[t].trap && !EL0.AFF[t]);
    eq(miss.join(','), '', 'foes with no entry');
    for (const [t, a] of Object.entries(EL0.AFF)) for (const [el, v] of Object.entries(a)) ok(EL0.LIST.includes(el) && 'WRI'.includes(v), t + ' ' + el + ':' + v);
    for (const [charm, el] of Object.entries(H0.wardens.CHARM_EL)) {
      const id = Object.keys(H0.quests.WARDENS).find(w => H0.quests.WARDENS[w].charm === charm);
      eq(EL0.affOf(id, el), 'I', id + ' immune to ' + el);
    }
    eq(EL0.affOf('slider', 'fire'), 'I', 'traps shrug it off');
    eq(EL0.summary('bone'), 'WEAK TO FIRE. IMMUNE TO POISON.', 'summary');
  });

  test('elements: Quest 1 towns sell frost (Saltmere), fire and shock (Cragwell), poison (Palmrest), once you hold the bow', () => {
    const { HH, G, EL } = game();
    const els = (t) => HH.towns.stock(t).map(([id]) => EL.goodEl(id)).filter(Boolean).join(',');
    eq(els('saltmere'), 'frost', 'Saltmere'); eq(els('cragwell'), 'fire,shock', 'Cragwell'); eq(els('palmrest'), 'poison', 'Palmrest');
    ok(HH.towns.stock('cragwell').filter(([id]) => EL.goodEl(id)).every(([, p]) => p === 50), '50 shells for ten');
    G.s.items.bow = 0; eq(els('cragwell'), '', 'no bow, no elemental arrows');
    eq(JSON.stringify(EL.townEls(HH.quests.q2())), JSON.stringify(EL.townEls(HH.quests.q1())), 'Quest 2 the same');
  });

  test('elements: Custom Quest deals the four elements out to the towns by seed, the same each time', () => {
    const C = H0.custom, seen = new Set();
    for (let i = 0; i < 20; i++) {
      const code = C.encode(C.defaults(), 'ELEM' + String(i).padStart(2, '0')), Q = C.generate(code).Q, m = EL0.townEls(Q);
      eq([...m.saltmere, ...m.cragwell, ...m.palmrest].sort().join(','), 'fire,frost,poison,shock', code + ' all four, once each');
      eq(JSON.stringify(EL0.townEls(C.questFor(code))), JSON.stringify(m), code + ' stable');
      seen.add(m.saltmere[0]);
    }
    ok(seen.size >= 3, 'varies: ' + [...seen]);
  });

  test('elements: the Cragwell shop lays out five wares; ten arrows a buy, never past ten', () => {
    const { HH, G, EL } = game(), s = G.s;
    const shop = HH.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell');
    s.items.bombs = 1; s.letter = 1; s.items.letter = 1; s.shells = 500;
    G.openCave(G.caveDef(shop.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(2);
    const wares = G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack' && !/_pods$/.test(e.item)); // card packs: 96_cards_collect.js; elemental pods: pods.mjs
    eq(wares.length, 5, 'five wares: ' + wares.map(w => w.item));
    const xs = wares.map(w => w.x).sort((a, b) => a - b);
    ok(xs.every((x, i) => i === 0 || x - xs[i - 1] >= 30), 'spaced apart: ' + xs);
    const fire = wares.find(w => w.item === 'fire_arrows');
    G.msg = null; G.buy(fire); eq(EL.count('fire'), 10, 'ten fire arrows'); eq(s.shells, 450, 'for 50');
    HH.runFrames(70); ok(said(G).includes('HOLD'), 'told how to choose them: ' + said(G));
    G.openCave(G.caveDef(shop.id), { sx: 17, sy: 6, x: 40, y: 40 }); HH.runFrames(2);
    G.msg = null; G.buy(G.ents.find(e => e.item === 'fire_arrows' && !e.dead));
    eq(EL.count('fire'), 10, 'a full quiver'); eq(s.shells, 450, 'nothing taken'); ok(said(G).includes('NO MORE FIRE ARROWS'), said(G));
  });

  test('elements: a tap shoots the arrow on the bow; the last one goes back to plain', () => {
    const { HH, G, EL } = game();
    // with no elemental arrows the bow shoots at once, as before
    range(HH, 'tusk'); HH.runFrames(1, { B: true });
    ok(G.ents.some(e => e.itemKind === 'arrow' && !e.dead && !e.el), 'plain arrow on the press'); eq(G.s.arrows, 9, 'a plain arrow used');
    const e = range(HH, 'tusk'); e.hp = 20;
    EL.add('fire', 2); EL.equip('fire');
    HH.runFrames(1, { B: true }); ok(!G.ents.some(x => x.itemKind === 'arrow' && !x.dead), 'held: not yet');
    HH.runFrames(1); const a = G.ents.find(x => x.itemKind === 'arrow' && !x.dead);
    ok(a && a.el === 'fire' && a.pal === 'el_fire', 'a fire arrow on release'); eq(EL.count('fire'), 1, 'one used'); eq(G.s.arrows, 9, 'plain ones kept');
    for (let i = 0; i < 30; i++) { HH.runFrames(1); hold(e); }
    eq(e.hp, 16, 'weak: double damage'); eq(e.elSt && e.elSt.el, 'fire', 'burning'); ok(EL.knows('tusk', 'fire'), 'learned');
    G.player.state = 'walk'; HH.runFrames(20); shoot(HH, e);
    eq(EL.count('fire'), 0, 'none left'); eq(EL.equipped(), null, 'back to plain'); ok(said(G).includes('OUT OF FIRE ARROWS'), said(G));
  });

  test('elements: weak, normal, resists and immune', () => {
    const { HH, EL } = game();
    const hitWith = (type, el) => { const e = range(HH, type); e.hp = 40; e.inv = 0; const src = { owner: 'player', el }; e.hit(4, 0, -1, 'arrow', src); return e; };
    let e = hitWith('tusk', 'fire'); eq(40 - e.hp, 8, 'weak: double'); eq(e.elSt.t, 270, 'and longer');
    e = hitWith('tusk', 'frost'); eq(40 - e.hp, 4, 'normal'); eq(e.elSt.t, 180, 'normal time');
    e = hitWith('crab', 'frost'); eq(40 - e.hp, 2, 'resists: half'); eq(e.elSt.t, 90, 'short');
    e = hitWith('bone', 'poison'); eq(40 - e.hp, 2, 'immune: half'); eq(e.elSt, undefined, 'no status');
    e = hitWith('gorgle', 'frost'); eq(e.elSt.t, 135, 'a guardian shakes it off twice as fast');
  });

  test('elements: burning and poison hurt over time; frost holds a foe still; shock drops its guard', () => {
    const { HH, G, EL } = game();
    let e = range(HH, 'tusk'); e.hp = 20; EL.inflict(e, 'fire', 'N');
    for (let i = 0; i < 200; i++) { HH.runFrames(1); hold(e); }
    eq(20 - e.hp, 3, 'a point a second for 3 s'); eq(e.elSt, null, 'then out');
    ok(G.ents.every(x => !(x instanceof HH.elements.StatusFx) || x.dead), 'the flames go too');
    e = range(HH, 'tusk'); e.hp = 20; EL.inflict(e, 'poison', 'N');
    for (let i = 0; i < 370; i++) { HH.runFrames(1); hold(e); }
    eq(20 - e.hp, 4, 'a point every 1.5 s for 6 s');
    // frozen: it stays put, and the hero can stand on it unharmed
    e = range(HH, 'tusk'); e.hp = 20; EL.inflict(e, 'frost', 'N');
    const x0 = e.x, y0 = e.y, hp0 = G.s.hp;
    G.player.x = e.x; G.player.y = e.y; HH.runFrames(60);
    eq(e.x + ',' + e.y, x0 + ',' + y0, 'held fast'); eq(G.s.hp, hp0, 'harmless');
    e.inv = 0; e.hit(1, 0, -1, 'sword'); eq(20 - e.hp, 2, 'the strike shatters the ice for one more'); eq(e.elSt, null, 'free again');
    // shock: a shielded foe's front takes the hit
    e = range(HH, 'bulwark'); e.hp = 20; e.dir = 'down'; e.inv = 0;
    eq(e.hit(1, 0, -1, 'sword'), 'block', 'its shield holds');
    EL.inflict(e, 'shock', 'N'); e.inv = 0;
    eq(e.hit(1, 0, -1, 'sword'), 'hit', 'shocked: the shield fails'); ok(e.hp < 20, 'hurt');
    // a burn can finish a foe
    e = range(HH, 'tusk'); e.hp = 1; EL.inflict(e, 'fire', 'N'); for (let i = 0; i < 70; i++) HH.runFrames(1);
    ok(e.dead, 'burned down');
  });

  test('elements: the Lore Lens reads all four, and the Field Notes show them', () => {
    const { HH, G, EL } = game();
    G.s.items.lens = 1;
    const e = range(HH, 'bone'); HH.runFrames(4);
    HH.items.useC(G.player); for (let i = 0; i < 20; i++) { HH.runFrames(1); hold(e); }
    ok(said(G).includes('WEAK TO FIRE'), 'the scan says: ' + said(G));
    ok(EL.LIST.every(el => EL.knows('bone', el)), 'all four known');
    ok(HH.gfx.wrap(said(G), 40).length <= 3, 'fits');
    const calls = [], tiny = HH.gfx.tiny; HH.gfx.capture = calls; HH.gfx.tiny = () => {};
    HH.lore.drawBeastExtra({}, 'bone', 0, 0); HH.gfx.capture = null; HH.gfx.tiny = tiny;
    eq(calls.filter(c => c.k === 'd').map(c => c.name).join(','), 'elg_fire,elg_frost,elg_shock,elg_poison', 'four marks');
  });

  test('elements: the pause menu opens the bow\'s arrows; the hold-B ring chooses too', () => {
    const { HH, G, EL } = game();
    const press = (k) => { HH.runFrames(1, { [k]: true }); HH.runFrames(2); };
    EL.add('frost', 4);
    HH.setState('menu'); HH.runFrames(6);
    const m = HH.states.menu; m.zone = 'items'; m.sel = HH.items.BSLOTS.indexOf('bow');
    press('A'); eq(m.zone, 'quiver', 'A on the bow opens its arrows');
    press('right'); press('right'); eq(EL.TYPES[m.q], 'frost', 'frost chosen');
    press('right'); press('A'); eq(HH.stateName, 'menu', 'no shock arrows: refused'); eq(EL.equipped(), null, 'nothing changed');
    press('left'); press('A'); eq(HH.stateName, 'play', 'resumed'); eq(EL.equipped(), 'frost', 'frost on the bow');
    // the swap: hold B, left and right walk the arrows without wrapping, let go
    G.player.state = 'walk';
    const sw = HH.states.bswap, step = (k) => { HH.runFrames(1, { B: true, [k]: true }); HH.runFrames(1, { B: true }); };
    HH.runFrames(EL.HOLD + 1, { B: true }); eq(HH.stateName, 'bswap', 'the swap opens');
    ok(!G.ents.some(x => x.itemKind === 'arrow' && !x.dead), 'and nothing was shot');
    eq(EL.TYPES[sw.q], 'frost', 'starts on the arrow on the bow');
    step('left'); step('left'); eq(EL.TYPES[sw.q], null, 'left: plain');
    step('left'); eq(EL.TYPES[sw.q], null, 'plain is the left end: no wrap');
    for (let k = 0; k < 6; k++) step('right');
    eq(EL.TYPES[sw.q], 'poison', 'poison is the right end: no wrap');
    step('left'); step('left'); eq(EL.TYPES[sw.q], 'frost', 'back to frost');
    HH.runFrames(2); eq(HH.stateName, 'play', 'let go'); eq(EL.equipped(), 'frost', 'frost on the bow');
    // a kind with none left is refused on letting go
    G.player.state = 'walk'; HH.runFrames(EL.HOLD + 1, { B: true }); step('right'); eq(EL.TYPES[sw.q], 'shock', 'on shock (none)');
    HH.runFrames(2); eq(HH.stateName, 'play', 'let go'); eq(EL.equipped(), 'frost', 'no shock arrows: frost kept');
  });

  test('elements: Quest 1 Thornbows stay plain; Quest 2 ones carry their area\'s element and drop its arrows', () => {
    const find = (HH) => {
      const G = HH.game, ow = HH.quests.overworld(G.Q), M = G.Q.macro || HH.ow.parseMacro(G.Q.macroText);
      for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) {
        const sc = ow.get(x, y);
        if (sc && HH.elements.BIOME_EL[M.biome[y][x]] && (sc.enemies || []).some((en, i) => HH.archerSwap(en.type, x, y, i) === 'archer')) return [x, y, M.biome[y][x]];
      }
      return null;
    };
    const visit = (HH, x, y) => { const G = HH.game; G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 128; G.enterRoom(G.makeRoom(x, y)); return G.ents.filter(e => e.type === 'archer'); };
    { const { HH } = game(); const at = find(HH); ok(at, 'a Quest 1 archer in an elemental area'); ok(visit(HH, at[0], at[1]).every(e => !e.el), 'plain in Quest 1'); }
    const { HH, G, EL } = game('q2');
    const at = find(HH); ok(at, 'a Quest 2 archer in an elemental area');
    const a = visit(HH, at[0], at[1])[0], el = EL.BIOME_EL[at[2]];
    eq(a.el, el, 'its element (' + at[2] + ')'); eq(a.pal, 'arch_' + el, 'its colours');
    eq(EL.affOf('archer', el, a), 'I', 'immune to its own element');
    // its arrows carry the element's colour
    a.spawnT = 0; a.pause = 11; a.dir = 'down'; HH.runFrames(1);
    const shot = G.ents.find(e => e instanceof HH.Projectile && e.owner === 'enemy' && !e.dead);
    ok(shot && shot.el === el && shot.pal === EL.PAL[el], 'an elemental arrow');
    // it drops its own arrows (often), worth three
    let got = null;
    for (let i = 0; i < 40 && !got; i++) {
      HH.grand.seed && HH.grand.seed(i + 1);
      const b = new HH.Enemy('archer', 1, 120, 60); b.el = el; b.spawnT = 0; G.spawn(b); b.die();
      got = G.ents.find(e => e instanceof HH.Pickup && e.kind === 'arrows_' + el && !e.dead);
    }
    ok(got, 'drops ' + el + ' arrows');
    const n0 = EL.count(el); G.collect(got); eq(EL.count(el), n0 + 3, 'three of them');
  });

  test('elements: quivers, the arrow on the bow and what is known survive a save code', () => {
    const { HH, G, EL } = game();
    EL.add('shock', 7); EL.equip('shock'); EL.learn('crab', 'shock');
    const back = HH.saves.decode(HH.saves.encode(HH.saves.snapshot()));
    const s = back.save;
    eq(s.ammo.shock, 7, 'quiver'); eq(s.arrowEl, 'shock', 'on the bow'); eq(s.elKnow.crab, 4, 'known');
    // an old save without any of it loads with empty quivers
    const { HH: H2 } = game(); delete H2.game.s.ammo; delete H2.game.s.arrowEl;
    eq(H2.elements.count('fire'), 0, 'empty'); eq(H2.elements.equipped(), null, 'plain');
  });
}

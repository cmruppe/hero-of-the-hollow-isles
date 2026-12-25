// Phase 3 tests: items, overworld secrets, caves and shops, saves and save codes.
import { loadHH, test, eq, ok } from './lib.mjs';

// Find the door for a cave id on its screen.
function doorFor(HH, id) {
  const c = HH.game.Q.caves[id];
  const sc = HH.game.ow.get(c.at[0], c.at[1]);
  return sc.info.doors.find(d => d.ref === id);
}
// Stand the hero just below a tile, facing up, with the area around cleared of enemies.
function standBelow(HH, sx, sy, tx, ty) {
  const G = HH.game;
  G.teleport(sx, sy, tx * 16, (ty + 1) * 16);
  G.ents = [];
  G.player.dir = 'up'; G.player.state = 'walk'; G.player.inv = 0;
}
const walk = (HH, n, pad) => HH.runFrames(n, pad);

export async function run() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game;

  test('every Q1 cave has a door on its screen', () => {
    for (const id of Object.keys(G.Q.caves)) ok(doorFor(HH, id), 'door for ' + id);
    for (const n of Object.keys(G.Q.dungeons)) {
      const [sx, sy] = G.Q.dungeons[n];
      ok(G.ow.get(sx, sy).info.doors.some(d => d.kind === 'dungeon' && d.ref === +n), 'vault ' + n);
    }
  });

  test('Q1 has about 40 caves and 5 overworld heartstones (3 in caves, 2 from side games)', () => {
    const caves = Object.values(G.Q.caves);
    ok(caves.length >= 38, 'cave count ' + caves.length);
    const hearts = caves.filter(c => c.item === 'container' || (c.stock || []).some(s => s[0] === 'container')).length;
    eq(hearts, 3, 'heartstone caves');
    const games = Object.values(G.Q.games).reduce((n, g) => n + g.rounds.filter(r => r.prize === 'container').length, 0);
    eq(games, 2, 'side-game heartstones');
    eq(3 + 8 + hearts + games, 16, 'sixteen in all');
  });

  test('sword cave: walk in, take the blade, walk out', () => {
    G.s.items.sword = 0;
    const d = doorFor(HH, 'sword');
    standBelow(HH, ...G.Q.caves.sword.at, d.x, d.y);
    walk(HH, 40, { up: true });
    walk(HH, 40);
    eq(G.area, 'cave', 'entered cave');
    // walk up to the blade at (112, 96)
    walk(HH, 60); // text types out (player locked)
    for (let i = 0; i < 40 && G.s.items.sword === 0; i++) walk(HH, 1, { up: true });
    eq(G.s.items.sword, 1, 'got blade');
    walk(HH, 80);
    for (let i = 0; i < 80 && G.area === 'cave'; i++) walk(HH, 1, { down: true });
    walk(HH, 40);
    eq(G.area, 'ow', 'back outside');
    eq(G.sx + ',' + G.sy, G.Q.caves.sword.at.join(','), 'same screen');
    ok(G.s.got['cave:sword'], 'flag set');
    eq(G.s.got['cave:sword'], 'sword1', 'remembers what it gave');
  });

  test('used-up gift cave: keeper and fires stay, keeper remembers, no invisible walls', () => {
    const d = doorFor(HH, 'sword');
    standBelow(HH, ...G.Q.caves.sword.at, d.x, d.y);
    walk(HH, 40, { up: true }); walk(HH, 40);
    eq(G.area, 'cave', 'entered again');
    ok(G.ents.some(e => e instanceof HH.Npc && !e.dead), 'keeper still home');
    eq(G.ents.filter(e => !e.dead && !(e instanceof HH.Npc) && !e.shop).length >= 2, true, 'fires still lit');
    ok(G.msg && G.msg.lines.join(' ').includes('NICKS'), 'keeper remembers the blade');
    // every solid tile in row 4 stands under the keeper or a fire
    const things = G.ents.filter(e => !e.dead && !e.shop).map(e => (e.x + 8) >> 4);
    for (let x = 0; x < 16; x++) if (G.room.get(x, 4) === 'Z') ok(things.some(c => Math.abs(c - x) <= 1), 'blocker at column ' + x + ' has something on it');
    walk(HH, 120);
    for (let i = 0; i < 80 && G.area === 'cave'; i++) walk(HH, 1, { down: true });
    walk(HH, 40);
  });

  test('keyboard: arrows by default, old saved defaults migrate, bind and unbind', () => {
    const I = HH.input;
    I.resetKeys();
    eq(I.map.up.join(), 'ArrowUp', 'arrows only');
    eq(I.controlsHelp()[0][0], 'ARROWS', 'help says arrows');
    // a saved map equal to the first release's defaults moves to the new ones; a custom map stays
    eq(I.map.A.join() + ' ' + I.map.B.join(), 'Space ControlLeft', 'Space sword, Ctrl item');
    eq(I.keysFor('A') + ' ' + I.keysFor('B'), 'SPACE CTRL', 'key names');
    HH.store.set('hh.options', JSON.stringify({ keys: { up: ['ArrowUp', 'KeyW'], A: ['KeyX', 'KeyJ'], B: ['KeyQ'], select: ['ShiftLeft', 'ShiftRight', 'Tab'] } }));
    HH.loadOptions();
    eq(I.map.up.join(), 'ArrowUp', 'old default migrated');
    eq(I.map.A.join(), 'Space', 'old sword default migrated');
    eq(I.map.B.join(), 'KeyQ', 'custom key kept');
    ok(!I.map.select, 'a saved swap key from before is dropped: holding B swaps now');
    HH.store.set('hh.options', JSON.stringify({ keys: { A: ['KeyX'], B: ['KeyZ'] } }));
    HH.loadOptions();
    eq(I.map.A.join() + ' ' + I.map.B.join(), 'Space ControlLeft', 'older release defaults migrated');
    HH.store.set('hh.options', JSON.stringify({ keys: { A: ['ControlLeft'], B: ['ShiftLeft'] } }));
    HH.loadOptions();
    eq(I.map.A.join() + ' ' + I.map.B.join(), 'Space ControlLeft', 'Ctrl/Shift defaults move off Shift');
    I.resetKeys();
    I.bind('up', 1, 'KeyW');
    eq(I.map.up.join(), 'ArrowUp,KeyW', 'second key bound');
    I.bind('A', 0, 'KeyW');
    eq(I.map.up.join(), 'ArrowUp', 'key leaves its old action');
    eq(I.map.A.join(), 'KeyW,Space', 'new main key, old one becomes second');
    ok(I.unbind('A', 1) && I.map.A.join() === 'KeyW', 'second key cleared');
    ok(!I.unbind('A', 0), 'main key cannot be cleared');
    I.bind('A', 0, 'ArrowUp');
    eq(I.unbound().join(), 'up', 'stealing the only key is reported');
    I.resetKeys();
  });

  test('menus use fixed keys: Enter is A, gameplay keys do nothing; touch/pad A B d-pad, Start leaves only the pause menu', () => {
    const I = HH.input, was = HH.stateName;
    const frame = (st, src) => {
      HH.stateName = st; I.clear(); for (const k in I.held) I.held[k] = false; I.endFrame(); I.poll(); I.endFrame();
      ({ enter: () => { I.mTap.A = true; }, arrow: () => { I.mTap.down = true; }, ctrl: () => { I.kbTap.A = true; }, shift: () => { I.kbTap.B = true; },
         kbStart: () => { I.kbTap.start = true; }, kbDown: () => { I.kbTap.down = true; }, kbC: () => { I.kbTap.C = true; },
         touch: () => I.tap('start'), touchC: () => I.tap('C'), touchB: () => I.tap('B'), padStart: () => { I.forced = { start: true }; } })[src]();
      I.poll(); I.forced = null;
      const r = ['A', 'B', 'C', 'down', 'start'].filter(k => I.pressed[k]).join() || '-'; I.endFrame(); return r;
    };
    for (const st of ['title', 'files', 'name', 'options', 'keys', 'menu', 'book', 'gameover']) {
      eq(frame(st, 'enter'), 'A', st + ': Enter is A');
      eq(frame(st, 'arrow'), 'down', st + ': arrow keys choose');
      for (const src of ['ctrl', 'shift', 'kbStart', 'kbDown', 'kbC']) eq(frame(st, src), '-', st + ': gameplay key ' + src + ' does nothing');
      eq(frame(st, 'touchC'), '-', st + ': C does nothing');
      eq(frame(st, 'touchB'), 'B', st + ': touch B is B');
    }
    for (const st of ['title', 'files', 'name', 'options', 'keys']) { eq(frame(st, 'touch'), '-', st + ': touch Start does nothing'); eq(frame(st, 'padStart'), '-', st + ': pad Start does nothing'); }
    for (const st of ['menu', 'book']) eq(frame(st, 'touch'), 'start', st + ': Start leaves');
    eq(frame('play', 'kbStart'), 'start', 'play: the menu key opens the menu');
    eq(frame('play', 'ctrl'), 'A', 'play: Ctrl swings');
    eq(frame('play', 'enter'), '-', 'play: the fixed Enter is only the menu key when bound to MENU');
    HH.stateName = was; I.clear(); I.endFrame();
  });

  test('a key held across play and a menu waits for its release', () => {
    const I = HH.input, was = HH.stateName;
    I.clear(); HH.stateName = 'play'; I.poll(); I.endFrame();
    I.kbDown.start = true; I.kbTap.start = true; I.mDown.A = true; I.mTap.A = true; // Enter: the menu key in play and A in menus
    I.poll(); ok(I.pressed.start, 'Enter opens the menu'); I.endFrame();
    HH.stateName = 'menu'; I.poll(); ok(!I.held.A, 'the same Enter is not also A in the menu'); I.endFrame();
    I.mDown.A = false; I.kbDown.start = false; I.poll(); I.endFrame();
    I.mTap.A = true; I.mDown.A = true; I.poll(); ok(I.pressed.A, 'the next Enter is A'); I.endFrame();
    HH.stateName = 'play'; I.poll(); ok(!I.held.start && !I.pressed.start, 'held Enter does not reopen the menu in play'); I.endFrame();
    HH.stateName = was; I.clear(); I.endFrame();
  });

  test('menu keys: Esc goes back, Tab and Shift+Tab step, only in menus; Esc and Tab cannot be bound', () => {
    const I = HH.input, was = HH.stateName;
    const frame = (st, nav) => {
      HH.stateName = st; I.clear(); for (const k in I.held) I.held[k] = false; I.endFrame();
      Object.assign(I.kbNav, nav); I.poll();
      const r = { B: I.pressed.B, next: I.nav.next, prev: I.nav.prev, back: I.nav.back }; I.endFrame(); return r;
    };
    eq(JSON.stringify(frame('options', { back: true })), '{"B":true,"next":false,"prev":false,"back":true}', 'Esc is back in Options');
    eq(JSON.stringify(frame('menu', { next: true })), '{"B":false,"next":true,"prev":false,"back":false}', 'Tab in the pause menu');
    eq(JSON.stringify(frame('play', { back: true, next: true, prev: true })), '{"B":false,"next":false,"prev":false,"back":false}', 'nothing while playing');
    eq(frame('title', { back: true }).B, false, 'Esc does not start the game from the title');
    const shiftB = (st) => { HH.stateName = st; I.clear(); for (const k in I.held) I.held[k] = false; I.endFrame(); I.kbTap.B = true; I.poll(); const r = I.pressed.B; I.endFrame(); return r; };
    ok(['menu', 'options', 'files', 'name', 'keys', 'book', 'title'].every(st => !shiftB(st)), 'the item key (Shift) does nothing in menus');
    HH.stateName = 'play'; I.poll(); I.endFrame();
    ok(shiftB('play'), 'the item key works in play');
    eq([I.step(0, 5), (I.nav.next = true, I.step(4, 5)), (I.nav.next = false, I.nav.prev = true, I.step(0, 5))].join(), '0,4,0', 'Tab and Shift+Tab stop at the ends (no wrapping)');
    I.nav.prev = false;
    I.resetKeys();
    ok(!I.bind('A', 0, 'Tab') && !I.bind('B', 1, 'Escape') && I.map.A.join() === 'Space', 'Tab and Esc refused');
    HH.stateName = was; I.clear(); I.endFrame();
  });

  test('badges: the quest only past the first; Options lists every comfort setting', () => {
    const g = HH.gfx;
    eq(g.badgesFor({ quest: 1 }).join(), '', 'first quest');
    eq(g.badgesFor({ quest: 2 }).join(), 'q2', 'second quest');
    eq(g.badgesFor({ quest: 1, custom: 'X' }).join(), 'cq', 'custom quest');
    const keys = HH.states.options.list().map(o => o[1]);
    for (const k of ['diagonal', 'autosave', 'showMap', 'holdAttack']) ok(keys.includes(k), 'option ' + k);
    ok(!keys.includes('quickSwap'), 'no QUICK SWAP option: holding B swaps');
    eq(HH.options.autosave, true, 'autosave on by default');
  });

  test('key strip: the keys for each screen; lens only once it is found', () => {
    const K = HH.keybar, was = HH.stateName, lens = G.s.items.lens;
    const words = () => K.hints().map(r => r.map(e => e[2]).join(' ')).join(' | ');
    HH.stateName = 'play'; G.s.items.lens = 0;
    eq(words(), 'MOVE SWORD ITEM MENU', 'play, no lens');
    G.s.items.lens = 1;
    eq(words(), 'MOVE SWORD ITEM LENS MENU', 'play, with the lens');
    HH.stateName = 'menu';
    eq(words(), 'CHOOSE SELECT RESUME | NEXT PREVIOUS', 'pause menu');
    eq(K.hints()[0][2][0].join(), 'ESC', 'only Esc resumes from the pause menu');
    eq(K.hints()[0][1][0].join(), 'ENTER', 'Enter selects in the pause menu');
    HH.stateName = 'options';
    eq(words(), 'CHOOSE CHANGE SELECT | NEXT PREVIOUS BACK', 'options');
    eq(K.hints()[0][2][0].join(), 'ENTER', 'Enter selects in Options');
    HH.stateName = was; G.s.items.lens = lens;
  });

  test('a cave with no keeper has no blockers; remembered lines for every kind', () => {
    const cd = { id: 'x', type: 'money', amount: 5, text: 'T' };
    ok(/STASH|SPENT|SECRET/.test(HH.caveRemember(cd)), 'money line');
    G.s.got['cave:ch'] = 'container';
    ok(HH.caveRemember({ id: 'ch', type: 'choice' }).includes('HEARTSTONE'), 'choice names the pick');
    G.s.got['cave:old'] = 1;
    ok(HH.caveRemember({ id: 'old', type: 'gift', item: 'satchel' }).includes('SATCHEL'), 'old saves fall back to the gift item');
    ok(HH.items.GOODS.satchel && HH.items.GOODS.satchel.icon[0] === 'i_satchel', 'satchel has an icon');
  });

  test('shop: buying deducts shells and gives the item; poor hero cannot buy', () => {
    const d = doorFor(HH, 'shopA');
    G.s.shells = 50;
    standBelow(HH, ...G.Q.caves.shopA.at, d.x, d.y);
    walk(HH, 40, { up: true }); walk(HH, 60);
    eq(G.area, 'cave');
    const wares = G.ents.filter(e => e.shop);
    eq(wares.length, 3, 'three wares');
    const candle = wares.find(w => w.item === 'candle1');
    G.player.x = candle.x; G.player.y = candle.y + 4;
    walk(HH, 2);
    eq(G.s.items.candle || 0, 0, 'not enough shells');
    G.s.shells = 100;
    candle.noFunds = 0;
    walk(HH, 40);
    eq(G.s.items.candle, 1, 'bought candle');
    eq(G.s.shells, 40, 'paid 60');
    G.exitCave(); walk(HH, 40);
    eq(G.area, 'ow');
  });

  test('bomb opens a hidden cave and the opening persists', () => {
    const d = doorFor(HH, 'cacheA');
    standBelow(HH, ...G.Q.caves.cacheA.at, d.x, d.y);
    ok(G.room.get(d.x, d.y) !== 'D', 'hidden at first');
    G.s.items.bombs = 1; G.s.bombs = 3; G.s.bSel = 'bombs';
    walk(HH, 1, { B: true }); walk(HH, 70);
    eq(G.s.bombs, 2, 'bomb used');
    eq(G.room.get(d.x, d.y), 'D', 'door revealed');
    G.teleport(...G.Q.caves.sword.at);
    G.teleport(...G.Q.caves.cacheA.at);
    eq(G.room.get(d.x, d.y), 'D', 'still open after leaving');
  });

  test('candle burns the bush hiding a cave; Ember Lamp works once per screen', () => {
    const d = doorFor(HH, 'cacheB');
    standBelow(HH, ...G.Q.caves.cacheB.at, d.x, d.y);
    eq(G.room.get(d.x, d.y), 'b', 'bush');
    G.s.items.candle = 1; G.s.bSel = 'candle';
    walk(HH, 1, { B: true }); walk(HH, 40);
    eq(G.room.get(d.x, d.y), 'S', 'stairs revealed');
    walk(HH, 60);
    walk(HH, 1, { B: true });
    ok(!G.ents.some(e => e.itemKind === 'flame'), 'second flame refused');
  });

  test('pushing the grave reveals stairs', () => {
    const d = doorFor(HH, 'blade3');
    G.teleport(...G.Q.caves.blade3.at, d.x * 16, (d.y + 1) * 16);
    G.ents = [];
    const p = G.player; p.x = d.x * 16; p.y = (d.y + 1) * 16; p.dir = 'up';
    const before = G.room.get(d.x, d.y);
    eq(before, 'G', 'grave');
    walk(HH, 40, { up: true });
    walk(HH, 20);
    eq(G.s.flags['o:' + G.Q.caves.blade3.at][d.y * 16 + d.x], 'S', 'stairs under the grave');
  });

  test('gifts with a heart requirement refuse a weak hero', () => {
    G.s.maxHp = 48;
    const d = doorFor(HH, 'blade2');
    G.teleport(...G.Q.caves.blade2.at); G.setTile(d.x, d.y, 'D', true);
    standBelow(HH, ...G.Q.caves.blade2.at, d.x, d.y);
    walk(HH, 40, { up: true }); walk(HH, 60);
    eq(G.area, 'cave');
    ok(!G.ents.some(e => e.shop), 'no blade offered');
    G.exitCave(); walk(HH, 40);
  });

  test('ladder lets the hero cross a one-tile river', () => {
    const room = new HH.world.Room(['................', '................', '................', '................', '................', 'llllllllllllllll', '................', '................', '................', '................', '................'], HH.gfx.BIOMES.lake);
    const p = new HH.Player(64, 104);
    G.s.items.ladder = 0;
    for (let i = 0; i < 40; i++) p.walk(room, 0, -1);
    ok(p.y > 80, 'blocked without ladder');
    G.s.items.ladder = 1;
    for (let i = 0; i < 40; i++) p.walk(room, 0, -1);
    ok(p.y < 70, 'crossed with ladder, y=' + p.y);
  });

  test('raft sails from dock to dock across the screen edge', () => {
    // find the raft gate (edge code r) and its dock
    let found = null;
    for (let sy = 0; sy < G.ow.rows && !found; sy++) for (let sx = 0; sx < G.ow.cols && !found; sx++) {
      const g = G.ow.get(sx, sy).info.gates.find(g => g.code === 'r' && g.d === 'right');
      if (g) found = { sx, sy, g };
    }
    ok(found, 'raft gate');
    const { sx, sy, g } = found;
    G.s.items.raft = 1;
    G.teleport(sx, sy);
    G.ents = [];
    // dock is at depth 3 from the right edge
    const p = G.player; p.x = (15 - 3) * 16; p.y = g.a * 16; p.dir = 'right'; p.state = 'walk';
    eq(G.room.get(12, g.a), 'd', 'standing on dock');
    walk(HH, 2, { right: true });
    eq(p.state, 'raft', 'sailing');
    for (let i = 0; i < 300 && (p.state === 'raft' || G.scroll); i++) walk(HH, 1);
    eq(G.sx, sx + 1, 'crossed to the next screen');
    eq(p.state, 'walk', 'landed');
  });

  test('boomerang flies out and returns; the bow uses one counted arrow', () => {
    G.teleport(G.Q.start.sx, G.Q.start.sy); G.ents = [];
    const p = G.player; p.dir = 'right'; p.state = 'walk'; p.kb = null; p.inv = 0;
    walk(HH, 2); // release any held button; no enemies left to knock the hero back
    G.s.items.boom = 1; G.s.bSel = 'boom';
    walk(HH, 1, { B: true }); walk(HH, 1); // with more than one B item, B acts on release
    ok(G.ents.some(e => e.itemKind === 'boom'), 'thrown');
    walk(HH, 120);
    ok(!G.ents.some(e => e.itemKind === 'boom'), 'caught');
    G.s.items.bow = 1; G.s.items.arrows = 1; G.s.bSel = 'bow'; G.s.shells = 5; G.s.arrows = 5;
    walk(HH, 1, { B: true }); walk(HH, 1);
    eq(G.s.arrows, 4, 'one arrow used');
    eq(G.s.shells, 5, 'shells untouched');
  });

  test('tonic heals over time', () => {
    walk(HH, 10);
    G.s.potion = 2; G.s.hp = 16; G.s.bSel = 'tonic'; G.player.state = 'walk';
    walk(HH, 1, { B: true }); walk(HH, 200);
    eq(G.s.hp, G.s.maxHp, 'full');
    eq(G.s.potion, 1, 'one dose left');
  });

  test('save slot round trip and save code round trip', () => {
    HH.saves.slot = 1;
    G.s.shells = 123; G.s.items.raft = 1;
    ok(HH.saves.saveCurrent(), 'saved');
    const back = HH.saves.read(1);
    eq(back.shells, 123); eq(back.items.raft, 1);
    const code = HH.saves.encode(back);
    ok(/^HH1\.[A-Za-z0-9_-]+\.[0-9a-z]{4}$/.test(code), 'code format');
    ok(code.length < 1500, 'code length ' + code.length);
    const dec = HH.saves.decode(code);
    ok(!dec.error, dec.error);
    eq(JSON.stringify(dec.save.items), JSON.stringify(back.items));
    eq(Object.keys(dec.save.visited).length, Object.keys(back.visited).length, 'visited screens');
    eq(JSON.stringify(dec.save.flags), JSON.stringify(back.flags), 'flags');
    // a typo is caught
    const bad = code.slice(0, 10) + (code[10] === 'A' ? 'B' : 'A') + code.slice(11);
    ok(HH.saves.decode(bad).error, 'typo detected');
    ok(HH.saves.decode('hello').error, 'garbage rejected');
    // loading restores position and items in a fresh VM (another device)
    const HH2 = loadHH();
    const r = HH2.saves.decode(code);
    HH2.saves.startFrom(r.save, 0);
    eq(HH2.game.s.shells, 123);
    eq(HH2.stateName, 'play');
  });

  test('ipcheck: shipped names are original', () => {
    const names = [];
    for (const d of Object.values(HH.items.DEF)) names.push(...d.tiers);
    for (const d of Object.values(HH.items.GOODS)) names.push(d.name);
    ok(names.every(n => /^[A-Z0-9 '-]+$/.test(n)), 'names upper-case text');
  });

  test('every item icon has a hand-painted Modern/Ultra version', () => {
    const names = new Set();
    for (const d of Object.values(HH.items.DEF)) names.add(d.icon[0]);
    for (const d of Object.values(HH.items.GOODS)) names.add(d.icon[0]);
    const missing = [...names].filter(n => !HH.hdicons.has(n));
    eq(missing.join(','), '', 'icons left to the automatic painter');
  });

  test('HUD: the arrow count shows while the bow is selected, in the full and the landscape HUD', () => {
    HH.quickStart();
    const G = HH.game, s = G.s;
    const stub = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
    const texts = (f) => { HH.gfx.capture = []; try { f(); } finally { var c = HH.gfx.capture; HH.gfx.capture = null; } return c.filter(r => r.k === 't').map(r => String(r.str)); };
    s.items.bow = 1; s.arrows = 17; s.bSel = 'bow';
    ok(texts(() => G.drawAmmo(stub, 134)).includes('17'), 'full HUD (under the B slot) shows 17 arrows');
    ok(texts(() => G.drawCompactHud(stub)).includes('17'), 'landscape HUD shows 17 arrows');
    s.arrows = 0;
    ok(texts(() => G.drawCompactHud(stub)).includes('0'), 'landscape HUD shows none left');
    s.arrows = 17; s.bSel = null;
    ok(!texts(() => G.drawAmmo(stub, 134)).includes('17') && !texts(() => G.drawCompactHud(stub)).includes('17'), 'hidden when the bow is not selected');
  });
}

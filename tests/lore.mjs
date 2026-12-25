// Lore Lens and Field Notes: placement, scanning, auto-recording, book data, saves.
import { loadHH, test, eq, ok } from './lib.mjs';

function doorFor(HH, id) {
  const c = HH.game.Q.caves[id];
  return HH.game.ow.get(c.at[0], c.at[1]).info.doors.find(d => d.ref === id);
}
function intoCave(HH, id) {
  const G = HH.game, d = doorFor(HH, id), c = G.Q.caves[id];
  G.teleport(c.at[0], c.at[1], d.x * 16, (d.y + 1) * 16);
  G.ents = []; G.player.dir = 'up'; G.player.state = 'walk'; G.player.inv = 0;
  HH.runFrames(40, { up: true }); HH.runFrames(70);
}
// a clear screen with the hero facing right in the middle of the room
function clearStage(HH) {
  const G = HH.game;
  G.teleport(G.Q.start.sx, G.Q.start.sy, 48, 80); G.ents = []; G.msg = null;
  for (let y = 1; y < 10; y++) for (let x = 1; x < 15; x++) G.room.t[y * 16 + x] = '.';
  G.player.dir = 'right'; G.player.state = 'walk'; G.player.inv = 0;
  G.hurtPlayer = () => {};
}
const scan = (HH, n) => { HH.runFrames(1, { C: true }); HH.runFrames(n || 30); };

export async function run() {
  test('the first hint cave gives the lens, which records what you carry', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game;
    intoCave(HH, 'hintA');
    const lens = G.ents.find(e => e.item === 'lens');
    ok(lens, 'lens ware');
    eq(lens.shop.price, 0, 'free');
    G.player.x = lens.x; G.player.y = lens.y + 4;
    HH.runFrames(4);
    eq(G.s.items.lens, 1, 'got lens');
    for (const k of ['lens', 'sword', 'shield']) ok(G.s.book.i[k], 'recorded ' + k);
    ok(!G.s.book.e.crab, 'no beasts yet');
    G.exitCave(); HH.runFrames(40);
    // the next visit shows the usual hint
    intoCave(HH, 'hintA');
    ok(!G.ents.some(e => e.item === 'lens'), 'lens given only once');
  });

  test('scanning: the beam records the first beast it touches, once', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game; HH.items.give('lens');
    clearStage(HH);
    const e = G.spawn(new HH.Enemy('snake', 0, 112, 80)); e.spawnT = 0; e.speed = 0; e.update = function () { this.t++; };
    scan(HH);
    ok(G.s.book.e.snake, 'snake recorded');
    ok(G.msg && /FIELD NOTES/.test(G.msg.lines.join(' ')), 'told: ' + (G.msg && G.msg.lines.join(' ')));
    ok(G.ents.some(x => x.itemKind === 'scanmark'), 'scan mark shown');
    G.msg = null; HH.runFrames(60);
    scan(HH);
    ok(G.msg && /ALREADY/.test(G.msg.lines.join(' ')), 'already known');
    ok(!e.dead && e.hp === e.maxHp, 'scanning does not hurt');
  });

  test('scanning: walls stop the beam; hidden or spawning beasts are skipped', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game; HH.items.give('lens');
    clearStage(HH);
    G.room.t[5 * 16 + 5] = 'R';
    const e = G.spawn(new HH.Enemy('bat', 0, 128, 80)); e.speed = 0; e.update = function () { this.t++; };
    scan(HH);
    ok(!G.s.book.e.bat, 'wall blocked the scan');
    G.room.t[5 * 16 + 5] = '.';
    e.spawnT = 20; scan(HH);
    ok(!G.s.book.e.bat, 'spawning beast skipped');
    e.spawnT = 0; scan(HH);
    ok(G.s.book.e.bat, 'now recorded');
  });

  test('scanning items and boss parts', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game; HH.items.give('lens');
    clearStage(HH);
    G.spawn(new HH.Pickup(112, 80, 'heart', { timed: false }));
    scan(HH);
    ok(G.s.book.i.heart, 'heart recorded');
    eq(HH.lore.PART.coilseg, 'coilhead', 'ring maps to its boss');
    ok(!G.s.book.i.shell, 'shells not auto-recorded');
  });

  test('picking up key items records them; heals and shells do not', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game;
    HH.items.give('lens');
    for (const id of ['bow', 'raft', 'boom2', 'bombs4', 'tonic1', 'container', 'shard', 'bombup']) HH.items.give(id);
    for (const k of ['bow', 'raft', 'boom', 'bombs', 'tonic', 'container', 'shard', 'bombup']) ok(G.s.book.i[k], 'recorded ' + k);
    HH.items.give('heart');
    ok(!G.s.book.i.heart, 'heart not recorded by pickup');
  });

  test('vault key, map and compass are recorded when collected', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game; HH.items.give('lens');
    HH.dungeon.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(40);
    eq(G.area, 'dungeon', 'in vault');
    for (const it of ['key', 'map', 'compass']) {
      const pk = HH.dungeon.spawnItem(G.room, it, 'test' + it);
      G.collect(pk);
      ok(G.s.book.i[it], 'recorded ' + it);
    }
  });

  test('book data: every beast and item has a page; no enemy type is missing', () => {
    const HH = loadHH(), L = HH.lore;
    for (const t of L.BEASTS) { ok(HH.ENEMIES[t], 'enemy def ' + t); ok(L.BEAST_TEXT[t], 'text ' + t); ok(HH.ENEMY_SPR[t], 'sprite ' + t); }
    for (const t of Object.keys(HH.ENEMIES)) ok(L.BEASTS.includes(t) || L.PART[t], 'listed: ' + t);
    for (const id of L.ITEMS) { ok(L.ITEM_TEXT[id], 'text ' + id); ok(L.itemName(id), 'name ' + id); }
    for (const tab of [L.BEAST_TEXT, L.ITEM_TEXT]) for (const k in tab) for (const line of tab[k]) {
      ok(line === line.toUpperCase(), 'upper case: ' + k);
      ok(!/[^A-Z0-9 .,!?'\-:/()]/.test(line), 'font has every glyph: ' + k + ' ' + line);
    }
  });

  test('every page fits: names, lines and the page height', () => {
    const HH = loadHH(), L = HH.lore;
    for (const [tab, list] of [['e', L.BEASTS], ['i', L.ITEMS]]) for (const id of list) {
      const name = tab === 'e' ? L.beastName(id) : L.itemName(id);
      ok(name.length <= 16, 'list name fits: ' + name);
      const lines = L.pageLines(tab, id);
      for (const l of lines) ok(l === '' || l.text.length <= L.WRAP, 'line fits: ' + id);
      const h = 78 + lines.filter(l => l !== '').length * 9 + 3;
      ok(h <= 168, 'page height ' + id + ' ' + h);
    }
  });

  test('guardians are recorded when beaten, and from flags in older saves', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game;
    HH.dungeon.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 96 }); HH.runFrames(20);
    const def = G.vault.def, bk = Object.keys(def.rooms).find(k => def.rooms[k].boss);
    const [bx, by] = bk.split(',').map(Number);
    G.sx = bx; G.sy = by; G.enterRoom(HH.dungeon.makeRoom(1, bx, by)); HH.runFrames(2);
    const boss = G.ents.find(e => e.isEnemy && e.def.boss && !e.def.bossPart);
    ok(boss, 'boss in room');
    ok(!HH.lore.knows('e', boss.type), 'not known before');
    boss.hp = 1; boss.inv = 0; boss.hit(5, 0, 0, 'bomb');
    HH.runFrames(2);
    ok(G.s.book.e[def.rooms[bk].boss], 'recorded on defeat (no lens needed)');
    // an older save: flags only
    const HH2 = loadHH(); HH2.quickStart();
    const G2 = HH2.game, v3 = G2.Q.vaults[3], k3 = Object.keys(v3.rooms).find(k => v3.rooms[k].boss);
    G2.s.flags['boss:3:' + k3] = 1;
    HH2.lore.backfill();
    ok(G2.s.book.e[HH2.lore.PART[v3.rooms[k3].boss] || v3.rooms[k3].boss], 'backfilled');
  });

  test('completion: percent over what the quest holds; 100% gives a note once', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game, L = HH.lore; HH.items.give('lens');
    const A = L.available();
    ok(A.e.length > 20 && A.i.length > 20, 'pages: ' + A.e.length + '/' + A.i.length);
    ok(L.percent() > 0 && L.percent() < 20, 'starting percent ' + L.percent());
    const all = A.e.map(t => ['e', t]).concat(A.i.map(t => ['i', t]));
    for (const [tab, id] of all.slice(0, -1)) L.record(tab, id);
    for (const ch of L.errands()) G.Q.errands[ch].steps.forEach((_, i) => { G.s.flags['er:' + ch + ':' + i] = 1; }); // errands count once done
    ok(L.percent() >= 98 && L.percent() < 100, 'one short: ' + L.percent());
    ok(!G.s.flags.notesDone, 'not done yet');
    L.record(...all[all.length - 1]);
    eq(L.percent(), 100, 'complete');
    ok(G.s.flags.notesDone, 'flagged');
    HH.runFrames(100);
    ok(G.msg && /COMPLETE/.test(G.msg.lines.join(' ')), 'told');
  });

  test('arrows: counted ammo, gathered before the bow, dropped by slingers, sold in bundles', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game, s = G.s;
    clearStage(HH);
    // drops: beat Thornbows until one leaves arrows (no bow yet)
    let got = false;
    for (let i = 0; i < 20 && !got; i++) {
      const e = G.spawn(new HH.Enemy('archer', 0, 112, 80)); e.spawnT = 0; e.hp = 1; e.hit(5, 0, 0, 'sword');
      got = G.ents.some(x => x.kind === 'arrows' && !x.dead);
      if (!got) G.ents = G.ents.filter(x => !(x instanceof HH.Pickup));
    }
    ok(got, 'a thornbow dropped arrows');
    G.collect(G.ents.find(x => x.kind === 'arrows'));
    eq(s.arrows, 5, 'five arrows without a bow');
    ok(s.book.i.arrows, 'arrows recorded');
    // shooting uses arrows, not shells
    HH.items.give('bow'); s.bSel = 'bow'; s.shells = 50;
    G.player.state = 'walk'; HH.items.useB(G.player);
    eq(s.arrows, 4, 'one arrow used'); eq(s.shells, 50, 'no shells used');
    s.arrows = 0; G.ents = []; G.player.state = 'walk'; HH.items.useB(G.player);
    ok(!G.ents.some(x => x.itemKind === 'arrow'), 'no arrow when empty');
    HH.items.addArrows(99); eq(s.arrows, 30, 'quiver holds 30');
    // shops sell bundles
    s.arrows = 0;
    intoCave(HH, 'shopB');
    const w = G.ents.find(x => x.shop && x.item === 'arrows10');
    ok(w && w.shop.price === 30, 'bundle for 30 shells');
    ok(!G.ents.some(x => x.item === 'arrows1'), 'no reed-arrow licence');
    s.shells = 100; G.player.x = w.x; G.player.y = w.y + 4; HH.runFrames(4);
    eq(s.arrows, 10, 'bought 10');
  });

  test('Thornbow: placed across the isles, lines up and shoots a blockable arrow', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game, realHurt = G.hurtPlayer;
    let n = 0, screens = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) {
      G.teleport(x, y, 120, 88); HH.runFrames(1);
      const k = G.ents.filter(e => e.type === 'archer').length; n += k; if (k) screens++;
    }
    ok(screens >= 25 && screens <= 50, 'archer screens ' + screens + ' (' + n + ')');
    ok(HH.lore.available().e.includes('archer'), 'in the book');
    // shooting: hero two tiles below, facing up with the shield
    clearStage(HH);
    const a = G.spawn(new HH.Enemy('archer', 0, 96, 32)); a.spawnT = 0; a.cool = 0; a.speed = 0;
    G.player.x = 96; G.player.y = 112; G.player.dir = 'up';
    let shot = null;
    for (let i = 0; i < 200 && !shot; i++) { HH.runFrames(1); shot = G.ents.find(e => e instanceof HH.Projectile && e.spr === 'arrow'); }
    ok(shot, 'arrow loosed');
    eq(a.dir, 'down', 'turned to the hero');
    ok(shot.vy > 3, 'fast arrow down');
    const hp = G.s.hp;
    G.hurtPlayer = realHurt;
    HH.runFrames(40, {});
    eq(G.s.hp, hp, 'shield blocked it');
    ok(shot.dead, 'arrow stopped');
    // without facing it, it hurts
    a.cool = 0; G.player.dir = 'left'; G.player.inv = 0; shot = null;
    for (let i = 0; i < 200 && !shot; i++) { HH.runFrames(1); shot = G.ents.find(e => e instanceof HH.Projectile && e.spr === 'arrow' && !e.dead); }
    HH.runFrames(40, {});
    ok(G.s.hp < hp, 'hit when not facing it');
  });

  test('the book survives a save code', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game; HH.items.give('lens'); G.s.book.e.gorgle = 1;
    const code = HH.saves.encode(HH.saves.snapshot());
    const back = HH.saves.decode(code).save;
    ok(back.book && back.book.e.gorgle && back.book.i.lens, 'book restored');
  });

  test('ERASE and RESET TO DEFAULTS use the Yes/No dialog', () => {
    const HH = loadHH(); HH.quickStart({ slot: 0 }); HH.saves.saveCurrent();
    HH.setState('files'); const F = HH.states.files; F.t = 10;
    F.sub = { slot: 0, sel: 2 }; HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(F.ask && !F.ask.yes && F.ask.title === 'ERASE FILE 1?', 'ERASE asks, NO first');
    HH.runFrames(1, { B: true }); HH.runFrames(1);
    ok(!F.ask && HH.saves.list()[0], 'B answers NO and keeps the file');
    F.sub = { slot: 0, sel: 2 }; HH.runFrames(1, { A: true }); HH.runFrames(1); HH.runFrames(1, { left: true }); HH.runFrames(1); HH.runFrames(1, { A: true });
    ok(!HH.saves.list()[0] && !F.sub, 'YES (on the left) erases');
    HH.runFrames(1); const I = HH.input; I.bind('A', 0, 'KeyJ');
    HH.setState('keys', 'files'); const K = HH.states.keys; K.t = 10; K.sel = I.REMAP.length;
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(K.ask && I.map.A[0] === 'KeyJ', 'RESET asks first');
    HH.runFrames(1, { left: true }); HH.runFrames(1); HH.runFrames(1, { A: true });
    ok(!K.ask && I.map.A[0] === 'Space', 'YES resets');
  });

  test('vault foes are placed on entry: no dust, away from doorways, the same spots on re-entry, shown while scrolling in', () => {
    const HH = loadHH(); HH.quickStart({}); const G = HH.game, D = HH.dungeon;
    D.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 96 });
    const v = G.vault, keys = Object.keys(v.plan);
    ok(keys.length > 3, 'every room with foes has a plan: ' + keys.length);
    const near = [[120, 0], [120, 160], [0, 80], [240, 80]];
    let far = 0, all = 0;
    for (const k of keys) for (const sp of v.plan[k]) if (sp) { all++; if (near.every(([x, y]) => Math.abs(sp[0] * 16 - x) + Math.abs(sp[1] * 16 - y) > 56)) far++; }
    ok(far / all > 0.95, 'spots keep clear of doorways: ' + far + '/' + all);
    const k0 = keys[0], [x, y] = k0.split(',').map(Number);
    G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(1, x, y));
    const at = G.ents.filter(e => e.isEnemy).map(e => e.x + ',' + e.y + ',' + e.spawnT);
    ok(at.length && at.every(t => t.endsWith(',0')), 'no dust: ' + at.join(' '));
    G.enterRoom(D.makeRoom(1, x, y));
    eq(G.ents.filter(e => e.isEnemy).map(e => e.x + ',' + e.y + ',' + e.spawnT).join(' '), at.join(' '), 'same spots again');
    const room = D.makeRoom(1, x, y); room.preEnts = D.placeFoes(room);
    ok(room.preEnts.length === at.length, 'a room scrolling in carries its foes');
    G.enterRoom(room);
    ok(G.ents.filter(e => e.isEnemy).length === at.length && !room.preEnts, 'and they become the room foes');
  });

  test('overworld foes stay beaten this session only: gone on return, back after time and kills, back after loading', () => {
    const HH = loadHH(); HH.quickStart({ slot: 0 }); const G = HH.game;
    let at = null;
    for (let sy = 0; sy < G.ow.rows && !at; sy++) for (let sx = 0; sx < G.ow.cols && !at; sx++) { const sc = G.ow.get(sx, sy); if (sc && sc.enemies && sc.enemies.length >= 2 && !sc.enemies.some(e => e.type === 'sleep')) at = [sx, sy]; }
    const go = () => { G.teleport(at[0], at[1], 120, 136); return G.ents.filter(e => e.isEnemy); };
    let foes = go(); const n = foes.length;
    ok(n >= 2, 'a screen with foes: ' + n);
    foes[0].hp = 0; G.onEnemyKilled(foes[0]); foes[0].dead = true;
    eq(go().length, n - 1, 'one beaten: one fewer on return');
    for (const e of go()) G.onEnemyKilled(e);
    eq(go().length, 0, 'cleared: none on return');
    ok(!JSON.stringify(HH.saves.snapshot()).includes('owGone') && !HH.saves.snapshot().owGone, 'not in the save');
    G.s.frames += 3 * 3600; eq(go().length, 0, 'time alone is not enough');
    G.kills += 10; eq(go().length, n, 'time and 10 kills elsewhere bring them back');
    for (const e of go()) G.onEnemyKilled(e);
    G.s.frames += 10 * 3600; eq(go().length, n, '10 minutes alone brings them back');
    for (const e of go()) G.onEnemyKilled(e);
    HH.saves.saveCurrent(); HH.saves.load(0);
    eq(go().length, n, 'loading the save brings them back');
  });

  test('QUIT asks Yes/No: NO is picked first, B and Start answer NO, YES goes to the title', () => {
    const HH = loadHH(); HH.quickStart();
    HH.setState('play'); HH.setState('menu');
    const m = HH.states.menu, quit = () => { m.zone = 'sys'; m.sys = 3; m.t = 10; HH.runFrames(1, { A: true }); HH.runFrames(1); };
    quit();
    ok(m.ask && !m.ask.yes, 'the dialog opens with NO picked');
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(!m.ask && HH.stateName === 'menu', 'NO keeps the game');
    for (const k of ['B', 'start']) { quit(); HH.runFrames(1, { [k]: true }); HH.runFrames(1); ok(!m.ask && HH.stateName === 'menu', k + ' answers NO and stays in the menu'); }
    quit(); HH.runFrames(1, { left: true }); HH.runFrames(1);
    ok(m.ask.yes, 'left moves to YES');
    HH.runFrames(1, { A: true });
    eq(HH.stateName, 'title', 'YES quits');
  });

  test('menu lists NOTES only with the lens', () => {
    const HH = loadHH(); HH.quickStart();
    const G = HH.game;
    HH.setState('play'); HH.setState('menu');
    const m = HH.states.menu;
    m.zone = 'sys'; m.sys = 0; m.t = 10;
    HH.runFrames(1, { A: true });
    ok(HH.stateName !== 'book', 'no notes without lens');
    HH.setState('play'); HH.runFrames(2); HH.items.give('lens'); HH.setState('menu');
    m.zone = 'sys'; m.sys = 0; m.t = 10;
    HH.runFrames(1, { A: true });
    eq(HH.stateName, 'book', 'notes open');
    HH.states.book.t = 10; HH.runFrames(1, { down: true }); HH.runFrames(1, { right: true });
    eq(HH.states.book.tab, 'i', 'items tab');
    HH.runFrames(1, { B: true });
    eq(HH.stateName, 'menu', 'back to menu');
    eq(m.zone, 'sys', 'on the system row');
    ok(G.s.items.lens, 'kept');
  });
}

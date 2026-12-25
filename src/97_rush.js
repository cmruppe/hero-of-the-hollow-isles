// B1: the boss rush. A mode on the file menu, outside every save file, unlocked for the whole game:
//  - beating Quest 1 (on any file) opens Quest 1's GUARDIAN RUSH: its nine vault guardians back to back;
//    clearing that opens its GRAND RUSH: the nine and the five wardens, fourteen fights. Quest 2 the same,
//    at Quest 2's strength. Custom Quest has none.
//  - the hero fights with a fixed kit: what the quest gives by its end (the solver's own list), full hearts.
//  - one arena (a hall in the final vault's colours); Brinehorn's fight moves to a twin hall with pools.
//  - after every third fight a wisp floats in: catching it fills hearts, bombs and arrows. The clock runs on.
//  - the record (per rush): before the first clear, a fall still counts: the most foes beaten, then the
//    fastest time to the last of them; after a clear only clears count, the fastest kept. The first clear
//    gives a champion card, which joins every file's cards when it loads.
//  - records live beside the options (key hh.rush), never in a save.
(function (HH) {
'use strict';
const Gm = HH.game, D = HH.dungeon, QS = HH.quests, G = HH.gfx;
const RU = HH.rush = {};
const KEY = 'hh.rush', N = 'rush';

// ---------- the records ----------
RU.blank = () => ({ open: {}, best: {}, cards: [] });
RU.data = function () {
  if (RU._d) return RU._d;
  let d = null; try { d = JSON.parse(HH.store.get(KEY) || 'null'); } catch (e) { d = null; }
  d = Object.assign(RU.blank(), d || {}); d.open = d.open || {}; d.best = d.best || {}; d.cards = d.cards || [];
  return (RU._d = d);
};
RU.write = function () { try { HH.store.set(KEY, JSON.stringify(RU.data())); } catch (e) { /* blocked: kept for this visit */ } };
RU.reset = function () { RU._d = null; }; // (tests: read the store again)
// the four rushes: q1g, q1x, q2g, q2x
RU.ID = (quest, grand) => 'q' + quest + (grand ? 'x' : 'g');
RU.NAME = (grand) => (grand ? 'GRAND RUSH' : 'GUARDIAN RUSH');
RU.open = (id) => { const d = RU.data(); return id[2] === 'g' ? !!d.open['q' + id[1]] : !!(d.best[id.slice(0, 2) + 'g'] && d.best[id.slice(0, 2) + 'g'].done); };
RU.list = () => ['q1g', 'q1x', 'q2g', 'q2x'].filter(RU.open);
RU.any = () => RU.list().length > 0;
RU.unlock = function (quest) { const d = RU.data(); if (!d.open['q' + quest]) { d.open['q' + quest] = 1; RU.write(); } };
// is run r ({n, f, done}) better than the record b?
RU.better = function (r, b) {
  if (!b) return true;
  if (b.done) return !!r.done && r.f < b.f;
  if (r.done) return true;
  return r.n > b.n || (r.n === b.n && r.f < b.f);
};
RU.record = function (id, r) {
  const d = RU.data();
  if (!RU.better(r, d.best[id])) return false;
  d.best[id] = { n: r.n, of: r.of, f: r.f, done: !!r.done }; RU.write();
  return true;
};
RU.hms = function (f) { // a file's play time as H:MM:SS
  const t = Math.floor(f / 60), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = t % 60;
  return h + ':' + (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
};
// a won file's finish times, for the file menu: QUEST 1 IN 2:13:05 ...
RU.finishLine = function (s) {
  const f = s && s.fin; if (!f) return '';
  return ['q1', 'q2', 'cq'].filter(k => f[k]).map(k => (k === 'cq' ? 'CUSTOM' : 'Q' + k[1]) + ' ' + RU.hms(f[k])).join('  ');
};
RU.clock = function (f) { // frames (60 a second) as M:SS.T
  const t = Math.floor(f / 6), m = Math.floor(t / 600), sec = Math.floor(t / 10) % 60;
  return m + ':' + (sec < 10 ? '0' : '') + sec + '.' + (t % 10);
};

// ---------- the champion cards ----------
RU.CARD = { q1g: 'champ_vault', q1x: 'champ_isle', q2g: 'champ_vault2', q2x: 'champ_isle2' };
// every file's collection takes the champion cards won so far, when it loads
RU.giveCards = function () {
  const CT = HH.cardtowns, CC = HH.cardcollect;
  if (!CT || !CC || !CT.on() || !Gm.s || Gm.rush) return;
  const have = CT.state().c, add = RU.data().cards.filter(id => HH.cards.CARDS[id] && !have.includes(id));
  if (add.length) CC.give(add);
};
const afterLoad0 = Gm.afterLoad;
Gm.afterLoad = function (save) { if (afterLoad0) afterLoad0.apply(this, arguments); RU.giveCards(); };

// ---------- the fights ----------
// the guardians in the order of their vaults (the final one last); the Grand Rush puts a warden after
// every second guardian, and the sleeping one before the last
RU.order = function (Q, grand) {
  const g = [];
  for (let n = 1; n <= 9; n++) {
    const def = Q.vaults[n], k = def && Object.keys(def.rooms).find(k => def.rooms[k].boss);
    if (k) g.push({ boss: def.rooms[k].boss });
  }
  if (!grand) return g;
  const w = ['reedmaw', 'galebeak', 'brinehorn', 'cinderback'].map(id => ({ warden: id }));
  const out = [];
  g.forEach((f, i) => { if (i === g.length - 1) out.push({ warden: 'dunecoil' }); out.push(f); if (i % 2 === 1 && w.length) out.push(w.shift()); });
  return out;
};
RU.nameOf = function (f) {
  if (f.warden) return QS.WARDENS[f.warden].name;
  const c = HH.cards && HH.cards.CARDS[f.boss];
  return c ? c.name : f.boss.toUpperCase();
};
// what the hero carries: what the quest gives by its end, but no shards, keys, errand goods or shells
const SKIP = new Set(['shard', 'ending', 'letter', 'bait', 'oldpick', 'newpick', 'pearl', 'oil', 'scroll', 'purse', 'cache', 'shells50', 'ore', 'mkey']);
RU.kitIds = function (Q) {
  const out = [];
  for (const st of HH.logic.solve(Q).order) for (const g of st.gives) if (!SKIP.has(g) && (!g.includes(':') || g.startsWith('el:')) && !g.startsWith('key')) out.push(g);
  return out;
};
RU.kit = function (Q) {
  for (const id of RU.kitIds(Q)) { try { HH.items.give(id); } catch (e) { /* an item that wants the world: left out */ } }
  const s = Gm.s;
  s.hp = s.maxHp; s.bombs = s.maxBombs; s.arrows = s.maxArrows; s.shells = 0;
  if (s.bottles) for (let i = 0; i < s.bottles.length; i++) s.bottles[i] = 'empty';
  Gm.msg = null;
};

// the arena: a hall in the final vault's colours, and its twin with pools for Brinehorn
QS.TEMPLATES.rushpool = ['____________', '_wwww__wwww_', '_wwww__wwww_', '____________', '_wwww__wwww_', '_wwww__wwww_', '____________'];
if (QS.SPECIAL_ROOMS) QS.SPECIAL_ROOMS.push('rushpool'); // (the rush's own: never drawn into a made vault)
// (the pool hall in the lake vault's colours, so its water is water: the final vault's would be lava-red)
RU.arena = (Q, pool) => ({ name: 'THE RUSH', short: 'RUSH', pal: pool ? 3 : (Q.vaults[9] && Q.vaults[9].pal) || 0, entry: [0, 0], rush: true, doors: [],
  rooms: { '0,0': { t: pool ? 'rushpool' : 'boss' } } });
RU.room = function (x) {
  const n = x ? N + 'pool' : N;
  Gm.vault = { n, def: Gm.Q.vaults[n], ret: null, cleared: {}, solved: {}, plan: {} };
  const r = D.makeRoom(n, 0, 0);
  for (const dir of Object.keys(r.doors)) { D.paintDoor(r, dir, '#', '#'); delete r.doors[dir]; } // no way out but the menu
  return r;
};

// ---------- a run ----------
RU.start = function (id) {
  const quest = +id[1], grand = id[2] === 'x';
  const save = Gm.newSave('RUSH', { quest, sword: 0 });
  HH.saves.slot = null;
  const Q = HH.saves.questFor(save);
  Q.vaults[N] = RU.arena(Q); Q.vaults[N + 'pool'] = RU.arena(Q, true);
  Gm.start(Q, save);
  Gm.rush = { id, quest, grand, list: RU.order(Q, grand), i: -1, f0: 0, fLast: 0, beaten: 0, phase: 'intro', t: 0, room: 0 };
  RU.kit(Q);
  Gm.area = 'dungeon'; Gm.cave = null; Gm.msg = null; Gm.sx = 0; Gm.sy = 0;
  const p = Gm.player; p.x = 120; p.y = 112; p.dir = 'up'; p.state = 'walk'; p.kb = null;
  Gm.enterRoom(RU.room(0));
  Gm.rush.f0 = Gm.s.frames;
  HH.setState('play');
  Gm.say(RU.NAME(grand) + '. ' + Gm.rush.list.length + ' FOES, ONE AFTER ANOTHER. THE CLOCK STARTS NOW.', { wait: false, hold: 120 });
};
RU.time = () => (Gm.rush ? Gm.s.frames - Gm.rush.f0 : 0);
RU.foe = () => Gm.ents.find(e => e.isEnemy && !e.dead && (e.def.boss || e.def.warden) && !e.def.bossPart);
RU.spawnNext = function () {
  const R = Gm.rush, f = R.list[R.i];
  const room = f.warden === 'brinehorn' ? 1 : 0;
  const v = Gm.Q.harder ? 1 : 0;
  const go = () => {
    if (f.warden) Gm.spawn(new HH.Enemy(QS.WARDENS[f.warden].enemy, v, 104, 32, { spawnT: 0, warden: f.warden }));
    else Gm.spawn(new HH.Enemy(f.boss, v, 176, 64, { spawnT: 0 }));
    R.phase = 'fight';
  };
  if (room !== R.room) {
    R.room = room; R.phase = 'move';
    Gm.fade(() => { const p = Gm.player; Gm.ents = []; Gm.enterRoom(RU.room(room)); p.x = 120; p.y = room ? 48 : 112; }, go);
  } else go();
};
// one foe down
RU.down = function () {
  const R = Gm.rush;
  if (!R || R.phase !== 'fight') return;
  for (const e of Gm.ents) if (e.def && e.def.bossPart) e.dead = true;
  R.beaten++; R.fLast = RU.time(); R.phase = 'between'; R.t = 0;
  if (R.beaten >= R.list.length) RU.finish();
};
RU.update = function () {
  const R = Gm.rush;
  if (!R || R.phase === 'over') return;
  R.t++;
  if (R.phase === 'intro' && R.t > 70) { R.i = 0; RU.spawnNext(); return; }
  if (R.phase === 'fight' && R.t > 30 && !RU.foe() && !Gm.transition) RU.down(); // (a foe that leaves no call)
  if (R.phase === 'between' && R.t === 50) {
    if (R.beaten % 3 === 0) { R.phase = 'rest'; RU.restWisp(); Gm.say('A REST. CATCH THE WISP TO MEND, THEN THE NEXT FOE COMES.', { wait: false, hold: 120 }); }
    else { R.i++; RU.spawnNext(); }
  }
  if (R.phase === 'rested' && R.t > 60) { R.i++; RU.spawnNext(); }
};
RU.restWisp = function () { Gm.spawn(new HH.Pickup(120, 72, 'wisp', { timed: false, rush: true })); };
RU.rest = function () {
  const R = Gm.rush, s = Gm.s;
  Gm.healing = s.maxHp; s.bombs = s.maxBombs; s.arrows = s.maxArrows;
  HH.sfx && HH.sfx('heart');
  R.phase = 'rested'; R.t = 0;
};
RU.finish = function () {
  const R = Gm.rush;
  R.phase = 'over';
  const r = { n: R.beaten, of: R.list.length, f: R.fLast, done: true };
  const first = !(RU.data().best[R.id] && RU.data().best[R.id].done);
  const best = RU.record(R.id, r);
  let card = null;
  if (first) { card = RU.CARD[R.id]; const d = RU.data(); if (!d.cards.includes(card)) { d.cards.push(card); RU.write(); } }
  Gm.after(90, () => HH.setState('rushend', { r, best, card, id: R.id }));
};
RU.fail = function () {
  const R = Gm.rush;
  R.phase = 'over';
  const r = { n: R.beaten, of: R.list.length, f: R.fLast, done: false };
  const best = R.beaten > 0 && RU.record(R.id, r);
  HH.setState('rushend', { r, best, card: null, id: R.id });
};
RU.end = function () { Gm.rush = null; Gm.vault = null; Gm.msg = null; Gm.dying = 0; };

// ---------- hooks into the game ----------
const bossDead0 = Gm.onBossDead;
Gm.onBossDead = function (e) { if (Gm.rush) { if (!(e.def && e.def.bossPart)) RU.down(); return; } return bossDead0.apply(this, arguments); };
const wardenDown0 = Gm.onWardenDown;
Gm.onWardenDown = function (e) { if (Gm.rush) { RU.down(); return; } return wardenDown0.apply(this, arguments); };
const collect0 = Gm.collect;
Gm.collect = function (pk) { if (Gm.rush && pk.rush) { pk.dead = true; RU.rest(); return; } return collect0.apply(this, arguments); };
const tick0 = Gm.areaTick;
Gm.areaTick = function () { if (tick0) tick0.apply(this, arguments); if (Gm.rush) RU.update(); };
const dying0 = Gm.updateDying;
Gm.updateDying = function () {
  if (!Gm.rush) return dying0.apply(this, arguments);
  Gm.dying++;
  const p = Gm.player; p.dir = ['down', 'left', 'up', 'right'][(Gm.dying >> 3) & 3]; p.inv = 0; p.state = 'walk';
  if (Gm.dying > 100) { Gm.dying = 0; RU.fail(); }
};
const label0 = Gm.areaLabel;
Gm.areaLabel = function () { return Gm.rush ? 'RUSH' : label0.apply(this, arguments); };
if (HH.audio && HH.audio.want) {
  const want0 = HH.audio.want;
  HH.audio.want = function () { return Gm.rush && Gm.rush.phase === 'fight' ? 'boss' : want0(); };
}
// the clock and the foe's name and strength, over the top of the hall
const overlay0 = Gm.drawOverlay;
Gm.drawOverlay = function (ctx, hy) {
  if (overlay0) overlay0.call(this, ctx, hy);
  const R = Gm.rush;
  if (!R) {
    if (HH.options.playTimer && Gm.s && !Gm.transition) { const c = RU.hms(Gm.s.frames); G.fillRect(ctx, 4, hy + 2, G.textW(c) + 6, 11, 'k'); G.text(ctx, c, 7, hy + 4, 'g1'); }
    return;
  }
  const t = R.phase === 'over' ? R.fLast : RU.time(), clock = RU.clock(t);
  const y = hy + 4;
  G.fillRect(ctx, 4, y - 2, 52, 11, 'k');
  G.text(ctx, clock, 8, y, 'w');
  const cnt = Math.min(R.beaten + 1, R.list.length) + '/' + R.list.length;
  G.fillRect(ctx, 252 - G.textW(cnt) - 6, y - 2, G.textW(cnt) + 6, 11, 'k');
  G.text(ctx, cnt, 252 - G.textW(cnt) - 2, y, 'y1');
  const e = R.phase === 'fight' && RU.foe();
  if (!e || Gm.transition) return;
  const name = RU.nameOf(R.list[R.i]), x = 64, w = 128;
  G.fillRect(ctx, x - 2, y - 2, w + 4, 11, 'k');
  G.text(ctx, name, x, y, 'y2');
  const bx = x + G.textW(name) + 6, bw = x + w - bx, k = Math.max(0, e.hp) / (e.maxHp || e.hp || 1);
  if (bw > 8) { G.fillRect(ctx, bx, y + 1, bw, 6, 'g4'); G.fillRect(ctx, bx + 1, y + 2, bw - 2, 4, 'k'); G.fillRect(ctx, bx + 1, y + 2, Math.round((bw - 2) * k), 4, k > 0.5 ? 'r2' : 'r1'); }
};
// a won quest opens its rush (in the ending, before Quest 1's file turns into Quest 2's)
if (HH.states.ending) {
  const enter0 = HH.states.ending.enter;
  HH.states.ending.enter = function () {
    const s = Gm.s;
    if (s && !s.custom && !Gm.rush) RU.unlock(s.quest === 2 ? 2 : 1);
    // the finish time: kept on the file, and carried onto Quest 2's fresh file
    if (s) { s.fin = Object.assign({}, s.fin); s.fin[s.custom ? 'cq' : s.quest === 2 ? 'q2' : 'q1'] = s.frames; }
    const r = enter0.apply(this, arguments);
    if (s && this.saved && this.saved !== s) { this.saved.fin = s.fin; if (HH.saves.slot !== null) HH.saves.write(HH.saves.slot, this.saved); }
    return r;
  };
}

// ---------- the menu: BOSS RUSH ----------
const I = () => HH.input;
const H = () => HH.hudH + 176;
HH.states.rushmenu = {
  enter() { this.sel = 0; this.t = 0; },
  rows() { return RU.list().concat(['back']); },
  update() {
    this.t++;
    if (HH.dialogOpen) return;
    const i = I(), n = this.rows().length;
    if (i.rep('down')) this.sel = i.clamp(this.sel, 1, n);
    if (i.rep('up')) this.sel = i.clamp(this.sel, -1, n);
    this.sel = i.step(this.sel, n);
    if ((i.pressed.B || i.pressed.start && this.rows()[this.sel] === 'back') && this.t > 6) { HH.setState('files'); return; }
    if (!(i.pressed.A || i.pressed.start) || this.t < 6) return;
    const r = this.rows()[this.sel];
    if (r === 'back') HH.setState('files'); else RU.start(r);
  },
  render() {
    const ctx = G.ctx, h = H();
    G.fillRect(ctx, 0, 0, 256, h, 'k');
    G.textC(ctx, 'BOSS RUSH', 128, 12, 'y1');
    const d = RU.data(), y0 = h > 200 ? 44 : 30, step = h > 200 ? 34 : 26;
    this.rows().forEach((r, k) => {
      const y = y0 + k * step, on = this.sel === k;
      if (on) G.text(ctx, '}', 14, y, 'y1');
      if (r === 'back') { G.text(ctx, 'BACK', 26, y, on ? 'w' : 'g2'); return; }
      G.text(ctx, 'QUEST ' + r[1] + ' ' + RU.NAME(r[2] === 'x'), 26, y, on ? 'w' : 'g3');
      const b = d.best[r], fights = r[2] === 'x' ? 14 : 9;
      const rec = b ? (b.done ? 'BEST ' + RU.clock(b.f) : b.n + ' OF ' + fights + '  ' + RU.clock(b.f)) : 'NO RECORD YET';
      G.text(ctx, rec, 34, y + 11, b && b.done ? 'y2' : 'g2');
      if (d.cards.includes(RU.CARD[r])) G.text(ctx, 'CARD WON', 252 - G.textW('CARD WON'), y + 11, 'b1');
    });
    G.textC(ctx, 'A FIXED KIT. A REST EVERY THIRD FIGHT.', 128, h - 24, 'g2');
  },
};
// at the end of a run: the result, then back to the menu
HH.states.rushend = {
  enter(a) { this.a = a; this.t = 0; },
  update() {
    this.t++;
    const i = I();
    if (this.t > 40 && (i.pressed.A || i.pressed.B || i.pressed.start)) { RU.end(); HH.setState('rushmenu'); }
  },
  render() {
    const ctx = G.ctx, h = H(), a = this.a, r = a.r;
    G.fillRect(ctx, 0, 0, 256, h, 'k');
    G.textC(ctx, 'QUEST ' + a.id[1] + ' ' + RU.NAME(a.id[2] === 'x'), 128, h * 0.2, 'y1');
    G.textC(ctx, r.done ? 'CLEARED' : 'OVERCOME', 128, h * 0.2 + 18, r.done ? 'w' : 'r2');
    G.textC(ctx, r.n + ' OF ' + r.of + ' FOES   ' + RU.clock(r.f), 128, h * 0.2 + 40, 'w');
    if (a.best) G.textC(ctx, 'A NEW RECORD!', 128, h * 0.2 + 58, 'y2');
    if (a.card && HH.cards.CARDS[a.card]) {
      G.textC(ctx, 'A CARD: ' + HH.cards.CARDS[a.card].name, 128, h * 0.2 + 80, 'b1');
      G.textC(ctx, 'IT JOINS THE CARDS OF EVERY FILE.', 128, h * 0.2 + 92, 'g2');
      if (HH.cards.drawCard) HH.cards.drawCard(ctx, a.card, 110, h * 0.2 + 104, 36, 46, { owner: 0 });
    }
    if (this.t > 40 && (this.t >> 5) & 1) G.textC(ctx, 'PRESS A', 128, h - 20, 'g3');
  },
};
if (HH.input && HH.input.NAV_STATES) { HH.input.NAV_STATES.add('rushmenu'); }

})(globalThis.HH = globalThis.HH || {});

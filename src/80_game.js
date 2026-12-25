// Game: play state, areas and rooms, flip-screen scrolling, entities, damage, HUD, message band.
(function (HH) {
'use strict';

const Gm = HH.game = {
  s: null, Q: null, ow: null, area: 'ow', room: null, sx: 0, sy: 0, player: null, ents: [], scroll: null,
  msg: null, frozen: false, diagonal: false, dying: 0,
};

Gm.newSave = function (name, opts) {
  opts = opts || {};
  return {
    v: 1, w: 3, vl: (HH.quests.VAULT_LAYOUT || {})[opts.quest || 1] || 1, name: name || 'WREN', quest: opts.quest || 1, custom: opts.custom || null,
    maxHp: 48, hp: 48, shells: 0, bombs: 0, maxBombs: 8, arrows: 0, maxArrows: 30, keys: {}, items: { sword: opts.sword === undefined ? 1 : opts.sword, shield: 1 },
    bSel: null, flags: {}, got: {}, visited: {}, deaths: 0, sx: null, sy: null, heartPieces: 0, potion: 0, frames: 0, shards: 0,
  };
};

Gm.start = function (Q, save) {
  Gm.Q = Q;
  Gm.s = save;
  Gm.owGone = {}; // overworld foes defeated this session (never saved)
  Gm.savedFrames = null;
  Gm.diagonal = !!HH.options.diagonal; Gm.freeMove = HH.options.diagonal === 'free';
  Gm.ow = HH.quests.overworld(Q);
  Gm.area = 'ow';
  Gm.sx = save.sx !== null && save.sx !== undefined ? save.sx : Q.start.sx;
  Gm.sy = save.sy !== null && save.sy !== undefined ? save.sy : Q.start.sy;
  Gm.player = new HH.Player(Q.start.x, Q.start.y);
  Gm.scroll = null; Gm.msg = null; Gm.dying = 0; Gm.frozen = false;
  Gm.enterRoom(Gm.makeRoom(Gm.sx, Gm.sy));
};

Gm.makeRoom = function (sx, sy) {
  const sc = Gm.ow.get(sx, sy);
  if (!sc) return null;
  const r = new HH.world.Room(sc.rows, sc.pal, { sx, sy, kind: 'ow', screen: sc });
  r.edgeSolid = false;
  return r;
};

Gm.enterRoom = function (room) {
  Gm.room = room;
  Gm.ents = [];
  if (room.kind === 'ow') Gm.s.visited['ow:' + room.sx + ',' + room.sy] = 1;
  Gm.spawnEnemies(room);
};

// Overworld foes you defeat stay gone for this session only: they are never saved, so loading a
// save brings every screen back. A screen's foes return once both 3 minutes of play have passed and
// 10 foes have fallen elsewhere since its last kill, or after 10 minutes whatever else happened.
Gm.OW_RETURN = { frames: 3 * 3600, kills: 10, maxFrames: 10 * 3600, visits: 4, visitFrames: 3600 };
Gm.owGoneFor = function (key) {
  const g = Gm.owGone && Gm.owGone[key];
  if (!g) return null;
  const R = Gm.OW_RETURN, dt = Gm.s.frames - g.t, dk = (Gm.kills || 0) - g.k;
  if ((dt >= R.frames && dk >= R.kills) || dt >= R.maxFrames) { delete Gm.owGone[key]; return null; }
  // a screen you keep walking through gets one foe back sooner: every 4th visit, 1 minute or more after the last kill
  g.v = (g.v || 0) + 1;
  if (g.v >= R.visits && dt >= R.visitFrames) { const k = Object.keys(g.idx)[0]; if (k !== undefined) delete g.idx[k]; g.v = 0; g.t = Gm.s.frames; }
  return g.idx;
};
Gm.spawnEnemies = function (room) {
  const sc = room.screen;
  if (!sc || !sc.enemies) return;
  const p = Gm.player;
  const used = new Set();
  const key = room.kind === 'ow' ? room.sx + ',' + room.sy : null, gone = key ? Gm.owGoneFor(key) : null;
  let idx = -1;
  for (const en0 of sc.enemies) {
    idx++;
    if (gone && gone[idx]) continue;
    // Expanded: some throwers are Thornbow archers instead (a fixed rule per screen)
    const en = HH.archerSwap ? Object.assign({}, en0, { type: HH.archerSwap(en0.type, room.sx, room.sy, idx) }) : en0;
    if (en.type === 'sleep') { Gm.placeSleeper(room, en, key, idx); continue; }
    const spot = Gm.randomTile((ch, tx, ty) => {
      if (HH.world.tt(ch).solid || HH.world.tt(ch).trig || used.has(tx + ',' + ty)) return false;
      if (tx < 2 || ty < 2 || tx > 13 || ty > 8) return false;
      return Math.abs(tx * 16 - p.x) + Math.abs(ty * 16 - p.y) > 56;
    });
    if (!spot) continue;
    used.add(spot[0] + ',' + spot[1]);
    const e = new HH.Enemy(en.type, en.v, spot[0] * 16, spot[1] * 16);
    e.spawnT = 12 + HH.grand.int(20);
    if (key) { e.owKey = key; e.owIdx = idx; }
    if (Gm.onSpawnEnemy) Gm.onSpawnEnemy(e, room); // elemental Thornbows (89_elements.js)
    Gm.spawn(e);
  }
};

// Stonesleepers rest as statues; touching one wakes it.
Gm.placeSleeper = function (room, en, key, idx) {
  // never beside a door or a hidden stair (the hero steps out there and must not be walled in)
  // nor on or beside a hatch, a grate, thin ground or a heart piece
  const info = (room.screen && room.screen.info) || {}, doors = (info.doors || []).slice();
  for (const k of ['hatch', 'grate', 'thin', 'piece']) if (info[k]) doors.push({ x: info[k].x, y: info[k].y, w: 1 });
  const nearDoor = (tx, ty) => doors.some(d => tx >= d.x - 1 && tx <= d.x + (d.w || 1) && ty >= d.y - 1 && ty <= d.y + 2);
  const spot = Gm.randomTile((ch, tx, ty) => ch === '.' && tx >= 3 && tx <= 12 && ty >= 3 && ty <= 7 && room.get(tx, ty + 1) === '.' && room.get(tx, ty - 1) === '.' && !nearDoor(tx, ty));
  if (!spot) return;
  room.set(spot[0], spot[1], 'Y');
  room.sleepers = room.sleepers || [];
  room.sleepers.push({ tx: spot[0], ty: spot[1], v: en.v, key, idx });
};

Gm.randomTile = function (pred) {
  const r = Gm.room;
  const cands = [];
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) if (pred(r.get(tx, ty), tx, ty)) cands.push([tx, ty]);
  return cands.length ? cands[HH.grand.int(cands.length)] : null;
};

Gm.spawn = function (e) { Gm.ents.push(e); return e; };
// Expanded: the swap key moves the B slot to the next item you own, in inventory order.
Gm.swapItem = function () {
  const IT = HH.items, own = IT.BSLOTS.filter(id => IT.owned(id));
  if (own.length < 2) return false;
  Gm.s.bSel = own[(own.indexOf(Gm.s.bSel) + 1) % own.length];
  HH.sfx && HH.sfx('select');
  return true;
};
// The pause menu can open now (not mid-scroll, mid-message, dying or in a fade).
Gm.canPause = function () { return !!Gm.s && !Gm.dying && !Gm.scroll && !Gm.transition && !Gm.msg; };
// Unsaved progress: savedFrames is the play time at the last save or load (null: never saved).
Gm.unsaved = function () { return !Gm.s || Gm.savedFrames == null || Gm.s.frames - Gm.savedFrames > 300; };
Gm.blockedByEnt = function () { return false; };

// ---------- damage, drops, pickups ----------
HH.HURT_INV = 80; // ~1.33 s of invincibility after a hit (playtest feedback)
Gm.hurtPlayer = function (dmg, sx, sy) {
  const p = Gm.player, s = Gm.s;
  if (p.inv > 0 || Gm.dying || Gm.scroll) return;
  const ring = s.items.ring || 0;
  dmg = Math.max(1, dmg >> ring);
  if (Gm.Q && Gm.Q.damageMul) dmg = Math.round(dmg * Gm.Q.damageMul);
  s.hp = Math.max(0, s.hp - dmg);
  p.inv = HH.HURT_INV;
  if (p.state === 'attack' || p.state === 'charge' || p.state === 'spin') p.state = 'walk';
  const dx = p.x + 8 - sx, dy = p.y + 8 - sy;
  if (Math.abs(dx) > Math.abs(dy)) p.kb = { dx: Math.sign(dx) || 1, dy: 0, t: 8 }; else p.kb = { dx: 0, dy: Math.sign(dy) || 1, t: 8 };
  HH.sfx && HH.sfx('hurt');
  HH.input.vibrate(30);
  if (s.hp <= 0) Gm.die();
};

Gm.heal = function (amt) { const s = Gm.s; s.hp = Math.min(s.maxHp, s.hp + amt); };

Gm.onEnemyKilled = function (e) {
  Gm.kills = (Gm.kills || 0) + 1;
  if (e.owKey && Gm.owGone) { // remembered for this session; the return clock restarts at each kill
    const g = Gm.owGone[e.owKey] || (Gm.owGone[e.owKey] = { idx: {}, t: 0, k: 0 });
    g.idx[e.owIdx] = 1; g.t = Gm.s.frames; g.k = Gm.kills; g.v = 0;
  }
  if (e.noDrop) return;
  const r = HH.grand();
  let kind = null;
  // shells were too plentiful (user, 2026-12-19): one shell 20% (was 27%), a five every 25th kill (was 10th)
  if (r < 0.42) kind = null;
  else if (r < 0.62) kind = 'shell';
  else if (r < 0.76) kind = 'heart';
  else if (r < 0.84) kind = Gm.s.items.bombs ? 'bomb' : 'shell';
  else if (r < 0.9) kind = 'shell5';
  else if (r >= 0.91 && r < 0.92) kind = 'wisp'; // 1% (F1: wisps grew far stronger; was 2%)
  if (Gm.kills % 25 === 0) kind = 'shell5';
  if (kind !== 'wisp' && Gm.statusDrop && Gm.statusDrop()) kind = 'heart'; // poisoned or burning: hearts come oftener (89_herostatus.js)
  // Thornbow archers usually drop arrows. As a safety net, anything may drop them
  // while you hold the bow with none left.
  {
    const s = Gm.s, sling = e.type === 'archer';
    if (sling && r < 0.6) kind = 'arrows';
    else if (!sling && s.items.bow && !(s.arrows > 0) && r >= 0.76 && r < 0.84) kind = 'arrows';
  }
  if (kind) Gm.spawn(new HH.Pickup(Math.round(e.x), Math.round(e.y), kind));
};

Gm.collect = function (pk) {
  const s = Gm.s;
  pk.dead = true;
  switch (pk.kind) {
    case 'shell': s.shells = Math.min(999, s.shells + 1); HH.sfx && HH.sfx('shell'); break;
    case 'shell5': s.shells = Math.min(999, s.shells + 5); HH.sfx && HH.sfx('shell'); break;
    case 'heart': Gm.heal(16); HH.sfx && HH.sfx('heart'); break;
    case 'wisp': Gm.heal(48); HH.sfx && HH.sfx('heart'); break;
    case 'bomb': s.bombs = Math.min(s.maxBombs, s.bombs + 4); HH.sfx && HH.sfx('item'); break;
    case 'arrows': HH.items.addArrows(5); HH.sfx && HH.sfx('item'); break;
    default: if (Gm.collectSpecial) Gm.collectSpecial(pk);
  }
};

Gm.die = function () {
  Gm.dying = 1;
  Gm.s.deaths++;
  HH.sfx && HH.sfx('die');
};

// ---------- update ----------
Gm.update = function () {
  const s = Gm.s;
  s.frames++;
  if (Gm.msg && Gm.updateMsg()) return;
  if (Gm.dying) { Gm.updateDying(); return; }
  if (Gm.scroll) { Gm.updateScroll(); return; }
  if (Gm.transition) { Gm.updateTransition(); return; }
  const p = Gm.player;
  p.update();
  for (const e of Gm.ents) if (!e.dead) e.update();
  // pickups touched by the player
  const hb = p.hitbox();
  for (const e of Gm.ents) if (e instanceof HH.Pickup && !e.dead && HH.overlap(hb, e.box()) && !e.price && !e.shop) Gm.collect(e);
  Gm.ents = Gm.ents.filter(e => !e.dead);
  if (Gm.dying) return;
  Gm.checkSleepers();
  if (Gm.checkTriggers) Gm.checkTriggers();
  if (Gm.area === 'ow') Gm.checkEdges();
};

Gm.checkSleepers = function () {
  const r = Gm.room, p = Gm.player;
  if (!r.sleepers || !r.sleepers.length) return;
  const f = p.feet();
  const [dx, dy] = HH.DIRS[p.dir];
  const probe = { x: f.x + dx * 2, y: f.y + dy * 2, w: f.w, h: f.h };
  r.sleepers = r.sleepers.filter(sl => {
    if (!HH.overlap(probe, { x: sl.tx * 16, y: sl.ty * 16, w: 16, h: 16 }) || !p.moving) return true;
    r.set(sl.tx, sl.ty, '.');
    Gm.spawn(new HH.Enemy('sleep', sl.v, sl.tx * 16, sl.ty * 16, { spawnT: 0, owKey: sl.key || null, owIdx: sl.idx }));
    return false;
  });
};

Gm.checkEdges = function () {
  const p = Gm.player;
  const has = (dx, dy) => !!Gm.ow.get(Gm.sx + dx, Gm.sy + dy);
  if (p.x < 0 && !has(-1, 0)) p.x = 0;
  if (p.x > 240 && !has(1, 0)) p.x = 240;
  if (p.y < 0 && !has(0, -1)) p.y = 0;
  if (p.y > 160 && !has(0, 1)) p.y = 160;
  if (p.x < -3) Gm.beginScroll(-1, 0);
  else if (p.x > 243) Gm.beginScroll(1, 0);
  else if (p.y < -3) Gm.beginScroll(0, -1);
  else if (p.y > 163) Gm.beginScroll(0, 1);
};

Gm.beginScroll = function (dx, dy, toRoom) {
  const p = Gm.player;
  const to = toRoom || (Gm.area === 'ow' ? Gm.makeRoom(Gm.sx + dx, Gm.sy + dy) : null);
  if (!to) return;
  const nx = dx > 0 ? 0 : dx < 0 ? 240 : p.x;
  const ny = dy > 0 ? 0 : dy < 0 ? 160 : p.y;
  Gm.scroll = { dx, dy, t: 0, dur: dx ? 64 : 44, from: Gm.room, to, ox: p.x, oy: p.y, nx, ny };
  Gm.ents = Gm.ents.filter(e => e.keepOnScroll);
};

Gm.updateScroll = function () {
  const s = Gm.scroll;
  s.t++;
  Gm.player.anim++;
  if (s.t >= s.dur) {
    Gm.sx += s.dx; Gm.sy += s.dy;
    if (Gm.onRoomMove) Gm.onRoomMove(s.dx, s.dy);
    Gm.player.x = s.nx; Gm.player.y = s.ny;
    Gm.scroll = null;
    Gm.enterRoom(s.to);
  }
};

Gm.updateDying = function () {
  Gm.dying++;
  const p = Gm.player;
  p.dir = ['down', 'left', 'up', 'right'][(Gm.dying >> 3) & 3];
  p.inv = 0; p.state = 'walk';
  if (Gm.dying > 100) { Gm.dying = 0; HH.setState('gameover'); }
};

// ---------- message band ----------
// say(text, {wait: true}) shows typewriter text; waits for A when wait is set.
Gm.say = function (text, opts) {
  opts = opts || {};
  Gm.msg = { lines: HH.gfx.wrap(text, 40), n: 0, t: 0, wait: opts.wait !== false, done: opts.done || null, hold: opts.hold || 0, lock: !!opts.lock };
};
Gm.updateMsg = function () {
  const m = Gm.msg;
  const total = m.lines.join('').length;
  m.t++;
  if (m.n < total) {
    m.n += (HH.input.held.A || HH.input.held.B) ? 3 : 1;
    if ((m.t & 3) === 0) HH.sfx && HH.sfx('text');
    return m.wait;
  }
  if (!m.wait) {
    if (m.hold && m.t > m.hold + total) { Gm.msg = null; if (m.done) m.done(); }
    return false;
  }
  if (HH.input.pressed.A || HH.input.pressed.B || HH.input.pressed.start) {
    Gm.msg = null;
    if (m.done) m.done();
  }
  return true;
};

// ---------- rendering ----------
Gm.render = function () {
  const ctx = HH.gfx.ctx;
  const hy = HH.hudH;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 256, hy + 176);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, hy, 256, 176); ctx.clip();
  const s = Gm.scroll;
  const p = Gm.player;
  if (s) {
    const k = s.t / s.dur;
    const px = Math.round(k * (s.dx ? 256 : 0)) * s.dx, py = Math.round(k * (s.dy ? 176 : 0)) * s.dy;
    ctx.drawImage(s.from.canvas(HH.frame), -px, hy - py);
    ctx.drawImage(s.to.canvas(HH.frame), -px + s.dx * 256, hy - py + s.dy * 176);
    // foes placed ahead of time stand in the room that scrolls in
    if (s.to.preEnts) for (const e of s.to.preEnts) e.draw(ctx, -px + s.dx * 256, hy - py + s.dy * 176);
    const ox = p.x, oy = p.y;
    p.x = s.ox + (s.nx - s.ox) * k; p.y = s.oy + (s.ny - s.oy) * k;
    p.draw(ctx, 0, hy);
    p.x = ox; p.y = oy;
  } else {
    ctx.drawImage(Gm.room.canvas(HH.frame), 0, hy);
    if (Gm.drawRoomExtras) Gm.drawRoomExtras(ctx, hy);
    for (const e of Gm.ents) if (e.drawBelow) e.draw(ctx, 0, hy);
    for (const e of Gm.ents) if (!e.drawBelow && !e.drawAbove) { if (e.fogA !== undefined && HH.fog) HH.fog.drawEnt(e, ctx, 0, hy); else e.draw(ctx, 0, hy); } // fog fades far foes (90_fog.js)
    if (Gm.dying > 60) { /* fade */ }
    p.draw(ctx, 0, hy);
    p.drawSword(ctx, 0, hy);
    for (const e of Gm.ents) if (e.drawAbove) { if (e.fogA !== undefined && HH.fog) HH.fog.drawEnt(e, ctx, 0, hy); else e.draw(ctx, 0, hy); }
    if (Gm.drawOverlay) Gm.drawOverlay(ctx, hy);
  }
  if (Gm.dying > 40) { ctx.globalAlpha = Math.min(0.8, (Gm.dying - 40) / 60); HH.gfx.fillRect(ctx, 0, hy, 256, 176, 'r4'); ctx.globalAlpha = 1; p.draw(ctx, 0, hy); }
  if (Gm.transition) Gm.drawTransition(ctx, hy);
  ctx.restore();
  if (hy > 0) Gm.drawHud(ctx, 0); else Gm.drawCompactHud(ctx);
  Gm.drawMsg(ctx, hy);
  if (HH.debug) Gm.drawDebug(ctx, hy);
};

Gm.drawHearts = function (ctx, x, y, perRow) {
  const s = Gm.s, g = HH.gfx;
  const n = s.maxHp / 16;
  // heart pieces toward the next heartstone: an empty heart filled a quarter at a time
  if (s.pieces > 0 && n < 16) {
    const hx = x + (n % perRow) * 8, hy = y + Math.floor(n / perRow) * 9;
    g.text(ctx, '&', hx, hy, 'g4');
    for (let q = 0; q < s.pieces; q++) { ctx.save(); ctx.beginPath(); ctx.rect(q & 1 ? hx + 3 : hx - 1, hy + (q >> 1) * 4 - (q >> 1 ? 0 : 1), q & 1 ? 5 : 4, q >> 1 ? 5 : 5); ctx.clip(); g.text(ctx, '&', hx, hy, 'r1'); ctx.restore(); }
  }
  for (let i = 0; i < n; i++) {
    const v = HH.clamp(s.hp - i * 16, 0, 16);
    const hx = x + (i % perRow) * 8, hy = y + Math.floor(i / perRow) * 9;
    g.text(ctx, '&', hx, hy, 'g4');
    if (v >= 16) g.text(ctx, '&', hx, hy, 'r2');
    else if (v > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(hx, hy, v >= 8 ? 3 : 2, 8); ctx.clip(); g.text(ctx, '&', hx, hy, 'r2'); ctx.restore();
    }
  }
};

// On the keyboard the A and B slots are labelled with their keys (up to 5 letters), not the pad letters
Gm.slotKey = function (label) {
  const I = HH.input;
  if (!I || !I.usingKeys()) return null;
  const k = I.caps(label)[0];
  return k ? k.slice(0, 5) : null;
};
Gm.drawHud = function (ctx) {
  const g = HH.gfx, s = Gm.s;
  g.fillRect(ctx, 0, 0, 256, 64, 'k');
  Gm.drawMinimap(ctx, 12, 14);
  // counters
  g.draw(ctx, 'shell', 84, 10, 'shell');
  g.text(ctx, 'X' + String(s.shells).padStart(3, '0'), 98, 14, 'w');
  g.draw(ctx, 'key', 84, 24, 'key');
  g.text(ctx, 'X' + String(Gm.keyCount ? Gm.keyCount() : 0).padStart(2, '0'), 98, 28, 'w');
  g.draw(ctx, 'bomb', 84, 38, 'blue');
  g.text(ctx, 'X' + String(s.bombs).padStart(2, '0'), 98, 42, 'w');
  // item slots
  const slot = (x, label, item) => {
    g.fillRect(ctx, x, 14, 22, 30, 'g4'); g.fillRect(ctx, x + 1, 15, 20, 28, 'k');
    const key = Gm.slotKey(label);
    if (key) { const w = g.tinyW(key) + 4; g.frame(ctx, x + 11 - (w >> 1), 8, w, 9, label === 'A' ? 't1' : 'p1'); g.tiny(ctx, key, x + 13 - (w >> 1), 10, label === 'A' ? 't1' : 'p1'); }
    else { g.fillRect(ctx, x + 7, 9, 8, 8, 'k'); g.text(ctx, label, x + 8, 9, 't1'); }
    if (item && HH.items) HH.items.drawIcon(ctx, item, x + 3, 22);
  };
  slot(134, 'B', s.bSel);
  Gm.drawAmmo(ctx, 134);
  slot(160, 'A', s.items.sword ? 'sword' + s.items.sword : null);
  g.text(ctx, Gm.areaLabel ? Gm.areaLabel() : '', 188, 10, 'g2');
  Gm.drawHearts(ctx, 188, 26, 8);
};
// The arrow count while the bow is selected: a small arrow and the number (red at none left)
Gm.drawArrowCount = function (ctx, x, y) {
  const g = HH.gfx, s = Gm.s, n = String(s.arrows || 0), col = s.arrows > 0 ? 'w' : 'r2';
  g.fillRect(ctx, x + 1, y, 1, 1, col); g.fillRect(ctx, x, y + 1, 3, 1, col); // head
  g.fillRect(ctx, x + 1, y + 2, 1, 4, 'y2'); // shaft
  g.fillRect(ctx, x, y + 5, 1, 2, 'y2'); g.fillRect(ctx, x + 2, y + 5, 1, 2, 'y2'); // fletching
  g.text(ctx, n, x + 5, y, col);
  return 5 + g.textW(n);
};
// under the B slot of the full HUD, centred
Gm.drawAmmo = function (ctx, x) {
  const s = Gm.s;
  if (s.bSel !== 'bow') return;
  const w = 5 + HH.gfx.textW(String(s.arrows || 0));
  Gm.drawArrowCount(ctx, Math.round(x + 11 - w / 2), 47);
};
// phone landscape: hearts and shells top left; bombs (and in a vault its keys) top right, the same icons as the
// full HUD, each side on a faint dark backing so it reads over any ground; the B item's ammo and the blade's
// oil below the bombs (rows at Gm.COMPACT_Y, drawn by 89_pods.js and 89_swordoil.js)
Gm.COMPACT_Y = [19, 29];
Gm.drawCompactHud = function (ctx) {
  const g = HH.gfx, s = Gm.s;
  const shade = (x, y, w, h) => { ctx.globalAlpha = 0.5; g.fillRect(ctx, x, y, w, h, 'k'); ctx.globalAlpha = 1; };
  const sh = String(s.shells), hw = Math.min(16, (s.maxHp || 48) / 16 + (s.pieces > 0 ? 1 : 0)) * 8; // hearts (and a part-filled one)
  shade(1, 1, Math.max(hw + 6, 18 + g.textW(sh)), 29);
  Gm.drawHearts(ctx, 4, 3, 16);
  g.draw(ctx, 'shell', 0, 15, 'shell'); g.text(ctx, sh, 14, 19, 'y2');
  // the right side: bombs, a vault's keys before them; rows below for arrows, pods and oil
  const k = Gm.vault ? String(Gm.keyCount ? Gm.keyCount() : 0) : null, b = String(s.bombs);
  const w = (k ? 18 + g.textW(k) : 0) + 14 + g.textW(b) + 4, x0 = 255 - w;
  const rows = (s.bSel === 'bow' || (s.bSel === 'bombs' && HH.pods && HH.pods.equipped && HH.pods.equipped()) ? 1 : 0) + (HH.oils && HH.oils.on && HH.oils.on() ? 1 : 0);
  shade(x0, 1, w, 15); if (rows) shade(216, 17, 39, rows * 10 + 1);
  let x = x0 + 2;
  if (k) { g.draw(ctx, 'key', x - 4, 0, 'key'); g.text(ctx, k, x + 10, 4, 'w'); x += 18 + g.textW(k); }
  g.draw(ctx, 'bomb', x - 4, 0, 'blue'); g.text(ctx, b, x + 10, 4, 'w');
  if (s.bSel === 'bow') Gm.drawArrowCount(ctx, 220, Gm.COMPACT_Y[0]);
};

Gm.drawMinimap = function (ctx, x, y) {
  const g = HH.gfx;
  if (Gm.area !== 'ow' && Gm.drawDungeonMap) { Gm.drawDungeonMap(ctx, x, y); return; }
  const M = Gm.Q.macro;
  g.fillRect(ctx, x - 1, y - 1, 66, 34, 'g4');
  const cw = Math.max(1, (64 / M.cols) | 0), ch = Math.max(1, (32 / M.rows) | 0);
  const BC = { meadow: 'l2', forest: 'l3', highland: 's3', graveyard: 'v2', lake: 'b2', desert: 's2', volcano: 'r3', summit: 'n2', swamp: 't3' };
  for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) {
    const seen = Gm.s.visited['ow:' + sx + ',' + sy];
    g.fillRect(ctx, x + sx * cw, y + sy * ch, cw, ch, seen ? BC[M.biome[sy][sx]] : 'g3');
  }
  if ((HH.frame >> 4) & 1 || Gm.area !== 'ow') g.fillRect(ctx, x + Gm.sx * cw + (cw > 2 ? 1 : 0), y + Gm.sy * ch + (ch > 2 ? 1 : 0), Math.min(2, cw), Math.min(2, ch), 'w');
};

Gm.drawMsg = function (ctx, hy) {
  const g = HH.gfx;
  const land = HH.layout.mode === 'landscape';
  const m = land ? ctx : g.mctx;
  const oy = land ? hy + 176 - 34 : 0;
  if (!land) g.fillRect(m, 0, 0, 256, 32, 'k');
  if (!Gm.msg) return;
  if (land) { g.fillRect(m, 0, oy, 256, 34, 'k'); }
  let left = Gm.msg.n;
  Gm.msg.lines.slice(0, 3).forEach((ln, i) => {
    const part = ln.slice(0, Math.max(0, left)); left -= ln.length;
    g.text(m, part, 8, oy + 2 + i * 10, 'w');
  });
  const total = Gm.msg.lines.join('').length;
  if (Gm.msg.wait && Gm.msg.n >= total && (HH.frame >> 4) & 1) g.text(m, '~', 244, oy + 22, 't1');
};

Gm.drawDebug = function (ctx, hy) {
  const p = Gm.player, g = HH.gfx;
  const lines = [
    `${Gm.area} S ${Gm.sx},${Gm.sy} T ${Math.floor((p.x + 8) / 16)},${Math.floor((p.y + 12) / 16)} E${Gm.ents.length}`,
    `P ${p.x.toFixed(1)},${p.y.toFixed(1)} ${HH.perf.fps}FPS ${HH.perf.avg.toFixed(2)}MS`,
  ];
  ctx.globalAlpha = 0.7; g.fillRect(ctx, 0, hy, 256, 22, 'k'); ctx.globalAlpha = 1;
  lines.forEach((l, i) => g.text(ctx, l, 2, hy + 2 + i * 10, 'y1'));
};

let keysTipShown = false;
HH.states.play = {
  enter(from) {
    // the first time play starts on a keyboard, a short reminder of the keys
    if (keysTipShown || !HH.hasDOM || /[?&]manual/.test(location.search) || !HH.input.usingKeys()) return;
    keysTipShown = true;
    Gm.after(50, () => {
      if (Gm.msg || HH.stateName !== 'play') return;
      Gm.say('KEYS: ' + HH.input.controlsHelp({ lens: Gm.s.items.lens }).map(([k, w]) => k + ' ' + w).join(', ') + '.', { wait: false, hold: 200 });
    });
  },
  update() {
    if (HH.input.pressed.start && !Gm.msg && !Gm.scroll && !Gm.dying && !Gm.transition && HH.states.menu) { HH.setState('menu'); return; }
    Gm.update();
  },
  render() { Gm.render(); },
};

HH.states.gameover = {
  enter() { this.sel = 0; this.t = 0; },
  update() {
    this.t++;
    const I = HH.input;
    const opts = this.options();
    if (I.rep('down')) this.sel = I.clamp(this.sel, 1, opts.length);
    if (I.rep('up')) this.sel = I.clamp(this.sel, -1, opts.length);
    this.sel = I.step(this.sel, opts.length);
    if (I.pressed.A && this.t > 30) opts[this.sel][1]();
  },
  options() {
    return [
      ['CONTINUE', () => { Gm.respawn(); HH.setState('play'); }],
      ['SAVE AND QUIT', () => { if (HH.saves) HH.saves.saveCurrent(); HH.setState('title'); }],
    ];
  },
  render() {
    const ctx = HH.gfx.ctx, g = HH.gfx, h = HH.hudH + 176;
    g.fillRect(ctx, 0, 0, 256, h, 'k');
    g.textC(ctx, 'YOU WERE OVERCOME', 128, h / 2 - 40, 'r2');
    this.options().forEach((o, i) => g.textC(ctx, (i === this.sel ? '} ' : '  ') + o[0], 128, h / 2 + i * 14, i === this.sel ? 'w' : 'g2'));
    if (HH.layout.mode !== 'landscape') g.fillRect(g.mctx, 0, 0, 256, 32, 'k');
  },
};

Gm.respawn = function () {
  const s = Gm.s;
  s.hp = Math.max(48, Math.min(s.maxHp, 48));
  if (Gm.respawnHook) { Gm.respawnHook(); return; }
  Gm.area = 'ow';
  Gm.sx = Gm.Q.start.sx; Gm.sy = Gm.Q.start.sy;
  Gm.player = new HH.Player(Gm.Q.start.x, Gm.Q.start.y);
  Gm.enterRoom(Gm.makeRoom(Gm.sx, Gm.sy));
};

})(globalThis.HH = globalThis.HH || {});
// Debug/test helper: jump to an overworld screen.
(function (HH) {
HH.game.teleport = function (sx, sy, x, y) {
  const G = HH.game;
  G.area = 'ow'; G.sx = sx; G.sy = sy; G.scroll = null; G.transition = null; G.msg = null; G.cave = null; G.healing = 0;
  G.room = G.makeRoom(sx, sy);
  G.player.x = x === undefined ? 120 : x; G.player.y = y === undefined ? 96 : y;
  if (x === undefined) G.placePlayerSafe();
  G.enterRoom(G.room);
};
})(globalThis.HH);

// Move the player to the nearest open 16px cell (used after teleports and respawns).
HH.game.placePlayerSafe = function () {
  const G = HH.game, p = G.player, r = G.room;
  let best = null, bd = 1e9;
  for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) {
    if (HH.world.boxSolid(r, tx * 16 + 1, ty * 16 + 8, 14, 8) || HH.world.tt(r.get(tx, ty)).trig) continue;
    const d = Math.abs(tx * 16 - p.x) + Math.abs(ty * 16 - p.y);
    if (d < bd) { bd = d; best = [tx * 16, ty * 16]; }
  }
  if (best) { p.x = best[0]; p.y = best[1]; }
};

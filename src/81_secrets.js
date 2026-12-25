// Overworld secrets and gates: persistent tile changes, bombable walls, burnable bushes,
// pushable graves and boulders, ladder and raft crossings, the Gull Horn, doors and transitions.
(function (HH) {
'use strict';
const Gm = HH.game;
const P = HH.Player.prototype;

// ---------- persistent tile overrides: s.flags['o:sx,sy'] = {index: char} ----------
Gm.ovKey = (sx, sy) => 'o:' + sx + ',' + sy;
const makeRoom0 = Gm.makeRoom;
Gm.makeRoom = function (sx, sy) {
  const r = makeRoom0(sx, sy);
  if (!r) return r;
  const ov = Gm.s.flags[Gm.ovKey(sx, sy)];
  if (ov) { for (const [i, ch] of Object.entries(ov)) r.t[+i] = ch; r.dirty = true; r.anim = r.t.some(c => HH.world.tt(c).anim); }
  return r;
};
// Change a tile in the current room; persist it for overworld screens when asked.
Gm.setTile = function (tx, ty, ch, persist) {
  const r = Gm.room;
  r.set(tx, ty, ch);
  if (persist && r.kind === 'ow') {
    const k = Gm.ovKey(r.sx, r.sy);
    (Gm.s.flags[k] = Gm.s.flags[k] || {})[ty * 16 + tx] = ch;
  }
};
Gm.groundCh = function () { const b = Gm.room.screen && Gm.room.screen.biome; return b === 'desert' ? ',' : '.'; };
Gm.doors = function () { const sc = Gm.room.screen; return (sc && sc.info && sc.info.doors) || []; };
Gm.doorAt = function (tx, ty) { return Gm.doors().find(d => ty === d.y && tx >= d.x && tx < d.x + (d.w || 1)) || null; };
Gm.secret = function () { HH.sfx && HH.sfx('secret'); };

// ---------- bombs ----------
Gm.bombAt = function (cx, cy) {
  const r = Gm.room;
  if (Gm.area === 'ow') {
    for (const d of Gm.doors()) {
      if (d.hidden !== 'bomb' || r.get(d.x, d.y) === 'D') continue;
      if (Math.hypot(d.x * 16 + 8 - cx, d.y * 16 + 8 - cy) < 30) { Gm.setTile(d.x, d.y, 'D', true); Gm.secret(); }
    }
  }
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const ch = r.get(tx, ty);
    if (HH.world.tt(ch).bomb && Math.hypot(tx * 16 + 8 - cx, ty * 16 + 8 - cy) < 28) {
      Gm.setTile(tx, ty, Gm.area === 'ow' ? Gm.groundCh() : '_', true); HH.puff(tx * 16, ty * 16); Gm.secret();
    }
  }
  if (Gm.bombHook) Gm.bombHook(cx, cy);
};

// ---------- fire ----------
Gm.burnAt = function (tx, ty) {
  const ch = Gm.room.get(tx, ty);
  if (ch === 'b' && Gm.area === 'ow') {
    const d = Gm.doorAt(tx, ty);
    if (d && d.hidden === 'burn') { Gm.setTile(tx, ty, 'S', true); HH.puff(tx * 16, ty * 16); Gm.secret(); }
  } else if (ch === 'H') {
    Gm.setTile(tx, ty, Gm.groundCh(), true); HH.puff(tx * 16, ty * 16); Gm.secret();
  }
  if (Gm.burnHook) Gm.burnHook(tx, ty);
};

// ---------- pushing ----------
class PushAnim extends HH.Ent {
  constructor(tx, ty, dx, dy, ch) { super(tx * 16, ty * 16); this.tx = tx; this.ty = ty; this.dx = dx; this.dy = dy; this.ch = ch; this.drawBelow = true; }
  update() {
    this.t++;
    this.x += this.dx; this.y += this.dy;
    if (this.t >= 16) {
      this.dead = true;
      const r = Gm.room, i = (this.ty + this.dy) * 16 + this.tx + this.dx;
      if (r.hidden) { delete r.hidden[i]; r.dirty = true; }
      r.set(this.tx + this.dx, this.ty + this.dy, this.ch);
    }
  }
  draw(ctx, ox, oy) {
    const cv = HH.gfx.tile(HH.world.tt(this.ch).k, Gm.room.pal, 0, 0);
    if (cv) ctx.drawImage(cv, Math.round(this.x + ox), Math.round(this.y + oy));
  }
}
Gm.PushAnim = PushAnim;
Gm.pushable = function (ch, tx, ty) {
  const s = Gm.s;
  if (Gm.pushHook) { const r = Gm.pushHook(ch, tx, ty); if (r !== undefined) return r; }
  if (Gm.area !== 'ow') return false;
  const d = Gm.doorAt(tx, ty);
  if (ch === 'G') return !!(d && d.hidden === 'push');
  if (ch === 'O') return !!s.items.bracer;
  return false;
};
Gm.checkPush = function () {
  const p = Gm.player;
  if (p.state !== 'walk' || !p.moving) { p.pushT = 0; p.lastPos = null; return; }
  const same = p.lastPos && Math.abs(p.lastPos[0] - p.x) < 0.01 && Math.abs(p.lastPos[1] - p.y) < 0.01;
  p.lastPos = [p.x, p.y];
  if (!same) { p.pushT = 0; return; }
  p.pushT = (p.pushT || 0) + 1;
  if (p.pushT < 14) return;
  const [dx, dy] = HH.DIRS[p.dir];
  const f = p.feet();
  const tx = Math.floor((f.x + f.w / 2 + dx * 9) / 16), ty = Math.floor((f.y + f.h / 2 + dy * 9) / 16);
  const ch = Gm.room.get(tx, ty);
  if (ch === null || !Gm.pushable(ch, tx, ty)) return;
  const nx = tx + dx, ny = ty + dy;
  // A boulder blocking a passage between screens rolls aside for good (it may have nowhere to slide).
  const sc = Gm.room.screen;
  if (ch === 'O' && Gm.area === 'ow' && sc && sc.info && (sc.info.gates || []).some(g => g.code === 'o' && g.tiles.some(([x, y]) => x === tx && y === ty))) {
    p.pushT = 0;
    Gm.setTile(tx, ty, Gm.groundCh(), true);
    HH.puff(tx * 16, ty * 16); HH.sfx && HH.sfx('push'); Gm.secret();
    return;
  }
  const dest = Gm.room.get(nx, ny);
  if (dest === null || HH.world.tt(dest).solid || HH.world.tt(dest).trig || nx < 1 || ny < 1 || nx > 14 || ny > 9) return;
  p.pushT = 0;
  const d = Gm.area === 'ow' ? Gm.doorAt(tx, ty) : null;
  const under = d && d.hidden === 'push' ? 'S' : (Gm.area === 'ow' ? Gm.groundCh() : '_');
  Gm.setTile(tx, ty, under, Gm.area === 'ow');
  // the block's landing cell is solid from the first frame, shown as the old floor until it arrives
  const r = Gm.room;
  r.hidden = r.hidden || {};
  r.hidden[ny * 16 + nx] = dest;
  r.set(nx, ny, ch);
  Gm.spawn(new PushAnim(tx, ty, dx, dy, ch));
  HH.sfx && HH.sfx('push');
  if (under === 'S') Gm.secret();
  if (Gm.onPushed) Gm.onPushed(tx, ty, nx, ny, ch);
};

// ---------- ladder: walk across a one-tile river while holding the Rope Ladder ----------
const canPass0 = P.canPass;
P.canPass = function (ch, t, tx, ty) {
  const s = HH.game.s;
  if (t && t.ladder && s && s.items.ladder) return true;
  if (this.state === 'raft' && t && t.water) return true;
  return canPass0.call(this, ch, t, tx, ty);
};

// ---------- raft: step onto a dock facing open water to sail across ----------
P.feetTile = function () { const f = this.feet(); return [Math.floor((f.x + f.w / 2) / 16), Math.floor((f.y + f.h / 2) / 16)]; };
Gm.checkRaft = function () {
  const p = Gm.player, s = Gm.s;
  if (!s.items.raft || p.state !== 'walk' || !p.moving || Gm.area !== 'ow') return;
  const [tx, ty] = p.feetTile();
  if (Gm.room.get(tx, ty) !== 'd') return;
  const [dx, dy] = HH.DIRS[p.dir];
  const ahead = Gm.room.get(tx + dx, ty + dy);
  const off = ahead === null; // dock at the very edge
  if (!off && !HH.world.tt(ahead).water) return;
  p.state = 'raft'; p.raftDir = p.dir; p.raftWater = false;
  p.x = tx * 16; p.y = ty * 16 - 8 * 0;
  HH.sfx && HH.sfx('raft');
};
const update0 = P.update;
P.update = function () {
  if (this.state === 'walk' && HH.game.msgLock()) { if (this.inv > 0) this.inv--; this.moving = false; return; }
  if (this.state === 'raft') {
    const [dx, dy] = HH.DIRS[this.raftDir];
    this.dir = this.raftDir;
    this.x += dx; this.y += dy; this.anim++;
    const [tx, ty] = this.feetTile();
    const ch = HH.game.room.get(tx, ty);
    if (ch !== null && HH.world.tt(ch).water) this.raftWater = true;
    else if (this.raftWater && ch !== null && !HH.world.tt(ch).water) {
      // landed: snap onto the far dock
      this.state = 'walk'; this.x = tx * 16; this.y = ty * 16;
    }
    return;
  }
  update0.call(this);
};

// ---------- Gull Horn ----------
Gm.playHorn = function () {
  const s = Gm.s;
  if (Gm.hornHook && Gm.hornHook()) return;
  if (Gm.area === 'ow') {
    const d = Gm.doors().find(d => d.hidden === 'horn' && Gm.room.get(d.x, d.y) !== 'E');
    if (d) {
      Gm.after(40, () => { for (let i = 0; i < (d.w || 1); i++) Gm.setTile(d.x + i, d.y, 'E', true); HH.puff(d.x * 16 + 8, d.y * 16); Gm.secret(); });
      return;
    }
    // warp between the entrances of completed vaults
    const Q = Gm.Q;
    const done = Object.keys(Q.dungeons || {}).filter(n => s.flags['done:' + n]).map(n => Q.dungeons[n]);
    if (!done.length) { Gm.after(30, () => Gm.say('THE CALL ECHOES ACROSS THE ISLES, BUT NOTHING ANSWERS. YET.', { wait: false, hold: 120 })); return; }
    s.flags.hornIdx = ((s.flags.hornIdx || 0) + 1) % done.length;
    const [wx, wy] = done[s.flags.hornIdx];
    Gm.after(40, () => Gm.fade(() => { Gm.teleport(wx, wy, 120, 112); Gm.placePlayerSafe(); }));
  }
};

// ---------- delayed actions ----------
Gm.timers = [];
Gm.after = function (frames, fn) { Gm.timers.push({ t: frames, fn }); };
Gm.runTimers = function () {
  if (!Gm.timers.length) return;
  const due = [];
  Gm.timers = Gm.timers.filter(tm => { if (--tm.t <= 0) { due.push(tm.fn); return false; } return true; });
  due.forEach(fn => fn());
};

// ---------- fade transition ----------
Gm.fade = function (mid, done) { Gm.transition = { t: 0, dur: 36, mid, done }; };
Gm.updateTransition = function () {
  const tr = Gm.transition;
  tr.t++;
  if (tr.t === (tr.dur >> 1)) { if (tr.mid) tr.mid(); }
  if (tr.t >= tr.dur) { Gm.transition = null; if (tr.done) tr.done(); }
};
Gm.drawTransition = function (ctx, hy) {
  const tr = Gm.transition, h = tr.dur >> 1;
  const a = tr.t < h ? tr.t / h : (tr.dur - tr.t) / h;
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  HH.gfx.fillRect(ctx, 0, hy, 256, 176, 'k');
  ctx.globalAlpha = 1;
};

// ---------- triggers: doors, stairs, vault entrances ----------
Gm.checkTriggers = function () {
  const p = Gm.player;
  Gm.runTimers();
  Gm.checkPush();
  Gm.checkRaft();
  if (Gm.areaTick) Gm.areaTick();
  if (p.state !== 'walk' || Gm.transition || Gm.msgLock()) return;
  const [tx, ty] = p.feetTile();
  const ch = Gm.room.get(tx, ty);
  const trig = ch !== null && HH.world.tt(ch).trig;
  if (!trig) { Gm.trigArmed = true; return; }
  if (!Gm.trigArmed) return;
  Gm.trigArmed = false;
  if (Gm.onTrigger) Gm.onTrigger(trig, tx, ty);
};
Gm.msgLock = function () { return Gm.msg && Gm.msg.lock && Gm.msg.n < Gm.msg.lines.join('').length; };

Gm.onTrigger = function (trig, tx, ty) {
  if (Gm.area === 'ow') {
    const d = Gm.doorAt(tx, ty);
    if (!d) return;
    if (d.kind === 'cave' && Gm.enterCave) Gm.enterCave(d);
    else if (d.kind === 'dungeon') {
      if (Gm.enterDungeon) Gm.enterDungeon(d);
      else { Gm.say('THE VAULT DOOR IS SEALED. ITS LOCK WAITS FOR ANOTHER DAY.', { wait: false, hold: 120 }); Gm.player.y += 8; }
    }
  } else if (Gm.areaTrigger) Gm.areaTrigger(trig, tx, ty);
};

// ---------- per-room resets, healing over time, screen shake ----------
const enterRoom0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  Gm.candleUsed = false; Gm.bait = null; Gm.trigArmed = false; Gm.timers = [];
  enterRoom0(room);
};
const update0g = Gm.update;
Gm.update = function () {
  if (Gm.healing > 0) {
    Gm.s.frames++;
    if ((HH.frame & 3) === 0) { Gm.heal(4); Gm.healing -= 4; HH.sfx && HH.sfx('fill'); }
    if (Gm.s.hp >= Gm.s.maxHp) Gm.healing = 0;
    return;
  }
  update0g();
};
const render0 = Gm.render;
Gm.render = function () {
  const ctx = HH.gfx.ctx;
  if (Gm.shake > 0) { Gm.shake--; ctx.save(); ctx.translate(Gm.shake & 2 ? 1 : -1, 0); render0(); ctx.restore(); return; }
  render0();
};
Gm.drawRoomExtras = function (ctx, hy) {
  const p = Gm.player, g = HH.gfx;
  if (p.state === 'raft') g.draw(ctx, 'i_raft', p.x, p.y + hy + 5, 'brown');
  else if (Gm.s.items.ladder) {
    const [tx, ty] = p.feetTile();
    const ch = Gm.room.get(tx, ty);
    if (ch !== null && HH.world.tt(ch).ladder) g.draw(ctx, 'i_ladder', tx * 16, ty * 16 + hy, 'brown', false, p.dir === 'left' || p.dir === 'right' ? 1 : 0);
  }
  if (Gm.areaExtras) Gm.areaExtras(ctx, hy);
};

})(globalThis.HH = globalThis.HH || {});

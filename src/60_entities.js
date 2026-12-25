// Entities: base class, effects, pickups, projectiles.
(function (HH) {
'use strict';

class Ent {
  constructor(x, y) { this.x = x; this.y = y; this.w = 16; this.h = 16; this.dead = false; this.t = 0; }
  box() { return { x: this.x + 2, y: this.y + 2, w: 12, h: 12 }; }
  cx() { return this.x + 8; }
  cy() { return this.y + 8; }
  update() { this.t++; }
  draw() { }
}
HH.Ent = Ent;

// One-shot sprite animation (puffs, sparks, flashes).
class Effect extends Ent {
  constructor(x, y, spr, pal, dur, opts) { super(x, y); this.spr = spr; this.pal = pal; this.dur = dur || 16; Object.assign(this, opts || {}); }
  update() { this.t++; if (this.vx) this.x += this.vx; if (this.vy) this.y += this.vy; if (this.t >= this.dur) this.dead = true; }
  draw(ctx, ox, oy) {
    const name = typeof this.spr === 'function' ? this.spr(this.t) : this.spr;
    HH.gfx.draw(ctx, name, this.x + ox, this.y + oy, (this.t >> 2) & 1 ? this.pal : (this.pal2 || this.pal), false, this.rot || 0);
  }
}
HH.Effect = Effect;
HH.puff = (x, y) => HH.game.spawn(new Effect(x, y, 'puff', 'white', 16, { pal2: 'gray' }));
HH.spark = (x, y) => HH.game.spawn(new Effect(x, y, 'spark', 'flash1', 8, { pal2: 'flash2' }));

// Pickups: drops (timed) and placed items (permanent until collected).
const PICK = {
  shell: { spr: 'shell', pal: 'shell' }, shell5: { spr: 'shell5', pal: 'blue' }, heart: { spr: 'heart', pal: 'heart' },
  bomb: { spr: 'bomb', pal: 'blue' }, wisp: { spr: (t) => 'wisp' + ((t >> 3) & 1), pal: 'fire' }, key: { spr: 'key', pal: 'key' },
  container: { spr: 'container', pal: 'heart' }, shard: { spr: 'shard', pal: 'gold' }, arrows: { spr: 'i_arrow', pal: 'brown' },
};
class Pickup extends Ent {
  constructor(x, y, kind, opts) {
    super(x, y);
    this.kind = kind;
    this.life = 0;
    Object.assign(this, opts || {});
    if (this.timed === undefined) this.timed = true;
    if (kind === 'wisp') { this.vx = 0.6; this.vy = -0.4; }
  }
  update() {
    this.t++;
    if (this.kind === 'wisp') {
      // drift around the screen
      if ((this.t & 31) === 0) { this.vx = (HH.grand() - 0.5) * 1.6; this.vy = (HH.grand() - 0.5) * 1.6; }
      this.x = HH.clamp(this.x + this.vx, 16, 224); this.y = HH.clamp(this.y + this.vy, 16, 144);
    }
    if (this.timed && this.t > 480) this.dead = true;
  }
  draw(ctx, ox, oy) {
    if (this.timed && this.t > 380 && (this.t & 4)) return;
    if (this.item) { HH.items.drawIcon(ctx, this.item, this.x + ox, this.y + oy); return; }
    const d = PICK[this.kind] || PICK.shell;
    const name = typeof d.spr === 'function' ? d.spr(this.t) : d.spr;
    HH.gfx.draw(ctx, name, this.x + ox, this.y + oy, (this.kind === 'shell5' && (this.t & 8)) ? 'shell' : d.pal);
  }
}
HH.Pickup = Pickup;
HH.PICK = PICK;

// Projectiles. owner: 'enemy' hurts the player; 'player' hurts enemies.
class Projectile extends Ent {
  constructor(x, y, vx, vy, opts) {
    super(x, y);
    this.vx = vx; this.vy = vy;
    this.owner = 'enemy'; this.dmg = 8; this.spr = 'pebble'; this.pal = 'brown'; this.block = 1; this.walls = true; this.life = 240;
    Object.assign(this, opts || {});
    if (this.rot === undefined) this.rot = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 1 : 3) : (vy > 0 ? 2 : 0);
  }
  box() { return { x: this.x + 4, y: this.y + 4, w: 8, h: 8 }; }
  update() {
    const G = HH.game;
    this.t++;
    this.x += this.vx; this.y += this.vy;
    if (this.t > this.life || this.x < -16 || this.y < -16 || this.x > 256 || this.y > 176) { this.dead = true; if (this.onEnd) this.onEnd(); return; }
    if (this.walls && this.t > 2) {
      const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16);
      const ch = G.room.get(tx, ty);
      if (ch !== null) {
        const p = HH.world.tt(ch);
        if (p.solid && !p.water && !p.pit && !p.hole) { this.dead = true; if (this.onWall) this.onWall(tx, ty); if (this.onEnd) this.onEnd(); return; }
      }
    }
    if (this.owner === 'enemy') {
      const pl = G.player;
      if (HH.overlap(this.box(), pl.hitbox())) {
        if (pl.blocks(this)) { this.dead = true; HH.spark(this.x, this.y); if (HH.sfx) HH.sfx('block'); return; }
        if (pl.airborne && pl.airborne()) return;
        G.hurtPlayer(this.dmg, this.cx(), this.cy(), this);
        if (!this.pierce) this.dead = true;
      }
    } else if (this.hits) {
      for (const e of G.ents) {
        if (!e.isEnemy || e.dead || !e.hittable()) continue;
        if (this.hitSet && this.hitSet.has(e)) continue;
        if (HH.overlap(this.box(), e.box())) {
          const r = e.hit(this.dmg, Math.sign(this.vx), Math.sign(this.vy), this.kind || 'proj', this);
          if (this.hitSet) this.hitSet.add(e);
          // pierceLeft: a tempered beam goes on through that many foes it hits
          if (r !== 'ignore' && !this.pierce) { if (this.pierceLeft > 0) { this.pierceLeft--; continue; } this.dead = true; if (this.onEnd) this.onEnd(); break; }
        }
      }
    }
  }
  draw(ctx, ox, oy) {
    const name = typeof this.spr === 'function' ? this.spr(this.t) : this.spr;
    const pal = this.flash ? ((this.t >> 1) & 1 ? this.pal : this.flash) : this.pal;
    HH.gfx.draw(ctx, name, this.x + ox, this.y + oy, pal, false, this.noRot ? 0 : this.rot);
  }
}
HH.Projectile = Projectile;

// Aimed shot helper.
HH.aimAt = function (x, y, tx, ty, speed) {
  const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1;
  return [dx / d * speed, dy / d * speed];
};

})(globalThis.HH = globalThis.HH || {});

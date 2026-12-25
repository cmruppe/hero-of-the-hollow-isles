// Reedmaw, the marsh toad: the first warden (original design; see PLAN_TOWNS_WARDENS.md).
//  - Sits and turns to face you. Lined up with you, its throat swells, then its tongue lashes out
//    in a straight line. A tongue that catches you reels you in to be bitten (tap A or B to wriggle
//    free sooner). Strike the tongue to make it snap back: the toad gapes, stunned, and a hit in
//    the open mouth does double damage.
//  - Otherwise it leaps at where you stand. While in the air it can't be hurt; landing sends a ring
//    of mud that hurts anyone on the ground it passes (hop over it with the Spring Feather, or stand
//    clear). Below half health it leaps twice in a row.
//  - It swallows blast pods dropped near its mouth and spits them back at you, lit. Strike it while
//    its cheeks bulge and the pod goes off inside it.
//  Quest 2's Reedmaw (variant 1) is quicker, with a longer tongue, and always leaps twice.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;
const G = () => HH.game, pl = () => HH.game.player;

// ---------- Classic art: 48x40. 0 sitting, 1 throat swollen or cheeks full, 2 crouched, 3 mouth open ----------
for (const f of [0, 1, 2, 3]) P('reedmaw' + f, (p) => {
  const c = f === 2 ? 3 : 0;
  p.ell(8, 29, 8, 7 + c / 2, 2); p.ell(40, 29, 8, 7 + c / 2, 2);   // hind legs
  p.ell(24, 25 + c / 2, 19, 11 - c / 2, 2);                        // body
  p.ell(24, 17 + c, 16, 9, 2);                                     // head
  p.disc(14, 8 + c, 6, 2); p.disc(34, 8 + c, 6, 2);                // eye bumps
  for (const x of [10, 30]) { p.rect(x, 34, 8, 4, 2); p.rect(x - 1, 37, 3, 2, 2); p.rect(x + 7, 37, 3, 2, 2); } // webbed front feet
  if (f === 1) { p.ell(24, 30, 11, 7, 3); p.ell(8, 20, 4, 4, 3); p.ell(40, 20, 4, 4, 3); }
  p.outline(1);
  for (const x of [14, 34]) { p.disc(x, 8 + c, 3.6, 3); p.rect(x - 2, 8 + c, 5, 2, 1); }
  for (const [x, y] of [[6, 20], [42, 20], [14, 27], [34, 27], [24, 31], [19, 24], [29, 24]]) { p.line(x, y + c, x - 1, y - 6 + c, 3); p.px(x - 1, y - 7 + c, 1); } // reeds growing from its back
  for (const [x, y] of [[10, 25], [38, 25], [20, 31], [28, 32], [24, 27]]) p.px(x, y + c, 3);
  if (f === 3) { p.ell(24, 23, 12, 6, 1); p.ell(24, 25, 6, 3, 3); }   // gaping mouth, tongue inside
  else { p.line(9, 20 + c, 24, 23 + c, 1); p.line(24, 23 + c, 39, 20 + c, 1); }
}, 48, 40);
P('rtongue', (p) => { p.disc(4, 4, 2.6, 2); p.outline(1); p.px(3, 3, 3); }, 8, 8);
P('rtip', (p) => { p.disc(6, 6, 4.6, 2); p.outline(1); p.px(4, 4, 3); p.px(5, 4, 3); p.px(4, 5, 3); }, 12, 12);
P('mudball', (p) => { p.disc(4, 4, 3.4, 2); p.outline(1); p.px(3, 3, 3); }, 8, 8);

DEF.reedmaw = { name: 'Reedmaw', pal: ['green', 'purple'], hp: [14, 22], dmg: [16, 24], speed: [1, 1.3], ai: 'reedmaw', warden: 1, noKnock: 1, noDrop: 1 };
DEF.reedtongue = { name: 'Reedmaw tongue', pal: ['red', 'red'], hp: [99, 99], dmg: [8, 16], speed: [0, 0], ai: 'reedtongue', bossPart: 1, noKnock: 1, noDrop: 1 };
SPR.reedmaw = (e) => 'reedmaw' + ({ puff: 1, full: 1, crouch: 2, gape: 3, lash: 3 }[e.state] || 0);
SPR.reedtongue = () => 'rtip';

const big = (e) => {
  e.w = 48; e.h = 40;
  e.box = function () { return { x: this.x + 5, y: this.y + 10, w: 38, h: 28 }; };
  e.cx = function () { return this.x + 24; }; e.cy = function () { return this.y + 24; };
};
const mouth = (e) => [e.x + 24, e.y + 24];
const slow = (e) => (e.v ? 0.75 : 1) * (e.hp <= e.maxHp / 2 ? 0.75 : 1); // timers shrink: Quest 2, then half health
const go = (e, state, t) => { e.state = state; e.timer = Math.round(t); };

AI.reedmaw = {
  init(e) { big(e); e.spawnT = 0; e.air = 0; e.full = 0; e.leaps = 0; e.dir = 'down'; go(e, 'wake', 50); },
  update(e) {
    const p = pl(), g = G();
    e.invulnerable = e.state === 'air'; e.harmless = e.state === 'air'; e.flying = e.state === 'air';
    if (e.timer > 0) e.timer--;
    const [mx, my] = mouth(e), dx = p.x + 8 - mx, dy = p.y + 8 - my;
    if (e.state !== 'air' && e.state !== 'lash') e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    // blast pods dropped by its mouth are swallowed
    if (!e.full && (e.state === 'sit' || e.state === 'gape' || e.state === 'stuck')) {
      for (const b of g.ents) if (b instanceof HH.items.Bomb && !b.dead && Math.hypot(b.x + 8 - mx, b.y + 8 - my) < 24) {
        b.dead = true; e.full = 1; go(e, 'full', 60 * slow(e)); HH.sfx && HH.sfx('gulp'); break;
      }
    }
    switch (e.state) {
      case 'wake': case 'stuck': if (e.timer <= 0) go(e, 'sit', (40 + HH.grand.int(30)) * slow(e)); break;
      case 'sit': {
        if (e.timer > 0) break;
        const lined = Math.abs(dx) < 14 || Math.abs(dy) < 14, near = Math.hypot(dx, dy) < (e.v ? 150 : 128);
        if (lined && near && HH.grand() < 0.8) { e.tdir = e.dir; go(e, 'puff', 28 * slow(e)); }
        else go(e, 'crouch', 16 * slow(e));
        break;
      }
      case 'puff':
        if (e.timer <= 0) {
          go(e, 'lash', 999);
          e.tongue = new HH.Enemy('reedtongue', e.v, mx - 6, my - 6, { body: e, dir: e.tdir });
          g.spawn(e.tongue); HH.sfx && HH.sfx('swoop');
        }
        break;
      case 'lash': if (!e.tongue || e.tongue.dead) { e.tongue = null; go(e, 'gape', (e.snapped ? 80 : 40) * slow(e)); e.snapped = false; } break;
      case 'gape': if (e.timer <= 0) go(e, 'sit', (40 + HH.grand.int(40)) * slow(e)); break;
      case 'crouch':
        if (e.timer <= 0) {
          e.from = [e.x, e.y];
          e.to = [HH.clamp(Math.round(p.x - 16), 16, 192), HH.clamp(Math.round(p.y - 20), 16, 112)];
          e.k = 0; e.T = e.v ? 34 : 40; go(e, 'air', 999); HH.sfx && HH.sfx('jump');
        }
        break;
      case 'air': {
        e.k++;
        const t = e.k / e.T;
        e.x = Math.round(e.from[0] + (e.to[0] - e.from[0]) * t); e.y = Math.round(e.from[1] + (e.to[1] - e.from[1]) * t);
        e.air = Math.round(Math.sin(Math.PI * t) * 28);
        if (e.k >= e.T) {
          e.air = 0; g.shake = 10; HH.sfx && HH.sfx('rumble'); HH.input.vibrate && HH.input.vibrate(30);
          g.spawn(new Quake(e.x + 24, e.y + 34, e.v ? 16 : 8));
          e.leaps++;
          if ((e.v || e.hp <= e.maxHp / 2) && e.leaps < 2) go(e, 'crouch', 10);
          else { e.leaps = 0; go(e, 'stuck', 34 * slow(e)); }
        }
        break;
      }
      case 'full':
        if (e.timer <= 0) { e.full = 0; g.spawn(new SpitPod(mx - 8, my - 8, p.x, p.y)); HH.sfx && HH.sfx('throw'); go(e, 'gape', 30); }
        break;
    }
  },
  onHit(e, dmg, dx, dy, src) {
    if (e.state === 'air') return 'ignore';
    if (src === 'boomerang') { HH.spark && HH.spark(e.x + 20, e.y + 12); HH.sfx && HH.sfx('block'); return 'block'; }
    if (e.full && src !== 'bomb') {
      // the pod it holds goes off inside it
      e.full = 0; e.hp -= 6; G().shake = 12; HH.sfx && HH.sfx('bomb');
      HH.puff(e.x + 16, e.y + 12); go(e, 'stuck', 60);
      if (e.hp <= 0) { e.die(); return 'hit'; }
    } else if (e.state === 'gape') e.hp -= dmg; // the open mouth: double damage
    return null;
  },
  onDie(e) {
    if (e.tongue) { e.tongue.release && e.tongue.release(); e.tongue.dead = true; }
    for (let i = 0; i < 4; i++) HH.puff(e.x + 8 + (i & 1) * 20, e.y + 8 + (i >> 1) * 16);
    if (G().onWardenDown) G().onWardenDown(e);
  },
};

AI.reedtongue = {
  init(e) { e.spawnT = 0; e.len = 0; e.out = true; e.max = e.v ? 120 : 100; e.spd = e.v ? 5 : 4; e.mash = 0; e.flying = true; e.drawAbove = true; },
  update(e) {
    const b = e.body, p = pl();
    if (!b || b.dead) { AI.reedtongue.release(e); e.dead = true; return; }
    const [dx, dy] = HH.DIRS[e.dir], [mx, my] = mouth(b);
    if (e.out) {
      e.len += e.spd;
      const tx = mx + dx * e.len, ty = my + dy * e.len;
      if (e.len >= e.max || tx < 10 || ty < 10 || tx > 246 || ty > 166) e.out = false;
    } else {
      e.len -= e.grab ? 2.5 : e.spd + 1;
      if (e.grab) {
        if (HH.input.pressed.A || HH.input.pressed.B) e.mash++;
        if (e.mash >= (e.v ? 7 : 5)) { AI.reedtongue.release(e); p.inv = 40; HH.sfx && HH.sfx('stun'); }
      }
      if (e.len <= 0) {
        if (e.grab) { AI.reedtongue.release(e); G().hurtPlayer(b.dmg, mx, my - 16); }
        e.dead = true; return;
      }
    }
    e.x = mx + dx * e.len - 6; e.y = my + dy * e.len - 6;
    if (e.grab) { p.x = Math.round(e.x - 2); p.y = Math.round(e.y - 2); p.kb = null; p.state = 'walk'; }
  },
  release(e) { if (e.grab) { e.grab = false; const p = pl(); p.held = null; } },
  onHit(e, dmg, dx, dy, src) {
    // a struck tongue snaps back and leaves the toad gaping for longer
    if (e.grab) return 'ignore';
    e.out = false; if (e.body) e.body.snapped = true;
    HH.spark && HH.spark(e.x, e.y); HH.sfx && HH.sfx('hit');
    e.inv = 12; return 'hit';
  },
};
// The tongue grabs instead of hurting.
const touch0 = HH.Enemy.prototype.touchPlayer;
HH.Enemy.prototype.touchPlayer = function () {
  if (this.type !== 'reedtongue') return touch0.call(this);
  const p = pl();
  if (this.grab || !this.out || p.inv > 0 || (p.airborne && p.airborne()) || G().dying) return;
  const bx = { x: this.x + 2, y: this.y + 2, w: 8, h: 8 };
  if (HH.overlap(bx, p.hitbox())) { this.grab = true; this.out = false; this.mash = 0; p.held = this; HH.sfx && HH.sfx('grab'); }
};
const box0 = HH.Enemy.prototype.box;
HH.Enemy.prototype.box = function () { return this.type === 'reedtongue' ? { x: this.x + 1, y: this.y + 1, w: 10, h: 10 } : box0.call(this); };

// Drawn with its shadow and leap height; the tongue as a line of beads from the mouth.
const draw0 = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  if (this.type === 'reedtongue' && !this.dead && this.body) {
    const [mx, my] = mouth(this.body), [dx, dy] = HH.DIRS[this.dir];
    for (let d = 8; d < this.len; d += 6) HH.gfx.draw(ctx, 'rtongue', mx + dx * d - 4 + ox, my + dy * d - 4 + oy, this.pal);
    HH.gfx.draw(ctx, 'rtip', this.x + ox, this.y + oy, this.pal);
    return;
  }
  if (this.type === 'reedmaw' && !this.dead && this.spawnT <= 0) {
    if (this.air) HH.gfx.fillRect(ctx, this.x + 10 + ox, this.y + 36 + oy, 28, 3, 'g3');
    const air = this.air; this.air = 0;
    const y0 = this.y; this.y -= air;
    draw0.call(this, ctx, ox, oy);
    this.y = y0; this.air = air;
    return;
  }
  draw0.call(this, ctx, ox, oy);
};

// ---------- the ring of mud a landing sends out ----------
class Quake extends HH.Ent {
  constructor(cx, cy, dmg) { super(cx, cy); this.cx0 = cx; this.cy0 = cy; this.r = 6; this.dmg = dmg; this.drawBelow = true; this.done = false; }
  update() {
    this.t++; this.r += 2.6;
    const p = pl(), d = Math.hypot(p.x + 8 - this.cx0, p.y + 10 - this.cy0);
    if (!this.done && Math.abs(d - this.r) < 7 && !(p.airborne && p.airborne()) && p.inv <= 0) { this.done = true; G().hurtPlayer(this.dmg, this.cx0, this.cy0); }
    if (this.r > 60) this.dead = true;
  }
  draw(ctx, ox, oy) {
    const n = 18, col = this.t & 2 ? 'g2' : 'g1';
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      HH.gfx.fillRect(ctx, Math.round(this.cx0 + Math.cos(a) * this.r) - 1 + ox, Math.round(this.cy0 + Math.sin(a) * this.r * 0.6) - 1 + oy, 3, 2, col);
    }
  }
}
HH.Quake = Quake;

// ---------- a swallowed pod spat back: it arcs to where you stood, then goes off ----------
class SpitPod extends HH.Ent {
  constructor(x, y, tx, ty) { super(x, y); this.x0 = x; this.y0 = y; this.tx = HH.clamp(tx, 16, 224); this.ty = HH.clamp(ty, 16, 144); this.T = 36; this.drawAbove = true; }
  update() {
    this.t++;
    if (this.t <= this.T) {
      const k = this.t / this.T;
      this.x = this.x0 + (this.tx - this.x0) * k; this.y = this.y0 + (this.ty - this.y0) * k; this.h = Math.sin(Math.PI * k) * 30;
      return;
    }
    if (this.t >= this.T + 24) {
      this.dead = true;
      const g = G(), p = pl();
      g.spawn(new HH.items.Blast(this.x, this.y));
      if (Math.hypot(p.x - this.x, p.y - this.y) < 24) g.hurtPlayer(16, this.x + 8, this.y + 8);
    }
  }
  draw(ctx, ox, oy) {
    if (this.t <= this.T) { HH.gfx.fillRect(ctx, Math.round(this.x) + 4 + ox, Math.round(this.y) + 13 + oy, 8, 2, 'g3'); HH.gfx.draw(ctx, 'bomb_lit', Math.round(this.x) + ox, Math.round(this.y - this.h) + oy, 'blue'); return; }
    HH.gfx.draw(ctx, 'bomb_lit', Math.round(this.x) + ox, Math.round(this.y) + oy, this.t & 2 ? 'flash1' : 'blue');
  }
}
HH.SpitPod = SpitPod;

})(globalThis.HH = globalThis.HH || {});

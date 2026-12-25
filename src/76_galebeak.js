// Galebeak, the storm roc: a warden of the summit (original design; see PLAN_TOWNS_WARDENS.md).
//  - It soars high over its nest, out of the sword's reach, its shadow sliding over the rock.
//  - Gusts: it hangs at the top of the screen and beats its wings. The wind shoves you away from it,
//    toward the rocks at the edges, and it flings sharp feathers down the gale.
//  - Dives: it climbs out of sight, then swoops across the screen through where you stand. It is low
//    for a moment as it passes: a sword can catch it then.
//  - Arrows bring it down: an arrow that hits it while it soars or gusts grounds it, dazed, and the
//    sword can do its work until it takes off again.
//  Quest 2's Galebeak (variant 1) is quicker, gusts harder, throws more feathers and dives twice.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;
const G = () => HH.game, pl = () => HH.game.player;

// ---------- Classic art: 48x40, seen from above, head toward the bottom ----------
// 0 gliding (wings spread), 1 wings raised mid-beat, 2 diving (wings folded), 3 grounded and dazed
for (const f of [0, 1, 2, 3]) P('galebeak' + f, (p) => {
  // wings: tapered blades, filled column by column from the shoulder out to a pointed tip
  const wing = (s, span, top, bot) => {
    for (let k = 0; k <= span; k++) {
      const x = 24 + s * (5 + k), y0 = Math.round(top(k)), y1 = Math.round(bot(k));
      if (y1 >= y0) p.rect(x, y0, 1, y1 - y0 + 1, 2);
      if (k > 3 && k < span - 1 && k % 3 === 0) p.rect(x, y1 + 1, 1, 2, 2); // flight feathers
    }
  };
  for (const s of [-1, 1]) {
    if (f === 0) wing(s, 18, (k) => 14 - k * 0.15 + k * k * 0.012, (k) => 21 - k * 0.32);
    if (f === 1) wing(s, 14, (k) => 13 - k * 0.65, (k) => 20 - k * 0.85);
    if (f === 2) for (let k = 0; k <= 12; k++) p.rect(24 + s * (5 + Math.round(k * 0.35)), 18 - k, 1 + (k < 8 ? 1 : 0), 2, 2); // folded back along the body
    if (f === 3) wing(s, 17, (k) => 18 + k * 0.28, (k) => 24 + k * 0.12);
  }
  // fanned tail (top), body, head (bottom)
  for (const dx of [-3, 0, 3]) p.ell(24 + dx, 6 + Math.abs(dx) * 0.4, 2, 4, 2);
  p.ell(24, 18, 5.5, 10, 2);
  p.disc(24, 29, 4.6, 2);
  p.rect(23, 33, 3, 3, 3); p.px(24, 36, 3);   // the hooked beak
  p.outline(1);
  p.px(24, 37, 1);
  if (f === 3) { p.px(21, 28, 3); p.px(27, 28, 3); } else { p.px(21, 29, 1); p.px(27, 29, 1); p.px(21, 28, 3); p.px(27, 28, 3); }
  // storm streaks: a jagged bright line along each wing and down the back
  if (f !== 2) for (const s of [-1, 1]) { const wy = f === 1 ? 15 : f === 3 ? 21 : 17; for (let k = 2; k < 13; k++) p.px(24 + s * (5 + k), wy - (f === 1 ? Math.round(k * 0.7) : 0) + ((k >> 1) & 1), 3); }
  for (let y = 11; y < 24; y++) p.px(24 + ((y >> 1) & 1), y, 3);
}, 48, 40);
P('gfeather', (p) => { p.line(2, 7, 6, 1, 2); p.line(3, 7, 7, 2, 2); p.outline(1); p.px(5, 3, 3); }, 8, 8);
P('gstar', (p) => { p.px(2, 0, 3); p.px(2, 4, 3); p.px(0, 2, 3); p.px(4, 2, 3); p.px(2, 2, 2); p.px(1, 1, 2); p.px(3, 3, 2); p.px(3, 1, 2); p.px(1, 3, 2); }, 5, 5);

DEF.galebeak = { name: 'Galebeak', pal: ['blue', 'silver'], hp: [12, 20], dmg: [16, 24], speed: [1, 1.3], ai: 'galebeak', warden: 1, noKnock: 1, noDrop: 1 };
SPR.galebeak = (e) => 'galebeak' + ({ gust: (e.t >> 3) & 1, dive: 2, climb: 2, fall: 3, down: 3 }[e.state] || 0);

const big = (e) => {
  e.w = 48; e.h = 40;
  e.box = function () { return { x: this.x + 12, y: this.y + 8, w: 24, h: 28 }; };
  e.cx = function () { return this.x + 24; }; e.cy = function () { return this.y + 20; };
};
const quick = (e) => (e.v ? 0.75 : 1) * (e.hp <= e.maxHp / 2 ? 0.8 : 1);
const go = (e, state, t) => { e.state = state; e.timer = Math.round(t); };
const HIGH = 20; // how far above the ground it soars (drawn higher, its shadow below)

AI.galebeak = {
  init(e) { big(e); e.spawnT = 0; e.air = HIGH; e.dives = 0; e.ph = 0; e.x = 104; e.y = 48; go(e, 'wake', 50); },
  update(e) {
    const p = pl(), g = G();
    if (e.timer > 0) e.timer--;
    const high = e.state === 'wake' || e.state === 'soar' || e.state === 'gust' || e.state === 'climb';
    e.flying = true;
    e.harmless = high || e.state === 'fall' || e.state === 'down';
    e.invulnerable = e.state === 'climb';
    e.hidden = e.state === 'climb' && e.timer < 12;
    switch (e.state) {
      case 'wake': if (e.timer <= 0) go(e, 'soar', 80 * quick(e)); break;
      case 'soar': {
        // a lazy loop over the nest, drifting toward the hero
        e.ph += 0.03;
        const tx = HH.clamp(p.x - 16 + Math.cos(e.ph) * 60, 8, 200), ty = 54 + Math.sin(e.ph * 2) * 12;
        e.x += HH.clamp(tx - e.x, -1.4, 1.4); e.y += HH.clamp(ty - e.y, -1, 1);
        e.air += Math.sign(HIGH - e.air);
        if (e.timer <= 0) { if (HH.grand() < 0.5) go(e, 'gust', (e.v ? 150 : 120)); else { go(e, 'climb', 30); HH.sfx && HH.sfx('swoop'); } }
        break;
      }
      case 'gust': {
        e.y += Math.sign(40 - e.y); e.x += HH.clamp(p.x - 16 - e.x, -0.6, 0.6);
        // the wind shoves the hero away from the bird, toward the edges
        const dx = p.x + 8 - e.cx(), dy = p.y + 8 - (e.y + 30), d = Math.hypot(dx, dy) || 1;
        const pw = (e.v ? 1.15 : 0.85) * Math.min(1, 120 / d);
        // ...but never out through an opening: the gale stops a tile short of the screen's edge
        if (p.state === 'walk' && !g.dying && !p.held) {
          const keep = p.dir, ux = (p.x + dx / d * pw < 16 || p.x + dx / d * pw > 224) ? 0 : dx / d, uy = (p.y + dy / d * pw < 16 || p.y + dy / d * pw > 144) ? 0 : dy / d;
          if (ux || uy) p.walk(g.room, ux, uy, pw);
          p.dir = keep;
        }
        if (e.t % 8 === 0) g.spawn(new HH.Effect(e.cx() + HH.grand.int(40) - 20, e.y + 34, 'spark', 'white', 10, { vx: dx / d * 2.5, vy: dy / d * 2.5 }));
        if (e.timer % (e.v ? 22 : 30) === 0 && e.timer > 0) {
          const n = e.v ? 5 : 3, base = Math.atan2(dy, dx);
          for (let k = 0; k < n; k++) {
            const a = base + (k - (n - 1) / 2) * 0.32, sp = e.v ? 2.6 : 2.2;
            g.spawn(new HH.Projectile(e.cx() - 4, e.y + 28, Math.cos(a) * sp, Math.sin(a) * sp, { spr: 'gfeather', pal: 'silver', dmg: e.v ? 12 : 8, walls: false, life: 140 }));
          }
          HH.sfx && HH.sfx('throw');
        }
        if (e.t % 20 === 0) HH.sfx && HH.sfx('swoop');
        if (e.timer <= 0) go(e, 'soar', (70 + HH.grand.int(40)) * quick(e));
        break;
      }
      case 'climb':
        e.air += 3; e.y -= 1;
        if (e.timer <= 0) AI.galebeak.startDive(e);
        break;
      case 'dive': {
        e.x += e.vx; e.y += e.vy; e.air = 4;
        if (e.t % 4 === 0) g.spawn(new HH.Effect(e.cx() - e.vx * 6, e.cy() - e.vy * 6, 'spark', 'silver', 8));
        // gone off the far side (it starts off screen too, so only once heading away)
        if ((e.x < -64 && e.vx < 0) || (e.x > 272 && e.vx > 0) || (e.y < -64 && e.vy < 0) || (e.y > 196 && e.vy > 0) || ++e.k > 200) {
          e.dives++;
          if ((e.v || e.hp <= e.maxHp / 2) && e.dives < 2) AI.galebeak.startDive(e);
          else { e.dives = 0; e.x = HH.clamp(e.x, 8, 200); e.y = 40; e.air = HIGH + 30; go(e, 'soar', (80 + HH.grand.int(40)) * quick(e)); }
        }
        break;
      }
      case 'fall':
        e.air = Math.max(0, e.air - 3);
        if (e.air <= 0) { go(e, 'down', (e.v ? 80 : 110)); G().shake = 6; HH.sfx && HH.sfx('rumble'); }
        break;
      case 'down':
        if (e.t % 16 === 0) g.spawn(new HH.Effect(e.cx() + HH.grand.int(16) - 8, e.y + 10, 'spark', 'gold', 12, { vy: -0.4 }));
        if (e.timer <= 0) { go(e, 'soar', 60 * quick(e)); HH.sfx && HH.sfx('swoop'); }
        break;
    }
    if (e.state !== 'soar' && e.state !== 'gust' && e.state !== 'climb' && e.state !== 'wake') return;
    e.air = Math.max(e.air, e.state === 'climb' ? e.air : 10);
  },
  // from off one side of the screen, straight through where the hero stands
  startDive(e) {
    const p = pl(), tx = p.x + 8, ty = p.y + 8;
    const side = HH.grand.int(4), sp = e.v ? 5 : 4.2;
    const sx = side === 0 ? -40 : side === 1 ? 296 : tx + HH.grand.int(80) - 40, sy = side === 2 ? -40 : side === 3 ? 216 : ty + HH.grand.int(60) - 30;
    const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 1;
    e.x = sx - 24; e.y = sy - 20; e.vx = dx / d * sp; e.vy = dy / d * sp;
    e.rot = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 0 : 2);
    e.k = 0; go(e, 'dive', 999); e.hidden = false; HH.sfx && HH.sfx('swoop');
  },
  onHit(e, dmg, dx, dy, src) {
    const high = e.state === 'soar' || e.state === 'gust' || e.state === 'wake';
    if (high) {
      if (src !== 'arrow') return 'ignore'; // out of reach: only an arrow climbs that high
      // an arrow brings it down
      e.hp -= 1; e.inv = 16; HH.sfx && HH.sfx('hit');
      if (e.hp <= 0) { e.die(); return 'hit'; }
      go(e, 'fall', 999); return 'hit';
    }
    if (e.state === 'fall') return 'ignore';
    if (src === 'boomerang') { HH.spark && HH.spark(e.cx(), e.cy()); HH.sfx && HH.sfx('block'); return 'block'; }
    return null; // diving low or grounded: the sword bites
  },
  onDie(e) {
    for (let i = 0; i < 4; i++) HH.puff(e.x + 8 + (i & 1) * 20, e.y + 6 + (i >> 1) * 16);
    for (let i = 0; i < 8; i++) G().spawn(new HH.Effect(e.cx(), e.cy(), 'spark', 'silver', 20, { vx: Math.cos(i) * 1.5, vy: Math.sin(i) * 1.5 }));
    if (G().onWardenDown) G().onWardenDown(e);
  },
};

// Drawn with its shadow on the ground and lifted by its height; turned along a dive; stars when dazed.
const draw0 = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  if (this.type !== 'galebeak' || this.dead || this.spawnT > 0 || this.hidden) return draw0.call(this, ctx, ox, oy);
  const a = this.air || 0, w = Math.max(12, 30 - a * 0.3);
  HH.gfx.fillRect(ctx, Math.round(this.x + 24 - w / 2) + ox, Math.round(this.y + 30) + oy, Math.round(w), 4, 'g3');
  if (this.state === 'dive') {
    HH.gfx.draw(ctx, SPR.galebeak(this), Math.round(this.x) + ox, Math.round(this.y - a) + oy, (this.inv >> 1) & 1 ? 'flash1' : this.pal, false, this.rot || 0);
    return;
  }
  const y0 = this.y; this.y -= a;
  draw0.call(this, ctx, ox, oy);
  this.y = y0;
  if (this.state === 'down') for (let k = 0; k < 3; k++) { const ang = this.t * 0.08 + k * 2.1; HH.gfx.draw(ctx, 'gstar', Math.round(this.x + 22 + Math.cos(ang) * 10) + ox, Math.round(this.y + 18 + Math.sin(ang) * 4) + oy, 'gold'); }
};
})(globalThis.HH = globalThis.HH || {});

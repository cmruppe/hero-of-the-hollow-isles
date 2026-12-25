// Cinderback, the lava tortoise: a warden of the volcano (original design; see PLAN_TOWNS_WARDENS.md).
//  - It plods toward you. Its shell of lava rock turns every blade and arrow.
//  - It draws into its shell and rolls at you, bouncing off the rocks, leaving a trail of fire that
//    burns for a while.
//  - A blast pod that goes off beside it tips it onto its back: then its soft belly takes the sword,
//    until it rights itself.
//  - Below half health it rolls more often and its fires last longer.
//  Quest 2's Cinderback (variant 1) rolls faster, rights itself sooner, and throws a ring of fire
//  when it stops rolling.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;
const G = () => HH.game, pl = () => HH.game.player;

// ---------- Classic art: 48x36, seen from above, head toward the bottom ----------
// 0, 1 walking (legs in turn), 2 drawn into the shell, 3 on its back (belly up, legs waving)
for (const f of [0, 1, 2, 3]) P('cinderback' + f, (p) => {
  if (f === 3) {
    // upside down: the pale plated belly, legs in the air
    for (const [x, y, s] of [[8, 8, -1], [40, 8, 1], [8, 26, -1], [40, 26, 1]]) { p.line(x, y, x + s * 5, y - 4, 2); p.disc(x + s * 5, y - 4, 2, 2); }
    p.ell(24, 18, 18, 13, 2); p.disc(24, 34, 4, 2);
    p.outline(1);
    p.ell(24, 18, 13, 9, 3);
    for (const y of [13, 18, 23]) p.line(14, y, 34, y, 2);
    p.line(24, 10, 24, 26, 2);
    return;
  }
  // legs (thick and clawed), stepping in turn
  if (f !== 2) {
    const a = f === 0 ? 2 : -2;
    for (const [x, y, s, k] of [[9, 9, -1, 1], [39, 9, 1, -1], [9, 27, -1, -1], [39, 27, 1, 1]]) { p.ell(x + s * 2, y + a * k, 5, 4, 2); for (const c of [-2, 0, 2]) p.px(x + s * 6, y + a * k + c, 1); }
    p.ell(24, 33, 6, 4.5, 2); // head, toward the bottom
  }
  // the domed shell of cracked lava rock: it glows through the cracks between its plates
  p.ell(24, 18, 19, 14, 3);
  p.outline(1);
  if (f !== 2) { p.px(21, 34, 3); p.px(27, 34, 3); p.px(21, 35, 1); p.px(27, 35, 1); } // glowing eyes
  // plates, with fire glowing in the cracks between them
  for (const [x, y, w, h] of [[24, 18, 6, 5], [13, 12, 5.5, 4.5], [35, 12, 5.5, 4.5], [13, 24, 5.5, 4.5], [35, 24, 5.5, 4.5], [24, 8, 5, 3.2], [24, 28, 5, 3.2], [6, 18, 2.5, 4], [42, 18, 2.5, 4]]) { p.ell(x, y, w, h, 2); p.px(Math.round(x - w / 3), Math.round(y - h / 3), 3); }
}, 48, 36);
P('lavaring', (p) => { p.disc(4, 4, 3.5, 3); p.disc(4, 4, 2, 2); p.outline(1); }, 8, 8);

DEF.cinderback = { name: 'Cinderback', pal: ['lavarock', 'lavarock2'], hp: [12, 20], dmg: [16, 24], speed: [1, 1.3], ai: 'cinderback', warden: 1, noKnock: 1, noDrop: 1 };
SPR.cinderback = (e) => 'cinderback' + (e.state === 'walk' ? (e.t >> 4) & 1 : { shell: 2, roll: 2, stop: 2, flip: 3, right: 3 }[e.state] || 0);

const big = (e) => {
  e.w = 48; e.h = 36;
  e.box = function () { return { x: this.x + 6, y: this.y + 5, w: 36, h: 28 }; };
  e.cx = function () { return this.x + 24; }; e.cy = function () { return this.y + 18; };
};
const quick = (e) => (e.v ? 0.75 : 1) * (e.hp <= e.maxHp / 2 ? 0.75 : 1);
const go = (e, state, t) => { e.state = state; e.timer = Math.round(t); };
const free = (e, x, y) => x >= 16 && y >= 16 && x <= 192 && y <= 124 && !HH.world.boxSolid(G().room, x + 8, y + 8, 32, 22, e);

AI.cinderback = {
  init(e) { big(e); e.spawnT = 0; e.bounces = 0; go(e, 'walk', 90); },
  update(e) {
    const p = pl(), g = G();
    if (e.timer > 0) e.timer--;
    e.harmless = e.state === 'flip' || e.state === 'right';
    switch (e.state) {
      case 'walk': {
        const dx = p.x + 8 - e.cx(), dy = p.y + 8 - e.cy(), d = Math.hypot(dx, dy) || 1, sp = e.v ? 0.55 : 0.4;
        const nx = e.x + dx / d * sp, ny = e.y + dy / d * sp;
        if (free(e, nx, e.y)) e.x = nx;
        if (free(e, e.x, ny)) e.y = ny;
        if (e.t % 24 === 0) HH.sfx && HH.sfx('bump');
        if (e.timer <= 0) { go(e, 'shell', 24); HH.sfx && HH.sfx('shut'); }
        break;
      }
      case 'shell':
        if (e.timer <= 0) {
          const dx = p.x + 8 - e.cx(), dy = p.y + 8 - e.cy(), d = Math.hypot(dx, dy) || 1, sp = (e.v ? 3.6 : 3) / Math.max(0.75, quick(e));
          e.vx = dx / d * sp; e.vy = dy / d * sp; e.bounces = 0; e.lastFire = null;
          go(e, 'roll', 999); HH.sfx && HH.sfx('rumble');
        }
        break;
      case 'roll': {
        let nx = e.x + e.vx, ny = e.y + e.vy;
        if (!free(e, nx, e.y)) { e.vx = -e.vx; nx = e.x; e.bounces++; G().shake = 4; HH.sfx && HH.sfx('bump'); }
        if (!free(e, e.x, ny)) { e.vy = -e.vy; ny = e.y; e.bounces++; G().shake = 4; HH.sfx && HH.sfx('bump'); }
        e.x = nx; e.y = ny;
        // a trail of fire, one flame every tile or so
        const fx = Math.round(e.cx() / 14), fy = Math.round((e.y + 26) / 14), k = fx + ',' + fy;
        if (k !== e.lastFire) { e.lastFire = k; g.spawn(new LavaFire(e.cx() - 8, e.y + 20, e.hp <= e.maxHp / 2 ? 300 : 200, e.v ? 12 : 8)); }
        if (e.bounces >= (e.v ? 4 : 3)) {
          go(e, 'stop', 30);
          if (e.v) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.spawn(new HH.Projectile(e.cx() - 4, e.cy() - 4, Math.cos(a) * 1.8, Math.sin(a) * 1.8, { spr: 'lavaring', pal: 'fire', dmg: 12, walls: true, life: 90 })); }
        }
        break;
      }
      case 'stop': if (e.timer <= 0) go(e, 'walk', (110 + HH.grand.int(60)) * quick(e)); break;
      case 'flip':
        if (e.t % 10 === 0) g.spawn(new HH.Effect(e.cx() + HH.grand.int(30) - 15, e.y + 6, 'spark', 'fire', 10, { vy: -0.5 }));
        if (e.timer <= 0) { go(e, 'right', 24); HH.sfx && HH.sfx('rumble'); }
        break;
      case 'right': if (e.timer <= 0) go(e, 'walk', 70 * quick(e)); break;
    }
  },
  onHit(e, dmg, dx, dy, src) {
    // a blast beside it tips it over
    if (src === 'bomb') {
      if (e.state === 'flip' || e.state === 'right') return 'ignore';
      go(e, 'flip', e.v ? 110 : 150); e.vx = e.vy = 0; e.harmless = true; G().shake = 8; HH.sfx && HH.sfx('stun');
      return 'hit';
    }
    if (e.state === 'flip' || e.state === 'right') return null; // the soft belly
    // the shell turns everything else
    HH.spark && HH.spark(e.cx() + (dx || 0) * 14, e.cy() + (dy || 0) * 10); HH.sfx && HH.sfx('block');
    return 'block';
  },
  onDie(e) {
    for (let i = 0; i < 4; i++) HH.puff(e.x + 8 + (i & 1) * 20, e.y + 4 + (i >> 1) * 14);
    for (const f of G().ents) if (f instanceof LavaFire) f.t = Math.max(f.t, f.life - 20);
    if (G().onWardenDown) G().onWardenDown(e);
  },
};

// fire left behind as it rolls: burns anyone who stands in it, then dies down
class LavaFire extends HH.Ent {
  constructor(x, y, life, dmg) { super(x, y); this.life = life; this.dmg = dmg; this.drawBelow = true; }
  update() {
    this.t++;
    if (this.t >= this.life) { this.dead = true; return; }
    const p = pl();
    if (this.t > 6 && p.inv <= 0 && !(p.airborne && p.airborne()) && HH.overlap({ x: this.x + 3, y: this.y + 4, w: 10, h: 10 }, p.hitbox())) G().hurtPlayer(this.dmg, this.x + 8, this.y + 8);
  }
  draw(ctx, ox, oy) {
    if (this.life - this.t < 30 && (this.t & 2)) return; // flickers out
    HH.gfx.draw(ctx, 'flame' + ((this.t >> 2) & 1), Math.round(this.x) + ox, Math.round(this.y) + oy, 'fire');
  }
}
HH.LavaFire = LavaFire;
})(globalThis.HH = globalThis.HH || {});

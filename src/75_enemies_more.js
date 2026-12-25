// More enemies (original designs): Wailer, Graspwall, Bulwark, Gulper, Wrapling, Batwraith, Coilsnake,
// Boing, Rockfall, Hexmage, Gazer, Cinderling.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;
const G = () => HH.game;
const pl = () => HH.game.player;

// ---------- art ----------
for (const f of [0, 1]) P('wail' + f, (p) => {
  p.disc(8, 6, 5, 2); p.rect(3, 6, 10, 6, 2);
  for (let x = 3; x < 13; x += 3) p.rect(x + f, 12, 2, 3, 2);
  p.outline(1); p.ell(6, 6, 1.2, 2, 1); p.ell(10, 6, 1.2, 2, 1); p.ell(8, 10, 1.5, 1.2 + f, 1);
});
for (const f of [0, 1]) P('grasp' + f, (p) => {
  p.ell(8, 10, 5, 4, 2);
  for (let i = 0; i < 4; i++) p.rect(3 + i * 3, 3 + (i === 0 || i === 3 ? 2 : 0) + f, 2, 6, 2);
  p.rect(12, 8 - f, 3, 2, 2);
  p.outline(1); p.rect(5, 11, 6, 1, 3);
});
for (const d of ['d', 'u', 'r']) for (const f of [0, 1]) P('bulw_' + d + f, (p) => {
  p.rect(5 + f, 13, 2, 3, 2); p.rect(9 - f, 13, 2, 3, 2);
  p.rect(4, 6, 8, 8, 2); p.disc(8, 4.5, 3.5, 2);
  if (d === 'd') { p.rect(2, 7, 12, 7, 3); }
  if (d === 'r') { p.rect(10, 4, 4, 10, 3); }
  p.outline(1);
  if (d === 'd') { p.rect(7, 8, 2, 4, 1); p.rect(5, 10, 6, 1, 1); p.px(6, 4, 1); p.px(9, 4, 1); }
  if (d === 'u') { p.rect(6, 2, 4, 1, 3); p.line(3, 6, 3, 13, 3); }
  if (d === 'r') { p.px(9, 4, 1); p.rect(11, 8, 2, 2, 1); }
});
for (const f of [0, 1]) P('gulp' + f, (p) => {
  p.ell(8, 9, 7, 6.5 - f * 0.5, 2); p.outline(1);
  p.ell(8, 10, 4.5, 2.5 + f, 1); p.px(5, 5, 3); p.px(11, 5, 3); p.px(4, 7, 3); p.px(12, 7, 3);
});
for (const f of [0, 1]) P('wrap' + f, (p) => {
  p.rect(5 + f, 13, 2, 3, 2); p.rect(9 - f, 13, 2, 3, 2); p.rect(4, 6, 8, 8, 2); p.disc(8, 4.5, 3.6, 2);
  p.line(4, 7, 1, 9 - f, 2); p.line(11, 7, 14, 9 - (1 - f), 2);
  p.outline(1);
  for (let y = 3; y < 15; y += 3) p.line(4, y, 12, y + 1, 3);
  p.px(6, 4, 1); p.px(10, 5, 1);
});
for (const f of [0, 1]) P('wraith' + f, (p) => {
  if (f === 0) { p.line(0, 2, 6, 8, 2); p.line(1, 3, 6, 9, 2); p.line(0, 2, 2, 10, 2); }
  else { p.line(0, 13, 6, 8, 2); p.line(1, 12, 6, 9, 2); p.line(2, 14, 5, 9, 2); }
  p.mirror(); p.disc(8, 8, 3, 2); p.outline(1); p.px(7, 7, 3); p.px(9, 7, 3); p.px(8, 10, 3);
});
for (const d of ['d', 'u', 'r']) for (const f of [0, 1]) P('snake_' + d + f, (p) => {
  if (d === 'r') { p.ell(7, 11, 6, 3, 2); p.disc(12, 6, 3, 2); p.rect(9, 7, 3, 4, 2); }
  else { p.ell(8, 11, 4, 4.5, 2); p.disc(8, d === 'd' ? 6 : 5, 3.2, 2); }
  p.outline(1);
  if (d === 'r') { p.px(13, 5, 3); p.line(15, 6, 15, 7 + f, 3); }
  if (d === 'd') { p.px(7, 6, 3); p.px(9, 6, 3); p.rect(8, 9, 1, 1 + f, 3); }
  p.rect(5, 12, 6, 1, 3);
});
for (const f of [0, 1]) P('boing' + f, (p) => {
  p.disc(8, 8, 5 - f, 2); p.disc(8, 8, 2.5, 3); p.outline(1);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + f * 0.8; p.px(8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, 3); }
});
P('rock', (p) => { p.disc(8, 9, 6, 2); p.outline(1); p.rect(5, 6, 3, 2, 3); p.px(10, 11, 1); p.px(6, 12, 1); });
for (const f of [0, 1]) P('hex' + f, (p) => {
  p.rect(4, 7, 8, 8, 2); p.rect(3, 13, 10, 3, 2); p.disc(8, 5, 3.5, 2); p.line(8, 0, 4, 4, 2); p.line(8, 0, 12, 4, 2);
  p.outline(1); p.rect(6, 5, 1, 1, 3); p.rect(9, 5, 1, 1, 3);
  p.line(13, 3 + f, 13, 14, 1); p.disc(13, 3 + f, 1.4, 3);
});
P('gazer', (p) => {
  p.rect(2, 2, 12, 12, 1); p.rect(3, 3, 10, 10, 2); p.ell(8, 8, 4, 3, 3); p.disc(8, 8, 1.6, 1);
  p.rect(2, 2, 12, 1, 3); p.rect(2, 2, 1, 12, 3);
});
for (const f of [0, 1]) P('cinder' + f, (p) => {
  p.ell(8, 11, 5, 4 - f, 2); p.ell(8 + (f ? 1 : -1), 6, 2.4, 4, 2); p.outline(1);
  p.ell(8, 11, 2.5, 2, 3); p.px(6, 10, 1); p.px(10, 10, 1);
});

// ---------- definitions ----------
Object.assign(DEF, {
  wailer:  { name: 'Wailer', pal: ['ghost', 'purple'], hp: [2, 3], dmg: [8, 16], speed: [0.6, 0.8], ai: 'wailer', tier: 2, flying: 1 },
  grasp:   { name: 'Graspwall', pal: ['blue', 'purple'], hp: [2, 3], dmg: [8, 8], speed: [0.6, 0.8], ai: 'grasp', tier: 3, noKnock: 1 },
  bulwark: { name: 'Bulwark', pal: ['blue', 'red'], hp: [4, 8], dmg: [16, 24], speed: [0.5, 0.75], ai: 'bulwark', tier: 3 },
  gulper:  { name: 'Gulper', pal: ['slime', 'orange'], hp: [6, 8], dmg: [8, 16], speed: [0.35, 0.5], ai: 'gulper', tier: 3, noKnock: 1 },
  wrap:    { name: 'Wrapling', pal: ['bone', 'brown'], hp: [5, 7], dmg: [16, 16], speed: [0.4, 0.5], ai: 'walker', tier: 2, burns: 1 },
  wraith:  { name: 'Batwraith', pal: ['purple', 'red'], hp: [1, 2], dmg: [8, 16], speed: [2, 2.5], ai: 'bat', tier: 2, light: 1 },
  snake:   { name: 'Coilsnake', pal: ['orange', 'blue'], hp: [1, 2], dmg: [8, 8], speed: [0.5, 0.75], ai: 'snake', tier: 1 },
  boing:   { name: 'Boing', pal: ['fire', 'purple'], hp: [99, 99], dmg: [8, 8], speed: [1.2, 1.5], ai: 'boing', tier: 1, trap: 1, noKnock: 1 },
  rockfall:{ name: 'Rockfall', pal: ['brown', 'gray'], hp: [99, 99], dmg: [8, 16], speed: [2, 2.5], ai: 'rockfall', tier: 1, trap: 1, noKnock: 1 },
  hexmage: { name: 'Hexmage', pal: ['purple', 'red'], hp: [4, 6], dmg: [16, 24], speed: [0, 0], ai: 'hexmage', tier: 3 },
  gazer:   { name: 'Gazer', pal: ['gray', 'gray'], hp: [99, 99], dmg: [8, 8], speed: [0, 0], ai: 'gazer', tier: 1, trap: 1, noKnock: 1 },
  cinder:  { name: 'Cinderling', pal: ['fire', 'ember'], hp: [2, 3], dmg: [8, 16], speed: [1, 1.5], ai: 'hopper', tier: 2 },
});
Object.assign(SPR, {
  wailer: (e) => 'wail' + ((e.t >> 4) & 1),
  grasp: (e) => 'grasp' + ((e.t >> 3) & 1),
  bulwark: (e) => 'bulw_' + (e.dir === 'left' ? 'r' : e.dir[0]) + ((e.t >> 3) & 1),
  gulper: (e) => 'gulp' + ((e.t >> 4) & 1),
  wrap: (e) => 'wrap' + ((e.t >> 3) & 1),
  wraith: (e) => 'wraith' + ((e.t >> 1) & 1),
  snake: (e) => 'snake_' + (e.dir === 'left' ? 'r' : e.dir[0]) + ((e.t >> 3) & 1),
  boing: (e) => 'boing' + ((e.t >> 2) & 1),
  rockfall: () => 'rock',
  hexmage: (e) => 'hex' + ((e.t >> 3) & 1),
  gazer: () => 'gazer',
  cinder: (e) => 'cinder' + (e.air ? 0 : 1),
});
const flip0 = HH.Enemy.prototype.flipX;
HH.Enemy.prototype.flipX = function (e) {
  if ((e.type === 'bulwark' || e.type === 'snake') && e.dir === 'left') return true;
  return flip0 ? flip0.call(this, e) : false;
};

// Wailer: drifts through walls toward the hero; now and then calls up another wailer (max 4).
AI.wailer = {
  init(e) { e.flying = true; e.call = 240 + HH.grand.int(200); },
  update(e) {
    const p = pl();
    const [vx, vy] = HH.aimAt(e.x, e.y, p.x, p.y, e.speed);
    e.x = HH.clamp(e.x + vx + Math.sin(e.t / 20) * 0.4, 8, 232); e.y = HH.clamp(e.y + vy, 8, 152);
    if (--e.call <= 0) {
      e.call = 300 + HH.grand.int(200);
      if (G().ents.filter(x => x.type === 'wailer' && !x.dead).length < 4) {
        const w = new HH.Enemy('wailer', 0, HH.clamp(e.x + (HH.grand() < 0.5 ? -32 : 32), 16, 224), e.y, {});
        w.noDrop = true;
        G().spawn(w); HH.sfx && HH.sfx('wail');
      }
    }
  },
};
// Graspwall: rises out of the wall beside the hero; a grab drags the hero back to the vault entrance.
AI.grasp = {
  init(e) { e.flying = true; e.hidden = true; e.harmless = true; e.phase = 'wait'; e.timer = 60 + HH.grand.int(60); },
  update(e) {
    const p = pl();
    e.timer--;
    if (e.phase === 'wait') {
      if (e.timer > 0) return;
      const near = p.x < 56 ? 'left' : p.x > 184 ? 'right' : p.y < 48 ? 'up' : p.y > 112 ? 'down' : null;
      if (!near) { e.timer = 30; return; }
      e.x = near === 'left' ? 16 : near === 'right' ? 224 : HH.clamp(p.x, 32, 208);
      e.y = near === 'up' ? 16 : near === 'down' ? 144 : HH.clamp(p.y, 32, 128);
      e.phase = 'reach'; e.hidden = false; e.harmless = true; e.timer = 120;
    } else if (e.phase === 'reach') {
      e.harmless = false;
      const [vx, vy] = HH.aimAt(e.x, e.y, p.x, p.y, e.speed);
      e.x += vx; e.y += vy;
      if (e.timer <= 0) { e.phase = 'wait'; e.hidden = true; e.harmless = true; e.timer = 90 + HH.grand.int(90); }
    }
  },
};
const touch0 = HH.Enemy.prototype.touchPlayer;
HH.Enemy.prototype.touchPlayer = function () {
  if (this.type === 'grasp' && !this.hidden && !this.harmless && this.spawnT <= 0) {
    const p = pl();
    if (HH.overlap(this.box(), p.hitbox()) && G().vault && !G().transition) {
      HH.sfx && HH.sfx('grab');
      const v = G().vault;
      p.state = 'busy'; p.timer = 40; this.dead = true;
      G().fade(() => HH.dungeon.open(v.n, v.ret));
      return;
    }
  }
  if (this.type === 'gulper' && this.spawnT <= 0 && !this.full) {
    const p = pl();
    if (HH.overlap(this.box(), p.hitbox()) && p.inv <= 0 && p.state === 'walk') {
      this.full = 70; p.state = 'busy'; p.timer = 70; p.hiddenIn = this; p.x = this.x; p.y = this.y;
      HH.sfx && HH.sfx('gulp');
      return;
    }
  }
  touch0.call(this);
};
// Bulwark: a shield in front blocks sword and arrows; strike from the side or behind.
AI.bulwark = {
  init(e) { AI.walker.init(e); },
  update(e) { AI.walker.update(e); },
  onHit(e, dmg, dx, dy, src) {
    if (src === 'bomb' || src === 'fire') return null;
    const [fx, fy] = HH.DIRS[e.dir];
    if ((dx && dx === -fx) || (dy && dy === -fy)) { HH.spark(e.x, e.y); HH.sfx && HH.sfx('block'); return 'block'; }
    return null;
  },
};
// Gulper: lumbers toward the hero and swallows them, spitting them out with a bite.
AI.gulper = {
  init(e) { AI.walker.init(e); },
  update(e) {
    if (e.full > 0) {
      e.full--;
      const p = pl();
      p.x = e.x; p.y = e.y;
      if (HH.input.pressed.A || HH.input.pressed.B) e.full -= 6;
      if (e.full <= 0) {
        e.full = 0; p.hiddenIn = null; p.state = 'walk'; p.inv = 0;
        G().hurtPlayer(e.dmg, e.cx(), e.cy() - 16);
        e.cool = 90;
      }
      return;
    }
    if (e.cool > 0) e.cool--;
    AI.walker.update(e);
  },
};
const touch1 = HH.Enemy.prototype.touchPlayer;
HH.Enemy.prototype.touchPlayer = function () { if (this.type === 'gulper' && this.cool > 0) return; touch1.call(this); };
const pdraw = HH.Player.prototype.draw;
HH.Player.prototype.draw = function (ctx, ox, oy) { if (this.hiddenIn && !this.hiddenIn.dead) return; this.hiddenIn = null; pdraw.call(this, ctx, ox, oy); };
const die0 = HH.Enemy.prototype.die;
HH.Enemy.prototype.die = function () {
  if (this.type === 'gulper' && this.full) { const p = pl(); p.hiddenIn = null; p.state = 'walk'; }
  die0.call(this);
};
// Wrapling: burns easily (fire does triple damage).
const hit0 = HH.Enemy.prototype.hit;
HH.Enemy.prototype.hit = function (dmg, dx, dy, src, ent) {
  if (this.def.burns && src === 'fire') dmg *= 3;
  return hit0.call(this, dmg, dx, dy, src, ent);
};
// Coilsnake: wanders; when lined up with the hero it charges at triple speed.
AI.snake = {
  init(e) { AI.walker.init(e); e.base = e.speed; },
  update(e) {
    const p = pl();
    if (e.x % 16 === 0 && e.y % 16 === 0) {
      e.speed = e.base;
      if (Math.abs(p.y - e.y) < 8) { e.dir = p.x > e.x ? 'right' : 'left'; e.speed = e.base * 3; }
      else if (Math.abs(p.x - e.x) < 8) { e.dir = p.y > e.y ? 'down' : 'up'; e.speed = e.base * 3; }
      e.speed = Math.min(e.speed, 2);
    }
    AI.walker.update(e);
  },
};
// Boing: an unkillable spark ball bouncing at angles; touching it jinxes the sword for a while.
AI.boing = {
  init(e) { e.flying = true; e.invulnerable = true; e.vx = (HH.grand() < 0.5 ? -1 : 1) * e.speed; e.vy = (HH.grand() < 0.5 ? -1 : 1) * e.speed; },
  update(e) {
    const nx = e.x + e.vx, ny = e.y + e.vy;
    if (e.blockedAt(nx, e.y)) e.vx = -e.vx; else e.x = nx;
    if (e.blockedAt(e.x, ny)) e.vy = -e.vy; else e.y = ny;
  },
};
const touch2 = HH.Enemy.prototype.touchPlayer;
HH.Enemy.prototype.touchPlayer = function () {
  if (this.type === 'boing') {
    const p = pl();
    if (p.inv <= 0 && HH.overlap(this.box(), p.hitbox())) { p.jinx = 240; HH.sfx && HH.sfx('jinx'); }
  }
  touch2.call(this);
};
// Rockfall: boulders tumble down the screen from the top edge, then a new one falls.
AI.rockfall = {
  init(e) { e.flying = true; e.invulnerable = true; e.y = -16 - HH.grand.int(120); e.x = 16 + HH.grand.int(13) * 16; e.vy = e.speed; e.bounce = 0; },
  update(e) {
    e.y += e.vy; e.x += Math.sin(e.t / 6) * 0.6;
    e.harmless = e.y < 0;
    if (e.y > 176) { e.y = -16 - HH.grand.int(60); e.x = 16 + HH.grand.int(13) * 16; }
  },
};
// Hexmage: blinks to a spot in line with the hero, fires a bolt, blinks away.
AI.hexmage = {
  init(e) { e.flying = true; e.phase = 'gone'; e.hidden = true; e.harmless = true; e.timer = 40 + HH.grand.int(40); },
  update(e) {
    e.timer--;
    const p = pl();
    if (e.phase === 'gone' && e.timer <= 0) {
      for (let i = 0; i < 12; i++) {
        const horiz = HH.grand() < 0.5;
        const x = horiz ? 32 + HH.grand.int(11) * 16 : Math.round(p.x / 16) * 16;
        const y = horiz ? Math.round(p.y / 16) * 16 : 32 + HH.grand.int(6) * 16;
        if (Math.abs(x - p.x) + Math.abs(y - p.y) < 40 || e.blockedAt(x, y)) continue;
        e.x = x; e.y = y; e.dir = HH.dirTo(p.x - x, p.y - y);
        e.phase = 'in'; e.timer = 50; e.hidden = false; return;
      }
      e.timer = 20;
    } else if (e.phase === 'in') {
      e.harmless = e.timer > 35;
      if (e.timer === 20) {
        const [dx, dy] = HH.DIRS[e.dir];
        G().spawn(new HH.Projectile(e.x + dx * 8, e.y + dy * 8, dx * 3, dy * 3, { dmg: e.v ? 24 : 16, spr: 'magic', pal: 'magic', flash: 'purple', block: 2, walls: false }));
        HH.sfx && HH.sfx('magic');
      }
      if (e.timer <= 0) { e.phase = 'gone'; e.hidden = true; e.harmless = true; e.timer = 50 + HH.grand.int(50); }
    }
  },
};
// Gazer: a carved eye in the floor that fires at the hero. Cannot be hurt.
AI.gazer = {
  init(e) { e.invulnerable = true; e.harmless = true; e.cool = 60 + HH.grand.int(90); e.drawBelow = true; },
  update(e) {
    if (--e.cool <= 0) { e.cool = 120 + HH.grand.int(80); HH.enemyShoot(e, 'fire'); }
  },
};

// Jinx: the sword is unusable for a while after touching a Boing.
const pupdate = HH.Player.prototype.update;
HH.Player.prototype.update = function () {
  if (this.jinx > 0) { this.jinx--; if (HH.input.pressed.A) HH.input.pressed.A = false; }
  pupdate.call(this);
};

})(globalThis.HH = globalThis.HH || {});

// More bosses (original designs): Crabtyrant, Dustdevil, Eyestalk, Stormwing, Ashen Warden, Morrowgast.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;
const G = () => HH.game;
const pl = () => HH.game.player;
const big = (e) => { e.w = 32; e.h = 32; e.box = function () { return { x: this.x + 3, y: this.y + 4, w: 26, h: 26 }; }; e.cx = function () { return this.x + 16; }; e.cy = function () { return this.y + 16; }; };
const fireAt = (x, y, n, spread, speed) => {
  const p = pl();
  const base = Math.atan2(p.y + 8 - y, p.x + 8 - x);
  for (let i = 0; i < n; i++) {
    const a = base + (i - (n - 1) / 2) * spread;
    G().spawn(new HH.Projectile(x - 8, y - 8, Math.cos(a) * speed, Math.sin(a) * speed, { dmg: 16, spr: (t) => 'fireball' + ((t >> 2) & 1), pal: 'fire', block: 2, walls: false, noRot: true }));
  }
  HH.sfx && HH.sfx('fire');
};
const ring = (x, y, n, speed, pal) => {
  for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; G().spawn(new HH.Projectile(x - 8, y - 8, Math.cos(a) * speed, Math.sin(a) * speed, { dmg: 16, spr: (t) => 'fireball' + ((t >> 2) & 1), pal: pal || 'fire', block: 2, walls: false, noRot: true })); }
};
const bossDown = (e) => { if (G().onBossDead) G().onBossDead(e); };
const partsAlive = (e) => (e.parts || []).some(p => !p.dead);
const blockHit = (e) => { HH.spark(e.x + 8, e.y + 8); HH.sfx && HH.sfx('block'); return 'block'; };

// ---------- art ----------
P('tyrant', (p) => {
  p.ell(16, 18, 14, 10, 2); p.ell(16, 16, 11, 7, 3);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.line(16 + s * 10, 22 + i * 3, 16 + s * 15, 26 + i * 2, 2);
  p.disc(11, 9, 2.6, 2); p.disc(21, 9, 2.6, 2);
  p.outline(1); p.px(11, 8, 1); p.px(21, 8, 1);
  for (let x = 8; x < 25; x += 4) p.px(x, 14, 2);
  p.rect(12, 22, 8, 1, 1);
}, 32, 32);
for (const f of [0, 1]) P('claw' + f, (p) => {
  p.ell(8, 10, 6, 5, 2);
  if (f) { p.line(4, 6, 2, 0, 2); p.line(12, 6, 14, 0, 2); p.line(5, 6, 3, 0, 2); p.line(11, 6, 13, 0, 2); }
  else { p.ell(8, 4, 4, 3, 2); }
  p.outline(1); p.px(6, 9, 3); p.rect(5, 12, 6, 1, 1);
});
for (const f of [0, 1, 2]) P('devil' + f, (p) => {
  for (let i = 0; i < 6; i++) { const y = 4 + i * 4, w = 6 + i * 2; const o = ((i + f) % 3) - 1; p.rect(16 - w / 2 + o * 2, y, w, 3, i % 2 ? 2 : 3); }
  p.outline(1);
  p.px(13 + f, 12, 1); p.px(18 - f, 16, 1);
}, 32, 32);
P('stone', (p) => { p.disc(8, 8, 5.5, 2); p.outline(1); p.rect(5, 6, 3, 2, 3); p.px(10, 10, 1); });
for (const f of [0, 1, 2]) P('eye' + f, (p) => {
  p.rect(13, 22, 6, 10, 2);
  p.ell(16, 13, 13, 10, 2);
  p.outline(1);
  if (f === 0) { p.rect(5, 13, 22, 1, 1); for (let x = 7; x < 26; x += 3) p.px(x, 14, 1); }
  else { p.ell(16, 13, 9, f === 1 ? 3 : 6.5, 3); p.disc(16, 13, f === 1 ? 2 : 3.5, 1); p.px(17, 12, 3); }
}, 32, 32);
for (const f of [0, 1]) P('wing' + f, (p) => {
  p.ell(16, 16, 5, 7, 2); p.disc(16, 8, 4, 2);
  for (let i = 0; i < 5; i++) { const y = f ? 10 + i * 2 : 16 + i; p.line(12, 13 + i, 1 + i, y, 2); }
  p.mirror();
  p.outline(1); p.px(15, 7, 3); p.px(17, 7, 3); p.line(16, 10, 16, 12, 3); p.rect(14, 22, 4, 4, 3);
}, 32, 32);
P('feather', (p) => { p.ell(8, 8, 2.5, 6, 2); p.line(8, 2, 8, 15, 3); p.outline(1); });
for (const d of ['d', 'u', 'r']) for (const f of [0, 1]) P('warden_' + d + f, (p) => {
  p.rect(9 + f * 2, 26, 5, 6, 2); p.rect(18 - f * 2, 26, 5, 6, 2);
  p.rect(7, 10, 18, 17, 2); p.disc(16, 8, 6, 2); p.line(10, 3, 7, 0, 2); p.line(22, 3, 25, 0, 2);
  if (d === 'd') p.rect(4, 13, 24, 14, 3);
  if (d === 'r') p.rect(21, 9, 8, 18, 3);
  p.outline(1);
  if (d === 'd') { p.rect(15, 15, 2, 9, 1); p.rect(10, 19, 12, 1, 1); p.rect(12, 7, 2, 2, 1); p.rect(18, 7, 2, 2, 1); }
  if (d === 'u') { p.rect(8, 12, 16, 1, 3); p.line(26, 6, 26, 27, 3); }
  if (d === 'r') { p.rect(19, 7, 2, 2, 1); }
}, 32, 32);
for (const f of [0, 1]) P('gast' + f, (p) => {
  p.ell(16, 13, 12, 11, 2); p.rect(4, 13, 24, 12, 2);
  for (let x = 4; x < 28; x += 6) p.rect(x + f * 2, 25, 4, 5, 2);
  p.line(6, 4, 2, 0, 2); p.line(26, 4, 30, 0, 2);
  p.outline(1);
  p.ell(11, 12, 2.5, 3, 3); p.ell(21, 12, 2.5, 3, 3); p.px(11, 13, 1); p.px(21, 13, 1);
  p.ell(16, 20, 5, 2 + f, 1);
}, 32, 32);

// ---------- definitions ----------
Object.assign(DEF, {
  tyrant:  { name: 'Crabtyrant', pal: ['red', 'purple'], hp: [6, 8], dmg: [16, 24], speed: [0.6, 0.8], ai: 'tyrant', boss: 1, noKnock: 1, noDrop: 1 },
  claw:    { name: 'Crabtyrant claw', pal: ['red', 'purple'], hp: [3, 4], dmg: [16, 16], speed: [0, 0], ai: 'claw', bossPart: 1, noKnock: 1, noDrop: 1 },
  devil:   { name: 'Dustdevil', pal: ['orange', 'brown'], hp: [6, 8], dmg: [16, 24], speed: [0.8, 1], ai: 'devil', boss: 1, noKnock: 1, noDrop: 1 },
  dstone:  { name: 'Dustdevil stone', pal: ['brown', 'gray'], hp: [2, 3], dmg: [16, 16], speed: [0, 0], ai: 'orbit', bossPart: 1, noKnock: 1, noDrop: 1 },
  eyestalk:{ name: 'Eyestalk', pal: ['purple', 'red'], hp: [3, 4], dmg: [16, 24], speed: [0, 0], ai: 'eyestalk', boss: 1, noKnock: 1, noDrop: 1 },
  storm:   { name: 'Stormwing', pal: ['blue', 'purple'], hp: [6, 8], dmg: [16, 24], speed: [1, 1.2], ai: 'storm', boss: 1, noKnock: 1, noDrop: 1, flying: 1 },
  sfeather:{ name: 'Stormwing feather', pal: ['blue', 'purple'], hp: [1, 2], dmg: [8, 16], speed: [0, 0], ai: 'orbit', bossPart: 1, noKnock: 1, noDrop: 1 },
  warden:  { name: 'Ashen Warden', pal: ['gray', 'dark'], hp: [8, 12], dmg: [24, 32], speed: [0.5, 0.7], ai: 'warden', boss: 1, noKnock: 1, noDrop: 1 },
  gast:    { name: 'Morrowgast', pal: ['purple', 'dark'], hp: [8, 10], dmg: [24, 32], speed: [0, 0], ai: 'gast', boss: 1, noKnock: 1, noDrop: 1, flying: 1 },
});
Object.assign(SPR, {
  tyrant: () => 'tyrant',
  claw: (e) => 'claw' + (e.snap > 0 ? 1 : 0),
  devil: (e) => 'devil' + ((e.t >> 2) % 3),
  dstone: () => 'stone',
  eyestalk: (e) => 'eye' + e.open,
  storm: (e) => 'wing' + ((e.t >> 3) & 1),
  sfeather: () => 'feather',
  warden: (e) => 'warden_' + (e.dir === 'left' ? 'r' : e.dir[0]) + ((e.t >> 4) & 1),
  gast: (e) => 'gast' + ((e.t >> 4) & 1),
});
const flip1 = HH.Enemy.prototype.flipX;
HH.Enemy.prototype.flipX = function (e) { if (e.type === 'warden' && e.dir === 'left') return true; return flip1 ? flip1.call(this, e) : false; };

// Crabtyrant: shell is hard while both claws live. Claws snap toward the hero.
AI.tyrant = {
  init(e) {
    big(e); e.x = 112; e.y = 40; e.spawnT = 0; e.dir = 'right';
    e.parts = [-1, 1].map(side => new HH.Enemy('claw', e.v, 0, 0, { spawnT: 0, body: e, side }));
  },
  update(e) {
    if (!e.added) { e.added = true; e.parts.forEach(c => G().spawn(c)); }
    const fast = !partsAlive(e);
    const sp = e.speed * (fast ? 1.8 : 1);
    e.x += (e.dir === 'right' ? 1 : -1) * sp;
    if (e.x > 176) e.dir = 'left';
    if (e.x < 48) e.dir = 'right';
    e.y = 40 + Math.sin(e.t / 50) * 24;
    if (fast && (e.t % 90) === 0) fireAt(e.x + 16, e.y + 20, 2, 0.4, 1.8);
  },
  onHit(e) { return partsAlive(e) ? blockHit(e) : null; },
  onDie: bossDown,
};
AI.claw = {
  init(e) { e.snap = 0; e.cool = 60 + HH.grand.int(60); e.ext = 0; },
  update(e) {
    const b = e.body;
    if (e.snap > 0) { e.snap--; e.ext = Math.min(28, e.ext + 3); } else e.ext = Math.max(0, e.ext - 1);
    if (--e.cool <= 0) { e.snap = 24; e.cool = 80 + HH.grand.int(60); }
    const p = pl();
    const ang = Math.atan2(p.y - (b.y + 16), p.x - (b.x + 16 + e.side * 18));
    e.x = b.x + 8 + e.side * 22 + Math.cos(ang) * e.ext;
    e.y = b.y + 18 + Math.max(0, Math.sin(ang)) * e.ext;
  },
};
// Dustdevil: a whirlwind guarded by orbiting stones; the wind tugs at the hero until the stones fall.
AI.devil = {
  init(e) {
    big(e); e.x = 112; e.y = 60; e.spawnT = 0; e.ang = 0.7;
    e.parts = [0, 1, 2, 3].map(i => new HH.Enemy('dstone', e.v, 0, 0, { spawnT: 0, body: e, a0: i * Math.PI / 2, rad: 30 }));
  },
  update(e) {
    if (!e.added) { e.added = true; e.parts.forEach(s => G().spawn(s)); }
    const guarded = partsAlive(e);
    const sp = e.speed * (guarded ? 1 : 1.5);
    e.x += Math.cos(e.ang) * sp; e.y += Math.sin(e.ang) * sp;
    if (e.x < 40 || e.x > 184) { e.ang = Math.PI - e.ang; e.x = HH.clamp(e.x, 40, 184); }
    if (e.y < 36 || e.y > 108) { e.ang = -e.ang; e.y = HH.clamp(e.y, 36, 108); }
    if (guarded) {
      const p = pl();
      if (p.state === 'walk' && !G().room.solidAt(Math.floor((p.x + 8 + Math.sign(e.x + 8 - p.x) * 9) / 16), Math.floor((p.y + 12) / 16))) p.x += Math.sign(e.x + 8 - p.x) * 0.25;
    } else if (e.t % 70 === 0) ring(e.x + 16, e.y + 16, 6, 1.4, 'orange');
  },
  onHit(e) { return partsAlive(e) ? blockHit(e) : null; },
  onDie: bossDown,
};
AI.orbit = {
  init(e) { e.flying = true; },
  update(e) {
    const b = e.body;
    const a = e.a0 + e.t / (e.type === 'sfeather' ? 30 : 22);
    const r = e.rad + (e.type === 'sfeather' ? Math.sin(e.t / 40) * 14 : 0);
    e.x = b.x + 8 + Math.cos(a) * r; e.y = b.y + 8 + Math.sin(a) * r;
  },
};
// Eyestalk: the eye opens now and then. Only an arrow into the open eye hurts it.
AI.eyestalk = {
  init(e) { big(e); e.x = 112; e.y = 28; e.spawnT = 0; e.open = 0; e.timer = 90; },
  update(e) {
    e.timer--;
    if (e.timer <= 0) {
      if (e.open === 0) { e.open = 1; e.timer = 10; }
      else if (e.open === 1) { e.open = 2; e.timer = 90; fireAt(e.x + 16, e.y + 18, 3, 0.35, 1.6); }
      else { e.open = 0; e.timer = 90 + HH.grand.int(60); }
    }
    e.x = 112 + Math.sin(e.t / 60) * 40;
  },
  onHit(e, dmg, dx, dy, src) { if (e.open === 2 && src === 'arrow') return null; return blockHit(e); },
  onDie: bossDown,
};
// Stormwing: circles the room inside a ring of feathers, then swoops when the feathers are gone.
AI.storm = {
  init(e) {
    big(e); e.x = 112; e.y = 56; e.spawnT = 0; e.drawAbove = true; e.phase = 'circle';
    e.parts = [0, 1, 2, 3, 4, 5].map(i => new HH.Enemy('sfeather', e.v, 0, 0, { spawnT: 0, body: e, a0: i * Math.PI / 3, rad: 36 }));
  },
  update(e) {
    if (!e.added) { e.added = true; e.parts.forEach(s => G().spawn(s)); }
    const p = pl();
    if (e.phase === 'swoop') {
      e.x += e.vx; e.y += e.vy;
      if (--e.timer <= 0) e.phase = 'circle';
      return;
    }
    const t = e.t / 70;
    e.x = 104 + Math.cos(t) * 64; e.y = 56 + Math.sin(t * 2) * 30;
    if (!partsAlive(e) && e.t % 150 === 0) { const [vx, vy] = HH.aimAt(e.x + 16, e.y + 16, p.x + 8, p.y + 8, 3); e.vx = vx; e.vy = vy; e.phase = 'swoop'; e.timer = 30; HH.sfx && HH.sfx('swoop'); }
    if (e.t % 120 === 60) fireAt(e.x + 16, e.y + 16, 1, 0, 2);
  },
  onHit(e) { return partsAlive(e) ? blockHit(e) : null; },
  onDie: bossDown,
};
// Ashen Warden: a towering knight with a front shield; calls Cinderlings to its side.
AI.warden = {
  init(e) { big(e); e.x = 112; e.y = 40; e.spawnT = 0; e.dir = 'down'; e.call = 240; },
  update(e) {
    const p = pl();
    if (e.t % 40 === 0) e.dir = HH.dirTo(p.x - e.x - 8, p.y - e.y - 8);
    const [dx, dy] = HH.DIRS[e.dir];
    const nx = HH.clamp(e.x + dx * e.speed, 32, 176), ny = HH.clamp(e.y + dy * e.speed, 32, 112);
    e.x = nx; e.y = ny;
    if (--e.call <= 0) {
      e.call = 360;
      if (G().ents.filter(x => x.type === 'cinder' && !x.dead).length < 3) for (const s of [-1, 1]) { const c = new HH.Enemy('cinder', 0, HH.clamp(e.x + 8 + s * 32, 32, 208), HH.clamp(e.y + 16, 32, 128), {}); c.noDrop = true; G().spawn(c); }
    }
    if (e.t % 100 === 50) fireAt(e.x + 16, e.y + 16, 3, 0.25, 1.8);
  },
  onHit(e, dmg, dx, dy, src) {
    if (src === 'bomb') return null;
    const [fx, fy] = HH.DIRS[e.dir];
    if ((dx && dx === -fx) || (dy && dy === -fy)) return blockHit(e);
    return null;
  },
  onDie: bossDown,
};
// Morrowgast: unseen except when struck. Sword blows wear it down until it reels; only a
// Glass Arrow ends it while it reels.
AI.gast = {
  init(e) { big(e); e.x = 112; e.y = 48; e.spawnT = 0; e.ghost = true; e.reel = 0; e.seen = 0; e.cool = 80; e.tx = e.x; e.ty = e.y; e.hpWear = e.hp; e.hp = 99; },
  update(e) {
    if (e.seen > 0) e.seen--;
    if (e.reel > 0) { e.reel--; if (e.reel === 0) { e.hpWear = 3; HH.sfx && HH.sfx('wail'); } return; }
    if (Math.abs(e.x - e.tx) + Math.abs(e.y - e.ty) < 2 || e.t % 120 === 0) { e.tx = 40 + HH.grand.int(144); e.ty = 32 + HH.grand.int(80); }
    const [vx, vy] = HH.aimAt(e.x, e.y, e.tx, e.ty, 0.9);
    e.x += vx; e.y += vy;
    if (--e.cool <= 0) { e.cool = 90 + HH.grand.int(60); if (HH.grand() < 0.5) ring(e.x + 16, e.y + 16, 8, 1.3, 'magic'); else fireAt(e.x + 16, e.y + 16, 3, 0.3, 1.8); }
  },
  onHit(e, dmg, dx, dy, src, ent) {
    e.seen = 30;
    if (e.reel > 0) {
      if (src === 'arrow' && ent && ent.glass) { e.hp = 0; e.die(); return 'hit'; }
      return blockHit(e);
    }
    if (src === 'arrow') return blockHit(e);
    e.hpWear -= dmg; e.inv = 16; HH.sfx && HH.sfx('hit');
    if (e.hpWear <= 0) { e.reel = 300; HH.sfx && HH.sfx('stun'); }
    return 'hit';
  },
  onDie: bossDown,
};
// Morrowgast is drawn only when struck or reeling.
const draw0 = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  if (this.type === 'gast' && !this.reel && !(this.seen > 0 && (this.seen & 2))) return;
  if (this.type === 'gast' && this.reel) { HH.gfx.draw(ctx, 'gast0', this.x + ox, this.y + oy, (this.reel & 8) ? 'brown' : 'gray'); return; }
  draw0.call(this, ctx, ox, oy);
};

})(globalThis.HH = globalThis.HH || {});

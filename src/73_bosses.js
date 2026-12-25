// Bosses (original designs): Gorgle, Coilmaw, Twinheads.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;

// ---------- art ----------
// Gorgle: a squat rock toad with a wide mouth and crystal warts. 32x32.
for (const f of [0, 1]) P('gorgle' + f, (p) => {
  p.ell(16, 21, 14, 10, 2);
  p.ell(16, 12, 11, 8, 2);
  p.disc(9, 6, 4, 2); p.disc(23, 6, 4, 2);
  p.rect(5 + f * 2, 27, 6, 5, 2); p.rect(21 - f * 2, 27, 6, 5, 2);
  p.outline(1);
  p.disc(9, 6, 2, 3); p.disc(23, 6, 2, 3); p.px(9, 6, 1); p.px(23, 6, 1);
  if (f) { p.ell(16, 16, 8, 3.5, 1); p.rect(10, 15, 12, 1, 3); } else p.rect(8, 16, 16, 1, 1);
  for (const [x, y] of [[6, 20], [26, 22], [12, 25], [21, 26], [16, 22]]) p.px(x, y, 3);
}, 32, 32);
// Coilmaw: armoured ringworm head and body rings.
for (const f of [0, 1]) P('coilhead' + f, (p) => {
  p.disc(8, 8, 7, 2); p.outline(1);
  p.disc(5, 6, 1.6, 3); p.disc(11, 6, 1.6, 3);
  if (f) p.ell(8, 11, 3.5, 2, 1); else p.rect(5, 11, 6, 1, 1);
});
P('coilseg', (p) => { p.disc(8, 8, 6.5, 2); p.disc(8, 8, 3.5, 3); p.outline(1); p.disc(8, 8, 1.5, 2); });
// Twinheads: a horned shell body with two serpent heads on long necks.
P('twinbody', (p) => {
  p.ell(16, 18, 15, 11, 2); p.rect(4, 24, 24, 6, 2);
  p.line(6, 10, 2, 2, 2); p.line(7, 10, 3, 2, 2); p.line(26, 10, 30, 2, 2); p.line(25, 10, 29, 2, 2);
  p.outline(1);
  for (let x = 6; x < 28; x += 5) p.rect(x, 16, 3, 3, 3);
  p.rect(10, 22, 12, 2, 1);
}, 32, 32);
for (const f of [0, 1]) P('twinhead' + f, (p) => {
  p.ell(8, 8, 6, 6.5, 2); p.line(3, 2, 1, 0, 2); p.line(13, 2, 15, 0, 2); p.outline(1);
  p.px(5, 6, 3); p.px(10, 6, 3); p.px(5, 7, 1); p.px(10, 7, 1);
  if (f) p.ell(8, 12, 3, 1.6, 1); else p.rect(6, 12, 4, 1, 1);
});
P('neck', (p) => { p.disc(4, 4, 3.4, 2); p.outline(1); p.px(3, 3, 3); }, 8, 8);

// ---------- definitions ----------
Object.assign(DEF, {
  gorgle:   { name: 'Gorgle', pal: ['green', 'red'], hp: [6, 10], dmg: [16, 24], speed: [0.5, 0.75], ai: 'gorgle', boss: 1, noKnock: 1, noDrop: 1 },
  coilhead: { name: 'Coilmaw', pal: ['orange', 'red'], hp: [2, 3], dmg: [16, 16], speed: [1.2, 1.6], ai: 'coil', boss: 1, noKnock: 1, noDrop: 1 },
  coilseg:  { name: 'Coilmaw ring', pal: ['orange', 'red'], hp: [2, 3], dmg: [16, 16], speed: [0, 0], ai: 'coilseg', bossPart: 1, noKnock: 1, noDrop: 1 },
  twin:     { name: 'Twinheads', pal: ['teal', 'purple'], hp: [99, 99], dmg: [16, 24], speed: [0, 0], ai: 'twin', boss: 1, noKnock: 1, noDrop: 1 },
  twinhead: { name: 'Twinheads head', pal: ['teal', 'purple'], hp: [4, 6], dmg: [16, 24], speed: [0, 0], ai: 'twinhead', bossPart: 1, noKnock: 1, noDrop: 1 },
});
Object.assign(SPR, {
  gorgle: (e) => 'gorgle' + (e.mouth > 0 ? 1 : 0),
  coilhead: (e) => 'coilhead' + ((e.t >> 3) & 1),
  coilseg: () => 'coilseg',
  twin: () => 'twinbody',
  twinhead: (e) => 'twinhead' + (e.mouth > 0 ? 1 : 0),
});
const big = (e) => { e.w = 32; e.h = 32; e.box = function () { return { x: this.x + 3, y: this.y + 4, w: 26, h: 26 }; }; e.cx = function () { return this.x + 16; }; e.cy = function () { return this.y + 16; }; };
const fire3 = (e, x, y, n, spread, speed) => {
  const p = HH.game.player;
  const base = Math.atan2(p.y + 8 - y, p.x + 8 - x);
  for (let i = 0; i < n; i++) {
    const a = base + (i - (n - 1) / 2) * spread;
    HH.game.spawn(new HH.Projectile(x - 8, y - 8, Math.cos(a) * speed, Math.sin(a) * speed, { dmg: 16, spr: (t) => 'fireball' + ((t >> 2) & 1), pal: 'fire', block: 2, walls: false, noRot: true }));
  }
  HH.sfx && HH.sfx('fire');
};
// Boss deaths report to the dungeon (heartstone drop, doors).
const bossDown = (e) => { if (HH.game.onBossDead) HH.game.onBossDead(e); };

// Gorgle paces the right half and spits a fan of three fireballs.
AI.gorgle = {
  init(e) { big(e); e.x = 176; e.y = 64; e.dir = 'left'; e.mouth = 0; e.cool = 80; e.spawnT = 0; },
  update(e) {
    if (e.mouth > 0) e.mouth--;
    const dx = e.dir === 'left' ? -1 : 1;
    e.x += dx * e.speed;
    if (e.x < 136 || HH.grand() < 0.005) e.dir = 'right';
    if (e.x > 192) e.dir = 'left';
    if (--e.cool <= 0) { e.mouth = 24; fire3(e, e.x + 6, e.y + 16, 3, 0.3, 1.8); e.cool = (e.v ? 60 : 90) + HH.grand.int(40); }
  },
  onDie: bossDown,
};

// Coilmaw: the head wanders in curves; rings follow its trail. Each ring and the head take hits.
AI.coil = {
  init(e) {
    e.spawnT = 0; e.trail = []; e.ang = HH.grand() * 6.28; e.segs = [];
    for (let i = 0; i < 5; i++) { const s = new HH.Enemy('coilseg', e.v, e.x, e.y, { spawnT: 0, head: e, idx: i + 1 }); e.segs.push(s); }
    e.drawAbove = true;
  },
  update(e) {
    if (!e.added) { e.added = true; e.segs.forEach(s => HH.game.spawn(s)); }
    const alive = e.segs.filter(s => !s.dead).length;
    const sp = e.speed * (1 + (5 - alive) * 0.12);
    if ((e.t & 15) === 0) e.ang += (HH.grand() - 0.5) * 1.6;
    e.x += Math.cos(e.ang) * sp; e.y += Math.sin(e.ang) * sp;
    if (e.x < 32 || e.x > 208) { e.ang = Math.PI - e.ang; e.x = HH.clamp(e.x, 32, 208); }
    if (e.y < 32 || e.y > 128) { e.ang = -e.ang; e.y = HH.clamp(e.y, 32, 128); }
    e.trail.unshift([e.x, e.y]); if (e.trail.length > 64) e.trail.pop();
    let k = 0;
    for (const s of e.segs) { if (s.dead) continue; k++; const tp = e.trail[Math.min(e.trail.length - 1, k * 9)]; s.x = tp[0]; s.y = tp[1]; }
  },
  // the head can only be hurt once every ring is gone
  onHit(e) { if (e.segs.some(s => !s.dead)) { HH.spark(e.x, e.y); HH.sfx && HH.sfx('block'); return 'block'; } return null; },
  onDie: bossDown,
};
AI.coilseg = { init(e) { e.spawnT = 0; }, update() { } };

// Twinheads: an armoured body that cannot be hurt; two heads on swaying necks spit fire.
// A head that is cut off flies loose and must be struck again.
AI.twin = {
  init(e) {
    big(e); e.x = 112; e.y = 28; e.spawnT = 0; e.invulnerable = true; e.drawBelow = true;
    e.heads = [-1, 1].map(side => new HH.Enemy('twinhead', e.v, 112 + side * 24, 72, { spawnT: 0, body: e, side, ph: side > 0 ? 1.5 : 0 }));
  },
  update(e) {
    if (!e.added) { e.added = true; e.heads.forEach(h => HH.game.spawn(h)); }
    if (e.heads.every(h => h.dead)) { e.dead = true; HH.puff(e.x + 8, e.y + 8); HH.puff(e.x, e.y + 12); HH.sfx && HH.sfx('kill'); bossDown(e); }
  },
  onHit(e) { HH.spark(e.x + 8, e.y + 8); return 'block'; },
};
AI.twinhead = {
  init(e) { e.mouth = 0; e.cool = 60 + HH.grand.int(60); e.loose = false; e.drawAbove = true; },
  update(e) {
    if (e.mouth > 0) e.mouth--;
    if (!e.loose) {
      const b = e.body, t = e.t / 40 + e.ph;
      e.x = b.x + 8 + e.side * 30 + Math.sin(t) * 22;
      e.y = b.y + 52 + Math.cos(t * 1.3) * 18;
    } else {
      if ((e.t & 31) === 0) e.ang = Math.atan2(HH.game.player.y - e.y, HH.game.player.x - e.x) + (HH.grand() - 0.5) * 1.5;
      e.x = HH.clamp(e.x + Math.cos(e.ang) * 1.3, 24, 216); e.y = HH.clamp(e.y + Math.sin(e.ang) * 1.3, 24, 136);
    }
    if (--e.cool <= 0) { e.mouth = 20; fire3(e, e.x + 8, e.y + 12, 1, 0, 2); e.cool = (e.loose ? 70 : 110) + HH.grand.int(50); }
  },
  onHit(e, dmg) {
    if (!e.loose && e.hp - dmg <= 0) {
      e.loose = true; e.hp = e.v ? 3 : 2; e.inv = 30; e.ang = 0; HH.puff(e.x, e.y); HH.sfx && HH.sfx('hit');
      return 'hit';
    }
    return null;
  },
};

// Draw necks behind the heads, from the body to each attached head.
const drawEnemy = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  if (this.type === 'twinhead' && !this.loose && !this.dead && this.body) {
    const bx = this.body.x + 12 + this.side * 6, by = this.body.y + 24;
    for (let i = 1; i < 6; i++) { const k = i / 6; HH.gfx.draw(ctx, 'neck', bx + (this.x + 4 - bx) * k + ox, by + (this.y + 4 - by) * k + oy, this.pal); }
  }
  drawEnemy.call(this, ctx, ox, oy);
};
// Bosses report their death through AI.onDie.
const die0 = HH.Enemy.prototype.die;
HH.Enemy.prototype.die = function () {
  die0.call(this);
  const ai = HH.AI[this.def.ai];
  if (ai && ai.onDie) ai.onDie(this);
};

})(globalThis.HH = globalThis.HH || {});

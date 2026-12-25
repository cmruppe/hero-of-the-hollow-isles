// Champions (V1a): mini-bosses that are larger, recoloured, tougher versions of existing foes, each with
// one new move. They guard a vault's big key (69_minis.js, 84_bigkey.js). Each is drawn at twice its
// foe's size in every mode: Classic, Modern and Blocky from doubled sprites, Ultra from its foe's model
// posed at double scale. Their box is 32x32 and they move freely, not tile by tile.
//  - Kobold Chief: keeps its distance and throws a fan of three crescents.
//  - Tusker Chief: paws the ground, then stampedes in a straight line; a hit leaves the hero stunned for a
//    moment, a wall leaves the Tusker dazed (strike then).
//  - Bulwark Captain: its tower shield blocks blows from the front; it bashes forward when lined up.
//  - Wraith Matron: drifts after the hero; at half health it splits into two Matron Shades.
//  - Gulper Queen: swallows the hero (mash buttons to get out sooner), then spits them across the room.
//  - Elder Hexmage: blinks about the room and casts a fan of three hex bolts.
(function (HH) {
'use strict';
const DEF = HH.ENEMIES, AI = HH.AI, SPR = HH.ENEMY_SPR, G = HH.gfx;
const Gm = () => HH.game, pl = () => HH.game.player;
const CH = HH.champions = {};
CH.BASE = { kchief: 'kobold', tchief: 'tusk', bcapt: 'bulwark', wmatron: 'wraith', wshade: 'wraith', gqueen: 'gulper', ehex: 'hexmage' };
CH.SCALE = { kchief: 2, tchief: 2, bcapt: 2, wmatron: 2, wshade: 1, gqueen: 2, ehex: 2 };
CH.TYPES = ['kchief', 'tchief', 'bcapt', 'wmatron', 'gqueen', 'ehex'];

Object.assign(G.PAL, {
  ch_kob: ['', 's5', 'y2', 'r2'], ch_kob2: ['', 'k', 'y1', 'r3'],
  ch_tusk: ['', 'k', 'r3', 'y1'], ch_tusk2: ['', 'k', 'r2', 'w'],
  ch_bulw: ['', 'k', 'g2', 'y2'], ch_bulw2: ['', 'k', 'g1', 'r2'],
  ch_wraith: ['', 'k', 'p3', 'w'], ch_wraith2: ['', 'k', 'r3', 'w'],
  ch_gulp: ['', 's5', 'l2', 'p3'], ch_gulp2: ['', 'k', 'l1', 'r2'],
  ch_hex: ['', 'k', 'b3', 'y1'], ch_hex2: ['', 'k', 'r3', 'y1'],
});
const M1 = { boss: 1, mini: 1, noKnock: 1, noDrop: 1 };
Object.assign(DEF, {
  kchief: Object.assign({ name: 'Kobold Chief', pal: ['ch_kob', 'ch_kob2'], hp: [10, 14], dmg: [16, 24], speed: [0.7, 0.9], ai: 'kchief' }, M1),
  tchief: Object.assign({ name: 'Tusker Chief', pal: ['ch_tusk', 'ch_tusk2'], hp: [10, 14], dmg: [16, 24], speed: [0.55, 0.7], ai: 'tchief' }, M1),
  bcapt: Object.assign({ name: 'Bulwark Captain', pal: ['ch_bulw', 'ch_bulw2'], hp: [12, 16], dmg: [16, 24], speed: [0.55, 0.7], ai: 'bcapt' }, M1),
  wmatron: Object.assign({ name: 'Wraith Matron', pal: ['ch_wraith', 'ch_wraith2'], hp: [8, 12], dmg: [16, 24], speed: [1.0, 1.3], ai: 'wmatron' }, M1),
  wshade: { name: 'Matron Shade', pal: ['ch_wraith', 'ch_wraith2'], hp: [3, 4], dmg: [8, 16], speed: [1.6, 2], ai: 'wshade', noDrop: 1, mini: 1 },
  gqueen: Object.assign({ name: 'Gulper Queen', pal: ['ch_gulp', 'ch_gulp2'], hp: [14, 18], dmg: [16, 24], speed: [0.4, 0.55], ai: 'gqueen' }, M1),
  ehex: Object.assign({ name: 'Elder Hexmage', pal: ['ch_hex', 'ch_hex2'], hp: [10, 14], dmg: [16, 24], speed: [0, 0], ai: 'ehex' }, M1),
});
for (const t of Object.keys(CH.BASE)) SPR[t] = SPR[CH.BASE[t]];

// ---------- size and movement ----------
CH.big = function (e) {
  e.w = 32; e.h = 32;
  e.box = function () { return { x: this.x + 4, y: this.y + 5, w: 24, h: 25 }; };
  e.cx = function () { return this.x + 16; };
  e.cy = function () { return this.y + 16; };
  e.blockedAt = function (x, y) {
    if (x < 32 || y < 28 || x > 192 || y > 112) return true;
    return HH.world.boxSolid(Gm().room, x + 4, y + 12, 24, 20, this);
  };
  e.footY = e.y + 30;
};
// a free step, sliding along walls; returns false when both ways are blocked
const step = (e, vx, vy) => {
  let moved = false;
  if (vx && !e.blockedAt(e.x + vx, e.y)) { e.x += vx; moved = true; }
  if (vy && !e.blockedAt(e.x, e.y + vy)) { e.y += vy; moved = true; }
  e.footY = e.y + 30;
  return moved;
};
const toHero = (e) => { const p = pl(); return [p.x + 8 - e.cx(), p.y + 8 - e.cy()]; };
const face = (e, dx, dy) => { e.dir = HH.dirTo(dx, dy); };
CH.toHero = (e) => toHero(e);
// start in the middle, or the free spot nearest it
const middle = (e) => {
  let best = [112, 56], bd = 1e9;
  for (let y = 32; y <= 112; y += 8) for (let x = 32; x <= 192; x += 8) { const d = Math.abs(x - 112) + Math.abs(y - 56) * 1.5; if (d < bd && !e.blockedAt(x, y)) { bd = d; best = [x, y]; } }
  e.x = best[0]; e.y = best[1]; e.footY = e.y + 30;
};
CH.middle = middle; CH.step = step;
// a fan of n shots toward the hero
const fan = CH.fan = (e, n, spread, speed, opts) => {
  const [dx, dy] = toHero(e), a0 = Math.atan2(dy, dx);
  for (let i = 0; i < n; i++) {
    const a = a0 + (i - (n - 1) / 2) * spread;
    Gm().spawn(new HH.Projectile(e.cx() - 8 + Math.cos(a) * 10, e.cy() - 8 + Math.sin(a) * 10, Math.cos(a) * speed, Math.sin(a) * speed, Object.assign({ owner: 'enemy', noRot: true }, opts)));
  }
};

// ---------- Kobold Chief ----------
AI.kchief = {
  init(e) { CH.big(e); middle(e); e.cool = 60; e.phase = 'walk'; e.ang = 0; },
  update(e) {
    const [dx, dy] = toHero(e), d = Math.hypot(dx, dy) || 1;
    if (e.phase === 'aim') {
      face(e, dx, dy);
      if (--e.timer <= 0) {
        fan(e, 3, 0.38, 2.4, { dmg: e.v ? 16 : 8, spr: 'kboom', pal: e.v ? 'red' : 'orange', block: 1, walls: false, life: 110 });
        HH.sfx && HH.sfx('throw');
        e.phase = 'walk'; e.cool = (e.v ? 50 : 70) + HH.grand.int(30);
      }
      return;
    }
    // circle the hero at a throwing distance
    if ((e.t & 63) === 0) e.ang = HH.grand() < 0.5 ? 1 : -1;
    const want = d < 64 ? -1 : d > 96 ? 1 : 0;
    const vx = (dx / d) * want + (-dy / d) * e.ang * 0.7, vy = (dy / d) * want + (dx / d) * e.ang * 0.7;
    if (!step(e, vx * e.speed, vy * e.speed)) e.ang = -e.ang;
    face(e, dx, dy);
    if (--e.cool <= 0) { e.phase = 'aim'; e.timer = 18; }
  },
};

// ---------- Tusker Chief ----------
AI.tchief = {
  init(e) { CH.big(e); middle(e); e.cool = 80; e.phase = 'walk'; },
  update(e) {
    const [dx, dy] = toHero(e), d = Math.hypot(dx, dy) || 1;
    if (e.phase === 'paw') { if (--e.timer <= 0) { e.phase = 'charge'; HH.sfx && HH.sfx('dash'); } return; }
    if (e.phase === 'charge') {
      const [cx, cy] = HH.DIRS[e.dir], sp = e.v ? 3.4 : 3;
      if (e.blockedAt(e.x + cx * sp, e.y + cy * sp)) {
        e.phase = 'dazed'; e.timer = e.v ? 60 : 80; HH.sfx && HH.sfx('bump'); HH.spark && HH.spark(e.x + 8 + cx * 12, e.y + 8 + cy * 12);
        if (HH.shake) HH.shake(6);
        return;
      }
      e.x += cx * sp; e.y += cy * sp; e.footY = e.y + 30;
      return;
    }
    if (e.phase === 'dazed') { if (--e.timer <= 0) { e.phase = 'walk'; e.cool = 60 + HH.grand.int(40); } return; }
    step(e, (dx / d) * e.speed, (dy / d) * e.speed);
    face(e, dx, dy);
    // lined up with the hero: paw the ground, then stampede
    if (--e.cool <= 0 && (Math.abs(dx) < 14 || Math.abs(dy) < 14)) { face(e, dx, dy); e.phase = 'paw'; e.timer = 26; HH.sfx && HH.sfx('stun'); }
  },
  onHit(e, dmg, dx, dy, src) { return null; },
};
// a stampede that lands leaves the hero stunned for a moment
CH.stampHit = function (e) {
  const HS = HH.herostatus;
  if (!HS || e.phase !== 'charge') return;
  if (HS.inflict('shock') && HS.sts().shock) HS.sts().shock.t = 45;
};

// ---------- Bulwark Captain ----------
AI.bcapt = {
  init(e) { CH.big(e); middle(e); e.cool = 70; e.phase = 'walk'; },
  update(e) {
    const [dx, dy] = toHero(e), d = Math.hypot(dx, dy) || 1;
    if (e.phase === 'brace') { if (--e.timer <= 0) { e.phase = 'bash'; e.timer = 26; HH.sfx && HH.sfx('dash'); } return; }
    if (e.phase === 'bash') {
      const [cx, cy] = HH.DIRS[e.dir], sp = e.v ? 3.2 : 2.8;
      if (--e.timer <= 0 || !step(e, cx * sp, cy * sp)) { e.phase = 'walk'; e.cool = 70 + HH.grand.int(40); }
      return;
    }
    // squares up to the hero, turning only now and then (so its back can be reached)
    if ((e.t & 31) === 0) face(e, dx, dy);
    const [fx, fy] = HH.DIRS[e.dir];
    step(e, fx * e.speed, fy * e.speed);
    if (--e.cool <= 0 && d < 100 && (Math.abs(dx) < 14 || Math.abs(dy) < 14)) { face(e, dx, dy); e.phase = 'brace'; e.timer = 20; }
  },
  onHit(e, dmg, dx, dy, src) { return AI.bulwark.onHit(e, dmg, dx, dy, src); },
};

// ---------- Wraith Matron and her shades ----------
AI.wmatron = {
  init(e) { CH.big(e); middle(e); e.flying = true; e.ang = 0; e.split = false; },
  update(e) {
    const [dx, dy] = toHero(e), a = Math.atan2(dy, dx);
    e.ang += Math.sin(e.t * 0.05) * 0.04;
    const wob = Math.sin(e.t * 0.08) * 0.9;
    e.x = HH.clamp(e.x + Math.cos(a + wob) * e.speed, 24, 200); e.y = HH.clamp(e.y + Math.sin(a + wob) * e.speed, 40, 112); e.footY = e.y + 30;
    face(e, dx, dy);
    if (!e.split && e.hp <= Math.ceil(e.maxHp / 2)) CH.splitMatron(e);
  },
};
CH.splitMatron = function (e) {
  e.split = true; e.dead = true;
  HH.puff(e.x + 8, e.y + 8); HH.sfx && HH.sfx('kill');
  for (const s of [-1, 1]) {
    const sh = new HH.Enemy('wshade', e.v, e.x + 8 + s * 10, e.y + 8, { spawnT: 0 });
    sh.ang = s > 0 ? 0 : Math.PI; sh.inv = 20;
    Gm().spawn(sh);
  }
};
AI.wshade = {
  init(e) { e.flying = true; e.ang = HH.grand() * 6.28; },
  update(e) {
    const [dx, dy] = [pl().x - e.x, pl().y - e.y], a = Math.atan2(dy, dx);
    e.ang += Math.sin(a - e.ang) * 0.08;
    e.x = HH.clamp(e.x + Math.cos(e.ang) * e.speed, 24, 216); e.y = HH.clamp(e.y + Math.sin(e.ang) * e.speed, 24, 136);
  },
};

// ---------- Gulper Queen ----------
AI.gqueen = {
  init(e) { CH.big(e); middle(e); e.full = 0; e.cool = 40; e.harmless = true; },
  update(e) {
    const p = pl();
    if (e.full > 0) {
      e.full--;
      p.x = e.x + 8; p.y = e.y + 8;
      if (HH.input.pressed.A || HH.input.pressed.B) e.full -= 5;
      if (e.full <= 0) CH.spit(e);
      return;
    }
    if (e.cool > 0) e.cool--;
    const [dx, dy] = toHero(e), d = Math.hypot(dx, dy) || 1;
    step(e, (dx / d) * e.speed, (dy / d) * e.speed);
    face(e, dx, dy);
    if (e.cool <= 0 && p.inv <= 0 && p.state === 'walk' && HH.overlap(e.box(), p.hitbox())) {
      e.full = 80; p.state = 'busy'; p.timer = 80; p.hiddenIn = e; p.x = e.x + 8; p.y = e.y + 8;
      HH.sfx && HH.sfx('gulp');
    }
  },
};
// spat out the way she faces (or away from the nearest wall), bitten, sent flying
CH.spit = function (e) {
  const p = pl(), Gg = Gm();
  e.full = 0; e.cool = 100; p.hiddenIn = null; p.state = 'walk'; p.inv = 0;
  let [fx, fy] = HH.DIRS[e.dir];
  const room = (x, y) => x > 40 && x < 200 && y > 36 && y < 124;
  if (!room(e.cx() + fx * 60, e.cy() + fy * 60)) { fx = e.cx() < 128 ? 1 : -1; fy = 0; }
  p.x = e.x + 8 + fx * 18; p.y = e.y + 8 + fy * 18;
  if (p.blocked && p.blocked(Gg.room, p.x, p.y)) { p.x = e.x + 8; p.y = e.y + 8; }
  Gg.hurtPlayer(e.dmg, e.cx() - fx * 20, e.cy() - fy * 20, e);
  if (p.kb) { p.kb.dx = fx; p.kb.dy = fy; p.kb.t = 14; }
  HH.sfx && HH.sfx('splash');
};

// ---------- Elder Hexmage ----------
AI.ehex = {
  init(e) { CH.big(e); e.flying = true; e.phase = 'gone'; e.hidden = true; e.harmless = true; e.timer = 40; e.x = 112; e.y = 56; },
  update(e) {
    e.timer--;
    const p = pl();
    if (e.phase === 'gone' && e.timer <= 0) {
      for (let i = 0; i < 16; i++) {
        const x = 40 + HH.grand.int(9) * 16, y = 32 + HH.grand.int(5) * 16;
        if (Math.abs(x + 16 - p.x - 8) + Math.abs(y + 16 - p.y - 8) < 64 || e.blockedAt(x, y)) continue;
        e.x = x; e.y = y; e.footY = y + 30; face(e, p.x - x, p.y - y);
        e.phase = 'in'; e.timer = e.v ? 46 : 56; e.hidden = false; HH.sfx && HH.sfx('magic'); return;
      }
      e.timer = 10;
    } else if (e.phase === 'in') {
      e.harmless = e.timer > (e.v ? 30 : 40);
      face(e, p.x - e.x, p.y - e.y);
      if (e.timer === 22) { fan(e, 3, 0.32, 2.6, { dmg: e.v ? 24 : 16, spr: 'magic', pal: 'magic', flash: 'purple', block: 2, walls: false }); HH.sfx && HH.sfx('magic'); }
      if (e.timer <= 0) { e.phase = 'gone'; e.hidden = true; e.harmless = true; e.timer = e.v ? 22 : 34; }
    }
  },
};

// contact: the Tusker's stampede stuns; the Gulper Queen only swallows (her own update)
const touch0 = HH.Enemy.prototype.touchPlayer;
HH.Enemy.prototype.touchPlayer = function () {
  if (this.type === 'tchief' && this.phase === 'charge' && !this.hidden && this.spawnT <= 0) {
    const p = pl(), had = p.inv > 0;
    touch0.call(this);
    if (!had && p.inv > 0) CH.stampHit(this);
    return;
  }
  touch0.call(this);
};
const die0 = HH.Enemy.prototype.die;
HH.Enemy.prototype.die = function () {
  if (this.type === 'gqueen' && this.full) { const p = pl(); p.hiddenIn = null; p.state = 'walk'; }
  die0.call(this);
};

// ---------- drawing: twice the size ----------
// a doubled copy of a sprite (and its Blocky art), made the first time it is drawn
CH.scaled = function (name, k) {
  const n2 = name + '@' + k;
  if (G.SPR[n2] || !G.SPR[name]) return G.SPR[n2] ? n2 : name;
  const s = G.SPR[name], w = s.w * k, h = s.h * k, idx = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) idx[y * w + x] = s.idx[((y / k) | 0) * s.w + ((x / k) | 0)];
  G.SPR[n2] = { w, h, idx };
  const B = HH.blocky;
  if (B && B.ART && B.ART[name]) {
    B.ART[n2] = B.ART[name].flatMap(row => { const r2 = row.split('').map(c => c.repeat(k)).join(''); return Array(k).fill(r2); });
    if (B.FIXED[name]) B.FIXED[n2] = B.FIXED[name];
    if (B.THIRD && B.THIRD[name]) B.THIRD[n2] = B.THIRD[name];
  }
  return n2;
};
const draw0 = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  const k = CH.SCALE[this.type];
  if (!k) return draw0.call(this, ctx, ox, oy);
  const fake = Object.create(this);
  fake.type = CH.BASE[this.type];
  if (k === 1) return draw0.call(fake, ctx, ox, oy);
  const d0 = G.draw;
  G.draw = (c, name, x, y, pal, flip, rot) => d0(c, CH.scaled(name, k), x, y, pal, flip, rot);
  try { draw0.call(fake, ctx, ox, oy); } finally { G.draw = d0; }
};

// Ultra: the foe's own model, posed at double scale about its feet
const HM = HH.hdmodels;
if (HM) {
  for (const t of Object.keys(CH.BASE)) {
    const base = CH.BASE[t], k = CH.SCALE[t];
    HM.draw[t] = (e, ox, oy, api) => {
      const f = HM.draw[base];
      if (!f) return api.generic(e, ox, oy);
      const fake = Object.create(e);
      fake.type = base;
      if (k === 1) return f(fake, ox, oy, api);
      // fliers scale about their shadow, so their hover height grows less
      const fly = base === 'wraith';
      fake.x = e.x + 8; fake.y = e.y + (fly ? 14 : 16);
      const ax = e.x + 16 + ox, ay = e.y + (fly ? 27 : 31.5) + oy, T = (x, y) => [ax + (x - ax) * k, ay + (y - ay) * k];
      const sapi = Object.create(api);
      sapi.D = (name, x, y, o) => { const [X, Y] = T(x, y); o = Object.assign({}, o); o.sx = (o.sx === undefined ? 1 : o.sx) * k; o.sy = (o.sy === undefined ? 1 : o.sy) * k; api.D(name, X, Y, o); };
      sapi.shadow = (x, y, w, a) => { const [X, Y] = T(x, y); api.shadow(X, Y, w * k, a); };
      sapi.light = (x, y, r, c, kk) => { const [X, Y] = T(x, y); api.light(X, Y, r * k, c, kk); };
      f(fake, ox, oy, sapi);
    };
  }
}

})(globalThis.HH = globalThis.HH || {});

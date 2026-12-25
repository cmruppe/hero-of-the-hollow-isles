// Enemies: shared base class, AI helpers and the overworld roster.
(function (HH) {
'use strict';

// v = variant (0 weak, 1 strong). Damage is in 1/16 heart units.
const DEF = HH.ENEMIES = {
  crab:    { name: 'Spitcrab', pal: ['red', 'blue'], hp: [1, 2], dmg: [8, 8], speed: [0.5, 1], ai: 'walker', shoot: 'pebble', rate: [0.012, 0.025], tier: 1 },
  tusk:    { name: 'Tusker', pal: ['orange', 'blue'], hp: [2, 3], dmg: [8, 16], speed: [0.5, 0.5], ai: 'walker', shoot: 'spear', rate: [0.01, 0.02], tier: 2 },
  lurk:    { name: 'Sandlurker', pal: ['red', 'blue'], hp: [2, 4], dmg: [8, 16], speed: [0.5, 1], ai: 'lurker', tier: 2 },
  bat:     { name: 'Flitter', pal: ['blue', 'red'], hp: [1, 1], dmg: [8, 8], speed: [1, 1.5], ai: 'bat', tier: 1, light: 1 },
  spid:    { name: 'Skitterjack', pal: ['red', 'blue'], hp: [1, 2], dmg: [8, 16], speed: [1, 1.5], ai: 'hopper', tier: 1 },
  seed:    { name: 'Whirlseed', pal: ['green', 'purple'], hp: [2, 3], dmg: [8, 16], speed: [1, 1.5], ai: 'whirl', tier: 2 },
  sleep:   { name: 'Stonesleeper', pal: ['red', 'blue'], hp: [3, 4], dmg: [16, 16], speed: [1, 1], ai: 'sleeper', tier: 2, noKnock: 1 },
  peek:    { name: 'Tidepeeker', pal: ['teal', 'purple'], hp: [2, 4], dmg: [8, 16], speed: [0, 0], ai: 'peeker', tier: 2 },
};

const SPR = {
  crab: (e) => 'crab' + ((e.t >> 3) & 1),
  tusk: (e) => 'tusk_' + (e.dir === 'left' ? 'r' : e.dir[0]) + ((e.t >> 3) & 1),
  lurk: (e) => (e.phase === 'mound' ? 'lurk_m' : 'lurk' + ((e.t >> 3) & 1)),
  bat: (e) => 'bat' + ((e.t >> 2) & 1),
  spid: (e) => 'spid' + (e.air ? 0 : 1),
  seed: (e) => 'seed' + ((e.t >> (e.spin > 1 ? 1 : 3)) & 1),
  sleep: (e) => 'sleep' + ((e.t >> 3) & 1),
  peek: (e) => (e.phase === 'ripple' ? 'ripple' : 'peek' + ((e.t >> 4) & 1)),
};

class Enemy extends HH.Ent {
  constructor(type, v, x, y, opts) {
    super(x, y);
    const d = DEF[type];
    if (!d) throw new Error('unknown enemy ' + type);
    this.type = type; this.def = d; this.v = v || 0;
    this.hp = d.hp[this.v]; this.maxHp = this.hp;
    this.dmg = d.dmg[this.v]; this.speed = d.speed[this.v];
    this.pal = d.pal[this.v];
    this.isEnemy = true;
    this.dir = HH.DIR_LIST[HH.grand.int(4)];
    this.spawnT = 20; this.stun = 0; this.inv = 0; this.kb = null;
    this.phase = 'walk'; this.timer = 0;
    Object.assign(this, opts || {});
    if (HH.AI[d.ai] && HH.AI[d.ai].init) HH.AI[d.ai].init(this);
  }
  box() { return { x: this.x + 2, y: this.y + 2, w: 12, h: 12 }; }
  hittable() { return this.spawnT <= 0 && !this.hidden && !this.invulnerable; }
  blockedAt(x, y) {
    const r = HH.game.room;
    if (x < 0 || y < 0 || x > 240 || y > 160) return true;
    return HH.world.boxSolid(r, x, y, 16, 16, this) || HH.game.blockedByEnt(this, x, y);
  }
  update() {
    this.t++;
    if (this.spawnT > 0) { this.spawnT--; return; }
    if (this.inv > 0) this.inv--;
    if (this.kb) {
      for (let i = 0; i < 4; i++) {
        const nx = this.x + this.kb.dx, ny = this.y + this.kb.dy;
        if (this.blockedAt(nx, ny)) { this.kb.t = 0; break; }
        this.x = nx; this.y = ny;
      }
      if (--this.kb.t <= 0) { this.kb = null; this.x = Math.round(this.x / 8) * 8; this.y = Math.round(this.y / 8) * 8; }
    } else if (this.stun > 0) {
      this.stun--;
    } else if (!HH.game.frozen) {
      HH.AI[this.def.ai].update(this);
    }
    // a stunned enemy is harmless: no contact damage, grabs, swallows or jinxes, and the hero walks through it
    if (!(this.stun > 0)) this.touchPlayer();
  }
  touchPlayer() {
    if (this.harmless || this.hidden || this.spawnT > 0) return;
    const p = HH.game.player;
    if (p.airborne && p.airborne() && !this.flying) return;
    if (HH.overlap(this.box(), p.hitbox())) HH.game.hurtPlayer(this.dmg, this.cx(), this.cy(), this);
  }
  // Returns 'ignore' if the hit did nothing (so projectiles fly on), 'block' or 'hit'.
  hit(dmg, dx, dy, src, srcEnt) {
    if (!this.hittable() || this.inv > 0) return 'ignore';
    const ai = HH.AI[this.def.ai];
    // a shocked foe's armour stops working: a block becomes a hit (89_elements.js)
    if (ai.onHit) { const r = ai.onHit(this, dmg, dx, dy, src, srcEnt); if (r && !(r === 'block' && this.armourDown && this.armourDown())) return r; }
    if (src === 'boomerang') {
      if (this.def.light) { dmg = 1; } else { this.stun = 120; HH.sfx && HH.sfx('stun'); return 'hit'; }
    }
    this.hp -= dmg;
    this.inv = 16;
    HH.sfx && HH.sfx('hit');
    if (this.hp <= 0) { this.die(); return 'hit'; }
    if (!this.def.noKnock && (dx || dy)) this.kb = { dx: dx * 1, dy: dy * 1, t: 8 };
    return 'hit';
  }
  die() {
    this.dead = true;
    HH.puff(this.x, this.y);
    HH.sfx && HH.sfx('kill');
    HH.game.onEnemyKilled(this);
  }
  draw(ctx, ox, oy) {
    if (this.hidden) return;
    if (this.spawnT > 0) { HH.gfx.draw(ctx, 'puff', this.x + ox, this.y + oy, (this.spawnT >> 2) & 1 ? 'white' : 'gray'); return; }
    let pal = this.pal;
    if (this.inv > 0) pal = (this.inv >> 1) & 1 ? 'flash1' : 'flash2';
    else if (this.stun > 0 && this.stun < 30 && (this.stun & 4)) pal = 'white';
    const f = SPR[this.type] || HH.ENEMY_SPR[this.type];
    const name = f(this);
    let flip = false, rot = 0;
    if (this.type === 'crab') rot = { up: 0, right: 1, down: 2, left: 3 }[this.dir];
    else if (this.type === 'tusk') flip = this.dir === 'left';
    else if (this.flipX) flip = this.flipX(this);
    const yo = this.air ? -this.air : 0;
    if (this.air) HH.gfx.fillRect(ctx, this.x + ox + 4, this.y + oy + 13, 8, 2, 'g3');
    HH.gfx.draw(ctx, name, this.x + ox, this.y + oy + yo, pal, flip, rot);
  }
}
HH.Enemy = Enemy;
HH.ENEMY_SPR = SPR;

// ---------- AI ----------
const AI = HH.AI = {};
const aligned = (e) => (e.x % 16 === 0) && (e.y % 16 === 0);
const facingPlayer = (e) => {
  const p = HH.game.player, dx = p.x - e.x, dy = p.y - e.y;
  if (e.dir === 'up') return dy < 0 && Math.abs(dx) < 16;
  if (e.dir === 'down') return dy > 0 && Math.abs(dx) < 16;
  if (e.dir === 'left') return dx < 0 && Math.abs(dy) < 16;
  return dx > 0 && Math.abs(dy) < 16;
};
const shoot = (e, kind) => {
  const [dx, dy] = HH.DIRS[e.dir];
  const G = HH.game;
  if (kind === 'pebble') G.spawn(new HH.Projectile(e.x + dx * 8, e.y + dy * 8, dx * 2.5, dy * 2.5, { dmg: 8, spr: 'pebble', pal: 'brown', block: 1 }));
  if (kind === 'spear') G.spawn(new HH.Projectile(e.x + dx * 8, e.y + dy * 8, dx * 2.5, dy * 2.5, { dmg: e.v ? 16 : 8, spr: 'spear', pal: 'brown', block: 1 }));
  if (kind === 'fire') { const p = G.player; const [vx, vy] = HH.aimAt(e.cx(), e.cy(), p.cx ? p.cx() : p.x + 8, p.y + 8, 1.6); G.spawn(new HH.Projectile(e.x, e.y, vx, vy, { dmg: e.v ? 16 : 8, spr: (t) => 'fireball' + ((t >> 2) & 1), pal: 'fire', block: 2, walls: false, noRot: true })); }
};
HH.enemyShoot = shoot;

// Grid walker: moves tile to tile, turns at random, may stop to shoot.
AI.walker = {
  init(e) { e.x = Math.round(e.x / 16) * 16; e.y = Math.round(e.y / 16) * 16; e.pause = 0; },
  update(e) {
    if (e.pause > 0) { e.pause--; if (e.pause === 12 && e.def.shoot) shoot(e, e.def.shoot); return; }
    if (aligned(e)) {
      if (e.def.shoot && HH.grand() < e.def.rate[e.v] * (facingPlayer(e) ? 4 : 1)) { e.pause = 30; return; }
      const [dx, dy] = HH.DIRS[e.dir];
      if (HH.grand() < 0.12 || e.blockedAt(e.x + dx * 16, e.y + dy * 16)) {
        // prefer directions toward the player a little
        const opts = HH.DIR_LIST.filter(d => { const [a, b] = HH.DIRS[d]; return !e.blockedAt(e.x + a * 16, e.y + b * 16); });
        if (!opts.length) return;
        const p = HH.game.player;
        const bait = HH.game.bait && !HH.game.bait.dead ? HH.game.bait : null;
        const tgt = bait || p;
        const toward = HH.dirTo(tgt.x - e.x, tgt.y - e.y);
        e.dir = (opts.includes(toward) && HH.grand() < (bait ? 0.8 : 0.35)) ? toward : opts[HH.grand.int(opts.length)];
      }
    }
    const [dx, dy] = HH.DIRS[e.dir];
    const nx = e.x + dx * e.speed, ny = e.y + dy * e.speed;
    // never stray off the 16px grid across a tile boundary into a blocked tile
    if (!e.blockedAt(dx > 0 ? Math.ceil(nx / 16) * 16 : dx < 0 ? Math.floor(nx / 16) * 16 : nx, dy > 0 ? Math.ceil(ny / 16) * 16 : dy < 0 ? Math.floor(ny / 16) * 16 : ny)) { e.x = nx; e.y = ny; }
    else { e.x = Math.round(e.x / 16) * 16; e.y = Math.round(e.y / 16) * 16; e.dir = HH.DIR_LIST[HH.grand.int(4)]; }
  },
};

// Burrower: hidden, surfaces near the player, chases along an axis, then burrows.
AI.lurker = {
  init(e) { e.phase = 'under'; e.hidden = true; e.timer = 30 + HH.grand.int(90); },
  update(e) {
    e.timer--;
    if (e.phase === 'under') {
      if (e.timer <= 0) {
        const p = HH.game.player;
        for (let i = 0; i < 12; i++) {
          const x = Math.round((p.x + (HH.grand.int(7) - 3) * 16) / 16) * 16, y = Math.round((p.y + (HH.grand.int(5) - 2) * 16) / 16) * 16;
          if (!e.blockedAt(x, y) && Math.abs(x - p.x) + Math.abs(y - p.y) > 24) { e.x = x; e.y = y; e.phase = 'mound'; e.hidden = false; e.harmless = true; e.timer = 24; break; }
        }
        if (e.phase === 'under') e.timer = 20;
      }
    } else if (e.phase === 'mound') {
      if (e.timer <= 0) { e.phase = 'walk'; e.harmless = false; e.timer = 140 + HH.grand.int(60); e.dir = HH.dirTo(HH.game.player.x - e.x, HH.game.player.y - e.y); }
    } else if (e.phase === 'walk') {
      AI.walker.update(e);
      if (e.timer <= 0 && aligned(e)) { e.phase = 'sink'; e.harmless = true; e.timer = 20; }
    } else if (e.phase === 'sink') {
      if (e.timer <= 0) { e.phase = 'under'; e.hidden = true; e.timer = 60 + HH.grand.int(60); }
    }
  },
};
SPR.lurk = (e) => (e.phase === 'mound' || e.phase === 'sink' ? 'lurk_m' : 'lurk' + ((e.t >> 3) & 1));

// Bat: flutters in smooth random curves, rests now and then; ignores walls.
AI.bat = {
  init(e) { e.flying = true; e.ang = HH.grand() * Math.PI * 2; e.sp = 0; e.rest = 0; },
  update(e) {
    if (e.rest > 0) { e.rest--; e.sp = 0; return; }
    if ((e.t & 15) === 0) e.ang += (HH.grand() - 0.5) * 2;
    e.sp = Math.min(e.speed, e.sp + 0.05);
    e.x += Math.cos(e.ang) * e.sp; e.y += Math.sin(e.ang) * e.sp;
    if (e.x < 8 || e.x > 232) { e.ang = Math.PI - e.ang; e.x = HH.clamp(e.x, 8, 232); }
    if (e.y < 8 || e.y > 152) { e.ang = -e.ang; e.y = HH.clamp(e.y, 8, 152); }
    if (HH.grand() < 0.004) e.rest = 40 + HH.grand.int(60);
  },
};
// Hopper: crouches, then jumps in an arc to a nearby open spot.
AI.hopper = {
  init(e) { e.flying = false; e.air = 0; e.wait = 20 + HH.grand.int(40); e.jump = null; },
  update(e) {
    if (e.jump) {
      const j = e.jump; j.t++;
      const k = j.t / j.dur;
      e.x = j.x0 + (j.x1 - j.x0) * k; e.y = j.y0 + (j.y1 - j.y0) * k;
      e.air = Math.sin(k * Math.PI) * j.h;
      if (j.t >= j.dur) { e.jump = null; e.air = 0; e.wait = 20 + HH.grand.int(50); }
      return;
    }
    if (--e.wait > 0) return;
    const p = HH.game.player;
    for (let i = 0; i < 10; i++) {
      const dx = (HH.grand.int(5) - 2) * 16 + Math.sign(p.x - e.x) * 16, dy = (HH.grand.int(5) - 2) * 16 + Math.sign(p.y - e.y) * 8;
      const x1 = Math.round((e.x + dx) / 8) * 8, y1 = Math.round((e.y + dy) / 8) * 8;
      if ((dx || dy) && !e.blockedAt(x1, y1)) { e.jump = { x0: e.x, y0: e.y, x1, y1, t: 0, dur: 28, h: 14 + HH.grand.int(8) }; return; }
    }
    e.wait = 10;
  },
};
// Whirlseed: spins and drifts (immune), slows and lands to rest (vulnerable).
AI.whirl = {
  init(e) { e.flying = true; e.spin = 0; e.phase = 'ground'; e.timer = 40 + HH.grand.int(60); e.ang = HH.grand() * 6.28; },
  update(e) {
    e.timer--;
    if (e.phase === 'ground') { e.spin = 0; if (e.timer <= 0) { e.phase = 'up'; e.timer = 200 + HH.grand.int(120); } return; }
    e.spin = Math.min(2, e.spin + 0.04);
    if (e.timer < 40) e.spin = Math.max(0.2, e.timer / 20);
    if ((e.t & 31) === 0) e.ang += (HH.grand() - 0.5) * 2.4;
    const s = e.speed * Math.min(1, e.spin);
    e.x += Math.cos(e.ang) * s; e.y += Math.sin(e.ang) * s;
    if (e.x < 16 || e.x > 224) { e.ang = Math.PI - e.ang; e.x = HH.clamp(e.x, 16, 224); }
    if (e.y < 16 || e.y > 144) { e.ang = -e.ang; e.y = HH.clamp(e.y, 16, 144); }
    if (e.timer <= 0) { e.phase = 'ground'; e.timer = 70 + HH.grand.int(40); }
  },
  onHit(e) { if (e.phase !== 'ground') { HH.spark(e.x, e.y); return 'block'; } return null; },
};
// Stonesleeper: wakes when touched (spawned from a statue tile), then chases on the grid.
AI.sleeper = {
  init(e) { AI.walker.init(e); e.wake = 30; },
  update(e) {
    if (e.wake > 0) { e.wake--; return; }
    if (aligned(e)) {
      const p = HH.game.player;
      const d = HH.dirTo(p.x - e.x, p.y - e.y);
      const [a, b] = HH.DIRS[d];
      if (!e.blockedAt(e.x + a * 16, e.y + b * 16) && HH.grand() < 0.5) e.dir = d;
    }
    AI.walker.update(e);
  },
};
// Tidepeeker: surfaces from water, spits a fireball, sinks. Only hittable when up.
AI.peeker = {
  init(e) { e.phase = 'under'; e.hidden = true; e.harmless = true; e.timer = 40 + HH.grand.int(80); },
  update(e) {
    e.timer--;
    if (e.phase === 'under') {
      if (e.timer <= 0) {
        const spot = HH.game.randomTile((ch) => ch === 'W' || ch === 'l');
        if (spot) { e.x = spot[0] * 16; e.y = spot[1] * 16; e.phase = 'ripple'; e.hidden = false; e.timer = 30; e.invulnerable = true; }
        else e.timer = 60;
      }
    } else if (e.phase === 'ripple') {
      if (e.timer <= 0) { e.phase = 'up'; e.invulnerable = false; e.harmless = false; e.timer = 70; }
    } else if (e.phase === 'up') {
      if (e.timer === 40) shoot(e, 'fire');
      if (e.timer <= 0) { e.phase = 'under'; e.hidden = true; e.harmless = true; e.invulnerable = true; e.timer = 60 + HH.grand.int(90); }
    }
  },
};

})(globalThis.HH = globalThis.HH || {});

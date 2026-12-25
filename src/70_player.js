// Player: grid-snapped 4-way movement (8-way in Expanded with the option), facing, animation.
(function (HH) {
'use strict';

const SPEED = 1.5;
// Passage forgiveness: how far the hero may slide sideways into an opening. Measured so the hero
// slides only when the sprite already overlaps the opening by about half (feet are the lower half).
const LANE_TOL = { x: [6, 6], y: [8, 4] }; // [toward smaller, toward larger]

class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.w = 16; this.h = 16;
    this.dir = 'down'; this.anim = 0; this.moving = false;
    this.state = 'walk'; this.timer = 0;
    this.inv = 0;            // invincibility frames
    this.kb = null;          // knockback {dx,dy,t}
    this.lastAxis = 'y';
    this.prevDir = { x: 0, y: 0 };
  }
  // feet box used for tile collision (bottom half, slightly narrowed)
  feet(x, y) { return { x: (x === undefined ? this.x : x) + 2, y: (y === undefined ? this.y : y) + 8, w: 12, h: 8 }; }
  hitbox() { return { x: this.x + 2, y: this.y + 2, w: 12, h: 13 }; }
  blocked(room, x, y) {
    const f = this.feet(x, y);
    return HH.world.boxSolid(room, f.x, f.y, f.w, f.h, this);
  }
  canPass(ch, p) {
    if (this.passHook) return this.passHook(ch, p);
    return false;
  }
  // Solid area under the feet box, in px² (0 when standing free).
  overlap(room, x, y) {
    const f = this.feet(x, y);
    let a = 0;
    for (let ty = Math.floor(f.y / 16); ty <= Math.floor((f.y + f.h - 1) / 16); ty++) {
      for (let tx = Math.floor(f.x / 16); tx <= Math.floor((f.x + f.w - 1) / 16); tx++) {
        if (!room.solidAt(tx, ty, this)) continue;
        const w = Math.min(f.x + f.w, tx * 16 + 16) - Math.max(f.x, tx * 16), h = Math.min(f.y + f.h, ty * 16 + 16) - Math.max(f.y, ty * 16);
        if (w > 0 && h > 0) a += w * h;
      }
    }
    return a;
  }
  // Move along one axis in <=1px steps; returns distance moved. Safety net: a hero already caught
  // inside a solid tile may always move in a direction that does not deepen the overlap, so they walk out.
  moveAxis(room, dx, dy, dist) {
    let moved = 0;
    while (dist > 0.0001) {
      const s = Math.min(1, dist);
      const nx = this.x + dx * s, ny = this.y + dy * s;
      if (this.blocked(room, nx, ny) && !(this.blocked(room, this.x, this.y) && this.overlap(room, nx, ny) <= this.overlap(room, this.x, this.y))) break;
      this.x = nx; this.y = ny; moved += s; dist -= s;
    }
    return moved;
  }
  // Passage forgiveness: if the grid-aligned lane is blocked ahead but an open lane lies within
  // LANE_TOL px of the hero, steer toward that lane instead (slides around corners into gaps).
  laneTarget(room, perp, d, g) {
    const fwd = (v) => perp === 'y' ? this.blocked(room, this.x + d, v) : this.blocked(room, v, this.y + d);
    const at = (v) => perp === 'y' ? this.blocked(room, this.x, v) : this.blocked(room, v, this.y);
    if (!fwd(g) || at(g)) return g;
    const cur = Math.round(perp === 'y' ? this.y : this.x);
    const tol = LANE_TOL[perp];
    for (let k = 1; k <= tol[0]; k++) {
      for (const sgn of [-1, 1]) {
        if (k > tol[sgn < 0 ? 0 : 1]) continue;
        const v = cur + sgn * k;
        if (fwd(v) || at(v)) continue;
        let clear = true;
        for (let t = cur; t !== v; t += sgn) if (at(t)) { clear = false; break; }
        if (clear) return v;
      }
    }
    return g;
  }
  // Classic movement: choose one direction; align the other axis to the 8px grid first.
  walk(room, inx, iny, speed) {
    speed = speed || SPEED;
    if (HH.game && HH.game.diagonal) return this.walkFree(room, inx, iny, speed);
    // pick one axis: newest pressed wins
    if (inx && !this.prevDir.x) this.lastAxis = 'x';
    if (iny && !this.prevDir.y) this.lastAxis = 'y';
    this.prevDir = { x: inx, y: iny };
    let ax = 0, ay = 0;
    if (inx && iny) { if (this.lastAxis === 'x') ax = inx; else ay = iny; }
    else { ax = inx; ay = iny; }
    if (!ax && !ay) { this.moving = false; return; }
    this.moving = true;
    this.dir = ax < 0 ? 'left' : ax > 0 ? 'right' : ay < 0 ? 'up' : 'down';
    this.anim++;
    let budget = speed;
    if (ax) {
      const g = this.laneTarget(room, 'y', ax, Math.round(this.y / 8) * 8);
      if (Math.abs(this.y - g) > 0.01) {
        const m = Math.min(budget, Math.abs(this.y - g));
        this.moveAxis(room, 0, Math.sign(g - this.y), m);
        if (Math.abs(this.y - g) < 0.01) this.y = g;
        budget -= m;
      }
      if (budget > 0) this.moveAxis(room, ax, 0, budget);
    } else {
      const g = this.laneTarget(room, 'x', ay, Math.round(this.x / 8) * 8);
      if (Math.abs(this.x - g) > 0.01) {
        const m = Math.min(budget, Math.abs(this.x - g));
        this.moveAxis(room, Math.sign(g - this.x), 0, m);
        if (Math.abs(this.x - g) < 0.01) this.x = g;
        budget -= m;
      }
      if (budget > 0) this.moveAxis(room, 0, ay, budget);
    }
  }
  // 8-way (keys: whole steps) and FREE (a stick's angle and tilt, length up to 1)
  walkFree(room, inx, iny, speed) {
    const m0 = Math.hypot(inx, iny);
    if (m0 < 0.01) { this.moving = false; return; }
    this.moving = true; this.anim++;
    const n = m0 > 1 ? m0 : 1, vx = inx / n, vy = iny / n, ux = Math.abs(vx), uy = Math.abs(vy);
    // faces the stronger way; at a near-even slant the facing it has stays, so it doesn't flicker
    const curX = this.dir === 'left' || this.dir === 'right';
    const xWins = curX ? ux >= uy * 0.8 : ux > uy * 1.25;
    this.dir = xWins ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
    // a slight slant off a wall still slides into an opening, as a straight push does
    const pureX = uy < ux * 0.2, pureY = ux < uy * 0.2;
    if (ux > 0.001) { const m = this.moveAxis(room, Math.sign(vx), 0, speed * ux); if (m < speed * ux * 0.5 && pureX) this.nudge(room, 'x', Math.sign(vx), speed); }
    if (uy > 0.001) { const m = this.moveAxis(room, 0, Math.sign(vy), speed * uy); if (m < speed * uy * 0.5 && pureY) this.nudge(room, 'y', Math.sign(vy), speed); }
  }
  // corner-slide when nearly aligned with an opening (free movement only)
  nudge(room, axis, d, speed) {
    if (axis === 'x') {
      for (const off of [-1, 1]) for (let k = 1; k <= 6; k++) {
        if (!this.blocked(room, this.x + d, this.y + off * k)) { this.moveAxis(room, 0, off, Math.min(speed, 1)); return; }
      }
    } else {
      for (const off of [-1, 1]) for (let k = 1; k <= 6; k++) {
        if (!this.blocked(room, this.x + off * k, this.y + d)) { this.moveAxis(room, off, 0, Math.min(speed, 1)); return; }
      }
    }
  }
  spriteName() {
    const dk = this.dir === 'left' ? 'r' : this.dir[0];
    if (this.state === 'attack' || this.state === 'busy') return 'hero_' + dk + 'a';
    if (this.state === 'hold') return 'hero_item';
    const f = (this.anim >> 3) & 1;
    return 'hero_' + dk + f;
  }
  draw(ctx, ox, oy) {
    if (this.inv > 0 && (this.inv & 2) && this.state !== 'hold') return;
    const pal = this.pal || 'hero';
    HH.gfx.draw(ctx, this.spriteName(), this.x + ox, this.y + oy, pal, this.dir === 'left');
  }
}
HH.Player = Player;
HH.PLAYER_SPEED = SPEED;

})(globalThis.HH = globalThis.HH || {});

// ---------- combat and per-frame update ----------
(function (HH) {
'use strict';
const P = HH.Player.prototype;
const SWORD_DMG = [0, 1, 2, 4];
// a blade's damage: its tier, plus one once the Cragwell smith has honed it (s.temper 1+)
HH.swordDmg = (s) => (SWORD_DMG[s.items.sword || 0] || 1) + ((s.temper || 0) >= 1 ? 1 : 0);
HH.SWORD_DMG = SWORD_DMG;

P.cx = function () { return this.x + 8; };
P.cy = function () { return this.y + 8; };
P.airborne = function () { return this.jumpT > 0; };

// Sword hitbox: the swing covers the tile in front of the hero, a little wider than a tile so an
// enemy off the hero's row or column still gets hit. Reach (playtest): an enemy is hit when its
// centre is at most 1.3 tiles (21 px) from the hero's centre along the facing; enemy boxes are inset
// 2 px, so the box's far edge sits 23 px out.
// Up and down reach 4 px further (25 px): the models stand taller than their tiles, so at the same
// distance a foe above or below looks closer than one beside the hero, and the drawn blade goes
// past 21 px. The extra reach puts the hit where the blade is seen to land.
HH.SWORD_FAR = 23; HH.SWORD_FAR_V = 27; HH.SWORD_SPREAD = 4;
P.swordBox = function () {
  const x = this.x, y = this.y, F = HH.SWORD_FAR, S = HH.SWORD_SPREAD, D = F - 12;
  const FV = HH.SWORD_FAR_V, DV = FV - 12;
  switch (this.dir) {
    case 'up': return { x: x - S, y: y + 16 - FV, w: 16 + 2 * S, h: DV };
    case 'down': return { x: x - S, y: y + 12, w: 16 + 2 * S, h: DV };
    case 'left': return { x: x + 16 - F, y: y - S, w: D, h: 16 + 2 * S };
    default: return { x: x + 12, y: y - S, w: D, h: 16 + 2 * S };
  }
};
// What the sword can strike on an enemy: its box grown to cover the body as drawn (Ultra models,
// measured per facing by a pixel diff with shadows left out, then trimmed 1 px; the bottom stops at
// the tile's foot and sideways growth at 7 px). Tall and floating foes rise above their tiles, the
// Coilsnake stretches 7 px ahead when it slithers sideways, the Spitcrab's claws stick out. Only the
// sword uses this: contact damage keeps the plain box, so the hero is never hurt by a bigger target.
// [left, top, right, bottom] in px from the enemy's tile corner; the plain box is [2, 2, 14, 14].
HH.SWORD_SHAPE = {
  crab: { down: [-1, 2, 17, 16], up: [-1, -1, 17, 15], left: [-1, 1, 15, 16], right: [2, 1, 17, 16] },
  tusk: { down: [2, -6, 15, 16], up: [1, -6, 15, 16], left: [-7, -2, 15, 16], right: [2, -2, 23, 16] },
  bat: [0, -4, 16, 14],
  spid: [1, 2, 15, 16],
  seed: [2, 2, 15, 16],
  sleep: [1, -4, 15, 16],
  blob: [2, 2, 14, 15],
  blobs: [2, 2, 14, 15],
  bone: { down: [2, -5, 17, 16], up: [-1, -5, 14, 16], left: [-6, -5, 14, 16], right: [2, -5, 22, 16] },
  kobold: { down: [2, -1, 16, 16], up: [1, -1, 14, 16], left: [1, -1, 15, 16], right: [2, -1, 15, 16] },
  coilseg: [2, 2, 14, 15],
  twinhead: [0, -7, 16, 14],
  wailer: [2, -6, 14, 14],
  bulwark: [2, -5, 15, 16],
  gulper: [1, -1, 15, 16],
  wrap: { down: [2, -4, 14, 16], up: [2, -4, 14, 16], left: [2, -4, 18, 16], right: [-2, -4, 14, 16] },
  wraith: [-2, -5, 18, 14],
  snake: { down: [2, 2, 14, 16], up: [2, -2, 14, 16], left: [-7, 2, 18, 15], right: [-2, 2, 23, 15] },
  cinder: [2, 1, 14, 15],
  claw: [2, 2, 14, 16],
  sfeather: [2, -3, 14, 14],
  archer: { down: [2, -2, 15, 16], up: [1, -2, 14, 16], left: [2, -2, 14, 16], right: [2, -2, 14, 16] },
};
HH.swordShape = function (e) {
  if (e.def && e.def.boss) return null;
  const s = HH.SWORD_SHAPE[e.type];
  return !s ? null : Array.isArray(s) ? s : s[e.dir] || s.down;
};
HH.swordTarget = function (e) {
  const b = e.box(), s = HH.swordShape(e);
  if (!s) return b;
  const x0 = Math.min(b.x, e.x + s[0]), y0 = Math.min(b.y, e.y + s[1]);
  return { x: x0, y: y0, w: Math.max(b.x + b.w, e.x + s[2]) - x0, h: Math.max(b.y + b.h, e.y + s[3]) - y0 };
};
// Swing angle in degrees (canvas: 0 = right, 90 = down). Each swing sweeps 90 degrees clockwise,
// starting beside the hero and ending straight ahead.
const FACE_ANG = { up: -90, right: 0, down: 90, left: 180 };
// The sword's sweep, for drawing only (hits use swordBox). The hero is left-handed, so every facing
// is the same stroke turned: it starts on the hero's left (90 degrees anticlockwise of the facing,
// where the left hand is) and ends on the facing. swingArc gives [start, end].
P.swingArc = function () { const f = FACE_ANG[this.dir]; return [f - 90, f]; };
P.swingAngle = function () { const [a0, a1] = this.swingArc(); return a0 + (a1 - a0) * Math.min(1, Math.max(0, (this.timer - 1) / 3)); };
P.swordSprite = function () {
  const ext = this.timer < 2 || this.timer > 9 ? 4 : 0; // short at start/end
  switch (this.dir) {
    case 'up': return [this.x - 1, this.y - 8 + ext, 0];
    case 'down': return [this.x + 1, this.y + 8 - ext, 2];
    case 'left': return [this.x - 8 + ext, this.y + 2, 3];
    default: return [this.x + 8 - ext, this.y + 2, 1];
  }
};

// Shield blocks frontal projectiles when standing or walking.
P.blocks = function (proj) {
  const s = HH.game.s;
  const tier = s ? (s.items.shield || 1) : 1;
  if (this.state !== 'walk' || this.swimming || this.jumpT > 0) return false;
  if ((proj.block || 0) === 0 || proj.block > tier) return false;
  const ad = Math.abs(proj.vx) > Math.abs(proj.vy) ? (proj.vx > 0 ? 'left' : 'right') : (proj.vy > 0 ? 'up' : 'down');
  return ad === this.dir;
};

P.startAttack = function () {
  const G = HH.game;
  this.state = 'attack'; this.timer = 0; this.hitSet = new Set();
  HH.sfx && HH.sfx('sword');
  const s = G.s;
  // the beam flies at full health; a keen blade (s.temper 2+) fires it one heart short of full
  if (s.hp >= s.maxHp - ((s.temper || 0) >= 2 ? 16 : 0) && !G.ents.some(e => e.isBeam)) this.wantBeam = true;
};

P.update = function () {
  const G = HH.game, I = HH.input, s = G.s;
  if (this.inv > 0) this.inv--;
  if (this.kb) {
    for (let i = 0; i < 4; i++) {
      const nx = this.x + this.kb.dx, ny = this.y + this.kb.dy;
      if (this.blocked(G.room, nx, ny) || nx < 0 || ny < 0 || nx > 240 || ny > 160) break;
      this.x = nx; this.y = ny;
    }
    if (--this.kb.t <= 0) { this.kb = null; this.x = Math.round(this.x * 2) / 2; this.y = Math.round(this.y * 2) / 2; }
    return;
  }
  if (this.drag) { // pulled into a sealing vault room: no control until past the doorway
    const d = this.drag, step = Math.min(2, d.left), nx = this.x + d.dx * step, ny = this.y + d.dy * step;
    this.dir = d.dx > 0 ? 'right' : d.dx < 0 ? 'left' : d.dy > 0 ? 'down' : 'up';
    if (this.state !== 'walk') { this.state = 'walk'; this.timer = 0; }
    this.moving = true; this.anim = (this.anim || 0) + 1;
    if (this.blocked(G.room, nx, ny)) d.left = 0; else { this.x = nx; this.y = ny; d.left -= step; }
    if (d.left <= 0) { this.drag = null; this.moving = false; }
    return;
  }
  if (this.state === 'attack') {
    this.timer++;
    if (this.timer >= 1 && this.timer <= 11) { // the whole time the blade is drawn (frames 1-11)
      const sb = this.swordBox();
      const dmg = HH.swordDmg(s);
      const [dx, dy] = HH.DIRS[this.dir];
      for (const e of G.ents) {
        if (e.isEnemy && !e.dead && !this.hitSet.has(e) && e.hittable() && HH.overlap(sb, HH.swordTarget(e))) {
          this.hitSet.add(e);
          e.hit(dmg, dx, dy, 'sword', this);
        } else if (e instanceof HH.Pickup && !e.dead && HH.overlap(sb, e.box()) && !e.price && !e.shop) {
          G.collect(e);
        }
      }
      if (G.swordTouch) G.swordTouch(sb);
    }
    if (this.timer === 3 && this.wantBeam) {
      this.wantBeam = false;
      const [dx, dy] = HH.DIRS[this.dir];
      const tier = s.items.sword || 1;
      const b = new HH.Projectile(this.x + dx * 12, this.y + dy * 12, dx * 3.5, dy * 3.5, {
        owner: 'player', hits: true, dmg: HH.swordDmg(s), pierceLeft: (s.temper || 0) >= 3 ? 1 : 0, hitSet: new Set(), spr: 'beam', pal: ['silver', 'teal', 'gold'][tier - 1] || 'silver', flash: 'white', kind: 'beam', isBeam: true, walls: false,
        onEnd() { for (const [vx, vy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) HH.game.spawn(new HH.Effect(this.x, this.y, 'spark', 'flash1', 12, { vx: vx * 1.5, vy: vy * 1.5, pal2: 'flash2' })); },
      });
      G.spawn(b);
      HH.sfx && HH.sfx('beam');
    }
    if (this.timer >= 12) {
      this.state = 'walk';
      if (HH.options.holdAttack && I.held.A) this.startAttack();
      else if (I.held.A && s.items.spin) { this.state = 'charge'; this.timer = 0; } // the Tide Whirl, a swordmaster's errand
    }
    return;
  }
  if (this.state === 'charge') {
    // hold the sword to charge a spin attack
    this.timer++;
    if (!I.held.A) {
      if (this.timer >= 40) { this.state = 'spin'; this.timer = 0; this.hitSet = new Set(); HH.sfx && HH.sfx('spin'); }
      else this.state = 'walk';
      return;
    }
    const d = I.move();
    const keep = this.dir;
    this.walk(G.room, d.x, d.y, 0.75);
    this.dir = keep;
    return;
  }
  if (this.state === 'spin') {
    this.timer++;
    this.dir = ['down', 'left', 'up', 'right'][(this.timer >> 2) & 3];
    const box = { x: this.x - 16, y: this.y - 16, w: 48, h: 48 };
    const dmg = HH.swordDmg(s) * 2;
    for (const e of G.ents) if (e.isEnemy && !e.dead && !this.hitSet.has(e) && e.hittable() && HH.overlap(box, HH.swordTarget(e))) { this.hitSet.add(e); e.hit(dmg, Math.sign(e.x - this.x), Math.sign(e.y - this.y), 'sword', this); }
    if (G.swordTouch) G.swordTouch(box);
    if (this.timer >= 16) this.state = 'walk';
    return;
  }
  if (this.state === 'hold') { if (--this.timer <= 0) this.state = 'walk'; return; }
  if (this.state === 'busy') { if (--this.timer <= 0) this.state = 'walk'; return; }
  // walking
  // in a town (and indoors there) A never swings: it talks, reads or pets whatever the hero faces (87_towns.js)
  // a person in reach answers first, then an animal the hero faces is petted (86_critters.js)
  const town = I.pressed.A && HH.towns && HH.towns.inTown();
  if (town && HH.towns.folkInReach()) G.actA = HH.frame;
  else if (I.pressed.A && HH.critters && HH.critters.tryPet()) { /* petted */ }
  else if (town) G.actA = HH.frame;
  else if (I.pressed.A && s.items.sword && !this.swimming) { this.startAttack(); return; }
  if (I.pressed.B && !this.swimming && HH.items) HH.items.useB(this);
  if (I.pressed.C && HH.items) HH.items.useC(this);
  if (this.state !== 'walk') return;
  const d = I.move();
  this.walk(G.room, d.x, d.y, this.speedMul ? HH.PLAYER_SPEED * this.speedMul : HH.PLAYER_SPEED);
};

const DIAG = { up: [-8, -7, 3], right: [7, -8, 0], down: [8, 7, 1], left: [-7, 8, 2] }; // blade beside the hero at swing start
P.drawSword = function (ctx, ox, oy) {
  if (this.state === 'attack' && this.timer < 12) {
    const tier = HH.game.s.items.sword || 1;
    const pal = ['silver', 'teal', 'gold'][tier - 1] || 'silver';
    // swing trail: a short crescent of light along the arc just swept
    if (this.timer >= 1 && this.timer <= 6) {
      const cur = this.swingAngle(), cx = this.x + 8 + ox, cy = this.y + 8 + oy;
      const [a0, a1] = this.swingArc(), sg = Math.sign(a1 - a0), fade = this.timer > 4 ? (7 - this.timer) / 3 : 1;
      ctx.save(); ctx.globalAlpha = 0.75 * fade;
      for (let a = a0; (cur - a) * sg >= 0; a += 5 * sg) {
        const r = a * Math.PI / 180, t = Math.abs(a - a0) / 90;
        for (const rad of [13, 15, 17]) HH.gfx.fillRect(ctx, Math.round(cx + Math.cos(r) * rad) - 1, Math.round(cy + Math.sin(r) * rad) - 1, 2, 2, rad === 15 || t > 0.6 ? 'w' : 'g1');
      }
      ctx.restore();
    }
    if (this.timer <= 2) {
      const [dx, dy, rot] = DIAG[this.dir];
      HH.gfx.draw(ctx, 'sword_d', this.x + dx + ox, this.y + dy + oy, pal, false, rot);
    } else {
      const [x, y, rot] = this.swordSprite();
      HH.gfx.draw(ctx, 'sword', x + ox, y + oy, pal, false, rot);
    }
  }
  if (this.state === 'spin') {
    const r = { down: [this.x + 1, this.y + 12, 2], left: [this.x - 12, this.y + 2, 3], up: [this.x - 1, this.y - 12, 0], right: [this.x + 12, this.y + 2, 1] }[this.dir];
    HH.gfx.draw(ctx, 'sword', r[0] + ox, r[1] + oy, 'gold', false, r[2]);
  }
  if (this.state === 'charge' && this.timer >= 40 && (this.timer & 2)) HH.gfx.draw(ctx, 'spark', this.x + ox, this.y + oy - 10, 'flash1');
};
})(globalThis.HH = globalThis.HH || {});

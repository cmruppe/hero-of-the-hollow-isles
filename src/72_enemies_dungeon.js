// Dungeon enemies (original designs): Mireblob, Bonewalker, Kobold ranger, Slider trap.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;

// ---------- art ----------
for (const f of [0, 1]) P('blob' + f, (p) => {
  p.ell(8, 11 - f, 6 - f, 4 + f, 2); p.outline(1);
  p.px(6, 9 - f, 3); p.px(10, 9 - f, 3); p.px(5, 11, 3); p.rect(7, 12 - f, 2, 1, 1);
});
for (const f of [0, 1]) P('blobs' + f, (p) => { p.ell(8, 12 - f, 3.5 - f * 0.5, 2.5 + f, 2); p.outline(1); p.px(7, 11 - f, 3); p.px(9, 11 - f, 3); });
for (const f of [0, 1]) P('bone' + f, (p) => {
  p.disc(8, 4.5, 3.6, 2); p.rect(7, 8, 2, 4, 2); p.rect(4, 8, 8, 1, 2); p.rect(5, 10, 6, 1, 2);
  p.line(4, 8, 2, 12 - f * 2, 2); p.line(11, 8, 13, 12 - (1 - f) * 2, 2);
  p.line(7, 12, 5 + f, 15, 2); p.line(8, 12, 10 - f, 15, 2);
  p.outline(1); p.rect(6, 4, 1, 2, 1); p.rect(9, 4, 1, 2, 1); p.rect(7, 7, 2, 1, 1);
  p.px(13, 12 - (1 - f) * 2, 3); p.px(13, 11 - (1 - f) * 2, 3);
});
for (const d of ['d', 'u', 'r']) for (const f of [0, 1]) P('kob_' + d + f, (p) => {
  p.rect(5 + f, 13, 2, 3, 2); p.rect(9 - f, 13, 2, 3, 2);
  p.ell(8, 10, 4.5, 4, 2); p.disc(8, 5.5, 4, 2);
  if (d === 'r') { p.ell(12, 6, 2.5, 1.5, 2); p.line(5, 2, 3, 0, 2); } else { p.line(4, 3, 2, 0, 2); p.line(12, 3, 14, 0, 2); }
  p.outline(1);
  if (d === 'd') { p.px(6, 5, 3); p.px(10, 5, 3); p.rect(7, 7, 2, 1, 1); }
  if (d === 'r') { p.px(10, 5, 3); p.px(13, 6, 1); }
  p.rect(4, 10, 8, 1, 3);
});
P('trap', (p) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); if (d < 8) p.px(x, y, d < 4 ? 3 : 2); }
  p.outline(1); p.rect(6, 6, 4, 4, 1); p.px(7, 7, 3);
});
P('kboom', (p) => { p.line(3, 12, 8, 3, 2); p.line(8, 3, 13, 12, 2); p.line(4, 12, 8, 4, 2); p.line(8, 4, 12, 12, 2); p.outline(1); });

// ---------- definitions ----------
Object.assign(DEF, {
  blob:   { name: 'Mireblob', pal: ['slime', 'purple'], hp: [1, 2], dmg: [8, 8], speed: [1, 1], ai: 'blob', tier: 1 },
  blobs:  { name: 'Mireling', pal: ['slime', 'slime'], hp: [1, 1], dmg: [4, 4], speed: [1.5, 1.5], ai: 'blob', tier: 1, light: 1, noDrop: 1 },
  bone:   { name: 'Bonewalker', pal: ['bone', 'gray'], hp: [2, 4], dmg: [8, 16], speed: [0.5, 0.75], ai: 'walker', tier: 2 },
  kobold: { name: 'Kobold Ranger', pal: ['orange', 'red'], hp: [3, 5], dmg: [8, 16], speed: [0.5, 0.75], ai: 'walker', shoot: 'kboom', rate: [0.012, 0.022], tier: 2 },
  slider: { name: 'Slider Trap', pal: ['silver', 'silver'], hp: [99, 99], dmg: [8, 16], speed: [3, 3], ai: 'slider', tier: 1, noKnock: 1, trap: 1 },
});
Object.assign(SPR, {
  blob: (e) => 'blob' + ((e.t >> 3) & 1),
  blobs: (e) => 'blobs' + ((e.t >> 2) & 1),
  bone: (e) => 'bone' + ((e.t >> 3) & 1),
  kobold: (e) => 'kob_' + (e.dir === 'left' ? 'r' : e.dir[0]) + ((e.t >> 3) & 1),
  slider: () => 'trap',
});
HH.Enemy.prototype.flipX = function (e) { return e.type === 'kobold' && e.dir === 'left'; };

// Mireblob: idles, then scoots a few tiles on the grid. Big blobs split into two Mirelings.
AI.blob = {
  init(e) { e.x = Math.round(e.x / 16) * 16; e.y = Math.round(e.y / 16) * 16; e.wait = 20 + HH.grand.int(60); e.left = 0; },
  update(e) {
    if (e.left > 0) {
      const [dx, dy] = HH.DIRS[e.dir];
      e.x += dx * e.speed; e.y += dy * e.speed; e.left -= e.speed;
      if (e.left <= 0) { e.x = Math.round(e.x / 16) * 16; e.y = Math.round(e.y / 16) * 16; e.wait = 16 + HH.grand.int(50); }
      return;
    }
    if (--e.wait > 0) return;
    const opts = HH.DIR_LIST.filter(d => { const [a, b] = HH.DIRS[d]; return !e.blockedAt(e.x + a * 16, e.y + b * 16); });
    if (!opts.length) { e.wait = 20; return; }
    const p = HH.game.player, toward = HH.dirTo(p.x - e.x, p.y - e.y);
    e.dir = opts.includes(toward) && HH.grand() < 0.4 ? toward : opts[HH.grand.int(opts.length)];
    e.left = 16;
  },
  onHit(e, dmg) {
    if (e.type === 'blob' && e.v === 1 && e.hp - dmg <= 0) {
      e.dead = true; HH.puff(e.x, e.y); HH.sfx && HH.sfx('kill');
      for (const k of [-1, 1]) {
        const c = new HH.Enemy('blobs', 0, e.x, e.y, { spawnT: 0, inv: 16 });
        c.dir = k < 0 ? 'left' : 'right'; c.left = 8;
        HH.game.spawn(c);
      }
      HH.game.onEnemyKilled(e);
      return 'hit';
    }
    return null;
  },
};

// Kobold ranger throws a curved stick that flies out and comes back.
const shoot0 = HH.enemyShoot;
HH.enemyShoot = function (e, kind) {
  if (kind !== 'kboom') return shoot0(e, kind);
  const [dx, dy] = HH.DIRS[e.dir];
  const pr = new HH.Projectile(e.x + dx * 8, e.y + dy * 8, dx * 2.5, dy * 2.5, { dmg: e.v ? 16 : 8, spr: 'kboom', pal: e.v ? 'red' : 'orange', block: 1, walls: false, life: 90, noRot: true, owner: 'enemy' });
  pr.thrower = e;
  const up0 = pr.update;
  pr.update = function () {
    if (this.t === 30) { this.vx = -this.vx; this.vy = -this.vy; }
    if (this.t > 30 && this.thrower && !this.thrower.dead && Math.abs(this.x - this.thrower.x) < 6 && Math.abs(this.y - this.thrower.y) < 6) { this.dead = true; return; }
    up0.call(this);
  };
  HH.game.spawn(pr);
};
// the walker AI calls the module-level shoot(); route kobold shots through HH.enemyShoot
const walkerUpdate = AI.walker.update;
AI.walker.update = function (e) {
  if (e.def.shoot === 'kboom' && e.pause === 13) { HH.enemyShoot(e, 'kboom'); e.pause = 11; return; }
  if (e.def.shoot === 'kboom' && e.pause === 12) { e.pause--; return; }
  walkerUpdate(e);
};

// Slider trap: waits in place; when the hero lines up on its row or column it slides fast to the
// far wall, then creeps back home. Cannot be hurt.
AI.slider = {
  init(e) { e.x = Math.round(e.x / 16) * 16; e.y = Math.round(e.y / 16) * 16; e.home = [e.x, e.y]; e.phase = 'wait'; e.invulnerable = true; },
  update(e) {
    const p = HH.game.player;
    if (e.phase === 'wait') {
      let d = null;
      if (Math.abs(p.y - e.y) < 10) d = p.x > e.x ? 'right' : 'left';
      else if (Math.abs(p.x - e.x) < 10) d = p.y > e.y ? 'down' : 'up';
      if (d) { e.dir = d; e.phase = 'go'; }
      return;
    }
    const [dx, dy] = HH.DIRS[e.dir];
    if (e.phase === 'go') {
      const nx = e.x + dx * 3, ny = e.y + dy * 3;
      const mid = Math.abs(nx - e.home[0]) > 88 || Math.abs(ny - e.home[1]) > 56;
      if (e.blockedAt(nx, ny) || mid) { e.phase = 'back'; return; }
      e.x = nx; e.y = ny;
    } else {
      const hx = e.home[0] - e.x, hy = e.home[1] - e.y;
      if (Math.abs(hx) + Math.abs(hy) <= 1) { e.x = e.home[0]; e.y = e.home[1]; e.phase = 'wait'; return; }
      e.x += Math.sign(hx); e.y += Math.sign(hy);
    }
  },
};

})(globalThis.HH = globalThis.HH || {});

// V1b: the three new mini-boss designs (see 69_minis.js for where they stand and 76_champions.js for
// the champions they share the big-key fight with). All original.
//  - Cragjaw: a stone beetle. Its shell turns every blade (bombs still hurt). It lines up with the hero,
//    scrapes its feet, then charges; a wall flips it on its back, dazed, and then it can be struck.
//  - Mirewhorl: a pool eel in a room of four pools. It sinks out of reach and surfaces in another pool:
//    near the hero it lunges to bite, further off it spits mud. Struck, it sinks sooner. Freezing its
//    pool while it is up traps it there for a while.
//  - Lampwing: a great moth that is its dark room's only light (its dust smothers even the lantern). It
//    flutters about the room, swoops at the hero and drops embers. When it falls the room is lit.
(function (HH) {
'use strict';
const DEF = HH.ENEMIES, AI = HH.AI, SPR = HH.ENEMY_SPR, G = HH.gfx, CH = HH.champions;
const Gm = () => HH.game, pl = () => HH.game.player;
const NEW = HH.newMinis = {};

Object.assign(G.PAL, {
  cjaw: ['', 'g4', 's3', 'o1'], cjaw2: ['', 'k', 'g2', 'r2'],
  mwhorl: ['', 't4', 't2', 'y1'], mwhorl2: ['', 'k', 'l2', 'r2'], mudglob: ['', 's5', 's3', 'l2'],
  lwing: ['', 'p4', 's1', 'y1'], lwing2: ['', 'k', 'r2', 'y1'],
});
const M1 = { boss: 1, mini: 1, noKnock: 1, noDrop: 1 };
Object.assign(DEF, {
  cragjaw: Object.assign({ name: 'Cragjaw', pal: ['cjaw', 'cjaw2'], hp: [10, 14], dmg: [16, 24], speed: [0.45, 0.6], ai: 'cragjaw' }, M1),
  mirewhorl: Object.assign({ name: 'Mirewhorl', pal: ['mwhorl', 'mwhorl2'], hp: [8, 12], dmg: [16, 24], speed: [0, 0], ai: 'mirewhorl' }, M1),
  lampwing: Object.assign({ name: 'Lampwing', pal: ['lwing', 'lwing2'], hp: [8, 12], dmg: [16, 24], speed: [1.1, 1.4], ai: 'lampwing', light: 1 }, M1),
});
SPR.cragjaw = (e) => (e.phase === 'dazed' ? 'cjaw_flip' + ((e.t >> 3) & 1) : 'cjaw' + ((e.t >> (e.phase === 'charge' ? 1 : e.phase === 'rev' ? 2 : 3)) & 1));
SPR.mirewhorl = (e) => (e.phase === 'rise' || e.phase === 'sink' ? 'mw_ripple' + ((e.t >> 3) & 1) : e.phase === 'bite' && e.timer < 10 ? 'mw_bite' : 'mw_up' + ((e.t >> 4) & 1));
SPR.lampwing = (e) => 'lwing' + ((e.t >> 2) & 1);
SPR.mudglob = () => 'mudglob';
const ROT = { up: 0, right: 1, down: 2, left: 3 };

// ---------- Cragjaw ----------
AI.cragjaw = {
  init(e) { CH.big(e); CH.middle(e); e.cool = 70; e.phase = 'walk'; e.dir = 'down'; },
  update(e) {
    const [dx, dy] = CH.toHero(e), d = Math.hypot(dx, dy) || 1;
    e.harmless = e.phase === 'dazed';
    if (e.phase === 'rev') { if (--e.timer <= 0) { e.phase = 'charge'; HH.sfx && HH.sfx('dash'); } return; }
    if (e.phase === 'charge') {
      const [cx, cy] = HH.DIRS[e.dir], sp = e.v ? 4 : 3.5;
      if (e.blockedAt(e.x + cx * sp, e.y + cy * sp)) {
        e.phase = 'dazed'; e.timer = e.v ? 90 : 110; e.harmless = true;
        HH.sfx && HH.sfx('bump'); HH.puff(e.x + 8 + cx * 12, e.y + 8 + cy * 12); if (HH.shake) HH.shake(6);
        return;
      }
      e.x += cx * sp; e.y += cy * sp; e.footY = e.y + 30;
      return;
    }
    if (e.phase === 'dazed') { if (--e.timer <= 0) { e.phase = 'walk'; e.harmless = false; e.cool = 50 + HH.grand.int(40); } return; }
    // plods after the hero, its jaws turned to them
    if ((e.t & 15) === 0) e.dir = HH.dirTo(dx, dy);
    const [fx, fy] = HH.DIRS[e.dir];
    CH.step(e, fx * e.speed, fy * e.speed);
    if (e.cool > 0) e.cool--;
    else if (Math.abs(dx) < 14 || Math.abs(dy) < 14) { e.dir = HH.dirTo(dx, dy); e.phase = 'rev'; e.timer = e.v ? 22 : 30; HH.sfx && HH.sfx('stun'); }
    void d;
  },
  // the shell turns every blow but a bomb's until it lies on its back
  onHit(e, dmg, dx, dy, src) {
    if (src === 'bomb' || e.phase === 'dazed') return null;
    HH.spark && HH.spark(e.x + 8 - dx * 10, e.y + 8 - dy * 10); HH.sfx && HH.sfx('block');
    return 'block';
  },
};

// ---------- Mirewhorl ----------
// the room's pools: 2x2 blocks of water, as [x, y] of their top-left corner in pixels
NEW.pools = function (room) {
  const out = [], used = new Set(), W = HH.world;
  const wet = (x, y) => { const c = room.raw ? room.raw(x, y) : room.get(x, y); return c !== null && W.tt(c).water; };
  for (let ty = 2; ty <= 7; ty++) for (let tx = 2; tx <= 12; tx++) {
    if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => wet(tx + a, ty + b) && !used.has((tx + a) + ',' + (ty + b)))) continue;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) used.add((tx + a) + ',' + (ty + b));
    out.push([tx * 16, ty * 16]);
  }
  return out;
};
const frozenPool = (room, [x, y]) => {
  const WE = HH.worldel;
  if (!WE || !WE.frozen) return false;
  const tx = x >> 4, ty = y >> 4;
  return [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => WE.frozen(room, tx + a, ty + b));
};
const under = (e, t) => { e.phase = 'under'; e.timer = t; e.hidden = true; e.harmless = true; e.invulnerable = true; };
AI.mirewhorl = {
  init(e) {
    CH.big(e); e.flying = true;
    e.pools = Gm().room ? NEW.pools(Gm().room) : [];
    if (!e.pools.length) e.pools = [[e.x, e.y]];
    e.blockedAt = () => false;
    under(e, 30); e.at = -1;
  },
  update(e) {
    const p = pl(), room = Gm().room;
    e.timer--;
    if (e.phase === 'under') {
      if (e.timer > 0) return;
      // surface in a pool near the hero (not the last one, not frozen)
      const hx = p.x + 8, hy = p.y + 8;
      const ok = e.pools.map((q, i) => [q, i]).filter(([q, i]) => !frozenPool(room, q) && (i !== e.at || e.pools.length === 1));
      if (!ok.length) { e.timer = 20; return; }
      ok.sort((a, b) => Math.hypot(a[0][0] + 16 - hx, a[0][1] + 16 - hy) - Math.hypot(b[0][0] + 16 - hx, b[0][1] + 16 - hy));
      const pick = ok[Math.min(ok.length - 1, HH.grand() < 0.6 ? 0 : 1)];
      e.at = pick[1]; e.x = pick[0][0]; e.y = pick[0][1]; e.footY = e.y + 30;
      e.phase = 'rise'; e.timer = 26; e.hidden = false; HH.sfx && HH.sfx('splash');
      return;
    }
    if (e.phase === 'rise') { if (e.timer <= 0) { e.phase = 'up'; e.timer = e.v ? 80 : 100; e.invulnerable = false; e.harmless = false; e.attacked = false; } return; }
    if (e.phase === 'sink') { if (e.timer <= 0) under(e, (e.v ? 40 : 55) + HH.grand.int(30)); return; }
    if (e.phase === 'stuck') { e.harmless = true; if (e.timer <= 0 || !frozenPool(room, e.pools[e.at])) { e.phase = 'sink'; e.timer = 16; e.invulnerable = true; } return; }
    // up: its pool frozen round it, it is held fast
    if (frozenPool(room, e.pools[e.at])) { e.phase = 'stuck'; e.timer = 150; HH.sfx && HH.sfx('freeze'); return; }
    const [dx, dy] = CH.toHero(e), d = Math.hypot(dx, dy) || 1;
    e.dir = HH.dirTo(dx, dy);
    if (e.phase === 'bite') {
      if (e.timer === 9) HH.sfx && HH.sfx('gulp');
      if (e.timer <= 9 && e.timer > 3) {
        const [fx, fy] = [dx / d, dy / d], jaw = { x: e.x + 4 + fx * 18, y: e.y + 4 + fy * 18, w: 24, h: 24 };
        if (HH.overlap(jaw, p.hitbox())) Gm().hurtPlayer(e.dmg, e.cx(), e.cy(), e);
      }
      if (e.timer <= 0) { e.phase = 'up'; e.timer = 24; }
      return;
    }
    if (!e.attacked && e.timer < (e.v ? 66 : 82)) {
      e.attacked = true;
      if (d < 46) { e.phase = 'bite'; e.timer = 24; return; }
      CH.fan(e, e.v ? 3 : 2, 0.3, 2, { dmg: e.v ? 16 : 8, spr: 'mudglob', pal: 'mudglob', block: 1, walls: false, life: 120 });
      HH.sfx && HH.sfx('throw');
    }
    if (e.timer <= 0) { e.phase = 'sink'; e.timer = 16; e.invulnerable = true; e.harmless = true; }
  },
  // struck, it dives sooner
  onHit(e) { if (e.phase === 'up') e.timer = Math.min(e.timer, 14); return null; },
};

// ---------- Lampwing ----------
AI.lampwing = {
  init(e) { CH.big(e); CH.middle(e); e.flying = true; e.lightR = 84; e.ang = 0; e.cool = 60; e.swoop = 160; e.phase = 'fly'; },
  update(e) {
    const p = pl();
    if (e.phase === 'swoop') {
      e.x += e.vx; e.y += e.vy; e.footY = e.y + 30;
      if (--e.timer <= 0 || e.x < 24 || e.x > 200 || e.y < 24 || e.y > 116) { e.phase = 'fly'; e.swoop = (e.v ? 130 : 170) + HH.grand.int(60); }
      return;
    }
    // a looping flight about the room, fluttering
    e.ang += 0.011 * e.speed;
    const tx = 112 + Math.cos(e.ang) * 66 + Math.sin(e.t * 0.21) * 4, ty = 64 + Math.sin(e.ang * 2) * 26 + Math.cos(e.t * 0.17) * 3;
    e.x += (tx - e.x) * 0.06; e.y += (ty - e.y) * 0.06; e.footY = e.y + 30;
    e.dir = tx < e.x ? 'left' : 'right';
    if (--e.cool <= 0) {
      e.cool = (e.v ? 34 : 48) + HH.grand.int(24);
      const [vx, vy] = HH.aimAt(e.cx(), e.cy(), p.x + 8, p.y + 8, 1.1);
      Gm().spawn(new HH.Projectile(e.cx() - 8, e.cy() - 4, vx + (HH.grand() - 0.5) * 0.5, vy, { dmg: e.v ? 16 : 8, spr: (t) => 'fireball' + ((t >> 2) & 1), pal: 'fire', block: 2, walls: false, noRot: true, life: 150, owner: 'enemy' }));
    }
    if (--e.swoop <= 0) {
      const [vx, vy] = HH.aimAt(e.cx(), e.cy(), p.x + 8, p.y + 8, e.v ? 2.8 : 2.4);
      e.phase = 'swoop'; e.timer = 40; e.vx = vx; e.vy = vy; HH.sfx && HH.sfx('dash');
    }
  },
};

// Lampwing's room is dark while it lives, lantern or not; the first time, a line says why
NEW.lampAlive = () => Gm().ents && Gm().ents.some(x => x.type === 'lampwing' && !x.dead);

// ---------- drawing: the beetle turns to face its way, the moth faces its flight ----------
const draw0 = HH.Enemy.prototype.draw;
HH.Enemy.prototype.draw = function (ctx, ox, oy) {
  if (this.type === 'mirewhorl' && this.hidden) return;
  if (this.type !== 'cragjaw' || this.phase === 'dazed') return draw0.call(this, ctx, ox, oy);
  const d0 = G.draw, rot = ROT[this.dir] || 0;
  G.draw = (c, name, x, y, pal, flip) => d0(c, name, x + (this.phase === 'rev' ? ((this.t >> 1) & 1) : 0), y, pal, flip, rot);
  try { draw0.call(this, ctx, ox, oy); } finally { G.draw = d0; }
};
const flip0 = HH.Enemy.prototype.flipX;
HH.Enemy.prototype.flipX = function (e) { if (e.type === 'lampwing') return e.dir === 'left'; return flip0 ? flip0.call(this, e) : false; };

// ---------- art (32x32; colour 1 outline, 2 body, 3 accent) ----------
// Cragjaw, from above, jaws up: a ridged stone shell, a blunt head, two hooked mandibles, six legs
const beetle = (p, step) => {
  for (const [y, s] of [[12, 1], [17, -1], [22, 1]]) {
    const k = step ? s : -s;
    p.line(7, y, 2, y - 2 + k * 2, 1); p.line(24, y, 29, y - 2 - k * 2, 1);
    p.line(7, y + 1, 2, y - 1 + k * 2, 1); p.line(24, y + 1, 29, y - 1 - k * 2, 1);
  }
  p.ell(16, 18, 10, 11.5, 2);
  p.rect(15, 8, 2, 21, 1);
  for (const [x, y] of [[11, 13], [20, 15], [12, 22], [19, 23], [10, 18], [22, 20]]) p.rect(x, y, 2, 2, 3);
  p.ell(16, 7.5, 6, 4.2, 2);
  p.px(13, 6, 3); p.px(18, 6, 3);
  p.line(11, 5, 9, 1, 2); p.line(9, 1, 12, 0, 2); p.line(21, 5, 23, 1, 2); p.line(23, 1, 20, 0, 2);
  p.line(12, 5, 10, 1, 2); p.line(20, 5, 22, 1, 2);
  p.outline(1);
};
G.defPaint('cjaw0', (p) => beetle(p, 0), 32, 32);
G.defPaint('cjaw1', (p) => beetle(p, 1), 32, 32);
// on its back: the pale underside, legs kicking in the air
const belly = (p, step) => {
  for (const [y, s] of [[13, 1], [18, -1], [23, 1]]) { const k = step ? s : -s; p.line(8, y, 3 + k, y - 4, 2); p.line(23, y, 28 - k, y - 4, 2); }
  p.ell(16, 18, 10, 11, 2);
  p.ell(16, 18, 7, 9, 3);
  for (const y of [13, 17, 21, 25]) p.rect(11, y, 10, 1, 2);
  p.ell(16, 7.5, 5, 3.6, 2);
  p.outline(1);
};
G.defPaint('cjaw_flip0', (p) => belly(p, 0), 32, 32);
G.defPaint('cjaw_flip1', (p) => belly(p, 1), 32, 32);

// Mirewhorl: a finned eel head and neck rising from a ring of ripples
const ripples = (p, f) => { p.ell(16, 26, 14 - f, 4.5 - f * 0.5, 3); p.ell(16, 26, 11 - f, 3 - f * 0.5, 0); };
const eel = (p, sway, bite) => {
  ripples(p, 0);
  for (let i = 0; i < 5; i++) { const y = 25 - i * 3, x = 16 + Math.round(Math.sin(i * 0.8) * sway); p.disc(x, y, 4 - i * 0.2, 2); }
  const hx = 16 + Math.round(Math.sin(4 * 0.8) * sway);
  p.ell(hx, 8, 7, 6, 2);
  p.line(hx, 1, hx, 4, 3); p.line(hx - 1, 2, hx + 1, 2, 3);
  p.line(hx - 7, 7, hx - 10, 4, 3); p.line(hx + 7, 7, hx + 10, 4, 3);
  p.rect(hx - 4, 6, 2, 2, 3); p.rect(hx + 3, 6, 2, 2, 3);
  if (bite) { p.ell(hx, 12, 5, 3.6, 0); for (const x of [-3, -1, 1, 3]) p.px(hx + x, 9 + (x & 1), 3); }
  else p.line(hx - 3, 11, hx + 3, 11, 1);
  p.outline(1);
};
G.defPaint('mw_up0', (p) => eel(p, 2, false), 32, 32);
G.defPaint('mw_up1', (p) => eel(p, -2, false), 32, 32);
G.defPaint('mw_bite', (p) => eel(p, 0, true), 32, 32);
G.defPaint('mw_ripple0', (p) => { ripples(p, 0); p.disc(12, 23, 1.5, 3); p.disc(20, 25, 1, 3); }, 32, 32);
G.defPaint('mw_ripple1', (p) => { ripples(p, 2); p.disc(16, 22, 1.5, 3); p.disc(10, 26, 1, 3); }, 32, 32);
G.defPaint('mudglob', (p) => { p.disc(8, 8, 4.5, 2); p.disc(6, 6, 1.6, 3); p.px(10, 10, 3); p.outline(1); });

// Lampwing: wide dusky wings with eye spots, a furred body, a glowing tail lamp, feathered feelers
const moth = (p, open) => {
  const wy = open ? 0 : 3;
  p.ell(8, 12 + wy * 0.5, open ? 8 : 6.5, open ? 9 : 7, 2); p.ell(24, 12 + wy * 0.5, open ? 8 : 6.5, open ? 9 : 7, 2);
  p.ell(10, 23, 6, 5.5, 2); p.ell(22, 23, 6, 5.5, 2);
  p.disc(8, 11 + wy * 0.5, 2.6, 3); p.disc(8, 11 + wy * 0.5, 1.2, 1); p.disc(24, 11 + wy * 0.5, 2.6, 3); p.disc(24, 11 + wy * 0.5, 1.2, 1);
  p.ell(16, 16, 3, 7, 1);
  p.ell(16, 24, 2.6, 5, 3);
  p.disc(16, 8, 2.6, 1);
  p.line(15, 6, 11, 1, 1); p.line(17, 6, 21, 1, 1); p.px(10, 1, 3); p.px(22, 1, 3);
  p.outline(1);
};
G.defPaint('lwing0', (p) => moth(p, true), 32, 32);
G.defPaint('lwing1', (p) => moth(p, false), 32, 32);

// Blocky (16x16 for a 32-pixel sprite; 1 the foe's own colour, 2 a partner colour)
if (HH.blocky && HH.blocky.ART) {
  const A = HH.blocky.ART, B = HH.blocky;
  A.cjaw0 = ['....1......1....', '...1........1...', '....11111111....', '.....111111.....', '1...11111111...1', '.1.1111..1111.1.', '..111121121111..', '1.111111111111.1', '.1111211112111..', '..111111111111..', '1.111112211111.1', '.1111111111111..', '..111211112111..', '...1111111111...', '....11111111....', '................'];
  A.cjaw1 = ['....1......1....', '...1........1...', '....11111111....', '.1...111111...1.', '..1.11111111.1..', '...1111..1111...', '.1111121121111.1', '..111111111111..', '1.11121111211...', '.1111111111111.1', '..111112211111..', '1.1111111111111.', '.1111211112111..', '...1111111111...', '....11111111....', '................'];
  A.cjaw_flip0 = ['................', '.....111111.....', '....11111111....', '1..1112222111..1', '.1.1122222211.1.', '..112222222211..', '1.122222222221.1', '.11222222222211.', '..122222222221..', '1.122222222221.1', '.11222222222211.', '..112222222211..', '...1122222211...', '....11111111....', '................', '................'];
  A.cjaw_flip1 = ['................', '.....111111.....', '.1..11111111..1.', '..1.1122221.11..', '...11222222211..', '1.112222222211.1', '.1122222222221..', '..122222222221..', '.1122222222221.1', '1.122222222221..', '..122222222221..', '..112222222211..', '...1122222211...', '....11111111....', '................', '................'];
  A.mw_up0 = ['.......1........', '...1..111...1...', '....1111111.1...', '....11.11.11....', '....1111111.....', '.....11..11.....', '......1111......', '.......111......', '......111.......', '......1111......', '.......111......', '......1111......', '..2..111111..2..', '.22222222222222.', '..222222222222..', '................'];
  A.mw_up1 = A.mw_up0.map((r, i) => i < 9 ? (r.slice(1) + '.') : r);
  A.mw_bite = ['.......1........', '...1..111...1...', '....1111111.1...', '....11.11.11....', '....1.....1.....', '.....1.1.1......', '......1111......', '.......111......', '......111.......', '......1111......', '.......111......', '......1111......', '..2..111111..2..', '.22222222222222.', '..222222222222..', '................'];
  A.mw_ripple0 = ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '.....2....2.....', '................', '..222222222222..', '.22..........22.', '..222222222222..', '................'];
  A.mw_ripple1 = ['................', '................', '................', '................', '................', '................', '................', '................', '................', '.......2........', '................', '....2.......2...', '...2222222222...', '..22........22..', '...2222222222...', '................'];
  A.mudglob = ['........', '..1111..', '.111111.', '.11.1111', '.111111.', '..1111..', '........', '........'];
  A.lwing0 = ['.....1....1.....', '......1..1......', '.1111..11..1111.', '111111.11.111111', '11..11111111..11', '11..11111111..11', '111111.11.111111', '.11111.11.11111.', '..1111.11.1111..', '...111.22.111...', '..11111221111...', '..1111.22.1111..', '...11..22..11...', '.......22.......', '................', '................'];
  A.lwing1 = ['.....1....1.....', '......1..1......', '................', '...1111..1111...', '..11..1111..11..', '..11..1111..11..', '..11111111111...', '...1111.1.1111..', '...1111.1.111...', '...111.22.111...', '..1111.22.1111..', '...11..22..11...', '.......22.......', '.......22.......', '................', '................'];
  B.FIXED.mudglob = ['brown', 'tan'];
}

})(globalThis.HH = globalThis.HH || {});

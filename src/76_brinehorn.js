// Brinehorn, the horned sea serpent: a warden of the great lake (original design; see
// PLAN_TOWNS_WARDENS.md). Its lair is open water crossed by docks.
//  - It swims unseen. Bubbles mark where it will rise: always in the water beside a dock or the
//    shore, near the hero.
//  - Risen, it rears its horned head and spits jets of water at you, then sinks again.
//  - Strike its head from the dock while it is up, or shoot it. Each hit makes it rear back; two
//    hits and it dives at once.
//  - Below half health it rises twice in a row before resting.
//  Quest 2's Brinehorn (variant 1) rises faster, spits three jets at a time, and always rises twice.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
const DEF = HH.ENEMIES, SPR = HH.ENEMY_SPR, AI = HH.AI;
const G = () => HH.game, pl = () => HH.game.player;

// ---------- Classic art: 32x40. The neck rises from the water at the bottom; head at the top ----------
// 0 rising (low), 1 reared (mouth shut), 2 spitting (jaw open), 3 struck (head thrown back)
for (const f of [0, 1, 2, 3]) P('brinehorn' + f, (p) => {
  const top = f === 0 ? 16 : f === 3 ? 6 : 4, tl = f === 3 ? 2 : 0;
  // the neck: a thick scaled curve out of the water, with a frill of spines down both sides
  for (let y = top + 9; y <= 36; y += 2) p.disc(16 + Math.round(Math.sin((y - top) * 0.15) * 2), y, 5.5, 2);
  for (let y = top + 12; y < 34; y += 4) { const x = 16 + Math.round(Math.sin((y - top) * 0.15) * 2); p.rect(x - 8, y, 2, 1, 2); p.px(x - 9, y - 1, 2); p.rect(x + 7, y + 2, 2, 1, 2); p.px(x + 9, y + 1, 2); }
  // a broad flat head, wider than the neck, with a jutting snout
  p.ell(16 + tl, top + 6, 11, 6.5, 2);
  p.ell(16 + tl, top + 11, 6, 3, 2);
  // swept horns, thick at the root
  for (const s of [-1, 1]) { const x = 16 + tl + s * 7; p.line(x, top + 2, x + s * 5, top - 3, 2); p.line(x - s, top + 2, x + s * 4, top - 3, 2); p.line(x, top + 3, x + s * 4, top - 2, 2); }
  p.outline(1);
  // slanted eyes under heavy brows
  for (const s of [-1, 1]) {
    const x = 16 + tl + s * 6;
    p.line(x - s * 3, top + 2, x + s * 1, top + 4, 1);
    p.px(x, top + 5, 3); p.px(x - s, top + 5, 3); p.px(x, top + 6, 1);
  }
  if (f === 2) { p.ell(16 + tl, top + 12, 5, 2.5, 1); p.px(13 + tl, top + 11, 3); p.px(19 + tl, top + 11, 3); p.px(13 + tl, top + 12, 3); p.px(19 + tl, top + 12, 3); } // jaws wide, fangs
  else { p.line(11 + tl, top + 11, 21 + tl, top + 11, 1); p.px(13 + tl, top + 12, 3); p.px(19 + tl, top + 12, 3); } // fangs over the lip
  for (let y = top + 16; y <= 34; y += 3) { p.px(15, y, 3); p.px(17, y + 1, 3); } // pale belly scales
  p.ell(16, 37, 12, 2.5, 3); // the water ring around the neck
}, 32, 40);
P('bbubble', (p) => { p.disc(3, 3, 2.4, 3); p.px(2, 2, 2); }, 6, 6);
P('wjet', (p) => { p.ell(5, 5, 4, 3, 3); p.ell(4, 4, 2, 1.5, 2); p.outline(1); }, 10, 10);

DEF.brinehorn = { name: 'Brinehorn', pal: ['teal', 'blue'], hp: [12, 20], dmg: [16, 24], speed: [1, 1.3], ai: 'brinehorn', warden: 1, noKnock: 1, noDrop: 1 };
SPR.brinehorn = (e) => 'brinehorn' + ({ rise: 0, sink: 0, up: 1, spit: 2, rear: 3 }[e.state] || 0);

const big = (e) => {
  e.w = 32; e.h = 40;
  e.box = function () { return { x: this.x + 6, y: this.y + 2, w: 20, h: 34 }; };
  e.cx = function () { return this.x + 16; }; e.cy = function () { return this.y + 14; };
};
const quick = (e) => (e.v ? 0.75 : 1);
const go = (e, state, t) => { e.state = state; e.timer = Math.round(t); };

// where it can rise: water tiles beside a dock or the shore (so the sword can reach its head)
function holes(room) {
  const out = [], W = HH.world;
  const tt = (x, y) => { const ch = room.get(x, y); return ch === null ? null : W.tt(ch); };
  for (let y = 1; y < 10; y++) for (let x = 1; x < 15; x++) {
    const t = tt(x, y); if (!t || !t.water) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const n = tt(x + dx, y + dy); return n && !n.solid; })) out.push([x, y]);
  }
  return out;
}
AI.brinehorn = {
  init(e) { big(e); e.spawnT = 0; e.rises = 0; e.hits = 0; e.hidden = true; go(e, 'under', 50); },
  update(e) {
    const p = pl(), g = G();
    if (e.timer > 0) e.timer--;
    const unseen = e.state === 'under' || e.state === 'bubble';
    e.hidden = unseen; e.harmless = unseen || e.state === 'sink'; e.invulnerable = unseen;
    switch (e.state) {
      case 'under':
        if (e.timer <= 0) {
          // pick a hole near the hero, not right under them
          const hs = holes(g.room).filter(([x, y]) => { const d = Math.hypot(x * 16 + 8 - p.x - 8, y * 16 + 8 - p.y - 8); return d > 22 && d < 90; });
          const all = hs.length ? hs : holes(g.room);
          if (!all.length) { go(e, 'under', 60); break; }
          const [hx, hy] = all[HH.grand.int(all.length)];
          e.x = hx * 16 - 8; e.y = hy * 16 - 26; e.hits = 0;
          go(e, 'bubble', 46 * quick(e)); HH.sfx && HH.sfx('drip');
        }
        break;
      case 'bubble':
        if (e.t % 6 === 0) g.spawn(new Bubble(e.x + 10 + HH.grand.int(12), e.y + 30 + HH.grand.int(6)));
        if (e.timer <= 0) { go(e, 'rise', 10); HH.sfx && HH.sfx('splash'); }
        break;
      case 'rise': if (e.timer <= 0) go(e, 'up', 20); break;
      case 'up':
        if (e.timer <= 0) {
          go(e, 'spit', 16);
          const dx = p.x + 8 - e.cx(), dy = p.y + 8 - (e.y + 16), a = Math.atan2(dy, dx), n = e.v ? 3 : 1, sp = e.v ? 2.6 : 2.2;
          for (let k = 0; k < n; k++) { const b = a + (k - (n - 1) / 2) * 0.35; g.spawn(new HH.Projectile(e.cx() - 5, e.y + 12, Math.cos(b) * sp, Math.sin(b) * sp, { spr: 'wjet', pal: 'teal', dmg: e.v ? 12 : 8, walls: false, life: 150 })); }
          HH.sfx && HH.sfx('splash');
          e.spits = (e.spits || 0) + 1;
        }
        break;
      case 'spit':
        if (e.timer <= 0) { if (e.spits < (e.v ? 3 : 2)) go(e, 'up', 26 * quick(e)); else { e.spits = 0; go(e, 'sink', 12); } }
        break;
      case 'rear': if (e.timer <= 0) { if (e.hits >= 2) { e.spits = 0; go(e, 'sink', 10); } else go(e, 'up', 20); } break;
      case 'sink':
        if (e.timer <= 0) {
          e.rises++; HH.sfx && HH.sfx('splash');
          const again = (e.v || e.hp <= e.maxHp / 2) && e.rises < 2;
          if (!again) e.rises = 0;
          go(e, 'under', again ? 20 : (60 + HH.grand.int(40)) * quick(e));
        }
        break;
    }
  },
  onHit(e, dmg, dx, dy, src) {
    if (e.state === 'sink') return 'ignore';
    if (src === 'boomerang') { HH.spark && HH.spark(e.cx(), e.cy()); HH.sfx && HH.sfx('block'); return 'block'; }
    e.hp -= dmg; e.inv = 16; e.hits++; HH.sfx && HH.sfx('hit');
    if (e.hp <= 0) { e.die(); return 'hit'; }
    e.spits = 0; go(e, 'rear', 18);
    return 'hit';
  },
  onDie(e) {
    for (let i = 0; i < 4; i++) HH.puff(e.x + (i & 1) * 16, e.y + 4 + (i >> 1) * 16);
    HH.sfx && HH.sfx('splash');
    if (G().onWardenDown) G().onWardenDown(e);
  },
};

// bubbles rising where it is about to surface
class Bubble extends HH.Ent {
  constructor(x, y) { super(x, y); this.drawBelow = true; }
  update() { this.t++; this.y -= 0.3; if (this.t > 24) this.dead = true; }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'bbubble', Math.round(this.x) + ox, Math.round(this.y) + oy, 'teal'); }
}
HH.BrineBubble = Bubble;
AI.brinehorn.holes = holes;
})(globalThis.HH = globalThis.HH || {});

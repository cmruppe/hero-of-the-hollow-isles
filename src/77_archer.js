// Thornbow: a hooded archer (Expanded mode). It walks the grid like other foes, and when the hero
// lines up with it, it turns, draws and looses an arrow. It is the main source of arrows.
// Original design. Classic mode never places it.
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);

HH.ENEMIES.archer = { name: 'Thornbow', pal: ['green', 'red'], hp: [2, 3], dmg: [8, 16], speed: [0.5, 0.75], ai: 'archer', rate: [0.5, 0.8], tier: 2 };

// ---------- classic sprites: walk frames 0/1, and 2 = bow drawn ----------
const bowV = (p, x, drawn) => { // a bow held upright at column x, string to its left or right
  p.line(x, 3, x + 2, 6, 1); p.line(x + 2, 6, x + 2, 10, 1); p.line(x + 2, 10, x, 13, 1);
  if (drawn) { p.line(x, 3, x - 2, 8, 3); p.line(x - 2, 8, x, 13, 3); } else p.line(x, 4, x, 12, 3);
};
for (const f of [0, 1, 2]) {
  const step = f === 1 ? 1 : 0;
  P('archer_d' + f, (p) => {
    p.rect(5 + step, 13, 2, 3, 1); p.rect(9 - step, 13, 2, 3, 1);
    p.ell(8, 10.5, 4.6, 4, 2); p.disc(8, 6, 4.4, 2);
    p.outline(1);
    p.ell(8, 7, 2.6, 2, 1); p.px(7, 7, 3); p.px(9, 7, 3);          // face in the hood's shadow
    p.line(8, 9, 8, 13, 1); p.rect(5, 11, 6, 1, 1);                  // cloak seam, belt
    if (f === 2) { p.rect(3, 9, 10, 1, 3); p.px(2, 9, 1); }          // nocked arrow across the chest
    bowV(p, 12, f === 2);
  });
  P('archer_u' + f, (p) => {
    p.rect(5 + step, 13, 2, 3, 1); p.rect(9 - step, 13, 2, 3, 1);
    p.ell(8, 10.5, 4.6, 4, 2); p.disc(8, 6, 4.4, 2);
    p.outline(1);
    p.rect(9, 2, 1, 9, 1); p.px(9, 1, 3); p.px(10, 1, 3); p.px(10, 2, 3); p.px(11, 3, 3); // quiver with fletching
    p.line(4, 4, 7, 2, 3); p.rect(5, 11, 6, 1, 1);
    bowV(p, 2, f === 2);
  });
  P('archer_r' + f, (p) => {
    p.rect(5 + step * 2, 13, 2, 3, 1); p.rect(8 - step * 2, 13, 2, 3, 1);
    p.ell(7, 10.5, 4.2, 4, 2); p.disc(7, 6, 4.2, 2); p.px(3, 4, 2); p.px(2, 5, 2);
    p.outline(1);
    p.ell(9, 7, 1.8, 2, 1); p.px(10, 7, 3);
    p.rect(3, 6, 1, 6, 1); p.px(3, 5, 3); p.px(2, 5, 3);             // quiver on the back
    if (f === 2) { p.rect(6, 9, 8, 1, 3); p.px(15, 9, 3); }          // arrow pointing ahead
    bowV(p, 13, f === 2);
  });
}
HH.ENEMY_SPR.archer = (e) => 'archer_' + (e.dir === 'left' ? 'r' : e.dir[0]) + (e.pause > 0 ? 2 : (e.t >> 3) & 1);

// ---------- AI ----------
const near = (a, b) => Math.abs(a - b) < 10;
HH.AI.archer = {
  init(e) { HH.AI.walker.init(e); e.cool = 40; e.flipX = (x) => x.dir === 'left'; },
  update(e) {
    const G = HH.game, p = G.player;
    if (e.pause > 0) {
      e.pause--;
      if (e.pause === 10) {
        const [dx, dy] = HH.DIRS[e.dir];
        G.spawn(new HH.Projectile(e.x + dx * 8, e.y + dy * 8, dx * 3.5, dy * 3.5, Object.assign({ dmg: e.v ? 16 : 8, spr: 'arrow', pal: e.v ? 'silver' : 'brown', block: 1 }, HH.elements ? HH.elements.foeArrow(e) : {})));
        HH.sfx && HH.sfx('arrow');
      }
      return;
    }
    if (e.cool > 0) e.cool--;
    // lined up with the hero on its row or column: turn, draw, loose
    if (e.cool <= 0 && e.x % 16 === 0 && e.y % 16 === 0 && (near(p.x, e.x) || near(p.y, e.y)) && HH.grand() < e.def.rate[e.v]) {
      e.dir = near(p.x, e.x) ? (p.y < e.y ? 'up' : 'down') : (p.x < e.x ? 'left' : 'right');
      e.pause = 30; e.cool = e.v ? 70 : 100;
      return;
    }
    HH.AI.walker.update(e);
  },
};

// ---------- placement (Expanded): some spear and pebble throwers are archers instead ----------
// A fixed rule on the screen and the foe's place in its group, so the same seed always gives
// the same world. The Field Notes use it too, to know which screens hold archers.
HH.archerSwap = function (type, sx, sy, i) {
  if (type !== 'tusk' && type !== 'crab') return type;
  return (sx * 5 + sy * 3 + i) % 6 === 0 ? 'archer' : type;
};

})(globalThis.HH = globalThis.HH || {});

// Wisps in bottles (F1, see PLAN_ROADMAP.md). The wisp foes sometimes drop (1% now) is far stronger:
//  - A free wisp touching the hero cures every status and mends 8 hearts (6 if the hero had a status).
//    The cure comes first, so poison never halves it. At full health with no status it drifts on by.
//  - B with an empty bottle and a free wisp within a tile and a half catches it (s.bottles 'wisp').
//  - Drinking a bottled wisp (B, or A in the pause menu) cures poison and burning only, and mends the
//    same. Frozen or stunned, no item can be used, so it can't be drunk then.
//  - When the hero falls, one bottled wisp comes out by itself: every status cured, the same mending.
// Wisp hollows (67_wisps.js): three quiet pond-side screens per quest, no foes, three wisps drifting
// over the water; caught or used, they come back as a screen's foes do (Gm.OW_RETURN).
(function (HH) {
'use strict';
const Gm = HH.game, G = HH.gfx, HS = HH.herostatus, IT = HH.items;
if (!HS) return;
const WP = HH.wisps = {};
WP.HEAL = 128; WP.HEAL_STS = 96; // 8 hearts, or 6 if the hero had a status
WP.CATCH = 24; // a tile and a half
WP.N = 3; // wisps in a hollow

// ---------- mending ----------
// all: every status (a free wisp, a fall), else poison and burning only (drunk)
WP.mend = function (all) {
  const had = HS.any();
  if (all) HS.clear(); else { HS.cure('poison', true); HS.cure('fire', true); }
  if (Gm.player) Gm.player.stFlash = 0;
  Gm.heal(had ? WP.HEAL_STS : WP.HEAL);
};
WP.needs = () => !!Gm.s && (Gm.s.hp < Gm.s.maxHp || HS.any());

// ---------- the bottle ----------
HS.WHAT.wisp = 'BOTTLED WISP'; HS.DOES.wisp = 'MENDS HEARTS, POISON, FIRE'; HS.PAL.wisp = 'bt_wisp';
G.PAL.bt_wisp = ['', 'g3', 'w', 'y1'];
WP.near = function (p) {
  let best = null, bd = WP.CATCH;
  for (const e of Gm.ents) if (e instanceof HH.Pickup && e.kind === 'wisp' && !e.dead) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= bd) { bd = d; best = e; }
  }
  return best;
};
const use0 = HS.use;
HS.use = function (k) {
  const what = HS.bottles()[k], p = Gm.player;
  if (what === 'empty' && p && WP.near(p)) return 'catch';
  if (what === 'wisp') return HS.has('frost') || HS.has('shock') ? null : WP.needs() ? 'drink' : null;
  return use0.apply(this, arguments);
};
const ub0 = HS.useBottle;
HS.useBottle = function (p, k) {
  const s = Gm.s, what = HS.bottles()[k];
  if (!p) return;
  const act = HS.use(k);
  if (act === 'catch') {
    const w = WP.near(p);
    w.dead = true; WP.gone(w);
    s.bottles[k] = 'wisp';
    HH.sfx && HH.sfx('wisp');
    p.holdUp('bt' + (k + 1), 40);
    if (!s.flags.wpCaught) { s.flags.wpCaught = 1; Gm.say('A WISP IN A BOTTLE! DRINK IT TO MEND, OR KEEP IT: IT FLIES OUT BY ITSELF IF YOU FALL.', { wait: false, hold: 200 }); }
    return;
  }
  if (what === 'wisp') {
    if (act === 'drink') { s.bottles[k] = 'empty'; WP.mend(false); HH.sfx && HH.sfx('wisp'); WP.burst(p); return; }
    HH.sfx && HH.sfx('error');
    Gm.say('YOU FEEL FINE. SAVE THE WISP FOR A HARD MOMENT.', { wait: false, hold: 80 });
    return;
  }
  return ub0.apply(this, arguments);
};

// ---------- a free wisp ----------
const collect0 = Gm.collect;
Gm.collect = function (pk) {
  if (pk.kind !== 'wisp') return collect0.apply(this, arguments);
  if (!WP.needs()) return; // it drifts on by
  pk.dead = true; WP.gone(pk);
  WP.mend(true);
  HH.sfx && HH.sfx('wisp');
};

// ---------- a fall: a bottled wisp comes out ----------
const die0 = Gm.die;
Gm.die = function () {
  const k = HS.find('wisp'), p = Gm.player, s = Gm.s;
  if (k < 0 || !p || !s || Gm.dying || (Gm.Q && Gm.Q.noWisps)) return die0.apply(this, arguments);
  s.bottles[k] = 'empty';
  s.hp = 0;
  WP.mend(true);
  p.inv = Math.max(p.inv || 0, 90); p.kb = null;
  if (p.state !== 'walk' && p.state !== 'hold') p.state = 'walk';
  HH.sfx && HH.sfx('wisp');
  WP.burst(p);
  WP.saved = (WP.saved || 0) + 1;
  if (!s.flags.wpSaved) { s.flags.wpSaved = 1; Gm.say('THE WISP FLEW FROM ITS BOTTLE AND LIFTED YOU UP!', { wait: false, hold: 150 }); }
};

// a wisp rising out of the bottle, then away
class WispOut extends HH.Ent {
  constructor(x, y) { super(x, y); this.y0 = y; this.footY = y + 20; }
  hittable() { return false; }
  update() { this.t++; this.y = this.y0 - this.t * 0.8; this.x += Math.sin(this.t / 5) * 0.8; if (this.t > 40) this.dead = true; }
  draw(ctx, ox, oy) {
    if (this.t > 28 && (this.t & 2)) return;
    G.draw(ctx, 'wisp' + ((this.t >> 2) & 1), this.x + ox, this.y + oy, 'fire');
  }
}
WP.burst = function (p) { Gm.spawn(new WispOut(p.x, p.y - 4)); if (HH.spark) HH.spark(p.x, p.y); };

// ---------- wisp hollows ----------
// kept with the foes' own memory (Gm.owGone, this session only), so a new game or a load clears both
const gone = () => Gm.owGone || (Gm.owGone = {});
WP.of = (room) => {
  if (!room || room.kind !== 'ow' || !Gm.Q || !Gm.Q.hollows) return null;
  for (const [id, at] of Object.entries(Gm.Q.hollows)) if (at[0] === room.sx && at[1] === room.sy) return id;
  return null;
};
// how many of a hollow's wisps are gone now (they return as foes do: 80_game.js OW_RETURN)
WP.goneIn = function (id) {
  const g = gone()['wp:' + id];
  if (!g) return 0;
  const R = Gm.OW_RETURN, dt = Gm.s.frames - g.t, dk = (Gm.kills || 0) - g.k;
  if ((dt >= R.frames && dk >= R.kills) || dt >= R.maxFrames) { delete gone()['wp:' + id]; return 0; }
  return g.n;
};
WP.gone = function (w) {
  if (!w.hollow) return;
  const g = gone()['wp:' + w.hollow] || (gone()['wp:' + w.hollow] = { n: 0 });
  g.n++; g.t = Gm.s.frames; g.k = Gm.kills || 0;
};
const se0 = Gm.spawnEnemies;
Gm.spawnEnemies = function (room) { if (WP.of(room)) return; return se0.apply(this, arguments); };
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.apply(this, arguments);
  const id = WP.of(room);
  if (!id || !Gm.s) return;
  const pond = HH.quests.pondOf(Array.from({ length: 11 }, (_, y) => Array.from({ length: 16 }, (_, x) => room.get(x, y)).join(''))) || { cx: 7.5, cy: 5 };
  const hx = pond.cx * 16, hy = pond.cy * 16, n = WP.N - WP.goneIn(id);
  for (let i = 0; i < n; i++) {
    const a = (i / WP.N) * Math.PI * 2;
    const w = new HH.Pickup(Math.round(hx + Math.cos(a) * 20), Math.round(hy + Math.sin(a) * 14), 'wisp', { timed: false, hollow: id, home: [hx, hy] });
    w.t = i * 11;
    Gm.spawn(w);
  }
  if (!Gm.s.flags.wpHollow && n > 0) { Gm.s.flags.wpHollow = 1; Gm.say('A WISP HOLLOW. LIGHTS DRIFT OVER THE STILL WATER. AN EMPTY BOTTLE CAN CATCH ONE.', { wait: false, hold: 200 }); }
};
// a hollow's wisps keep near their pond
const pu0 = HH.Pickup.prototype.update;
HH.Pickup.prototype.update = function () {
  pu0.call(this);
  if (!this.home) return;
  const dx = this.home[0] - this.x, dy = this.home[1] - this.y;
  if (Math.abs(dx) > 40) this.vx = Math.sign(dx) * 0.5;
  if (Math.abs(dy) > 28) this.vy = Math.sign(dy) * 0.5;
};

// ---------- art and sound ----------
// a bottled wisp: the bottle with a small light and its wings inside (Modern and Ultra: 38_hd_icons.js)
G.defPaint('i_btwisp', (p) => {
  p.rect(6, 1, 4, 3, 1); p.rect(6, 4, 4, 3, 2); p.disc(8, 10.5, 5, 2);
  p.outline(1); p.px(6, 8, 2); p.px(5, 9, 2); p.px(6, 5, 1);
  p.ell(5.5, 9.5, 1.6, 1, 3); p.ell(10.5, 9.5, 1.6, 1, 3); p.disc(8, 11, 1.8, 3); p.px(8, 10, 2);
});
if (HH.blocky && HH.blocky.ART) {
  HH.blocky.ART.i_btwisp = ['...22...', '...22...', '..2..2..', '.222222.', '22111122', '21131112', '22111122', '.222222.'];
  HH.blocky.FIXED.i_btwisp = ['yellow', 'lgray'];
  if (HH.blocky.THIRD) HH.blocky.THIRD.i_btwisp = 'yellow';
}
const icon0 = IT.drawIcon;
IT.drawIcon = function (ctx, id, x, y) {
  const k = HS.slot(id);
  if (k >= 0 && HS.bottles()[k] === 'wisp') { G.draw(ctx, 'i_btwisp', x, y, 'bt_wisp'); return; }
  return icon0.apply(this, arguments);
};
if (HH.audio && HH.audio.sfx) HH.audio.sfx.wisp = 'p12 520 4 d6:1 a6 f#6 d7 a7:3';

})(globalThis.HH = globalThis.HH || {});

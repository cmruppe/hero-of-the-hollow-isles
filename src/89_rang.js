// The element-catching boomerang (E3b, see PLAN_ELEMENTS.md). Thrown through a source it comes back
// carrying that element, for the rest of the throw, and gives it to the first thing it strikes:
//  - a foe takes the element as from an arrow (weakness, status, Lore), and the boomerang's stun
//  - fire burns a bush or thicket it strikes and sets a gas cloud ablaze; frost puts out burning
//    ground. Then the boomerang is plain again.
// Sources: a brazier, lava and anything burning (a candle's flame, burning ground) give fire; a gas
// cloud gives poison; and the world's own sources, one on some screens of a biome, sit on a tile
// that already blocks the way (so no path changes): grave lanterns (graveyard, fire), frost crystals
// (summit rocks and lake water), spark coils (highland rocks) and bog vents (swamp water). Which
// screens and which tile come from a fixed rule on the screen, the same every time (Quest 1
// included). Touching a source does nothing to the hero.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx, W = HH.world, PD = HH.pods;
if (!EL || !IT || !IT.Boomerang) return;
const SR = HH.sources = {};
const HS = () => HH.herostatus;

// ---------- the world's sources ----------
SR.BIOME = { graveyard: 'fire', summit: 'frost', lake: 'frost', highland: 'shock', swamp: 'poison' };
SR.KIND = { fire: 'lantern', frost: 'crystal', shock: 'coil', poison: 'bog' };
SR.NAME = { lantern: 'GRAVE LANTERN', crystal: 'FROST CRYSTAL', coil: 'SPARK COIL', bog: 'BOG VENT' };
SR.HOST = { fire: 'G', frost: 'RW', shock: 'R', poison: 'W' }; // the tiles each may sit on
SR.EVERY = { graveyard: 2, summit: 2, swamp: 2, highland: 3, lake: 4 }; // one screen in this many of a biome has one
const hash = (...xs) => { let h = 2166136261; for (const ch of xs.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const lava = (room) => !!(HS() && HS().lava(room));
// the source on an overworld screen, or null: { el, kind, tx, ty }
SR.siteFor = function (room, Q) {
  Q = Q || Gm.Q;
  if (!room || room.kind !== 'ow' || !Q) return null;
  const sc = room.screen, info = sc && sc.info;
  if (!info || info.town) return null;
  if (Q.wardenAt && Q.wardenAt(room.sx, room.sy)) return null;
  const biome = sc.biome || info.biome, el = SR.BIOME[biome];
  if (!el) return null;
  const h = hash(Q.id || '', Q.seed || Q.code || '', room.sx, room.sy);
  if (h % SR.EVERY[biome]) return null;
  const host = SR.HOST[el], open = (x, y) => { const ch = room.get(x, y); return ch !== null && !W.tt(ch).solid; };
  const spots = [];
  for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) {
    const ch = room.get(tx, ty);
    if (!ch || !host.includes(ch) || (ch === 'W' && lava(room))) continue;
    if (open(tx - 1, ty) || open(tx + 1, ty) || open(tx, ty - 1) || open(tx, ty + 1)) spots.push([tx, ty]);
  }
  if (!spots.length) return null;
  const [tx, ty] = spots[(h >>> 8) % spots.length];
  return { el, kind: SR.KIND[el], tx, ty };
};
class Source extends HH.Ent {
  constructor(site) {
    super(site.tx * 16, site.ty * 16);
    Object.assign(this, site);
    this.itemKind = 'source'; this.drawBelow = true;
  }
  update() {
    this.t++;
    // a puff of gas off the bog, sparks off the coil
    if (this.kind === 'bog' && this.t % 50 === 0) Gm.spawn(new HH.Effect(this.x + 4 + ((this.t >> 3) % 5) - 2, this.y, 'stbub', 'el_poison', 24, { vy: -0.35 }));
    if (this.kind === 'coil' && this.t % 70 === 20) Gm.spawn(new HH.Effect(this.x + 4, this.y - 2, 'stzap' + ((this.t >> 4) & 1), 'el_shock', 8));
  }
  draw(ctx, ox, oy) {
    const k = this.kind, t = this.t;
    if (k === 'lantern') G.draw(ctx, 'src_lantern' + ((t >> 3) & 1), this.x + ox, this.y + oy, 'src_lamp');
    else if (k === 'crystal') G.draw(ctx, 'src_crystal', this.x + ox, this.y + oy, (t % 90) < 6 ? 'flash1' : 'el_frost');
    else if (k === 'coil') G.draw(ctx, 'src_coil' + ((t >> 2) & 1), this.x + ox, this.y + oy, 'src_coil');
    else G.draw(ctx, 'src_bog' + ((t >> 4) & 1), this.x + ox, this.y + oy, 'el_poison');
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB[this.el];
    api.D('glow', this.x + 8 + ox, this.y + 6 + oy, { add: 1, sx: 0.8, sy: 0.8, r: c[0], g: c[1], b: c[2], a: 0.45 + 0.12 * Math.sin(this.t * 0.12) });
    base();
  }
}
SR.Source = Source;
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.apply(this, arguments);
  const site = SR.siteFor(room);
  room.source = site;
  if (site) Gm.spawn(new Source(site));
};

// ---------- what a tile or a thing gives ----------
// the element of the tile at (tx, ty), or null
SR.tileEl = function (room, tx, ty) {
  if (!room) return null;
  const s = room.source;
  if (s && s.tx === tx && s.ty === ty) return s.el;
  const ch = room.get(tx, ty);
  if (ch === 'F') return 'fire';
  if (ch && W.tt(ch).water && lava(room)) return 'fire';
  return null;
};

// ---------- the boomerang ----------
const B = IT.Boomerang.prototype;
SR.CATCH_R = 12;
SR.charge = function (b, el) {
  if (b.el === el) return;
  b.el = el; b.owner = 'player';
  HH.sfx && HH.sfx(EL.SFX[el]);
  HH.spark && HH.spark(b.x, b.y);
  if (!Gm.s.flags.rangTold) {
    Gm.s.flags.rangTold = 1;
    Gm.say('YOUR BOOMERANG CARRIES THE ' + EL.NAME[el] + '. IT GIVES IT TO THE FIRST THING IT STRIKES.', { wait: false, hold: 180 });
  }
};
const near = (e, cx, cy, r) => Math.hypot((e.cx0 !== undefined ? e.cx0 : e.x + 8) - cx, (e.cy0 !== undefined ? e.cy0 : e.y + 8) - cy) < r;
// fire, frost and poison on the floor: catch from them, or set them off
SR.touch = function (b, cx, cy) {
  for (const e of Gm.ents.slice()) {
    if (e.dead || e === b) continue;
    if (PD && e instanceof PD.Gas && near(e, cx, cy, PD.GAS_R)) {
      if (b.el === 'fire') { b.el = null; e.ignite(); return; }
      SR.charge(b, 'poison');
    } else if (PD && e instanceof PD.Ground && near(e, cx, cy, PD.GROUND_R)) {
      if (b.el === 'frost') { b.el = null; e.dead = true; HH.puff(e.cx0 - 8, e.cy0 - 8); HH.sfx && HH.sfx('freeze'); return; }
      SR.charge(b, 'fire');
    } else if (e.itemKind === 'flame' && near(e, cx, cy, SR.CATCH_R)) SR.charge(b, 'fire');
  }
};
const bupd0 = B.update;
B.update = function () {
  bupd0.apply(this, arguments);
  if (this.dead) return;
  const room = Gm.room, cx = this.x + 8, cy = this.y + 8, tx = Math.floor(cx / 16), ty = Math.floor(cy / 16);
  // a burning boomerang sets the bush it strikes alight, and is plain again
  if (this.el === 'fire') {
    const ch = room.get(tx, ty);
    if (ch && W.tt(ch).burn && Gm.burnAt) { Gm.burnAt(tx, ty); this.el = null; }
  }
  const el = SR.tileEl(room, tx, ty);
  if (el) SR.charge(this, el);
  SR.touch(this, cx, cy);
  if (this.el && (this.t % 3) === 0) {
    const piece = { fire: 'stflame0', frost: 'stice', shock: 'stzap' + ((this.t >> 2) & 1), poison: 'stbub' }[this.el];
    Gm.spawn(new HH.Effect(this.x + 4, this.y + 4, piece, EL.PAL[this.el], 10, { drawAbove: true }));
  }
};
const bdraw0 = B.draw;
B.draw = function (ctx, ox, oy) {
  if (!this.el) return bdraw0.apply(this, arguments);
  G.draw(ctx, 'boom' + ((this.t >> 2) & 3), this.x + ox, this.y + oy, (this.t >> 1) & 1 ? EL.PAL[this.el] : (this.tier > 1 ? 'blue' : 'brown'));
};
B.hdDraw = function (ox, oy, api, base) {
  if (this.el) { const c = EL.RGB[this.el]; api.D('glow', this.x + 8 + ox, this.y + 8 + oy, { add: 1, sx: 0.6, sy: 0.6, r: c[0], g: c[1], b: c[2], a: 0.8 }); }
  base();
};
// it gives the element to the first foe it strikes (89_elements.js does the rest), then is plain
const En = HH.Enemy.prototype, hit0 = En.hit;
En.hit = function (dmg, dx, dy, src, srcEnt) {
  const r = hit0.apply(this, arguments);
  if (srcEnt instanceof IT.Boomerang && srcEnt.el && r !== 'ignore') srcEnt.el = null;
  return r;
};

// ---------- art ----------
Object.assign(G.PAL, { src_lamp: ['', 'k', 'g2', 'y1'], src_coil: ['', 's5', 'o2', 'y1'] });
const P = (n, f) => G.defPaint(n, f, 16, 16);
// a lantern on a gravestone: an iron cage with a flame in it
for (const f of [0, 1]) P('src_lantern' + f, (p) => {
  p.rect(7, 0, 2, 2, 2); p.rect(5, 2, 6, 1, 2); p.rect(5, 3, 6, 6, 1); p.rect(6, 3, 4, 6, 3);
  p.px(f ? 7 : 8, 4, 1); p.rect(5, 9, 6, 1, 2); p.rect(6, 10, 4, 1, 2); p.outline(1);
});
// a cluster of ice shards
P('src_crystal', (p) => {
  p.line(8, 1, 8, 12, 2); p.line(7, 2, 7, 12, 2); p.line(9, 3, 9, 12, 3);
  p.line(4, 5, 5, 12, 2); p.line(5, 6, 6, 12, 3); p.line(12, 4, 11, 12, 2); p.line(11, 5, 10, 12, 3);
  p.rect(3, 12, 10, 2, 2); p.outline(1);
});
// a copper coil on a post, crackling
for (const f of [0, 1]) P('src_coil' + f, (p) => {
  p.rect(7, 3, 2, 11, 1); for (let y = 4; y <= 11; y += 2) p.rect(5, y, 6, 1, 2);
  p.rect(6, 1, 4, 2, 3); p.rect(5, 13, 6, 2, 1);
  if (f) { p.px(4, 2, 3); p.px(12, 3, 3); p.px(3, 6, 3); } else { p.px(11, 1, 3); p.px(4, 4, 3); p.px(12, 7, 3); }
  p.outline(1);
});
// bubbling mud with a wisp of gas over it
for (const f of [0, 1]) P('src_bog' + f, (p) => {
  p.ell(8, 11, 6, 3, 1); p.ell(8, 11, 5, 2, 2);
  p.disc(f ? 6 : 10, 10, 1.6, 3); p.disc(f ? 10 : 5, 12, 1.1, 3);
  p.ell(8, f ? 5 : 4, 3, 2, 2); p.ell(f ? 6 : 10, f ? 2 : 1, 2, 1.4, 2);
});
const ART = HH.blocky && HH.blocky.ART;
if (ART) {
  ART.src_lantern0 = ART.src_lantern1 = ['...11...', '..1111..', '..1111..', '..1111..', '..1111..', '..1111..', '...11...', '........'];
  ART.src_crystal = ['...1....', '...1.1..', '.1.111..', '.11111..', '.111111.', '.111111.', '11111111', '........'];
  ART.src_coil0 = ['..1..1..', '...11...', '..1111..', '...11...', '..1111..', '...11...', '..1111..', '..1111..'];
  ART.src_coil1 = ['.1....1.', '...11...', '..1111..', '...11...', '..1111..', '...11...', '..1111..', '..1111..'];
  ART.src_bog0 = ['....11..', '...1111.', '........', '..111...', '........', '.111111.', '11111111', '.111111.'];
  ART.src_bog1 = ['..11....', '.1111...', '........', '...111..', '........', '.111111.', '11111111', '.111111.'];
}

})(globalThis.HH = globalThis.HH || {});

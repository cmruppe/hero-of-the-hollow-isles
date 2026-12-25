// Blade oils (E3b, see PLAN_ELEMENTS.md): the Cragwell smith sells a flask of each element, 40
// shells, beside the tempering, to a hero with a sword. It coats the blade (s.oil = { el, n }) for
// the next 20 strikes that land: each foe the sword, the spin or the sword beam hits takes the
// element as from an arrow (weakness, status, Lore). One oil at a time: a new one replaces the old,
// the same one tops it up. The A slot shows the oil's mark and the strikes left.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx;
if (!EL || !IT) return;
const OL = HH.oils = {};
OL.HITS = 20;
OL.PRICE = 40;

OL.on = () => { const o = Gm.s && Gm.s.oil; return o && EL.LIST.includes(o.el) && o.n > 0 ? o : null; };
OL.coat = function (el) { Gm.s.oil = { el, n: OL.HITS }; };
// a strike landed: one fewer left
OL.use = function () {
  const o = OL.on();
  if (!o) return;
  if (--o.n > 0) return;
  Gm.s.oil = null;
  Gm.say('THE ' + EL.NAME[o.el] + ' OIL HAS WORN OFF YOUR BLADE.', { wait: false, hold: 90 });
};

// ---------- goods ----------
OL.GOOD = {};
for (const el of EL.LIST) {
  const id = el + '_oil';
  OL.GOOD[el] = id;
  IT.GOODS[id] = { name: EL.NAME[el] + ' OIL', icon: ['i_oil', EL.PAL[el]] };
}
OL.goodEl = (id) => EL.LIST.find(el => OL.GOOD[el] === id) || null;
const give0 = IT.give;
IT.give = function (id) {
  const el = OL.goodEl(id);
  if (!el) return give0.apply(this, arguments);
  OL.coat(el);
  HH.sfx && HH.sfx(EL.SFX[el]);
  return IT.GOODS[id].name;
};
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  const el = pk && OL.goodEl(pk.item), o = OL.on();
  if (el && o && o.el === el && o.n >= OL.HITS) {
    if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('YOUR BLADE IS ALREADY COATED IN ' + EL.NAME[el] + ' OIL.', { wait: false, hold: 70 }); }
    pk.noFunds = 30; return;
  }
  const r = buy0.apply(this, arguments);
  if (el && pk.dead) Gm.after(48, () => Gm.say('YOUR BLADE IS COATED IN ' + EL.NAME[el] + ' OIL FOR ' + OL.HITS + ' STRIKES.', { wait: false, hold: 150 }));
  return r;
};
// the smithy lays them out below the tempering, once the hero has a sword
OL.XS = [56, 88, 152, 184];
OL.BY = 136;
const smithy = () => Gm.area === 'cave' && Gm.cave && Gm.cave.def && Gm.cave.def.town && Gm.cave.def.kind === 'smithy';
const open0 = Gm.openCave;
Gm.openCave = function (def, ret) {
  open0.apply(this, arguments);
  if (!smithy() || !Gm.s.items.sword) return;
  EL.LIST.forEach((el, i) => Gm.spawn(new HH.Pickup(OL.XS[i] - 8, OL.BY - 16, 'shell', { item: OL.GOOD[el], timed: false, fixed: true, price: true, shop: { price: OL.PRICE } })));
};

// ---------- strikes ----------
const En = HH.Enemy.prototype, hit0 = En.hit;
En.hit = function (dmg, dx, dy, src, srcEnt) {
  const o = OL.on();
  if (o && src === 'sword' && srcEnt && srcEnt === Gm.player) {
    // the blade carries the element: the hero stands in for an elemental shot
    const se = Object.create(srcEnt);
    se.owner = 'player'; se.el = o.el; se.oiled = true;
    const r = hit0.call(this, dmg, dx, dy, src, se);
    if (r !== 'ignore') OL.use();
    return r;
  }
  const r = hit0.apply(this, arguments);
  if (srcEnt && srcEnt.isBeam && srcEnt.oiled && r !== 'ignore') OL.use();
  return r;
};
// the sword beam flies in the oil's colour and carries it
const spawn0 = Gm.spawn;
Gm.spawn = function (e) {
  const o = e && e.isBeam && !e.el ? OL.on() : null;
  if (o) { e.el = o.el; e.oiled = true; e.pal = EL.PAL[o.el]; e.hdDraw = EL.arrowGlow; }
  return spawn0.apply(this, arguments);
};

// ---------- how an oiled blade looks ----------
// pieces of the element off the blade as it swings, a ring of them in the spin, a drip now and then
const PIECE = { fire: () => 'stflame0', frost: () => 'stice', shock: (t) => 'stzap' + ((t >> 2) & 1), poison: () => 'stbub' };
const fx = (x, y, el, t, opts) => Gm.spawn(new HH.Effect(Math.round(x), Math.round(y), PIECE[el](t), EL.PAL[el], 10, Object.assign({ drawAbove: true }, opts || {})));
OL.tip = function (p) {
  const [dx, dy] = HH.DIRS[p.dir], r = 18;
  return [p.x + 8 + dx * r, p.y + 8 + dy * r];
};
const pupd0 = HH.Player.prototype.update;
HH.Player.prototype.update = function () {
  pupd0.apply(this, arguments);
  const o = OL.on();
  if (!o || this !== Gm.player || Gm.sg) return;
  const t = this.timer || 0;
  if (this.state === 'attack' && t >= 2 && t <= 9 && (t & 1)) { const [x, y] = OL.tip(this); fx(x - 4, y - 4, o.el, t); }
  else if (this.state === 'spin' && (t & 1)) {
    const a = t * 0.8;
    fx(this.x + 8 + Math.cos(a) * 22 - 4, this.y + 8 + Math.sin(a) * 22 - 4, o.el, t);
  } else if (this.state === 'walk' && (HH.frame || 0) % 48 === 0) fx(this.x + 10, this.y + 6, o.el, HH.frame || 0, { vy: 0.4 });
};

// ---------- the HUD ----------
OL.drawCount = function (ctx, x, y) {
  const o = OL.on(); if (!o) return 0;
  const n = String(o.n);
  G.draw(ctx, 'elg_' + o.el, x - 1, y - 1, EL.PAL[o.el]);
  G.text(ctx, n, x + 8, y, 'w');
  return 8 + G.textW(n);
};
// under the A slot of the full HUD (every mode's HUD draws the B slot's count, so it goes along)
const ammo0 = Gm.drawAmmo;
Gm.drawAmmo = function (ctx) {
  ammo0.apply(this, arguments);
  const o = OL.on(); if (!o) return;
  const w = 8 + G.textW(String(o.n));
  OL.drawCount(ctx, Math.round(160 + 11 - w / 2), 47);
};
const compact0 = Gm.drawCompactHud;
Gm.drawCompactHud = function (ctx) {
  compact0.apply(this, arguments);
  const s = Gm.s, below = s.bSel === 'bow' || (s.bSel === 'bombs' && HH.pods && HH.pods.equipped && HH.pods.equipped()); // under the arrows or pods
  if (OL.on()) OL.drawCount(ctx, 220, Gm.COMPACT_Y[below ? 1 : 0]);
};
const extra0 = Gm.hudExtra;
Gm.hudExtra = function () {
  const o = Gm.s && Gm.s.oil;
  return (extra0 ? extra0.call(this) : '') + (o ? '/oil:' + o.el + o.n : '');
};

// ---------- art: a squat flask, the oil inside in the element's colour ----------
G.defPaint('i_oil', (p) => {
  p.rect(6, 1, 4, 2, 1); p.rect(7, 3, 2, 3, 2); p.ell(8, 10.5, 5.5, 4.5, 2); p.ell(8, 11.2, 4.4, 3.2, 3);
  p.outline(1); p.px(5, 9, 2); p.px(6, 8, 2);
});
// Modern and Ultra: a painted flask, glass over oil the element's colour, a wooden stopper
const IC = HH.hdicons;
if (IC && IC.PAINT) {
  const css = (c, a) => `rgba(${c.map(Math.round).join(',')},${a === undefined ? 1 : a})`;
  const ELP = Object.fromEntries(EL.LIST.map(el => [EL.PAL[el], el]));
  IC.PAINT.i_oil = function (g2, c) {
    const el = ELP[c.pal], k = el ? EL.RGB[el].map(v => v * 255) : c.m, hi = k.map(v => v + (255 - v) * 0.6), lo = k.map(v => v * 0.7);
    const fl = () => { g2.beginPath(); g2.moveTo(6.9, 3); g2.lineTo(9.1, 3); g2.lineTo(9.1, 6); g2.bezierCurveTo(13.8, 6.6, 14.2, 14.6, 8, 14.8); g2.bezierCurveTo(1.8, 14.6, 2.2, 6.6, 6.9, 6); g2.closePath(); };
    g2.save(); fl(); g2.clip();
    g2.fillStyle = 'rgba(225,238,245,0.3)'; g2.fillRect(0, 0, 16, 16);
    const lg = g2.createLinearGradient(0, 8.6, 0, 15); lg.addColorStop(0, css(hi)); lg.addColorStop(0.55, css(k)); lg.addColorStop(1, css(lo));
    g2.fillStyle = lg; g2.fillRect(0, 7.6, 16, 8);
    g2.restore();
    g2.lineWidth = 0.6; g2.strokeStyle = 'rgba(40,50,60,0.9)'; fl(); g2.stroke();
    g2.fillStyle = 'rgba(255,255,255,0.7)'; g2.beginPath(); g2.ellipse(5.6, 10, 0.8, 1.8, 0.3, 0, Math.PI * 2); g2.fill();
    g2.fillStyle = 'rgb(150,100,60)'; g2.fillRect(6.4, 1, 3.2, 2.4); g2.strokeStyle = 'rgb(70,45,25)'; g2.lineWidth = 0.4; g2.strokeRect(6.4, 1, 3.2, 2.4);
  };
}
if (HH.blocky && HH.blocky.ART) HH.blocky.ART.i_oil = ['...11...', '...11...', '...11...', '.111111.', '11111111', '11111111', '.111111.', '..1111..'];

})(globalThis.HH = globalThis.HH || {});

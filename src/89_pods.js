// Filled blast pods (E3a, see PLAN_ELEMENTS.md): fire, frost, shock and poison pods beside the plain
// ones, four of each (s.pods), and the one in the satchel (s.podEl). Sold, four for 60, by the town
// that sells the matching arrows, once the hero has the satchel. Chosen like arrows: A on the pods in
// the pause menu, or hold B and left/right (94_elements_ui.js).
//  - Every pod blasts as a plain one (walls, bushes' neighbours, 4 damage), and its blast carries the
//    element to each foe it hits (weakness, status, Lore).
//  - Fire leaves burning ground for 3 s: foes that walk in catch fire, so does the hero, and bushes in
//    the blast burn. Frost freezes the foes it hits and puts out burning ground. Shock stuns them.
//    Poison leaves a gas cloud for 4 s that poisons anything walking into it, the hero included.
//  - Combos: fire (a fire blast, burning ground, a fire arrow or a candle's flame) sets a gas cloud
//    ablaze in a second, bigger fire blast; shock shatters a frozen foe for double damage; fire
//    melts a frozen foe (the newest status wins, 89_elements.js).
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx;
if (!EL || !IT || !IT.Bomb) return;
const PD = HH.pods = {};
const HS = () => HH.herostatus;

PD.MAX = 4;
PD.PRICE = 60;
PD.GROUND_T = 180; // burning ground, 3 s
PD.GAS_T = 240; // a gas cloud, 4 s
PD.GROUND_R = 22; PD.GAS_R = 24;

// ---------- the satchel's pods ----------
const pods = () => Gm.s.pods || (Gm.s.pods = {});
PD.count = (el) => el ? (pods()[el] || 0) : (Gm.s.bombs || 0);
PD.add = function (el, n) { const a = pods(); a[el] = Math.min(PD.MAX, (a[el] || 0) + n); };
PD.hasAny = () => EL.LIST.some(el => PD.count(el) > 0);
PD.equipped = () => { const el = Gm.s.podEl; return el && EL.LIST.includes(el) ? el : null; };
PD.equip = function (el) { Gm.s.podEl = el || null; };
PD.NAME = (el) => el ? EL.NAME[el] + ' PODS' : 'BLAST PODS';

PD.GOOD = {};
for (const el of EL.LIST) {
  const id = el + '_pods';
  PD.GOOD[el] = id;
  IT.GOODS[id] = { name: PD.MAX + ' ' + EL.NAME[el] + ' PODS', icon: ['bomb', EL.PAL[el]] };
}
PD.goodEl = (id) => EL.LIST.find(el => PD.GOOD[el] === id) || null;
const give0 = IT.give;
IT.give = function (id) {
  const el = PD.goodEl(id);
  if (!el) return give0.apply(this, arguments);
  PD.add(el, PD.MAX);
  HH.sfx && HH.sfx('item');
  return IT.GOODS[id].name;
};
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  const el = pk && PD.goodEl(pk.item);
  if (el && PD.count(el) >= PD.MAX) {
    if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('YOUR SATCHEL HOLDS NO MORE ' + EL.NAME[el] + ' PODS.', { wait: false, hold: 70 }); }
    pk.noFunds = 30; return;
  }
  const r = buy0.apply(this, arguments);
  if (el && pk.dead && !Gm.s.flags.podTold) {
    Gm.s.flags.podTold = 1;
    Gm.after(64, () => Gm.say('HOLD ' + (HH.input.usingKeys() ? HH.input.keysFor('B') : 'B') + ' ON THE PODS, THEN LEFT AND RIGHT CHOOSE WHICH.', { wait: false, hold: 200 }));
  }
  return r;
};
// the towns that sell an element's arrows sell its pods too, to a hero with the satchel
if (HH.towns && HH.towns.stock) {
  const stock0 = HH.towns.stock;
  HH.towns.stock = function (town) {
    const st = stock0.call(this, town);
    if (!Gm.s.items.bombs) return st;
    return st.concat((EL.townEls()[town] || []).map(el => [PD.GOOD[el], PD.PRICE]));
  };
}

// ---------- placing one ----------
const alive = (kind) => Gm.ents.filter(e => e.itemKind === kind && !e.dead).length;
PD.place = function (p, el) {
  if (alive('bomb') >= 2) return;
  if (!(PD.count(el) > 0)) { HH.sfx && HH.sfx('error'); return; }
  pods()[el]--;
  const [dx, dy] = HH.DIRS[p.dir];
  Gm.spawn(new Pod(p.x + dx * 14, p.y + dy * 14, el));
  HH.sfx && HH.sfx('place');
  p.state = 'busy'; p.timer = 6; p.useT = 6;
  if (PD.count(el) === 0) {
    PD.equip(null);
    Gm.say('OUT OF ' + EL.NAME[el] + ' PODS. BACK TO PLAIN ONES.', { wait: false, hold: 90 });
  }
};
const shoot0 = EL.shoot;
EL.shoot = function (p) {
  const s = Gm.s, el = PD.equipped();
  if (s.bSel === 'bombs' && el && !Gm.sg && IT.owned('bombs')) return PD.place(p, el);
  return shoot0.apply(this, arguments);
};

class Pod extends IT.Bomb {
  constructor(x, y, el) { super(x, y); this.el = el; }
  update() {
    this.t++;
    if (this.t === this.fuse) { this.dead = true; Gm.spawn(new ElBlast(this.x, this.y, this.el)); }
  }
  draw(ctx, ox, oy) {
    const flash = this.t > 30 && (this.t & 2);
    G.draw(ctx, 'bomb_lit', this.x + ox, this.y + oy, flash ? 'flash1' : EL.PAL[this.el]);
  }
}
PD.Pod = Pod;

// a blast that carries an element: everything a plain one does, and the element on each foe it hits
class ElBlast extends HH.Ent {
  constructor(x, y, el, opts) {
    super(x, y);
    opts = opts || {};
    this.itemKind = 'blast'; this.drawAbove = true; this.owner = 'player'; this.el = el; this.big = !!opts.big;
    HH.sfx && HH.sfx('bomb'); HH.sfx && HH.sfx(EL.SFX[el]);
    HH.input.vibrate(40);
    const cx = x + 8, cy = y + 8, reach = this.big ? 36 : 26, dmg = this.big ? 6 : 4;
    const near = (e) => { if (!e.def.warden) return Math.hypot(e.cx() - cx, e.cy() - cy) < reach; const b = e.box(); return Math.hypot(cx - HH.clamp(cx, b.x, b.x + b.w), cy - HH.clamp(cy, b.y, b.y + b.h)) < reach - 12; };
    for (const e of Gm.ents.slice()) if (e.isEnemy && !e.dead && e.hittable() && near(e)) e.hit(dmg, Math.sign(e.cx() - cx), Math.sign(e.cy() - cy), 'bomb', this);
    if (!opts.noWalls && Gm.bombAt) Gm.bombAt(cx, cy);
    Gm.shake = this.big ? 16 : 12;
    PD.after(el, cx, cy, this.big);
  }
  update() { this.t++; if (this.t >= 20) this.dead = true; }
  draw(ctx, ox, oy) {
    const f = (this.t >> 2) & 1, pal = (this.t >> 1) & 1 ? EL.PAL[this.el] : 'flash1', d = this.big ? 14 : 10;
    for (const [dx, dy] of [[0, 0], [-d, -8], [d, -8], [-d, 8], [d, 8]]) if (this.t > 2 || !dx) G.draw(ctx, 'blast' + f, this.x + dx + ox, this.y + dy + oy, pal);
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB[this.el], k = 1 - this.t / 20;
    api.D('glow', this.x + 8 + ox, this.y + 8 + oy, { add: 1, sx: this.big ? 2.2 : 1.6, sy: this.big ? 2.2 : 1.6, r: c[0], g: c[1], b: c[2], a: 0.8 * k });
    base();
  }
}
PD.ElBlast = ElBlast;

// what each element leaves behind
PD.after = function (el, cx, cy, big) {
  if (el === 'fire') {
    for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) if (Math.hypot(tx * 16 + 8 - cx, ty * 16 + 8 - cy) < 26 && Gm.burnAt) Gm.burnAt(tx, ty);
    if (!big) Gm.spawn(new Ground(cx, cy));
    PD.igniteNear(cx, cy, big ? 40 : 30);
  } else if (el === 'frost') {
    for (const g of Gm.ents) if (g instanceof Ground && !g.dead && Math.hypot(g.cx0 - cx, g.cy0 - cy) < 40) { g.dead = true; HH.puff(g.cx0 - 8, g.cy0 - 8); }
  } else if (el === 'poison') Gm.spawn(new Gas(cx, cy));
};
// fire near a gas cloud sets it ablaze
PD.igniteNear = function (x, y, r) {
  for (const g of Gm.ents.slice()) if (g instanceof Gas && !g.dead && g.t > 2 && Math.hypot(g.cx0 - x, g.cy0 - y) < r + PD.GAS_R) g.ignite();
};

// standing on it or in it: the hero (not mid-hop), and each foe that can be hit
const heroIn = (cx, cy, r) => {
  const p = Gm.player;
  if (!p || Gm.dying || (p.airborne && p.airborne())) return false;
  const b = p.hitbox();
  return Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy) < r;
};
const foesIn = (cx, cy, r) => Gm.ents.filter(e => e.isEnemy && !e.dead && e.hittable() && Math.hypot(e.cx() - cx, e.cy() - cy) < r + 6);

// burning ground: flames on the floor for 3 s
class Ground extends HH.Ent {
  constructor(cx, cy) { super(cx - 8, cy - 8); this.cx0 = cx; this.cy0 = cy; this.drawBelow = true; this.itemKind = 'fireground'; this.owner = 'player'; this.el = 'fire'; this.done = new Set(); }
  update() {
    this.t++;
    if (this.t > PD.GROUND_T) { this.dead = true; return; }
    for (const e of foesIn(this.cx0, this.cy0, PD.GROUND_R)) {
      if (this.done.has(e) || (e.elSt && e.elSt.el === 'fire')) continue;
      this.done.add(e); e.hit(1, 0, 0, 'fire', this);
    }
    const hs = HS();
    if (hs && heroIn(this.cx0, this.cy0, PD.GROUND_R - 4) && !hs.has('fire') && Gm.s.hp > 0) hs.inflict('fire');
    if ((this.t & 15) === 0) PD.igniteNear(this.cx0, this.cy0, PD.GROUND_R);
  }
  draw(ctx, ox, oy) {
    if (this.t > PD.GROUND_T - 40 && (this.t & 4)) return;
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9, r = k ? 13 : 0, x = this.cx0 + Math.cos(a) * r - 4, y = this.cy0 + Math.sin(a) * r * 0.7 - 6;
      G.draw(ctx, 'stflame' + (((this.t >> 3) + k) & 1), Math.round(x + ox), Math.round(y + oy - ((this.t + k * 3) % 8 < 4 ? 1 : 0)), 'el_fire');
    }
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB.fire;
    api.D('glow', this.cx0 + ox, this.cy0 + oy, { add: 1, sx: 1.4, sy: 1, r: c[0], g: c[1], b: c[2], a: 0.45 + 0.1 * Math.sin(this.t * 0.4) });
    base();
  }
}
PD.Ground = Ground;

// a gas cloud: poisons what walks in, for 4 s; fire sets it ablaze
class Gas extends HH.Ent {
  constructor(cx, cy) { super(cx - 8, cy - 8); this.cx0 = cx; this.cy0 = cy; this.drawAbove = true; this.itemKind = 'gas'; }
  update() {
    this.t++;
    if (this.t > PD.GAS_T) { this.dead = true; return; }
    for (const e of foesIn(this.cx0, this.cy0, PD.GAS_R)) {
      if (e.elSt && e.elSt.el === 'poison') continue;
      const a = EL.affOf(e.type, 'poison', e);
      EL.learn(e.type, 'poison');
      if (a !== 'I') EL.inflict(e, 'poison', a);
    }
    const hs = HS();
    if (hs && heroIn(this.cx0, this.cy0, PD.GAS_R - 4) && !hs.has('poison') && Gm.s.hp > 0) hs.inflict('poison');
    // a fire arrow or a candle's flame through it
    for (const e of Gm.ents) {
      if (e.dead || !((e.itemKind === 'arrow' && e.el === 'fire') || e.itemKind === 'flame')) continue;
      if (Math.hypot(e.x + 8 - this.cx0, e.y + 8 - this.cy0) < PD.GAS_R) { if (e.itemKind === 'arrow') e.dead = true; this.ignite(); return; }
    }
  }
  ignite() {
    if (this.dead) return;
    this.dead = true;
    Gm.spawn(new ElBlast(this.cx0 - 8, this.cy0 - 8, 'fire', { big: true, noWalls: true }));
  }
  draw(ctx, ox, oy) {
    if (this.t > PD.GAS_T - 40 && (this.t & 4)) return;
    const blocky = HH.blocky && HH.blocky.on;
    if (!blocky) ctx.globalAlpha = 0.6;
    for (let k = 0; k < 10; k++) {
      const a = k * 0.69 + this.t * 0.02, r = k < 2 ? k * 4 : 9 + Math.sin(this.t * 0.07 + k) * 3 + (k & 1) * 4;
      G.draw(ctx, 'gaspuff', Math.round(this.cx0 + Math.cos(a) * r - 5 + ox), Math.round(this.cy0 + Math.sin(a) * r * 0.75 - 5 + oy), 'el_poison');
    }
    ctx.globalAlpha = 1;
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB.poison;
    api.D('glow', this.cx0 + ox, this.cy0 + oy, { add: 1, sx: 1.5, sy: 1.2, r: c[0], g: c[1], b: c[2], a: 0.35 });
    base();
  }
}
PD.Gas = Gas;
G.defPaint('gaspuff', (p) => { p.disc(5, 5, 4.6, 2); p.disc(4, 4, 2.2, 3); }, 10, 10);

// ---------- combo: shock shatters a frozen foe for double damage ----------
const En = HH.Enemy.prototype;
const hit0 = En.hit;
En.hit = function (dmg, dx, dy, src, srcEnt) {
  const el = srcEnt && srcEnt.owner === 'player' && srcEnt.el, st = this.elSt;
  if (el !== 'shock' || !st || st.el !== 'frost' || EL.tough(this)) return hit0.apply(this, arguments);
  const r = hit0.call(this, dmg * 2, dx, dy, src, srcEnt);
  if (r === 'hit') {
    if (this.elSt && this.elSt.el === 'shock') this.elSt = null; // shattered, not stunned
    else if (this.elSt === st) this.elSt = null;
    HH.spark && HH.spark(this.x, this.y); HH.sfx && HH.sfx('freeze');
  }
  return r;
};

// ---------- the HUD: the pod in the satchel ----------
// the B slot shows the pod's colour; under it (full HUD) or beside the bombs (compact) its count
const icon0 = IT.drawIcon;
IT.drawIcon = function (ctx, id, x, y) {
  const el = id === 'bombs' && Gm.s ? PD.equipped() : null;
  if (el) { G.draw(ctx, 'bomb', x, y, EL.PAL[el]); return; }
  return icon0.apply(this, arguments);
};
PD.drawCount = function (ctx, x, y) {
  const el = PD.equipped(), k = PD.count(el), n = String(k);
  G.draw(ctx, 'elg_' + el, x - 1, y - 1, EL.PAL[el]);
  G.text(ctx, n, x + 8, y, k > 0 ? 'w' : 'r2');
  return 8 + G.textW(n);
};
const ammo0 = Gm.drawAmmo;
Gm.drawAmmo = function (ctx, x) {
  if (Gm.s.bSel !== 'bombs' || !PD.equipped()) return ammo0.apply(this, arguments);
  const w = 8 + G.textW(String(PD.count(PD.equipped())));
  PD.drawCount(ctx, Math.round(x + 11 - w / 2), 47);
};
const compact0 = Gm.drawCompactHud;
Gm.drawCompactHud = function (ctx) {
  compact0.apply(this, arguments);
  if (Gm.s.bSel === 'bombs' && PD.equipped()) PD.drawCount(ctx, 220, Gm.COMPACT_Y[0]);
};
const extra0 = Gm.hudExtra;
Gm.hudExtra = function () {
  const s = Gm.s;
  return (extra0 ? extra0.call(this) : '') + '/' + (s && s.podEl || '') + (s && s.pods ? JSON.stringify(s.pods) : '');
};

})(globalThis.HH = globalThis.HH || {});

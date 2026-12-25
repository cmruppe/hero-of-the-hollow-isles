// Statuses on the hero (E2): poisoned, on fire, frozen and stunned, and the four bottles that carry
// water or an antidote. See PLAN_ELEMENTS.md.
//  - A status comes from an elemental hit: a foe's elemental arrow, a fireball, a fire foe's touch, a
//    bite, a hex bolt, or a warden's blows (each warden its charm's element).
//  - Statuses combine but never stack: p.sts holds at most one of each kind, and the same kind again
//    only sets its time back to full. Fire and frost oppose: one landing on the other halves what is
//    left of the other and does not take hold itself (the blow still hurts).
//  - Poisoned: a quarter heart every 1.5 s for 8 s. An antidote cures it; water (swimming, which
//    stains the water green about the hero, or a bottle of water) washes out half of what is left.
//    Worse: hearts heal half as much.
//  - On fire: 4 s, a quarter heart for every 1.5 s of heat. Standing still heats slowest, walking half
//    again as fast, dashing three times as fast. Only water puts it out.
//  - Frozen: 3 s held fast. Turning and pressing buttons chip the ice. Worse: a foe's hit shatters it
//    for a quarter heart more; more frost sets it back to full.
//  - Stunned: 2 s with no moving or acting, shaking. Nothing ends it early. Worse: no knockback and no
//    mercy after a blow, only a short gap between hits; the shock itself takes a quarter heart in the
//    first half second; in water a shock does double damage.
//  - A worn charm halves its element's damage and status time; the Sun Charm halves every status time.
//  - Statuses can kill. Each shows on the hero (all four modes) and as an icon by the hearts.
// Bottles: s.bottles holds what each carries ('empty', 'water' or 'anti'); they are B items bt1-bt4,
// the item grid's fourth row. B uses one: an empty bottle scoops water from a pool or the sea in
// front; water puts out a burn or washes out poison; an antidote cures poison. Town shops sell
// antidotes (30) into an empty bottle once the hero owns one. Antidotes are drunk by themselves
// when poisoned (the AUTO ANTIDOTE option), or from the pause menu.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx, W = HH.world, QS = HH.quests;
if (!EL || !IT) return;
const HS = HH.herostatus = {};
const WD = () => HH.wardens;

HS.DUR = { poison: 480, fire: 240, frost: 180, shock: 120 };
HS.TICK = { poison: 90, fire: 90 }; // fire: frames of heat a tick
HS.HEAT = { still: 1, walk: 1.5, dash: 3 };
HS.DMG = 4; // a quarter heart
HS.CHIP = 12; // frames of ice each shake takes off
HS.SHOCK_AT = 15; // the shock's own quarter heart, inside the first half second
HS.STUN_GAP = 20; // frames between blows while stunned (in place of the usual mercy)
HS.ORDER = ['poison', 'fire', 'frost', 'shock'];
HS.OPPOSE = { fire: 'frost', frost: 'fire' };
HS.ANTI_PRICE = 30;
HS.BOTTLE_PRICE = 60;
HS.MAX = 4;
HS.NAME = { poison: 'POISONED', fire: 'ON FIRE', frost: 'FROZEN', shock: 'STUNNED' };
HS.TIP = {
  poison: 'POISONED! AN ANTIDOTE CURES IT. WATER WASHES SOME OUT.',
  fire: 'ON FIRE! MOVING FANS THE FLAMES. FIND WATER.',
  frost: 'FROZEN! TURN AND PRESS BUTTONS TO SHAKE THE ICE OFF.',
  shock: 'STUNNED! YOU CANNOT MOVE, AND BLOWS LAND FREELY.',
};
// what causes what: foe types by touch, [element, chance]
HS.TOUCH = {
  cinder: ['fire', 1], snake: ['poison', 0.5], blob: ['poison', 0.3], blobs: ['poison', 0.3], spid: ['poison', 0.25],
  storm: ['shock', 0.5], sfeather: ['shock', 0.5], warden: ['fire', 0.5], lampwing: ['fire', 0.3],
};
const rate = (el) => (WD() && WD().statusRate ? WD().statusRate(el) : 1);
const resist = (el) => (WD() && WD().resist ? WD().resist(el) : 1);
const rnd = () => (HH.grand ? HH.grand() : Math.random());

// the element a hit carries, and how likely it is to take hold
HS.causeOf = function (src) {
  if (src && src.el && EL.LIST.includes(src.el)) return [src.el, 1]; // an elemental Thornbow's arrow
  if (src && src.pal === 'fire') return ['fire', 0.35]; // fireballs
  if (src && src.spr === 'magic') return ['shock', 0.5]; // a hex bolt
  if (src && src.type && HS.TOUCH[src.type]) return HS.TOUCH[src.type];
  // a warden's blows carry its charm's element
  const w = WD() && WD().active && WD().active();
  if (w && QS.WARDENS && QS.WARDENS[w.type]) { const el = WD().CHARM_EL[QS.WARDENS[w.type].charm]; if (el) return [el, 0.35]; }
  return null;
};

// the grace (2026-12-23, every quest): no foe's blow brings a status until a guardian has fallen on this
// file, so a new hero learns to fight first (the boss rush starts past it)
// the meadow, where every quest starts, is clean: no foe's blow brings a status on its open land,
// or in a cave, house or ruin entered from it (vaults and the rush are never clean)
HS.cleanAt = (sx, sy) => {
  const Q = Gm.Q; if (!Q || (!Q.macro && !Q.macroText)) return false;
  if (!Q.macro) Q.macro = HH.ow.parseMacro(Q.macroText);
  const row = Q.macro.biome[sy];
  return !!row && row[sx] === 'meadow';
};
HS.clean = () => {
  if (!Gm.s || Gm.rush) return false;
  if (Gm.area === 'ow') return HS.cleanAt(Gm.sx, Gm.sy);
  if (Gm.area === 'cave' && Gm.cave && Gm.cave.ret) return HS.cleanAt(Gm.cave.ret.sx, Gm.cave.ret.sy);
  const v = Gm.vault;
  if (v && v.def && v.def.ruin && v.ret) return HS.cleanAt(v.ret.sx, v.ret.sy);
  return false;
};
// while a status is on the hero, a beaten foe drops a heart half the time (80_game.js: Gm.statusDrop)
HS.DROP = 0.5;
Gm.statusDrop = () => HS.list().length > 0 && rnd() < HS.DROP;

// ---------- the statuses ----------
HS.sts = (p) => { p = p || Gm.player; return p ? (p.sts || (p.sts = {})) : {}; };
HS.has = (el) => !!HS.sts()[el];
HS.list = () => HS.ORDER.filter(HS.has).map(el => HS.sts()[el]);
HS.any = () => HS.list().length > 0;
HS.inflict = function (el) {
  const p = Gm.player;
  if (!p || !Gm.s || Gm.dying || Gm.s.hp <= 0) return false;
  const sts = HS.sts(p), opp = sts[HS.OPPOSE[el]];
  if (opp) {
    // fire and frost oppose: the one already there loses half of what is left, the new one fails
    opp.t >>= 1;
    HH.puff && HH.puff(p.x, p.y); HH.sfx && HH.sfx('freeze');
    if (opp.t <= 0) delete sts[opp.el];
    return false;
  }
  const t = Math.round(HS.DUR[el] / rate(el)), cur = sts[el];
  if (cur) { cur.t = cur.max = t; cur.washed = 0; return true; } // never stacked: back to full
  sts[el] = { el, t, max: t, n: 0, heat: 0, dir: null };
  HH.sfx && HH.sfx(EL.SFX[el]);
  HS.fx(p);
  const s = Gm.s;
  if (!s.flags['st:' + el] && Gm.after) { s.flags['st:' + el] = 1; Gm.after(2, () => Gm.say(HS.TIP[el], { wait: false, hold: 150 })); }
  return true;
};
HS.cure = function (el, quiet) {
  const p = Gm.player, sts = p && HS.sts(p);
  if (!sts || !sts[el]) return;
  delete sts[el];
  if (!quiet) { HH.sfx && HH.sfx(el === 'frost' ? 'freeze' : 'fill'); if (el === 'frost' && HH.spark) HH.spark(p.x, p.y); }
};
HS.clear = function (p) { p = p || Gm.player; if (p) p.sts = {}; };
// a quarter heart (times k) from a status: less with the rings and the matching charm; it can kill
HS.burn = function (el, k) {
  const s = Gm.s, p = Gm.player;
  let d = Math.max(1, Math.round(((HS.DMG * (k || 1)) >> (s.items.ring || 0)) * resist(el)));
  if (Gm.Q && Gm.Q.damageMul) d = Math.max(1, Math.round(d * Gm.Q.damageMul));
  s.hp = Math.max(0, s.hp - d);
  p.stFlash = 6;
  HH.sfx && HH.sfx('hit');
  if (s.hp <= 0) Gm.die(); // Gm.die clears the statuses (below), after a bottled wisp has had its say
};
// water: puts out a burn, and washes out half of what is left of a poisoning (once per poisoning)
HS.wash = function (ripple) {
  const p = Gm.player, sts = HS.sts(p);
  let did = false;
  if (sts.fire) { HS.cure('fire', true); HH.sfx && HH.sfx('splash'); did = true; }
  if (sts.poison && !sts.poison.washed) {
    sts.poison.washed = 1; sts.poison.t >>= 1; did = true;
    if (ripple) Gm.spawn(new Stain(p.x + 8, p.y + 10));
  }
  return did;
};
// real water: a water tile in a room that does not draw its water as lava (the volcano, the fire dungeons)
HS.lava = (room) => { const w = room && room.pal && room.pal.water; return !!w && /^[ro]/.test(w[2]); };
// foul water: a swamp screen's pools poison a swimmer instead of washing (89_world.js)
HS.foul = (room) => !!(room && room.kind === 'ow' && room.screen && room.screen.biome === 'swamp' && !(room.screen.info && room.screen.info.town));
HS.wet = (room, ch) => ch !== null && ch !== undefined && !!W.tt(ch).water && !HS.lava(room) && !HS.foul(room);
// one frame of every status: ticks, counters and wearing off
HS.step = function (p) {
  if (p.stFlash > 0) p.stFlash--;
  const sts = HS.sts(p);
  if (!HS.ORDER.some(el => sts[el])) return;
  HS.fx(p);
  if (p.swimming && !HS.lava(Gm.room) && !HS.foul(Gm.room)) HS.wash(true);
  for (const el of HS.ORDER) {
    const st = sts[el];
    if (!st) continue;
    st.n++;
    if (el === 'poison' && st.n % HS.TICK.poison === 0) HS.burn('poison');
    else if (el === 'fire') {
      st.heat += p.state === 'dash' ? HS.HEAT.dash : p.moving ? HS.HEAT.walk : HS.HEAT.still;
      if (st.heat >= HS.TICK.fire) { st.heat -= HS.TICK.fire; HS.burn('fire'); }
    } else if (el === 'shock' && st.n === HS.SHOCK_AT) HS.burn('shock', p.swimming ? 2 : 1);
    if (!p.sts || p.sts !== sts) return; // died
    if (el === 'poison' && st.n === 30 && HH.options.autoCure !== false && HS.find('anti') >= 0) { HS.drink(HS.find('anti')); continue; }
    if (--st.t <= 0) delete sts[el];
  }
};

// ---------- damage: elemental hits, the ice breaking, blows on a stunned hero ----------
const hurt0 = Gm.hurtPlayer;
Gm.hurtPlayer = function (dmg, sx, sy, src) {
  const p = Gm.player;
  if (!p || p.inv > 0 || Gm.dying || Gm.scroll) return hurt0.apply(this, arguments);
  const c = HS.causeOf(src), el = c && c[0], sts = HS.sts(p);
  if (el) dmg = Math.max(1, Math.round(dmg * resist(el)));
  if (el === 'shock' && p.swimming) dmg *= 2; // shock in water
  if (sts.frost) { delete sts.frost; dmg += HS.DMG; HH.spark && HH.spark(p.x, p.y); HH.sfx && HH.sfx('freeze'); } // the ice shatters
  const hp0 = Gm.s.hp;
  hurt0.call(this, dmg, sx, sy, src);
  if (el && !HS.clean() && Gm.s.hp < hp0 && Gm.s.hp > 0 && !Gm.dying && rnd() < c[1]) HS.inflict(el);
  // stunned: no knockback, and only a short gap before the next blow can land
  if (sts.shock && !Gm.dying) { p.kb = null; p.inv = Math.min(p.inv, HS.STUN_GAP); }
};
const die0 = Gm.die;
Gm.die = function () { HS.clear(); return die0.apply(this, arguments); };
// poisoned: hearts heal half as much
const heal0 = Gm.heal;
Gm.heal = function (amt) { return heal0.call(this, HS.has('poison') && amt > 0 ? Math.max(1, amt >> 1) : amt); };

// ---------- the hero under a status ----------
const P = HH.Player.prototype;
const upd0 = P.update;
P.update = function () {
  if (this !== Gm.player) return upd0.call(this);
  HS.step(this);
  const sts = HS.sts(this), I = HH.input, fr = sts.frost, sh = sts.shock;
  if ((fr || sh) && !this.kb) {
    // held fast: no moving or acting; in ice, turning and pressing buttons chip it away
    if (this.inv > 0) this.inv--;
    this.moving = false;
    if (this.state !== 'walk' && this.state !== 'hold') this.state = 'walk';
    if (Gm.bHold) Gm.bHold = null;
    if (fr) {
      const d = I.dir(), k = (d.x || 0) + ',' + (d.y || 0);
      let chip = 0;
      if (k !== fr.dir) { if (k !== '0,0' && fr.dir !== null) chip++; fr.dir = k; }
      chip += (I.pressed.A ? 1 : 0) + (I.pressed.B ? 1 : 0) + (I.pressed.C ? 1 : 0);
      if (chip) {
        fr.t -= HS.CHIP * chip; fr.shake = 6;
        HH.sfx && HH.sfx('block');
        if (fr.t <= 0) HS.cure('frost');
      }
      if (fr.shake > 0) fr.shake--;
    }
    return;
  }
  return upd0.call(this);
};
// a tint: frozen blue, poisoned green in a slow blink, white on each tick; shaking while stunned
const draw0 = P.draw;
P.draw = function (ctx, ox, oy) {
  if (this !== Gm.player || !this.sts) return draw0.call(this, ctx, ox, oy);
  const sts = this.sts, po = sts.poison;
  const tint = this.stFlash > 0 ? 'flash1' : sts.frost ? 'frozen' : po && ((po.n >> 3) & 1) ? 'poisoned' : null;
  const sx = sts.frost && sts.frost.shake ? ((sts.frost.shake & 2) ? 1 : -1) : sts.shock ? ((sts.shock.n >> 1) & 1 ? 1 : -1) : 0;
  if (!tint && !sx) return draw0.call(this, ctx, ox, oy);
  const p = this.pal; if (tint) this.pal = tint;
  try { draw0.call(this, ctx, ox + sx, oy); } finally { this.pal = p; }
};

// what each status looks like about the hero: the foes' flames, sparks and bubbles, and a block of ice
class HeroFx extends EL.StatusFx {
  constructor(p) {
    super(p);
    // the foes' pieces read a box and one status from their target: the hero's, one at a time
    const fx = this;
    this.hero = p; this.cur = null;
    this.target = { get elSt() { return fx.cur; }, box: () => p.hitbox(), get air() { return p.jumpT > 0 ? 4 : 0; } };
  }
  update() {
    this.t++;
    const p = this.hero;
    if (Gm.player !== p || !p.sts || !HS.ORDER.some(el => p.sts[el])) { this.dead = true; return; }
    this.x = p.x; this.y = p.y;
  }
  draw(ctx, ox, oy) {
    const p = this.hero, sts = p.sts || {};
    if (sts.frost) {
      const x = Math.round(p.x + ox) - 2, y = Math.round(p.y + oy) - 3, blocky = HH.blocky && HH.blocky.on;
      if (!blocky) { ctx.globalAlpha = 0.4; G.fillRect(ctx, x, y, 20, 20, 'b1'); ctx.globalAlpha = 1; }
      G.fillRect(ctx, x, y, 20, 1, 'w'); G.fillRect(ctx, x, y, 1, 20, 'w');
      G.fillRect(ctx, x, y + 19, 20, 1, 'b2'); G.fillRect(ctx, x + 19, y, 1, 20, 'b2');
      G.fillRect(ctx, x + 3, y + 3, 4, 1, 'w'); G.fillRect(ctx, x + 3, y + 4, 1, 3, 'w');
    }
    for (const el of HS.ORDER) if (sts[el]) { this.cur = sts[el]; super.draw(ctx, ox, oy); }
    this.cur = null;
  }
  // Modern and Ultra: a soft glow of each element behind the same pieces
  hdDraw(ox, oy, api, base) {
    const p = this.hero, sts = p.sts || {}, b = p.hitbox();
    for (const el of HS.ORDER) if (sts[el]) {
      const c = EL.RGB[el];
      api.D('glow', b.x + b.w / 2 + ox, b.y + b.h / 2 + oy, { add: 1, sx: 0.6, sy: 0.6, r: c[0], g: c[1], b: c[2], a: 0.3 + 0.1 * Math.sin(this.t * 0.3) });
    }
    base();
  }
}
HS.HeroFx = HeroFx;
HS.fx = function (p) {
  const f = p.stFx;
  if (f && !f.dead && Gm.ents.indexOf(f) >= 0) return;
  p.stFx = Gm.spawn(new HeroFx(p));
};

// poison washing off in the water: green rings spread from the hero over the water only, and fade
class Stain extends HH.Ent {
  constructor(cx, cy) { super(cx, cy); this.cx0 = cx; this.cy0 = cy; this.drawBelow = true; this.itemKind = 'stain'; }
  update() { if (++this.t > HS.STAIN_T) this.dead = true; }
  draw(ctx, ox, oy) {
    const room = Gm.room, blocky = HH.blocky && HH.blocky.on, k = this.t / HS.STAIN_T;
    if (!room) return;
    if (!blocky) ctx.globalAlpha = Math.max(0, 0.9 * (1 - k * k));
    else if (this.t > HS.STAIN_T * 0.7) return;
    for (let ring = 0; ring < (blocky ? 1 : 3); ring++) {
      const r = 6 + (this.t - ring * 8) * 0.7;
      if (r < 4) continue;
      const n = Math.max(12, Math.round(r * 0.9));
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, x = Math.round(this.cx0 + Math.cos(a) * r), y = Math.round(this.cy0 + Math.sin(a) * r * 0.75);
        const ch = room.get(Math.floor(x / 16), Math.floor(y / 16));
        if (!HS.wet(room, ch)) continue;
        G.fillRect(ctx, x + ox - 1, y + oy, blocky ? 2 : 3, 2, ring ? 'l2' : 'l1');
      }
    }
    ctx.globalAlpha = 1;
  }
}
HS.STAIN_T = 60;
HS.Stain = Stain;

// ---------- the icons by the hearts: one per status, each with a bar of its time ----------
const hearts0 = Gm.drawHearts;
Gm.drawHearts = function (ctx, x, y, perRow) {
  hearts0.apply(this, arguments);
  const list = HS.list();
  if (!list.length) return;
  const n = Math.min(16, Gm.s.maxHp / 16), full = perRow === 8;
  const x0 = full ? x : x + Math.min(n, perRow) * 8 + 3, iy = full ? y + 20 : y;
  list.forEach((st, k) => {
    const ix = x0 + k * 13;
    G.draw(ctx, 'elg_' + st.el, ix + 1, iy, EL.PAL[st.el]);
    const f = Math.max(1, Math.round(10 * Math.max(0, st.t) / st.max));
    G.fillRect(ctx, ix, iy + 9, 10, 2, 'g4');
    G.fillRect(ctx, ix, iy + 9, f, 2, EL.COL[st.el]);
  });
};
// the Modern and Ultra HUD is redrawn when this changes
Gm.hudExtra = function () {
  const s = Gm.s;
  return HS.list().map(st => st.el + ((st.t * 10 / st.max) | 0)).join(',') + '/' + (s && s.bottles ? s.bottles.join(',') : '');
};

// ---------- bottles ----------
HS.SLOTS = ['bt1', 'bt2', 'bt3', 'bt4'];
IT.BSLOTS.push(...HS.SLOTS); // the item grid's fourth row
HS.slot = (id) => HS.SLOTS.indexOf(id);
HS.bottles = () => (Gm.s && Gm.s.bottles) || [];
HS.find = (what) => HS.bottles().indexOf(what);
HS.WHAT = { empty: 'EMPTY BOTTLE', water: 'BOTTLE OF WATER', anti: 'ANTIDOTE' };
HS.DOES = { empty: 'SCOOPS WATER', water: 'PUTS OUT FIRE, WASHES POISON', anti: 'CURES POISON' };
HS.PAL = { empty: 'bt_empty', water: 'bt_water', anti: 'bt_anti' };
Object.assign(G.PAL, { bt_empty: ['', 'g3', 'g1', 'g4'], bt_water: ['', 'b3', 'w', 'b2'], bt_anti: ['', 'r3', 'w', 'r2'] });
// a round bottle with a cork: 1 the outline and cork, 2 the glass, 3 what is in it
G.defPaint('i_bottle', (p) => {
  p.rect(6, 1, 4, 3, 1); p.rect(6, 4, 4, 3, 2); p.disc(8, 10.5, 5, 2); p.rect(4, 10, 9, 5, 3); p.disc(8, 10.5, 4, 3);
  p.outline(1); p.px(6, 8, 2); p.px(5, 9, 2); p.px(6, 5, 1);
});
if (HH.blocky && HH.blocky.ART) HH.blocky.ART.i_bottle = ['...11...', '...11...', '..1..1..', '.111111.', '11111111', '11111111', '11111111', '.111111.'];
IT.DEF.bottle = { tiers: ['EMPTY BOTTLE'], icon: ['i_bottle', ['bt_empty']] };
IT.GOODS.anti = { name: 'ANTIDOTE', icon: ['i_bottle', 'bt_anti'] };
for (const id of HS.SLOTS) IT.DEF[id] = { tiers: ['BOTTLE'], icon: ['i_bottle', ['bt_empty']], b: true };

const owned0 = IT.owned;
IT.owned = function (base) { const k = HS.slot(base); return k >= 0 ? HS.bottles().length > k : owned0.call(this, base); };
const name0 = IT.name;
IT.name = function (id) {
  const k = HS.slot(id);
  if (k >= 0) return HS.WHAT[HS.bottles()[k] || 'empty'];
  return name0.call(this, id);
};
const icon0 = IT.drawIcon;
IT.drawIcon = function (ctx, id, x, y) {
  const k = HS.slot(id);
  if (k >= 0) { G.draw(ctx, 'i_bottle', x, y, HS.PAL[HS.bottles()[k] || 'empty']); return; }
  return icon0.call(this, ctx, id, x, y);
};
const give0 = IT.give;
IT.give = function (id) {
  const s = Gm.s;
  if (id === 'bottle') {
    const b = s.bottles || (s.bottles = []);
    if (b.length < HS.MAX) b.push('empty');
    s.items.bottle = 1;
    if (!s.bSel || !IT.owned(s.bSel)) s.bSel = 'bt' + b.length;
    HH.sfx && HH.sfx('item');
    if (!s.flags.btTip && Gm.after) { s.flags.btTip = 1; Gm.after(130, () => Gm.say('A BOTTLE HOLDS WATER FROM ANY POOL, OR AN ANTIDOTE FROM A SHOP.', { wait: false, hold: 170 })); }
    return 'EMPTY BOTTLE';
  }
  if (id === 'anti') {
    const k = HS.find('empty');
    if (k >= 0) s.bottles[k] = 'anti';
    HH.sfx && HH.sfx('fill');
    return 'ANTIDOTE';
  }
  return give0.apply(this, arguments);
};
const hold0 = P.holdUp;
P.holdUp = function (id, frames) { return hold0.call(this, id === 'bottle' || id === 'anti' ? 'bt' + Math.max(1, id === 'anti' ? HS.find('anti') + 1 : HS.bottles().length) : id, frames); };

// what a bottle does now: 'drink', 'pour', 'scoop' or null
HS.waterNear = function (p) {
  const room = Gm.room;
  if (!room) return false;
  if (p.swimming) return !HS.lava(room) && !HS.foul(room);
  const [dx, dy] = HH.DIRS[p.dir], cx = p.x + 8 + dx * 12, cy = p.y + 9 + dy * 12;
  const ch = room.get(Math.floor(cx / 16), Math.floor(cy / 16));
  return HS.wet(room, ch);
};
HS.use = function (k) {
  const what = HS.bottles()[k], sts = HS.sts(), p = Gm.player;
  if (what === 'empty') return HS.waterNear(p) ? 'scoop' : null;
  if (what === 'water') return sts.fire || (sts.poison && !sts.poison.washed) ? 'pour' : null;
  if (what === 'anti') return sts.poison ? 'drink' : null;
  return null;
};
HS.drink = function (k) {
  const s = Gm.s;
  s.bottles[k] = 'empty';
  HS.cure('poison', true);
  HH.sfx && HH.sfx('fill');
  Gm.player.stFlash = 0;
};
HS.pour = function (k) {
  Gm.s.bottles[k] = 'empty';
  HS.wash(false);
  HH.sfx && HH.sfx('splash');
  if (HH.spark && Gm.player) HH.spark(Gm.player.x, Gm.player.y);
};
HS.useBottle = function (p, k) {
  const s = Gm.s, what = HS.bottles()[k], act = HS.use(k);
  if (!p) return;
  if (act === 'scoop') { s.bottles[k] = 'water'; HH.sfx && HH.sfx('splash'); p.holdUp('bt' + (k + 1), 30); return; }
  if (act === 'pour') return HS.pour(k);
  if (act === 'drink') return HS.drink(k);
  HH.sfx && HH.sfx('error');
  const say = what === 'empty' ? 'FACE A POOL OR THE SEA TO FILL THE BOTTLE.' : what === 'water' ? 'SAVE THE WATER FOR A BURN OR POISON.' : 'YOU FEEL FINE. SAVE THE ANTIDOTE.';
  Gm.say(say, { wait: false, hold: 80 });
};
// B on a bottle; the hold-B swap still opens with two or more B items (89_elements.js)
const shoot0 = EL.shoot;
EL.shoot = function (p) {
  const k = HS.slot(Gm.s.bSel);
  if (k >= 0 && IT.owned(Gm.s.bSel)) return HS.useBottle(p, k);
  return shoot0.apply(this, arguments);
};

// ---------- where the bottles are ----------
HS.places = () => (HH.logic && HH.logic.bottles && Gm.Q ? HH.logic.bottles(Gm.Q) : null) || {};
if (HH.towns && HH.towns.stock) {
  const stock0 = HH.towns.stock;
  HH.towns.stock = function (town) {
    const st = stock0.call(this, town), s = Gm.s, out = st.slice();
    if (HS.places().shop === town && !s.flags['bt:shop'] && HS.bottles().length < HS.MAX) out.push(['bottle', HS.BOTTLE_PRICE]);
    if (HS.bottles().length) out.push(['anti', HS.ANTI_PRICE]);
    return out;
  };
}
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  if (pk && pk.item === 'anti' && HS.find('empty') < 0) {
    if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say(HS.bottles().length ? 'AN ANTIDOTE NEEDS AN EMPTY BOTTLE. YOURS ARE FULL.' : 'AN ANTIDOTE NEEDS A BOTTLE TO HOLD IT.', { wait: false, hold: 80 }); }
    pk.noFunds = 30; return;
  }
  const r = buy0.apply(this, arguments);
  const s = Gm.s;
  if (pk && pk.dead && pk.item === 'bottle' && !pk.vaultItem && Gm.area === 'cave' && HH.towns && HH.towns.inTown && HH.towns.inTown()) s.flags['bt:shop'] = 1;
  // the end of one errand gives a bottle as well
  if (pk && pk.dead && pk.errand) {
    const [ch, n] = pk.errand, C = HH.errands && HH.errands.chains()[ch];
    if (C && HS.places().errand === ch && n === C.steps.length - 1 && !s.flags['bt:errand']) {
      s.flags['bt:errand'] = 1;
      IT.give('bottle');
      Gm.after(64, () => Gm.say('THE BOTTLE IS YOURS AS WELL. IT RINSES CLEAN.', { wait: false, hold: 120 }));
    }
  }
  return r;
};
// a warden's bounty, paid at a notice board, comes with a bottle
if (HH.towns && HH.towns.boardText) {
  const board0 = HH.towns.boardText;
  HH.towns.boardText = function () {
    let t = board0.apply(this, arguments);
    const s = Gm.s, w = HS.places().warden;
    if (w && s.flags['wdb:' + w] && !s.flags['bt:warden']) { s.flags['bt:warden'] = 1; IT.give('bottle'); t += ' A BOTTLE TOO.'; }
    return t;
  };
}

})(globalThis.HH = globalThis.HH || {});

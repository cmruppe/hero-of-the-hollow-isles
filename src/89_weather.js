// Weather that changes play (E3d, see PLAN_ELEMENTS.md), in every graphics mode.
// Each region has its own weather, and a storm now and then: the cycle runs on play time
// (s.frames), so every screen of a region shares it and a save brings it back as it was.
//  - Rain (graveyard and swamp always, the lake in its storms): a burn (the hero's or a foe's) and
//    burning ground go out twice as fast. In a downpour (a storm) fire arrows fizzle out, and a
//    shock that lands on the ground runs through the puddles around it.
//  - Sandstorm (desert storms): sight shrinks to a circle around the hero; arrows drift with the
//    wind. (Dunecoil, W3, will burrow faster in one: WX.storm('desert').)
//  - Wind (highland and summit always, harder in their storms, and lake storms): gusts every few
//    seconds blow east: the hero walking east or west goes with or against them (or drifts, standing
//    still), and arrows and the boomerang are pushed sideways.
//  - Snow and cold (summit): frost on the hero or a foe lasts half again as long, fire half as long;
//    standing still for 5 s (3 s in a blizzard) chills the hero, slowed for 2 s.
//  - Heat (volcano): frost lasts half as long. In its storms the mountain spits embers: each falls
//    where its shadow showed, and sets alight whatever is there.
// The look: Ultra's own air (35_hd_fx.js) follows the storms (WX.fx); Classic, Modern and Blocky
// draw rain, snow, sand, embers and gust lines over the play area, and the sandstorm's circle.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx, PD = HH.pods;
if (!EL || !PD) return;
const WX = HH.weather = {};
const HS = () => HH.herostatus;
const rnd = () => (HH.grand ? HH.grand() : 0.5);

// ---------- the weather now ----------
WX.CYCLE = 4800; // 80 s
WX.STORM = 1500; // the first 25 s of a region's cycle
WX.RAMP = 120;
WX.BIOME = {
  graveyard: { rain: [1, 2], off: 0 },
  swamp: { rain: [1, 2], off: 1300 },
  lake: { rain: [0, 2], wind: [0, 0.7], off: 2600 },
  desert: { sand: 1, off: 700 },
  highland: { wind: [0.5, 1], off: 1900 },
  summit: { wind: [0.4, 1], cold: 1, off: 3300 },
  volcano: { heat: 1, off: 400 },
};
const lerp = (ab, k) => ab ? ab[0] + (ab[1] - ab[0]) * k : 0;
// Where a region is in its cycle. The horn's tunes (H1) can move a region's clock (s.wx.shift):
// Rain starts a rainy region's storm now, Calm ends any storm.
const wxs = () => (Gm.s.wx || (Gm.s.wx = { shift: {}, call: null }));
WX.phase = function (biome) {
  const B = WX.BIOME[biome];
  if (!B || !Gm.s) return WX.STORM;
  const sh = (Gm.s.wx && Gm.s.wx.shift[biome]) || 0;
  return (((Gm.s.frames || 0) + B.off + sh) % WX.CYCLE + WX.CYCLE) % WX.CYCLE;
};
WX.setPhase = function (biome, t) {
  const B = WX.BIOME[biome], s = Gm.s;
  if (!B || !s) return;
  wxs().shift[biome] = (((t - (s.frames || 0) - B.off) % WX.CYCLE) + WX.CYCLE) % WX.CYCLE;
};
WX.rainy = (biome) => !!(WX.BIOME[biome] && WX.BIOME[biome].rain);
// A downpour called by the Rain tune over a region that has no rain of its own (or none in its storms):
// { biome, at, until } on play time. It ramps in and out like a storm; it washes out sand, embers and a
// blizzard, and brings the rain's own work (burns go out, fire arrows fizzle, shock runs in the puddles).
WX.CALL = WX.STORM;
WX.called = function (biome) {
  const c = Gm.s && Gm.s.wx && Gm.s.wx.call, f = (Gm.s && Gm.s.frames) || 0;
  if (!c || c.biome !== biome || f < c.at || f >= c.until) return 0;
  return Math.max(0, Math.min(1, (f - c.at) / WX.RAMP, (c.until - f) / WX.RAMP));
};
WX.callRain = function (biome) { const f = Gm.s.frames || 0; wxs().call = { biome, at: f, until: f + WX.CALL }; };
// { biome, k (how far into a storm, 0 to 1), rain (0 none, 1 rain, 2 downpour), heavy, sand, wind, cold, blizzard, heat, embers }
WX.at = function (room) {
  room = room || Gm.room;
  if (!room || room.kind !== 'ow' || !Gm.s) return null;
  const biome = room.screen && room.screen.biome, B = WX.BIOME[biome], kc = WX.called(biome);
  if (!B && !kc) return null;
  const t = WX.phase(biome);
  const k0 = B && t < WX.STORM ? Math.max(0, Math.min(1, t / WX.RAMP, (WX.STORM - t) / WX.RAMP)) : 0;
  const rain0 = B && B.rain ? (k0 > 0.5 ? B.rain[1] : B.rain[0]) : 0;
  // a called downpour: rain over whatever the region would have, and the storm's drive in the music
  const rain = kc > 0.5 ? 2 : kc > 0 ? Math.max(rain0, 1) : rain0, k = Math.max(k0, kc), dry = 1 - kc;
  return {
    biome, k, rain, heavy: rain >= 2, sand: B && B.sand ? k0 * dry : 0, wind: B ? lerp(B.wind, k0) : 0, called: kc, k0,
    cold: !!(B && B.cold), blizzard: !!(B && B.cold) && k0 > 0.5 && kc < 0.5, heat: !!(B && B.heat), embers: !!(B && B.heat) && k0 > 0.5 && kc < 0.5,
  };
};
WX.storm = (biome) => { const B = WX.BIOME[biome]; return !!B && WX.phase(biome) < WX.STORM && (WX.rainy(biome) || WX.called(biome) < 0.5); }; // (a called downpour washes out a dry region's storm)
// a gust: a short push every 4 s
WX.GUST = 240;
WX.gust = function () { const t = (Gm.s && Gm.s.frames) || 0; return Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 2 / WX.GUST), 8); };
WX.PUSH = 0.9;
WX.push = function (w) { w = w || WX.at(); return w && w.wind ? w.wind * WX.gust() * WX.PUSH : 0; };
// how long a status lasts here: cold lengthens frost and shortens fire, heat shortens frost
WX.durMul = function (el, w) {
  w = w === undefined ? WX.at() : w;
  if (!w) return 1;
  if (w.cold) return el === 'frost' ? 1.5 : el === 'fire' ? 0.5 : 1;
  if (w.heat && el === 'frost') return 0.5;
  return 1;
};

// ---------- statuses ----------
const hs = HS();
if (hs) {
  const inflict0 = hs.inflict;
  hs.inflict = function (el) {
    const r = inflict0.apply(this, arguments), st = r && Gm.player && hs.sts(Gm.player)[el], m = WX.durMul(el);
    if (st && m !== 1) st.t = st.max = Math.max(1, Math.round(st.t * m));
    return r;
  };
}
const elInflict0 = EL.inflict;
EL.inflict = function (e, el) {
  elInflict0.apply(this, arguments);
  const m = WX.durMul(el);
  if (e.elSt && e.elSt.el === el && m !== 1) e.elSt.t = Math.max(1, Math.round(e.elSt.t * m));
};

// ---------- each frame: gusts on the hero, rain on fire, the cold, falling embers, first warnings ----------
WX.TELL = {
  rain: 'A DOWNPOUR. FIRE ARROWS WILL NOT STAY LIT, AND SHOCK RUNS THROUGH THE PUDDLES.',
  sand: 'A SANDSTORM BLOWS IN. YOU CAN BARELY SEE.',
  wind: 'A GALE. THE GUSTS PUSH YOU ABOUT.',
  blizzard: 'A BLIZZARD. KEEP MOVING, OR THE COLD WILL SLOW YOU.',
  embers: 'THE MOUNTAIN SPITS EMBERS. WATCH FOR THEIR SHADOWS.',
};
WX.STILL = 300; WX.STILL_BLIZZARD = 180; WX.CHILL = 120; WX.CHILL_SPEED = 0.6;
WX.EMBER_EVERY = 50;
const up0 = Gm.update;
Gm.update = function () {
  up0.apply(this, arguments);
  const p = Gm.player, w = WX.at();
  if (!p || !w || Gm.msg || Gm.scroll || Gm.transition || Gm.dying || HH.stateName !== 'play') return;
  const s = Gm.s;
  // the first storm of each kind says what it does
  const kind = w.k > 0.5 ? (w.heavy ? 'rain' : w.sand ? 'sand' : w.blizzard ? 'blizzard' : w.embers ? 'embers' : w.wind >= 0.9 ? 'wind' : null) : null;
  if (kind && !s.flags['wx:' + kind]) { s.flags['wx:' + kind] = 1; Gm.say(WX.TELL[kind], { wait: false, hold: 170 }); }
  // gusts push the hero east: with or against them on foot east or west, or standing still; not across
  // the way they walk north or south (the hero keeps to the grid), and never by a doorway, stairs, an
  // entrance or a dock (the way in stays easy to take)
  const push = WX.push(w), across = p.moving && (p.dir === 'up' || p.dir === 'down');
  if (push > 0.02 && !across && p.state === 'walk' && !(p.airborne && p.airborne()) && !p.kb && !p.drag && !WX.byDoor(p)) p.moveAxis(Gm.room, 1, 0, push);
  // rain: burns go out twice as fast
  if (w.rain) {
    const st = hs && hs.sts(p).fire;
    if (st && --st.t <= 0) hs.cure('fire', true);
    for (const e of Gm.ents) {
      if (e.isEnemy && e.elSt && e.elSt.el === 'fire' && --e.elSt.t <= 0) e.elSt = null;
      else if (e instanceof PD.Ground) e.t++;
    }
  }
  // the cold: standing still chills
  if (w.cold) {
    if (p.chillT > 0) { p.chillT--; if ((p.chillT & 15) === 0) Gm.spawn(new HH.Effect(p.x + 4, p.y - 2, 'gaspuff', 'el_frost', 16, { vy: -0.3 })); }
    if (!p.moving && p.state === 'walk' && !p.swimming) p.stillT = (p.stillT || 0) + 1; else p.stillT = 0;
    if (p.stillT >= (w.blizzard ? WX.STILL_BLIZZARD : WX.STILL)) {
      p.stillT = 0; p.chillT = WX.CHILL; HH.sfx && HH.sfx('freeze');
      if (!s.flags['wx:chill']) { s.flags['wx:chill'] = 1; Gm.say('THE COLD SETS IN. YOU ARE SLOWED UNTIL IT PASSES.', { wait: false, hold: 140 }); }
    }
  } else { p.chillT = 0; p.stillT = 0; }
  // falling embers
  if (w.embers && (s.frames % WX.EMBER_EVERY) === 0 && !(Gm.room.screen && Gm.room.screen.info && Gm.room.screen.info.town)) {
    for (let k = 0; k < 6; k++) {
      const x = Math.round(p.x + 8 + (rnd() - 0.5) * 96), y = Math.round(p.y + 8 + (rnd() - 0.5) * 72);
      const ch = Gm.room.get(Math.floor(x / 16), Math.floor(y / 16));
      if (x < 16 || y < 16 || x > 240 || y > 160 || ch === null || HH.world.tt(ch).solid) continue;
      Gm.spawn(new Ember(x, y)); break;
    }
  }
};
WX.byDoor = function (p) {
  const room = Gm.room, cx = p.x + 8, cy = p.y + 12;
  for (let ty = Math.floor(cy / 16) - 2; ty <= Math.floor(cy / 16) + 2; ty++) for (let tx = Math.floor(cx / 16) - 2; tx <= Math.floor(cx / 16) + 2; tx++) {
    const ch = room.get(tx, ty);
    if (ch !== null && (HH.world.tt(ch).trig || ch === 'd' || (room.kind === 'ow' && Gm.doorAt && Gm.doorAt(tx, ty))) && Math.abs(tx * 16 + 8 - cx) < 24 && Math.abs(ty * 16 + 8 - cy) < 24) return true;
  }
  return false;
};
// chilled: slower on foot
const walk0 = HH.Player.prototype.walk;
HH.Player.prototype.walk = function (room, dx, dy, speed) {
  if (this === Gm.player && this.chillT > 0) speed *= WX.CHILL_SPEED;
  return walk0.call(this, room, dx, dy, speed);
};

// ---------- arrows and the boomerang ----------
WX.FIZZLE = 20;
const pr = HH.Projectile.prototype, prUpd0 = pr.update;
pr.update = function () {
  const was = this.dead;
  prUpd0.apply(this, arguments);
  const w = WX.at();
  if (!w || this.kind !== 'arrow') return;
  // a shock arrow that comes down on the ground in a downpour runs through the puddles
  if (!was && this.dead && this.el === 'shock' && w.heavy) WX.puddle(this.x + 8, this.y + 8);
  if (this.dead) return;
  if (this.el === 'fire' && w.heavy && this.t >= WX.FIZZLE) {
    this.el = null; this.pal = 'brown'; this.hdDraw = null;
    HH.puff(this.x, this.y); HH.sfx && HH.sfx('fill');
  }
  const drift = WX.push(w) + w.sand * 0.6;
  if (drift > 0.02) this.x += drift;
};
const B = IT.Boomerang.prototype, bUpd0 = B.update;
B.update = function () {
  bUpd0.apply(this, arguments);
  if (this.dead || this.back) return;
  const push = WX.push();
  if (push > 0.02) this.x += push; // the throw curves with the gust
};
// a shock pod in a downpour
const after0 = PD.after;
PD.after = function (el, cx, cy, big) {
  after0.apply(this, arguments);
  const w = WX.at();
  if (el === 'shock' && w && w.heavy) WX.puddle(cx, cy);
};

// ---------- shock through puddles ----------
WX.PUDDLE_R = 36;
const SHOCK_SRC = { owner: 'player', el: 'shock', world: true };
WX.puddle = function (x, y) {
  if (Gm.ents.some(e => e instanceof Puddle && !e.dead && Math.hypot(e.cx0 - x, e.cy0 - y) < 12)) return null;
  return Gm.spawn(new Puddle(x, y));
};
class Puddle extends HH.Ent {
  constructor(x, y) {
    super(x - 8, y - 8); this.cx0 = x; this.cy0 = y; this.drawBelow = true; this.itemKind = 'puddle';
    HH.sfx && HH.sfx('zap');
    const r = WX.PUDDLE_R;
    for (const e of Gm.ents.slice()) if (e.isEnemy && !e.dead && !e.flying && e.hittable() && Math.hypot(e.cx() - x, e.cy() - y) < r) e.hit(1, 0, 0, 'shock', SHOCK_SRC);
    const p = Gm.player, b = p && p.hitbox();
    if (b && HS() && !(p.airborne && p.airborne()) && Gm.s.hp > 0 && Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < r) HS().inflict('shock');
  }
  update() { this.t++; if (this.t >= 30) this.dead = true; }
  draw(ctx, ox, oy) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + this.t * 0.05, d = 10 + (k & 1) * 14;
      G.draw(ctx, 'stzap' + ((k + (this.t >> 2)) & 1), Math.round(this.cx0 + Math.cos(a) * d - 4 + ox), Math.round(this.cy0 + Math.sin(a) * d * 0.7 - 4 + oy), 'el_shock');
    }
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB.shock;
    api.D('glow', this.cx0 + ox, this.cy0 + oy, { add: 1, sx: 1.8, sy: 1.3, r: c[0], g: c[1], b: c[2], a: 0.5 * (1 - this.t / 30) });
    base();
  }
}
WX.Puddle = Puddle;

// ---------- an ember falling where its shadow shows ----------
WX.EMBER_FALL = 40;
class Ember extends HH.Ent {
  constructor(x, y) { super(x - 8, y - 8); this.cx0 = x; this.cy0 = y; this.drawAbove = true; this.itemKind = 'ember'; }
  update() {
    this.t++;
    if (this.t < WX.EMBER_FALL) return;
    this.dead = true;
    const x = this.cx0, y = this.cy0;
    HH.sfx && HH.sfx('burn');
    Gm.spawn(new HH.Effect(x - 8, y - 8, 'blast0', 'el_fire', 10));
    const p = Gm.player, b = p && p.hitbox();
    if (b && HS() && !(p.airborne && p.airborne()) && Gm.s.hp > 0 && Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < 12 && !HS().has('fire')) HS().inflict('fire');
    for (const e of Gm.ents.slice()) if (e.isEnemy && !e.dead && !e.flying && e.hittable() && Math.hypot(e.cx() - x, e.cy() - y) < 14) e.hit(1, 0, 0, 'fire', { owner: 'player', el: 'fire', world: true });
    if (HH.worldel) HH.worldel.touch('fire', Math.floor(x / 16), Math.floor(y / 16));
    PD.igniteNear(x, y, 10);
  }
  draw(ctx, ox, oy) {
    const k = this.t / WX.EMBER_FALL, r = 2 + Math.round(k * 4);
    G.fillRect(ctx, Math.round(this.cx0 - r + ox), Math.round(this.cy0 - 1 + oy), r * 2, 2 + (k > 0.5 ? 1 : 0), 'k');
    G.draw(ctx, 'stflame' + ((this.t >> 2) & 1), Math.round(this.cx0 - 4 + ox), Math.round(this.cy0 - 4 - (1 - k) * 60 + oy), 'el_fire');
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB.fire, k = this.t / WX.EMBER_FALL;
    api.D('glow', this.cx0 + ox, this.cy0 - (1 - k) * 60 + oy, { add: 1, sx: 0.5, sy: 0.5, r: c[0], g: c[1], b: c[2], a: 0.8 });
    base();
  }
}
WX.Ember = Ember;

// ---------- the look ----------
// Ultra's own air follows the storms (read by 35_hd_fx.js): its particle amounts per place
WX.fx = function (biome) {
  const B = WX.BIOME[biome];
  if (!Gm.s || (!B && !WX.called(biome))) return null;
  const room = { kind: 'ow', screen: { biome } }, w = WX.at(room), kc = w.called || 0, k = w.k0;
  const out = {};
  if (kc) { out.rain = kc * 1.5; if (!B) return out; }
  if (biome === 'graveyard') out.rain = 1.2 + k * 1.4;
  if (biome === 'swamp') out.rain = 0.35 + k * 1.4;
  if (biome === 'lake') { out.rain = Math.max(out.rain || 0, k * 1.5); out.gust = 0.4 + k * 0.8; }
  if (biome === 'desert') out.sand = (1 + k * 3) * (1 - kc);
  if (biome === 'summit') { out.snow = 2 + k * 3; out.gust = 0.8 + k * 0.8; }
  if (biome === 'highland') out.gust = 1 + k * 0.8;
  if (biome === 'volcano') out.embers = (1.4 + k * 2) * (1 - kc);
  return out;
};
const ultra = () => !!(HH.hd && HH.hd.drawn && HH.hd.isUltra);
const hash = (i) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Classic, Modern and Blocky: a few particles over the play area (purely drawing)
WX.drawAir = function (ctx, hy, w) {
  const t = HH.frame || 0;
  const n = (base) => Math.round(base), a0 = ctx.globalAlpha === undefined ? 1 : ctx.globalAlpha;
  if (w.rain) {
    const cnt = n(w.heavy ? 70 : 28);
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < cnt; i++) {
      const sp = 5 + hash(i) * 3, x = ((hash(i + 99) * 300 + t * 1.2) % 300) - 22, y = ((hash(i + 7) * 200 + t * sp) % 200) - 12;
      G.fillRect(ctx, Math.round(x), Math.round(y + hy), 1, w.heavy ? 5 : 4, 'b1');
    }
  }
  if (w.cold) {
    const cnt = n(w.blizzard ? 60 : 24);
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < cnt; i++) {
      const x = ((hash(i + 3) * 290 + t * (0.3 + w.wind * 1.5) + Math.sin(t * 0.03 + i) * 6) % 290) - 16, y = ((hash(i + 51) * 196 + t * (0.6 + hash(i) * 0.5)) % 196) - 10;
      G.fillRect(ctx, Math.round(x), Math.round(y + hy), hash(i + 5) > 0.6 ? 2 : 1, hash(i + 5) > 0.6 ? 2 : 1, 'w');
    }
  }
  if (w.biome === 'desert' && !(w.called > 0.5)) {
    const cnt = n(6 + w.sand * 50);
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < cnt; i++) {
      const sp = 3 + hash(i) * 3 + w.sand * 2, x = ((hash(i + 11) * 320 + t * sp) % 320) - 32, y = hash(i + 17) * 176;
      G.fillRect(ctx, Math.round(x), Math.round(y + hy), 5 + Math.round(hash(i + 2) * 4), 1, 's1');
    }
  }
  if (w.heat) {
    const cnt = n(w.embers ? 30 : 12);
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < cnt; i++) {
      const x = (hash(i + 21) * 256 + Math.sin(t * 0.05 + i) * 4), y = 176 - ((hash(i + 29) * 190 + t * (0.5 + hash(i) * 0.6)) % 190);
      G.fillRect(ctx, Math.round(x), Math.round(y + hy), 1, 1, hash(i) > 0.5 ? 'o1' : 'y2');
    }
  }
  // gust lines while a gust blows
  const g = w.wind ? WX.gust() : 0;
  if (g > 0.25) {
    ctx.globalAlpha = Math.min(0.6, g * w.wind);
    for (let i = 0; i < 6; i++) {
      const x = ((hash(i + 61) * 300 + t * 6) % 300) - 40, y = 12 + hash(i + 67) * 150;
      G.fillRect(ctx, Math.round(x), Math.round(y + hy), 18 + Math.round(hash(i) * 14), 1, 'w');
    }
  }
  ctx.globalAlpha = a0;
};
// the sandstorm's circle of sight (every mode); Blocky's in 8x8 blocks
WX.SIGHT = 56;
WX.drawSight = function (ctx, hy, w) {
  const p = Gm.player, k = w.sand;
  if (!p || k <= 0) return;
  const cx = p.x + 8, cy = p.y + 8, r = Math.round(WX.SIGHT + (1 - k) * 220);
  if (HH.blocky && HH.blocky.on) {
    for (let by = 0; by < 22; by++) for (let bx = 0; bx < 32; bx++) {
      const d = Math.hypot(bx * 8 + 4 - cx, by * 8 + 4 - cy);
      if (d > r + 8) G.fillRect(ctx, bx * 8, by * 8 + hy, 8, 8, 's3');
      else if (d > r - 4 && ((bx + by) & 1)) G.fillRect(ctx, bx * 8, by * 8 + hy, 8, 8, 's3');
    }
    return;
  }
  const gr = ctx.createRadialGradient(cx, cy + hy, Math.max(1, r - 18), cx, cy + hy, r + 14);
  gr.addColorStop(0, 'rgba(150,112,64,0)'); gr.addColorStop(1, 'rgba(150,112,64,' + (0.97 * Math.min(1, k * 1.2)).toFixed(3) + ')');
  ctx.save(); ctx.fillStyle = gr; ctx.fillRect(0, hy, 256, 176); ctx.restore();
};
const overlay0 = Gm.drawOverlay;
Gm.drawOverlay = function (ctx, hy) {
  const w = !Gm.scroll && !Gm.transition ? WX.at() : null;
  if (w) {
    if (!ultra()) WX.drawAir(ctx, hy, w);
    WX.drawSight(ctx, hy, w);
  }
  if (overlay0) overlay0.apply(this, arguments);
};

})(globalThis.HH = globalThis.HH || {});

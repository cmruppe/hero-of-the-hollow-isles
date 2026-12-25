// Critters: cats and dogs in the towns, and wild animals by region on screens with no foes or
// once a screen's foes are beaten. They are only for fun: never hurt, never hurting, never solid,
// never saved. Face one and press A to pet it (hearts and a happy face); birds fly off instead.
// They use their own random numbers, so the quest, the game's dice and the solver never see them.
// The art is in 26_critters_art.js (Classic, Blocky) and 39_hd_critters.js (Modern, Ultra).
(function (HH) {
'use strict';
const Gm = HH.game, CR = HH.critters = {};
const A = () => HH.critterArt;
let r = HH.rng(HH.hash('critters'));
CR.reseed = (s) => { r = HH.rng(HH.hash('critters:' + s)); };

// who lives where: [kind, palette, weight]
CR.WILD = {
  meadow: [['rabbit', 'bunny', 3], ['bird', 'robin', 2], ['bird', 'bluebird', 2], ['squirrel', 'squirrel', 1], ['deer', 'deer', 1], ['horse', 'horse', 1], ['horse', 'greyhorse', 1]],
  forest: [['squirrel', 'squirrel', 3], ['rabbit', 'bunny', 2], ['bird', 'bluebird', 2], ['deer', 'deer', 2], ['owl', 'owl', 1]],
  highland: [['goat', 'goat', 3], ['marmot', 'marmot', 3], ['elk', 'elk', 1], ['yak', 'yak', 1], ['bird', 'robin', 1]],
  graveyard: [['owl', 'owl', 3], ['cat', 'blackcat', 2], ['horse', 'blackhorse', 1], ['bird', 'robin', 1]],
  lake: [['duck', 'whiteduck', 2], ['duck', 'brownduck', 2], ['frog', 'frog', 2], ['turtle', 'turtle', 2], ['gull', 'gull', 2], ['buffalo', 'buffalo', 1]],
  desert: [['lizard', 'gecko', 3], ['fennec', 'fennec', 3], ['camel', 'camel', 1]],
  volcano: [['newt', 'newt', 3], ['lizard', 'gecko', 1]],
  summit: [['hare', 'snowhare', 3], ['goat', 'goat', 2], ['marmot', 'marmot', 1], ['elk', 'elk', 1], ['yak', 'yak', 1]],
  swamp: [['frog', 'frog', 3], ['turtle', 'turtle', 2], ['duck', 'brownduck', 2], ['buffalo', 'buffalo', 1]],
};
CR.TOWN = [['cat', 'tabby', 3], ['cat', 'greycat', 2], ['cat', 'blackcat', 1], ['dog', 'hound', 2], ['dog', 'whitedog', 2]];
// how each kind moves: speed, steps (hops) or walks, flies off when the hero comes near
const WAYS = {
  cat: { sp: 0.35, rest: 120 }, dog: { sp: 0.5, rest: 70, follow: 1 },
  rabbit: { sp: 0.8, hop: 1, rest: 90 }, hare: { sp: 0.8, hop: 1, rest: 90 }, frog: { sp: 0.7, hop: 1, rest: 120 },
  squirrel: { sp: 0.7, hop: 1, rest: 80 }, marmot: { sp: 0.4, rest: 150 },
  bird: { sp: 0.4, hop: 1, rest: 50, fly: 1 }, gull: { sp: 0.4, rest: 60, fly: 1 }, owl: { sp: 0, rest: 999 },
  duck: { sp: 0.3, rest: 90 }, turtle: { sp: 0.15, rest: 160 }, lizard: { sp: 0.6, rest: 100 }, newt: { sp: 0.3, rest: 130 },
  fennec: { sp: 0.5, rest: 90 }, goat: { sp: 0.3, rest: 120 }, deer: { sp: 0.35, rest: 140 }, elk: { sp: 0.3, rest: 160 }, horse: { sp: 0.35, rest: 140 },
  camel: { sp: 0.3, rest: 160 }, yak: { sp: 0.25, rest: 170 }, buffalo: { sp: 0.25, rest: 170 },
};
CR.WAYS = WAYS;

class Critter extends HH.Npc {
  constructor(kind, pal, x, y) {
    super(x, y, '', 'an_' + pal);
    this.kind = kind; this.cpal = pal; this.critter = true; this.way = WAYS[kind] || WAYS.cat;
    this.dir = r() < 0.5 ? 'left' : 'right'; this.flip = this.dir === 'left';
    this.rest = 20 + r.int(this.way.rest); this.goal = null; this.happy = 0; this.hearts = []; this.flying = 0; this.moving = false;
    const K = A().KINDS[kind]; this.sw = K.w; this.sh = K.h;
  }
  box() { return { x: this.x + 2, y: this.y + 4, w: 12, h: 12 }; }
  free(x, y) { return x >= 8 && y >= 8 && x <= 232 && y <= 152 && !HH.world.boxSolid(Gm.room, x + 3, y + 8, 10, 8); }
  update() {
    this.t++;
    for (const h of this.hearts) h.t++;
    this.hearts = this.hearts.filter(h => h.t < 50);
    if (this.rearT > 0) { // a spooked mount rears, then bolts (86_mounts.js)
      this.rearT--; this.moving = false;
      if (!this.rearT && this.boltDir) { this.leaving = this.boltDir; this.bolt = true; }
      return;
    }
    if (this.flying) { // off into the sky, flapping
      this.flying++; this.x += this.flip ? -1.2 : 1.2; this.y -= 1.1;
      if (this.y < -30 || this.x < -30 || this.x > 270) this.dead = true;
      return;
    }
    if (this.leaving) { // walks off the screen (foes came back, or it is done here)
      this.step(this.leaving[0], this.leaving[1], this.bolt ? 2.2 : 0.8, true);
      if (this.x < -24 || this.x > 264 || this.y < -24 || this.y > 184) this.dead = true;
      return;
    }
    if (this.arriving) { // walks (or flies) in from the edge to its spot
      const a = this.arriving, ax = a.x - this.x, ay = a.y - this.y, d = Math.hypot(ax, ay);
      if (d < 1.2) { this.arriving = null; this.rest = 40; this.moving = false; } else this.step(ax / d, ay / d, Math.max(this.tame ? 0.9 : 0.5, this.way.sp), true);
      return;
    }
    if (this.happy > 0) { this.happy--; this.moving = false; return; }
    const p = Gm.player, dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy);
    if (this.way.fly && d < 26) { this.flying = 1; this.flip = dx > 0; HH.sfx && HH.sfx('swoop'); return; }
    if (d < 22 && !this.way.fly) { this.moving = false; this.flip = dx < 0; return; } // stays to be petted
    if (this.way.follow && d < 60 && d > 26 && (this.t & 1)) { this.step(Math.sign(dx), Math.sign(dy), this.way.sp * 0.8); return; }
    if (this.rest > 0) { this.rest--; this.moving = false; return; }
    if (!this.goal) {
      const a = r() * Math.PI * 2, n = 16 + r.int(40);
      this.goal = { x: this.x + Math.cos(a) * n, y: this.y + Math.sin(a) * n, t: 0 };
    }
    const g = this.goal, gx = g.x - this.x, gy = g.y - this.y;
    g.t++;
    const hopNow = !this.way.hop || ((this.t >> 4) & 1);
    if (Math.hypot(gx, gy) < 1 || g.t > 240 || !this.way.sp) { this.goal = null; this.rest = 30 + r.int(this.way.rest); this.moving = false; return; }
    if (hopNow) { if (!this.step(gx / Math.hypot(gx, gy), gy / Math.hypot(gx, gy), this.way.sp)) { this.goal = null; this.rest = 20 + r.int(40); } }
    else this.moving = false;
  }
  step(ux, uy, sp, any) {
    const nx = this.x + ux * sp, ny = this.y + uy * sp;
    if (ux) this.flip = ux < 0;
    this.moving = true;
    if (any || this.free(nx, ny)) { this.x = nx; this.y = ny; return true; }
    if (this.free(nx, this.y)) { this.x = nx; return true; }
    if (this.free(this.x, ny)) { this.y = ny; return true; }
    this.moving = false; return false;
  }
  frame() {
    if (this.happy > 0) return 2;
    if (this.flying) return (this.flying >> 2) & 1;
    if (this.moving) return (this.t >> (this.way.hop ? 3 : 4)) & 1;
    if ((this.kind === 'bird' || this.kind === 'gull' || this.kind === 'duck') && ((this.t >> 5) % 5 === 0)) return 1; // a peck now and then
    return 0;
  }
  pet() {
    const p = Gm.player;
    this.happy = 80; this.flip = p.x < this.x; this.goal = null; this.rest = 60;
    this.hearts.push({ t: 0, dx: -3 }, { t: -14, dx: 4 });
    HH.sfx && HH.sfx('pet');
    CR.petted = (CR.petted || 0) + 1;
  }
  draw(ctx, ox, oy) {
    // a horse, deer or elk rearing, or galloping off, uses the riding art (27_mounts_art.js)
    const MA = HH.mountArt, big = MA && MA.KINDS[this.kind] && (this.rearT > 0 || (this.bolt && this.moving));
    const name = big ? MA.spr(this.kind, this.rearT > 0 ? 'r' : (this.t >> 3) & 1 ? 'gb' : 'ga', this.cpal) : A().spr(this.kind, this.cpal, this.frame());
    const s = big && HH.gfx.SPR[name], w = s ? s.w : this.sw, h = s ? s.h : this.sh;
    const x = this.x + 8 - w / 2 + ox, y = this.y + 16 - h + oy;
    HH.gfx.draw(ctx, name, x, y, this.pal, this.flip);
    for (const h of this.hearts) if (h.t >= 0) HH.gfx.draw(ctx, 'an_heart', this.x + 4 + h.dx + Math.sin(h.t * 0.25) * 1.5 + ox, y - 4 - h.t * 0.4, 'heart'); // y has oy already
  }
}
CR.Critter = Critter;

// the one the hero faces, close enough to pet (not a bird on the wing)
CR.facing = function () {
  if (!Gm.ents || Gm.area !== 'ow') return null;
  const p = Gm.player, hb = p.hitbox(), [dx, dy] = HH.DIRS[p.dir];
  const reach = { x: hb.x - 4 + dx * 10, y: hb.y - 4 + dy * 10, w: hb.w + 8, h: hb.h + 8 };
  let best = null, bd = 1e9;
  for (const e of Gm.ents) {
    if (!e.critter || e.dead || e.flying || e.leaving || e.arriving || !HH.overlap(reach, e.box())) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
};
// A pressed (70_player.js): pet whatever the hero faces; true if it did
// a horse, deer or elk still showing its hearts is climbed on instead (86_mounts.js)
CR.tryPet = function () {
  const c = CR.facing(); if (!c) return false;
  if (c.happy > 0 && HH.mounts && HH.mounts.canRide(c)) { HH.mounts.mount(c); return true; }
  c.pet(); return true;
};

function pick(list) {
  let n = 0; for (const it of list) n += it[2];
  let k = r() * n;
  for (const it of list) { k -= it[2]; if (k < 0) return it; }
  return list[0];
}
// a free spot away from the hero, the doors and the edges
function spot(room, away) {
  const p = Gm.player, info = (room.screen && room.screen.info) || {}, doors = info.doors || [];
  const c = [];
  for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) {
    if (room.solidAt(tx, ty) || HH.world.tt(room.get(tx, ty)).trig) continue;
    if (doors.some(d => Math.abs(d.x - tx) <= 1 && Math.abs(d.y - ty) <= 1)) continue;
    if (Math.abs(tx * 16 - p.x) + Math.abs(ty * 16 - p.y) < (away || 48)) continue;
    if (Gm.ents.some(e => e.critter && Math.abs(e.x - tx * 16) < 20 && Math.abs(e.y - ty * 16) < 20)) continue;
    c.push([tx, ty]);
  }
  return c.length ? c[r.int(c.length)] : null;
}
const biomeOf = (room) => room && room.screen && room.screen.biome;
const foesHere = () => Gm.ents.some(e => e.isEnemy && !e.dead);
const sleepersHere = (room) => (room.sleepers || []).some(s => room.get(s.tx, s.ty) === 'Y');
CR.place = function (kind, pal, tx, ty) { return Gm.spawn(new Critter(kind, pal, tx * 16, ty * 16)); };

// on entering an overworld screen: townsfolk's pets, or the wild ones where no foes are
CR.off = false; // tests and the route bot may turn them off
// (on the first tick after, so every other module has placed its foes and things first)
CR.enter = function (room) {
  CR.room = room; CR.clearT = 0; CR.came = false; CR.pending = true;
  // a spooked mount waits for this screen's foes to fall, a parked one by its door: leave the screen and they are gone
  const here = (o) => o && room && room.kind === 'ow' && (o.sx !== room.sx || o.sy !== room.sy);
  if (here(CR.waiting)) CR.waiting = null;
  if (here(CR.parked)) CR.parked = null;
};
// the animal left by a door comes back into view with the screen (86_mounts.js)
CR.unpark = function (room) {
  const k = CR.parked;
  if (!k || room.kind !== 'ow' || k.sx !== room.sx || k.sy !== room.sy) return;
  CR.parked = null;
  const c = Gm.spawn(new Critter(k.kind, k.pal, k.x, k.y)); c.tame = true; c.rest = 120; c.flip = k.flip;
};
// the screen a quest opens on: kept clear of animals
CR.opening = (room) => !!(Gm.Q && Gm.Q.start && room.sx === Gm.Q.start.sx && room.sy === Gm.Q.start.sy);
CR.arrive = function (room) {
  if (CR.off || !room || room.kind !== 'ow' || !Gm.s || CR.opening(room)) return;
  const sc = room.screen, info = (sc && sc.info) || {};
  if ((sc && sc.enemies && sc.enemies.length) || (Gm.Q.wardenAt && Gm.Q.wardenAt(room.sx, room.sy))) return;
  if (foesHere() || sleepersHere(room)) return;
  const town = !!info.town, list = town ? CR.TOWN : CR.WILD[biomeOf(room)];
  if (!list) return;
  // not every quiet screen: about two in three, one to three animals (towns: two or three pets)
  if (!town && r() < 0.35) return;
  const n = town ? 2 + r.int(2) : 1 + r.int(3);
  for (let i = 0; i < n; i++) { const [k, pal] = pick(list), at = spot(room); if (at) CR.place(k, pal, at[0], at[1]); }
};
// a screen's foes all beaten: a second and a half later one or two animals may wander in
CR.tick = function () {
  const room = Gm.room;
  if (CR.off || !room || room !== CR.room || room.kind !== 'ow' || Gm.scroll || Gm.transition) return;
  if (CR.pending) { CR.pending = false; CR.unpark(room); CR.arrive(room); }
  const crit = Gm.ents.filter(e => e.critter && !e.dead);
  if (foesHere()) { for (const c of crit) if (!c.leaving && !c.flying && !c.tame && !(c.rearT > 0)) { if (c.way.fly) c.flying = 1; else c.leaving = [c.x < 120 ? -1 : 1, 0]; } return; }
  // the spooked mount comes back once every foe here is beaten, from the edge it ran to
  const w = CR.waiting;
  if (w && w.sx === room.sx && w.sy === room.sy && !crit.some(c => c.leaving)) {
    CR.waiting = null;
    const at = spot(room, 40) || [7, 5], c = CR.place(w.kind, w.pal, at[0], at[1]);
    c.tame = true; c.arriving = { x: at[0] * 16, y: at[1] * 16 };
    if (w.edge[0]) { c.x = w.edge[0] < 0 ? -24 : 256; c.flip = w.edge[0] > 0; } else c.y = w.edge[1] < 0 ? -30 : 184;
  }
  const sc = room.screen;
  if (CR.came || !sc || !sc.enemies || !sc.enemies.length || sleepersHere(room) || CR.opening(room)) return;
  if (++CR.clearT < 90) return;
  CR.came = true;
  const list = CR.WILD[biomeOf(room)];
  if (!list || r() < 0.3) return;
  const n = 1 + r.int(2);
  for (let i = 0; i < n; i++) {
    const [k, pal] = pick(list), at = spot(room, 64);
    if (!at) continue;
    const c = CR.place(k, pal, at[0], at[1]);
    // it walks in from the nearer side edge
    const fromLeft = at[0] < 8; c.arriving = { x: at[0] * 16, y: at[1] * 16 }; c.x = fromLeft ? -16 : 256; c.flip = !fromLeft;
    if (c.way.fly) c.y = -20;
  }
};

const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) { enter0(room); CR.enter(room); };
const tick0 = Gm.areaTick;
Gm.areaTick = function () { if (tick0) tick0(); CR.tick(); };
})(globalThis.HH = globalThis.HH || {});

// Elements in the world (E3c, see PLAN_ELEMENTS.md).
//  - Dry grass (some meadow, highland and desert screens): fire lights it, it spreads tuft to tuft
//    and burns out to scorched ground. Burning grass sets foes and the hero alight.
//  - Shock in water runs through the whole pool: every foe in it is struck, and a swimming hero is
//    stunned (a shock in water does double damage, 89_herostatus.js).
//  - Swamp pools are foul (HS.foul): swimming in one poisons the hero, and does not wash.
//  - Frost vents (some summit screens) blow a cold puff from a rock every few seconds: what stands in
//    it freezes, and water it reaches freezes over.
//  - Frost freezes water into ice the hero can walk on, for 6 s (arrows, pods, the boomerang, an
//    oiled blade, a vent). Only a pond inside one screen, and only where the ice joins no two pieces
//    of land that are not already joined: never a way past a gate (the ladder, the raft, the fins).
//    When it melts, a hero on it drops back to dry ground (or swims, with the fins); a foe drowns.
//    Fire melts it at once.
//  - Embers (some volcano screens) flare now and then: standing in a flare sets the hero alight.
//    Frost puts them out for the visit.
// What each element does to a tile: WE.touch(el, tx, ty). Arrows (the hero's and foes'), pod blasts,
// the boomerang's carried element, an oiled blade and anything that burns (Gm.burnAt) all call it.
// Where grass, vents and embers lie comes from a fixed rule on the screen, the same every time.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, EL = HH.elements, G = HH.gfx, W = HH.world, PD = HH.pods, SR = HH.sources;
if (!EL || !PD || !SR) return;
const WE = HH.worldel = {};
const HS = () => HH.herostatus;
const hash = (...xs) => { let h = 2166136261; for (const ch of xs.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const idx = (tx, ty) => ty * 16 + tx;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const lava = (room) => !!(HS() && HS().lava(room));

// ---------- ice over water: the room reads it as floor, drawing still sees water under it ----------
W.TT['@'] = { k: 'ice', floe: 1 };
const RP = W.Room.prototype, get0 = RP.get;
RP.raw = get0;
// a tile changed (a bush burned, a wall blown): the ponds and the pieces of land are worked out again
const set0 = RP.set;
RP.set = function () { this.ponds = null; this.landComp = null; return set0.apply(this, arguments); };
RP.get = function (tx, ty) {
  const ch = get0.call(this, tx, ty);
  return ch !== null && this.ice && this.ice.has(ty * 16 + tx) ? '@' : ch;
};

// ---------- where things lie ----------
WE.GRASS = { meadow: 4, highland: 3, desert: 3 }; // one screen in this many
WE.VENTS = { summit: 2 };
WE.EMBERS = { volcano: 2 };
const plainScreen = (room) => {
  if (!room || room.kind !== 'ow' || !Gm.Q) return null;
  const sc = room.screen, info = sc && sc.info;
  if (!info || info.town || (Gm.Q.wardenAt && Gm.Q.wardenAt(room.sx, room.sy))) return null;
  return sc.biome || info.biome;
};
const open = (room, tx, ty) => { const ch = room.raw(tx, ty); return ch !== null && !W.tt(ch).solid; };
// open ground away from doors, stairs and water: a patch of n tiles grown from one, or null
function patch(room, h, n) {
  const ok = (tx, ty) => {
    if (tx < 2 || tx > 13 || ty < 2 || ty > 8) return false;
    const ch = room.raw(tx, ty);
    if (ch !== '.' && ch !== ',') return false;
    if (room.source && room.source.tx === tx && room.source.ty === ty) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = room.raw(tx + dx, ty + dy); if (c !== null && (W.tt(c).trig || W.tt(c).water)) return false; }
    return true;
  };
  const cand = [];
  for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) if (ok(tx, ty)) cand.push([tx, ty]);
  if (!cand.length) return null;
  const out = [cand[h % cand.length]], seen = new Set([idx(...out[0])]);
  for (let i = 0; i < out.length && out.length < n; i++) {
    const [x, y] = out[i];
    for (let k = 0; k < 4 && out.length < n; k++) {
      const [dx, dy] = N4[(k + (h >>> (i + 3))) & 3], nx = x + dx, ny = y + dy;
      if (!seen.has(idx(nx, ny)) && ok(nx, ny)) { seen.add(idx(nx, ny)); out.push([nx, ny]); }
    }
  }
  return out;
}
WE.grassFor = function (room) {
  const b = plainScreen(room), every = WE.GRASS[b];
  if (!every) return null;
  const h = hash('grass', Gm.Q.id || '', Gm.Q.seed || Gm.Q.code || '', room.sx, room.sy);
  if (h % every) return null;
  return patch(room, h >>> 4, 4 + ((h >>> 12) % 4));
};
WE.embersFor = function (room) {
  const b = plainScreen(room), every = WE.EMBERS[b];
  if (!every) return null;
  const h = hash('embers', Gm.Q.id || '', Gm.Q.seed || Gm.Q.code || '', room.sx, room.sy);
  if (h % every) return null;
  return patch(room, h >>> 4, 2 + ((h >>> 12) % 3));
};
// a vent in a rock with open ground beside it: { tx, ty, dx, dy } blowing toward (tx+dx, ty+dy)
WE.ventFor = function (room) {
  const b = plainScreen(room), every = WE.VENTS[b];
  if (!every) return null;
  const h = hash('vent', Gm.Q.id || '', Gm.Q.seed || Gm.Q.code || '', room.sx, room.sy);
  if (h % every) return null;
  const spots = [];
  for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) {
    if (room.raw(tx, ty) !== 'R' || (room.source && room.source.tx === tx && room.source.ty === ty)) continue;
    for (const [dx, dy] of N4) if (open(room, tx + dx, ty + dy) && !W.tt(room.raw(tx + dx, ty + dy)).trig) { spots.push({ tx, ty, dx, dy }); break; }
  }
  return spots.length ? spots[(h >>> 8) % spots.length] : null;
};
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.apply(this, arguments);
  room.ice = null; room.ponds = null; room.landComp = null;
  const g = WE.grassFor(room);
  room.grass = g ? new Map(g.map(([x, y]) => [idx(x, y), { s: 0, t: 0 }])) : null;
  const em = WE.embersFor(room);
  room.embers = em ? new Map(em.map(([x, y]) => [idx(x, y), { out: false }])) : null;
  room.vent = WE.ventFor(room);
  if (room.grass || room.embers || room.vent) Gm.spawn(new WorldFx(room));
};

// ---------- the ice ----------
WE.ICE_T = 360; // 6 s
WE.MELT_WARN = 60;
// the pond under (tx, ty): its tiles, and whether it may freeze
WE.pond = function (room, tx, ty) {
  const ch = room.raw(tx, ty);
  if (ch === null || !W.tt(ch).water || lava(room)) return null;
  const ponds = room.ponds || (room.ponds = new Map());
  if (ponds.has(idx(tx, ty))) return ponds.get(idx(tx, ty));
  const tiles = [], seen = new Set([idx(tx, ty)]), q = [[tx, ty]];
  let ok = true;
  while (q.length) {
    const [x, y] = q.pop();
    tiles.push(idx(x, y));
    if (room.raw(x, y) === 'l' || x === 0 || y === 0 || x === 15 || y === 10) ok = false; // a river gate, or out to the next screen
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy, c = room.raw(nx, ny);
      if (c === null || seen.has(idx(nx, ny)) || !W.tt(c).water) continue;
      seen.add(idx(nx, ny)); q.push([nx, ny]);
    }
  }
  // the land around it must already be one piece
  if (ok) {
    const comp = WE.land(room), around = new Set();
    for (const i of tiles) for (const [dx, dy] of N4) {
      const nx = (i % 16) + dx, ny = ((i / 16) | 0) + dy;
      if (nx < 0 || ny < 0 || nx > 15 || ny > 10) continue;
      const c = comp[idx(nx, ny)];
      if (c >= 0) around.add(c);
    }
    if (around.size > 1) ok = false;
  }
  const P = { tiles, ok };
  for (const i of tiles) ponds.set(i, P);
  return P;
};
// pieces of land: each open tile's piece number (-1 where it is not open)
WE.land = function (room) {
  if (room.landComp) return room.landComp;
  const comp = new Array(176).fill(-1);
  let n = 0;
  for (let i = 0; i < 176; i++) {
    if (comp[i] >= 0 || !open(room, i % 16, (i / 16) | 0)) continue;
    const q = [i]; comp[i] = n;
    while (q.length) {
      const j = q.pop(), x = j % 16, y = (j / 16) | 0;
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx > 15 || ny > 10 || comp[idx(nx, ny)] >= 0 || !open(room, nx, ny)) continue;
        comp[idx(nx, ny)] = n; q.push(idx(nx, ny));
      }
    }
    n++;
  }
  room.landComp = comp;
  return comp;
};
WE.canFreeze = function (room, tx, ty) { const P = WE.pond(room, tx, ty); return !!(P && P.ok); };
WE.frozen = (room, tx, ty) => !!(room && room.ice && room.ice.has(idx(tx, ty)));
WE.freeze = function (room, tx, ty) {
  if (!WE.canFreeze(room, tx, ty)) return false;
  const ice = room.ice || (room.ice = new Map()), fresh = !ice.has(idx(tx, ty));
  ice.set(idx(tx, ty), WE.ICE_T);
  if (fresh) HH.sfx && HH.sfx('freeze');
  if (!Gm.ents.some(e => e instanceof IceFx && !e.dead)) Gm.spawn(new IceFx());
  if (!Gm.s.flags.iceTold) { Gm.s.flags.iceTold = 1; Gm.say('THE WATER FROZE OVER. IT WILL NOT HOLD FOR LONG.', { wait: false, hold: 150 }); }
  return true;
};
WE.melt = function (room, tx, ty) {
  if (!WE.frozen(room, tx, ty)) return false;
  room.ice.set(idx(tx, ty), 1);
  return true;
};
// the ice gives way under whoever is on it
function drop(room, i) {
  const tx = i % 16, ty = (i / 16) | 0, p = Gm.player;
  if (p && !Gm.dying && !(p.airborne && p.airborne())) {
    const [fx, fy] = p.feetTile ? p.feetTile() : [Math.floor((p.x + 8) / 16), Math.floor((p.y + 12) / 16)];
    const fins = Gm.s.items.fins && Gm.area === 'ow';
    if (fx === tx && fy === ty && !fins) {
      HH.puff(p.x, p.y); HH.sfx && HH.sfx('splash');
      const back = p.safe || { x: 120, y: 120 };
      p.x = back.x; p.y = back.y;
      Gm.s.hp = Math.max(0, Gm.s.hp - 4); p.inv = 60;
      if (Gm.s.hp <= 0) Gm.die();
    }
  }
  for (const e of Gm.ents) {
    if (!e.isEnemy || e.dead || e.flying || EL.tough(e) || !e.hittable()) continue;
    if (Math.floor(e.cx() / 16) === tx && Math.floor(e.cy() / 16) === ty) { HH.sfx && HH.sfx('splash'); e.hp = 0; e.die(); }
  }
}
class IceFx extends HH.Ent {
  constructor() { super(0, 0); this.drawBelow = true; this.itemKind = 'ice'; }
  update() {
    this.t++;
    const room = Gm.room, ice = room && room.ice;
    if (!ice || !ice.size) { this.dead = true; return; }
    for (const [i, t] of [...ice]) {
      if (t <= 1) { ice.delete(i); drop(room, i); HH.puff((i % 16) * 16, ((i / 16) | 0) * 16); } else ice.set(i, t - 1);
    }
  }
  draw(ctx, ox, oy) {
    const ice = Gm.room && Gm.room.ice; if (!ice) return;
    for (const [i, t] of ice) {
      if (t < WE.MELT_WARN && (t & 4)) continue;
      const x = (i % 16) * 16 + ox, y = ((i / 16) | 0) * 16 + oy, pal = t < WE.MELT_WARN ? 'icethin' : 'icefloe', edge = G.PAL[pal][1];
      G.draw(ctx, 'icefloe', x, y, pal);
      // one sheet: a rim only where the ice ends
      if (!ice.has(i - 16)) G.fillRect(ctx, x, y, 16, 1, edge);
      if (!ice.has(i + 16)) G.fillRect(ctx, x, y + 15, 16, 1, edge);
      if (i % 16 === 0 || !ice.has(i - 1)) G.fillRect(ctx, x, y, 1, 16, edge);
      if (i % 16 === 15 || !ice.has(i + 1)) G.fillRect(ctx, x + 15, y, 1, 16, edge);
    }
  }
}
WE.IceFx = IceFx;

// ---------- shock through water ----------
WE.CHARGE_T = 40;
WE.electrify = function (room, tx, ty) {
  const ch = room.raw(tx, ty);
  if (ch === null || !W.tt(ch).water || lava(room) || WE.frozen(room, tx, ty)) return false;
  if (Gm.ents.some(e => e instanceof Charge && !e.dead && e.tiles.has(idx(tx, ty)))) return true;
  const tiles = new Set([idx(tx, ty)]), q = [[tx, ty]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy, c = room.raw(nx, ny);
      if (c === null || tiles.has(idx(nx, ny)) || !W.tt(c).water || WE.frozen(room, nx, ny)) continue;
      tiles.add(idx(nx, ny)); q.push([nx, ny]);
    }
  }
  Gm.spawn(new Charge(tiles));
  return true;
};
const SHOCK_SRC = { owner: 'player', el: 'shock', world: true };
class Charge extends HH.Ent {
  constructor(tiles) {
    super(0, 0); this.tiles = tiles; this.drawAbove = true; this.itemKind = 'charge';
    HH.sfx && HH.sfx('zap'); HH.input && HH.input.vibrate && HH.input.vibrate(30);
    const on = (x, y) => this.tiles.has(idx(Math.floor(x / 16), Math.floor(y / 16)));
    for (const e of Gm.ents.slice()) if (e.isEnemy && !e.dead && !e.flying && e.hittable() && on(e.cx(), e.cy())) e.hit(2, 0, 0, 'shock', SHOCK_SRC);
    const p = Gm.player, hs = HS();
    if (p && hs && p.swimming && on(p.x + 8, p.y + 12) && Gm.s.hp > 0) hs.inflict('shock');
  }
  update() { this.t++; if (this.t >= WE.CHARGE_T) this.dead = true; }
  draw(ctx, ox, oy) {
    let k = 0;
    for (const i of this.tiles) {
      if (((i + (this.t >> 2)) % 3) !== 0) continue;
      const j = (k++ + (this.t >> 1)) & 1;
      G.draw(ctx, 'stzap' + j, (i % 16) * 16 + 4 + ((i * 7) % 5) - 2 + ox, ((i / 16) | 0) * 16 + 4 + oy, 'el_shock');
    }
  }
  hdDraw(ox, oy, api, base) {
    const c = EL.RGB.shock, a = 0.5 * (1 - this.t / WE.CHARGE_T);
    for (const i of this.tiles) if (i % 2 === 0) api.D('glow', (i % 16) * 16 + 8 + ox, ((i / 16) | 0) * 16 + 8 + oy, { add: 1, sx: 0.7, sy: 0.7, r: c[0], g: c[1], b: c[2], a });
    base();
  }
}
WE.Charge = Charge;

// ---------- what an element does to a tile ----------
WE.touch = function (el, tx, ty) {
  const room = Gm.room;
  if (!room || tx < 0 || ty < 0 || tx > 15 || ty > 10) return false;
  const i = idx(tx, ty), g = room.grass && room.grass.get(i);
  if (el === 'fire') {
    if (g && g.s === 0) { g.s = 1; g.t = 0; HH.sfx && HH.sfx('burn'); return true; }
    return WE.melt(room, tx, ty);
  }
  if (el === 'frost') {
    const em = room.embers && room.embers.get(i);
    if (em && !em.out) { em.out = true; HH.puff(tx * 16, ty * 16); HH.sfx && HH.sfx('freeze'); return true; }
    if (g && g.s === 1) { g.s = 2; HH.puff(tx * 16, ty * 16); return true; }
    if (WE.frozen(room, tx, ty)) { room.ice.set(i, WE.ICE_T); return true; }
    return WE.freeze(room, tx, ty);
  }
  if (el === 'shock') return WE.electrify(room, tx, ty);
  return false;
};
WE.touchNear = function (el, cx, cy, r) {
  let any = false;
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (Math.hypot(tx * 16 + 8 - cx, ty * 16 + 8 - cy) >= r) continue;
    // shock runs into a pool once; frost freezes every water tile in reach
    if (WE.touch(el, tx, ty)) { any = true; if (el === 'shock') return true; }
  }
  return any;
};

// anything that burns a tile (candles, fire pods, a burning boomerang) lights grass and melts ice
const burn0 = Gm.burnAt;
Gm.burnAt = function (tx, ty) {
  WE.touch('fire', tx, ty);
  return burn0.apply(this, arguments);
};
// pods: frost freezes water and puts out embers in reach, shock runs into water in reach
const after0 = PD.after;
PD.after = function (el, cx, cy, big) {
  after0.apply(this, arguments);
  if (el === 'frost') WE.touchNear('frost', cx, cy, big ? 40 : 30);
  else if (el === 'shock') WE.touchNear('shock', cx, cy, big ? 36 : 26);
};
// arrows, the hero's and foes': each tile they fly over
const pr = HH.Projectile.prototype, prUpd0 = pr.update;
pr.update = function () {
  prUpd0.apply(this, arguments);
  if (this.dead || !this.el || this.kind !== 'arrow') return;
  const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16), k = idx(tx, ty);
  if (k === this.lastTile) return;
  this.lastTile = k;
  // a shock arrow gives itself to the water
  if (WE.touch(this.el, tx, ty) && this.el === 'shock') { this.dead = true; if (this.onEnd) this.onEnd(); }
};
// the boomerang's carried element goes into the first tile that takes it
const B = IT.Boomerang.prototype, bUpd0 = B.update;
B.update = function () {
  bUpd0.apply(this, arguments);
  if (this.dead || !this.el || this.el === 'poison') return;
  const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16);
  // over the source it caught from (lava, a crystal on a lake) it keeps what it caught
  if (SR.tileEl(Gm.room, tx, ty) === this.el) return;
  if (WE.touch(this.el, tx, ty)) this.el = null;
};
// an oiled blade (89_swordoil.js) swung over grass, water or embers
const touchS0 = Gm.swordTouch;
Gm.swordTouch = function (box) {
  if (touchS0) touchS0.apply(this, arguments);
  const o = HH.oils && HH.oils.on();
  if (!o || o.el === 'poison') return;
  const x0 = Math.floor(box.x / 16), x1 = Math.floor((box.x + box.w - 1) / 16), y0 = Math.floor(box.y / 16), y1 = Math.floor((box.y + box.h - 1) / 16);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (WE.touch(o.el, tx, ty) && o.el === 'shock') return;
};

// ---------- grass, embers and the vent, as one thing per screen ----------
WE.GRASS_SPREAD = 20; WE.GRASS_BURN = 90;
WE.EMBER_EVERY = 150; WE.EMBER_FLARE = 36;
WE.VENT_EVERY = 180; WE.VENT_PUFF = 45;
const inTile = (b, i) => { const x = b.x + b.w / 2, y = b.y + b.h / 2; return Math.floor(x / 16) + Math.floor(y / 16) * 16 === i; };
const heroOn = (i) => { const p = Gm.player; return !!(p && !Gm.dying && !(p.airborne && p.airborne()) && Gm.s.hp > 0 && inTile(p.hitbox(), i)); };
const FIRE_SRC = { owner: 'player', el: 'fire', world: true };
const FROST_SRC = { owner: 'player', el: 'frost', world: true };
class WorldFx extends HH.Ent {
  constructor(room) { super(0, 0); this.room = room; this.drawBelow = true; this.itemKind = 'worldfx'; this.hitT = new Map(); }
  update() {
    this.t++;
    const room = this.room;
    if (Gm.room !== room) { this.dead = true; return; }
    if (room.grass) this.grass(room);
    if (room.embers) this.embers(room);
    if (room.vent) this.vent(room);
  }
  // a foe takes the element once in a while it stays in it
  hitFoes(i, src, el) {
    for (const e of Gm.ents) {
      if (!e.isEnemy || e.dead || !e.hittable() || e.flying || !inTile(e.box(), i)) continue;
      if ((this.hitT.get(e) || -999) > this.t - 60 || (e.elSt && e.elSt.el === el)) continue;
      this.hitT.set(e, this.t);
      if (el === 'frost') { const a = EL.affOf(e.type, 'frost', e); EL.learn(e.type, 'frost'); if (a !== 'I') EL.inflict(e, 'frost', a); }
      else e.hit(1, 0, 0, el, src);
    }
  }
  grass(room) {
    for (const [i, g] of room.grass) {
      if (g.s !== 1) continue;
      g.t++;
      if (g.t === WE.GRASS_SPREAD) for (const [dx, dy] of N4) { const n = room.grass.get(i + dx + dy * 16); if (n && n.s === 0 && Math.abs((i % 16) - ((i + dx) % 16)) <= 1) { n.s = 1; n.t = 0; } }
      if (g.t >= WE.GRASS_BURN) { g.s = 2; continue; }
      this.hitFoes(i, FIRE_SRC, 'fire');
      if (heroOn(i) && HS() && !HS().has('fire')) HS().inflict('fire');
      if ((g.t & 15) === 0) PD.igniteNear((i % 16) * 16 + 8, ((i / 16) | 0) * 16 + 8, 10);
    }
  }
  flare(i) { return (this.t + (i * 37) % WE.EMBER_EVERY) % WE.EMBER_EVERY < WE.EMBER_FLARE; }
  embers(room) {
    for (const [i, em] of room.embers) {
      if (em.out || !this.flare(i)) continue;
      this.hitFoes(i, FIRE_SRC, 'fire');
      if (heroOn(i) && HS() && !HS().has('fire')) HS().inflict('fire');
    }
  }
  puffing() { return this.t % WE.VENT_EVERY >= WE.VENT_EVERY - WE.VENT_PUFF; }
  ventTiles(room) {
    const v = room.vent, out = [];
    for (let k = 1; k <= 2; k++) { const x = v.tx + v.dx * k, y = v.ty + v.dy * k, c = room.get(x, y); if (c === null || (W.tt(c).solid && !W.tt(c).water)) break; out.push([x, y]); }
    return out;
  }
  vent(room) {
    if (!this.puffing()) return;
    const start = this.t % WE.VENT_EVERY === WE.VENT_EVERY - WE.VENT_PUFF;
    if (start) HH.sfx && HH.sfx('freeze');
    for (const [x, y] of this.ventTiles(room)) {
      const i = idx(x, y);
      if (start) WE.touch('frost', x, y);
      this.hitFoes(i, FROST_SRC, 'frost');
      if (heroOn(i) && HS() && !HS().has('frost')) HS().inflict('frost');
    }
  }
  draw(ctx, ox, oy) {
    const room = this.room, t = this.t;
    if (room.grass) for (const [i, g] of room.grass) {
      const x = (i % 16) * 16 + ox, y = ((i / 16) | 0) * 16 + oy;
      if (g.s === 0) G.draw(ctx, 'dgrass', x, y, 'dgrass');
      else if (g.s === 2) G.draw(ctx, 'scorch', x, y, 'scorch');
      else { G.draw(ctx, 'scorch', x, y, 'scorch'); for (let k = 0; k < 3; k++) G.draw(ctx, 'stflame' + (((t >> 3) + k) & 1), x + 1 + k * 4, y + 3 + ((k & 1) ? 3 : 0) - ((t + k * 5) % 8 < 4 ? 1 : 0), 'el_fire'); }
    }
    if (room.embers) for (const [i, em] of room.embers) {
      const x = (i % 16) * 16 + ox, y = ((i / 16) | 0) * 16 + oy;
      if (em.out) { G.draw(ctx, 'scorch', x, y, 'scorch'); continue; }
      G.draw(ctx, 'embers' + ((t >> 4) & 1), x, y, 'ember');
      if (this.flare(i)) for (let k = 0; k < 2; k++) G.draw(ctx, 'stflame' + (((t >> 2) + k) & 1), x + 2 + k * 6, y + 1 - ((t + k * 3) % 6 < 3 ? 1 : 0), 'el_fire');
    }
    if (room.vent) {
      const v = room.vent;
      G.draw(ctx, 'fvent', v.tx * 16 + ox, v.ty * 16 + oy, 'el_frost', false, v.dx > 0 ? 1 : v.dx < 0 ? 3 : v.dy > 0 ? 2 : 0);
      if (this.puffing()) {
        const k0 = this.t % WE.VENT_EVERY - (WE.VENT_EVERY - WE.VENT_PUFF), blocky = HH.blocky && HH.blocky.on;
        if (!blocky) ctx.globalAlpha = 0.65;
        const n = this.ventTiles(room).length;
        for (let k = 0; k < 6; k++) {
          const d = 6 + ((k0 * 1.5 + k * 9) % Math.max(10, n * 16)), s = (k & 1 ? 3 : -3) + Math.sin(k0 * 0.2 + k) * 2;
          G.draw(ctx, 'gaspuff', Math.round(v.tx * 16 + 8 + v.dx * d + (v.dy ? s : 0) - 5 + ox), Math.round(v.ty * 16 + 8 + v.dy * d + (v.dx ? s : 0) - 5 + oy), 'el_frost');
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  hdDraw(ox, oy, api, base) {
    const room = this.room;
    const glow = (x, y, el, a, s) => { const c = EL.RGB[el]; api.D('glow', x + ox, y + oy, { add: 1, sx: s || 0.9, sy: s || 0.9, r: c[0], g: c[1], b: c[2], a }); };
    if (room.grass) for (const [i, g] of room.grass) if (g.s === 1) glow((i % 16) * 16 + 8, ((i / 16) | 0) * 16 + 8, 'fire', 0.55);
    if (room.embers) for (const [i, em] of room.embers) if (!em.out) glow((i % 16) * 16 + 8, ((i / 16) | 0) * 16 + 10, 'fire', this.flare(i) ? 0.6 : 0.25, 0.7);
    if (room.vent && this.puffing()) for (const [x, y] of this.ventTiles(room)) glow(x * 16 + 8, y * 16 + 8, 'frost', 0.4);
    base();
  }
}
WE.WorldFx = WorldFx;

// ---------- swamp pools: a swimmer is poisoned after a moment in one ----------
WE.FOUL_T = 40;
const pupd0 = HH.Player.prototype.update;
HH.Player.prototype.update = function () {
  const safe0 = this.safe;
  pupd0.apply(this, arguments);
  if (this !== Gm.player) return;
  const hs = HS();
  if (hs && this.swimming && hs.foul(Gm.room)) {
    this.foulT = (this.foulT || 0) + 1;
    if (this.foulT >= WE.FOUL_T && !hs.has('poison') && Gm.s.hp > 0) { this.foulT = 0; hs.inflict('poison'); }
  } else this.foulT = 0;
  // standing on ice: never swimming, and not the dry ground to drop back to when it melts
  const [fx, fy] = this.feetTile ? this.feetTile() : [-1, -1];
  if (WE.frozen(Gm.room, fx, fy)) { this.safe = safe0; if (this.swimming) { this.swimming = false; this.speedMul = null; } }
};

// ---------- art ----------
Object.assign(G.PAL, {
  dgrass: ['', 's4', 's3', 'y2'], scorch: ['', 'k', 'g4', 'g3'], icefloe: ['', 'b3', 'n2', 'w'], icethin: ['', 'b3', 'b1', 'n2'],
});
const P = (n, f) => G.defPaint(n, f, 16, 16);
// tufts of dry grass
P('dgrass', (p) => {
  for (const [x, y] of [[3, 5], [10, 3], [6, 11], [12, 10]]) { p.line(x, y + 4, x - 1, y, 2); p.line(x + 1, y + 4, x + 1, y - 1, 3); p.line(x + 2, y + 4, x + 3, y + 1, 2); p.px(x + 1, y + 4, 1); }
});
// scorched ground: dark patches and ash
P('scorch', (p) => { p.ell(8, 9, 6.5, 4.5, 2); p.ell(5, 7, 2.5, 1.6, 1); p.ell(11, 11, 2.2, 1.4, 1); p.px(7, 9, 3); p.px(10, 7, 3); p.px(4, 11, 3); });
// a sheet of ice over water, cracked
P('icefloe', (p) => { p.rect(0, 0, 16, 16, 2); p.line(3, 3, 7, 6, 3); p.line(7, 6, 6, 10, 3); p.line(10, 9, 13, 12, 3); p.px(11, 3, 3); p.px(12, 4, 3); p.px(2, 12, 3); });
// glowing coals
for (const f of [0, 1]) P('embers' + f, (p) => {
  for (const [x, y] of [[4, 9], [9, 7], [11, 12], [6, 13]]) { p.ell(x, y, 2.2, 1.6, 1); p.px(x + (f ? 0 : -1), y, f ? 3 : 2); p.px(x + (f ? -1 : 0), y - 1, 2); }
});
// a frost vent: a crack in the rock rimed with ice (drawn pointing up, turned to face the open side)
P('fvent', (p) => { p.ell(8, 3, 4.5, 2.5, 1); p.ell(8, 3, 3.2, 1.4, 2); p.px(5, 5, 3); p.px(11, 5, 3); p.px(8, 6, 3); p.px(6, 1, 3); p.px(10, 1, 3); });
const ART = HH.blocky && HH.blocky.ART;
if (ART) {
  ART.dgrass = ['.1....1.', '.1.1..11', '..1...1.', '........', '..1..1..', '.11..1.1', '..1...1.', '........'];
  ART.scorch = ['........', '..1111..', '.111111.', '11111111', '.111111.', '..1111..', '........', '........'];
  ART.icefloe = ['11111111', '11111111', '1.111111', '11.11111', '111.1111', '11111.11', '11111111', '11111111'];
  ART.embers0 = ['........', '........', '....11..', '.11.....', '......11', '..11....', '........', '........'];
  ART.embers1 = ['........', '.....1..', '...11...', '.1......', '.....11.', '...11...', '........', '........'];
  ART.fvent = ['..1111..', '.1....1.', '..1..1..', '...11...', '........', '........', '........', '........'];
}

})(globalThis.HH = globalThis.HH || {});

// Element gates (E4, see PLAN_ELEMENTS.md and PLAN_ROADMAP.md). Four gates that only an element opens:
//  - Thorn wall: fire burns it away; poison wilts it to dust. Either way it is gone for good.
//  - Channel: a swift, cold run of water too fast to swim. Frost freezes all of it into a crossing
//    that holds while the hero is on it or beside it, and melts a few seconds after they leave.
//  - Dead gate: iron bars in a stone frame, with a rod across a gap. Shock the rod and the bars rise.
//  - Brazier gate: the same bars, with cold braziers beside them. Light every one with fire.
// The lamp's flame is too small for a gate: only elemental fire, frost, shock and poison count (arrows,
// pods, the boomerang carrying an element, an oiled blade). A gate needs at most three shots.
// Gates sit in a screen's data (screen.info.elGates, or Q.elGates['sx,sy']) or a vault room's (its def.elGates; the old edge gates keep info.gates): a list of
//   { k: 'thorn', at: [[tx, ty], ...] }            { k: 'channel', at: [[tx, ty], ...] } (water tiles)
//   { k: 'shock', rod: [tx, ty], at: [[tx, ty]] }   { k: 'fire', bowls: [[tx, ty], ...], at: [[tx, ty]] }
// What is opened is kept in the save (s.flags['g:<where>:<n>'], a lit brazier '...:b<i>').
// Collision reads gate tiles through room.get; drawing reads the room's own tiles underneath, and the
// gates are drawn over them (Classic and Modern from the sprites below, Blocky from its 8x8 art, Ultra
// from the same sprites at its own resolution, with light).
(function (HH) {
'use strict';
const Gm = HH.game, W = HH.world, G = HH.gfx, EL = HH.elements, PD = HH.pods, IT = HH.items, WE = HH.worldel;
if (!EL || !PD || !WE) return;
const GT = HH.gates = {};
const idx = (tx, ty) => ty * 16 + tx;
const HS = () => HH.herostatus;

// ---------- the tiles collision sees ----------
GT.CH = { thorn: '\u2020', bars: '\u2021', rod: '\u2022', bowl: '\u2023', chan: '\u2024' };
Object.assign(W.TT, {
  [GT.CH.thorn]: { k: 'thorn', solid: 1, gate: 1 },
  [GT.CH.bars]: { k: 'gatebars', solid: 1, gate: 1 },
  [GT.CH.rod]: { k: 'rod', solid: 1, gate: 1 },
  [GT.CH.bowl]: { k: 'bowl', solid: 1, gate: 1 },
  // the channel: arrows fly over it, nobody swims it (see the hero below)
  [GT.CH.chan]: { k: 'water', solid: 1, water: 1, anim: 1, chan: 1 },
});

// ---------- where a room's gates are ----------
GT.specsFor = function (room) {
  if (!room) return null;
  if (room.gateSpecs !== undefined) return room.gateSpecs;
  if (room.kind === 'ow') {
    const info = room.screen && room.screen.info, Q = Gm.Q;
    return (info && info.elGates) || (Q && Q.elGates && Q.elGates[room.sx + ',' + room.sy]) || null;
  }
  if (room.kind === 'dungeon' && room.rdef) return room.rdef.elGates ? (room.rdef._elg || (room.rdef._elg = room.rdef.elGates.map(GT.doorSpec))) : null; // a vault room: its data's gates
  return null;
};
// A vault gate stands in a doorway ({k, door: 'up'|'down'|'left'|'right'}), its rod or braziers in the
// wall beside it, hit from the floor in front of them.
GT.DOORWAY = {
  up: { at: [[7, 1], [8, 1]], side: [[6, 1], [9, 1]] }, down: { at: [[7, 9], [8, 9]], side: [[6, 9], [9, 9]] },
  left: { at: [[1, 5]], side: [[1, 4], [1, 6]] }, right: { at: [[14, 5]], side: [[14, 4], [14, 6]] },
};
GT.doorSpec = function (s) {
  if (!s.door) return s;
  const D = GT.DOORWAY[s.door], g = { k: s.k, at: D.at.map(a => a.slice()), door: s.door };
  if (s.k === 'channel') g.dir = s.door === 'up' || s.door === 'down' ? 'h' : 'v';
  if (s.k === 'shock') g.rod = D.side[0].slice();
  if (s.k === 'fire') g.bowls = D.side.map(a => a.slice());
  return g;
  return null;
};
GT.where = (room) => (room.kind === 'ow' ? room.sx + ',' + room.sy : room.kind === 'dungeon' ? 'v' + room.n + ':' + room.rx + ',' + room.ry : room.gateWhere || 'x');
const flags = () => (Gm.s && Gm.s.flags) || {};
GT.isOpen = (room, n) => !!flags()['g:' + GT.where(room) + ':' + n];
GT.isLit = (room, n, i) => !!flags()['g:' + GT.where(room) + ':' + n + ':b' + i];
// the room's gates: { list: [{ k, n, spec, st, t }], at: Map(tile -> { g, role, i }) }
GT.of = function (room) {
  if (!room) return null;
  if (room.gm !== undefined) return room.gm;
  const specs = GT.specsFor(room);
  if (!specs || !specs.length) return (room.gm = null);
  const at = new Map(), list = [];
  specs.forEach((spec, n) => {
    const g = { k: spec.k, n, spec, st: GT.isOpen(room, n) ? 'open' : 'shut', t: 0, lit: [] };
    list.push(g);
    const role = spec.k === 'thorn' ? 'thorn' : spec.k === 'channel' ? 'chan' : 'bars';
    for (const [x, y] of spec.at || []) at.set(idx(x, y), { g, role });
    if (spec.rod) at.set(idx(spec.rod[0], spec.rod[1]), { g, role: 'rod' });
    (spec.bowls || []).forEach(([x, y], i) => { g.lit[i] = g.st === 'open' || GT.isLit(room, n, i); at.set(idx(x, y), { g, role: 'bowl', i }); });
  });
  return (room.gm = { list, at });
};
// what a gate tile is to collision now (null: the room's own tile)
function tileCh(e) {
  const g = e.g;
  if (e.role === 'rod') return GT.CH.rod;
  if (e.role === 'bowl') return GT.CH.bowl;
  if (e.role === 'chan') return GT.CH.chan;
  return g.st === 'open' ? null : e.role === 'thorn' ? GT.CH.thorn : GT.CH.bars;
}
const RP = W.Room.prototype, get1 = RP.get;
RP.get = function (tx, ty) {
  const ch = get1.call(this, tx, ty);
  if (ch === null || ch === '@' || this.gm === null) return ch;
  const m = GT.of(this);
  if (!m) return ch;
  const e = m.at.get(idx(tx, ty));
  return e ? (tileCh(e) || ch) : ch;
};
// a tile changed under a gate (the screen data reloaded): work the gates out again
GT.reset = function (room) { room.gm = undefined; };
GT.at = function (room, tx, ty) { const m = GT.of(room); return m ? m.at.get(idx(tx, ty)) || null : null; };

// ---------- opening ----------
GT.OPEN_T = { burn: 70, wilt: 90, rise: 45 };
// the room's one overlay (spawned once, even when several things start in one frame)
function fx(room) {
  if (!room.gateFx || room.gateFx.dead || !Gm.ents.includes(room.gateFx)) {
    room.gateFx = Gm.spawn(new GateFx(room));
    const m = GT.of(room);
    if (m) for (const g of m.list) if (g.k !== 'channel') Gm.spawn(new GateSprite(room, g));
  }
  return room.gateFx;
}
function save(room, key) { if (Gm.s) Gm.s.flags['g:' + GT.where(room) + ':' + key] = 1; }
function begin(room, g, st) {
  if (g.st !== 'shut') return false;
  g.st = st; g.t = 0;
  fx(room);
  return true;
}
function finish(room, g) {
  g.st = 'open'; g.t = 0;
  save(room, g.n);
  if (g.k !== 'thorn') HH.sfx && HH.sfx('unlock');
  Gm.secret && Gm.secret();
}
// the channel: every tile of it freezes at once
GT.ICE_HOLD = 28; // px from the channel within which the ice holds
function freezeChannel(room, g) {
  const ice = room.ice || (room.ice = new Map());
  let fresh = false;
  for (const [x, y] of g.spec.at) { if (!ice.has(idx(x, y))) fresh = true; ice.set(idx(x, y), WE.ICE_T); }
  if (fresh) HH.sfx && HH.sfx('freeze');
  if (!Gm.ents.some(e => e instanceof WE.IceFx && !e.dead)) Gm.spawn(new WE.IceFx());
  fx(room);
  if (!Gm.s.flags.chanTold) { Gm.s.flags.chanTold = 1; Gm.say('THE CHANNEL FROZE. THE ICE HOLDS WHILE YOU STAY ON IT OR BY IT.', { wait: false, hold: 170 }); }
  return true;
}
// An element reaches a tile of the room: true when a gate took it.
GT.hit = function (el, tx, ty, room) {
  room = room || Gm.room;
  const e = GT.at(room, tx, ty);
  if (!e) return false;
  const g = e.g;
  if (e.role === 'thorn') {
    if (g.st !== 'shut') return g.st !== 'open';
    if (el === 'fire') { begin(room, g, 'burn'); HH.sfx && HH.sfx('burn'); return true; }
    if (el === 'poison') { begin(room, g, 'wilt'); HH.sfx && HH.sfx('sick'); return true; }
    return false;
  }
  if (e.role === 'chan') {
    if (el === 'frost') return freezeChannel(room, g);
    if (el === 'fire') { let any = false; for (const [x, y] of g.spec.at) any = WE.melt(room, x, y) || any; return any; }
    return false;
  }
  if (e.role === 'rod') {
    if (el !== 'shock' || g.st !== 'shut') return el === 'shock';
    begin(room, g, 'rise'); g.power = 1; HH.sfx && HH.sfx('zap');
    return true;
  }
  if (e.role === 'bowl') {
    if (el !== 'fire') return false;
    if (g.lit[e.i]) return true;
    g.lit[e.i] = true; save(room, g.n + ':b' + e.i); HH.sfx && HH.sfx('burn');
    if (g.lit.every(Boolean)) begin(room, g, 'rise');
    return true;
  }
  return false; // bars: only their rod or braziers open them
};
GT.hitNear = function (el, cx, cy, r) {
  const m = GT.of(Gm.room);
  if (!m) return false;
  let any = false;
  for (const i of m.at.keys()) {
    const tx = i % 16, ty = (i / 16) | 0;
    if (Math.hypot(tx * 16 + 8 - cx, ty * 16 + 8 - cy) < r + 6 && GT.hit(el, tx, ty)) any = true;
  }
  return any;
};

// ---------- what reaches a gate ----------
// Gm.burnAt is the lamp's flame (and a fire pod's ground, which reaches gates by its blast below):
// it lights grass and bushes, but no gate
let burning = false;
const burn0 = Gm.burnAt;
Gm.burnAt = function () { burning = true; try { return burn0.apply(this, arguments); } finally { burning = false; } };
// anything WE.touch reaches (arrows over open tiles, frost and shock pods, the boomerang, an oiled blade)
const touch0 = WE.touch;
WE.touch = function (el, tx, ty) {
  if (!burning && GT.at(Gm.room, tx, ty) && GT.hit(el, tx, ty)) return true;
  return touch0.apply(this, arguments);
};
// an arrow stops at a solid gate tile: what it carried reaches the gate
const pr = HH.Projectile.prototype, prUpd0 = pr.update;
pr.update = function () {
  const was = this.dead;
  prUpd0.apply(this, arguments);
  if (was || !this.dead || !this.el || this.owner !== 'player' || this.kind !== 'arrow') return;
  const tx = Math.floor((this.x + 8) / 16), ty = Math.floor((this.y + 8) / 16);
  if (GT.at(Gm.room, tx, ty)) GT.hit(this.el, tx, ty);
};
// a blast pod's fire or poison (frost and shock come through WE.touch)
const after0 = PD.after;
PD.after = function (el, cx, cy, big) {
  after0.apply(this, arguments);
  if (el === 'fire' || el === 'poison') GT.hitNear(el, cx, cy, big ? 40 : 30);
};
// the boomerang carrying an element: the gate tile it meets, before it turns back
const B = IT.Boomerang.prototype, bUpd0 = B.update;
B.update = function () {
  if (!this.dead && this.el && Gm.room) {
    const ax = this.x + 8 + Math.sign(this.dx || 0) * 7, ay = this.y + 8 + Math.sign(this.dy || 0) * 7;
    const tx = Math.floor(ax / 16), ty = Math.floor(ay / 16), e = GT.at(Gm.room, tx, ty);
    if (e && e.role !== 'chan' && GT.hit(this.el, tx, ty)) this.el = null;
  }
  return bUpd0.apply(this, arguments);
};
// an oiled blade swung into a gate (poison oil too: it wilts thorns)
const sw0 = Gm.swordTouch;
Gm.swordTouch = function (box) {
  if (sw0) sw0.apply(this, arguments);
  const o = HH.oils && HH.oils.on();
  if (!o || o.el !== 'poison') return;
  const x0 = Math.floor(box.x / 16), x1 = Math.floor((box.x + box.w - 1) / 16), y0 = Math.floor(box.y / 16), y1 = Math.floor((box.y + box.h - 1) / 16);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (GT.at(Gm.room, tx, ty)) GT.hit('poison', tx, ty);
};

// ---------- the hero and the channel ----------
const pupd0 = HH.Player.prototype.update;
HH.Player.prototype.update = function () {
  pupd0.apply(this, arguments);
  if (this !== Gm.player || !this.swimming || !Gm.room) return;
  const [fx, fy] = this.feetTile ? this.feetTile() : [Math.floor((this.x + 8) / 16), Math.floor((this.y + 12) / 16)];
  const e = GT.at(Gm.room, fx, fy);
  if (!e || e.role !== 'chan' || WE.frozen(Gm.room, fx, fy)) return;
  // the current throws a swimmer back to the bank
  this.swimming = false; this.speedMul = null;
  const back = this.safe || { x: 120, y: 120 };
  this.x = back.x; this.y = back.y; HH.puff(this.x, this.y); HH.sfx && HH.sfx('splash');
  if (!Gm.s.flags.chanSwim) { Gm.s.flags.chanSwim = 1; Gm.say('THE CHANNEL RUNS TOO FAST AND COLD TO SWIM.', { wait: false, hold: 140 }); }
};

// ---------- a screen with gates ----------
GT.TELL = {
  thorn: 'THORNS BAR THE WAY. FIRE WOULD BURN THEM, AND POISON WOULD WITHER THEM.',
  channel: 'A COLD CHANNEL RUNS TOO FAST TO SWIM. FROST COULD BRIDGE IT.',
  shock: 'THE BARS ARE DEAD IRON. THE ROD ACROSS THE GAP WANTS A SPARK.',
  fire: 'THE BARS WAIT ON THE BRAZIERS. LIGHT THEM ALL WITH FIRE.',
};
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.apply(this, arguments);
  const m = GT.of(room);
  if (!m) return;
  room.gateFx = null; fx(room);
  const shut = m.list.find(g => g.st === 'shut');
  if (shut && Gm.s && !Gm.s.flags['gtold:' + shut.k]) { Gm.s.flags['gtold:' + shut.k] = 1; Gm.say(GT.TELL[shut.k], { wait: false, hold: 200 }); }
};

// ---------- the gates' life and look ----------
class GateFx extends HH.Ent {
  constructor(room) { super(0, 0); this.room = room; this.drawBelow = true; this.itemKind = 'gatefx'; }
  update() {
    this.t++;
    const room = this.room, m = GT.of(room);
    if (Gm.room !== room || !m) { this.dead = true; return; }
    for (const g of m.list) {
      if (g.st === 'burn' || g.st === 'wilt' || g.st === 'rise') { g.t++; if (g.t >= GT.OPEN_T[g.st]) finish(room, g); }
      if (g.k === 'channel') this.holdIce(room, g);
    }
  }
  // the ice holds while the hero is on the channel or beside it
  holdIce(room, g) {
    const ice = room.ice, p = Gm.player;
    if (!ice || !p) return;
    const px = p.x + 8, py = p.y + 12;
    const near = g.spec.at.some(([x, y]) => Math.abs(x * 16 + 8 - px) < 8 + GT.ICE_HOLD && Math.abs(y * 16 + 8 - py) < 8 + GT.ICE_HOLD);
    if (!near) return;
    for (const [x, y] of g.spec.at) if (ice.has(idx(x, y))) ice.set(idx(x, y), WE.ICE_T);
  }
  draw(ctx, ox, oy) {
    const m = GT.of(this.room);
    if (!m) return;
    for (const g of m.list) if (g.k === 'channel') GT.drawGate(ctx, g, ox, oy, this.t, this.room);
  }
  hdDraw(ox, oy, api, base) {
    const m = GT.of(this.room);
    base();
    if (!m) return;
    const glow = (x, y, el, a, s) => { const c = EL.RGB[el]; api.D('glow', x + ox, y + oy, { add: 1, sx: s || 0.9, sy: s || 0.9, r: c[0], g: c[1], b: c[2], a }); };
    for (const g of m.list) {
      if (g.st === 'burn') for (const [x, y] of g.spec.at) glow(x * 16 + 8, y * 16 + 8, 'fire', 0.6 * (1 - g.t / GT.OPEN_T.burn) + 0.2);
      if (g.k === 'shock' && g.spec.rod) { const [x, y] = g.spec.rod; if (g.st !== 'shut') glow(x * 16 + 8, y * 16 + 3, 'shock', g.st === 'rise' ? 0.7 : 0.35, 0.7); }
      if (g.k === 'fire') (g.spec.bowls || []).forEach(([x, y], i) => { if (g.lit[i]) glow(x * 16 + 8, y * 16 + 4, 'fire', 0.55, 0.8); });
      if (g.k === 'channel' && !(this.room.ice && this.room.ice.size)) for (const [x, y] of g.spec.at) if ((x + y) % 2 === 0) glow(x * 16 + 8, y * 16 + 8, 'frost', 0.12, 0.8);
    }
  }
}
GT.GateFx = GateFx;
// a standing gate (thorns, bars with their rod or braziers), sorted by its lowest tile so Ultra's
// grass and the hero stand in front of it or behind it properly
class GateSprite extends HH.Ent {
  constructor(room, g) {
    super(0, 0); this.room = room; this.g = g; this.itemKind = 'gate';
    const ys = (g.spec.at || []).concat(g.spec.rod ? [g.spec.rod] : [], g.spec.bowls || []).map(a => a[1]);
    this.footY = Math.max(...ys) * 16 + 15;
  }
  update() { this.t++; if (Gm.room !== this.room) this.dead = true; }
  hittable() { return false; }
  draw(ctx, ox, oy) { GT.drawGate(ctx, this.g, ox, oy, this.room.gateFx ? this.room.gateFx.t : this.t, this.room); }
}
GT.GateSprite = GateSprite;

GT.drawGate = function (ctx, g, ox, oy, t, room) {
  const at = (x, y) => [x * 16 + ox, y * 16 + oy];
  if (g.k === 'thorn') {
    if (g.st === 'open') return;
    for (const [tx, ty] of g.spec.at) {
      const [x, y] = at(tx, ty);
      if (g.st === 'burn') {
        const k = g.t / GT.OPEN_T.burn;
        G.draw(ctx, k < 0.55 ? 'g_thorn' : 'g_thornash', x, y, k < 0.55 ? 'thornburn' : 'thornash');
        if (k < 0.85) for (let j = 0; j < 3; j++) G.draw(ctx, 'stflame' + (((t >> 2) + j) & 1), x + 1 + j * 4, y + 3 + ((j & 1) ? 3 : 0) - ((t + j * 5) % 8 < 4 ? 1 : 0), 'el_fire');
      } else if (g.st === 'wilt') {
        const k = g.t / GT.OPEN_T.wilt;
        G.draw(ctx, k < 0.6 ? 'g_thornw' : 'g_thornash', x, y, k < 0.6 ? 'thornwilt' : 'thornash');
        if (k < 0.7 && ((t >> 3) + tx) & 1) G.draw(ctx, 'gaspuff', x + 3, y + 2 - ((t >> 2) % 4), 'el_poison');
      } else G.draw(ctx, 'g_thorn', x, y, 'thorn');
    }
    return;
  }
  if (g.k === 'channel') {
    const ice = room.ice, dir = g.spec.dir === 'v' ? 'v' : 'h';
    for (const [tx, ty] of g.spec.at) {
      if (ice && ice.has(idx(tx, ty))) continue;
      const [x, y] = at(tx, ty);
      G.draw(ctx, 'g_flow' + (((t >> 3) + tx + ty) & 1), x, y, 'chanflow', false, dir === 'v' ? 1 : 0);
    }
    const inCh = new Set(g.spec.at.map(([a, b]) => idx(a, b)));
    for (const [tx, ty] of g.spec.at) {
      const [x, y] = at(tx, ty);
      if (!inCh.has(idx(tx - 1, ty)) && tx > 0) G.draw(ctx, 'g_kerb', x, y, 'kerb', false, 3);
      if (!inCh.has(idx(tx + 1, ty)) && tx < 15) G.draw(ctx, 'g_kerb', x, y, 'kerb', false, 1);
      if (!inCh.has(idx(tx, ty - 1)) && ty > 0) G.draw(ctx, 'g_kerb', x, y, 'kerb', false, 0);
      if (!inCh.has(idx(tx, ty + 1)) && ty < 10) G.draw(ctx, 'g_kerb', x, y, 'kerb', false, 2);
    }
    return;
  }
  // bars: up while shut, rising while opening, a raised grille in the lintel once open
  for (const [tx, ty] of g.spec.at) {
    const [x, y] = at(tx, ty);
    if (g.st === 'open') { G.draw(ctx, 'g_barsup', x, y, 'gatebars'); continue; }
    if (g.st === 'rise') {
      const k = g.t / GT.OPEN_T.rise;
      G.draw(ctx, k < 0.34 ? 'g_bars' : k < 0.67 ? 'g_barsr1' : 'g_barsr2', x, y, 'gatebars');
    } else G.draw(ctx, 'g_bars', x, y, 'gatebars');
  }
  if (g.spec.rod) {
    const [x, y] = at(...g.spec.rod), on = g.st !== 'shut';
    G.draw(ctx, 'g_rod', x, y, on ? 'rodon' : 'rod');
    if (g.st === 'rise' && (t & 4)) G.draw(ctx, 'stzap' + ((t >> 1) & 1), x + 4, y - 2, 'el_shock');
  }
  (g.spec.bowls || []).forEach(([tx, ty], i) => {
    const [x, y] = at(tx, ty);
    G.draw(ctx, 'g_bowl', x, y, g.lit[i] ? 'bowllit' : 'bowl');
    if (g.lit[i]) for (let j = 0; j < 2; j++) G.draw(ctx, 'stflame' + (((t >> 2) + j) & 1), x + 3 + j * 5, y - 1 - ((t + j * 3) % 6 < 3 ? 1 : 0), 'el_fire');
  });
};

// ---------- art (Classic and Modern draw these; Ultra the same at its resolution; Blocky its own) ----------
Object.assign(G.PAL, {
  thorn: ['', 'l4', 'l3', 'r3'], thornburn: ['', 'k', 's5', 'o2'], thornwilt: ['', 'g4', 's4', 'p3'], thornash: ['', 'g4', 'g3', 'g2'],
  chanflow: ['', 'b1', 'w', 'n2'], kerb: ['', 'n3', 'n2', 'w'],
  gatebars: ['', 'k', 'g3', 'g1'],
  rod: ['', 'k', 'o2', 'v2'], rodon: ['', 'k', 'o1', 'y1'],
  bowl: ['', 'k', 'g2', 'g4'], bowllit: ['', 'k', 'g2', 'o1'],
});
const P = (n, f) => G.defPaint(n, f, 16, 16);
// a thorn wall: knotted stems crossing, thorns sticking out
const thornStems = (p, c) => {
  p.line(0, 13, 7, 2, c); p.line(1, 14, 8, 3, c); p.line(6, 15, 15, 4, c); p.line(7, 15, 15, 5, c);
  p.line(0, 4, 9, 14, c); p.line(0, 5, 8, 15, c); p.line(9, 0, 15, 10, c); p.line(10, 0, 15, 9, c);
  p.line(3, 0, 1, 8, c); p.line(13, 13, 15, 15, c);
};
P('g_thorn', (p) => {
  p.ell(8, 8, 8, 7.5, 1);
  thornStems(p, 2);
  for (const [x, y, dx, dy] of [[2, 10, -1, -1], [5, 5, 1, -1], [11, 9, 1, 1], [13, 6, 1, -1], [4, 12, -1, 1], [9, 12, 1, 1], [12, 2, 1, -1], [7, 7, -1, -1], [1, 3, -1, -1], [14, 13, 1, 1], [6, 1, 0, -1], [10, 14, 0, 1]]) { p.px(x, y, 3); p.px(x + dx, y + dy, 3); }
});
P('g_thornw', (p) => {
  p.ell(8, 10, 7.5, 5.5, 1);
  p.line(0, 14, 7, 6, 2); p.line(6, 15, 15, 8, 2); p.line(1, 7, 9, 15, 2); p.line(9, 4, 15, 12, 2);
  for (const [x, y] of [[3, 11], [11, 11], [8, 8], [13, 9], [5, 14]]) p.px(x, y, 3);
});
P('g_thornash', (p) => {
  p.ell(8, 12, 7, 3.2, 1); p.ell(5, 11, 2.4, 1.4, 2); p.ell(11, 13, 2.6, 1.3, 2);
  p.px(4, 9, 3); p.px(10, 10, 3); p.px(7, 13, 3); p.px(13, 11, 3);
});
// the channel's current: streaks that run across (turned for a channel that runs down)
for (const f of [0, 1]) P('g_flow' + f, (p) => {
  const o = f ? 4 : 0;
  for (const [x, y, l] of [[1, 3, 5], [9, 5, 5], [4, 9, 6], [11, 12, 4], [0, 13, 3]]) { const xx = (x + o) % 16; p.line(xx, y, Math.min(15, xx + l), y, 1); p.px(Math.min(15, xx + l), y, 2); }
  p.px((6 + o) % 16, 1, 3); p.px((14 + o) % 16, 7, 3); p.px((2 + o) % 16, 11, 3);
});
// a channel's kerb: a rimed stone edge (drawn along the top, turned for the other sides)
P('g_kerb', (p) => { p.rect(0, 0, 16, 3, 1); p.rect(0, 0, 16, 2, 2); for (const x of [1, 5, 8, 12, 14]) p.px(x, 0, 3); for (const x of [3, 10]) p.px(x, 3, 2); });
// iron bars in a stone frame: a lintel along the top
P('g_bars', (p) => {
  p.rect(0, 0, 16, 4, 1); p.rect(0, 1, 16, 2, 2); p.px(3, 1, 3); p.px(11, 1, 3);
  for (const x of [1, 5, 9, 13]) { p.rect(x, 4, 2, 12, 1); p.rect(x, 4, 1, 12, 2); p.px(x, 6, 3); }
  p.rect(0, 9, 16, 2, 1); p.rect(0, 9, 16, 1, 2);
});
// the bars rising into the lintel: two steps between shut and up
for (const [n, bot] of [['g_barsr1', 12], ['g_barsr2', 8]]) P(n, (p) => {
  p.rect(0, 0, 16, 4, 1); p.rect(0, 1, 16, 2, 2); p.px(3, 1, 3); p.px(11, 1, 3);
  for (const x of [1, 5, 9, 13]) { p.rect(x, 4, 2, bot - 4, 1); p.rect(x, 4, 1, bot - 4, 2); }
  p.rect(0, bot - 6, 16, 2, 1); p.rect(0, bot - 6, 16, 1, 2);
});
P('g_barsup', (p) => {
  p.rect(0, 0, 16, 4, 1); p.rect(0, 1, 16, 2, 2); p.px(3, 1, 3); p.px(11, 1, 3);
  for (const x of [1, 5, 9, 13]) { p.rect(x, 4, 2, 2, 1); p.px(x, 4, 2); }
});
// the rod: a stone foot, a copper coil, a crystal that lights when it carries a spark
P('g_rod', (p) => {
  p.ell(8, 14.5, 6, 1.6, 1); p.rect(4, 11, 8, 4, 1); p.rect(5, 11, 6, 3, 2);
  p.rect(6, 4, 4, 8, 1); p.rect(7, 4, 2, 7, 2);
  for (const y of [5, 7, 9]) { p.line(5, y + 1, 10, y, 2); p.px(5, y + 1, 1); }
  p.ell(8, 2.6, 3.4, 2.8, 1); p.ell(8, 2.6, 2.4, 1.9, 3); p.px(7, 2, 1);
});
// a cold brazier: a stone bowl on a foot, coals in it (they glow once lit)
P('g_bowl', (p) => {
  p.ell(8, 14, 5, 1.8, 1); p.rect(6, 9, 4, 5, 1); p.rect(7, 9, 2, 4, 2);
  p.ell(8, 6.4, 7.5, 3.8, 1); p.ell(8, 6, 6.6, 2.8, 2); p.rect(1, 4, 14, 2, 1); p.px(3, 5, 3); p.px(12, 5, 3);
  p.ell(8, 4.6, 4.4, 1.4, 3); p.px(6, 4, 1); p.px(10, 5, 1);
});
const ART = HH.blocky && HH.blocky.ART;
if (ART) {
  ART.g_thorn = ['1.1..1.1', '.11.11.1', '..111.1.', '1.1.11..', '.11..11.', '1..11.11', '.1.11.1.', '11.1..11'];
  ART.g_thornw = ['........', '........', '.1...1..', '..1.1.1.', '1..1..1.', '.1.11.1.', '..1..1..', '11111111'];
  ART.g_thornash = ['........', '........', '........', '........', '........', '..1..1..', '.111111.', '11111111'];
  ART.g_kerb = ['11111111', '22222222', '........', '........', '........', '........', '........', '........'];
  ART.g_flow0 = ['........', '.111....', '.....11.', '........', '..111...', '......11', '11......', '........'];
  ART.g_flow1 = ['........', '...111..', '1......1', '........', '....111.', '1.......', '..11....', '........'];
  ART.g_bars = ['11111111', '11111111', '1.1.1.1.', '1.1.1.1.', '11111111', '1.1.1.1.', '1.1.1.1.', '1.1.1.1.'];
  ART.g_barsr1 = ['11111111', '11111111', '1.1.1.1.', '11111111', '1.1.1.1.', '1.1.1.1.', '........', '........'];
  ART.g_barsr2 = ['11111111', '11111111', '11111111', '1.1.1.1.', '........', '........', '........', '........'];
  ART.g_barsup = ['11111111', '11111111', '1.1.1.1.', '........', '........', '........', '........', '........'];
  ART.g_rod = ['...11...', '..1221..', '...11...', '...11...', '..1111..', '...11...', '..1111..', '.111111.'];
  ART.g_bowl = ['........', '........', '.222222.', '11111111', '.111111.', '...11...', '...11...', '.111111.'];
}

// ---------- for tests and previews ----------
// gates placed in the current screen (the tiles they need already set)
GT.place = function (specs, room) {
  room = room || Gm.room;
  room.gateSpecs = specs; room.gm = undefined;
  Gm.ents = Gm.ents.filter(e => !(e instanceof GateFx) && !(e instanceof GateSprite));
  room.gateFx = null;
  if (GT.of(room)) fx(room);
  return GT.of(room);
};

})(globalThis.HH = globalThis.HH || {});

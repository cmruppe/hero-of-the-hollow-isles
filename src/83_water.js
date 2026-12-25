// The water switch in play (V2b; the data is described in 61_water.js).
//  - Rooms on the flooded floor are painted at the level the water is at when the hero walks in; the
//    lever is always on another floor, so the water never moves under the hero's feet.
//  - A blow of the sword turns the lever: the level turns over, the lever flips, and a line says what
//    happened to which floor.
//  - Foes are never placed in a band, at either level.
//  - The HUD map's floor tabs show the water on the flooded floor: a blue line when it is high.
(function (HH) {
'use strict';
const Gm = HH.game, D = HH.dungeon, WA = HH.water, F = HH.floors, W = HH.world, G = HH.gfx;

// blk: the tile's colour in Blocky ('floor': the room's floor colour)
W.TT[WA.DRY] = { k: 'drychan', blk: 'floor', threads: 'blue' }; // threads: lines over the Blocky blocks
W.TT[WA.FLOAT] = { k: 'float', anim: 1, bdraw: 'float' };
W.TT[WA.FLOAT_H] = { k: 'float', anim: 1, rot: 1, bdraw: 'float' };
W.TT[WA.PIT] = { k: 'trench', solid: 1, hole: 1, threads: 'blue' };
W.TT[WA.SUNK] = { k: 'sunk', solid: 1, hole: 1, bdraw: 'sunk' };
W.TT[WA.SUNK_H] = { k: 'sunk', solid: 1, hole: 1, rot: 1, bdraw: 'sunk' };
W.TT[WA.LEVER_HI] = { k: 'leverHi', solid: 1 };
W.TT[WA.LEVER_LO] = { k: 'leverLo', solid: 1 };

// the level now in vault n
WA.now = function (n) {
  const def = Gm.Q && Gm.Q.vaults[n];
  return def && def.water ? WA.level(def, !!Gm.s.flags['wl:' + n]) : null;
};

let planning = false;
const make0 = D.makeRoom;
D.makeRoom = function (n, x, y) {
  const room = make0.apply(this, arguments);
  const def = room && Gm.Q.vaults[n];
  if (!def || !def.water) return room;
  // while foes are being placed, every band is water, so none is ever placed in one
  const paint = WA.paint(def, x + ',' + y, WA.now(n));
  for (const t of paint) room.set(t.tx, t.ty, planning && t.ch !== WA.LEVER_HI && t.ch !== WA.LEVER_LO ? 'w' : t.ch);
  // the water's tiles change with its level while the hero is away: Ultra throws no rubble for them
  if (paint.length) room.quiet = new Set(paint.map(t => t.ty * 16 + t.tx));
  return room;
};
const plan0 = D.plan;
D.plan = function (v) {
  planning = true;
  try { return plan0.apply(this, arguments); } finally { planning = false; }
};

// ---------- the lever ----------
let cool = 0;
WA.turn = function () {
  const v = Gm.vault, def = v.def, w = def.water, s = Gm.s;
  s.flags['wl:' + v.n] = s.flags['wl:' + v.n] ? 0 : 1;
  const lv = WA.now(v.n);
  Gm.room.set(w.at[0], w.at[1], lv === 'high' ? WA.LEVER_HI : WA.LEVER_LO);
  HH.puff && HH.puff(w.at[0] * 16, w.at[1] * 16);
  HH.sfx && HH.sfx('unlock'); HH.sfx && HH.sfx(lv === 'high' ? 'fill' : 'splash');
  const here = F.level(def, F.idx(w.lever)), there = F.level(def, w.floor);
  const where = (there < here ? 'FAR BELOW' : 'HIGH ABOVE') + ', ', fl = F.long(def, w.floor);
  Gm.say('THE LEVER GROANS OVER. ' + where + (lv === 'high' ? 'WATER RUSHES BACK INTO ' + fl + '.' : 'THE WATER DRAINS OUT OF ' + fl + '.'), { wait: false, hold: 150 });
};
const touch0 = Gm.swordTouch;
Gm.swordTouch = function (box) {
  if (touch0) touch0(box);
  const v = Gm.vault, r = Gm.room;
  if (!v || !v.def.water || Gm.area !== 'dungeon' || !r || r.kind !== 'dungeon') return;
  const w = v.def.water;
  if (r.rx + ',' + r.ry !== w.lever || (HH.frame || 0) < cool) return;
  if (!HH.overlap(box, { x: w.at[0] * 16 + 2, y: w.at[1] * 16 + 2, w: 12, h: 12 })) return;
  cool = (HH.frame || 0) + 30; // one turn a swing
  WA.turn();
};

// ---------- the map: the water on the flooded floor's tab ----------
const tabs0 = F.drawTabs;
F.drawTabs = function (ctx, x, y, def, here, bossFloor) {
  tabs0.apply(this, arguments);
  if (!def.water || !Gm.vault) return;
  const nf = F.count(def), order = [...Array(nf).keys()].sort((a, b) => F.level(def, b) - F.level(def, a));
  const h = Math.min(6, Math.floor(30 / nf)), j = order.indexOf(def.water.floor);
  if (j >= 0 && WA.now(Gm.vault.n) === 'high') HH.gfx.fillRect(ctx, x + 58, y + j * h + h - 2, 6, 1, 'b1');
};

// Blocky: the pontoon as planks on the water (no gaps: the planks join up), the sunken one as a small raft
// with black all round; drawn over the tile's blocks (x, y: the tile's corner; rot 1: a side-to-side crossing)
if (HH.blocky) HH.blocky.DRAW = Object.assign(HH.blocky.DRAW || {}, {
  float(cx, x, y, rot, PAL) {
    const r = (a, b, w, h, c) => { cx.fillStyle = PAL[c]; if (rot) cx.fillRect(x + b, y + a, h, w); else cx.fillRect(x + a, y + b, w, h); };
    r(0, 0, 16, 16, 'brown'); r(0, 5, 16, 2, 'blue'); r(0, 11, 16, 2, 'blue');
  },
  sunk(cx, x, y, rot, PAL) {
    const r = (a, b, w, h, c) => { cx.fillStyle = PAL[c]; if (rot) cx.fillRect(x + b, y + a, h, w); else cx.fillRect(x + a, y + b, w, h); };
    r(0, 0, 16, 16, 'black'); r(4, 3, 8, 8, 'dbrown'); r(3, 12, 10, 2, 'blue');
  },
});

// ---------- art (original): wet stone, a pontoon, the lever up and down ----------
const R = (g, x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < 16 && yy < 16) g[yy * 16 + xx] = c; };
// wet stone: the channel's bed, dark and slick, puddles left in the joints
G.PAINT.drychan = function (g) {
  R(g, 0, 0, 16, 16, 1);
  for (const [x, y, w] of [[1, 2, 5], [9, 1, 5], [3, 7, 6], [11, 9, 4], [1, 12, 4], [7, 13, 6]]) { R(g, x, y, w, 1, 2); R(g, x + 1, y + 1, w - 2, 1, 2); }
  for (const [x, y] of [[3, 2], [11, 1], [5, 7], [12, 9], [2, 12], [9, 13]]) R(g, x, y, 2, 1, 3);
};
// the pontoon: a chain of rafts, one a tile, planks across the way over and a thin gap of water between
// rafts (drawn for a crossing from top to bottom; turned a quarter for one from side to side)
G.PAINT.float = function (g, f) {
  R(g, 0, 0, 16, 16, 1);
  R(g, 0, 1, 16, 12, 3); R(g, 0, 5, 16, 1, 2); R(g, 0, 9, 16, 1, 2); R(g, 0, 13, 16, 1, 2);
  for (const x of [2, 13]) for (const y of [2, 6, 10]) R(g, x, y, 1, 1, 2);
  R(g, f ? 3 : 9, 15, 3, 1, 3);
};
// a drained trench: a sheer drop into the dark; the pontoon lying at its bottom
// (the last of the water lies at the bottom: dark ripples)
G.PAINT.trench = function (g) { R(g, 0, 0, 16, 16, 1); R(g, 0, 0, 16, 2, 2); for (let x = 1; x < 16; x += 5) R(g, x, 2, 1, 1, 2); for (const [x, y, w] of [[2, 7, 5], [9, 9, 5], [4, 12, 6], [11, 14, 4]]) R(g, x, y, w, 1, 3); };
// the raft lying at the bottom: smaller, darker, a wide gap all round, the last water lapping at it
G.PAINT.sunk = function (g) { R(g, 0, 0, 16, 16, 1); R(g, 4, 4, 8, 7, 2); R(g, 4, 6, 8, 1, 1); R(g, 4, 9, 8, 1, 1); for (const [x, y, w] of [[1, 13, 5], [9, 14, 5], [2, 2, 3], [11, 1, 3]]) R(g, x, y, w, 1, 3); };
// the lever: a stone block with a slot and an iron handle, up or down
const lever = (up) => function (g) {
  R(g, 1, 4, 14, 12, 1); R(g, 2, 5, 12, 10, 2); R(g, 7, 6, 2, 8, 1);
  if (up) { R(g, 7, 1, 2, 7, 3); R(g, 6, 0, 4, 2, 3); } else { R(g, 7, 9, 2, 6, 3); R(g, 6, 13, 4, 2, 3); }
};
G.PAINT.leverHi = lever(true);
G.PAINT.leverLo = lever(false);
G.TILEART.drychan = ['drychan', 'wetstone'];
G.TILEART.float = ['float', 'pontoon'];
G.TILEART.trench = ['trench', 'pit'];
G.TILEART.sunk = ['sunk', 'sunkwood'];
G.TILEART.leverHi = ['leverHi', 'lever'];
G.TILEART.leverLo = ['leverLo', 'lever'];
for (const p of G.DPAL) { p.wetstone = ['g4', 'g3', 'b3']; p.pontoon = ['b3', 's4', 's2']; p.lever = ['s5', 'g2', 'y2']; p.pit = ['k', 'g4', 'b4']; p.sunkwood = ['k', 's5', 'b4']; }

})(globalThis.HH = globalThis.HH || {});

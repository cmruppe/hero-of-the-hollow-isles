// Vault floors in play (V2a; the data is described in 61_floors.js).
//  - Stairs: a stairway tile leads to its partner on the floor above or below. The hero comes out
//    beside it, never on it, so they do not go straight back.
//  - Holes: step in and the hero falls, unhurt, into the room below, landing where they fell (or the
//    nearest open floor). One way: the floor below always has a way back up.
//  - The vault map in the HUD shows the floor the hero is on, with its name and a tab for each floor;
//    the compass marks the guardian (and the mini-boss) on whichever floor they are, and the tab of
//    a floor that holds one.
(function (HH) {
'use strict';
const Gm = HH.game, D = HH.dungeon, F = HH.floors, W = HH.world, G = HH.gfx;

W.TT[F.UP] = { k: 'fup', trig: 'flight' };
W.TT[F.DOWN] = { k: 'fdown', trig: 'flight' };
W.TT[F.DROP] = { k: 'drop', trig: 'fall' };

// ---------- the tiles in a room ----------
const make0 = D.makeRoom;
D.makeRoom = function (n, x, y) {
  const room = make0.apply(this, arguments);
  if (!room) return room;
  for (const t of F.tiles(Gm.Q.vaults[n], x + ',' + y)) room.set(t.tx, t.ty, t.ch);
  return room;
};
// the floor the hero is on (in a cellar: the room it opens from)
F.here = function () {
  const r = Gm.room;
  if (!r || !Gm.vault) return 0;
  return Math.floor((r.kind === 'cellar' ? r.from.y : r.ry) / F.STRIDE);
};

// ---------- going between floors ----------
const trig0 = Gm.areaTrigger;
Gm.areaTrigger = function (trig, tx, ty) {
  if (Gm.area === 'dungeon' && Gm.room.kind === 'dungeon' && (trig === 'flight' || trig === 'fall')) {
    const t = F.tileAt(Gm.vault.def, Gm.room.rx + ',' + Gm.room.ry, tx, ty);
    if (t && trig === 'flight') F.climb(t);
    else if (t) F.fall(t, tx, ty);
    return;
  }
  if (trig0) trig0(trig, tx, ty);
};
F.climb = function (t) {
  const l = t.link, to = t.end === 'a' ? l.b : l.a, at = t.end === 'a' ? l.bt : l.at;
  const p = Gm.player;
  p.state = 'busy'; p.timer = 40;
  HH.sfx && HH.sfx('stairs');
  Gm.fade(() => F.arrive(to, at, 'stairs'));
};
F.fall = function (t, tx, ty) {
  const p = Gm.player;
  p.state = 'busy'; p.timer = 60; p.falling = HH.frame || 1;
  HH.sfx && HH.sfx('fall');
  Gm.after(18, () => Gm.fade(() => { p.falling = 0; F.arrive(t.link.b, [tx, ty], 'fall'); }));
};
// open floor to stand on: not solid, no trigger, no water
const open = (room, tx, ty) => { const ch = room.get(tx, ty); if (ch === null || tx < 2 || ty < 2 || tx > 13 || ty > 8) return false; const t = W.tt(ch); return !t.solid && !t.trig && !t.water && !t.hole; };
// where the hero comes out: beside a stairway (below it first), or as near the fall spot as can be
F.landing = function (room, tile, how) {
  const [tx, ty] = tile;
  const order = how === 'stairs' ? [[0, 1], [1, 0], [-1, 0], [0, -1]] : [[0, 0]];
  for (const [dx, dy] of order) if (open(room, tx + dx, ty + dy)) return [tx + dx, ty + dy];
  let best = null;
  for (let y = 2; y <= 8; y++) for (let x = 2; x <= 13; x++) if (open(room, x, y)) {
    const d = Math.abs(x - tx) + Math.abs(y - ty);
    if (!best || d < best[2]) best = [x, y, d];
  }
  return best ? [best[0], best[1]] : [7, 5];
};
F.arrive = function (k, tile, how) {
  const [x, y] = k.split(',').map(Number), n = Gm.vault.n, def = Gm.vault.def;
  const room = D.makeRoom(n, x, y);
  const [lx, ly] = F.landing(room, tile, how);
  Gm.sx = x; Gm.sy = y;
  const p = Gm.player;
  p.x = lx * 16; p.y = ly * 16; p.dir = how === 'stairs' ? 'down' : p.dir; p.state = 'walk'; p.kb = null; p.falling = 0;
  Gm.trigArmed = false;
  Gm.enterRoom(room);
  if (how === 'fall') { HH.puff && HH.puff(p.x, p.y + 4); HH.sfx && HH.sfx('bump'); }
  const s = Gm.s, i = F.idx(k), seen = 'fl:' + n + ':' + i;
  if (i > 0 && !s.flags[seen]) { s.flags[seen] = 1; Gm.say(F.long(def, i), { wait: false, hold: 90 }); } // the first time on each other floor
};
// a floor's name in words: BASEMENT 1, FLOOR 2, ...
F.long = function (def, i) {
  const lv = F.level(def, i);
  return lv < 0 ? 'BASEMENT ' + -lv : lv === 0 ? 'GROUND FLOOR' : 'FLOOR ' + (lv + 1);
};
// falling: the hero flickers and is gone into the dark (every mode; Ultra asks F.hidden too)
F.hidden = function (p) { if (!p || !p.falling) return false; const t = (HH.frame || 0) - p.falling; return t > 12 || (t > 3 && (t & 2) !== 0); };
const pdraw = HH.Player.prototype.draw;
HH.Player.prototype.draw = function (ctx, ox, oy) { if (F.hidden(this)) return; pdraw.call(this, ctx, ox, oy); };

// ---------- the HUD map: one floor at a time ----------
Gm.drawDungeonMap = function (ctx, x, y) {
  const g = HH.gfx, v = Gm.vault, s = Gm.s;
  g.fillRect(ctx, x - 1, y - 1, 66, 34, 'g4');
  if (!v) return;
  const def = v.def, here = F.here(), nf = F.count(def);
  const hasMap = s.flags['map:' + v.n], hasComp = s.flags['comp:' + v.n] || s.flags['compass:' + v.n];
  for (const key of Object.keys(def.rooms)) {
    if (F.idx(key) !== here) continue;
    const [rx, ry] = F.local(key);
    const seen = s.visited['v' + v.n + ':' + key];
    if (!seen && (!hasMap || def.rooms[key].drop)) continue; // a drop-in room is on no map
    g.fillRect(ctx, x + rx * 8 + 1, y + ry * 4, 6, 3, seen ? 'b2' : 'b4');
    // stairs and holes, once the room is known
    for (const t of F.tiles(def, key)) { g.fillRect(ctx, x + rx * 8 + 1 + (t.ch === F.DROP ? 4 : 1), y + ry * 4 + 1, 1, 1, t.ch === F.DROP ? 'k' : t.ch === F.UP ? 'w' : 'g3'); if (t.ch === F.DROP) break; }
  }
  const bk = Object.keys(def.rooms).find(k => def.rooms[k].boss);
  const marks = hasComp && bk && Gm.compassMarks(v.n, bk);
  if (marks && F.idx(bk) === here && (HH.frame >> 3) & 1) { const [bx, by] = F.local(bk); g.fillRect(ctx, x + bx * 8 + 3, y + by * 4 + 1, 2, 1, 'r2'); }
  const r = Gm.room, rk = r.kind === 'cellar' ? r.from.x + ',' + r.from.y : r.rx + ',' + r.ry;
  const [rx, ry] = F.local(rk);
  // you are here: the current room flashes between bright yellow and a white frame around it
  const hx = x + rx * 8, hy = y + ry * 4;
  if ((HH.frame >> 4) & 1) g.fillRect(ctx, hx + 1, hy, 6, 3, 'y1');
  else { g.fillRect(ctx, hx, hy - 1, 8, 5, 'w'); g.fillRect(ctx, hx + 1, hy, 6, 3, 'b2'); g.fillRect(ctx, hx + 3, hy + 1, 2, 1, 'y2'); }
  if (nf > 1) F.drawTabs(ctx, x, y, def, here, marks ? F.idx(bk) : -1);
};
// floor tabs down the map's right edge, highest floor on top; the floor's name beside the current one
F.drawTabs = function (ctx, x, y, def, here, bossFloor) {
  const g = HH.gfx, nf = F.count(def);
  const order = [...Array(nf).keys()].sort((a, b) => F.level(def, b) - F.level(def, a));
  const tx = x + 58, h = Math.min(6, Math.floor(30 / nf));
  g.fillRect(ctx, tx - 1, y - 1, 8, nf * h + 1, 'k');
  order.forEach((i, j) => {
    const ty = y + j * h;
    g.fillRect(ctx, tx, ty, 6, h - 1, i === here ? 'y1' : 'g3');
    if (i === bossFloor && i !== here && (HH.frame >> 3) & 1) g.fillRect(ctx, tx + 2, ty + 1, 2, Math.max(1, h - 3), 'r2');
  });
  const name = F.name(def, here), w = g.tinyW(name);
  g.fillRect(ctx, tx - w - 3, y - 1, w + 2, 7, 'k');
  g.tiny(ctx, name, tx - w - 2, y, 'y1');
};

// ---------- art (original): stairs up, stairs down, a hole ----------
const R = (g, x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < 16 && yy < 16) g[yy * 16 + xx] = c; };
// up: steps climbing away from the hero, lighter toward the top, an arrowhead on the top step
G.PAINT.fup = function (g) {
  R(g, 0, 0, 16, 16, 1);
  for (let i = 0; i < 5; i++) { R(g, 1 + i, 13 - i * 3, 14 - i * 2, 2, i < 2 ? 2 : 3); R(g, 1 + i, 15 - i * 3, 14 - i * 2, 1, 1); }
  R(g, 7, 1, 2, 1, 3); R(g, 6, 2, 4, 1, 3);
};
// down: steps sinking into the dark, darker toward the bottom
G.PAINT.fdown = function (g) {
  R(g, 0, 0, 16, 16, 1);
  for (let i = 0; i < 4; i++) { R(g, 1 + i, 1 + i * 3, 14 - i * 2, 2, i < 1 ? 3 : 2); }
  R(g, 5, 13, 6, 3, 1); R(g, 7, 14, 2, 1, 2);
};
// a hole: a ragged round pit with a broken rim
G.PAINT.drop = function (g) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x + 0.5 - 8, dy = y + 0.5 - 8.5, d = Math.sqrt(dx * dx + dy * dy * 1.2);
    if (d < 7.4 + ((x * 7 + y * 3) % 3) * 0.3) g[y * 16 + x] = d < 5.6 ? 1 : 2;
  }
  for (const [x, y] of [[2, 6], [13, 5], [4, 13], [11, 13], [8, 2]]) g[y * 16 + x] = 3;
};
// their own colours in every vault, so they stand out from any floor (and in Blocky)
G.TILEART.fup = ['fup', 'stepsUp'];
G.TILEART.fdown = ['fdown', 'stepsDown'];
G.TILEART.drop = ['drop', 'pit'];
for (const p of G.DPAL) { p.stepsUp = ['g4', 'g2', 'w']; p.stepsDown = ['k', 'g3', 'g2']; p.pit = ['k', 'g4', 'g3']; }
// a stair down is framed in black everywhere: the land's steps keep their region's stone, cave stairs match the vault's
for (const b of Object.values(G.BIOMES)) { b.stairs = ['k', b.stone[1], b.stone[2]]; b.stepsUp = ['g4', 'g2', 'w']; b.stepsDown = ['k', 'g3', 'g2']; b.pit = ['k', 'g4', 'g3']; }
G.TILEART.stairs = ['stairs', 'stairs'];
const ruinPal0 = G.ruinPal;
G.ruinPal = function (biome) { const p = ruinPal0(biome); if (!p.stepsDown) Object.assign(p, { stairs: ['k', p.stone[1], p.stone[2]], stepsUp: ['g4', 'g2', 'w'], stepsDown: ['k', 'g3', 'g2'], pit: ['k', 'g4', 'g3'] }); return p; };

})(globalThis.HH = globalThis.HH || {});

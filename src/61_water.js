// The water switch (V2b, see PLAN_ROADMAP.md): a lever on one floor of a vault raises or lowers the
// water across another floor.
//   def.water = { lever: 'x,y', at: [tx, ty], floor: i, start: 'high' | 'low', doors: [[x, y, dir, need], ...] }
// Each listed door has a band of water three tiles deep inside room x,y in front of it (on side dir):
//   need 'low':  a shallow channel. High water fills it (no way through); low water drains it to wet
//                stone the hero walks over.
//   need 'high': a deep trench with a pontoon. High water floats the pontoon level with the floor, a
//                bridge across on the door's line; low water leaves a pit with the pontoon at the bottom.
// The lever turns the level over; the level is kept in the save (flag 'wl:n' set = turned from start).
// The solver walks rooms together with the level (64_logic); a vault is unsound if any place the hero
// can reach, at any level, has no way back to the lever (they could be shut out of half the floor).
(function (HH) {
'use strict';
const WA = HH.water = {};
WA.DRY = '\u2237';    // wet stone where a channel drained
WA.FLOAT = '\u224b';  // a pontoon floating level with the floor
WA.PIT = '\u2593';    // a drained trench: a pit
WA.SUNK = '\u2252';   // the pontoon lying at the bottom of a drained trench
// the same two across a band in front of a side door (the crossing runs left to right)
WA.FLOAT_H = '\u224c'; WA.SUNK_H = '\u2253';
WA.LEVER_HI = '\u22a4'; WA.LEVER_LO = '\u22a5'; // the lever up (water high) and down (water low)
WA.DEPTH = 3;
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const D_ = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
WA.other = (lv) => (lv === 'high' ? 'low' : 'high');
// the level for a turned (true) or unturned lever
WA.level = (def, turned) => (!def.water ? null : turned ? WA.other(def.water.start) : def.water.start);
// 'x,y,dir' -> need, on both sides of each door
WA.table = function (def) {
  const t = {};
  if (!def.water) return t;
  for (const [x, y, dir, need] of def.water.doors) {
    const [dx, dy] = D_[dir];
    t[x + ',' + y + ',' + dir] = need; t[(x + dx) + ',' + (y + dy) + ',' + OPP[dir]] = need;
  }
  return t;
};
// the band's tiles in front of a door, and the tiles on the door's line (the pontoon)
WA.band = function (dir) {
  const out = [], line = [], N = WA.DEPTH;
  const xs = dir === 'left' ? [2, 1 + N] : dir === 'right' ? [14 - N, 13] : [2, 13];
  const ys = dir === 'up' ? [2, 1 + N] : dir === 'down' ? [9 - N, 8] : [2, 8];
  for (let ty = ys[0]; ty <= ys[1]; ty++) for (let tx = xs[0]; tx <= xs[1]; tx++) {
    out.push([tx, ty]);
    if ((dir === 'left' || dir === 'right') ? ty === 5 : (tx === 7 || tx === 8)) line.push([tx, ty]);
  }
  return { tiles: out, line };
};
// the tiles to paint in room k at a level: [{ tx, ty, ch }]
WA.paint = function (def, k, level) {
  const out = [];
  if (!def.water) return out;
  const w = def.water;
  for (const [x, y, dir, need] of w.doors) {
    if (x + ',' + y !== k) continue;
    const b = WA.band(dir), onLine = new Set(b.line.map(p => p.join(',')));
    for (const [tx, ty] of b.tiles) {
      let ch;
      if (need === 'low') ch = level === 'low' ? WA.DRY : 'w';
      else if (onLine.has(tx + ',' + ty)) { const side = dir === 'left' || dir === 'right'; ch = level === 'high' ? (side ? WA.FLOAT_H : WA.FLOAT) : (side ? WA.SUNK_H : WA.SUNK); }
      else ch = level === 'high' ? 'w' : WA.PIT;
      out.push({ tx, ty, ch });
    }
  }
  if (w.lever === k) out.push({ tx: w.at[0], ty: w.at[1], ch: level === 'high' ? WA.LEVER_HI : WA.LEVER_LO });
  return out;
};
// What is wrong with a vault's water (empty when sound)
WA.check = function (def) {
  const w = def.water, out = [];
  if (!w) return out;
  const F = HH.floors;
  if (!def.rooms[w.lever]) out.push('the lever room ' + w.lever + ' is missing');
  else if (F && F.idx(w.lever) === w.floor) out.push('the lever is on the floor it floods');
  if (w.start !== 'high' && w.start !== 'low') out.push('water starts neither high nor low');
  const doorSet = new Set(def.doors.map(([x, y, dir]) => x + ',' + y + ',' + dir));
  const bands = {};
  for (const [x, y, dir, need] of w.doors) {
    const k = x + ',' + y, [dx, dy] = D_[dir], back = (x + dx) + ',' + (y + dy) + ',' + OPP[dir];
    if (!doorSet.has(k + ',' + dir) && !doorSet.has(back)) out.push('no door at ' + k + ' ' + dir);
    if (F && F.idx(k) !== w.floor) out.push('water at ' + k + ' is not on the flooded floor');
    if (need !== 'low' && need !== 'high') out.push('water at ' + k + ' needs neither high nor low');
    for (const [tx, ty] of WA.band(dir).tiles) (bands[k] = bands[k] || new Set()).add(tx + ',' + ty);
  }
  // stairs, holes and the lever never sit in a band
  if (F) for (const k of Object.keys(bands)) for (const t of F.tiles(def, k)) if (bands[k].has(t.tx + ',' + t.ty)) out.push('a ' + (t.ch === F.DROP ? 'hole' : 'stairway') + ' in the water at ' + k);
  if (bands[w.lever] && bands[w.lever].has(w.at.join(','))) out.push('the lever is in the water');
  // from every place the hero can be, at either level, the lever can be reached again
  if (HH.logic && !out.length) {
    const r = HH.logic.vault(def, { bombs: true, tok: new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean)) });
    if (!r.levels || !r.levels.size) out.push('the lever is never reached');
    for (const st of r.stuck || []) out.push('no way back to the lever from ' + st);
  }
  return out;
};

})(globalThis.HH = globalThis.HH || {});

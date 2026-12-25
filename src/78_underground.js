// The underground: every vault lies under the overworld, one room beneath one screen. The entry room
// sits under the vault's entrance; the rest spreads out from there, inside the map's edges, never under
// a cave (a cave is one room under its own screen) and never into another vault.
// Quests 1 and 2 keep their layouts in fixed tables (QS.UNDER_Q1, QS.UNDER_Q2: old room -> screen).
// Custom Quest lays its vaults out when the quest is made, from the seed, and keeps them.
// Also found here: the shortcut ladder (a room deep inside climbs to a hatch on the screen above) and the
// skylight (a mossy grate above a dark room; clear it and daylight reaches the room).
// Deterministic: integer math and HH.rng only.
(function (HH) {
'use strict';
const QS = HH.quests;
const U = HH.under = {};

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const FLIP = { x: { left: 'right', right: 'left', up: 'up', down: 'down' }, y: { up: 'down', down: 'up', left: 'left', right: 'right' } };
U.SPAN = 8; // a vault fits in an 8x8 block of screens (its map in the HUD is 8x8 rooms)
const key = (x, y) => x + ',' + y;
// a vault's main-floor rooms: only they lie under the map; other floors (V2, 61_floors.js) keep their keys
U.mainRooms = (def) => Object.keys(def.rooms).filter(k => !HH.floors || HH.floors.main(k));
const pt = (k) => k.split(',').map(Number);
const dirTo = (ax, ay, bx, by) => { for (const d in DIRS) if (DIRS[d][0] === bx - ax && DIRS[d][1] === by - ay) return d; return null; };

// The vault's rooms joined by doors: { room: [[other, dir], ...] }.
U.graph = function (def) {
  const adj = {};
  for (const k of U.mainRooms(def)) adj[k] = [];
  for (const [x, y, dir, kind] of def.doors) {
    const a = key(x, y), b = key(x + DIRS[dir][0], y + DIRS[dir][1]);
    if (!adj[a] || !adj[b]) continue;
    adj[a].push([b, dir, kind]); adj[b].push([a, OPP[dir], kind]);
  }
  return adj;
};

// Lay a vault out under the map. site: the entrance screen [sx, sy]. blocked(x, y): taken or off the map.
// Each room keeps its old direction from the room before it where it can (after an optional mirror
// left-right and/or top-bottom); the layout with the fewest changes wins. Returns { old key: 'x,y' } or null.
U.embed = function (def, site, blocked, opts) {
  opts = opts || {};
  const adj = U.graph(def), entry = key(...def.entry);
  // rooms in breadth-first order from the entry, each with the room it is reached from
  const order = [entry], from = { [entry]: null };
  for (let i = 0; i < order.length; i++) for (const [b, dir] of adj[order[i]]) if (!(b in from)) { from[b] = [order[i], dir]; order.push(b); }
  if (order.length !== U.mainRooms(def).length) return null; // a room with no door: never in our vaults
  const flips = opts.flips || [[0, 0], [1, 0], [0, 1], [1, 1]];
  let best = null;
  for (const [fx, fy] of flips) {
    const turn = (d) => { if (fx) d = FLIP.x[d]; if (fy) d = FLIP.y[d]; return d; };
    const pos = { [entry]: site.slice() }, used = new Set([key(...site)]);
    let budget = opts.budget || 40000, found = null;
    const box = [site[0], site[0], site[1], site[1]];
    const go = (i, dev) => {
      if (found || --budget < 0) return;
      if (best && dev >= best.dev) return;
      if (i === order.length) { found = { pos: Object.assign({}, pos), dev }; return; }
      const k = order[i], [p, d0] = from[k], pref = turn(d0);
      const tries = [pref, ...['up', 'left', 'right', 'down'].filter(d => d !== pref)];
      for (const d of tries) {
        const [px, py] = pos[p], x = px + DIRS[d][0], y = py + DIRS[d][1], c = key(x, y);
        if (used.has(c) || blocked(x, y)) continue;
        const nb = [Math.min(box[0], x), Math.max(box[1], x), Math.min(box[2], y), Math.max(box[3], y)];
        if (nb[1] - nb[0] >= U.SPAN || nb[3] - nb[2] >= U.SPAN) continue;
        // every door to a room already placed must join neighbours
        let okDoors = true;
        for (const [b] of adj[k]) if (pos[b] && Math.abs(pos[b][0] - x) + Math.abs(pos[b][1] - y) !== 1) { okDoors = false; break; }
        if (!okDoors) continue;
        const keep = box.slice();
        box[0] = nb[0]; box[1] = nb[1]; box[2] = nb[2]; box[3] = nb[3];
        pos[k] = [x, y]; used.add(c);
        go(i + 1, dev + (d === pref ? 0 : 1) + (opts.cost ? opts.cost(x, y) : 0));
        delete pos[k]; used.delete(c);
        box[0] = keep[0]; box[1] = keep[1]; box[2] = keep[2]; box[3] = keep[3];
        if (found) return;
      }
    };
    go(1, 0);
    if (found && (!best || found.dev < best.dev)) best = found;
    if (best && best.dev === 0) break;
  }
  if (!best) return null;
  const out = {};
  for (const k of order) out[k] = key(...best.pos[k]);
  out._dev = best.dev;
  return out;
};

// Rewrite a vault for its place underground. map: { old room: 'screen x,y' }. The vault keeps its
// rooms, doors and contents; only where each room lies (and so which way each door faces) changes.
// Room keys stay local to the vault's 8x8 block, whose top-left screen is def.under.at.
U.transform = function (def, map) {
  const W = Object.keys(map).filter(k => k[0] !== '_').map(k => [k, pt(map[k])]);
  const ox = Math.min(...W.map(([, p]) => p[0])), oy = Math.min(...W.map(([, p]) => p[1]));
  const loc = {};
  for (const [k, p] of W) loc[k] = [p[0] - ox, p[1] - oy];
  const newDir = (a, d) => { const b = key(pt(a)[0] + DIRS[d][0], pt(a)[1] + DIRS[d][1]); return loc[b] ? dirTo(...loc[a], ...loc[b]) : null; };
  // a water band (V2b) faces its door: the door may face another way under the map
  if (def.water) for (const d of def.water.doors) { const a = key(d[0], d[1]); if (loc[a]) d[2] = newDir(a, d[2]) || d[2]; }
  const rooms = {}, remap = {};
  for (const [k, rm] of Object.entries(def.rooms)) {
    if (!loc[k]) { rooms[k] = rm; continue; } // another floor
    const nk = key(...loc[k]);
    remap[k] = nk;
    if (rm.shut) rm.shut = rm.shut.map(d => newDir(k, d)).filter(Boolean);
    rooms[nk] = rm;
  }
  const doors = [];
  for (const [x, y, dir, kind] of def.doors) {
    const a = key(x, y);
    if (!loc[a]) { doors.push([x, y, dir, kind]); continue; } // another floor
    const d = newDir(a, dir);
    if (d) doors.push([...loc[a], d, kind]);
  }
  for (const c of Object.values(def.cellars || {})) if (c.back) c.back = loc[key(...c.back)].slice();
  const entry = loc[key(...def.entry)];
  def.rooms = rooms; def.doors = doors; def.entry = entry.slice();
  delete def._doors;
  // the stair up to the entrance: the entry room's free side, the bottom wall when it can
  const used = new Set(doors.filter(([x, y]) => x === entry[0] && y === entry[1]).map(d => d[2]));
  for (const [x, y, dir] of doors) { const [dx, dy] = DIRS[dir]; if (x + dx === entry[0] && y + dy === entry[1]) used.add(OPP[dir]); }
  const exit = ['down', 'left', 'right', 'up'].find(d => !used.has(d));
  def.under = { at: [ox, oy], exit, remap };
  if (HH.floors) HH.floors.remap(def, remap);
  return def;
};

// Where a vault room lies: its screen. And what lies under a screen.
U.screenOf = (def, k) => { const [x, y] = pt(k); return [def.under.at[0] + x, def.under.at[1] + y]; };
U.at = (Q, sx, sy) => (Q.under && Q.under[key(sx, sy)]) || null;

// Cells under the map taken by caves (each cave is one room under its own screen).
function caveCells(Q) {
  const out = new Map();
  for (const [id, c] of Object.entries(Q.caves || {})) if (c.at) out.set(key(...c.at), id);
  return out;
}

// Quests 1 and 2: the fixed tables.
U.applyFixed = function (vaults, table, dungeons) {
  for (const [n, def] of Object.entries(vaults)) {
    const map = table && table[n];
    if (!map || !dungeons[n]) continue;
    U.transform(def, map);
  }
};

// Lay out every vault of a quest. A cave in the way may move to another empty screen of its own
// 2x2 block (the four screens of a block always join with no gate, so every route stays the same);
// that costs more than bending the vault. Sites with the least room around them go first.
// opts.flips(n): the mirror order to try for vault n. Returns { maps: { n: map }, moves: { cave: [x, y] } } or null.
U.layout = function (Q, opts) {
  opts = opts || {};
  const M = Q.macro || HH.ow.parseMacro(Q.macroText);
  const start = Q.start ? key(Q.start.sx, Q.start.sy) : '';
  const sites = Object.entries(Q.dungeons).filter(([n]) => Q.vaults[n]);
  const fixed = new Set(sites.map(([, at]) => key(...at)));
  const run = (sites) => {
  const caveAt = caveCells(Q);
  const pinned = new Set(Object.entries(Q.caves).filter(([, c]) => c.approach || key(...c.at) === start).map(([id]) => id));
  const rooms = new Set(), moves = {}, maps = {};
  const towns = QS.townScreens ? QS.townScreens() : new Map();
  const lairs = QS.wardenScreens ? QS.wardenScreens(Q) : new Set();
  const isFeat = (c) => caveAt.has(c) || fixed.has(c) || towns.has(c) || lairs.has(c);
  // empty screens a cave at x,y may move to: up to three steps away over open edges (no gate, no wall),
  // the same land first, then nearest, then its own 2x2 block before the next
  const spare = (x, y, also) => {
    const out = [], seen = new Set([key(x, y)]);
    let ring = [[x, y]];
    for (let step = 1; step <= 3; step++) {
      const next = [];
      for (const [ax, ay] of ring) for (const d of HH.DIR_LIST) {
        if (HH.ow.edge(M, ax, ay, d) !== '.') continue;
        const bx = ax + DIRS[d][0], by = ay + DIRS[d][1], c = key(bx, by);
        if (seen.has(c)) continue;
        seen.add(c); next.push([bx, by]);
        if (!isFeat(c) && !rooms.has(c) && c !== start && !(also && also.has(c))) out.push([bx, by, step]);
      }
      ring = next;
    }
    const blk = (p) => ((p[0] >> 1) === (x >> 1) && (p[1] >> 1) === (y >> 1)) ? 0 : 1;
    const bio = (p) => M.biome[p[1]][p[0]] === M.biome[y][x] ? 0 : 1;
    return out.sort((a, b) => bio(a) - bio(b) || a[2] - b[2] || blk(a) - blk(b) || a[1] - b[1] || a[0] - b[0]).map(p => [p[0], p[1]]);
  };
  for (const [n, at] of sites) {
    const site = key(...at);
    for (let guard = 0; ; guard++) {
      if (guard > 12) return { fail: n };
      const blocked = (x, y) => {
        if (x < 0 || y < 0 || x >= M.cols || y >= M.rows) return true;
        const c = key(x, y);
        if (rooms.has(c) || (fixed.has(c) && c !== site)) return true;
        const id = caveAt.get(c);
        return id !== undefined && (pinned.has(id) || !spare(x, y).length);
      };
      const cost = (x, y) => caveAt.has(key(x, y)) ? 4 : 0;
      const map = U.embed(Q.vaults[n], at, blocked, { flips: opts.flips ? opts.flips(+n) : undefined, budget: opts.budget || 60000, cost });
      if (!map) return { fail: n };
      delete map._dev;
      const mine = new Set(Object.values(map));
      // move the caves the vault runs under; a cave with nowhere to go stays and blocks the next try
      const plan = [];
      let stuck = null;
      const claim = new Set();
      for (const c of mine) {
        const id = caveAt.get(c);
        if (id === undefined) continue;
        const [x, y] = pt(c), to = spare(x, y, new Set([...mine, ...claim]))[0];
        if (!to) { stuck = id; break; }
        claim.add(key(...to)); plan.push([id, c, to]);
      }
      if (stuck) { pinned.add(stuck); continue; }
      for (const [id, c, to] of plan) { caveAt.delete(c); caveAt.set(key(...to), id); moves[id] = to; }
      for (const c of mine) rooms.add(c);
      maps[n] = map;
      break;
    }
  }
  return { maps, moves };
  };
  // the hemmed-in sites first; a vault that fails moves to the front and the layout starts over
  const caves0 = caveCells(Q);
  const space = (at) => { let c = 0; for (let y = at[1] - 3; y <= at[1] + 3; y++) for (let x = at[0] - 3; x <= at[0] + 3; x++) if (x >= 0 && y >= 0 && x < M.cols && y < M.rows && !caves0.has(key(x, y)) && !fixed.has(key(x, y))) c++; return c; };
  let order = sites.slice().sort((a, b) => space(a[1]) - space(b[1]) || a[1][1] - b[1][1] || a[1][0] - b[1][0]);
  for (let i = 0; i < 8; i++) {
    const res = run(order);
    if (!res.fail) return res;
    order = [order.find(([n]) => n === res.fail)].concat(order.filter(([n]) => n !== res.fail));
  }
  return null;
};

// Custom Quest: lay the vaults out from the seed's own rng (r), moving caves as needed.
// Returns false when some vault does not fit (the attempt is then re-rolled).
U.placeAll = function (Q, r) {
  const fl = {};
  for (const n of Object.keys(Q.dungeons)) fl[n] = r.shuffle([[0, 0], [1, 0], [0, 1], [1, 1]]);
  const res = U.layout(Q, { flips: (n) => fl[n], budget: 20000 });
  if (!res) return false;
  for (const [id, to] of Object.entries(res.moves)) Q.caves[id].at = to.slice();
  for (const [n, map] of Object.entries(res.maps)) U.transform(Q.vaults[n], map);
  Q.caveMoves = res.moves;
  return true;
};

// ---------- the occupancy table, ladders and skylights (after layout; called by makeQuest) ----------
// Screens joined to the entrance with no gate between them: a ladder may only climb out there, so
// the shortcut never lands the hero somewhere the quest has not opened yet.
function plainReach(M, at) {
  const seen = new Set([key(...at)]), q = [at];
  while (q.length) {
    const [x, y] = q.pop();
    for (const d of HH.DIR_LIST) {
      if (HH.ow.edge(M, x, y, d) !== '.') continue;
      const [dx, dy] = DIRS[d], k = key(x + dx, y + dy);
      if (!seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); }
    }
  }
  return seen;
}
// Doors walked from the entry to each room.
function depth(def) {
  const adj = U.graph(def), e = key(...def.entry), dep = { [e]: 0 }, q = [e];
  while (q.length) { const k = q.shift(); for (const [b, , kind] of adj[k]) if (dep[b] === undefined) { dep[b] = dep[k] + (kind === 'k' ? 3 : 1); q.push(b); } }
  return dep;
}
// A floor tile on the room's top row for the ladder: clear of doorways, traps, the push block and its stairs,
// and of stairways and holes to other floors (avoid: their tiles, V2).
U.LADDER_COLS = [4, 11, 3, 12, 5, 10];
U.ladderTile = function (rd, avoid) {
  const tpl = QS.TEMPLATES[rd.t] || QS.TEMPLATES.empty;
  const traps = rd.traps || (rd.e || []).some(([t]) => HH.ENEMIES && HH.ENEMIES[t] && HH.ENEMIES[t].trap) && [[2, 2], [13, 2], [2, 8], [13, 8]] || [];
  for (const tx of U.LADDER_COLS) {
    if (tpl[0][tx - 2] !== '_' || tpl[1][tx - 2] !== '_') continue;
    if (traps.some(([x, y]) => Math.abs(x - tx) <= 1 && y <= 3)) continue;
    if (rd.push && rd.push[1] <= 3 && Math.abs(rd.push[0] - tx) <= 1) continue;
    if (rd.stairs && rd.stairs[1] <= 3 && Math.abs(rd.stairs[0] - tx) <= 1) continue;
    if (avoid && avoid.some(t => t.ty <= 4 && Math.abs(t.tx - tx) <= 1)) continue;
    return [tx, 2];
  }
  return null;
};
// The same test the vault code uses for dark rooms (86_gear.js), on a room key.
U.dark = (n, def, k) => { const [x, y] = pt(k); return n >= 3 && !def.rooms[k].boss && k !== key(...def.entry) && (x * 7 + y * 3 + n) % 3 === 0; };

U.build = function (Q) {
  const M = Q.macro || (Q.macro = HH.ow.parseMacro(Q.macroText));
  for (const def of Object.values(Q.vaults || {})) U.undrop(def); // built afresh each time
  const under = {};
  for (const [c, id] of caveCells(Q)) under[c] = { cave: id };
  const feats = new Set(Object.values(Q.caves || {}).map(c => key(...c.at)).concat(Object.values(Q.dungeons || {}).map(a => key(...a))).concat(Object.values(Q.openPieces || {}).map(a => key(...a))).concat(QS.townScreens ? [...QS.townScreens().keys()] : []).concat(QS.wardenScreens ? [...QS.wardenScreens(Q)] : []));
  const start = Q.start ? key(Q.start.sx, Q.start.sy) : '';
  const extra = []; // features above: hatches and grates
  for (const [n, def] of Object.entries(Q.vaults || {})) {
    if (!def.under || !Q.dungeons[n]) continue;
    for (const k of U.mainRooms(def)) under[key(...U.screenOf(def, k))] = { n: +n, k };
  }
  const claimed = new Set();
  for (const [n, def] of Object.entries(Q.vaults || {})) {
    if (!def.under || !Q.dungeons[n]) continue;
    const free = (k) => { const c = key(...U.screenOf(def, k)); return !feats.has(c) && !claimed.has(c) && c !== start; };
    const entry = key(...def.entry), dep = depth(def), reach = plainReach(M, Q.dungeons[n]);
    // the ladder: the deepest plain room (not the entry, a guardian's or a mini-boss's, one that seals, the shard's or a gated one)
    def.under.ladder = null;
    if (Object.keys(def.rooms).length >= 8) {
      const cand = U.mainRooms(def).filter(k => {
        const rd = def.rooms[k];
        return k !== entry && !rd.boss && !rd.mini && !(rd.shut && rd.shut.length) && rd.t !== 'shard' && !rd.gate && !rd.cellar && dep[k] >= 3 && free(k) && reach.has(key(...U.screenOf(def, k))) && U.ladderTile(rd, HH.floors.tiles(def, k));
      }).sort((a, b) => dep[b] - dep[a] || (a < b ? -1 : 1));
      if (cand.length) {
        const k = cand[0];
        def.under.ladder = { k, tile: U.ladderTile(def.rooms[k], HH.floors.tiles(def, k)), at: U.screenOf(def, k) };
        claimed.add(key(...def.under.ladder.at));
        extra.push([def.under.ladder.at, { hatch: +n }]);
      }
    }
    // the skylight: one dark room, under a screen with nothing else on it
    def.under.sky = null;
    const dark = U.mainRooms(def).filter(k => U.dark(+n, def, k) && free(k)).sort((a, b) => dep[a] - dep[b] || (a < b ? -1 : 1));
    if (dark.length) {
      const k = dark[0];
      def.under.sky = { k, at: U.screenOf(def, k) };
      claimed.add(key(...def.under.sky.at));
      extra.push([def.under.sky.at, { grate: +n }]);
    }
  }
  // drop-ins: thin ground over a sealed room beside a vault room the hero can walk out from
  const picks = [];
  for (const [n, def] of Object.entries(Q.vaults || {})) {
    if (!def.under || !Q.dungeons[n] || def.final) continue;
    const dist = U.plainDist(def), reach = plainReach(M, Q.dungeons[n]), [ox, oy] = def.under.at;
    const table = {};
    for (const [x, y, dir] of def.doors) { table[key(x, y) + ',' + dir] = 1; table[key(x + DIRS[dir][0], y + DIRS[dir][1]) + ',' + OPP[dir]] = 1; }
    let best = null;
    for (const k of Object.keys(dist).sort()) {
      if (def.rooms[k].boss) continue;
      const [x, y] = k.split(',').map(Number);
      for (const dir of ['up', 'right', 'down', 'left']) {
        if (table[k + ',' + dir] || (k === key(...def.entry) && dir === def.under.exit)) continue;
        const lx = x + DIRS[dir][0], ly = y + DIRS[dir][1], nk = key(lx, ly);
        if (lx < 0 || ly < 0 || lx >= U.SPAN || ly >= U.SPAN || def.rooms[nk]) continue;
        const wx = ox + lx, wy = oy + ly, c = key(wx, wy);
        if (wx >= M.cols || wy >= M.rows || under[c] || feats.has(c) || claimed.has(c) || c === start || !reach.has(c)) continue;
        if (!best || dist[k] > best.score) best = { n: +n, from: k, k: nk, dir, at: [wx, wy], score: dist[k] };
      }
    }
    if (best && best.score >= 1) picks.push(best);
  }
  picks.sort((a, b) => b.score - a.score || a.n - b.n);
  for (const p of picks.slice(0, U.DROPS)) {
    const def = Q.vaults[p.n], [fx, fy] = p.from.split(',').map(Number);
    def.rooms[p.k] = { t: U.DROP_ROOM, e: [], drop: true, item: 'purse' };
    def.doors.push([fx, fy, p.dir, 'x']);
    delete def._doors;
    def.under.drop = { k: p.k, from: p.from, dir: p.dir, at: p.at };
    under[key(...p.at)] = { n: p.n, k: p.k };
    claimed.add(key(...p.at));
    extra.push([p.at, { thin: p.n }]);
  }
  Q.under = under;
  return extra;
};
// How many drop-ins a quest has, and the room each one falls into.
U.DROPS = 3;
U.DROP_ROOM = 'corners';
// Take a vault's drop-in room away again (U.build adds it afresh).
U.undrop = function (def) {
  const d = def.under && def.under.drop;
  if (!d) return;
  delete def.rooms[d.k];
  def.doors = def.doors.filter(x => x[3] !== 'x');
  delete def._doors;
  def.under.drop = null;
};
// Rooms reached from the entry through plain open doors only, never through a shutter room,
// a gate or a guardian's room: { room: doors walked }. A hero dropped beside one can always walk out.
U.plainDist = function (def) {
  const adj = U.graph(def), e = key(...def.entry), dist = { [e]: 0 }, q = [e];
  while (q.length) {
    const k = q.shift();
    for (const [b, , kind] of adj[k]) {
      const rd = def.rooms[b];
      if (kind !== 'o' || dist[b] !== undefined || rd.gate || rd.boss || (rd.shut && rd.shut.length)) continue;
      dist[b] = dist[k] + 1; q.push(b);
    }
  }
  return dist;
};

// Is this vault room lit from above (its skylight's moss cleared)?
U.skyLit = (s, n, def, k) => !!(def.under && def.under.sky && def.under.sky.k === k && s.flags['sky:' + n]);
// Has the shortcut ladder of vault n been climbed (its hatch unbolted)?
U.hatchOpen = (s, n) => !!s.flags['hatch:' + n];

})(globalThis.HH = globalThis.HH || {});

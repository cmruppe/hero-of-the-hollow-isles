// Floors for generated vaults (V2c): Custom Quest with VAULT FLOORS on. Runs after a vault is made
// and its mini-boss placed, from its own rng, so a code with floors off makes exactly what it made before.
//  - A floor is a branch of the vault moved off the main floor: its door to the rest becomes a stairway
//    (down to a basement, up to a tower), so the generator's key logic holds and the solver checks it.
//    Vaults 1-3 keep one floor; 4-6 sometimes get a second; 7-9 a second and often a third (one
//    basement and one tower, both off the main floor). The guardian, mini-boss or big chest may go too.
//  - A hole sometimes drops from the upper floor to the room the stairs left from (a tower), or from
//    the room before the stairs into the basement's first room, so a fall always lands where the
//    hero has a way back.
//  - A water switch on about half the vaults with floors: the lever on one floor, channels and trenches
//    before doors on another, kept only when the solver proves no one can be shut out.
//  - Stairs, holes, bands and the lever never cut a room's doors or its treasure off from each other.
//  - Anything that does not check out is dropped, leaving the one-floor vault as it was.
(function (HH) {
'use strict';
const F = HH.floors, WA = HH.water, L = HH.logic;
const VF = HH.vaultfloors = {};
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const DOOR_IN = { up: [[7, 2], [8, 2]], down: [[7, 8], [8, 8]], left: [[2, 5]], right: [[13, 5]] }; // the floor inside each door
const NAMES = { '-2': 'B2', '-1': 'B1', 0: '1F', 1: '2F', 2: '3F' };
const pt = (k) => k.split(',').map(Number);
const W = () => HH.world, D = () => HH.dungeon;

// the doors of room k: [[dir, kind]]
function doorsOf(def, k) {
  const [x, y] = pt(k), out = [];
  for (const [dx0, dy0, dir, kind] of def.doors) {
    if (dx0 === x && dy0 === y) out.push([dir, kind]);
    const [dx, dy] = DIRS[dir];
    if (dx0 + dx === x && dy0 + dy === y) out.push([{ up: 'down', down: 'up', left: 'right', right: 'left' }[dir], kind]);
  }
  return out;
}
// Can the hero still get between the room's doors and its treasure with these tiles blocked?
// Every side a door could be on counts (laying the vault under the map can turn its doors), but the
// one a water band stands before (skip). blocked: a Set of 'tx,ty'.
VF.roomOk = function (def, k, blocked, also, skip) {
  const rows = D().rows(def, ...pt(k));
  const open = (tx, ty) => tx >= 2 && ty >= 2 && tx <= 13 && ty <= 8 && !blocked.has(tx + ',' + ty) && !W().tt(rows[ty][tx]).solid;
  const goals = [];
  for (const dir of Object.keys(DOOR_IN)) if (dir !== skip) for (const p of DOOR_IN[dir]) if (blocked.has(p.join(',')) || !W().tt(rows[p[1]][p[0]]).solid) goals.push(p);
  for (const t of F.tiles(def, k)) if (!blocked.has(t.tx + ',' + t.ty)) goals.push(...[[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [t.tx + dx, t.ty + dy]).filter(([a, b]) => open(a, b)).slice(0, 1));
  if (also) goals.push(...also);
  // the shortcut ladder up to the land (laid under the map): its tile stays clear, its foot reachable
  const lad = def.under && def.under.ladder;
  if (lad && lad.k === k) { if (blocked.has(lad.tile.join(','))) return false; goals.push([lad.tile[0], lad.tile[1] + 1]); }
  const rm = def.rooms[k];
  if (rm.item) goals.push(D().itemSpot({ get: (tx, ty) => (blocked.has(tx + ',' + ty) ? '#' : rows[ty][tx]) }));
  const g = goals.filter(([a, b]) => open(a, b));
  if (g.length < goals.length) return false; // a door or the treasure itself is blocked
  if (!g.length) return true;
  const seen = new Set([g[0].join(',')]), q = [g[0]];
  while (q.length) {
    const [a, b] = q.pop();
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = (a + dx) + ',' + (b + dy); if (!seen.has(n) && open(a + dx, b + dy)) { seen.add(n); q.push([a + dx, b + dy]); } }
  }
  return g.every(p => seen.has(p.join(',')));
};
// a tile for a stairway or a hole in room k: open floor all round, near the middle, keeping the room whole
function spot(def, k, r, extraBlocked) {
  const rows = D().rows(def, ...pt(k));
  const taken = new Set(F.tiles(def, k).map(t => t.tx + ',' + t.ty));
  const cand = [];
  for (let ty = 3; ty <= 7; ty++) for (let tx = 3; tx <= 12; tx++) {
    if (taken.has(tx + ',' + ty) || (extraBlocked && extraBlocked.has(tx + ',' + ty))) continue;
    if (rows[ty][tx] !== '_' || [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dy]) => rows[ty + dy][tx + dx] === '_').length < 2) continue;
    cand.push([tx, ty]);
  }
  r.shuffle(cand);
  for (const c of cand) {
    const blocked = new Set([...taken, c.join(',')]);
    if (extraBlocked) for (const b of extraBlocked) blocked.add(b);
    if (VF.roomOk(def, k, blocked)) return c;
  }
  return null;
}
VF.spot = spot;
// rooms that never hold a stairway, a hole, a lever or a band
const busy = (def, k) => { const rm = def.rooms[k]; return !rm || k === def.entry.join(',') || rm.boss || rm.mini || rm.cellar || rm.push || rm.stairs || rm.t === 'shard' || (rm.shut && rm.shut.length) || rm.drop; };

// the vault as a tree from the entry: parent of each room, through doors
function tree(def) {
  const parent = {}, start = def.entry.join(','), seen = new Set([start]), q = [start];
  while (q.length) {
    const k = q.shift(), [x, y] = pt(k);
    for (const [dir, kind] of doorsOf(def, k)) {
      const [dx, dy] = DIRS[dir], nk = (x + dx) + ',' + (y + dy);
      if (def.rooms[nk] && !seen.has(nk)) { seen.add(nk); parent[nk] = [k, dir, kind]; q.push(nk); }
    }
  }
  return parent;
}
const subtree = (parent, root) => { const out = [root]; for (let i = 0; i < out.length; i++) for (const [k, p] of Object.entries(parent)) if (p[0] === out[i]) out.push(k); return out; };

// Move the branch from root onto floor i (the door to its parent removed, a stairway in its place).
function moveBranch(def, parent, root, i, r) {
  const [pk, dir] = parent[root], rooms = subtree(parent, root);
  const set = new Set(rooms), nk = (k) => { const [x, y] = pt(k); return F.key(x, y, i); };
  const d = JSON.parse(JSON.stringify(def));
  // the door between parent and root goes
  const [px, py] = pt(pk), [dx, dy] = DIRS[dir];
  d.doors = d.doors.filter(([x, y, dr]) => !((x === px && y === py && dr === dir) || (x === px + dx && y === py + dy && dr === { up: 'down', down: 'up', left: 'right', right: 'left' }[dir])));
  // the branch's rooms and doors shift to the floor
  for (const k of rooms) { d.rooms[nk(k)] = d.rooms[k]; delete d.rooms[k]; }
  d.doors = d.doors.map(([x, y, dr, kind]) => (set.has(x + ',' + y) ? (() => { const [a, b] = pt(nk(x + ',' + y)); return [a, b, dr, kind]; })() : [x, y, dr, kind]));
  delete d._doors;
  const at = spot(d, pk, r), bt = at && spot(d, nk(root), r);
  if (!at || !bt) return null;
  d.links = (d.links || []).concat([{ kind: 'stairs', a: pk, at, b: nk(root), bt }]);
  return { def: d, low: pk, high: nk(root), rooms: rooms.map(nk) };
}

// a hole: from a tower room down to the room the stairs left from; or from the room before the
// stairs down into the basement's first room
function addHole(def, link, level, r) {
  const d = JSON.parse(JSON.stringify(def));
  let from, to;
  if (level > 0) {
    const tower = Object.keys(d.rooms).filter(k => F.idx(k) === F.idx(link.b) && k !== link.b && !busy(d, k));
    if (!tower.length) return null;
    from = r.pick(tower); to = link.a;
  } else {
    const par = tree(d)[link.a];
    if (!par || busy(d, par[0])) return null;
    from = par[0]; to = link.b;
  }
  const at = spot(d, from, r);
  if (!at) return null;
  d.links.push({ kind: 'hole', a: from, at: [at], b: to });
  return F.check(d).length ? null : d;
}

// a water switch: one floor flooded, its lever on another
function addWater(def, r) {
  const floors = [...Array(F.count(def)).keys()];
  for (let tries = 0; tries < 6; tries++) {
    const d = JSON.parse(JSON.stringify(def));
    const fl = r.pick(floors);
    // doors with both rooms on the flooded floor, each a band in one of its rooms
    const choices = [];
    for (const [x, y, dir] of d.doors) {
      const a = x + ',' + y, [dx, dy] = DIRS[dir], b = (x + dx) + ',' + (y + dy);
      if (!d.rooms[a] || !d.rooms[b] || F.idx(a) !== fl || F.idx(b) !== fl) continue;
      const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[dir];
      if (!busy(d, b)) choices.push([...pt(b), back]);
      if (!busy(d, a)) choices.push([x, y, dir]);
    }
    if (!choices.length) continue;
    r.shuffle(choices);
    const bands = [], used = new Set();
    for (const c of choices) {
      if (bands.length >= r.range(1, 2) || used.has(c[0] + ',' + c[1])) continue;
      const k = c[0] + ',' + c[1], band = new Set(WA.band(c[2]).tiles.map(t => t.join(',')));
      // the band blocks no other door, stairway or treasure, and nothing of the room sits in it
      if (F.tiles(d, k).some(t => band.has(t.tx + ',' + t.ty))) continue;
      // (the band's own door is cut off by design: the rest of the room must hold together without it)
      if (!VF.bandOk(d, k, c[2])) continue;
      used.add(k); bands.push([c[0], c[1], c[2], r() < 0.5 ? 'low' : 'high']);
    }
    if (!bands.length) continue;
    const leverRooms = Object.keys(d.rooms).filter(k => F.idx(k) !== fl && !busy(d, k));
    if (!leverRooms.length) continue;
    const lk = r.pick(leverRooms), at = spot(d, lk, r);
    if (!at) continue;
    d.water = { lever: lk, at, floor: fl, start: r() < 0.5 ? 'high' : 'low', doors: bands };
    if (WA.check(d).length) continue;
    return d;
  }
  return null;
}

// Is the vault still sound: the guardian without pods, every treasure with them, floors and water whole
function sound(def) {
  if (F.check(def).length) return false;
  if (def.water && WA.check(def).length) return false;
  const plain = L.vault(def), all = L.vault(def, { bombs: true });
  if (!plain.boss) return false;
  return Object.keys(def.rooms).filter(k => def.rooms[k].item || def.rooms[k].cellar || def.rooms[k].mini).every(k => all.reach.has(k));
}

// A water band before door dir of room k: the rest of the room holds together without that door, and
// the floor just past the band's crossing (where the hero steps off) joins it.
VF.bandOk = function (def, k, dir) {
  const b = WA.band(dir), band = new Set(b.tiles.map(t => t.join(',')));
  const [ix, iy] = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[dir];
  const ends = b.line.map(([x, y]) => [x + ix, y + iy]).filter(([x, y]) => !band.has(x + ',' + y));
  return VF.roomOk(def, k, band, ends, dir);
};

// After the vault is laid under the map: its doors may face new ways, and a door that closed a loop may
// be gone. A water switch whose bands no longer fit, or that now hides any room the vault reaches
// without it, is dropped. Returns false if the floors themselves no longer hold (the seed is re-rolled).
VF.settle = function (def) {
  if (F.check(def).length) return false;
  const w = def.water;
  if (!w) return true;
  let ok = !WA.check(def).length;
  for (const [x, y, dir] of w.doors) if (ok) ok = VF.bandOk(def, x + ',' + y, dir);
  if (ok) ok = VF.roomOk(def, w.lever, new Set([w.at.join(',')]));
  if (ok) {
    const withW = L.vault(def, { bombs: true }).reach, dry = Object.assign({}, def); delete dry.water;
    const without = L.vault(dry, { bombs: true }).reach;
    ok = [...without].every(k => withW.has(k)) && L.vault(def).boss === L.vault(dry).boss;
  }
  if (!ok) delete def.water;
  return true;
};

// add(def, n, r): the vault with floors (a new def), or the same def when none fit
VF.add = function (def, n, r) {
  const extra = n <= 3 ? 0 : n <= 6 ? (r() < 0.6 ? 1 : 0) : (r() < 0.55 ? 2 : 1);
  if (!extra) return def;
  const sides = r() < 0.5 ? [-1, 1] : [1, -1];
  let cur = JSON.parse(JSON.stringify(def));
  const floors = [{ name: '1F', level: 0 }];
  for (let e = 0; e < extra; e++) {
    const level = sides[e], i = floors.length;
    const parent = tree(cur);
    const roots = Object.keys(parent).filter(k => {
      const [pk, , kind] = parent[k];
      if (kind !== 'o' || !F.main(k) || !F.main(pk) || busy(cur, pk)) return false;
      const rm = cur.rooms[k];
      if (rm.shut && rm.shut.length) return false;
      if (rm.boss || rm.mini || rm.t === 'shard') return false;
      const sub = subtree(parent, k), ends = new Set(F.links(cur).flatMap(l => [l.a, l.b]));
      return sub.length <= 9 && !sub.some(x => ends.has(x)); // never a branch holding a stairway or a hole already
    });
    r.shuffle(roots);
    let moved = null;
    for (const root of roots.slice(0, 6)) {
      const m = moveBranch(Object.assign({}, cur, { floors: floors.concat([{ name: NAMES[level], level }]) }), parent, root, i, r);
      if (m && sound(m.def)) { moved = m; break; }
    }
    if (!moved) break;
    floors.push({ name: NAMES[level], level });
    cur = moved.def; cur.floors = floors.slice();
    if (r() < 0.5) { const h = addHole(cur, cur.links[cur.links.length - 1], level, r); if (h && sound(h)) cur = h; }
  }
  if (floors.length < 2) return def;
  cur.floors = floors;
  if (r() < 0.55) { const w = addWater(cur, r); if (w && sound(w)) cur = w; }
  return sound(cur) ? cur : def;
};

})(globalThis.HH = globalThis.HH || {});

// Generated vault layouts for Custom Quest. Same format as the hand-made vaults (63_vaults.js).
// A main path climbs from the entrance to the guardian, with the shard room above it. Locked doors sit
// only on the main path and each key lies before its door, so no key can be spent on a wrong door.
// Side branches carry the cellar with the main item, the map, the compass and pods, some behind
// cracked walls. Deterministic: only the HH.rng passed in.
(function (HH) {
'use strict';
const QS = HH.quests, L = HH.logic;
const VG = HH.vaultgen = {};

// Which room sets a vault draws from: plain rooms always, then water, gaps, mixed, ice and belts
// as the vaults go deeper (63_vaults_rooms.js). Weights: how many tickets each set gets.
const SETS_BY_DEPTH = [
  [1, { plain: 6, water: 2, item: 1 }],
  [3, { plain: 5, water: 2, holes: 2, mixed: 1, item: 1 }],
  [5, { plain: 4, water: 2, holes: 2, mixed: 2, ice: 1, belts: 1, item: 1 }],
  [7, { plain: 3, water: 2, holes: 2, mixed: 2, ice: 2, belts: 2, item: 1 }],
];
VG.roomFor = function (r, n) {
  let w = SETS_BY_DEPTH[0][1];
  for (const [from, sets] of SETS_BY_DEPTH) if (n >= from) w = sets;
  const tickets = [];
  for (const [set, k] of Object.entries(w)) for (let i = 0; i < k; i++) tickets.push(set);
  return r.pick(QS.ROOMSETS[r.pick(tickets)]);
};
VG.arenaFor = (r) => r.pick(QS.ROOMSETS.arena);
const CELLAR = [{ t: 'push', push: [7, 5], stairs: [11, 3] }, { t: 'pushrow', push: [8, 5], stairs: [12, 3] }];
const FOES = { 1: ['blob', 'snake', 'bat'], 2: ['bone', 'kobold', 'wraith', 'wrap', 'wailer'], 3: ['bulwark', 'hexmage', 'gulper', 'grasp'] };
const BOSSES = ['gorgle', 'coilhead', 'tyrant', 'twin', 'devil', 'eyestalk', 'storm', 'warden'];
const NAME_A = ['SALT', 'DRIFT', 'GLOOM', 'THORN', 'MOSS', 'BRINE', 'GULL', 'REEF', 'CINDER', 'FROST', 'HUSH', 'KELP', 'SHALE', 'WRACK', 'DUSK', 'FERN'];
const NAME_B = ['HOLLOW', 'DEEP', 'HALLS', 'WARREN', 'CRYPT', 'GROTTO', 'KEEP', 'CELLARS'];
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const key = (x, y) => x + ',' + y;

// The guardians for vaults 1-8 of one quest, dealt once per quest by the caller's rng.
VG.bosses = (r) => r.shuffle(BOSSES.slice());
// Nine names with no word used twice, dealt once per quest.
VG.names = (r) => { const a = r.shuffle(NAME_A.slice()), b = r.shuffle(NAME_B.slice()); return a.slice(0, 9).map((w, i) => i === 8 ? w + ' SPIRE' : w + ' ' + b[i % b.length]); };

function foes(r, n, big) {
  const tier = n <= 2 ? [1, 1, 2] : n <= 5 ? [1, 2, 2, 3] : [2, 2, 3, 3];
  const v = r() < (n - 1) / 9 ? 1 : 0;
  const out = [], kinds = big ? 2 : 1;
  for (let i = 0; i < kinds; i++) {
    const t = r.pick(tier), type = r.pick(FOES[t]);
    const count = type === 'gulper' || type === 'grasp' ? 1 : t === 3 ? 2 : r.range(2, 4);
    out.push([type, v, count]);
  }
  return out;
}

// One try; returns a def or null.
function tryMake(n, r, opts) {
  const final = !!opts.final;
  const rooms = {}, parent = {}, kids = {}, depth = {};
  const ex = r.range(2, 5), top = final ? r.range(1, 2) : r.range(2, 3);
  const spine = [[ex, 7]];
  // the main path: mostly up, sometimes sideways, never doubling back
  let [x, y] = [ex, 7];
  const used = new Set([key(x, y)]);
  while (y > top) {
    const side = r() < 0.35 && y < 7;
    let nx = x, ny = y - 1;
    if (side) { const dx = r() < 0.5 ? -1 : 1; if (x + dx >= 1 && x + dx <= 6 && !used.has(key(x + dx, y))) { nx = x + dx; ny = y; } }
    x = nx; y = ny; used.add(key(x, y)); spine.push([x, y]);
  }
  const bossAt = spine[spine.length - 1];
  const shardAt = [bossAt[0], bossAt[1] - 1];
  if (spine.length < 5) return null;
  spine.forEach(([sx, sy], i) => { rooms[key(sx, sy)] = {}; depth[key(sx, sy)] = i; if (i) { parent[key(sx, sy)] = key(...spine[i - 1]); } });
  const isSpine = new Set(spine.map(p => key(...p)));
  // side branches, grown from main-path rooms below the guardian
  const target = r.range(12, 15) - (final ? 0 : 1);
  const branchOf = {};
  let guard = 0;
  while (Object.keys(rooms).length < target && guard++ < 400) {
    const from = r.pick(Object.keys(rooms).filter(k => k !== key(...bossAt)));
    const [fx, fy] = from.split(',').map(Number);
    const dir = r.pick(['left', 'right', 'up', 'down']);
    const [dx, dy] = DIRS[dir], tx = fx + dx, ty = fy + dy;
    if (tx < 0 || tx > 7 || ty < 0 || ty > 7 || rooms[key(tx, ty)]) continue;
    if (ty <= bossAt[1] && Math.abs(tx - bossAt[0]) <= 1) continue; // keep the guardian's floor clear
    rooms[key(tx, ty)] = {}; parent[key(tx, ty)] = from;
    branchOf[key(tx, ty)] = isSpine.has(from) ? key(tx, ty) : branchOf[from];
  }
  if (Object.keys(rooms).length < target - 1) return null;
  if (!final) rooms[key(...shardAt)] = { t: 'shard', item: 'shard', how: 'floor' };
  for (const k of Object.keys(rooms)) kids[k] = [];
  for (const [k, p] of Object.entries(parent)) kids[p].push(k);
  const dirTo = (a, b) => { const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number); return Object.keys(DIRS).find(d => DIRS[d][0] === bx - ax && DIRS[d][1] === by - ay); };
  // locks on the main path (never the first step or the guardian's door)
  const lockable = [];
  for (let i = 2; i < spine.length - 1; i++) lockable.push(i);
  r.shuffle(lockable);
  const nLocks = Math.min(lockable.length, final ? 3 : r.range(1, 3));
  const locks = lockable.slice(0, nLocks).sort((a, b) => a - b);
  // region of each room: how many locks lie between it and the entrance
  const region = {};
  const regionOf = (k) => {
    if (region[k] !== undefined) return region[k];
    if (!parent[k]) return (region[k] = 0);
    const base = regionOf(parent[k]);
    const si = spine.findIndex(p => key(...p) === k);
    return (region[k] = base + (si >= 0 && locks.includes(si) ? 1 : 0));
  };
  Object.keys(parent).forEach(regionOf); region[key(ex, 7)] = 0;
  // cracked walls: the first door of up to two branches
  const branchRoots = Object.keys(parent).filter(k => !isSpine.has(k) && isSpine.has(parent[k]));
  r.shuffle(branchRoots);
  const bombRoots = new Set(branchRoots.slice(0, r.range(0, 2)));
  const behindBomb = (k) => { while (k && !isSpine.has(k)) { if (bombRoots.has(k)) return true; k = parent[k]; } return false; };
  // free rooms by region, not behind cracked walls (keys never need pods)
  const free = (k) => !rooms[k].item && !rooms[k].cellar && k !== key(ex, 7) && k !== key(...bossAt) && k !== key(...shardAt);
  for (let i = 0; i < locks.length; i++) {
    const cand = Object.keys(rooms).filter(k => free(k) && region[k] <= i && !behindBomb(k));
    if (!cand.length) return null;
    const nonSpine = cand.filter(k => !isSpine.has(k));
    const k = r.pick(nonSpine.length && r() < 0.8 ? nonSpine : cand);
    rooms[k].item = 'key';
  }
  // the cellar: a dead end if there is one
  const ends = Object.keys(rooms).filter(k => free(k) && kids[k].length === 0 && !isSpine.has(k));
  const cellarRoom = ends.length ? r.pick(ends) : r.pick(Object.keys(rooms).filter(free));
  if (!cellarRoom) return null;
  Object.assign(rooms[cellarRoom], JSON.parse(JSON.stringify(r.pick(CELLAR))), { cellar: 'c1' });
  for (const it of ['map', 'compass', 'bombs4']) {
    const cand = Object.keys(rooms).filter(free);
    if (!cand.length) break;
    rooms[r.pick(cand)].item = it;
  }
  // templates, enemies, how items appear
  for (const [k, rm] of Object.entries(rooms)) {
    if (k === key(ex, 7)) { rm.t = 'statues'; continue; }
    if (rm.t === 'shard') continue;
    if (k === key(...bossAt)) {
      Object.assign(rm, { t: VG.arenaFor(r), boss: opts.boss, shut: final ? ['down'] : ['down', 'up'], opens: 'boss' });
      continue;
    }
    if (!rm.t) rm.t = VG.roomFor(r, n);
    rm.e = foes(r, n, r() < 0.3);
    if (r() < 0.12 && rm.t === 'empty') { rm.e.push(['slider', 0, 2]); rm.traps = [[2, 2], [13, 8]]; }
    if (rm.item) rm.how = rm.item === 'key' && r() < 0.5 ? 'clear' : rm.item === 'bombs4' ? 'clear' : 'floor';
  }
  // the room before the guardian closes behind you until its foes are beaten
  const before = key(...spine[spine.length - 2]);
  if (before !== key(ex, 7) && !rooms[before].cellar) { rooms[before].shut = ['down']; rooms[before].opens = 'clear'; }
  // doors: the tree, plus one loop through a cracked wall
  const doors = [];
  for (const [k, p] of Object.entries(parent)) {
    const [px, py] = p.split(',').map(Number);
    const si = spine.findIndex(q => key(...q) === k);
    const kind = si >= 0 && locks.includes(si) ? 'k' : bombRoots.has(k) ? 'b' : 'o';
    doors.push([px, py, dirTo(p, k), kind]);
  }
  if (!final) doors.push([bossAt[0], bossAt[1], 'up', 'o']);
  else delete rooms[key(...shardAt)];
  const def = {
    name: opts.name || r.pick(NAME_A) + ' ' + r.pick(NAME_B), pal: (n - 1) % 9, entry: [ex, 7], major: 'bow', generated: true,
    rooms, doors, cellars: { c1: { item: 'bow' } },
  };
  if (final) { def.final = true; def.needs = { shards: 8 }; def.req = ['bow', 'arrows2']; if (!opts.name) def.name = r.pick(NAME_A) + ' SPIRE'; }
  else if (opts.boss === 'eyestalk') def.req = ['bow', 'arrows'];
  // the shutter's door must lead back the way the hero came
  if (rooms[before] && rooms[before].shut) {
    const back = dirTo(before, parent[before]);
    if (!back) delete rooms[before].shut; else rooms[before].shut = [back];
  }
  // checks: guardian and every treasure reachable without pods except behind cracked walls
  const plain = L.vault(def), all = L.vault(def, { bombs: true });
  if (!plain.boss) return null;
  const want = Object.keys(rooms).filter(k => rooms[k].item || rooms[k].cellar);
  if (!want.every(k => all.reach.has(k))) return null;
  return def;
}

// make(n, r, {final, boss}): a vault definition.
VG.make = function (n, r, opts) {
  opts = opts || {};
  if (!opts.boss) opts.boss = opts.final ? 'gast' : BOSSES[(n - 1) % BOSSES.length];
  for (let i = 0; i < 40; i++) { const d = tryMake(n, r, opts); if (d) return d; }
  // never expected; a hand-made layout keeps the quest playable
  return JSON.parse(JSON.stringify(QS.VAULTS_Q1[n]));
};

})(globalThis.HH = globalThis.HH || {});

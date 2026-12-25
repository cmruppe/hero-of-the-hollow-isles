// Rain basins (E5b, see PLAN_ROADMAP.md): old stone basins in the rainy regions (the graveyard, the
// swamp, the lake shore) that fill in a storm and drain a while after. Side content, never in the way.
//  - chest: a sunken chest floats up to the rim while the basin is full. Quest 2 and Custom Quest: one
//    holds a heart piece (it stands in for one of the pieces out on the land) and one a purse of 200
//    shells. Quest 1 (whole heartstones): a purse and 50 shells.
//  - vine: a vine grows from the trough up a rock to a ledge with a small cache (50 shells).
//  - Any full basin fills a bottle with clean water.
// Quests 1 and 2 have fixed places (below, made with the help of tests/out/_e5bspots.mjs); Custom Quest
// picks its own from the seed: two of each kind, on empty screens in rainy places, each checked where
// it stands (QS.basinSound).
(function (HH) {
'use strict';
const QS = HH.quests;
QS.BASIN_BIOMES = ['graveyard', 'swamp', 'lake'];

// Quest 1 and Quest 2 (filled in from the spot finder; each place checked by tests/basins.mjs)
QS.BASINS_Q1 = {
  basin1: { at: [3, 2], k: 'chest', item: 'purse' },     // the graveyard
  basin2: { at: [1, 12], k: 'chest', item: 'shells50' }, // the swamp
  basin3: { at: [26, 9], k: 'vine', item: 'shells50' },  // the lake shore
  basin4: { at: [0, 3], k: 'vine', item: 'shells50' },   // the graveyard's west edge
};
QS.BASINS_Q2 = {
  basin1: { at: [3, 13], k: 'chest', item: 'piece' },    // the swamp
  basin2: { at: [4, 0], k: 'chest', item: 'purse' },     // the graveyard
  basin3: { at: [23, 6], k: 'vine', item: 'shells50' },  // the lake shore
  basin4: { at: [0, 10], k: 'vine', item: 'shells50' },  // the swamp's west edge
};
QS.BASIN_DROP_Q2 = 'pieceO7'; // the piece out on the land that went into the swamp basin

// a quest's basins from a table { id: { at, k, item } }; a piece in a basin takes the place of one of
// the pieces out on the land (drop: its id), so the heart total stays whole
QS.addBasins = function (Q, table, drop) {
  Q.basins = {};
  for (const [id, b] of Object.entries(table || {})) {
    Q.basins[id] = { at: b.at.slice(), k: b.k, item: b.item };
    if (b.item === 'piece' && Q.openPieces) {
      const d = drop && Q.openPieces[drop] ? drop : Object.keys(Q.openPieces).pop();
      if (d) delete Q.openPieces[d];
    }
  }
  return Q;
};

// Does a basin stand right where it is on its screen? The basin and its stand tile reachable from the
// screen's ways in with the basin and the dry vine solid, and (vine) the cache on the ledge reachable
// once the vine has grown. sc: OW.buildScreen's result.
QS.basinSound = function (sc) {
  const b = sc.info.basin;
  if (!b) return false;
  const W = HH.world, rows = sc.rows, ground = (x, y) => !W.tt(rows[y][x]).solid && !W.tt(rows[y][x]).trig;
  const cells = [];
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) cells.push(y * 16 + x);
  if (!cells.every(i => ground(i % 16, (i / 16) | 0))) return false;
  const shut = new Set(cells);
  if (b.vine) shut.add(b.vine[1] * 16 + b.vine[0]);
  const flood = (shut) => {
    const seen = new Set(), q = [];
    for (const [d, o] of Object.entries(sc.info.openings)) {
      for (let i = o.a; i <= o.b; i++) {
        const [x, y] = d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i];
        if (ground(x, y) && !seen.has(y * 16 + x)) { seen.add(y * 16 + x); q.push([x, y]); }
      }
    }
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * 16 + nx;
        if (nx < 0 || ny < 0 || nx > 15 || ny > 10 || seen.has(j) || shut.has(j) || W.tt(rows[ny][nx]).solid) continue;
        seen.add(j); q.push([nx, ny]);
      }
    }
    return seen;
  };
  const out = flood(shut);
  if (out.size < 30) return false;
  if (b.k === 'chest') return out.has((b.y + b.h) * 16 + b.chest[0]);
  const [vx, vy] = b.vine, [cx, cy] = b.cache;
  if (!out.has((vy + 1) * 16 + vx)) return false;
  if (out.has(cy * 16 + cx)) return false; // the ledge must need the vine
  const shut2 = new Set(cells);
  return flood(shut2).has(cy * 16 + cx);
};

// Custom Quest: two chests and two vines on empty screens in rainy places, reachable on foot by some
// route, spread apart. r: HH.rng. Returns a table for QS.addBasins (fewer, if few places fit).
QS.basinSpots = function (Q, r) {
  const M = Q.macro, key = (x, y) => x + ',' + y, OW = HH.ow;
  const reach = new Set([key(Q.start.sx, Q.start.sy)]), st = [[Q.start.sx, Q.start.sy]];
  while (st.length) {
    const [x, y] = st.pop();
    for (const d of HH.DIR_LIST) {
      const e = OW.edge(M, x, y, d);
      if (e === null || e === '#') continue;
      const [dx, dy] = HH.DIRS[d], k = key(x + dx, y + dy);
      if (!reach.has(k)) { reach.add(k); st.push([x + dx, y + dy]); }
    }
  }
  const cand = [];
  for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) {
    if (!QS.BASIN_BIOMES.includes(M.biome[y][x]) || !reach.has(key(x, y)) || Q.featuresAt(x, y).length || (x === Q.start.sx && y === Q.start.sy)) continue;
    cand.push([x, y]);
  }
  r.shuffle(cand);
  const fits = (x, y, k) => {
    const T = Object.create(Q);
    T.featuresAt = (sx, sy) => (sx === x && sy === y ? [{ basin: 'test', k }] : Q.featuresAt(sx, sy));
    return QS.basinSound(OW.buildScreen(T, x, y));
  };
  const out = {}, used = [], kinds = r.shuffle(['chest', 'vine', 'chest', 'vine']);
  const items = { chest: Q.pieces ? ['piece', 'purse'] : ['purse', 'shells50'], vine: ['shells50', 'shells50'] };
  let n = 0;
  for (const k of kinds) {
    // the farthest fitting place from those already taken (a few tries, for speed)
    let best = null, bd = -1, tries = 0;
    for (const [x, y] of cand) {
      if (used.some(([ux, uy]) => ux === x && uy === y)) continue;
      const d = used.length ? Math.min(...used.map(([ux, uy]) => Math.abs(ux - x) + Math.abs(uy - y))) : 99;
      if (d <= bd || d < 3) continue;
      if (++tries > 12) break;
      if (fits(x, y, k)) { best = [x, y]; bd = d; }
    }
    if (!best) continue;
    used.push(best);
    out['basin' + (++n)] = { at: best, k, item: items[k].shift() };
  }
  return out;
};

})(globalThis.HH = globalThis.HH || {});

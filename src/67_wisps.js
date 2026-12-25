// Wisp hollows (F1, see PLAN_ROADMAP.md): three quiet pond-side screens per quest where wisps drift
// over the still water. No foes there. The wisps come back as a screen's foes do (80_game.js
// OW_RETURN), so a hollow is a place to refill a bottle with a wisp now and then. Side content.
// Quests 1 and 2 have fixed places (made with the help of tests/out/_f1spots.mjs); Custom Quest picks
// three from the seed (QS.hollowSpots): reachable pond-side screens with nothing else on them.
(function (HH) {
'use strict';
const QS = HH.quests;
QS.HOLLOW_BIOMES = ['lake', 'swamp'];
QS.HOLLOWS_Q1 = { hollow1: [4, 11], hollow2: [22, 9], hollow3: [29, 8] }; // the swamp pools; two lake ponds
QS.HOLLOWS_Q2 = { hollow1: [1, 14], hollow2: [25, 12], hollow3: [29, 5] };

// the still water a hollow's wisps drift over: inland water tiles, none on the screen's edge.
// rows: a screen's rows. Returns { n, cx, cy } (the pond's middle in tiles) or null.
QS.pondOf = function (rows) {
  const W = HH.world;
  let n = 0, sx = 0, sy = 0, edge = 0, side = 0;
  const wet = (x, y) => rows[y] && rows[y][x] && W.tt(rows[y][x]).water;
  for (let y = 0; y < 11; y++) for (let x = 0; x < 16; x++) {
    const t = W.tt(rows[y][x]);
    if (t.water) { n++; sx += x; sy += y; if (x === 0 || y === 0 || x === 15 || y === 10) edge++; } else if (!t.solid && (wet(x + 1, y) || wet(x - 1, y) || wet(x, y + 1) || wet(x, y - 1))) side++;
  }
  if (n < 6 || n > 40 || edge || side < 6) return null;
  return { n, cx: sx / n, cy: sy / n };
};

// Custom Quest: three hollows on reachable pond-side screens with no feature, spread apart.
// r: HH.rng. Returns { hollow1: [x, y], ... } (fewer if few fit).
QS.hollowSpots = function (Q, r) {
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
    if (!QS.HOLLOW_BIOMES.includes(M.biome[y][x]) || !reach.has(key(x, y)) || Q.featuresAt(x, y).length || (x === Q.start.sx && y === Q.start.sy)) continue;
    cand.push([x, y]);
  }
  r.shuffle(cand);
  const fits = (x, y) => { const sc = OW.buildScreen(Q, x, y); return !sc.info.town && !!QS.pondOf(sc.rows); };
  const out = {}, used = [];
  for (let n = 1; n <= 3; n++) {
    let best = null, bd = -1, tries = 0;
    for (const [x, y] of cand) {
      if (used.some(([ux, uy]) => ux === x && uy === y)) continue;
      const d = used.length ? Math.min(...used.map(([ux, uy]) => Math.abs(ux - x) + Math.abs(uy - y))) : 99;
      if (d <= bd || d < 3) continue;
      if (++tries > 12) break;
      if (fits(x, y)) { best = [x, y]; bd = d; }
    }
    if (!best) break;
    used.push(best);
    out['hollow' + n] = best;
  }
  return out;
};

})(globalThis.HH = globalThis.HH || {});

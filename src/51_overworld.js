// Overworld builder: turns a macro map (biomes + edges + features) into 16x11 tile screens.
// Deterministic: everything comes from HH.rng seeded by the terrain seed and screen position.
(function (HH) {
'use strict';

const OW = HH.ow = {};

OW.BIOME_CODES = { M: 'meadow', F: 'forest', H: 'highland', G: 'graveyard', L: 'lake', D: 'desert', V: 'volcano', S: 'summit', W: 'swamp' };
// edge codes: '.' open, '#' wall; gates:
// l ladder river, r raft crossing, c burnable thicket, b cracked rock, o heavy boulder (bracelet)
OW.GATES = {
  l: { name: 'ladder', needs: 'ladder|feather|fins' },
  r: { name: 'raft', needs: 'raft|fins' },
  c: { name: 'thicket', needs: 'candle' },
  b: { name: 'cracked', needs: 'bombs|boots' },
  o: { name: 'boulder', needs: 'bracer' },
};

// Element gates (E4): a quest may turn some open edges into gates only an element opens, and put
// one in front of a cave's door (Q.elEdges {'sx,sy,right|down': kind}, Q.caves[id].elGate). What
// each kind needs, as a solver token: elemental arrows come from towns, once the hero has the bow.
OW.EL_NEEDS = { thorn: 'el:fire|el:poison', channel: 'el:frost', shock: 'el:shock', fire: 'el:fire' };
OW.elEdge = function (Q, sx, sy, d) {
  if (!Q || !Q.elEdges) return null;
  if (d === 'left') return Q.elEdges[(sx - 1) + ',' + sy + ',right'] || null;
  if (d === 'up') return Q.elEdges[sx + ',' + (sy - 1) + ',down'] || null;
  return Q.elEdges[sx + ',' + sy + ',' + d] || null;
};
OW.hasElGates = (Q) => !!(Q && ((Q.elEdges && Object.keys(Q.elEdges).length) || Object.values(Q.caves || {}).some(c => c.elGate)
  || Object.values(Q.vaults || {}).some(v => Object.values(v.rooms || {}).some(r => r.elGates))));

// Parse macro text: screen rows "B.B#B" and edge rows "x x x".
OW.parseMacro = function (text) {
  const lines = text.split('\n').map(l => l.replace(/\r/g, '')).filter(l => l.trim().length);
  const rows = (lines.length + 1) / 2;
  const cols = (lines[0].length + 1) / 2;
  const biome = [], hEdge = [], vEdge = [];
  for (let sy = 0; sy < rows; sy++) {
    const L = lines[sy * 2];
    biome.push([]); hEdge.push([]);
    for (let sx = 0; sx < cols; sx++) {
      biome[sy].push(OW.BIOME_CODES[L[sx * 2]] || 'meadow');
      if (sx < cols - 1) hEdge[sy].push(L[sx * 2 + 1] || '#');
    }
    if (sy < rows - 1) {
      const E = lines[sy * 2 + 1];
      vEdge.push([]);
      for (let sx = 0; sx < cols; sx++) vEdge[sy].push(E[sx * 2] || '#');
    }
  }
  return { cols, rows, biome, hEdge, vEdge };
};

// Edge between (sx,sy) and neighbour in direction d. Returns code char or null (world edge).
OW.edge = function (M, sx, sy, d) {
  if (d === 'right') return sx < M.cols - 1 ? M.hEdge[sy][sx] : null;
  if (d === 'left') return sx > 0 ? M.hEdge[sy][sx - 1] : null;
  if (d === 'down') return sy < M.rows - 1 ? M.vEdge[sy][sx] : null;
  if (d === 'up') return sy > 0 ? M.vEdge[sy - 1][sx] : null;
  return null;
};

// Opening span shared by both screens of an edge.
OW.opening = function (seed, sx, sy, d) {
  // normalise to the edge's canonical owner (left/top screen)
  let ex = sx, ey = sy, horiz = (d === 'left' || d === 'right');
  if (d === 'left') ex = sx - 1;
  if (d === 'up') ey = sy - 1;
  const h = HH.hash(seed + ':' + (horiz ? 'h' : 'v') + ex + ',' + ey);
  if (horiz) { const r0 = 3 + (h % 4); const len = 2 + ((h >>> 4) % 2); return { a: r0, b: r0 + len - 1 }; }
  const c0 = 4 + (h % 7); const len = 2 + ((h >>> 5) % 3); return { a: c0, b: Math.min(13, c0 + len - 1) };
};

const BORDER = { meadow: 'T', forest: 'T', highland: 'R', graveyard: 'T', lake: 'T', desert: 'R', volcano: 'R', summit: 'R', swamp: 'T' };
const GROUND = { desert: ',', summit: '.', volcano: '.' };

// Build one screen. def: {macro, seed, features:[...]} ; returns {rows, biome, protect, slots, info}
OW.buildScreen = function (Q, sx, sy) {
  const M = Q.macro;
  const biome = M.biome[sy][sx];
  const rng = HH.rng(HH.hash(Q.terrainSeed + ':s' + sx + ',' + sy));
  const wallCh = BORDER[biome] || 'T';
  const groundCh = GROUND[biome] || '.';
  const t = new Array(176).fill(groundCh);
  const prot = new Uint8Array(176); // 1 = keep walkable, 2 = fixed tile (gate/feature)
  const at = (x, y) => (x < 0 || y < 0 || x > 15 || y > 10) ? null : t[y * 16 + x];
  const set = (x, y, ch, p) => { if (x < 0 || y < 0 || x > 15 || y > 10) return; t[y * 16 + x] = ch; if (p) prot[y * 16 + x] = p; };
  const isSolidCh = (ch) => ch !== null && !!HH.world.tt(ch).solid;
  const info = { sx, sy, biome, openings: {}, doors: [], gates: [] };

  // 1. border: ring of wall, thickened randomly
  for (let x = 0; x < 16; x++) { set(x, 0, wallCh); set(x, 10, wallCh); }
  for (let y = 0; y < 11; y++) { set(0, y, wallCh); set(15, y, wallCh); }
  const thick = biome === 'forest' || biome === 'highland' ? 0.55 : 0.3;
  for (let x = 1; x < 15; x++) { if (rng.chance(thick)) set(x, 1, wallCh); if (rng.chance(thick)) set(x, 9, wallCh); }
  for (let y = 1; y < 10; y++) { if (rng.chance(thick)) set(1, y, wallCh); if (rng.chance(thick)) set(14, y, wallCh); }

  // 2. interior decoration by biome (a town screen is laid out by hand instead)
  const feats = (Q.featuresAt && Q.featuresAt(sx, sy)) || [];
  const town = feats.find(f => f.town);
  const lair = !town && feats.find(f => f.warden);
  if (town) HH.quests.townGround(town, set, groundCh, wallCh);
  else if (lair) HH.quests.wardenGround(lair, set, groundCh, wallCh);
  else decorate(biome, rng, t, set, at, wallCh);

  // 3. openings and gates
  for (const d of HH.DIR_LIST) {
    const e = OW.edge(M, sx, sy, d);
    if (e === null || e === '#') continue;
    const sp = OW.opening(Q.terrainSeed, sx, sy, d);
    const elk = e === '.' ? OW.elEdge(Q, sx, sy, d) : null;
    info.openings[d] = { a: sp.a, b: sp.b, gate: e === '.' ? null : e, el: elk };
    carveOpening(t, prot, set, d, sp, e, wallCh, sx, sy, M, info, elk, groundCh);
  }

  // 4. features (caves, dungeon entrances, etc.)
  for (const f of feats) { if (f.town) HH.quests.stampTown(f, set, info, groundCh); else stampFeature(f, t, prot, set, at, rng, info, wallCh, groundCh); }

  // 4b. element gates in front of cave doors (top-wall doors only)
  for (const dr of info.doors) {
    const c = dr.kind === 'cave' && Q.caves && Q.caves[dr.ref];
    if (c && c.elGate && dr.y === 1 && !dr.stairs) caveGate(c.elGate, dr.x, set, info, groundCh);
  }

  // 5. connectivity: every protected walkable tile must reach the main area
  connect(t, prot, wallCh, groundCh);

  const rows = [];
  for (let y = 0; y < 11; y++) rows.push(t.slice(y * 16, y * 16 + 16).join(''));
  return { rows, biome, info };
};

function decorate(biome, rng, t, set, at, wallCh) {
  const clear = (x, y) => at(x, y) !== null && !HH.world.tt(at(x, y)).solid;
  const blob = (ch, n, minX, minY, maxX, maxY, size) => {
    for (let i = 0; i < n; i++) {
      const cx = rng.range(minX, maxX), cy = rng.range(minY, maxY);
      const s = size || rng.range(1, 3);
      for (let k = 0; k < s; k++) {
        const x = cx + rng.range(-1, 1) * (k ? 1 : 0), y = cy + rng.range(-1, 1) * (k ? 1 : 0);
        if (x > 1 && x < 14 && y > 1 && y < 9) set(x, y, ch);
      }
    }
  };
  const sym = (ch, x, y) => { set(x, y, ch); set(15 - x, y, ch); };
  switch (biome) {
    case 'meadow':
      blob('b', rng.range(2, 4), 3, 3, 12, 7, 2);
      blob('*', rng.range(1, 3), 2, 2, 13, 8, 3);
      if (rng.chance(0.4)) blob('T', 1, 3, 3, 12, 7, 1);
      break;
    case 'forest': {
      const pattern = rng.int(3);
      if (pattern === 0) { for (let x = 3; x <= 12; x += 3) for (let y = 3; y <= 7; y += 4) set(x, y, 'T'); }
      else if (pattern === 1) { blob('T', rng.range(3, 5), 3, 3, 12, 7, 3); }
      else { for (let x = 4; x <= 11; x += 7) { set(x, 3, 'T'); set(x, 7, 'T'); set(x + 1, 3, 'T'); set(x + 1, 7, 'T'); } }
      blob('b', rng.range(1, 3), 3, 3, 12, 7, 1);
      break;
    }
    case 'highland': {
      const n = rng.range(2, 4);
      for (let i = 0; i < n; i++) { const x = rng.range(3, 10), y = rng.range(3, 6); set(x, y, 'R'); set(x + 1, y, 'R'); if (rng.chance(0.5)) { set(x, y + 1, 'R'); set(x + 1, y + 1, 'R'); } }
      break;
    }
    case 'graveyard': {
      const ox = rng.range(3, 4), oy = rng.range(3, 4);
      for (let y = oy; y <= 7; y += 2) for (let x = ox; x <= 12; x += 2) if (rng.chance(0.75)) set(x, y, 'G');
      break;
    }
    case 'lake': {
      const w = rng.range(4, 7), h = rng.range(2, 4);
      const x0 = rng.range(3, 12 - w), y0 = rng.range(3, 8 - h);
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, 'W');
      for (let x = x0 - 1; x <= x0 + w; x++) { if (at(x, y0 - 1) === '.') set(x, y0 - 1, ','); if (at(x, y0 + h) === '.') set(x, y0 + h, ','); }
      break;
    }
    case 'desert':
      blob('R', rng.range(1, 3), 3, 3, 12, 7, 2);
      blob('b', rng.range(1, 3), 3, 3, 12, 7, 1);
      break;
    case 'volcano':
      blob('R', rng.range(2, 3), 3, 3, 12, 7, 3);
      if (rng.chance(0.6)) { const x = rng.range(4, 10), y = rng.range(4, 6); set(x, y, 'W'); set(x + 1, y, 'W'); set(x, y + 1, 'W'); set(x + 1, y + 1, 'W'); }
      break;
    case 'summit':
      blob('R', rng.range(2, 4), 3, 3, 12, 7, 2);
      break;
    case 'swamp':
      blob('W', rng.range(2, 4), 3, 3, 12, 7, 2);
      blob('b', rng.range(2, 3), 3, 3, 12, 7, 2);
      break;
  }
  if (!clear) return;
}

// Carve the opening corridor (depth 0-1, more for raft) and place the gate tiles.
function carveOpening(t, prot, set, d, sp, e, wallCh, sx, sy, M, info, elk, groundCh) {
  const horiz = d === 'left' || d === 'right';
  const raft = e === 'r';
  const depth = raft ? 4 : elk === 'channel' || elk === 'shock' || elk === 'fire' ? 3 : 2;
  // cell at depth k along the opening, index i across it
  const cell = (k, i) => {
    if (d === 'up') return [i, k];
    if (d === 'down') return [i, 10 - k];
    if (d === 'left') return [k, i];
    return [15 - k, i];
  };
  for (let k = 0; k < depth + 1; k++) {
    for (let i = sp.a - 1; i <= sp.b + 1; i++) {
      const [x, y] = cell(k, i);
      const inside = i >= sp.a && i <= sp.b;
      if (inside) set(x, y, '.', 1);
      else if (k < depth) set(x, y, wallCh, 2); // flanking walls stop the gate being bypassed
    }
  }
  if (elk) { if (d === 'left' || d === 'up') edgeGate(elk, cell, sp, set, info, groundCh, horiz); return; }
  if (!e || e === '.') return;
  const g = { d, a: sp.a, b: sp.b, code: e, tiles: [] };
  const put = (k, ch) => { for (let i = sp.a; i <= sp.b; i++) { const [x, y] = cell(k, i); set(x, y, ch, 3); g.tiles.push([x, y]); } };
  // gates live in the screen on the right/bottom side of the edge for ladder/thicket/rock/boulder,
  // raft water is split across both screens (docks on each side).
  const owner = (d === 'left' || d === 'up');
  if (e === 'r') { put(0, 'W'); put(1, 'W'); put(2, 'W'); put(3, 'd'); }
  else if (owner) {
    if (e === 'l') put(1, 'l');
    else if (e === 'c') put(1, 'H');
    else if (e === 'b') put(1, 'K');
    else if (e === 'o') put(1, 'O');
  }
  info.gates.push(g);
}

// An element gate across an opening, in the screen on its right or bottom side (cell(k, i): k tiles
// in from the edge, i across it). Thorns and bars stand one tile in; a channel runs two tiles deep. A
// rod or braziers stand in the flanking wall beside the bars, hit from the corridor outside or from a
// nook inside. A channel's water counts as walkable while the screen is joined up (prot 3, as the old
// gates), so nothing is carved around it.
function edgeGate(k, cell, sp, set, info, groundCh, horiz) {
  const span = []; for (let i = sp.a; i <= sp.b; i++) span.push(i);
  const g = { k, at: [], d: horiz ? 'left' : 'up' };
  if (k === 'thorn') for (const i of span) { const [x, y] = cell(1, i); set(x, y, groundCh, 2); g.at.push([x, y]); }
  else if (k === 'channel') { g.dir = horiz ? 'v' : 'h'; for (const kk of [1, 2]) for (const i of span) { const [x, y] = cell(kk, i); set(x, y, 'W', 3); g.at.push([x, y]); } }
  else {
    for (const i of span) { const [x, y] = cell(2, i); set(x, y, groundCh, 2); g.at.push([x, y]); }
    const sides = k === 'shock' ? [sp.a - 1] : [sp.a - 1, sp.b + 1];
    const pts = sides.map(i => { const [x, y] = cell(1, i); set(x, y, groundCh, 2); const [nx, ny] = cell(2, i); set(nx, ny, groundCh, 1); return [x, y]; });
    if (k === 'shock') g.rod = pts[0]; else g.bowls = pts;
  }
  (info.elGates || (info.elGates = [])).push(g);
}
// An element gate in front of a top-wall cave door at (x, 1), on the tile below it; a rod or braziers
// stand beside it, with open ground below them to shoot from.
function caveGate(k, x, set, info, groundCh) {
  const g = { k, at: [], cave: true };
  if (k === 'channel') { g.dir = 'h'; for (const xx of [x - 1, x, x + 1]) { set(xx, 2, 'W', 3); g.at.push([xx, 2]); } set(x - 1, 3, groundCh, 1); set(x + 1, 3, groundCh, 1); }
  else {
    set(x, 2, groundCh, 2); g.at.push([x, 2]);
    if (k === 'shock') { set(x + 1, 2, groundCh, 2); set(x + 1, 3, groundCh, 1); g.rod = [x + 1, 2]; }
    if (k === 'fire') { g.bowls = [[x - 1, 2], [x + 1, 2]]; for (const xx of [x - 1, x + 1]) { set(xx, 2, groundCh, 2); set(xx, 3, groundCh, 1); } }
  }
  (info.elGates || (info.elGates = [])).push(g);
}

// Is an element gate sound where it stands (Custom Quest places them by seed)? With every gate on the
// screen shut: from outside only the doorway is reachable, and the way on is open inside; what takes
// the element has open ground beside it, from outside and from inside (one tile of a channel will do).
// key: the edge 'sx,sy,right|down', or a cave id.
function gateTiles(info) {
  const s = new Set();
  for (const g of info.elGates || []) for (const [x, y] of (g.at || []).concat(g.rod ? [g.rod] : [], g.bowls || [])) s.add(y * 16 + x);
  return s;
}
function floodRows(rows, shut, x0, y0) {
  const walk = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 11 && !shut.has(y * 16 + x) && !HH.world.tt(rows[y][x]).solid;
  const seen = new Set();
  if (!walk(x0, y0)) return seen;
  seen.add(y0 * 16 + x0); const q = [[x0, y0]];
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (walk(nx, ny) && !seen.has(ny * 16 + nx)) { seen.add(ny * 16 + nx); q.push([nx, ny]); } } }
  return seen;
}
const beside = (set, [x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => set.has((y + dy) * 16 + x + dx));
const targetsOf = (g) => g.k === 'shock' ? [g.rod] : g.k === 'fire' ? g.bowls : g.at;
const hitFrom = (set, g) => g.k === 'channel' ? g.at.some(p => beside(set, p)) : targetsOf(g).every(p => beside(set, p));
OW.elGateSound = function (Q, key) {
  if (Q.caves && Q.caves[key]) {
    const c = Q.caves[key], sc = OW.buildScreen(Q, c.at[0], c.at[1]), dr = sc.info.doors.find(d => d.kind === 'cave' && d.ref === key);
    const g = dr && (sc.info.elGates || []).find(x => x.cave && x.at.some(([ax]) => Math.abs(ax - dr.x) <= 1));
    if (!g || dr.y !== 1) return false;
    if (sc.info.doors.some(d => d !== dr && Math.abs(d.x - dr.x) <= 3 && d.y <= 3)) return false; // another door too close
    const shut = gateTiles(sc.info), solid = (x, y) => HH.world.tt(sc.rows[y][x]).solid;
    if (!solid(dr.x - 1, 1) || !solid(dr.x + 1, 1)) return false;
    const out = floodRows(sc.rows, shut, dr.x, 3);
    return out.size > 30 && hitFrom(out, g);
  }
  const [sx, sy, d] = key.split(','), bx = +sx + (d === 'right' ? 1 : 0), by = +sy + (d === 'down' ? 1 : 0), side = d === 'right' ? 'left' : 'up';
  const sc = OW.buildScreen(Q, bx, by), sp = sc.info.openings[side], g = (sc.info.elGates || []).find(x => x.d === side);
  if (!sp || !g) return false;
  const shut = gateTiles(sc.info), cell = (k, i) => side === 'left' ? [k, i] : [i, k];
  const out = floodRows(sc.rows, shut, ...cell(0, sp.a));
  const inside = floodRows(sc.rows, shut, ...cell(g.k === 'thorn' ? 2 : 3, sp.a));
  if (out.size >= 12 || inside.size < 30 || [...out].some(i => inside.has(i))) return false;
  return hitFrom(out, g) && hitFrom(inside, g);
};

// Feature stamps: caves on the top wall or hidden in bushes/graves, dungeon entrances, stone circles.
function stampFeature(f, t, prot, set, at, rng, info, wallCh, groundCh) {
  const used = info.used || (info.used = new Set());
  const free = (x, y) => !prot[y * 16 + x] && !used.has(x + ',' + y);
  const mark = (x, y) => used.add(x + ',' + y);
  if (f.dungeon !== undefined || f.circle) {
    // facade at cols 5..10 rows 2..4, door at cols 7-8 row 4
    const top = f.row || 2;
    for (let x = 5; x <= 10; x++) { set(x, top, 'R', 2); set(x, top + 1, 'R', 2); set(x, top + 2, 'R', 2); set(x, top + 3, groundCh, 1); set(x, top + 4, groundCh, 1); mark(x, top + 2); }
    set(5, top + 2, 'Y', 2); set(10, top + 2, 'Y', 2);
    if (f.circle) {
      // stone circle: statues ring an empty plaza; the entrance appears when revealed
      for (let x = 5; x <= 10; x++) { set(x, top, groundCh, 1); set(x, top + 1, groundCh, 1); set(x, top + 2, groundCh, 1); }
      [[5, top], [10, top], [4, top + 1], [11, top + 1], [5, top + 3], [10, top + 3]].forEach(([x, y]) => set(x, y, 'Y', 2));
      info.circle = { x: 7, y: top + 1 };
      if (f.revealed) { set(7, top + 1, 'E', 2); set(8, top + 1, 'E', 2); }
      info.doors.push({ x: 7, y: top + 1, w: 2, kind: 'dungeon', ref: f.dungeon, hidden: f.revealed ? null : 'horn' });
    } else {
      set(7, top + 2, 'E', 2); set(8, top + 2, 'E', 2);
      info.doors.push({ x: 7, y: top + 2, w: 2, kind: 'dungeon', ref: f.dungeon, hidden: null });
    }
    return;
  }
  if (f.ruin !== undefined) {
    // a ruin (R1): the archway at cols 6-9 (the lintel worn at its right end, columns at 6 and 9, the ruin's floor
    // seen between them, the way in at cols 7-8 of the third row), a broken wall stepping down from each column
    // out to cols 4 and 11, fallen stones at its ends
    const G0 = groundCh, top = 2, A = [
      [G0, G0, G0, 'f', 'f', 'f', 'y', G0, G0, G0],
      [G0, G0, 'r', 'g', 't', 't', 'g', 'r', 'r', G0],
      ['q', 'r', 'k', 'm', 'a', 'a', 'm', 'k', 'k', 'q']];
    for (let x = 3; x <= 12; x++) { for (let r = 0; r < 3; r++) set(x, top + r, A[r][x - 3], A[r][x - 3] === G0 ? 1 : 2); if (x >= 5 && x <= 10) { set(x, top + 3, G0, 1); set(x, top + 4, G0, 1); } mark(x, top + 2); }
    info.doors.push({ x: 7, y: top + 2, w: 2, kind: 'dungeon', ref: f.ruin, hidden: null, ruin: true });
    return;
  }
  if (f.basin !== undefined) { stampBasin(f, prot, set, at, rng, info, free, mark, groundCh); return; }
  if (f.hatch !== undefined || f.grate !== undefined || f.thin !== undefined || f.piece !== undefined) {
    // a hatch over a vault's shortcut ladder, or a grate over a dark vault room: on open ground,
    // with walkable tiles above and below (the hero steps off the hatch onto the tile below it)
    const cands = [];
    for (let y = 3; y <= 7; y++) for (let x = 3; x <= 12; x++) {
      if (!free(x, y) || !free(x, y - 1) || !free(x, y + 1) || prot[y * 16 + x]) continue;
      const ch = at(x, y);
      if (ch !== groundCh && ch !== '.' && ch !== ',' && ch !== '*') continue;
      cands.push([x, y]);
    }
    // a heart piece lies in the open, clear of tall trees and rocks on every side, so it is easy to see
    const open = f.piece === undefined ? cands : cands.filter(([x, y]) => [[-1, 0], [1, 0], [-1, -1], [1, -1], [0, -2]].every(([dx, dy]) => { const ch = at(x + dx, y + dy); return free(x + dx, y + dy) && (ch === groundCh || ch === '.' || ch === ',' || ch === '*'); }));
    const pool = open.length ? open : cands;
    const [x, y] = pool.length ? pool[rng.int(pool.length)] : [7, 6];
    set(x, y, groundCh, 2); set(x, y - 1, groundCh, 1); set(x, y + 1, groundCh, 1);
    mark(x, y); mark(x, y - 1); mark(x, y + 1);
    if (f.piece !== undefined) { set(x - 1, y, groundCh, 1); set(x + 1, y, groundCh, 1); mark(x - 1, y); mark(x + 1, y); }
    if (f.hatch !== undefined) { info.hatch = { x, y, n: f.hatch }; info.doors.push({ x, y, w: 1, kind: 'hatch', ref: f.hatch, hidden: 'hatch' }); }
    else if (f.grate !== undefined) info.grate = { x, y, n: f.grate };
    else if (f.piece !== undefined) info.piece = { x, y, id: f.piece };
    else { info.thin = { x, y, n: f.thin }; info.doors.push({ x, y, w: 1, kind: 'pit', ref: f.thin, hidden: 'thin' }); }
    return;
  }
  if (f.cave !== undefined) {
    const hidden = f.hidden || null;
    // sleeping watchers (H1): a two-wide mouth in the top wall, a watcher asleep before each half; the
    // Waking tune makes them step aside (81_secrets.js, 94_tunes.js)
    if (hidden === 'wake') {
      const cands = [];
      for (let x = 3; x <= 11; x++) {
        let ok = true;
        for (let dx = -1; dx <= 2 && ok; dx++) for (let y = 1; y <= 3 && ok; y++) if (!(y === 1 && (dx < 0 || dx > 1)) && (!free(x + dx, y) || prot[y * 16 + x + dx])) ok = false;
        if (ok) cands.push(x);
      }
      const x = cands.length ? cands[rng.int(cands.length)] : 7;
      if (!cands.length) info.wakeCramped = true; // (placement avoids such a screen: HH.tunes.siteOpen)
      for (let dx = -1; dx <= 2; dx++) set(x + dx, 0, wallCh, 2);
      set(x - 1, 1, wallCh, 2); set(x + 2, 1, wallCh, 2); set(x, 1, '\u25d6', 2); set(x + 1, 1, '\u25d7', 2);
      set(x, 2, '\u2617', 2); set(x + 1, 2, '\u2617', 2);
      for (let dx = -1; dx <= 2; dx++) { set(x + dx, 3, groundCh, 1); mark(x + dx, 3); if (dx < 0 || dx > 1) { set(x + dx, 2, groundCh, 1); mark(x + dx, 2); } }
      mark(x, 1); mark(x + 1, 1); mark(x, 2); mark(x + 1, 2);
      info.doors.push({ x, y: 1, w: 2, kind: 'cave', ref: f.cave, hidden: 'wake', watchers: [[x, 2], [x + 1, 2]] });
      return;
    }
    if (!hidden || hidden === 'bomb') {
      // pick a top-wall column whose tile below is open interior and above is wall
      const cands = [];
      for (let x = 2; x <= 13; x++) {
        if (!free(x, 1) || !free(x, 2) || prot[x] || prot[16 + x]) continue;
        if (at(x - 1, 1) === null) continue;
        cands.push(x);
      }
      const x = cands.length ? cands[rng.int(cands.length)] : 3;
      set(x, 0, wallCh, 2); set(x - 1, 1, wallCh, 2); set(x + 1, 1, wallCh, 2);
      set(x, 1, hidden === 'bomb' ? wallCh : 'D', 2);
      set(x, 2, groundCh, 1); set(x, 3, groundCh, 1);
      mark(x, 1); mark(x, 2); mark(x - 1, 2); mark(x + 1, 2);
      info.doors.push({ x, y: 1, w: 1, kind: 'cave', ref: f.cave, hidden, approach: f.approach || null });
      stampApproach(f.approach, x, 1, set, prot);
      return;
    }
    // interior hidden spots: burnable bush, pushable grave/rock, or horn-revealed
    const cands = [];
    for (let y = 3; y <= 7; y++) for (let x = 3; x <= 12; x++) {
      if (!free(x, y) || !free(x, y - 1) || !free(x, y + 1)) continue;
      if (prot[(y - 1) * 16 + x] || prot[(y + 1) * 16 + x]) continue;
      cands.push([x, y]);
    }
    const [x, y] = cands.length ? cands[rng.int(cands.length)] : [7, 5];
    const ch = hidden === 'burn' ? 'b' : hidden === 'push' ? (info.biome === 'graveyard' ? 'G' : 'O') : groundCh;
    set(x, y, ch, 2);
    set(x, y - 1, groundCh, 1); set(x, y + 1, groundCh, 1);
    mark(x, y); mark(x, y - 1); mark(x, y + 1);
    info.doors.push({ x, y, w: 1, kind: 'cave', ref: f.cave, hidden, stairs: true });
  }
}

// Side-gear approaches in front of a top-wall cave door at (x,1).
function stampApproach(a, x, y, set, prot) {
  if (!a) return;
  if (a === 'dash') { set(x, 2, 'K', 2); }
  else if (a === 'glove') { set(x, 2, 'Q', 2); }
  else if (a === 'feather') { set(x, 3, 'C', 2); set(x - 1, 3, 'C', 2); set(x + 1, 3, 'C', 2); set(x - 1, 2, 'R', 2); set(x + 1, 2, 'R', 2); set(x, 4, '.', 1); }
  else if (a === 'grapple') { set(x + 1, 1, 'P', 2); for (let yy = 3; yy <= 5; yy++) for (let xx = x - 1; xx <= x + 2; xx++) set(xx, yy, 'C', 2); set(x - 1, 2, 'R', 2); set(x + 1, 2, '.', 1); set(x + 2, 2, 'R', 2); set(x, 6, '.', 1); set(x + 1, 6, '.', 1); }
  else if (a === 'fins') { for (let yy = 3; yy <= 4; yy++) for (let xx = x - 1; xx <= x + 1; xx++) set(xx, yy, 'W', 2); set(x - 1, 2, 'R', 2); set(x + 1, 2, 'R', 2); set(x, 5, '.', 1); }
}

// Make sure every protected walkable tile connects to the largest open area; fill stray pockets.
// A rain basin (E5b, 90_basins.js) on open ground, its surroundings cleared.
//  chest: a stone basin 3 tiles wide and 2 deep; the sunken chest floats up to its near (bottom) rim.
//  vine: a rock outcrop 5 wide and 3 high holding a ledge (the cache on it), and a trough below and
//  to the right of the outcrop's middle; the vine grows from the trough up the rock tile in the middle
//  of the outcrop's bottom row (in the rows it is ground, so the ledge counts as joined; the basin
//  module keeps it solid rock until the vine has grown).
// The basin tiles are ground in the rows too: collision and drawing come from 90_basins.js.
function stampBasin(f, prot, set, at, rng, info, free, mark, groundCh) {
  const vine = f.k === 'vine';
  const box = vine ? { x0: -1, x1: 5, y0: 0, y1: 4, xs: [2, 9], ys: [2, 5] } : { x0: -1, x1: 3, y0: -1, y1: 2, xs: [2, 11], ys: [2, 7] };
  const cands = [];
  for (let y = box.ys[0]; y <= box.ys[1]; y++) for (let x = box.xs[0]; x <= box.xs[1]; x++) {
    let ok = true, mess = 0;
    for (let yy = y + box.y0; yy <= y + box.y1 && ok; yy++) for (let xx = x + box.x0; xx <= x + box.x1; xx++) {
      if (!free(xx, yy)) { ok = false; break; }
      const ch = at(xx, yy); if (ch !== groundCh && ch !== '.' && ch !== ',' && ch !== '*') mess++;
    }
    if (ok) cands.push([x, y, mess]);
  }
  if (!cands.length) return;
  const least = Math.min(...cands.map(c => c[2])), pool = cands.filter(c => c[2] <= least + 2);
  const [x, y] = pool[rng.int(pool.length)];
  for (let yy = y + box.y0; yy <= y + box.y1; yy++) for (let xx = x + box.x0; xx <= x + box.x1; xx++) { set(xx, yy, groundCh, 1); mark(xx, yy); }
  if (!vine) {
    for (let yy = y; yy <= y + 1; yy++) for (let xx = x; xx <= x + 2; xx++) set(xx, yy, groundCh, 2);
    info.basin = { id: f.basin, k: 'chest', x, y, w: 3, h: 2, chest: [x + 1, y + 1] };
    return;
  }
  for (let xx = x; xx <= x + 4; xx++) set(xx, y, 'R', 2);
  set(x, y + 1, 'R', 2); set(x + 4, y + 1, 'R', 2);
  for (const xx of [x, x + 1, x + 3, x + 4]) set(xx, y + 2, 'R', 2);
  for (let xx = x + 1; xx <= x + 3; xx++) set(xx, y + 1, groundCh, 2);
  set(x + 2, y + 2, groundCh, 2);
  set(x + 3, y + 3, groundCh, 2); set(x + 4, y + 3, groundCh, 2);
  info.basin = { id: f.basin, k: 'vine', x: x + 3, y: y + 3, w: 2, h: 1, vine: [x + 2, y + 2], cache: [x + 2, y + 1], ledge: [x, y, 5, 3] };
}

function connect(t, prot, wallCh, groundCh) {
  const walk = (i) => !HH.world.tt(t[i]).solid || prot[i] === 3;
  const comp = new Int16Array(176).fill(-1);
  let nc = 0; const sizes = [];
  for (let i = 0; i < 176; i++) {
    if (comp[i] >= 0 || !walk(i)) continue;
    const q = [i]; comp[i] = nc; let n = 0;
    while (q.length) {
      const c = q.pop(); n++;
      const x = c % 16, y = (c / 16) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx > 15 || ny > 10) continue;
        const j = ny * 16 + nx;
        if (comp[j] < 0 && walk(j)) { comp[j] = nc; q.push(j); }
      }
    }
    sizes.push(n); nc++;
  }
  if (nc <= 1) return;
  let main = 0; for (let c = 1; c < nc; c++) if (sizes[c] > sizes[main]) main = c;
  // carve from each protected tile not in main to the main component (Dijkstra; solids cost more)
  for (let i = 0; i < 176; i++) {
    if (!prot[i] || comp[i] === main || !walk(i)) continue;
    if (comp[i] < 0) continue;
    const path = carvePath(t, prot, i, (j) => comp[j] === main);
    if (path) for (const j of path) { if (!prot[j] && HH.world.tt(t[j]).solid) t[j] = groundCh; const old = comp[j]; if (old !== main) { for (let k = 0; k < 176; k++) if (comp[k] === old && old >= 0) comp[k] = main; comp[j] = main; } }
  }
  // fill unreachable pockets with wall so nothing spawns there
  for (let i = 0; i < 176; i++) if (comp[i] >= 0 && comp[i] !== main && !prot[i]) t[i] = wallCh;
}

function carvePath(t, prot, start, isGoal) {
  const dist = new Float32Array(176).fill(1e9), prev = new Int16Array(176).fill(-1), done = new Uint8Array(176);
  dist[start] = 0;
  for (;;) {
    let c = -1, best = 1e9;
    for (let i = 0; i < 176; i++) if (!done[i] && dist[i] < best) { best = dist[i]; c = i; }
    if (c < 0) return null;
    done[c] = 1;
    if (isGoal(c)) { const p = []; let k = c; while (k >= 0) { p.push(k); k = prev[k]; } return p; }
    const x = c % 16, y = (c / 16) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 1 || ny < 1 || nx > 14 || ny > 9) continue;
      const j = ny * 16 + nx;
      if (prot[j] >= 2 && HH.world.tt(t[j]).solid) continue;
      const cost = HH.world.tt(t[j]).solid ? 6 : 1;
      if (dist[c] + cost < dist[j]) { dist[j] = dist[c] + cost; prev[j] = c; }
    }
  }
}

})(globalThis.HH = globalThis.HH || {});

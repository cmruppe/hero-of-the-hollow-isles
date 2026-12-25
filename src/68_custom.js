// Custom Quest: a random quest from a seed and a settings code. Built on the First Quest isles.
// Assumed fill: progression items are placed one at a time, each where it can be reached assuming
// every item not yet placed is owned; the rest fill the remaining spots. The solver then replays the
// quest from the starting kit (side-quest rule included). A failed seed is re-rolled, up to 50 times.
// Deterministic: HH.rng only, seeded from the code and the attempt number.
(function (HH) {
'use strict';
const QS = HH.quests, L = HH.logic;
const C = HH.custom = {};

// ---------- settings and codes ----------
C.SETTINGS = [
  { k: 'items', name: 'ITEM SHUFFLE', opts: ['MAJOR ITEMS', 'PLUS HEARTS', 'EVERYTHING'], def: 1 },
  { k: 'ent', name: 'VAULT ENTRANCES', opts: ['FIXED', 'SHUFFLED'], def: 1 },
  { k: 'lay', name: 'VAULT LAYOUTS', opts: ['FIRST QUEST', 'SECOND QUEST', 'MIXED', 'GENERATED'], def: 3 },
  { k: 'sec', name: 'SECRETS', opts: ['FIXED', 'SHUFFLED'], def: 1 },
  { k: 'foe', name: 'ENEMIES', opts: ['FIXED', 'SHUFFLED'], def: 1 },
  { k: 'kit', name: 'STARTING KIT', opts: ['NOTHING', 'SWORD', 'SWORD AND EXTRA'], def: 1 },
  { k: 'logic', name: 'LOGIC', opts: ['STANDARD', 'HARDER'], def: 0 },
  { k: 'shards', name: 'SHARDS FOR VAULT 9', opts: ['1', '2', '3', '4', '5', '6', '7', '8'], def: 7 },
  // V2c: floors for generated vaults. Added last: a code from before it (8 settings) reads as OFF
  { k: 'floors', name: 'VAULT FLOORS', opts: ['OFF', 'ON'], def: 1 },
];
C.defaults = () => Object.fromEntries(C.SETTINGS.map(s => [s.k, s.def]));
const SEED_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I
C.SEED_CH = SEED_CH;
// A new seed for the setup screen. Not generation code: any source of variety will do here.
C.randomSeed = function () { let s = ''; for (let i = 0; i < 6; i++) s += SEED_CH[Math.floor(Math.random() * SEED_CH.length)]; return s; };
C.encode = function (set, seed) {
  return 'CQ' + C.SETTINGS.map(s => (set[s.k] === undefined ? s.def : set[s.k]).toString(36)).join('') + '-' + String(seed).toUpperCase();
};
// Returns {set, seed, code} or {error}.
C.parse = function (text) {
  const t = String(text || '').toUpperCase().replace(/\s+/g, '');
  const m = /^CQ([0-9A-Z]{8,9})-([A-Z0-9]{1,12})$/.exec(t);
  if (!m) return { error: 'THAT IS NOT A QUEST CODE.' };
  const set = {};
  for (let i = 0; i < C.SETTINGS.length; i++) {
    const s = C.SETTINGS[i], v = i < m[1].length ? parseInt(m[1][i], 36) : 0; // a setting the code is too old to hold: off
    if (!(v >= 0 && v < s.opts.length)) return { error: 'THE QUEST CODE HAS A TYPO.' };
    set[s.k] = v;
  }
  // key: what the quest grows from. With floors off it is the code as it was before the setting (8
  // settings), so an old code and the same code shown with its new 0 make the same quest
  const key = 'CQ' + (set.floors ? m[1] : m[1].slice(0, 8)) + '-' + m[2];
  return { set, seed: m[2], code: 'CQ' + m[1] + '-' + m[2], key };
};

// ---------- words for hints and the spoiler log ----------
const BIO = { meadow: 'MEADOW', forest: 'WOODS', highland: 'HIGHLANDS', graveyard: 'GRAVES', lake: 'LAKE', desert: 'DESERT', volcano: 'VOLCANO', summit: 'SUMMIT', swamp: 'FEN' };
C.where = function (Q, sx, sy) {
  const M = Q.macro; // thirds of the map, as on the old 16x8 grid
  const ns = sy * 8 < 3 * M.rows ? 'NORTH' : sy * 8 >= 5 * M.rows ? 'SOUTH' : '', ew = sx * 16 < 5 * M.cols ? 'WEST' : sx * 16 >= 11 * M.cols ? 'EAST' : '';
  const dir = ns && ew ? ns + '-' + ew : ns || ew || 'CENTRAL';
  return 'THE ' + dir + ' ' + (BIO[Q.macro.biome[sy][sx]] || 'ISLES');
};
const itemName = (id) => { const s = HH.game && HH.game.s; if (HH.game) HH.game.s = null; const n = HH.items.name(id); if (HH.game) HH.game.s = s; return n; };
const HIDE = { bomb: 'BEHIND A CRACKED WALL', burn: 'UNDER A BUSH', push: 'UNDER A STONE' };

// ---------- enemies ----------
const OW_FREE = { 1: ['crab', 'spid', 'bat', 'snake'], 2: ['tusk', 'seed', 'cinder'] };
const VAULT_FREE = { 1: ['blob', 'snake'], 2: ['bone', 'kobold', 'wraith', 'wrap'], 3: ['bulwark', 'hexmage'] };
function freeTier(pools, t) { for (const k of Object.keys(pools)) if (pools[k].includes(t)) return +k; return 0; }
function shuffleFoes(Q, r) {
  const groups = {};
  for (const [b, list] of Object.entries(QS.GROUPS)) {
    groups[b] = list.map(grp => grp.map(t => { const k = freeTier(OW_FREE, t); return k ? r.pick(OW_FREE[k]) : t; }));
  }
  Q.groups = groups;
  for (const def of Object.values(Q.vaults)) for (const rm of Object.values(def.rooms)) {
    if (!rm.e) continue;
    rm.e = rm.e.map(([t, v, n]) => { const k = freeTier(VAULT_FREE, t); return [k ? r.pick(VAULT_FREE[k]) : t, v, n]; });
  }
}

// ---------- building one attempt ----------
const LAYOUT_SRC = (set, n, r) => set.lay === 0 ? 'q1' : set.lay === 1 ? 'q2' : set.lay === 2 ? (r() < 0.5 ? 'q1' : 'q2') : 'gen';
const KIT_EXTRA = ['shield2', 'ring1', 'tonic2'];
// Cave contents that move with secret shuffle; the rest (the start cave, errands, side games and the
// side-gear rewards) keep their places, because their people and texts point at them.
const movable = (id, c) => c.type !== 'errand' && c.type !== 'game' && !c.approach && !(c.at[0] === 14 && c.at[1] === 15) && id !== 'exGlove2';
const CONTENT = ['type', 'item', 'stock', 'amount', 'text', 'need', 'refuse', 'refuseItem', 'guide', 'prices', 'hints'];

function baseQuest(set, r, info) {
  const caves = JSON.parse(JSON.stringify(Object.assign({}, QS.CAVES_Q1, QS.CAVES_Q1_EX)));
  // secrets: cave contents swap places, and the hiding methods are dealt out again
  if (set.sec) {
    const ids = Object.keys(caves).filter(id => movable(id, caves[id]));
    const sites = ids.map(id => ({ at: caves[id].at, hidden: caves[id].hidden || null }));
    const hides = r.shuffle(sites.map(s => s.hidden));
    r.shuffle(sites);
    const moved = {};
    ids.forEach((id, i) => {
      const c = { at: sites[i].at.slice() };
      if (hides[i]) c.hidden = hides[i];
      for (const k of CONTENT) if (caves[id][k] !== undefined) c[k] = caves[id][k];
      moved[id] = c;
    });
    Object.assign(caves, moved);
  }
  // vault sites
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const sites = nums.map(n => QS.DUNGEONS_Q1[n]);
  if (set.ent) r.shuffle(sites);
  const dungeons = { 10: QS.DUNGEONS_Q1[10].slice() };
  nums.forEach((n, i) => { dungeons[n] = sites[i].slice(); });
  const circleAt = QS.DUNGEONS_Q1[7];
  const circle = +Object.keys(dungeons).find(n => dungeons[n][0] === circleAt[0] && dungeons[n][1] === circleAt[1]);
  // vault layouts
  const vaults = {};
  info.layouts = {};
  const bosses = HH.vaultgen ? HH.vaultgen.bosses(r) : [], names = HH.vaultgen ? HH.vaultgen.names(r) : [];
  for (const n of nums) {
    const src = LAYOUT_SRC(set, n, r);
    let def;
    if (src === 'gen' && HH.vaultgen) def = HH.vaultgen.make(n, r, { final: n === 9, boss: n === 9 ? 'gast' : bosses[n - 1], name: names[n - 1] });
    else def = JSON.parse(JSON.stringify((src === 'q2' ? QS.VAULTS_Q2 : QS.VAULTS_Q1)[n]));
    if (def.final) def.needs = { shards: set.shards + 1 };
    vaults[n] = def;
    info.layouts[n] = src;
  }
  if (QS.addMinis) QS.addMinis(vaults, QS.dealMinis(HH.rng(r.int(0x7fffffff))), (n) => (n >= 7 ? 1 : 0));
  vaults[10] = JSON.parse(JSON.stringify(QS.VAULTS_Q1[10]));
  const start = [];
  if (set.kit >= 1) {
    start.push('sword1');
    caves.sword = { at: [14, 15], type: 'money', amount: 50, text: 'YOU CAME ARMED. THEN TAKE THESE SHELLS FOR THE ROAD.' };
  }
  if (set.kit === 2) start.push(r.pick(KIT_EXTRA));
  return { caves, dungeons, circle, vaults, start };
}

// Spots whose item is shuffled, for the chosen item setting, and the items dealt into them.
// The items are always the First Quest's, whatever the vault layouts: a layout brings its rooms, not
// its treasure. Vaults with too few spots get a floor item in an empty room; spare spots get blast pods.
const MAJOR_NOT = ['key', 'map', 'compass', 'shard', 'container', 'piece', 'bombs4', 'purse'];
const shuffled = (it, set) => it && ((!MAJOR_NOT.includes(it) && !L.isSide(it)) || (set.items >= 1 && (it === 'container' || it === 'piece')) || (set.items === 2 && it === 'bombs4') || it === 'bottle'); // the vault bottle shuffles with the rest
function vaultItems(def, set) {
  const out = [];
  for (const rm of Object.values(def.rooms)) if (shuffled(rm.item, set)) out.push(rm.item);
  for (const ce of Object.values(def.cellars || {})) if (shuffled(ce.item, set) && ce.item !== 'bombs4') out.push(ce.item);
  return out;
}
function slotsOf(Q, set, r) {
  const out = [], pool = [];
  for (const [cid, c] of Object.entries(Q.caves)) {
    if (c.type === 'gift' && !c.watch && shuffled(c.item, set) && c.item !== 'bombs4') {
      out.push({ id: 'slot:c:' + cid, cave: cid, get: () => c.item, put: (v) => { c.item = v; } }); pool.push(c.item);
    }
    if (set.items === 2 && c.type === 'shop') c.stock.forEach((row, i) => {
      out.push({ id: 'slot:s:' + cid + ':' + i, cave: cid, shop: true, get: () => row[0], put: (v) => { row[0] = v; } }); pool.push(row[0]);
    });
  }
  const vs = [];
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const def = Q.vaults[n];
    for (const [k, rm] of Object.entries(def.rooms)) if (shuffled(rm.item, set))
      vs.push({ id: 'slot:v:' + n + ':' + k, vault: n, get: () => rm.item, put: (v) => { rm.item = v; } });
    for (const [k, ce] of Object.entries(def.cellars || {})) if (shuffled(ce.item, set) && ce.item !== 'bombs4')
      vs.push({ id: 'slot:v:' + n + ':' + k, vault: n, cellar: true, get: () => ce.item, put: (v) => { ce.item = v; } });
  }
  const vp = [];
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) vp.push(...vaultItems(QS.VAULTS_Q1[n], set));
  // too few spots: floor items in empty rooms (not the entry, a guardian's or a shard's room)
  if (vs.length < vp.length) {
    const spare = [];
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const def = Q.vaults[n], entry = def.entry.join(',');
      for (const [k, rm] of Object.entries(def.rooms)) if (!rm.item && !rm.boss && k !== entry && rm.t !== 'shard' && !rm.gate) spare.push([n, k, rm]);
    }
    r.shuffle(spare);
    while (vs.length < vp.length && spare.length) {
      const [n, k, rm] = spare.pop();
      rm.how = 'floor';
      vs.push({ id: 'slot:v:' + n + ':' + k, vault: n, get: () => rm.item, put: (v) => { rm.item = v; } });
    }
  }
  while (vp.length < vs.length) vp.push('bombs4');
  return { slots: out.concat(vs), pool: pool.concat(vp) };
}

// ---------- element gates (E4c) ----------
// Twelve, three of each kind, as in Quest 2: six on open edges of the land, three before cave doors,
// three in vault doorways before a dead-end room with a prize (no channels in vaults). Placed before
// the items, so the fill knows them; each land and cave gate is checked sound where it stands
// (HH.ow.elGateSound). Never on the start screen, beside a town or a warden's lair, or on a vault's
// own screen.
C.GATES = { edges: 6, caves: 3, vaults: 3 };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
function placeGates(Q, r) {
  const M = Q.macro, kinds = ['thorn', 'channel', 'shock', 'fire'];
  const vk = r.shuffle(['thorn', 'shock', 'fire']);
  const land = kinds.flatMap(k => [k, k, k]);
  for (const k of vk) land.splice(land.indexOf(k), 1); // the vaults take one thorn, one dead gate and one brazier gate
  r.shuffle(land);
  const busy = (sx, sy) => (sx === Q.start.sx && sy === Q.start.sy) || Q.featuresAt(sx, sy).some(f => f.town || f.warden || f.dungeon !== undefined || f.circle);
  Q.elEdges = {};
  const placed = { edges: [], caves: [], vaults: [] };
  // the land
  const edges = [];
  for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) for (const d of ['right', 'down']) {
    const bx = sx + (d === 'right'), by = sy + (d === 'down');
    if (HH.ow.edge(M, sx, sy, d) === '.' && !busy(sx, sy) && !busy(bx, by)) edges.push(sx + ',' + sy + ',' + d);
  }
  r.shuffle(edges);
  const used = new Set();
  for (const key of edges) {
    if (placed.edges.length >= C.GATES.edges) break;
    const [sx, sy, d] = key.split(','), b = (+sx + (d === 'right')) + ',' + (+sy + (d === 'down'));
    if (used.has(sx + ',' + sy) || used.has(b)) continue; // one gate to a screen
    const k = land[placed.edges.length];
    Q.elEdges[key] = k;
    if (!HH.ow.elGateSound(Q, key)) { delete Q.elEdges[key]; continue; }
    used.add(sx + ',' + sy); used.add(b); placed.edges.push(key);
  }
  // cave doors
  const caves = r.shuffle(Object.keys(Q.caves).filter(id => { const c = Q.caves[id]; return !c.hidden && !c.approach && c.type !== 'errand' && c.type !== 'game' && !busy(...c.at) && !used.has(c.at.join(',')); }));
  for (const id of caves) {
    if (placed.caves.length >= C.GATES.caves) break;
    const c = Q.caves[id];
    if (used.has(c.at.join(','))) continue;
    c.elGate = land[C.GATES.edges + placed.caves.length];
    if (!HH.ow.elGateSound(Q, id)) { delete c.elGate; continue; }
    used.add(c.at.join(',')); placed.caves.push(id);
  }
  // vault doorways: the gate stands in the room before a dead-end prize room, its rod or braziers in
  // the wall beside the doorway, hit from open floor
  const D = HH.dungeon, cand = [];
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const def = Q.vaults[n], T = D.doorTable(def), entry = def.entry.join(',');
    for (const [k, rm] of Object.entries(def.rooms)) {
      if (!rm.item || rm.boss || rm.t === 'shard' || rm.gate || rm.drop || k === entry) continue;
      const U = def.under; // not the room of its ladder up or a drop-in (the underground keeps them where they are)
      if (U && ((U.ladder && U.ladder.k === k) || (U.drop && U.drop.k === k))) continue;
      const [x, y] = k.split(',').map(Number), ds = D.DIRS.filter(dd => T[k + ',' + dd]);
      if (ds.length !== 1 || T[k + ',' + ds[0]] !== 'o') continue;
      const [dx, dy] = D.DOOR[ds[0]].d, at = (x + dx) + ',' + (y + dy), nb = def.rooms[at];
      if (!nb || nb.boss || nb.elGates || nb.push || HH.quests.SPECIAL_ROOMS.includes(nb.t)) continue;
      const door = OPP[ds[0]], rows = D.rows(def, x + dx, y + dy), floor = (p) => !HH.world.tt(rows[p[1]][p[0]]).solid;
      const front = { up: [[6, 2], [7, 2], [8, 2], [9, 2]], down: [[6, 8], [7, 8], [8, 8], [9, 8]], left: [[2, 4], [2, 5], [2, 6]], right: [[13, 4], [13, 5], [13, 6]] }[door];
      if (!front.every(floor)) continue;
      cand.push([n, k, at, door]);
    }
  }
  r.shuffle(cand);
  const vUsed = new Set();
  for (const [n, k, at, door] of cand) {
    if (placed.vaults.length >= C.GATES.vaults) break;
    if (vUsed.has(n)) continue; // one to a vault
    const kind = vk[placed.vaults.length], def = Q.vaults[n];
    def.rooms[k].gate = HH.ow.EL_NEEDS[kind]; def.rooms[k].gateKind = kind;
    def.rooms[at].elGates = [{ k: kind, door }];
    vUsed.add(n); placed.vaults.push(n + ':' + k);
  }
  return placed;
}

// The graph with the money guard: a shop's goods need a reachable money cave first.
function guarded(G) {
  for (const l of G.locs) {
    if (l.kind === 'shop' && !l.needs.includes('money')) l.needs.push('money');
    if (l.kind === 'money' && !l.gives.includes('money')) l.gives.push('money');
  }
  return G;
}

function makeQ(code, base, set) {
  return QS.makeQuest({
    id: 'cq', quest: 1, custom: code, seed: 'cq:' + code, terrainSeed: 'hollow-terrain', macroText: QS.MACRO_Q1,
    start: { sx: 14, sy: 15, x: 120, y: 112 }, harder: false,
    noEnemies: (sx, sy) => sx === 14 && sy === 15,
    dungeons: base.dungeons, circle: base.circle,
    caves: base.caves, warps: QS.WARPS_Q1.slice(), errands: JSON.parse(JSON.stringify(QS.ERRANDS_Q1)),
    games: JSON.parse(JSON.stringify(QS.GAMES_Q1)), vaults: base.vaults, startItems: base.start, moneyGuard: true,
    groups: null, set,
  });
}

// Which logic tokens matter: anything some edge, location or vault asks for.
function neededTokens(G) {
  const need = new Set();
  const add = (n) => { for (const t of n.split('|')) { const m = /^(hearts|shards):/.exec(t); need.add(m ? m[1] : t); } };
  for (const e of G.edges) e.needs.forEach(add);
  for (const l of G.locs) if (l.kind !== 'ruin') l.needs.forEach(add); // a ruin's needs (R1c) never make an item count as progress
  return need;
}
const isProg = (need, id) => L.tokens(id).some(t => need.has(t === 'heart' || t === 'piece' ? 'hearts' : t));

// One attempt. Returns {Q, ok, reason}.
function attempt(code, set, a) {
  const r = HH.rng(HH.hash('cq:' + code + ':' + a));
  const info = {};
  const base = baseQuest(set, r, info);
  // floors for generated vaults (V2c), from their own rng, so a code with floors off is as it was
  if (set.floors && HH.vaultfloors) {
    const rf = HH.rng(HH.hash('cq:' + code + ':' + a + ':floors'));
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) if (info.layouts[n] === 'gen') base.vaults[n] = HH.vaultfloors.add(base.vaults[n], n, rf);
  }
  const Q = makeQ(code, base, set);
  if (set.foe) shuffleFoes(Q, r);
  Q.macro = HH.ow.parseMacro(Q.macroText);
  // the vaults go under the map (caves in the way step aside), from their own rng
  if (HH.under) {
    if (!HH.under.placeAll(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':under')))) return { Q, ok: false, reason: 'vaults do not fit underground' };
    const Q2 = QS.makeQuest(Q); Q.featuresAt = Q2.featuresAt; Q.under = Q2.under;
    if (HH.vaultfloors) for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) if (!HH.vaultfloors.settle(Q.vaults[n])) return { Q, ok: false, reason: 'vault ' + n + ' floors do not fit underground' }; // water that no longer fits is dropped
  }
  // heart pieces: every heartstone in four, with new places for three of each (from their own rng)
  if (QS.addPieces) {
    const spots = QS.pieceSpots(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':pieces')));
    if (!spots) return { Q, ok: false, reason: 'no room for heart pieces' };
    QS.addPieces(Q, spots);
    const Q3 = QS.makeQuest(Q); Q.featuresAt = Q3.featuresAt; Q.under = Q3.under;
  }
  // vault layouts must hold up on their own (keys before their doors, the guardian reachable)
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const v = L.vault(Q.vaults[n], { bombs: true });
    if (!v.boss) return { Q, ok: false, reason: 'vault ' + n + ' guardian unreachable' };
  }
  // element gates, from their own rng (E4c)
  placeGates(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':gates')));
  // rain basins (E5b), from their own rng, after the gates so each is checked with the gates in place
  if (QS.basinSpots) {
    QS.addBasins(Q, QS.basinSpots(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':basins'))));
    const Q4 = QS.makeQuest(Q); Q.featuresAt = Q4.featuresAt;
  }
  if (QS.hollowSpots) Q.hollows = QS.hollowSpots(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':hollows')));
  // ruins (R1c), from their own rng, last of the things on the land, so every code still makes what it made besides
  if (HH.ruins && HH.ruins.place) {
    if (!HH.ruins.place(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':ruins')))) return { Q, ok: false, reason: 'no room for ruins' };
    const Q5 = QS.makeQuest(Q); Q.featuresAt = Q5.featuresAt;
  }
  const { slots, pool } = slotsOf(Q, set, r);
  if (pool.length > slots.length) return { Q, ok: false, reason: 'too few spots' };
  // placeholders: the graph is built once, with every slot naming itself
  slots.forEach(s => s.put(s.id));
  const G0 = guarded(L.build(Q));
  const need = neededTokens(G0);
  const prog = r.shuffle(pool.filter(it => isProg(need, it)));
  const rest = r.shuffle(pool.filter(it => !isProg(need, it)));
  const placed = {};
  const graphWith = () => ({ start: G0.start, edges: G0.edges, locs: G0.locs.map(l => ({ id: l.id, at: l.at, needs: l.needs, side: l.side, kind: l.kind,
    gives: l.gives.flatMap(g => g.startsWith('slot:') ? (placed[g] ? [placed[g]] : []) : [g]), slots: l.gives.filter(g => g.startsWith('slot:')) })) });
  // assumed fill, most constrained first: the items are popped from the end of a shuffled list
  while (prog.length) {
    const item = prog.pop();
    const G = graphWith();
    const res = L.solve(Q, { graph: G, start: base.start.concat(prog), noSide: true });
    const open = [];
    for (const l of G.locs) if (res.taken.has(l.id)) for (const sid of l.slots) if (!placed[sid]) open.push(sid);
    if (!open.length) return { Q, ok: false, reason: 'no spot for ' + item };
    placed[r.pick(open)] = item;
  }
  const empty = r.shuffle(slots.map(s => s.id).filter(id => !placed[id]));
  empty.forEach((id, i) => { placed[id] = rest[i]; });
  slots.forEach(s => s.put(placed[s.id]));
  Q.slots = slots.map(s => ({ id: s.id, item: placed[s.id], cave: s.cave, vault: s.vault, shop: !!s.shop, cellar: !!s.cellar }));
  Q.layouts = info.layouts;
  // watcher caves (H1), from their own rng, after the fill: nothing else moves
  if (HH.tunes && HH.tunes.placeWatchers) {
    if (!HH.tunes.placeWatchers(Q, HH.rng(HH.hash('cq:' + code + ':' + a + ':watch')))) return { Q, ok: false, reason: 'no room for watchers' };
    const Q6 = QS.makeQuest(Q); Q.featuresAt = Q6.featuresAt;
  }
  const chk = C.verify(Q);
  if (!chk.ok) return { Q, ok: false, reason: 'solver: ' + (chk.ending ? 'missing ' + chk.missing.slice(0, 3).join(',') : 'ending unreachable') };
  hints(Q, set, r);
  return { Q, ok: true };
}

// The solver's verdict on a finished quest: the side-quest rule from the starting kit, with the money guard.
C.verify = function (Q) {
  const graph = guarded(L.build(Q));
  const full = L.solve(Q, { graph, start: Q.startItems }), bare = L.solve(Q, { graph, start: Q.startItems, noSide: true });
  const missing = graph.locs.filter(l => !full.taken.has(l.id)).map(l => l.id);
  return { ok: bare.done && full.all, ending: bare.done, all: full.all, missing, route: bare.order };
};

C._attempt = attempt; // tests
C.MAX_TRIES = 50;
// Generates the quest for a code: {Q, tries} or {error}.
C.generate = function (code) {
  const p = C.parse(code);
  if (p.error) return { error: p.error };
  const why = [];
  for (let a = 0; a < C.MAX_TRIES; a++) {
    const res = attempt(p.key, p.set, a);
    if (res.ok) { res.Q.tries = a + 1; return { Q: res.Q, tries: a + 1, code: p.code }; }
    why.push(res.reason);
  }
  return { error: 'NO QUEST FITS THIS SEED. TRY ANOTHER.', why };
};
let cache = null;
C.questFor = function (code) {
  if (cache && cache.code === code) return fresh(cache.Q);
  const g = C.generate(code);
  if (g.error) throw new Error('custom quest ' + code + ': ' + g.error);
  cache = { code, Q: g.Q };
  return fresh(g.Q);
};
// A copy for play (the game writes flags into its own objects, never into the quest, but stay safe).
function fresh(Q) {
  const c = Object.assign({}, Q, { caves: JSON.parse(JSON.stringify(Q.caves)), vaults: JSON.parse(JSON.stringify(Q.vaults)) });
  return QS.makeQuest(c);
}

// The starting kit goes into a new save.
C.newSave = function (name, code) {
  const p = C.parse(code), Q = C.questFor(p.code), Gm = HH.game;
  const save = Gm.newSave(name, { quest: 1, custom: p.code, sword: 0 });
  const prev = Gm.s; Gm.s = save;
  try { for (const id of Q.startItems) HH.items.give(id); } finally { Gm.s = prev; }
  save.bSel = null;
  return save;
};

// ---------- hints and the spoiler log ----------
const GATE_WORDS = { thorn: 'PAST THE THORNS', channel: 'OVER A COLD CHANNEL', shock: 'PAST A DEAD GATE', fire: 'PAST THE BRAZIERS' };
const GATE_NAME = { thorn: 'THORNS (FIRE OR POISON)', channel: 'A COLD CHANNEL (FROST)', shock: 'A DEAD GATE (SHOCK)', fire: 'BRAZIERS (FIRE)' };
C.GATE_WORDS = GATE_WORDS;
function spotWords(Q, s, withVault) {
  if (s.vault) {
    const at = Q.dungeons[s.vault], rm = Q.vaults[s.vault].rooms[s.id.split(':')[3]];
    return 'IN THE ' + Q.vaults[s.vault].name + (withVault ? ', ' + C.where(Q, at[0], at[1]) : '') + (rm && rm.gateKind ? ', ' + GATE_WORDS[rm.gateKind] : '');
  }
  const c = Q.caves[s.cave];
  return (s.shop ? 'FOR SALE IN ' : 'IN A CAVE IN ') + C.where(Q, c.at[0], c.at[1]) + (c.hidden && !s.shop ? ', ' + HIDE[c.hidden] : '') + (c.elGate ? ', ' + GATE_WORDS[c.elGate] : '');
}
const gotName = (g) => (g.startsWith('el:') && HH.elements ? HH.elements.NAME[g.slice(3)] + ' ARROWS' : itemName(g));
function vaultWords(Q, n) {
  const at = Q.dungeons[n], w = C.where(Q, at[0], at[1]);
  const pre = n === 9 ? 'WITH ' + Q.vaults[9].needs.shards + ' SHARD' + (Q.vaults[9].needs.shards > 1 ? 'S' : '') + ', SEEK ' : '';
  const circ = Q.circle === n ? ' PLAY THE GULL HORN AMONG THE STANDING STONES THERE.' : '';
  return pre + (n === 9 ? 'THE LAST VAULT' : 'VAULT ' + n) + ' IN ' + w + '.' + circ;
}
const FLAVOR = ['THE SEA KEEPS ITS OWN COUNSEL TODAY.', 'THE OLD BASINS FILL WHEN IT RAINS.', 'WISPS GATHER WHERE THE WATER IS STILL.', 'ASK ME AGAIN WHEN THE TIDE TURNS.', 'I KNOW THINGS. I AM NOT SAYING THEM.', 'A GULL TOLD ME A SECRET. I FORGOT IT.'];
function hints(Q, set, r) {
  const prog = Q.slots.filter(s => ['raft', 'ladder', 'horn', 'bracer', 'bow', 'arrows2', 'candle1', 'candle2', 'satchel', 'letter', 'sword1', 'wand', 'boom1', 'mkey'].includes(s.item));
  const pool = r.shuffle(prog.slice());
  let k = 0;
  const next = () => { const s = pool[k++ % Math.max(1, pool.length)]; return s ? 'THE ' + itemName(s.item) + ' WAITS ' + spotWords(Q, s, true) + '.' : r.pick(FLAVOR); };
  for (const c of Object.values(Q.caves)) {
    if (c.type === 'hint') {
      delete c.guide;
      if (set.logic === 1 && r() < 0.5) c.text = r.pick(FLAVOR);
      else c.text = next();
    } else if (c.type === 'hintpay') {
      c.hints = [next(), next(), set.logic === 1 ? r.pick(FLAVOR) : next()];
    }
  }
  // the hint cave nearest the start guides the way from vault to vault, as in the hand-made quests
  const near = Object.values(Q.caves).filter(c => c.type === 'hint').sort((a, b) => (Math.abs(a.at[0] - 7) + Math.abs(a.at[1] - 7)) - (Math.abs(b.at[0] - 7) + Math.abs(b.at[1] - 7)))[0];
  if (near && set.logic === 0) { near.guide = {}; for (let n = 1; n <= 9; n++) near.guide[n] = vaultWords(Q, n); near.text = 'THE TIDESTONE IS WHOLE. GO AND SLEEP.'; }
}

C.spoiler = function (code) {
  const Q = C.questFor(C.parse(code).code), out = [];
  out.push('HERO OF THE HOLLOW ISLES - CUSTOM QUEST SPOILER LOG', 'CODE ' + Q.custom, '');
  C.SETTINGS.forEach(s => out.push(s.name + ': ' + s.opts[Q.set[s.k]]));
  out.push('YOU START WITH: ' + (Q.startItems.length ? Q.startItems.map(itemName).join(', ') : 'NOTHING'), '', 'VAULTS');
  for (let n = 1; n <= 9; n++) { const at = Q.dungeons[n]; out.push('  ' + n + '. ' + Q.vaults[n].name + ' AT ' + at.join(',') + ' (' + C.where(Q, at[0], at[1]) + ')' + (Q.circle === n ? ', STONE CIRCLE' : '') + (Q.layouts ? ', ' + { q1: 'FIRST QUEST ROOMS', q2: 'SECOND QUEST ROOMS', gen: 'GENERATED ROOMS' }[Q.layouts[n]] : '')); }
  // floors and water switches (V2c)
  const Fl = HH.floors;
  if (Fl && [1, 2, 3, 4, 5, 6, 7, 8, 9].some(n => Fl.count(Q.vaults[n]) > 1)) {
    out.push('', 'VAULT FLOORS');
    for (let n = 1; n <= 9; n++) {
      const d = Q.vaults[n], nf = Fl.count(d);
      if (nf < 2) continue;
      const on = (pred) => { const k = Object.keys(d.rooms).find(k2 => pred(d.rooms[k2])); return k ? Fl.name(d, Fl.idx(k)) : null; };
      const ls = Fl.links(d), st = ls.filter(l => l.kind === 'stairs').length, ho = ls.filter(l => l.kind === 'hole').length;
      const bits = [d.floors.map(f2 => f2.name).join(', '), 'GUARDIAN ON ' + on(r2 => r2.boss)];
      if (on(r2 => r2.mini)) bits.push('MINI-BOSS ON ' + on(r2 => r2.mini));
      if (on(r2 => r2.cellar)) bits.push('BIG CHEST ON ' + on(r2 => r2.cellar));
      bits.push(st + ' STAIRWAY' + (st > 1 ? 'S' : '') + (ho ? ', ' + ho + ' HOLE' + (ho > 1 ? 'S' : '') : ''));
      if (d.water) bits.push('WATER SWITCH: LEVER ON ' + Fl.name(d, Fl.idx(d.water.lever)) + ', WATER ON ' + Fl.name(d, d.water.floor) + ' STARTS ' + d.water.start.toUpperCase());
      out.push('  ' + n + '. ' + d.name + ': ' + bits.join('. '));
    }
  }
  out.push('', 'ELEMENT GATES');
  for (const [key, k] of Object.entries(Q.elEdges || {})) {
    const [sx, sy, d] = key.split(','), bx = +sx + (d === 'right'), by = +sy + (d === 'down');
    out.push('  ' + GATE_NAME[k] + ' BETWEEN ' + sx + ',' + sy + ' AND ' + bx + ',' + by + ' (' + C.where(Q, bx, by) + ')');
  }
  for (const c of Object.values(Q.caves)) if (c.elGate) out.push('  ' + GATE_NAME[c.elGate] + ' BEFORE THE CAVE AT ' + c.at.join(',') + ' (' + C.where(Q, c.at[0], c.at[1]) + ')');
  for (let n = 1; n <= 9; n++) for (const rm of Object.values(Q.vaults[n].rooms)) if (rm.gateKind) out.push('  ' + GATE_NAME[rm.gateKind] + ' IN THE ' + Q.vaults[n].name + ', BEFORE ' + (rm.item ? itemName(rm.item) : 'A ROOM'));
  if (HH.elements) out.push('  ARROWS: ' + Object.entries(HH.elements.townEls(Q)).map(([t, els]) => HH.quests.TOWNS[t].name + ' ' + els.map(el => HH.elements.NAME[el]).join(' AND ')).join(', ') + ', ONCE YOU HAVE THE BOW');
  if (Q.basins && Object.keys(Q.basins).length) {
    out.push('', 'RAIN BASINS');
    for (const b of Object.values(Q.basins)) out.push('  ' + (b.k === 'chest' ? 'A SUNKEN CHEST' : 'A VINE TO A LEDGE') + ' AT ' + b.at.join(',') + ' (' + C.where(Q, b.at[0], b.at[1]) + '): ' + itemName(b.item));
  }
  if (Q.hollows && Object.keys(Q.hollows).length) out.push('', 'WISP HOLLOWS', ...Object.values(Q.hollows).map(at => '  ' + at.join(',') + ' (' + C.where(Q, at[0], at[1]) + ')'));
  if (Q.ruins && Object.keys(Q.ruins).length) {
    out.push('', 'RUINS');
    const RW = { piece: 'A HEART PIECE', ore: 'WARDEN ORE', cache: 'A SUPPLY CACHE', container: 'A HEARTSTONE' };
    for (const [n, at] of Object.entries(Q.ruins)) {
      const d = Q.vaults[n], rw = HH.ruins.rewardOf(d), it = rw ? rw[0][rw[1]] : '';
      const els = [...new Set(Object.values(d.rooms).map(rm => rm.gateKind).filter(Boolean))].map(k => GATE_NAME[k]);
      out.push('  ' + d.name + ' AT ' + at.join(',') + ' (' + C.where(Q, at[0], at[1]) + '): ' + (it.startsWith('card:') ? 'A CARD (' + (HH.cards.CARDS[it.slice(5)] || {}).name + ')' : RW[it] || it) + (els.length ? '; ' + els.join(', ') : ''));
    }
  }
  if (Object.values(Q.caves).some(c => c.watch)) {
    out.push('', 'TUNES');
    out.push('  RAIN: THE ELDER BY THE INN IN SALTMERE', '  CALM: BY THE INN IN PALMREST');
    for (const [n, at] of Object.entries(Q.ruins || {})) if (Object.values(Q.vaults[n].rooms).some(rm => rm.item === 'tune:wake')) out.push('  WAKING: CARVED IN THE HALL OF ' + Q.vaults[n].name + ' AT ' + at.join(','));
    out.push('', 'WATCHER CAVES (THE WAKING TUNE OPENS THEM)');
    for (const c of Object.values(Q.caves)) if (c.watch) out.push('  ' + c.at.join(',') + ' (' + C.where(Q, c.at[0], c.at[1]) + '): ' + itemName(c.item));
  }
  out.push('', 'ITEMS');
  for (const s of Q.slots) out.push('  ' + itemName(s.item) + ' - ' + spotWords(Q, s, true).toLowerCase().replace(/^\w/, ch => ch.toUpperCase()));
  out.push('', 'ONE ROUTE TO THE END');
  const ch = C.verify(Q);
  let i = 1;
  for (const st of ch.route) {
    const got = st.gives.filter(g => !g.startsWith('er:') && !g.startsWith('gm:') && g !== 'money' && g !== 'ending');
    if (!got.length) continue;
    out.push('  ' + (i++) + '. ' + st.id.replace(/^cave:/, 'cave ').replace(/^basin:\w+$/, 'a rain basin').replace(/^elshop:(\w+)$/, (m, t) => HH.quests.TOWNS[t].name).replace(/^vault:(\d+)(.*)$/, (m, n, x) => Q.vaults[n].name + (x.includes('bombs') ? ' (with pods)' : '') + (x.includes('gate') ? ' (past its gate)' : '')) + ': ' + got.map(gotName).join(', '));
  }
  out.push('  ' + i + '. ' + Q.vaults[9].name + ': THE ENDING');
  return out.join('\n');
};

})(globalThis.HH = globalThis.HH || {});

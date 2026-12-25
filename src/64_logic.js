// Logic graph and quest solver, shared by the hand-made quests and the Custom Quest randomizer.
// Nodes are overworld screens ('ow:x,y'); edges carry needs such as ['raft|fins'];
// locations (caves, vaults) carry needs and give items. Same format as {from, to, needs}.
(function (HH) {
'use strict';
const L = HH.logic = {};

// Normalise an item id to the tokens it grants.
L.tokens = function (id) {
  if (id.startsWith('er:') || id.startsWith('gm:') || id.startsWith('wd:') || id.startsWith('slot:')) return [id]; // slot: a Custom Quest placeholder // an errand step or side-game round done (see L.build)
  switch (id) {
    case 'sword1': case 'sword2': case 'sword3': return ['sword', id];
    case 'boom1': return ['boom'];
    case 'boom2': return ['boom', 'boom2'];
    case 'arrows1': return ['arrows'];
    case 'arrows2': return ['arrows', 'arrows2'];
    case 'candle1': return ['candle'];
    case 'candle2': return ['candle', 'candle2'];
    case 'satchel': case 'bombs4': case 'bombup': return ['bombs'];
    case 'tonic1': case 'tonic2': return ['tonic'];
    case 'ring1': return ['ring'];
    case 'ring2': return ['ring', 'ring2'];
    case 'glove1': return ['glove'];
    case 'glove2': return ['glove', 'glove2'];
    case 'shield2': return ['shield2'];
    case 'container': return ['heart'];
    case 'piece': return ['piece'];
    case 'shard': return ['shard'];
    default: return [id.replace(/\d$/, '')];
  }
};

// Side items only ever make life easier: no quest may need one to reach the ending.
// Errand hand-off tokens count as side items too: they only ever lead to side rewards.
L.SIDE = new Set(['feather', 'grapple', 'boots', 'glove', 'glove2', 'fins', 'lantern', 'lens', 'spin', 'quiver',
  'net', 'oldpick', 'newpick', 'pearl', 'flask', 'oil', 'scroll',
  'ore', 'marshcharm', 'galecharm', 'brinecharm', 'cindercharm', 'suncharm', // warden rewards
  'bottle']); // the four bottles (E2)
L.isSide = (id) => L.tokens(id).some(t => L.SIDE.has(t) || t.startsWith('er:') || t.startsWith('gm:') || t.startsWith('wd:') || t.startsWith('rn:') || t.startsWith('tune:')); // (tunes, H1)

// Inventory for the solver: set of tokens + counters.
L.inv = function (start) {
  const inv = { has: new Set(), hearts: 3, shards: 0 };
  for (const id of start || []) L.add(inv, id);
  return inv;
};
L.add = function (inv, id) {
  for (const t of L.tokens(id)) {
    if (t === 'heart') inv.hearts++;
    else if (t === 'piece') { inv.pieces = (inv.pieces || 0) + 1; if (inv.pieces % 4 === 0) inv.hearts++; } // four make a heart
    else if (t === 'shard') inv.shards++;
    else inv.has.add(t);
  }
};
// needs: array of tokens; each token may be 'a|b' (any) or 'hearts:N' / 'shards:N'.
L.ok = function (inv, needs) {
  for (const n of needs || []) {
    const any = n.split('|');
    if (!any.some(t => {
      const m = /^(hearts|shards):(\d+)$/.exec(t);
      if (m) return inv[m[1]] >= +m[2];
      return inv.has.has(t);
    })) return false;
  }
  return true;
};


// Key logic inside one vault. Returns the rooms reachable from the entry, opening locked doors with
// keys found on the way (greedy: any reachable key opens any reachable lock). bombs: may bomb walls.
// The big key (V1): found once the mini-boss room is reachable; it opens big-key doors (K) and the
// big chests (cellars marked big).
L.vault = function (def, opts) {
  opts = opts || {};
  const D = HH.dungeon;
  const table = D.doorTable(def);
  const opened = new Set(), got = new Set();
  let keys = 0;
  const reach = new Set([def.entry.join(',')]);
  const miniKey = Object.keys(def.rooms).find(k => def.rooms[k].mini);
  let big = !miniKey;
  const tok = opts.tok || new Set();
  // the water switch (V2b): the hero walks rooms with the water's level (0: as it starts, 1: turned);
  // a door with water in front of it is passable only at the level it needs
  const water = def.water && HH.water, wt = water ? HH.water.table(def) : {};
  const levelOf = (L) => (water ? HH.water.level(def, L === 1) : null);
  const passable = (k, dir, L) => {
    const need = wt[k + ',' + dir];
    if (need && need !== levelOf(L)) return false;
    const kind = table[k + ',' + dir];
    if (!kind) return false;
    if (kind === 'b') return !!opts.bombs;
    if (kind === 'x') return false; // a drop-in room's bar opens only from inside it
    if (kind === 'K') return big;
    if (kind === 'k') { const [x, y] = k.split(',').map(Number); return opened.has(D.doorKey(0, x, y, dir)); }
    return true;
  };
  const enter = (nk) => def.rooms[nk] && (!def.rooms[nk].gate || tok.has(def.rooms[nk].gate));
  // where the hero can go from room k at level L: [[room, level], ...]
  const nexts = (k, L) => {
    const out = [], [x, y] = k.split(',').map(Number);
    for (const dir of D.DIRS) {
      if (!passable(k, dir, L)) continue;
      const [dx, dy] = D.DOOR[dir].d, nk = (x + dx) + ',' + (y + dy);
      if (enter(nk)) out.push([nk, L]);
    }
    if (HH.floors) for (const [nk] of HH.floors.out(def, k)) if (enter(nk)) out.push([nk, L]); // stairs and holes (V2)
    if (water && k === def.water.lever) out.push([k, 1 - L]); // the lever
    return out;
  };
  const states = new Set([def.entry.join(',') + '|0']);
  let progress = true;
  while (progress) {
    progress = false;
    const q = [...states];
    while (q.length) {
      const st = q.pop(), i = st.lastIndexOf('|'), k = st.slice(0, i), L = +st.slice(i + 1);
      for (const [nk, nL] of nexts(k, L)) {
        const ns = nk + '|' + nL;
        if (states.has(ns)) continue;
        states.add(ns); q.push(ns); progress = true;
        if (!reach.has(nk)) reach.add(nk);
      }
    }
    if (!big && reach.has(miniKey)) { big = true; progress = true; }
    for (const k of reach) if (def.rooms[k].item === 'key' && !got.has(k)) { got.add(k); keys++; progress = true; }
    if (keys > 0) {
      outer: for (const k of reach) {
        const [x, y] = k.split(',').map(Number);
        for (const dir of D.DIRS) {
          if (table[k + ',' + dir] !== 'k') continue;
          const dk = D.doorKey(0, x, y, dir);
          if (opened.has(dk)) continue;
          const [dx, dy] = D.DOOR[dir].d;
          if (reach.has((x + dx) + ',' + (y + dy)) && def.rooms[(x + dx) + ',' + (y + dy)]) { opened.add(dk); continue; }
          opened.add(dk); keys--; progress = true; break outer;
        }
      }
    }
  }
  const items = [];
  for (const k of reach) {
    const r = def.rooms[k];
    if (r.item && r.item !== 'key' && r.item !== 'map' && r.item !== 'compass') items.push(r.item);
    if (r.cellar && def.cellars[r.cellar].item && (big || !def.cellars[r.cellar].big)) items.push(def.cellars[r.cellar].item);
  }
  const bossKey = Object.keys(def.rooms).find(k => def.rooms[k].boss);
  const out = { reach, items, boss: !!bossKey && reach.has(bossKey), keysLeft: keys, big };
  if (water) {
    // the levels the lever is reached at, and the places with no way back to it (doors as finally opened)
    const lv = def.water.lever;
    out.levels = new Set([0, 1].filter(L => states.has(lv + '|' + L)));
    out.stuck = [];
    for (const st of states) {
      const seen = new Set([st]), q = [st];
      let ok = false;
      while (q.length && !ok) {
        const s2 = q.pop(), i = s2.lastIndexOf('|'), k = s2.slice(0, i), L = +s2.slice(i + 1);
        if (k === lv) { ok = true; break; }
        for (const [nk, nL] of nexts(k, L)) { const ns = nk + '|' + nL; if (!seen.has(ns)) { seen.add(ns); q.push(ns); } }
      }
      if (!ok) { const i = st.lastIndexOf('|'); out.stuck.push(st.slice(0, i) + ' (water ' + levelOf(+st.slice(i + 1)) + ')'); }
    }
  }
  return out;
};

// What reaching a cave's door needs: its hiding place, then any side-gear approach.
function caveNeeds(Q, c) {
  const needs = [];
  if (c.hidden === 'push') { if (Q.macro.biome[c.at[1]][c.at[0]] !== 'graveyard') needs.push('bracer'); }
  else if (c.hidden) needs.push(...(HIDDEN_NEEDS[c.hidden] || []));
  if (c.approach) needs.push(...(HIDDEN_NEEDS[c.approach] || []));
  if (c.elGate) needs.push(HH.ow.EL_NEEDS[c.elGate]); // an element gate in front of its door (E4)
  return needs;
}
// Items a vault gives with some of bombs and gate tokens, as a list (boss gifts included).
function vaultGives(def, opts) {
  const r = L.vault(def, opts);
  const gives = r.items.slice();
  if (r.boss) gives.push(...(def.final ? ['shard', 'ending'] : def.side ? [def.prize || 'purse'] : [def.heart || 'container']));
  return gives;
}
const minus = (a, b) => { const out = a.slice(); for (const it of b) { const i = out.indexOf(it); if (i >= 0) out.splice(i, 1); } return out; };
const HIDDEN_NEEDS = { bomb: ['bombs'], burn: ['candle|glove'], horn: ['horn'], wake: ['horn', 'tune:wake'], dash: ['boots'], glove: ['glove2'], feather: ['feather'], grapple: ['grapple'], fins: ['fins'] };

// Where a quest's four bottles are (E2): its own table, or Quest 1's (Custom Quest keeps them).
L.bottles = (Q) => Q.bottles || (HH.quests && HH.quests.BOTTLES_Q1) || null;

// Build the graph for a quest definition.
L.build = function (Q) {
  if (!Q.macro) Q.macro = HH.ow.parseMacro(Q.macroText);
  const M = Q.macro;
  const edges = [];
  for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) {
    for (const d of ['right', 'down']) {
      const e = HH.ow.edge(M, sx, sy, d);
      if (e === null || e === '#') continue;
      const [dx, dy] = HH.DIRS[d];
      const elk = e === '.' ? HH.ow.elEdge(Q, sx, sy, d) : null; // an element gate on an open edge (E4)
      const needs = elk ? [HH.ow.EL_NEEDS[elk]] : e === '.' ? [] : [HH.ow.GATES[e].needs];
      const a = 'ow:' + sx + ',' + sy, b = 'ow:' + (sx + dx) + ',' + (sy + dy);
      edges.push({ from: a, to: b, needs }, { from: b, to: a, needs });
    }
  }
  const locs = [];
  for (const [id, c] of Object.entries(Q.caves || {})) {
    if (c.type === 'errand' || c.type === 'game') continue; // their steps and rounds are locations of their own, below
    const at = 'ow:' + c.at[0] + ',' + c.at[1];
    const needs = caveNeeds(Q, c);
    if (c.type === 'tonic') needs.push('letter');
    const gives = [];
    if (c.type === 'gift') { gives.push(c.item); if (c.need && c.need.hearts) needs.push('hearts:' + c.need.hearts); if (c.need && c.need.item) needs.push(c.need.item); }
    if (c.type === 'shop' || c.type === 'tonic') for (const [it] of c.stock) gives.push(it);
    if (c.type === 'bombup') gives.push('bombup');
    if (c.type === 'choice') gives.push(c.stock[0][0]);
    locs.push({ id: 'cave:' + id, at, needs, gives, kind: c.type, shop: c.type === 'shop' || c.type === 'tonic' || c.type === 'bombup', side: c.watch ? true : undefined }); // (a watcher cave, H1: side)
    // Warp stairs lead only to warp caves already found on foot, so they never add reach.
  }
  const BT = L.bottles(Q);
  // Errand steps, in order: each needs the step before it ('er:chain:i'), its hand-off token and its needs.
  for (const [ch, E] of Object.entries(Q.errands || {})) E.steps.forEach((st, i) => {
    const c = Q.caves[st.cave];
    const needs = caveNeeds(Q, c).concat(i ? ['er:' + ch + ':' + (i - 1)] : [], st.want ? [st.want] : [], st.needs || []);
    const bonus = BT && BT.errand === ch && i === E.steps.length - 1 ? ['bottle'] : []; // a bottle at the end of one errand (E2)
    locs.push({ id: 'errand:' + ch + ':' + i, at: 'ow:' + c.at[0] + ',' + c.at[1], needs, gives: ['er:' + ch + ':' + i].concat(st.give ? [st.give] : [], bonus), kind: 'errand', side: true });
  });
  // Side-game rounds, in order: each needs the round before ('gm:game:i') and its own needs.
  for (const [cid, c] of Object.entries(Q.caves || {})) {
    if (c.type !== 'game' || !Q.games || !Q.games[c.game]) continue;
    Q.games[c.game].rounds.forEach((rd, i) => {
      const needs = caveNeeds(Q, c).concat(i ? ['gm:' + c.game + ':' + (i - 1)] : [], rd.needs || []);
      locs.push({ id: 'game:' + c.game + ':' + i, at: 'ow:' + c.at[0] + ',' + c.at[1], needs, gives: ['gm:' + c.game + ':' + i, rd.prize], kind: 'game', side: true, cave: cid });
    });
  }
  for (const [n, at] of Object.entries(Q.dungeons || {})) {
    const def = Q.vaults && Q.vaults[n];
    const needs = [];
    if (Q.circle === +n) needs.push('horn');
    if (def && def.needs && def.needs.shards) needs.push('shards:' + def.needs.shards);
    if (def && def.req) needs.push(...def.req);
    needs.push('sword');
    const at2 = 'ow:' + at[0] + ',' + at[1];
    if (!def) { locs.push({ id: 'vault:' + n, at: at2, needs, gives: [], kind: 'vault', n: +n }); continue; }
    // Items reachable without bombs, then the rest once bombs are owned; rooms behind a gate
    // (the Sunken Forge's chasm) need its token as well.
    const gates = [...new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean))];
    const plain = vaultGives(def), bombs = vaultGives(def, { bombs: true });
    locs.push({ id: 'vault:' + n, at: at2, needs, gives: plain, kind: 'vault', n: +n });
    const rest = minus(bombs, plain);
    if (rest.length) locs.push({ id: 'vault:' + n + ':bombs', at: at2, needs: needs.concat('bombs'), gives: rest, kind: 'vault', n: +n });
    if (gates.length) {
      const tok = new Set(gates), gated = vaultGives(def, { tok }), both = vaultGives(def, { tok, bombs: true });
      const g1 = minus(gated, plain), g2 = minus(minus(both, bombs), g1);
      if (g1.length) locs.push({ id: 'vault:' + n + ':gate', at: at2, needs: needs.concat(gates), gives: g1, kind: 'vault', n: +n });
      if (g2.length) locs.push({ id: 'vault:' + n + ':gate:bombs', at: at2, needs: needs.concat(gates, 'bombs'), gives: g2, kind: 'vault', n: +n });
    }
  }
  // Ruins (R1): side locations on their screens, each giving what its rooms hold
  for (const [n, at] of Object.entries(Q.ruins || {})) {
    const def = Q.vaults && Q.vaults[n];
    if (!def) continue;
    const at2 = 'ow:' + at[0] + ',' + at[1], needs = (def.req || []).concat('sword');
    const gates = [...new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean))];
    // as a vault: what is reached with nothing, with pods, past its gates, and with both
    const tok = new Set(gates), plain = vaultGives(def), bombs = vaultGives(def, { bombs: true });
    const gated = gates.length ? vaultGives(def, { tok }) : plain, both = gates.length ? vaultGives(def, { tok, bombs: true }) : bombs;
    locs.push({ id: 'ruin:' + n, at: at2, needs, gives: plain.concat('rn:' + n), kind: 'ruin', n: +n, side: true });
    const b1 = minus(bombs, plain), g1 = minus(gated, plain), g2 = minus(minus(both, bombs), g1);
    if (b1.length) locs.push({ id: 'ruin:' + n + ':bombs', at: at2, needs: needs.concat('bombs'), gives: b1, kind: 'ruin', n: +n, side: true });
    if (g1.length) locs.push({ id: 'ruin:' + n + ':gate', at: at2, needs: needs.concat(gates), gives: g1, kind: 'ruin', n: +n, side: true });
    if (g2.length) locs.push({ id: 'ruin:' + n + ':gate:bombs', at: at2, needs: needs.concat(gates, 'bombs'), gives: g2, kind: 'ruin', n: +n, side: true });
  }
  // Wardens: each fight is a side location on its lair screen ('wd:id' once it falls), giving its
  // charm and warden ore. The ending never needs one (the side-quest rule checks it).
  for (const [id, at] of Object.entries(Q.wardenSites || {})) {
    const W = HH.quests.WARDENS[id];
    if (W) locs.push({ id: 'warden:' + id, at: 'ow:' + at[0] + ',' + at[1], needs: W.needs.concat(W.after === 'all' ? Object.keys(Q.wardenSites).filter(o => o !== id).map(o => 'wd:' + o) : []), gives: ['wd:' + id, W.charm, 'ore'].concat(BT && BT.warden === id ? ['bottle'] : []), kind: 'warden', side: true }); // its bounty may hold a bottle
  }
  // a bottle for sale at a town stall, once (the town's first screen: a town has no gates inside)
  const TS = BT && HH.quests.TOWNS && HH.quests.TOWNS[BT.shop];
  if (TS) { const at = Object.keys(TS.screens)[0]; locs.push({ id: 'bottle:shop', at: 'ow:' + at, needs: [], gives: ['bottle'], kind: 'stall', side: true }); }
  // Elements (E4, only in a quest with element gates): a town's arrows, once the hero has the bow
  if (HH.ow.hasElGates(Q) && HH.elements && HH.quests.TOWNS) for (const [town, els] of Object.entries(HH.elements.townEls(Q))) {
    const T = HH.quests.TOWNS[town];
    if (T) locs.push({ id: 'elshop:' + town, at: 'ow:' + Object.keys(T.screens)[0], needs: ['bow'], gives: els.map(el => 'el:' + el), kind: 'elshop' });
  }
  // Heart pieces lying out on the open land
  for (const [id, at] of Object.entries(Q.openPieces || {})) locs.push({ id: 'piece:' + id, at: 'ow:' + at[0] + ',' + at[1], needs: [], gives: ['piece'], kind: 'piece' });
  // rain basins (E5b): a storm comes to every rainy place in time, so nothing is needed but the way there
  for (const [id, at] of Object.entries(Q.hollows || {})) locs.push({ id: 'hollow:' + id, at: 'ow:' + at[0] + ',' + at[1], needs: [], gives: [], kind: 'hollow', side: true });
  for (const [id, b] of Object.entries(Q.basins || {})) locs.push({ id: 'basin:' + id, at: 'ow:' + b.at[0] + ',' + b.at[1], needs: [], gives: [b.item], kind: 'basin', side: true });
  // Drop-ins: bomb the thin ground over a sealed vault room and fall in to its treasure.
  for (const [n, def] of Object.entries(Q.vaults || {})) {
    const d = def.under && def.under.drop;
    if (d && Q.dungeons[n]) locs.push({ id: 'drop:' + n, at: 'ow:' + d.at[0] + ',' + d.at[1], needs: ['bombs'], gives: [def.rooms[d.k].item], kind: 'drop', n: +n, side: true });
  }
  return { start: 'ow:' + Q.start.sx + ',' + Q.start.sy, edges, locs };
};

// Solve: from an inventory, repeatedly flood the graph and take every location whose needs are met.
// Returns {reach:Set, taken:[ids], order:[{id, gives}], inv, done}.
L.solve = function (Q, opts) {
  opts = opts || {};
  const G = opts.graph || L.build(Q);
  const inv = L.inv(opts.start || []);
  const taken = new Set();
  const order = [];
  const reach = new Set([G.start]);
  let changed = true;
  const adj = new Map();
  for (const e of G.edges) { if (!adj.has(e.from)) adj.set(e.from, []); adj.get(e.from).push(e); }
  while (changed) {
    changed = false;
    const q = [...reach];
    while (q.length) {
      const n = q.pop();
      for (const e of adj.get(n) || []) if (!reach.has(e.to) && L.ok(inv, e.needs)) { reach.add(e.to); q.push(e.to); changed = true; }
    }
    for (const loc of G.locs) {
      if (taken.has(loc.id) || !reach.has(loc.at) || !L.ok(inv, loc.needs)) continue;
      taken.add(loc.id);
      order.push({ id: loc.id, gives: loc.gives.slice() });
      // side locations (errands, side games) give nothing to count on when side items are left out
      if (!(opts.noSide && loc.side)) for (const g of loc.gives) if (!(opts.noSide && L.isSide(g))) L.add(inv, g);
      changed = true;
    }
  }
  const all = G.locs.every(l => taken.has(l.id));
  return { reach, taken, order, inv, done: inv.has.has('ending'), all, graph: G };
};

// The side-quest rule, checked for every quest:
//  1. the ending is reachable with no side items at all (they are picked up but never used);
//  2. every location, side rewards included, is reachable with everything.
// A side item may still open a shortcut: rule 1 only asks that another way exists.
L.check = function (Q) {
  const graph = L.build(Q);
  const start = Q.startItems || [];
  const full = L.solve(Q, { graph, start }), bare = L.solve(Q, { graph, start, noSide: true });
  const missing = graph.locs.filter(l => !full.taken.has(l.id)).map(l => l.id);
  return { ok: bare.done && full.all, ending: bare.done, all: full.all, missing };
};

})(globalThis.HH = globalThis.HH || {});

// Mini-bosses and big keys (V1, see PLAN_ROADMAP.md). About halfway along a vault's main path one room
// holds a mini-boss; its doors seal until it falls, then the vault's big key appears. The big key opens
// the big chest (the cellar under the push block, with the vault's major item) and the guardian's gold
// door. Every vault 1-9 has one, in every quest; the Sunken Forge has none.
//  - QS.addMini(def, type, v) picks the room and sets up the door and chest (Quests 1 and 2, and every
//    Custom Quest layout, hand-made or generated). The solver knows the rule (L.vault).
//  - QS.MINIS_Q1 / QS.MINIS_Q2: which mini-boss each vault holds. Custom Quest deals them by depth.
(function (HH) {
'use strict';
const QS = HH.quests;

// the six champions (76_champions.js) and the three new designs (77_minis_new.js)
QS.MINIS_Q1 = { 1: 'kchief', 2: 'tchief', 3: 'cragjaw', 4: 'mirewhorl', 5: 'bcapt', 6: 'wmatron', 7: 'gqueen', 8: 'lampwing', 9: 'ehex' };
QS.MINIS_Q2 = { 1: 'tchief', 2: 'wmatron', 3: 'kchief', 4: 'gqueen', 5: 'cragjaw', 6: 'ehex', 7: 'mirewhorl', 8: 'bcapt', 9: 'lampwing' };
// Custom Quest: by depth (vaults 1-3, 4-6, 7-9), each of a tier's three once
QS.MINI_TIERS = [['kchief', 'tchief', 'cragjaw'], ['bcapt', 'wmatron', 'mirewhorl'], ['gqueen', 'ehex', 'lampwing']];
// the Mirewhorl's room: four pools to sink and surface in, open floor between
QS.TEMPLATES.whorlpools = ['____________', '_ww______ww_', '_ww______ww_', '____________', '_ww______ww_', '_ww______ww_', '____________'];
// a set of its own: the generator never draws it for an ordinary room
if (QS.ROOMSETS) QS.ROOMSETS.minis = ['whorlpools'];

const OPEN_MIN = 50; // floor tiles a mini-boss needs to move about (of 84)
const openTiles = (t) => (QS.TEMPLATES[t] || QS.TEMPLATES.empty).join('').split('').filter(ch => ch === '_' || ch === 'i').length;
const NO_ROOM = ['chasm', 'keyisle', 'shard', 'boss'];
const ARENAS = ['arenahall', 'arenaring', 'corners', 'statues'];

// the main path from the entry to the guardian's room: the fewest rooms, through no cracked wall if it can
QS.mainPath = function (def) {
  const D = HH.dungeon, table = D.doorTable(def), start = def.entry.join(',');
  const bossKey = Object.keys(def.rooms).find(k => def.rooms[k].boss);
  if (!bossKey) return null;
  for (const bombs of [false, true]) {
    const prev = { [start]: null }, q = [start];
    while (q.length) {
      const k = q.shift();
      if (k === bossKey) { const out = []; for (let c = k; c !== null; c = prev[c]) out.unshift(c); return out; }
      const [x, y] = k.split(',').map(Number);
      for (const dir of D.DIRS) {
        const kind = table[k + ',' + dir];
        if (!kind || kind === 'x' || (kind === 'b' && !bombs)) continue;
        const [dx, dy] = D.DOOR[dir].d, nk = (x + dx) + ',' + (y + dy);
        if (def.rooms[nk] && !(nk in prev)) { prev[nk] = k; q.push(nk); }
      }
      if (HH.floors) for (const [nk] of HH.floors.out(def, k)) if (def.rooms[nk] && !(nk in prev)) { prev[nk] = k; q.push(nk); }
    }
  }
  return null;
};

// Put a mini-boss of this type in the vault: the main-path room nearest halfway that suits it, the
// guardian's doors big-key locks, its cellars big chests. Returns the room's key, or null.
QS.addMini = function (def, type, v) {
  const path = QS.mainPath(def);
  if (!path || path.length < 3) return null;
  const bossKey = path[path.length - 1];
  const suits = (k, roomy) => {
    const r = def.rooms[k];
    if (!r || r.push || r.stairs || r.cellar || r.boss || r.gate || r.gateKind || r.elGates || r.drop || NO_ROOM.includes(r.t)) return false;
    if ((r.e || []).some(([t]) => HH.ENEMIES[t] && HH.ENEMIES[t].trap)) return false;
    return !roomy || openTiles(r.t) >= OPEN_MIN;
  };
  const mid = (path.length - 1) / 2;
  // a room drawn for it by hand (Quests 1 and 2, V3)
  let at = Object.keys(def.rooms).find(k => def.rooms[k].miniHere) || null;
  for (const roomy of [true, false]) {
    if (at) break;
    const c = path.slice(1, -1).map((k, i) => [k, Math.abs(i + 1 - mid)]).filter(([k]) => suits(k, roomy)).sort((a, b) => a[1] - b[1]);
    if (c.length) { at = c[0][0]; break; }
  }
  if (!at) return null;
  const r = def.rooms[at];
  delete r.miniHere;
  r.e = [[type, v || 0, 1]];
  r.mini = type;
  r.shut = r.shut && r.shut.length ? r.shut : ['down'];
  r.opens = 'clear';
  if (r.item) r.how = 'clear'; // its own prize waits for the fight, beside the big key
  delete r.traps;
  // a big foe needs room: no water or gaps to trap it, few blocks
  const tpl = (QS.TEMPLATES[r.t] || QS.TEMPLATES.empty).join('');
  if (type === 'mirewhorl') r.t = 'whorlpools';
  else if (openTiles(r.t) < OPEN_MIN || /[wh]/.test(tpl) || (tpl.match(/B/g) || []).length > 8) r.t = ARENAS[(at.charCodeAt(0) + at.charCodeAt(2) + type.length) % ARENAS.length];
  // the guardian's doors (not the way on to the shard) take the big key
  const [bx, by] = bossKey.split(',').map(Number);
  for (const d of def.doors) {
    const [x, y, dir] = d, D = HH.dungeon, [dx, dy] = D.DOOR[dir].d;
    const a = x + ',' + y, b = (x + dx) + ',' + (y + dy);
    if (a !== bossKey && b !== bossKey) continue;
    const other = a === bossKey ? b : a;
    const [ox, oy] = other.split(',').map(Number);
    if (def.rooms[other] && def.rooms[other].t === 'shard') continue;
    if (oy < by && ox === bx && !def.rooms[other]) continue;
    d[3] = 'K';
  }
  if (Object.prototype.hasOwnProperty.call(def, '_doors')) delete def._doors;
  for (const c of Object.values(def.cellars || {})) c.big = true;
  def.mini = type;
  return at;
};

// a quest's vaults 1-9 each get their mini-boss (table: n -> type); v: the harder variant
QS.addMinis = function (vaults, table, v) {
  for (let n = 1; n <= 9; n++) if (vaults[n] && table[n]) QS.addMini(vaults[n], table[n], typeof v === 'function' ? v(n) : v || 0);
  return vaults;
};
// Custom Quest: by depth, from its own rng: each tier's three in a shuffled order, so all nine appear
QS.dealMinis = function (r) {
  const out = {};
  QS.MINI_TIERS.forEach((tier, i) => {
    const t = tier.slice();
    for (let j = t.length - 1; j > 0; j--) { const k = r.int(j + 1); [t[j], t[k]] = [t[k], t[j]]; }
    t.forEach((type, j) => { out[i * 3 + j + 1] = type; });
  });
  return out;
};

})(globalThis.HH = globalThis.HH || {});

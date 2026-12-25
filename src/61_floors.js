// Vault floors (V2, see PLAN_ROADMAP.md): a vault can go down into basements or up into a tower.
// How a floor is kept: its rooms sit in the vault's own room table, each floor a block of the same grid
// 16 rows further down (floor i holds rows 16i..16i+15), so doors, saves, flags and the solver keep
// working on plain 'x,y' keys and old saves need no change. Floor 0 is the main floor, the one under
// the overworld map; the rest are listed in def.floors with their names and levels:
//   def.floors = [{ name: '1F', level: 0 }, { name: 'B1', level: -1 }, ...]   (index = floor)
// Floors join by def.links:
//   { kind: 'stairs', a: 'x,y', at: [tx, ty], b: 'x,y', bt: [tx, ty] }   both ways, a stairway tile each end
//   { kind: 'hole', a: 'x,y', at: [[tx, ty], ...], b: 'x,y' }          one way: fall from a to b, a floor below
// The runtime is in 83_floors.js; the solver (64_logic) and the main path (69_minis) follow links.
(function (HH) {
'use strict';
const F = HH.floors = {};
F.STRIDE = 16;
F.UP = '\u21a5'; F.DOWN = '\u21a7'; F.DROP = '\u25cb'; // tile characters: stairs up, stairs down, a hole
const pt = (k) => k.split(',').map(Number);
F.idx = (k) => Math.floor(pt(k)[1] / F.STRIDE);
F.main = (k) => F.idx(k) === 0;
F.local = (k) => { const [x, y] = pt(k); return [x, y - F.idx(k) * F.STRIDE]; };
F.key = (x, y, i) => x + ',' + (y + (i || 0) * F.STRIDE);
F.count = (def) => (def.floors ? def.floors.length : 1);
F.name = (def, i) => (def.floors && def.floors[i] ? def.floors[i].name : '1F');
F.level = (def, i) => (def.floors && def.floors[i] ? def.floors[i].level : 0);
F.links = (def) => def.links || [];
// rooms reached from room k by a link: [[room, link], ...]
F.out = function (def, k) {
  const out = [];
  for (const l of F.links(def)) {
    if (l.a === k) out.push([l.b, l]);
    else if (l.kind === 'stairs' && l.b === k) out.push([l.a, l]);
  }
  return out;
};
// the link tiles in room k: [{ tx, ty, ch, link, end: 'a' | 'b' }]
F.tiles = function (def, k) {
  const out = [];
  for (const l of F.links(def)) {
    if (l.kind === 'stairs') {
      const up = F.level(def, F.idx(l.b)) > F.level(def, F.idx(l.a));
      if (l.a === k) out.push({ tx: l.at[0], ty: l.at[1], ch: up ? F.UP : F.DOWN, link: l, end: 'a' });
      if (l.b === k) out.push({ tx: l.bt[0], ty: l.bt[1], ch: up ? F.DOWN : F.UP, link: l, end: 'b' });
    } else if (l.kind === 'hole' && l.a === k) for (const [tx, ty] of l.at) out.push({ tx, ty, ch: F.DROP, link: l, end: 'a' });
  }
  return out;
};
F.tileAt = (def, k, tx, ty) => F.tiles(def, k).find(t => t.tx === tx && t.ty === ty) || null;
// U.transform moves the main floor's rooms under the map: links follow
F.remap = function (def, remap) {
  for (const l of F.links(def)) { if (remap[l.a]) l.a = remap[l.a]; if (remap[l.b]) l.b = remap[l.b]; }
  // the water switch (V2b) too: its lever room and the rooms of its bands
  const w = def.water;
  if (w) {
    if (remap[w.lever]) w.lever = remap[w.lever];
    for (const d of w.doors) { const k = d[0] + "," + d[1]; if (remap[k]) { const [x, y] = remap[k].split(",").map(Number); d[0] = x; d[1] = y; } }
  }
};
// What is wrong with a vault's floors (empty when sound): links join rooms that exist on different
// floors, a hole drops one floor down, every floor is reached, and from where a hole lands the hero can
// walk back to the hole's room (doors of any kind, stairs) so a fall never strands them.
F.check = function (def) {
  const out = [], n = F.count(def);
  const floorsUsed = new Set(Object.keys(def.rooms).map(F.idx));
  for (const i of floorsUsed) if (i >= n) out.push('room on floor ' + i + ' but only ' + n + ' floors');
  for (const l of F.links(def)) {
    if (!def.rooms[l.a] || !def.rooms[l.b]) { out.push(l.kind + ' joins a missing room ' + l.a + ' / ' + l.b); continue; }
    if (F.idx(l.a) === F.idx(l.b)) out.push(l.kind + ' ' + l.a + ' / ' + l.b + ' on one floor');
    if (l.kind === 'hole' && F.level(def, F.idx(l.b)) !== F.level(def, F.idx(l.a)) - 1) out.push('hole ' + l.a + ' does not drop one floor');
  }
  // every floor reached from the entry through doors and links
  const adj = {};
  for (const k of Object.keys(def.rooms)) adj[k] = [];
  for (const [x, y, dir] of def.doors) {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir], a = x + ',' + y, b = (x + d[0]) + ',' + (y + d[1]);
    if (adj[a] && adj[b]) { adj[a].push(b); adj[b].push(a); }
  }
  const walk = (from, oneway) => {
    const seen = new Set([from]), q = [from];
    while (q.length) { const k = q.pop(); for (const nb of adj[k].concat(F.out(def, k).filter(([, l]) => oneway || l.kind === 'stairs').map(([b]) => b))) if (adj[nb] && !seen.has(nb)) { seen.add(nb); q.push(nb); } }
    return seen;
  };
  const all = walk(def.entry.join(','), true);
  for (let i = 0; i < n; i++) if (![...all].some(k => F.idx(k) === i)) out.push('floor ' + F.name(def, i) + ' never reached');
  for (const l of F.links(def)) if (l.kind === 'hole' && adj[l.b] && !walk(l.b, true).has(l.a)) out.push('no way back up from ' + l.b + ' to ' + l.a);
  return out;
};

})(globalThis.HH = globalThis.HH || {});

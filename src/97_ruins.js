// Ruins (R1): small side vaults open to the sky, six to a quest, each entered by a broken archway on the
// land (the 'a' tile, stamped by 51_overworld.js from a quest's Q.ruins table: { n: [sx, sy] }, with
// the ruin's rooms in Q.vaults[n], n from 11). A ruin is an ordinary vault table with ruin: biome, so
// rooms, doors, keys, blocks and floors all work as in a vault; it lies under no land, has no guardian,
// map or compass, is never dark, and plays "Fallen Stones". The solver counts each as a side location
// ('ruin:n', giving 'rn:n'), so the ending never needs one. Its rewards are a mix: heart pieces, warden
// ore, a card ('card:id', shells when the card game is off), and the supply cache below.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items;
if (!Gm || !IT) return;
const R = HH.ruins = {};
R.FIRST = 11;
R.is = (def) => !!(def && def.ruin);
// a quest's ruins, in order, as [n, def]
R.list = (Q) => Object.keys((Q && Q.ruins) || {}).map(Number).sort((a, b) => a - b).map(n => [n, Q.vaults[n]]);

// ---------- the supply cache: pods and arrows to the brim, every started quiver full, empty bottles of remedy ----------
IT.GOODS.cache = { name: 'SUPPLY CACHE', icon: ['i_satchel', 'brown'] };
// a card given in a cave (a watcher's, H1): a card, or 50 shells with the card game off
if (HH.cards && HH.cards.CARDS) for (const id of Object.keys(HH.cards.CARDS)) IT.GOODS['card:' + id] = { name: 'CARD', icon: ['i_card', 'c_back'] };
const give0 = IT.give;
IT.give = function (id) {
  if (typeof id === 'string' && id.startsWith('card:') && IT.GOODS[id]) {
    const cid = id.slice(5);
    if (R.cardOn() && HH.cardcollect) { HH.cardcollect.give([cid]); return 'CARD (' + HH.cards.CARDS[cid].name + ')'; }
    give0.call(this, 'shells50'); return '50 SHELLS';
  }
  if (id !== 'cache') return give0.call(this, id);
  const s = Gm.s;
  if (s.items.bombs) s.bombs = s.maxBombs;
  if (s.items.bow) s.arrows = s.maxArrows;
  const EL = HH.elements;
  if (EL && s.ammo) for (const el of EL.LIST) if (s.ammo[el] > 0) s.ammo[el] = EL.MAX;
  if (Array.isArray(s.bottles)) s.bottles = s.bottles.map(b => b === 'empty' ? 'anti' : b);
  HH.sfx && HH.sfx('fill');
  return IT.GOODS.cache.name;
};
// ---------- Custom Quest (R1c): six of the twelve drawn ruins, on empty screens of six regions ----------
// From its own rng: the designs (those with element gates only in a quest that has element gates), the
// screens (joined to the start, empty, their top closed, not over a vault, three or more screens from another
// ruin, a new region each while one is left), each drawn in its screen's region, and the rewards dealt anew:
// two heart pieces, two warden ore, a card and a supply cache. The solver checks them with the rest.
R.MIX = ['piece', 'piece', 'ore', 'ore', 'card', 'cache'];
R.CARDS = ['sleep_b', 'kobold_r', 'bone_g', 'crab_b', 'tusk_b', 'snake_b'];
R.designs = () => [HH.quests.RUINS_Q1, HH.quests.RUINS_Q2].flatMap(t => Object.values(t || {}));
// the room (or crypt) a ruin's reward lies in, as [holder, field]
R.rewardOf = (d) => {
  const k = Object.keys(d.rooms).find(k => d.rooms[k].item && d.rooms[k].item !== 'key' && !d.rooms[k].item.startsWith('tune:'));
  if (k) return [d.rooms[k], 'item'];
  const c = Object.values(d.cellars || {}).find(c => c.item);
  return c ? [c, 'item'] : null;
};
// Does a ruin's archway fit on screen at? It must stand on open ground, with every way off the screen still
// reached from it (the broken walls must not cut a path). '' if it fits, or what is wrong.
R.siteOpen = function (Q, at, n) {
  const fa = Q.featuresAt;
  Q.featuresAt = (x, y) => (x === at[0] && y === at[1] ? [{ ruin: n }] : fa(x, y));
  let s;
  try { s = HH.ow.buildScreen(Q, at[0], at[1]); } finally { Q.featuresAt = fa; }
  const door = s.info.doors.find(d => d.ruin);
  if (!door) return 'no door';
  const walk = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 11 && !HH.world.tt(s.rows[y][x]).solid;
  const seen = new Set(), q = [[door.x, door.y + 1]];
  while (q.length) { const [x, y] = q.pop(), k = x + ',' + y; if (seen.has(k) || !walk(x, y)) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  if (!seen.size) return 'archway walled in';
  for (const [d, o] of Object.entries(s.info.openings)) {
    const cells = []; for (let i = o.a; i <= o.b; i++) cells.push(d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i]);
    if (!o.gate && !cells.some(([x, y]) => seen.has(x + ',' + y))) return 'the way ' + d + ' cut off';
  }
  return '';
};
R.place = function (Q, r) {
  const OW = HH.ow, M = Q.macro, key = (x, y) => x + ',' + y;
  const el = OW.hasElGates(Q);
  const pool = r.shuffle(R.designs().filter(d => el || !Object.values(d.rooms).some(rm => rm.gateKind)));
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
    const up = OW.edge(M, x, y, 'up');
    if (!reach.has(key(x, y)) || Q.featuresAt(x, y).length || (x === Q.start.sx && y === Q.start.sy) || (up !== null && up !== '#') || (Q.under && Q.under[key(x, y)])) continue;
    cand.push([x, y]);
  }
  r.shuffle(cand);
  const used = [], regions = new Set(), out = {}, rewards = r.shuffle(R.MIX.slice());
  for (let i = 0; i < 6; i++) {
    const far = (c) => !c.bad && used.every(([ux, uy]) => Math.abs(ux - c[0]) + Math.abs(uy - c[1]) >= 3);
    const fits = (c) => { if (c.ok === undefined) c.ok = !R.siteOpen(Q, c, R.FIRST + i); if (!c.ok) c.bad = true; return c.ok; };
    const at = cand.find(c => far(c) && !regions.has(M.biome[c[1]][c[0]]) && fits(c)) || cand.find(c => far(c) && fits(c));
    if (!at || !pool[i]) return null;
    used.push(at); regions.add(M.biome[at[1]][at[0]]);
    const d = JSON.parse(JSON.stringify(pool[i])), n = R.FIRST + i, rw = R.rewardOf(d);
    d.ruin = M.biome[at[1]][at[0]];
    if (rw) rw[0][rw[1]] = rewards[i] === 'card' ? 'card:' + r.pick(R.CARDS) : rewards[i];
    Q.vaults[n] = d; out[n] = at;
  }
  Q.ruins = out;
  // the Waking tune (H1): carved in one ruin's hall (its entry room, without an item of its own), drawn last
  // so the ruins are as they were; a drawn ruin may carry it already
  const has = () => Object.keys(out).some(n => Object.values(Q.vaults[n].rooms).some(rm => rm.item === 'tune:wake'));
  for (const n of Object.keys(out)) for (const rm of Object.values(Q.vaults[n].rooms)) if (rm.item === 'tune:wake') delete rm.item;
  const halls = Object.keys(out).filter(n => { const d = Q.vaults[n], e = d.rooms[d.entry.join(',')]; return e && !e.item; });
  if (!has() && halls.length) { const d = Q.vaults[r.pick(halls)], e = d.rooms[d.entry.join(',')]; e.item = 'tune:wake'; e.how = 'clear'; }
  return out;
};
// a card found in a ruin: 'card:id' (when the card game is off, a few shells instead)
R.cardOn = () => !!(HH.cardtowns && HH.cardtowns.on());

})(globalThis.HH = globalThis.HH || {});

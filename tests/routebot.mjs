// Route bot: follows the quest solver's route screen by screen with the virtual pad, opening hidden
// entrances with the real items and entering every cave and vault. Element gates (E4) it opens with
// elemental arrows from the bow, as a player would, once the route has been to the town selling them. It fails on a crash, a screen
// it cannot walk across (soft-lock), or a door it cannot reach.
import { loadHH, test, eq, ok } from './lib.mjs';

const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function makeBot(HH) {
  const G = HH.game, L = HH.logic;
  const stats = { frames: 0, walked: 0, hops: 0, hopEdges: [], snaps: 0, caves: 0, vaults: 0, gates: {} };
  const keepAlive = () => { G.player.inv = Math.max(G.player.inv, 40); G.s.hp = G.s.maxHp; };
  const frame = (pad) => { if (HH.stateName === 'travel') { HH.runFrames(6, {}); HH.runFrames(1, { B: true }); HH.runFrames(1, {}); } /* walked into a ferryman or driver (T1): no, thank you */ HH.runFrames(1, pad || {}); keepAlive(); stats.frames++; };
  const settle = (n) => { for (let i = 0; i < n; i++) frame(); };
  const busy = () => G.scroll || G.transition || (G.msg && G.msg.lock) || HH.stateName === 'tune'; // a tune on the horn (H1)
  const waitIdle = (max) => { for (let i = 0; i < (max || 300) && busy(); i++) frame(); };

  const free = (room, tx, ty) => tx >= 0 && ty >= 0 && tx < 16 && ty < 11 && !room.solidAt(tx, ty, G.player) && !HH.world.tt(room.get(tx, ty)).trig;
  // BFS over 16px cells from the hero's cell to any goal cell.
  function path(goal) {
    const room = G.room, p = G.player;
    const sx = Math.round(p.x / 16), sy = Math.round(p.y / 16);
    const key = (x, y) => y * 16 + x;
    const prev = new Map([[key(sx, sy), null]]);
    const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      if (goal(x, y)) { const out = []; let k = key(x, y); while (k !== null) { out.unshift([k % 16, (k / 16) | 0]); k = prev.get(k); } return out; }
      for (const [dx, dy] of Object.values(DV)) {
        const nx = x + dx, ny = y + dy;
        if (prev.has(key(nx, ny)) || !free(room, nx, ny)) continue;
        prev.set(key(nx, ny), key(x, y)); q.push([nx, ny]);
      }
    }
    return null;
  }
  // Walk to an exact cell with the pad.
  function stepTo(tx, ty) {
    const p = G.player;
    for (let i = 0; i < 80; i++) {
      const dx = tx * 16 - p.x, dy = ty * 16 - p.y;
      if (Math.abs(dx) < 1.6 && Math.abs(dy) < 1.6) {
        if (dx || dy) { p.x = tx * 16; p.y = ty * 16; stats.snaps++; }
        return true;
      }
      const pad = Math.abs(dx) >= 1.6 ? (dx > 0 ? { right: true } : { left: true }) : (dy > 0 ? { down: true } : { up: true });
      frame(pad);
      if (G.area !== 'ow' || G.scroll) return false;
    }
    return false;
  }
  function walkPath(pts) {
    for (const [x, y] of pts.slice(1)) { if (!stepTo(x, y)) return false; stats.walked++; }
    return true;
  }
  // Align to the grid from wherever the hero stands (after a scroll or a cave exit).
  function align() {
    const p = G.player;
    const tx = Math.round(p.x / 16), ty = Math.round(p.y / 16);
    if (!free(G.room, tx, ty)) { G.placePlayerSafe(); }
    return stepTo(Math.round(p.x / 16), Math.round(p.y / 16));
  }

  const gates = () => ((G.room.screen && G.room.screen.info.gates) || []);
  // Open one blocking gate tile (thicket, cracked rock, boulder) with the tool a player would use.
  function openGate() {
    const room = G.room;
    for (const g of gates()) {
      if (g.code === 'r' || g.code === 'l') continue;
      for (const [x, y] of g.tiles) {
        if (free(room, x, y)) continue;
        for (const [face, [dx, dy]] of Object.entries(DV)) {
          const cx = x - dx, cy = y - dy;
          if (!free(room, cx, cy)) continue;
          align();
          const pts = path((px, py) => px === cx && py === cy);
          if (!pts || !walkPath(pts)) continue;
          frame({ [face]: true }); settle(2);
          if (g.code === 'c') useItem('candle');
          else if (g.code === 'b') useItem('bombs');
          else if (g.code === 'o') { for (let i = 0; i < 30; i++) frame({ [face]: true }); settle(20); }
          stats.gates[g.code] = (stats.gates[g.code] || 0) + 1;
          return free(G.room, x, y);
        }
      }
    }
    return openElGate();
  }
  // An element gate: stand beside what takes the element (a thorn, the channel, the rod, an unlit
  // brazier), face it and shoot the matching arrow.
  const EL_OF = { thorn: 'fire', channel: 'frost', shock: 'shock', fire: 'fire' };
  function openElGate() {
    const GT = HH.gates, m = GT && GT.of(G.room);
    if (!m) return false;
    for (const g of m.list) {
      if (g.st !== 'shut') continue;
      const ice = G.room.ice;
      if (g.k === 'channel' && g.spec.at.every(([x, y]) => ice && ice.has(y * 16 + x))) continue;
      const targets = g.k === 'shock' ? [g.spec.rod] : g.k === 'fire' ? g.spec.bowls.filter((b, i) => !g.lit[i]) : g.spec.at;
      for (const [x, y] of targets) {
        for (const [face, [dx, dy]] of Object.entries(DV)) {
          const cx = x - dx, cy = y - dy;
          if (!free(G.room, cx, cy)) continue;
          align();
          const pts = path((px, py) => px === cx && py === cy);
          if (!pts || !walkPath(pts)) continue;
          frame({ [face]: true }); settle(2);
          const el = EL_OF[g.k], s = G.s;
          s.ammo = s.ammo || {}; s.ammo[el] = 10; s.arrowEl = el;
          useItem('bow'); settle(g.k === 'channel' ? 2 : 50);
          stats.gates['el:' + g.k] = (stats.gates['el:' + g.k] || 0) + 1;
          return true;
        }
      }
    }
    return false;
  }
  // Sail across a raft crossing on this screen's edge.
  function sail(dir) {
    const g = gates().find(x => x.code === 'r' && x.d === dir);
    if (!g || !G.s.items.raft) return false;
    align();
    const pts = path((x, y) => G.room.get(x, y) === 'd');
    if (!pts || !walkPath(pts)) return false;
    const sx = G.sx, sy = G.sy;
    for (let i = 0; i < 400 && (G.player.state === 'raft' || G.scroll || (G.sx === sx && G.sy === sy)); i++) frame({ [dir]: true });
    waitIdle(100); settle(4);
    if (G.sx !== sx || G.sy !== sy) { stats.gates.r = (stats.gates.r || 0) + 1; return true; }
    return false;
  }

  // Cross from the current screen in a direction, walking through a matching opening if one exists.
  function cross(dir) {
    const [dx, dy] = DV[dir];
    const bx = G.sx + dx, by = G.sy + dy;
    const B = G.makeRoom(bx, by);
    const edgeA = (x, y) => dir === 'up' ? y === 0 : dir === 'down' ? y === 10 : dir === 'left' ? x === 0 : x === 15;
    const match = (x, y) => edgeA(x, y) && free(B, dir === 'left' ? 15 : dir === 'right' ? 0 : x, dir === 'up' ? 10 : dir === 'down' ? 0 : y);
    align();
    if (sail(dir)) return true;
    let pts = path(match);
    for (let k = 0; k < 3 && !pts && openGate(); k++) { align(); pts = path(match); }
    if (pts && walkPath(pts)) {
      for (let i = 0; i < 40 && !G.scroll && (G.sx !== bx || G.sy !== by); i++) frame({ [dir]: true });
      waitIdle(200);
      if (G.sx === bx && G.sy === by && G.area === 'ow') { settle(2); return true; }
    }
    // No walkable opening (a raft crossing or a ladder gap): hop across, as the item would.
    stats.hops++; stats.hopEdges.push(G.sx + ',' + G.sy + ' ' + dir + (HH.botDebug ? ' @' + [G.player.x, G.player.y, G.player.state, G.room.get(Math.round(G.player.x / 16), Math.round(G.player.y / 16))] : ''));
    G.teleport(bx, by);
    return true;
  }

  // Screen route with the current inventory (walking edges only; warps are caves).
  function screenRoute(graph, inv, from, to) {
    const prev = new Map([[from, null]]);
    const q = [from];
    while (q.length) {
      const n = q.shift();
      if (n === to) break;
      for (const e of graph.edges) {
        if (e.from !== n || e.warp || prev.has(e.to) || !L.ok(inv, e.needs)) continue;
        prev.set(e.to, n); q.push(e.to);
      }
    }
    if (!prev.has(to)) return null;
    const out = []; let n = to;
    while (n) { out.unshift(n); n = prev.get(n); }
    return out;
  }
  const xy = (n) => n.slice(3).split(',').map(Number);
  function travel(graph, inv, to) {
    const route = screenRoute(graph, inv, 'ow:' + G.sx + ',' + G.sy, to);
    if (!route) return 'no screen route to ' + to;
    for (let i = 1; i < route.length; i++) {
      const [ax, ay] = xy(route[i - 1]), [bx, by] = xy(route[i]);
      const dir = bx > ax ? 'right' : bx < ax ? 'left' : by > ay ? 'down' : 'up';
      if (!cross(dir)) return 'could not cross ' + route[i - 1] + ' ' + dir;
    }
    return null;
  }

  // Use a B item while facing up from the cell below a door.
  function useItem(id) {
    G.s.bSel = id; if (id === 'bombs') G.s.bombs = Math.max(G.s.bombs, 1);
    frame(); frame({ B: true }); settle(80);
  }
  function openDoor(d) {
    const room = G.room;
    if (d.kind === 'dungeon' && d.hidden === 'horn') { useItem('horn'); waitIdle(); settle(20); return; }
    if (d.hidden === 'wake') { const t0 = G.s.tuneSel; G.s.tuneSel = 'wake'; useItem('horn'); waitIdle(); settle(20); G.s.tuneSel = t0; stats.woke = (stats.woke || 0) + 1; return; } // watchers (H1)
    if (!d.hidden) return;
    if (d.hidden === 'bomb' && room.get(d.x, d.y) !== 'D') useItem('bombs');
    else if (d.hidden === 'burn' && room.get(d.x, d.y) === 'b') useItem('candle');
    else if (d.hidden === 'push') { for (let i = 0; i < 40; i++) frame({ up: true }); settle(24); }
  }
  // Walk to the cell below the door and step in.
  function enter(d, area) {
    align();
    const below = (x, y) => y === d.y + 1 && x >= d.x && x < d.x + (d.w || 1);
    let pts = path(below);
    for (let k = 0; k < 3 && !pts && openGate(); k++) { align(); pts = path(below); }
    if (!pts) return 'door ' + JSON.stringify(d) + ' unreachable on ' + G.sx + ',' + G.sy;
    if (!walkPath(pts)) return 'walk to door failed';
    frame({ up: true }); // face up
    openDoor(d);
    for (let i = 0; i < 120 && G.area === 'ow'; i++) frame({ up: true });
    waitIdle(200); settle(4);
    if (G.area !== area) return 'did not enter ' + area + ' at ' + G.sx + ',' + G.sy + ' (area ' + G.area + ')';
    return null;
  }
  function leaveCave() {
    for (let i = 0; i < 200 && G.area === 'cave'; i++) { if (G.msg && !G.msg.lock) G.msg = null; frame({ down: true }); }
    waitIdle(200); settle(4);
    if (G.area !== 'ow') { G.exitCave(); waitIdle(200); return 'had to force the cave exit'; }
    return null;
  }

  // Run the whole route. Returns {errors, stats, order}.
  function run(Q) {
    const sol = L.solve(Q, { noSide: true, start: Q.startItems }); // the main route: side gear is carried but never relied on
    const graph = sol.graph;
    const inv = L.inv(Q.startItems);
    const errors = [];
    const s = G.s;
    for (const step of sol.order) {
      const loc = graph.locs.find(l => l.id === step.id);
      let had = false;
      const err = travel(graph, inv, loc.at);
      if (err) { errors.push(step.id + ': ' + err); G.teleport(...xy(loc.at)); }
      if (loc.kind === 'drop') stats.drops = (stats.drops || 0) + 1; // drop-ins: walked in under.mjs
      else if (loc.kind === 'warden') { // a warden: it must be waiting on its lair (the fight itself: wardens.mjs)
        const id = loc.id.slice(7), w = G.ents.find(e => e.isEnemy && !e.dead && e.def.warden);
        if (!w) errors.push(step.id + ': no warden on screen ' + loc.at); else { w.dead = true; G.s.flags['wd:' + id] = 1; stats.wardens = (stats.wardens || 0) + 1; }
      }
      else if (loc.kind === 'stall') { // a town stall's bottle: the town must have a shop (buying it: statuses.mjs)
        const town = HH.logic.bottles(Q).shop;
        if (!HH.quests.townBuildings().some(b => b.kind === 'shop' && b.town === town)) errors.push(step.id + ': no shop in ' + town); else stats.stalls = (stats.stalls || 0) + 1;
      }
      else if (loc.kind === 'elshop') { // a town's elemental arrows (E4): the town must have a shop (buying: elements.mjs)
        const town = loc.id.slice(7);
        if (!HH.quests.townBuildings().some(b => b.kind === 'shop' && b.town === town)) errors.push(step.id + ': no shop in ' + town); else stats.elshops = (stats.elshops || 0) + 1;
      }
      else if (loc.kind === 'piece') { // a heart piece out on the land: it must be lying on this screen (walkability: pieces.mjs)
        const id = loc.id.slice(6), pk = G.ents.find(e => e.pieceId === id);
        if (G.s.got['hp:' + id]) { stats.pieces = (stats.pieces || 0) + 1; had = true; } // already picked up while walking past
        else if (!pk) errors.push(step.id + ': no piece on screen ' + loc.at); else { G.s.got['hp:' + id] = 1; pk.dead = true; stats.pieces = (stats.pieces || 0) + 1; }
      }
      else if (loc.kind === 'hollow') { // a wisp hollow (F1): its wisps must be on this screen (catching them: wisps.mjs)
        const id = loc.id.slice(7);
        if (!G.ents.some(e => e.kind === 'wisp' && e.hollow === id && !e.dead)) errors.push(step.id + ': no wisps on screen ' + loc.at); else stats.hollows = (stats.hollows || 0) + 1;
      }
      else if (loc.kind === 'basin') { // a rain basin (E5b): it must be on this screen (filling, the chest and the vine: basins.mjs)
        const id = loc.id.slice(6), bs = G.ents.find(e => e.itemKind === 'basin' && e.b.id === id);
        if (G.s.got['bs:' + id]) had = true;
        else if (!bs) errors.push(step.id + ': no basin on screen ' + loc.at); else { G.s.got['bs:' + id] = 1; stats.basins = (stats.basins || 0) + 1; }
      }
      else if (loc.kind === 'ruin' && loc.id !== 'ruin:' + loc.n) stats.ruins = stats.ruins || 0; // the rest of a ruin: taken on the first visit
      else if (!loc.id.endsWith(':bombs') || G.area === 'ow') {
        const vk = loc.kind === 'vault' || loc.kind === 'ruin'; // a ruin's archway opens it as a vault door does (R1)
        const ref = vk ? loc.n : loc.kind === 'errand' ? Q.errands[loc.id.split(':')[1]].steps[+loc.id.split(':')[2]].cave : loc.kind === 'game' ? loc.cave : loc.id.slice(5);
        const d = G.doors().find(x => (vk ? x.kind === 'dungeon' : x.kind === 'cave') && String(x.ref) === String(ref));
        if (!d) errors.push(step.id + ': no door on screen ' + loc.at);
        else if (d.approach) stats.side = (stats.side || 0) + 1; // side-gear approaches: walked in gear.mjs
        else {
          const e = enter(d, vk ? 'dungeon' : 'cave');
          if (e) errors.push(step.id + ': ' + e);
          else if (loc.kind === 'ruin') stats.ruins = (stats.ruins || 0) + 1; else if (loc.kind === 'vault') stats.vaults++; else stats.caves++;
        }
      }
      for (const g of step.gives) { if (!L.isSide(g)) L.add(inv, g); if (g !== 'ending' && !g.startsWith('er:') && !g.startsWith('el:') && !had) HH.items.give(g); }
      if (G.area === 'cave') { const e = leaveCave(); if (e) errors.push(step.id + ': ' + e); }
      if (G.area === 'dungeon' || G.area === 'cellar') { HH.dungeon.leave(); waitIdle(200); settle(4); }
      if (G.area !== 'ow') { errors.push(step.id + ': stuck in ' + G.area); G.teleport(...xy(loc.at)); }
      G.msg = null;
      s.shells = Math.max(s.shells, 50);
    }
    return { errors, stats, order: sol.order.map(o => o.id), done: sol.done };
  }
  return { run, stats, cross, enter, travel };
}

export async function run() {
  test('route bot: walks the First Quest route and enters every cave and vault', () => {
    const HH = loadHH();
    HH.quickStart({ sword: 0 });
    const G = HH.game;
    G.teleport(G.Q.start.sx, G.Q.start.sy, G.Q.start.x, G.Q.start.y);
    const bot = makeBot(HH);
    let res;
    try { res = bot.run(G.Q); } catch (e) { throw new Error('crash: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' | ')); }
    ok(res.done, 'solver route reaches the ending');
    eq(res.errors.length, 0, res.errors.slice(0, 6).join(' ; '));
    eq(res.stats.vaults, 10 + res.order.filter(o => /^vault:\d+:bombs$/.test(o)).length, 'vault entries (9 and the Sunken Forge)');
    ok(res.stats.caves >= 38, 'caves entered ' + res.stats.caves);
    ok(res.stats.hops === 0, 'screen hops (gates the bot cannot walk) ' + res.stats.hops + ': ' + res.stats.hopEdges.join(', '));
    HH.routeStats = res.stats;
    console.log(`  route bot: ${res.order.length} stops, ${res.stats.caves} caves, ${res.stats.vaults} vault entries, ${res.stats.ruins || 0} ruins, ${res.stats.walked} cells walked, ${res.stats.hops} hops, gates opened ${JSON.stringify(res.stats.gates)}, ${res.stats.frames} frames`);
  });
}

// E4a: the element gates. Thorn walls (fire burns, poison wilts), the cold channel (frost bridges it,
// nobody swims it), the dead gate (a shock to its rod) and the brazier gate (light every brazier).
// Only elemental attacks open them (not the lamp); what opens stays open in the save; vault rooms too.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game; G.msg = null; G.hurtPlayer = () => {};
  G.teleport(10, 7, 40, 136); HH.runFrames(3);
  const r = G.room;
  r.source = null;
  for (let ty = 1; ty < 10; ty++) for (let tx = 1; tx < 15; tx++) r.set(tx, ty, '.');
  for (let ty = 1; ty <= 9; ty++) { r.set(7, ty, 'W'); r.set(8, ty, 'W'); }
  for (let tx = 10; tx <= 13; tx++) r.set(tx, 4, 'C');
  G.ents = G.ents.filter(e => !e.isEnemy);
  G.s.flags['gtold:thorn'] = G.s.flags['gtold:channel'] = G.s.flags['gtold:shock'] = G.s.flags['gtold:fire'] = 1;
  const specs = [
    { k: 'thorn', at: [[2, 2], [3, 2], [4, 2]] },
    { k: 'channel', dir: 'v', at: [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(y => [[7, y], [8, y]]) },
    { k: 'shock', rod: [14, 4], at: [[12, 2], [13, 2]] },
    { k: 'fire', bowls: [[11, 8], [13, 8]], at: [[12, 8]] },
  ];
  const GT = HH.gates, m = GT.place(specs);
  return { HH, G, GT, m, r, specs };
}
const solid = (HH, r, x, y) => HH.world.tt(r.get(x, y)).solid;
const step = (HH, n) => HH.runFrames(n);

export function run() {
  test('gates: shut gates block the way; drawing still sees the ground under them', () => {
    const { HH, r, GT } = game();
    for (const [x, y] of [[3, 2], [12, 2], [13, 2], [14, 4], [12, 8], [11, 8], [7, 5]]) ok(solid(HH, r, x, y), 'solid ' + x + ',' + y);
    eq(r.t[2 * 16 + 3], '.', 'the room keeps its own tile under the thorns');
    eq(HH.world.tt(r.get(7, 5)).water, 1, 'arrows fly over the channel');
    ok(GT.at(r, 3, 2) && !GT.at(r, 6, 2), 'gate tiles found');
  });

  test('gates: fire burns a thorn wall away, poison wilts one; each stays open in the save', () => {
    for (const el of ['fire', 'poison']) {
      const { HH, G, GT, m, r } = game();
      ok(!GT.hit('frost', 3, 2) && !GT.hit('shock', 3, 2), 'frost and shock do nothing to thorns');
      ok(GT.hit(el, 3, 2), el + ' takes');
      eq(m.list[0].st, el === 'fire' ? 'burn' : 'wilt', 'opening');
      ok(solid(HH, r, 2, 2), 'still solid while it goes');
      step(HH, 100);
      eq(m.list[0].st, 'open', 'gone');
      for (const x of [2, 3, 4]) ok(!solid(HH, r, x, 2), 'the whole wall: ' + x);
      ok(G.s.flags['g:10,7:0'], 'saved');
      // a fresh room on the screen remembers it
      const r2 = G.makeRoom(10, 7); r2.gateSpecs = r.gateSpecs;
      eq(HH.gates.of(r2).list[0].st, 'open', 'remembered');
    }
  });

  test('gates: frost freezes the whole channel; the ice holds while the hero is by it, then melts', () => {
    const { HH, G, GT, r } = game();
    ok(!GT.hit('fire', 7, 5), 'fire does nothing to running water');
    ok(GT.hit('frost', 7, 3), 'frost takes');
    for (let y = 1; y <= 9; y++) ok(!solid(HH, r, 7, y) && !solid(HH, r, 8, y), 'ice ' + y);
    G.player.x = 7 * 16; G.player.y = 5 * 16 - 4;
    step(HH, HH.worldel.ICE_T + 60);
    ok(!solid(HH, r, 7, 5), 'held while on it');
    G.player.x = 2 * 16; G.player.y = 8 * 16;
    step(HH, HH.worldel.ICE_T + 10);
    ok(solid(HH, r, 7, 5), 'melted once the hero walked away');
    GT.hit('frost', 8, 8); ok(GT.hit('fire', 8, 8), 'fire melts it early'); step(HH, 3);
    ok(solid(HH, r, 8, 8), 'melted by fire');
  });

  test('gates: nobody swims the channel, fins or not', () => {
    const { HH, G } = game();
    G.s.items.fins = 1;
    const p = G.player; p.safe = { x: 5 * 16, y: 5 * 16 }; p.x = 7 * 16; p.y = 5 * 16 - 4; p.swimming = true;
    step(HH, 2);
    ok(!p.swimming && p.x === 5 * 16, 'thrown back to the bank (' + p.x + ')');
    ok(/TOO FAST/.test(G.msg ? G.msg.lines.join(' ') : ''), 'told why');
  });

  test('gates: a shock to the rod raises the bars; other elements do not', () => {
    const { HH, G, GT, m, r } = game();
    for (const el of ['fire', 'frost', 'poison']) GT.hit(el, 14, 4);
    eq(m.list[2].st, 'shut', 'only shock');
    ok(!GT.hit('shock', 12, 2), 'the bars themselves take no shock');
    ok(GT.hit('shock', 14, 4), 'the rod takes it');
    step(HH, HH.gates.OPEN_T.rise + 2);
    ok(!solid(HH, r, 12, 2) && !solid(HH, r, 13, 2), 'open');
    ok(solid(HH, r, 14, 4), 'the rod still stands');
    ok(G.s.flags['g:10,7:2'], 'saved');
  });

  test('gates: the brazier gate opens once every brazier is lit, and the lit ones are remembered', () => {
    const { HH, G, GT, m, r } = game();
    ok(GT.hit('fire', 11, 8), 'one lit');
    step(HH, 60);
    ok(solid(HH, r, 12, 8), 'still shut with one');
    ok(G.s.flags['g:10,7:3:b0'], 'the lit one is saved');
    const r2 = G.makeRoom(10, 7); r2.gateSpecs = r.gateSpecs;
    ok(HH.gates.of(r2).list[3].lit[0] && !HH.gates.of(r2).list[3].lit[1], 'remembered lit');
    GT.hit('frost', 13, 8); ok(!m.list[3].lit[1], 'frost lights nothing');
    GT.hit('fire', 13, 8);
    step(HH, HH.gates.OPEN_T.rise + 2);
    ok(!solid(HH, r, 12, 8), 'open');
  });

  test('gates: elemental arrows, pods, the boomerang and oils reach them; the lamp does not', () => {
    // a fire arrow into the thorn wall
    let g = game(); const { HH } = g;
    const shoot = (G, el, x, y, vx, vy) => G.spawn(new g.HH.Projectile(x, y, vx, vy, { owner: 'player', kind: 'arrow', el, hits: true, dmg: 2 }));
    shoot(g.G, 'fire', 3 * 16, 5 * 16, 0, -3); step(g.HH, 40);
    ok(g.m.list[0].st !== 'shut', 'a fire arrow burns thorns: ' + g.m.list[0].st);
    // a shock arrow into the rod, across the pit
    g = game(); shoot(g.G, 'shock', 9 * 16, 4 * 16, 3, 0); step(g.HH, 40);
    ok(g.m.list[2].st !== 'shut', 'a shock arrow over the pit powers the rod');
    // a frost arrow over the channel
    g = game(); shoot(g.G, 'frost', 4 * 16, 5 * 16, 3, 0); step(g.HH, 24);
    ok(g.r.ice && g.r.ice.size >= 18, 'a frost arrow freezes the channel');
    // pods: fire and poison blasts beside a thorn wall, the poison pod by its cloud
    for (const el of ['fire', 'poison']) { g = game(); g.HH.pods.after(el, 3 * 16 + 8, 3 * 16 + 8, false); ok(g.m.list[0].st !== 'shut', el + ' pod'); }
    // the boomerang carrying fire into a brazier
    g = game(); ok(g.HH.worldel.touch('fire', 11, 8) && g.m.list[3].lit[0], 'whatever reaches a tile through the world (boomerang, oil)');
    // the lamp's flame
    g = game(); g.G.burnAt(3, 2); g.G.burnAt(11, 8); step(g.HH, 5);
    ok(g.m.list[0].st === 'shut' && !g.m.list[3].lit[0], 'the lamp is too small');
  });

  test('gates: the first meeting with each kind says what opens it, once', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.msg = null;
    G.teleport(10, 7, 40, 136); HH.runFrames(2);
    const r = G.makeRoom(10, 7); r.gateSpecs = [{ k: 'thorn', at: [[3, 3]] }];
    G.enterRoom(r);
    ok(/THORNS/.test(G.msg ? G.msg.lines.join(' ') : ''), 'told');
    G.msg = null; const r2 = G.makeRoom(10, 7); r2.gateSpecs = [{ k: 'thorn', at: [[3, 3]] }]; G.enterRoom(r2);
    ok(!G.msg, 'once');
  });

  test('gates: vault rooms take gates from their data, kept by vault and room', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game, GT = HH.gates;
    const room = new HH.world.Room(Array(11).fill('#'.repeat(16)), 'x', { kind: 'dungeon', n: 3, rx: 4, ry: 5, rdef: { elGates: [{ k: 'thorn', at: [[5, 5]] }] } });
    eq(GT.where(room), 'v3:4,5', 'key');
    ok(GT.of(room) && GT.at(room, 5, 5), 'found');
    eq(room.get(5, 5), GT.CH.thorn, 'blocks');
  });
  // ---------- E4b: Quest 2 ----------
  const q2 = () => { const HH = loadHH(); HH.quickStart({ quest: 2 }); const G = HH.game; G.msg = null; return { HH, G, Q: G.Q, L: HH.logic, GT: HH.gates }; };
  // tiles the hero can walk to from a cell, with the gates as they stand
  const flood = (HH, room, x0, y0) => { const seen = new Set([y0 * 16 + x0]), q = [[x0, y0]]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * 16 + nx; if (nx < 0 || ny < 0 || nx > 15 || ny > 10 || seen.has(k) || HH.world.tt(room.get(nx, ny)).solid) continue; seen.add(k); q.push([nx, ny]); } } return seen; };

  test('gates (Quest 2): twelve, three of each kind: six on the land, three at caves, three in vaults; none in Quest 1', () => {
    const { HH, Q, GT } = q2();
    const kinds = {};
    const count = (k) => { kinds[k] = (kinds[k] || 0) + 1; };
    Object.values(Q.elEdges).forEach(count);
    for (const c of Object.values(Q.caves)) if (c.elGate) count(c.elGate);
    for (const V of Object.values(Q.vaults)) if (!V.ruin) for (const r of Object.values(V.rooms)) for (const g of r.elGates || []) count(g.k); // ruins' gates (R1c) besides
    eq(JSON.stringify(kinds), JSON.stringify({ thorn: 3, channel: 3, shock: 3, fire: 3 }), 'kinds');
    eq(Object.keys(Q.elEdges).length, 6, 'on the land');
    const Q1 = HH.quests.q1();
    ok(!HH.ow.hasElGates(Q1), 'Quest 1 has none');
    ok(!HH.logic.build(Q1).locs.some(l => l.kind === 'elshop'), 'and its solver is unchanged');
  });

  test('gates (Quest 2): the solver needs each element where it stands; arrows come from towns once the bow is found', () => {
    const { Q, L } = q2();
    ok(L.check(Q).ok, 'the ending and every location');
    const g = L.build(Q), shops = g.locs.filter(l => l.kind === 'elshop');
    eq(shops.map(l => l.id + ':' + l.gives.join('+')).sort().join(' '), 'elshop:cragwell:el:fire+el:shock elshop:palmrest:el:poison elshop:saltmere:el:frost', 'towns');
    ok(shops.every(l => l.needs.join() === 'bow'), 'once the bow is found');
    // the frost town shut: the channel to the Skyward Vault holds, and the ending is out of reach
    const without = (el) => { const g2 = L.build(Q); for (const l of g2.locs) if (l.kind === 'elshop') l.gives = l.gives.filter(x => x !== 'el:' + el); return L.solve(Q, { graph: g2, noSide: true }); };
    const nf = without('frost');
    ok(!nf.done && !nf.taken.has('vault:8'), 'no frost, no Skyward Vault');
    const nfi = without('fire');
    ok(nfi.done, 'the Mire Vault thorns also wilt to poison');
    ok(!nfi.taken.has('cave:heartA') && !nfi.taken.has('vault:5:gate'), 'braziers need fire');
    const ns = without('shock');
    ok(!ns.taken.has('cave:warpC') && !ns.taken.has('vault:8:gate'), 'dead gates need shock');
    ok(L.solve(Q, { noSide: true }).taken.has('cave:warpC'), 'with everything they open');
  });

  test('gates (Quest 2): no way round a shut gate on the land; its rod or braziers can be hit from both sides; open, the way is clear', () => {
    const { HH, G, Q, GT } = q2();
    for (const [key, k] of Object.entries(Q.elEdges)) {
      const [sx, sy, d] = key.split(','), bx = +sx + (d === 'right'), by = +sy + (d === 'down');
      const room = G.makeRoom(bx, by), m = GT.of(room), sp = room.screen.info.openings[d === 'right' ? 'left' : 'up'];
      const g = m.list.find(x => x.k === k);
      ok(g, key + ' stands on ' + bx + ',' + by);
      const out = d === 'right' ? [0, sp.a] : [sp.a, 0];
      const shut = flood(HH, room, ...out);
      ok(shut.size < 12, key + ' shut: only the doorway is reachable from outside (' + shut.size + ')');
      // what takes the element has open ground beside it, outside and inside
      const targets = k === 'shock' ? [g.spec.rod] : k === 'fire' ? g.spec.bowls : g.spec.at;
      const side = (set) => targets[k === 'channel' ? 'some' : 'every'](([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => set.has((y + dy) * 16 + x + dx)));
      ok(side(shut), key + ': hit from outside');
      const inner = flood(HH, room, 7, 5).size > 40 ? flood(HH, room, 7, 5) : flood(HH, room, ...g.spec.at[0].map((v, i) => v + (i === (d === 'right' ? 0 : 1) ? 2 : 0)));
      ok(side(inner), key + ': hit from inside');
      if (k === 'channel') room.ice = new Map(g.spec.at.map(([x, y]) => [y * 16 + x, 360])); // frozen
      else { G.s.flags['g:' + bx + ',' + by + ':' + g.n] = 1; room.gm = undefined; }
      ok(flood(HH, room, ...out).size > 40, key + ' open: the way is clear');
    }
  });

  test('gates (Quest 2): a gate before each gated cave door, the only way in', () => {
    const { HH, G, Q, GT } = q2();
    for (const [id, k] of Object.entries(HH.quests.EL_CAVES_Q2)) {
      const c = Q.caves[id], room = G.makeRoom(c.at[0], c.at[1]), door = room.screen.info.doors.find(dr => dr.kind === 'cave' && dr.ref === id);
      const g = GT.of(room).list.find(x => x.k === k);
      ok(g && door, id);
      ok(HH.world.tt(room.get(door.x - 1, 1)).solid && HH.world.tt(room.get(door.x + 1, 1)).solid, id + ': walls beside the door');
      ok(HH.world.tt(room.get(door.x, 2)).solid, id + ': the gate shuts the tile below the door');
      G.s.flags['g:' + c.at.join(',') + ':' + g.n] = 1; room.gm = undefined;
      if (k !== 'channel') ok(!HH.world.tt(room.get(door.x, 2)).solid, id + ': open');
    }
  });

  test('gates (Quest 2): vault gates stand in the doorway to a dead-end prize room, their rod or braziers in the wall', () => {
    const { HH, G, Q, GT, L } = q2();
    for (let [n, behind, at, door, k] of HH.quests.EL_VAULTS_Q2) {
      // rooms by their letter on the vault's map (67_vaults_q2.js), as they lie under the map
      const def = Q.vaults[n], rk = (ch) => def.under.remap[HH.quests.VAULTS_Q2[n].letters[ch]];
      behind = rk(behind); at = rk(at);
      const [x, y] = at.split(',').map(Number);
      eq(def.rooms[behind].gate, HH.ow.EL_NEEDS[k], 'v' + n + ' ' + behind + ' needs ' + k);
      const room = HH.dungeon.makeRoom(n, x, y), m = GT.of(room);
      ok(m && m.list[0].k === k, 'v' + n + ' gate in ' + at);
      for (const [tx, ty] of HH.gates.DOORWAY[door].at) ok(HH.world.tt(room.get(tx, ty)).solid, 'v' + n + ' doorway shut');
      eq(GT.where(room), 'v' + n + ':' + at, 'kept by vault and room');
      ok(!L.vault(def, { bombs: true }).reach.has(behind) && L.vault(def, { bombs: true, tok: new Set([def.rooms[behind].gate]) }).reach.has(behind), 'v' + n + ': the solver agrees');
    }
  });

  test('elements: arrows on the bow fire only with the bow in the B slot (another item is used as itself)', () => {
    const HH = loadHH(); HH.quickStart(); const G = HH.game; G.msg = null; G.hurtPlayer = () => {};
    Object.assign(G.s.items, { bow: 1, candle: 1 }); G.s.ammo = { fire: 10 }; G.s.arrowEl = 'fire'; G.s.bSel = 'candle';
    G.ents = G.ents.filter(e => !e.isEnemy); G.player.dir = 'down';
    HH.runFrames(1); HH.runFrames(1, { B: true }); HH.runFrames(3);
    ok(!G.ents.some(e => e.itemKind === 'arrow'), 'no arrow');
    eq(G.s.ammo.fire, 10, 'quiver untouched');
    ok(G.ents.some(e => e instanceof HH.items.Flame), 'the lamp burns');
  });
  // ---------- E4c: Custom Quest ----------
  test('gates (Custom Quest): twelve by seed, three of each kind, every one sound where it stands; the same code, the same gates', () => {
    const HH = loadHH(); HH.quickStart(); const C = HH.custom, D = HH.dungeon;
    for (const seed of ['GATEA1', 'GATEB2', 'GATEC3', 'GATED4']) {
      const code = C.encode(C.defaults(), seed), Q = C.generate(code).Q, kinds = {};
      const count = (k) => { kinds[k] = (kinds[k] || 0) + 1; };
      Object.values(Q.elEdges).forEach(count);
      for (const c of Object.values(Q.caves)) if (c.elGate) count(c.elGate);
      for (const V of Object.values(Q.vaults)) if (!V.ruin) for (const r of Object.values(V.rooms)) for (const g of r.elGates || []) count(g.k); // ruins' gates (R1c) besides
      eq(JSON.stringify(Object.keys(kinds).sort().map(k => k + kinds[k])), JSON.stringify(['channel3', 'fire3', 'shock3', 'thorn3']), seed + ' kinds');
      for (const key of Object.keys(Q.elEdges)) ok(HH.ow.elGateSound(Q, key), seed + ' edge ' + key);
      for (const [id, c] of Object.entries(Q.caves)) if (c.elGate) { ok(HH.ow.elGateSound(Q, id), seed + ' cave ' + id); ok(!c.hidden && c.at.join() !== '14,15', seed + ' an open door, not the start'); }
      for (const [n, V] of Object.entries(Q.vaults)) for (const [k, rm] of Object.entries(V.rooms)) if (rm.gate && rm.gateKind) {
        ok(rm.item, seed + ' v' + n + ' ' + k + ' holds a prize');
        const T = D.doorTable(V), ds = D.DIRS.filter(d => T[k + ',' + d]);
        eq(ds.length, 1, seed + ' v' + n + ' ' + k + ' a dead end');
        const [dx, dy] = D.DOOR[ds[0]].d, [x, y] = k.split(',').map(Number), nb = V.rooms[(x + dx) + ',' + (y + dy)];
        ok(nb.elGates && nb.elGates[0].k === rm.gateKind, seed + ' v' + n + ' the gate stands next door');
      }
      ok(C.verify(Q).ok, seed + ' solver');
      const again = C.generate(code).Q;
      eq(JSON.stringify(again.elEdges), JSON.stringify(Q.elEdges), seed + ' same gates');
    }
  });

  test('gates (Custom Quest): never on the start screen, a town, a lair or a vault screen; every layout setting still gets vault gates', () => {
    const HH = loadHH(); HH.quickStart(); const C = HH.custom;
    for (const lay of [0, 1, 2, 3]) {
      const Q = C.generate(C.encode(Object.assign(C.defaults(), { lay }), 'GLAY' + lay)).Q;
      const busy = (sx, sy) => (sx === 14 && sy === 15) || Q.featuresAt(sx, sy).some(f => f.town || f.warden || f.dungeon !== undefined || f.circle);
      for (const key of Object.keys(Q.elEdges)) { const [sx, sy, d] = key.split(','); ok(!busy(+sx, +sy) && !busy(+sx + (d === 'right'), +sy + (d === 'down')), 'lay ' + lay + ' ' + key); }
      const vg = Object.values(Q.vaults).filter(V => !V.ruin && Object.values(V.rooms).some(r => r.elGates)).length;
      ok(vg >= 2, 'lay ' + lay + ': vault gates ' + vg);
    }
  });

  test('gates (Custom Quest): the spoiler log lists every gate and where arrows are sold; hints say when a gate stands in the way', () => {
    const HH = loadHH(); HH.quickStart(); const C = HH.custom;
    const code = C.encode(C.defaults(), 'GATELG'), Q = C.generate(code).Q, log = C.spoiler(code);
    ok(log.includes('ELEMENT GATES'), 'a section');
    const n = Object.keys(Q.elEdges).length + Object.values(Q.caves).filter(c => c.elGate).length + Object.values(Q.vaults).filter(V => !V.ruin).reduce((a, V) => a + Object.values(V.rooms).filter(r => r.gateKind).length, 0); // the ruins' are in RUINS
    eq(log.split('ELEMENT GATES')[1].split('\n\n')[0].split('\n').filter(l => /THORNS|CHANNEL|DEAD GATE|BRAZIERS/.test(l)).length, n, 'one line per gate');
    ok(/ARROWS: .*ONCE YOU HAVE THE BOW/.test(log), 'the towns');
    // a gated spot named in the item list carries the gate's words
    for (const s of Q.slots) {
      const c = s.cave && Q.caves[s.cave], rm = s.vault && Q.vaults[s.vault].rooms[s.id.split(':')[3]], k = (c && c.elGate) || (rm && rm.gateKind);
      if (!k) continue;
      const line = log.split('\n').find(l => l.startsWith('  ' + HH.items.name(s.item) + ' - ') && l.toUpperCase().includes(C.GATE_WORDS[k]));
      ok(line, 'the item list says ' + C.GATE_WORDS[k] + ' for ' + s.id);
    }
  });
}

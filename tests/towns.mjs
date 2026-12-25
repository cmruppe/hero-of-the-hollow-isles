// Towns (T2): layouts, the quest rules around them, and playing them: doors, the inn, the shop,
// walkers who talk, the notice board, rumours per quest and the town song.
import { loadHH, test, eq, ok } from './lib.mjs';

function game() { const HH = loadHH(); HH.quickStart(); const G = HH.game; G.msg = null; return { HH, G }; }
const said = (G) => (G.msg ? G.msg.lines.join(' ') : '');
// put the hero on a town screen at a tile
function goTo(HH, k, tx, ty, dir) {
  const G = HH.game, [x, y] = k.split(',').map(Number);
  G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.msg = null;
  G.player.x = tx * 16; G.player.y = ty * 16; G.player.dir = dir || 'down'; G.player.state = 'walk';
  G.enterRoom(G.makeRoom(x, y));
}

// every town screen: doors reachable from its edges, walkers on open ground, nothing else on it
function checkScreens(HH, Q, label) {
  const QS = HH.quests, W = HH.world, ow = QS.overworld(Q), probs = [];
  for (const [k, town] of QS.townScreens()) {
    const [x, y] = k.split(',').map(Number), s = ow.get(x, y);
    const walk = (tx, ty) => { const ch = s.rows[ty] && s.rows[ty][tx]; return ch !== undefined && !W.tt(ch).solid; };
    const others = Q.featuresAt(x, y).filter(f => !f.town);
    if (others.length) probs.push(`${label} ${k}: also has ${JSON.stringify(others)}`);
    if (s.enemies.length) probs.push(`${label} ${k}: foes`);
    const seen = new Set(), st = [];
    for (const [d, o] of Object.entries(s.info.openings)) for (let i = o.a; i <= o.b; i++) st.push(d === 'up' ? [i, 0] : d === 'down' ? [i, 10] : d === 'left' ? [0, i] : [15, i]);
    while (st.length) { const [a, b] = st.pop(), kk = a + ',' + b; if (seen.has(kk) || !walk(a, b)) continue; seen.add(kk); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    const doors = s.info.doors.filter(d => d.town);
    if (doors.length !== QS.TOWNS[town].screens[k].b.length) probs.push(`${label} ${k}: ${doors.length} doors`);
    for (const d of doors) for (let i = 0; i < d.w; i++) if (!seen.has((d.x + i) + ',' + d.y) || !walk(d.x + i, d.y + 1)) probs.push(`${label} ${k}: door ${d.x + i},${d.y} cut off`);
    for (const f of QS.TOWNS[town].screens[k].f) f.path.forEach(([a, b], i) => {
      const [c, d] = f.path[(i + 1) % f.path.length];
      for (let xx = Math.min(a, c); xx <= Math.max(a, c); xx++) if (!seen.has(xx + ',' + b)) probs.push(`${label} ${k}: ${f.k} walks into ${xx},${b}`);
      for (let yy = Math.min(b, d); yy <= Math.max(b, d); yy++) if (!seen.has(c + ',' + yy)) probs.push(`${label} ${k}: ${f.k} walks into ${c},${yy}`);
    });
  }
  return probs;
}

export function run() {
  const HH = loadHH(), QS = HH.quests;
  test('towns: three towns on eight screens, each screen one biome', () => {
    eq(Object.keys(QS.TOWNS).join(','), 'saltmere,cragwell,palmrest', 'towns');
    eq(QS.townScreens().size, 8, 'screens');
    const Q = QS.q1(), M = HH.ow.parseMacro(Q.macroText);
    for (const [id, T] of Object.entries(QS.TOWNS)) for (const k of Object.keys(T.screens)) { const [x, y] = k.split(',').map(Number); eq(M.biome[y][x], T.ground, id + ' ' + k + ' biome'); }
  });
  test('towns: doors, walkers and edges in Quest 1 and Quest 2', () => {
    const probs = checkScreens(HH, QS.q1(), 'q1').concat(checkScreens(HH, QS.q2(), 'q2'));
    ok(!probs.length, probs.slice(0, 8).join('; '));
  });
  test('towns: Custom Quest keeps caves, hatches and pieces off the town screens', () => {
    const C = HH.custom, probs = [];
    for (let i = 0; i < 40; i++) { const code = C.encode(C.defaults(), 'TOWN' + String(i).padStart(2, '0')); probs.push(...checkScreens(HH, C.generate(code).Q, code)); }
    ok(!probs.length, probs.slice(0, 8).join('; '));
  });
  test('towns: every line fits the message box (3 lines of 40)', () => {
    const lines = [];
    const add = (l) => { if (typeof l === 'string') lines.push(l); else if (l.tune) lines.push(l.teach, l.after); else { lines.push(l.q1, l.q2); } };
    for (const T of Object.values(QS.TOWNS)) {
      lines.push(T.sign);
      for (const S of Object.values(T.screens)) for (const f of S.f) f.say.forEach(add);
      for (const h of Object.values(T.homes)) h.forEach(add);
    }
    const TT = QS.TOWN_TALK;
    for (const v of Object.values(TT)) if (typeof v === 'string') lines.push(v); else lines.push(...Object.values(v));
    for (const l of lines) ok(HH.gfx.wrap(l, 40).length <= 3, 'too long: ' + l);
    eq(lines.filter(l => /[a-z]/.test(l)).length, 0, 'upper case only');
  });
  test('towns: every building has a home line, an interior and a keeper', () => {
    for (const b of QS.townBuildings()) {
      ok(HH.towns.LAYOUTS[b.kind], b.id + ' layout');
      ok(HH.towns.FOLK_CL[b.who], b.id + ' keeper ' + b.who);
      if (b.kind === 'house') ok((QS.TOWNS[b.town].homes[b.screen + ':' + b.i] || []).length, b.id + ' home line');
      const L = HH.towns.room(b.kind);
      eq(L.rows.length, 176, b.id + ' room size');
      for (const x of [7, 8]) for (let y = 5; y <= 10; y++) eq(L.rows[y * 16 + x], y >= 9 ? 'j' : 'j', b.id + ' way out ' + x + ',' + y);
    }
  });

  test('towns: the inn takes 25 shells, mends every heart and remembers the stay', () => {
    const { HH, G } = game();
    goTo(HH, '19,10', 9, 4, 'up');
    HH.runFrames(30, { up: true });
    eq(G.area, 'cave', 'walked in'); ok(G.cave.def.town === 'saltmere' && G.cave.def.kind === 'inn', 'the inn');
    eq(HH.audio.want === undefined ? 'town' : (HH.stateName = 'play', HH.audio.want()), 'town', 'town song indoors');
    ok(said(G).includes('25 SHELLS'), 'innkeeper: ' + said(G));
    const bed = G.ents.find(e => e.rest && !e.dead);
    ok(bed, 'a bed to pay for'); eq(bed.shop.price, 25, 'price');
    G.s.shells = 20; G.s.hp = 16; G.msg = null; G.buy(bed);
    eq(G.s.shells, 20, 'too poor'); ok(!bed.dead, 'bed still there');
    G.s.shells = 50; bed.noFunds = 0; G.buy(bed); HH.runFrames(80);
    eq(G.s.shells, 25, 'paid'); eq(G.s.hp, G.s.maxHp, 'mended'); eq(G.s.flags['rest:saltmere'], 1, 'stay counted');
    ok(said(G).includes('SLEEP SOUNDLY'), 'woke: ' + said(G));
    // out the door, back where you came in
    G.msg = null; G.player.x = 120; G.player.y = 140; G.player.dir = 'down';
    HH.runFrames(80, { down: true });
    eq(G.area, 'ow', 'outside'); eq(G.sx + ',' + G.sy, '19,10', 'same screen');
    eq(HH.audio.want(), 'town', 'town song outside');
  });
  test('towns: the shop sells refills only of what you carry', () => {
    const { HH, G } = game();
    const shop = 'town:saltmere:19,12:0';
    G.s.flags['bt:shop'] = 1; // Saltmere's bottle, sold once, is tested in statuses.mjs
    G.openCave(G.caveDef(shop), { sx: 19, sy: 12, x: 160, y: 64 });
    eq(G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack').length, 0, 'nothing to sell to the empty-handed'); // card packs: 96_cards_collect.js
    ok(said(G).includes('COME BACK'), said(G));
    HH.items.give('bombs4'); G.s.bombs = 0;
    G.cave = null; G.openCave(G.caveDef(shop), { sx: 19, sy: 12, x: 160, y: 64 });
    const w = G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack' && !/_pods$/.test(e.item)); // elemental pods: pods.mjs
    eq(w.map(e => e.item).join(','), 'bombs4', 'pods once you carry them');
    G.s.shells = 50; G.buy(w[0]);
    eq(G.s.shells, 10, 'paid 40'); eq(G.s.bombs, 4, 'four pods');
    HH.items.give('letter'); HH.items.give('bow'); HH.items.give('arrows1');
    G.cave = null; G.openCave(G.caveDef(shop), { sx: 19, sy: 12, x: 160, y: 64 });
    eq(G.ents.filter(e => e.shop && !e.dead && e.item !== 'cardpack').map(e => e.item).join(','), 'arrows10,bombs4,tonic1,frost_arrows,frost_pods', 'full stock, and the town\'s elemental arrows and pods once you hold the bow and the satchel');
  });
  test('towns: walkers stop to talk, the board lists errands, the signpost names the town', () => {
    const { HH, G } = game();
    goTo(HH, '19,11', 13, 8, 'down');
    const kid = G.ents.find(e => e instanceof HH.towns.Walker && e.folk === 'child');
    ok(kid, 'the child is out'); eq(G.Q.noEnemies(19, 11), true, 'no foes');
    eq(G.ents.filter(e => e.isEnemy).length, 0, 'no foes spawned');
    HH.runFrames(200);
    ok(kid.x !== 48 || kid.y !== 96, 'the child walks');
    G.player.x = kid.x; G.player.y = kid.y + 12; G.player.dir = 'up'; G.msg = null;
    HH.runFrames(2);
    eq(said(G), '', 'walking up says nothing');
    HH.runFrames(1, { A: true }); HH.runFrames(1);
    ok(said(G).includes('WELL ECHOES'), 'A: the child talks: ' + said(G));
    eq(G.ents.filter(e => e.isSword || e.itemKind === 'sword').length + (G.player.state === 'attack' ? 1 : 0), 0, 'and A never swings in town');
    const at = [kid.x, kid.y]; HH.runFrames(30);
    eq(kid.x + ',' + kid.y, at.join(','), 'stands still while you are close');
    // the board at 5,2: stand below it, facing up
    goTo(HH, '19,11', 5, 3, 'up'); G.player.y = 3 * 16 - 2; G.boardW = 99; G.msg = null; // past the WANTED posters (wardens.mjs)
    HH.runFrames(14);
    eq(said(G), '', 'facing the board says nothing');
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    ok(said(G).startsWith('NOTICE 1 OF'), 'A: the board: ' + said(G));
    goTo(HH, '19,11', 2, 3, 'up'); G.player.y = 3 * 16 - 2; G.msg = null;
    HH.runFrames(4); HH.runFrames(1, { A: true }); HH.runFrames(2);
    ok(said(G).startsWith('SALTMERE'), 'signpost: ' + said(G));
  });
  test('towns: rumours are true hints in each quest, and promise nothing in Custom Quest', () => {
    const line = QS.TOWNS.cragwell.homes['17,6:1'][0];
    ok(QS.townLine(QS.q1(), line).includes('NORTH OF TOWN'), 'q1');
    ok(QS.townLine(QS.q2(), line).includes('NORTH-EAST'), 'q2');
    const C = HH.custom;
    eq(QS.townLine(C.generate(C.encode(C.defaults(), 'RUMOR1')).Q, line), QS.TOWN_TALK.vague, 'custom');
    // the hints point at what is really there
    const Q1 = QS.q1(), Q2 = QS.q2();
    eq(Q1.caves.blade2.at.join(','), '17,5', 'q1: the ironwood blade is north of Cragwell');
    eq(Q2.caves.blade2.at.join(','), '19,4', 'q2: north-east of Cragwell');
    const at = (Q, n) => Q.dungeons[n].join(',');
    eq(Q1.vaults[3].major + '@' + at(Q1, 3), 'raft@8,0', 'q1: Highcrag, far north-west of Saltmere, holds the raft');
    eq(Q1.vaults[2].major + '@' + at(Q1, 2), 'bow@3,6', 'q1: Bramble, far west of Cragwell, holds the bow');
    eq(Q1.vaults[5].major + '@' + at(Q1, 5), 'horn@28,0', 'q1: the Dune Vault, east of Palmrest, holds the horn');
    ok(Q1.vaults[9].final && Q2.vaults[9].final, 'the last vaults want eight shards');
    eq(Q2.vaults[1].major + '@' + at(Q2, 1), 'ladder@7,12', 'q2: Roothold, in the western woods, holds the ladder');
    eq(Q2.vaults[4].major + '@' + at(Q2, 4) + ':' + Q2.vaults[4].req, 'raft@3,3:bow,arrows', 'q2: Barrow, among the graves, holds the raft behind arrows');
    eq(Q2.vaults[3].major + '@' + at(Q2, 3), 'bow@10,0', 'q2: Cragspire, far north-west, holds the bow');
    eq(at(Q2, 7), '30,2', 'q2: Sandglass lies east of Palmrest');
  });
}

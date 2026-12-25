// R1c: Quest 2's six ruins (65_ruins_q2.js) and Custom Quest's (97_ruins.js R.place): one to a region on an
// empty screen, sound, side locations, the reward mix (two heart pieces, two warden ore, a card, a supply
// cache); Quest 2's element gates; Custom Quest's ruins from their own rng, so a code makes what it made besides.
import { loadHH, test, eq, ok } from './lib.mjs';

const SEEDS = 60;

export function run() {
  const HH = loadHH();
  const QS = HH.quests, L = HH.logic, F = HH.floors, WA = HH.water, OW = HH.ow, G = HH.game, D = HH.dungeon, C = HH.custom;
  const reward = (d) => { const rw = HH.ruins.rewardOf(d); return rw ? rw[0][rw[1]] : null; };
  const kinds = (Q) => HH.ruins.list(Q).map(([, d]) => { const it = reward(d); return it.startsWith('card:') ? 'card' : it; }).sort().join(',');
  // the archway stands on open ground, and every way off its screen is still reached from it
  const screenOpen = (Q, n) => {
    const s = OW.buildScreen(Q, ...Q.ruins[n]), door = s.info.doors.find(d => d.ruin);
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
  const sound = (Q, label) => {
    for (const [n, d] of HH.ruins.list(Q)) {
      eq(F.check(d).join('; '), '', label + ' ' + n + ' floors');
      if (d.water) eq(WA.check(d).join('; '), '', label + ' ' + n + ' water');
      ok(!Object.values(d.rooms).some(r => r.boss || r.mini), label + ' ' + n + ' no guardian');
      const tok = new Set(Object.values(d.rooms).map(r => r.gate).filter(Boolean));
      const all = L.vault(d, { bombs: true, tok });
      ok(all.items.includes(reward(d)), label + ' ' + n + ' reward reachable');
      ok(Q.featuresAt(...Q.ruins[n]).length === 1, label + ' ' + n + ' alone on its screen');
      eq(HH.ruins.siteOpen(Q, Q.ruins[n], n), '', label + ' ' + n + ' screen');
      eq(screenOpen(Q, n), '', label + ' ' + n + ' screen as built');
    }
  };

  const Q = QS.q2();
  test('Quest 2 ruins: six, on other screens than Quest 1\'s, one to a region, drawn in it', () => {
    const list = HH.ruins.list(Q);
    eq(list.length, 6);
    const q1 = new Set(Object.values(QS.RUINS_Q1_AT).map(a => a.join(',')));
    for (const [n] of list) ok(!q1.has(Q.ruins[n].join(',')), n + ' its own screen');
    const regions = list.map(([n]) => Q.macro.biome[Q.ruins[n][1]][Q.ruins[n][0]]);
    eq(new Set(regions).size, 6, 'six regions');
    list.forEach(([, d], i) => eq(d.ruin, regions[i]));
  });

  test('Quest 2 ruins: sound; the reward mix; side; the ending needs none', () => {
    sound(Q, 'q2');
    eq(kinds(Q), 'cache,card,ore,ore,piece,piece');
    const c = L.check(Q); ok(c.ok, 'quest checks out: ' + c.missing.join(','));
    ok(L.build(Q).locs.filter(l => l.kind === 'ruin').every(l => l.side), 'all side');
  });

  test('Quest 2 ruins: four element gates (thorns, channel, spark coil, fire), each before the reward', () => {
    const ks = [];
    for (const [n, d] of HH.ruins.list(Q)) for (const rm of Object.values(d.rooms)) {
      for (const g of rm.elGates || []) ks.push(g.k);
      if (rm.gateKind) { eq(rm.gate, OW.EL_NEEDS[rm.gateKind], n + ' gate token'); ok(rm.item && rm.item !== 'key', n + ' the reward lies behind it'); }
    }
    eq(ks.sort().join(','), 'channel,fire,shock,thorn');
    const need = (n) => [...new Set(L.build(Q).locs.filter(l => l.kind === 'ruin' && l.n === n).flatMap(l => l.needs))].sort().join('+');
    eq(need(11), 'el:fire|el:poison+sword'); eq(need(14), 'bombs+el:fire+sword'); eq(need(16), 'sword');
  });

  test('Quest 2 ruins in play: the Gravelight block opens the crypt stair; the Dunesea lever floods the trench', () => {
    HH.quickStart({ quest: 2 }); G.msg = null; G.say = () => {}; G.hurtPlayer = () => {};
    D.open(16, { sx: G.Q.ruins[16][0], sy: G.Q.ruins[16][1], x: 120, y: 64 }); HH.runFrames(30);
    const k = QS.RUINS_Q2[16].letters.C, [x, y] = k.split(',').map(Number);
    G.sx = x; G.sy = y; G.enterRoom(D.makeRoom(16, x, y)); G.ents = G.ents.filter(e => !e.isEnemy); HH.runFrames(4);
    ok(G.pushHook('B', 8, 5), 'the block moves'); G.onPushed(); HH.runFrames(30);
    eq(G.room.get(12, 3), 's', 'the stair to the crypt');
    const d = G.Q.vaults[15];
    eq(WA.level(d, false), 'low'); eq(WA.level(d, true), 'high');
    eq(G.areaLabel(), 'RUIN'); eq(HH.audio.want(), 'ruin');
  });

  test(`Custom Quest ruins: ${SEEDS} seeds: six in six regions, sound, the mix, element ruins only with element gates`, () => {
    const r = HH.rng(20261223);
    let regions6 = 0;
    for (let i = 0; i < SEEDS; i++) {
      let seed = ''; for (let k = 0; k < 6; k++) seed += C.SEED_CH[r.int(C.SEED_CH.length)];
      const g = C.generate(C.encode(C.defaults(), seed));
      ok(!g.error, seed + ' a quest'); if (g.error) continue;
      const Qc = g.Q, list = HH.ruins.list(Qc);
      eq(list.length, 6, seed + ' six ruins');
      sound(Qc, seed);
      eq(kinds(Qc), 'cache,card,ore,ore,piece,piece', seed + ' the mix');
      const el = OW.hasElGates(Qc);
      for (const [n, d] of list) {
        ok(el || !Object.values(d.rooms).some(rm => rm.gateKind), seed + ' ' + n + ' element ruin only with element gates');
        eq(d.ruin, Qc.macro.biome[Qc.ruins[n][1]][Qc.ruins[n][0]], seed + ' ' + n + ' drawn in its region');
      }
      const at = list.map(([n]) => Qc.ruins[n]);
      ok(at.every((a, j) => at.every((b, k) => j === k || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) >= 3)), seed + ' spread out');
      if (new Set(list.map(([, d]) => d.ruin)).size === 6) regions6++;
      ok(L.check(Qc).ok, seed + ' side-quest rule');
    }
    ok(regions6 >= SEEDS * 0.9, 'six regions in most seeds: ' + regions6);
  });

  test('Custom Quest ruins: a code makes what it made before, the ruins besides', () => {
    const B = loadHH(); B.ruins.place = null; B.tunes.placeWatchers = null; // (the watcher caves, H1, come with the ruins: the Waking tune lies in one)
    const fp = (Q) => JSON.stringify({ s: Q.slots.map(s => s.id + '=' + s.item), c: Object.entries(Q.caves).filter(([, c]) => !c.watch).map(([k, c]) => k + c.at), d: Q.dungeons, p: Q.openPieces, b: Q.basins, h: Q.hollows, w: Q.wardenSites, e: Q.elEdges });
    for (const seed of ['SAME99', 'BOTAAA', 'RUIN01', 'ZZTOP7']) {
      const code = C.encode(C.defaults(), seed), a = C.generate(code), b = B.custom.generate(code);
      eq(fp(a.Q), fp(b.Q), seed + ' unchanged'); eq(a.tries, b.tries, seed + ' same tries');
      ok(C.spoiler(code).includes('RUINS'), seed + ' spoiler log lists the ruins');
    }
  });
}

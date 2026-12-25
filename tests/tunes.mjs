// H1: tunes on the horn (94_tunes.js): the four tunes and the ring, playing them, Rain and Calm on the
// weather (89_weather.js), the teachers in Saltmere and Palmrest, the Waking tune in a ruin's hall, the
// sleeping watchers before their caves (51_overworld.js), and where each quest puts them.
import { loadHH, test, eq, ok } from './lib.mjs';

const SEEDS = 30;

export function run() {
  const fresh = (quest) => {
    const HH = loadHH(); HH.quickStart(quest ? { quest } : undefined); HH.setState('play');
    const G = HH.game; G.msg = null; G.hurtPlayer = () => {};
    return { HH, G, TN: HH.tunes, WX: HH.weather, L: HH.logic };
  };
  const goTo = (HH, at, x, y) => { const G = HH.game; G.teleport(at[0], at[1], x || 120, y || 112); G.ents = G.ents.filter(e => !e.isEnemy); HH.runFrames(3); G.msg = null; };

  test('tunes: four short songs that play once, in every sound mode, and as sounds with the music off', () => {
    const { HH, TN } = fresh();
    const A = HH.audio;
    eq(TN.LIST.join(','), 'home,rain,wake,calm');
    for (const k of TN.LIST) {
      const s = A.songs['tune_' + k];
      ok(s && s.once, k + ' plays once');
      const secs = TN.secs(k); ok(secs >= 4 && secs <= 6.5, k + ' ' + secs.toFixed(1) + ' s');
      ok(typeof A.sfx['tune_' + k] === 'string', k + ' as a sound');
    }
  });

  test('tunes: the horn has a ring once a second tune is known; left and right choose, unknown tunes cannot be taken', () => {
    const { HH, G, TN } = fresh();
    const EL = HH.elements;
    HH.items.give('horn'); HH.items.give('bow'); G.s.bSel = 'horn';
    ok(!EL.rack('horn'), 'Homeward alone: no ring');
    eq(TN.equipped(), 'home');
    G.s.flags['tune:calm'] = 1;
    ok(EL.rack('horn'), 'a ring with two');
    eq(EL.rackTypes(EL.rack('horn')).join(','), 'home,rain,wake,calm');
    HH.setState('bswap'); HH.runFrames(1, { B: true });
    HH.runFrames(1, { B: true, right: true }); HH.runFrames(1, { B: true }); // Rain: not known
    HH.runFrames(1, {}); // let go
    eq(TN.equipped(), 'home', 'an unknown tune is not taken');
    HH.setState('bswap'); HH.runFrames(1, { B: true });
    for (let i = 0; i < 3; i++) { HH.runFrames(1, { B: true, right: true }); HH.runFrames(1, { B: true }); }
    HH.runFrames(1, {});
    eq(TN.equipped(), 'calm', 'Calm taken');
    eq(HH.stateName, 'play');
  });

  test('tunes: the horn plays the chosen tune with the world stopped, a button cuts it short, then it works', () => {
    const { HH, G, TN } = fresh();
    HH.items.give('horn'); G.s.bSel = 'horn';
    const c = G.Q.dungeons[G.Q.circle]; goTo(HH, c, 120, 150);
    const d = G.doors().find(x => x.hidden === 'horn');
    ok(d && G.room.get(d.x, d.y) !== 'E', 'the stone circle shut');
    HH.runFrames(1, { B: true }); HH.runFrames(1);
    eq(HH.stateName, 'tune'); eq(HH.audio.want(), 'tune_home', 'the tune is the music');
    const f0 = G.s.frames; HH.runFrames(20); eq(G.s.frames, f0, 'the world waits');
    HH.runFrames(20); HH.runFrames(1, { A: true });
    eq(HH.stateName, 'play', 'cut short');
    HH.runFrames(10);
    eq(G.room.get(d.x, d.y), 'E', 'Homeward opened the circle');
  });

  test('tunes: Rain calls a downpour over a dry region (no sand, no embers; fire fizzles), Calm ends it', () => {
    const { HH, G, TN, WX } = fresh();
    const find = (b) => { const M = G.Q.macro; for (let y = 0; y < M.rows; y++) for (let x = 0; x < M.cols; x++) if (M.biome[y][x] === b && !G.Q.featuresAt(x, y).length) return [x, y]; };
    for (const b of ['desert', 'volcano', 'meadow']) {
      goTo(HH, find(b));
      if (WX.BIOME[b]) WX.setPhase(b, 300);
      TN.done('rain'); HH.runFrames(200);
      const w = WX.at();
      ok(w && w.heavy && w.called === 1, b + ' a downpour');
      ok(!w.sand && !w.embers, b + ' no sand, no embers');
      ok(!WX.storm(b), b + ' its own storm washed out');
      ok(WX.fx(b).rain > 1, b + ' Ultra rain');
      TN.done('calm'); HH.runFrames(WX.RAMP + 10);
      const w2 = WX.at();
      ok(!w2 || (!w2.rain && !w2.k), b + ' calm');
    }
    G.area = 'cave'; TN.done('rain'); ok(G.msg && G.msg.lines.join(' ').includes('ECHOES'), 'no sky indoors');
  });

  test('tunes: Rain brings a rainy region\'s own storm, and a basin goes on from where it is; Calm ends the storm and the water stays', () => {
    const { HH, G, TN, WX } = fresh();
    const BS = HH.basins, M = G.Q.macro;
    let at = null; for (let y = 0; y < M.rows && !at; y++) for (let x = 0; x < M.cols && !at; x++) if (M.biome[y][x] === 'lake' && !G.Q.featuresAt(x, y).length) at = [x, y];
    goTo(HH, at);
    WX.setPhase('lake', 2500); const l0 = BS.level('lake'); ok(l0 > 0.2 && l0 < 0.9, 'draining ' + l0.toFixed(2));
    TN.done('rain'); HH.runFrames(1);
    ok(Math.abs(BS.level('lake') - l0) < 0.02, 'the level carries on');
    ok(WX.storm('lake'), 'the storm');
    HH.runFrames(400); ok(BS.level('lake') > 0.95, 'filled');
    TN.done('calm'); HH.runFrames(1);
    ok(!WX.storm('lake'), 'the storm ends');
    ok(BS.level('lake') > 0.95, 'the water stays');
    eq(BS.fullAt('lake') >= 0, true);
  });

  test('tunes: Saltmere teaches Rain and Palmrest teaches Calm on the first visit, and say their old line after', () => {
    const { HH, G, TN } = fresh();
    HH.items.give('horn');
    for (const [k, town, home] of [['rain', 'saltmere', '19,10:1'], ['calm', 'palmrest', '26,0:1']]) {
      const scr = home.split(':')[0].split(',').map(Number);
      goTo(HH, scr);
      const d = G.doors().find(x => x.ref === 'town:' + town + ':' + home);
      ok(d, town + ' home door');
      G.enterCave(d); HH.runFrames(30);
      ok(G.msg && G.msg.lines.join(' ').includes('LIKE THIS'), town + ' teaches');
      for (let i = 0; i < 4 && G.msg; i++) { HH.runFrames(1, { A: true }); HH.runFrames(40); }
      ok(TN.knows(k), k + ' learned');
      G.msg = null;
      const line = HH.quests.TOWNS[town].homes[home][0];
      eq(HH.quests.townLine(G.Q, line), line.after, town + ' after line');
    }
  });

  test('tunes: watchers block their cave asleep; Waking stands them aside for good, and the cave gives its gift', () => {
    const { HH, G, TN } = fresh();
    const c = G.Q.caves.watch1;
    goTo(HH, c.at);
    const d = G.doors().find(x => x.hidden === 'wake');
    ok(d && d.w === 2, 'a two-wide mouth');
    eq(d.watchers.map(([x, y]) => G.room.get(x, y)).join(''), '\u2617\u2617', 'asleep');
    const walkUp = () => { G.player.x = d.x * 16 + 8; G.player.y = 70; G.player.dir = 'up'; let n = 0; while (G.area === 'ow' && n++ < 120) HH.runFrames(1, { up: true }); return G.area; };
    eq(walkUp(), 'ow', 'blocked');
    HH.items.give('horn'); TN.done('home'); HH.runFrames(10); G.msg = null;
    eq(G.room.get(d.x, 2), '\u2617', 'Homeward does not wake them');
    goTo(HH, c.at); G.s.flags['tune:wake'] = 1; TN.done('wake'); G.msg = null; HH.runFrames(20);
    eq(G.room.get(d.x - 1, 2) + G.room.get(d.x, 2) + G.room.get(d.x + 1, 2) + G.room.get(d.x + 2, 2), '\u2616..\u2616', 'stepped aside');
    eq(walkUp(), 'cave', 'in');
    const ware = G.ents.find(e => e.shop && e.item === c.item);
    ok(ware, 'the gift: ' + c.item);
    let n = 0; while (G.area !== 'ow' && n++ < 300) HH.runFrames(1, { down: true }); HH.runFrames(30);
    eq(G.room.get(d.x, 2), '.', 'still aside after');
  });

  test('tunes: the Waking tune is carved in a ruin hall; taking it teaches it', () => {
    const { HH, G, TN } = fresh();
    for (const [q, n] of [['q1', 16], ['q2', 16]]) {
      const Q = HH.quests[q](), d = Q.vaults[n], e = d.rooms[d.entry.join(',')];
      eq(e.item, 'tune:wake', q + ' hall'); eq(e.how, 'clear');
      eq(HH.ruins.rewardOf(d)[0][HH.ruins.rewardOf(d)[1]] !== 'tune:wake', true, q + ' the reward is not the tune');
    }
    HH.items.give('horn');
    eq(HH.items.give('tune:wake'), 'WAKING TUNE'); ok(TN.knows('wake'), 'learned');
  });

  test('tunes: each quest\'s three watcher caves are side rewards behind the horn and Waking; the ending needs no tune', () => {
    const HH = loadHH(), L = HH.logic, QS = HH.quests;
    for (const [q, mix] of [['q1', 'cache,card:bone_g,ore'], ['q2', 'ore,piece,piece']]) {
      const Q = QS[q](), g = L.build(Q);
      const ws = g.locs.filter(l => l.id.startsWith('cave:watch'));
      eq(ws.length, 3, q);
      for (const l of ws) { ok(l.side, l.id + ' side'); eq(l.needs.slice().sort().join('+'), 'horn+tune:wake', l.id); }
      eq(ws.map(l => l.gives[0]).sort().join(','), mix, q + ' rewards');
      const c = L.check(Q); ok(c.ok, q + ' check: ' + c.missing.join(','));
      for (const k of Object.keys(Q.caves).filter(k => Q.caves[k].watch)) eq(HH.tunes.siteOpen(Q, Q.caves[k].at), '', q + ' ' + k + ' fits');
      const M = Q.macro, regions = new Set(Object.values(Q.caves).filter(c => c.watch).map(c => M.biome[c.at[1]][c.at[0]]));
      eq(regions.size, 3, q + ' three regions');
    }
    eq(HH.pieces.total(QS.q2()) % 4, 0, 'Quest 2: whole heartstones');
  });

  test(`tunes: ${SEEDS} Custom Quest seeds: three watcher caves that fit, the Waking tune in one ruin hall, side, and a spoiler log`, () => {
    const HH = loadHH(), C = HH.custom, L = HH.logic, r = HH.rng(20261224);
    for (let i = 0; i < SEEDS; i++) {
      let seed = ''; for (let k = 0; k < 6; k++) seed += C.SEED_CH[r.int(C.SEED_CH.length)];
      const code = C.encode(C.defaults(), seed), g = C.generate(code);
      ok(!g.error, seed); if (g.error) continue;
      const Q = g.Q, ws = Object.values(Q.caves).filter(c => c.watch);
      eq(ws.length, 3, seed + ' three');
      eq(ws.map(c => c.item).sort().join(','), 'ore,piece,piece', seed + ' rewards');
      for (const c of ws) eq(HH.tunes.siteOpen(Q, c.at), '', seed + ' fits ' + c.at);
      const halls = Object.keys(Q.ruins).filter(n => Object.values(Q.vaults[n].rooms).some(rm => rm.item === 'tune:wake'));
      eq(halls.length, 1, seed + ' one ruin carries the tune');
      ok(L.check(Q).ok, seed + ' check');
      if (i < 3) ok(C.spoiler(code).includes('WATCHER CAVES'), seed + ' spoiler');
    }
  });

  test('tunes: what is learned and who woke is kept in a save code', () => {
    const { HH, G } = fresh();
    HH.items.give('horn'); G.s.flags['tune:rain'] = 1; G.s.tuneSel = 'rain';
    const code = HH.saves.encode(G.s), back = HH.saves.decode(code);
    ok(!back.error, 'decodes');
    const s = back.save || back;
    eq(s.flags['tune:rain'], 1); eq(s.tuneSel, 'rain');
  });
}

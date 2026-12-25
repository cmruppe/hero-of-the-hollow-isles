// Custom Quest (Phase 8): settings codes, determinism, 1,000 random seeds on default settings through
// the solver (no seed past 50 re-rolls; Dunecoil's desert lair and its after-the-other-four rule on each), every setting, generated vaults that cannot waste a key,
// true hints, the starting kit, and the route bot walking a few seeds with the real controls.
import { loadHH, test, eq, ok } from './lib.mjs';
import { makeBot } from './routebot.mjs';

const SEEDS = +(process.env.CQ_SEEDS || 1000);
const fp = (Q) => JSON.stringify({ d: Q.dungeons, c: Q.circle, caves: Q.caves, v: Q.vaults, s: Q.startItems, g: Q.groups });

export async function run() {
  const HH = loadHH(), C = HH.custom, L = HH.logic;

  test('custom quest: codes round-trip and reject typos', () => {
    const set = Object.assign(C.defaults(), { items: 2, lay: 1, shards: 3 });
    const code = C.encode(set, 'ABC234');
    const p = C.parse(' ' + code.toLowerCase() + ' ');
    eq(p.code, code, 'code');
    for (const s of C.SETTINGS) eq(p.set[s.k], set[s.k], s.k);
    ok(C.parse('CQ11311107').error, 'no seed');
    ok(C.parse('CQ19311107-ABC').error, 'option out of range');
    ok(C.parse('HH1.abc.defg').error, 'a save code is not a quest code');
  });

  test('custom quest: the same code makes the same quest, in a fresh copy of the game too', () => {
    const code = C.encode(C.defaults(), 'SAME99');
    const a = fp(C.generate(code).Q), b = fp(C.generate(code).Q);
    eq(a === b, true, 'twice in one run');
    const other = loadHH();
    eq(fp(other.custom.generate(code).Q) === a, true, 'in another VM');
    ok(fp(C.generate(C.encode(C.defaults(), 'SAME98')).Q) !== a, 'another seed differs');
  });

  test(`custom quest: ${SEEDS} random seeds on default settings pass the solver within 50 tries`, () => {
    const r = HH.rng(20261210), tries = [];
    let fails = 0;
    for (let i = 0; i < SEEDS; i++) {
      let seed = ''; for (let k = 0; k < 6; k++) seed += C.SEED_CH[r.int(C.SEED_CH.length)];
      const g = C.generate(C.encode(C.defaults(), seed));
      if (g.error) { fails++; continue; }
      const v = C.verify(g.Q);
      ok(v.ok, seed + ': solver ' + JSON.stringify(v.missing.slice(0, 3)));
      ok(L.check(g.Q).ok, seed + ': side-quest rule');
      // Dunecoil (W3c): a desert lair, fought only after the other four wardens
      const dc = g.Q.wardenSites && g.Q.wardenSites.dunecoil, dloc = dc && L.build(g.Q).locs.find(l => l.id === 'warden:dunecoil');
      ok(dc && g.Q.macro.biome[dc[1]][dc[0]] === 'desert', seed + ': Dunecoil in the desert');
      ok(dloc && Object.keys(g.Q.wardenSites).filter(o => o !== 'dunecoil').every(o => dloc.needs.includes('wd:' + o)), seed + ': Dunecoil after the other four');
      tries.push(g.tries);
    }
    eq(fails, 0, 'seeds with no quest');
    tries.sort((a, b) => a - b);
    ok(tries[tries.length - 1] <= 50, 'max tries ' + tries[tries.length - 1]);
    console.log(`  custom quest: ${SEEDS} seeds, tries median ${tries[tries.length >> 1]}, max ${tries[tries.length - 1]}`);
  });

  test('custom quest: every option of every setting makes finishable quests', () => {
    for (const s of C.SETTINGS) s.opts.forEach((o, v) => {
      for (let i = 0; i < 6; i++) {
        const code = C.encode(Object.assign(C.defaults(), { [s.k]: v }), s.k.toUpperCase() + v + 'X' + i);
        const g = C.generate(code);
        ok(!g.error, code + ': ' + g.error);
        ok(C.verify(g.Q).ok, code + ': solver');
      }
    });
  });

  test('custom quest: settings do what they say', () => {
    const gen = (over, seed) => C.generate(C.encode(Object.assign(C.defaults(), over), seed || 'SET1')).Q;
    const fixed = gen({ ent: 0, sec: 0, foe: 0, lay: 0 });
    eq(JSON.stringify(fixed.dungeons[4]), JSON.stringify(HH.quests.DUNGEONS_Q1[4]), 'fixed entrances');
    eq(fixed.caves.cacheA.hidden, 'bomb', 'fixed secrets');
    eq(fixed.groups, null, 'fixed enemies');
    eq(fixed.vaults[2].name, HH.quests.VAULTS_Q1[2].name, 'First Quest rooms');
    eq(gen({ lay: 1 }).vaults[2].name, HH.quests.VAULTS_Q2[2].name, 'Second Quest rooms');
    ok(gen({ lay: 3 }).vaults[2].generated, 'generated rooms');
    eq(gen({ shards: 2 }).vaults[9].needs.shards, 3, 'shards for vault 9');
    const none = gen({ kit: 0 });
    eq(none.startItems.length, 0, 'no kit');
    ok(none.slots.some(s => s.item === 'sword1'), 'the first blade is shuffled in');
    const extra = gen({ kit: 2 });
    eq(extra.startItems.length, 2, 'sword and an extra');
    ok(['shield2', 'ring1', 'tonic2'].includes(extra.startItems[1]), 'a non-progression extra');
    const majors = gen({ items: 0 }), hearts = gen({ items: 1 }), all = gen({ items: 2 });
    ok(!majors.slots.some(s => s.item === 'container' || s.item === 'piece'), 'major items only: no heartstones');
    ok(hearts.slots.some(s => s.item === 'piece'), 'plus hearts (in pieces)');
    ok(all.slots.some(s => s.shop), 'everything: shop stock too');
    // the items are the First Quest's whatever the layouts
    const want = (Q) => Q.slots.map(s => s.item).filter(it => it !== 'bombs4').sort().join();
    eq(want(gen({ lay: 1 }, 'P')), want(gen({ lay: 0 }, 'P')), 'same items with Second Quest rooms');
    eq(want(gen({ lay: 3 }, 'P')), want(gen({ lay: 0 }, 'P')), 'same items with generated rooms');
  });

  test('custom quest: a new save gets the starting kit; the file loads the same quest', () => {
    const H2 = loadHH(), code = C.encode(Object.assign(C.defaults(), { kit: 2 }), 'KIT777');
    const save = H2.custom.newSave('ROLL', code);
    eq(save.custom, code, 'code saved');
    eq(save.items.sword, 1, 'sword');
    const Q = H2.saves.questFor(save);
    eq(fp(Q), fp(C.generate(code).Q), 'questFor');
    const back = H2.saves.decode(H2.saves.encode(save)).save;
    eq(back.custom, code, 'save code keeps the quest');
  });

  test('custom quest: generated vaults put each key before its door, so no order of keys can strand you', () => {
    const VG = HH.vaultgen, D = HH.dungeon;
    for (let i = 0; i < 300; i++) {
      const r = HH.rng(5000 + i), n = 1 + (i % 9);
      const def = VG.make(n, r, { final: n === 9 });
      ok(def.generated, 'fell back to a hand-made vault');
      const table = D.doorTable(def);
      for (const [x, y, dir] of def.doors) { const [dx, dy] = D.DOOR[dir].d; ok(def.rooms[x + ',' + y] && def.rooms[(x + dx) + ',' + (y + dy)], 'door into nothing'); }
      const locks = Object.entries(table).filter(([, k]) => k === 'k').length / 2;
      const keys = Object.values(def.rooms).filter(rm => rm.item === 'key').length;
      eq(keys, locks, 'one key per lock');
      // spend keys on random reachable locks, many times: the guardian is always reached
      for (let t = 0; t < 8; t++) {
        const rr = HH.rng(i * 31 + t), opened = new Set(), got = new Set(); let have = 0;
        const reach = new Set([def.entry.join(',')]);
        for (let step = 0; step < 200; step++) {
          let grew = true;
          while (grew) {
            grew = false;
            for (const k of [...reach]) {
              const [x, y] = k.split(',').map(Number);
              for (const dir of D.DIRS) {
                const kind = table[k + ',' + dir]; if (!kind) continue;
                const [dx, dy] = D.DOOR[dir].d, nk = (x + dx) + ',' + (y + dy);
                if (!def.rooms[nk] || reach.has(nk)) continue;
                if (kind === 'k' && !opened.has(D.doorKey(0, x, y, dir)) && !opened.has(D.doorKey(0, x + dx, y + dy, { up: 'down', down: 'up', left: 'right', right: 'left' }[dir]))) continue;
                reach.add(nk); grew = true;
              }
            }
          }
          for (const k of reach) if (def.rooms[k].item === 'key' && !got.has(k)) { got.add(k); have++; }
          const doors = [];
          for (const k of reach) { const [x, y] = k.split(',').map(Number); for (const dir of D.DIRS) if (table[k + ',' + dir] === 'k' && !opened.has(D.doorKey(0, x, y, dir))) doors.push(D.doorKey(0, x, y, dir)); }
          if (!have || !doors.length) break;
          opened.add(rr.pick(doors)); have--;
        }
        const boss = Object.keys(def.rooms).find(k => def.rooms[k].boss);
        ok(reach.has(boss), 'vault ' + i + ': stranded with keys spent');
      }
    }
  });

  test('custom quest: hints name a real item in its real place', () => {
    const Q = C.generate(C.encode(C.defaults(), 'HINT55')).Q;
    let n = 0;
    for (const c of Object.values(Q.caves)) {
      const texts = c.type === 'hint' ? [c.text] : c.type === 'hintpay' ? c.hints : [];
      for (const t of texts) {
        const m = /^THE (.+) WAITS (.+)\.$/.exec(t);
        if (!m) continue;
        n++;
        ok(Q.slots.some(s => HH.items.name(s.item) === m[1]), 'item in a hint: ' + t);
      }
    }
    ok(n >= 4, 'hints given ' + n);
    const guide = Object.values(Q.caves).find(c => c.guide);
    ok(guide && Object.keys(guide.guide).length === 9, 'one cave guides from vault to vault');
  });

  test('custom quest: the spoiler log lists every vault, every shuffled item and a route', () => {
    const code = C.encode(C.defaults(), 'LOG123'), Q = C.generate(code).Q, log = C.spoiler(code);
    ok(log.includes(code), 'code');
    for (let n = 1; n <= 9; n++) ok(log.includes(Q.vaults[n].name), 'vault ' + n);
    ok(log.includes('ONE ROUTE TO THE END'), 'route');
    eq(log.split('\n').filter(l => / - (In|For)/.test(l)).length, Q.slots.length, 'one line per item');
  });

  test('custom quest: the route bot walks three seeds with the real controls', () => {
    for (const seed of ['BOTAAA', 'BOTBBB', 'BOTCCC']) {
      const H2 = loadHH(), code = H2.custom.encode(H2.custom.defaults(), seed);
      const save = H2.custom.newSave('BOT', code);
      H2.saves.startFrom(save);
      const G = H2.game;
      G.teleport(G.Q.start.sx, G.Q.start.sy, G.Q.start.x, G.Q.start.y);
      let res;
      try { res = makeBot(H2).run(G.Q); } catch (e) { throw new Error(seed + ' crash: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' | ')); }
      ok(res.done, seed + ': route reaches the ending');
      eq(res.errors.length, 0, seed + ': ' + res.errors.slice(0, 5).join(' ; '));
      eq(res.stats.ruins, 6, code + ' all six ruins entered (R1c)');
      console.log(`  route bot (${code}): ${res.order.length} stops, ${res.stats.caves} caves, ${res.stats.vaults} vault entries, ${res.stats.ruins} ruins, ${res.stats.hops} hops`);
    }
  });
}

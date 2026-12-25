// Phase 5 tests: all First Quest vaults, the full roster, every boss, and the quest solver.
import { loadHH, test, eq, ok } from './lib.mjs';

export async function run() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, D = HH.dungeon, L = HH.logic;
  const Q = G.Q;

  test('first quest has 9 vaults (plus the optional Sunken Forge), each with sane doors and a winnable key route', () => {
    eq(Object.values(Q.vaults).filter(d => !d.side && !d.ruin).length, 9, 'vault count');
    eq(Object.values(Q.vaults).filter(d => d.side).length, 1, 'one optional vault');
    eq(Object.values(Q.vaults).filter(d => d.ruin).length, 6, 'six ruins (R1b)');
    for (const [n, def] of Object.entries(Q.vaults)) {
      for (const [x, y, dir] of def.doors) {
        const [dx, dy] = D.DOOR[dir].d;
        ok(def.rooms[x + ',' + y] && def.rooms[(x + dx) + ',' + (y + dy)], 'vault ' + n + ' door ' + [x, y, dir]);
      }
      for (const [k, r] of Object.entries(def.rooms)) {
        ok(HH.quests.TEMPLATES[r.t], 'vault ' + n + ' room ' + k + ' template ' + r.t);
        for (const [type] of r.e || []) ok(HH.ENEMIES[type], 'vault ' + n + ' enemy ' + type);
        if (r.boss) ok(HH.ENEMIES[r.boss] && HH.ENEMIES[r.boss].boss, 'vault ' + n + ' boss ' + r.boss);
        if (r.cellar) ok(def.cellars[r.cellar], 'vault ' + n + ' cellar ' + r.cellar);
      }
      if (def.ruin) continue; // a ruin has no guardian (its soundness: ruinsq1.mjs)
      const gates = new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean));
      if (def.side) {
        const ga = L.vault(def, { tok: gates });
        ok(!L.vault(def).boss && ga.boss, 'vault ' + n + ' guardian behind its gate');
        eq(ga.reach.size, Object.keys(def.rooms).length, 'vault ' + n + ' every room reachable through the gate');
        continue;
      }
      const plain = L.vault(def), full = L.vault(def, { bombs: true });
      ok(plain.boss, 'vault ' + n + ' boss reachable without bombs');
      ok(plain.items.includes(def.major), 'vault ' + n + ' major ' + def.major + ' reachable without bombs');
      if (!def.final) ok(plain.items.includes('shard'), 'vault ' + n + ' shard');
      eq(full.reach.size, Object.values(def.rooms).filter(r => !r.drop).length, 'vault ' + n + ' every room reachable with bombs (a drop-in room is reached from above)');
    }
  });

  test('roster: at least 25 enemy types and 9 bosses', () => {
    const all = Object.entries(HH.ENEMIES);
    ok(all.filter(([, d]) => !d.bossPart && !d.boss).length >= 20, 'regular enemies ' + all.length);
    ok(all.filter(([, d]) => d.boss).length >= 9, 'bosses');
  });

  test('every enemy type spawns and runs 120 frames without errors', () => {
    G.teleport(...G.Q.caves.hintA.at);
    for (const [type, def] of Object.entries(HH.ENEMIES)) {
      if (def.bossPart) continue;
      for (const v of [0, 1]) {
        G.ents = [new HH.Enemy(type, v, 120, 64, { spawnT: 0 })];
        G.player.x = 40; G.player.y = 120;
        for (let i = 0; i < 120; i++) { HH.runFrames(1); G.player.inv = 99; G.s.hp = G.s.maxHp; }
        G.gfxTest = true;
        if (HH.gfx && HH.gfx.ctx) for (const e of G.ents) e.draw && e.draw(HH.gfx.ctx);
      }
    }
    G.teleport(G.Q.start.sx, G.Q.start.sy);
  });

  test('every boss can be defeated with what the hero holds by then', () => {
    const weapon = { eyestalk: 'arrow', gast: 'glass' };
    for (const type of ['gorgle', 'coilhead', 'twin', 'tyrant', 'devil', 'eyestalk', 'storm', 'warden', 'gast']) {
      G.teleport(...G.Q.caves.hintA.at);
      const b = new HH.Enemy(type, 0, 160, 64, { spawnT: 0 });
      G.ents = [b];
      HH.runFrames(2);
      let hits = 0;
      for (let i = 0; i < 1500 && G.ents.some(e => e.isEnemy && !e.dead && (e.def.boss || e.def.bossPart)); i++) {
        for (const e of G.ents) {
          if (!e.isEnemy || e.dead || !(e.def.boss || e.def.bossPart) || e.inv > 0 || !e.hittable()) continue;
          const w = type === 'gast' ? (e.reel > 0 ? 'glass' : null) : weapon[type];
          const src = w === 'arrow' ? { kind: 'arrow' } : w === 'glass' ? { kind: 'arrow', glass: true } : null;
          if (e.hit(2, 0, 0, w ? 'arrow' : 'sword', src) === 'hit') { hits++; break; }
        }
        HH.runFrames(1);
        G.player.inv = 99; G.s.hp = G.s.maxHp;
      }
      ok(!G.ents.some(e => e.isEnemy && !e.dead && (e.def.boss || e.def.bossPart)), type + ' defeated after ' + hits + ' hits');
    }
    G.teleport(G.Q.start.sx, G.Q.start.sy);
  });

  test('quest solver: all 9 vaults, every location, and the ending are reachable', () => {
    const r = L.solve(Q);
    const missing = r.graph.locs.filter(l => !r.taken.has(l.id)).map(l => l.id + ' needs ' + l.needs.join('+'));
    ok(r.done, 'ending reachable; missing: ' + missing.join(', '));
    eq(missing.length, 0, 'untaken: ' + missing.join(', '));
    for (let n = 1; n <= 9; n++) ok(r.taken.has('vault:' + n), 'vault ' + n);
    eq(r.inv.shards, 9, 'all nine shards');
  });

  test('quest solver: removing a key item breaks progress (the gates are real)', () => {
    for (const item of ['ladder', 'raft', 'bow', 'horn', 'bracer']) {
      const Q2 = JSON.parse(JSON.stringify(Q, (k, v) => v instanceof Set ? [...v] : v));
      Q2.macro = Q.macro;
      for (const def of Object.values(Q2.vaults)) {
        for (const c of Object.values(def.cellars || {})) if (c.item && L.tokens(c.item).includes(item)) c.item = null;
      }
      for (const c of Object.values(Q2.caves)) if (c.item && L.tokens(c.item).includes(item)) c.item = 'heart';
      const r = L.solve(Q2, { noSide: true }); // side gear may open shortcuts, never the only way
      ok(!r.done, 'without ' + item + ' the ending should be out of reach');
    }
  });

  test('summit vault: 8 shards open it, the guardian drops the 9th, the ending saves a Second Quest file', () => {
    HH.quickStart({ slot: 2 });
    const s = G.s;
    HH.saves.slot = 2;
    for (const id of ['bow', 'arrows2', 'sword2']) HH.items.give(id);
    s.shards = 7;
    const [sx, sy] = Q.dungeons[9];
    const enter = () => {
      G.teleport(sx, sy);
      const door = G.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon');
      G.player.x = door.x * 16 + 4; G.player.y = (door.y + 1) * 16; G.player.dir = 'up'; G.ents = [];
      HH.runFrames(30, { up: true }); HH.runFrames(40);
    };
    enter();
    ok(G.area !== 'dungeon', 'turned away with 7 shards');
    s.shards = 8; G.msg = null;
    HH.runFrames(20);
    enter();
    eq(G.area, 'dungeon', 'inside the summit vault');
    // jump to the guardian's room and defeat it
    const room = Object.keys(G.vault.def.rooms).find(k => G.vault.def.rooms[k].boss);
    const [rx, ry] = room.split(',').map(Number);
    G.sx = rx; G.sy = ry; G.player.x = 120; G.player.y = 136;
    G.enterRoom(D.makeRoom(9, rx, ry));
    HH.runFrames(2);
    const boss = G.ents.find(e => e.type === 'gast');
    ok(boss, 'Morrowgast is here');
    boss.die(); HH.runFrames(90);
    const pk = G.ents.find(e => e.vaultItem === 'shard' && !e.dead);
    ok(pk, 'ninth shard dropped');
    G.collect(pk);
    eq(s.shards, 9, 'nine shards');
    for (let i = 0; i < 400 && HH.state !== HH.states.ending; i++) HH.runFrames(1);
    ok(HH.state === HH.states.ending, 'ending state');
    const saved = HH.saves.read(2);
    ok(saved && saved.quest === 2 && saved.wins === 1, 'file 3 is now a Second Quest file: ' + JSON.stringify(saved && { q: saved.quest, w: saved.wins }));
    HH.saves.erase(2);
  });

  test('the guide near the start names the next unfinished vault', () => {
    HH.quickStart();
    const s = G.s;
    s.items.lens = 1; // the first visit hands over the Lore Lens instead
    const ask = () => {
      G.teleport(...G.Q.caves.hintA.at);
      const d = G.doors().find(x => x.ref === 'hintA');
      G.ents = []; G.player.x = d.x * 16; G.player.y = (d.y + 1) * 16; G.player.dir = 'up'; G.player.inv = 99;
      HH.runFrames(30, { up: true }); HH.runFrames(60);
      const text = G.msg ? G.msg.lines.join(' ') : '';
      if (G.area === 'cave') G.exitCave();
      HH.runFrames(40);
      return text;
    };
    ok(/FIRST VAULT/.test(ask()), 'vault 1 hint first');
    s.flags['done:1'] = 1; s.flags['done:2'] = 1;
    ok(/HIGHCRAG/.test(ask()), 'vault 3 hint after two vaults');
    for (let n = 1; n <= 9; n++) s.flags['done:' + n] = 1;
    ok(/WHOLE/.test(ask()), 'closing line after all nine');
  });
}

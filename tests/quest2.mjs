// Second Quest (Phase 7): new vault sites and layouts, moved caves, harder foes, the side quests with new
// people, walk-through walls and the floor hazards (ice, conveyor belts). The route bot walks it too.
import { loadHH, test, eq, ok } from './lib.mjs';
import { makeBot } from './routebot.mjs';

function start(opts) { const HH = loadHH(); HH.quickStart(Object.assign({ quest: 2 }, opts || {})); return HH; }
// walk in through a vault's front door on the overworld
function enterVault(HH, n) {
  const G = HH.game, [sx, sy] = G.Q.dungeons[n];
  G.teleport(sx, sy);
  const door = G.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon');
  G.player.x = door.x * 16 + 4; G.player.y = (door.y + 1) * 16; G.player.dir = 'up'; G.ents = [];
  HH.runFrames(30, { up: true }); HH.runFrames(40);
}
// stand in one vault room with its foes gone
function inRoom(HH, n, x, y) {
  const G = HH.game;
  if (typeof x === 'string') [x, y] = HH.quests.VAULTS_Q2[n].letters[x].split(',').map(Number); // a room by its letter on the vault's map
  [x, y] = HH.dungeon.tableRoom(n, x, y); // rooms as the vault tables draw them
  G.sx = x; G.sy = y; G.enterRoom(HH.dungeon.makeRoom(n, x, y)); HH.runFrames(2);
  G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
}

export async function run() {
  test('second quest: a new file named SEAWARD, or a Second Quest save, plays Quest 2', () => {
    const HH = start(), G = HH.game;
    eq(G.Q.id, 'q2', 'quest id'); ok(G.Q.harder, 'stronger foes');
    eq(HH.saves.questFor({ quest: 2 }).id, 'q2', 'a save with quest 2');
    eq(HH.saves.questFor({ quest: 1 }).id, 'q1', 'a save with quest 1');
    eq(HH.Q2_NAME, 'SEAWARD', 'the special name');
    // a save code carries the quest to another device
    G.s.flags['done:1'] = 1;
    const HH2 = loadHH(), back = HH2.saves.decode(HH.saves.encode(G.s)).save;
    HH2.saves.startFrom(back);
    ok(HH2.game.Q.id === 'q2' && back.flags['done:1'], 'restored from a save code as Quest 2');
  });

  test('second quest: every vault and cave site is new, and no two share a screen', () => {
    const HH = loadHH(), Q1 = HH.quests.q1(), Q2 = HH.quests.q2();
    const used = new Map();
    for (const [id, c] of Object.entries(Q2.caves)) { const k = c.at + ''; ok(!used.has(k), id + ' shares ' + k + ' with ' + used.get(k)); used.set(k, id); }
    for (const [n, at] of Object.entries(Q2.dungeons)) {
      const k = at + ''; ok(!used.has(k), 'vault ' + n + ' shares ' + k + ' with ' + used.get(k)); used.set(k, 'V' + n);
      if (+n <= 9) ok(!Object.values(Q1.dungeons).some(a => a + '' === k), 'vault ' + n + ' moved from its First Quest site');
    }
    let moved = 0;
    for (const [id, c] of Object.entries(Q2.caves)) if (Q1.caves[id] && Q1.caves[id].at + '' !== c.at + '') moved++;
    ok(moved >= 40, 'caves moved: ' + moved);
    // the main items come in a new order, and the final vault's key item moved
    const maj = (Q) => Object.keys(Q.vaults).filter(n => +n <= 9).map(n => Q.vaults[n].major);
    ok(maj(Q2).join() !== maj(Q1).join(), 'vault majors reordered: ' + maj(Q2).join());
    const where = (Q, it) => Object.keys(Q.vaults).find(n => Q.vaults[n].major === it);
    ok(Q2.dungeons[where(Q2, 'arrows2')] + '' !== Q1.dungeons[where(Q1, 'arrows2')] + '', 'glass arrows moved');
    // errands have new people
    for (const ch of Object.keys(Q1.errands)) ok(Q2.errands[ch] && Q2.errands[ch].who !== Q1.errands[ch].who, 'new person for ' + ch);
  });

  test('second quest: 9 vaults and the forge, sane doors, winnable key routes, harder than the first', () => {
    const HH = loadHH(), Q = HH.quests.q2(), L = HH.logic, D = HH.dungeon, Q1 = HH.quests.q1();
    eq(Object.values(Q.vaults).filter(d => !d.side && !d.ruin).length, 9, 'vault count');
    let fakes = 0, hazards = 0, strong = 0, strong1 = 0;
    for (const [n, def] of Object.entries(Q.vaults)) {
      if (def.ruin) continue; // ruins (R1c): tests/ruinsq2.mjs
      for (const [x, y, dir, kind] of def.doors) {
        const [dx, dy] = D.DOOR[dir].d;
        ok(def.rooms[x + ',' + y] && def.rooms[(x + dx) + ',' + (y + dy)], 'vault ' + n + ' door ' + [x, y, dir]);
        if (kind === 'w') fakes++;
      }
      for (const [k, r] of Object.entries(def.rooms)) {
        ok(HH.quests.TEMPLATES[r.t], 'vault ' + n + ' room ' + k + ' template ' + r.t);
        for (const [type, v, c] of r.e || []) { ok(HH.ENEMIES[type], 'vault ' + n + ' enemy ' + type); if (v) strong += c; }
        if (/ice|belt/.test(r.t)) hazards++;
        if (r.boss) ok(HH.ENEMIES[r.boss] && HH.ENEMIES[r.boss].boss, 'vault ' + n + ' boss ' + r.boss);
      }
      if (def.side) continue;
      const plain = L.vault(def), full = L.vault(def, { bombs: true, tok: new Set(Object.values(def.rooms).map(r => r.gate).filter(Boolean)) }); // rooms behind element gates too
      ok(plain.boss, 'vault ' + n + ' boss reachable without bombs');
      ok(plain.items.includes(def.major), 'vault ' + n + ' major reachable without bombs');
      if (!def.final) ok(plain.items.includes('shard'), 'vault ' + n + ' shard');
      eq(full.reach.size, Object.values(def.rooms).filter(r => !r.drop).length, 'vault ' + n + ' every room reachable with bombs (a drop-in room is reached from above)');
    }
    for (const def of Object.values(Q1.vaults)) for (const r of Object.values(def.rooms)) for (const [, v, c] of r.e || []) if (v) strong1 += c;
    ok(fakes >= 9, 'walk-through walls ' + fakes); ok(hazards >= 9, 'hazard rooms ' + hazards);
    ok(strong > strong1 * 1.5, 'strong foes ' + strong + ' vs ' + strong1 + ' in the first quest');
  });

  test('second quest solver: the ending with no side items, every side reward, and the gates are real', () => {
    const HH = loadHH(), L = HH.logic, Q = HH.quests.q2();
    const c = L.check(Q); ok(c.ok, JSON.stringify(c));
    const r = L.solve(Q); eq(r.inv.shards, 9, 'nine shards');
    for (const item of ['ladder', 'raft', 'bow', 'horn', 'bracer', 'arrows2']) {
      const Qx = HH.quests.q2();
      for (const def of Object.values(Qx.vaults)) for (const cl of Object.values(def.cellars || {})) if (cl.item && L.tokens(cl.item).includes(item)) cl.item = null;
      ok(!L.solve(Qx, { noSide: true }).done, 'without ' + item + ' the ending is out of reach');
    }
  });

  test('route bot: walks the Second Quest route and enters every cave and vault', () => {
    const HH = start({ sword: 0 }), G = HH.game;
    G.teleport(G.Q.start.sx, G.Q.start.sy, G.Q.start.x, G.Q.start.y);
    let res;
    try { res = makeBot(HH).run(G.Q); } catch (e) { throw new Error('crash: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' | ')); }
    ok(res.done, 'solver route reaches the ending');
    eq(res.errors.length, 0, res.errors.slice(0, 6).join(' ; '));
    eq(res.stats.vaults, 10 + res.order.filter(o => /^vault:\d+:(bombs|gate|gate:bombs)$/.test(o)).length, 'vault entries (and again with bombs or an element)');
    ok(res.stats.caves >= 38, 'caves entered ' + res.stats.caves);
    eq(res.stats.hops, 0, 'screen hops: ' + res.stats.hopEdges.join(', '));
    eq(res.stats.ruins, 6, 'all six ruins entered (R1c)');
    console.log(`  route bot (Q2): ${res.order.length} stops, ${res.stats.caves} caves, ${res.stats.vaults} vault entries, ${res.stats.ruins} ruins, gates opened ${JSON.stringify(res.stats.gates)}, ${res.stats.frames} frames`);
  });

  test('walk-through walls, conveyor belts and ice in the Roothold and Mire vaults', () => {
    const HH = start(), G = HH.game, p = G.player;
    enterVault(HH, 1);
    eq(G.area, 'dungeon', 'inside the Roothold Vault');
    // the wall toward the hidden room (its letter on the vault's map, 67_vaults_q2.js) is not a wall
    const at = (ch) => HH.dungeon.tableRoom(1, ...HH.quests.VAULTS_Q2[1].letters[ch].split(',').map(Number));
    inRoom(HH, 1, 'K');
    const [ax, ay] = at('K'), [bx, by] = at('J');
    const dir = bx > ax ? 'right' : bx < ax ? 'left' : by > ay ? 'down' : 'up', [tx, ty] = HH.dungeon.DOOR[dir].outer[0];
    ok(G.room.solidAt(tx, ty, p) === false || !HH.world.tt(G.room.get(tx, ty)).solid, 'the doorway tile is not solid');
    ok(HH.world.tt(G.room.get(tx, ty)).k === 'wall', 'and looks like wall');
    [p.x, p.y] = { up: [112, 40], down: [112, 120], left: [36, 80], right: [200, 80] }[dir]; p.dir = dir;
    for (let i = 0; i < 120 && G.room.rx + ',' + G.room.ry !== bx + ',' + by; i++) HH.runFrames(1, { [dir]: true });
    for (let i = 0; i < 60 && G.scroll; i++) HH.runFrames(1);
    eq(G.room.rx + ',' + G.room.ry, bx + ',' + by, 'walked through into the hidden room');
    // a belt carries the hero east
    inRoom(HH, 1, 'C');
    p.x = 64; p.y = 40; HH.runFrames(1);
    const x0 = p.x; HH.runFrames(30);
    ok(p.x - x0 > 10, 'carried ' + (p.x - x0) + 'px by the belt');
    // a hop clears the belt
    p.x = 64; p.y = 40; HH.runFrames(1); p.jumpT = 20;
    const x3 = p.x; HH.runFrames(10);
    ok(Math.abs(p.x - x3) < 0.5, 'mid-hop, the belt does not carry the hero');
    // ice: let go and keep sliding
    enterVault(HH, 2);
    inRoom(HH, 2, 'F');
    p.x = 48; p.y = 104; HH.runFrames(1);
    HH.runFrames(24, { right: true });
    const x1 = p.x; HH.runFrames(20);
    ok(p.x - x1 > 4, 'slid ' + (p.x - x1).toFixed(1) + 'px after letting go on ice');
    inRoom(HH, 2, 'C'); p.x = 48; p.y = 136; HH.runFrames(1);
    HH.runFrames(24, { right: true }); const x2 = p.x; HH.runFrames(20);
    ok(Math.abs(p.x - x2) < 0.5, 'no sliding on plain floor');
  });

  test('every boss, in its stronger Second Quest form, can be defeated', () => {
    const HH = start(), G = HH.game;
    const weapon = { eyestalk: 'arrow', gast: 'glass' };
    for (const type of ['gorgle', 'coilhead', 'twin', 'tyrant', 'devil', 'eyestalk', 'storm', 'warden', 'gast']) {
      G.teleport(...G.Q.caves.hintA.at);
      G.ents = [new HH.Enemy(type, 1, 160, 64, { spawnT: 0 })];
      HH.runFrames(2);
      for (let i = 0; i < 2500 && G.ents.some(e => e.isEnemy && !e.dead && (e.def.boss || e.def.bossPart)); i++) {
        for (const e of G.ents) {
          if (!e.isEnemy || e.dead || !(e.def.boss || e.def.bossPart) || e.inv > 0 || !e.hittable()) continue;
          const w = type === 'gast' ? (e.reel > 0 ? 'glass' : null) : weapon[type];
          const src = w === 'arrow' ? { kind: 'arrow' } : w === 'glass' ? { kind: 'arrow', glass: true } : null;
          if (e.hit(2, 0, 0, w ? 'arrow' : 'sword', src) === 'hit') break;
        }
        HH.runFrames(1); G.player.inv = 99; G.s.hp = G.s.maxHp;
      }
      ok(!G.ents.some(e => e.isEnemy && !e.dead && (e.def.boss || e.def.bossPart)), type + ' (strong) defeated');
    }
  });

  test('crown vault: 8 shards open it, the guardian drops the 9th, and the ending says both quests are done', () => {
    const HH = start({ slot: 2 }), G = HH.game, s = G.s, D = HH.dungeon;
    HH.saves.slot = 2;
    for (const id of ['bow', 'arrows2', 'sword2']) HH.items.give(id);
    s.shards = 7; enterVault(HH, 9);
    ok(G.area !== 'dungeon', 'turned away with 7 shards');
    s.shards = 8; G.msg = null; HH.runFrames(20);
    enterVault(HH, 9);
    eq(G.area, 'dungeon', 'inside the Crown Vault');
    const room = Object.keys(G.vault.def.rooms).find(k => G.vault.def.rooms[k].boss);
    const [rx, ry] = room.split(',').map(Number);
    G.sx = rx; G.sy = ry; G.player.x = 120; G.player.y = 136;
    G.enterRoom(D.makeRoom(9, rx, ry)); HH.runFrames(2);
    const boss = G.ents.find(e => e.type === 'gast');
    ok(boss && boss.v === 1, 'a strong Morrowgast');
    boss.die(); HH.runFrames(90);
    const pk = G.ents.find(e => e.vaultItem === 'shard' && !e.dead);
    ok(pk, 'ninth shard'); G.collect(pk);
    for (let i = 0; i < 400 && HH.state !== HH.states.ending; i++) HH.runFrames(1);
    ok(HH.state === HH.states.ending, 'ending');
    ok(/BOTH QUESTS/.test(HH.state.next), 'both quests done');
    const saved = HH.saves.read(2);
    ok(saved && saved.quest === 2 && saved.wins === 1, 'stays a Second Quest file with the win');
    HH.saves.erase(2);
  });

  test('second quest guide names the next unfinished vault', () => {
    const HH = start(), G = HH.game, s = G.s;
    s.items.lens = 1;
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
    ok(/CRAGSPIRE/.test(ask()), 'vault 3 hint after two vaults');
  });
}

// Phase 4 tests: room templates, vault key logic, and a scripted walk through Vault 1.
import { loadHH, test, eq, ok } from './lib.mjs';

// Key-logic solver for one vault: can the hero reach the boss and the shard from the entry,
// never needing a key that sits behind the door it opens? Bombable doors assume bombs.
export function solveVault(HH, def) {
  const D = HH.dungeon;
  const table = D.doorTable(def);
  const opened = new Set();
  const got = new Set();
  let keys = 0;
  const reach = new Set([def.entry.join(',')]);
  let progress = true;
  while (progress) {
    progress = false;
    // flood through open doors
    const q = [...reach];
    while (q.length) {
      const k = q.pop();
      const [x, y] = k.split(',').map(Number);
      for (const dir of D.DIRS) {
        const kind = table[k + ',' + dir];
        if (!kind) continue;
        const [dx, dy] = D.DOOR[dir].d;
        const nk = (x + dx) + ',' + (y + dy);
        if (!def.rooms[nk]) continue;
        const dk = D.doorKey(0, x, y, dir);
        if (kind === 'k' && !opened.has(dk)) continue;
        if (!reach.has(nk)) { reach.add(nk); q.push(nk); progress = true; }
      }
    }
    for (const k of reach) {
      const r = def.rooms[k];
      if (r.item === 'key' && !got.has(k)) { got.add(k); keys++; progress = true; }
    }
    // open one locked door adjacent to a reached room
    if (keys > 0) {
      outer: for (const k of reach) {
        const [x, y] = k.split(',').map(Number);
        for (const dir of D.DIRS) {
          if (table[k + ',' + dir] !== 'k') continue;
          const dk = D.doorKey(0, x, y, dir);
          if (opened.has(dk)) continue;
          opened.add(dk); keys--; progress = true; break outer;
        }
      }
    }
  }
  const boss = Object.keys(def.rooms).find(k => def.rooms[k].boss);
  const shard = Object.keys(def.rooms).find(k => def.rooms[k].item === 'shard');
  const major = Object.keys(def.rooms).some(k => reach.has(k) && (def.rooms[k].item === def.major || (def.rooms[k].cellar && def.cellars[def.rooms[k].cellar].item === def.major)));
  return { boss: reach.has(boss), shard: reach.has(shard), major, rooms: reach.size, total: Object.keys(def.rooms).length };
}

export async function run() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, D = HH.dungeon, QS = HH.quests;

  test('room templates are 12x7 and keep doorways open', () => {
    for (const [name, t] of Object.entries(QS.TEMPLATES)) {
      eq(t.length, 7, name + ' rows');
      for (const row of t) eq(row.length, 12, name + ' width');
      const open = (r, c) => t[r][c] === '_';
      ok(open(0, 5) && open(0, 6) && open(6, 5) && open(6, 6) && open(3, 0) && open(3, 11), name + ' doorway tiles');
    }
    ok(Object.keys(QS.TEMPLATES).length >= 20, 'at least 20 templates');
  });

  test('vault 1 doors join existing rooms and its key logic is sound', () => {
    const def = G.Q.vaults[1];
    for (const [x, y, dir] of def.doors) {
      const [dx, dy] = D.DOOR[dir].d;
      ok(def.rooms[x + ',' + y] && def.rooms[(x + dx) + ',' + (y + dy)], 'door ' + [x, y, dir]);
    }
    const r = solveVault(HH, def);
    ok(r.boss && r.shard && r.major, 'solver ' + JSON.stringify(r));
    eq(r.rooms, r.total, 'all rooms reachable');
  });

  test('vault 1 walkthrough: enter, keys, locked door, push puzzle, cellar item, boss, shard', () => {
    const s = G.s;
    const killAll = () => { for (const e of G.ents) if (e.isEnemy && !e.dead && !e.def.trap) e.die(); HH.runFrames(3); };
    const go = (dir) => {
      const p = G.player;
      const target = { up: [120, -8], down: [120, 168], left: [-8, 80], right: [248, 80] }[dir];
      p.x = target[0] - (dir === 'left' ? -4 : dir === 'right' ? 4 : 0); p.y = target[1] - (dir === 'up' ? -4 : dir === 'down' ? 4 : 0);
      p.state = 'walk'; p.kb = null;
      HH.runFrames(2, { [dir]: true });
      for (let i = 0; i < 90 && G.scroll; i++) HH.runFrames(1);
      HH.runFrames(2);
    };
    const pick = (kind) => { const pk = G.ents.find(e => e.vaultItem === kind && !e.dead); ok(pk, 'pickup ' + kind + ' in room ' + G.sx + ',' + G.sy); G.collect(pk); HH.runFrames(70); };
    // enter from the overworld door
    const [sx, sy] = G.Q.dungeons[1];
    G.teleport(sx, sy);
    const door = G.ow.get(sx, sy).info.doors.find(d => d.kind === 'dungeon');
    G.player.x = door.x * 16 + 4; G.player.y = (door.y + 1) * 16; G.player.dir = 'up'; G.ents = [];
    HH.runFrames(30, { up: true }); HH.runFrames(40);
    eq(G.area, 'dungeon', 'inside the vault');
    // the vault lies under the map now: rooms are named by their letters on the vault's map (65_vaults_q1.js)
    const V = G.Q.vaults[1], R = (ch) => V.under.remap[QS.VAULTS_Q1[1].letters[ch]];
    const dirTo = (a, b) => { const [ax, ay] = a.split(',').map(Number), [bx, by] = b.split(',').map(Number); return bx > ax ? 'right' : bx < ax ? 'left' : by > ay ? 'down' : 'up'; };
    const to = (k) => { go(dirTo(G.sx + ',' + G.sy, R(k))); eq(G.sx + ',' + G.sy, R(k), 'room ' + k); };
    const NEAR = { up: [112, 40, 'up'], down: [112, 120, 'down'], left: [36, 72, 'left'], right: [204, 72, 'right'] };
    const inner = (dir) => G.room.get(...D.DOOR[dir].inner[0]);
    const unlockTo = (k) => { const dir = dirTo(G.sx + ',' + G.sy, R(k)), [x, y] = NEAR[dir]; G.player.x = x; G.player.y = y; G.player.dir = dir; HH.runFrames(20, { [dir]: true }); return dir; };
    eq(G.sx + ',' + G.sy, R('E'), 'entry room');
    to('B');
    killAll();
    to('A');
    killAll(); pick('key');
    eq(s.keys[1], 1, 'one key');
    to('B');
    // the locked door toward the compass: walk into it
    const d1 = unlockTo('C');
    eq(inner(d1), '_', 'unlocked');
    eq(s.keys[1], 0, 'key used');
    to('C');
    pick('compass'); ok(s.flags['compass:1'], 'compass');
    { // the compass marks the guardian until it is beaten
      const bk = Object.keys(V.rooms).find(k => V.rooms[k].boss);
      ok(G.compassMarks(1, bk), 'guardian marked'); s.flags['boss:1:' + bk] = 1; ok(!G.compassMarks(1, bk), 'mark gone once beaten'); delete s.flags['boss:1:' + bk];
    }
    to('G');
    killAll();
    // push the block at (8,5) downward: stand above it
    G.player.x = 128; G.player.y = 64; G.player.dir = 'down'; G.player.state = 'walk';
    HH.runFrames(40, { down: true }); HH.runFrames(30);
    eq(G.room.get(12, 3), 's', 'stairs revealed');
    // take the stairs to the cellar
    G.player.x = 12 * 16; G.player.y = 3 * 16 + 16; G.player.dir = 'up';
    HH.runFrames(16, { up: true }); HH.runFrames(40);
    eq(G.room.kind, 'cellar', 'in the cellar');
    // the Wingstone lies in the big chest; the big key is won from the champion (minis.mjs)
    s.flags['bk:1'] = 1;
    G.player.x = 128; G.player.y = 80; G.player.dir = 'right'; HH.runFrames(30, { right: true }); G.msg = null; HH.runFrames(70); G.msg = null;
    ok(s.got['vi:1:cellar:c1'], 'the big chest opens');
    eq(s.items.boom, 1, 'Wingstone found');
    G.player.x = 4 * 16; G.player.y = 5 * 16; G.player.dir = 'left';
    HH.runFrames(16, { left: true }); HH.runFrames(40);
    eq(G.room.kind, 'dungeon', 'back upstairs');
    to('C'); to('B'); to('A'); to('D');
    killAll(); pick('map'); ok(s.flags['map:1'], 'map');
    to('F'); // the Kobold Chief's room seals behind the hero
    HH.runFrames(30); killAll(); HH.runFrames(30); G.msg = null;
    to('I');
    killAll(); pick('bombs4');
    to('H');
    killAll(); pick('key'); eq(s.keys[1], 1);
    to('I');
    const d2 = unlockTo('J');
    eq(inner(d2), '_', 'second lock opened');
    to('J');
    // with no input the hero is dragged in past the doorway, then every door seals (the unlocked one
    // too; a hidden cracked wall stays a wall). Clearing the room opens them again.
    HH.runFrames(30);
    const f1 = G.player.feet(); ok(f1.x >= 34 && f1.x + f1.w <= 222 && f1.y >= 34 && f1.y + f1.h <= 142, 'pulled inside');
    const doors = Object.entries(G.room.doors);
    ok(doors.some(([, d]) => d.kind === 'b' && !d.open), 'the room has a cracked wall');
    for (const [dir, d] of doors) eq(inner(dir), d.kind === 'b' && !d.open ? '%' : '|', dir + ' door sealed (' + d.kind + ')');
    killAll(); HH.runFrames(3);
    for (const [dir, d] of doors) eq(inner(dir), d.open ? '_' : d.kind === 'K' ? '\u2261' : d.kind === 'b' ? '%' : '_', dir + ' door reopened (' + d.kind + ')');
    // the gold door to the guardian takes the big key
    const d3 = unlockTo('M');
    eq(inner(d3), '_', 'gold door opened');
    to('M');
    const boss = G.ents.find(e => e.type === 'gorgle');
    ok(boss, 'Gorgle is here');
    G.player.x = 120; G.player.y = 100; HH.runFrames(3);
    const maxHp = s.maxHp;
    boss.die(); HH.runFrames(60);
    pick('container');
    eq(s.maxHp, maxHp + 16, 'heartstone');
    eq(inner(dirTo(G.sx + ',' + G.sy, R('S'))), '_', 'boss door open');
    to('S');
    pick('shard');
    // wait for the trip outside; stop as soon as the hero is out (enemies there could knock them back in)
    for (let i = 0; i < 300 && G.area !== 'ow'; i++) HH.runFrames(1);
    eq(s.shards, 1, 'shard');
    ok(s.flags['done:1'], 'vault done');
    eq(G.area, 'ow', 'returned outside');
  });

  test('vault doors and items persist; the vault map shows rooms', () => {
    const s = G.s, R = (ch) => G.Q.vaults[1].under.remap[QS.VAULTS_Q1[1].letters[ch]];
    const [ax, ay] = R('I').split(',').map(Number), [bx, by] = R('J').split(',').map(Number);
    const dir = bx > ax ? 'right' : bx < ax ? 'left' : by > ay ? 'down' : 'up';
    ok(s.flags[D.doorKey(1, ax, ay, dir)], 'unlocked door saved');
    ok(s.got['vi:1:' + R('A')], 'key room remembered');
    ok(Object.keys(s.visited).some(k => k.startsWith('v1:')), 'vault rooms visited');
  });

  test('bosses: each of the three can be defeated with the sword', () => {
    for (const type of ['gorgle', 'coilhead', 'twin']) {
      const b = new HH.Enemy(type, 0, 160, 64, { spawnT: 0 });
      G.ents = [b];
      HH.runFrames(2);
      let hits = 0;
      for (let i = 0; i < 400 && G.ents.some(e => e.isEnemy && !e.dead && (e.def.boss || e.def.bossPart)); i++) {
        const t = G.ents.find(e => e.isEnemy && !e.dead && e.hittable() && (e.def.boss || e.def.bossPart) && e.inv <= 0 && e.hit(1, 0, 0, 'sword') === 'hit');
        if (t) hits++;
        HH.runFrames(1);
        G.player.inv = 99; G.s.hp = G.s.maxHp;
      }
      ok(!G.ents.some(e => e.isEnemy && !e.dead && (e.def.boss || e.def.bossPart)), type + ' defeated after ' + hits + ' hits');
    }
  });
}

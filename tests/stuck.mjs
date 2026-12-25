// Regression tests: the hero must never end up inside a solid tile (shutters, pushed blocks).
import { loadHH, test, ok, eq } from './lib.mjs';

export async function run() {
  const HH = loadHH();
  HH.quickStart();
  const G = HH.game, D = HH.dungeon;
  const free = () => !G.player.blocked(G.room, G.player.x, G.player.y);
  const canMove = () => {
    for (const dir of ['left', 'right', 'up', 'down']) {
      const x = G.player.x, y = G.player.y;
      HH.runFrames(6, { [dir]: true });
      if (G.player.x !== x || G.player.y !== y) return true;
    }
    return false;
  };
  // Vault 1 rooms by their letter on its map (65_vaults_q1.js): F the open centre, G the push room, B the pillared hub, C an empty room
  const at = (ch) => HH.quests.VAULTS_Q1[1].letters[ch].split(",").map(Number);
  const room = (n, x, y, px, py) => { D.open(n, { sx: 5, sy: 3, x: 128, y: 80 }); [x, y] = D.tableRoom(n, x, y); G.sx = x; G.sy = y; G.player.x = px; G.player.y = py; G.ents = []; G.enterRoom(D.makeRoom(n, x, y)); G.msg = null; G.transition = null; G.timers = []; };

  for (const [dir, px, py] of [['up', 120, 140], ['down', 120, 20], ['left', 220, 72], ['right', 20, 72]]) {
    test('shutters never close on the hero entering ' + dir + 'ward, at any speed step', () => {
      for (let off = 0; off < 3; off++) {
        room(1, ...at("F"), px, py);
        G.room.rdef = Object.assign({}, G.room.rdef, { shut: ['up', 'down', 'left', 'right'] });
        for (const d of ['up', 'down', 'left', 'right']) { G.room.doors[d] = { kind: 'o' }; D.paintDoor(G.room, d, '_', '_'); }
        G.room.pendingShut = true;
        G.player.x += dir === 'left' ? -off * 0.5 : dir === 'right' ? off * 0.5 : 0;
        G.player.y += dir === 'up' ? -off * 0.5 : dir === 'down' ? off * 0.5 : 0;
        G.ents = [new HH.Enemy('bone', 0, 120, 80, { spawnT: 0 })];
        for (let i = 0; i < 40 && G.room.pendingShut; i++) { HH.runFrames(1, { [dir]: true }); G.player.inv = 99; }
        ok(!G.room.pendingShut, 'shutters closed');
        ok(free(), 'hero is not inside a shutter at ' + G.player.x + ',' + G.player.y);
        ok(canMove(), 'hero can still move');
      }
    });
  }

  for (const [dir, px, py] of [['up', 120, 140], ['down', 120, 20], ['left', 220, 72], ['right', 20, 72]]) {
    test('a sealing room drags the hero in from the ' + dir + ' doorway with no input', () => {
      room(1, ...at("F"), px, py);
      G.room.rdef = Object.assign({}, G.room.rdef, { shut: ['up', 'down', 'left', 'right'] });
      for (const d of ['up', 'down', 'left', 'right']) { G.room.doors[d] = { kind: 'o' }; D.paintDoor(G.room, d, '_', '_'); }
      G.room.pendingShut = true;
      G.ents = [new HH.Enemy('bone', 0, 120, 80, { spawnT: 0 })];
      const x0 = G.player.x, y0 = G.player.y;
      for (let i = 0; i < 30 && G.room.pendingShut; i++) { HH.runFrames(1); G.player.inv = 99; }
      ok(!G.room.pendingShut, 'shutters closed');
      const moved = { up: y0 - G.player.y, down: G.player.y - y0, left: x0 - G.player.x, right: G.player.x - x0 }[dir];
      ok(moved > 4 && moved < 24, 'dragged ' + moved + ' px into the room');
      ok(free(), 'hero is not inside a shutter'); ok(canMove(), 'hero can move again');
    });
  }

  test('pushing the vault block never leaves the hero inside it', () => {
    room(1, ...at("G"), 8 * 16, 6 * 16);
    const [bx, by] = G.room.rdef.push;
    G.player.x = bx * 16; G.player.y = (by + 1) * 16; G.player.dir = 'up';
    for (let i = 0; i < 90; i++) { HH.runFrames(1, { up: true }); G.player.inv = 99; ok(free(), 'frame ' + i + ' hero at ' + G.player.x + ',' + G.player.y + ' overlaps a solid tile'); }
    ok(G.s.flags['vp:' + D.key(G.room)], 'block pushed');
    ok(canMove(), 'hero can still move');
  });

  test('pushing a grave on the overworld never leaves the hero inside it', () => {
    const d = G.Q.caves.blade3;
    G.teleport(d.at[0], d.at[1]);
    const door = G.doors().find(x => x.ref === 'blade3');
    G.ents = [];
    G.player.x = door.x * 16; G.player.y = (door.y + 1) * 16; G.player.dir = 'up';
    for (let i = 0; i < 60; i++) { HH.runFrames(1, { up: true }); G.player.inv = 99; if (G.area !== 'ow') break; ok(free(), 'frame ' + i + ' overlaps'); }
  });

  test('safety net: a hero caught inside a wall can walk out of it', () => {
    room(1, ...at("B"), 120, 80);
    G.room.set(7, 5, 'B'); G.room.set(8, 5, 'B');
    G.player.x = 120; G.player.y = 74; G.ents = []; G.player.inv = 99;
    ok(!free(), 'starts overlapping');
    HH.runFrames(12, { down: true });
    ok(free(), 'walked out to ' + G.player.y);
  });

  test('sword swing covers the next tile, forgiving an enemy off the hero row or column', () => {
    room(1, ...at("C"), 112, 80); // an empty vault room: no terrain nudges the test enemies
    const tryHit = (dir, ex, ey, type = 'spid') => {
      G.ents = [];
      const e = new HH.Enemy(type, 0, ex, ey, { spawnT: 0 });
      e.update = () => {}; e.x = ex; e.y = ey; G.ents.push(e); // walkers snap to the grid on creation; place exactly
      e.type = 'plain'; // the bare 12 px box: no drawn-shape growth (see the next test)
      const p = G.player; p.x = 112; p.y = 80; p.dir = dir; p.state = 'walk'; p.inv = 99; G.s.hp = G.s.maxHp - 16; // no sword beam
      HH.runFrames(2);
      p.startAttack();
      const hp = e.hp;
      for (let i = 0; i < 12; i++) HH.runFrames(1);
      return e.hp < hp || e.dead;
    };
    for (const [dir, dx, dy] of [['right', 16, 0], ['left', -16, 0], ['up', 0, -16], ['down', 0, 16]]) {
      for (const reach of [1, 1.25]) for (const off of [-10, -6, 0, 6, 10]) {
        const ex = 112 + dx * reach + (dx ? 0 : off), ey = 80 + dy * reach + (dy ? 0 : off);
        ok(tryHit(dir, ex, ey), dir + ' swing misses an enemy ' + reach + ' tiles ahead, ' + off + 'px off line');
      }
      const v = !dx; // up and down reach 25 px (1.56 tiles), left and right 21 px (1.3 tiles)
      if (v) for (const off of [-6, 0, 6]) ok(tryHit(dir, 112 + off, 80 + dy * 1.5), dir + ' swing misses an enemy 1.5 tiles ahead, ' + off + 'px off line');
      for (const far of v ? [1.625, 2.2] : [1.375, 2.2]) ok(!tryHit(dir, 112 + dx * far, 80 + dy * far), dir + ' swing should not reach ' + far + ' tiles');
    }
  });

  test('sword swing: left-handed in every facing (one stroke turned, starting on the hero\'s left)', () => {
    HH.quickStart();
    const p = HH.game.player, A = {};
    for (const t of [1, 2, 3, 4, 8]) {
      for (const d of ['down', 'up', 'right', 'left']) { p.dir = d; p.timer = t; A[d] = p.swingAngle(); }
      const n = (x) => ((x % 360) + 540) % 360 - 180; // degrees, folded to -180..180
      eq(n(A.up - A.down), -180, 'north = south turned 180 (t ' + t + ')');
      eq(n(A.right - A.down), -90, 'east = south turned -90 (t ' + t + ')');
      eq(n(A.left - A.down), 90, 'west = south turned +90 (t ' + t + ')');
    }
    for (const d of ['down', 'up', 'right', 'left']) { p.dir = d; p.timer = 99; eq(((p.swingAngle() - { up: -90, right: 0, down: 90, left: 180 }[d]) % 360 + 360) % 360, 0, d + ' ends on the facing'); }
  });

  test('sword: foes can be struck where they are drawn (tall and floating ones, the Coilsnake head, Spitcrab claws)', () => {
    room(1, ...at("C"), 112, 80);
    const tryHit = (dir, d, type, face = 'down') => {
      G.ents = [];
      const [dx, dy] = HH.DIRS[dir], ex = 112 + dx * d, ey = 80 + dy * d;
      const e = new HH.Enemy(type, 0, ex, ey, { spawnT: 0 });
      e.update = () => {}; e.x = ex; e.y = ey; e.dir = face; G.ents.push(e);
      const p = G.player; p.x = 112; p.y = 80; p.dir = dir; p.state = 'walk'; p.inv = 99; G.s.hp = G.s.maxHp - 16;
      HH.runFrames(2); p.startAttack();
      const hp = e.hp;
      for (let i = 0; i < 12; i++) HH.runFrames(1);
      return e.hp < hp || e.dead;
    };
    for (const type of ['bone', 'bat', 'wraith', 'twinhead']) {
      const k = 2 - HH.swordShape({ type, dir: 'down' })[1];
      ok(k > 2, type + ' has a taller sword target');
      ok(tryHit('down', 24 + k, type), type + ': a down swing reaches its head ' + (24 + k) + ' px below');
      ok(!tryHit('down', 26 + k, type), type + ': not past its head');
      ok(!tryHit('up', 28, type), type + ': no extra reach upward (its head is on the far side)');
      ok(!tryHit('right', 25, type), type + ': at most a little extra reach sideways');
    }
    // a Coilsnake slithering at the hero leads with its head, 7 px past its tile
    ok(tryHit('right', 29, 'snake', 'left'), 'snake: a right swing reaches the head of a snake coming left, 29 px away');
    ok(!tryHit('right', 31, 'snake', 'left'), 'snake: not past its head');
    ok(tryHit('right', 24, 'snake', 'right') && !tryHit('right', 26, 'snake', 'right'), 'snake heading away: only its tail, 4 px past its box, is in reach');
    ok(tryHit('left', 29, 'snake', 'right'), 'snake: a left swing reaches the head of a snake coming right');
    // Spitcrab claws stick out 3 px either side
    ok(tryHit('right', 23, 'crab', 'down'), 'crab: a right swing reaches its claw 23 px away');
    ok(!tryHit('right', 25, 'crab', 'down'), 'crab: not past its claw');
    // contact damage still uses the plain box: a live bat 16 px below, whose raised sword target
    // overlaps the hero, does not hurt him
    G.ents = [];
    const e = new HH.Enemy('bat', 0, 112, 96, { spawnT: 0 }); e.x = 112; e.y = 96; G.ents.push(e);
    const p = G.player; p.x = 112; p.y = 80; p.inv = 0; p.state = 'walk'; const hp = G.s.hp = G.s.maxHp;
    ok(HH.overlap(HH.swordTarget(e), p.hitbox()) && !HH.overlap(e.box(), p.hitbox()), 'set-up: only the sword target overlaps');
    HH.runFrames(1); eq(G.s.hp, hp, 'no contact damage from the taller sword target');
  });

  test('a stunned enemy does no harm (contact, grab, swallow, jinx) and the hero walks through it', () => {
    for (const type of ['bone', 'tusk', 'gulper', 'boing', 'grasp', 'wraith']) {
      if (type === 'grasp') room(1, ...at("B"), 112, 80); else { G.teleport(...G.Q.caves.hintA.at, 112, 80); for (let x = 1; x < 15; x++) for (const y of [5, 6]) G.room.set(x, y, '.'); } // an open lane east
      const e = new HH.Enemy(type, 1, 128, 80, { spawnT: 0 });
      G.ents = [e]; e.hidden = false; e.harmless = false; e.stun = 200;
      const p = G.player; p.x = 112; p.y = 80; p.inv = 0; p.kb = null; p.state = 'walk'; p.jinx = 0;
      const hp = G.s.hp = G.s.maxHp - 16, area = G.area;
      for (let i = 0; i < 30; i++) HH.runFrames(1, { right: true });
      ok(G.s.hp === hp, type + ': stunned enemy hurt the hero');
      ok(p.x > 140, type + ': hero should walk through a stunned enemy (x=' + p.x + ')');
      ok(!p.jinx && !p.hiddenIn && G.area === area && !G.transition, type + ': stunned enemy still grabbed, swallowed or jinxed');
    }
    G.transition = null;
  });
}

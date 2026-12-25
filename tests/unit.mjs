// Unit tests: PRNG, codes, collision, movement.
import { loadHH, test, eq, ok } from './lib.mjs';

export function runUnit() {
  const HH = loadHH();

  test('prng deterministic', () => {
    const a = HH.rng(12345), b = HH.rng(12345);
    for (let i = 0; i < 1000; i++) eq(a(), b(), 'seq ' + i);
    const r = HH.rng(1);
    const seq = [r.int(1000), r.int(1000), r.int(1000)].join(',');
    eq(seq, '627,2,527', 'known values for seed 1');
  });
  test('prng shuffle stable', () => {
    const x = HH.rng(99).shuffle([1, 2, 3, 4, 5, 6, 7, 8]).join('');
    const y = HH.rng(99).shuffle([1, 2, 3, 4, 5, 6, 7, 8]).join('');
    eq(x, y);
  });
  test('hash stable', () => { eq(HH.hash('hollow'), HH.hash('hollow')); ok(HH.hash('a') !== HH.hash('b')); });
  test('b64 roundtrip', () => {
    for (let n = 0; n < 40; n++) {
      const bytes = Array.from({ length: n }, (_, i) => (i * 37 + n) & 255);
      eq(HH.b64dec(HH.b64enc(bytes)).join(','), bytes.join(','), 'len ' + n);
    }
  });
  test('utf8 roundtrip', () => { eq(HH.unutf8(HH.utf8('Wren é')), 'Wren é'); });

  test('room collision', () => {
    const rows = [];
    for (let y = 0; y < 11; y++) rows.push(y === 5 ? '......TT........' : '................');
    const room = new HH.world.Room(rows, HH.gfx.BIOMES.meadow);
    ok(room.solidAt(6, 5), 'tree solid');
    ok(!room.solidAt(5, 5), 'ground open');
    ok(HH.world.boxSolid(room, 90, 80, 8, 8), 'box hits tree');
    ok(!HH.world.boxSolid(room, 0, 0, 16, 16), 'box clear');
  });

  test('player grid snap and wall stop', () => {
    const rows = [];
    for (let y = 0; y < 11; y++) rows.push(y === 5 ? '..........T.....' : '................');
    const room = new HH.world.Room(rows, HH.gfx.BIOMES.meadow);
    const p = new HH.Player(32, 83);
    for (let i = 0; i < 200; i++) p.walk(room, 1, 0);
    eq(p.y % 8, 0, 'y snapped to half tile');
    ok(p.x <= 146 && p.x >= 140, 'stopped at tree, x=' + p.x);
    // walking up from off-grid x aligns x first
    const q = new HH.Player(37, 120);
    q.walk(room, 0, -1);
    eq(q.y, 120, 'aligns before moving');
    for (let i = 0; i < 5; i++) q.walk(room, 0, -1);
    eq(q.x % 8, 0, 'x aligned');
  });

  test('passage forgiveness slides into a 1-tile gap', () => {
    // wall across row 4 with a single gap at column 7 (x 112..127)
    const rows = [];
    for (let y = 0; y < 11; y++) rows.push(y === 4 ? 'TTTTTTT.TTTTTTTT' : '................');
    const room = new HH.world.Room(rows, HH.gfx.BIOMES.meadow);
    for (const off of [-8, -6, -3, 3, 6, 8]) {
      const p = new HH.Player(112 + off, 96);
      for (let i = 0; i < 60; i++) p.walk(room, 0, -1);
      ok(p.y < 56, 'passed gap from offset ' + off + ' (y=' + p.y + ', x=' + p.x + ')');
    }
    // far off: no slide, hero stays against the wall
    const q = new HH.Player(112 + 16, 96);
    for (let i = 0; i < 60; i++) q.walk(room, 0, -1);
    ok(q.y >= 72 && q.x === 128, 'no slide from a full tile away');
  });

  test('horizontal passage forgiveness', () => {
    const rows = [];
    for (let y = 0; y < 11; y++) rows.push(y === 5 ? '................' : '......T.........');
    const room = new HH.world.Room(rows, HH.gfx.BIOMES.meadow);
    for (const y0 of [85, 90, 70, 83]) {
      const p = new HH.Player(48, y0);
      for (let i = 0; i < 60; i++) p.walk(room, 1, 0);
      ok(p.x > 120, 'passed horizontal gap from y=' + y0 + ', x=' + p.x);
    }
    const q = new HH.Player(48, 64); // sprite entirely above the gap: no slide
    for (let i = 0; i < 60; i++) q.walk(room, 1, 0);
    ok(q.x < 90, 'no slide when not overlapping the gap');
  });

  test('player speed 1.5px/frame', () => {
    const room = new HH.world.Room(Array(11).fill('................'), HH.gfx.BIOMES.meadow);
    const p = new HH.Player(32, 80);
    for (let i = 0; i < 10; i++) p.walk(room, 1, 0);
    eq(p.x, 47, 'moved 15px');
  });

  test('FREE movement: a stick walks at its own angle and tilt; keys stay 8-way; the option has three settings', () => {
    const I = HH.input, G = HH.game;
    const open = () => new HH.world.Room(Array(11).fill('................'), HH.gfx.BIOMES.meadow);
    // the tilt: nothing in the dead zone, 0.45 just past it, 1 when pushed most of the way
    eq(I.tilt(0.2, 0, 0.25, 0.8), null, 'dead zone');
    ok(Math.abs(Math.hypot(...Object.values(I.tilt(0.26, 0, 0.25, 0.8))) - 0.46) < 0.02, 'a light tilt is slow');
    const full = I.tilt(0.6, 0.6, 0.25, 0.8);
    ok(Math.abs(Math.hypot(full.x, full.y) - 1) < 1e-9 && Math.abs(full.x - full.y) < 1e-9, 'pushed: full length, its own angle');
    G.diagonal = true; G.freeMove = true;
    // 30 degrees below right: the hero goes that way, at full speed, and faces right
    const a = Math.PI / 6, p = new HH.Player(32, 32), r = open();
    for (let i = 0; i < 40; i++) p.walk(r, Math.cos(a), Math.sin(a));
    ok(Math.abs(Math.atan2(p.y - 32, p.x - 32) - a) < 0.02, 'its own angle: ' + (Math.atan2(p.y - 32, p.x - 32) * 180 / Math.PI).toFixed(1));
    ok(Math.abs(Math.hypot(p.x - 32, p.y - 32) - 60) < 1, 'full speed');
    eq(p.dir, 'right', 'faces the stronger way');
    // a light tilt walks slower
    const q = new HH.Player(32, 32); for (let i = 0; i < 40; i++) q.walk(r, 0.5, 0);
    eq(q.x, 62, 'half speed at half length');
    // near 45 degrees the facing holds
    const f = new HH.Player(64, 64); f.dir = 'up';
    f.walk(r, 0.71, -0.69); eq(f.dir, 'up', 'a near-even slant keeps the facing');
    f.walk(r, 0.9, -0.3); eq(f.dir, 'right', 'a clear lean turns it');
    // I.move: the stick in FREE, the keys otherwise
    I.padVec = { x: 0.8, y: 0.6 }; eq(I.move().x, 0.8, 'FREE reads the stick');
    G.freeMove = false; eq(I.move().x, 0, 'not FREE: the 8-way pad (nothing held)');
    I.padVec = null; I.touchVec = { x: -1, y: 0 }; G.freeMove = true; eq(I.move().x, -1, 'the touch joystick too');
    I.touchVec = null; eq(JSON.stringify(I.move()), '{"x":0,"y":0}', 'keys when the stick rests');
    // keys in FREE: whole diagonal steps, the same as 8-way
    const k = new HH.Player(32, 32); for (let i = 0; i < 10; i++) k.walk(r, 1, 1);
    ok(Math.abs(k.x - k.y) < 1e-9 && Math.abs(k.x - 32 - 15 * 0.7071) < 0.05, 'keys: a 45 degree step');
    // a slight slant into a wall still slides into a 1-tile gap
    const rows = []; for (let y = 0; y < 11; y++) rows.push(y === 4 ? 'TTTTTTT.TTTTTTTT' : '................');
    const wall = new HH.world.Room(rows, HH.gfx.BIOMES.meadow), g = new HH.Player(115, 96);
    for (let i = 0; i < 60; i++) g.walk(wall, 0.1, -1);
    ok(g.y < 56, 'slid through the gap: y=' + g.y);
    G.diagonal = false; G.freeMove = false;
    const opt = HH.states.options.list().find(o => o[1] === 'diagonal');
    eq(opt[3].join(), '4-WAY,8-WAY,FREE', 'the option');
  });

  return HH;
}

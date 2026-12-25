// V2a: vault floors. Extra floors are blocks of the same room grid 16 rows down per floor; stairs join
// floors both ways, holes drop one floor one way. The solver and the main path follow links; the under-
// the-map layout only counts the main floor; the HUD map shows one floor at a time. Tested on a test
// vault (tests/floorvault.mjs): Quest 1's vault 1 with a basement and an upper floor added.
import { loadHH, test, eq, ok } from './lib.mjs';
import { addFloors } from './floorvault.mjs';

function game() {
  const HH = loadHH(); HH.quickStart();
  const G = HH.game; G.msg = null; G.say = () => {};
  const def = G.Q.vaults[1], I = addFloors(HH, def);
  return { HH, G, s: G.s, D: HH.dungeon, F: HH.floors, p: G.player, def, I };
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const into = (HH, k) => {
  const G = HH.game, D = HH.dungeon;
  if (!G.vault) { D.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); HH.runFrames(30); G.msg = null; }
  const [x, y] = k.split(',').map(Number);
  G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 120; G.enterRoom(D.makeRoom(1, x, y)); HH.runFrames(3);
  G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
};
const roomKey = (G) => G.sx + ',' + G.sy;

export function run() {
  test('floors: keys, floor index, local position and names', () => {
    const { F, def } = game();
    eq(F.key(3, 2, 0), '3,2'); eq(F.key(3, 2, 2), '3,34');
    eq(F.idx('3,34'), 2); ok(F.main('3,2') && !F.main('3,18'));
    eq(F.local('3,34').join(','), '3,2');
    eq(F.count(def), 3); eq(F.name(def, 1), 'B1'); eq(F.level(def, 2), 1);
    eq(F.long(def, 1), 'BASEMENT 1'); eq(F.long(def, 2), 'FLOOR 2'); eq(F.long(def, 0), 'GROUND FLOOR');
  });

  test('floors: Quests 1 and 2 have them where drawn (V3a: Quest 1 vaults 6-9; V3b: Quest 2 vaults 4-9)', () => {
    const HH = loadHH(), QS = HH.quests, F = HH.floors;
    const q1 = QS.q1().vaults, q2 = QS.q2().vaults;
    eq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => F.count(q1[n])).join(), '1,1,1,1,1,2,2,3,3,1', 'Quest 1 floors per vault');
    for (let n = 1; n <= 9; n++) eq(F.check(q1[n]).join('; '), '', 'Quest 1 vault ' + n + ' floors sound');
    eq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => F.count(q2[n])).join(), '1,1,1,2,2,3,2,3,3,1', 'Quest 2 floors per vault');
    for (let n = 1; n <= 9; n++) eq(F.check(q2[n]).join('; '), '', 'Quest 2 vault ' + n + ' floors sound');
  });

  test('floors: the test vault is sound, and the check finds broken floors', () => {
    const { F, def, I } = game();
    eq(F.check(def).join('; '), '');
    // a hole that drops two floors (2F to B1)
    let d = clone(def); d.links[2].b = I.b1a;
    ok(F.check(d).some(m => /does not drop one floor/.test(m)));
    // a floor nobody can reach: take the stairs to the basement away
    d = clone(def); d.links.splice(0, 1);
    ok(F.check(d).some(m => /B1 never reached/.test(m)));
    // a link to a missing room, and one within a floor
    d = clone(def); d.links.push({ kind: 'stairs', a: I.A, at: [3, 3], b: '9,40', bt: [3, 3] });
    ok(F.check(d).some(m => /missing room/.test(m)));
    d = clone(def); d.links.push({ kind: 'stairs', a: I.A, at: [3, 3], b: I.B, bt: [3, 3] });
    ok(F.check(d).some(m => /on one floor/.test(m)));
    // a hole whose landing has no way back: the upper floor's only stairs gone, a hole straight down instead
    d = clone(def); d.floors.push({ name: 'B2', level: -2 }); d.rooms[F.key(0, 0, 3)] = { t: 'empty', e: [] };
    d.links.push({ kind: 'hole', a: I.b1b, at: [[7, 4]], b: F.key(0, 0, 3) });
    ok(F.check(d).some(m => /no way back up/.test(m)));
  });

  test('floors: links go both ways for stairs, one way for holes', () => {
    const { F, def, I } = game();
    ok(F.out(def, I.A).some(([b]) => b === I.b1a));
    ok(F.out(def, I.b1a).some(([b]) => b === I.A));
    ok(F.out(def, I.up2).some(([b]) => b === I.A));
    ok(!F.out(def, I.A).some(([b]) => b === I.up2));
    // tiles: down from 1F to B1, up from B1, up from 1F to 2F, holes on 2F
    eq(F.tileAt(def, I.A, ...I.sa).ch, F.DOWN);
    eq(F.tileAt(def, I.b1a, 7, 4).ch, F.UP);
    eq(F.tileAt(def, I.B, ...I.sb).ch, F.UP);
    eq(F.tiles(def, I.up2).filter(t => t.ch === F.DROP).length, 2);
  });

  test('floors: the solver reaches other floors only through their links', () => {
    const { HH, G, def, I } = game();
    const L = HH.logic;
    const r = L.vault(def);
    ok(r.reach.has(I.b1b) && r.reach.has(I.up2), 'basement and upper floor reached');
    ok(r.items.includes('bombs4'), 'the basement prize counts');
    ok(L.check(G.Q).ok, 'Quest 1 still checks out');
    const d = clone(def); d.links = [];
    const r2 = L.vault(d);
    ok(!r2.reach.has(I.b1a) && !r2.reach.has(I.up1), 'no links, no other floors');
  });

  test('floors: the main path follows stairs', () => {
    const { HH, def, I } = game();
    const d = clone(def);
    // put the guardian down in the basement: the path to it must take the stairs
    for (const k of Object.keys(d.rooms)) delete d.rooms[k].boss;
    d.rooms[I.b1b].boss = 1;
    const path = HH.quests.mainPath(d);
    ok(path.includes(I.A) && path.includes(I.b1a) && path.includes(I.b1b), path.join(' '));
  });

  test('floors: the under-the-map layout counts only the main floor', () => {
    const { HH, F, def, I } = game();
    const U = HH.under, main = U.mainRooms(def);
    ok(main.length > 0 && main.every(F.main));
    ok(!main.includes(I.b1a) && !main.includes(I.up2));
    // links follow the main floor's rooms when the layout moves them
    const d = clone(def);
    F.remap(d, { [I.A]: '5,5' });
    eq(d.links[0].a, '5,5'); eq(d.links[2].b, '5,5'); eq(d.links[0].b, I.b1a);
  });

  test('floors: rooms paint their stairs and holes, none of them solid', () => {
    const { HH, F, D, I } = game();
    const W = HH.world;
    into(HH, I.A);
    const room = D.makeRoom(1, ...I.A.split(',').map(Number));
    eq(room.get(...I.sa), F.DOWN);
    const up2 = D.makeRoom(1, ...I.up2.split(',').map(Number));
    eq(up2.get(...I.hole), F.DROP);
    for (const ch of [F.UP, F.DOWN, F.DROP]) ok(!W.tt(ch).solid && W.tt(ch).trig, ch);
  });

  test('floors: stairs take the hero to the other floor and back, beside the stairway', () => {
    const { HH, G, F, p, I } = game();
    into(HH, I.A);
    eq(F.here(), 0);
    p.x = I.sa[0] * 16; p.y = (I.sa[1] - 1) * 16 - 2; p.dir = 'down'; p.state = 'walk';
    HH.runFrames(20, { down: true }); HH.runFrames(60); G.msg = null;
    eq(roomKey(G), I.b1a); eq(F.here(), 1);
    const t = p.feetTile ? p.feetTile() : [Math.round(p.x / 16), Math.round(p.y / 16)];
    ok(!(t[0] === 7 && t[1] === 4), 'not on the stairway');
    eq(G.room.get(...t), '_');
    ok(G.s.flags['fl:1:1'], 'the floor was named once');
    // step off and back on: up again (the basement's bat set aside)
    G.ents = G.ents.filter(e => !e.isEnemy);
    p.y += 16; HH.runFrames(2); p.y -= 16; p.dir = 'up';
    for (let i = 0; i < 20 && p.state === 'walk'; i++) HH.runFrames(4, { up: true });
    HH.runFrames(60); G.msg = null;
    eq(roomKey(G), I.A); eq(F.here(), 0);
  });

  test('floors: a hole drops the hero, unhurt, into the room below at the same spot', () => {
    const { HH, G, F, p, s, I } = game();
    into(HH, I.up2); eq(F.here(), 2);
    const hp = s.hp;
    p.x = I.hole[0] * 16 - 18; p.y = I.hole[1] * 16; p.dir = 'right'; p.state = 'walk';
    HH.runFrames(20, { right: true });
    ok(p.falling > 0 && F.hidden(p) !== undefined, 'falling');
    HH.runFrames(90); G.msg = null;
    eq(roomKey(G), I.A); eq(F.here(), 0);
    eq(s.hp, hp, 'no hearts lost');
    eq(p.state, 'walk'); eq(p.falling, 0); ok(!F.hidden(p));
    // lands at the hole's tile or as near as the room allows
    const d = Math.abs(Math.round(p.x / 16) - I.hole[0]) + Math.abs(Math.round(p.y / 16) - I.hole[1]);
    ok(d <= 2, 'landed near the hole: ' + d);
  });

  test('floors: the floor and its rooms count as visited with plain keys', () => {
    const { HH, G, s, I } = game();
    into(HH, I.b1a);
    ok(s.visited['v1:' + I.b1a], 'visited ' + I.b1a);
  });
}

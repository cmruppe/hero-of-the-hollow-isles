// V2b: the water switch. A lever on one floor turns the water on another over: a channel in front of a
// door is crossed at low water (drained to wet stone), a trench at high water (its pontoon afloat). The
// solver walks rooms together with the level, and a vault is unsound if any place the hero can reach,
// at either level, has no way back to the lever. Tested on the test vault (tests/floorvault.mjs).
import { loadHH, test, eq, ok } from './lib.mjs';
import { addFloors, addWater } from './floorvault.mjs';

function game(edit) {
  const HH = loadHH(); HH.quickStart();
  const G = HH.game; G.msg = null; G.said = []; G.say = (m) => G.said.push(m);
  const def = G.Q.vaults[1], I = addWater(HH, def, addFloors(HH, def));
  if (edit) edit(HH, def, I);
  return { HH, G, s: G.s, D: HH.dungeon, F: HH.floors, WA: HH.water, p: G.player, def, I };
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const into = (HH, k) => {
  const G = HH.game, D = HH.dungeon;
  if (!G.vault) { D.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); HH.runFrames(30); G.msg = null; }
  const [x, y] = k.split(',').map(Number);
  G.sx = x; G.sy = y; G.player.x = 120; G.player.y = 120; G.enterRoom(D.makeRoom(1, x, y)); HH.runFrames(3);
  G.ents = G.ents.filter(e => !e.isEnemy); G.msg = null;
};

export function run() {
  test('water: bands, their tiles at each level, and the lever', () => {
    const { WA, def, I } = game();
    const left = WA.band('left'), up = WA.band('up');
    eq(left.tiles.length, 3 * 7); eq(left.line.map(p => p.join(',')).join(' '), '2,5 3,5 4,5');
    eq(up.tiles.length, 12 * 3); eq(up.line.length, 6);
    // the channel (low) in the prize room
    const hi = WA.paint(def, I.b1b, 'high'), lo = WA.paint(def, I.b1b, 'low');
    ok(hi.every(t => t.ch === 'w'), 'a channel is water when high');
    ok(lo.every(t => t.ch === WA.DRY), 'and wet stone when low');
    // the trench (high) in the third basement room: pontoon on the door's line
    const th = WA.paint(def, I.b1c, 'high'), tl = WA.paint(def, I.b1c, 'low');
    eq(th.filter(t => t.ch === WA.FLOAT).length, 6); eq(th.filter(t => t.ch === 'w').length, 30);
    eq(tl.filter(t => t.ch === WA.SUNK).length, 6); eq(tl.filter(t => t.ch === WA.PIT).length, 30);
    // a trench at a side door turns its rafts
    const d = clone(def); d.water.doors[0][3] = 'high';
    eq(WA.paint(d, I.b1b, 'high').filter(t => t.ch === WA.FLOAT_H).length, 3);
    eq(WA.paint(d, I.b1b, 'low').filter(t => t.ch === WA.SUNK_H).length, 3);
    // the lever shows the level
    eq(WA.paint(def, I.up2, 'high').find(t => t.tx === I.lever[0] && t.ty === I.lever[1]).ch, WA.LEVER_HI);
    eq(WA.paint(def, I.up2, 'low').find(t => t.tx === I.lever[0] && t.ty === I.lever[1]).ch, WA.LEVER_LO);
    eq(WA.level(def, false), 'high'); eq(WA.level(def, true), 'low');
  });

  test('water: which tiles the hero can cross', () => {
    const { HH, WA } = game();
    const W = HH.world;
    ok(!W.tt(WA.DRY).solid && !W.tt(WA.FLOAT).solid && !W.tt(WA.FLOAT_H).solid, 'wet stone and pontoons are walked on');
    ok(W.tt(WA.PIT).solid && W.tt(WA.SUNK).solid && W.tt(WA.SUNK_H).solid && W.tt('w').solid, 'water and pits are not');
    ok(W.tt(WA.LEVER_HI).solid && W.tt(WA.LEVER_LO).solid);
  });

  test('water: the test vault is sound, and the check finds unsound water', () => {
    const { WA, F, def, I } = game();
    eq(WA.check(def).join('; '), ''); eq(F.check(def).join('; '), '');
    let d = clone(def); d.water.lever = I.b1a; d.water.at = [11, 6];
    ok(WA.check(d).some(m => /lever is on the floor it floods/.test(m)));
    d = clone(def); d.water.doors.push([1, 17, 'right', 'low']);
    ok(WA.check(d).some(m => /no door at/.test(m)));
    d = clone(def); d.water.doors.push([I.A.split(',')[0] | 0, I.A.split(',')[1] | 0, 'up', 'low']);
    ok(WA.check(d).some(m => /not on the flooded floor/.test(m)));
    // a stairway in a band
    d = clone(def); d.links[0].bt = [3, 5]; d.links[0].b = I.b1b;
    ok(WA.check(d).some(m => /stairway in the water/.test(m)));
    // stuck: a hole from the main floor into the room behind the trench; fallen in at low water,
    // the trench is a pit and the hero cannot get back to the lever
    d = clone(def); d.links.push({ kind: 'hole', a: I.A, at: [[4, 7]], b: I.b1c });
    ok(WA.check(d).some(m => new RegExp('no way back to the lever from ' + I.b1c + ' \\(water low\\)').test(m)), WA.check(d).join('; '));
  });

  test('water: the solver walks with the level', () => {
    const { HH, G, def, I } = game();
    const L = HH.logic;
    const r = L.vault(def);
    ok(r.reach.has(I.b1b) && r.reach.has(I.b1c), 'both basement rooms');
    eq([...r.levels].join(','), '0,1'); eq(r.stuck.length, 0);
    ok(L.check(G.Q).ok, 'Quest 1 still checks out');
    // no lever within reach: the water stays as it starts
    let d = clone(def); d.rooms['5,40'] = { t: 'empty', e: [] }; d.water.lever = '5,40'; d.floors.push({ name: '3F', level: 2 });
    let r2 = L.vault(d);
    ok(!r2.reach.has(I.b1b) && r2.reach.has(I.b1c), 'high water: the channel bars the prize room');
    d.water.start = 'low'; r2 = L.vault(d);
    ok(r2.reach.has(I.b1b) && !r2.reach.has(I.b1c), 'low water: the trench bars the third room');
  });

  test('water: rooms are painted at the level, and the sword turns the lever', () => {
    const { HH, G, s, WA, p, I } = game();
    into(HH, I.b1b);
    eq(G.room.get(3, 5), 'w'); ok(G.room.solidAt(3, 5));
    ok(G.room.quiet && G.room.quiet.has(5 * 16 + 3), 'Ultra throws no rubble for the water');
    into(HH, I.up2);
    eq(G.room.get(...I.lever), WA.LEVER_HI);
    p.x = I.lever[0] * 16 - 16; p.y = I.lever[1] * 16; p.dir = 'right'; p.state = 'walk';
    p.startAttack(); HH.runFrames(20);
    eq(WA.now(1), 'low'); eq(s.flags['wl:1'], 1); eq(G.room.get(...I.lever), WA.LEVER_LO);
    ok(G.said.some(m => /FAR BELOW, THE WATER DRAINS OUT OF BASEMENT 1/.test(m)), G.said.join(' | '));
    // one turn a swing
    eq(G.said.filter(m => /LEVER/.test(m)).length, 1);
    into(HH, I.b1b);
    eq(G.room.get(3, 5), WA.DRY); ok(!G.room.solidAt(3, 5));
    into(HH, I.b1c);
    eq(G.room.get(7, 3), WA.SUNK); eq(G.room.get(3, 3), WA.PIT);
    // and back up
    into(HH, I.up2); HH.runFrames(40);
    p.x = I.lever[0] * 16 - 16; p.y = I.lever[1] * 16; p.dir = 'right'; p.state = 'walk';
    p.startAttack(); HH.runFrames(20);
    eq(WA.now(1), 'high');
    ok(G.said.some(m => /WATER RUSHES BACK INTO BASEMENT 1/.test(m)));
    into(HH, I.b1c);
    eq(G.room.get(7, 3), WA.FLOAT); ok(!G.room.solidAt(7, 3));
  });

  test('water: the hero crosses a drained channel, and not a full one', () => {
    const { HH, G, p, I } = game();
    const walkLeft = () => { p.x = 6 * 16; p.y = 5 * 16; p.dir = 'left'; p.state = 'walk'; HH.runFrames(50, { left: true }); return p.x; };
    into(HH, I.b1b);
    ok(walkLeft() >= 4 * 16, 'stopped at the water: ' + p.x);
    G.s.flags['wl:1'] = 1; into(HH, I.b1b);
    ok(walkLeft() < 3 * 16, 'over the wet stone: ' + p.x);
  });

  test('water: foes are never placed in a band, at either level', () => {
    const { HH, G, WA, I } = game((HH, def, I) => { def.rooms[I.b1b].e = [['blob', 0, 8]]; def.rooms[I.b1c].e = [['blob', 0, 8]]; });
    for (const lv of [0, 1]) {
      G.vault = null; G.s.flags['wl:1'] = lv;
      HH.dungeon.open(1, { sx: G.sx, sy: G.sy, x: 120, y: 120 }); HH.runFrames(5);
      for (const [k, dir] of [[I.b1b, 'left'], [I.b1c, 'up']]) {
        const band = new Set(WA.band(dir).tiles.map(t => t.join(',')));
        const plan = G.vault.plan[k];
        eq(plan.length, 8);
        ok(plan.every(sp => sp && !band.has(sp.join(','))), k + ' at ' + lv + ': ' + JSON.stringify(plan));
      }
    }
  });
}

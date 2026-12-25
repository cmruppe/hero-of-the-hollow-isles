// Quest 2's six ruins (R1c), drawn by hand with QS.drawVault on other screens than Quest 1's: one to a region,
// one puzzle and one reward each. Quest 2 has element gates, so four of the puzzles use one (thorns, a
// channel, a spark coil, a fire seal: elGates [behind, at, door, kind] as QS.EL_VAULTS_Q2 has them); the
// others use the water lever (flooding to float a pontoon) and a pushed block over a crypt stair. Rewards:
// two heart pieces, two warden ore, a card and a supply cache. QS.RUINS_Q2_AT: each archway's screen.
(function (HH) {
'use strict';
const QS = HH.quests, R = QS.RUINS_Q2 = {};
// draw a ruin and set its element gates (the room behind needs the element; the room it stands in shows it)
const draw = (s) => {
  const d = QS.drawVault(s);
  for (const [behind, at, door, k] of s.elGates || []) {
    const b = d.rooms[d.letters[behind]], a = d.rooms[d.letters[at]];
    b.gate = HH.ow.EL_NEEDS[k]; b.gateKind = k; a.elGates = (a.elGates || []).concat({ k, door });
  }
  return d;
};

QS.RUINS_Q2_AT = { 11: [2, 6], 12: [26, 6], 13: [9, 2], 14: [24, 4], 15: [28, 2], 16: [3, 2] };

// 11 Thornwall Ruin (forest): the key from the side room opens the nave; thorns choke the shrine door beyond it,
// to burn or wither. (A lock and an element gate never share a doorway.)
R[11] = draw({
  name: 'THORNWALL RUIN', pal: 1, ruin: 'forest',
  floors: [{ name: '1F', level: 0, map: [
    'C',
    '|',
    'B',
    'k',
    'E-A',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['snake', 1, 2]] },
    B: { t: 'rows', e: [['spid', 0, 3]] },
    A: { t: 'pillars', e: [['kobold', 1, 2]], item: 'key', how: 'clear' },
    C: { t: 'shrine', item: 'piece', how: 'floor' },
  },
  elGates: [['C', 'B', 'up', 'thorn']],
});

// 12 Frostmere Ruin (lake): the key from the pool court opens the hall; a channel runs across its top doorway,
// to freeze (a channel takes a two-tile doorway: in a side doorway it would be one tile, set in the wall).
R[12] = draw({
  name: 'FROSTMERE RUIN', pal: 1, ruin: 'lake',
  floors: [{ name: '1F', level: 0, map: [
    'C',
    '|',
    'B',
    'k',
    'E-A',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['crab', 1, 2]] },
    A: { t: 'pool', e: [['blob', 1, 3]], item: 'key', how: 'clear' },
    B: { t: 'statues', e: [['crab', 1, 2]] },
    C: { t: 'shrine', item: 'ore', how: 'floor' },
  },
  elGates: [['C', 'B', 'up', 'channel']],
});

// 13 Sparkspire Ruin (highland): a broken tower; up the stairs a dead spark coil bars the last room.
R[13] = draw({
  name: 'SPARKSPIRE RUIN', pal: 1, ruin: 'highland',
  floors: [{ name: '1F', level: 0, map: [
    'E-B',
  ] }, { name: '2F', level: 1, map: [
    'Y-X',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['kobold', 1, 2]] },
    B: { t: 'ring', e: [['tusk', 0, 2]] },
    X: { t: 'pillars', e: [['bat', 1, 3]] },
    Y: { t: 'shrine', item: 'card:kobold_r', how: 'floor' },
  },
  links: [['stairs', 'B', [11, 4], 'X', [11, 4]]],
  elGates: [['Y', 'X', 'left', 'shock']],
});

// 14 Emberfall Ruin (volcano): a cracked wall to the inner court, then a fire seal before the last room.
R[14] = draw({
  name: 'EMBERFALL RUIN', pal: 1, ruin: 'volcano',
  floors: [{ name: '1F', level: 0, map: [
    'E-BbC',
    '    |',
    '    D',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['cinder', 0, 2]] },
    B: { t: 'pillars', e: [['tusk', 1, 2]] },
    C: { t: 'center', e: [['cinder', 0, 3]] },
    D: { t: 'shrine', item: 'piece', how: 'floor' },
  },
  elGates: [['D', 'C', 'down', 'fire']],
});

// 15 Dunesea Ruin (desert): the undercroft lies dry, a deep trench across it; the lever in the court lets the
// water in and the pontoon floats to the cache.
R[15] = draw({
  name: 'DUNESEA RUIN', pal: 1, ruin: 'desert',
  floors: [{ name: '1F', level: 0, map: [
    'E-L',
  ] }, { name: 'B1', level: -1, map: [
    'X-Y-Z',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['snake', 1, 2]] },
    L: { t: 'pillars', e: [['kobold', 1, 2]] },
    X: { t: 'empty' },
    Y: { t: 'statues', e: [['bone', 1, 2]] },
    Z: { t: 'shrine', item: 'cache', how: 'floor' },
  },
  links: [['stairs', 'E', [4, 4], 'X', [4, 4]]],
  water: { lever: 'L', at: [11, 7], floor: 1, start: 'low', doors: [['Y', 'right', 'high']] },
});

// 16 Gravelight Ruin (graveyard): push the block in the chapel and a stair opens down to the crypt.
R[16] = draw({
  name: 'GRAVELIGHT RUIN', pal: 1, ruin: 'graveyard',
  floors: [{ name: '1F', level: 0, map: [
    'E-B',
    '  |',
    '  C',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['bone', 1, 2]], item: 'tune:wake', how: 'clear' }, // the Waking tune, carved in the hall (H1)
    B: { t: 'statues', e: [['wraith', 0, 3]] },
    C: { t: 'pushrow', e: [['wraith', 0, 2]], push: [8, 5], stairs: [12, 3], cellar: 'c1' },
  },
  cellars: { c1: { item: 'ore' } },
});

})(globalThis.HH = globalThis.HH || {});

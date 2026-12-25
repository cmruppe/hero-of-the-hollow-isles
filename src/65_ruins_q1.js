// Quest 1's six ruins (R1b), drawn by hand with QS.drawVault: small side vaults open to the sky, one to a
// region, each with one puzzle and one reward (97_ruins.js has the engine). Quest 1 has no element gates,
// so the puzzles use a pushed block, a false wall, cracked walls, floors (stairs and a hole), the water
// lever and the claw. Rewards: a heartstone, two warden ore, a card and two supply caches (Quest 1 has no
// heart pieces, so its ruins give a whole heartstone in place of two pieces; decided 2026-12-23). QS.RUINS_Q1_AT: the screen of each ruin's archway (an empty screen, its top closed).
(function (HH) {
'use strict';
const QS = HH.quests, draw = QS.drawVault, R = QS.RUINS_Q1 = {};

QS.RUINS_Q1_AT = { 11: [15, 14], 12: [4, 6], 13: [10, 4], 14: [22, 6], 15: [29, 2], 16: [1, 0] };

// 11 Wayside Ruin (meadow, near the start): push the block in the hall and the way on opens.
R[11] = draw({
  name: 'WAYSIDE RUIN', pal: 0, ruin: 'meadow',
  floors: [{ name: '1F', level: 0, map: [
    'C',
    '|',
    'B',
    '|',
    'E',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['blob', 0, 2]] },
    B: { t: 'push', e: [['snake', 0, 2]], push: [7, 5], shut: ['up'], opens: 'push' },
    C: { t: 'statues', item: 'cache', how: 'floor' },
  },
});

// 12 Mossgate Ruin (forest): a false wall hides the room with the key to the locked shrine.
R[12] = draw({
  name: 'MOSSGATE RUIN', pal: 0, ruin: 'forest',
  floors: [{ name: '1F', level: 0, map: [
    'AwBkC',
    '  |',
    '  E',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['snake', 0, 2]] },
    B: { t: 'rows', e: [['blob', 0, 3]] },
    A: { t: 'pillars', e: [['bat', 0, 3]], item: 'key', how: 'clear' },
    C: { t: 'shrine', item: 'card:sleep_b', how: 'floor' },
  },
});

// 13 Cairn Ruin (highland): stairs down to the undercroft, where a cracked wall hides the cairn's ore.
R[13] = draw({
  name: 'CAIRN RUIN', pal: 0, ruin: 'highland',
  floors: [{ name: '1F', level: 0, map: [
    'E-B',
  ] }, { name: 'B1', level: -1, map: [
    'X-YbZ',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['kobold', 0, 2]] },
    B: { t: 'ring', e: [['bone', 0, 2]] },
    X: { t: 'corners' },
    Y: { t: 'rubble', e: [['bat', 0, 3]] },
    Z: { t: 'shrine', item: 'ore', how: 'floor' },
  },
  links: [['stairs', 'B', [11, 4], 'X', [4, 4]]],
});

// 14 Drowned Ruin (lake): the undercroft is flooded; the lever up in the court drains it, and a channel
// opens to the cache.
R[14] = draw({
  name: 'DROWNED RUIN', pal: 0, ruin: 'lake',
  floors: [{ name: '1F', level: 0, map: [
    'E-L',
  ] }, { name: 'B1', level: -1, map: [
    'X-Y-Z',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['crab', 0, 2]] },
    L: { t: 'pillars', e: [['blob', 0, 2]] },
    X: { t: 'empty' },
    Y: { t: 'statues', e: [['blob', 1, 2]] },
    Z: { t: 'shrine', item: 'cache', how: 'floor' },
  },
  links: [['stairs', 'E', [4, 4], 'X', [4, 4]]],
  water: { lever: 'L', at: [11, 7], floor: 1, start: 'high', doors: [['Y', 'right', 'low']] },
});

// 15 Sandwatch Ruin (desert): a watchtower. Up the stairs, the key is in the far room; its floor has
// fallen through, a hole back down into the court below the locked door.
R[15] = draw({
  name: 'SANDWATCH RUIN', pal: 0, ruin: 'desert',
  floors: [{ name: '1F', level: 0, map: [
    'C',
    'k',
    'E-B',
  ] }, { name: '2F', level: 1, map: [
    '',
    '',
    'Y-X',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['snake', 0, 2]] },
    B: { t: 'pillars', e: [['kobold', 0, 2]] },
    C: { t: 'statues', item: 'container', how: 'floor' },
    X: { t: 'empty', e: [['bat', 0, 2]] },
    Y: { t: 'center', e: [['kobold', 0, 3]], item: 'key', how: 'clear' },
  },
  links: [['stairs', 'B', [11, 4], 'X', [11, 4]], ['hole', 'Y', [[4, 7]], 'E']],
});

// 16 Hollowmark Ruin (graveyard): a chasm splits the nave; the claw crosses it to the locked shrine, and the
// key is in the side chapel.
R[16] = draw({
  name: 'HOLLOWMARK RUIN', pal: 0, ruin: 'graveyard',
  floors: [{ name: '1F', level: 0, map: [
    '  C',
    '  k',
    '  B',
    '  |',
    'A-E',
  ] }],
  rooms: {
    E: { t: 'corners', e: [['bone', 0, 2]], item: 'tune:wake', how: 'clear' }, // the Waking tune, carved in the hall (H1)
    A: { t: 'pillars', e: [['wraith', 0, 2]], item: 'key', how: 'clear' },
    B: { t: 'chasm', e: [['bat', 0, 2]] },
    C: { t: 'shrine', item: 'ore', how: 'floor', gate: 'grapple' },
  },
});

})(globalThis.HH = globalThis.HH || {});

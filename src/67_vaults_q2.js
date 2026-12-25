// Second Quest vaults 1-9 (V3b: redrawn by hand, original layouts, harder than the First Quest's), drawn
// as maps with QS.drawVault (63_vaults.js). Ice and conveyor rooms, and walls you can walk through
// (door 'w') hiding spare keys. Each holds its mini-boss halfway (miniHere) and the big chest under a
// push block; vaults 4-9 have more floors: the Barrow's tombs below, the Tideglass cistern under its
// halls, flooded before the guardian (the lever above lets the water out), the Cinderdeep two floors down to its guardian,
// the Sandglass's upper bulb with the lever that floods the halls below, the Skyward's tower, and the
// Crown's cistern lever draining the moat before the throne. Every vault keeps to the screens it had
// under the map.
(function (HH) {
'use strict';
const QS = HH.quests, draw = QS.drawVault;
const boss = (type, shut) => ({ t: 'boss', boss: type, shut: shut || ['up', 'down'], opens: 'boss' });
const shard = { t: 'shard', item: 'shard', how: 'floor' };
const mini = (t, shut) => ({ t, miniHere: true, shut, opens: 'clear' });
const push = (e) => ({ t: 'push', e, push: [7, 5], stairs: [11, 3], cellar: 'c1' }), pushrow = (e) => ({ t: 'pushrow', e, push: [8, 5], stairs: [12, 3], cellar: 'c1' });
const lamp = [[2, 2], [13, 2]], lamp2 = [[2, 2], [13, 8]], lamp3 = [[3, 3], [12, 7]];

const V = QS.VAULTS_Q2 = {};

// the Roothold: down from the entry through a locked hub to the champion, the guardian in the far corner
V[1] = draw({
  name: 'ROOTHOLD VAULT', pal: 1, major: 'ladder', at: [6, 12],
  floors: [{ name: '1F', level: 0, map: [
    'A E',
    '| |',
    'B-CkD-F',
    'b k',
    'G-H-I',
    '  k',
    'JwK-L-M',
  ] }],
  rooms: {
    E: { t: 'statues' },
    C: { t: 'belts', e: [['blob', 1, 3]] },
    B: { t: 'pits', e: [['snake', 0, 3]], item: 'map', how: 'floor' },
    A: { t: 'checker', e: [['bone', 0, 3]], item: 'key', how: 'clear' },
    D: { t: 'corners', e: [['kobold', 0, 3]], item: 'key', how: 'clear' },
    F: { t: 'icefield', e: [['blob', 1, 2]], item: 'compass', how: 'floor' },
    H: mini('center', ['up', 'down']),
    G: { t: 'ring', e: [['kobold', 1, 2]], item: 'key', how: 'floor' },
    I: push([['snake', 1, 2]]),
    K: { t: 'cross', e: [['wraith', 0, 3]], item: 'bombs4', how: 'clear' },
    J: { t: 'maze', e: [['blob', 1, 3]], item: 'key', how: 'clear' },
    L: boss('tyrant', ['left', 'right']),
    M: shard,
  },
  cellars: { c1: { item: 'ladder' } },
});

// the Mire: up from the south; a thorn gate hides the pods, a false wall a spare key
V[2] = draw({
  name: 'MIRE VAULT', pal: 3, major: 'boom1', at: [1, 9],
  floors: [{ name: '1F', level: 0, map: [
    '    S',
    '    |',
    '    B',
    '    |',
    '  LkM',
    '    |',
    'H-I J K',
    '  w k |',
    '  D-CkG',
    '    |',
    '  F-E',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['blob', 0, 2]] },
    F: { t: 'icefield', e: [['blob', 1, 3]], item: 'key', how: 'clear' },
    C: { t: 'lanes', e: [['snake', 1, 3]] },
    D: { t: 'islands', e: [['snake', 0, 3]], item: 'compass', how: 'floor' },
    G: { t: 'moat', e: [['gulper', 0, 2]], item: 'map', how: 'floor' },
    K: pushrow([['snake', 0, 2]]),
    I: { t: 'pool', e: [['gulper', 1, 1], ['blob', 1, 2]], item: 'key', how: 'floor' },
    H: { t: 'belts', e: [['blob', 1, 3]], item: 'bombs4', how: 'clear' },
    J: mini('arches', ['down', 'up']),
    M: { t: 'checker', e: [['bone', 1, 3]], item: 'key', how: 'floor' },
    L: { t: 'corners', e: [['wraith', 1, 2]], item: 'key', how: 'clear' },
    B: boss('gorgle'),
    S: shard,
  },
  cellars: { c1: { item: 'boom1' } },
});

// the Cragspire: down the spire past a bombed-out store with a bottle, the guardian at the foot
V[3] = draw({
  name: 'CRAGSPIRE VAULT', pal: 2, major: 'bow', at: [8, 0],
  floors: [{ name: '1F', level: 0, map: [
    '    E',
    '    |',
    '  A-BkC',
    '    |',
    'DbFkG',
    '    k',
    '  H-IwJ',
    '    |',
    '    K',
    '    |',
    '  S-M',
  ] }],
  rooms: {
    E: { t: 'statues' },
    B: { t: 'cross', e: [['kobold', 1, 3]] },
    A: { t: 'pits', e: [['bat', 0, 3]], item: 'key', how: 'clear' },
    C: { t: 'checker', e: [['bulwark', 0, 2]], item: 'key', how: 'floor' },
    G: { t: 'belts', e: [['kobold', 0, 3]], item: 'compass', how: 'floor' },
    F: { t: 'ring', e: [['bulwark', 1, 2]], item: 'key', how: 'floor' },
    D: { t: 'maze', e: [['bulwark', 0, 2], ['kobold', 1, 2]], item: 'bottle', how: 'clear' },
    I: mini('statues', ['up', 'down']),
    H: pushrow([['kobold', 1, 2]]),
    J: { t: 'empty', e: [['bat', 0, 4]], item: 'key', how: 'clear' },
    K: { t: 'diamond', e: [['bone', 1, 3]], item: 'map', how: 'floor' },
    M: boss('coilhead', ['up', 'left']),
    S: shard,
  },
  cellars: { c1: { item: 'bow' } },
});

// the Barrow: the tombs below hold the big chest and the key to the guardian's hall
V[4] = draw({
  name: 'BARROW VAULT', pal: 5, major: 'raft', req: ['bow', 'arrows'], at: [2, 3],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-B-C',
    '| k',
    'D F-GwH',
    'b k',
    'I J-K',
    '  k',
    '  L',
    '  |',
    'S-M',
  ] }, { name: 'B1', level: -1, map: [
    'X-YkZ',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['wailer', 0, 2]] },
    B: { t: 'maze', e: [['bone', 1, 3]] },
    A: { t: 'corners', e: [['wailer', 1, 2]], item: 'key', how: 'clear' },
    C: { t: 'icefield', e: [['wrap', 0, 3]], item: 'map', how: 'floor' },
    D: { t: 'pits', e: [['wailer', 0, 3]], item: 'key', how: 'clear' },
    F: { t: 'rows', e: [['grasp', 0, 1], ['bone', 1, 2]], item: 'key', how: 'floor' },
    G: { t: 'stagger', e: [['wraith', 1, 3]], item: 'compass', how: 'floor' },
    H: { t: 'empty', e: [['wailer', 1, 3]], item: 'key', how: 'clear' },
    I: { t: 'checker', e: [['wrap', 1, 3]], item: 'bombs4', how: 'clear' },
    J: mini('arches', ['up', 'down']),
    K: { t: 'hall', e: [['bulwark', 1, 2], ['wailer', 1, 1]] },
    L: { t: 'cross', e: [['grasp', 0, 1], ['wraith', 1, 2]] },
    X: { t: 'nave', e: [['bone', 1, 3]] },
    Y: { t: 'cells', e: [['wailer', 1, 3]], item: 'key', how: 'clear' },
    Z: pushrow([['bone', 1, 2]]),
    M: boss('eyestalk', ['up', 'left']),
    S: shard,
  },
  links: [['stairs', 'K', [4, 6], 'X', [4, 4]]],
  cellars: { c1: { item: 'raft' } },
});

// the Tideglass: its cistern lies flooded under the halls; a lever up in the halls lets the water out to
// cross to the guardian's lair below, or keeps it in to float to the big chest
V[5] = draw({
  name: 'TIDEGLASS VAULT', pal: 3, major: 'bracer', at: [25, 8],
  floors: [{ name: '1F', level: 0, map: [
    '    E',
    '    |',
    'A-B-CkD',
    '    | |',
    '  F-G H',
    '    k w',
    '  I-JkK',
  ] }, { name: 'B1', level: -1, map: [
    'X-Y-Z',
    '|   |',
    'W   L',
    '    |',
    '    S',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gulper', 0, 1]] },
    C: { t: 'belts', e: [['blob', 1, 3]] },
    B: { t: 'islands', e: [['snake', 1, 3]], item: 'key', how: 'floor' },
    A: { t: 'empty', e: [['gulper', 1, 2]], item: 'key', how: 'clear' },
    D: { t: 'lanes', e: [['gulper', 1, 1], ['boing', 0, 2]], item: 'map', how: 'floor' },
    H: { t: 'basins', e: [['wraith', 1, 2]], item: 'key', how: 'clear' },
    G: { t: 'checker', e: [['wrap', 1, 2], ['wraith', 1, 2]] },
    F: { t: 'pits', e: [['boing', 0, 2]], item: 'bombs4', how: 'clear' },
    I: { t: 'icefield', e: [['blob', 1, 3]], item: 'compass', how: 'floor' },
    J: mini('pillars', ['up', 'left', 'right']),
    K: { t: 'vigil', e: [['snake', 1, 3]] },
    L: boss('twin'),
    S: shard,
    X: { t: 'zig', e: [['gulper', 1, 2]] },
    Y: { t: 'cistern', e: [['snake', 1, 3]], item: 'key', how: 'clear' },
    Z: { t: 'shrine', e: [['gulper', 1, 1], ['snake', 1, 2]] },
    W: pushrow([['gulper', 1, 1]]),
  },
  links: [['stairs', 'K', [3, 4], 'X', [8, 5]]],
  water: { lever: 'H', at: [11, 4], floor: 1, start: 'high', doors: [['X', 'right', 'low'], ['X', 'down', 'high']] },
  cellars: { c1: { item: 'bracer' } },
});

// the Cinderdeep: two floors down to its guardian; a shaft in the far cell drops to the big chest
V[6] = draw({
  name: 'CINDERDEEP VAULT', pal: 7, major: 'horn', at: [18, 1],
  floors: [{ name: '1F', level: 0, map: [
    '  AwB C',
    '    | |',
    'D-F-GkH-E',
    'b   k |',
    'I J-K M',
    '|   |',
    'N   O',
  ] }, { name: 'B1', level: -1, map: [
    'P-Q-R',
    '  k',
    '  T',
  ] }, { name: 'B2', level: -2, map: [
    'U',
    '|',
    'V',
    '|',
    'S',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 0, 2]], traps: lamp },
    H: { t: 'cross', e: [['cinder', 1, 3]] },
    C: { t: 'belts', e: [['hexmage', 0, 2]], item: 'key', how: 'clear' },
    M: { t: 'pits', e: [['cinder', 0, 4]], item: 'key', how: 'floor' },
    G: { t: 'ring', e: [['bulwark', 1, 2]] },
    B: { t: 'checker', e: [['grasp', 0, 1], ['cinder', 1, 2]], item: 'map', how: 'floor' },
    A: { t: 'empty', e: [['cinder', 1, 3]], item: 'key', how: 'clear' },
    F: { t: 'icefield', e: [['wrap', 1, 3]] },
    D: { t: 'corners', e: [['hexmage', 1, 2]], item: 'compass', how: 'floor' },
    I: { t: 'moat', e: [['boing', 0, 2], ['blob', 1, 2]], traps: lamp3, item: 'bombs4', how: 'clear' },
    N: { t: 'sentries', e: [['cinder', 1, 3]] },
    J: { t: 'diamond', e: [['hexmage', 1, 2]], item: 'key', how: 'floor' },
    K: mini('arches', ['up', 'down']),
    O: { t: 'vigil', e: [['wraith', 1, 2]] },
    P: { t: 'nave', e: [['cinder', 1, 3]] },
    Q: { t: 'maze', e: [['cinder', 1, 3], ['wraith', 1, 1]] },
    R: pushrow([['hexmage', 1, 1]]),
    T: { t: 'alcoves', e: [['bulwark', 1, 2]] },
    U: { t: 'hall', e: [['gazer', 0, 1], ['cinder', 1, 3]], traps: lamp },
    V: boss('storm'),
    S: shard,
  },
  links: [['stairs', 'O', [12, 6], 'P', [6, 3]], ['stairs', 'T', [9, 4], 'U', [5, 4]], ['hole', 'N', [[8, 5]], 'R']],
  cellars: { c1: { item: 'horn' } },
});

// the Sandglass: the lever in its upper bulb fills the halls below, floating a pontoon to the guardian's
// stair; let out again, a channel by the store is crossed to the big chest
V[7] = draw({
  name: 'SANDGLASS VAULT', pal: 4, major: 'arrows2', at: [28, 1],
  floors: [{ name: '1F', level: 0, map: [
    '  A',
    '  k',
    'B-C-E',
    '  w |',
    '  D-F-G',
    '    k |',
    '    H I',
    '    |',
    '    J-K',
    '    |',
    '    L',
    '    |',
    '    M',
    '    |',
    '    S',
  ] }, { name: '2F', level: 1, map: [
    '  X-Y-Z',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 0, 2]], traps: lamp },
    C: { t: 'checker', e: [['wrap', 1, 3]] },
    B: { t: 'zig', e: [['kobold', 1, 3]], item: 'key', how: 'clear' },
    A: { t: 'shrine', e: [['wraith', 1, 2]] },
    D: { t: 'pits', e: [['kobold', 1, 3]], item: 'key', how: 'clear' },
    F: { t: 'belts', e: [['wraith', 1, 3]], item: 'map', how: 'floor' },
    G: { t: 'ring', e: [['slider', 0, 2], ['wraith', 1, 2]], traps: lamp2 },
    I: pushrow([['kobold', 1, 2]]),
    H: mini('center', ['up', 'down']),
    J: { t: 'cross', e: [['wrap', 1, 2], ['bulwark', 1, 2]] },
    K: { t: 'maze', e: [['wraith', 1, 3]], item: 'bombs4', how: 'clear' },
    L: { t: 'diamond', e: [['gazer', 0, 1], ['kobold', 1, 3]] },
    M: boss('warden'),
    S: shard,
    X: { t: 'nave', e: [['kobold', 1, 3]], item: 'compass', how: 'floor' },
    Y: { t: 'basins', e: [['wrap', 1, 2]] },
    Z: { t: 'stagger', e: [['wraith', 1, 3]], item: 'key', how: 'clear' },
  },
  links: [['stairs', 'A', [5, 7], 'X', [11, 4]], ['hole', 'Z', [[6, 7]], 'K']],
  water: { lever: 'Y', at: [4, 6], floor: 0, start: 'low', doors: [['G', 'down', 'low'], ['J', 'down', 'high']] },
  cellars: { c1: { item: 'arrows2' } },
});

// the Skyward: a long hall south to the stair, the guardian up the tower, the big chest at the top
V[8] = draw({
  name: 'SKYWARD VAULT', pal: 6, major: 'wand', at: [12, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-BkCwD',
    '  |',
    'F-G-H',
    '  k b',
    'I-J K',
    '  |',
    '  L',
    '  |',
    '  M',
    '  |',
    '  N',
  ] }, { name: '2F', level: 1, map: [
    'O-P-T',
    '  k',
    '  U',
    '  |',
    '  V',
    '  |',
    '  S',
  ] }, { name: '3F', level: 2, map: [
    '    X-Y-Z',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 0, 2]], traps: lamp },
    B: { t: 'belts', e: [['bulwark', 1, 2]] },
    A: { t: 'cross', e: [['hexmage', 1, 2]], item: 'key', how: 'clear' },
    C: { t: 'icefield', e: [['bat', 0, 4]], item: 'map', how: 'floor' },
    D: { t: 'empty', e: [['bat', 0, 4]], item: 'key', how: 'clear' },
    G: { t: 'ring', e: [['gazer', 0, 1], ['wraith', 1, 3]] },
    F: { t: 'checker', e: [['bulwark', 1, 2]], item: 'compass', how: 'floor' },
    H: { t: 'pits', e: [['hexmage', 1, 2]], item: 'key', how: 'floor' },
    K: { t: 'alcoves', e: [['wrap', 1, 3]], item: 'key', how: 'clear' },
    J: { t: 'lanes', e: [['wrap', 1, 3]] },
    I: { t: 'moat', e: [['boing', 0, 2], ['wrap', 1, 2]], item: 'bombs4', how: 'clear' },
    L: { t: 'rows', e: [['kobold', 1, 3]] },
    M: mini('statues', ['up', 'down']),
    N: { t: 'vigil', e: [['hexmage', 1, 2]] },
    O: { t: 'nave', e: [['bat', 0, 3]] },
    P: { t: 'diamond', e: [['kobold', 1, 3], ['hexmage', 1, 1]] },
    T: { t: 'shrine', e: [['wraith', 1, 2]] },
    U: { t: 'hall', e: [['gazer', 0, 1], ['wrap', 1, 3]], traps: lamp },
    V: boss('devil'),
    S: shard,
    X: { t: 'stagger', e: [['bat', 0, 4]] },
    Y: pushrow([['bulwark', 1, 2]]),
    Z: { t: 'crown', e: [['hexmage', 1, 2]], item: 'key', how: 'clear' },
  },
  links: [['stairs', 'N', [8, 3], 'O', [4, 6]], ['stairs', 'T', [12, 6], 'X', [10, 3]], ['hole', 'Z', [[7, 6]], 'P']],
  cellars: { c1: { item: 'wand' } },
});

// the Crown: the throne above stands beyond a moat; the lever in the cistern below lets it out
V[9] = draw({
  name: 'CROWN VAULT', short: 'CROWN', pal: 8, major: 'ring2', final: true, needs: { shards: 8 }, req: ['bow', 'arrows2'], at: [0, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-BkC',
    '  | |',
    'D-F GwH',
    'b k',
    'I J-K',
    '  |',
    'L-M',
    '  |',
    '  N',
    '  k',
    '  O',
  ] }, { name: 'B1', level: -1, map: [
    'P-Q-R',
  ] }, { name: '2F', level: 1, map: [
    '  Z',
    '  |',
    '  W',
    '  |',
    '  U',
    '  |',
    'V-T',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 1, 2]], traps: lamp },
    B: { t: 'maze', e: [['bulwark', 1, 3]] },
    A: { t: 'belts', e: [['hexmage', 1, 2]], item: 'key', how: 'clear' },
    C: { t: 'icefield', e: [['wailer', 1, 3]], item: 'map', how: 'floor' },
    G: { t: 'cross', e: [['wraith', 1, 4]] },
    H: { t: 'empty', e: [['wailer', 1, 3]], item: 'key', how: 'clear' },
    F: { t: 'checker', e: [['hexmage', 1, 2], ['grasp', 0, 1]] },
    D: { t: 'pits', e: [['gulper', 1, 2]], item: 'compass', how: 'floor' },
    I: { t: 'moat', e: [['cinder', 1, 4]], item: 'bombs4', how: 'clear' },
    J: { t: 'ring', e: [['wrap', 1, 3]] },
    K: { t: 'diamond', e: [['bulwark', 1, 2], ['wrap', 1, 2]], item: 'key', how: 'floor' },
    M: mini('statues', ['up', 'down', 'left']),
    L: { t: 'vigil', e: [['wraith', 1, 2]] },
    N: { t: 'rows', e: [['kobold', 1, 3]] },
    O: { t: 'shrine', e: [['hexmage', 1, 2]] },
    P: { t: 'nave', e: [['cinder', 1, 3]] },
    Q: { t: 'basins', e: [['gulper', 1, 2]] },
    R: pushrow([['bone', 1, 3]]),
    T: { t: 'zig', e: [['wraith', 1, 3]] },
    V: { t: 'alcoves', e: [['wailer', 1, 3]], item: 'key', how: 'clear' },
    U: { t: 'lanes', e: [['gulper', 1, 2]] },
    W: { t: 'hall', e: [['gazer', 1, 2], ['wraith', 1, 4]], traps: lamp, shut: ['up'], opens: 'clear' },
    Z: boss('gast', ['down']),
  },
  links: [['stairs', 'L', [4, 6], 'P', [4, 7]], ['stairs', 'O', [5, 3], 'T', [10, 4]]],
  water: { lever: 'Q', at: [5, 3], floor: 2, start: 'high', doors: [['U', 'up', 'low'], ['T', 'left', 'high']] },
  cellars: { c1: { item: 'ring2' } },
});

// The Sunken Forge moved to the north lake; its rooms are the same.
V[10] = JSON.parse(JSON.stringify(QS.VAULTS_Q1[10]));

})(globalThis.HH = globalThis.HH || {});

// First Quest vaults 1-9 (V3: redrawn by hand, original layouts), drawn as maps with QS.drawVault
// (63_vaults.js). Each holds its mini-boss halfway (miniHere), the big chest under a push block (the
// cellar, with the vault's major item), and in vaults 6-9 more floors: the Graveward's crypt, the Fen
// Stone's basement with the lever that drains the fen, the Ember Vault's forge and tower, and the
// Summit's tower with the guardian at the top. Every vault keeps to the screens it had under the map.
(function (HH) {
'use strict';
const QS = HH.quests, V = QS.VAULTS_Q1, draw = QS.drawVault;
const shutBoss = { shut: ['down', 'up'], opens: 'boss' };
const boss = (type, shut) => ({ t: 'boss', boss: type, shut: shut || ['up', 'down'], opens: 'boss' });
const shard = { t: 'shard', item: 'shard', how: 'floor' };
const mini = (t, shut) => ({ t, miniHere: true, shut, opens: 'clear' });
const push = { t: 'push', push: [7, 5], stairs: [11, 3], cellar: 'c1' }, pushrow = (e) => ({ t: 'pushrow', e, push: [8, 5], stairs: [12, 3], cellar: 'c1' });

V[1] = draw({
  name: 'TIDEPOOL VAULT', pal: 0, major: 'boom1', at: [9, 6],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-BkC',
    '|   |',
    'D-F G',
    '  | b',
    'H-IkJ',
    '    |',
    '    M',
    '    |',
    '    S',
  ] }],
  rooms: {
    E: { t: 'statues' },
    B: { t: 'pillars', e: [['blob', 0, 4]] },
    A: { t: 'corners', e: [['bone', 0, 3]], item: 'key', how: 'clear' },
    C: { t: 'empty', e: [['slider', 0, 2], ['blob', 0, 1]], traps: [[2, 2], [13, 8]], item: 'compass', how: 'floor' },
    D: { t: 'moat', e: [['blob', 0, 3]], item: 'map', how: 'clear' },
    F: mini('center', ['left', 'down']),
    G: pushrow([['bone', 0, 2]]),
    H: { t: 'pool', e: [['kobold', 0, 3]], item: 'key', how: 'clear' },
    I: { t: 'diamond', e: [['kobold', 0, 2], ['blob', 0, 2]], item: 'bombs4', how: 'clear' },
    J: { t: 'rows', e: [['blob', 1, 3]], shut: ['down'], opens: 'clear' },
    M: boss('gorgle'),
    S: shard,
  },
  cellars: { c1: { item: 'boom1' } },
});

V[2] = draw({
  name: 'BRAMBLE VAULT', pal: 1, major: 'bow', at: [2, 6],
  floors: [{ name: '1F', level: 0, map: [
    '  E P',
    '  | |',
    'A-B-C',
    '| k',
    'D F',
    'k b',
    'G-H-I',
    '  k',
    '  J',
    '  |',
    '  M',
    '  |',
    '  S',
  ] }],
  rooms: {
    E: { t: 'statues' },
    B: { t: 'pillars', e: [['snake', 0, 3]] },
    A: { t: 'rows', e: [['bone', 0, 3]], item: 'key', how: 'clear' },
    C: { t: 'corners', e: [['wraith', 0, 3]], item: 'map', how: 'floor' },
    P: push,
    D: { t: 'moat', e: [['blob', 1, 3]], item: 'compass', how: 'floor' },
    F: { t: 'islands', e: [['snake', 0, 4]], item: 'key', how: 'clear' },
    G: mini('maze', ['up', 'right']),
    H: { t: 'hall', e: [['kobold', 0, 3]], item: 'bottle', how: 'clear' },
    I: { t: 'zig', e: [['wraith', 0, 4]], item: 'key', how: 'clear' },
    J: { t: 'bars', e: [['blob', 0, 4]], item: 'bombs4', how: 'clear', shut: ['down'], opens: 'clear' },
    M: boss('coilhead'),
    S: shard,
  },
  cellars: { c1: { item: 'bow' } },
});

V[3] = draw({
  name: 'HIGHCRAG VAULT', pal: 2, major: 'raft', at: [7, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-BkC',
    '|',
    'DkF-G-HkI',
    '|     |',
    'J     K',
    '      |',
    '      M',
  ] }],
  rooms: {
    E: { t: 'statues' },
    B: { t: 'rows', e: [['kobold', 0, 3]], item: 'key', how: 'clear' },
    A: { t: 'pillars', e: [['bone', 0, 3]], item: 'map', how: 'clear' },
    C: { t: 'corners', e: [['slider', 0, 2], ['blob', 0, 3]], traps: [[2, 2], [13, 8]], item: 'key', how: 'floor' },
    D: { t: 'ring', e: [['bulwark', 0, 2]], item: 'compass', how: 'floor' },
    F: mini('center', ['left', 'right']),
    G: { t: 'maze', e: [['bulwark', 0, 2]], item: 'key', how: 'clear' },
    H: { t: 'diamond', e: [['kobold', 0, 3]], shut: ['down'], opens: 'clear' },
    I: pushrow([['bone', 0, 2]]),
    J: { t: 'pool', e: [['blob', 1, 2]], item: 'bombs4', how: 'clear' },
    K: boss('tyrant'),
    M: shard,
  },
  cellars: { c1: { item: 'raft' } },
});

V[4] = draw({
  name: 'MIRROR LAKE VAULT', pal: 3, major: 'ladder', at: [21, 6],
  floors: [{ name: '1F', level: 0, map: [
    '  S',
    '  |',
    '  M',
    '  |',
    'AbB',
    '  |',
    '  CkD',
    '    |',
    'F-G-H',
    '|',
    'I-JkK',
    '  |',
    '  E',
  ] }],
  rooms: {
    E: { t: 'statues' },
    J: { t: 'lanes', e: [['blob', 1, 3]] },
    I: { t: 'islands', e: [['snake', 0, 4]], item: 'key', how: 'clear' },
    K: { t: 'moat', e: [['wraith', 0, 3]], item: 'compass', how: 'floor' },
    F: { t: 'corners', e: [['boing', 0, 2], ['snake', 0, 2]], traps: [[3, 3], [12, 7]], item: 'map', how: 'floor' },
    G: mini('pool', ['left', 'right']),
    H: { t: 'pillars', e: [['wraith', 0, 4]], item: 'key', how: 'clear' },
    D: push,
    C: { t: 'maze', e: [['gulper', 0, 2]], item: 'bombs4', how: 'clear' },
    B: { t: 'rows', e: [['snake', 0, 3], ['wraith', 0, 2]], shut: ['up'], opens: 'clear' },
    A: { t: 'bars', e: [['blob', 1, 3]], item: 'key', how: 'floor' },
    M: boss('twin'),
    S: shard,
  },
  cellars: { c1: { item: 'ladder' } },
});

V[5] = draw({
  name: 'DUNE VAULT', pal: 4, major: 'horn', at: [27, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-B-C',
    '| k k',
    'DbF G',
    '    |',
    '  H-I',
    '  |',
    'J-K',
    '  |',
    '  M',
    '  |',
    '  S',
  ] }],
  rooms: {
    E: { t: 'statues' },
    B: { t: 'center', e: [['wrap', 0, 2]] },
    A: { t: 'zig', e: [['kobold', 1, 2]], item: 'key', how: 'clear' },
    C: { t: 'hall', e: [['slider', 0, 2], ['wraith', 0, 3]], traps: [[2, 2], [13, 2]], item: 'key', how: 'floor' },
    D: { t: 'pool', e: [['blob', 1, 3]], item: 'compass', how: 'floor' },
    F: { t: 'ring', e: [['wrap', 0, 3]], item: 'map', how: 'floor' },
    G: mini('corners', ['up', 'down']),
    I: { t: 'maze', e: [['kobold', 1, 3]], item: 'key', how: 'clear' },
    H: { t: 'islands', e: [['wrap', 0, 2], ['wraith', 0, 2]], item: 'bombs4', how: 'clear' },
    K: { t: 'diamond', e: [['kobold', 1, 2], ['wrap', 0, 1]], shut: ['down'], opens: 'clear' },
    J: push,
    M: boss('devil'),
    S: shard,
  },
  cellars: { c1: { item: 'horn' } },
});

// the Graveward: a hole in an old grave drops into the crypt below, where the guardian sleeps
V[6] = draw({
  name: 'GRAVEWARD VAULT', pal: 5, major: 'wand', req: ['bow', 'arrows'], at: [2, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-BkC',
    '| | |',
    'DbF-G',
    '| k',
    'H I',
    '  |',
    '  J-K',
    '  |',
    'L-N',
  ] }, { name: 'B1', level: -1, map: [
    'Y-XkZ',
    '  |',
    '  M',
    '  |',
    '  T',
  ] }],
  rooms: {
    E: { t: 'statues' },
    B: { t: 'pillars', e: [['bone', 1, 3]] },
    A: { t: 'corners', e: [['wailer', 0, 2]], item: 'key', how: 'clear' },
    C: { t: 'rows', e: [['grasp', 0, 1], ['wrap', 0, 2]], item: 'compass', how: 'floor' },
    D: { t: 'maze', e: [['wailer', 0, 3]], item: 'map', how: 'clear' },
    F: { t: 'ring', e: [['bulwark', 0, 2]], item: 'key', how: 'floor' },
    G: { t: 'islands', e: [['wrap', 0, 3]], item: 'key', how: 'clear' },
    H: { t: 'stagger', e: [['bone', 1, 2]] },
    I: mini('arches', ['up', 'down']),
    J: { t: 'hall', e: [['grasp', 0, 1], ['bulwark', 0, 2]] },
    K: { t: 'bars', e: [['wrap', 0, 3]], item: 'bombs4', how: 'clear' },
    L: { t: 'diamond', e: [['wailer', 0, 3]], item: 'key', how: 'floor' },
    N: { t: 'vigil', e: [['bone', 1, 2]] },
    X: { t: 'nave', e: [['wailer', 0, 2]] },
    Y: { t: 'alcoves', e: [['wrap', 0, 2]] },
    Z: pushrow([['bone', 1, 2]]),
    M: boss('eyestalk'),
    T: shard,
  },
  links: [['stairs', 'N', [12, 6], 'X', [6, 3]], ['hole', 'H', [[8, 4]], 'Y']],
  cellars: { c1: { item: 'wand' } },
});

// the Fen Stone: the fen's water stands in the halls; a lever in the basement lets it out (and in again)
V[7] = draw({
  name: 'FEN STONE VAULT', pal: 6, major: 'bracer', at: [0, 11],
  floors: [{ name: '1F', level: 0, map: [
    '  A-B',
    '  |',
    'E-C-D',
    '  | k',
    '  F-G-H-I',
    '  | | |',
    '  J-K L',
    '      |',
    '      M',
  ] }, { name: 'B1', level: -1, map: [
    'Y-XkZ',
    '  |',
    '  W',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 0, 2]], traps: [[2, 2], [13, 2]] },
    C: { t: 'center', e: [['hexmage', 0, 2]] },
    A: { t: 'pillars', e: [['bulwark', 1, 2]], item: 'key', how: 'clear' },
    B: { t: 'rows', e: [['bulwark', 1, 2]], item: 'compass', how: 'floor' },
    D: { t: 'corners', e: [['boing', 0, 2], ['wraith', 0, 2]], traps: [[3, 3], [12, 7]], item: 'map', how: 'floor' },
    F: mini('statues', ['up', 'right', 'down']),
    G: { t: 'ring', e: [['hexmage', 0, 3]] },
    H: { t: 'zig', e: [['wraith', 0, 4]], item: 'key', how: 'clear' },
    I: { t: 'islands', e: [['wraith', 0, 4]], item: 'bombs4', how: 'clear' },
    J: { t: 'vigil', e: [['wraith', 0, 2]] },
    K: { t: 'maze', e: [['gazer', 0, 2], ['bulwark', 1, 2]], traps: [[2, 2], [13, 8]] },
    L: boss('storm'),
    M: shard,
    X: { t: 'shrine' },
    Y: { t: 'basins', e: [['hexmage', 0, 2]] },
    Z: pushrow([['hexmage', 0, 1]]),
    W: { t: 'ring', e: [['wraith', 0, 3]], item: 'key', how: 'clear' },
  },
  links: [['stairs', 'J', [8, 4], 'X', [7, 7]]],
  water: { lever: 'Y', at: [11, 7], floor: 0, start: 'high', doors: [['H', 'down', 'low'], ['I', 'left', 'high']] },
  cellars: { c1: { item: 'bracer' } },
});

// the Ember Vault: a forge below with the master key, a tower above with the big chest, and a hole
// from the tower back down into the halls
V[8] = draw({
  name: 'EMBER VAULT', pal: 7, major: 'arrows2', at: [22, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-B-C',
    '| k |',
    'DbF G',
    '| | |',
    'HbI-J',
    '  |',
    '  K',
    '  |',
    '  M',
    '  |',
    '  S',
  ] }, { name: 'B1', level: -1, map: [
    'RbQ-P',
  ] }, { name: '2F', level: 1, map: [
    '  VkT',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 0, 2]], traps: [[2, 2], [13, 2]] },
    B: { t: 'pillars', e: [['cinder', 0, 4]] },
    A: { t: 'lanes', e: [['wrap', 1, 3]], item: 'key', how: 'clear' },
    C: { t: 'corners', e: [['hexmage', 0, 2]], item: 'map', how: 'floor' },
    D: { t: 'zig', e: [['cinder', 0, 4]], item: 'compass', how: 'clear' },
    F: { t: 'center', e: [['bulwark', 1, 3]], item: 'key', how: 'floor' },
    G: { t: 'vigil', e: [['wraith', 1, 2]] },
    H: { t: 'moat', e: [['boing', 0, 2], ['blob', 1, 3]], traps: [[3, 3], [12, 7]], item: 'candle2', how: 'clear' },
    I: mini('corners', ['up', 'right', 'down']),
    J: { t: 'ring', e: [['hexmage', 0, 3]], item: 'bombs4', how: 'clear' },
    K: { t: 'diamond', e: [['cinder', 1, 3], ['wraith', 1, 2]], shut: ['down'], opens: 'clear' },
    M: boss('warden'),
    S: shard,
    P: { t: 'sentries', e: [['cinder', 0, 2]] },
    Q: { t: 'cells', e: [['cinder', 1, 3]], item: 'mkey', how: 'clear' },
    R: { t: 'crown', e: [['bulwark', 1, 2]], item: 'key', how: 'floor' },
    T: { t: 'shrine', e: [['wraith', 1, 2]] },
    V: pushrow([['bulwark', 1, 2]]),
  },
  links: [['stairs', 'G', [8, 3], 'P', [10, 7]], ['stairs', 'J', [8, 6], 'T', [12, 7]], ['hole', 'V', [[9, 7]], 'B']],
  cellars: { c1: { item: 'arrows2' } },
});

// the Summit: up through a tower to the guardian at the top; a hole in the tower drops back to the halls
V[9] = draw({
  name: 'SUMMIT VAULT', pal: 8, major: 'ring2', final: true, needs: { shards: 8 }, req: ['bow', 'arrows2'], at: [14, 0],
  floors: [{ name: '1F', level: 0, map: [
    '  E',
    '  |',
    'A-B-C',
    '|   k',
    'D-F G',
    '  | |',
    'HbI-J',
    '| |',
    'K-L',
    '  k',
    '  N',
  ] }, { name: '2F', level: 1, map: [
    '  V',
    '  |',
    '  U',
    '  |',
    'RkQ',
  ] }, { name: '3F', level: 2, map: [
    '  Z',
    '  |',
    '  W',
  ] }],
  rooms: {
    E: { t: 'statues', e: [['gazer', 0, 2]], traps: [[2, 2], [13, 2]] },
    B: { t: 'maze', e: [['bulwark', 1, 3]] },
    A: { t: 'pillars', e: [['hexmage', 1, 2]], item: 'key', how: 'clear' },
    C: { t: 'corners', e: [['wailer', 1, 3]], item: 'map', how: 'floor' },
    D: { t: 'islands', e: [['gulper', 1, 2]], item: 'compass', how: 'floor' },
    F: { t: 'ring', e: [['wrap', 1, 3]], item: 'key', how: 'floor' },
    G: { t: 'zig', e: [['wraith', 1, 4], ['boing', 0, 2]], traps: [[3, 3], [12, 7]], item: 'key', how: 'clear' },
    H: { t: 'bars', e: [['cinder', 1, 4]] },
    I: mini('statues', ['up', 'right', 'down']),
    J: { t: 'moat', e: [['hexmage', 1, 2], ['grasp', 0, 1]] },
    K: { t: 'rows', e: [['kobold', 1, 3]], item: 'bombs4', how: 'clear' },
    L: { t: 'diamond', e: [['bulwark', 1, 2], ['wrap', 1, 2]] },
    N: { t: 'vigil', e: [['wraith', 1, 2]] },
    Q: { t: 'nave', e: [['kobold', 1, 3]] },
    R: pushrow([['bone', 1, 3]]),
    U: { t: 'alcoves', e: [['wraith', 1, 3]], item: 'key', how: 'clear' },
    V: { t: 'shrine', e: [['hexmage', 1, 2]] },
    W: { t: 'hall', e: [['gazer', 0, 2], ['wraith', 1, 4]], traps: [[2, 2], [13, 2]], shut: ['up'], opens: 'clear' },
    Z: boss('gast', ['down']),
  },
  links: [['stairs', 'N', [4, 6], 'Q', [4, 7]], ['stairs', 'V', [5, 3], 'W', [3, 6]], ['hole', 'U', [[3, 4]], 'K']],
  cellars: { c1: { item: 'ring2' } },
});

// The Sunken Forge: an optional vault with no shard. The Grapple Claw lies halfway in; the rooms past
// it need the claw (a wide chasm with posts on both sides, a key on an island). Its guardian guards a
// purse of shells. gate: a logic token needed to reach a room (see L.vault).
V[10] = {
  name: 'SUNKEN FORGE', short: 'FORGE', pal: 5, entry: [3, 7], side: true, prize: 'purse',
  rooms: {
    '3,7': { t: 'statues' },
    '3,6': { t: 'pillars', e: [['bat', 0, 3], ['blob', 0, 2]] },
    '3,5': { t: 'ring', e: [['kobold', 0, 3]], item: 'grapple', how: 'clear', shut: ['up'], opens: 'clear' },
    '3,4': { t: 'chasm', e: [['bat', 0, 2]] },
    '3,3': { t: 'keyisle', e: [['bat', 0, 3]], item: 'key', how: 'floor', gate: 'grapple' },
    '3,2': Object.assign({ t: 'boss', boss: 'tyrant' }, shutBoss),
  },
  doors: [[3, 7, 'up', 'o'], [3, 6, 'up', 'o'], [3, 5, 'up', 'o'], [3, 4, 'up', 'o'], [3, 3, 'up', 'k']],
  cellars: {},
};

})(globalThis.HH = globalThis.HH || {});

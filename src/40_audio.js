// Audio: a Web Audio synth, a note-data music sequencer and the sound effects. The same notes
// are played by a chip (Classic), a warm band (Modern) or a synthesized orchestra (Ultra),
// following the graphics mode. All music and effects are original; nothing is sampled.
// Song format: each channel is a string of tokens NOTE[:LEN], e.g. "d5:2 f#5:1 r:3".
// NOTE is a pitch (c4, f#4, bb3), 'r' for a rest, or a drum on the noise channel
// (k kick, s snare, h hat). LEN counts steps; a token without one reuses the last length.
// A '~' before a note (~d4) slides into it from the note before: a trombone gliss (M2).
// A song's bpm counts beats; div says how many steps make one beat.
(function (HH) {
'use strict';
const A = HH.audio = { ctx: null, ready: false, track: '', song: null, muted: false };
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

A.midi = function (tok) {
  const m = /^([a-g])([#b]?)(-?\d)$/.exec(tok);
  if (!m) return null;
  return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
};
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// how long a gliss takes to arrive: most of a short note, a third of a second at most
A.glissT = (dur) => Math.min(0.32, dur * 0.6);

// "d5:2 e5 r:4" -> [[pitch or drum or null, steps], ...]
A.parse = function (str) {
  const out = [];
  let len = 1;
  for (const tok of String(str).trim().split(/\s+/)) {
    if (!tok) continue;
    const [n, l] = tok.split(':');
    if (l !== undefined) { len = +l; if (!(len > 0)) throw new Error('bad length ' + tok); }
    let v;
    if (n === 'r') v = null;
    else if (n === 'k' || n === 's' || n === 'h') v = n;
    else { const gl = n[0] === '~'; v = A.midi(gl ? n.slice(1) : n); if (v === null) throw new Error('bad note ' + tok); if (gl) { out.push([v, len, 'gl']); continue; } }
    out.push([v, len]);
  }
  return out;
};
A.steps = (str) => A.parse(str).reduce((s, e) => s + e[1], 0);

// ---------- composition helpers ----------
const rep = (s, n) => Array(n).fill(s).join(' ');
// one chord arpeggiated as `n` notes of `len` steps: "d4 f#4 a4" -> d4 f#4 a4 d5? (cycles up and back)
function arp(chord, n, len) {
  const c = chord.split(' '), seq = c.concat(c.slice(1, -1).reverse());
  const o = [];
  for (let i = 0; i < n; i++) o.push(seq[i % seq.length] + (i === 0 ? ':' + len : ''));
  return o.join(' ');
}
// a bass note bouncing between two pitches
const bounce = (a, b, n, len) => Array.from({ length: n }, (_, i) => (i % 2 ? b : a) + (i === 0 ? ':' + len : '')).join(' ');

// ---------- the songs (original compositions) ----------
// Lengths of every channel in a song must match; tests check this.
const S = A.songs = {};

// Title: "Hollow Isles" — A minor rising to C, a call to set out.
S.title = {
  bpm: 112, div: 4,
  p1: 'a4:4 e5:4 d5:2 c5:2 b4:4  c5:6 d5:2 e5:8  f5:4 e5:4 d5:2 c5:2 d5:4  e5:16 ' +
      'a5:4 g5:4 e5:2 d5:2 c5:4  d5:6 e5:2 g5:8  f5:4 a5:4 g5:2 f5:2 e5:2 d5:2  e5:4 c5:4 a4:8',
  p2: 'c5:8 a4:8  e4:8 g4:8  a4:8 f4:8  g#4:16  c5:8 a4:8  b4:8 d5:8  a4:8 b4:8  c5:8 e4:8',
  t: bounce('a2', 'a3', 8, 2) + ' ' + bounce('c3', 'c4', 8, 2) + ' ' + bounce('d3', 'd4', 8, 2) + ' ' + bounce('e2', 'e3', 8, 2) + ' ' +
     bounce('f2', 'f3', 8, 2) + ' ' + bounce('g2', 'g3', 8, 2) + ' ' + bounce('d3', 'd4', 4, 2) + ' ' + bounce('e2', 'e3', 4, 2) + ' ' + bounce('a2', 'a3', 8, 2),
  n: rep('k:4 s:4 k:2 k:2 s:4', 8),
  duty: [0.25, 0.125], vol: [0.5, 0.28, 0.55, 0.3],
};

// Overworld: "Isles Road" — a lilting 6/8 walk in D major (steps are eighths, 6 to a bar).
S.ow = {
  bpm: 100, div: 3,
  p1: 'a4:2 d5:1 f#5:2 e5:1  d5:2 c#5:1 b4:3  g4:2 b4:1 e5:2 d5:1  c#5:3 a4:3 ' +
      'a4:2 d5:1 f#5:2 a5:1  g5:2 f#5:1 e5:3  f#5:2 d5:1 e5:2 c#5:1  d5:6 ' +
      'g5:3 f#5:2 e5:1  f#5:3 d5:3  e5:2 d5:1 c#5:2 b4:1  c#5:3 a4:3 ' +
      'b4:2 c#5:1 d5:2 e5:1  f#5:2 g5:1 a5:3  g5:2 e5:1 c#5:2 e5:1  d5:3 r:3',
  p2: [arp('d4 f#4 a4', 6, 1), arp('b3 d4 f#4', 6, 1), arp('g3 b3 e4', 6, 1), arp('a3 c#4 e4', 6, 1),
       arp('d4 f#4 a4', 6, 1), arp('e4 g4 b4', 6, 1), arp('d4 f#4 a4', 3, 1), arp('a3 c#4 e4', 3, 1), arp('d4 f#4 a4', 6, 1),
       arp('g3 b3 d4', 6, 1), arp('d4 f#4 a4', 6, 1), arp('a3 c#4 e4', 6, 1), arp('a3 c#4 e4', 6, 1),
       arp('b3 d4 f#4', 6, 1), arp('d4 f#4 a4', 6, 1), arp('a3 c#4 g4', 6, 1), arp('d4 f#4 a4', 6, 1)].join(' '),
  t: 'd3:3 a2:3  b2:3 f#2:3  e2:3 b2:3  a2:3 e2:3  d3:3 a2:3  e2:3 b2:3  d3:3 a2:3  d3:3 a2:3 ' +
     'g2:3 d3:3  d3:3 a2:3  a2:3 e2:3  a2:3 c#3:3  b2:3 f#2:3  d3:3 a2:3  a2:3 e2:3  d3:3 r:3',
  n: rep('k:1 h h s:1 h h', 16),
  duty: [0.5, 0.125], vol: [0.42, 0.2, 0.55, 0.22],
};

// Vaults: "Under the Stones" — slow E phrygian, the bass creeping a half step.
S.dungeon = {
  bpm: 84, div: 4,
  p1: 'e4:6 f4:2 g4:8  f4:4 e4:4 d4:8  e4:6 f4:2 a4:6 g4:2  f4:16 ' +
      'g4:6 a4:2 bb4:8  a4:4 g4:4 f4:8  e4:4 f4:4 g4:4 f4:4  e4:16',
  p2: 'b3:8 g3:8  a3:8 f3:8  b3:8 g3:8  c4:8 a3:8  d4:8 bb3:8  a3:8 f3:8  g3:8 c4:8  b3:16',
  t: rep('e2:2 r:2 e2:2 f2:2 r:2 f2:2 e2:4', 8),
  n: rep('k:4 r:4 h:2 r:2 k:2 h:2', 8),
  duty: [0.25, 0.5], vol: [0.4, 0.16, 0.6, 0.16],
};

// Ruins (R1): "Fallen Stones" — D lydian (the raised fourth, g#) in an unhurried 3/4, a lone tune over
// plucked arpeggios, open and a little wistful: old walls under the sky.
{
  const CH = { D: ['d4', 'a4', 'f#4', 'd2'], E: ['e4', 'b4', 'g#4', 'e2'], Bm: ['b3', 'f#4', 'd4', 'b1'], Fm: ['f#3', 'c#4', 'a3', 'f#2'], A: ['a3', 'e4', 'c#4', 'a1'] };
  const bars = ['D', 'E', 'Bm', 'D', 'D', 'E', 'Fm', 'E', 'A', 'E', 'Bm', 'A', 'D', 'E', 'A', 'D'];
  S.ruin = {
    bpm: 92, div: 2,
    p1: 'a4:4 g#4:1 a4:1  b4:3 a4:1 f#4:2  e4:4 d4:2  a4:6 ' +
        'd5:4 c#5:1 b4:1  a4:3 g#4:1 e4:2  f#4:2 g#4:2 a4:2  b4:6 ' +
        'c#5:4 d5:1 e5:1  d5:3 b4:1 g#4:2  a4:2 f#4:2 d4:2  e4:6 ' +
        'f#4:2 a4:2 d5:2  c#5:3 b4:1 g#4:2  a4:3 g#4:1 e4:2  d4:6',
    p2: bars.map((b) => { const [x, y, z] = CH[b]; return `${x}:1 ${y} ${z} ${y} ${x} ${z}`; }).join(' '),
    t: bars.map((b) => CH[b][3] + ':6').join(' '),
    n: rep('h:1 r:5', 16),
    duty: [0.25, 0.125], vol: [0.38, 0.13, 0.5, 0.05],
  };
}

// The last vault: "Crown of Ash" — B minor, a march with an eighth-note pulse.
S.final = {
  bpm: 108, div: 4,
  p1: 'b4:4 f#4:4 d5:6 c#5:2  b4:4 a4:4 f#4:8  g4:4 a4:4 b4:4 d5:4  c#5:16 ' +
      'd5:4 e5:4 f#5:6 e5:2  d5:4 c#5:4 b4:8  g5:4 f#5:4 e5:4 c#5:4  b4:16',
  p2: 'd4:8 f#4:8  d4:8 a3:8  e4:8 g4:8  f#4:8 e#4:8  f#4:8 a4:8  f#4:8 e4:8  b4:8 a#4:8  f#4:16',
  t: bounce('b2', 'b2', 8, 2) + ' ' + bounce('g2', 'g2', 8, 2) + ' ' + bounce('e2', 'e3', 8, 2) + ' ' + bounce('f#2', 'f#3', 8, 2) + ' ' +
     bounce('d3', 'd3', 8, 2) + ' ' + bounce('b2', 'b2', 8, 2) + ' ' + bounce('e2', 'e3', 4, 2) + ' ' + bounce('f#2', 'f#3', 4, 2) + ' ' + bounce('b2', 'f#2', 8, 2),
  n: rep('k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2', 8),
  duty: [0.25, 0.125], vol: [0.42, 0.2, 0.6, 0.22],
};

// Guardians: "Teeth of the Deep" — fast C minor.
S.boss = {
  bpm: 152, div: 4,
  p1: 'c5:2 eb5:2 g5:2 c6:2 b5:4 g5:4  ab5:2 g5:2 f5:2 eb5:2 f5:8  bb5:2 ab5:2 g5:2 f5:2 eb5:2 d5:2 eb5:2 f5:2  g5:4 d5:4 b4:8',
  p2: rep('g4:1 c5', 8) + ' ' + rep('ab4:1 c5', 8) + ' ' + rep('bb4:1 d5', 8) + ' ' + rep('g4:1 b4', 8),
  t: bounce('c3', 'c4', 8, 2) + ' ' + bounce('ab2', 'ab3', 8, 2) + ' ' + bounce('bb2', 'bb3', 8, 2) + ' ' + bounce('g2', 'g3', 8, 2),
  n: rep('k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2', 4),
  duty: [0.5, 0.125], vol: [0.4, 0.16, 0.6, 0.26],
};

// Caves and shops: "Lantern Light" — a quiet G major tune (steps are eighths).
S.cave = {
  bpm: 84, div: 2,
  p1: 'b4:2 d5:2 g5:3 f#5:1  e5:2 d5:2 b4:4  c5:2 e5:2 a4:3 b4:1  c5:2 b4:2 a4:4 ' +
      'b4:2 d5:2 g5:3 a5:1  b5:2 a5:2 g5:4  e5:2 c5:2 d5:3 f#4:1  g4:8',
  p2: [arp('g3 b3 d4', 8, 1), arp('e3 g3 b3', 8, 1), arp('a3 c4 e4', 8, 1), arp('d3 f#3 a3', 8, 1),
       arp('g3 b3 d4', 8, 1), arp('e3 g3 b3', 8, 1), arp('c4 e4 g4', 4, 1), arp('d3 f#3 a3', 4, 1), arp('g3 b3 d4', 8, 1)].join(' '),
  t: 'g2:4 d3:4  e2:4 b2:4  a2:4 e3:4  d2:4 a2:4  g2:4 d3:4  e2:4 b2:4  c3:4 d3:4  g2:8',
  n: 'r:64',
  duty: [0.25, 0.125], vol: [0.34, 0.14, 0.45, 0],
};

// Side games: "Fair Day" — a bouncy F major romp.
S.game = {
  bpm: 138, div: 4,
  p1: 'f5:2 a5:2 c6:2 a5:2 bb5:4 g5:4  a5:2 f5:2 g5:2 e5:2 f5:8  d5:2 f5:2 bb5:2 a5:2 g5:2 f5:2 e5:2 d5:2  c5:2 e5:2 g5:2 bb5:2 a5:4 r:4',
  p2: rep('r:2 a4:2', 2) + ' ' + rep('r:2 bb4:2', 2) + ' ' + rep('r:2 bb4:2', 2) + ' ' + rep('r:2 a4:2', 2) + ' ' +
      rep('r:2 d5:2', 2) + ' ' + rep('r:2 e5:2', 2) + ' ' + rep('r:2 bb4:2', 4),
  t: 'f2:2 c3 f2 c3 g2 d3 g2 d3  c3:2 g2 c3 g2 f2 c3 f2 c3  bb2:2 f3 bb2 f3 c3 g3 c3 g3  c3:2 g2 c3 g2 c3 g2 c3 g2',
  n: rep('k:2 h:2 s:2 h:2', 8),
  duty: [0.125, 0.25], vol: [0.4, 0.2, 0.55, 0.22],
};

// Towns: "Market Morning" — a busy A major tune for streets and inns (steps are eighths).
S.town = {
  bpm: 108, div: 2,
  p1: 'a4:2 c#5:1 e5:1 a5:2 e5:2  f#5:2 e5:1 d5:1 c#5:4  d5:2 f#5:1 a5:1 g#5:2 e5:2  e5:3 d5:1 c#5:2 b4:2 ' +
      'a4:2 c#5:1 e5:1 a5:2 c#6:2  b5:2 a5:1 g#5:1 f#5:4  e5:2 a5:1 g#5:1 f#5:2 d5:2  b4:2 c#5:2 a4:4 ' +
      'd5:3 e5:1 f#5:2 d5:2  e5:3 f#5:1 g#5:2 e5:2  f#5:2 a5:2 e5:2 c#5:2  d5:2 c#5:1 b4:1 c#5:4 ' +
      'd5:3 e5:1 f#5:2 a5:2  g#5:2 f#5:1 e5:1 d5:2 b4:2  c#5:2 e5:2 b4:2 g#4:2  a4:6 r:2',
  p2: ['a3 c#4 e4', 'd4 f#4 a4', 'b3 d4 f#4', 'b3 e4 g#4', 'a3 c#4 e4', 'b3 e4 g#4', 'b3 d4 f#4', 'a3 c#4 e4',
       'd4 f#4 a4', 'b3 e4 g#4', 'a3 c#4 f#4', 'a3 c#4 e4', 'd4 f#4 a4', 'b3 e4 g#4', 'b3 e4 g#4', 'a3 c#4 e4'].map(c => arp(c, 8, 1)).join(' '),
  t: [['a2', 'e3'], ['d3', 'a2'], ['b2', 'f#2'], ['e2', 'b2'], ['a2', 'e3'], ['e2', 'b2'], ['b2', 'f#2'], ['a2', 'e3'],
      ['d3', 'a2'], ['e2', 'b2'], ['f#2', 'c#3'], ['a2', 'e3'], ['d3', 'a2'], ['e2', 'b2'], ['e2', 'g#2'], ['a2', 'a2']].map(([r, f]) => bounce(r, f, 4, 2)).join(' '),
  n: rep('k:2 h:2 s:2 h:2', 16),
  duty: [0.25, 0.125], vol: [0.4, 0.17, 0.5, 0.2],
};

// The ending: "Home Shore" — slow D major (steps are eighths).
S.ending = {
  bpm: 76, div: 2,
  p1: 'f#5:3 e5:1 d5:2 a4:2  b4:4 a4:4  g4:2 b4:2 e5:3 d5:1  c#5:8 ' +
      'd5:3 e5:1 f#5:2 a5:2  g5:4 f#5:2 e5:2  d5:2 b4:2 e5:2 c#5:2  d5:8',
  p2: [arp('d4 f#4 a4', 8, 1), arp('g3 b3 d4', 8, 1), arp('e3 g3 b3', 8, 1), arp('a3 c#4 e4', 8, 1),
       arp('b3 d4 f#4', 8, 1), arp('g3 b3 d4', 8, 1), arp('e3 g3 b3', 4, 1), arp('a3 c#4 e4', 4, 1), arp('d4 f#4 a4', 8, 1)].join(' '),
  t: 'd3:4 a2:4  g2:4 d3:4  e2:4 g2:4  a2:8  b2:4 f#2:4  g2:4 a2:4  b2:4 a2:4  d3:8',
  n: 'r:64',
  duty: [0.25, 0.125], vol: [0.42, 0.18, 0.5, 0],
};

// ---------- the regions' overworld themes (M1). All original; each region's flavour comes from its
// scale and rhythm, so it carries into the chip, with the band and the orchestra adding colour.
// Meadow and forest keep "Isles Road" above.
const trem = (n, k) => n + ':1' + (k > 1 ? ' ' + Array(k - 1).fill(n).join(' ') : ''); // a note picked over and over (balalaika)
const perBar = (list, fn) => list.map(fn).join(' ');

// Desert: "Glass Sands" — D in the Hijaz mode (the raised step), an oud-like figure, a doum-tek drum.
{
  const H = { D: ['d4', 'a4', 'f#4', 'd2', 'a2'], Eb: ['eb4', 'bb4', 'g4', 'eb2', 'bb2'], G: ['g3', 'd4', 'bb3', 'g2', 'd3'], C: ['c4', 'g4', 'eb4', 'c2', 'g2'] };
  const bars = ['D', 'Eb', 'G', 'D', 'D', 'G', 'C', 'D', 'G', 'D', 'C', 'D', 'D', 'Eb', 'C', 'D'];
  S.dunes = {
    bpm: 96, div: 2,
    p1: 'd5:2 eb5:1 f#5:1 g5:2 f#5:2  eb5:1 f#5:1 eb5:1 d5:1 d5:4  a4:2 bb4:1 c5:1 d5:2 c5:1 bb4:1  a4:3 g4:1 a4:4 ' +
        'd5:2 eb5:1 f#5:1 a5:2 g5:1 f#5:1  g5:1 a5:1 bb5:2 a5:1 g5:1 f#5:2  eb5:1 f#5:1 g5:1 f#5:1 eb5:2 c5:2  d5:8 ' +
        'g5:2 a5:1 bb5:1 a5:2 g5:2  f#5:1 g5:1 f#5:1 eb5:1 d5:4  c5:1 d5:1 eb5:2 d5:1 c5:1 bb4:2  a4:3 bb4:1 a4:2 g4:2 ' +
        'f#4:1 g4:1 a4:2 bb4:1 c5:1 d5:2  eb5:2 d5:1 c5:1 bb4:2 a4:2  bb4:1 a4:1 g4:1 f#4:1 eb4:2 f#4:2  d4:6 r:2',
    p2: perBar(bars, (b) => { const [x, y, z] = H[b]; return `${x}:1 ${y} ${x} ${x} ${y} ${x} ${z}:2`; }),
    t: perBar(bars, (b) => { const r = H[b][3], f = H[b][4]; return `${r}:3 ${r}:1 r:2 ${f}:2`; }),
    n: rep('k:1 s:1 h:1 s:1 k:1 h:1 s:1 h:1', 16),
    duty: [0.125, 0.25], vol: [0.4, 0.15, 0.55, 0.2],
  };
}

// Highland and summit: "Long Steppe" — A minor, broad and heavy, the harmony picked in tremolo.
{
  const C = { Am: ['c4', 'e4', 'a2', 'e2'], Em: ['b3', 'g4', 'e2', 'b2'], F: ['a3', 'c4', 'f2', 'c3'], E: ['g#3', 'b3', 'e2', 'b2'],
    G: ['b3', 'd4', 'g2', 'd3'], C: ['e4', 'g4', 'c3', 'g2'], Dm: ['a3', 'f4', 'd2', 'a2'] };
  const bars = ['Am', 'Em', 'F', 'E', 'Am', 'G', 'E', 'Am', 'C', 'Dm', 'Am', 'G', 'Am', 'Dm', 'E', 'Am'];
  S.steppe = {
    bpm: 84, div: 4,
    p1: 'a4:8 c5:4 b4:4  a4:4 g4:4 e4:8  f4:6 g4:2 a4:4 c5:4  b4:12 r:4 ' +
        'e5:8 d5:4 c5:4  b4:4 c5:4 d5:8  c5:4 b4:4 a4:4 g#4:4  a4:16 ' +
        'c5:6 d5:2 e5:4 e5:4  f5:8 e5:4 d5:4  e5:6 d5:2 c5:4 a4:4  b4:8 g4:8 ' +
        'a4:4 c5:4 e5:4 a5:4  g5:6 f5:2 e5:4 d5:4  c5:4 d5:4 b4:4 g#4:4  a4:12 r:4',
    p2: perBar(bars, (b) => trem(C[b][0], 8) + ' ' + trem(C[b][1], 8)),
    t: perBar(bars, (b) => `${C[b][2]}:4 ${C[b][3]} ${C[b][2]} ${C[b][3]}`),
    n: rep('k:4 r:4 s:4 r:4', 16),
    duty: [0.25, 0.125], vol: [0.42, 0.13, 0.58, 0.2],
  };
}

// Swamp and graveyard: "Moor Lament" — E dorian in a slow 6/8, a whistle over a drone.
{
  const R = { Em: ['e2', 'b2'], D: ['d2', 'a2'], G: ['g2', 'd3'], A: ['a2', 'e2'] };
  const bars = ['Em', 'D', 'Em', 'Em', 'Em', 'D', 'D', 'Em', 'G', 'Em', 'A', 'A', 'G', 'D', 'Em', 'Em'];
  S.moor = {
    bpm: 66, div: 3,
    p1: 'e5:3 d5:1 b4:2  a4:2 b4:1 d5:3  e5:2 f#5:1 g5:2 f#5:1  e5:6 ' +
        'b4:3 a4:1 g4:2  f#4:2 g4:1 a4:3  b4:2 a4:1 f#4:2 d4:1  e4:6 ' +
        'g4:2 a4:1 b4:2 d5:1  e5:3 e5:2 d5:1  b4:2 c#5:1 d5:2 b4:1  a4:6 ' +
        'b4:2 d5:1 e5:3  d5:2 b4:1 a4:2 f#4:1  g4:2 f#4:1 e4:2 d4:1  e4:6',
    p2: perBar(bars, (b) => (b === 'D' ? 'a3:6' : b === 'A' ? 'e4:6' : 'b3:6')),
    t: perBar(bars, (b) => `${R[b][0]}:3 ${R[b][1]}:3`),
    n: rep('k:3 r:2 h:1', 16),
    duty: [0.5, 0.5], vol: [0.4, 0.12, 0.5, 0.12],
  };
}

// Lake: "Haul Away the Tide" — a rolling G major sea shanty in 6/8, stomp and clap.
{
  const C = { G: ['b3', 'd4', 'g2', 'd2'], D: ['a3', 'f#4', 'd2', 'a2'], C: ['c4', 'e4', 'c3', 'g2'], Em: ['b3', 'e4', 'e2', 'b2'] };
  const bars = ['G', 'D', 'G', 'C', 'G', 'G', 'D', 'G', 'G', 'Em', 'C', 'D', 'G', 'D', 'D', 'G'];
  S.shanty = {
    bpm: 112, div: 3,
    p1: 'd4:1 g4:2 g4:1 b4:2  a4:1 g4:2 e4:1 d4:2  d4:1 g4:2 b4:1 d5:2  c5:3 a4:3 ' +
        'b4:1 c5:2 d5:1 e5:2  d5:1 b4:2 g4:1 a4:2  b4:2 a4:1 g4:2 f#4:1  g4:6 ' +
        'd5:3 e5:1 d5:2  b4:1 g4:2 g4:1 a4:2  c5:3 b4:1 a4:2  b4:1 a4:2 f#4:1 d4:2 ' +
        'd4:1 g4:2 g4:1 b4:2  d5:1 c5:2 b4:1 a4:2  b4:2 g4:1 a4:2 f#4:1  g4:3 r:3',
    p2: perBar(bars, (b) => { const [x, y] = C[b]; return `r:1 ${x}:1 ${y} r ${x} ${y}`; }),
    t: perBar(bars, (b) => `${C[b][2]}:3 ${C[b][3]}:3`),
    n: rep('k:3 s:3', 16),
    duty: [0.25, 0.125], vol: [0.42, 0.16, 0.55, 0.22],
  };
}

// Volcano: "Ember Drums" — D minor pentatonic, bass heavy (M2, user 2026-12-22): the tune an octave
// down for trombone, sliding (~) into the ends of its phrases; low brass chords; a tuba walking root and
// low fifth; a bass drum (k) under tuned low drums (s, h) in place of the taiko.
{
  const C = { Dm: ['a2', 'd3', 'd2', 'a1'], F: ['c3', 'f3', 'f2', 'c2'], C: ['g2', 'c3', 'c2', 'g1'], Am: ['e3', 'a2', 'a1', 'e2'] };
  const bars = ['Dm', 'Dm', 'F', 'Dm', 'Am', 'Dm', 'C', 'Dm', 'Am', 'Dm', 'F', 'Am', 'Dm', 'Dm', 'C', 'Dm'];
  S.ember = {
    bpm: 80, div: 4, kit: 'volcano',
    p1: 'd3:8 f3:4 g3:4  a3:12 g3:4  f3:4 g3:4 a3:4 c4:4  ~d4:16 ' +
        'c4:8 a3:4 g3:4  f3:4 g3:4 f3:4 d3:4  c3:4 d3:4 f3:4 g3:4  ~d3:16 ' +
        'a3:6 c4:2 ~d4:8  f4:4 ~d4:4 c4:8  a3:6 g3:2 f3:4 g3:4  a3:16 ' +
        'd4:4 c4:4 a3:4 g3:4  a3:8 f3:4 g3:4  f3:4 d3:4 c3:4 f3:4  ~d3:12 r:4',
    p2: perBar(bars, (b) => `${C[b][0]}:8 ${C[b][1]}:8`),
    t: perBar(bars, (b) => `${C[b][2]}:6 ${C[b][2]}:2 ${C[b][3]}:4 ${C[b][2]}:4`),
    n: rep('k:4 r:2 k:2 s:4 k:2 s:2', 16),
    duty: [0.5, 0.25], vol: [0.36, 0.16, 0.72, 0.38],
  };
}

// Which theme plays in each region of the overworld (towns, lairs and caves have their own).
A.REGION = { meadow: 'ow', forest: 'ow', highland: 'steppe', summit: 'steppe', desert: 'dunes', swamp: 'moor', graveyard: 'moor', lake: 'shanty', volcano: 'ember' };
A.REGIONAL = new Set(Object.values(A.REGION));

// ---------- the weather in the music (M2b) ----------
// A region's theme stays the same song in its weather (see HH.audio.weatherMix): fog muffles it, a
// sandstorm muffles it more, the summit's cold sharpens it (harsher still in a blizzard), and in any
// storm a drive of quarter notes, bass drum and snare, comes in under it on the theme's own beat.
// Each region drives with its own drums (the volcano's bass drum and timpani, the desert's doum and
// tek, ...). The drive is a layer of its own (storm_<theme>): drums only, as long as the theme so its
// tuned drums follow the bass, started on a bar line and faded with the storm. It stays below a
// warden fight: four beats a bar at most (a fight drives eighths at a far faster tempo), no louder
// than the theme's own drums.
{
  const layer = (name, beat, vol) => {
    const s = S[name], bar = s.div === 3 ? 6 : s.div * 4, total = A.steps(s.p1), bars = total / bar;
    S['storm_' + name] = { layer: name, bpm: s.bpm, div: s.div, kit: s.kit, p1: 'r:' + total, p2: 'r:' + total, t: s.t,
      n: Array.from({ length: bars }, (_, b) => beat(b, bars)).join(' '), duty: s.duty, vol: [0, 0, 0, vol] };
  };
  // the desert: doum and tek, with a double tek closing each pair of bars
  layer('dunes', (b) => (b % 2 ? 'k:2 s:2 k:2 s:1 s:1' : 'k:2 s:2 k:2 s:2'), 0.2);
  // highland and summit: a plain heavy march
  layer('steppe', () => 'k:4 s:4 k:4 s:4', 0.2);
  // swamp and graveyard: a frame drum's lilt in 6/8, with a little roll to end each line
  layer('moor', (b) => (b % 4 === 3 ? 'k:3 s:1 s:1 s:1' : 'k:3 s:3'), 0.12);
  // the lake: stomp and clap, a beat to haul by
  layer('shanty', () => 'k:3 s:3', 0.22);
  // the volcano: bass drum and timpani
  layer('ember', () => 'k:4 s:4 k:4 s:4', 0.13);
}
A.stormSong = (name) => (S['storm_' + name] ? 'storm_' + name : null);
// how far the weather bends the theme: muffle and harsh 0 to 1, storm (the drive) 0 to 1
A.FOG = { graveyard: 0.5, swamp: 0.35 };
A.weatherMix = function () {
  const z = { muffle: 0, harsh: 0, storm: 0 }, WX = HH.weather, G = HH.game;
  if (!WX || !G || !G.room || G.room.kind !== 'ow' || !A.REGIONAL.has(A.track)) return z;
  const w = WX.at();
  if (!w) return z;
  z.muffle = Math.max(A.FOG[w.biome] || 0, 0.8 * (w.sand || 0));
  z.harsh = w.cold ? 0.35 + 0.65 * w.k : 0;
  z.storm = A.stormSong(A.track) ? w.k : 0;
  return z;
};
// the filter settings for a mix (tests read them)
// (level: the theme comes down a little as the weather adds to it, so a storm never clips)
A.STORM_LV = 1.8; // the drive's level over its own drum line
A.wxFilter = (m) => ({ cut: 20000 * Math.pow(900 / 20000, m.muffle), shelf: 6 * m.harsh, grit: 0.15 * m.harsh, storm: A.STORM_LV * m.storm, level: (1 - 0.15 * m.storm) * (1 - 0.35 * m.harsh) });

// Fallen: a short phrase that does not loop.
S.gameover = {
  bpm: 90, div: 2, once: true,
  p1: 'a4:2 g4:2 f4:2 e4:2  d4:4 a3:4  d4:8',
  p2: 'f4:4 e4:4  a3:4 f3:4  f3:8',
  t: 'd3:8  bb2:4 a2:4  d2:8',
  n: 'r:24',
  duty: [0.5, 0.25], vol: [0.4, 0.2, 0.5, 0],
};

// The horn's tunes (H1): short calls that do not loop, the horn's own voice over a soft bed.
// Homeward: the old horn call grown into a phrase, open fifths in D.
S.tune_home = {
  bpm: 132, div: 2, once: true,
  p1: 'd4:2 a4:2 d5:4 c5:2 a4:2 d5:12',
  p2: 'r:4 f4:4 e4:4 f4:12',
  t: 'd3:8 a2:4 d3:12',
  n: 'r:24',
  duty: [0.5, 0.25], vol: [0.45, 0.18, 0.5, 0],
};
// Rain: falling drops in A minor, twice, then settling.
S.tune_rain = {
  bpm: 144, div: 2, once: true,
  p1: 'e5:2 d5:1 b4:1 a4:4 e5:2 d5:1 b4:1 g4:4 a4:8',
  p2: 'c5:8 b4:8 c5:8',
  t: 'a2:8 g2:8 a2:8',
  n: 'r:24',
  duty: [0.5, 0.25], vol: [0.45, 0.16, 0.5, 0],
};
// Waking: climbing fourths, a reach, and a long high call.
S.tune_wake = {
  bpm: 126, div: 2, once: true,
  p1: 'a3:2 d4:2 g4:2 c5:4 b4:2 g4:2 e5:10',
  p2: 'r:6 e4:4 d4:4 g4:10',
  t: 'd3:6 c3:4 g2:4 c3:10',
  n: 'r:24',
  duty: [0.5, 0.25], vol: [0.45, 0.16, 0.5, 0],
};
// Calm: a slow leap and a gentle fall home, in C.
S.tune_calm = {
  bpm: 116, div: 2, once: true,
  p1: 'g4:3 e5:1 d5:2 b4:2 c5:4 a4:2 b4:2 c5:8',
  p2: 'e4:4 g4:4 e4:4 f4:4 e4:8',
  t: 'c3:8 a2:4 f2:4 c3:8',
  n: 'r:24',
  duty: [0.5, 0.25], vol: [0.45, 0.16, 0.5, 0],
};

// ---------- sound effects ----------
// A voice is [wave, f0, f1, dur, vol, at]: wave p12/p25/p50 (pulse), t (triangle), n (noise),
// m (metallic noise); f0 -> f1 a pitch slide in Hz (for noise, a playback rate); at = start offset.
// A string is a quick jingle: "wave bpm div notes" read like a song channel.
const X = A.sfx = {
  sword:   [['n', 1.6, 0.5, 0.09, 0.32], ['p50', 900, 300, 0.07, 0.12]],
  beam:    [['p12', 600, 1400, 0.16, 0.2], ['p12', 1400, 700, 0.12, 0.14, 0.12]],
  spin:    [['p25', 300, 1200, 0.3, 0.2], ['n', 0.8, 2, 0.3, 0.18]],
  hit:     [['n', 1.2, 0.4, 0.08, 0.4], ['p50', 260, 90, 0.08, 0.25]],
  kill:    [['n', 1.8, 0.3, 0.22, 0.4], ['p25', 500, 80, 0.2, 0.2]],
  hurt:    [['p50', 220, 110, 0.12, 0.35], ['p50', 200, 90, 0.12, 0.3, 0.1]],
  die:     [['p25', 600, 80, 0.9, 0.3], ['n', 0.6, 0.2, 0.9, 0.18]],
  block:   [['m', 2.5, 2.5, 0.06, 0.3], ['p12', 1800, 1800, 0.05, 0.12]],
  stun:    [['p25', 1500, 900, 0.1, 0.18], ['p25', 1500, 900, 0.1, 0.14, 0.1]],
  bump:    [['p50', 120, 90, 0.06, 0.25]],
  text:    [['p25', 1100, 1100, 0.025, 0.07]],
  select:  [['p25', 880, 880, 0.04, 0.16], ['p25', 1320, 1320, 0.05, 0.14, 0.04]],
  error:   [['p50', 200, 200, 0.09, 0.25], ['p50', 150, 150, 0.14, 0.25, 0.1]],
  shell:   'p25 600 4 e6:1 b6:2',
  heart:   'p50 400 4 c6:1 e6 g6:2',
  pet:     'p25 520 4 a5:1 c#6:1 e6:2',
  hoof:    [['n', 2.4, 1.6, 0.03, 0.1], ['n', 2.0, 1.3, 0.03, 0.08, 0.09]],
  whinny:  [['p25', 700, 1300, 0.1, 0.13], ['p25', 1300, 900, 0.08, 0.12, 0.1], ['p25', 1100, 600, 0.22, 0.1, 0.18]],
  key:     'p25 500 4 a5:1 e6:1 a6:2',
  fill:    [['p25', 300, 1200, 0.35, 0.15], ['p12', 600, 2400, 0.35, 0.08]],
  item:    'p25 300 4 g4:1 c5 e5 g5 c6:2 r:1 e6:4',
  secret:  'p12 360 4 c6:1 a5 g5 e5 g5 a5 c6 e6:4',
  magic:   [['p12', 400, 1600, 0.25, 0.18], ['t', 200, 800, 0.25, 0.3]],
  fire:    [['n', 0.5, 1.4, 0.35, 0.3], ['n', 1.4, 0.4, 0.25, 0.2, 0.2]],
  bomb:    [['p50', 400, 300, 0.05, 0.18]],
  place:   [['p50', 300, 220, 0.06, 0.2]],
  boom:    [['n', 0.35, 0.1, 0.7, 0.4], ['t', 110, 30, 0.5, 0.4]],
  smash:   [['n', 1, 0.3, 0.3, 0.5], ['m', 1.2, 0.6, 0.15, 0.25]],
  arrow:   [['n', 2.5, 1.2, 0.12, 0.25], ['p12', 1600, 900, 0.08, 0.08]],
  throw:   [['n', 1.6, 2.4, 0.14, 0.2]],
  swoop:   [['p25', 500, 1200, 0.12, 0.15], ['p25', 1200, 500, 0.12, 0.12, 0.12]],
  push:    [['n', 0.3, 0.25, 0.25, 0.3]],
  stairs:  'p50 420 4 c5:1 g4 e4 c4',
  drip:    [['t', 1500, 700, 0.06, 0.1]],
  rumble:  [['n', 0.06, 0.03, 0.9, 0.22], ['t', 55, 40, 0.8, 0.2]],
  fall:    [['t', 880, 160, 0.42, 0.12]],
  shut:    [['n', 0.4, 0.2, 0.15, 0.35], ['t', 90, 60, 0.12, 0.35]],
  unlock:  [['m', 2.2, 2.2, 0.05, 0.25], ['p25', 700, 1400, 0.1, 0.16, 0.05]],
  splash:  [['n', 1.4, 0.3, 0.35, 0.35]],
  raft:    [['n', 0.5, 0.5, 0.3, 0.18], ['t', 180, 240, 0.3, 0.25]],
  lift:    [['p50', 200, 400, 0.12, 0.2]],
  jump:    [['p25', 300, 700, 0.12, 0.2]],
  dash:    [['n', 1, 2.4, 0.18, 0.3]],
  grab:    [['p25', 800, 1100, 0.06, 0.16]],
  gulp:    [['t', 300, 600, 0.12, 0.4], ['t', 300, 600, 0.12, 0.4, 0.14]],
  clink:   [['m', 3, 3, 0.05, 0.22], ['p12', 2600, 2600, 0.06, 0.1, 0.02]],
  claw:    [['n', 2.2, 0.8, 0.12, 0.35]],
  wail:    [['p50', 300, 700, 0.3, 0.18], ['p50', 700, 260, 0.4, 0.18, 0.3]],
  jinx:    [['p12', 900, 300, 0.3, 0.18], ['p12', 950, 320, 0.3, 0.1, 0.04]],
  horn:    'p50 160 2 d4:1 a4 d5:2',
  // the horn's tunes as sounds, for when the music is off (H1)
  tune_home: 'p50 132 2 ' + S.tune_home.p1, tune_rain: 'p50 144 2 ' + S.tune_rain.p1,
  tune_wake: 'p50 126 2 ' + S.tune_wake.p1, tune_calm: 'p50 116 2 ' + S.tune_calm.p1,
  bossdie: [['n', 0.4, 0.08, 1.4, 0.4], ['p25', 400, 60, 1.2, 0.2], ['t', 120, 30, 1.2, 0.35]],
  lowhp:   [['p50', 1000, 1000, 0.05, 0.06], ['p50', 800, 800, 0.05, 0.05, 0.07]],
};


// ---------- the sound tiers ----------
// The graphics mode picks how the same notes are played:
//  classic: the chip (2 pulse, triangle, noise), dry and mono.
//  modern:  a warm 16-bit-style band: soft lead, electric piano, synth bass, a drum kit, a
//           pad drawn from the harmony, a small room.
//  ultra:   a synthesized orchestra: strings, horns, brass, woodwinds, harp, timpani, string
//           chords drawn from the harmony, a stereo stage and a concert-hall reverb.
A.tier = () => { const g = HH.options && HH.options.gfx; return g === 'ultra' || g === 'classic' || g === 'blocky' ? g : 'modern'; };
// Blocky's harsher chip: like the earliest consoles, every pitch is a fixed clock divided by a small
// whole number, so notes land a little sour. The table: a 31.4 kHz clock over 2, 6 and 15, by 1 to 32.
const TIA = [];
for (const d of [2, 6, 15]) for (let n = 1; n <= 32; n++) TIA.push(31440 / (d * n));
TIA.sort((a, b) => a - b);
A.tia = function (f) {
  let best = TIA[0];
  for (const t of TIA) if (Math.abs(Math.log(t / f)) < Math.abs(Math.log(best / f))) best = t;
  return best;
};
const chipT = (tier) => tier === 'classic' || tier === 'blocky';
const TIER = {
  classic: { send: 0, sfxSend: 0, sfxLP: 20000 },
  blocky: { send: 0, sfxSend: 0, sfxLP: 20000 },
  modern: { send: 0.16, sfxSend: 0.08, sfxLP: 6000 },
  ultra: { send: 0.32, sfxSend: 0.14, sfxLP: 4200 },
};
// Ultra scoring per song. Every song uses all four sections: strings, brass, woodwinds and
// percussion. mel: who plays the tune; dbl: doublings [instrument, semitones, level];
// harm: the harmony line; bass (+ bass2 doubling it); pad: who holds the chords drawn from the
// harmony; perc: the percussion (soft = a timpani stroke on each bar, for songs without drums).
// Section of each instrument (tests check that every song has all four):
A.SECTION = { violins: 'strings', strings: 'strings', spicc: 'strings', cellos: 'strings', pizz: 'strings', harp: 'strings',
  horns: 'brass', brass: 'brass', tuba: 'brass', hornpad: 'brass', trombone: 'brass',
  flute: 'woodwinds', clarinet: 'woodwinds', oboe: 'woodwinds', bassoon: 'woodwinds' };
const ORCH = A.ORCH = {
  title:    { mel: 'horns', dbl: [['violins', 12, 0.5], ['flute', 12, 0.25]], harm: 'strings', bass: 'cellos', bass2: ['tuba', 0, 0.45], perc: 'orch' },
  ow:       { mel: 'flute', dbl: [['violins', 0, 0.4], ['oboe', 12, 0.12]], harm: 'harp', bass: 'pizz', bass2: ['bassoon', 0, 0.45], pad: 'hornpad', perc: 'light' },
  dungeon:  { mel: 'clarinet', dbl: [['cellos', -12, 0.3]], harm: 'strings', bass: 'cellos', bass2: ['tuba', 0, 0.4], perc: 'timp' },
  ruin:     { mel: 'flute', dbl: [['clarinet', -12, 0.25]], harm: 'harp', bass: 'cellos', bass2: ['bassoon', 0, 0.35], pad: 'hornpad', perc: 'soft' },
  final:    { mel: 'horns', dbl: [['brass', 0, 0.35], ['oboe', 12, 0.2]], harm: 'strings', bass: 'cellos', bass2: ['bassoon', 0, 0.5], perc: 'orch' },
  boss:     { mel: 'brass', dbl: [['violins', 12, 0.35], ['flute', 12, 0.22]], harm: 'spicc', bass: 'cellos', bass2: ['tuba', 0, 0.5], perc: 'orch' },
  cave:     { mel: 'flute', dbl: [['clarinet', -12, 0.28]], harm: 'harp', bass: 'pizz', bass2: ['bassoon', 0, 0.35], pad: 'hornpad', perc: 'soft' },
  game:     { mel: 'clarinet', dbl: [['flute', 12, 0.4], ['violins', 0, 0.2]], harm: 'pizz', bass: 'pizz', bass2: ['bassoon', 0, 0.5], pad: 'hornpad', perc: 'light' },
  ending:   { mel: 'violins', dbl: [['horns', -12, 0.45], ['flute', 12, 0.22]], harm: 'harp', bass: 'cellos', bass2: ['bassoon', 0, 0.4], pad: 'strings', perc: 'soft' },
  town:     { mel: 'oboe', dbl: [['violins', 0, 0.35], ['flute', 12, 0.2]], harm: 'pizz', bass: 'pizz', bass2: ['bassoon', 0, 0.45], pad: 'hornpad', perc: 'light' },
  tune_home: { mel: 'horns', dbl: [['clarinet', -12, 0.2]], harm: 'strings', bass: 'cellos', bass2: ['bassoon', 0, 0.35], perc: 'soft' },
  tune_rain: { mel: 'horns', dbl: [['flute', 12, 0.18]], harm: 'harp', bass: 'cellos', bass2: ['bassoon', 0, 0.35], perc: 'soft' },
  tune_wake: { mel: 'horns', dbl: [['clarinet', -12, 0.2]], harm: 'strings', bass: 'cellos', bass2: ['tuba', 0, 0.35], perc: 'soft' },
  tune_calm: { mel: 'horns', dbl: [['flute', 12, 0.15]], harm: 'strings', bass: 'cellos', bass2: ['bassoon', 0, 0.3], perc: 'soft' },
  gameover: { mel: 'oboe', dbl: [['clarinet', -12, 0.3]], harm: 'strings', bass: 'cellos', bass2: ['tuba', 0, 0.4], perc: 'soft' },
  // the regions: a reedy desert oboe over plucked strings; horns over tremolo strings on the steppe; a lone
  // flute over a string drone on the moor; squeezebox reeds and a stomping bass on the lake; low brass
  // over the big drums at the volcano: trombone, tuba, low horns and bassoon over a bass drum and timpani (M2)
  dunes:    { mel: 'oboe', dbl: [['flute', 12, 0.18]], harm: 'pizz', bass: 'pizz', bass2: ['bassoon', 0, 0.5], pad: 'hornpad', perc: 'light' },
  steppe:   { mel: 'horns', dbl: [['bassoon', -12, 0.35], ['violins', 12, 0.18]], harm: 'pizz', bass: 'cellos', bass2: ['tuba', 0, 0.5], pad: 'hornpad', perc: 'orch' },
  moor:     { mel: 'flute', dbl: [['clarinet', -12, 0.22]], harm: 'strings', bass: 'cellos', bass2: ['bassoon', 0, 0.35], pad: 'hornpad', perc: 'soft' },
  shanty:   { mel: 'clarinet', dbl: [['oboe', 0, 0.3], ['violins', 12, 0.14]], harm: 'pizz', bass: 'pizz', bass2: ['tuba', 0, 0.5], pad: 'hornpad', perc: 'light' },
  ember:    { mel: 'trombone', dbl: [['horns', 0, 0.3], ['cellos', 0, 0.3]], harm: 'horns', bass: 'tuba', bass2: ['bassoon', 0, 0.45], perc: 'volcano', lv: { bass: 1.2, perc: 1.1, harm: 0.8 } },
};
// Modern's band trades its lead and electric piano for a colour that suits a region
const BAND = { ruin: { mel: 'flute', harm: 'pizz' }, dunes: { mel: 'oboe', harm: 'pizz' }, steppe: { mel: 'horns', harm: 'pizz' }, moor: { mel: 'flute', harm: 'warmpad' }, shanty: { mel: 'clarinet', harm: 'pizz' }, ember: { mel: 'trombone', harm: 'warmpad', bass: 'tuba', bassLv: 1.3, kit: 'bigkit', percLv: 1.2 } };
// the storm drives (M2b): drums only, each region's own kit
for (const [n, k] of [['dunes', 'orch'], ['steppe', 'orch'], ['moor', 'orch'], ['shanty', 'orch'], ['ember', 'volcano']]) {
  ORCH['storm_' + n] = { perc: k, lv: n === 'ember' ? { perc: 0.6 } : ORCH[n].lv };
  BAND['storm_' + n] = { kit: (BAND[n] && BAND[n].kit) || 'kit', percLv: (BAND[n] && BAND[n].percLv) || 1 };
}
// where each instrument sits on the stage (-1 left, 1 right)
const SEAT = { violins: -0.3, strings: -0.15, spicc: -0.25, cellos: 0.35, pizz: 0.25, harp: -0.45, horns: 0.2, hornpad: 0.25, brass: 0.3, tuba: 0.4, trombone: 0.22,
  flute: -0.1, oboe: 0.05, clarinet: 0.1, bassoon: 0.15 };
const SUSTAINED = { title: 1, dungeon: 1, final: 1, gameover: 1, tune_home: 1, tune_rain: 1, tune_wake: 1, tune_calm: 1, moor: 1, ember: 1 }; // songs whose harmony line is long notes
const MIX = { mel: 0.2, harm: 0.12, bass: 0.22, perc: 0.34, pad: 0.05 };

// ---------- the rig: buses, reverb and shared waves for one audio context ----------
function impulse(ctx, secs, decay) {
  const n = Math.round(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.35 * i / n); d[i] = lp * Math.pow(1 - i / n, decay); }
  }
  return b;
}
function makeRig(ctx) {
  const R = { ctx, pans: {}, waves: {}, tier: '' };
  R.master = ctx.createGain(); R.master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  R.master.connect(comp); comp.connect(ctx.destination);
  R.music = ctx.createGain(); R.sfx = ctx.createGain();
  // the weather on the music (M2b): a lowpass (fog, sand), a high shelf and a little drive (cold)
  R.wxLP = ctx.createBiquadFilter(); R.wxLP.type = 'lowpass'; R.wxLP.frequency.value = 20000; R.wxLP.Q.value = 0.5;
  R.wxHS = ctx.createBiquadFilter(); R.wxHS.type = 'highshelf'; R.wxHS.frequency.value = 2400; R.wxHS.gain.value = 0;
  R.wxGrit = ctx.createGain(); R.wxGrit.gain.value = 0;
  const drive = ctx.createWaveShaper(), cv = new Float32Array(257);
  for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 4) * 0.8; }
  drive.curve = cv;
  R.music.connect(R.wxLP); R.wxLP.connect(R.wxHS); R.wxHS.connect(R.master);
  R.wxHS.connect(drive); drive.connect(R.wxGrit); R.wxGrit.connect(R.master);
  R.storm = ctx.createGain(); R.storm.gain.value = 0; R.storm.connect(R.music); // the storm drive
  R.sfx.connect(R.master);
  R.sfxIn = ctx.createBiquadFilter(); R.sfxIn.type = 'lowpass'; R.sfxIn.frequency.value = 20000; R.sfxIn.connect(R.sfx);
  R.mSend = ctx.createGain(); R.sSend = ctx.createGain(); R.mSend.gain.value = 0; R.sSend.gain.value = 0;
  R.wxHS.connect(R.mSend); R.sfx.connect(R.sSend);
  for (const d of [0.125, 0.25, 0.5]) {
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * d);
    R.waves[d] = ctx.createPeriodicWave(re, im);
  }
  // 15-bit LFSR noise like the old chips (long, hissy mode and short, buzzy mode) and plain white noise
  const mk = (short) => {
    const len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let r = 1, hold = 0, v = 0;
    for (let i = 0; i < len; i++) {
      if (hold-- <= 0) { hold = 3; const bit = (r ^ (r >> (short ? 6 : 1))) & 1; r = (r >> 1) | (bit << 14); v = (r & 1) ? 1 : -1; }
      d[i] = v * 0.6;
    }
    return b;
  };
  R.noiseLong = mk(false); R.noiseShort = mk(true);
  R.white = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const w = R.white.getChannelData(0);
  for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  R.lfo = ctx.createOscillator(); R.lfo.frequency.value = 5.2; R.lfo.start();
  return R;
}
// The reverb is built the first time a tier needs it, so Classic costs nothing extra.
function setTier(R, tier) {
  if (R.tier === tier) return;
  R.tier = tier;
  const T = TIER[tier], t = R.ctx.currentTime;
  if (T.send && !R.verb) {
    R.verb = R.ctx.createConvolver(); R.verb.buffer = impulse(R.ctx, 2.6, 3);
    R.mSend.connect(R.verb); R.sSend.connect(R.verb); R.verb.connect(R.master);
  }
  R.mSend.gain.setValueAtTime(T.send, t); R.sSend.gain.setValueAtTime(T.sfxSend, t);
  R.sfxIn.frequency.setValueAtTime(T.sfxLP, t);
}
function pan(R, p, dest) {
  dest = dest || R.music;
  if (!p || !R.ctx.createStereoPanner) return dest;
  const key = dest === R.music ? p : p + 's';
  if (!R.pans[key]) { const n = R.ctx.createStereoPanner(); n.pan.value = p; n.connect(dest); R.pans[key] = n; }
  return R.pans[key];
}

// ---------- persistent voices ----------
// Each line of a song gets voices whose oscillators run for the whole song. A note only moves
// pitch, volume and filter by automation, so playing costs no new audio nodes (cheap on phones)
// and sustained instruments slur from note to note like real players.
function filt(R, type, f, q, dest) { const b = R.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; b.connect(dest); return b; }
function voice(R, dest, o) {
  const ctx = R.ctx, g = ctx.createGain(), nodes = [];
  g.gain.value = 0; g.connect(dest);
  const lp = o.cut ? filt(R, 'lowpass', o.cut, o.q || 0.6, g) : null, into = lp || g;
  const oscs = o.osc.map(([type, mult, det, level]) => {
    const x = ctx.createOscillator();
    if (typeof type === 'number') x.setPeriodicWave(R.waves[type]); else x.type = type;
    x.frequency.value = 440 * mult; x.detune.value = det || 0;
    let to = into;
    if (level !== 1) { const lg = ctx.createGain(); lg.gain.value = level; lg.connect(into); to = lg; nodes.push(lg); }
    x.connect(to); x.start();
    return { x, mult, det: det || 0 };
  });
  let vg = null;
  if (o.vib) { vg = ctx.createGain(); vg.gain.value = 0; R.lfo.connect(vg); for (const k of oscs) vg.connect(k.x.detune); }
  // breath: a little filtered noise at the start of each note (flute)
  let br = null;
  if (o.breath) br = noiseVoice(R, dest, 'bandpass', 1000, 1.2);
  const V = {
    note(p, t, dur, vel, from) {
      const f = hz(p), P = g.gain;
      if (from) { // a gliss: sweep up or down from the last note, then sit on this one
        const gt = A.glissT(dur);
        for (const k of oscs) { k.x.frequency.cancelScheduledValues(t); k.x.frequency.setValueAtTime(hz(from) * k.mult, t); k.x.frequency.exponentialRampToValueAtTime(f * k.mult, t + gt); }
      } else for (const k of oscs) {
        if (o.glide) k.x.frequency.setTargetAtTime(f * k.mult, t, o.glide); else k.x.frequency.setValueAtTime(f * k.mult, t);
        if (o.scoop) { k.x.detune.setValueAtTime(k.det - o.scoop, t); k.x.detune.linearRampToValueAtTime(k.det, t + 0.06); }
      }
      if (o.ring) { P.setTargetAtTime(vel, t, 0.0015); P.setTargetAtTime(0, t + 0.006, o.ring); }
      else {
        const len = dur * (o.len || 1);
        P.setTargetAtTime(vel, t, o.a / 3); P.setTargetAtTime(vel * o.s, t + o.a, o.d); P.setTargetAtTime(0, t + Math.max(o.a, len), o.r);
      }
      if (lp && o.cutFrom && !from) { lp.frequency.setValueAtTime(o.cutFrom, t); lp.frequency.exponentialRampToValueAtTime(o.cut, t + o.cutT); }
      if (vg) { vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + (o.vd || 0.25)); vg.gain.linearRampToValueAtTime(o.vib, t + (o.vd || 0.25) + 0.35); }
      if (br) { br.f.frequency.setValueAtTime(f * 1.5, t); br.hit(t, vel * 0.25, 0.02); }
    },
    stop(t) {
      g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.08);
      for (const k of oscs) k.x.stop(t + 0.6);
      oscs[0].x.onended = () => { try { if (vg) R.lfo.disconnect(vg); g.disconnect(); } catch (e) { /* gone */ } };
      if (br) br.stop(t);
    },
  };
  return V;
}
// several voices taking turns, for plucked notes that ring over the next ones
function pool(R, dest, o, n) {
  const vs = Array.from({ length: n }, () => voice(R, dest, o));
  let k = 0;
  return { note(p, t, dur, vel, from) { vs[k].note(p, t, dur, vel, from); k = (k + 1) % n; }, stop(t) { vs.forEach(v => v.stop(t)); } };
}
// a looping white noise through a filter: each hit is a volume spike that dies away
function noiseVoice(R, dest, type, f, q) {
  const ctx = R.ctx, s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = R.white; s.loop = true; g.gain.value = 0;
  const b = filt(R, type, f, q, g); s.connect(b); g.connect(dest); s.start();
  return {
    f: b,
    hit(t, vel, tau) { g.gain.setTargetAtTime(vel, t, 0.0008); g.gain.setTargetAtTime(0, t + 0.003, tau); },
    stop(t) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); s.stop(t + 0.3); s.onended = () => g.disconnect(); },
  };
}
// a sine whose pitch falls at each hit (timpani, kick drum)
function thump(R, dest) {
  const ctx = R.ctx, x = ctx.createOscillator(), g = ctx.createGain();
  x.type = 'sine'; g.gain.value = 0; x.connect(g); g.connect(dest); x.start();
  return {
    hit(t, f0, f1, tf, vel, tau) { x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, t + tf); g.gain.setTargetAtTime(vel, t, 0.001); g.gain.setTargetAtTime(0, t + 0.004, tau); },
    stop(t) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); x.stop(t + 0.3); x.onended = () => g.disconnect(); },
  };
}

// ---------- instruments ----------
const SAW = (...dets) => dets.map(d => ['sawtooth', 1, d, 1]);
const PRE = A.presets = {
  violins: { osc: SAW(-9, 0, 9), cut: 3200, a: 0.09, d: 0.3, s: 0.85, r: 0.12, vib: 14, glide: 0.012 },
  strings: { osc: SAW(-11, 11), cut: 1700, a: 0.28, d: 0.5, s: 0.9, r: 0.25, vib: 8, vd: 0.4, glide: 0.02 },
  spicc: { osc: SAW(-8, 8), cut: 2400, a: 0.006, d: 0.05, s: 0.25, r: 0.04, len: 0.5 },
  cellos: { osc: SAW(-7, 7), cut: 950, a: 0.05, d: 0.2, s: 0.85, r: 0.1, vib: 8, vd: 0.3, len: 0.95 },
  horns: { osc: SAW(-5, 5), cutFrom: 380, cut: 1500, cutT: 0.15, a: 0.08, d: 0.3, s: 0.85, r: 0.12, vib: 6, vd: 0.35, glide: 0.015 },
  brass: { osc: SAW(-6, 6), cutFrom: 700, cut: 3400, cutT: 0.06, a: 0.02, d: 0.25, s: 0.75, r: 0.08, scoop: 40, vib: 6, vd: 0.3, len: 0.92 },
  clarinet: { osc: [[0.5, 1, 0, 1]], cut: 1900, a: 0.04, d: 0.3, s: 0.9, r: 0.08, vib: 6, vd: 0.3, glide: 0.01 },
  flute: { osc: [['sine', 1, 0, 1], ['triangle', 1, 0, 0.22]], a: 0.06, d: 0.25, s: 0.9, r: 0.08, vib: 12, vd: 0.25, glide: 0.012, breath: 1 },
  harp: { osc: [['sine', 1, 0, 1], ['triangle', 2, 0, 0.15]], ring: 0.37, poly: 3 },
  pizz: { osc: [['triangle', 1, 0, 1], ['sawtooth', 1, 0, 0.35]], cut: 1100, ring: 0.12, poly: 2, gain: 1.3 },
  oboe: { osc: [[0.125, 1, 0, 1]], cut: 2600, q: 1.5, a: 0.03, d: 0.3, s: 0.9, r: 0.07, vib: 9, vd: 0.25, glide: 0.01 },
  bassoon: { osc: [[0.25, 1, 0, 1]], cut: 900, q: 1.2, a: 0.03, d: 0.2, s: 0.85, r: 0.06, len: 0.9 },
  tuba: { osc: SAW(-4, 4), cutFrom: 250, cut: 600, cutT: 0.1, a: 0.04, d: 0.25, s: 0.8, r: 0.08, len: 0.9 },
  trombone: { osc: SAW(-5, 5), cutFrom: 420, cut: 1700, cutT: 0.09, q: 1.1, a: 0.035, d: 0.3, s: 0.85, r: 0.1, vib: 5, vd: 0.4, len: 0.94 },
  hornpad: { osc: SAW(-6, 6), cut: 900, a: 0.4, d: 0.6, s: 0.9, r: 0.35, vib: 4, vd: 0.6, glide: 0.03 },
  lead: { osc: [[0.25, 1, 0, 1], ['sawtooth', 1, 6, 0.4]], cut: 3000, q: 0.9, a: 0.012, d: 0.25, s: 0.75, r: 0.06, vib: 10, vd: 0.3, len: 0.95 },
  epiano: { osc: [['sine', 1, 0, 1], ['sine', 4, 0, 0.12]], ring: 0.36, poly: 3 },
  synbass: { osc: [['sawtooth', 1, 0, 1], ['sine', 0.5, 0, 1]], cutFrom: 1400, cut: 420, cutT: 0.12, q: 2, a: 0.005, d: 0.15, s: 0.7, r: 0.04, len: 0.9 },
  warmpad: { osc: SAW(-12, 12), cut: 1100, a: 0.35, d: 0.6, s: 0.9, r: 0.3, vib: 5, vd: 0.5, glide: 0.03 },
};
function instrument(R, dest, name) {
  const o = PRE[name];
  const v = o.poly ? pool(R, dest, o, o.poly) : voice(R, dest, o), k = o.gain || 1;
  return { note: (p, t, dur, vel, from) => v.note(p, t, dur, vel * k, from), stop: (t) => v.stop(t) };
}
// percussion kits: k, s, h -> a hit; the timpani tune to the bass note under them
function kit(R, dest, kind) {
  const parts = [], mk = (x) => { parts.push(x); return x; };
  let K = null, S = null, H = null;
  if (kind === 'kit') {
    const kick = mk(thump(R, dest)), sn = mk(noiseVoice(R, dest, 'bandpass', 2200, 0.8)), sb = mk(thump(R, dest)), hat = mk(noiseVoice(R, dest, 'highpass', 8000, 0.7));
    K = (t, p, v) => kick.hit(t, 140, 45, 0.12, v * 1.8, 0.09);
    S = (t, p, v) => { sn.hit(t, v * 0.9, 0.05); sb.hit(t, 200, 120, 0.05, v * 0.3, 0.04); };
    H = (t, p, v) => hat.hit(t, v * 0.45, 0.012);
  } else if (kind === 'bigkit' || kind === 'volcano') {
    // the volcano: a deep bass drum and tuned low drums; no hats
    const kick = mk(thump(R, dest)), boom = mk(noiseVoice(R, dest, 'lowpass', 180, 0.8)), toms = [mk(thump(R, dest)), mk(thump(R, dest))];
    let ti = 0;
    const tom = (t, p, v) => { let q = p || 38; while (q > 47) q -= 12; while (q < 36) q += 12; const f = hz(q); toms[ti].hit(t, f * 1.06, f, 0.1, v * 1.5, kind === 'volcano' ? 0.4 : 0.22); ti ^= 1; };
    K = (t, p, v) => { kick.hit(t, 95, 36, 0.16, v * (kind === 'volcano' ? 1.5 : 2), kind === 'volcano' ? 0.3 : 0.18); boom.hit(t, v * 0.9, 0.12); };
    S = tom; H = (t, p, v) => tom(t, (p || 38) - 5, v * 0.5);
  } else if (kind) {
    const timp = [mk(thump(R, dest)), mk(thump(R, dest))], thud = mk(noiseVoice(R, dest, 'lowpass', 500, 0.7));
    const sn = mk(noiseVoice(R, dest, 'bandpass', 1800, 0.6)), sh = mk(noiseVoice(R, dest, 'highpass', 6500, 0.7));
    let ti = 0;
    const T = (t, p, v) => { let q = p || 38; while (q > 47) q -= 12; while (q < 36) q += 12; const f = hz(q); timp[ti].hit(t, f * 1.03, f, 0.12, v * 1.6, 0.35); ti ^= 1; thud.hit(t, v * 0.8, 0.03); };
    const snare = (t, p, v) => sn.hit(t, v * 0.7, 0.07), shake = (t, p, v) => sh.hit(t, v * 0.35, 0.02);
    if (kind === 'orch') { K = T; S = (t, p, v) => snare(t, p, v * 0.8); H = (t, p, v) => shake(t, p, v * 0.8); }
    else if (kind === 'light') { K = (t, p, v) => T(t, p, v * 0.6); S = shake; }
    else if (kind === 'timp') K = (t, p, v) => T(t, p, v * 0.8);
  }
  return { hit(d, t, p, v) { const f = d === 'k' ? K : d === 's' ? S : H; if (f) f(t, p, v); }, stop(t) { parts.forEach(x => x.stop(t)); } };
}

// ---------- the chip (Classic): a fresh oscillator per note, as cheap as it gets ----------
function chipTone(R, dest, wave, f0, f1, t, dur, vol, slide) {
  const o = R.ctx.createOscillator(), g = R.ctx.createGain();
  if (wave === 't') o.type = 'triangle';
  else if (wave === 's') o.type = 'sine';
  else o.setPeriodicWave(R.waves[typeof wave === 'number' ? wave : wave === 'p12' ? 0.125 : wave === 'p25' ? 0.25 : 0.5]);
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (slide || dur));
  const a = 0.004;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
  g.gain.setValueAtTime(vol, t + Math.max(a, dur * 0.6)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}
function chipNoise(R, dest, metal, r0, r1, t, dur, vol) {
  const s = R.ctx.createBufferSource(), g = R.ctx.createGain();
  s.buffer = metal ? R.noiseShort : R.noiseLong; s.loop = true;
  s.playbackRate.setValueAtTime(r0, t);
  if (r1 !== r0) s.playbackRate.exponentialRampToValueAtTime(Math.max(0.05, r1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function chipDrum(R, dest, d, t, vol, hard, low, p) {
  if (low) { // the volcano: a deep thump and a low tom tuned near the bass
    let q = p || 38; while (q > 50) q -= 12; while (q < 38) q += 12;
    const f = hard ? A.tia(hz(q + 12)) : hz(q + 12), w = hard ? 0.5 : 't';
    if (d === 'k') { chipTone(R, dest, w, 120, 32, t, 0.2, vol * 1.9); chipNoise(R, dest, hard, 0.25, 0.1, t, 0.08, vol * 0.6); }
    else if (d === 's') chipTone(R, dest, w, f * 1.5, f, t, 0.16, vol * 1.5, 0.05);
    else chipTone(R, dest, w, f, f * 0.8, t, 0.08, vol * 0.7);
    return;
  }
  if (hard) { // Blocky: short metallic noise and a square thump
    if (d === 'k') { chipTone(R, dest, 0.5, 110, 40, t, 0.09, vol * 1.2); chipNoise(R, dest, true, 0.3, 0.15, t, 0.04, vol * 0.6); }
    else if (d === 's') chipNoise(R, dest, true, 0.7, 0.5, t, 0.1, vol * 1.1);
    else chipNoise(R, dest, true, 2.2, 2.2, t, 0.03, vol * 0.5);
    return;
  }
  if (d === 'k') { chipTone(R, dest, 't', 150, 45, t, 0.12, vol * 1.6); chipNoise(R, dest, false, 0.4, 0.2, t, 0.05, vol * 0.5); }
  else if (d === 's') chipNoise(R, dest, false, 1, 0.7, t, 0.13, vol);
  else chipNoise(R, dest, false, 2.6, 2.6, t, 0.035, vol * 0.6);
}
// a short plucked or bell note for jingles in Modern (bell) and Ultra (harp)
function pluck(R, dest, p, t, vel, bell) {
  const f = hz(p), g = R.ctx.createGain(), o = R.ctx.createOscillator(), ring = bell ? 0.3 : 0.4;
  o.type = 'sine'; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, ring);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + ring * 6);
  const o2 = R.ctx.createOscillator(), g2 = R.ctx.createGain();
  o2.type = bell ? 'sine' : 'triangle'; o2.frequency.value = f * (bell ? 4 : 2);
  g2.gain.setValueAtTime(vel * 0.25, t); g2.gain.setTargetAtTime(0, t, 0.08);
  o2.connect(g2); g2.connect(dest); o2.start(t); o2.stop(t + 0.6);
}

// ---------- recorded instruments (Ultra) ----------
// HH.SAMPLES (src/41_samples.js) holds real orchestra recordings packed as 4-bit ADPCM. They are
// unpacked a few instruments per tick the first time Ultra plays, then each rig makes its own
// AudioBuffers. A note plays the nearest recorded pitch, sped up or slowed down to fit; held
// notes loop a crossfaded stretch of the recording until they are released.
const ADPCM_STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const ADPCM_IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
A.unadpcm = function (bytes, off, len) {
  const out = new Float32Array(len);
  let pred = 0, idx = 0;
  for (let i = 0; i < len; i++) {
    const code = (bytes[off + (i >> 1)] >> ((i & 1) << 2)) & 15, step = ADPCM_STEP[idx];
    let dq = step >> 3;
    if (code & 4) dq += step;
    if (code & 2) dq += step >> 1;
    if (code & 1) dq += step >> 2;
    pred += code & 8 ? -dq : dq;
    if (pred > 32767) pred = 32767; else if (pred < -32768) pred = -32768;
    idx += ADPCM_IDX[code & 7]; if (idx < 0) idx = 0; else if (idx > 88) idx = 88;
    out[i] = pred / 32768;
  }
  return out;
};
let SAMP = null, sampBytes = null, sampTodo = null;
// One step of unpacking; true once every instrument is ready (or there are no samples).
A.samplesReady = function (all) {
  const P = HH.SAMPLES;
  if (!P) return true;
  if (SAMP && !sampTodo.length) return true;
  if (!SAMP) {
    const bin = atob(P.data);
    sampBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) sampBytes[i] = bin.charCodeAt(i);
    SAMP = {}; sampTodo = Object.keys(P.inst);
    if (!all) return false;
  }
  for (let n = 0; sampTodo.length && (all || n < 3); n++) {
    const name = sampTodo.shift(), d = P.inst[name];
    SAMP[name] = { kind: d.kind, notes: d.notes.map(([root, off, len, ls, le]) => ({ root, x: A.unadpcm(sampBytes, off, len), ls, le })) };
  }
  if (!sampTodo.length) sampBytes = null;
  return !sampTodo.length;
};
function sampleBank(R) {
  if (!R.bank && SAMP && !sampTodo.length) {
    const rate = HH.SAMPLES.rate;
    R.bank = {};
    for (const [name, d] of Object.entries(SAMP)) {
      R.bank[name] = d.notes.map(n => {
        const b = R.ctx.createBuffer(1, n.x.length, rate);
        b.getChannelData(0).set(n.x);
        return { root: n.root, buf: b, ls: n.ls / rate, le: n.le / rate, loop: d.kind === 'sus' };
      });
    }
  }
  return R.bank;
}
// Which recordings play each part. set: a sample set (or a choice by pitch); a: attack, r: release
// (seconds); g: level; len: how much of the written length is held.
const SAMPLED = A.SAMPLED = {
  violins: { set: 'violins', a: 0.02, r: 0.2, g: 1 },
  strings: { set: (p) => (p >= 55 ? 'violins' : 'cellos'), a: 0.22, r: 0.35, g: 0.85 },
  spicc: { set: (p) => (p >= 55 ? 'spicc' : 'cpizz'), g: 1.1 },
  cellos: { set: 'cellos', a: 0.02, r: 0.14, g: 1, len: 0.95 },
  pizz: { set: (p) => (p >= 55 ? 'vpizz' : 'cpizz'), g: 1.2 },
  harp: { set: 'harp', g: 1 },
  horns: { set: 'horn', a: 0.03, r: 0.18, g: 1 },
  hornpad: { set: 'horn', a: 0.3, r: 0.4, g: 0.75 },
  brass: { set: 'trumpet', a: 0.008, r: 0.1, g: 0.9, len: 0.92 },
  tuba: { set: 'tuba', a: 0.015, r: 0.1, g: 1, len: 0.9 },
  trombone: { set: 'trombone', a: 0.02, r: 0.12, g: 1, len: 0.94 },
  flute: { set: 'flute', a: 0.02, r: 0.14, g: 1 },
  oboe: { set: 'oboe', a: 0.02, r: 0.12, g: 0.9 },
  clarinet: { set: 'clarinet', a: 0.02, r: 0.12, g: 1 },
  bassoon: { set: 'bassoon', a: 0.015, r: 0.1, g: 1, len: 0.9 },
};
const nearest = (list, p) => { let b = list[0]; for (const s of list) if (Math.abs(s.root - p) < Math.abs(b.root - p)) b = s; return b; };
const REC_GAIN = 2; // recordings are quieter on average than the synth voices they replace
// one recorded note; returns its source so a part can cut it short
// Plucked and struck notes need no envelope: they play straight into a shared level node, one
// audio node per note. Held notes get their own gain for the release.
function level(R, dest, vel) {
  const m = dest._lv || (dest._lv = new Map()), k = Math.round(vel * 1000);
  let g = m.get(k);
  if (!g) { g = R.ctx.createGain(); g.gain.value = k / 1000; g.connect(dest); m.set(k, g); }
  return g;
}
function playSample(R, dest, s, p, t, dur, vel, a, r, maxShift, from) {
  const src = R.ctx.createBufferSource();
  src.buffer = s.buf;
  let shift = p - s.root;
  if (maxShift !== undefined) shift = Math.max(-maxShift, Math.min(maxShift, shift));
  const rate = Math.pow(2, shift / 12);
  src.playbackRate.value = rate;
  if (from) { src.playbackRate.setValueAtTime(Math.pow(2, (from - s.root) / 12), t); src.playbackRate.exponentialRampToValueAtTime(rate, t + A.glissT(dur)); } // a gliss: the recording bends into the note
  vel *= REC_GAIN;
  if (!s.loop) {
    const end = t + s.buf.duration / rate;
    src.connect(level(R, dest, vel)); src.start(t); src.stop(end);
    return null;
  }
  const g = R.ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + (a || 0.004));
  src.loop = true; src.loopStart = s.ls; src.loopEnd = s.le;
  const off = t + Math.max(dur, a || 0.004), end = off + r * 2.5;
  g.gain.setTargetAtTime(0, off, r / 3);
  src.connect(g); g.connect(dest); src.start(t); src.stop(end);
  src.onended = () => g.disconnect();
  return { src, g, end };
}
function sampler(R, dest, name) {
  const o = SAMPLED[name], bank = sampleBank(R), live = [];
  return {
    note(p, t, dur, vel, from) {
      const set = typeof o.set === 'function' ? o.set(p) : o.set;
      const n = playSample(R, dest, nearest(bank[set], p), p, t, dur * (o.len || 1), vel * (o.g || 1), o.a, o.r || 0.1, undefined, from);
      if (n) live.push(n);
      while (live.length && live[0].end < t - 1) live.shift();
    },
    stop(t) {
      for (const n of live) if (n.end > t) { try { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, 0.05); n.src.stop(t + 0.3); } catch (e) { /* ended */ } }
      live.length = 0;
    },
  };
}
// recorded percussion: timpani pick the drum nearest the bass note, snare and shaker
function sampledKit(R, dest, kind) {
  const bank = sampleBank(R);
  const hit = (set, p, t, vel, shift) => { playSample(R, dest, nearest(bank[set], p), p, t, 0, vel, 0.002, 0.1, shift); };
  const T = (t, p, v) => { let q = p || 43; while (q > 50) q -= 12; while (q < 38) q += 12; hit('timpani', q, t, v * 1.5, 3); };
  const Sn = (t, p, v) => hit('snare', 0, t, v * 0.45), Sh = (t, p, v) => hit('shaker', 0, t, v * 0.35);
  let K = null, S2 = null, H = null;
  if (kind === 'orch') { K = T; S2 = (t, p, v) => Sn(t, p, v * 0.8); H = (t, p, v) => Sh(t, p, v * 0.8); }
  else if (kind === 'light') { K = (t, p, v) => T(t, p, v * 0.6); S2 = Sh; }
  else if (kind === 'timp') K = (t, p, v) => T(t, p, v * 0.8);
  let syn = null;
  if (kind === 'volcano') {
    // the volcano: the bass drum (recorded once fetched, else the synth one) under tuned timpani
    if (bank.bassdrum) K = (t, p, v) => hit('bassdrum', 0, t, v * 2);
    else { syn = kit(R, dest, 'volcano'); K = (t, p, v) => syn.hit('k', t, p, v); }
    S2 = (t, p, v) => T(t, p, v * 1.1); H = (t, p, v) => T(t, (p || 43) - 5, v * 0.55);
  }
  return {
    hit(d, t, p, v) { const f = d === 'k' ? K : d === 's' ? S2 : H; if (f) f(t, p, v); },
    stop(t) { if (syn) syn.stop(t); /* recorded hits are short: they ring out */ },
  };
}

// ---------- arranging: one song, one tier -> lines and who plays them ----------
const barOf = (s) => (s.div === 3 ? 6 : s.div * 4);
// the note sounding on a line at each step
function lineAt(ev, total) {
  const at = new Array(total).fill(null);
  let k = 0;
  for (const [v, len] of ev) { for (let j = 0; j < len; j++) at[k + j] = v; k += len; }
  return at;
}
// One chord per bar from the harmony and bass lines: root, a third, a fifth (or what is there),
// voiced between G3 and F#4. Returns three lines.
A.chords = function (s, ch) {
  const total = A.steps(s.p1), bar = barOf(s), bass = lineAt(ch[2], total), lines = [[], [], []];
  for (let b = 0; b < total; b += bar) {
    const w = new Array(12).fill(0);
    for (const [li, wt] of [[1, 1], [2, 1.5], [0, 0.4]]) {
      let k = 0;
      for (const [v, len] of ch[li]) { const lo = Math.max(k, b), hi = Math.min(k + len, b + bar); if (typeof v === 'number' && hi > lo) w[v % 12] += (hi - lo) * wt; k += len; }
    }
    const b0 = bass[b];
    const root = typeof b0 === 'number' ? b0 % 12 : w.indexOf(Math.max(...w));
    const has = (iv) => w[(root + iv) % 12] > 0;
    const third = has(4) ? 4 : has(3) ? 3 : (w[(root + 3) % 12] >= w[(root + 4) % 12] ? 3 : 4);
    const fifth = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : 7;
    [0, third, fifth].forEach((iv, i) => { const m = 55 + ((root + iv - 55) % 12 + 12) % 12; lines[i].push([m, bar]); });
  }
  return lines;
};
// A part: { ev: [[note, steps, extra]...], inst | chip | kit, vel, pan, tr }. Every part spans
// the same number of steps, so they loop together.
const arranged = {};
function arrange(name, tier) {
  const key = name + '|' + tier;
  if (arranged[key]) return arranged[key];
  const s = S[name], step = 60 / s.bpm / s.div, ch = [s.p1, s.p2, s.t, s.n].map(c => A.parse(c));
  const total = A.steps(s.p1), bassAt = lineAt(ch[2], total), parts = [];
  let k = 0;
  const drums = ch[3].map(([v, len]) => { const e = [v, len, bassAt[k]]; k += len; return e; });
  if (tier === 'classic') {
    for (let i = 0; i < 3; i++) if (s.vol[i]) parts.push({ ev: ch[i], chip: i === 2 ? 't' : s.duty[i], vel: s.vol[i], len: i === 2 ? 0.92 : 0.9 }); // a layer (vol 0) plays drums only
    if (s.vol[3]) parts.push({ ev: drums, chipDrum: 1, vel: s.vol[3], low: s.kit === 'volcano' });
  } else if (tier === 'blocky') {
    // square tune, a thin buzz under it, a square bass in place of the soft triangle, pitches from
    // the divider table, and a harder noise kit
    const wave = [0.5, 0.125, 0.5], gain = [0.8, 0.9, 0.55];
    for (let i = 0; i < 3; i++) if (s.vol[i]) parts.push({ ev: ch[i], chip: wave[i], tia: 1, vel: s.vol[i] * gain[i], len: i === 2 ? 0.85 : 0.8 });
    if (s.vol[3]) parts.push({ ev: drums, chipDrum: 1, hard: 1, vel: s.vol[3] * 1.1, low: s.kit === 'volcano' });
  } else {
    const ul = tier === 'ultra', lift = ul ? 1.45 : 1.3; // richer voices sit lower per note than the chip
    if (ul) {
      const O = ORCH[name], add = (ev, inst, vel, tr) => { if (!s.layer) parts.push({ ev, inst, vel: vel * lift, pan: SEAT[inst] || 0, tr: tr || 0 }); };
      const lv = Object.assign({ mel: 1, harm: 1, bass: 1, perc: 1 }, O.lv);
      add(ch[0], O.mel, MIX.mel * lv.mel);
      for (const [inst, tr, l] of O.dbl || []) add(ch[0], inst, MIX.mel * lv.mel * l, tr);
      add(ch[1], O.harm, MIX.harm * lv.harm, O.harmTr);
      add(ch[2], O.bass, MIX.bass * lv.bass);
      if (O.bass2) add(ch[2], O.bass2[0], MIX.bass * lv.bass * O.bass2[2], O.bass2[1]);
      if (O.pad) A.chords(s, ch).forEach((ev) => add(ev, O.pad, MIX.pad));
      // songs without drums get a soft timpani stroke on each bar
      const bar = barOf(s), dr = O.perc === 'soft' ? Array.from({ length: total / bar }, (_, b) => ['k', bar, bassAt[b * bar]]) : (s.vol[3] ? drums : null);
      if (O.perc && dr) parts.push({ ev: dr, kit: O.perc === 'soft' ? 'timp' : O.perc, vel: MIX.perc * lv.perc * lift * (O.perc === 'soft' ? 0.55 : 1) * (s.layer ? s.vol[3] / 0.3 : 1), pan: 0.15 });
    } else {
      const O = Object.assign({ mel: 'lead', harm: SUSTAINED[name] ? 'warmpad' : 'epiano', bass: 'synbass', pad: !SUSTAINED[name] }, BAND[name] || {});
      const add = (ev, inst, vel, pan) => { if (!s.layer) parts.push({ ev, inst, vel: vel * lift, pan, tr: 0 }); };
      add(ch[0], O.mel, MIX.mel, 0);
      add(ch[1], O.harm, MIX.harm, -0.2);
      add(ch[2], O.bass, MIX.bass * (O.bassLv || 1), 0);
      if (s.vol[3]) parts.push({ ev: drums, kit: O.kit || 'kit', vel: MIX.perc * lift * (O.percLv || 1) * (s.layer ? s.vol[3] / 0.3 : 1), pan: 0 });
      if (O.pad) A.chords(s, ch).forEach((ev, i) => add(ev, 'warmpad', MIX.pad, [-0.2, 0, 0.2][i]));
    }
  }
  return (arranged[key] = { s, step, parts, total });
}

// ---------- sequencer ----------
// A running song: the arrangement plus live players on one rig.
function newSeq(R, name, tier, t0, dest) {
  if (!name || !S[name]) return null;
  const a = arrange(name, tier), out = dest || R.music;
  const players = a.parts.map(pt => {
    let last = null; // the note before, for a gliss
    if (pt.chip !== undefined) return { play: (t, dur, v, x) => { const fr = (p) => (pt.tia ? A.tia(hz(p)) : hz(p)), f = fr(v), f0 = x === 'gl' && last !== null ? fr(last) : f; last = v; chipTone(R, out, pt.chip, f0, f, t, dur * pt.len, pt.vel, A.glissT(dur)); }, stop() {} };
    if (pt.chipDrum) return { play: (t, dur, v, x) => chipDrum(R, out, v, t, pt.vel, pt.hard, pt.low, x), stop() {} };
    const rec = tier === 'ultra' && sampleBank(R); // the recorded orchestra once it is unpacked
    if (pt.kit) { const K = rec && pt.kit !== 'kit' ? sampledKit(R, pan(R, pt.pan, out), pt.kit) : kit(R, pan(R, pt.pan, out), pt.kit); return { play: (t, dur, v, x) => K.hit(v, t, x, pt.vel), stop: K.stop }; }
    const so = SAMPLED[pt.inst], has = rec && so && (typeof so.set === 'function' || rec[so.set]); // a set not recorded (yet) plays the synth voice
    const ins = has ? sampler(R, pan(R, pt.pan, out), pt.inst) : instrument(R, pan(R, pt.pan, out), pt.inst);
    return { play: (t, dur, v, x) => { const from = x === 'gl' && last !== null ? last + pt.tr : null; last = v; ins.note(v + pt.tr, t, dur, pt.vel, from); }, stop: ins.stop };
  });
  return { name, tier, t0, rec: !!(tier === 'ultra' && R.bank), a, players, pos: a.parts.map(() => 0), t: a.parts.map(() => t0), done: a.parts.map(() => 0) };
}
// Starts a song's storm drive on the song's next bar line, at that bar of its loop.
function newLayer(R, sq, t) {
  const name = A.stormSong(sq.name);
  if (!name) return null;
  const s = sq.a.s, bar = s.div === 3 ? 6 : s.div * 4, bd = bar * sq.a.step, bars = sq.a.total / bar;
  const n = Math.max(0, Math.ceil((t - sq.t0) / bd - 1e-6)), L = newSeq(R, name, sq.tier, sq.t0 + n * bd, R.storm);
  const at = (n % bars) * bar;
  L.a.parts.forEach((part, i) => { let k = 0, j = 0; while (j < part.ev.length && k < at) k += part.ev[j++][1]; L.pos[i] = j % part.ev.length; });
  return L;
}
function endSeq(sq, t) { if (sq) sq.players.forEach(p => p.stop(t)); }
function scheduleUntil(sq, until) {
  const { a } = sq;
  a.parts.forEach((part, i) => {
    let guard = 0;
    while (!sq.done[i] && sq.t[i] < until && guard++ < 256) {
      if (sq.pos[i] >= part.ev.length) { if (a.s.once) { sq.done[i] = 1; break; } sq.pos[i] = 0; }
      const [v, len, x] = part.ev[sq.pos[i]++], t = sq.t[i], dur = len * a.step;
      sq.t[i] += dur;
      if (v !== null) sq.players[i].play(t, dur, v, x);
    }
  });
}
let rig = null, seq = null, layer = null, layerOff = 0;
A.mix = { muffle: 0, harsh: 0, storm: 0 };
// Walking from one region into another, the old theme fades out, a breath, and the new one fades in.
A.xfade = -9;
const xfadeK = (t) => { const d = t - A.xfade; return d < 0 || d > 1.8 ? 1 : d < 0.45 ? 1 - d / 0.45 * 0.9 : 0.1 + 0.9 * (d - 0.45) / 1.35; };
function startSong(name) {
  const old = A.track;
  A.track = name;
  if (!rig) return;
  const now = rig.ctx.currentTime;
  if (seq && A.REGIONAL.has(old) && A.REGIONAL.has(name) && old !== name) {
    A.xfade = now; endSeq(seq, now + 0.5); endSeq(layer, now + 0.5); layer = null;
    seq = newSeq(rig, name, A.tier(), now + 0.55);
    return;
  }
  endSeq(seq, now); endSeq(layer, now); layer = null;
  seq = newSeq(rig, name, A.tier(), now + 0.08);
}

// ---------- which music fits the moment ----------
// Returns a song name ('' for silence). Pure: reads state only, so Node tests can call it.
const KEEP = { menu: 1, book: 1, keys: 1, options: 1 };
A.want = function () {
  const st = HH.stateName, G = HH.game;
  if (st === 'title' || st === 'files' || st === 'name') return 'title';
  if (st === 'options' || st === 'keys') {
    const from = HH.state && HH.state.from;
    if (from === 'files' || from === 'title') return 'title';
  }
  if (KEEP[st]) return A.track;
  if (st === 'gameover') return 'gameover';
  if (st === 'tune') return (HH.state && HH.state.song) || ''; // a tune on the horn (H1), then the music again
  if (st === 'ending') return 'ending';
  if (st !== 'play' || !G || !G.s) return '';
  if (G.dying) return '';
  if (G.sg) return 'game';
  if (G.area === 'cave') return 'cave';
  if (G.area === 'dungeon') {
    if ((G.ents || []).some(e => !e.dead && e.def && e.def.boss)) return 'boss';
    if (G.vault && G.vault.def && G.vault.def.ruin && G.room && G.room.kind === 'dungeon') return 'ruin'; // under the sky (a cellar keeps the vault's song)
    return G.vault && G.vault.def && G.vault.def.final ? 'final' : 'dungeon';
  }
  return 'ow';
};

// ---------- volumes, unlock, the loop ----------
A.levels = function () {
  const o = HH.options || {};
  return { music: A.muted ? 0 : +o.music || 0, sfx: A.muted ? 0 : +o.sfx || 0 };
};
A.duck = 0;
function applyLevels() {
  const L = A.levels(), t = rig.ctx.currentTime;
  rig.music.gain.setTargetAtTime(L.music * 0.5 * (A.duck > t ? 0.35 : 1) * xfadeK(t) * A.wxFilter(A.mix).level, t, 0.05);
  rig.sfx.gain.setTargetAtTime(L.sfx * 0.6, t, 0.02);
  const F = A.wxFilter(A.mix);
  rig.wxLP.frequency.setTargetAtTime(F.cut, t, 0.4);
  rig.wxHS.gain.setTargetAtTime(F.shelf, t, 0.4);
  rig.wxGrit.gain.setTargetAtTime(F.grit, t, 0.4);
  rig.storm.gain.setTargetAtTime(F.storm, t, 0.3);
}
// Coming back from another app: phones (iPhones above all) can leave the audio context 'interrupted',
// or 'running' with its clock stopped, and resume() alone may never bring the sound back. So on
// every tap the game checks the context, and if it is stuck it builds a fresh one (allowed inside a
// tap) and restarts the current song. It never plays through the silent switch: a context made in a
// tap follows the phone's ring/silent setting like the first one did.
function makeCtx() {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return false;
  try { A.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return false; }
  rig = makeRig(A.ctx);
  rig.music.gain.value = 0; rig.sfx.gain.value = 0;
  seq = null; layer = null; lastWant = null; A.stuck = false; A.clock = null;
  return true;
}
A.rebuilds = 0;
A.rebuild = function () {
  const old = A.ctx;
  if (!makeCtx()) return;
  A.rebuilds++;
  if (old.state !== 'closed') { try { const p = old.close(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* closing anyway */ } }
};
// After a resume, check a little later that the context runs and its clock moves; if not, the next
// tap rebuilds it.
function checkSoon() {
  const c = A.ctx, t0 = c.currentTime;
  setTimeout(() => { if (A.ctx === c && !document.hidden && (c.state !== 'running' || c.currentTime === t0)) A.stuck = true; }, 600);
}
// iPhones and iPads (every browser there is WebKit): after the page was hidden, a context can report
// 'running' with a moving clock yet stay silent, because iOS only turns the page's sound back on for
// audio started in a tap. So there the first tap after coming back always builds a fresh context.
A.ios = HH.hasDOM && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
A.away = false;
A.wake = function (tap) {
  if (!A.ctx || document.hidden) return;
  if (tap && A.away && A.ios) { A.away = false; A.rebuild(); return; }
  if (tap) A.away = false;
  if (tap && (A.stuck || A.ctx.state === 'interrupted' || A.ctx.state === 'closed')) { A.rebuild(); return; }
  if (A.ctx.state !== 'running') {
    const c = A.ctx, p = c.resume();
    if (p && p.catch) p.catch(() => { if (A.ctx === c) A.stuck = true; }); // a context since replaced is not stuck
    checkSoon();
  }
};
A.unlock = function () {
  if (!HH.hasDOM) return;
  if (!A.ctx) {
    if (!makeCtx()) return;
    setInterval(A.tick, 30);
    const back = () => { if (!document.hidden) { A.clock = null; A.wake(false); } };
    document.addEventListener('visibilitychange', () => {
      if (!A.ctx) return;
      if (document.hidden) { A.away = true; A.ctx.suspend(); } else back();
    });
    globalThis.addEventListener('pagehide', () => { A.away = true; });
    globalThis.addEventListener('blur', () => { A.away = true; }); // the app switcher can blur the page without hiding it
    globalThis.addEventListener('pageshow', back);
    globalThis.addEventListener('focus', back);
  }
  A.wake(true);
  A.ready = true;
};
let lastWant = null, lowT = 0;
A.cost = { n: 0, ms: 0, max: 0 }; // main-thread time spent scheduling (tests read it)
A.tick = function () {
  if (!A.ctx || A.ctx.state !== 'running') return;
  const ct = A.ctx.currentTime, wall = performance.now();
  if (!A.clock || ct !== A.clock.ct) A.clock = { ct, wall };
  else if (wall - A.clock.wall > 1000 && !document.hidden) { A.stuck = true; return; }
  const c0 = performance.now();
  const tier = A.tier();
  setTier(rig, tier);
  // Ultra waits (a fraction of a second, once) while its recordings are unpacked
  if (tier === 'ultra' && !A.samplesReady()) { applyLevels(); return; }
  const w = A.want();
  if (w !== lastWant) { lastWant = w; if (w !== A.track || !seq) startSong(w); }
  if (seq && seq.tier !== tier) startSong(A.track); // the graphics mode changed: same song, new sound
  else if (seq && tier === 'ultra' && !seq.rec && HH.SAMPLES) startSong(A.track); // began before the recordings were unpacked
  A.mix = A.weatherMix();
  applyLevels();
  if (seq) scheduleUntil(seq, A.ctx.currentTime + 0.2);
  // the storm drive: on the song's bar line as a storm begins; let go once it has been quiet a while
  const ct2 = A.ctx.currentTime;
  if (layer && (layer.name !== A.stormSong(seq && seq.name) || layer.tier !== (seq && seq.tier))) { endSeq(layer, ct2); layer = null; }
  if (A.mix.storm > 0) layerOff = ct2;
  if (!layer && seq && A.mix.storm > 0 && A.stormSong(seq.name)) layer = newLayer(rig, seq, ct2 + 0.05);
  else if (layer && ct2 - layerOff > 3) { endSeq(layer, ct2); layer = null; }
  if (layer) scheduleUntil(layer, ct2 + 0.2);
  A.layerOn = !!layer;
  // a soft warning beep at one heart or less
  const G = HH.game, now = A.ctx.currentTime;
  if (HH.stateName === 'play' && G && G.s && !G.dying && G.s.hp <= 16 && G.s.hp > 0 && now > lowT) {
    lowT = now + 1.1; HH.sfx('lowhp');
  }
  const c = performance.now() - c0;
  A.cost.n++; A.cost.ms += c; if (c > A.cost.max) A.cost.max = c;
};
// Forces a song now (the ending calls this); the next tick keeps it if want() agrees.
A.playingRecordings = () => !!(seq && seq.rec);
HH.music = function (name) { if (rig) startSong(name); else A.track = name; };

// ---------- effects ----------
const SFX_GAIN = 2.2; // effects sit above the music
// Short jingles use an instrument that suits the tier; the rest are chip sounds, softened by a
// lowpass and a little room in Modern and Ultra.
function playSfx(R, name, tier, now) {
  const def = X[name];
  const t0 = now + 0.005, out = R.sfxIn;
  if (typeof def === 'string') {
    const [wave, bpm, div, ...notes] = def.split(' '), step = 60 / +bpm / +div;
    let t = t0;
    for (const [v, len] of A.parse(notes.join(' '))) {
      if (v !== null) {
        if (chipT(tier)) { const f = tier === 'blocky' ? A.tia(hz(v)) : hz(v); chipTone(R, out, tier === 'blocky' ? 0.5 : wave, f, f, t, len * step * 0.95, 0.22 * SFX_GAIN); }
        else if (tier === 'ultra' && sampleBank(R)) playSample(R, out, nearest(sampleBank(R).harp, v), v, t, 0, 0.16, 0.003, 0.1);
        else pluck(R, out, v, t, 0.14, tier !== 'ultra');
      }
      t += len * step;
    }
    return t;
  }
  for (const [w, f0, f1, dur, vol, at] of def) {
    const t = t0 + (at || 0);
    if (w === 'n' || w === 'm') chipNoise(R, out, w === 'm' || tier === 'blocky', f0, f1, t, dur, vol * SFX_GAIN);
    else if (tier === 'blocky') chipTone(R, out, w === 't' || w === 's' ? 0.5 : w, A.tia(f0), A.tia(f1), t, dur, vol * SFX_GAIN);
    else chipTone(R, out, w, f0, f1, t, dur, vol * SFX_GAIN);
  }
  return t0;
}
const lastPlay = {};
HH.sfx = function (name) {
  if (!X[name] || !rig || A.ctx.state !== 'running') return;
  const now = A.ctx.currentTime;
  if (lastPlay[name] && now - lastPlay[name] < 0.05) return;
  lastPlay[name] = now;
  const end = playSfx(rig, name, A.tier(), now);
  if (end - now > 0.3) A.duck = end; // longer jingles dip the music
};

// Test hook: renders a song or an effect offline in a tier and returns the two channels.
A.renderOffline = async function (name, secs, isSfx, tier, mix) {
  const Off = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const off = new Off(2, Math.round(44100 * secs), 44100), R = makeRig(off);
  tier = tier || 'classic';
  R.music.gain.value = 0.5; R.sfx.gain.value = 0.6;
  setTier(R, tier);
  if (tier === 'ultra') A.samplesReady(true);
  if (isSfx) playSfx(R, name, tier, 0);
  else {
    const sq = newSeq(R, name, tier, 0);
    scheduleUntil(sq, secs);
    if (mix) { // a theme in weather: the filters set, and the storm drive from the start
      const F = A.wxFilter(Object.assign({ muffle: 0, harsh: 0, storm: 0 }, mix));
      // mix.at (seconds): the weather before then is mix.from (calm by default), and it turns as a storm does
      const F0 = A.wxFilter(Object.assign({ muffle: 0, harsh: 0, storm: 0 }, mix.from)), at = mix.at || 0;
      const set = (p, v0, v1) => { p.setValueAtTime(at ? v0 : v1, 0); if (at) p.setTargetAtTime(v1, at, 0.6); };
      set(R.wxLP.frequency, F0.cut, F.cut); set(R.wxHS.gain, F0.shelf, F.shelf); set(R.wxGrit.gain, F0.grit, F.grit); set(R.storm.gain, F0.storm, F.storm); set(R.music.gain, 0.5 * F0.level, 0.5 * F.level);
      if (F.storm > 0) { const L = newLayer(R, sq, 0); if (L) scheduleUntil(L, secs); }
    }
  }
  const buf = await off.startRendering();
  return [buf.getChannelData(0), buf.getChannelData(1)];
};

if (HH.hasDOM) {
  const go = () => A.unlock();
  // Safari counts only touchend, click and keys as the tap that may start sound; Chrome also pointerup.
  // The ring/silent switch is respected: on silent, iPhones keep the game quiet.
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'mousedown', 'click']) globalThis.addEventListener(ev, go, { capture: true, passive: true });
}
})(globalThis.HH = globalThis.HH || {});

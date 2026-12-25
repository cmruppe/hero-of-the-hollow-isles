// Audio data checks (Phase 6): songs parse and their channels line up, every effect the game
// asks for exists, the music choice follows the game, and no tune shares a melodic contour
// with the famous themes of the 1986 game (the melody half of the originality check).
import fs from 'node:fs';
import path from 'node:path';
import { loadHH, test, eq, ok, root } from './lib.mjs';

// Interval fragments (semitones, repeated notes merged) of protected tunes. Any match fails.
const PROTECTED = {
  'overworld opening': [-5, 5, 2, 2, 1, 2],
  'secret jingle': [-1, -3, -6, -1, 8, 4, 4],
  'item fanfare': [1, 1, 1],
  // the series' famous instrument songs (H1: our horn tunes must not echo them)
  'royal lullaby': [3, -5, -2, 2, 2, 3, -5],
  'storm song': [3, 9, -12, 3, 9, 2, 1, -1, 1, -1, -4, -3],
  'ranch song': [-3, -2, 5, -3, -2],
  'woods song': [4, 2, -6, 4, 2, -6, 4, 2, 5, -2],
  'sun song': [-4, 9, -9, -4, 9],
  'time song': [-7, 3, 4, -7, 3],
};
const contour = (notes) => {
  const p = notes.filter(n => typeof n === 'number');
  const out = [];
  for (let i = 1; i < p.length; i++) if (p[i] !== p[i - 1]) out.push(p[i] - p[i - 1]);
  return out;
};
const has = (hay, needle) => {
  for (let i = 0; i + needle.length <= hay.length; i++) if (needle.every((v, j) => hay[i + j] === v)) return true;
  return false;
};

export async function run() {
  const HH = loadHH();
  const A = HH.audio;

  test('audio: songs parse, channels match and bars are whole', () => {
    for (const [name, s] of Object.entries(A.songs)) {
      const L = [s.p1, s.p2, s.t, s.n].map(A.steps);
      ok(L.every(l => l === L[0]), name + ' channel lengths ' + L.join(','));
      const bar = s.div === 3 ? 6 : s.div * 4;
      eq(L[0] % bar, 0, name + ' whole bars');
      ok(s.bpm >= 60 && s.bpm <= 200, name + ' tempo');
    }
  });

  test('audio: every Ultra song has strings, brass, woodwinds and percussion', () => {
    for (const name of Object.keys(A.songs)) {
      const O = A.ORCH[name];
      ok(O, name + ' has an orchestral score');
      if (A.songs[name].layer) { ok(O.perc, name + ' (a storm drive) has drums'); continue; }
      const insts = [O.mel, O.harm, O.bass, O.pad, ...(O.dbl || []).map(d => d[0]), O.bass2 && O.bass2[0]].filter(Boolean);
      for (const i of insts) ok(A.presets[i] && A.SECTION[i], name + ': unknown instrument ' + i);
      const have = new Set(insts.map(i => A.SECTION[i]));
      for (const sec of ['strings', 'brass', 'woodwinds']) ok(have.has(sec), name + ' lacks ' + sec);
      ok(O.perc, name + ' lacks percussion');
    }
  });

  test('audio: the recorded orchestra unpacks and covers every Ultra part', () => {
    const P = HH.SAMPLES;
    ok(P && P.inst && P.data, 'samples are packed in');
    ok(/CC0/.test(P.credit), 'the credit names the licence');
    const bytes = Uint8Array.from(Buffer.from(P.data, 'base64'));
    let n = 0;
    for (const [name, d] of Object.entries(P.inst)) {
      ok(d.notes.length >= (d.kind === 'one' && !d.notes[0][0] ? 1 : 2), name + ' has notes'); // an unpitched hit (the bass drum) may be one recording
      for (const [root, off, len, ls, le] of d.notes) {
        const x = A.unadpcm(bytes, off, len);
        let peak = 0;
        for (const v of x) { ok(Number.isFinite(v), name + ' finite'); peak = Math.max(peak, Math.abs(v)); }
        ok(peak > 0.5 && peak <= 1, name + ' level ' + peak.toFixed(2));
        if (d.kind === 'sus') ok(ls > 0 && le > ls + 2000 && le <= len, name + ' loop points');
        ok(root === 0 || (root > 20 && root < 100), name + ' pitch ' + root);
        n++;
      }
    }
    ok(n >= 130, 'notes packed: ' + n);
    for (const [part, o] of Object.entries(A.SAMPLED)) for (const p of [40, 60, 80]) {
      const set = typeof o.set === 'function' ? o.set(p) : o.set;
      ok(P.inst[set], part + ' plays a missing set ' + set);
    }
    for (const O of Object.values(A.ORCH)) for (const i of [O.mel, O.harm, O.bass, O.pad, ...(O.dbl || []).map(d => d[0]), O.bass2 && O.bass2[0]].filter(Boolean)) ok(A.SAMPLED[i], 'no recording for ' + i);
  });

  test('audio: every effect the game plays exists', () => {
    const used = new Set();
    for (const f of fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js'))) {
      const src = fs.readFileSync(path.join(root, 'src', f), 'utf8');
      for (const m of src.matchAll(/HH\.sfx\(\s*'([a-z0-9]+)'/g)) used.add(m[1]);
      for (const m of src.matchAll(/HH\.sfx\([^)]*\?\s*'([a-z0-9]+)'\s*:\s*'([a-z0-9]+)'/g)) { used.add(m[1]); used.add(m[2]); }
      for (const m of src.matchAll(/HH\.music\(\s*'([a-z0-9]+)'/g)) ok(A.songs[m[1]], f + ' plays a missing song ' + m[1]);
    }
    ok(used.size >= 40, 'found the effect calls (' + used.size + ')');
    const missing = [...used].filter(n => !A.sfx[n]);
    eq(missing.join(','), '', 'missing effects');
    for (const [n, d] of Object.entries(A.sfx)) if (typeof d === 'string') A.parse(d.split(' ').slice(3).join(' '));
  });

  test('audio: without a sound card nothing throws', () => {
    HH.sfx('sword'); HH.sfx('nonesuch'); HH.music('ow'); A.unlock();
    eq(A.ctx, null, 'no context in Node');
  });

  test('audio: the music follows the game', () => {
    const G = HH.game;
    const at = (st, fn) => { HH.stateName = st; if (fn) fn(); return A.want(); };
    eq(at('title'), 'title', 'title');
    eq(at('files'), 'title', 'file select');
    HH.quickStart();
    eq(at('play'), 'ow', 'overworld');
    A.track = 'ow';
    eq(at('menu'), 'ow', 'the pause menu keeps the song');
    eq(at('play', () => { G.area = 'cave'; }), 'cave', 'cave');
    eq(at('play', () => { G.area = 'dungeon'; G.vault = { def: {} }; G.ents = []; }), 'dungeon', 'vault');
    eq(at('play', () => { G.ents = [{ def: { boss: 1 } }]; }), 'boss', 'guardian');
    eq(at('play', () => { G.ents[0].dead = true; }), 'dungeon', 'guardian beaten');
    eq(at('play', () => { G.vault = { def: { final: 1 } }; G.ents = []; }), 'final', 'last vault');
    eq(at('play', () => { G.sg = { id: 'race' }; }), 'game', 'side game');
    eq(at('play', () => { G.sg = null; G.area = 'ow'; G.dying = 5; }), '', 'silence while falling');
    G.dying = 0;
    eq(at('gameover'), 'gameover', 'game over');
    eq(at('ending'), 'ending', 'ending');
  });

  test('audio: each region has its theme, changing a moment after a border', () => {
    const G = HH.game;
    HH.quickStart(); HH.stateName = 'play'; G.area = 'ow'; G.sg = null; G.dying = 0; G.ents = [];
    const biomes = new Set();
    for (const row of G.Q.macro.biome) for (const b of row) biomes.add(b);
    ok(biomes.size >= 8, 'found the regions (' + biomes.size + ')');
    for (const b of biomes) ok(A.REGION[b], 'region ' + b + ' has a theme');
    for (const name of new Set(Object.values(A.REGION))) ok(A.songs[name] && A.ORCH[name], name + ' is scored');
    eq(new Set(Object.values(A.REGION)).size, 6, 'six regional themes');
    const at = (biome) => { G.room = { kind: 'ow', biome }; return A.want(); };
    G.musicRegion = null; A.track = '';
    eq(at('volcano'), 'ember', 'fresh into the volcano');
    A.track = 'ember';
    eq(at('lake'), 'ember', 'one step over the border keeps the old theme');
    G.s.frames += A.REGION_HOLD;
    eq(at('lake'), 'shanty', 'a moment later the lake theme');
    A.track = 'shanty';
    eq(at('meadow'), 'shanty', 'stepping back');
    G.s.frames += 10;
    eq(at('lake'), 'shanty', 'back on the lake: no change');
    eq(at('swamp'), 'shanty', 'held'); G.s.frames += A.REGION_HOLD;
    eq(at('graveyard'), 'moor', 'graveyard shares the moor theme');
    G.area = 'cave'; eq(A.want(), 'cave', 'caves keep their own music');
    G.area = 'ow';
  });

  test('audio: weather bends each regional theme (M2b)', () => {
    const G = HH.game, WX = HH.weather;
    HH.quickStart(); HH.stateName = 'play'; G.area = 'ow';
    const calmAt = (b) => { const B = WX.BIOME[b]; G.s.frames = ((WX.STORM + 600 - B.off) % WX.CYCLE + WX.CYCLE) % WX.CYCLE; };
    const stormAt = (b) => { const B = WX.BIOME[b]; G.s.frames = ((WX.STORM / 2 - B.off) % WX.CYCLE + WX.CYCLE) % WX.CYCLE; };
    const mix = (b) => { G.room = { kind: 'ow', screen: { biome: b }, biome: b }; A.track = A.REGION[b]; return A.weatherMix(); };
    // every region with weather has a drive, and only in a storm
    for (const b of Object.keys(WX.BIOME)) {
      ok(A.stormSong(A.REGION[b]), b + ' has a storm drive');
      calmAt(b); eq(mix(b).storm, 0, b + ' calm: no drive');
      stormAt(b); eq(mix(b).storm, 1, b + ' storm: the drive');
    }
    eq(A.stormSong('ow'), null, 'Isles Road (no weather) has no drive');
    calmAt('desert'); eq(mix('desert').muffle, 0, 'a clear desert is not muffled');
    stormAt('desert'); ok(mix('desert').muffle >= 0.7, 'a sandstorm muffles');
    calmAt('graveyard'); ok(mix('graveyard').muffle > 0 && mix('swamp').muffle > 0, 'fog muffles the moor');
    ok(mix('graveyard').muffle > mix('swamp').muffle, 'the graveyard is foggier');
    calmAt('summit'); const c0 = mix('summit').harsh; ok(c0 > 0, 'the summit cold sharpens'); eq(mix('highland').harsh, 0, 'the highland is not cold');
    stormAt('summit'); ok(mix('summit').harsh > c0, 'a blizzard is harsher');
    // not in towns, caves or warden fights: only a regional theme in the overworld
    stormAt('volcano'); mix('volcano'); A.track = 'boss'; eq(A.weatherMix().storm, 0, 'a warden fight has no drive');
    A.track = 'ember'; G.room = { kind: 'cave', screen: { biome: 'volcano' } }; eq(A.weatherMix().storm, 0, 'caves have no drive');
    // the filter: calm is untouched, the weather comes down in level as it adds
    const F0 = A.wxFilter({ muffle: 0, harsh: 0, storm: 0 }), F1 = A.wxFilter({ muffle: 1, harsh: 1, storm: 1 });
    eq(F0.cut, 20000, 'calm: no lowpass'); eq(F0.shelf, 0, 'calm: no shelf'); eq(F0.storm, 0, 'calm: no drive'); eq(F0.level, 1, 'calm: full level');
    ok(F1.cut < 1000 && F1.shelf > 0 && F1.grit > 0 && F1.storm > 0 && F1.level < 1, 'full weather');
    G.room = null; A.track = '';
  });

  test('audio: storm drives are drums on the beat, below a warden fight', () => {
    const boss = A.songs.boss, bossHits = A.parse(boss.n).filter(e => e[0]).length / (A.steps(boss.n) / (boss.div * 4));
    for (const name of A.REGIONAL) {
      const d = A.stormSong(name);
      if (!d) continue;
      const s = A.songs[name], L = A.songs[d], bar = s.div === 3 ? 6 : s.div * 4;
      eq(L.layer, name, d + ' belongs to ' + name);
      eq(A.steps(L.n), A.steps(s.p1), d + ' is as long as its theme');
      eq(L.bpm, s.bpm, d + ' tempo'); eq(L.div, s.div, d + ' grid');
      eq(L.t, s.t, d + ' tunes its drums to the bass');
      ok(A.parse(L.p1).every(e => e[0] === null) && A.parse(L.p2).every(e => e[0] === null), d + ' plays no tune');
      ok(L.vol[3] <= s.vol[3] + 1e-9, d + ' no louder than the theme\'s drums');
      // the first beat of every bar is the bass drum, and no bar has more than five hits
      let k = 0;
      const bars = [];
      for (const [v, len] of A.parse(L.n)) { const b = Math.floor(k / bar); bars[b] = bars[b] || []; if (v) bars[b].push([k % bar, v]); k += len; }
      bars.forEach((h, i) => { eq(h[0][0], 0, d + ' bar ' + (i + 1) + ' on the beat'); eq(h[0][1], 'k', d + ' bar ' + (i + 1) + ' starts on the bass drum'); ok(h.length <= 5, d + ' bar ' + (i + 1) + ' density'); });
      const perBar = A.parse(L.n).filter(e => e[0]).length / bars.length;
      ok(perBar * s.bpm / bar < bossHits * boss.bpm / (boss.div * 4), d + ' drives slower than a warden fight');
    }
  });

  test('audio: no tune shares a contour with the protected themes', () => {
    const lines = [];
    for (const [name, s] of Object.entries(A.songs)) for (const ch of ['p1', 'p2', 't']) lines.push([name + '.' + ch, A.parse(s[ch]).map(e => e[0])]);
    for (const [name, d] of Object.entries(A.sfx)) if (typeof d === 'string') lines.push(['sfx.' + name, A.parse(d.split(' ').slice(3).join(' ')).map(e => e[0])]);
    ok(has(contour([70, 65, 65, 70, 72, 74, 75, 77]), PROTECTED['overworld opening']), 'the detector finds a known fragment');
    const hits = [];
    for (const [label, notes] of lines) {
      const c = contour(notes);
      for (const [pname, frag] of Object.entries(PROTECTED)) {
        const n = Math.min(frag.length, 5);
        for (let i = 0; i + n <= frag.length; i++) if (has(c, frag.slice(i, i + n))) { hits.push(label + ' ~ ' + pname); break; }
      }
    }
    eq(hits.join('; '), '', 'contour matches');
  });
}

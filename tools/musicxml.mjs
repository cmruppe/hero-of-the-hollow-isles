// Exports the game's songs as MusicXML (3.1, partwise, uncompressed), for notation programs such as
// Crescendo, MuseScore or Finale. Usage: node tools/musicxml.mjs  ->  music/NN-song-title.musicxml
// Each song becomes four parts, as the game plays them: melody (p1), harmony (p2), bass (t) and
// drums (n; left out when silent). Each part is named after, and plays as, the instrument Ultra gives
// it. Steps become notes: div 4 -> sixteenths in 4/4, div 2 -> eighths in 4/4, div 3 -> eighths in 6/8.
// Notes that cross a bar line are split and tied; looping songs get repeat bars. A gliss (~ in the
// game's notation) is a solid slide line, marked gliss., from the note before into the note.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// key signatures (fifths) and modes, from each song's description in src/40_audio.js
const KEYS = { title: [0, 'minor'], ow: [2, 'major'], dungeon: [0, 'minor'], final: [2, 'minor'], boss: [-3, 'minor'], cave: [1, 'major'], game: [-1, 'major'], ending: [2, 'major'], gameover: [-1, 'minor'], town: [3, 'major'] };
const ORDER = ['title', 'ow', 'dungeon', 'final', 'boss', 'cave', 'game', 'town', 'ending', 'gameover'];
// General MIDI programs (1-based, as MusicXML counts them) for Ultra's instruments
const GM = { horns: [61, 'Horn in F'], violins: [41, 'Violins'], flute: [74, 'Flute'], clarinet: [72, 'Clarinet'], brass: [62, 'Brass'], oboe: [69, 'Oboe'],
  strings: [49, 'Strings'], harp: [47, 'Harp'], pizz: [46, 'Pizzicato Strings'], spicc: [49, 'Strings (spiccato)'], cellos: [43, 'Cellos'], bassoon: [71, 'Bassoon'], tuba: [59, 'Tuba'], trombone: [58, 'Trombone'] };
// drums: [display step, octave, MIDI note + 1 (MusicXML counts from 1), notehead]
const DRUM = { k: ['F', 4, 37, null, 'Kick'], s: ['C', 5, 39, null, 'Snare'], h: ['G', 5, 43, 'x', 'Hi-hat'] };
const SHARPS = 'FCGDAEB', FLATS = 'BEADGCF';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// "d5:2 f#5 r:3" -> [{ p: { step, alter, octave } | null, drum, len }], keeping the spelling as written
export function tokens(str) {
  const out = [];
  let len = 1;
  for (const tok of String(str).trim().split(/\s+/)) {
    if (!tok) continue;
    const [n, l] = tok.split(':');
    if (l !== undefined) len = +l;
    if (n === 'r') out.push({ p: null, len });
    else if (DRUM[n]) out.push({ p: null, drum: n, len });
    else {
      const m = /^(~?)([a-g])([#b]?)(-?\d)$/.exec(n);
      if (!m) throw new Error('bad note ' + tok);
      out.push({ p: { step: m[2].toUpperCase(), alter: m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0, octave: +m[4] }, len, gl: !!m[1] });
    }
  }
  return out;
}
const midiOf = (p) => 12 * (p.octave + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[p.step] + p.alter;

// the song titles, from the comments above each song in src/40_audio.js ("Hollow Isles", ...)
export function songTitles(src) {
  const t = { gameover: 'Fallen' };
  const re = /\/\/ [^\n"]*"([^"]+)"[^\n]*\n(?:\/\/[^\n]*\n)*S\.(\w+) = \{/g;
  let m;
  while ((m = re.exec(src))) t[m[2]] = m[1];
  return t;
}

export function songToMusicXML(HH, name, title) {
  const s = HH.audio.songs[name], O = (HH.audio.ORCH || {})[name] || {};
  const six = s.div === 3;
  const q = six ? 2 : s.div;                   // divisions per quarter note: one step is 1 division
  const bar = six ? 6 : s.div * 4;             // steps per bar (as the game counts them)
  const total = HH.audio.steps(s.p1), bars = Math.ceil(total / bar);
  const [fifths, mode] = KEYS[name] || [0, 'major'];
  const keyAlter = {};
  for (const st of 'CDEFGAB') keyAlter[st] = 0;
  if (fifths > 0) for (const c of SHARPS.slice(0, fifths)) keyAlter[c] = 1;
  if (fifths < 0) for (const c of FLATS.slice(0, -fifths)) keyAlter[c] = -1;
  // note values that fit a whole number of divisions, longest first
  const VALUES = [[4, 'whole', 0], [3, 'half', 1], [2, 'half', 0], [1.5, 'quarter', 1], [1, 'quarter', 0], [0.75, 'eighth', 1], [0.5, 'eighth', 0], [0.375, '16th', 1], [0.25, '16th', 0]]
    .map(([k, type, dot]) => [k * q, type, dot]).filter(([d]) => Number.isInteger(d));
  const split = (d) => { const out = []; for (const [v, type, dot] of VALUES) while (d >= v) { out.push([v, type, dot]); d -= v; } if (d) throw new Error(name + ': cannot notate ' + d); return out; };

  const lines = [
    { id: 'P1', ch: 'p1', inst: O.mel || 'flute', role: 'Melody' },
    { id: 'P2', ch: 'p2', inst: O.harm || 'strings', role: 'Harmony' },
    { id: 'P3', ch: 't', inst: O.bass || 'cellos', role: 'Bass' },
  ];
  const drumEv = tokens(s.n);
  const hasDrums = drumEv.some(e => e.drum);
  const parts = lines.map((L, i) => {
    const ev = tokens(s[L.ch]), notes = ev.filter(e => e.p).map(e => midiOf(e.p));
    const avg = notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : 64;
    return Object.assign(L, { ev, clef: avg < 57 ? 'bass' : 'treble', midiCh: i + 1 });
  });

  const x = [];
  x.push('<?xml version="1.0" encoding="UTF-8" standalone="no"?>');
  x.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
  x.push('<score-partwise version="3.1">');
  x.push(`  <work><work-title>${esc(title)}</work-title></work>`);
  x.push(`  <movement-title>${esc(title)}</movement-title>`);
  x.push('  <identification>');
  x.push('    <creator type="composer">Hero of the Hollow Isles</creator>');
  x.push(`    <encoding><software>Hero of the Hollow Isles tools/musicxml.mjs</software><encoding-date>${new Date().toISOString().slice(0, 10)}</encoding-date></encoding>`);
  x.push(`    <miscellaneous><miscellaneous-field name="game-song">${esc(name)}</miscellaneous-field><miscellaneous-field name="loops">${s.once ? 'no' : 'yes'}</miscellaneous-field></miscellaneous>`);
  x.push('  </identification>');
  x.push('  <part-list>');
  for (const P of parts) {
    const [prog, iname] = GM[P.inst] || [1, P.inst];
    x.push(`    <score-part id="${P.id}"><part-name>${esc(iname)}</part-name><part-abbreviation>${esc(P.role)}</part-abbreviation>`);
    x.push(`      <score-instrument id="${P.id}-I1"><instrument-name>${esc(iname)}</instrument-name></score-instrument>`);
    x.push(`      <midi-instrument id="${P.id}-I1"><midi-channel>${P.midiCh}</midi-channel><midi-program>${prog}</midi-program></midi-instrument></score-part>`);
  }
  if (hasDrums) {
    x.push('    <score-part id="P4"><part-name>Drums</part-name><part-abbreviation>Drums</part-abbreviation>');
    for (const [k, d] of Object.entries(DRUM)) x.push(`      <score-instrument id="P4-${k}"><instrument-name>${d[4]}</instrument-name></score-instrument>`);
    for (const [k, d] of Object.entries(DRUM)) x.push(`      <midi-instrument id="P4-${k}"><midi-channel>10</midi-channel><midi-unpitched>${d[2]}</midi-unpitched></midi-instrument>`);
    x.push('    </score-part>');
  }
  x.push('  </part-list>');

  const tempo = six ? s.bpm * 1.5 : s.bpm; // quarter notes a minute (6/8 counts dotted quarters)
  const writePart = (P, drums) => {
    x.push(`  <part id="${P.id}">`);
    // the events laid out on the step grid, cut at bar lines
    const pieces = [];
    let at = 0;
    for (const e of P.ev) {
      let left = e.len, first = true;
      while (left > 0) {
        const room = bar - (at % bar), n = Math.min(left, room);
        pieces.push({ e, bar: Math.floor(at / bar), len: n, tieStop: !first, tieStart: left > n });
        at += n; left -= n; first = false;
      }
    }
    for (let b = 0; b < bars; b++) {
      x.push(`    <measure number="${b + 1}">`);
      if (b === 0) {
        if (!s.once) x.push('      <barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>');
        x.push(`      <attributes><divisions>${q}</divisions><key><fifths>${drums ? 0 : fifths}</fifths>${drums ? '' : `<mode>${mode}</mode>`}</key>` +
          `<time><beats>${six ? 6 : 4}</beats><beat-type>${six ? 8 : 4}</beat-type></time>` +
          (drums ? '<clef><sign>percussion</sign></clef>' : P.clef === 'bass' ? '<clef><sign>F</sign><line>4</line></clef>' : '<clef><sign>G</sign><line>2</line></clef>') + '</attributes>');
        if (P.id === 'P1') x.push(`      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit>${six ? '<beat-unit-dot/>' : ''}<per-minute>${s.bpm}</per-minute></metronome></direction-type><sound tempo="${tempo}"/></direction>`);
      }
      const state = Object.assign({}, keyAlter), shown = {}; // accidentals in force in this bar
      for (const pc of pieces.filter(p => p.bar === b)) {
        const vals = split(pc.len);
        vals.forEach(([d, type, dot], vi) => {
          const tStop = pc.tieStop || vi > 0, tStart = pc.tieStart || vi < vals.length - 1;
          const e = pc.e;
          if (drums ? !e.drum : !e.p) { x.push(`      <note><rest/><duration>${d}</duration><type>${type}</type>${dot ? '<dot/>' : ''}</note>`); return; }
          let head = '', acc = '';
          if (drums) {
            const D = DRUM[e.drum];
            head = `<unpitched><display-step>${D[0]}</display-step><display-octave>${D[1]}</display-octave></unpitched>`;
            acc = D[3] ? `<notehead>${D[3]}</notehead>` : '';
          } else {
            const p = e.p, key = p.step + p.octave, cur = key in shown ? shown[key] : state[p.step];
            head = `<pitch><step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ''}<octave>${p.octave}</octave></pitch>`;
            if (cur !== p.alter && !tStop) acc = `<accidental>${p.alter === 1 ? 'sharp' : p.alter === -1 ? 'flat' : 'natural'}</accidental>`;
            shown[key] = p.alter;
          }
          const ties = (tStop ? '<tie type="stop"/>' : '') + (tStart ? '<tie type="start"/>' : '');
          let tied = (tStop ? '<tied type="stop"/>' : '') + (tStart ? '<tied type="start"/>' : '');
          // a gliss: a slide stop here, and a slide start on the note before
          if (!drums && e.gl && !tStop && P.lastNote !== undefined) {
            tied = '<slide type="stop" number="1" line-type="solid"/>' + tied;
            const st = '<slide type="start" number="1" line-type="solid">gliss.</slide>', prev = x[P.lastNote];
            x[P.lastNote] = prev.includes('<notations>') ? prev.replace('</notations>', st + '</notations>') : prev.replace(/<\/note>$/, '<notations>' + st + '</notations></note>');
          }
          x.push(`      <note>${head}<duration>${d}</duration>${ties}${drums ? `<instrument id="P4-${e.drum}"/>` : ''}<type>${type}</type>${dot ? '<dot/>' : ''}${acc}${drums ? '<stem>up</stem>' : ''}${tied ? `<notations>${tied}</notations>` : ''}</note>`);
          if (!drums) P.lastNote = x.length - 1;
        });
      }
      if (b === bars - 1) x.push(s.once ? '      <barline location="right"><bar-style>light-heavy</bar-style></barline>' : '      <barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>');
      x.push('    </measure>');
    }
    x.push('  </part>');
  };
  for (const P of parts) writePart(P, false);
  if (hasDrums) writePart({ id: 'P4', ev: drumEv }, true);
  x.push('</score-partwise>');
  return x.join('\n') + '\n';
}

export function exportAll(HH, outDir) {
  const src = fs.readFileSync(path.join(root, 'src', '40_audio.js'), 'utf8'), titles = songTitles(src);
  fs.mkdirSync(outDir, { recursive: true });
  const names = ORDER.filter(n => HH.audio.songs[n]).concat(Object.keys(HH.audio.songs).filter(n => !ORDER.includes(n)));
  return names.map((n, i) => {
    const title = titles[n] || n;
    const file = path.join(outDir, String(i + 1).padStart(2, '0') + '-' + n + '-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.musicxml');
    fs.writeFileSync(file, songToMusicXML(HH, n, title));
    return file;
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { loadHH } = await import('../tests/lib.mjs');
  const HH = await loadHH();
  for (const f of exportAll(HH, path.join(root, 'music'))) console.log('wrote ' + path.relative(root, f));
}

// The MusicXML export (tools/musicxml.mjs): read each song's score back and check it matches the game.
import { loadHH, test, eq, ok } from './lib.mjs';
import { songToMusicXML } from '../tools/musicxml.mjs';

export async function run() {
  const HH = loadHH(), A = HH.audio;
  for (const name of Object.keys(A.songs)) test(`musicxml: ${name} reads back as the game plays it`, () => {
    const s = A.songs[name], xml = songToMusicXML(HH, name, name), bar = s.div === 3 ? 6 : s.div * 4;
    const parts = [...xml.matchAll(/<part id="(P\d)">([\s\S]*?)<\/part>/g)];
    ok(parts.length >= 3, 'parts');
    for (const [, id, body] of parts) {
      const ch = { P1: 'p1', P2: 'p2', P3: 't', P4: 'n' }[id];
      const measures = [...body.matchAll(/<measure number="\d+">([\s\S]*?)<\/measure>/g)].map(m => m[1]);
      eq(measures.length, Math.ceil(A.steps(s.p1) / bar), `${id} bar count`);
      // every bar is full, and the notes (ties joined) are the game's notes in order
      const got = [];
      measures.forEach((m, i) => {
        let sum = 0;
        for (const [n] of m.matchAll(/<note>[\s\S]*?<\/note>/g)) {
          const d = +/<duration>(\d+)<\/duration>/.exec(n)[1]; sum += d;
          let v = null;
          const p = /<step>([A-G])<\/step>(?:<alter>(-?\d)<\/alter>)?<octave>(\d)<\/octave>/.exec(n);
          if (p) v = 12 * (+p[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[p[1]] + (+p[2] || 0);
          const u = /<instrument id="P4-(\w)"/.exec(n); if (u) v = u[1];
          if (n.includes('<tie type="stop"/>')) got[got.length - 1][1] += d;
          else if (got.length && v === null && got[got.length - 1][0] === null) got[got.length - 1][1] += d; // rests split at bars
          else got.push([v, d]);
        }
        eq(sum, bar, `${id} bar ${i + 1} length`);
      });
      const want = [];
      for (const [v, len] of A.parse(s[ch])) { if (v === null && want.length && want[want.length - 1][0] === null) want[want.length - 1][1] += len; else want.push([v, len]); }
      eq(JSON.stringify(got), JSON.stringify(want), `${id} notes`);
    }
  });
  test('musicxml: a gliss (~) is a slide line from the note before into it', () => {
    const s = A.songs.ember, xml = songToMusicXML(HH, 'ember', 'Ember Drums');
    const want = (s.p1.match(/~/g) || []).length;
    ok(want > 0, 'the volcano slides');
    const P1 = /<part id="P1">([\s\S]*?)<\/part>/.exec(xml)[1];
    eq((P1.match(/<slide type="start"/g) || []).length, want, 'slide starts');
    eq((P1.match(/<slide type="stop"/g) || []).length, want, 'slide stops');
    ok(/<part-name>Trombone<\/part-name>/.test(xml), 'the trombone names its part');
  });
}

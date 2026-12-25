// Sample packer: turns the picked VS Chamber Orchestra 2 Community Edition recordings (CC0,
// github.com/sgossner/VSCO-2-CE, fetched into .cache/vsco by .cache/fetch.sh) into
// src/41_samples.js, the instrument set Ultra plays. Run: node tools/samples.mjs
// For each note: read the WAV, mix to mono, find its true pitch, trim the silence before the
// attack, resample to 22.05 kHz, keep a short stretch (sustained notes get a crossfaded loop,
// plucked and struck notes fade out), peak-normalize and pack as 4-bit IMA ADPCM.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, '.cache', 'vsco');
const RATE = 22050;

// name, folder, file filter, kind (sus = looped, one = one-shot), seconds kept, tuned?
const SETS = [
  ['violins', 'Strings/Violin Section/susVib', /_v1\.wav$/, 'sus', 1.3, 1],
  ['cellos', 'Strings/Cello Section/susvib', /_(A2|C3|E3|G3|B3|D4|F4|D2|F2|B1)_v1_1\.wav$/, 'sus', 1.3, 1],
  ['vpizz', 'Strings/Violin Section/Pizz', /_v1_rr1\.wav$/, 'one', 0.6, 1],
  ['cpizz', 'Strings/Cello Section/pizzT', /_(C1|E1|G1|B1|D2|F2|A2|C3|E3)_v1_RR1\.wav$/, 'one', 0.9, 1],
  ['spicc', 'Strings/Violin Section/Spic', /_v1_rr1\.wav$/, 'one', 0.35, 1],
  ['harp', 'Strings/Harp', /_(B1|D2|F2|A2|C3|E3|G3|B3|D4|F4|A4|C5|E5|G5)_m[fp]\.wav$/, 'one', 1.4, 1],
  ['horn', 'Brass/F Horn/sus', /_(G1|A#1|D2|F2|A2|C3)_v2_1\.wav$|_(D4|F4)_v1_1\.wav$/, 'sus', 1.3, 1],
  ['trumpet', 'Brass/Trumpet/sus', /_v3_rr1\.wav$/, 'sus', 1.3, 1],
  ['tuba', 'Brass/Tuba/sus', /_v2_rr1_Mid\.wav$/, 'sus', 1.3, 1],
  ['flute', 'Woodwinds/Flute/susvib', /_v1_1\.wav$/, 'sus', 1.3, 1],
  ['oboe', 'Woodwinds/Oboe/Vib', /_v1_Main\.wav$/, 'sus', 1.3, 1],
  ['clarinet', 'Woodwinds/Clarinet/susLong', /_v2_rr1_sum\.wav$/, 'sus', 1.3, 1],
  ['bassoon', 'Woodwinds/Bassoon/vib', /_v2_1\.wav$/, 'sus', 1.3, 1],
  ['trombone', 'Brass/Tenor Trombone/sus', /_v2_1\.wav$/, 'sus', 1.3, 1],
  ['timpani', 'Percussion/Timpani', /Hit_v3_rr1_Sum\.wav$/, 'one', 1.5, 1],
  ['bassdrum', 'Percussion', /^BDrumNewhit_v6_rr1_Sum\.wav$/, 'one', 1.2, 0],
  ['snare', 'VSCO 1 Percussion/drums/snare/drum1', /snare1_(mp|f)_1\.wav$/, 'one', 0.4, 0],
  ['shaker', "VSCO 1 Percussion/varWood/Camo's Shaker", /shake[13]\.wav$/, 'one', 0.25, 0],
];

// ---------- WAV reading ----------
function readWav(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not a WAV: ' + file);
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), size = b.readUInt32LE(p + 4), body = p + 8;
    if (id === 'fmt ') fmt = { tag: b.readUInt16LE(body), ch: b.readUInt16LE(body + 2), rate: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) };
    else if (id === 'data') data = b.subarray(body, Math.min(b.length, body + size));
    p = body + size + (size & 1);
  }
  if (!fmt || !data) throw new Error('bad WAV: ' + file);
  const bps = fmt.bits / 8, frames = Math.floor(data.length / (bps * fmt.ch)), out = new Float32Array(frames);
  const isFloat = fmt.tag === 3 || (fmt.tag === 0xFFFE && fmt.bits === 32 && false);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (let c = 0; c < fmt.ch; c++) {
      const o = (i * fmt.ch + c) * bps;
      let v;
      if (isFloat) v = data.readFloatLE(o);
      else if (fmt.bits === 16) v = data.readInt16LE(o) / 32768;
      else if (fmt.bits === 24) v = data.readIntLE(o, 3) / 8388608;
      else if (fmt.bits === 32) v = data.readInt32LE(o) / 2147483648;
      else if (fmt.bits === 8) v = (data[o] - 128) / 128;
      else throw new Error('unsupported bits ' + fmt.bits);
      s += v;
    }
    out[i] = s / fmt.ch;
  }
  return { rate: fmt.rate, x: out };
}

// ---------- resampling (windowed sinc) ----------
function resample(x, from, to) {
  if (from === to) return x;
  const ratio = from / to, n = Math.floor(x.length / ratio), out = new Float32Array(n);
  const cut = Math.min(1, to / from) * 0.95, W = 16;
  for (let i = 0; i < n; i++) {
    const c = i * ratio, c0 = Math.floor(c);
    let s = 0, ws = 0;
    for (let k = c0 - W + 1; k <= c0 + W; k++) {
      if (k < 0 || k >= x.length) continue;
      const d = k - c, a = Math.PI * d * cut;
      const sinc = d === 0 ? 1 : Math.sin(a) / a;
      const win = 0.5 + 0.5 * Math.cos(Math.PI * d / W);
      const w = sinc * win;
      s += x[k] * w; ws += w;
    }
    out[i] = ws ? s / ws : 0;
  }
  return out;
}

// ---------- pitch (normalized autocorrelation over a steady stretch) ----------
function pitch(x, rate) {
  const start = Math.min(Math.floor(rate * 0.25), Math.max(0, x.length - Math.floor(rate * 0.3)));
  const N = Math.min(Math.floor(rate * 0.2), x.length - start);
  if (N < 512) return null;
  const seg = x.subarray(start, start + N);
  const minLag = Math.floor(rate / 2000), maxLag = Math.min(Math.floor(rate / 25), N >> 1);
  let best = 0, bestLag = 0;
  const r = new Float32Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let s = 0, e1 = 0, e2 = 0;
    for (let i = 0; i + lag < N; i++) { s += seg[i] * seg[i + lag]; e1 += seg[i] * seg[i]; e2 += seg[i + lag] * seg[i + lag]; }
    r[lag] = s / Math.sqrt(e1 * e2 + 1e-12);
  }
  // the first strong peak (avoids octave-down errors)
  const top = Math.max(...r.subarray(minLag, maxLag + 1));
  for (let lag = minLag + 1; lag <= maxLag; lag++) {
    if (r[lag] > r[lag - 1] && r[lag] >= r[lag + 1] && r[lag] > 0.85 * top) { best = r[lag]; bestLag = lag; break; }
  }
  if (!bestLag || best < 0.5) return null;
  // parabolic refinement
  const a = r[bestLag - 1], b = r[bestLag], c = r[bestLag + 1], d = (a - c) / (2 * (a - 2 * b + c) || 1);
  const f = rate / (bestLag + d);
  return 69 + 12 * Math.log2(f / 440);
}
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function labelMidi(name) {
  const m = /_([A-G])(#?)(-?\d)_/.exec(name);
  return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] ? 1 : 0) : null;
}

// ---------- IMA ADPCM ----------
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
function adpcm(x) {
  const out = Buffer.alloc(Math.ceil(x.length / 2));
  let pred = 0, idx = 0;
  for (let i = 0; i < x.length; i++) {
    const s = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)));
    const step = STEP[idx];
    let diff = s - pred, code = 0;
    if (diff < 0) { code = 8; diff = -diff; }
    let dq = step >> 3;
    if (diff >= step) { code |= 4; diff -= step; dq += step; }
    if (diff >= step >> 1) { code |= 2; diff -= step >> 1; dq += step >> 1; }
    if (diff >= step >> 2) { code |= 1; dq += step >> 2; }
    pred += code & 8 ? -dq : dq;
    pred = Math.max(-32768, Math.min(32767, pred));
    idx = Math.max(0, Math.min(88, idx + IDX[code & 7]));
    out[i >> 1] |= (i & 1) ? code << 4 : code;
  }
  return out;
}

// ---------- shaping one note ----------
function shape(x, kind, secs, midi) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  // start just before the attack
  let s0 = 0;
  while (s0 < x.length && Math.abs(x[s0]) < peak * 0.02) s0++;
  s0 = Math.max(0, s0 - Math.floor(RATE * 0.004));
  const len = Math.min(x.length - s0, Math.floor(RATE * secs));
  const y = Float32Array.from(x.subarray(s0, s0 + len));
  let ls = 0, le = 0;
  if (kind === 'sus') {
    // loop the last ~0.45 s, its length a whole number of pitch periods; crossfade the seam
    const period = midi ? RATE / (440 * Math.pow(2, (midi - 69) / 12)) : 100;
    const want = Math.floor(RATE * 0.45), periods = Math.max(1, Math.round(want / period));
    le = len - Math.floor(RATE * 0.02);
    ls = Math.max(Math.floor(RATE * 0.35), Math.round(le - periods * period));
    const X = Math.min(Math.floor(RATE * 0.12), ls, le - ls - 1);
    for (let i = 0; i < X; i++) {
      const w = i / X, a = le - X + i, b = ls - X + i;
      y[a] = y[a] * Math.cos(w * Math.PI / 2) + y[b] * Math.sin(w * Math.PI / 2);
    }
  } else {
    const F = Math.floor(len * 0.35);
    for (let i = 0; i < F; i++) y[len - F + i] *= Math.pow(1 - i / F, 2);
  }
  // a 2 ms fade-in removes any click at the cut
  const fi = Math.floor(RATE * 0.002);
  for (let i = 0; i < fi && i < y.length; i++) y[i] *= i / fi;
  let p2 = 0;
  for (const v of y) p2 = Math.max(p2, Math.abs(v));
  const g = p2 ? 0.9 / p2 : 1;
  for (let i = 0; i < y.length; i++) y[i] *= g;
  return { y, ls, le };
}

// ---------- main ----------
const inst = {}, chunks = [];
let offset = 0, seconds = 0;
const report = [];
for (const [name, dir, re, kind, secs, tuned] of SETS) {
  const folder = path.join(SRC, dir);
  if (!fs.existsSync(folder)) throw new Error('missing ' + folder + ' (run tools/fetch_samples.sh)');
  const files = fs.readdirSync(folder).filter(f => re.test(f)).sort();
  const notes = [], raw = [];
  for (const f of files) {
    const w = readWav(path.join(folder, f));
    const x = resample(w.x, w.rate, RATE);
    let midi = null, note = '';
    if (tuned) { const det = pitch(x, RATE); midi = det; note = `${f} label ${labelMidi(f)} detected ${det === null ? '-' : det.toFixed(2)}`; }
    raw.push({ f, x, midi, note });
  }
  // The library names most notes an octave or so off. Each instrument's usual offset is the most
  // common gap between label and measured pitch; a measurement within a semitone of label+offset
  // fine-tunes the note, anything else (an octave slip in the detector) falls back to the label.
  if (tuned) {
    const gaps = {};
    for (const r of raw) { const lab = labelMidi(r.f); if (lab !== null && r.midi !== null) { const g = Math.round(r.midi - lab); gaps[g] = (gaps[g] || 0) + 1; } }
    const off = +(Object.entries(gaps).sort((p, q) => q[1] - p[1])[0] || [0])[0];
    for (const r of raw) {
      const lab = labelMidi(r.f);
      if (lab === null) { let m = r.midi || 38; while (m < 38) m += 12; r.midi = m; }
      else { const exp = lab + off; r.midi = r.midi !== null && Math.abs(r.midi - exp) < 1.3 ? r.midi : exp; }
      r.note += ' -> ' + r.midi.toFixed(2) + (lab !== null ? ' (offset ' + off + ')' : '');
    }
  }
  for (const { f, x, midi, note } of raw) {
    const { y, ls, le } = shape(x, kind, secs, midi);
    const bytes = adpcm(y);
    notes.push([midi === null ? 0 : Math.round(midi * 100) / 100, offset, y.length, ls, le]);
    chunks.push(bytes); offset += bytes.length; seconds += y.length / RATE;
    report.push(`${name.padEnd(9)} ${note || f}`);
  }
  notes.sort((a, b) => a[0] - b[0]);
  inst[name] = { kind, notes };
}
const data = Buffer.concat(chunks).toString('base64');
const out = `// Recorded instruments for Ultra, generated by tools/samples.mjs. Do not edit.
// From VS Chamber Orchestra 2: Community Edition by Versilian Studios (recorded by Sam Gossner
// and Simon Dalzell), released under CC0 1.0: github.com/sgossner/VSCO-2-CE
// Each note: [midi pitch, byte offset, length, loop start, loop end] (samples at ${RATE} Hz, 4-bit IMA ADPCM).
(function (HH) {
'use strict';
HH.SAMPLES = { rate: ${RATE}, credit: 'Orchestral samples: VS Chamber Orchestra 2 Community Edition by Versilian Studios (CC0)', inst: ${JSON.stringify(inst)},
  data: '${data}' };
})(globalThis.HH = globalThis.HH || {});
`;
fs.writeFileSync(path.join(root, 'src', '41_samples.js'), out);
fs.writeFileSync(path.join(root, 'tests', 'out', 'samples_report.txt'), report.join('\n'));
console.log(`packed ${chunks.length} notes, ${seconds.toFixed(1)} s of audio, ${(data.length / 1e6).toFixed(2)} MB as text`);

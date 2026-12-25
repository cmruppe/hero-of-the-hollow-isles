// Critters (original art): friendly animals in towns and the wilds. Classic pixel sprites (three
// colours plus an outline, facing right; left is mirrored) and Blocky's hand art. Modern and Ultra
// paint the same sprites by hand (39_hd_critters.js). The behaviour is in 86_critters.js.
// Frames: 0 standing, 1 stepping (a hop, a peck), 2 happy (eyes shut, being petted).
(function (HH) {
'use strict';
const G = HH.gfx;
const C = HH.critterArt = {};

// palettes [transparent, outline, coat, light]
C.PAL = {
  tabby: ['', 's5', 'o1', 'y1'], greycat: ['', 'g4', 'g2', 'g1'], blackcat: ['', 'k', 'g4', 'g3'],
  hound: ['', 's5', 's3', 's1'], whitedog: ['', 'g3', 'g1', 'w'],
  bunny: ['', 's5', 's2', 'w'], squirrel: ['', 's5', 'o2', 's1'], bluebird: ['', 'b4', 'b2', 'o1'], robin: ['', 's5', 's4', 'o1'],
  deer: ['', 's5', 's3', 's1'], horse: ['', 's5', 's4', 's2'], greyhorse: ['', 'g4', 'g1', 'w'],
  whiteduck: ['', 'g3', 'w', 'o1'], brownduck: ['', 's5', 's3', 'y2'], frog: ['', 'l4', 'l2', 'm1'], turtle: ['', 'l4', 's3', 'm2'],
  gecko: ['', 's5', 'o1', 'y1'], fennec: ['', 's5', 's2', 'w'], goat: ['', 'g3', 'g1', 's2'], marmot: ['', 's5', 's3', 's1'],
  elk: ['', 's5', 's4', 's1'], snowhare: ['', 'g3', 'w', 'n2'], owl: ['', 's5', 's3', 'y1'], gull: ['', 'g3', 'w', 'y2'], newt: ['', 'r4', 'o1', 'y1'],
};
Object.assign(G.PAL, Object.fromEntries(Object.entries(C.PAL).map(([k, v]) => ['an_' + k, v])));
// what each kind is: sprite size and the palettes it comes in
C.KINDS = {
  cat: { w: 16, h: 16, pals: ['tabby', 'greycat', 'blackcat'] },
  dog: { w: 16, h: 16, pals: ['hound', 'whitedog'] },
  rabbit: { w: 16, h: 16, pals: ['bunny'] },
  squirrel: { w: 16, h: 16, pals: ['squirrel'] },
  bird: { w: 16, h: 16, pals: ['bluebird', 'robin'] },
  deer: { w: 24, h: 24, pals: ['deer'] },
  horse: { w: 32, h: 24, pals: ['horse', 'greyhorse'] },
  duck: { w: 16, h: 16, pals: ['whiteduck', 'brownduck'] },
  frog: { w: 16, h: 16, pals: ['frog'] },
  turtle: { w: 16, h: 16, pals: ['turtle'] },
  lizard: { w: 16, h: 16, pals: ['gecko'] },
  fennec: { w: 16, h: 16, pals: ['fennec'] },
  goat: { w: 24, h: 24, pals: ['goat'] },
  marmot: { w: 16, h: 16, pals: ['marmot'] },
  elk: { w: 32, h: 32, pals: ['elk'] },
  hare: { w: 16, h: 16, pals: ['snowhare'] },
  owl: { w: 16, h: 16, pals: ['owl'] },
  gull: { w: 16, h: 16, pals: ['gull'] },
  newt: { w: 16, h: 16, pals: ['newt'] },
};
// the sprite name for a kind in a palette: a few palettes have their own names, for Blocky's colours
C.ALIAS = { blackcat: 'an_bcat', brownduck: 'an_bduck' };
C.spr = (kind, pal, f) => (C.ALIAS[pal] || 'an_' + kind) + f;
const P = (n, f, w, h) => G.defPaint(n, f, w, h);
const happyEye = (p, x, y) => { p.px(x - 1, y, 1); p.px(x, y - 1, 1); p.px(x + 1, y, 1); };

// ---------- cat ----------
for (let f = 0; f < 3; f++) P('an_cat' + f, (p) => {
  const tail = f === 2 ? [[4, 9], [3, 6], [3, 4]] : f === 1 ? [[4, 10], [2, 8], [2, 6]] : [[4, 10], [2, 9], [1, 7]];
  for (let i = 1; i < tail.length; i++) p.line(tail[i - 1][0], tail[i - 1][1], tail[i][0], tail[i][1], 2);
  p.ell(7.5, 11, 4.2, 2.4, 2); p.ell(7.5, 12, 3, 1.1, 3);
  const legs = f === 1 ? [5, 7, 9, 11] : [4, 6, 9, 10];
  for (const x of legs) p.rect(x, 12, 1, 3, 2);
  p.disc(11.5, 7.6, 2.9, 2);
  p.px(10, 4, 2); p.px(10, 5, 2); p.px(11, 5, 2); p.px(13, 4, 2); p.px(13, 5, 2); p.px(12, 5, 2);
  p.px(12, 9, 3); p.px(13, 9, 3); p.px(13, 8, 3);
  p.outline(1);
  if (f === 2) happyEye(p, 12, 7); else p.px(12, 7, 1);
  p.px(14, 8, 1);
}, 16, 16);
// ---------- dog ----------
for (let f = 0; f < 3; f++) P('an_dog' + f, (p) => {
  if (f === 2) { p.line(3, 9, 2, 5, 2); p.line(2, 5, 3, 4, 2); } else p.line(3, 9, 1, 7 + f, 2);
  p.ell(7.5, 10.6, 4.4, 2.6, 2); p.ell(8, 11.8, 3, 1, 3);
  const legs = f === 1 ? [4, 6, 9, 11] : [4, 5, 10, 11];
  for (const x of legs) p.rect(x, 12, 1, 3, 2);
  p.disc(11.8, 7, 3, 2); p.rect(13, 7, 2, 2, 3); p.px(15, 7, 1);
  p.rect(10, 5, 2, 4, 1); // floppy ear
  p.outline(1);
  if (f === 2) { happyEye(p, 12, 6); p.px(14, 9, 3); } else p.px(12, 6, 1);
}, 16, 16);
// ---------- rabbit ----------
for (let f = 0; f < 3; f++) P('an_rabbit' + f, (p) => {
  const up = f === 1 ? 2 : 0;
  p.ell(7, 11.5 - up, 3.8, 2.8, 2); p.disc(3.4, 11 - up, 1.4, 3);
  p.disc(10.5, 8.3 - up, 2.6, 2);
  p.rect(9, 2 - up, 1, 5, 2); p.rect(11, 2 - up, 1, 5, 2); p.px(9, 3 - up, 3); p.px(11, 3 - up, 3);
  if (f === 1) { p.rect(4, 12, 3, 1, 2); p.rect(9, 11, 1, 2, 2); } else { p.rect(5, 14, 3, 1, 2); p.rect(9, 13, 2, 1, 2); }
  p.outline(1);
  if (f === 2) happyEye(p, 11, 8 - up); else p.px(11, 8 - up, 1);
  p.px(13, 9 - up, 1);
}, 16, 16);
// ---------- squirrel ----------
for (let f = 0; f < 3; f++) P('an_squirrel' + f, (p) => {
  const up = f === 1 ? 1 : 0;
  p.ell(4, 7 - up, 2.8, 4.2, 2); p.ell(4.5, 7 - up, 1.4, 2.8, 3); // the big tail
  p.ell(8.5, 11.5, 2.6, 2.6, 2); p.ell(9, 12, 1.4, 1.6, 3);
  p.disc(10.5, 7.6, 2.3, 2); p.px(9, 5, 2); p.px(9, 4, 2);
  p.rect(7, 14, 2, 1, 2); p.rect(10, 14, 2, 1, 2); p.px(11, 11, 2); // a paw up
  p.outline(1);
  if (f === 2) happyEye(p, 11, 7); else p.px(11, 7, 1);
  p.px(13, 8, 1);
}, 16, 16);
// ---------- songbird ----------
for (let f = 0; f < 3; f++) P('an_bird' + f, (p) => {
  const peck = f === 1 ? 2 : 0;
  p.ell(7, 11.5, 3, 2.2, 2); p.ell(7.6, 12.3, 1.8, 1.1, 3);
  p.line(4, 11, 2, 10, 2); // tail
  p.disc(9.6, 9 + peck, 1.9, 2);
  p.px(7, 14, 1); p.px(8, 14, 1);
  p.outline(1);
  p.px(11, 9 + peck, 3); p.px(12, 9 + peck, 3);
  if (f === 2) { p.px(9, 8, 1); p.px(10, 8, 1); } else p.px(10, 8 + peck, 1);
}, 16, 16);
// ---------- deer (24 x 24) ----------
for (let f = 0; f < 3; f++) P('an_deer' + f, (p) => {
  p.ell(10, 13, 6.4, 3.4, 2); p.ell(10, 14.6, 4.8, 1.4, 3);
  p.px(4, 11, 3); p.px(3, 11, 3); p.px(3, 12, 2); // tail
  for (const [x, y] of [[8, 11], [11, 11], [13, 12], [9, 13]]) p.px(x, y, 3); // spots
  const legs = f === 1 ? [6, 8, 13, 15] : [5, 7, 14, 15];
  for (const x of legs) p.rect(x, 16, 1, 6, 2);
  p.rect(14, 8, 3, 5, 2); // neck
  p.ell(17.5, 7, 3, 2.4, 2); p.rect(19, 7, 2, 2, 2); p.px(21, 7, 3);
  p.ell(15.5, 4.2, 1.4, 0.8, 2); p.px(17, 4, 2); // ear
  p.outline(1);
  if (f === 2) happyEye(p, 18, 6); else p.px(18, 6, 1);
  p.px(21, 8, 1);
}, 24, 24);
// ---------- horse (32 x 24) ----------
for (let f = 0; f < 3; f++) P('an_horse' + f, (p) => {
  p.ell(14, 12, 9, 4.2, 2); p.ell(14, 13.8, 7, 1.8, 3);
  p.line(5, 10, 3, 15, 1); p.line(5, 11, 4, 16, 1); // tail
  const legs = f === 1 ? [8, 10, 18, 21] : [7, 9, 19, 21];
  for (const x of legs) { p.rect(x, 15, 2, 7, 2); p.rect(x, 21, 2, 1, 1); }
  p.ell(23, 7.5, 2.8, 4.5, 2); // neck
  p.ell(26.5, 5, 3.4, 2.4, 2); p.rect(28, 5, 2, 3, 3);
  p.px(24, 1, 2); p.px(24, 2, 2); p.px(25, 2, 2); // ear
  p.outline(1);
  p.line(21, 4, 21, 10, 1); p.line(22, 3, 22, 8, 1); // mane
  if (f === 2) happyEye(p, 26, 4); else p.px(26, 4, 1);
  p.px(29, 6, 1);
}, 32, 24);

// ---------- duck ----------
for (let f = 0; f < 3; f++) P('an_duck' + f, (p) => {
  const dip = f === 1 ? 1 : 0;
  p.ell(7, 11.5, 4.4, 2.6, 2); p.line(2.6, 10, 2, 9, 2); p.ell(6.4, 10.8, 2.4, 1.2, 2);
  p.disc(11, 7.4 + dip, 2.4, 2); p.rect(10, 9 + dip, 2, 2, 2);
  p.rect(13, 7 + dip, 2, 2, 3);
  p.outline(1);
  p.line(4.5, 10.5, 8, 10.5, 1); // wing
  if (f === 2) happyEye(p, 11, 7); else p.px(11, 6 + dip, 1);
}, 16, 16);
// ---------- frog ----------
for (let f = 0; f < 3; f++) P('an_frog' + f, (p) => {
  const up = f === 1 ? 2 : 0;
  p.ell(8, 11.5 - up, 4.6, 3, 2); p.ell(8, 12.4 - up, 3.2, 1.4, 3);
  p.disc(5.6, 7.8 - up, 1.9, 2); p.disc(10.4, 7.8 - up, 1.9, 2);
  if (f === 1) { p.line(4, 12, 2, 15, 2); p.line(12, 12, 14, 15, 2); } else { p.rect(2, 13, 3, 2, 2); p.rect(11, 13, 3, 2, 2); }
  p.outline(1);
  if (f === 2) { happyEye(p, 5.6, 8); happyEye(p, 10.4, 8); } else { p.px(5, 7 - up, 1); p.px(10, 7 - up, 1); }
  p.line(6, 11 - up, 10, 11 - up, 1);
}, 16, 16);
// ---------- turtle ----------
for (let f = 0; f < 3; f++) P('an_turtle' + f, (p) => {
  const head = f === 1 ? 1 : 0;
  p.disc(12.5 + head, 10, 2, 3); p.rect(3, 13, 2, 2, 3); p.rect(10, 13, 2, 2, 3); p.px(2, 12, 3);
  p.ell(7.5, 11, 5, 3.4, 2);
  p.outline(1);
  p.line(5, 9, 10, 9, 1); p.px(7, 10, 1); p.px(7, 11, 1); // shell plates
  if (f === 2) happyEye(p, 13, 9); else p.px(13 + head, 9, 1);
}, 16, 16);
// ---------- lizard ----------
for (let f = 0; f < 3; f++) P('an_lizard' + f, (p) => {
  const w = f === 1 ? 1 : 0;
  p.line(1, 12 + w, 5, 11, 2); p.ell(7.5, 11, 3.4, 1.6, 2); p.disc(11.6, 10.4, 1.8, 2);
  p.px(5, 13 - w, 2); p.px(6, 13 - w, 2); p.px(9, 13 + w, 2); p.px(10, 13 + w, 2);
  p.px(6, 10, 3); p.px(8, 10, 3);
  p.outline(1);
  if (f === 2) happyEye(p, 12, 10); else p.px(12, 9, 1);
}, 16, 16);
// ---------- fennec fox ----------
for (let f = 0; f < 3; f++) P('an_fennec' + f, (p) => {
  const tail = f === 2 ? [[4, 10], [2, 6]] : [[4, 11], [1.5, 9 + f]];
  p.line(tail[0][0], tail[0][1], tail[1][0], tail[1][1], 2); p.disc(tail[1][0], tail[1][1], 1.2, 2);
  p.ell(7.5, 11.4, 3.8, 2.2, 2); p.ell(7.8, 12.2, 2.6, 1, 3);
  const legs = f === 1 ? [5, 7, 9, 11] : [4, 6, 9, 10];
  for (const x of legs) p.rect(x, 12, 1, 3, 2);
  p.disc(11.4, 8.4, 2.4, 2); p.rect(13, 9, 2, 1, 3);
  for (let i = 0; i < 4; i++) { p.rect(9 - i * 0, 6 - i, 2, 1, 2); p.rect(12, 6 - i, 2, 1, 2); } // the big ears
  p.px(9, 4, 3); p.px(12, 4, 3);
  p.outline(1);
  if (f === 2) happyEye(p, 12, 8); else p.px(12, 8, 1);
  p.px(15, 9, 1);
}, 16, 16);
// ---------- goat (24 x 24) ----------
for (let f = 0; f < 3; f++) P('an_goat' + f, (p) => {
  p.ell(10, 13, 6, 3.4, 2); p.px(4, 11, 2); p.px(3, 10, 2);
  const legs = f === 1 ? [6, 8, 12, 14] : [5, 7, 13, 14];
  for (const x of legs) p.rect(x, 15, 1, 5, 2);
  p.rect(14, 8, 3, 5, 2); p.ell(17.5, 7.6, 2.8, 2.2, 2); p.rect(19, 8, 2, 2, 2);
  p.line(16, 5, 14, 3, 3); p.line(17, 5, 16, 2, 3); // horns
  p.line(19, 10, 19, 12, 2); // beard
  p.outline(1);
  if (f === 2) happyEye(p, 18, 7); else p.px(18, 7, 1);
}, 24, 24);
// ---------- marmot ----------
for (let f = 0; f < 3; f++) P('an_marmot' + f, (p) => {
  const up = f === 1 ? 1 : 0;
  p.ell(8, 11.4 - up, 3.6, 3.4, 2); p.ell(8.4, 12 - up, 2.2, 2, 3);
  p.disc(9, 6.6 - up, 2.6, 2); p.px(7, 4 - up, 2); p.px(11, 4 - up, 2);
  p.rect(5, 14, 2, 1, 2); p.rect(10, 14, 2, 1, 2); p.px(10, 10 - up, 2); p.px(6, 10 - up, 2);
  p.outline(1);
  if (f === 2) { happyEye(p, 8, 6); happyEye(p, 11, 6); } else { p.px(8, 6 - up, 1); p.px(10, 6 - up, 1); }
  p.px(9, 8 - up, 1);
}, 16, 16);
// ---------- elk (32 x 32) ----------
for (let f = 0; f < 3; f++) P('an_elk' + f, (p) => {
  p.ell(14, 19, 9, 4.6, 2); p.ell(14, 21, 7, 1.8, 3); p.px(5, 17, 3);
  const legs = f === 1 ? [8, 10, 18, 20] : [7, 9, 19, 21];
  for (const x of legs) p.rect(x, 22, 2, 8, 2);
  p.ell(22, 14, 3, 5, 2); p.ell(22.4, 16, 2, 3, 3); // neck and its ruff
  p.ell(25.5, 10.5, 3.4, 2.4, 2); p.rect(27, 10, 3, 3, 2);
  for (const [x0, y0, x1, y1] of [[23, 8, 20, 2], [21, 5, 18, 4], [21, 4, 23, 1], [25, 8, 28, 2], [27, 5, 30, 4], [27, 4, 26, 1]]) p.line(x0, y0, x1, y1, 3); // antlers
  p.outline(1);
  if (f === 2) happyEye(p, 25, 9); else p.px(25, 9, 1);
  p.px(29, 11, 1);
}, 32, 32);
// ---------- owl ----------
for (let f = 0; f < 3; f++) P('an_owl' + f, (p) => {
  const tilt = f === 1 ? 1 : 0;
  p.ell(8, 10.4, 4, 4.4, 2); p.ell(8, 11.6, 2.6, 2.8, 3);
  p.px(5, 5 + tilt, 2); p.px(11, 5 - tilt, 2); p.px(4, 4 + tilt, 2); p.px(12, 4 - tilt, 2); // ear tufts
  p.rect(6, 15, 1, 1, 3); p.rect(9, 15, 1, 1, 3);
  p.outline(1);
  p.disc(6.2, 8.2, 1.4, 3); p.disc(9.8, 8.2, 1.4, 3);
  if (f === 2) { happyEye(p, 6, 8.5); happyEye(p, 10, 8.5); } else { p.px(6, 8, 1); p.px(10, 8, 1); }
  p.px(8, 10, 1);
}, 16, 16);
// ---------- gull ----------
for (let f = 0; f < 3; f++) P('an_gull' + f, (p) => {
  const peck = f === 1 ? 1 : 0;
  p.ell(7, 11, 4, 2.4, 2); p.line(3, 10, 1, 9, 2);
  p.disc(11, 8 + peck, 2.2, 2); p.rect(13, 8 + peck, 3, 1, 3);
  p.rect(6, 14, 1, 2, 3); p.rect(8, 14, 1, 2, 3);
  p.outline(1);
  p.line(3, 10, 8, 10, 1); // the grey wing edge
  if (f === 2) happyEye(p, 11, 8); else p.px(11, 7 + peck, 1);
}, 16, 16);
// ---------- salamander (newt) ----------
for (let f = 0; f < 3; f++) P('an_newt' + f, (p) => {
  const w = f === 1 ? 1 : 0;
  p.line(1, 11 - w, 4, 12, 2); p.line(1, 11 - w, 0, 10, 2);
  p.ell(7.6, 12, 3.6, 1.8, 2); p.disc(12, 11.2, 2.2, 2);
  p.px(5, 14 - w, 2); p.px(6, 14, 2); p.px(9, 14 + w, 2); p.px(10, 14, 2);
  p.px(6, 11, 3); p.px(8, 11, 3); p.px(10, 12, 3);
  p.outline(1);
  if (f === 2) happyEye(p, 12, 10); else p.px(12, 10, 1);
  p.px(14, 12, 1);
}, 16, 16);
// the little heart that floats up from a petted animal (8 x 8)
P('an_heart', (p) => { p.rect(1, 1, 2, 3, 2); p.rect(5, 1, 2, 3, 2); p.rect(2, 2, 4, 3, 2); p.rect(3, 5, 2, 1, 2); p.outline(1); p.px(1, 1, 3); }, 8, 8);
// the snow hare is a rabbit in white
for (let f = 0; f < 3; f++) { G.SPR['an_hare' + f] = G.SPR['an_rabbit' + f]; G.SPR['an_bduck' + f] = G.SPR['an_duck' + f]; }

// ---------- Blocky (8 x 8 at 2 x 2; the big ones 12 x 12 and 16 x 12) ----------
const B = HH.blocky;
if (B) {
  const A = B.ART, vary = (base, rows) => base.map((r, i) => rows[i] !== undefined ? rows[i] : r);
  A.an_cat0 = ['........', '.....1.1', '.....111', '1....121', '1...1111', '.11111..', '.12221..', '.1.1.1..'];
  A.an_cat1 = vary(A.an_cat0, { 3: '.1...121', 7: '..1.1.1.' });
  A.an_cat2 = vary(A.an_cat0, { 2: '.....121', 3: '.1...111' });
  A.an_dog0 = ['........', '.....111', '....1121', '1...1112', '.1111111', '.112221.', '.1....1.', '.1....1.'];
  A.an_dog1 = vary(A.an_dog0, { 6: '..1..1..', 7: '..1..1..' });
  A.an_dog2 = vary(A.an_dog0, { 1: '1....111', 3: '.1..1112' });
  A.an_rabbit0 = ['....1.1.', '....1.1.', '....1.1.', '....111.', '...11211', '.11111..', '211111..', '.11.11..'];
  A.an_rabbit1 = ['....1.1.', '....1.1.', '....111.', '...11211', '.11111..', '211111..', '.1...1..', '........'];
  A.an_rabbit2 = vary(A.an_rabbit0, { 4: '...11111' });
  A.an_squirrel0 = ['.11.....', '1221....', '1221.11.', '1221.121', '.12.1111', '.1.1121.', '...1121.', '...11.11'];
  A.an_squirrel1 = vary(A.an_squirrel0, { 7: '...1..11' });
  A.an_squirrel2 = vary(A.an_squirrel0, { 3: '1221.111' });
  A.an_bird0 = ['........', '........', '........', '....11..', '....1122', '11111...', '.1221...', '..1.1...'];
  A.an_bird1 = ['........', '........', '........', '........', '....11..', '11111122', '.1221...', '..1.1...'];
  A.an_bird2 = vary(A.an_bird0, { 3: '....1...' });
  A.an_deer0 = ['............', '........1...', '.......1111.', '.......11211', '........11..', '........11..', '..1111111...', '.111111111..', '.12121211...', '..1....1....', '..1....1....', '..1....1....'];
  A.an_deer1 = vary(A.an_deer0, { 9: '...1..1.....', 10: '...1..1.....', 11: '..1....1....' });
  A.an_deer2 = vary(A.an_deer0, { 3: '.......11111' });
  A.an_horse0 = ['................', '...........11...', '..........1111..', '..........111121', '.........111....', '..111111111.....', '.11111111111....', '1.1111111111....', '1.1222222221....', '..11.....11.....', '..11.....11.....', '..11.....11.....'];
  A.an_horse1 = vary(A.an_horse0, { 9: '...11...11......', 10: '...11...11......', 11: '..11.....11.....' });
  A.an_horse2 = vary(A.an_horse0, { 3: '..........111111' });
  for (let f = 0; f < 3; f++) { A['an_bcat' + f] = A['an_cat' + f]; B.FIXED['an_bcat' + f] = ['black', 'dgray']; }
  A.an_duck0 = ['........', '........', '.....11.', '....1122', '1....11.', '11111111', '.111111.', '..1111..'];
  A.an_duck1 = vary(A.an_duck0, { 2: '........', 3: '....11..', 4: '1...1122' });
  A.an_duck2 = vary(A.an_duck0, { 2: '.....1..' });
  A.an_frog0 = ['........', '........', '..1..1..', '.111111.', '11222211', '11111111', '.1....1.', '11....11'];
  A.an_frog1 = ['........', '..1..1..', '.111111.', '11222211', '11111111', '.1....1.', '1......1', '........'];
  A.an_frog2 = vary(A.an_frog0, { 2: '.1....1.' });
  A.an_turtle0 = ['........', '........', '........', '..1111..', '.111111.', '11111122', '1222222.', '.2...2..'];
  A.an_turtle1 = vary(A.an_turtle0, { 5: '111111.2', 4: '.1111122' });
  A.an_turtle2 = A.an_turtle0;
  A.an_lizard0 = ['........', '........', '........', '........', '......1.', '1..11111', '.1111111', '..1..1..'];
  A.an_lizard1 = vary(A.an_lizard0, { 5: '...11111', 6: '11111111', 7: '...1.1..' });
  A.an_lizard2 = A.an_lizard0;
  A.an_fennec0 = ['.....1.1', '.....1.1', '.....111', '1....121', '1..11111', '.11111..', '.12221..', '.1.1.1..'];
  A.an_fennec1 = vary(A.an_fennec0, { 3: '.1...121', 7: '..1.1.1.' });
  A.an_fennec2 = vary(A.an_fennec0, { 3: '1....111' });
  A.an_goat0 = ['............', '.......2.2..', '........2...', '.......1111.', '.......11111', '........11..', '..11111111..', '.1111111....', '.1222221....', '..1..1......', '..1..1......', '..1..1......'];
  A.an_goat1 = vary(A.an_goat0, { 9: '...1..1.....', 10: '...1..1.....', 11: '..1....1....' });
  A.an_goat2 = A.an_goat0;
  A.an_marmot0 = ['........', '..1..1..', '..1111..', '..1111..', '.111111.', '.122221.', '.122221.', '.11..11.'];
  A.an_marmot1 = vary(A.an_marmot0, { 4: '1111111.', 7: '.1....1.' });
  A.an_marmot2 = A.an_marmot0;
  A.an_elk0 = ['.........2...2..', '.........22.22..', '..........1111..', '..........111111', '.........111....', '..111111111.....', '.11111111111....', '.11111111111....', '.12222222221....', '..11.....11.....', '..11.....11.....', '..11.....11.....'];
  A.an_elk1 = vary(A.an_elk0, { 9: '...11...11......', 10: '...11...11......', 11: '..11.....11.....' });
  A.an_elk2 = A.an_elk0;
  A.an_hare0 = A.an_rabbit0; A.an_hare1 = A.an_rabbit1; A.an_hare2 = A.an_rabbit2;
  A.an_owl0 = ['..1..1..', '..1111..', '.211112.', '.111111.', '.122221.', '.122221.', '..1111..', '..2..2..'];
  A.an_owl1 = vary(A.an_owl0, { 0: '.1...1..', 1: '.11111..' });
  A.an_owl2 = A.an_owl0;
  A.an_gull0 = ['........', '........', '.....11.', '....1122', '1...111.', '1111111.', '.11111..', '..2.2...'];
  A.an_gull1 = vary(A.an_gull0, { 2: '........', 3: '.....11.', 4: '1...1122' });
  A.an_gull2 = A.an_gull0;
  A.an_newt0 = ['........', '........', '........', '........', '......11', '1.11111.', '.12121..', '..1..1..'];
  A.an_newt1 = vary(A.an_newt0, { 5: '..11111.', 6: '112121..' });
  A.an_newt2 = A.an_newt0;
  A.an_heart = ['1.1.', '1111', '.11.', '....'];
  B.FIXED.an_heart = ['red', 'orange'];
  // fixed colours where the picked one would be wrong (white animals show light grey on Blocky's white paths)
  const FIX = { an_duck: ['lgray', 'orange'], an_gull: ['lgray', 'yellow'], an_hare: ['lgray', 'white'], an_owl: ['brown', 'yellow'], an_elk: ['dbrown', 'tan'], an_turtle: ['brown', 'lgreen'], an_goat: ['lgray', 'tan'] };
  for (let f = 0; f < 3; f++) { for (const [k, v] of Object.entries(FIX)) B.FIXED[k + f] = v; A['an_bduck' + f] = A['an_duck' + f]; }
}
for (let f = 0; f < 3; f++) G.SPR['an_bcat' + f] = G.SPR['an_cat' + f];
})(globalThis.HH = globalThis.HH || {});

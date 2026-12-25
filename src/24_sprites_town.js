// Town art for Classic (original): buildings in three styles, town props, interior furniture and
// floors, and the five new townsfolk. Classic sprites have three colours each, so a building is a
// stack of layers (walls, roof, trim) drawn in their own palettes; HH.townArt.drawClassic puts
// them together. Styles: timber (Saltmere: plaster and timber under coloured gable roofs), stone
// (Cragwell: fieldstone under steep slate) and adobe (Palmrest: sun-baked walls, flat roofs, awnings).
(function (HH) {
'use strict';
const G = HH.gfx;
const P = (n, f, w, h) => G.defPaint(n, f, w, h);
const T = HH.townArt = {};

// palettes: [transparent, c1, c2, c3]
T.PAL = {
  // walls
  plaster: ['', 's5', 's1', 's3'], fieldstone: ['', 'g4', 'g2', 'g1'], adobe: ['', 's4', 's2', 's1'],
  // roofs
  r_blue: ['', 'k', 'b3', 'b2'], r_red: ['', 'k', 'r3', 'r2'], r_green: ['', 'k', 'l3', 'l2'], r_slate: ['', 'k', 'g3', 'n3'],
  r_moss: ['', 'k', 'g3', 'l3'], r_clay: ['', 's5', 'o2', 'o1'],
  // doors, windows, signs, chimneys
  trim: ['', 's5', 's3', 'y1'], trimStone: ['', 'g4', 's3', 'y1'], awn_red: ['', 'r4', 'r2', 'w'], awn_teal: ['', 't4', 't2', 'w'], awn_gold: ['', 's5', 'y2', 'w'],
  forge: ['', 'k', 'o2', 'y1'], water: ['', 'b4', 'b2', 'b1'], board: ['', 's5', 's3', 'w'], palm: ['', 'l4', 'l2', 's3'],
  // townsfolk
  f_innkeeper: ['', 's5', 'r2', 'sk'], f_smith: ['', 'k', 's4', 'sk2'], f_fisher: ['', 's5', 'y2', 'sk'], f_elder: ['', 'g4', 'v2', 'sk'], f_child: ['', 's5', 'b2', 'sk'],
};
// the buildings: footprint in tiles (w x 3), style, roof and awning palettes, sign
T.STYLES = { timber: { wall: 'plaster', trim: 'trim' }, stone: { wall: 'fieldstone', trim: 'trimStone' }, adobe: { wall: 'adobe', trim: 'trim' } };
T.KINDS = { house: { w: 3 }, inn: { w: 4 }, shop: { w: 3 }, smithy: { w: 3 } };

// ---------- buildings ----------
// One painter per layer and size. Rows 0-29 roof, 26-47 walls; the door is in the middle of the bottom row.
function walls(p, w, style) {
  const x0 = 2, x1 = w - 2, y0 = style === 'adobe' ? 18 : 27, y1 = 47;
  p.rect(x0, y0, x1 - x0, y1 - y0 + 1, 2);
  if (style === 'timber') {
    for (let x = x0 + 2; x < x1 - 2; x += 10) p.rect(x, y0, 2, y1 - y0, 3);   // timber posts
    p.rect(x0, y0 + 9, x1 - x0, 1, 3);                                       // the rail
  } else if (style === 'stone') {
    for (let y = y0 + 1, row = 0; y < y1; y += 4, row++) {
      p.rect(x0, y + 3, x1 - x0, 1, 1);                                     // mortar courses
      for (let x = x0 + (row % 2 ? 2 : 6); x < x1; x += 8) { p.rect(x, y, 1, 3, 1); p.px(x + 2, y, 3); p.px(x + 3, y, 3); }
    }
  } else {
    for (let i = 0; i < 9; i++) p.px(x0 + 3 + ((i * 13) % (x1 - x0 - 6)), y0 + 4 + ((i * 7) % (y1 - y0 - 8)), 3); // straw flecks
    p.rect(x0, y0, x1 - x0, 2, 3);                                          // the sunlit top
  }
  p.rect(x0, y1, x1 - x0, 1, 1);
  p.outline(1);
}
function roof(p, w, style) {
  const cx = w / 2;
  if (style === 'adobe') {
    // a flat roof seen from above, behind a parapet, with a few beam ends
    p.rect(2, 8, w - 4, 11, 2); p.rect(2, 8, w - 4, 2, 3); p.rect(2, 17, w - 4, 2, 1);
    for (let x = 6; x < w - 6; x += 9) p.rect(x, 19, 2, 2, 1);
    p.outline(1); return;
  }
  const top = style === 'stone' ? 0 : 2, eave = 29, over = style === 'stone' ? 0 : 1;
  for (let y = top; y <= eave; y++) {
    const half = Math.round((y - top + 1) / (eave - top + 1) * (cx + over));
    p.rect(Math.round(cx - half), y, half * 2, 1, 2);
  }
  // shingle or slate courses, and the shaded right slope
  for (let y = top + 6; y < eave; y += style === 'stone' ? 3 : 4) { const half = Math.round((y - top) / (eave - top) * (cx + over)) - 1; p.rect(Math.round(cx - half), y, half * 2, 1, 1); }
  for (let y = top + 2; y < eave; y++) { const half = Math.round((y - top + 1) / (eave - top + 1) * (cx + over)); for (let x = Math.round(cx - half) + 1; x < cx - 1; x += 7) if ((y + x) % 3 === 0) p.px(x, y, 3); }
  p.outline(1);
}
function trim(p, w, style, kind) {
  const cx = w / 2, wy = style === 'adobe' ? 29 : 31;
  // the door
  const dw = kind === 'inn' ? 12 : 10, dx = Math.round(cx - dw / 2), dy = 36;
  p.rect(dx - 1, dy - 1, dw + 2, 48 - dy, 1); p.rect(dx, dy, dw, 47 - dy, 2);
  if (style !== 'adobe') { p.rect(dx + 1, dy - 2, dw - 2, 1, 1); }
  p.rect(dx + Math.floor(dw / 2), dy + 1, 1, 46 - dy, 1); p.px(dx + dw - 3, dy + 6, 3);
  // windows either side, lit
  const wins = kind === 'inn' ? [6, 16, w - 25, w - 15] : [5, w - 14];
  if (kind === 'smithy') wins.length = 1;
  for (const x of wins) { p.rect(x, wy, 9, 8, 1); p.rect(x + 1, wy + 1, 7, 6, 3); p.rect(x + 4, wy + 1, 1, 6, 1); p.rect(x + 1, wy + 3, 7, 1, 1); if (style === 'adobe') p.rect(x - 1, wy - 1, 11, 1, 2); else p.rect(x - 1, wy + 8, 11, 1, 2); }
  // the chimney (not on flat roofs)
  if (style !== 'adobe') { const chx = Math.round(w * 0.7); p.rect(chx, 4, 5, 9, 2); p.rect(chx - 1, 3, 7, 2, 1); p.rect(chx, 12, 5, 1, 1); p.rect(chx + 1, 6, 1, 5, 3); }
  // the smithy: an open forge on the right
  if (kind === 'smithy') { p.rect(w - 18, 32, 14, 15, 1); p.rect(w - 17, 33, 12, 13, 2); }
}
// the sign over or beside the door
function sign(p, kind) {
  p.rect(0, 0, 12, 10, 1); p.rect(1, 1, 10, 8, 2);
  if (kind === 'inn') { p.rect(3, 3, 4, 4, 3); p.rect(7, 4, 2, 2, 3); p.px(4, 4, 1); }                        // a mug
  else if (kind === 'shop') { for (let i = 0; i < 4; i++) p.rect(6 - i, 3 + i, 1 + i * 2, 1, 3); p.rect(4, 7, 5, 1, 1); } // a shell
  else if (kind === 'smithy') { p.rect(2, 3, 8, 2, 3); p.rect(5, 5, 2, 2, 3); p.rect(3, 7, 6, 1, 3); }         // an anvil
}
for (const st of Object.keys(T.STYLES)) for (const w of [48, 64]) {
  P('tw_' + st + '_' + w, (p) => walls(p, w, st), w, 48);
  P('tr_' + st + '_' + w, (p) => roof(p, w, st), w, 48);
  for (const k of Object.keys(T.KINDS)) if (T.KINDS[k].w * 16 === w) P('tt_' + st + '_' + k, (p) => trim(p, w, st, k), w, 48);
}
for (const k of ['inn', 'shop', 'smithy']) P('tsign_' + k, (p) => sign(p, k), 12, 10);
// the forge glow and an awning (adobe)
P('t_forgefire', (p) => { p.rect(0, 0, 12, 13, 1); p.ell(6, 9, 5, 4, 2); p.ell(6, 10, 3, 2.4, 3); }, 12, 13);
for (const w of [48, 64]) P('t_awning_' + w, (p) => {
  p.rect(3, 0, w - 6, 7, 2); for (let x = 3; x < w - 3; x += 8) p.rect(x, 0, 4, 7, 3);
  for (let x = 3; x < w - 3; x += 4) p.px(x + 1, 7, x % 8 === 3 ? 3 : 2);
  p.outline(1);
}, w, 9);

// ---------- props ----------
P('t_well', (p) => {
  p.rect(1, 13, 14, 9, 1); p.rect(2, 14, 12, 7, 2); p.rect(4, 14, 8, 3, 3);                   // stone ring, water
  p.rect(2, 2, 2, 12, 1); p.rect(12, 2, 2, 12, 1); p.rect(5, 6, 6, 1, 1); p.rect(7, 7, 2, 5, 1); // posts, winch, rope
  for (let i = 0; i < 4; i++) p.rect(i + 1, 3 - i, 14 - i * 2, 1, 2);                         // the little roof
  p.outline(1);
}, 16, 22);
P('t_board', (p) => { p.rect(2, 9, 2, 7, 1); p.rect(12, 9, 2, 7, 1); p.rect(0, 0, 16, 11, 1); p.rect(1, 1, 14, 9, 2); p.rect(2, 2, 4, 6, 3); p.rect(7, 2, 5, 7, 3); p.rect(8, 3, 3, 1, 1); p.rect(9, 5, 1, 2, 1); p.rect(13, 3, 1, 4, 3); }, 16, 16);
P('t_post', (p) => { p.rect(7, 5, 2, 11, 1); p.rect(0, 0, 18, 7, 1); p.rect(1, 1, 16, 5, 2); p.rect(3, 3, 12, 1, 1); }, 18, 16);
P('t_fence', (p) => { p.rect(1, 2, 2, 10, 1); p.rect(9, 2, 2, 10, 1); p.rect(0, 4, 16, 2, 2); p.rect(0, 8, 16, 2, 2); p.rect(0, 4, 16, 1, 3); p.rect(0, 8, 16, 1, 3); }, 16, 12);
P('t_palm', (p) => {
  for (let y = 14; y < 40; y++) { const x = 15 + Math.round(Math.sin(y / 9) * 2); p.rect(x, y, 3, 1, 3); if (y % 3 === 0) p.px(x, y, 1); }
  const frond = (a, len) => { for (let i = 0; i < len; i++) { const x = 16 + Math.cos(a) * i, y = 13 + Math.sin(a) * i * 0.7 + (i * i) / (len * 1.6); p.rect(Math.round(x) - 1, Math.round(y), 3, 2, 2); } };
  for (const [a, l] of [[3.4, 15], [-0.25, 15], [4.2, 11], [-1.0, 11], [2.6, 12], [0.55, 12]]) frond(a, l);
  p.disc(16, 13, 3, 2); p.outline(1);
}, 32, 40);
P('t_barrel', (p) => { p.ell(8, 9, 6, 7, 2); p.rect(2, 5, 12, 1, 1); p.rect(2, 12, 12, 1, 1); p.ell(8, 3.5, 5, 2, 3); p.outline(1); }, 16, 16);
P('t_crate', (p) => { p.rect(1, 3, 14, 12, 2); p.rect(1, 3, 14, 1, 3); p.line(2, 4, 14, 14, 1); p.line(2, 14, 14, 4, 1); p.outline(1); }, 16, 16);

// ---------- interiors ----------
// floor and wall tiles (16x16), drawn in the wood palette
G.PAINT.plank = (g) => { const px = (x, y, c) => { g[y * 16 + x] = c; }; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g[y * 16 + x] = 2; for (let y = 3; y < 16; y += 4) for (let x = 0; x < 16; x++) px(x, y, 1); for (let r = 0; r < 4; r++) { const x = (r * 5 + 3) % 16; for (let y = r * 4; y < r * 4 + 3; y++) px(x, y, 1); px((x + 7) % 16, r * 4 + 1, 3); } };
G.PAINT.wallwood = (g) => { for (let i = 0; i < 256; i++) g[i] = 2; for (let x = 0; x < 16; x += 4) for (let y = 0; y < 16; y++) g[y * 16 + x] = 1; for (let x = 0; x < 16; x++) { g[13 * 16 + x] = 1; g[14 * 16 + x] = 3; } };
G.TILEART.plank = ['plank', 'wood']; G.TILEART.wallwood = ['wallwood', 'wood'];
P('t_bed', (p) => { p.rect(1, 1, 14, 22, 1); p.rect(2, 2, 12, 20, 2); p.rect(3, 3, 10, 5, 3); p.rect(2, 10, 12, 1, 1); }, 16, 24);
P('t_table', (p) => { p.rect(0, 2, 24, 10, 2); p.rect(0, 2, 24, 2, 3); p.rect(2, 12, 2, 4, 1); p.rect(20, 12, 2, 4, 1); p.ell(7, 6, 2.5, 1.6, 3); p.ell(16, 7, 2, 1.4, 3); p.outline(1); }, 24, 16);
P('t_counter', (p) => { p.rect(0, 2, 48, 12, 2); p.rect(0, 2, 48, 3, 3); for (let x = 6; x < 48; x += 8) p.rect(x, 6, 1, 8, 1); p.outline(1); }, 48, 16);
P('t_shelf', (p) => { p.rect(0, 0, 32, 20, 1); p.rect(1, 1, 30, 18, 2); for (const y of [6, 12]) p.rect(1, y, 30, 1, 1); for (let x = 3; x < 29; x += 5) { p.rect(x, 2, 3, 4, 3); p.rect(x + 1, 8, 2, 4, 3); p.rect(x, 14, 3, 4, 3); } }, 32, 20);
P('t_hearth', (p) => { p.rect(0, 0, 32, 24, 1); p.rect(1, 1, 30, 22, 2); for (let y = 3; y < 22; y += 4) for (let x = (y % 8 ? 1 : 5); x < 31; x += 8) p.rect(x, y, 1, 3, 1); p.rect(8, 10, 16, 13, 1); }, 32, 24);
P('t_hearthfire', (p) => { p.ell(8, 9, 6, 4.5, 2); p.ell(8, 7, 3, 5, 2); p.ell(8, 10, 3, 2.4, 3); }, 16, 13);
P('t_anvil', (p) => { p.rect(1, 2, 18, 4, 2); p.rect(0, 2, 4, 2, 2); p.rect(6, 6, 8, 3, 2); p.rect(4, 9, 12, 3, 2); p.rect(2, 2, 16, 1, 3); p.outline(1); }, 20, 13);
P('t_rug', (p) => { p.rect(0, 0, 32, 20, 1); p.rect(1, 1, 30, 18, 2); p.rect(4, 4, 24, 12, 3); p.rect(6, 6, 20, 8, 2); }, 32, 20);

// ---------- the new townsfolk (two walking frames each, facing the viewer) ----------
function person(p, f, o) {
  // legs or hem, body, arms, head; o: dress, apron, beard, hat, bald, bun, cane, small
  const s = o.small ? 2 : 0;
  if (o.dress) { p.rect(4, 8 + s, 8, 7 - s, 2); p.rect(3, 12, 10, 3, 2); }
  else { p.rect(5, 8 + s, 6, 4, 2); p.rect(5, 12, 2, 3 - (f ? 1 : 0), 1); p.rect(9, 12, 2, 3 - (f ? 0 : 1), 1); }
  p.rect(3, 9 + s + f, 2, 4, 2); p.rect(11, 9 + s + (1 - f), 2, 4, 2);                        // arms
  p.px(3, 13 + s + f, 3); p.px(12, 13 + s + (1 - f), 3);                                       // hands
  p.disc(8, 5.5 + s, o.small ? 3.4 : 3.6, 3);                                                   // the face
  if (o.apron) p.rect(6, 9 + s, 4, 5, 3);
  p.outline(1);
  // hair, hats, beards (drawn after the outline so they sit inside it)
  if (o.bun) { p.rect(5, 2 + s, 6, 2, 1); p.rect(7, 0 + s, 2, 2, 1); }
  else if (o.hat) { p.rect(3, 2 + s, 10, 2, 2); p.rect(5, 0 + s, 6, 2, 2); p.rect(2, 3 + s, 12, 1, 1); }
  else if (!o.bald) p.rect(5, 2 + s, 6, 2, 1);
  if (o.bald) p.rect(5, 4 + s, 1, 2, 1), p.rect(10, 4 + s, 1, 2, 1);
  p.px(7, 5 + s, 1); p.px(9, 5 + s, 1);                                                         // eyes
  if (o.beard) { p.rect(6, 7 + s, 4, 2, 1); p.rect(7, 9 + s, 2, 1, 1); }
  if (o.cane) { p.rect(13, 6 + s, 1, 10 - s, 1); p.px(12, 6 + s, 1); }
}
const FOLK = { innkeeper: { dress: 1, apron: 1, bun: 1 }, smith: { bald: 1, beard: 1, apron: 1 }, fisher: { hat: 1, beard: 1 }, elder: { dress: 1, bun: 1, cane: 1 }, child: { small: 1 } };
for (const [k, o] of Object.entries(FOLK)) for (const f of [0, 1]) P('folk_' + k + f, (p) => person(p, f, o));
Object.assign(G.PAL, Object.fromEntries(Object.entries(T.PAL).map(([k, v]) => ['town_' + k, v])));
T.FOLK_SPRITE = Object.fromEntries(Object.keys(FOLK).map(k => [k, ['folk_' + k, 'town_f_' + k]]));

// ---------- putting a building together ----------
// style: timber|stone|adobe, kind: house|inn|shop|smithy, roofPal: a T.PAL roof name. (x, y) is the top left.
T.drawClassic = function (ctx, style, kind, x, y, roofPal, awnPal) {
  const w = T.KINDS[kind].w * 16, S = T.STYLES[style];
  const d = (name, pal, dx, dy) => { const c = G.sprite(name, 'town_' + pal); if (c) ctx.drawImage(c, Math.round(x + (dx || 0)), Math.round(y + (dy || 0))); };
  d('tw_' + style + '_' + w, S.wall);
  d('tr_' + style + '_' + w, roofPal || (style === 'stone' ? 'r_slate' : style === 'adobe' ? 'r_clay' : 'r_red'));
  d('tt_' + style + '_' + kind, S.trim);
  if (kind === 'smithy') d('t_forgefire', 'forge', w - 17, 34);
  if (style === 'adobe') d('t_awning_' + w, awnPal || 'awn_red', 0, 19);
  if (kind !== 'house') d('tsign_' + kind, 'board', w / 2 - 6, style === 'adobe' ? 26 : 23); // hung from the eave over the door
};
})(globalThis.HH = globalThis.HH || {});

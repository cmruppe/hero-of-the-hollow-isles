// Procedural art for items, NPCs, cave fires and item effects (all original designs).
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);

// ---- currency: a ribbed fan shell (replaces the Phase 2 placeholder) ----
const shellArt = (p, extra) => {
  for (let y = 3; y <= 12; y++) { const hw = Math.min(6, Math.round((y - 2) * 0.9)); p.rect(8 - hw, y, hw * 2, 1, 2); }
  p.rect(6, 12, 4, 2, 2); p.rect(5, 14, 6, 1, 2);
  p.outline(1);
  for (const x of [4, 6, 8, 10]) p.line(8, 13, x + (x < 8 ? -1 : 1) * 0, 4, 1);
  p.line(8, 13, 3, 7, 1); p.line(8, 13, 13, 7, 1);
  p.px(6, 4, 3); p.px(10, 4, 3);
  if (extra) { p.px(8, 6, 3); p.px(5, 8, 3); p.px(11, 8, 3); }
};
P('shell', (p) => shellArt(p, false));
P('shell5', (p) => shellArt(p, true));

// ---- item icons (drawn in the HUD slots, inventory and shops) ----
// Wingstone: a curved throwing stone with feather fins
P('i_boom', (p) => {
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.15 + i * 0.07); p.disc(8 + Math.cos(a) * 6 - 3, 12 - Math.sin(a) * 8, 1.5, 2); }
  p.outline(1); p.px(4, 6, 3); p.px(7, 4, 3); p.px(11, 4, 3);
});
P('i_bow', (p) => {
  for (let y = 1; y <= 14; y++) { const x = 4 + Math.round(Math.sin((y - 1) / 13 * Math.PI) * 5); p.rect(x, y, 2, 1, 2); }
  p.line(5, 1, 5, 14, 3); p.outline(1); p.rect(8, 7, 2, 2, 1);
});
P('i_arrow', (p) => { p.rect(7, 4, 2, 10, 2); p.line(8, 0, 5, 4, 3); p.line(8, 0, 11, 4, 3); p.rect(6, 3, 4, 2, 3); p.rect(6, 13, 1, 3, 2); p.rect(9, 13, 1, 3, 2); p.outline(1); });
P('i_candle', (p) => { p.rect(6, 7, 4, 8, 2); p.rect(5, 14, 6, 2, 2); p.outline(1); p.ell(8, 4, 2, 3, 3); p.px(8, 6, 1); p.px(7, 9, 3); });
P('i_horn', (p) => {
  for (let i = 0; i < 11; i++) { const r = 1 + i * 0.35; p.disc(3 + i, 11 - Math.sin(i / 10 * Math.PI) * 5, r, 2); }
  p.outline(1); p.line(12, 7, 13, 12, 3); p.px(4, 10, 3);
});
// a tune (H1): two beamed notes
P('i_tune', (p) => {
  p.rect(6, 2, 2, 10, 2); p.rect(12, 1, 2, 10, 2); p.line(6, 2, 13, 0, 3); p.line(6, 3, 13, 1, 3); p.line(6, 4, 13, 2, 3);
  p.ell(4.5, 12, 2.8, 2.2, 2); p.ell(10.5, 11, 2.8, 2.2, 2); p.outline(1); p.px(4, 11, 3); p.px(10, 10, 3);
});
P('i_bait', (p) => { p.ell(8, 9, 5.5, 5, 2); p.outline(1); for (const [x, y] of [[6, 7], [9, 7], [7, 10], [10, 10], [5, 10]]) p.rect(x, y, 2, 2, 3); });
P('i_potion', (p) => { p.disc(8, 10, 5, 2); p.rect(6, 2, 4, 5, 2); p.rect(5, 2, 6, 1, 1); p.outline(1); p.rect(6, 9, 3, 2, 3); p.px(10, 7, 3); });
P('i_letter', (p) => { p.rect(2, 4, 12, 9, 3); p.outline(1); p.line(2, 4, 8, 9, 1); p.line(13, 4, 8, 9, 1); p.disc(8, 10, 1.6, 2); });
P('i_wand', (p) => { p.line(4, 14, 10, 5, 2); p.line(5, 14, 11, 5, 2); p.disc(11, 4, 2.6, 3); p.outline(1); p.px(11, 3, 2); });
P('i_raft', (p) => { for (let x = 2; x <= 12; x += 3) p.rect(x, 4, 2, 10, 2); p.rect(1, 6, 14, 1, 3); p.rect(1, 11, 14, 1, 3); p.outline(1); });
P('i_ladder', (p) => { p.rect(3, 1, 2, 14, 2); p.rect(11, 1, 2, 14, 2); for (let y = 3; y < 15; y += 3) p.rect(5, y, 6, 1, 3); p.outline(1); });
P('i_bracer', (p) => { p.ell(8, 8, 6, 5, 2); p.ell(8, 8, 3, 2.2, 0); p.outline(1); p.px(4, 6, 3); p.px(12, 6, 3); p.px(8, 3, 3); });
P('i_mkey', (p) => { p.disc(8, 4, 3.4, 2); p.rect(7, 6, 2, 9, 2); p.rect(9, 10, 3, 1, 2); p.rect(9, 12, 2, 1, 2); p.rect(9, 14, 3, 1, 2); p.outline(1); p.disc(8, 4, 1.2, 3); });
P('i_shield', (p) => { p.rect(3, 2, 10, 7, 2); for (let y = 9; y < 15; y++) p.rect(3 + (y - 8), y, 10 - 2 * (y - 8), 1, 2); p.outline(1); p.rect(7, 3, 2, 9, 3); p.rect(4, 6, 8, 1, 3); });
P('i_ring', (p) => { p.disc(8, 10, 5, 2); p.disc(8, 10, 2.6, 0); p.disc(8, 4, 2.4, 3); p.outline(1); });
P('i_satchel', (p) => { p.ell(8, 10, 6, 5, 2); p.rect(5, 3, 6, 3, 2); p.outline(1); p.rect(6, 8, 4, 1, 3); p.px(8, 4, 3); });
P('i_map', (p) => { p.rect(2, 3, 12, 11, 3); p.outline(1); p.line(4, 6, 8, 9, 2); p.line(8, 9, 11, 6, 2); p.rect(10, 10, 2, 2, 2); });
P('i_compass', (p) => { p.disc(8, 8, 6, 3); p.outline(1); p.line(8, 3, 8, 8, 2); p.line(8, 8, 8, 13, 1); p.px(8, 8, 1); });
P('i_tonic2', (p) => { p.disc(8, 10, 5, 2); p.rect(6, 2, 4, 5, 2); p.rect(5, 2, 6, 1, 1); p.outline(1); p.rect(6, 9, 3, 2, 3); p.rect(10, 11, 2, 1, 3); p.rect(10, 8, 1, 1, 3); });
P('i_bombup', (p) => { p.disc(6, 10, 4, 2); p.disc(11, 9, 3.4, 2); p.outline(1); p.rect(12, 2, 1, 5, 3); p.rect(10, 4, 5, 1, 3); });

// ---- NPCs ----
// Hermit: hooded robe, long staff, lantern-eyes
for (const f of [0, 1]) P('hermit' + f, (p) => {
  p.rect(4, 7, 8, 8, 2); p.rect(3, 13, 10, 3, 2); p.disc(8, 5, 4, 2);
  p.outline(1);
  p.ell(8, 6, 2.4, 2, 3); p.px(7, 6, 1); p.px(9, 6, 1);
  p.line(13, 2 + f, 13, 15, 1); p.px(13, 1 + f, 3);
  p.rect(6, 10, 4, 1, 1);
});
// Trader: wide straw hat, apron
for (const f of [0, 1]) P('trader' + f, (p) => {
  p.rect(5, 8, 6, 7, 2); p.ell(8, 4, 7, 1.8, 2); p.disc(8, 6, 3, 3);
  p.outline(1);
  p.rect(6, 10, 4, 5, 3); p.px(7, 6, 1); p.px(9, 6, 1); p.rect(3, 9 + f, 2, 3, 3); p.rect(11, 10 - f, 2, 3, 3);
});
// Cave fire
for (const f of [0, 1]) P('flame' + f, (p) => {
  p.ell(8, 11, 5, 4.5, 2);
  p.ell(8 + (f ? 1 : -1), 6, 2.6, 5, 2);
  p.ell(8, 11, 2.6, 2.6, 3); p.px(8 + (f ? 1 : -1), 4, 3);
  p.outline(1);
});
// ---- item effects ----
P('arrow', (p) => { p.rect(7, 4, 2, 11, 2); p.line(8, 0, 5, 4, 3); p.line(8, 0, 11, 4, 3); p.rect(6, 3, 4, 2, 3); p.rect(6, 13, 1, 3, 1); p.rect(9, 13, 1, 3, 1); p.outline(1); });
for (const f of [0, 1, 2, 3]) P('boom' + f, (p) => {
  const a0 = f * Math.PI / 2;
  for (let i = 0; i <= 8; i++) { const a = a0 + i * 0.2; p.disc(8 + Math.cos(a) * 4.5, 8 + Math.sin(a) * 4.5, 1.6, 2); }
  p.outline(1); p.px(8 + Math.round(Math.cos(a0) * 4.5), 8 + Math.round(Math.sin(a0) * 4.5), 3);
});
for (const f of [0, 1]) P('blast' + f, (p) => {
  const r = f ? 7.5 : 5.5;
  p.disc(8, 8, r, 2); p.disc(8, 8, r - 2.5, 3);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + f * 0.5; p.disc(8 + Math.cos(a) * r * 0.8, 8 + Math.sin(a) * r * 0.8, 1.4, 1); }
});
P('bomb_lit', (p) => { p.disc(8, 10, 4.6, 2); p.rect(7, 4, 2, 2, 2); p.outline(1); p.px(9, 3, 3); p.px(10, 2, 3); p.px(11, 1, 3); p.rect(6, 8, 2, 1, 3); });

})(globalThis.HH = globalThis.HH || {});

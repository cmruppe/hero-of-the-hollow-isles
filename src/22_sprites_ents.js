// Procedural sprite art for enemies, projectiles and pickups (all original designs).
(function (HH) {
'use strict';
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);

// ---- Spitcrab: shelled rock-spitter, faces up (rotated for other directions) ----
for (const f of [0, 1]) P('crab' + f, (p) => {
  const o = f ? 1 : 0;
  for (const s of [-1, 1]) { p.line(8 + s * 4, 10, 8 + s * 7, 9 + o * 2, 1); p.line(8 + s * 4, 12, 8 + s * 7, 13 - o * 2, 1); }
  p.ell(8, 10, 5.5, 4.2, 2);
  p.disc(3.5, 4 - o * 0.5, 2.4, 2); p.disc(12.5, 4 - o * 0.5, 2.4, 2);
  p.rect(4, 6, 1, 2, 2); p.rect(11, 6, 1, 2, 2);
  p.outline(1);
  p.px(3, 3, 3); p.px(12, 3, 3); p.rect(6, 8, 1, 1, 3); p.rect(9, 8, 1, 1, 3); p.px(6, 9, 1); p.px(9, 9, 1);
  p.rect(7, 6, 2, 1, 1);
});
// ---- Tusker: boar-faced guard (down / up / side) ----
for (const f of [0, 1]) {
  P('tusk_d' + f, (p) => {
    p.rect(5 + f, 13, 2, 3, 1); p.rect(9 - f, 13, 2, 3, 1);
    p.ell(8, 10.5, 5, 4, 2); p.disc(8, 6, 4.6, 2); p.ell(8, 8, 2.6, 1.7, 3);
    p.outline(1);
    p.px(6, 5, 1); p.px(9, 5, 1); p.px(7, 8, 1); p.px(8, 8, 1); p.px(5, 9, 3); p.px(10, 9, 3); p.px(5, 10, 3); p.px(10, 10, 3);
    p.rect(4, 11, 8, 1, 1); p.rect(2, 9 + f, 2, 3, 3); p.rect(12, 9 + f, 2, 3, 3);
  });
  P('tusk_u' + f, (p) => {
    p.rect(5 + f, 13, 2, 3, 1); p.rect(9 - f, 13, 2, 3, 1);
    p.ell(8, 10.5, 5, 4, 2); p.disc(8, 6, 4.6, 2);
    p.outline(1);
    p.rect(6, 3, 4, 1, 1); p.rect(4, 11, 8, 1, 1); p.rect(2, 9 + f, 2, 3, 3); p.rect(12, 9 + f, 2, 3, 3); p.px(5, 4, 3); p.px(10, 4, 3);
  });
  P('tusk_r' + f, (p) => {
    p.rect(5 + f * 2, 13, 2, 3, 1); p.rect(9 - f * 2, 13, 2, 3, 1);
    p.ell(7.5, 10.5, 4.5, 4, 2); p.disc(8, 6, 4.4, 2); p.ell(12, 7.5, 2.4, 1.8, 3);
    p.outline(1);
    p.px(9, 5, 1); p.px(13, 7, 1); p.px(11, 9, 3); p.px(11, 10, 3); p.rect(4, 11, 7, 1, 1); p.rect(6, 9, 3, 3, 3);
  });
}
// ---- Sandlurker: burrowing grub ----
P('lurk_m', (p) => { p.ell(8, 12.5, 6, 2.8, 2); p.outline(1); p.px(5, 12, 3); p.px(10, 11, 3); p.px(8, 13, 3); });
for (const f of [0, 1]) P('lurk' + f, (p) => {
  p.ell(8, 9 + f * 0.5, 5.6 - f * 0.4, 6.2, 2); p.ell(8, 14, 6.5, 2, 2);
  p.outline(1);
  p.rect(5, 7, 6, 1, 1); p.rect(5, 10, 6, 1, 1); p.px(6, 5, 3); p.px(9, 5, 3); p.rect(7, 13, 2, 1, 1);
});
// ---- Flitter: cave bat ----
for (const f of [0, 1]) P('bat' + f, (p) => {
  if (f === 0) { p.line(0, 3, 6, 8, 2); p.line(1, 4, 6, 9, 2); p.line(0, 3, 0, 8, 2); p.line(1, 7, 5, 10, 2); p.line(2, 5, 5, 8, 2); }
  else { p.line(0, 12, 6, 8, 2); p.line(1, 12, 6, 9, 2); p.line(2, 10, 5, 9, 2); p.line(0, 12, 3, 13, 2); }
  p.mirror();
  p.disc(8, 8.5, 2.8, 2);
  p.outline(1);
  p.px(7, 8, 3); p.px(8, 8, 3); p.px(6, 5, 1); p.px(9, 5, 1);
});
// ---- Skitterjack: hopping spider ----
for (const f of [0, 1]) P('spid' + f, (p) => {
  const y = f ? 3 : 0;
  for (const [a, b, c, d] of [[5, 7, 1, 4], [5, 9, 0, 10], [6, 11, 2, 15], [5, 8, 1, 8]]) p.line(a, b + y * 0.5, c + (f ? -0 : 0), d + (f ? 1 : 0), 1);
  p.mirror();
  p.ell(8, 8 + y, 4.2, 3.6, 2);
  p.outline(1);
  p.px(6, 7 + y, 3); p.px(9, 7 + y, 3); p.rect(7, 10 + y, 2, 1, 1);
});
// ---- Whirlseed: spinning thistle (invulnerable while spinning) ----
for (const f of [0, 1]) P('seed' + f, (p) => {
  if (f === 0) { p.ell(8, 3, 2, 3, 2); p.ell(8, 13, 2, 3, 2); p.ell(3, 8, 3, 2, 2); p.ell(13, 8, 3, 2, 2); }
  else { for (const [x, y] of [[4, 4], [12, 4], [4, 12], [12, 12]]) p.disc(x, y, 2.4, 2); }
  p.disc(8, 8, 3.6, 3);
  p.outline(1);
  p.px(7, 7, 1); p.px(9, 9, 1); p.px(9, 7, 2);
});
// ---- Stonesleeper: living statue ----
for (const f of [0, 1]) P('sleep' + f, (p) => {
  p.rect(4 + f, 12, 3, 4, 2); p.rect(9 - f, 12, 3, 4, 2);
  p.rect(3, 7, 10, 6, 2); p.disc(8, 5, 4, 2); p.rect(1, 6, 2, 6, 2); p.rect(13, 6, 2, 6, 2);
  p.outline(1);
  p.rect(6, 4, 1, 2, 3); p.rect(9, 4, 1, 2, 3); p.rect(5, 9, 6, 1, 1); p.rect(7, 8, 2, 4, 3);
});
// ---- Tidepeeker: lake lurker that surfaces to spit ----
for (const f of [0, 1]) P('peek' + f, (p) => {
  p.ell(8, 12, 7, 3, 3);
  p.ell(8, 8 + f, 5, 5.5, 2); p.line(8, 1 + f, 8, 4 + f, 2); p.line(7, 2 + f, 9, 2 + f, 2);
  p.outline(1);
  p.rect(5, 7 + f, 2, 2, 3); p.rect(9, 7 + f, 2, 2, 3); p.px(6, 8 + f, 1); p.px(10, 8 + f, 1); p.rect(7, 11 + f, 2, 1, 1);
});
P('ripple', (p) => { p.ell(8, 12, 6, 2, 3); p.ell(8, 12, 4, 1.2, 0); });

// ---- projectiles ----
P('pebble', (p) => { p.disc(8, 8, 3.4, 2); p.outline(1); p.px(7, 7, 3); });
P('spear', (p) => { p.rect(7, 4, 2, 12, 2); p.line(8, 0, 5, 5, 3); p.line(8, 0, 10, 5, 3); p.rect(6, 3, 4, 3, 3); p.outline(1); });
for (const f of [0, 1]) P('fireball' + f, (p) => { p.disc(8, 8, f ? 4.4 : 3.8, 2); p.disc(8, 8, f ? 2.2 : 2.8, 3); p.outline(1); });
P('magic', (p) => { p.ell(8, 8, 3, 6, 2); p.ell(8, 8, 1.4, 4, 3); p.outline(1); });

// ---- pickups ----
P('heart', (p) => { p.disc(6, 7, 2.6, 2); p.disc(10, 7, 2.6, 2); p.line(4, 8, 8, 12, 2); p.line(12, 8, 8, 12, 2); p.rect(5, 8, 6, 2, 2); p.rect(6, 10, 4, 1, 2); p.outline(1); p.px(5, 6, 3); });
// a heartstone's shape in shadow with one quarter of it whole
P('piece', (p) => { p.disc(5, 6, 4, 1); p.disc(11, 6, 4, 1); for (let y = 6; y < 15; y++) p.rect(1 + (y - 6), y, 14 - 2 * (y - 6), 1, 1); p.disc(5, 6, 4, 2); p.rect(2, 6, 6, 3, 2); p.rect(3, 9, 5, 1, 2); p.outline(1); p.rect(4, 4, 2, 2, 3); });
P('container', (p) => { p.disc(5, 6, 4, 2); p.disc(11, 6, 4, 2); for (let y = 6; y < 15; y++) p.rect(1 + (y - 6), y, 14 - 2 * (y - 6), 1, 2); p.outline(1); p.rect(4, 4, 2, 2, 3); });
P('bomb', (p) => { p.disc(8, 10, 4.6, 2); p.rect(7, 4, 2, 2, 2); p.outline(1); p.px(9, 3, 3); p.px(10, 2, 3); p.rect(6, 8, 2, 1, 3); });
for (const f of [0, 1]) P('wisp' + f, (p) => {
  if (f) { p.ell(4, 6, 3, 2, 3); p.ell(12, 6, 3, 2, 3); } else { p.ell(4, 9, 3, 2, 3); p.ell(12, 9, 3, 2, 3); }
  p.disc(8, 8, 2.6, 2); p.outline(1); p.px(8, 7, 3);
});
P('key', (p) => { p.disc(8, 4, 3, 2); p.rect(7, 6, 2, 9, 2); p.rect(9, 11, 2, 1, 2); p.rect(9, 13, 2, 1, 2); p.outline(1); p.disc(8, 4, 1, 0); });
P('shard', (p) => { for (let y = 2; y < 14; y++) { const w = Math.round((y - 2) * 0.55); p.rect(8 - w, y, w * 2 + 1, 1, 2); } p.outline(1); p.line(8, 4, 8, 12, 3); });

})(globalThis.HH = globalThis.HH || {});

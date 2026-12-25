// Mounts (M3, original art): horses, deer, elk, camels, yaks and water buffalo ridden by the hero. Classic sprites and Blocky
// art for the riding poses, on top of the critter art (26_critters_art.js): a gallop seen from the
// side (two frames), rearing up, and the animal from the front (riding down) and from behind
// (riding up), two steps each. The hero sits on top as a rider sprite of their own, the top of the
// hero's sprite with the legs astride. Modern and Ultra paint the same names (39_hd_critters.js).
// Names: mt_<kind>_<pose>: ga, gb gallop; r rearing; f0, f1 front; b0, b1 back; fa the elk's
// antlers seen from the front (drawn over the rider). Standing side on is the critter's an_<kind>0.
// The camel, yak and water buffalo are only ever met as mounts, so their critter frames are here too,
// made from the same painters; the black horse of the graveyard is the horse in its own colours.
(function (HH) {
'use strict';
const G = HH.gfx, C = HH.critterArt;
if (!C) return;
const M = HH.mountArt = {};
const P = (n, f, w, h) => G.defPaint(n, f, w, h);
G.PAL.an_sweat = ['', 'b3', 'b1', 'w'];
// the new animals' colours (the critter palettes are in 26_critters_art.js)
Object.assign(C.PAL, { camel: ['', 's5', 's2', 's1'], yak: ['', 'k', 's4', 's1'], buffalo: ['', 'k', 'g3', 'g1'], blackhorse: ['', 'k', 'g4', 'g3'] });
for (const k of ['camel', 'yak', 'buffalo', 'blackhorse']) G.PAL['an_' + k] = C.PAL[k];
C.KINDS.horse.pals.push('blackhorse');
C.ALIAS.blackhorse = 'an_bhorse'; // its own name, for Blocky's colours
for (let f = 0; f < 3; f++) G.SPR['an_bhorse' + f] = G.SPR['an_horse' + f];

// per kind: sizes (side, front and back, rearing), where the rider's hips sit in each view
// ([x, y] in the sprite's own pixels, facing right), and how much higher a rearing sprite is
M.KINDS = {
  horse: { side: [32, 24], fb: [20, 28], rear: [32, 32], seat: { s: [13, 8], f: [10, 8], b: [10, 8] }, pivot: [8, 22] },
  deer: { side: [24, 24], fb: [16, 24], rear: [24, 30], seat: { s: [10, 10], f: [8, 7], b: [8, 7] }, pivot: [6, 22] },
  elk: { side: [32, 32], fb: [24, 32], rear: [32, 40], seat: { s: [14, 15], f: [12, 13], b: [12, 13] }, pivot: [8, 30] },
  camel: { side: [32, 32], fb: [20, 32], rear: [32, 40], seat: { s: [12, 9], f: [10, 10], b: [10, 10] }, pivot: [7, 30] },
  yak: { side: [32, 28], fb: [24, 28], rear: [32, 36], seat: { s: [12, 9], f: [12, 10], b: [12, 10] }, pivot: [8, 26] },
  buffalo: { side: [32, 24], fb: [24, 24], rear: [32, 32], seat: { s: [13, 8], f: [12, 8], b: [12, 8] }, pivot: [8, 22] },
};
// the ones only met as mounts: their critter sizes and palettes
for (const k of ['camel', 'yak', 'buffalo']) C.KINDS[k] = { w: M.KINDS[k].side[0], h: M.KINDS[k].side[1], pals: [k] };
// the name of the sprite for a kind and palette in a pose (the grey and black horses share the horse's
// art, with names of their own for Blocky, which colours riding poses by name)
M.POSES = ['ga', 'gb', 'r', 'f0', 'f1', 'b0', 'b1'];
M.ALIAS = { greyhorse: 'ghorse', blackhorse: 'bhorse' };
M.spr = (kind, pose, pal) => (pose === 's0' ? C.spr(kind, pal, 0) : pose === 's1' ? C.spr(kind, pal, 1) : 'mt_' + (M.ALIAS[pal] || kind) + '_' + pose);

// ---------- side on: the critter's body with the legs in a gallop or tucked up to rear ----------
// legs: [x, top, length, width, front?]; pose ga: reaching out, gb: gathered under, r: forelegs tucked
function legs(p, list, pose) {
  for (const [x, top, len, w, front] of list) {
    if (pose === 'r' && front) { for (let i = 0; i < w; i++) { p.line(x + i, top, x + i + 3, top + 3, 2); p.line(x + i + 3, top + 3, x + i + 5, top + 1, 2); } continue; }
    const dx = pose === 'ga' ? (front ? 4 : -4) : pose === 'gb' ? (front ? -2 : 3) : 0;
    for (let i = 0; i < w; i++) p.line(x + i, top, x + i + dx, top + len - 1, 2);
  }
}
const happyEye = (p, x, y) => { p.px(x - 1, y, 1); p.px(x, y - 1, 1); p.px(x + 1, y, 1); };
const SIDE = {
  horse: (p, pose, noLine) => {
    p.ell(14, 12, 9, 4.2, 2); p.ell(14, 13.8, 7, 1.8, 3);
    if (pose === 'ga' || pose === 'gb') { p.line(5, 10, 1, 12, 1); p.line(5, 11, 2, 13, 1); } else { p.line(5, 10, 3, 15, 1); p.line(5, 11, 4, 16, 1); }
    legs(p, [[7, 15, 7, 2, 0], [9, 15, 7, 2, 0], [19, 15, 7, 2, 1], [21, 15, 7, 2, 1]], pose);
    p.ell(23, 7.5, 2.8, 4.5, 2); p.ell(26.5, 5, 3.4, 2.4, 2); p.rect(28, 5, 2, 3, 3);
    p.px(24, 1, 2); p.px(24, 2, 2); p.px(25, 2, 2);
    if (!noLine) p.outline(1);
    p.line(21, 4, 21, 10, 1); p.line(22, 3, 22, 8, 1);
    p.px(26, 4, 1); p.px(29, 6, 1);
    if (pose === 'r') p.px(29, 7, 1); // a whinny
  },
  deer: (p, pose, noLine) => {
    p.ell(10, 13, 6.4, 3.4, 2); p.ell(10, 14.6, 4.8, 1.4, 3);
    p.px(4, 11, 3); p.px(3, 11, 3); p.px(3, 12, 2);
    for (const [x, y] of [[8, 11], [11, 11], [13, 12], [9, 13]]) p.px(x, y, 3);
    legs(p, [[5, 16, 6, 1, 0], [7, 16, 6, 1, 0], [14, 16, 6, 1, 1], [15, 16, 6, 1, 1]], pose);
    p.rect(14, 8, 3, 5, 2); p.ell(17.5, 7, 3, 2.4, 2); p.rect(19, 7, 2, 2, 2); p.px(21, 7, 3);
    p.ell(15.5, 4.2, 1.4, 0.8, 2); p.px(17, 4, 2);
    if (!noLine) p.outline(1);
    p.px(18, 6, 1); p.px(21, 8, 1);
  },
  elk: (p, pose, noLine) => {
    p.ell(14, 19, 9, 4.6, 2); p.ell(14, 21, 7, 1.8, 3); p.px(5, 17, 3);
    legs(p, [[7, 22, 8, 2, 0], [9, 22, 8, 2, 0], [19, 22, 8, 2, 1], [21, 22, 8, 2, 1]], pose);
    p.ell(22, 14, 3, 5, 2); p.ell(22.4, 16, 2, 3, 3);
    p.ell(25.5, 10.5, 3.4, 2.4, 2); p.rect(27, 10, 3, 3, 2);
    for (const [x0, y0, x1, y1] of [[23, 8, 20, 2], [21, 5, 18, 4], [21, 4, 23, 1], [25, 8, 28, 2], [27, 5, 30, 4], [27, 4, 26, 1]]) p.line(x0, y0, x1, y1, 3);
    if (!noLine) p.outline(1);
    p.px(25, 9, 1); p.px(29, 11, 1);
  },
  // the new ones also draw their critter frames: pose 0 standing, 1 a step, 2 happy (eyes shut)
  camel: (p, pose, noLine) => {
    p.line(5, 15, 3, 21, 2);
    legs(p, pose === 1 ? [[7, 20, 10, 1, 0], [10, 20, 10, 1, 0], [17, 20, 10, 1, 1], [21, 20, 10, 1, 1]] : [[6, 20, 10, 1, 0], [9, 20, 10, 1, 0], [18, 20, 10, 1, 1], [21, 20, 10, 1, 1]], pose);
    p.ell(13, 17, 9, 4.2, 2); p.ell(13.5, 19.2, 6.5, 1.4, 3);
    p.ell(12, 12.8, 5, 4, 2); // the hump
    for (const [x, y, r] of [[21, 15, 2.6], [23.4, 16, 2.2], [25.4, 14.2, 2], [26.4, 11.6, 1.8], [27, 9.6, 1.6]]) p.disc(x, y, r, 2); // the long neck
    p.ell(28, 7.5, 3, 2, 2); p.rect(29, 7, 2, 2, 3); p.px(25, 5, 2);
    if (!noLine) p.outline(1);
    p.px(3, 22, 1); p.px(2, 22, 1); // the tail's tuft
    if (pose === 2) happyEye(p, 28, 6); else { p.px(28, 6, 1); p.px(27, 6, 1); } // sleepy-lidded
    p.px(30, 7, 1);
  },
  yak: (p, pose, noLine) => {
    p.ell(4, 14, 1.6, 3, 2); // the bushy tail
    legs(p, pose === 1 ? [[8, 19, 8, 2, 0], [10, 19, 8, 2, 0], [18, 19, 8, 2, 1], [21, 19, 8, 2, 1]] : [[7, 19, 8, 2, 0], [9, 19, 8, 2, 0], [19, 19, 8, 2, 1], [21, 19, 8, 2, 1]], pose);
    p.ell(14, 14, 9.5, 5, 2); p.ell(19, 10.5, 4, 3, 2); // body, the shoulder hump
    for (let x = 5; x <= 23; x++) p.rect(x, 16, 1, 4 + ((x * 5) % 3), 2); // the long hair hanging low
    p.ell(23, 13, 2.8, 3.4, 2); p.ell(26, 14, 3, 2.6, 2); p.rect(28, 14, 2, 2, 3);
    p.line(24, 11, 23, 9, 3); // the far horn, then the near one: thick at the root, up and hooking forward
    p.line(26, 11, 26, 8, 3); p.line(27, 11, 27, 9, 3); p.line(27, 8, 28, 7, 3); p.px(29, 7, 3);
    if (!noLine) p.outline(1);
    for (const x of [9, 13, 17]) p.line(x, 16, x, 19, 1);
    if (pose === 2) happyEye(p, 26, 13); else p.px(26, 13, 1);
    p.px(30, 15, 1);
  },
  buffalo: (p, pose, noLine) => {
    p.line(5, 10, 3, 16, 2);
    legs(p, pose === 1 ? [[8, 16, 6, 2, 0], [10, 16, 6, 2, 0], [18, 16, 6, 2, 1], [21, 16, 6, 2, 1]] : [[7, 16, 6, 2, 0], [9, 16, 6, 2, 0], [19, 16, 6, 2, 1], [21, 16, 6, 2, 1]], pose);
    p.ell(14, 12, 9.6, 4.8, 2); // the barrel body
    p.ell(22.5, 11, 3, 3.6, 2); p.ell(26, 12.5, 3, 2.4, 2); p.rect(28, 12, 2, 3, 2); p.px(22, 10, 2); // neck, low head, ear
    // the great horns sweep back over the neck in a crescent
    p.line(25, 10, 22, 7, 3); p.line(26, 10, 23, 7, 3); p.line(22, 7, 21, 6, 3); p.line(21, 6, 20, 4, 3);
    if (!noLine) p.outline(1);
    p.px(2, 17, 1);
    if (pose === 2) happyEye(p, 26, 11); else p.px(26, 11, 1);
    p.px(30, 13, 1);
  },
};
for (const k of ['camel', 'yak', 'buffalo']) { const [w, h] = M.KINDS[k].side; for (let f = 0; f < 3; f++) P('an_' + k + f, (p) => SIDE[k](p, f), w, h); }
for (const [k, K] of Object.entries(M.KINDS)) {
  const [w, h] = K.side;
  for (const pose of ['ga', 'gb']) P('mt_' + k + '_' + pose, (p) => SIDE[k](p, pose), w, h);
  // rearing: the forelegs tucked, the whole animal turned up about its hind hooves
  P('mt_tmp', (p) => SIDE[k](p, 'r', true), w, h);
  const src = G.SPR.mt_tmp, [rw, rh] = K.rear, up = rh - h, [px, py] = K.pivot, a = -0.5, ca = Math.cos(a), sa = Math.sin(a);
  P('mt_' + k + '_r', (p) => {
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
      const dx = x + 0.5 - px, dy = y + 0.5 - (py + up);
      const sx = Math.floor(px + dx * ca + dy * sa), sy = Math.floor(py + -dx * sa + dy * ca);
      if (sx >= 0 && sy >= 0 && sx < w && sy < h && src.idx[sy * w + sx]) p.px(x, y, src.idx[sy * w + sx]);
    }
    p.outline(1);
  }, rw, rh);
  delete G.SPR.mt_tmp;
}

// ---------- from the front and from behind ----------
const FB = {
  horse: { by: 13, bw: 7, bh: 6, lw: 2, fx: [6, 12], hx: [4, 14], top: 18, bot: 27, hbot: 25, hy: 18, hrx: 3, hry: 4.6, mz: 1.7 },
  deer: { by: 11, bw: 5.4, bh: 4.6, lw: 1, fx: [5, 10], hx: [3, 12], top: 15, bot: 23, hbot: 21, hy: 15, hrx: 2.6, hry: 3.6, mz: 1.3 },
  elk: { by: 18, bw: 8, bh: 6.4, lw: 2, fx: [8, 14], hx: [5, 17], top: 23, bot: 31, hbot: 29, hy: 23, hrx: 3.2, hry: 4.6, mz: 1.9 },
  camel: { by: 17, bw: 6.4, bh: 4.6, lw: 1, fx: [7, 12], hx: [5, 14], top: 20, bot: 31, hbot: 29, hy: 21, hrx: 2.4, hry: 3.8, mz: 1.5, neck: 4 },
  yak: { by: 14, bw: 8, bh: 5.4, lw: 2, fx: [8, 14], hx: [5, 17], top: 19, bot: 27, hbot: 25, hy: 18, hrx: 3.4, hry: 3.4, mz: 1.6 },
  buffalo: { by: 12, bw: 8, bh: 5, lw: 2, fx: [8, 14], hx: [5, 17], top: 15, bot: 23, hbot: 21, hy: 16, hrx: 3.2, hry: 3.2, mz: 1.8 },
};
// horns seen from the front (from the head's top corners) and from behind (on the far head)
const HORNS = {
  yak: (cx, y) => [[cx - 2, y, cx - 5, y - 2], [cx - 5, y - 2, cx - 6, y - 5], [cx + 1, y, cx + 4, y - 2], [cx + 4, y - 2, cx + 5, y - 5]],
  buffalo: (cx, y) => [[cx - 2, y + 1, cx - 6, y], [cx - 6, y, cx - 9, y - 2], [cx - 9, y - 2, cx - 10, y - 4], [cx + 1, y + 1, cx + 5, y], [cx + 5, y, cx + 8, y - 2], [cx + 8, y - 2, cx + 9, y - 4]],
};
M.HORNS = HORNS;
M.FB = FB;
// the elk's antlers spread wide and low, so from the front they frame the rider
const ANT = (cx, y0) => [[cx - 2, y0, cx - 7, y0 - 3], [cx - 7, y0 - 3, cx - 10, y0 - 8], [cx - 5, y0 - 2, cx - 5, y0 - 6], [cx - 8, y0 - 5, cx - 7, y0 - 10],
  [cx + 1, y0, cx + 6, y0 - 3], [cx + 6, y0 - 3, cx + 9, y0 - 8], [cx + 4, y0 - 2, cx + 4, y0 - 6], [cx + 7, y0 - 5, cx + 6, y0 - 10]];
for (const [k, K] of Object.entries(M.KINDS)) {
  const F = FB[k], [w, h] = K.fb, cx = w / 2;
  const leg = (p, x, top, bot) => p.rect(x, top, F.lw, bot - top, 2);
  for (const step of [0, 1]) {
    // from the front: the head toward us over the chest, the forelegs, the hind legs peeking behind
    P('mt_' + k + '_f' + step, (p) => {
      F.hx.forEach((x, i) => leg(p, x, F.top, F.hbot - (step && i === 0 ? 1 : 0)));
      if (k === 'camel') p.ell(cx, F.by - F.bh, 3.6, 3, 2); // the hump
      p.ell(cx, F.by, F.bw, F.bh, 2);
      F.fx.forEach((x, i) => leg(p, x, F.top, F.bot - (step && i === 1 ? 2 : 0)));
      if (k === 'yak') for (let x = Math.ceil(cx - F.bw); x < cx + F.bw; x++) p.rect(x, F.by, 1, F.bh + 1 + ((x * 5) % 3), 2); // the long hair
      if (HORNS[k]) for (const [x0, y0, x1, y1] of HORNS[k](cx, F.hy - F.hry + 1)) p.line(x0, y0, x1, y1, 3);
      if (k === 'elk') { p.ell(cx, F.hy - 2, F.hrx + 2, 3.4, 2); } // the shaggy ruff under the chin
      p.ell(cx, F.hy, F.hrx + 1, F.hry + 1, 1); // the head's own outline, so it stands out from the chest
      p.ell(cx, F.hy, F.hrx, F.hry, 2); p.ell(cx, F.hy + F.hry - F.mz, F.hrx * 0.78, F.mz, 3);
      const et = F.hy - F.hry;
      if (k === 'deer') { p.ell(cx - 4, et + 1, 2, 1, 2); p.ell(cx + 4, et + 1, 2, 1, 2); }
      else if (k === 'elk' || k === 'yak' || k === 'buffalo') { p.ell(cx - 4.4, et + 1.4, 1.6, 0.9, 2); p.ell(cx + 4.4, et + 1.4, 1.6, 0.9, 2); }
      else if (k === 'camel') { p.px(cx - 3, et, 2); p.px(cx + 2, et, 2); }
      else { p.rect(cx - 3, et - 1, 1, 2, 2); p.rect(cx + 2, et - 1, 1, 2, 2); }
      if (k === 'deer') for (const [x, y] of [[cx - 3, F.by - 2], [cx + 2, F.by - 3], [cx + 3, F.by]]) p.px(x, y, 3);
      p.outline(1);
      if (k === 'horse') p.line(cx, et, cx, et + 2, 1); // the forelock
      if (k === 'yak') for (const x of [cx - 6, cx + 5]) p.line(x, F.by + 1, x, F.by + 4, 1); // strands of hair beside the face
      p.px(cx - Math.round(F.hrx * 0.6) - 0.5, F.hy - 1, 1); p.px(cx + Math.round(F.hrx * 0.6) - 0.5, F.hy - 1, 1); // eyes
      p.px(cx - 1.5, F.hy + F.hry - 1, 1); p.px(cx + 0.5, F.hy + F.hry - 1, 1); // nostrils
      for (const x of F.fx) p.rect(x, F.bot - (step && x === F.fx[1] ? 2 : 0) - 1, F.lw, 1, 1); // hooves
    }, w, h);
    // from behind: the rump toward us, the tail, the hind legs; the head and ears far off
    P('mt_' + k + '_b' + step, (p) => {
      const hy = F.by - F.bh - 0.5 - (F.neck || 0);
      F.hx.forEach((x, i) => leg(p, x + (i ? -1 : 1), F.top - 1, F.hbot - 1 - (step && i === 1 ? 1 : 0)));
      p.rect(cx - 2, hy, 4, 4 + (F.neck || 0), 2); p.ell(cx, hy - 1, F.hrx * 0.8, F.hry * 0.5, 2);
      if (HORNS[k]) { const n = (x) => x * 0.8 + cx * 0.2; for (const [x0, y0, x1, y1] of HORNS[k](cx, hy - 1)) p.line(n(x0), y0 + 1, n(x1), y1 + 2, 3); } // smaller, far off
      if (k === 'yak' || k === 'buffalo') { p.ell(cx - 3.4, hy, 1.4, 0.8, 2); p.ell(cx + 3.4, hy, 1.4, 0.8, 2); }
      if (k === 'deer') { p.ell(cx - 3.4, hy - 2, 1.6, 0.9, 2); p.ell(cx + 3.4, hy - 2, 1.6, 0.9, 2); }
      else if (k === 'horse') { p.px(cx - 2, hy - 3, 2); p.px(cx + 1, hy - 3, 2); }
      if (k === 'elk') for (const [x0, y0, x1, y1] of ANT(cx, hy - 2)) p.line(x0, y0 + 3, x1, y1 + 5, 3);
      if (k === 'camel') p.ell(cx, F.by - F.bh, 3.6, 3, 2);
      p.ell(cx, F.by, F.bw, F.bh, 2);
      if (k === 'deer' || k === 'elk') p.ell(cx, F.by + 1.5, F.bw * 0.5, F.bh * 0.55, 3); // the pale rump
      F.fx.forEach((x, i) => leg(p, x, F.top, F.bot - (step && i === 0 ? 2 : 0)));
      if (k === 'yak') for (let x = Math.ceil(cx - F.bw); x < cx + F.bw; x++) p.rect(x, F.by, 1, F.bh + 1 + ((x * 5) % 3), 2);
      p.outline(1);
      if (k === 'horse') { p.rect(cx - 1, F.by - 1, 2, 9, 1); p.px(cx - 1, F.by + 8, 1); } // the tail
      else if (k === 'yak') { p.ell(cx, F.by + 1.5, 2, 3.4, 1); p.ell(cx, F.by + 1.5, 1.2, 2.6, 2); } // the bushy tail
      else if (k === 'camel' || k === 'buffalo') { p.line(cx, F.by - 2, cx, F.by + 3, 1); p.rect(cx - 1, F.by + 3, 2, 2, 1); }
      else p.ell(cx, F.by - 1, 1, 1.4, k === 'deer' ? 3 : 2);
      if (k === 'horse') p.line(cx, hy - 2, cx, hy + 3, 1); // the mane
      for (const x of F.fx) p.rect(x, F.bot - (step && x === F.fx[0] ? 2 : 0) - 1, F.lw, 1, 1);
    }, w, h);
  }
  // the elk's antlers from the front sit over the rider (who sits behind the head)
  if (k === 'elk') P('mt_elk_fa', (p) => { for (const [x0, y0, x1, y1] of ANT(cx, F.hy - F.hry + 1)) p.line(x0, y0, x1, y1, 3); p.outline(1); }, w, h);
}
for (const pose of M.POSES) G.SPR['mt_ghorse_' + pose] = G.SPR['mt_bhorse_' + pose] = G.SPR['mt_horse_' + pose];
// a sweat drop over an uneasy animal
P('mt_sweat', (p) => { p.px(2, 1, 2); p.rect(2, 2, 1, 1, 2); p.ell(2.5, 4.2, 1.5, 1.6, 2); p.px(2, 4, 3); p.outline(1); }, 6, 8); // 6 x 8 so Blocky's 3 x 4 drop fits

// ---------- the rider: the top of the hero, astride ----------
const D = (n, r) => G.defSprite(n, r);
D('rider_s', `
.....111111.....
...112222221....
..12222222221...
.1111111111111..
....13333331....
....13333131....
....13333331....
.....133331.....
....12222211....
...1222222131...
...1212222131...
....1222221.....
.....12221......
.....1111.......`);
D('rider_f', `
.....111111.....
...1122222211...
..122222222221..
.11111111111111.
...1333333331...
...1313333131...
...1333333331...
....11333311....
...1122222211...
..132122221231..
..131222222131..
.11222222222211.
.121........121.
.111........111.`);
D('rider_b', `
.....111111.....
...1122222211...
..122222222221..
.11111111111111.
...1111111111...
...1111111111...
...1311111131...
....11111111....
...1122222211...
..132222222231..
..131222222131..
.11222222222211.
.121........121.
.111........111.`);
M.RIDER = { s: 'rider_s', f: 'rider_f', b: 'rider_b' };
M.HIP = 11; // the rider sprite's row that sits on the animal's back

// ---------- Blocky: the riding poses made from the Classic sprites (two colours: coat and light) ----------
const B = HH.blocky;
if (B) {
  const auto = (name, thin) => { // thin: a cell with any light pixel is light (thin horns would vanish)
    const s = G.SPR[name], rows = [];
    for (let y = 0; y < s.h; y += 2) {
      let row = '';
      for (let x = 0; x < s.w; x += 2) {
        let on = 0, light = 0;
        for (let k = 0; k < 4; k++) { const xx = x + (k & 1), yy = y + (k >> 1); const v = xx < s.w && yy < s.h ? s.idx[yy * s.w + xx] : 0; if (v) on++; if (v === 3) light++; }
        row += on < 2 ? (thin && light ? '2' : '.') : light >= (thin ? 1 : 2) ? '2' : '1';
      }
      rows.push(row);
    }
    return rows;
  };
  const THIN = { yak: 1, buffalo: 1 };
  for (const k of Object.keys(M.KINDS)) for (const pose of ['ga', 'gb', 'r', 'f0', 'f1', 'b0', 'b1']) B.ART['mt_' + k + '_' + pose] = auto('mt_' + k + '_' + pose, THIN[k]);
  // the mount-only animals' critter frames come from their Classic sprites too
  const COLS = { camel: ['tan', 'white'], yak: ['dbrown', 'white'], buffalo: ['dgray', 'lgray'] };
  for (const k of ['camel', 'yak', 'buffalo']) {
    for (let f = 0; f < 3; f++) { B.ART['an_' + k + f] = auto('an_' + k + f, THIN[k]); B.FIXED['an_' + k + f] = COLS[k]; }
    for (const pose of M.POSES) B.FIXED['mt_' + k + '_' + pose] = COLS[k];
  }
  B.ART.mt_elk_fa = auto('mt_elk_fa');
  for (const k of Object.keys(B.FIXED)) if (k.startsWith('an_elk')) for (const pose of ['ga', 'gb', 'r', 'f0', 'f1', 'b0', 'b1', 'fa']) B.FIXED['mt_elk_' + pose] = B.FIXED[k];
  B.FIXED.mt_elk_fa = ['tan', 'tan'];
  for (const pose of M.POSES) { B.ART['mt_ghorse_' + pose] = B.ART['mt_bhorse_' + pose] = B.ART['mt_horse_' + pose]; B.FIXED['mt_horse_' + pose] = ['tan', 'white']; B.FIXED['mt_ghorse_' + pose] = ['lgray', 'white']; B.FIXED['mt_bhorse_' + pose] = ['black', 'lgray']; }
  for (let f = 0; f < 3; f++) { B.ART['an_bhorse' + f] = B.ART['an_horse' + f]; B.FIXED['an_bhorse' + f] = ['black', 'lgray']; }
  B.ART.mt_sweat = ['.1.', '111', '111', '.1.'];
  B.FIXED.mt_sweat = ['lblue', 'white'];
  B.ART.rider_s = ['...111..', '..11111.', '..111.1.', '...111..', '..1111..', '..11111.', '...11...'];
  B.ART.rider_f = ['..1111..', '.111111.', '.1.11.1.', '..1111..', '.111111.', '1.1111.1', '1......1'];
  B.ART.rider_b = ['..1111..', '.111111.', '.111111.', '..1111..', '.111111.', '1.1111.1', '1......1'];
}
})(globalThis.HH = globalThis.HH || {});

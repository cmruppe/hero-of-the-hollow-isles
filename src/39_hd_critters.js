// Modern and Ultra: the critters painted by hand (round shapes, soft fur gradients, big shiny eyes
// and a blush), one painter per Classic sprite (26_critters_art.js), in the sprite's own pixel size.
(function (HH) {
'use strict';
const IC = HH.hdicons;
if (!IC || !IC.PAINT) return;
const TAU = Math.PI * 2;
const css = (c, a) => a === undefined ? `rgb(${c.map(Math.round).join(',')})` : `rgba(${c.map(Math.round).join(',')},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lit = (c, t) => mix(c, [255, 255, 255], t);
const dim = (c, t) => mix(c, [0, 0, 0], t);

// a soft furry shape: lit from the top left, a darker rim
function fur(g, path, c, o) {
  o = o || {};
  path(g);
  const [x0, y0, x1, y1] = o.grad || [0, 0, 0, 16];
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, css(lit(c, o.hi === undefined ? 0.3 : o.hi))); gr.addColorStop(0.55, css(c)); gr.addColorStop(1, css(dim(c, o.lo === undefined ? 0.28 : o.lo)));
  g.fillStyle = gr; g.fill();
  if (o.line !== 0) { g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = o.line || 0.5; g.strokeStyle = css(o.edge || dim(c, 0.6), 0.9); path(g); g.stroke(); }
}
const ell = (x, y, rx, ry, rot) => (g) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); };
const poly = (pts) => (g) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const stroke = (g, pts, col, w) => { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
// a big shiny eye, or a happy closed one
function eye(g, x, y, r, happy) {
  if (happy) { stroke(g, [[x - r, y + r * 0.2], [x, y - r * 0.7], [x + r, y + r * 0.2]], '#1a1420', r * 0.55); return; }
  g.fillStyle = '#1a1420'; g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, TAU); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + r * 0.25, y - r * 0.35, r * 0.36, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - r * 0.25, y + r * 0.4, r * 0.16, 0, TAU); g.fill();
}
const blush = (g, x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,120,140,0.55)'); gr.addColorStop(1, 'rgba(255,120,140,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const nose = (g, x, y, r) => { g.fillStyle = '#3a2028'; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, 0, TAU); g.fill(); };
const shadow = (g, x, y, rx) => { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x, y, rx, rx * 0.28, 0, 0, TAU); g.fill(); };
// draw in the sprite's own pixels (the painter's space is 16 x 16, stretched to the sprite)
const space = (g, w, h) => g.scale(16 / w, 16 / h);
const leg = (g, x, y0, y1, c, w) => { stroke(g, [[x, y0], [x, y1]], css(dim(c, 0.55)), w + 0.6); stroke(g, [[x, y0], [x, y1 - 0.1]], css(c), w); };

// the legs of a big animal in a pose: 0-2 standing or a step (the x's given), ga and gb a gallop
// (reaching out, gathered under), r the forelegs tucked up to rear (M3, 27_mounts_art.js)
function legsHD(g, xs, top, bot, c, w, pose, hoof) {
  xs.forEach((x, i) => {
    const front = i >= 2, tuck = pose === 'r' && front;
    const dx = pose === 'ga' ? (front ? 4 : -4) : pose === 'gb' ? (front ? -2 : 3) : 0;
    const pts = tuck ? [[x, top], [x + 3, top + 3], [x + 5, top + 1]] : [[x, top], [x + dx, bot]];
    stroke(g, pts, css(dim(c.m, 0.55)), w + 0.6); stroke(g, pts, css(c.m), w);
    if (hoof && !tuck) { const L = Math.hypot(dx, bot - top), ux = dx / L, uy = (bot - top) / L; stroke(g, [[x + dx - ux * 1.2, bot - uy * 1.2], [x + dx + ux * 0.1, bot + uy * 0.1]], css(dim(c.d, 0.2)), hoof); }
  });
}
const P = {};
// ---------- cat ----------
const cat = (f) => (g, c) => {
  shadow(g, 8, 15.2, 5);
  const tail = f === 2 ? [[4.4, 10], [3, 7], [3.4, 4], [4.6, 3.4]] : f === 1 ? [[4.4, 10.4], [2.4, 9], [2, 6.6]] : [[4.4, 10.6], [2.2, 9.6], [1.4, 7.4]];
  stroke(g, tail, css(dim(c.m, 0.55)), 2.1); stroke(g, tail, css(c.m), 1.4);
  const legs = f === 1 ? [5, 7, 9.4, 11] : [4.6, 6.4, 9.6, 10.8];
  for (const x of legs) leg(g, x, 11.5, 14.6, c.m, 1.2);
  fur(g, ell(7.8, 11, 4.4, 2.7), c.m, { grad: [0, 8, 0, 14] });
  fur(g, ell(8, 12.4, 2.8, 1.1), c.l, { line: 0 });
  fur(g, poly([[9.6, 6.6], [9.8, 3.2], [11.6, 5.4]]), c.m, { grad: [0, 3, 0, 7] }); // ears
  fur(g, poly([[12.2, 5.2], [14, 3.2], [14.2, 6.8]]), c.m, { grad: [0, 3, 0, 7] });
  fur(g, poly([[10.4, 5.6], [10.5, 4.3], [11.3, 5.3]]), [255, 170, 180], { line: 0 });
  fur(g, ell(12, 7.8, 3.2, 2.9), c.m, { grad: [0, 5, 0, 11] });
  fur(g, ell(13, 9, 1.7, 1.1), c.l, { line: 0 });
  eye(g, 12.6, 7.4, 0.95, f === 2); blush(g, 11.4, 8.8, 1.1);
  nose(g, 14.6, 8.4, 0.38);
  g.strokeStyle = 'rgba(40,30,30,0.5)'; g.lineWidth = 0.2; for (const dy of [-0.3, 0.4]) { g.beginPath(); g.moveTo(14, 9 + dy); g.lineTo(15.8, 8.7 + dy * 2); g.stroke(); }
};
// ---------- dog ----------
const dog = (f) => (g, c) => {
  shadow(g, 8, 15.2, 5.4);
  const tail = f === 2 ? [[4, 9.6], [2.4, 6.4], [3.2, 4.4]] : [[4, 9.8], [2, 8 + f], [1.4, 7 + f]];
  stroke(g, tail, css(dim(c.m, 0.55)), 2); stroke(g, tail, css(c.m), 1.3);
  const legs = f === 1 ? [4.6, 6.4, 9.6, 11.4] : [4.4, 5.8, 10, 11.4];
  for (const x of legs) leg(g, x, 11.4, 14.6, c.m, 1.4);
  fur(g, ell(7.8, 10.6, 4.6, 2.8), c.m, { grad: [0, 8, 0, 14] });
  fur(g, ell(8.4, 12, 3, 1.1), c.l, { line: 0 });
  fur(g, ell(12, 7, 3.2, 3), c.m, { grad: [0, 4, 0, 10] });
  fur(g, ell(14, 8.2, 1.9, 1.4), c.l, { grad: [0, 7, 0, 10] }); // muzzle
  nose(g, 15.4, 7.7, 0.55);
  fur(g, ell(10.4, 7.2, 1.2, 2.4, 0.25), dim(c.m, 0.25), { grad: [0, 5, 0, 10] }); // floppy ear
  eye(g, 12.8, 6.3, 0.95, f === 2); blush(g, 12.6, 8.4, 1.1);
  if (f === 2) { fur(g, ell(14.2, 9.8, 0.7, 1, 0.3), [240, 110, 130], { line: 0.25 }); }
};
// ---------- rabbit ----------
const rabbit = (f) => (g, c) => {
  const up = f === 1 ? 2 : 0;
  shadow(g, 7.5, 15.2, 4.2 - up * 0.5);
  fur(g, ell(9.2, 4.8 - up, 0.95, 3, -0.08), c.m, { grad: [0, 1, 0, 8] }); fur(g, ell(9.3, 5 - up, 0.45, 2.2, -0.08), [255, 180, 190], { line: 0 });
  fur(g, ell(11.2, 4.8 - up, 0.95, 3, 0.12), c.m, { grad: [0, 1, 0, 8] }); fur(g, ell(11.2, 5 - up, 0.45, 2.2, 0.12), [255, 180, 190], { line: 0 });
  if (f === 1) { fur(g, ell(5, 12.3, 1.8, 0.8, 0.4), c.m, { line: 0.4 }); fur(g, ell(9.6, 11.8, 0.9, 1, 0), c.m, { line: 0.4 }); }
  else { fur(g, ell(6.2, 14.2, 2, 0.8), c.m, { line: 0.4 }); fur(g, ell(9.8, 14, 1.1, 0.7), c.m, { line: 0.4 }); }
  fur(g, ell(7.2, 11.4 - up, 4, 3), c.m, { grad: [0, 8 - up, 0, 15 - up] });
  fur(g, ell(3.4, 11 - up, 1.5, 1.5), c.l, { grad: [0, 9, 0, 13], line: 0.35 }); // the tail puff
  fur(g, ell(10.6, 8.6 - up, 2.8, 2.6), c.m, { grad: [0, 6 - up, 0, 11 - up] });
  fur(g, ell(11.8, 9.6 - up, 1.4, 1), c.l, { line: 0 });
  eye(g, 11.2, 8.2 - up, 0.85, f === 2); blush(g, 10.4, 9.6 - up, 1);
  nose(g, 13.2, 9 - up, 0.35);
};
// ---------- squirrel ----------
const squirrel = (f) => (g, c) => {
  const up = f === 1 ? 1 : 0;
  shadow(g, 8.5, 15.2, 4);
  fur(g, (g) => { g.beginPath(); g.moveTo(6.8, 13); g.bezierCurveTo(1, 13 - up, 0.4, 7 - up, 2.6, 3.4 - up); g.bezierCurveTo(4.6, 0.8 - up, 7.6, 2.6 - up, 6.4, 5 - up); g.bezierCurveTo(4.4, 6.6 - up, 5, 10, 7.6, 11.4); g.closePath(); }, c.m, { grad: [0, 1, 0, 13] });
  stroke(g, [[3.2, 4.4 - up], [2.6, 7 - up], [4, 10.4]], css(lit(c.m, 0.35), 0.8), 0.7);
  fur(g, ell(8.8, 11.6, 2.8, 2.8), c.m, { grad: [0, 9, 0, 15] });
  fur(g, ell(9.4, 12.2, 1.5, 1.8), c.l, { line: 0 });
  fur(g, ell(7.6, 14.4, 1.3, 0.6), c.m, { line: 0.35 }); fur(g, ell(10.6, 14.4, 1.3, 0.6), c.m, { line: 0.35 });
  fur(g, ell(11, 11.2, 0.7, 0.9), c.m, { line: 0.3 }); // paws held up
  fur(g, ell(9.4, 5, 0.7, 1.3, -0.2), c.m, { grad: [0, 3, 0, 7] });
  fur(g, ell(10.8, 7.8, 2.5, 2.3), c.m, { grad: [0, 5, 0, 10] });
  fur(g, ell(12, 8.8, 1.3, 0.9), c.l, { line: 0 });
  eye(g, 11.2, 7.3, 0.8, f === 2); blush(g, 10.2, 8.6, 0.9);
  nose(g, 13.2, 8.1, 0.3);
};
// ---------- songbird ----------
const bird = (f) => (g, c) => {
  const peck = f === 1 ? 1.6 : 0;
  shadow(g, 7.5, 15, 3);
  stroke(g, [[7, 13.4], [6.8, 14.8]], '#c08040', 0.4); stroke(g, [[8.2, 13.4], [8.4, 14.8]], '#c08040', 0.4);
  fur(g, poly([[4.6, 11], [1.6, 9.4], [2.2, 11.8]]), dim(c.m, 0.15), { grad: [0, 9, 0, 12] }); // tail
  fur(g, ell(7.2, 11.6, 3.2, 2.3, -0.1), c.m, { grad: [0, 9, 0, 14] });
  fur(g, ell(8, 12.4, 2, 1.3), c.l, { grad: [0, 11, 0, 14], line: 0 });
  fur(g, ell(6.4, 11, 2, 1.1, -0.3), dim(c.m, 0.15), { line: 0.3 }); // wing
  fur(g, ell(9.8, 9 + peck, 2, 1.9), c.m, { grad: [0, 7, 0, 11] });
  fur(g, poly([[11.4, 8.6 + peck], [13.2, 9.2 + peck], [11.4, 9.8 + peck]]), [240, 180, 70], { line: 0.25 });
  eye(g, 10.4, 8.6 + peck, 0.6, f === 2); blush(g, 9.8, 9.6 + peck, 0.7);
};
// ---------- deer (24 x 24) ----------
const deer = (f) => (g, c) => { space(g, 24, 24); shadow(g, 11, 22.4, 7.5); deerBody(g, c, f); };
const deerBody = (g, c, f) => {
  legsHD(g, f === 1 ? [6.4, 8.6, 13.4, 15.6] : [5.6, 7.6, 14, 15.8], 15, 21.5, c, 1.3, f, 0);
  fur(g, ell(10.5, 13.2, 6.6, 3.6), c.m, { grad: [0, 10, 0, 17] });
  fur(g, ell(11, 15, 4.6, 1.4), c.l, { line: 0 });
  fur(g, ell(4.4, 11.6, 1.2, 1.4, -0.4), c.l, { line: 0.35 }); // tail
  g.fillStyle = css(lit(c.l, 0.3), 0.9); for (const [x, y] of [[8, 11.6], [10.6, 11.2], [13, 12], [9.4, 13.4], [12, 13.6]]) { g.beginPath(); g.arc(x, y, 0.55, 0, TAU); g.fill(); }
  fur(g, poly([[13.6, 12], [15, 6.4], [18, 7], [17.4, 12.6]]), c.m, { grad: [0, 6, 0, 13] }); // neck
  fur(g, ell(15.4, 4.4, 1.8, 0.9, -0.4), c.m, { line: 0.35 }); fur(g, ell(15.5, 4.4, 1, 0.45, -0.4), [255, 190, 190], { line: 0 });
  fur(g, ell(18.2, 6.6, 3.2, 2.6, 0.15), c.m, { grad: [0, 4, 0, 10] });
  fur(g, ell(20.6, 7.6, 1.6, 1.1), c.l, { line: 0 });
  eye(g, 18.6, 6, 1, f === 2); blush(g, 17.6, 7.6, 1.1);
  nose(g, 21.8, 7.2, 0.45);
};
// ---------- horse (32 x 24) ----------
const horse = (f) => (g, c) => { space(g, 32, 24); shadow(g, 15, 22.4, 11); horseBody(g, c, f); };
const horseBody = (g, c, f) => {
  const run = f === 'ga' || f === 'gb';
  const tail = run ? [[6, 10], [3, 11.4], [0.8, 13]] : [[6, 10], [3.6, 13], [3.8, 17]];
  stroke(g, tail, css(dim(c.d, 0.1)), 2.4); stroke(g, tail.map(([x, y]) => [x + 0.4, y + 0.3]), css(lit(c.d, 0.25)), 1); // tail
  legsHD(g, f === 1 ? [8.6, 11, 19, 21.6] : [7.8, 10, 19.8, 22], 14, 21.4, c, 2.4, f, 2.8);
  fur(g, ell(14.6, 12, 9.4, 4.6), c.m, { grad: [0, 7, 0, 17] });
  fur(g, ell(15, 14.2, 6.8, 1.6), c.l, { line: 0 });
  fur(g, poly([[20.6, 11], [22, 3.6], [26, 3.4], [25.6, 11.8]]), c.m, { grad: [0, 3, 0, 12] }); // neck
  fur(g, ell(26.8, 5.2, 4.2, 3.1, 0.2), c.m, { grad: [0, 2, 0, 9] });
  fur(g, ell(29.6, 7, 2.2, 1.8), c.l, { line: 0.3 });
  fur(g, ell(24.2, 1.8, 0.7, 1.3, 0.3), c.m, { line: 0.35 }); // ear
  stroke(g, [[22.6, 2.6], [21.4, 6], [20.8, 10]], css(c.d), 1.6); stroke(g, [[23.4, 2.2], [22.4, 5.4]], css(lit(c.d, 0.3)), 0.6); // mane
  eye(g, 26.6, 4.4, 1.2, f === 2); blush(g, 26, 6.8, 1.3);
  g.fillStyle = '#3a2028'; g.beginPath(); g.arc(30.8, 6.8, 0.4, 0, TAU); g.fill();
  if (f === 'r') { g.fillStyle = '#5a2830'; g.beginPath(); g.ellipse(30, 8.2, 0.9, 0.6, 0, 0, TAU); g.fill(); } // a whinny
};
// ---------- duck ----------
const duck = (f) => (g, c) => {
  const dip = f === 1 ? 1 : 0;
  shadow(g, 7.5, 15, 4.6);
  stroke(g, [[6.4, 13.4], [6.2, 14.8]], css(c.l), 0.6); stroke(g, [[8.4, 13.4], [8.6, 14.8]], css(c.l), 0.6);
  fur(g, poly([[3.6, 10.6], [1.4, 8.6], [2.4, 11.6]]), c.m, { grad: [0, 8, 0, 12] }); // tail tuft
  fur(g, ell(7.2, 11.4, 4.6, 2.8), c.m, { grad: [0, 8, 0, 15] });
  fur(g, ell(6.4, 10.8, 2.8, 1.5, -0.15), dim(c.m, 0.12), { line: 0.35 }); // wing
  fur(g, ell(10.6, 7.6 + dip, 2.6, 2.4), c.m, { grad: [0, 5, 0, 10] });
  fur(g, ell(13.4, 8.4 + dip, 1.7, 0.85, 0.1), c.l, { line: 0.3 }); // bill
  eye(g, 11.2, 7 + dip, 0.75, f === 2); blush(g, 10.4, 8.4 + dip, 0.9);
};
// ---------- frog ----------
const frog = (f) => (g, c) => {
  const up = f === 1 ? 2 : 0;
  shadow(g, 8, 15.2, 4.6 - up * 0.6);
  if (f === 1) { stroke(g, [[4, 12], [2.4, 14.6]], css(c.m), 1.3); stroke(g, [[12, 12], [13.6, 14.6]], css(c.m), 1.3); }
  else { fur(g, ell(3.4, 13.8, 1.9, 1), c.m, { line: 0.35 }); fur(g, ell(12.6, 13.8, 1.9, 1), c.m, { line: 0.35 }); }
  fur(g, ell(8, 11.4 - up, 4.8, 3.2), c.m, { grad: [0, 8 - up, 0, 15 - up] });
  fur(g, ell(8, 12.6 - up, 3.2, 1.6), c.l, { line: 0 });
  fur(g, ell(5.6, 8 - up, 2, 1.9), c.m, { grad: [0, 6 - up, 0, 10 - up] }); fur(g, ell(10.4, 8 - up, 2, 1.9), c.m, { grad: [0, 6 - up, 0, 10 - up] });
  eye(g, 5.6, 7.9 - up, 0.95, f === 2); eye(g, 10.4, 7.9 - up, 0.95, f === 2);
  stroke(g, [[6.2, 11 - up], [8, 11.8 - up], [9.8, 11 - up]], 'rgba(30,50,20,0.8)', 0.35); // the smile
  blush(g, 4.8, 10.6 - up, 0.9); blush(g, 11.2, 10.6 - up, 0.9);
};
// ---------- turtle ----------
const turtle = (f) => (g, c) => {
  const head = f === 1 ? 0.8 : 0;
  shadow(g, 8, 15, 5.4);
  for (const [x, y] of [[4, 13.6], [10.8, 13.6]]) fur(g, ell(x, y, 1.3, 1.1), c.l, { line: 0.35 });
  fur(g, ell(2.4, 12, 0.9, 0.5), c.l, { line: 0.3 });
  fur(g, ell(12.8 + head, 10.2, 2.2, 2), c.l, { grad: [0, 8, 0, 12] });
  fur(g, (g) => { g.beginPath(); g.ellipse(7.6, 11.6, 5.2, 3.8, 0, Math.PI, TAU); g.closePath(); }, c.m, { grad: [0, 7.8, 0, 12] });
  fur(g, ell(7.6, 12, 5.4, 0.9), dim(c.m, 0.2), { line: 0.3 });
  g.strokeStyle = css(dim(c.m, 0.45), 0.8); g.lineWidth = 0.35;
  g.beginPath(); g.moveTo(5, 11.4); g.lineTo(6.2, 9.2); g.lineTo(9, 9.2); g.lineTo(10.2, 11.4); g.moveTo(7.6, 9.2); g.lineTo(7.6, 8); g.stroke();
  eye(g, 13.4 + head, 9.6, 0.7, f === 2); blush(g, 12.8 + head, 11, 0.7);
};
// ---------- lizard ----------
const lizard = (f) => (g, c) => {
  const w = f === 1 ? 0.8 : 0;
  shadow(g, 7.5, 14.6, 5);
  stroke(g, [[5, 11.4], [2.6, 12 + w], [0.8, 11 - w]], css(dim(c.m, 0.4)), 1.5); stroke(g, [[5, 11.4], [2.6, 12 + w], [0.8, 11 - w]], css(c.m), 1);
  for (const [x, dy] of [[5.4, -w], [9.6, w]]) { stroke(g, [[x, 12], [x - 0.6, 13.6 + dy]], css(dim(c.m, 0.4)), 1.1); stroke(g, [[x + 1, 12], [x + 1.6, 13.6 - dy]], css(dim(c.m, 0.4)), 1.1); }
  fur(g, ell(7.8, 11.2, 3.8, 1.8), c.m, { grad: [0, 9, 0, 13] });
  g.fillStyle = css(c.l, 0.9); for (const x of [6.4, 8, 9.6]) { g.beginPath(); g.arc(x, 10.6, 0.4, 0, TAU); g.fill(); }
  fur(g, ell(12, 10.4, 2.4, 1.7), c.m, { grad: [0, 8.6, 0, 12] });
  eye(g, 12.6, 9.8, 0.7, f === 2); blush(g, 12, 11, 0.7);
};
// ---------- fennec ----------
const fennec = (f) => (g, c) => {
  shadow(g, 8, 15.2, 5);
  const tail = f === 2 ? [[4.4, 10], [2.6, 7], [2.8, 5]] : [[4.4, 11], [2.2, 10 + f * 0.5], [1.4, 8.6 + f]];
  stroke(g, tail, css(dim(c.m, 0.5)), 2.4); stroke(g, tail, css(c.m), 1.8); fur(g, ell(tail[2][0], tail[2][1], 0.9, 0.9), c.l, { line: 0.3 });
  const legs = f === 1 ? [5, 7, 9.4, 11] : [4.6, 6.4, 9.6, 10.8];
  for (const x of legs) leg(g, x, 11.8, 14.6, c.m, 1);
  fur(g, ell(7.8, 11.2, 4, 2.4), c.m, { grad: [0, 9, 0, 14] });
  fur(g, ell(8, 12.2, 2.6, 1), c.l, { line: 0 });
  for (const [x, lean] of [[9.8, -1.6], [12.8, 1.4]]) { fur(g, poly([[x - 1.6, 7.4], [x + lean, 1.2], [x + 1.6, 7.4]]), c.m, { grad: [0, 1, 0, 8] }); fur(g, poly([[x - 0.8, 6.8], [x + lean * 0.8, 2.6], [x + 0.8, 6.8]]), [255, 190, 190], { line: 0 }); }
  fur(g, ell(11.4, 8.4, 2.8, 2.4), c.m, { grad: [0, 6, 0, 11] });
  fur(g, ell(13, 9.4, 1.8, 1), c.l, { line: 0 });
  eye(g, 12, 8, 0.9, f === 2); blush(g, 11, 9.4, 1);
  nose(g, 14.7, 9.2, 0.35);
};
// ---------- goat (24 x 24) ----------
const goat = (f) => (g, c) => {
  space(g, 24, 24);
  shadow(g, 10.5, 21.6, 7);
  const legs = f === 1 ? [6.4, 8.4, 12.4, 14.4] : [5.6, 7.6, 13, 14.6];
  for (const x of legs) { leg(g, x, 15, 20.6, c.m, 1.3); stroke(g, [[x, 20.2], [x, 21]], css(dim(c.d, 0.1)), 1.5); }
  fur(g, ell(10.2, 13, 6.2, 3.6), c.m, { grad: [0, 9, 0, 17] });
  fur(g, ell(4.2, 11, 1, 1.2, -0.5), c.m, { line: 0.35 });
  fur(g, poly([[13.6, 12], [14.8, 7], [17.6, 7.4], [17, 12.6]]), c.m, { grad: [0, 6, 0, 13] });
  stroke(g, [[15.6, 6.2], [14.4, 3.8], [13, 3.4]], css(dim(c.l, 0.3)), 1.1); stroke(g, [[16.8, 6], [16.4, 3.2], [15.2, 2.4]], css(c.l), 1.1); // horns
  fur(g, ell(17.8, 7.6, 3, 2.4, 0.15), c.m, { grad: [0, 5, 0, 10] });
  fur(g, poly([[18.4, 9.6], [19.6, 9.6], [19, 12.4]]), c.m, { line: 0.3 }); // beard
  fur(g, ell(15.6, 6.6, 1.5, 0.7, 0.5), c.m, { line: 0.3 });
  eye(g, 18.2, 7, 0.95, f === 2); blush(g, 17.4, 8.6, 1);
  nose(g, 20.6, 8, 0.4);
};
// ---------- marmot ----------
const marmot = (f) => (g, c) => {
  const up = f === 1 ? 1 : 0;
  shadow(g, 8, 15.2, 4.4);
  fur(g, ell(5.8, 14.2, 1.5, 0.7), c.m, { line: 0.35 }); fur(g, ell(10.6, 14.2, 1.5, 0.7), c.m, { line: 0.35 });
  fur(g, ell(8, 11.2 - up, 3.8, 3.6), c.m, { grad: [0, 7 - up, 0, 15] });
  fur(g, ell(8.2, 12 - up, 2.4, 2.4), c.l, { line: 0 });
  fur(g, ell(6, 10.4 - up, 0.8, 0.9), c.m, { line: 0.3 }); fur(g, ell(10.2, 10.4 - up, 0.8, 0.9), c.m, { line: 0.3 }); // paws
  fur(g, ell(6.6, 4.6 - up, 0.8, 0.7), c.m, { line: 0.3 }); fur(g, ell(11.2, 4.6 - up, 0.8, 0.7), c.m, { line: 0.3 });
  fur(g, ell(8.9, 6.6 - up, 2.8, 2.5), c.m, { grad: [0, 4 - up, 0, 9 - up] });
  fur(g, ell(8.9, 7.6 - up, 1.6, 1.1), c.l, { line: 0 });
  eye(g, 7.8, 6.2 - up, 0.7, f === 2); eye(g, 10, 6.2 - up, 0.7, f === 2);
  nose(g, 8.9, 7.4 - up, 0.35); blush(g, 6.8, 7.6 - up, 0.7); blush(g, 11, 7.6 - up, 0.7);
};
// ---------- elk (32 x 32) ----------
const elk = (f) => (g, c) => { space(g, 32, 32); shadow(g, 14.5, 30.2, 10); elkBody(g, c, f); };
const elkBody = (g, c, f) => {
  legsHD(g, f === 1 ? [8.6, 10.8, 18.6, 20.8] : [7.8, 10, 19.4, 21.6], 21.5, 29.6, c, 2, f, 2.4);
  fur(g, ell(14.4, 19.4, 9.4, 4.8), c.m, { grad: [0, 14, 0, 24] });
  fur(g, ell(5.4, 17.4, 1.3, 1.3), c.l, { line: 0.35 });
  fur(g, ell(14.6, 21.2, 6.6, 1.6), c.l, { line: 0 });
  fur(g, poly([[19.4, 18], [20.6, 10.6], [25, 10.4], [24.6, 19]]), dim(c.m, 0.2), { grad: [0, 10, 0, 19] }); // the darker ruff
  const ant = [[[23.6, 8.6], [21.4, 4.6], [19, 2.4]], [[21.8, 5.6], [18.8, 5.4]], [[21, 4], [21.8, 1.2]], [[25.6, 8.4], [27.6, 4.6], [30.4, 2.6]], [[27.2, 5.6], [30.4, 5.8]], [[28, 4], [27.4, 1]]];
  for (const a of ant) { stroke(g, a, css(dim(c.l, 0.45)), 1.3); stroke(g, a, css(c.l), 0.8); }
  fur(g, ell(25.8, 10.6, 3.6, 2.6, 0.2), c.m, { grad: [0, 8, 0, 13] });
  fur(g, ell(28.4, 11.6, 1.8, 1.4), c.l, { line: 0.3 });
  fur(g, ell(22.6, 8.6, 1.4, 0.7, -0.4), c.m, { line: 0.3 });
  eye(g, 25.6, 9.8, 1.05, f === 2); blush(g, 24.8, 11.6, 1.2);
  nose(g, 29.8, 11.4, 0.45);
};
// ---------- owl ----------
const owl = (f) => (g, c) => {
  const tilt = f === 1 ? 0.25 : 0;
  shadow(g, 8, 15.4, 4);
  g.save(); g.translate(8, 10); g.rotate(tilt); g.translate(-8, -10);
  fur(g, poly([[4.4, 6.4], [3.6, 3.2], [6.2, 5.2]]), c.m, { grad: [0, 3, 0, 7] }); fur(g, poly([[11.6, 6.4], [12.4, 3.2], [9.8, 5.2]]), c.m, { grad: [0, 3, 0, 7] });
  fur(g, ell(8, 10.2, 4.4, 4.8), c.m, { grad: [0, 5, 0, 15] });
  fur(g, ell(8, 11.8, 2.8, 2.9), lit(c.m, 0.35), { line: 0 });
  g.strokeStyle = css(dim(c.m, 0.3), 0.6); g.lineWidth = 0.3; for (const [x, y] of [[7, 11], [9, 11], [8, 12.6], [6.8, 13.4], [9.2, 13.4]]) { g.beginPath(); g.arc(x, y, 0.5, 0.2, Math.PI - 0.2); g.stroke(); }
  for (const x of [6.1, 9.9]) { g.fillStyle = css(lit(c.m, 0.5)); g.beginPath(); g.arc(x, 8.2, 1.8, 0, TAU); g.fill(); g.fillStyle = css(c.l); g.beginPath(); g.arc(x, 8.2, 1.25, 0, TAU); g.fill(); eye(g, x, 8.2, 0.75, f === 2); }
  fur(g, poly([[7.4, 9.4], [8.6, 9.4], [8, 10.6]]), [230, 170, 60], { line: 0.25 });
  g.restore();
  for (const x of [6.4, 9.6]) fur(g, ell(x, 15, 0.9, 0.5), [230, 170, 60], { line: 0.25 });
};
// ---------- gull ----------
const gull = (f) => (g, c) => {
  const peck = f === 1 ? 1 : 0;
  shadow(g, 7.5, 15.2, 4);
  stroke(g, [[6.4, 13], [6.2, 15]], '#e0a040', 0.5); stroke(g, [[8.2, 13], [8.4, 15]], '#e0a040', 0.5);
  fur(g, ell(7.2, 11, 4.4, 2.6), c.m, { grad: [0, 8, 0, 14] });
  fur(g, (g) => { g.beginPath(); g.moveTo(3, 9.8); g.quadraticCurveTo(6, 8.6, 9.4, 10); g.quadraticCurveTo(6.4, 11.4, 1.4, 10.6); g.closePath(); }, [150, 160, 176], { grad: [0, 8.6, 0, 11.4] }); // grey wing
  fur(g, poly([[1.4, 10.6], [0.4, 9.8], [2.2, 10]]), [60, 64, 74], { line: 0.2 }); // black wingtip
  fur(g, ell(10.8, 8 + peck, 2.4, 2.2), c.m, { grad: [0, 6, 0, 10] });
  fur(g, poly([[12.6, 7.8 + peck], [15.4, 8.4 + peck], [12.6, 9.2 + peck]]), c.l, { line: 0.25 });
  eye(g, 11.4, 7.4 + peck, 0.65, f === 2); blush(g, 10.6, 8.8 + peck, 0.8);
};
// ---------- salamander ----------
const newt = (f) => (g, c) => {
  const w = f === 1 ? 0.8 : 0;
  shadow(g, 7.5, 15, 5);
  stroke(g, [[4.6, 12.2], [2.4, 11.4 - w], [0.6, 10.2]], css(dim(c.m, 0.4)), 1.8); stroke(g, [[4.6, 12.2], [2.4, 11.4 - w], [0.6, 10.2]], css(c.m), 1.2);
  for (const [x, dy] of [[5.4, -w], [9.6, w]]) { fur(g, ell(x - 0.4, 14 + dy * 0.5, 0.8, 0.6), c.m, { line: 0.3 }); fur(g, ell(x + 1.2, 14 - dy * 0.5, 0.8, 0.6), c.m, { line: 0.3 }); }
  fur(g, ell(7.8, 12, 3.8, 1.9), c.m, { grad: [0, 10, 0, 14] });
  g.fillStyle = css(c.l); for (const [x, y] of [[6.2, 11.4], [8.2, 11.2], [9.8, 11.8]]) { g.beginPath(); g.arc(x, y, 0.5, 0, TAU); g.fill(); }
  fur(g, ell(12.2, 11.2, 2.6, 2), c.m, { grad: [0, 9, 0, 13] });
  eye(g, 12.6, 10.4, 0.8, f === 2); blush(g, 11.8, 12, 0.8);
  stroke(g, [[13.2, 12.2], [14.2, 12.4]], 'rgba(60,20,20,0.6)', 0.3);
};
// ---------- camel (32 x 32), met only as a mount ----------
const camel = (f) => (g, c) => { space(g, 32, 32); shadow(g, 13.5, 30.2, 10); camelBody(g, c, f); };
const camelBody = (g, c, f) => {
  stroke(g, [[5.4, 15], [3.6, 20.6]], css(dim(c.m, 0.3)), 1); fur(g, ell(3.4, 21.4, 0.9, 1.2), c.d, { line: 0 }); // tail
  legsHD(g, f === 1 ? [7.4, 10.4, 17.4, 21.4] : [6.6, 9.6, 18.4, 21.4], 19.5, 29.6, c, 1.8, f, 2.4);
  fur(g, ell(13.4, 17, 9.2, 4.4), c.m, { grad: [0, 12, 0, 22] });
  fur(g, ell(13.8, 19.4, 6.4, 1.4), c.l, { line: 0 });
  fur(g, ell(12.4, 13.4, 5.6, 4), c.m, { grad: [0, 9, 0, 17] }); // the hump
  const neck = [[20, 15.4], [23.4, 16.4], [25.6, 13.8], [26.6, 10.6], [27, 8.6]];
  stroke(g, neck, css(dim(c.m, 0.45)), 4.4); stroke(g, neck, css(c.m), 3.6); stroke(g, neck.map(([x, y]) => [x + 0.5, y - 0.4]), css(lit(c.m, 0.2)), 1.2);
  fur(g, ell(25.4, 5.4, 0.7, 1, -0.3), c.m, { line: 0.35 }); // ear
  fur(g, ell(28, 7.4, 3.3, 2.2, 0.12), c.m, { grad: [0, 5, 0, 10] });
  fur(g, ell(30.2, 8.2, 1.6, 1.3), c.l, { line: 0.3 });
  eye(g, 28, 6.6, 0.95, f === 2);
  if (f !== 2) stroke(g, [[27.1, 5.8], [28.9, 5.8]], css(dim(c.m, 0.5)), 0.6); // a sleepy lid
  blush(g, 27.4, 8.4, 1.1); nose(g, 31.2, 7.8, 0.4);
};
// long hair hanging from a body: filled, and edged down the sides and along the hem only (no line across the body)
const hair = (g, pts, col, y0, y1) => { fur(g, poly(pts), col, { grad: [0, y0, 0, y1], hi: 0.1, line: 0 }); stroke(g, pts, css(dim(col, 0.6), 0.9), 0.5); };
// ---------- yak (32 x 28) ----------
const yak = (f) => (g, c) => { space(g, 32, 28); shadow(g, 14.5, 26.4, 10.5); yakBody(g, c, f); };
const yakBody = (g, c, f) => {
  fur(g, ell(3.8, 14.6, 1.8, 3.4, 0.3), dim(c.m, 0.15), { grad: [0, 11, 0, 18] }); // the bushy tail
  legsHD(g, f === 1 ? [8.6, 11, 18.6, 21.6] : [7.8, 10, 19.4, 21.8], 19, 26.6, c, 2.4, f, 2.6);
  fur(g, ell(14.2, 13.6, 9.8, 5.2), c.m, { grad: [0, 8, 0, 19] });
  fur(g, ell(19.4, 10.4, 4.4, 3.4), c.m, { grad: [0, 7, 0, 13] }); // the shoulder hump
  // a hem that sways lower in the middle, rising toward the chest and the rump
  const hem = [[4.6, 13.4]]; for (let x = 5.4, i = 0; x <= 23.4; x += 1.6, i++) { const t = (x - 14.3) / 9.4; hem.push([x, 14 + 6.2 * (1 - 0.5 * t * t) + (i & 1 ? -0.9 : 0.5)]); }
  hem.push([24, 13.4]);
  hair(g, hem, dim(c.m, 0.12), 13, 21); // the long hair hanging low
  for (const x of [8, 11, 14, 17, 20]) stroke(g, [[x, 15], [x - 0.3, 19]], css(dim(c.m, 0.4)), 0.5);
  fur(g, ell(23, 12.6, 3.2, 3.8), c.m, { grad: [0, 9, 0, 16] }); // neck
  for (const h of [[[25, 11.4], [23.4, 8.6], [24.4, 6.2]], [[27.2, 11.4], [28.8, 8.6], [28, 6.2]]]) { stroke(g, h, css(dim(c.l, 0.45)), 1.6); stroke(g, h, css(c.l), 1); }
  fur(g, ell(26.2, 13.8, 3.2, 2.8), c.m, { grad: [0, 11, 0, 17] });
  fur(g, ell(28.4, 14.8, 1.6, 1.4), c.l, { line: 0.3 });
  fur(g, ell(25.6, 11.6, 1.8, 1, 0), dim(c.m, 0.3), { line: 0 }); // the forelock
  fur(g, ell(23.6, 12.8, 1.3, 0.6, 0.3), c.m, { line: 0.35 }); // ear
  eye(g, 26.4, 12.9, 0.95, f === 2); blush(g, 25.6, 14.8, 1.1); nose(g, 29.6, 14.6, 0.4);
};
// ---------- water buffalo (32 x 24) ----------
const buffalo = (f) => (g, c) => { space(g, 32, 24); shadow(g, 15, 22.4, 11); buffaloBody(g, c, f); };
const buffaloBody = (g, c, f) => {
  stroke(g, [[5.4, 10], [3.6, 15.6]], css(dim(c.m, 0.3)), 1); fur(g, ell(3.2, 16.6, 0.9, 1.3), c.d, { line: 0 });
  legsHD(g, f === 1 ? [8.6, 11, 18.6, 21.6] : [7.8, 10, 19.4, 21.8], 15.5, 21.6, c, 2.5, f, 2.6);
  fur(g, ell(14.6, 12, 9.8, 5), c.m, { grad: [0, 7, 0, 17] });
  fur(g, ell(22.8, 10.8, 3.4, 4), c.m, { grad: [0, 7, 0, 15] }); // neck
  fur(g, ell(23.2, 10.4, 1.5, 0.6, -0.2), c.m, { line: 0.35 }); // ear
  fur(g, ell(26.2, 12.4, 3.2, 2.6, 0.2), c.m, { grad: [0, 10, 0, 15] });
  fur(g, ell(28.6, 13.6, 1.8, 1.5), lit(c.m, 0.18), { line: 0.3 });
  const horn = [[25.6, 10.2], [23.2, 7.6], [21.4, 6.4], [20.4, 4.4]];
  stroke(g, horn, css(dim(c.l, 0.5)), 2.4); stroke(g, horn, css(c.l), 1.6);
  for (const t of [0.3, 0.5, 0.7]) { const i = Math.floor(t * 3), u = t * 3 - i, x = horn[i][0] + (horn[i + 1][0] - horn[i][0]) * u, y = horn[i][1] + (horn[i + 1][1] - horn[i][1]) * u; stroke(g, [[x - 0.5, y - 0.5], [x + 0.5, y + 0.5]], css(dim(c.l, 0.3)), 0.35); } // ridges
  eye(g, 26.4, 11.6, 0.95, f === 2); blush(g, 25.4, 13.4, 1.1); nose(g, 30, 13.4, 0.45);
};
P.an_heart = (g, c) => { g.save(); g.translate(8, 8.6); g.beginPath(); g.moveTo(0, 5); g.bezierCurveTo(-7, 0, -5, -6.4, 0, -2.6); g.bezierCurveTo(5, -6.4, 7, 0, 0, 5); g.closePath(); g.fillStyle = '#e8405a'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#7a1830'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-2.6, -1.6, 1.3, 0.9, -0.6, 0, 6.3); g.fill(); g.restore(); };
for (let f = 0; f < 3; f++) Object.assign(P, { ['an_cat' + f]: cat(f), ['an_dog' + f]: dog(f), ['an_rabbit' + f]: rabbit(f), ['an_squirrel' + f]: squirrel(f), ['an_bird' + f]: bird(f), ['an_deer' + f]: deer(f), ['an_horse' + f]: horse(f), ['an_bcat' + f]: cat(f),
  ['an_duck' + f]: duck(f), ['an_bduck' + f]: duck(f), ['an_frog' + f]: frog(f), ['an_turtle' + f]: turtle(f), ['an_lizard' + f]: lizard(f), ['an_fennec' + f]: fennec(f), ['an_goat' + f]: goat(f),
  ['an_marmot' + f]: marmot(f), ['an_elk' + f]: elk(f), ['an_hare' + f]: rabbit(f), ['an_owl' + f]: owl(f), ['an_gull' + f]: gull(f), ['an_newt' + f]: newt(f),
  ['an_bhorse' + f]: horse(f), ['an_camel' + f]: camel(f), ['an_yak' + f]: yak(f), ['an_buffalo' + f]: buffalo(f) });
// ---------- M3: riding poses (27_mounts_art.js) ----------
const MA = HH.mountArt;
if (MA) {
  const BODY = { horse: horseBody, deer: deerBody, elk: elkBody, camel: camelBody, yak: yakBody, buffalo: buffaloBody };
  for (const [k, K] of Object.entries(MA.KINDS)) {
    const [w, h] = K.side, [rw, rh] = K.rear, [px, py] = K.pivot;
    for (const pose of ['ga', 'gb']) P['mt_' + k + '_' + pose] = (g, c) => { space(g, w, h); shadow(g, w * 0.46, h - 1.6, w * 0.34); BODY[k](g, c, pose); };
    // rearing: the forelegs tucked and the whole animal turned up about its hind hooves
    P['mt_' + k + '_r'] = (g, c) => {
      space(g, rw, rh); shadow(g, px + 3, rh - 1.6, w * 0.24);
      g.translate(0, rh - h); g.translate(px, py); g.rotate(-0.5); g.translate(-px, -py);
      BODY[k](g, c, 'r');
    };
    const F = MA.FB[k], [fw, fh] = K.fb, cx = fw / 2, et = F.hy - F.hry, s = fw / 20;
    const legsFB = (g, c, xs, top, bot, near, lift) => xs.forEach((x, i) => {
      const lx = x + F.lw / 2, b = bot - (lift[i] || 0), col = near ? c.m : dim(c.m, 0.18);
      stroke(g, [[lx, top], [lx, b]], css(dim(col, 0.55)), F.lw * 1.15 + 0.6); stroke(g, [[lx, top], [lx, b - 0.1]], css(col), F.lw * 1.15);
      if (k !== 'deer') stroke(g, [[lx, b - 1], [lx, b]], css(dim(c.d, 0.2)), F.lw * 1.3);
    });
    const ears = (g, c, y, back) => {
      if (k === 'horse') for (const d of [-1, 1]) fur(g, ell(cx + d * 2.2, y - 0.4, 0.8, 1.5, d * 0.25), c.m, { line: 0.35 });
      else if (k === 'camel') for (const d of [-1, 1]) fur(g, ell(cx + d * 2.6, y + 0.4, 0.7, 0.9, d * 0.4), c.m, { line: 0.35 });
      else for (const d of [-1, 1]) { const ex = cx + d * (k === 'deer' ? 4 : 4.4); fur(g, ell(ex, y + 1.2, k === 'deer' ? 2.2 : 1.7, k === 'deer' ? 1.1 : 0.9, d * 0.3), c.m, { line: 0.35 }); if (!back) fur(g, ell(ex, y + 1.2, k === 'deer' ? 1.2 : 0.8, 0.5, d * 0.3), [255, 190, 190], { line: 0 }); }
    };
    const antlers = (g, c, y0, far) => {
      for (const d of [-1, 1]) {
        const pts = [[cx + d * 1.6, y0], [cx + d * 7, y0 - 3.4], [cx + d * 10, y0 - 8.4]];
        for (const a of [pts, [[cx + d * 4.8, y0 - 2.2], [cx + d * 5, y0 - 6.4]], [[cx + d * 8, y0 - 5.2], [cx + d * 7.2, y0 - 10]]]) {
          stroke(g, a, css(dim(c.l, far ? 0.6 : 0.45)), 1.4); stroke(g, a, css(far ? dim(c.l, 0.15) : c.l), 0.85);
        }
      }
    };
    // horns: the yak's curl up from the head's top corners, the buffalo's sweep wide and up (far: from behind)
    const horns = (g, c, y, far) => {
      const s2 = far ? 0.8 : 1;
      for (const d of [-1, 1]) {
        const pts = (k === 'yak' ? [[1.6, 0.4], [4.6, -1.6], [5.6, -5]] : [[1.6, 1], [5.6, 0.2], [8.6, -1.8], [9.6, -4.2]]).map(([x, yy]) => [cx + d * x * s2, y + yy * s2 + (far ? 1.2 : 0)]);
        stroke(g, pts, css(dim(c.l, far ? 0.6 : 0.45)), k === 'yak' ? 1.6 : 2.2); stroke(g, pts, css(far ? dim(c.l, 0.15) : c.l), k === 'yak' ? 1 : 1.4);
      }
    };
    const skirt = (g, c) => {
      const pts = [[cx - F.bw + 0.1, F.by - 0.6], [cx - F.bw - 0.3, F.by + F.bh * 0.5]];
      for (let x = cx - F.bw + 0.4, i = 0; x <= cx + F.bw - 0.2; x += 1.5, i++) { const t = (x - cx) / F.bw; pts.push([x + t * 0.6, F.by + (F.bh + 1.8) * (1 - 0.45 * t * t) + (i & 1 ? -0.9 : 0.5)]); }
      pts.push([cx + F.bw + 0.3, F.by + F.bh * 0.5], [cx + F.bw - 0.1, F.by - 0.6]);
      hair(g, pts, dim(c.m, 0.12), F.by - 1, F.by + F.bh + 2);
      for (const x of [cx - 4, cx, cx + 4]) stroke(g, [[x, F.by + 1], [x, F.by + 4.4]], css(dim(c.m, 0.4)), 0.5);
    };
    const hump = (g, c) => fur(g, ell(cx, F.by - F.bh, 3.8, 3.2), c.m, { grad: [0, F.by - F.bh - 3, 0, F.by - F.bh + 3] });
    for (const step of [0, 1]) {
      P['mt_' + k + '_f' + step] = (g, c) => {
        space(g, fw, fh); shadow(g, cx, F.bot - 0.6, F.bw + 1);
        legsFB(g, c, F.hx, F.top, F.hbot, false, [step ? 1 : 0, 0]);
        if (k === 'camel') hump(g, c);
        fur(g, ell(cx, F.by, F.bw, F.bh), c.m, { grad: [0, F.by - F.bh, 0, F.by + F.bh] });
        legsFB(g, c, F.fx, F.top, F.bot, true, [0, step ? 2 : 0]);
        if (k === 'yak') skirt(g, c);
        if (k === 'yak' || k === 'buffalo') horns(g, c, et + 1, false);
        if (k === 'elk') fur(g, ell(cx, F.hy - 2, F.hrx + 2.2, 3.6), dim(c.m, 0.25), { grad: [0, F.hy - 6, 0, F.hy + 2] });
        if (k === 'deer') { g.fillStyle = css(lit(c.l, 0.3), 0.9); for (const [x, y] of [[cx - 3, F.by - 2], [cx + 2.4, F.by - 3], [cx + 3.4, F.by]]) { g.beginPath(); g.arc(x, y, 0.55, 0, TAU); g.fill(); } }
        ears(g, c, et, false);
        fur(g, ell(cx, F.hy, F.hrx, F.hry), c.m, { grad: [0, et, 0, F.hy + F.hry] });
        fur(g, ell(cx, F.hy + F.hry - F.mz, F.hrx * 0.8, F.mz), c.l, { line: 0.3 });
        if (k === 'horse') { stroke(g, [[cx, et - 0.4], [cx - 0.3, et + 2.6]], css(c.d), 1.4); }
        if (k === 'yak') fur(g, ell(cx, et + 0.8, 2.2, 1.1), dim(c.m, 0.3), { line: 0 }); // the forelock
        for (const d of [-1, 1]) eye(g, cx + d * F.hrx * 0.55, F.hy - 1, 0.85 * s + 0.15, false);
        blush(g, cx - F.hrx * 0.7, F.hy + 0.6, 0.9); blush(g, cx + F.hrx * 0.7, F.hy + 0.6, 0.9);
        for (const d of [-1, 1]) nose(g, cx + d * 0.9, F.hy + F.hry - 0.9, 0.32);
      };
      P['mt_' + k + '_b' + step] = (g, c) => {
        space(g, fw, fh); shadow(g, cx, F.bot - 0.6, F.bw + 1);
        const hy = F.by - F.bh - 0.5 - (F.neck || 0);
        if (k === 'elk') antlers(g, c, hy - 1.5, true);
        if (k === 'yak' || k === 'buffalo') horns(g, c, hy - 1, true);
        ears(g, c, hy - 3, true);
        fur(g, poly([[cx - 2, hy + 4 + (F.neck || 0)], [cx - 1.6, hy - 1], [cx + 1.6, hy - 1], [cx + 2, hy + 4 + (F.neck || 0)]]), c.m, { grad: [0, hy - 1, 0, hy + 4] });
        fur(g, ell(cx, hy - 1, F.hrx * 0.8, F.hry * 0.5), c.m, { grad: [0, hy - 3, 0, hy + 1] });
        if (k === 'horse') stroke(g, [[cx, hy - 2.4], [cx, hy + 3]], css(c.d), 1.5);
        legsFB(g, c, F.hx.map((x, i) => x + (i ? -1 : 1)), F.top - 1, F.hbot - 1, false, [0, step ? 1 : 0]);
        if (k === 'camel') hump(g, c);
        fur(g, ell(cx, F.by, F.bw, F.bh), c.m, { grad: [0, F.by - F.bh, 0, F.by + F.bh] });
        if (k === 'deer' || k === 'elk') fur(g, ell(cx, F.by + 1.5, F.bw * 0.5, F.bh * 0.55), c.l, { line: 0 });
        legsFB(g, c, F.fx, F.top, F.bot, true, [step ? 2 : 0, 0]);
        if (k === 'yak') skirt(g, c);
        if (k === 'horse') { const t = [[cx, F.by - 1.4], [cx + 0.3, F.by + 4], [cx - 0.2, F.by + 8.6]]; stroke(g, t, css(dim(c.d, 0.1)), 2.4); stroke(g, t.map(([x, y]) => [x + 0.3, y]), css(lit(c.d, 0.25)), 0.9); }
        else if (k === 'yak') fur(g, ell(cx, F.by + 1, 1.8, 3.2), dim(c.m, 0.3), { grad: [0, F.by - 2, 0, F.by + 4] });
        else if (k === 'camel' || k === 'buffalo') { stroke(g, [[cx, F.by - 2], [cx, F.by + 3]], css(dim(c.m, 0.4)), 0.9); fur(g, ell(cx, F.by + 3.6, 0.9, 1.2), c.d, { line: 0 }); }
        else fur(g, ell(cx, F.by - 1, 1, 1.4), k === 'deer' ? lit(c.l, 0.4) : c.m, { line: 0.3 });
      };
    }
    if (k === 'elk') P.mt_elk_fa = (g, c) => { space(g, fw, fh); antlers(g, c, et + 1, false); };
  }
  for (const pose of MA.POSES) P['mt_ghorse_' + pose] = P['mt_bhorse_' + pose] = P['mt_horse_' + pose];
  P.mt_sweat = (g) => { g.save(); g.scale(16 / 6 * 0.85, 16 / 8 * 0.85); g.beginPath(); g.moveTo(3, 0.4); g.quadraticCurveTo(5.4, 4, 4.6, 5.6); g.arc(3, 5.2, 1.7, 0.2, Math.PI - 0.2); g.quadraticCurveTo(0.6, 4, 3, 0.4); g.closePath(); g.fillStyle = 'rgba(140,200,255,0.92)'; g.fill(); g.strokeStyle = 'rgba(40,90,160,0.9)'; g.lineWidth = 0.4; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(2.4, 4.6, 0.55, 0, TAU); g.fill(); g.restore(); };
}
Object.assign(IC.PAINT, P);
})(globalThis.HH = globalThis.HH || {});

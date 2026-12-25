// Modern and Ultra renderers: hand-painted item icons. The automatic painter turns pixel sprites
// into lit pictures, which works for creatures but leaves small item icons lumpy. These are drawn
// as vector shapes at 4x instead (gradients, rims, gloss), in each item's own palette so tiers keep
// their colours. They replace the sprite wherever the item is drawn on the high-resolution side: the
// HUD, the inventory, shop floors, pickups and the hold-up pose. Classic keeps its pixel art.
(function (HH) {
'use strict';
const IC = HH.hdicons = {};
const TAU = Math.PI * 2;

// ---------- colour helpers ----------
const rgb = (c) => {
  c = String(c);
  if (c[0] === '#') { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; const n = parseInt(c.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : [128, 128, 128];
};
const css = (c, a) => a === undefined ? `rgb(${c.map(Math.round).join(',')})` : `rgba(${c.map(Math.round).join(',')},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lit = (c, t) => mix(c, [255, 255, 255], t);
const dim = (c, t) => mix(c, [0, 0, 0], t);
const WOOD = [150, 100, 58], STEEL = [196, 204, 216], BRASS = [214, 168, 70], PAPER = [236, 222, 186], WAX = [196, 40, 44];

// a path filled with a light-to-dark gradient, then outlined
function body(g, path, c, o) {
  o = o || {};
  const [x0, y0, x1, y1] = o.grad || [3, 2, 13, 14];
  path(g);
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, css(lit(c, o.hi === undefined ? 0.35 : o.hi))); gr.addColorStop(0.5, css(c)); gr.addColorStop(1, css(dim(c, o.lo === undefined ? 0.35 : o.lo)));
  g.fillStyle = gr; g.fill();
  if (o.line !== 0) { g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = o.line || 0.55; g.strokeStyle = css(dim(c, 0.65), 0.95); path(g); g.stroke(); }
}
function gloss(g, x, y, rx, ry, a, rot) {
  g.save(); g.translate(x, y); g.rotate(rot || -0.5);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(255,255,255,${a || 0.75})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.scale(1, ry / rx); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
}
function orb(g, x, y, r, c, o) {
  o = o || {};
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, css(lit(c, 0.55))); gr.addColorStop(0.45, css(c)); gr.addColorStop(1, css(dim(c, 0.5)));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  if (o.line !== 0) { g.lineWidth = o.line || 0.5; g.strokeStyle = css(dim(c, 0.7), 0.9); g.stroke(); }
  if (o.gloss !== false) gloss(g, x - r * 0.38, y - r * 0.42, r * 0.42, r * 0.26, 0.8);
}
// a thick stroke with outline and a highlight along it: wood, rope, metal rods
function rod(g, path, c, w) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = css(dim(c, 0.65)); g.lineWidth = w + 0.9; path(g); g.stroke();
  g.strokeStyle = css(c); g.lineWidth = w; path(g); g.stroke();
  g.save(); g.translate(-w * 0.18, -w * 0.18); g.strokeStyle = css(lit(c, 0.4), 0.8); g.lineWidth = w * 0.3; path(g); g.stroke(); g.restore();
}
function spark(g, x, y, r, c) {
  g.save(); g.translate(x, y);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); gr.addColorStop(0, css(c, 0.6)); gr.addColorStop(1, css(c, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.6, 0, TAU); g.fill();
  g.fillStyle = '#fffbe8'; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i & 1 ? r * 0.3 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  g.closePath(); g.fill(); g.restore();
}
function heartPath(cx, cy, s) {
  return (g) => {
    g.beginPath(); g.moveTo(cx, cy + s * 0.95);
    g.bezierCurveTo(cx - s * 1.5, cy - s * 0.05, cx - s * 0.75, cy - s * 1.2, cx, cy - s * 0.42);
    g.bezierCurveTo(cx + s * 0.75, cy - s * 1.2, cx + s * 1.5, cy - s * 0.05, cx, cy + s * 0.95); g.closePath();
  };
}
const poly = (pts) => (g) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const rrect = (x, y, w, h, r) => (g) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// ---------- the icons, on a 16 x 16 grid. c = { d, m, l }: the palette's dark, main and light ----------
const PAINT = {
  sword(g, c) {
    const blade = poly([[8, 0.6], [9.15, 2.2], [9.15, 10.2], [6.85, 10.2], [6.85, 2.2]]);
    blade(g); const gr = g.createLinearGradient(6.85, 0, 9.15, 0);
    gr.addColorStop(0, css(lit(c.l, 0.7))); gr.addColorStop(0.48, css(lit(c.l, 0.25))); gr.addColorStop(0.52, css(dim(c.l, 0.2))); gr.addColorStop(1, css(dim(c.l, 0.45)));
    g.fillStyle = gr; g.fill(); g.lineWidth = 0.45; g.strokeStyle = css(dim(c.d, 0.4)); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(7.6, 2.4); g.lineTo(7.6, 9.6); g.stroke();
    body(g, rrect(3.4, 10, 9.2, 1.9, 0.8), c.m, { line: 0.45 });
    rod(g, (g) => { g.beginPath(); g.moveTo(8, 12); g.lineTo(8, 13.9); }, dim(c.m, 0.25), 1.3);
    orb(g, 8, 14.6, 1.25, c.m, { line: 0.4 });
  },
  i_boom(g, c) {
    const p = (g) => { g.beginPath(); g.ellipse(8, 13, 6.6, 10.2, 0, Math.PI * 1.06, Math.PI * 1.94); g.ellipse(8, 13, 3.6, 7, 0, Math.PI * 1.9, Math.PI * 1.1, true); g.closePath(); };
    body(g, p, c.m, { grad: [2, 3, 14, 13] });
    g.strokeStyle = css(lit(c.l, 0.3), 0.85); g.lineWidth = 0.35; g.beginPath(); g.ellipse(8, 13, 5.2, 8.7, 0, Math.PI * 1.15, Math.PI * 1.7); g.stroke();
    for (const [x, y] of [[3.2, 8.4], [8, 4], [12.8, 8.4]]) { g.fillStyle = css(c.l); g.beginPath(); g.arc(x, y, 0.65, 0, TAU); g.fill(); }
  },
  bomb(g, c) {
    orb(g, 8, 10, 4.9, c.m, { line: 0.55 });
    body(g, rrect(6.5, 4.1, 3, 2, 0.5), [90, 96, 110], { line: 0.4 });
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 0.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, 4.2); g.quadraticCurveTo(8.6, 1.8, 10.6, 2.2); g.stroke();
    spark(g, 11, 2.1, 1.4, [255, 190, 80]);
  },
  i_bow(g, c) {
    const limb = (g) => { g.beginPath(); g.moveTo(5.2, 1); g.quadraticCurveTo(15.5, 8, 5.2, 15); };
    g.strokeStyle = 'rgba(240,232,210,0.95)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(5.2, 1); g.lineTo(5.2, 15); g.stroke();
    rod(g, limb, c.m, 1.5);
    body(g, rrect(9.1, 6.7, 1.8, 2.6, 0.5), dim(c.m, 0.35), { line: 0.35 });
    for (const y of [1, 15]) { g.fillStyle = css(c.l); g.beginPath(); g.arc(5.3, y, 0.7, 0, TAU); g.fill(); }
  },
  i_arrow(g, c) {
    rod(g, (g) => { g.beginPath(); g.moveTo(8, 4); g.lineTo(8, 13.4); }, c.m, 0.9);
    body(g, poly([[8, 0.5], [10.1, 4.4], [8, 3.8], [5.9, 4.4]]), lit(c.l, 0.1), { line: 0.4, grad: [6, 1, 10, 5] });
    for (const s of [-1, 1]) body(g, poly([[8, 11], [8 + s * 2.6, 13.4], [8 + s * 2.6, 15.4], [8, 13.6]]), c.l, { line: 0.35 });
  },
  i_candle(g, c) {
    const fl = c.fire;
    g.save(); const gl = g.createRadialGradient(8, 3.6, 0, 8, 3.6, 5); gl.addColorStop(0, fl ? 'rgba(255,170,80,0.55)' : 'rgba(150,200,255,0.5)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl; g.fillRect(2, -1.5, 12, 10); g.restore();
    body(g, (g) => { g.beginPath(); g.ellipse(8, 14, 5.4, 1.7, 0, 0, TAU); }, BRASS, { line: 0.4 });
    body(g, rrect(5.8, 6.4, 4.4, 7.8, 1.2), c.m, { grad: [5.8, 0, 10.2, 0] });
    body(g, (g) => { g.beginPath(); g.ellipse(8, 6.6, 2.2, 0.8, 0, 0, TAU); }, lit(c.m, 0.3), { line: 0.3 });
    g.fillStyle = css(lit(c.m, 0.2)); g.beginPath(); g.ellipse(6.4, 8.2, 0.5, 1.2, 0, 0, TAU); g.fill();
    const fg = g.createRadialGradient(8, 4.6, 0.2, 8, 4, 2.4);
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.35, fl ? '#ffe07a' : '#cfe8ff'); fg.addColorStop(1, fl ? 'rgba(255,110,30,0.9)' : 'rgba(90,150,255,0.9)');
    g.fillStyle = fg; g.beginPath(); g.moveTo(8, 1); g.quadraticCurveTo(10.1, 4.2, 8, 5.9); g.quadraticCurveTo(5.9, 4.2, 8, 1); g.fill();
  },
  i_horn(g, c) {
    const pts = [], N = 14;
    const at = (t) => { const x = (1 - t) * (1 - t) * 2.4 + 2 * (1 - t) * t * 4 + t * t * 12.4, y = (1 - t) * (1 - t) * 12 + 2 * (1 - t) * t * 3 + t * t * 4.4; return [x, y]; };
    const top = [], bot = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, y] = at(t), [x2, y2] = at(Math.min(1, t + 0.01)), [x1, y1] = at(Math.max(0, t - 0.01));
      const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, r = 0.55 + t * t * 2.6;
      top.push([x - dy / l * r, y + dx / l * r]); bot.push([x + dy / l * r, y - dx / l * r]);
    }
    pts.push(...top, ...bot.reverse());
    body(g, poly(pts), c.m, { grad: [3, 3, 12, 13] });
    const [ex, ey] = at(1);
    body(g, (g) => { g.beginPath(); g.ellipse(ex, ey, 1.1, 3.1, -0.2, 0, TAU); }, dim(c.m, 0.55), { line: 0.4, hi: 0.1, lo: 0.4 });
    for (const t of [0.35, 0.7]) { const [x, y] = at(t); g.strokeStyle = css(dim(c.m, 0.4)); g.lineWidth = 0.45; g.beginPath(); g.arc(x, y, 0.6 + t * t * 2.6, 0, TAU); g.stroke(); }
    gloss(g, 8, 6.2, 2.4, 0.6, 0.55, -0.15);
  },
  i_bait(g, c) {
    body(g, (g) => { g.beginPath(); g.ellipse(8, 8.6, 6, 5.4, 0, 0, TAU); }, c.m, { line: 0.5 });
    const hex = (x, y, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
    for (const [x, y] of [[8, 8.6], [5.6, 7.2], [10.4, 7.2], [5.6, 10], [10.4, 10], [8, 5.8], [8, 11.4]]) {
      hex(x, y, 1.35); g.fillStyle = css(lit(c.m, 0.25)); g.fill(); g.strokeStyle = css(dim(c.m, 0.45)); g.lineWidth = 0.35; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(x - 0.35, y - 0.4, 0.35, 0, TAU); g.fill();
    }
    body(g, (g) => { g.beginPath(); g.moveTo(11, 12.6); g.quadraticCurveTo(12, 14.4, 11.3, 15); g.quadraticCurveTo(10.2, 14.6, 11, 12.6); }, lit(c.m, 0.15), { line: 0.3 });
  },
  i_potion(g, c, o) {
    const flask = (g) => { g.beginPath(); g.moveTo(6.6, 3.6); g.lineTo(6.6, 6.2); g.arc(8, 10.3, 4.7, -Math.PI / 2 - 0.3, Math.PI * 1.5 + 0.3, true); g.lineTo(9.4, 3.6); g.closePath(); };
    flask(g); g.fillStyle = 'rgba(210,235,245,0.35)'; g.fill();
    g.save(); flask(g); g.clip();
    const lg = g.createLinearGradient(0, 8, 0, 15); lg.addColorStop(0, css(lit(c.m, 0.25))); lg.addColorStop(1, css(dim(c.m, 0.45)));
    g.fillStyle = lg; g.fillRect(2, 8.2, 12, 8);
    g.fillStyle = css(lit(c.l, 0.3), 0.8); g.beginPath(); g.ellipse(8, 8.3, 4.4, 0.7, 0, 0, TAU); g.fill();
    for (const [x, y, r] of [[6.6, 12, 0.5], [9.4, 10.6, 0.35], [8.4, 13, 0.3]]) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.restore();
    flask(g); g.lineWidth = 0.5; g.strokeStyle = 'rgba(40,60,80,0.85)'; g.stroke();
    gloss(g, 6.1, 8.9, 1.5, 0.6, 0.85, -1);
    body(g, rrect(6.3, 3, 3.4, 1, 0.4), [200, 210, 220], { line: 0.3 });
    body(g, rrect(6.8, 1, 2.4, 2.2, 0.6), WOOD, { line: 0.35 });
    if (o === 2) { body(g, rrect(6.4, 5.2, 3.2, 0.9, 0.3), BRASS, { line: 0.25 }); spark(g, 12.2, 5, 1.1, [255, 220, 150]); }
  },
  i_tonic2(g, c) { PAINT.i_potion(g, c, 2); },
  i_letter(g, c) {
    body(g, rrect(1.8, 3.6, 12.4, 9.6, 1), PAPER, { line: 0.45, hi: 0.3, lo: 0.2 });
    g.strokeStyle = css(dim(PAPER, 0.35)); g.lineWidth = 0.45; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(2, 3.9); g.lineTo(8, 9); g.lineTo(14, 3.9); g.stroke();
    g.beginPath(); g.moveTo(2, 13); g.lineTo(6.4, 8.4); g.moveTo(14, 13); g.lineTo(9.6, 8.4); g.stroke();
    orb(g, 8, 9.2, 1.7, WAX, { line: 0.35 });
  },
  i_wand(g, c) {
    rod(g, (g) => { g.beginPath(); g.moveTo(3.8, 14.6); g.lineTo(10.2, 5.6); }, WOOD, 1.1);
    rod(g, (g) => { g.beginPath(); g.moveTo(9.4, 6.8); g.lineTo(10.8, 4.8); }, BRASS, 1.4);
    const gl = g.createRadialGradient(11.6, 3.8, 0, 11.6, 3.8, 4); gl.addColorStop(0, css(lit(c.l, 0.4), 0.7)); gl.addColorStop(1, css(c.l, 0));
    g.fillStyle = gl; g.fillRect(7, -1, 9, 9);
    orb(g, 11.6, 3.8, 2.2, c.m, { line: 0.4 });
    spark(g, 14, 1.4, 0.9, lit(c.l, 0.3)); spark(g, 13.6, 7, 0.6, lit(c.l, 0.3));
  },
  i_raft(g, c) {
    for (let i = 0; i < 4; i++) {
      const x = 1.8 + i * 3.1;
      body(g, rrect(x, 2.2, 2.9, 12, 1.4), mix(c.m, WOOD, i & 1 ? 0.2 : 0), { grad: [x, 0, x + 2.9, 0], line: 0.4 });
      body(g, (g) => { g.beginPath(); g.ellipse(x + 1.45, 2.9, 1.2, 0.6, 0, 0, TAU); }, lit(c.m, 0.35), { line: 0.3 });
    }
    for (const y of [5.4, 11.4]) rod(g, (g) => { g.beginPath(); g.moveTo(1.4, y); g.lineTo(14.6, y + 0.3); }, [206, 180, 120], 0.7);
  },
  i_ladder(g, c) {
    for (let y = 3; y <= 13.5; y += 2.6) rod(g, (g) => { g.beginPath(); g.moveTo(3.6, y); g.lineTo(12.4, y); }, lit(c.m, 0.1), 0.85);
    for (const x of [3.6, 12.4]) rod(g, (g) => { g.beginPath(); g.moveTo(x, 1); g.lineTo(x, 15); }, c.m, 1.2);
  },
  i_bracer(g, c) {
    const band = (g) => { g.beginPath(); g.moveTo(3, 4.6); g.quadraticCurveTo(8, 6.4, 13, 4.6); g.lineTo(13, 11.4); g.quadraticCurveTo(8, 13.4, 3, 11.4); g.closePath(); };
    body(g, band, c.m, { grad: [3, 0, 13, 0], hi: 0.4, lo: 0.45 });
    for (const [y0, k] of [[4.6, 1.8], [11.4, 2]]) { g.strokeStyle = css(dim(c.m, 0.45)); g.lineWidth = 0.7; g.beginPath(); g.moveTo(3, y0 + 0.5); g.quadraticCurveTo(8, y0 + k + 0.5, 13, y0 + 0.5); g.stroke(); }
    for (const x of [5.2, 8, 10.8]) orb(g, x, 8.4 + (x === 8 ? 0.6 : 0.2), 0.9, BRASS, { line: 0.25 });
  },
  // a warden's charm: a polished stone in a brass rim on a cord, tinted by its warden
  i_charm(g, c) {
    g.strokeStyle = css([120, 86, 52]); g.lineWidth = 0.8; g.beginPath(); g.moveTo(4.4, 0.8); g.quadraticCurveTo(8, 5.6, 11.6, 0.8); g.stroke();
    orb(g, 8, 9.6, 5.4, BRASS, { line: 0.5 });
    orb(g, 8, 9.6, 3.9, c.m, { line: 0.35 });
    gloss(g, 6.6, 8, 1.3, 0.7, 0.85);
  },
  // warden ore: a dark lump with bright flecks
  i_ore(g, c) {
    body(g, poly([[2, 11], [3.4, 6.4], [6.6, 4], [10.6, 4.6], [14, 8], [13.4, 12.4], [9, 14], [4, 13.4]]), [92, 88, 96], { line: 0.6, hi: 0.35, lo: 0.5 });
    for (const [x, y, r] of [[6, 8, 0.9], [9.6, 7, 0.7], [11, 10.6, 0.8], [6.6, 11.4, 0.6]]) orb(g, x, y, r, [236, 196, 120], { line: 0.15 });
    gloss(g, 6.4, 6.2, 1.4, 0.6, 0.5);
  },
  key(g, c) {
    const k = (g) => { g.beginPath(); g.arc(8, 4.2, 3.1, 0, TAU); g.moveTo(8.9, 6.9); g.lineTo(8.9, 15); g.lineTo(7.1, 15); g.lineTo(7.1, 6.9); };
    body(g, (g) => { g.beginPath(); g.arc(8, 4.2, 3.1, 0, TAU); }, c.m, { line: 0.5 });
    body(g, rrect(7.1, 6.6, 1.8, 8.6, 0.4), c.m, { line: 0.45, grad: [7, 0, 9, 0] });
    for (const y of [11, 13.2]) body(g, rrect(8.6, y, 2.4, 1.2, 0.3), c.m, { line: 0.4 });
    g.fillStyle = 'rgba(10,10,20,0.8)'; g.beginPath(); g.arc(8, 4.2, 1.15, 0, TAU); g.fill();
    gloss(g, 6.8, 2.8, 1.1, 0.5, 0.8);
    void k;
  },
  i_mkey(g, c) {
    body(g, (g) => { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(8 + Math.cos(a) * 2.2 + 1.4, 4.2 + Math.sin(a) * 2.2); g.arc(8 + Math.cos(a) * 2.2, 4.2 + Math.sin(a) * 2.2, 1.4, 0, TAU); } }, c.m, { line: 0.45 });
    body(g, (g) => { g.beginPath(); g.arc(8, 4.2, 2.4, 0, TAU); }, c.m, { line: 0 });
    g.fillStyle = 'rgba(10,10,20,0.8)'; g.beginPath(); g.arc(8, 4.2, 1, 0, TAU); g.fill();
    body(g, rrect(7.1, 7, 1.8, 8.2, 0.4), c.m, { line: 0.45, grad: [7, 0, 9, 0] });
    body(g, poly([[8.6, 10.6], [11.6, 10.6], [11.6, 12], [10.4, 12], [10.4, 13], [11.6, 13], [11.6, 14.4], [8.6, 14.4]]), c.m, { line: 0.4 });
    orb(g, 8, 4.2, 0.7, [120, 220, 255], { line: 0, gloss: false });
  },
  // a vault's big key (V1): a heavy gold key lying on its side, a ruby set in its bow
  i_bigkey(g, c) {
    const GOLD = [236, 186, 60];
    body(g, (g) => { g.beginPath(); g.arc(5, 8, 3.6, 0, TAU); }, GOLD, { line: 0.5 });
    g.fillStyle = 'rgba(10,10,20,0.85)'; g.beginPath(); g.arc(5, 8, 1.5, 0, TAU); g.fill();
    orb(g, 5, 8, 0.9, [230, 60, 70], { line: 0, gloss: false });
    body(g, rrect(8, 7, 7, 2.2, 0.5), GOLD, { line: 0.45, grad: [0, 7, 0, 9.2] });
    for (const [x, h] of [[10.6, 2.2], [13, 3.2]]) body(g, rrect(x, 9, 1.5, h, 0.3), GOLD, { line: 0.4 });
    gloss(g, 3.8, 6.2, 1.3, 0.6, 0.85);
    spark(g, 12.6, 6.2, 1.1, [255, 240, 180]);
  },
  i_shield(g, c) {
    const sh = (g) => { g.beginPath(); g.moveTo(2.6, 2.4); g.lineTo(13.4, 2.4); g.lineTo(13.4, 7.8); g.quadraticCurveTo(13.4, 13.2, 8, 15.2); g.quadraticCurveTo(2.6, 13.2, 2.6, 7.8); g.closePath(); };
    body(g, sh, c.m, { line: 0.55 });
    g.save(); g.translate(8, 8.6); g.scale(0.78, 0.8); g.translate(-8, -8.6); g.strokeStyle = css(lit(c.l, 0.2), 0.9); g.lineWidth = 0.6; sh(g); g.stroke(); g.restore();
    body(g, rrect(7.1, 4.3, 1.8, 8.6, 0.3), lit(c.l, 0.15), { line: 0.35 });
    body(g, rrect(4.6, 6.6, 6.8, 1.8, 0.3), lit(c.l, 0.15), { line: 0.35 });
    gloss(g, 5, 4.4, 2.2, 0.8, 0.5, -0.2);
  },
  i_ring(g, c) {
    g.lineWidth = 1.7; g.strokeStyle = css(dim(BRASS, 0.55)); g.beginPath(); g.ellipse(8, 10.6, 4.6, 3.6, 0, 0, TAU); g.stroke();
    const bg = g.createLinearGradient(3, 7, 13, 14); bg.addColorStop(0, css(lit(BRASS, 0.5))); bg.addColorStop(1, css(dim(BRASS, 0.3)));
    g.lineWidth = 1.1; g.strokeStyle = bg; g.stroke();
    body(g, rrect(6.4, 5.6, 3.2, 1.6, 0.4), BRASS, { line: 0.3 });
    body(g, poly([[8, 1.4], [10.4, 3.4], [9.4, 6], [6.6, 6], [5.6, 3.4]]), c.m, { line: 0.4, hi: 0.5 });
    g.fillStyle = css(lit(c.l, 0.5), 0.9); g.beginPath(); g.moveTo(8, 1.8); g.lineTo(9.3, 3.4); g.lineTo(8, 4.6); g.lineTo(6.7, 3.4); g.closePath(); g.fill();
  },
  i_satchel(g, c) {
    rod(g, (g) => { g.beginPath(); g.moveTo(3.6, 7); g.quadraticCurveTo(8, -1, 12.4, 7); }, dim(c.m, 0.2), 0.9);
    body(g, (g) => { g.beginPath(); g.moveTo(3.4, 6.4); g.lineTo(12.6, 6.4); g.quadraticCurveTo(14.6, 15, 8, 15); g.quadraticCurveTo(1.4, 15, 3.4, 6.4); g.closePath(); }, c.m, { line: 0.5 });
    body(g, (g) => { g.beginPath(); g.moveTo(3, 6); g.lineTo(13, 6); g.lineTo(12.4, 9.6); g.quadraticCurveTo(8, 11.6, 3.6, 9.6); g.closePath(); }, lit(c.m, 0.08), { line: 0.45 });
    body(g, rrect(7, 9.4, 2, 1.8, 0.3), BRASS, { line: 0.3 });
    g.strokeStyle = css(lit(c.l, 0.2), 0.5); g.lineWidth = 0.3; g.setLineDash([0.6, 0.5]); g.beginPath(); g.moveTo(3.6, 7.1); g.lineTo(12.4, 7.1); g.stroke(); g.setLineDash([]);
  },
  i_map(g, c) {
    body(g, poly([[2.4, 3], [5.6, 2.2], [10.4, 3.4], [13.6, 2.6], [13.6, 13.4], [10.4, 14.2], [5.6, 13], [2.4, 13.8]]), PAPER, { line: 0.45, hi: 0.25, lo: 0.25 });
    g.strokeStyle = css(dim(PAPER, 0.25), 0.8); g.lineWidth = 0.35; g.beginPath(); g.moveTo(5.6, 2.2); g.lineTo(5.6, 13); g.moveTo(10.4, 3.4); g.lineTo(10.4, 14.2); g.stroke();
    g.strokeStyle = 'rgba(70,120,150,0.85)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(3.2, 9); g.bezierCurveTo(5, 6, 7, 11, 9, 7.4); g.bezierCurveTo(10.6, 5, 12, 7, 12.8, 5.4); g.stroke();
    g.strokeStyle = 'rgba(140,90,50,0.9)'; g.setLineDash([0.5, 0.6]); g.beginPath(); g.moveTo(4, 12); g.quadraticCurveTo(8, 12.4, 10.6, 10); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#c4302c'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(10.2, 9.2); g.lineTo(11.6, 10.6); g.moveTo(11.6, 9.2); g.lineTo(10.2, 10.6); g.stroke();
  },
  i_compass(g, c) {
    orb(g, 8, 8.6, 6.2, BRASS, { line: 0.5, gloss: false });
    const fg = g.createRadialGradient(7, 7.4, 0.5, 8, 8.6, 4.8); fg.addColorStop(0, '#fffaf0'); fg.addColorStop(1, '#d8cfb8');
    g.fillStyle = fg; g.beginPath(); g.arc(8, 8.6, 4.7, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 0.3; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r0 = i & 1 ? 3.9 : 3.4; g.beginPath(); g.moveTo(8 + Math.cos(a) * r0, 8.6 + Math.sin(a) * r0); g.lineTo(8 + Math.cos(a) * 4.5, 8.6 + Math.sin(a) * 4.5); g.stroke(); }
    g.save(); g.translate(8, 8.6); g.rotate(0.5);
    g.fillStyle = '#d23a32'; g.beginPath(); g.moveTo(0, -3.8); g.lineTo(1, 0); g.lineTo(-1, 0); g.closePath(); g.fill();
    g.fillStyle = '#e8eef4'; g.beginPath(); g.moveTo(0, 3.8); g.lineTo(1, 0); g.lineTo(-1, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,30,20,0.6)'; g.lineWidth = 0.2; g.stroke(); g.restore();
    orb(g, 8, 8.6, 0.6, BRASS, { line: 0, gloss: false });
    body(g, (g) => { g.beginPath(); g.arc(8, 1.8, 1.1, 0, TAU); }, BRASS, { line: 0.35 });
    gloss(g, 6, 6.4, 2, 0.9, 0.5);
  },
  i_bombup(g, c) {
    orb(g, 5.8, 10.4, 3.9, c.m, { line: 0.5 });
    orb(g, 11, 10.8, 3.3, dim(c.m, 0.1), { line: 0.5 });
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 0.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(5.8, 6.6); g.quadraticCurveTo(6, 4.8, 7.4, 4.6); g.stroke();
    spark(g, 7.6, 4.5, 1, [255, 190, 80]);
    const pl = (g) => { g.beginPath(); g.moveTo(12, 1.2); g.lineTo(12, 6.4); g.moveTo(9.4, 3.8); g.lineTo(14.6, 3.8); };
    g.lineCap = 'round'; g.strokeStyle = 'rgba(40,60,20,0.9)'; g.lineWidth = 2; pl(g); g.stroke(); g.strokeStyle = '#a8f070'; g.lineWidth = 1.2; pl(g); g.stroke();
  },
  shard(g, c) {
    if (!c.dark) { const gl = g.createRadialGradient(8, 9, 0, 8, 9, 7.5); gl.addColorStop(0, css(lit(c.m, 0.3), 0.55)); gl.addColorStop(1, css(c.m, 0)); g.fillStyle = gl; g.fillRect(0, 1, 16, 16); }
    body(g, poly([[8, 1.4], [13, 14.2], [3, 14.2]]), c.m, { line: 0.5, hi: 0.5 });
    g.fillStyle = css(lit(c.l, 0.3), c.dark ? 0.25 : 0.75); g.beginPath(); g.moveTo(8, 1.8); g.lineTo(8, 13.8); g.lineTo(3.6, 13.8); g.closePath(); g.fill();
    g.strokeStyle = css(dim(c.m, 0.5), 0.6); g.lineWidth = 0.3; g.beginPath(); g.moveTo(8, 1.8); g.lineTo(8, 13.8); g.moveTo(5.6, 8.4); g.lineTo(8, 10.4); g.lineTo(10.4, 8.4); g.stroke();
  },
  heart(g, c) {
    const p = heartPath(8, 8.2, 4.6);
    body(g, p, c.m, { line: 0.55 });
    gloss(g, 5.6, 6.2, 1.7, 0.8, 0.85);
  },
  piece(g, c) {
    // a heartstone in shadow with its top-left quarter whole
    const p = heartPath(8, 8.4, 6.6);
    body(g, p, dim(c.m, 0.62), { line: 0.6 });
    g.save();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(8, 0); g.lineTo(8, 6.2); g.lineTo(7.2, 7.4); g.lineTo(8.2, 8.6); g.lineTo(7.6, 9.8); g.lineTo(0, 9.8); g.closePath(); g.clip();
    body(g, p, c.m, { line: 0.6, hi: 0.4 });
    gloss(g, 4.8, 5, 2.2, 1, 0.85);
    g.restore();
  },
  container(g, c) {
    const p = heartPath(8, 8.4, 6.6);
    body(g, p, c.m, { line: 0.6, hi: 0.4 });
    g.strokeStyle = css(lit(c.l, 0.3), 0.55); g.lineWidth = 0.35;
    g.beginPath(); g.moveTo(8, 4.6); g.lineTo(8, 14.4); g.moveTo(3.2, 6.4); g.lineTo(8, 9.8); g.lineTo(12.8, 6.4); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(8, 4.6); g.lineTo(8, 9.8); g.lineTo(3.2, 6.4); g.closePath(); g.fill();
    gloss(g, 4.8, 5, 2.2, 1, 0.85);
  },
  shell(g, c) {
    const fan = (g) => { g.beginPath(); g.moveTo(8, 13.2); g.lineTo(2.2, 7); g.quadraticCurveTo(2.6, 2.4, 8, 2); g.quadraticCurveTo(13.4, 2.4, 13.8, 7); g.closePath(); };
    body(g, fan, c.m, { line: 0.5 });
    g.strokeStyle = css(dim(c.m, 0.4), 0.85); g.lineWidth = 0.35;
    for (const x of [3, 5, 6.8, 9.2, 11, 13]) { g.beginPath(); g.moveTo(8, 13); g.lineTo(x, 3 + Math.abs(x - 8) * 0.55); g.stroke(); }
    body(g, rrect(6, 12.4, 4, 2.4, 0.8), dim(c.m, 0.1), { line: 0.45 });
    gloss(g, 6, 4.6, 2, 0.8, 0.6);
  },
};
// The side-quest gear, errand tokens and side-game goods (painted to match the icons above).
Object.assign(PAINT, {
  i_boots(g, c) {
    // a tall boot with a cuff, laces and a little wing at the heel, speed streaks behind
    for (const [y, w] of [[6.2, 2.4], [8.6, 3], [11, 2.2]]) { g.strokeStyle = css(lit(c.l, 0.3), 0.75); g.lineWidth = 0.55; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.8, y); g.lineTo(0.8 + w, y); g.stroke(); }
    const boot = (g) => { g.beginPath(); g.moveTo(4.4, 2.2); g.lineTo(9.6, 2.2); g.lineTo(9.8, 9.4); g.quadraticCurveTo(14.6, 10, 14.6, 12.8); g.lineTo(14.6, 13.6); g.lineTo(4.2, 13.6); g.closePath(); };
    body(g, boot, c.m, { grad: [4, 2, 14, 14], line: 0.55 });
    body(g, rrect(3.9, 1.6, 6.2, 2.4, 0.8), lit(c.m, 0.18), { line: 0.45 });
    body(g, rrect(3.8, 13.1, 11.2, 1.7, 0.6), dim(c.m, 0.55), { line: 0.35 });
    g.strokeStyle = css(lit(c.l, 0.45), 0.9); g.lineWidth = 0.4;
    for (const y of [5.6, 7.2, 8.8]) { g.beginPath(); g.moveTo(7.6, y); g.lineTo(9.4, y + 0.6); g.stroke(); }
    body(g, poly([[4.4, 9.4], [1.6, 7.6], [2.6, 9.8], [1.2, 10.6], [4.2, 11.6]]), [236, 236, 244], { line: 0.35, hi: 0.2, lo: 0.3 });
    gloss(g, 6, 4.8, 1.6, 0.6, 0.55, -1.2);
  },
  i_feather(g, c) {
    const vane = (g) => { g.beginPath(); g.moveTo(4, 14.4); g.quadraticCurveTo(2.4, 6.4, 11.6, 1.4); g.quadraticCurveTo(14.2, 7.6, 4, 14.4); g.closePath(); };
    body(g, vane, c.m, { grad: [3, 2, 13, 13], line: 0.45 });
    g.strokeStyle = css(dim(c.m, 0.4), 0.7); g.lineWidth = 0.3;
    for (let i = 1; i < 7; i++) { const t = i / 7, x = 4 + (11 - 4) * t, y = 14 - (13 - 1.6) * t; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2.2 + t, y - 1.6); g.moveTo(x, y); g.lineTo(x + 1.8, y + 0.6 - t); g.stroke(); }
    rod(g, (g) => { g.beginPath(); g.moveTo(3.4, 15.2); g.quadraticCurveTo(6.4, 8, 11.6, 1.6); }, lit(c.l, 0.5), 0.45);
    g.fillStyle = css(lit(c.l, 0.6), 0.8); g.beginPath(); g.moveTo(10.6, 3); g.lineTo(12.8, 2.4); g.lineTo(11.6, 4.4); g.closePath(); g.fill();
  },
  i_claw(g, c) {
    // a grapple: chain rising to a three-pronged steel claw
    for (let i = 0; i < 3; i++) { g.lineWidth = 0.7; g.strokeStyle = css(dim(c.m, 0.25)); g.beginPath(); g.ellipse(8, 14.4 - i * 1.9, 0.9, 1.15, 0, 0, TAU); g.stroke(); }
    body(g, rrect(7, 6.4, 2, 3.4, 0.5), c.m, { line: 0.4, grad: [7, 0, 9, 0] });
    orb(g, 8, 6, 2.2, c.m, { line: 0.45 });
    for (const s of [-1, 1]) rod(g, (g) => { g.beginPath(); g.moveTo(8 + s * 1.4, 5.2); g.quadraticCurveTo(8 + s * 5.4, 4.2, 8 + s * 4.6, 1); }, c.m, 0.9);
    rod(g, (g) => { g.beginPath(); g.moveTo(8, 4); g.lineTo(8, 0.8); }, c.m, 0.9);
    for (const [x, y] of [[3.4, 1], [12.6, 1], [8, 0.6]]) body(g, poly([[x - 0.8, y + 0.6], [x, y - 0.8], [x + 0.8, y + 0.6]]), lit(c.l, 0.3), { line: 0.3 });
  },
  i_glove(g, c) {
    const hand = (g) => { g.beginPath(); g.moveTo(4, 14); g.lineTo(4, 6.4);
      for (const [x, top] of [[4, 2.6], [6.1, 1.6], [8.2, 1.8], [10.3, 3]]) { g.lineTo(x, top + 1); g.quadraticCurveTo(x + 1, top - 0.4, x + 2, top + 1); g.lineTo(x + 2, 6.4); }
      g.lineTo(12.3, 7.6); g.quadraticCurveTo(14.6, 7.4, 14.2, 9.6); g.lineTo(12.2, 12); g.lineTo(12.2, 14); g.closePath(); };
    body(g, hand, c.m, { grad: [4, 2, 13, 14], line: 0.5 });
    g.strokeStyle = css(dim(c.m, 0.45), 0.8); g.lineWidth = 0.35;
    for (const x of [6.1, 8.2, 10.3]) { g.beginPath(); g.moveTo(x, 3.2); g.lineTo(x, 6.6); g.stroke(); }
    body(g, rrect(3.4, 11.8, 9.4, 2.8, 0.7), lit(c.m, 0.15), { line: 0.4 });
    for (const x of [5.4, 8, 10.6]) orb(g, x, 13.2, 0.55, BRASS, { line: 0.2, gloss: false });
    gloss(g, 6.6, 5.2, 1.8, 0.7, 0.5, -1.3);
  },
  i_fins(g, c) {
    for (const [x, rot] of [[5.2, -0.15], [10.8, 0.15]]) {
      g.save(); g.translate(x, 8.4); g.rotate(rot);
      const fin = (g) => { g.beginPath(); g.moveTo(-1.4, -6); g.lineTo(1.4, -6); g.quadraticCurveTo(3.8, 2, 3, 6.6); g.quadraticCurveTo(1.5, 5.4, 0, 6.6); g.quadraticCurveTo(-1.5, 5.4, -3, 6.6); g.quadraticCurveTo(-3.8, 2, -1.4, -6); g.closePath(); };
      body(g, fin, c.m, { grad: [-3, -6, 3, 6], line: 0.45 });
      g.strokeStyle = css(lit(c.l, 0.35), 0.75); g.lineWidth = 0.35;
      for (const fx of [-1.4, 0, 1.4]) { g.beginPath(); g.moveTo(fx * 0.5, -3); g.lineTo(fx, 5.4); g.stroke(); }
      body(g, rrect(-1.8, -6.6, 3.6, 2.2, 0.6), dim(c.m, 0.35), { line: 0.35 });
      g.restore();
    }
  },
  i_lantern(g, c) {
    const glow = g.createRadialGradient(8, 8.6, 0.5, 8, 8.6, 6.5); glow.addColorStop(0, 'rgba(255,230,140,0.55)'); glow.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = glow; g.fillRect(0, 0, 16, 16);
    rod(g, (g) => { g.beginPath(); g.arc(8, 3, 2.2, Math.PI, 0); }, dim(c.m, 0.1), 0.6);
    body(g, rrect(5, 2.6, 6, 1.8, 0.5), c.m, { line: 0.4 });
    const gl = g.createLinearGradient(5.4, 5, 10.6, 12); gl.addColorStop(0, 'rgba(255,250,215,0.95)'); gl.addColorStop(1, 'rgba(255,190,80,0.9)');
    g.fillStyle = gl; g.fillRect(5.6, 4.4, 4.8, 7.4);
    orb(g, 8, 8.6, 1.4, [255, 160, 40], { line: 0, gloss: false });
    g.fillStyle = 'rgba(255,255,240,0.9)'; g.beginPath(); g.ellipse(8, 8.2, 0.55, 1, 0, 0, TAU); g.fill();
    for (const x of [5.2, 10.8]) body(g, rrect(x - 0.6, 4.2, 1.2, 7.8, 0.4), c.m, { line: 0.35, grad: [x - 0.6, 0, x + 0.6, 0] });
    body(g, rrect(4.4, 11.6, 7.2, 2.2, 0.6), c.m, { line: 0.45 });
  },
  i_lens(g, c) {
    rod(g, (g) => { g.beginPath(); g.moveTo(10, 10); g.lineTo(14.4, 14.4); }, WOOD, 1.6);
    g.lineWidth = 1.6; g.strokeStyle = css(dim(BRASS, 0.3)); g.beginPath(); g.arc(6.8, 6.8, 4.6, 0, TAU); g.stroke();
    const gl = g.createRadialGradient(5.4, 5.2, 0.5, 6.8, 6.8, 4.4); gl.addColorStop(0, css(lit(c.l, 0.7), 0.95)); gl.addColorStop(1, css(c.m, 0.75));
    g.fillStyle = gl; g.beginPath(); g.arc(6.8, 6.8, 3.9, 0, TAU); g.fill();
    g.lineWidth = 0.7; g.strokeStyle = css(lit(BRASS, 0.4)); g.beginPath(); g.arc(6.8, 6.8, 4.6, Math.PI * 0.9, Math.PI * 1.6); g.stroke();
    gloss(g, 5.2, 5, 1.8, 0.8, 0.85, -0.7);
    spark(g, 8.8, 8.6, 0.9, [255, 255, 255]);
  },
  i_net(g, c) {
    rod(g, (g) => { g.beginPath(); g.moveTo(1.6, 14.6); g.lineTo(6.4, 9.6); }, WOOD, 1.2);
    g.lineWidth = 1; g.strokeStyle = css(dim(c.m, 0.35)); g.beginPath(); g.ellipse(10, 6, 4.6, 4.2, -0.6, 0, TAU); g.stroke();
    g.save(); g.beginPath(); g.ellipse(10, 6, 4.3, 3.9, -0.6, 0, TAU); g.clip();
    g.fillStyle = css(c.m, 0.25); g.fillRect(4, 0, 12, 12);
    g.strokeStyle = css(lit(c.m, 0.2), 0.9); g.lineWidth = 0.35;
    for (let k = -8; k <= 16; k += 1.8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 12, 12); g.moveTo(k + 12, 0); g.lineTo(k, 12); g.stroke(); }
    g.restore();
    g.lineWidth = 0.6; g.strokeStyle = css(lit(c.l, 0.3)); g.beginPath(); g.ellipse(10, 6, 4.6, 4.2, -0.6, Math.PI * 0.9, Math.PI * 1.7); g.stroke();
  },
  i_pick(g, c) {
    rod(g, (g) => { g.beginPath(); g.moveTo(3, 14.4); g.lineTo(10, 5); }, WOOD, 1.3);
    const head = (g) => { g.beginPath(); g.moveTo(1.6, 6.4); g.quadraticCurveTo(7, 0.4, 14.6, 4.2); g.lineTo(14, 5.2); g.quadraticCurveTo(8.6, 3.4, 10.4, 6.8); g.lineTo(8.6, 6.2); g.quadraticCurveTo(6.4, 4.2, 2.2, 7.2); g.closePath(); };
    body(g, head, c.m, { grad: [2, 1, 14, 7], line: 0.5 });
    body(g, rrect(8.4, 3.6, 2.6, 2.6, 0.5), dim(c.m, 0.25), { line: 0.35 });
    gloss(g, 6, 3.4, 2, 0.5, 0.6, -0.4);
  },
  i_pearl(g, c) {
    body(g, (g) => { g.beginPath(); g.moveTo(1.4, 11.4); g.quadraticCurveTo(8, 16.4, 14.6, 11.4); g.quadraticCurveTo(8, 13.4, 1.4, 11.4); g.closePath(); }, [214, 170, 190], { line: 0.4 });
    orb(g, 8, 8.2, 3.9, lit(c.m, 0.05), { line: 0.4 });
    const ir = g.createLinearGradient(4, 6, 12, 11); ir.addColorStop(0, 'rgba(180,220,255,0.35)'); ir.addColorStop(0.5, 'rgba(255,200,230,0.3)'); ir.addColorStop(1, 'rgba(200,255,220,0.3)');
    g.fillStyle = ir; g.beginPath(); g.arc(8, 8.2, 3.7, 0, TAU); g.fill();
    for (const [x, y, r] of [[13, 3.4, 0.7], [2.8, 4.2, 0.5], [12.4, 6.6, 0.4]]) spark(g, x, y, r * 1.4, [255, 255, 255]);
  },
  i_flask(g, c) {
    const fl = (g) => { g.beginPath(); g.moveTo(6.6, 2.6); g.lineTo(9.4, 2.6); g.lineTo(9.4, 6.4); g.quadraticCurveTo(13.6, 8, 13, 11.6); g.quadraticCurveTo(12.4, 14.8, 8, 14.8); g.quadraticCurveTo(3.6, 14.8, 3, 11.6); g.quadraticCurveTo(2.4, 8, 6.6, 6.4); g.closePath(); };
    g.save(); fl(g); g.clip();
    g.fillStyle = 'rgba(210,230,240,0.35)'; g.fillRect(0, 0, 16, 16);
    if (!c.dark && c.m[0] > c.m[2] + 30) { const oil = g.createLinearGradient(0, 9, 0, 15); oil.addColorStop(0, css(lit(c.m, 0.3))); oil.addColorStop(1, css(dim(c.m, 0.3))); g.fillStyle = oil; g.fillRect(0, 9.4, 16, 6); }
    g.restore();
    g.lineWidth = 0.55; g.strokeStyle = css(dim(c.m, 0.55), 0.9); fl(g); g.stroke();
    body(g, rrect(6.2, 1, 3.6, 2.2, 0.6), WOOD, { line: 0.4 });
    gloss(g, 5.8, 9.4, 1.4, 2.4, 0.6, 0);
  },
  // a bottle (E2): round and corked; water or an antidote shows inside (bt_* palettes: light = what is in it)
  i_bottle(g, c) {
    const bt = (g) => { g.beginPath(); g.moveTo(6.6, 3.4); g.lineTo(9.4, 3.4); g.lineTo(9.4, 6.2); g.arc(8, 10.4, 4.9, -Math.PI / 2 + 0.29, Math.PI * 1.5 - 0.29); g.lineTo(6.6, 6.2); g.closePath(); };
    g.save(); bt(g); g.clip();
    g.fillStyle = 'rgba(210,230,240,0.35)'; g.fillRect(0, 0, 16, 16);
    if (c.pal !== 'bt_empty') {
      const lg = g.createLinearGradient(0, 8.5, 0, 15.5); lg.addColorStop(0, css(lit(c.l, 0.25))); lg.addColorStop(1, css(dim(c.l, 0.35)));
      g.fillStyle = lg; g.fillRect(0, 8.6, 16, 8);
      g.fillStyle = css(lit(c.l, 0.45), 0.8); g.beginPath(); g.ellipse(8, 8.7, 4.6, 0.7, 0, 0, TAU); g.fill();
    }
    g.restore();
    g.lineWidth = 0.55; g.strokeStyle = 'rgba(40,60,80,0.85)'; bt(g); g.stroke();
    gloss(g, 5.6, 9.6, 1.3, 2.2, 0.6, 0);
    body(g, rrect(6.2, 1.2, 3.6, 2.4, 0.6), WOOD, { line: 0.4 });
  },
  // a bottled wisp (F1): the same bottle, a glowing light with two little wings inside
  i_btwisp(g, c) {
    const bt = (g) => { g.beginPath(); g.moveTo(6.6, 3.4); g.lineTo(9.4, 3.4); g.lineTo(9.4, 6.2); g.arc(8, 10.4, 4.9, -Math.PI / 2 + 0.29, Math.PI * 1.5 - 0.29); g.lineTo(6.6, 6.2); g.closePath(); };
    g.save(); bt(g); g.clip();
    g.fillStyle = 'rgba(210,230,240,0.35)'; g.fillRect(0, 0, 16, 16);
    const gr = g.createRadialGradient(8, 10.6, 0, 8, 10.6, 4.8); gr.addColorStop(0, 'rgba(255,252,220,1)'); gr.addColorStop(0.5, 'rgba(255,226,120,0.85)'); gr.addColorStop(1, 'rgba(255,200,90,0.25)');
    g.fillStyle = gr; g.fillRect(0, 4, 16, 12);
    g.fillStyle = 'rgba(200,235,255,0.85)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(8 + s * 2.3, 9.6, 1.7, 0.9, s * -0.5, 0, TAU); g.fill(); }
    orb(g, 8, 10.8, 2, [255, 244, 190], { line: 0, gloss: false });
    g.restore();
    g.lineWidth = 0.55; g.strokeStyle = 'rgba(40,60,80,0.85)'; bt(g); g.stroke();
    gloss(g, 5.6, 9.6, 1.3, 2.2, 0.6, 0);
    body(g, rrect(6.2, 1.2, 3.6, 2.4, 0.6), WOOD, { line: 0.4 });
  },
  i_scroll(g, c) {
    body(g, rrect(3.4, 3.6, 9.2, 9, 0.3), PAPER, { line: 0.4, hi: 0.2, lo: 0.25 });
    g.strokeStyle = css(dim(PAPER, 0.45), 0.8); g.lineWidth = 0.35;
    for (const y of [5.8, 7.4, 9, 10.6]) { g.beginPath(); g.moveTo(5, y); g.lineTo(11 - (y > 10 ? 2.4 : 0), y); g.stroke(); }
    for (const y of [3.4, 12.6]) { body(g, rrect(2, y - 1.2, 12, 2.4, 1.2), lit(c.m, 0.05), { line: 0.4, grad: [0, y - 1.2, 0, y + 1.2] }); body(g, rrect(1.2, y - 0.8, 1, 1.6, 0.4), WOOD, { line: 0.3 }); body(g, rrect(13.8, y - 0.8, 1, 1.6, 0.4), WOOD, { line: 0.3 }); }
    orb(g, 11.4, 11, 1.3, WAX, { line: 0.3 });
  },
  i_whirl(g, c) {
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(8, 8); g.rotate(i * TAU / 3);
      g.strokeStyle = css(lit(c.l, 0.2 + i * 0.1), 0.85); g.lineWidth = 1.3 - i * 0.2; g.lineCap = 'round';
      g.beginPath(); g.arc(0, 0, 5.8 - i * 0.6, -0.2, 1.7); g.stroke(); g.restore();
    }
    rod(g, (g) => { g.beginPath(); g.moveTo(4.2, 11.8); g.lineTo(11.6, 4.4); }, STEEL, 1);
    body(g, rrect(3, 11.4, 2.6, 1.2, 0.3), BRASS, { line: 0.3 });
    spark(g, 11.8, 4.2, 1.3, c.l);
  },
  shell5(g, c) {
    const sh = (x, y, s, col) => {
      body(g, (g) => { g.beginPath(); g.moveTo(x, y + 3 * s); g.lineTo(x - 3 * s, y - 0.4 * s); g.quadraticCurveTo(x, y - 3.2 * s, x + 3 * s, y - 0.4 * s); g.closePath(); }, col, { line: 0.35, grad: [x - 3 * s, y - 3 * s, x + 3 * s, y + 3 * s] });
      g.strokeStyle = css(dim(col, 0.4), 0.7); g.lineWidth = 0.25; for (const a of [-0.8, 0, 0.8]) { g.beginPath(); g.moveTo(x, y + 3 * s); g.lineTo(x + Math.sin(a) * 2.6 * s, y - 2.2 * s * Math.cos(a)); g.stroke(); }
    };
    for (const [x, y] of [[4.6, 11.2], [11.4, 11.2], [8, 12.4], [6, 7.2], [10.2, 7.4]]) sh(x, y, 0.95, c.m);
    sh(8, 4.4, 1.05, lit(c.m, 0.15));
  },
  i_quiver(g, c) {
    for (const [x, col] of [[6.2, [220, 70, 60]], [8.4, [240, 240, 240]], [10.4, [80, 160, 220]]]) {
      rod(g, (g) => { g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 0.6, 2.2); }, WOOD, 0.45);
      body(g, poly([[x - 0.3, 3.6], [x + 0.9, 0.6], [x + 1.4, 3.2]]), col, { line: 0.25 });
    }
    const q = (g) => { g.beginPath(); g.moveTo(4.2, 5.4); g.lineTo(12, 4.6); g.lineTo(11.2, 14.6); g.quadraticCurveTo(8, 15.6, 5.2, 14.8); g.closePath(); };
    body(g, q, c.m, { grad: [4, 0, 12, 0], line: 0.5 });
    body(g, rrect(3.8, 4.6, 8.6, 2, 0.6), lit(c.m, 0.15), { line: 0.4 });
    body(g, rrect(4.4, 10, 7.2, 1.2, 0.3), dim(c.m, 0.3), { line: 0.3 });
    rod(g, (g) => { g.beginPath(); g.moveTo(12, 5.6); g.quadraticCurveTo(15.4, 10, 11.4, 14.2); }, dim(c.m, 0.35), 0.5);
  },
  i_ticket(g, c) {
    const t = (g) => { g.beginPath(); g.moveTo(1.6, 4.4); g.lineTo(14.4, 4.4); g.lineTo(14.4, 6.6); g.arc(14.4, 8, 1.4, -Math.PI / 2, Math.PI / 2, true); g.lineTo(14.4, 11.6); g.lineTo(1.6, 11.6); g.lineTo(1.6, 9.4); g.arc(1.6, 8, 1.4, Math.PI / 2, -Math.PI / 2, true); g.closePath(); };
    body(g, t, PAPER, { line: 0.45, hi: 0.2, lo: 0.25 });
    g.strokeStyle = css(dim(PAPER, 0.4), 0.8); g.lineWidth = 0.3; g.setLineDash([0.6, 0.5]); g.beginPath(); g.moveTo(11, 4.8); g.lineTo(11, 11.2); g.stroke(); g.setLineDash([]);
    body(g, (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i & 1 ? 1 : 2.2; g.lineTo(6.4 + Math.cos(a) * r, 8 + Math.sin(a) * r); } g.closePath(); }, WAX, { line: 0.3 });
  },
});
IC.has = (name) => !!PAINT[name];
IC.PAINT = PAINT; // later modules add their own icons (89_elements.js)
IC.names = () => Object.keys(PAINT);

// Paint one icon: returns ImageData at 4x for a w x h sprite (flipX mirrors, rot = quarter turns clockwise).
const cache = new Map();
IC.paint = function (name, pal, flipX, rot, w, h) {
  const G = HH.gfx, P = G.PAL[pal] || G.PAL.gray;
  const cols = [1, 2, 3].map(i => rgb(G.col(P[i])));
  const key = name + '|' + pal + '|' + (flipX ? 1 : 0) + '|' + (rot || 0) + '|' + cols.join(';');
  if (cache.has(key)) return cache.get(key);
  const S = 4, cv = document.createElement('canvas'); cv.width = w * S; cv.height = h * S;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.scale(S, S);
  g.translate(w / 2, h / 2); if (rot) g.rotate(rot * Math.PI / 2); if (flipX) g.scale(-1, 1); g.scale(w / 16, h / 16); g.translate(-8, -8);
  const c = { d: cols[0], m: cols[1], l: cols[2], fire: pal === 'fire', dark: pal === 'dark', pal };
  try { PAINT[name](g, c); } catch (e) { cache.set(key, null); return null; }
  const img = g.getImageData(0, 0, cv.width, cv.height);
  cache.set(key, img);
  return img;
};
IC.clear = () => { cache.clear(); entries.clear(); };

// Hook the automatic painter: items get their painted icon instead.
const A = HH.hdauto;
const entries = new Map(); // one entry per icon, so its canvas is made once
if (A && A.sprite) {
  const auto = A.sprite;
  A.sprite = function (name, pal, flipX, rot) {
    if (PAINT[name] && typeof document !== 'undefined') {
      const k = name + '|' + pal + '|' + (flipX ? 1 : 0) + '|' + (rot || 0) + '|' + (HH.gfx.colors ? HH.gfx.colors.r2 : 0);
      let e = entries.get(k);
      if (e === undefined) {
        const src = HH.gfx.sprite(name, pal, flipX, rot);
        const img = src && IC.paint(name, pal, flipX, rot, src.width, src.height);
        e = img ? { img, cv: null, w: src.width, h: src.height, key: 'icon|' + k } : null;
        entries.set(k, e);
      }
      if (e) return e;
    }
    return auto.call(this, name, pal, flipX, rot);
  };
}
})(globalThis.HH = globalThis.HH || {});

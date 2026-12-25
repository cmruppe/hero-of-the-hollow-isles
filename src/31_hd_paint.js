// Modern renderer, part 2: procedural painting. Everything is painted in code with Canvas 2D at
// PS pixels per game pixel: the ground of each screen (baked once into a texture) and a sprite atlas
// of trees, bushes, grass, the hero's body parts, the crab, the sword and soft glows. Lighting is
// painted in: the sun comes from the upper left, shadows fall to the lower right.
(function (HH) {
'use strict';
const P = HH.hdpaint = {};
const PS = P.PS = 4;

// ---------- colour helpers ----------
const hex = (h) => {
  if (Array.isArray(h)) return h;
  if (h[0] !== '#') { const m = h.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]]; }
  const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lit = (c, k) => mix(c, [255, 250, 225], k);
const dim = (c, k) => mix(c, [12, 18, 34], k);
P.hex = hex; P.mix = mix;

// ---------- biome palettes (modern, painterly) ----------
const BIO = P.BIOMES = {
  meadow:    { g: '#79b04c', g2: '#9cc95e', g3: '#5a8f3a', sand: '#d8c38a', leaf: '#3f8a3c', leaf2: '#6fb34a', bark: '#6b4a2e', rock: '#a59f92', flower: ['#fff4d6', '#ffd34d', '#f59ab8'], deep: '#1a5a7a', shallow: '#3aa3a8' },
  forest:    { g: '#4f8a3a', g2: '#6fa548', g3: '#3a6a2c', sand: '#b9a06a', leaf: '#2a6a34', leaf2: '#4f9a3e', bark: '#5a3c26', rock: '#8d8a80', flower: ['#f0e6ff', '#ffd34d'], deep: '#164a5e', shallow: '#2f8a8a' },
  highland:  { g: '#8aa35a', g2: '#a9bd70', g3: '#6b8244', sand: '#c9b58a', leaf: '#4a7a3a', leaf2: '#7aa24e', bark: '#6b4a2e', rock: '#b1a594', flower: ['#ffffff', '#c9a6ff'], deep: '#1d4f6b', shallow: '#3a8fa0' },
  graveyard: { g: '#5d6a58', g2: '#76836c', g3: '#46503f', sand: '#9a927e', leaf: '#3a4a3e', leaf2: '#5b6e55', bark: '#3f3630', rock: '#8a8792', flower: ['#d9d2ff'], deep: '#1e2f4a', shallow: '#3b5a73' },
  lake:      { g: '#7ab85a', g2: '#a2d06c', g3: '#5c9244', sand: '#e2d1a0', leaf: '#3d8a48', leaf2: '#70b85a', bark: '#6b4a2e', rock: '#a8a49a', flower: ['#ffffff', '#ffe066', '#8fd3ff'], deep: '#135e86', shallow: '#40b7b8' },
  desert:    { g: '#d9be82', g2: '#ead39a', g3: '#bf9f62', sand: '#e8d39f', leaf: '#6f8a3a', leaf2: '#9bb04e', bark: '#7a5634', rock: '#c49a6c', flower: ['#ff8a5c'], deep: '#1b6b8a', shallow: '#46b0b0' },
  volcano:   { g: '#5a4a46', g2: '#73605a', g3: '#3e3230', sand: '#7a6458', leaf: '#4a3a32', leaf2: '#6a4e3e', bark: '#3a2a22', rock: '#6e5a55', flower: ['#ff9a3c'], deep: '#a8321a', shallow: '#ff7a2a' },
  summit:    { g: '#c9d4dc', g2: '#e6eef2', g3: '#a6b4c0', sand: '#d8dde2', leaf: '#3e6a5a', leaf2: '#6a9a84', bark: '#5a4a40', rock: '#9aa2ac', flower: ['#ffffff'], deep: '#2a5a7a', shallow: '#6ab0c8' },
  swamp:     { g: '#5f7a44', g2: '#7a9450', g3: '#465c33', sand: '#8a7a52', leaf: '#3a5a32', leaf2: '#5e7e40', bark: '#4a3a28', rock: '#7a7a68', flower: ['#e0ff8a', '#ffffff'], deep: '#2a4a3a', shallow: '#4a7a5a' },
};
P.bio = (b) => BIO[b] || BIO.meadow;
P.water = (b) => { const B = P.bio(b); return { deep: hex(B.deep).map(v => v / 255), shallow: hex(B.shallow).map(v => v / 255) }; };

// ---------- canvas helpers ----------
// a room's picture canvas: kept in memory for reading (the normal map), or on the GPU after the Xbox's
// Edge left holes in one (P.gpuCanvas, set by 95_hd.js when a repaint that way comes out whole)
P.roomCtx = (cv) => cv.getContext('2d', { willReadFrequently: !P.gpuCanvas });
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
function ell(g, cx, cy, rx, ry, fill, rot) { g.beginPath(); g.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
// A lit ellipse: highlight toward the sun (upper left), shade at the far edge.
function orb(g, cx, cy, rx, ry, base, opts) {
  opts = opts || {};
  const c = hex(base);
  const gr = g.createRadialGradient(cx - rx * 0.38, cy - ry * 0.42, 0.1, cx, cy, Math.max(rx, ry) * 1.05);
  gr.addColorStop(0, css(lit(c, opts.hi === undefined ? 0.35 : opts.hi)));
  gr.addColorStop(0.45, css(c));
  gr.addColorStop(1, css(dim(c, opts.lo === undefined ? 0.45 : opts.lo)));
  ell(g, cx, cy, rx, ry, gr, opts.rot);
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function vgrad(g, y0, y1, c0, c1) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; }

P.h = { hex, css, mix, lit, dim, mk, ell, orb, rrect, vgrad };
// A faceted stone: an irregular polygon lit from the upper left, with a flat top face, crisp
// edges and sometimes a crack. Used for cave walls and cave mouths instead of round lumps.
P.slab = function (g, cx, cy, rx, ry, col, R, o) {
  o = o || {};
  const n = 6 + ((R() * 3) | 0), pts = [], TAU = Math.PI * 2, a0 = R() * TAU;
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU + (R() - 0.5) * 0.5, k = 0.8 + R() * 0.2; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  const path = (ps) => { g.beginPath(); ps.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  if (o.shadow !== false) { g.save(); g.translate(rx * 0.22 + 0.6, ry * 0.3 + 0.8); path(pts); g.fillStyle = 'rgba(8,6,12,' + (o.shadowA || 0.38) + ')'; g.fill(); g.restore(); }
  path(pts);
  const gr = g.createLinearGradient(cx - rx, cy - ry, cx + rx * 0.5, cy + ry); gr.addColorStop(0, css(lit(col, 0.12))); gr.addColorStop(1, css(dim(col, 0.55)));
  g.fillStyle = gr; g.fill();
  const top = pts.map(([x, y]) => [cx - rx * 0.1 + (x - cx) * 0.7, cy - ry * 0.2 + (y - cy) * 0.6]);
  path(top);
  const tg = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); tg.addColorStop(0, css(lit(col, o.topLit || 0.34))); tg.addColorStop(1, css(lit(col, 0.02)));
  g.fillStyle = tg; g.fill();
  g.lineJoin = 'round';
  g.strokeStyle = css(dim(col, 0.7), 0.85); g.lineWidth = 0.35; path(pts); g.stroke();
  // a bright rim along the top face's upper-left edges
  g.strokeStyle = css(lit(col, 0.55), 0.55); g.lineWidth = 0.3; g.beginPath();
  top.forEach(([x, y], i) => { const [px, py] = top[(i + n - 1) % n]; if (x + y < cx + cy - 0.5 || px + py < cx + cy - 0.5) { g.moveTo(px, py); g.lineTo(x, y); } }); g.stroke();
  if (R() < (o.crack === undefined ? 0.45 : o.crack)) {
    g.strokeStyle = css(dim(col, 0.75), 0.8); g.lineWidth = 0.3; g.beginPath();
    let x = cx + (R() - 0.5) * rx, y = cy - ry * 0.4; g.moveTo(x, y);
    for (let i = 0; i < 3; i++) { x += (R() - 0.5) * rx * 0.5; y += ry * 0.3; g.lineTo(x, y); } g.stroke();
  }
};
// A cave mouth set into a small rocky outcrop: rough stones frame an arch, darkness deepens
// inside, moss on the lintel, a trodden threshold. x, y = the door tile's top left.
// (w: the mouth's width, 16 or 32 for a two-wide mouth, H1)
P.caveMouth = function (g, x, y, rockC, moss, earth, R, w) {
  const e = (w || 16) - 16, c = x + 8 + e / 2;
  // trodden path fanning out below
  const pg = g.createRadialGradient(c, y + 17, 1, c, y + 19, 12 + e / 2); pg.addColorStop(0, css(earth, 0.9)); pg.addColorStop(1, css(earth, 0));
  g.fillStyle = pg; g.beginPath(); g.ellipse(c, y + 18, 11 + e / 2, 7, 0, 0, Math.PI * 2); g.fill();
  // the outcrop behind and around the arch
  P.slab(g, c, y + 1, 11 + e / 2, 6.5, dim(rockC, 0.15), R, { crack: 0.3 });
  P.slab(g, x - 0.5, y + 8, 5, 8, rockC, R, { crack: 0.2 });
  P.slab(g, x + 16.5 + e, y + 8, 5, 8, dim(rockC, 0.05), R, { crack: 0.2 });
  // the opening: an arch whose dark deepens toward the back
  const mouth = () => { g.beginPath(); g.moveTo(x + 2.6, y + 16.2); g.lineTo(x + 2.8, y + 10); g.quadraticCurveTo(x + 3.2, y + 4.4 - e / 8, c, y + 4.2 - e / 8); g.quadraticCurveTo(x + 12.8 + e, y + 4.4 - e / 8, x + 13.2 + e, y + 10); g.lineTo(x + 13.4 + e, y + 16.2); g.closePath(); };
  mouth();
  const mg = g.createLinearGradient(0, y + 4, 0, y + 16.5); mg.addColorStop(0, '#030305'); mg.addColorStop(0.65, '#0d0a0c'); mg.addColorStop(1, css(dim(earth, 0.7)));
  g.fillStyle = mg; g.fill();
  // inner walls: a sliver of lit rock on the left, shadow on the right
  g.save(); mouth(); g.clip();
  const lw = g.createLinearGradient(x + 2.6, 0, x + 6, 0); lw.addColorStop(0, css(dim(rockC, 0.25), 0.9)); lw.addColorStop(1, css(dim(rockC, 0.25), 0)); g.fillStyle = lw; g.fillRect(x + 2.6, y + 4, 4, 12.4);
  const rw = g.createLinearGradient(x + 13.4 + e, 0, x + 11 + e, 0); rw.addColorStop(0, 'rgba(0,0,0,0.6)'); rw.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rw; g.fillRect(x + 10.4 + e, y + 2, 3, 14.4);
  g.restore();
  // lintel and jambs over the opening's edge
  P.slab(g, c, y + 3.6 - e / 8, 6.4 + e / 2, 2.6, lit(rockC, 0.06), R, { shadowA: 0.5, crack: 0 });
  P.slab(g, x + 2.4, y + 12, 2.6, 4.2, dim(rockC, 0.05), R, { crack: 0 });
  P.slab(g, x + 13.6 + e, y + 12.4, 2.4, 3.8, dim(rockC, 0.12), R, { crack: 0 });
  // moss and grass on the top stones, pebbles at the foot
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const sx = x + 1 + R() * (14 + e), sy = y - 3 + R() * 4, len = 1.2 + R() * 1.6;
    g.strokeStyle = css(i & 1 ? moss : lit(moss, 0.25), 0.9); g.lineWidth = 0.35; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (R() - 0.5), sy - len); g.stroke();
  }
  for (let i = 0; i < 3; i++) ell(g, x + 3 + R() * (10 + e), y - 1 + R() * 3, 1.6 + R(), 0.8, css(moss, 0.7));
  for (let i = 0; i < 4; i++) P.slab(g, x + (R() < 0.5 ? 1 + R() * 3 : 12 + e + R() * 3), y + 16 + R() * 2.5, 0.9 + R() * 0.6, 0.7 + R() * 0.4, rockC, R, { crack: 0 });
};
// ---------- atlas ----------
const ATLAS = 2048;
// The atlas is a list of 2048 px pages. Each page: { canvas, ctx, shelf, tex, dirty, pending[] }.
P.initAtlas = function () {
  P.pages = [];
  newPage();
  P.S = {};
};
function newPage() {
  const canvas = mk(ATLAS, ATLAS);
  // pages added after start-up are filled one rectangle at a time instead of re-uploading 16 MB
  const pg = { canvas, ctx: canvas.getContext('2d', { willReadFrequently: true }), shelf: { x: 2, y: 2, h: 0 }, tex: null, dirty: !P.ready, pending: [] };
  P.pages.push(pg);
  P.canvas = canvas; P.ctx = pg.ctx;
  return pg;
}
function place(pw, ph) {
  let pg = P.pages[P.pages.length - 1], sh = pg.shelf;
  if (sh.x + pw > ATLAS) { sh.x = 2; sh.y += sh.h + 2; sh.h = 0; }
  if (sh.y + ph > ATLAS) { pg = newPage(); sh = pg.shelf; }
  const x = sh.x + 1, y = sh.y + 1;
  sh.x += pw + 2; sh.h = Math.max(sh.h, ph);
  return { pg, x, y };
}
// Add an already painted ImageData (at PS px per game px) as sprite 'name'.
P.addImage = function (name, img, w, h, ax, ay) {
  const { pg, x, y } = place(img.width + 2, img.height + 2);
  pg.ctx.putImageData(img, x, y);
  if (!pg.dirty) pg.pending.push({ x, y, img });
  P.S[name] = { w, h, ax, ay, pg, u0: x / ATLAS, v0: y / ATLAS, u1: (x + img.width) / ATLAS, v1: (y + img.height) / ATLAS };
  return P.S[name];
};
// Paint a sprite of w x h game px with anchor (ax, ay); fn(g) draws in game px.
P.add = function (name, w, h, ax, ay, fn) {
  const pw = Math.ceil(w * PS) + 2, ph = Math.ceil(h * PS) + 2;
  const { pg, x, y } = place(pw, ph);
  const g = pg.ctx;
  g.save(); g.beginPath(); g.rect(x - 1, y - 1, pw, ph); g.clip();
  g.translate(x, y); g.scale(PS, PS);
  fn(g);
  g.restore();
  P.S[name] = { w, h, ax, ay, pg, u0: x / ATLAS, v0: y / ATLAS, u1: (x + w * PS) / ATLAS, v1: (y + h * PS) / ATLAS };
  // once the page is on the GPU, upload just this sprite's rectangle instead of the whole 2048 px page
  if (!pg.dirty) pg.pending.push({ x: x - 1, y: y - 1, img: g.getImageData(x - 1, y - 1, pw, ph) });
  return P.S[name];
};

// ---------- generic sprites ----------
function paintCommon() {
  P.add('glow', 32, 32, 16, 16, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  P.add('shadow', 32, 16, 16, 8, (g) => { g.save(); g.scale(1, 0.5); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(10,18,30,0.55)'); gr.addColorStop(0.6, 'rgba(10,18,30,0.3)'); gr.addColorStop(1, 'rgba(10,18,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); g.restore(); });
  P.add('dust', 10, 10, 5, 5, (g) => { const gr = g.createRadialGradient(5, 5, 0, 5, 5, 5); gr.addColorStop(0, 'rgba(240,232,210,0.9)'); gr.addColorStop(1, 'rgba(240,232,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 10, 10); });
  P.add('star', 6, 6, 3, 3, (g) => { g.fillStyle = '#fff6b0'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i & 1 ? 1.1 : 3; g.lineTo(3 + Math.cos(a) * r, 3 + Math.sin(a) * r); } g.fill(); });
  P.add('pebble', 6, 6, 3, 3, (g) => orb(g, 3, 3, 2.4, 2.1, '#9a8f80'));
  P.add('white', 4, 4, 0, 0, (g) => { g.fillStyle = '#fff'; g.fillRect(-1, -1, 6, 6); });
  // flame: a soft teardrop, white-hot core to orange edge (tinted and layered by the renderer)
  P.add('flame', 8, 12, 4, 11.5, (g) => {
    g.beginPath(); g.moveTo(4, 0.3); g.bezierCurveTo(5.5, 3.5, 7.6, 6.5, 7.4, 8.6); g.bezierCurveTo(7.2, 11, 5.6, 11.8, 4, 11.8); g.bezierCurveTo(2.4, 11.8, 0.8, 11, 0.6, 8.6); g.bezierCurveTo(0.4, 6.5, 2.5, 3.5, 4, 0.3); g.closePath();
    const gr = g.createRadialGradient(4, 9, 0.3, 4, 8, 6.5); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.35, '#ffd060'); gr.addColorStop(0.75, '#ff7a20'); gr.addColorStop(1, 'rgba(220,60,10,0.6)');
    g.fillStyle = gr; g.fill();
  });
  P.add('chev', 8, 6, 4, 3, (g) => { g.strokeStyle = 'rgba(230,230,240,0.9)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(1, 5); g.lineTo(4, 1.5); g.lineTo(7, 5); g.stroke(); });
  // soft streak for sword trails: bright core, feathered edges
  P.add('streak', 16, 4, 8, 2, (g) => {
    const gx = g.createLinearGradient(0, 0, 16, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.3, 'rgba(255,255,255,1)'); gx.addColorStop(0.7, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx; g.fillRect(0, 0, 16, 4);
    g.globalCompositeOperation = 'destination-in';
    const gy = g.createLinearGradient(0, 0, 0, 4); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.5, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gy; g.fillRect(0, 0, 16, 4);
    g.globalCompositeOperation = 'source-over';
  });
  // sword blade: points up; anchor at the grip
  P.add('blade', 6, 20, 3, 17, (g) => {
    const gr = g.createLinearGradient(1.5, 0, 4.5, 0); gr.addColorStop(0, '#9aa6b8'); gr.addColorStop(0.45, '#ffffff'); gr.addColorStop(0.55, '#dfe6f0'); gr.addColorStop(1, '#7d889c');
    g.fillStyle = gr; g.beginPath(); g.moveTo(3, 0.2); g.lineTo(4.4, 2.2); g.lineTo(4.4, 14); g.lineTo(1.6, 14); g.lineTo(1.6, 2.2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,135,160,0.6)'; g.fillRect(2.85, 2.5, 0.3, 11);
    g.fillStyle = vgrad(g, 14, 15.6, '#f2c94c', '#a8751e'); rrect(g, 0.2, 14, 5.6, 1.6, 0.6); g.fill();
    g.fillStyle = vgrad(g, 15.6, 19.5, '#7a4a2a', '#4a2a18'); g.fillRect(2.2, 15.6, 1.6, 3.4);
    orb(g, 3, 19.4, 1.1, 1.0, '#f2c94c', { hi: 0.5 });
  });
  // pickups: a scallop shell (currency) in two colours, and a heart
  for (const [nm, base, rib] of [['p_shell', '#f2b65a', '#c27a2e'], ['p_shell5', '#7fb8f0', '#3f6fb8']]) P.add(nm, 10, 10, 5, 9, (g) => {
    g.beginPath(); g.moveTo(5, 9.2);
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.08 + i * 0.105); g.lineTo(5 + Math.cos(a) * 4.6, 6.2 + Math.sin(a) * 5.6); }
    g.closePath();
    const gr = g.createRadialGradient(3.6, 2.8, 0.3, 5, 5.5, 6); gr.addColorStop(0, css(lit(hex(base), 0.55))); gr.addColorStop(0.5, base); gr.addColorStop(1, css(dim(hex(base), 0.35)));
    g.fillStyle = gr; g.fill();
    g.strokeStyle = css(hex(rib), 0.7); g.lineWidth = 0.35;
    for (let i = 1; i < 8; i++) { const a = Math.PI * (1.08 + i * 0.105); g.beginPath(); g.moveTo(5, 9); g.lineTo(5 + Math.cos(a) * 4.3, 6.2 + Math.sin(a) * 5.2); g.stroke(); }
    g.fillStyle = css(dim(hex(base), 0.2)); rrect(g, 3.4, 8.2, 3.2, 1.4, 0.5); g.fill();
  });
  P.add('p_heart', 10, 9, 5, 8.5, (g) => {
    g.beginPath(); g.moveTo(5, 8.6); g.bezierCurveTo(-1.5, 4, 1.2, -1.2, 5, 2.4); g.bezierCurveTo(8.8, -1.2, 11.5, 4, 5, 8.6); g.closePath();
    const gr = g.createRadialGradient(3.2, 2.6, 0.2, 5, 4.5, 6); gr.addColorStop(0, '#ffb0b8'); gr.addColorStop(0.35, '#ec3d4e'); gr.addColorStop(1, '#8a1426');
    g.fillStyle = gr; g.fill();
    ell(g, 3.1, 3.0, 1.2, 0.8, 'rgba(255,255,255,0.7)', -0.6);
  });
  for (let i = 0; i < 3; i++) P.add('tuftg' + i, 8, 8, 4, 8, (g) => tuft(g, i, '#ffffff', '#ffffff'));
}
function tuft(g, i, c0, c1) {
  const R = HH.rng(77 + i * 13);
  const n = 5 + i;
  for (let k = 0; k < n; k++) {
    const bx = 4 + (R() - 0.5) * 4, lean = (R() - 0.5) * 3.2, hgt = 4.5 + R() * 3;
    const gr = g.createLinearGradient(0, 8, 0, 8 - hgt);
    gr.addColorStop(0, 'rgba(60,90,40,1)'); gr.addColorStop(1, 'rgba(230,255,190,1)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(bx - 0.55, 8); g.quadraticCurveTo(bx + lean * 0.3, 8 - hgt * 0.6, bx + lean, 8 - hgt); g.quadraticCurveTo(bx + lean * 0.3 + 0.3, 8 - hgt * 0.5, bx + 0.55, 8); g.fill();
  }
}

// ---------- flora per biome (painted on demand) ----------
P.flora = function (biome) {
  const key = 'tree_' + biome + '0';
  if (P.S[key]) return;
  const B = P.bio(biome);
  for (let v = 0; v < 3; v++) {
    P.add('tree_' + biome + v, 32, 30, 16, 28, (g) => canopy(g, B, 16, 15, 14 + v * 0.6, 13, 900 + v * 31));
    P.add('bush_' + biome + v, 18, 15, 9, 14, (g) => canopy(g, B, 9, 8, 8, 6.8, 300 + v * 17));
  }
  P.add('trunk_' + biome, 8, 9, 4, 9, (g) => {
    const c = hex(B.bark);
    const gr = g.createLinearGradient(1.5, 0, 6.5, 0); gr.addColorStop(0, css(lit(c, 0.25))); gr.addColorStop(0.6, css(c)); gr.addColorStop(1, css(dim(c, 0.5)));
    g.fillStyle = gr; g.beginPath(); g.moveTo(2.6, 0); g.lineTo(5.4, 0); g.lineTo(6.6, 8.5); g.quadraticCurveTo(4, 9.2, 1.4, 8.5); g.closePath(); g.fill();
  });
};
function canopy(g, B, cx, cy, rx, ry, seed) {
  const R = HH.rng(seed);
  const leaf = hex(B.leaf), leaf2 = hex(B.leaf2);
  // dark mass
  orb(g, cx + 0.6, cy + 0.8, rx, ry, css(dim(leaf, 0.25)), { hi: 0.1, lo: 0.5 });
  // leaf clusters, lighter toward the sun
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.82;
    const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    const sun = Math.max(0, (-(x - cx) / rx - (y - cy) / ry) * 0.5 + 0.35);
    const col = mix(leaf, leaf2, Math.min(1, sun + R() * 0.3));
    const r = 2 + R() * 2.6;
    orb(g, x, y, r, r * 0.85, css(col), { hi: 0.28 + sun * 0.25, lo: 0.35 });
  }
  // rim highlights
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * (1.0 + R() * 0.6), x = cx + Math.cos(a) * rx * 0.7, y = cy + Math.sin(a) * ry * 0.7;
    ell(g, x, y, 1.2 + R(), 0.8 + R() * 0.6, css(lit(leaf2, 0.45), 0.75));
  }
}

// ---------- hero (original design: straw hat with a red band, teal tunic, red scarf) ----------
const HERO = { skin: '#f2c29a', hair: '#4a2e1e', tunic: '#2f9c94', tunic2: '#1f6f6a', belt: '#6b4326', boot: '#5a3a24', pants: '#3a3550', hat: '#e6c776', band: '#c8433a', scarf: '#d8473c', eye: '#1e2233' };
P.HERO = HERO;
function paintHero() {
  const H = HERO;
  P.add('h_leg', 4, 6, 2, 0.3, (g) => {
    g.fillStyle = vgrad(g, 0, 3, H.pants, css(dim(hex(H.pants), 0.3))); rrect(g, 0.6, 0, 2.8, 3.4, 1); g.fill();
    orb(g, 2, 4.4, 1.7, 1.5, H.boot, { hi: 0.3 });
  });
  const torso = (g, back, side) => {
    const w = side ? 7 : 9, x0 = side ? 1 : 0;
    const gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, css(lit(hex(H.tunic), 0.3))); gr.addColorStop(0.5, H.tunic); gr.addColorStop(1, H.tunic2);
    g.fillStyle = gr; rrect(g, x0, 0.4, w, 7.2, 2.6); g.fill();
    g.fillStyle = H.belt; g.fillRect(x0 + 0.3, 5, w - 0.6, 1.2);
    if (!back && !side) { orb(g, 4.5, 5.6, 0.9, 0.7, '#f2c94c', { hi: 0.6 }); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(4.2, 1, 0.6, 3.6); }
  };
  P.add('h_torso_f', 9, 8, 4.5, 7.6, (g) => torso(g, false, false));
  P.add('h_torso_b', 9, 8, 4.5, 7.6, (g) => torso(g, true, false));
  P.add('h_torso_s', 9, 8, 4.5, 7.6, (g) => torso(g, false, true));
  P.add('h_arm', 3, 6.5, 1.5, 0.6, (g) => {
    g.fillStyle = vgrad(g, 0, 4, css(lit(hex(H.tunic), 0.2)), H.tunic2); rrect(g, 0.2, 0, 2.6, 4.2, 1.2); g.fill();
    orb(g, 1.5, 5.2, 1.3, 1.2, H.skin, { hi: 0.3 });
  });
  const face = (g, view) => {
    orb(g, 5, 5, 4.4, 4.2, H.skin, { hi: 0.25, lo: 0.3 });
    if (view === 'b') { orb(g, 5, 4.2, 4.5, 4.1, H.hair, { hi: 0.2 }); return; }
    if (view === 'f') {
      g.fillStyle = H.hair; g.beginPath(); g.ellipse(5, 2.6, 4.5, 2.6, 0, Math.PI, 0); g.fill();
      for (const ex of [3.3, 6.7]) { ell(g, ex, 5.4, 0.75, 1.0, H.eye); ell(g, ex - 0.25, 5.0, 0.3, 0.3, '#ffffff'); }
      ell(g, 2.4, 6.7, 0.9, 0.5, 'rgba(240,120,110,0.45)'); ell(g, 7.6, 6.7, 0.9, 0.5, 'rgba(240,120,110,0.45)');
    } else {
      g.fillStyle = H.hair; g.beginPath(); g.ellipse(4.2, 3.4, 4.3, 3.4, -0.3, Math.PI * 0.85, Math.PI * 2.1); g.fill();
      ell(g, 7.0, 5.3, 0.65, 0.95, H.eye); ell(g, 6.8, 4.9, 0.25, 0.25, '#ffffff');
      ell(g, 9.1, 5.9, 0.6, 0.5, css(dim(hex(H.skin), 0.15)));
    }
  };
  P.add('h_head_f', 10, 10, 5, 9.2, (g) => face(g, 'f'));
  P.add('h_head_b', 10, 10, 5, 9.2, (g) => face(g, 'b'));
  P.add('h_head_s', 10, 10, 5, 9.2, (g) => face(g, 's'));
  const hat = (g, side) => {
    const bw = side ? 6.4 : 7.6;
    orb(g, 8, 6.2, bw, side ? 2.2 : 3.0, H.hat, { hi: 0.25, lo: 0.4 });
    g.fillStyle = 'rgba(120,90,40,0.25)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(8, 6.2, bw * (0.35 + i * 0.13), (side ? 2.2 : 3) * (0.35 + i * 0.13), 0, 0, Math.PI * 2); g.lineWidth = 0.12; g.strokeStyle = 'rgba(120,90,40,0.25)'; g.stroke(); }
    orb(g, side ? 7.4 : 8, 3.9, 3.6, 2.9, H.hat, { hi: 0.4, lo: 0.3 });
    g.fillStyle = H.band; g.beginPath(); g.ellipse(side ? 7.4 : 8, 5.0, 3.65, 1.0, 0, 0, Math.PI); g.fill();
  };
  P.add('h_hat_f', 16, 9, 8, 6.4, (g) => hat(g, false));
  P.add('h_hat_s', 16, 9, 8, 6.4, (g) => hat(g, true));
  P.add('h_scarf', 4, 4, 2, 2, (g) => orb(g, 2, 2, 1.9, 1.7, H.scarf, { hi: 0.12, lo: 0.3 }));
  paintGear();
}
// ---------- what the hero wears (Modern and Ultra): overlays drawn on the same rig ----------
// Each overlay has its base part's size and anchor, so it follows the leg, arm or hat it sits on.
const GEAR = { dash: '#e07a2e', glove1: '#8a5a34', glove2: '#8c5ccc', ring1: '#3f8fe0', ring2: '#a35ae0', gold: '#e8c25a', bracer: '#d8782e', feather: '#38c0a8', wood: '#9a6a3c', shell: '#7fe3d2' };
P.GEAR = GEAR;
function paintGear() {
  const G = GEAR;
  // Dash Boots: tall orange boots with a pale lace line and a dark sole
  P.add('h_leg_dash', 4, 6, 2, 0.3, (g) => {
    g.fillStyle = vgrad(g, 2, 6, css(lit(hex(G.dash), 0.25)), css(dim(hex(G.dash), 0.35))); rrect(g, 0.25, 2.1, 3.5, 3.7, 1.1); g.fill();
    g.fillStyle = css(dim(hex(G.dash), 0.6)); rrect(g, 0.1, 5.15, 3.8, 0.85, 0.4); g.fill();
    g.fillStyle = 'rgba(255,240,210,0.75)'; g.fillRect(1.7, 2.5, 0.6, 1.6);
    g.fillStyle = css(lit(hex(G.dash), 0.4)); g.fillRect(0.3, 2.1, 3.4, 0.55);
  });
  // gloves over the hand, with a cuff; ring band and stone; the Bear Bracer on the forearm
  for (const t of [1, 2]) P.add('h_arm_glove' + t, 3, 6.5, 1.5, 0.6, (g) => {
    const c = G['glove' + t];
    g.fillStyle = css(lit(hex(c), 0.15)); rrect(g, 0.05, 3.6, 2.9, 1.1, 0.4); g.fill();
    orb(g, 1.5, 5.25, 1.45, 1.35, c, { hi: 0.3 });
  });
  for (const t of [1, 2]) P.add('h_arm_ring' + t, 3, 6.5, 1.5, 0.6, (g) => {
    g.strokeStyle = G.gold; g.lineWidth = 0.45; g.beginPath(); g.ellipse(1.5, 5.05, 1.3, 0.38, 0, 0, Math.PI); g.stroke();
    orb(g, 2.35, 5.1, 0.5, 0.5, G['ring' + t], { hi: 0.7 });
  });
  P.add('h_arm_bracer', 3, 6.5, 1.5, 0.6, (g) => {
    g.fillStyle = vgrad(g, 2.4, 3.8, css(lit(hex(G.bracer), 0.25)), css(dim(hex(G.bracer), 0.3))); rrect(g, 0, 2.5, 3, 1.3, 0.4); g.fill();
    for (const x of [0.8, 2.2]) orb(g, x, 3.15, 0.3, 0.3, G.gold, { hi: 0.7 });
  });
  // the Spring Feather tucked in the hat band
  const feather = (g, cx) => {
    g.fillStyle = vgrad(g, 0, 5, css(lit(hex(G.feather), 0.35)), css(dim(hex(G.feather), 0.25)));
    g.beginPath(); g.moveTo(cx + 2.6, 5.2); g.quadraticCurveTo(cx + 2.4, 1.6, cx + 5.6, 0.2); g.quadraticCurveTo(cx + 5.4, 3.4, cx + 3.4, 5.4); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(cx + 2.9, 5.3); g.quadraticCurveTo(cx + 3.4, 2.4, cx + 5.5, 0.3); g.stroke();
  };
  P.add('h_hat_f_feather', 16, 9, 8, 6.4, (g) => feather(g, 8));
  P.add('h_hat_s_feather', 16, 9, 8, 6.4, (g) => feather(g, 6.6));
  // the Storm Lantern hanging at the belt
  P.add('h_lantern', 3, 4.4, 1.5, 0.2, (g) => {
    g.strokeStyle = css(dim(hex(G.gold), 0.4)); g.lineWidth = 0.3; g.beginPath(); g.arc(1.5, 0.8, 0.6, Math.PI, 0); g.stroke();
    g.fillStyle = G.gold; rrect(g, 0.5, 0.8, 2, 0.6, 0.2); g.fill(); rrect(g, 0.4, 3.5, 2.2, 0.7, 0.25); g.fill();
    g.fillStyle = 'rgba(255,236,160,0.95)'; g.fillRect(0.75, 1.4, 1.5, 2.1);
    orb(g, 1.5, 2.5, 0.45, 0.6, '#ff9a2a', { hi: 0.8 });
  });
  // shields, by tier: Driftwood (planks) and Shellback (ridged shell). Face, back and edge-on
  const SHAPE = (g, w, h) => { g.beginPath(); g.moveTo(0.3, 0.6); g.lineTo(w - 0.3, 0.6); g.lineTo(w - 0.3, h * 0.45); g.quadraticCurveTo(w - 0.3, h * 0.88, w / 2, h - 0.2); g.quadraticCurveTo(0.3, h * 0.88, 0.3, h * 0.45); g.closePath(); };
  for (const t of [1, 2]) {
    const c = hex(t === 1 ? G.wood : G.shell);
    P.add('h_shield' + t + '_f', 6, 7, 3, 3.5, (g) => {
      const gr = g.createLinearGradient(0, 0, 6, 7); gr.addColorStop(0, css(lit(c, 0.35))); gr.addColorStop(0.55, css(c)); gr.addColorStop(1, css(dim(c, 0.4)));
      g.fillStyle = gr; SHAPE(g, 6, 7); g.fill();
      g.lineWidth = 0.6; g.strokeStyle = G.gold; SHAPE(g, 6, 7); g.stroke(); // a gold rim, so it reads against the tunic
      g.lineWidth = 0.18; g.strokeStyle = css(dim(c, 0.7)); SHAPE(g, 6, 7); g.stroke();
      if (t === 1) { g.strokeStyle = css(dim(c, 0.45), 0.8); g.lineWidth = 0.22; for (const x of [2, 4]) { g.beginPath(); g.moveTo(x, 0.7); g.lineTo(x, 6.2); g.stroke(); } g.fillStyle = css(lit(c, 0.1)); g.fillRect(0.4, 2.2, 5.2, 0.7); }
      else { g.strokeStyle = css(lit(c, 0.45), 0.85); g.lineWidth = 0.28; for (const r of [1.2, 2.2]) { g.beginPath(); g.arc(3, 6.4, r * 1.6, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } }
      orb(g, 3, 3.1, 0.7, 0.7, G.gold, { hi: 0.7 });
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(1.6, 1.8, 0.9, 0.5, -0.5, 0, Math.PI * 2); g.fill();
    });
    P.add('h_shield' + t + '_back', 6, 7, 3, 3.5, (g) => {
      g.fillStyle = css(dim(c, 0.3)); SHAPE(g, 6, 7); g.fill();
      g.lineWidth = 0.6; g.strokeStyle = css(dim(hex(G.gold), 0.2)); SHAPE(g, 6, 7); g.stroke();
      g.fillStyle = css(dim(hex(HERO.belt), 0.1)); g.fillRect(0.6, 2.6, 4.8, 0.8);
    });
    P.add('h_shield' + t + '_s', 2.6, 7, 1.3, 3.5, (g) => {
      const gr = g.createLinearGradient(0, 0, 2.6, 0); gr.addColorStop(0, css(dim(c, 0.35))); gr.addColorStop(1, css(lit(c, 0.25)));
      g.fillStyle = gr; rrect(g, 0.3, 0.5, 2, 6.2, 1); g.fill();
      g.lineWidth = 0.5; g.strokeStyle = G.gold; rrect(g, 0.3, 0.5, 2, 6.2, 1); g.stroke();
      orb(g, 1.7, 3.1, 0.45, 0.45, G.gold, { hi: 0.7 });
    });
  }
}

// ---------- crab (Spitcrab): painted shell, claws, legs and eye stalks ----------
function paintCrab() {
  for (const [v, base] of [[0, '#d9583a'], [1, '#3f7fd0']]) {
    P.add('c_shell' + v, 16, 12, 8, 6, (g) => {
      orb(g, 8, 6.2, 7.2, 5.2, base, { hi: 0.4, lo: 0.5 });
      const c = hex(base);
      g.strokeStyle = css(dim(c, 0.35), 0.6); g.lineWidth = 0.35;
      g.beginPath(); g.ellipse(8, 7, 5.5, 3.4, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      for (const [x, y] of [[5, 5], [10.5, 4.6], [8, 8.5]]) ell(g, x, y, 0.8, 0.6, css(lit(c, 0.25), 0.7));
      ell(g, 5.6, 3.6, 2.2, 1.0, 'rgba(255,255,255,0.45)', -0.3);
    });
    P.add('c_claw' + v, 7, 6, 1.2, 3, (g) => {
      orb(g, 4, 3, 3, 2.4, base, { hi: 0.45 });
      g.fillStyle = css(dim(hex(base), 0.6)); g.beginPath(); g.moveTo(7, 3); g.lineTo(4.2, 2.6); g.lineTo(4.2, 3.4); g.closePath(); g.fill();
    });
    P.add('c_leg' + v, 2, 6, 1, 0.3, (g) => { g.fillStyle = vgrad(g, 0, 6, css(dim(hex(base), 0.15)), css(dim(hex(base), 0.55))); rrect(g, 0.3, 0, 1.4, 6, 0.6); g.fill(); });
  }
  P.add('c_eye', 3, 5, 1.5, 4.6, (g) => { g.fillStyle = '#7a3a2a'; g.fillRect(1.2, 1.8, 0.6, 3); ell(g, 1.5, 1.6, 1.3, 1.3, '#ffffff'); ell(g, 1.7, 1.6, 0.6, 0.7, '#1e2233'); });
}

P.init = function () {
  P.initAtlas();
  paintCommon();
  paintHero();
  paintCrab();
  for (const b of ['meadow', 'forest', 'lake']) P.flora(b);
  P.ready = true;
  for (const pg of P.pages) pg.dirty = true; // uploaded whole once, at the first sync
};

// Water mask at 4 texels per tile, box-blurred so shorelines come out rounded.
function smoothMask(m16) {
  const W = 64, H = 44, a = new Float32Array(W * H), b = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = m16[(y >> 2) * 16 + (x >> 2)];
  const R = 2;
  for (let pass = 0; pass < 1; pass++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let d = -R; d <= R; d++) t += a[y * W + Math.max(0, Math.min(W - 1, x + d))]; b[y * W + x] = t / (2 * R + 1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let d = -R; d <= R; d++) t += b[Math.max(0, Math.min(H - 1, y + d)) * W + x]; a[y * W + x] = t / (2 * R + 1); }
  }
  const out = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) out[i] = Math.round(a[i]);
  return { data: out, w: W, h: H };
}
P.smoothMask = smoothMask;
// ---------- ground of one overworld screen ----------
// Returns { canvas, mask:Uint8Array(16x11), trees:[], bushes:[], tufts:[] } for the renderer.
// Painted a slice at a time (a generator) so neighbouring screens can be painted in the background
// over several frames; P.ground runs it to the end in one go.
P.groundGen = function* (room, biome, seed) {
  const B = P.bio(biome);
  const W = 256, H = 176;
  const cv = mk(W * PS, H * PS), g = P.roomCtx(cv);
  g.scale(PS, PS);
  const R = HH.rng(seed), R2 = HH.rng(seed ^ 0x5bd1e995);
  const T = (x, y) => room.get(Math.max(0, Math.min(15, x)), Math.max(0, Math.min(10, y)));
  const kind = (ch) => ch === null ? 'ground' : HH.world.tt(ch).k;
  const gC = hex(B.g), g2 = hex(B.g2), g3 = hex(B.g3), sand = hex(B.sand), rockC = hex(B.rock);
  // a ruin's archway (R1): the region's ruin stone, a little toward the land's rock
  const rs = room.pal && room.pal.ruinstone, ruinC = rs ? mix(hex(HH.gfx.col(rs[1])), rockC, 0.2) : rockC;
  // base and large colour variation
  g.fillStyle = css(gC); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const x = R() * W, y = R() * H, r = 18 + R() * 40, c = R() < 0.5 ? g2 : g3;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, css(c, 0.35)); gr.addColorStop(1, css(c, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  yield;
  const mask = new Uint8Array(16 * 11);
  const trees = [], bushes = [], tufts = [], extras = [];
  // per-tile underlay
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) { if (tx === 0) yield;
    const k = kind(room.get(tx, ty)), x = tx * 16, y = ty * 16;
    if (k === 'sand' || k === 'dock' || k === 'bridge' || k === 'water' || k === 'stairs') {
      const c = sand;
      const gr = g.createRadialGradient(x + 8, y + 8, 2, x + 8, y + 8, 14); gr.addColorStop(0, css(c, 1)); gr.addColorStop(0.7, css(c, 0.95)); gr.addColorStop(1, css(c, 0));
      g.fillStyle = gr; g.fillRect(x - 6, y - 6, 28, 28);
    }
    if (k === 'water') mask[ty * 16 + tx] = 255;
    if (k === 'tree') { const gr = g.createRadialGradient(x + 8, y + 9, 2, x + 8, y + 9, 15); gr.addColorStop(0, css(dim(g3, 0.3), 0.6)); gr.addColorStop(1, css(dim(g3, 0.3), 0)); g.fillStyle = gr; g.fillRect(x - 8, y - 8, 32, 32); }
  }
  // grass strokes and tufts
  g.lineCap = 'round';
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) { if (tx === 0) yield;
    const k = kind(room.get(tx, ty)), x = tx * 16, y = ty * 16;
    if (k !== 'ground' && k !== 'flowers' && k !== 'tree' && k !== 'bush') continue;
    for (let i = 0; i < 16; i++) {
      const sx = x + R() * 16, sy = y + R() * 16, len = 1.4 + R() * 2.2, lean = (R() - 0.5) * 1.6;
      const c = R() < 0.55 ? lit(g2, R() * 0.2) : dim(g3, R() * 0.2);
      g.strokeStyle = css(c, 0.7); g.lineWidth = 0.3 + R() * 0.25;
      g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + lean * 0.4, sy - len * 0.6, sx + lean, sy - len); g.stroke();
    }
    if ((k === 'ground' || k === 'flowers') && R() < 0.55) tufts.push({ x: x + 3 + R() * 10, y: y + 6 + R() * 9, v: (R() * 3) | 0, s: 0.8 + R() * 0.5 });
    if (P.ultra && (k === 'ground' || k === 'flowers')) for (let i = 0; i < 2; i++) if (R2() < 0.6) tufts.push({ x: x + 1 + R2() * 14, y: y + 3 + R2() * 12, v: (R2() * 3) | 0, s: 0.65 + R2() * 0.5 });
    if (k === 'flowers') for (let i = 0; i < 6; i++) {
      const fx = x + 2 + R() * 12, fy = y + 2 + R() * 12, fc = B.flower[(R() * B.flower.length) | 0];
      for (let p = 0; p < 5; p++) { const a = p * 1.2566; ell(g, fx + Math.cos(a) * 0.8, fy + Math.sin(a) * 0.8, 0.6, 0.6, fc); }
      ell(g, fx, fy, 0.45, 0.45, '#ffcf3a');
    }
  }
  // rocks, cliffs, statues, graves and other solid features, painted with sun and cast shadow
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) { if (tx === 0) yield;
    const ch = room.get(tx, ty), k = kind(ch), x = tx * 16, y = ty * 16;
    if (k === 'rock' || k === 'cracked' || k === 'boulder' || k === 'lightrock') {
      g.fillStyle = 'rgba(15,20,30,0.28)'; ell(g, x + 10, y + 11, 9, 7, 'rgba(15,20,30,0.25)');
      const n = k === 'rock' ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const rx = (k === 'rock' ? 5 + R() * 3 : 7), cx = x + (k === 'rock' ? 3 + R() * 10 : 8), cy = y + (k === 'rock' ? 4 + R() * 9 : 8.5);
        orb(g, cx, cy, rx, rx * 0.85, css(mix(rockC, [255, 255, 255], R() * 0.1)), { hi: 0.4, lo: 0.55 });
      }
      if (k === 'cracked') { g.strokeStyle = 'rgba(40,30,30,0.8)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(x + 5, y + 4); g.lineTo(x + 8, y + 8); g.lineTo(x + 6, y + 12); g.moveTo(x + 8, y + 8); g.lineTo(x + 12, y + 9); g.stroke(); }
    } else if (k === 'rubble') { // a ruin's fallen stones (R1)
      g.fillStyle = 'rgba(15,20,30,0.28)'; ell(g, x + 9, y + 12, 8, 4, 'rgba(15,20,30,0.25)');
      for (const [cx, cy, r] of [[5, 10.5, 3.6], [11, 11.5, 3.2], [8, 6, 3]]) orb(g, x + cx, y + cy, r, r * 0.8, css(mix(ruinC, [255, 255, 255], R() * 0.12)), { hi: 0.4, lo: 0.55 });
    } else if (k === 'lintel' || k === 'lintelend') { // cut stones across the column tops, reaching the tile's foot
      const end = k === 'lintelend';
      g.save(); g.beginPath();
      if (end) { g.moveTo(x, y + 3); g.lineTo(x + 8.5, y + 3); g.lineTo(x + 11, y + 6.5); g.lineTo(x + 13, y + 8); g.lineTo(x + 15.5, y + 12.5); g.lineTo(x + 15.5, y + 16); g.lineTo(x, y + 16); }
      else g.rect(x, y + 3, 16, 13);
      g.closePath(); g.clip();
      g.fillStyle = vgrad(g, y + 3, y + 16, css(lit(ruinC, 0.28)), css(dim(ruinC, 0.3))); g.fillRect(x, y, 16, 16);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y + 3, 16, 1);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + (end ? 6.5 : 7.5), y + 4); g.lineTo(x + (end ? 6.5 : 7.5), y + 15.5); g.stroke();
      if (end) { g.strokeStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.moveTo(x + 11, y + 7); g.lineTo(x + 10.2, y + 10); g.lineTo(x + 11.4, y + 12.5); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, y + 15, 16, 1);
      g.restore();
      g.fillStyle = 'rgba(70,110,50,0.5)'; ell(g, x + (end ? 4 : 10), y + 3.4, 2.4, 0.9, 'rgba(70,110,50,0.5)');
    } else if (k === 'colshaft' || k === 'colbase') { // a column: its shaft under the lintel, its plinth on the ground
      const base = k === 'colbase', h2 = base ? 12 : 16;
      if (base) ell(g, x + 10, y + 15, 7, 2.4, 'rgba(15,20,30,0.3)');
      const gr = g.createLinearGradient(x + 4, 0, x + 12, 0); gr.addColorStop(0, css(lit(ruinC, 0.3))); gr.addColorStop(0.5, css(ruinC)); gr.addColorStop(1, css(dim(ruinC, 0.4)));
      g.fillStyle = gr; g.fillRect(x + 4.5, y, 7, h2);
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 0.4; for (const sx of [6.8, 9.2]) { g.beginPath(); g.moveTo(x + sx, y); g.lineTo(x + sx, y + h2); g.stroke(); }
      if (base) { g.fillStyle = vgrad(g, y + 11, y + 16, css(lit(ruinC, 0.2)), css(dim(ruinC, 0.35))); rrect(g, x + 3, y + 11.5, 10, 4.2, 1); g.fill(); ell(g, x + 5.5, y + 11.6, 1.6, 0.8, 'rgba(70,110,50,0.5)'); }
    } else if (k === 'archshade' || k === 'archway') { // the ruin's sunlit floor through the arch, the lintel's shadow on it
      const fl = lit(mix(ruinC, sand, 0.25), 0.18);
      g.fillStyle = css(fl); g.fillRect(x, y, 16, 16);
      g.strokeStyle = css(mix(g2, fl, 0.35)); g.lineWidth = 0.7; g.beginPath();
      if (k === 'archshade') { g.moveTo(x, y + 10.5); g.lineTo(x + 16, y + 10.5); g.moveTo(x + 6.5, y + 3); g.lineTo(x + 6.5, y + 10.5); g.moveTo(x + 12.5, y + 10.5); g.lineTo(x + 12.5, y + 16); }
      else { g.moveTo(x, y + 5.5); g.lineTo(x + 16, y + 5.5); g.moveTo(x + 9.5, y); g.lineTo(x + 9.5, y + 5.5); g.moveTo(x + 4.5, y + 5.5); g.lineTo(x + 4.5, y + 16); }
      g.stroke();
      for (let i = 0; i < 3; i++) tufts.push({ x: x + 2 + R() * 12, y: y + 4 + R() * 11, v: (R() * 3) | 0, s: 0.6 + R() * 0.3 });
      if (k === 'archshade') { const gr = g.createLinearGradient(0, y, 0, y + 7); gr.addColorStop(0, 'rgba(15,12,20,0.75)'); gr.addColorStop(1, 'rgba(15,12,20,0)'); g.fillStyle = gr; g.fillRect(x, y, 16, 7); }
    } else if (k === 'ruintop' || k === 'ruincourse') { // a broken wall of the ruin: coursed stone, a jagged top with moss
      const tp = k === 'ruintop' ? [7, 6, 6, 5, 6, 8, 9, 9, 7, 5, 4, 4, 5, 7, 8, 7] : null;
      if (k === 'ruintop') ell(g, x + 9, y + 16, 9, 2, 'rgba(15,20,30,0.25)');
      g.save(); g.beginPath();
      if (tp) { g.moveTo(x, y + 16); for (let i = 0; i < 16; i++) { g.lineTo(x + i, y + tp[i]); g.lineTo(x + i + 1, y + tp[i]); } g.lineTo(x + 16, y + 16); }
      else g.rect(x, y, 16, 16);
      g.closePath(); g.clip();
      g.fillStyle = vgrad(g, y + (tp ? 4 : 0), y + 16, css(lit(ruinC, tp ? 0.22 : 0.08)), css(dim(ruinC, 0.3))); g.fillRect(x, y, 16, 16);
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 0.5; g.beginPath();
      for (const cy of tp ? [11, 15.5] : [4.5, 10.5, 15.5]) { g.moveTo(x, y + cy); g.lineTo(x + 16, y + cy); }
      for (const [cx, a, b] of tp ? [[9.5, 6, 11], [5.5, 11, 15.5], [12.5, 11, 15.5]] : [[3.5, 0, 4.5], [10.5, 4.5, 10.5], [6.5, 10.5, 15.5]]) { g.moveTo(x + cx, y + a); g.lineTo(x + cx, y + b); }
      g.stroke(); g.restore();
      if (tp) { g.fillStyle = 'rgba(255,255,255,0.2)'; for (let i = 0; i < 16; i++) g.fillRect(x + i, y + tp[i], 1, 0.8); ell(g, x + 11, y + 4.6, 2.2, 0.9, 'rgba(70,110,50,0.55)'); tufts.push({ x: x + 3, y: y + 6.5, v: 1, s: 0.6 }); }
    } else if (k === 'door' || k === 'entrance' || k === 'doorL') {
      P.caveMouth(g, x, y, rockC, dim(g2, 0.1), mix(sand, g3, 0.35), R, k === 'doorL' ? 32 : 16);
    } else if (k === 'doorR') { // drawn with its left half
    } else if (k === 'stairs') {
      for (let i = 0; i < 4; i++) { g.fillStyle = css(dim(rockC, 0.2 + i * 0.16)); rrect(g, x + 2 + i * 0.5, y + 2 + i * 3.4, 12 - i, 3, 0.8); g.fill(); }
    } else if (k === 'watcher' || k === 'watcherup') { // a hooded stone watcher (H1): asleep, or awake with lit eyes
      P.watcher(g, x, y, rockC, k === 'watcherup');
    } else if (k === 'grave' || k === 'statue' || k === 'post') {
      ell(g, x + 10, y + 13, 7, 3.5, 'rgba(15,20,30,0.3)');
      g.fillStyle = vgrad(g, y + 2, y + 15, css(lit(rockC, 0.25)), css(dim(rockC, 0.4))); rrect(g, x + 3, y + 2, 10, 13, k === 'grave' ? 4.5 : 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x + 4, y + 3, 1.2, 10);
    } else if (k === 'dock' || k === 'bridge') {
      for (let i = 0; i < 4; i++) { g.fillStyle = css(i & 1 ? [150, 105, 66] : [170, 122, 78]); g.fillRect(x, y + i * 4, 16, 3.6); }
      g.fillStyle = 'rgba(40,25,15,0.4)'; for (let i = 0; i < 4; i++) g.fillRect(x, y + i * 4 + 3.2, 16, 0.4);
    } else if (k === 'thicket') {
      bushes.push({ x: x + 8, y: y + 15, v: (R() * 3) | 0, s: 1.05 });
    } else if (k === 'tree') {
      trees.push({ x: x + 8, y: y + 15, v: (R() * 3) | 0, s: 0.95 + R() * 0.12, tx, ty });
    } else if (k === 'bush') {
      bushes.push({ x: x + 8, y: y + 15, v: (R() * 3) | 0, s: 0.95 + R() * 0.1 });
    } else if (k !== 'ground' && k !== 'flowers' && k !== 'sand' && k !== 'water') {
      extras.push({ tx, ty, k });
    }
  }
  // fallback: unsupported tiles drawn from the classic tile art, smoothed
  for (const e of extras) {
    const tile = HH.gfx.tile(e.k, room.pal, 0, 0);
    if (tile) { g.imageSmoothingEnabled = true; g.drawImage(tile, e.tx * 16, e.ty * 16, 16, 16); }
  }
  return { canvas: cv, mask: smoothMask(mask), trees, bushes, tufts };
};
P.watcher = function (g, x, y, c, up) {
  ell(g, x + 10, y + 14.5, 7, 2.6, 'rgba(15,20,30,0.32)');
  g.fillStyle = vgrad(g, y + 13, y + 16, css(lit(c, 0.1)), css(dim(c, 0.45))); rrect(g, x + 2, y + 13, 12, 3, 1); g.fill();
  // the robe
  g.beginPath(); g.moveTo(x + 5, y + 7); g.lineTo(x + 11, y + 7); g.lineTo(x + 13, y + 13.5); g.lineTo(x + 3, y + 13.5); g.closePath();
  const rg = g.createLinearGradient(x + 3, 0, x + 13, 0); rg.addColorStop(0, css(lit(c, 0.3))); rg.addColorStop(1, css(dim(c, 0.4)));
  g.fillStyle = rg; g.fill(); g.lineWidth = 0.6; g.strokeStyle = css(dim(c, 0.6)); g.stroke();
  g.strokeStyle = css(dim(c, 0.45), 0.8); g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + 6.6, y + 12); g.lineTo(x + 7, y + 13.4); g.moveTo(x + 9.4, y + 12); g.lineTo(x + 9, y + 13.4); g.stroke();
  // the folded hands
  ell(g, x + 8, y + 10.4, 1.9, 1.3, css(lit(c, 0.2)));
  // the hood, its face in shadow
  ell(g, x + 8, y + 5.2, 4.4, 4.2, css(dim(c, 0.1)));
  ell(g, x + 7.2, y + 4.2, 2.6, 2.4, css(lit(c, 0.25), 0.7));
  ell(g, x + 8, y + 6, 2.4, 2.2, css(dim(c, 0.75)));
  if (up) {
    for (const ex of [6.9, 9.1]) {
      const gl = g.createRadialGradient(x + ex, y + 5.9, 0, x + ex, y + 5.9, 2.4); gl.addColorStop(0, 'rgba(180,255,170,0.9)'); gl.addColorStop(1, 'rgba(120,230,120,0)');
      g.fillStyle = gl; g.fillRect(x + ex - 2.4, y + 3.5, 4.8, 4.8); ell(g, x + ex, y + 5.9, 0.6, 0.55, 'rgb(230,255,220)');
    }
  } else {
    g.strokeStyle = css(lit(c, 0.35)); g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + 6.2, y + 6); g.quadraticCurveTo(x + 6.9, y + 6.5, x + 7.5, y + 6); g.moveTo(x + 8.5, y + 6); g.quadraticCurveTo(x + 9.1, y + 6.5, x + 9.8, y + 6); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 5.4, y + 8, 0.9, 5);
};
P.ground = function (room, biome, seed) { const g = P.groundGen(room, biome, seed); let r; while (!(r = g.next()).done); return r.value; };
})(globalThis.HH = globalThis.HH || {});

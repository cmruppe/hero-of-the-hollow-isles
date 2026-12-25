// Modern renderer, part 2b: automatic painting. Turns any of the game's own pixel sprites or tiles
// into a smooth, lit picture at 4x: edges are smoothed (scale2x twice), a height field is built from
// the distance to the sprite's edge plus its shading, and it is lit from the upper left with a soft
// specular. Also supplies the high-resolution text, sprite and panel drawing for the 2D canvas.
(function (HH) {
'use strict';
const A = HH.hdauto = {};
const S = A.S = 4;

// ---------- scale2x (EPX) on 32-bit pixels ----------
function scale2x(src, w, h) {
  const out = new Uint32Array(w * h * 4), W = w * 2;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : src[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = src[y * w + x], Au = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
    const o = (y * 2) * W + x * 2;
    out[o] = (C === Au && C !== D && Au !== B) ? Au : P;
    out[o + 1] = (Au === B && Au !== C && B !== D) ? B : P;
    out[o + W] = (D === C && D !== B && C !== Au) ? C : P;
    out[o + W + 1] = (B === D && B !== Au && D !== C) ? D : P;
  }
  return out;
}

const L = (() => { const v = [-0.45, -0.55, 0.7], n = Math.hypot(...v); return v.map(x => x / n); })();
const Hh = (() => { const v = [L[0], L[1], L[2] + 1], n = Math.hypot(...v); return v.map(x => x / n); })();

// Paint: ImageData-like {data,width,height} -> ImageData at 4x, lit. opts.flat: tiles (lower relief)
A.paintData = function (img, opts) {
  opts = opts || {};
  const w = img.width, h = img.height, src = new Uint32Array(w * h);
  const d0 = img.data;
  for (let i = 0; i < w * h; i++) src[i] = d0[i * 4 + 3] < 128 ? 0 : ((d0[i * 4] << 16) | (d0[i * 4 + 1] << 8) | d0[i * 4 + 2] | 0x1000000) >>> 0;
  const up = scale2x(scale2x(src, w, h), w * 2, h * 2);
  const W = w * S, H = h * S, N = W * H;
  // distance to the edge (chamfer 3-4), in 4x pixels
  const dist = new Float32Array(N);
  const BIG = 1e6;
  for (let i = 0; i < N; i++) dist[i] = up[i] ? BIG : 0;
  const get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : dist[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!dist[i]) continue;
    dist[i] = Math.min(dist[i], get(x - 1, y) + 3, get(x, y - 1) + 3, get(x - 1, y - 1) + 4, get(x + 1, y - 1) + 4);
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x; if (!dist[i]) continue;
    dist[i] = Math.min(dist[i], get(x + 1, y) + 3, get(x, y + 1) + 3, get(x + 1, y + 1) + 4, get(x - 1, y + 1) + 4);
  }
  // height: rounded bevel plus relief from brightness
  const R = opts.flat ? 4 : 8, relief = opts.flat ? 2.2 : 3.2;
  const hgt = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const p = up[i]; if (!p) { hgt[i] = 0; continue; }
    const dd = Math.min(dist[i] / 3, R) / R, bev = Math.sqrt(1 - (1 - dd) * (1 - dd)) * R;
    const lum = (((p >> 16) & 255) * 0.3 + ((p >> 8) & 255) * 0.55 + (p & 255) * 0.15) / 255;
    hgt[i] = bev + lum * relief;
  }
  const blur = (a) => { const b = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; t += a[yy * W + xx]; n++; } b[y * W + x] = t / n; } return b; };
  const hs = blur(blur(hgt));
  const out = new Uint8ClampedArray(N * 4);
  const tint = opts.tint || 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    // smoothed alpha and colour from the 3x3 neighbourhood
    let sa = 0, sr = 0, sg = 0, sb = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const p = up[yy * W + xx]; if (!p) continue;
      sa++; sr += (p >> 16) & 255; sg += (p >> 8) & 255; sb += p & 255;
    }
    if (!sa) continue;
    const p = up[i];
    let r = sr / sa, g = sg / sa, b = sb / sa;
    if (p) { r = r * 0.35 + ((p >> 16) & 255) * 0.65; g = g * 0.35 + ((p >> 8) & 255) * 0.65; b = b * 0.35 + (p & 255) * 0.65; }
    const hx = (x > 0 ? hs[i - 1] : 0) - (x < W - 1 ? hs[i + 1] : 0), hy = (y > 0 ? hs[i - W] : 0) - (y < H - 1 ? hs[i + W] : 0);
    let nx = hx * 0.5, ny = hy * 0.5, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    const shade = (0.4 + 0.86 * diff) * tint;
    const spec = Math.pow(Math.max(0, nx * Hh[0] + ny * Hh[1] + nz * Hh[2]), 28) * 70;
    const o = i * 4;
    out[o] = r * shade + spec; out[o + 1] = g * shade + spec; out[o + 2] = b * shade + spec * 0.9;
    out[o + 3] = p ? 255 : Math.round(sa / 9 * 255);
  }
  return new ImageData(out, W, H);
};

// ---------- cached painted sprites and tiles ----------
const cache = new Map();
function canvasOf(img) { const c = HH.gfx.makeCanvas(img.width, img.height); c.getContext('2d').putImageData(img, 0, 0); return c; }
// Reading pixels back from a canvas can stall for a long time on a GPU-backed canvas, so use the
// pixel data the sprite was made from when it is available.
function readCanvas(cv) { return cv.pixels || cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height); }
// returns { img: ImageData (4x), cv: canvas, w, h (game px) }
A.sprite = function (name, pal, flipX, rot) {
  const key = 's|' + name + '|' + pal + '|' + (flipX ? 1 : 0) + '|' + (rot || 0) + '|' + (HH.gfx.colors === undefined ? 0 : HH.gfx.colors.r2);
  let e = cache.get(key);
  if (e !== undefined) return e;
  const src = HH.gfx.sprite(name, pal, flipX, rot);
  if (!src) { cache.set(key, null); return null; }
  const img = A.paintData(readCanvas(src));
  e = { img, cv: null, w: src.width, h: src.height, key };
  cache.set(key, e);
  return e;
};
A.canvas = function (e) { if (!e.cv) e.cv = canvasOf(e.img); return e.cv; };
// a tile's art without its ground colour, painted (for objects standing on painted floors)
A.tile = function (kind, pal, frame, rot) {
  const key = 't|' + kind + '|' + (pal.name || '') + '|' + (frame || 0) + '|' + (rot || 0);
  let e = cache.get(key);
  if (e !== undefined) return e;
  const p2 = Object.assign({}, pal, { ground: null, name: (pal.name || 'p') + '~clear' });
  const src = HH.gfx.tile(kind, p2, frame, rot);
  const img = A.paintData(readCanvas(src), { flat: true });
  e = { img, cv: null, w: 16, h: 16, key };
  cache.set(key, e);
  return e;
};
A.clear = function () { cache.clear(); };

// ---------- 2D canvas at high resolution ----------
const G = HH.gfx;
G.drawHi = function (ctx, name, x, y, pal, flipX, rot) {
  const e = A.sprite(name, pal, flipX, rot);
  if (!e) return true;
  ctx.drawImage(A.canvas(e), x, y, e.w, e.h);
  return true;
};
// smooth text: proportional bold sans, fitted to the 6 px per character layout grid
const SPECIAL = { '&': 'heart', '$': 'shell', '{': 'tl', '}': 'tr', '^': 'up', '~': 'down' };
const FONT = '700 7.4px "Trebuchet MS", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
G.textHi = function (ctx, str, x, y, col) {
  str = String(str).toUpperCase();
  const lines = str.split('\n');
  ctx.save();
  ctx.font = FONT; ctx.textBaseline = 'top';
  const c = G.col(col);
  lines.forEach((ln, li) => {
    const yy = y + li * 10;
    let run = '', rx = x;
    const flush = (end) => {
      if (run.trim()) {
        const maxW = run.length * 6 - 0.5;
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(run, rx + 0.45, yy + 0.55, maxW);
        ctx.fillStyle = c; ctx.fillText(run, rx, yy, maxW);
      }
      rx = end; run = '';
    };
    let cx = x;
    for (const ch of ln) {
      const sp = SPECIAL[ch];
      if (sp) { flush(cx); glyph(ctx, sp, cx, yy, c); cx += 6; rx = cx; continue; }
      run += ch; cx += 6;
    }
    flush(cx);
  });
  ctx.restore();
};
function glyph(ctx, kind, x, y, c) {
  ctx.save();
  ctx.fillStyle = c;
  ctx.beginPath();
  if (kind === 'heart') {
    ctx.moveTo(x + 2.5, y + 6.6); ctx.bezierCurveTo(x - 2, y + 3.2, x + 0.2, y - 0.6, x + 2.5, y + 1.8); ctx.bezierCurveTo(x + 4.8, y - 0.6, x + 7, y + 3.2, x + 2.5, y + 6.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x + 1.3, y + 2.1, 0.8, 0.55, -0.6, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'shell') {
    ctx.moveTo(x + 2.5, y + 6.5); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.1 + i * 0.133); ctx.lineTo(x + 2.5 + Math.cos(a) * 3, y + 4.6 + Math.sin(a) * 3.8); } ctx.fill();
  } else if (kind === 'tr') { ctx.moveTo(x + 0.5, y + 0.5); ctx.lineTo(x + 5, y + 3.5); ctx.lineTo(x + 0.5, y + 6.5); ctx.fill(); }
  else if (kind === 'tl') { ctx.moveTo(x + 5, y + 0.5); ctx.lineTo(x + 0.5, y + 3.5); ctx.lineTo(x + 5, y + 6.5); ctx.fill(); }
  else if (kind === 'up') { ctx.moveTo(x + 2.5, y + 0.5); ctx.lineTo(x + 5.5, y + 5); ctx.lineTo(x - 0.5, y + 5); ctx.fill(); }
  else { ctx.moveTo(x + 2.5, y + 6.5); ctx.lineTo(x + 5.5, y + 2); ctx.lineTo(x - 0.5, y + 2); ctx.fill(); }
  ctx.restore();
}
// full-width black panels become a deep night gradient with a faint sheen
G.fillHi = function (ctx, x, y, w, h, col) {
  if (col !== 'k' || w < 200 || h < 30) return false;
  const gr = ctx.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, '#171a2e'); gr.addColorStop(1, '#0a0b14');
  ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
  return true;
};
})(globalThis.HH = globalThis.HH || {});

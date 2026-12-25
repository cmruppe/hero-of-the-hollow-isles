// Fog (E5a, see PLAN_ROADMAP.md): it hides foes, never the way. The graveyard always has fog,
// thicker in its storms; the swamp a light fog; the lake a mist in its storms.
//  - A foe farther than the clear circle round the hero (3 tiles; 2 in a graveyard storm) fades out
//    and can't be seen. Doors, caves, items, wisps and the land all stay in view.
//  - Never hidden: foes' shots, a foe for a moment after it is struck or strikes the hero, and
//    guardians and wardens.
//  - The Lore Lens shows every foe the fog hides as a faint shape, marked.
//  - The look: Classic and Modern draw a drifting dithered fog beyond the clear circle; Blocky a
//    checker of fog blocks, and a hidden foe as a thin outline rather than nothing; Ultra keeps its
//    own fog (thicker in a storm) and fades the foes.
// The music is already muffled by the fog (M2b).
(function (HH) {
'use strict';
const Gm = HH.game, G = HH.gfx, WX = HH.weather;
if (!WX) return;
const FG = HH.fog = {};

// ---------- how thick, here and now ----------
FG.FADE = 16;
FG.SEEN = 60; // frames a foe stays in view after a blow
// { dens (0 to 1, how thick it looks), r (the clear circle, px) } or null
FG.at = function (room) {
  const w = WX.at(room);
  if (!w) return null;
  if (w.biome === 'graveyard') return { dens: 0.75 + 0.25 * w.k, r: 48 - 16 * w.k, tint: [196, 202, 214] };
  if (w.biome === 'swamp') return { dens: 0.45, r: 56, tint: [192, 206, 186] };
  if (w.biome === 'lake' && w.k > 0.05) return { dens: 0.6 * w.k, r: 48 + (1 - w.k) * 160, tint: [204, 214, 222] };
  return null;
};
// how much of a foe shows (1 all, 0 none)
const tough = (e) => !!(e.def && (e.def.boss || e.def.warden || e.def.guardian));
FG.alpha = function (e, f, p) {
  if (!f || !e.isEnemy || tough(e) || e.fogSeen > 0) return 1;
  const d = Math.hypot(e.x + 8 - (p.x + 8), e.y + 8 - (p.y + 8));
  return Math.max(0, Math.min(1, (f.r + FG.FADE - d) / FG.FADE));
};
// each frame: every foe's share of sight (drawing reads e.fogA)
const up0 = Gm.update;
Gm.update = function () {
  up0.apply(this, arguments);
  const p = Gm.player;
  if (!p) return;
  const f = Gm.scroll || Gm.transition ? null : FG.at();
  FG.now = f;
  const lens = !!(Gm.s && Gm.s.items && Gm.s.items.lens);
  for (const e of Gm.ents) {
    if (!e.isEnemy) continue;
    if (e.fogSeen > 0) e.fogSeen--;
    const a = FG.alpha(e, f, p);
    e.fogA = a >= 1 ? undefined : a;
    e.fogLens = lens && a < 1;
  }
};
// a blow either way keeps a foe in view for a moment
const hit0 = HH.Enemy.prototype.hit;
HH.Enemy.prototype.hit = function () { const was = this.hittable(); const r = hit0.apply(this, arguments); if (was && FG.now) this.fogSeen = FG.SEEN; return r; };
const hurt0 = Gm.hurtPlayer;
Gm.hurtPlayer = function (dmg, sx, sy) {
  const p = Gm.player, inv = p && p.inv;
  const r = hurt0.apply(this, arguments);
  if (p && !(inv > 0) && FG.now) for (const e of Gm.ents) if (e.isEnemy && !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 40) e.fogSeen = FG.SEEN;
  return r;
};

// ---------- drawing a foe in the fog ----------
// Classic and Blocky draw entities here (Modern and Ultra in 95_hd.js, through FG.hdAlpha)
const blocky = () => !!(HH.blocky && HH.blocky.on);
FG.LENS_A = 0.38;
FG.drawEnt = function (e, ctx, ox, oy) {
  const a = e.fogA;
  if (a === undefined || a >= 1) { e.draw(ctx, ox, oy); return; }
  const show = e.fogLens ? Math.max(a, FG.LENS_A) : a;
  const a0 = ctx.globalAlpha === undefined ? 1 : ctx.globalAlpha;
  if (show > 0.02) { ctx.globalAlpha = a0 * show; e.draw(ctx, ox, oy); ctx.globalAlpha = a0; }
  // Blocky: a thin outline where the foe is; the lens marks a hidden foe in every mode
  if (blocky() || e.fogLens) FG.mark(ctx, e, ox, oy, blocky() && !e.fogLens ? 1 - a : 1);
};
FG.mark = function (ctx, e, ox, oy, k) {
  if (k <= 0.05) return;
  const x = Math.round(e.x + ox), y = Math.round(e.y + oy), a0 = ctx.globalAlpha === undefined ? 1 : ctx.globalAlpha, col = e.fogLens ? 'p3' : 'g3';
  ctx.globalAlpha = a0 * Math.min(1, k) * 0.85;
  for (const [cx, cy, dx, dy] of [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]]) {
    G.fillRect(ctx, x + cx + (dx < 0 ? -3 : 0), y + cy, 4, 1, col);
    G.fillRect(ctx, x + cx, y + cy + (dy < 0 ? -3 : 0), 1, 4, col);
  }
  ctx.globalAlpha = a0;
};
// Modern and Ultra: the alpha to draw a foe with (null: as it is), and whether it casts a shadow
FG.hdAlpha = function (e) {
  const a = e.fogA;
  if (a === undefined || a >= 1) return null;
  return e.fogLens ? Math.max(a, FG.LENS_A) : a;
};
// Ultra's post fog thickens in a storm (35_hd_fx.js adds this to the place's own)
FG.ultraExtra = function (biome) {
  const w = WX.at({ kind: 'ow', screen: { biome } });
  if (!w) return 0;
  return biome === 'graveyard' ? 0.22 * w.k : biome === 'lake' ? 0.4 * w.k : 0;
};

// ---------- the fog itself: Classic, Modern and Blocky ----------
let layer = null, lctx = null, pat = null;
function dither() {
  const c = document.createElement('canvas'); c.width = c.height = 4;
  const x = c.getContext('2d'); x.fillStyle = '#fff';
  for (const [a, b] of [[0, 0], [2, 1], [1, 2], [3, 3], [2, 0], [0, 2]]) x.fillRect(a, b, 1, 1);
  return c;
}
FG.draw = function (ctx, hy, f) {
  const p = Gm.player;
  if (!p || !f) return;
  const cx = p.x + 8, cy = p.y + 8, t = HH.frame || 0;
  if (blocky()) {
    const a0 = ctx.globalAlpha === undefined ? 1 : ctx.globalAlpha;
    ctx.globalAlpha = a0 * 0.5 * f.dens;
    const sh = (t >> 5) & 1;
    for (let by = 0; by < 22; by++) for (let bx = 0; bx < 32; bx++) {
      const d = Math.hypot(bx * 8 + 4 - cx, by * 8 + 4 - cy);
      if (d > f.r + 12 || (d > f.r - 4 && ((bx + by + sh) & 1))) if (((bx + by * 3 + sh) % 3) !== 0 || d > f.r + 40) G.fillRect(ctx, bx * 8, by * 8 + hy, 8, 8, 'g1');
    }
    ctx.globalAlpha = a0;
    return;
  }
  if (typeof document === 'undefined' || !ctx.drawImage) return;
  if (!layer) { layer = document.createElement('canvas'); layer.width = 256; layer.height = 176; lctx = layer.getContext('2d'); pat = lctx.createPattern(dither(), 'repeat'); }
  const [r, g, b] = f.tint;
  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, 256, 176);
  // a soft veil, then drifting dithered banks over it
  lctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + (0.34 * f.dens).toFixed(3) + ')';
  lctx.fillRect(0, 0, 256, 176);
  lctx.save();
  lctx.globalAlpha = 0.5 * f.dens;
  lctx.translate(-((t * 0.25) % 4), 0);
  lctx.fillStyle = pat;
  // soft banks: rounded, overlapping, drifting east
  for (let i = 0; i < 7; i++) {
    const y = ((i * 37 + t * 0.1) % 230) - 30, x = ((i * 89 + t * 0.3) % 400) - 100, w = 60 + (i % 3) * 22, h = 14 + (i % 2) * 8;
    lctx.beginPath();
    lctx.ellipse(x + w, y + h, w, h, 0, 0, Math.PI * 2);
    lctx.ellipse(x + w * 1.5, y + h * 0.6, w * 0.6, h * 0.8, 0, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.restore();
  // the clear circle round the hero
  lctx.globalCompositeOperation = 'destination-out';
  const gr = lctx.createRadialGradient(cx, cy, Math.max(1, f.r - 22), cx, cy, f.r + 6);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  lctx.fillStyle = gr; lctx.fillRect(0, 0, 256, 176);
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(layer, 0, hy);
};
const ultra = () => !!(HH.hd && HH.hd.drawn && HH.hd.isUltra);
const overlay0 = Gm.drawOverlay;
Gm.drawOverlay = function (ctx, hy) {
  if (overlay0) overlay0.apply(this, arguments);
  const f = !Gm.scroll && !Gm.transition ? FG.at() : null;
  if (f && !ultra()) FG.draw(ctx, hy, f);
  // the lens marks hidden foes over the fog (Classic and Blocky mark them as they draw)
  if (f && HH.hd && HH.hd.drawn) for (const e of Gm.ents) if (e.isEnemy && !e.dead && e.fogLens) FG.mark(ctx, e, 0, hy, 1);
};

})(globalThis.HH = globalThis.HH || {});

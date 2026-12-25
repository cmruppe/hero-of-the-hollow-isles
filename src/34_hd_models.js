// Ultra renderer: hand-built, animated enemy models (original designs). Each model is a set of
// painted parts (in the enemy's palette, so variants keep their colours) posed every frame by code:
// walk cycles, wing beats, squash and stretch, spinning wings. Visual only: the game's positions,
// hit boxes and timing are untouched. Types without a model fall back to the auto-painted sprite.
(function (HH) {
'use strict';
const M = HH.hdmodels = { draw: {} };
const TAU = Math.PI * 2;

// palette colours: [dark, main, accent] from the game's sprite palette
function palCols(pal) {
  const P = HH.hdpaint, p = HH.gfx.PAL[pal] || HH.gfx.PAL.red;
  return [P.hex(HH.gfx.col(p[1])), P.hex(HH.gfx.col(p[2])), P.hex(HH.gfx.col(p[3]))];
}
const painted = {};
// types that share another type's painted parts
const ALIAS = { blobs: 'blob', wraith: 'bat', coilseg: 'coilhead', twinhead: 'twin', claw: 'tyrant',
  // the champions (76_champions.js) wear their foe's model
  kchief: 'kobold', tchief: 'tusk', bcapt: 'bulwark', wmatron: 'bat', wshade: 'bat', gqueen: 'gulper', ehex: 'hexmage' };
const baseOf = (t) => ALIAS[t] || t;
function initCommon(api) { if (!M.common) { M.common = true; paintCommon(api.P); if (M.paintExtra) M.paintExtra(api.P); api.sync(); } }
// paint a model's parts for one palette the first time they are needed
function need(type, pal, api) {
  type = baseOf(type);
  const key = type + '|' + pal;
  if (painted[key] || !PAINT[type]) return;
  painted[key] = true;
  initCommon(api);
  PAINT[type](api.P, pal, palCols(pal));
  api.sync();
}
M.ready = (type, pal) => !PAINT[baseOf(type)] || !!painted[baseOf(type) + '|' + pal];
const nm = (part, pal) => 'm_' + part + '_' + pal;
// paint the common models in every palette, one per step (run as a background job). Only the
// types defined in this file: painting everything here means many small atlas uploads, frame
// after frame, for many seconds. Rarer enemies and the bosses are painted by M.ensure when they
// first appear, before that frame's drawing starts.
const EAGER = ['tusk', 'archer', 'spid', 'seed', 'bat', 'bone', 'blob', 'blobs', 'snake', 'kobold', 'wraith'];
M.prepareGen = function* (api) {
  for (const type of EAGER) { const d = HH.ENEMIES && HH.ENEMIES[type]; if (d && PAINT[type]) for (const pal of d.pal) { need(type, pal, api); yield; } }
};
M.lazy = (type) => !EAGER.includes(type);
// models waiting to be painted: [type, pal]. One is painted per frame, before drawing starts;
// enemies on screen come first, then preloads (a vault's cast, queued on entry).
const queue = [];
M.want = function (type, pal) {
  type = baseOf(type);
  if (!PAINT[type] || painted[type + '|' + pal] || queue.some(q => q[0] === type && q[1] === pal)) return;
  queue.push([type, pal]);
};
M.ensure = function (ents, api) {
  initCommon(api);
  let first = -1;
  for (const e of ents) if (e.isEnemy && M.draw[e.type] && !M.ready(e.type, e.pal)) {
    M.want(e.type, e.pal);
    if (first < 0) first = queue.findIndex(q => q[0] === baseOf(e.type) && q[1] === e.pal);
  }
  if (!queue.length) return;
  const [t, p] = queue.splice(first < 0 ? 0 : first, 1)[0];
  need(t, p, api);
};
// paint everything queued now (a vault's cast, while the screen is black on entry)
M.drain = function (api) { initCommon(api); while (queue.length) { const [t, p] = queue.shift(); need(t, p, api); } };
// queue every enemy of a vault, its boss and the boss's parts and summons
const PARTS = { coilhead: ['coilseg'], twin: ['twinhead'], tyrant: ['claw'], devil: ['dstone'], storm: ['sfeather'], warden: ['cinder'] };
M.preloadVault = function (def) {
  const E = HH.ENEMIES, add = (t, v) => { const d = E[t]; if (d) M.want(t, d.pal[v] || d.pal[0]); };
  const bosses = [];
  for (const k in def.rooms || {}) {
    const r = def.rooms[k];
    for (const [t, v] of r.e || []) add(t, v);
    if (r.boss) bosses.push(r.boss);
  }
  for (const b of bosses) for (const t of [b].concat(PARTS[b] || [])) { const d = E[t]; if (d) for (const pal of d.pal) M.want(t, pal); }
};
// the bubble: a shimmering sphere with the enemy's colour swirling inside. While it hatches
// (spawning) it grows; if the model is still not painted it simply keeps floating.
M.bubble = function (e, ox, oy, api) {
  if (e.type === 'gast') return;
  const D = api.D, big = e.w > 16 ? 1.8 : 1;
  const bx = e.x + (big > 1 ? 16 : 8) + ox, gy = e.y + (big > 1 ? 30 : 14) + oy;
  const grow = e.spawnT > 0 ? Math.min(1, 0.25 + (1 - e.spawnT / 20) * 0.9) : 1;
  const k = big * grow, w = Math.sin(e.t * 0.2) * 0.05, cy = gy - 9 * k - 2 - Math.sin(e.t * 0.08) * 1.2;
  const c = palCols(e.pal)[1], cr = { r: c[0] / 255, g: c[1] / 255, b: c[2] / 255 };
  api.shadow(bx, gy, 14 * k, 0.5);
  if (!api.mode) for (let i = 0; i < 3; i++) { const a = e.t * 0.09 + i * TAU / 3; D('glow', bx + Math.cos(a) * 2.6 * k, cy + Math.sin(a) * 2 * k, { add: 1, sx: 0.32 * k, sy: 0.32 * k, r: cr.r, g: cr.g, b: cr.b, a: 0.55 }); }
  D('m_bubble', bx, cy, { sx: k * (1 + w), sy: k * (1 - w), rot: Math.sin(e.t * 0.05) * 0.2, a: 0.9 });
  if (!api.mode) api.light(bx, cy, 24 * k, [0.8, 0.9, 1], 0.35);
};
// the pop when a bubble hatches: droplets, a spreading ring and a flash
M.pop = function (e, ox, oy, api) {
  if (!api.mode) e._hdPop = (e._hdPop || 0) + 1;
  const n = e._hdPop || 0;
  if (n > 14) { e._hdBub = 0; e._hdPop = 0; return; }
  if (api.mode) return;
  const D = api.D, big = e.w > 16 ? 1.8 : 1, q = n / 14;
  const bx = e.x + (big > 1 ? 16 : 8) + ox, cy = e.y + (big > 1 ? 30 : 14) + oy - 9 * big;
  D('glow', bx, cy, { add: 1, sx: (0.4 + q * 0.6) * big, sy: (0.4 + q * 0.6) * big, a: (1 - q) * 0.6, r: 0.85, g: 0.95, b: 1 });
  D('m_ripple', bx, cy + 9 * big, { sx: (0.6 + q * 1.2) * big, sy: (0.6 + q * 1.2) * big, a: 1 - q });
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3, r = (4 + q * 14) * big; D('glow', bx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8 + q * q * 6, { add: 1, sx: 0.08, sy: 0.08, a: 1 - q, r: 0.8, g: 0.95, b: 1 }); }
};
const rgb = (c) => ({ r: c[0] / 255, g: c[1] / 255, b: c[2] / 255 });

// ---------- shared parts ----------
function paintCommon(P) {
  const { ell, orb, vgrad, rrect } = P.h;
  // a lit cylinder, white so it can be tinted: limbs, bones, shafts
  P.add('m_rod', 4, 16, 2, 0, (g) => {
    const gr = g.createLinearGradient(0.4, 0, 3.6, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#e6e6e6'); gr.addColorStop(1, '#7a7a80');
    g.fillStyle = gr; rrect(g, 0.4, 0, 3.2, 16, 1.5); g.fill();
  });
  P.add('m_joint', 4, 4, 2, 2, (g) => orb(g, 2, 2, 1.8, 1.8, '#f0f0f0', { hi: 0.5, lo: 0.45 }));
  P.add('m_eye', 4, 4, 2, 2, (g) => { orb(g, 2, 2, 1.8, 1.8, '#ffffff', { hi: 0.2, lo: 0.25 }); ell(g, 2.3, 2.2, 0.9, 1.1, '#151826'); ell(g, 1.8, 1.6, 0.35, 0.35, '#ffffff'); });
  // spear: shaft and leaf-shaped iron head, grip at the anchor, pointing up
  P.add('m_spear', 5, 22, 2.5, 15, (g) => {
    const sh = g.createLinearGradient(1.6, 0, 3.4, 0); sh.addColorStop(0, '#b0875a'); sh.addColorStop(1, '#5a3a22');
    g.fillStyle = sh; g.fillRect(1.7, 4, 1.6, 18);
    const ir = g.createLinearGradient(0.5, 0, 4.5, 0); ir.addColorStop(0, '#dfe6ee'); ir.addColorStop(0.5, '#ffffff'); ir.addColorStop(1, '#6f7a8c');
    g.fillStyle = ir; g.beginPath(); g.moveTo(2.5, 0); g.quadraticCurveTo(4.6, 2.6, 2.5, 5.4); g.quadraticCurveTo(0.4, 2.6, 2.5, 0); g.fill();
    g.fillStyle = '#c8433a'; g.fillRect(1.4, 5.4, 2.2, 1.1);
  });
  // a notched, rusty blade for Bonewalkers
  P.add('m_rblade', 5, 15, 2.5, 12, (g) => {
    const gr = g.createLinearGradient(1, 0, 4, 0); gr.addColorStop(0, '#9a8f84'); gr.addColorStop(0.5, '#d8d0c4'); gr.addColorStop(1, '#6a5a4c');
    g.fillStyle = gr; g.beginPath(); g.moveTo(2.5, 0.3); g.lineTo(3.9, 2); g.lineTo(3.6, 5); g.lineTo(4.1, 6); g.lineTo(3.7, 11); g.lineTo(1.3, 11); g.lineTo(1.1, 2); g.closePath(); g.fill();
    for (const [x, y, r] of [[2.2, 4, 0.7], [3.1, 8, 0.6], [1.8, 9.5, 0.5]]) ell(g, x, y, r, r * 0.8, 'rgba(150,70,30,0.55)');
    g.fillStyle = '#5a4030'; g.fillRect(0.4, 11, 4.2, 1); g.fillStyle = vgrad(g, 12, 15, '#6b4a2e', '#3a2618'); g.fillRect(1.8, 12, 1.4, 3);
  });
  // Kobold's throwing crescent
  P.add('m_crescent', 8, 8, 4, 4, (g) => {
    g.beginPath(); g.arc(4, 4, 3.6, -2.2, 2.2); g.arc(5.4, 4, 2.6, 1.9, -1.9, true); g.closePath();
    const gr = g.createLinearGradient(0, 0, 8, 8); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#c9ced8'); gr.addColorStop(1, '#6a7080'); g.fillStyle = gr; g.fill();
  });
  // a soap-film bubble: clear middle, iridescent rim, a window highlight
  P.add('m_bubble', 20, 20, 10, 10, (g) => {
    const gr = g.createRadialGradient(10, 10, 4, 10, 10, 9.6); gr.addColorStop(0, 'rgba(220,240,255,0.06)'); gr.addColorStop(0.75, 'rgba(200,230,255,0.18)'); gr.addColorStop(1, 'rgba(240,250,255,0.6)');
    g.fillStyle = gr; g.beginPath(); g.arc(10, 10, 9.4, 0, TAU); g.fill();
    const hues = ['rgba(255,140,200,0.7)', 'rgba(140,220,255,0.7)', 'rgba(170,255,170,0.6)', 'rgba(255,230,140,0.6)'];
    g.lineWidth = 0.7; hues.forEach((h, i) => { g.strokeStyle = h; g.beginPath(); g.arc(10, 10, 9, i * TAU / 4, (i + 1) * TAU / 4); g.stroke(); });
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(6.4, 5.6, 2.4, 1.2, -0.7, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(13.6, 14, 0.8, 0, TAU); g.fill();
  });
  P.add('m_tongue', 6, 3, 0, 1.5, (g) => { g.strokeStyle = '#e0405a'; g.lineWidth = 0.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 1.5); g.lineTo(3.6, 1.5); g.lineTo(5.4, 0.4); g.moveTo(3.6, 1.5); g.lineTo(5.4, 2.6); g.stroke(); });
}

// ---------- painters, per palette ----------
const PAINT = {};
const IVORY = [243, 234, 210];
PAINT.tusk = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb, rrect, vgrad } = P.h;
  const hide = mn, belly = lit(mn, 0.35), snout = mix(mn, [235, 160, 150], 0.45);
  P.add(nm('tk_body', pal), 13, 11, 6.5, 10.5, (g) => {
    orb(g, 6.5, 6, 6, 5, css(hide), { hi: 0.3, lo: 0.5 });
    ell(g, 6.5, 7.2, 3.6, 2.8, css(belly, 0.85));
    g.strokeStyle = css([110, 70, 40]); g.lineWidth = 1.1; g.beginPath(); g.moveTo(1.8, 3); g.lineTo(10.8, 9); g.stroke();
    g.fillStyle = css([210, 170, 60]); g.beginPath(); g.arc(6.3, 6, 0.8, 0, TAU); g.fill();
    for (const x of [1.6, 11.4]) for (let i = 0; i < 4; i++) ell(g, x + (i - 1.5) * 0.5, 2.2 + i * 0.3, 0.6, 1.4, css(dim(hide, 0.35)), (x < 6 ? -0.4 : 0.4));
  });
  const head = (g, v) => {
    if (v === 'b') {
      orb(g, 6, 5.5, 5, 4.4, css(hide), { hi: 0.2, lo: 0.5 });
      for (let i = 0; i < 6; i++) ell(g, 6 + (i - 2.5) * 0.9, 2.2 + Math.abs(i - 2.5) * 0.4, 0.5, 1.6, css(dim(hide, 0.5)));
      for (const s of [-1, 1]) { g.fillStyle = css(dim(hide, 0.2)); g.beginPath(); g.moveTo(6 + s * 3, 2.6); g.lineTo(6 + s * 5.2, 0.4); g.lineTo(6 + s * 4.6, 3.4); g.fill(); }
      return;
    }
    if (v === 'f') {
      for (const s of [-1, 1]) { g.fillStyle = css(dim(hide, 0.15)); g.beginPath(); g.moveTo(6 + s * 2.6, 2.4); g.lineTo(6 + s * 5.4, 0.3); g.lineTo(6 + s * 4.8, 3.6); g.fill(); ell(g, 6 + s * 4.6, 1.7, 0.6, 0.9, css(snout, 0.8), s * 0.6); }
      orb(g, 6, 5, 5, 4.3, css(hide), { hi: 0.3, lo: 0.45 });
      orb(g, 6, 7, 2.8, 2.2, css(snout), { hi: 0.35, lo: 0.3 });
      ell(g, 5, 7.1, 0.5, 0.6, css(dim(snout, 0.6))); ell(g, 7, 7.1, 0.5, 0.6, css(dim(snout, 0.6)));
      for (const s of [-1, 1]) {
        ell(g, 6 + s * 2.2, 4.2, 0.85, 0.75, css(ac)); ell(g, 6 + s * 2.2, 4.3, 0.4, 0.5, '#1a1010');
        g.strokeStyle = css(dim(hide, 0.6)); g.lineWidth = 0.5; g.beginPath(); g.moveTo(6 + s * 3.2, 3.2); g.lineTo(6 + s * 1.3, 3.6); g.stroke();
        g.fillStyle = css(IVORY); g.beginPath(); g.moveTo(6 + s * 2.4, 8.2); g.quadraticCurveTo(6 + s * 4.2, 8, 6 + s * 4.1, 5.6); g.quadraticCurveTo(6 + s * 3.4, 7.2, 6 + s * 2.2, 7.3); g.fill();
      }
    } else {
      g.fillStyle = css(dim(hide, 0.15)); g.beginPath(); g.moveTo(4, 2.2); g.lineTo(2.2, 0); g.lineTo(5.6, 1.8); g.fill();
      orb(g, 5, 5.2, 4.6, 4.2, css(hide), { hi: 0.3, lo: 0.45 });
      orb(g, 9.2, 6.4, 2.4, 2.1, css(snout), { hi: 0.35, lo: 0.3 });
      ell(g, 10.8, 6.2, 0.4, 0.6, css(dim(snout, 0.6)));
      ell(g, 6.8, 4.2, 0.85, 0.75, css(ac)); ell(g, 7.1, 4.3, 0.4, 0.5, '#1a1010');
      g.fillStyle = css(IVORY); g.beginPath(); g.moveTo(8.4, 8); g.quadraticCurveTo(10.6, 8.2, 10.8, 5.2); g.quadraticCurveTo(9.8, 7, 8.2, 7); g.fill();
      for (let i = 0; i < 4; i++) ell(g, 2 + i * 0.6, 1.8 + i * 0.2, 0.5, 1.3, css(dim(hide, 0.45)), -0.5);
    }
  };
  for (const v of ['f', 'b', 's']) P.add(nm('tk_head_' + v, pal), 12, 10, 6, 9.2, (g) => head(g, v));
  P.add(nm('tk_leg', pal), 4, 5, 2, 0, (g) => { g.fillStyle = vgrad(g, 0, 3, css(hide), css(dim(hide, 0.4))); rrect(g, 0.5, 0, 3, 3.6, 1.1); g.fill(); orb(g, 2, 4, 1.7, 1.1, css(dim(dk, 0.3)), { hi: 0.4 }); });
  P.add(nm('tk_arm', pal), 3, 6, 1.5, 0.5, (g) => { g.fillStyle = vgrad(g, 0, 4, css(lit(hide, 0.15)), css(dim(hide, 0.35))); rrect(g, 0.3, 0, 2.4, 4.3, 1.1); g.fill(); orb(g, 1.5, 5, 1.4, 1.2, css(dim(hide, 0.25)), { hi: 0.3 }); });
};
PAINT.spid = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('sp_abd', pal), 12, 10, 6, 5, (g) => {
    orb(g, 6, 5, 5.5, 4.4, css(mn), { hi: 0.35, lo: 0.55 });
    g.fillStyle = css(ac, 0.85);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(6, 3.2 + i * 1.6, 2.4 - i * 0.5, 0.5, 0, 0, TAU); g.fill(); }
    ell(g, 3.8, 2.6, 1.6, 0.9, 'rgba(255,255,255,0.45)', -0.4);
  });
  P.add(nm('sp_head', pal), 9, 7, 4.5, 3.5, (g) => {
    orb(g, 4.5, 3.4, 4, 3.1, css(dim(mn, 0.25)), { hi: 0.3, lo: 0.5 });
    for (const [x, y, r] of [[3.2, 3.6, 0.9], [5.8, 3.6, 0.9], [1.9, 2.6, 0.55], [7.1, 2.6, 0.55]]) { ell(g, x, y, r, r, '#10121c'); ell(g, x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.35, 'rgba(255,255,255,0.9)'); }
    for (const s of [-1, 1]) { g.fillStyle = css(lit(dk, 0.1)); g.beginPath(); g.moveTo(4.5 + s * 0.8, 5.6); g.lineTo(4.5 + s * 1.5, 7); g.lineTo(4.5 + s * 0.2, 6); g.fill(); }
  });
};
PAINT.seed = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  P.add(nm('sd_wing', pal), 7, 15, 3.5, 14, (g) => {
    g.beginPath(); g.moveTo(3.5, 14.5); g.bezierCurveTo(0.2, 11, 0.2, 2.5, 3.2, 0.3); g.bezierCurveTo(6.6, 2, 7, 10, 3.5, 14.5); g.closePath();
    const gr = g.createLinearGradient(0, 15, 0, 0); gr.addColorStop(0, css(dim(mn, 0.3), 0.95)); gr.addColorStop(0.5, css(lit(mn, 0.25), 0.72)); gr.addColorStop(1, css(lit(mn, 0.45), 0.55));
    g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(mn, 0.45), 0.7); g.lineWidth = 0.25;
    g.beginPath(); g.moveTo(3.5, 14); g.quadraticCurveTo(2.6, 7, 3.3, 0.8); g.stroke();
    for (let i = 0; i < 6; i++) { const y = 12 - i * 1.9; g.beginPath(); g.moveTo(3.1 - i * 0.05, y); g.quadraticCurveTo(4.6, y - 1.2, 5.9, y - 2.6 + i * 0.2); g.stroke(); g.beginPath(); g.moveTo(3, y); g.lineTo(1.2, y - 1.6); g.stroke(); }
  });
  P.add(nm('sd_pod', pal), 9, 9, 4.5, 4.5, (g) => {
    orb(g, 4.5, 4.5, 3.9, 3.7, css(mix(mn, [120, 80, 40], 0.45)), { hi: 0.35, lo: 0.5 });
    for (let i = 0; i < 5; i++) { const a = i * 1.26; ell(g, 4.5 + Math.cos(a) * 2.6, 4.5 + Math.sin(a) * 2.4, 0.8, 0.6, css(dim(mn, 0.35), 0.6)); }
    for (const s of [-1, 1]) { ell(g, 4.5 + s * 1.4, 4.2, 0.9, 0.7, css(ac)); ell(g, 4.5 + s * 1.2, 4.3, 0.35, 0.45, '#120c08'); g.strokeStyle = '#2a1a10'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(4.5 + s * 2.3, 3.1); g.lineTo(4.5 + s * 0.6, 3.6); g.stroke(); }
  });
};
PAINT.bat = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('bt_body', pal), 9, 9, 4.5, 5, (g) => {
    for (const s of [-1, 1]) { g.fillStyle = css(dim(mn, 0.2)); g.beginPath(); g.moveTo(4.5 + s * 1.2, 2.4); g.lineTo(4.5 + s * 2.8, 0); g.lineTo(4.5 + s * 3.1, 3.2); g.fill(); }
    orb(g, 4.5, 5, 3.6, 3.4, css(mn), { hi: 0.3, lo: 0.55 });
    for (let i = 0; i < 9; i++) { const a = i * 0.7; ell(g, 4.5 + Math.cos(a) * 3, 5 + Math.sin(a) * 2.9, 0.6, 0.5, css(lit(mn, 0.2), 0.5)); }
    for (const s of [-1, 1]) { ell(g, 4.5 + s * 1.3, 4.6, 0.8, 0.7, css(ac)); ell(g, 4.5 + s * 1.3, 4.7, 0.3, 0.4, '#120c10'); }
    g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(4.5 + s * 0.6, 6.6); g.lineTo(4.5 + s * 0.9, 7.8); g.lineTo(4.5 + s * 0.2, 6.7); g.fill(); }
  });
  P.add(nm('bt_wing', pal), 11, 8, 0.5, 2.5, (g) => {
    g.beginPath(); g.moveTo(0.4, 1.5); g.quadraticCurveTo(5, -0.6, 10.6, 1.2); g.quadraticCurveTo(9.4, 3.8, 10, 6.4); g.quadraticCurveTo(8.2, 5, 6.8, 6.8); g.quadraticCurveTo(5.4, 5, 3.6, 6.2); g.quadraticCurveTo(2.6, 4.4, 0.4, 4.2); g.closePath();
    const gr = g.createLinearGradient(0, 0, 11, 6); gr.addColorStop(0, css(dim(mn, 0.25), 0.98)); gr.addColorStop(1, css(dim(mn, 0.5), 0.85)); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(lit(mn, 0.2), 0.9); g.lineWidth = 0.4;
    for (const [x, y] of [[10.4, 1.3], [9.8, 6.2], [6.8, 6.6], [3.6, 6]]) { g.beginPath(); g.moveTo(0.6, 2); g.quadraticCurveTo((x + 0.6) / 2, 1.2, x, y); g.stroke(); }
  });
};
PAINT.bone = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb, rrect } = P.h;
  const B = mix(mn, [236, 226, 200], 0.55);
  const skull = (g, v) => {
    orb(g, 5, 4.6, 4.2, 4, css(B), { hi: 0.4, lo: 0.4 });
    if (v === 'b') { g.strokeStyle = css(dim(B, 0.3)); g.lineWidth = 0.3; g.beginPath(); g.moveTo(5, 1); g.quadraticCurveTo(4.6, 4, 5.2, 7); g.stroke(); return; }
    const sx = v === 's' ? 1.4 : 0;
    g.fillStyle = css(dim(B, 0.2)); rrect(g, 2.6 + sx, 6.6, 4.8 - sx, 2.4, 0.9); g.fill();
    g.fillStyle = css(lit(B, 0.2)); for (let i = 0; i < 4; i++) g.fillRect(3 + sx + i * (1.1 - sx * 0.12), 6.8, 0.7, 1.2);
    const eyes = v === 's' ? [7] : [3.4, 6.6];
    for (const ex of eyes) ell(g, ex, 4.6, 1.15, 1.25, '#120e14');
    ell(g, v === 's' ? 8.4 : 5, 6.1, 0.4, 0.55, '#120e14');
  };
  for (const v of ['f', 'b', 's']) P.add(nm('bn_skull_' + v, pal), 10, 10, 5, 9.2, (g) => skull(g, v));
  P.add(nm('bn_ribs', pal), 9, 8, 4.5, 7.6, (g) => {
    g.fillStyle = css(dim(B, 0.2)); g.fillRect(4, 0, 1, 7.5);
    for (let i = 0; i < 4; i++) { g.strokeStyle = css(lit(B, 0.1 - i * 0.05)); g.lineWidth = 0.9; g.beginPath(); g.ellipse(4.5, 2 + i * 1.5, 3.8 - i * 0.4, 1.3, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke(); }
    orb(g, 4.5, 7, 2.6, 1.1, css(B), { hi: 0.3 });
  });
};
PAINT.blob = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('bl_body', pal), 15, 13, 7.5, 12.5, (g) => {
    g.beginPath(); g.moveTo(0.6, 12.4); g.bezierCurveTo(0.2, 4, 4, 0.6, 7.5, 0.6); g.bezierCurveTo(11, 0.6, 14.8, 4, 14.4, 12.4); g.closePath();
    const gr = g.createRadialGradient(5.2, 4, 0.5, 7.5, 7.5, 9); gr.addColorStop(0, css(lit(mn, 0.6), 0.7)); gr.addColorStop(0.5, css(mn, 0.72)); gr.addColorStop(1, css(dim(mn, 0.45), 0.95));
    g.fillStyle = gr; g.fill();
    orb(g, 8.2, 8, 3, 2.4, css(dim(dk, 0.1)), { hi: 0.25, lo: 0.4 });
    for (const [x, y, r] of [[4, 9, 0.7], [10.6, 6, 0.5], [6, 5.6, 0.4], [11.5, 10, 0.6]]) { ell(g, x, y, r, r, css(lit(mn, 0.6), 0.6)); }
    ell(g, 4.6, 3.6, 2.2, 1.1, 'rgba(255,255,255,0.75)', -0.5);
    ell(g, 3.2, 5.4, 0.6, 0.5, 'rgba(255,255,255,0.6)');
  });
};
PAINT.snake = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  for (const [n, base] of [['a', mn], ['b', dk]]) P.add(nm('sn_seg' + n, pal), 8, 7, 4, 4, (g) => {
    orb(g, 4, 3.6, 3.6, 3, css(base), { hi: 0.4, lo: 0.5 });
    g.fillStyle = css(ac, 0.75); g.beginPath(); g.ellipse(4, 3.2, 1.2, 1.9, 0, 0, TAU); g.fill();
    ell(g, 2.8, 2.2, 1.1, 0.6, 'rgba(255,255,255,0.4)', -0.3);
  });
  P.add(nm('sn_head', pal), 11, 9, 4, 4.5, (g) => {
    g.beginPath(); g.ellipse(5, 4.5, 4.6, 3.6, 0, 0, TAU);
    const gr = g.createRadialGradient(3.6, 3, 0.4, 5, 4.5, 5); gr.addColorStop(0, css(lit(mn, 0.35))); gr.addColorStop(0.5, css(mn)); gr.addColorStop(1, css(dim(mn, 0.5))); g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(8.2, 4.5, 2.4, 2.4, 0, 0, TAU); g.fillStyle = css(mn); g.fill();
    for (const s of [-1, 1]) { ell(g, 6.4, 4.5 + s * 2.2, 1.0, 0.85, css(ac)); ell(g, 6.6, 4.5 + s * 2.2, 0.3, 0.7, '#120c08'); ell(g, 9.6, 4.5 + s * 0.8, 0.3, 0.25, css(dim(mn, 0.6))); }
    for (const s of [-1, 1]) ell(g, 3.2, 4.5 + s * 1.3, 1.6, 0.5, css(dk, 0.35), s * 0.25);
  });
};
PAINT.kobold = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb, rrect, vgrad } = P.h;
  const skin = mix(mn, [200, 170, 110], 0.25), cape = dim(mix(dk, [80, 60, 50], 0.3), 0.1);
  P.add(nm('kb_body', pal), 10, 9, 5, 8.5, (g) => {
    g.fillStyle = vgrad(g, 0, 9, css(lit(cape, 0.15)), css(dim(cape, 0.35))); g.beginPath(); g.moveTo(1.2, 1); g.lineTo(8.8, 1); g.lineTo(9.8, 8.6); g.quadraticCurveTo(5, 9.6, 0.2, 8.6); g.closePath(); g.fill();
    orb(g, 5, 4.4, 3.2, 3.4, css(skin), { hi: 0.3 });
    g.fillStyle = css([110, 70, 40]); g.fillRect(1.8, 5.6, 6.4, 1); orb(g, 6.6, 6.4, 0.9, 0.8, css([150, 110, 60]));
  });
  const head = (g, v) => {
    if (v !== 'b') for (const s of v === 's' ? [-1] : [-1, 1]) { g.fillStyle = css(dim(skin, 0.15)); g.beginPath(); g.moveTo(5 + s * 2.4, 3); g.lineTo(5 + s * 4.6, 0.2); g.lineTo(5 + s * 3.9, 3.8); g.fill(); }
    g.fillStyle = vgrad(g, 0, 9, css(lit(cape, 0.2)), css(dim(cape, 0.3))); g.beginPath(); g.ellipse(5, 5, 4.6, 4.4, 0, 0, TAU); g.fill();
    if (v === 'b') return;
    if (v === 'f') {
      orb(g, 5, 5.6, 3.2, 3, css(skin), { hi: 0.3 });
      orb(g, 5, 7.1, 1.7, 1.2, css(lit(skin, 0.15)), { hi: 0.3 });
      for (const s of [-1, 1]) { ell(g, 5 + s * 1.4, 5, 0.75, 0.7, css(ac)); ell(g, 5 + s * 1.4, 5.1, 0.25, 0.55, '#120c08'); }
    } else {
      orb(g, 5.8, 5.6, 3, 2.9, css(skin), { hi: 0.3 });
      orb(g, 8.4, 6.6, 1.8, 1.2, css(lit(skin, 0.15)), { hi: 0.3 });
      ell(g, 6.8, 5, 0.75, 0.7, css(ac)); ell(g, 7, 5.1, 0.25, 0.55, '#120c08');
    }
  };
  for (const v of ['f', 'b', 's']) P.add(nm('kb_head_' + v, pal), 10, 10, 5, 9, (g) => head(g, v));
};
PAINT.blobs = PAINT.blob;
PAINT.wraith = PAINT.bat;
// later model files (36, 37) register through these
M._ = { PAINT, need, nm, palCols, kit: (e, ox, oy, api) => kit(e, ox, oy, api), VIEW: (d) => VIEW(d), STEP: (e) => STEP(e), rgbOf: (c, k) => rgbOf(c, k), TAU };

// ---------- posing helpers ----------
function kit(e, ox, oy, api) {
  const flash = e.inv > 0 && ((e.inv >> 1) & 1) ? 0.85 : (e.stun > 0 && e.stun < 30 && (e.stun & 4) ? 0.5 : 0);
  const D = api.D;
  const part = (name, x, y, o) => { o = o || {}; o.flash = Math.max(flash, o.flash || 0); D(name, x, y, o); };
  // a tinted cylinder between two points
  const rod = (x0, y0, x1, y1, w, col, o) => {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 0.01;
    part('m_rod', x0, y0, Object.assign({ rot: Math.atan2(-dx, dy), sx: w / 4, sy: len / 16, r: col.r, g: col.g, b: col.b }, o || {}));
  };
  return { flash, part, rod, D };
}
const VIEW = (d) => d === 'down' ? 'f' : d === 'up' ? 'b' : 's';
const STEP = (e) => (e.stun > 0 || e.kb) ? 0 : e.t * 0.3;

// ---------- Tusker: boar-headed spear carrier ----------
M.draw.tusk = (e, ox, oy, api) => {
  need('tusk', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 15.5 + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const ph = STEP(e), bob = -Math.abs(Math.sin(ph)) * 0.8;
  api.shadow(bx, by - 0.5, 16, 0.85);
  const spear = () => {
    if (v === 's') part('m_spear', bx + 5 * m, by - 8 + bob, { rot: Math.PI / 2 * m, sx: m });
    else part('m_spear', bx + (v === 'f' ? 6 : -6), by - 7 + bob, { rot: v === 'f' ? 0.12 : -0.12 });
  };
  if (v === 'b') spear();
  if (v === 's') { part(nm('tk_leg', p), bx - 2 * m + Math.sin(ph) * 1.4 * m, by - 4.5, { sx: m }); part(nm('tk_leg', p), bx + 1.5 * m - Math.sin(ph) * 1.4 * m, by - 4.5, { sx: m }); }
  else for (const s of [-1, 1]) part(nm('tk_leg', p), bx + s * 2.8, by - 4.6 - Math.max(0, Math.sin(ph) * s) * 1.3, {});
  part(nm('tk_body', p), bx, by - 2.6 + bob, { sx: v === 's' ? 0.85 * m : 1 });
  if (v !== 's') for (const s of [-1, 1]) part(nm('tk_arm', p), bx + s * 5.6, by - 10 + bob, { rot: s * 0.25 + Math.sin(ph) * 0.3 * s, sx: s });
  else part(nm('tk_arm', p), bx + 1.5 * m, by - 10 + bob, { rot: -1.2 * m, sx: m });
  part(nm('tk_head_' + v, p), bx + (v === 's' ? 1.2 * m : 0), by - 9.2 + bob, { sx: v === 's' ? m : 1 });
  if (v !== 'b') spear();
};

// ---------- Skitterjack: a jumping spider ----------
M.draw.spid = (e, ox, oy, api) => {
  need('spid', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const air = e.air || 0, bx = e.x + 8 + ox, gy = e.y + 13.5 + oy;
  const crouch = !e.jump && e.wait > 0 && e.wait < 12 ? (12 - e.wait) / 12 : 0;
  const cy = gy - 5 - air + crouch * 1.5;
  api.shadow(bx, gy, 15 - Math.min(8, air * 0.4), 0.85 - Math.min(0.4, air * 0.02));
  const lc = api.tint ? rgbOf(palCols(p)[0], 1.25) : { r: 0.3, g: 0.2, b: 0.2 };
  const tw = e.t * 0.25;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const hx = bx + s * 2, hy = cy + 1 + (i - 1.5) * 1.2;
    let fx, fy, kx, ky;
    if (air > 1) { fx = hx + s * (4 + i * 0.3); fy = hy + 3 + (i - 1.5) * 1.5; kx = hx + s * 3; ky = hy - 2; }
    else {
      const sp = 1 + crouch * 0.25, tws = Math.sin(tw + i * 1.7 + s) * 0.6;
      fx = bx + s * (8.5 - Math.abs(i - 1.5) * 0.9) * sp; fy = gy - 1 + (i - 1.5) * 3.3 + tws;
      kx = (hx + fx) / 2 + s * 1.6; ky = Math.min(hy, fy) - 4 + crouch * 2;
    }
    rod(hx, hy, kx, ky, 1.3, lc); rod(kx, ky, fx, fy, 1.05, lc);
  }
  part(nm('sp_abd', p), bx, cy + 1.6, { sy: 1 - crouch * 0.12 });
  part(nm('sp_head', p), bx, cy - 3.2, {});
};
function rgbOf(c, k) { return { r: Math.min(1, c[0] / 255 * k), g: Math.min(1, c[1] / 255 * k), b: Math.min(1, c[2] / 255 * k) }; }

// ---------- Whirlseed: a spinning winged seed ----------
M.draw.seed = (e, ox, oy, api) => {
  need('seed', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  if (!api.mode) e._hdA = (e._hdA || 0) + 0.03 + (e.spin || 0) * 0.24;
  const A = e._hdA || 0, spin = e.spin || 0;
  const lift = spin > 0 ? 3 + spin * 3 + Math.sin(e.t * 0.12) * 1 : 0;
  const bx = e.x + 8 + ox, gy = e.y + 13.5 + oy, cy = gy - 5 - lift;
  api.shadow(bx, gy, 16 - lift * 0.5, 0.8 - lift * 0.03);
  for (let i = 0; i < 3; i++) {
    const a = A + i * TAU / 3;
    const droop = spin > 0.05 ? 1 : 0.8;
    part(nm('sd_wing', p), bx + Math.cos(a) * 1.5, cy + Math.sin(a) * 1, { rot: a + Math.PI / 2, sy: droop, sx: 0.95, a: 0.95 });
  }
  part(nm('sd_pod', p), bx, cy, { rot: Math.sin(e.t * 0.1) * 0.15 });
  if (spin > 1.2 && !api.mode) for (let i = 0; i < 3; i++) { const a = A * 1.0 + i * TAU / 3; api.D('streak', bx + Math.cos(a) * 9, cy + Math.sin(a) * 9, { rot: a + Math.PI, sx: 0.5, sy: 0.5, add: 1, a: 0.18 * (spin - 1.2), r: 0.9, g: 1, b: 0.8 }); }
};

// ---------- Flitter and Batwraith: bats ----------
const drawBat = (type) => (e, ox, oy, api) => {
  need(type, e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  const rest = e.rest > 0;
  const lift = rest ? 2 : 8 + Math.sin(e.t * 0.13) * 1.5;
  const bx = e.x + 8 + ox, gy = e.y + 13 + oy, cy = gy - 4 - lift;
  api.shadow(bx, gy, rest ? 12 : 10, rest ? 0.75 : 0.45);
  const fl = rest ? 0 : Math.sin(e.t * (type === 'wraith' ? 0.9 : 0.7));
  for (const s of [-1, 1]) part(nm('bt_wing', p), bx + s * 2, cy - 0.5, { sx: s * (rest ? 0.45 : 0.75 + fl * 0.25), sy: rest ? 0.8 : 1 - Math.abs(fl) * 0.25, rot: s * (rest ? 0.9 : -fl * 0.55) });
  part(nm('bt_body', p), bx, cy, {});
  if (type === 'wraith' && !api.mode) { api.D('glow', bx, cy, { add: 1, sx: 0.5, sy: 0.5, r: 0.8, g: 0.2, b: 0.4, a: 0.35 }); api.light(bx, cy, 30, [1, 0.3, 0.5], 0.6); }
};
M.draw.bat = drawBat('bat');
M.draw.wraith = drawBat('wraith');

// ---------- Bonewalker: a skeleton with a rusty blade ----------
M.draw.bone = (e, ox, oy, api) => {
  need('bone', e.pal, api);
  const { part, rod, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 15.5 + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const ph = STEP(e), bob = -Math.abs(Math.sin(ph)) * 0.7, rattle = Math.sin(e.t * 1.7) * 0.25;
  const bc = rgbOf(palCols(p)[1].map((c, i) => c * 0.45 + [236, 226, 200][i] * 0.55), 1);
  api.shadow(bx, by - 0.5, 14, 0.8);
  const hipY = by - 6 + bob;
  // legs: thigh and shin
  for (const s of [-1, 1]) {
    const sw = Math.sin(ph) * s;
    if (v === 's') { const hx = bx + s * 0.6; const kx = hx + sw * 2.2 * m, ky = hipY + 3; rod(hx, hipY, kx, ky, 1.5, bc); rod(kx, ky, kx - sw * 0.6 * m, by - 0.5, 1.3, bc); }
    else { const hx = bx + s * 2; const lift = Math.max(0, sw) * 1.5; rod(hx, hipY, hx + s * 0.4, hipY + 3 - lift, 1.5, bc); rod(hx + s * 0.4, hipY + 3 - lift, hx + s * 0.6, by - 0.5 - lift, 1.3, bc); }
  }
  const blade = () => {
    if (v === 's') part('m_rblade', bx + 4 * m, by - 8 + bob, { rot: (1.2 + Math.sin(ph) * 0.2) * m, sx: m });
    else part('m_rblade', bx + (v === 'f' ? 5.5 : -5.5), by - 7 + bob, { rot: (v === 'f' ? 0.25 : -0.25) + Math.sin(ph) * 0.15 });
  };
  if (v === 'b') blade();
  part(nm('bn_ribs', p), bx + rattle, by - 6 + bob, { sx: v === 's' ? 0.7 * m : 1 });
  for (const s of (v === 's' ? [m] : [-1, 1])) {
    const sh = { x: bx + (v === 's' ? 0.5 * m : s * 3.6), y: by - 12.5 + bob };
    const sw = Math.sin(ph) * s * 0.5;
    const el = { x: sh.x + s * 0.6 + (v === 's' ? sw * 2 * m : 0), y: sh.y + 3.2 };
    rod(sh.x, sh.y, el.x, el.y, 1.3, bc); rod(el.x, el.y, el.x + (v === 's' ? 1.6 * m : s * 0.3), el.y + 3, 1.15, bc);
  }
  part(nm('bn_skull_' + v, p), bx + rattle * 0.6 + (v === 's' ? 0.8 * m : 0), by - 12.2 + bob, { sx: v === 's' ? m : 1, rot: rattle * 0.08 });
  if (v !== 'b') {
    const ey = by - 16.8 + bob, eyes = v === 's' ? [bx + 2.8 * m] : [bx - 1.6, bx + 1.6];
    for (const ex of eyes) D('glow', ex + rattle * 0.6, ey, { add: 1, sx: 0.16, sy: 0.16, r: 0.5, g: 1, b: 0.8, a: 0.9 });
    if (!api.mode) api.light(bx, ey, 22, [0.5, 1, 0.8], 0.35);
  }
  if (v !== 'b') blade();
};

// ---------- Mireblob and Mireling: wobbling jelly ----------
const drawBlob = (small) => (e, ox, oy, api) => {
  need(small ? 'blobs' : 'blob', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const k = small ? 0.6 : 1;
  const moving = e.left > 0;
  const hop = moving ? Math.abs(Math.sin((e.left % 16) / 16 * Math.PI)) : 0;
  const wob = Math.sin(e.t * 0.18) * 0.06;
  const bx = e.x + 8 + ox, gy = e.y + 14.5 + oy;
  const [dx, dy] = HH.DIRS[e.dir] || [0, 0];
  api.shadow(bx, gy - 0.5, 16 * k * (1 - hop * 0.2), 0.75);
  const sx = k * (1 + wob - hop * 0.12 + Math.abs(dx) * hop * 0.15), sy = k * (1 - wob + hop * 0.22);
  part(nm('bl_body', p), bx, gy - hop * 4 * k, { sx, sy, a: 0.97 });
  const ey = gy - 7.5 * k * sy / k - hop * 4 * k;
  if (e.dir !== 'up') for (const s of [-1, 1]) part('m_eye', bx + s * 2.4 * k + dx * 1.5, ey + dy * 0.8, { sx: k * 0.85, sy: k * 0.85 });
  if (!api.mode) D('glow', bx - 2 * k, gy - 9 * k - hop * 4 * k, { add: 1, sx: 0.12 * k, sy: 0.08 * k, a: 0.5 });
};
M.draw.blob = drawBlob(false);
M.draw.blobs = drawBlob(true);

// ---------- Coilsnake: a sinuous body that follows its head ----------
M.draw.snake = (e, ox, oy, api) => {
  need('snake', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  const [dx, dy] = HH.DIRS[e.dir] || [1, 0];
  const fast = e.speed > (e.base || e.speed) * 1.5;
  const bx = e.x + 8 + ox, by = e.y + 11 + oy;
  const hx = bx + dx * 4, hy = by + dy * 3;
  const lx = -dy, ly = dx, w = fast ? 1.2 : 2.6, f = e.t * (fast ? 0.5 : 0.22);
  api.shadow(bx, by + 3, 18, 0.6);
  const seg = [];
  for (let i = 7; i >= 1; i--) {
    const d = i * 1.9, wav = Math.sin(f - i * 0.8) * w * Math.min(1, i / 2.5);
    seg.push([hx - dx * d + lx * wav, hy - dy * d * 0.85 + ly * wav, 1 - i * 0.07, i]);
  }
  if (dy > 0) seg.reverse();
  for (const [x, y, s, i] of seg) part(nm('sn_seg' + (i & 1 ? 'a' : 'b'), p), x, y, { sx: s, sy: s, rot: Math.atan2(dy, dx) });
  const ang = Math.atan2(dy, dx);
  if (((e.t >> 4) & 3) === 0 && !api.mode) part('m_tongue', hx + dx * 7, hy + dy * 6, { rot: ang, sx: 0.9 + Math.sin(e.t * 1.5) * 0.2 });
  part(nm('sn_head', p), hx + lx * Math.sin(f) * 0.6, hy + ly * Math.sin(f) * 0.6, { rot: ang });
};

// ---------- Kobold Ranger: hooded, crescent-throwing lizard folk ----------
M.draw.kobold = (e, ox, oy, api) => {
  need('kobold', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 15.5 + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const ph = STEP(e), bob = -Math.abs(Math.sin(ph)) * 0.8;
  const sk = rgbOf(palCols(p)[1].map((c, i) => c * 0.75 + [200, 170, 110][i] * 0.25), 0.85);
  api.shadow(bx, by - 0.5, 14, 0.85);
  // tail
  const tx = v === 's' ? -m : 0, ty = v === 'f' ? -1 : 1;
  if (v !== 'f') rod(bx + tx * 2, by - 4, bx + tx * 7 + Math.sin(ph * 0.5) * 1.5, by - 1 + ty * 1.5, 1.6, sk);
  for (const s of [-1, 1]) {
    const sw = Math.sin(ph) * s;
    const hx = bx + (v === 's' ? s * 0.6 : s * 1.8), fx = hx + (v === 's' ? sw * 1.8 * m : 0);
    rod(hx, by - 5 + bob, fx, by - 0.6 - (v === 's' ? 0 : Math.max(0, sw) * 1.2), 1.6, sk);
  }
  const cres = () => part('m_crescent', bx + (v === 's' ? 4.5 * m : v === 'f' ? 5.5 : -5.5), by - 7.5 + bob, { rot: e.t * 0.02 + (v === 's' ? 0.6 * m : 0) });
  if (v === 'b') cres();
  part(nm('kb_body', p), bx, by - 2.6 + bob, { sx: v === 's' ? 0.8 * m : 1 });
  part(nm('kb_head_' + v, p), bx + (v === 's' ? 0.8 * m : 0), by - 8.6 + bob, { sx: v === 's' ? m : 1 });
  if (v !== 'b') cres();
  if (v === 'f') rod(bx, by - 4, bx + Math.sin(ph * 0.5) * 2, by + 1, 1.4, sk);
};
})(globalThis.HH = globalThis.HH || {});

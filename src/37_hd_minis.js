// Ultra renderer: hand-built models for the three new mini-bosses (V1b, 77_minis_new.js). Same scheme as
// 34_hd_models: parts painted per palette the first time they are needed, posed every frame. Visual only.
(function (HH) {
'use strict';
const M = HH.hdmodels;
if (!M || !M._) return;
const { PAINT, need, nm, palCols, kit, TAU, rgbOf } = M._;

// ---------- painters ----------
PAINT.cragjaw = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const st = mix(mn, [128, 120, 110], 0.35), moss = [96, 128, 70];
  P.add(nm('cj_shell', pal), 22, 24, 11, 12, (g) => {
    g.beginPath(); g.ellipse(11, 12, 10.4, 11.6, 0, 0, TAU);
    const gr = g.createRadialGradient(7.5, 7, 1, 11, 12, 13); gr.addColorStop(0, css(lit(st, 0.45))); gr.addColorStop(0.55, css(st)); gr.addColorStop(1, css(dim(st, 0.55)));
    g.fillStyle = gr; g.fill(); g.lineWidth = 0.7; g.strokeStyle = css(dim(dk, 0.2)); g.stroke();
    // the seam between the two wing-cases, and cracks in the stone
    g.strokeStyle = css(dim(st, 0.65)); g.lineWidth = 0.8; g.beginPath(); g.moveTo(11, 0.6); g.lineTo(11, 23.4); g.stroke();
    g.lineWidth = 0.4; g.beginPath(); g.moveTo(4, 8); g.lineTo(6.5, 10.5); g.lineTo(5.5, 13.5); g.moveTo(17, 15); g.lineTo(15.4, 17.6); g.moveTo(16.5, 5); g.lineTo(18.4, 8); g.stroke();
    for (const [x, y, r] of [[6, 6, 1.4], [15.8, 11.5, 1.2], [6.8, 17, 1.3], [16, 19, 1], [4.4, 12, 0.9]]) orb(g, x, y, r, r * 0.8, css(ac), { hi: 0.55 });
    for (const [x, y] of [[8.6, 3.2], [13.8, 21.2], [3.6, 15.4]]) ell(g, x, y, 1.6, 0.8, css(moss, 0.75));
    ell(g, 6.6, 5, 3, 1.3, 'rgba(255,255,255,0.35)', -0.5);
  });
  P.add(nm('cj_belly', pal), 22, 24, 11, 12, (g) => {
    g.beginPath(); g.ellipse(11, 12, 10.4, 11.6, 0, 0, TAU);
    g.fillStyle = P.h.vgrad(g, 0, 24, css(lit(mix(st, [220, 200, 170], 0.5), 0.2)), css(dim(st, 0.3))); g.fill();
    g.lineWidth = 0.7; g.strokeStyle = css(dim(dk, 0.2)); g.stroke();
    g.strokeStyle = css(dim(st, 0.4)); g.lineWidth = 0.6;
    for (let i = 0; i < 5; i++) { const y = 6 + i * 3.2; g.beginPath(); g.ellipse(11, y, 7 - Math.abs(i - 2) * 0.8, 1.2, 0, 0.1, Math.PI - 0.1); g.stroke(); }
    ell(g, 7, 5, 2.6, 1.1, 'rgba(255,255,255,0.3)', -0.4);
  });
  P.add(nm('cj_head', pal), 12, 9, 6, 4.5, (g) => {
    orb(g, 6, 4.8, 5.4, 3.9, css(dim(st, 0.15)), { hi: 0.35, lo: 0.5 });
    for (const x of [3, 9]) { ell(g, x, 3.6, 1.2, 0.9, '#120c08'); ell(g, x - 0.3, 3.3, 0.5, 0.4, css(ac)); }
  });
  P.add(nm('cj_mand', pal), 5, 9, 1.5, 8.5, (g) => {
    g.fillStyle = P.h.vgrad(g, 0, 9, css(lit(st, 0.3)), css(dim(dk, 0.1)));
    g.beginPath(); g.moveTo(0.4, 8.6); g.quadraticCurveTo(0, 3, 3.8, 0.4); g.quadraticCurveTo(2.6, 3.6, 2.8, 8.6); g.closePath(); g.fill();
    g.strokeStyle = css(dim(dk, 0.3)); g.lineWidth = 0.4; g.stroke();
  });
};

PAINT.mirewhorl = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('mw_seg', pal), 9, 9, 4.5, 4.5, (g) => {
    orb(g, 4.5, 4.5, 4.1, 4.1, css(mn), { hi: 0.4, lo: 0.55 });
    ell(g, 4.5, 6.2, 2.6, 1.4, css(lit(ac, 0.25), 0.45));
  });
  const head = (g, open) => {
    // fins
    g.fillStyle = css(lit(ac, 0.1), 0.85);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(9 + s * 5.2, 6); g.lineTo(9 + s * 8.6, 2); g.lineTo(9 + s * 7.6, 7.4); g.closePath(); g.fill(); }
    g.beginPath(); g.moveTo(7.4, 2.4); g.lineTo(9, -0.2); g.lineTo(10.6, 2.4); g.closePath(); g.fill();
    orb(g, 9, 6.6, 6.2, 5.4, css(mn), { hi: 0.4, lo: 0.55 });
    for (const s of [-1, 1]) { ell(g, 9 + s * 3.1, 5, 1.4, 1.1, '#0c0c10'); ell(g, 9 + s * 3.1 - 0.3, 4.7, 0.6, 0.5, css(ac)); }
    if (open) {
      ell(g, 9, 10, 4.4, 3, '#2a0a10'); ell(g, 9, 11, 2.6, 1.3, '#b8405a');
      g.fillStyle = '#f2ecd8'; for (const x of [-3, -1.2, 1.2, 3]) { g.beginPath(); g.moveTo(9 + x - 0.5, 7.6); g.lineTo(9 + x, 9.4); g.lineTo(9 + x + 0.5, 7.6); g.fill(); }
    } else { g.strokeStyle = css(dim(dk, 0.1)); g.lineWidth = 0.6; g.beginPath(); g.moveTo(5.6, 9.4); g.quadraticCurveTo(9, 10.6, 12.4, 9.4); g.stroke(); }
    ell(g, 6.4, 3.4, 2, 0.9, 'rgba(255,255,255,0.45)', -0.4);
  };
  P.add(nm('mw_head', pal), 18, 13, 9, 7, (g) => head(g, false));
  P.add(nm('mw_head_open', pal), 18, 13, 9, 7, (g) => head(g, true));
  P.add(nm('mw_ring', pal), 32, 12, 16, 6, (g) => {
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(210,240,250,0.7)'; g.beginPath(); g.ellipse(16, 6, 14.4, 4.6, 0, 0, TAU); g.stroke();
    g.lineWidth = 0.7; g.strokeStyle = 'rgba(210,240,250,0.45)'; g.beginPath(); g.ellipse(16, 6, 10, 3, 0, 0, TAU); g.stroke();
  });
  P.add(nm('mw_bub', pal), 4, 4, 2, 2, (g) => { g.strokeStyle = 'rgba(220,245,255,0.85)'; g.lineWidth = 0.5; g.beginPath(); g.arc(2, 2, 1.4, 0, TAU); g.stroke(); });
};

PAINT.lampwing = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const dust = mix(mn, [120, 100, 90], 0.3);
  const wing = (g, w, h, spot) => {
    g.beginPath(); g.moveTo(0.4, h * 0.55); g.bezierCurveTo(w * 0.2, -0.2, w * 0.85, 0.2, w - 0.4, h * 0.45); g.bezierCurveTo(w * 0.8, h * 0.9, w * 0.3, h - 0.3, 0.4, h * 0.7); g.closePath();
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, css(lit(dust, 0.15))); gr.addColorStop(1, css(dim(dust, 0.45)));
    g.fillStyle = gr; g.fill(); g.lineWidth = 0.5; g.strokeStyle = css(dim(dk, 0.1)); g.stroke();
    g.strokeStyle = css(dim(dust, 0.4), 0.7); g.lineWidth = 0.35;
    for (const t of [0.3, 0.55, 0.8]) { g.beginPath(); g.moveTo(0.8, h * 0.6); g.quadraticCurveTo(w * t, h * 0.25, w * t + 2, h * (0.2 + t * 0.4)); g.stroke(); }
    if (spot) { orb(g, w * 0.58, h * 0.48, 2.3, 2, css(ac), { hi: 0.5 }); ell(g, w * 0.58, h * 0.48, 1, 0.9, css(dk)); }
  };
  P.add(nm('lw_fore', pal), 17, 13, 0.6, 7.5, (g) => wing(g, 17, 13, true));
  P.add(nm('lw_hind', pal), 12, 10, 0.6, 4, (g) => wing(g, 12, 10, false));
  P.add(nm('lw_body', pal), 8, 18, 4, 4, (g) => {
    orb(g, 4, 4, 3.3, 3.6, css(mix(dust, [200, 180, 150], 0.3)), { hi: 0.35, lo: 0.5 });
    // the furred abdomen ending in a glowing lamp
    g.fillStyle = P.h.vgrad(g, 6, 18, css(dim(dust, 0.1)), css(lit(ac, 0.2)));
    g.beginPath(); g.ellipse(4, 11.6, 3, 6, 0, 0, TAU); g.fill();
    g.strokeStyle = css(dim(dust, 0.45)); g.lineWidth = 0.4; for (const y of [8.6, 10.8, 13]) { g.beginPath(); g.moveTo(1.3, y); g.lineTo(6.7, y); g.stroke(); }
    orb(g, 4, 15, 2.4, 2.4, css(lit(ac, 0.45)), { hi: 0.7 });
  });
  P.add(nm('lw_head', pal), 12, 9, 6, 6.5, (g) => {
    g.strokeStyle = css(lit(dust, 0.2)); g.lineWidth = 0.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(6 + s, 4.6); g.quadraticCurveTo(6 + s * 4, 2, 6 + s * 5.4, 0.4); g.stroke(); for (let i = 1; i < 5; i++) { const x = 6 + s * (1 + i * 1.05), y = 4.2 - i * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.9, y + 0.9); g.stroke(); } }
    orb(g, 6, 6.4, 2.6, 2.3, css(dim(dust, 0.1)), { hi: 0.3 });
    for (const s of [-1, 1]) ell(g, 6 + s * 1.5, 6.2, 0.9, 0.8, css(ac));
  });
};

// ---------- posing ----------
const ANG = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
M.draw.cragjaw = (e, ox, oy, api) => {
  need('cragjaw', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal, legC = rgbOf(palCols(p)[1], 0.5);
  const dazed = e.phase === 'dazed', A = dazed ? 0 : ANG[e.dir] || 0;
  const cx = e.x + 16 + ox + (e.phase === 'rev' ? ((e.t >> 1) & 1) - 0.5 : 0), cy = e.y + 17 + oy;
  const R = (dx, dy) => [cx + dx * Math.cos(A) - dy * Math.sin(A), cy + dx * Math.sin(A) + dy * Math.cos(A)];
  api.shadow(cx, e.y + 29 + oy, 26, 0.85);
  const ph = e.phase === 'charge' ? e.t * 0.9 : e.phase === 'walk' ? e.t * 0.3 : dazed ? e.t * 0.5 : 0;
  for (const [ly, s] of [[-5, 1], [0, -1], [5, 1]]) for (const side of [-1, 1]) {
    const k = Math.sin(ph + s * side) * 2;
    const [x0, y0] = R(side * 7, ly), [x1, y1] = dazed ? R(side * (11 + k * 0.5), ly - 6 + k) : R(side * 16, ly - 3 + k);
    rod(x0, y0, x1, y1, 2.4, legC);
  }
  if (dazed) {
    const wob = Math.sin(e.t * 0.25) * 0.08;
    part(nm('cj_belly', p), cx, cy, { rot: wob });
    part(nm('cj_head', p), cx, cy - 11, { rot: wob, sy: -1 });
    for (let i = 0; i < 3; i++) { const a = e.t * 0.12 + i * TAU / 3; api.D('glow', cx + Math.cos(a) * 8, cy - 14 + Math.sin(a) * 2.5, { add: 1, sx: 0.25, sy: 0.25, r: 1, g: 0.95, b: 0.5, a: 0.9 }); }
    return;
  }
  const bite = Math.sin(e.t * (e.phase === 'charge' ? 0.6 : 0.15)) * 0.18;
  for (const s of [-1, 1]) { const [mx, my] = R(s * 3.6, -14); part(nm('cj_mand', p), mx, my, { rot: A + s * (0.25 + bite), sx: s }); }
  const [hx, hy] = R(0, -11); part(nm('cj_head', p), hx, hy, { rot: A });
  part(nm('cj_shell', p), cx, cy + (Math.abs(Math.cos(A)) < 0.5 ? 0 : 1), { rot: A });
};

M.draw.mirewhorl = (e, ox, oy, api) => {
  if (e.hidden) return;
  need('mirewhorl', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 16 + ox, wy = e.y + 24 + oy;
  const ring = 1 + Math.sin(e.t * 0.12) * 0.06;
  api.D(nm('mw_ring', p), cx, wy, { sx: ring, sy: ring, a: 0.9 });
  if (e.phase === 'rise' || e.phase === 'sink') {
    for (let i = 0; i < 4; i++) { const k = ((e.t * 0.6 + i * 7) % 24) / 24; api.D(nm('mw_bub', p), cx - 8 + i * 5, wy - 2 - k * 8, { a: 1 - k }); }
    if (e.phase === 'rise' && e.timer < 10) part(nm('mw_head', p), cx, wy - (10 - e.timer) * 0.9, { a: (10 - e.timer) / 10 });
    return;
  }
  const sway = e.phase === 'stuck' ? 0 : Math.sin(e.t * 0.07) * 3;
  const lunge = e.phase === 'bite' && e.timer <= 9 && e.timer > 3 ? 1 : 0;
  const [dx, dy] = HH.champions.toHero(e), d = Math.hypot(dx, dy) || 1;
  const reach = lunge ? 10 : 0, top = 20 + (lunge ? 4 : 0);
  let hx = cx, hy = wy - top;
  for (let i = 0; i < 6; i++) {
    const t = i / 5, x = cx + Math.sin(t * 2.4) * sway * t + (dx / d) * reach * t * t, y = wy - 2 - top * t + (dy / d) * reach * t * t;
    part(nm('mw_seg', p), x, y, { sx: 1.25 - t * 0.35, sy: 1.25 - t * 0.35 });
    hx = x; hy = y;
  }
  part(nm(e.phase === 'bite' && e.timer < 10 ? 'mw_head_open' : 'mw_head', p), hx, hy - 4, { rot: sway * 0.04 });
  if (e.phase === 'stuck') api.D('glow', cx, wy, { add: 1, sx: 1.6, sy: 0.6, r: 0.6, g: 0.85, b: 1, a: 0.5 });
};

M.draw.lampwing = (e, ox, oy, api) => {
  need('lampwing', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal, [, , ac] = palCols(p);
  const bob = Math.sin(e.t * 0.2) * 1.5, cx = e.x + 16 + ox, cy = e.y + 12 + oy + bob;
  api.shadow(cx, e.y + 30 + oy, 16, 0.3);
  const flap = 0.35 + 0.65 * Math.abs(Math.cos(e.t * (e.phase === 'swoop' ? 0.2 : 0.42)));
  for (const s of [-1, 1]) {
    part(nm('lw_hind', p), cx + s * 1.5, cy + 6, { sx: s * (0.6 + 0.4 * flap), rot: s * 0.35 });
    part(nm('lw_fore', p), cx + s * 1.5, cy + 1, { sx: s * flap, rot: -s * 0.15 });
  }
  part(nm('lw_body', p), cx, cy - 1);
  part(nm('lw_head', p), cx, cy - 3.5);
  const fl = 0.85 + 0.15 * Math.sin(e.t * 0.3);
  api.D('glow', cx, cy + 13, { add: 1, sx: 0.7 * fl, sy: 0.7 * fl, r: ac[0] / 255, g: ac[1] / 255 * 0.8, b: ac[2] / 255 * 0.5, a: 0.55 });
};

})(globalThis.HH = globalThis.HH || {});

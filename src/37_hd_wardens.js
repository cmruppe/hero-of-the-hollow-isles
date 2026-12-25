// Ultra renderer: warden models (original designs). Like the guardians in 37_hd_bosses.js, each is
// built from painted parts and posed every frame; positions, hit boxes and timing stay with the game.
(function (HH) {
'use strict';
const M = HH.hdmodels, X = M._;
const { PAINT, need, nm, palCols, kit, rgbOf } = X;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hero = () => HH.game.player;

// ---------- Reedmaw: a broad marsh toad with reeds growing from its back ----------
PAINT.reedmaw = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const skin = mix(mn, [74, 90, 46], 0.6), back = dim(skin, 0.3), belly = mix(skin, [176, 168, 118], 0.42);
  const spot = mix(dk, [40, 52, 30], 0.4);
  const mottle = (g, n, x0, y0, w, h, r, col) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, k = Math.sqrt((i + 0.5) / n); ell(g, x0 + Math.cos(a) * k * w, y0 + Math.sin(a) * k * h, r * (0.6 + (i % 3) * 0.25), r * 0.7 * (0.6 + (i % 3) * 0.25), col, a); } };
  // body, seen from above and a little in front: broad, flat, warty
  P.add(nm('rm_body', pal), 50, 28, 25, 26, (g) => {
    orb(g, 25, 15, 23.5, 12.5, css(back), { hi: 0.25, lo: 0.55 });
    ell(g, 25, 21.5, 14, 4.6, css(belly, 0.6));
    mottle(g, 16, 25, 12, 18, 8, 2.3, css(spot, 0.6));
    for (const [x, y, r] of [[9, 10, 1.9], [41, 10, 1.9], [15, 6, 1.4], [35, 6, 1.4], [20, 15, 1.3], [30, 15, 1.3], [25, 8, 1.5], [6, 16, 1.4], [44, 16, 1.4], [12, 19, 1.1], [38, 19, 1.1], [25, 13, 1.0]]) orb(g, x, y, r, r * 0.85, css(mix(back, [150, 140, 80], 0.25)), { hi: 0.6, lo: 0.6 });
    ell(g, 17, 6, 7, 2.2, 'rgba(255,255,255,0.16)', -0.2);
  });
  P.add(nm('rm_leg', pal), 18, 14, 9, 12, (g) => {
    orb(g, 9, 7, 8.2, 6, css(back), { hi: 0.3, lo: 0.6 });
    mottle(g, 4, 9, 6, 5, 3, 1.4, css(spot, 0.5));
  });
  P.add(nm('rm_foot', pal), 12, 7, 6, 6, (g) => {
    g.fillStyle = css(dim(skin, 0.15));
    g.beginPath(); g.moveTo(6, 1); g.lineTo(0.6, 5.6); g.quadraticCurveTo(3, 4.4, 4, 6.2); g.quadraticCurveTo(6, 4.6, 8, 6.2); g.quadraticCurveTo(9, 4.4, 11.4, 5.6); g.closePath(); g.fill();
    for (const x of [1, 6, 11]) ell(g, x, 5.6, 1, 0.8, css(belly));
  });
  // head: a wide flat skull with a lipped mouth line; the eyes sit on top as separate parts
  P.add(nm('rm_head', pal), 38, 18, 19, 15, (g) => {
    orb(g, 19, 9, 18, 8.5, css(skin), { hi: 0.32, lo: 0.5 });
    mottle(g, 8, 19, 6, 12, 4, 1.6, css(spot, 0.45));
    for (const s of [-1, 1]) ell(g, 19 + s * 3, 6, 0.8, 0.5, css(dim(skin, 0.6)));
    // a wide, sour mouth that turns down at the corners
    g.strokeStyle = css(dim(skin, 0.75)); g.lineWidth = 1; g.beginPath(); g.moveTo(1.5, 13); g.quadraticCurveTo(3.5, 10.6, 8, 11); g.quadraticCurveTo(19, 13.6, 30, 11); g.quadraticCurveTo(34.5, 10.6, 36.5, 13); g.stroke();
    g.strokeStyle = css(lit(skin, 0.2), 0.5); g.lineWidth = 0.5; g.beginPath(); g.moveTo(8, 12.4); g.quadraticCurveTo(19, 15, 30, 12.4); g.stroke();
    for (const [x, y] of [[8, 4], [30, 4], [13, 7], [25, 7], [19, 3]]) orb(g, x, y, 1.1, 0.9, css(mix(skin, [150, 140, 80], 0.25)), { hi: 0.6 });
  });
  P.add(nm('rm_eye', pal), 11, 11, 5.5, 5.5, (g) => {
    orb(g, 5.5, 5.8, 5.2, 5, css(skin), { hi: 0.35, lo: 0.5 });
    orb(g, 5.5, 5.4, 3.6, 3.4, '#d89a2a', { hi: 0.45, lo: 0.45 });
    ell(g, 6.4, 6.6, 0.7, 0.5, 'rgba(255,255,255,0.75)');
  });
  P.add(nm('rm_pupil', pal), 5, 3, 2.5, 1.5, (g) => ell(g, 2.5, 1.5, 2.3, 0.75, '#140c06'));
  // a heavy lid over the top of each eye: the toad looks hooded and cross
  P.add(nm('rm_lid', pal), 12, 7, 6, 5, (g) => {
    g.beginPath(); g.moveTo(0.4, 5.2); g.quadraticCurveTo(1, 0.4, 6, 0.4); g.quadraticCurveTo(11, 0.4, 11.6, 4.2); g.quadraticCurveTo(6, 2.6, 0.4, 5.2); g.closePath();
    g.fillStyle = css(dim(skin, 0.12)); g.fill();
    g.strokeStyle = css(dim(skin, 0.7)); g.lineWidth = 0.6; g.beginPath(); g.moveTo(0.6, 5); g.quadraticCurveTo(6, 2.4, 11.4, 4.2); g.stroke();
  });
  // the open mouth: a pink gullet and the tongue curled inside
  P.add(nm('rm_jaw', pal), 32, 12, 16, 0.5, (g) => {
    g.beginPath(); g.moveTo(0.5, 0.5); g.quadraticCurveTo(16, -0.5, 31.5, 0.5); g.quadraticCurveTo(29, 11.5, 16, 11.8); g.quadraticCurveTo(3, 11.5, 0.5, 0.5); g.closePath();
    g.fillStyle = css(belly); g.fill();
    g.beginPath(); g.moveTo(2.4, 0.8); g.quadraticCurveTo(16, 0.2, 29.6, 0.8); g.quadraticCurveTo(27, 9, 16, 9.4); g.quadraticCurveTo(5, 9, 2.4, 0.8); g.closePath();
    const gr = g.createRadialGradient(16, 2, 0.5, 16, 4, 13); gr.addColorStop(0, '#ff9fae'); gr.addColorStop(0.45, '#c0405a'); gr.addColorStop(1, '#3a0c18'); g.fillStyle = gr; g.fill();
    ell(g, 16, 6.2, 6, 2, '#f07a92');
  });
  // the throat sac, puffed before a lash
  P.add(nm('rm_sac', pal), 24, 15, 12, 7.5, (g) => {
    const gr = g.createRadialGradient(10, 5, 0.5, 12, 7.5, 12); gr.addColorStop(0, css(lit(belly, 0.5), 0.95)); gr.addColorStop(0.7, css(belly, 0.85)); gr.addColorStop(1, css(dim(belly, 0.3), 0.7));
    ell(g, 12, 7.5, 11.5, 7, gr);
    ell(g, 8.5, 4.5, 3.5, 1.6, 'rgba(255,255,255,0.35)', -0.3);
  });
  // a reed with a cattail head, rooted in its back
  P.add(nm('rm_reed', pal), 5, 18, 2.5, 17.5, (g) => {
    g.strokeStyle = css(mix(dk, [70, 100, 44], 0.6)); g.lineWidth = 0.9; g.beginPath(); g.moveTo(2.5, 17.5); g.quadraticCurveTo(1.5, 10, 2.6, 4); g.stroke();
    g.fillStyle = '#6a4424'; g.beginPath(); g.ellipse(2.6, 4, 1.2, 3.2, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = css(mix(dk, [90, 120, 54], 0.55)); g.lineWidth = 0.6; g.beginPath(); g.moveTo(2.4, 14); g.quadraticCurveTo(4.5, 11, 4.6, 8); g.stroke();
  });
};
PAINT.reedtongue = (P, pal) => {
  const { ell } = P.h;
  P.add(nm('rt_tip', pal), 12, 12, 6, 6, (g) => {
    const gr = g.createRadialGradient(4.6, 4.4, 0.4, 6, 6, 6); gr.addColorStop(0, '#ffc6d0'); gr.addColorStop(0.5, '#e0607a'); gr.addColorStop(1, '#8a1e36');
    ell(g, 6, 6, 5.4, 5, gr);
    ell(g, 4.4, 4, 1.6, 1, 'rgba(255,255,255,0.6)', -0.4);
  });
};

const REEDS = [[-18, -6, -0.35], [18, -6, 0.35], [-9, -1, -0.15], [9, -1, 0.2], [0, 2, 0.05], [-13, 4, -0.25], [13, 4, 0.25]];
M.draw.reedmaw = (e, ox, oy, api) => {
  need('reedmaw', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal, st = e.state;
  const air = e.air || 0, cx = e.x + 24 + ox, fy = e.y + 38 + oy, by = fy - air;
  const crouch = st === 'crouch' ? 1 : st === 'stuck' ? 0.5 : 0;
  const breath = Math.sin(e.t * 0.07) * 0.025;
  const puff = st === 'puff' ? clamp(1 - e.timer / 28, 0, 1) : st === 'full' ? 0.8 : 0;
  const open = st === 'gape' || st === 'lash' ? 1 : 0;
  api.shadow(cx, fy - 1, 52 - Math.min(20, air * 0.5), 0.9 - Math.min(0.5, air / 60));
  // legs spread while airborne
  const spread = air > 0 ? 1 + Math.min(0.3, air / 40) : 1;
  for (const s of [-1, 1]) {
    part(nm('rm_leg', p), cx + s * 16 * spread, by - 6 + crouch, { sx: s, sy: 1 - crouch * 0.12 });
    part(nm('rm_foot', p), cx + s * 9 * spread, by - 1, { sx: s });
  }
  part(nm('rm_body', p), cx, by - 3 + crouch, { sx: 1 + breath + crouch * 0.05, sy: 1 - breath - crouch * 0.1 });
  for (const [x, y, r] of REEDS) part(nm('rm_reed', p), cx + x, by - 12 + y + crouch, { rot: r + Math.sin(e.t * 0.05 + x) * 0.06 });
  if (puff > 0) part(nm('rm_sac', p), cx, by - 9, { sx: 0.4 + puff * 0.75, sy: 0.4 + puff * 0.75 });
  const hy = by - 18 + crouch * 2;
  if (open) part(nm('rm_jaw', p), cx, hy - 2, { sy: 0.9 });
  part(nm('rm_head', p), cx, hy, {});
  // eyes on top of the head follow the hero
  const h = hero(), lx = clamp((h.x + 8 - cx + ox) / 60, -1, 1), ly = clamp((h.y + 8 - hy + oy) / 60, -1, 1);
  for (const s of [-1, 1]) {
    const ex = cx + s * 10, ey = hy - 12;
    part(nm('rm_eye', p), ex, ey, {});
    part(nm('rm_pupil', p), ex + lx * 1.4, ey + 0.6 + ly * 0.8, {});
    part(nm('rm_lid', p), ex, ey - 1.8, { sx: s, rot: s * 0.12 });
  }
  if (!api.mode && (st === 'stuck' || st === 'air') && e.t % 6 < 3) D('glow', cx, fy - 2, { add: 1, sx: 0.6, sy: 0.2, r: 0.5, g: 0.45, b: 0.3, a: 0.15 });
};
M.draw.reedtongue = (e, ox, oy, api) => {
  need('reedtongue', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), b = e.body;
  if (!b) return;
  const mx = b.x + 24 + ox, my = b.y + 24 - (b.air || 0) + oy, tx = e.x + 6 + ox, ty = e.y + 6 + oy;
  rod(mx, my, tx, ty, 3.4, { r: 0.85, g: 0.36, b: 0.45 });
  part(nm('rt_tip', e.pal), tx, ty, {});
};

// ---------- Galebeak: a storm roc, seen from above, head toward the bottom ----------
PAINT.galebeak = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const slate = mix(mn, [70, 84, 110], 0.45), pale = mix(slate, [226, 232, 240], 0.55), streak = [250, 226, 120];
  // a wing: shoulder at the left, the tip to the right, scalloped flight feathers along the back edge
  P.add(nm('gb_wing', pal), 36, 18, 1, 6, (g) => {
    const gr = g.createLinearGradient(0, 0, 36, 0); gr.addColorStop(0, css(dim(slate, 0.25))); gr.addColorStop(0.6, css(slate)); gr.addColorStop(1, css(pale));
    g.beginPath(); g.moveTo(1, 4); g.quadraticCurveTo(18, -1, 35, 5);
    for (let k = 0; k < 7; k++) { const x0 = 35 - k * 4.8; g.quadraticCurveTo(x0 - 1, 12 - k * 0.2 + (k > 4 ? 2 : 0), x0 - 4.8, 9 + (k > 4 ? 3 : 0)); }
    g.lineTo(1, 13); g.closePath(); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(slate, 0.55), 0.8); g.lineWidth = 0.5;
    for (let k = 0; k < 7; k++) { const x0 = 33 - k * 4.8; g.beginPath(); g.moveTo(x0 - 1, 5.5); g.lineTo(x0 - 3, 10.5); g.stroke(); }
    // coverts: a darker band near the shoulder
    ell(g, 10, 5.5, 9, 3, css(dim(slate, 0.35), 0.7));
    // a jagged storm streak along the wing
    g.strokeStyle = css(streak, 0.9); g.lineWidth = 0.8; g.beginPath(); g.moveTo(6, 7); g.lineTo(13, 5); g.lineTo(16, 8); g.lineTo(24, 5.5); g.lineTo(27, 8); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(3, 3.5); g.quadraticCurveTo(18, 0, 33, 4.6); g.stroke();
  });
  P.add(nm('gb_body', pal), 20, 30, 10, 15, (g) => {
    orb(g, 10, 15, 8.5, 13.5, css(slate), { hi: 0.3, lo: 0.55 });
    for (let r = 0; r < 5; r++) for (let k = -1; k <= 1; k++) ell(g, 10 + k * 3.4, 7 + r * 4.4, 2, 1.3, css(dim(slate, 0.3), 0.5));
    g.strokeStyle = css(streak, 0.85); g.lineWidth = 0.7; g.beginPath(); g.moveTo(10, 4); g.lineTo(8.5, 10); g.lineTo(11.5, 14); g.lineTo(9.5, 22); g.stroke();
  });
  // the fanned tail grows up from its base
  P.add(nm('gb_tail', pal), 18, 14, 9, 13, (g) => {
    for (let k = -3; k <= 3; k++) { const a = k * 0.2; ell(g, 9 + Math.sin(a) * 6, 13 - Math.cos(a) * 6.5, 2.2, 6.2, css(k & 1 ? slate : dim(slate, 0.2)), a); }
    for (let k = -3; k <= 3; k++) { const a = k * 0.2; ell(g, 9 + Math.sin(a) * 10.5, 13 - Math.cos(a) * 11, 1.4, 1.2, css(pale), a); }
  });
  P.add(nm('gb_head', pal), 16, 20, 8, 7, (g) => {
    orb(g, 8, 7, 6.8, 6.4, css(mix(slate, pale, 0.3)), { hi: 0.4, lo: 0.5 });
    // the hooked beak, amber, pointing down
    g.beginPath(); g.moveTo(4.6, 10.4); g.quadraticCurveTo(8, 9, 11.4, 10.4); g.quadraticCurveTo(10.5, 16.5, 8, 19.4); g.quadraticCurveTo(5.5, 16.5, 4.6, 10.4); g.closePath();
    const gr = g.createLinearGradient(4, 10, 12, 19); gr.addColorStop(0, '#ffd36a'); gr.addColorStop(1, '#b07418'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(60,30,0,0.6)'; g.lineWidth = 0.4; g.stroke();
    for (const s of [-1, 1]) { ell(g, 8 + s * 3.6, 7.6, 1.6, 1.3, '#fff2a8'); ell(g, 8 + s * 3.7, 7.9, 0.7, 0.8, '#1a1208'); ell(g, 8 + s * 3.2, 5.9, 2.4, 0.8, css(dim(slate, 0.45)), s * 0.3); } // fierce brows
  });
};
const rot2 = (a, dx, dy) => [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
M.draw.galebeak = (e, ox, oy, api) => {
  need('galebeak', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal, st = e.state, air = e.air || 0;
  const cx = e.x + 24 + ox, gy = e.y + 30 + oy, cy = e.y + 20 + oy - air;
  api.shadow(cx, gy, Math.max(16, 44 - air * 0.6), Math.max(0.3, 0.85 - air / 80));
  let ang = 0, flap = Math.sin(e.t * 0.08) * 0.12, span = 1, headRot = 0;
  if (st === 'gust') flap = Math.sin(e.t * 0.45) * 0.55;
  else if (st === 'dive' || st === 'climb') { span = 0.5; flap = -0.35; if (st === 'dive') ang = Math.atan2(e.vy, e.vx) - Math.PI / 2; }
  else if (st === 'fall' || st === 'down') { flap = -0.3 + Math.sin(e.t * 0.2) * (st === 'fall' ? 0.3 : 0.04); headRot = 0.35; }
  const at = (dx, dy) => { const [x, y] = rot2(ang, dx, dy); return [cx + x, cy + y]; };
  for (const s of [-1, 1]) { const [x, y] = at(s * 5, -3); part(nm('gb_wing', p), x, y, { sx: s * span, rot: ang - s * flap }); }
  { const [x, y] = at(0, -11); part(nm('gb_tail', p), x, y, { rot: ang }); }
  part(nm('gb_body', p), cx, cy, { rot: ang });
  { const [x, y] = at(0, 11); part(nm('gb_head', p), x, y, { rot: ang + headRot }); }
  if (st === 'down') for (let k = 0; k < 3; k++) { const a = e.t * 0.08 + k * 2.1; D('star', cx + Math.cos(a) * 11, cy + 8 + Math.sin(a) * 4, { add: 1, sx: 0.7, sy: 0.7 }); }
  if (!api.mode && st === 'gust' && e.t % 10 < 5) D('glow', cx, cy + 6, { add: 1, sx: 0.9, sy: 0.5, r: 0.8, g: 0.85, b: 1, a: 0.12 });
};

// ---------- Brinehorn: a horned serpent rearing out of the lake ----------
PAINT.brinehorn = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const scale = mix(mn, [40, 96, 104], 0.5), belly = mix(scale, [214, 226, 200], 0.6), horn = [222, 210, 180];
  P.add(nm('bh_seg', pal), 16, 14, 8, 7, (g) => {
    orb(g, 8, 7, 7.4, 6.2, css(scale), { hi: 0.35, lo: 0.6 });
    for (const [x, y] of [[4, 5], [8, 4], [12, 5], [6, 8], [10, 8]]) ell(g, x, y, 1.6, 1.1, css(dim(scale, 0.3), 0.55));
    ell(g, 8, 10.4, 4.2, 1.8, css(belly, 0.8));
    ell(g, 5.4, 3.6, 2, 0.9, 'rgba(255,255,255,0.3)', -0.3);
  });
  P.add(nm('bh_fin', pal), 8, 10, 1, 9, (g) => {
    g.beginPath(); g.moveTo(1, 9); g.quadraticCurveTo(2, 2, 7, 0.6); g.quadraticCurveTo(5, 5, 6.6, 9); g.closePath();
    const gr = g.createLinearGradient(0, 9, 7, 0); gr.addColorStop(0, css(dim(scale, 0.2))); gr.addColorStop(1, css(mix(ac, [120, 220, 220], 0.5), 0.9)); g.fillStyle = gr; g.fill();
  });
  P.add(nm('bh_head', pal), 28, 24, 14, 13, (g) => {
    orb(g, 14, 12, 12.5, 10.5, css(scale), { hi: 0.35, lo: 0.55 });
    ell(g, 14, 19, 8, 3.6, css(belly, 0.85));                     // the pale underjaw
    for (const s of [-1, 1]) ell(g, 14 + s * 2.6, 20.4, 0.7, 0.5, css(dim(scale, 0.6))); // nostrils
    g.strokeStyle = css(dim(scale, 0.6)); g.lineWidth = 0.8; g.beginPath(); g.moveTo(4, 16); g.quadraticCurveTo(14, 21, 24, 16); g.stroke();
    for (const s of [-1, 1]) {
      ell(g, 14 + s * 6.2, 9.6, 2.6, 2, '#0e1a1c');
      ell(g, 14 + s * 6.2, 9.4, 1.9, 1.5, '#9ef0e0');
      ell(g, 14 + s * 6.2, 9.4, 0.5, 1.3, '#0a1012');
      ell(g, 14 + s * 5.2, 6.6, 3.2, 1, css(dim(scale, 0.45)), s * 0.35); // brow ridge
    }
    for (const [x, y] of [[9, 4], [14, 3], [19, 4]]) ell(g, x, y, 1.6, 1, css(dim(scale, 0.3), 0.6));
  });
  // a swept horn: root at the left, curving up and out
  P.add(nm('bh_horn', pal), 16, 12, 1, 10, (g) => {
    g.beginPath(); g.moveTo(0.5, 8); g.quadraticCurveTo(7, 8, 15, 0.6); g.quadraticCurveTo(9, 6.5, 2.5, 11.5); g.closePath();
    const gr = g.createLinearGradient(0, 10, 15, 0); gr.addColorStop(0, css(dim(horn, 0.3))); gr.addColorStop(1, css(lit(horn, 0.3))); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(horn, 0.45), 0.6); g.lineWidth = 0.4; for (const k of [0.3, 0.55]) { g.beginPath(); g.moveTo(2 + k * 12, 9 - k * 6); g.lineTo(3.5 + k * 12, 11 - k * 7); g.stroke(); }
  });
  // the open jaw: dark gullet, fangs
  P.add(nm('bh_jaw', pal), 18, 10, 9, 1, (g) => {
    g.beginPath(); g.moveTo(1, 1); g.quadraticCurveTo(9, 0, 17, 1); g.quadraticCurveTo(14, 9.5, 9, 9.6); g.quadraticCurveTo(4, 9.5, 1, 1); g.closePath();
    const gr = g.createRadialGradient(9, 3, 0.5, 9, 4, 9); gr.addColorStop(0, '#8ad8e0'); gr.addColorStop(0.4, '#2a5a62'); gr.addColorStop(1, '#081418'); g.fillStyle = gr; g.fill();
    g.fillStyle = '#f4f0e0'; for (const x of [4, 14]) { g.beginPath(); g.moveTo(x - 1, 1); g.lineTo(x + 1, 1); g.lineTo(x, 4.2); g.closePath(); g.fill(); }
  });
  P.add(nm('bh_ring', pal), 36, 10, 18, 5, (g) => {
    g.strokeStyle = 'rgba(220,245,255,0.75)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(18, 5, 16, 3.6, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(220,245,255,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(18, 5, 12, 2.4, 0, 0, Math.PI * 2); g.stroke();
  });
};
M.draw.brinehorn = (e, ox, oy, api) => {
  need('brinehorn', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal, st = e.state;
  const cx = e.x + 16 + ox, wy = e.y + 37 + oy;
  const up = st === 'rise' ? clamp(1 - e.timer / 10, 0.15, 1) : st === 'sink' ? clamp(e.timer / 12, 0, 1) : 1;
  const H = 26 * up + (st === 'rear' ? 4 : 0), sway = Math.sin(e.t * 0.06) * 2;
  part(nm('bh_ring', p), cx, wy, { sx: 0.7 + Math.sin(e.t * 0.1) * 0.05, a: 0.9 });
  const n = 6, head = [cx + sway, wy - H - 6];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx + Math.sin(t * 2.2 + e.t * 0.05) * 3 * (1 - t) + sway * t, y = wy - 2 - t * H;
    part(nm('bh_seg', p), x, y, { sx: 1.1 - t * 0.25, sy: 1.1 - t * 0.25 });
    if (i > 0 && i < n && i % 2 === 0) for (const s of [-1, 1]) part(nm('bh_fin', p), x + s * 6, y, { sx: s, rot: s * 0.2 });
  }
  const tilt = st === 'rear' ? -0.35 : Math.sin(e.t * 0.05) * 0.06, open = st === 'spit';
  if (open) part(nm('bh_jaw', p), head[0], head[1] + 8, {});
  for (const s of [-1, 1]) part(nm('bh_horn', p), head[0] + s * 7, head[1] - 5, { sx: s, rot: s * (0.1 + tilt * 0.5) });
  part(nm('bh_head', p), head[0], head[1], { rot: tilt });
  if (!api.mode && st === 'rise' && e.t % 4 < 2) D('glow', cx, wy, { add: 1, sx: 0.7, sy: 0.25, r: 0.7, g: 0.95, b: 1, a: 0.2 });
};

// ---------- Cinderback: a tortoise with a shell of cracked lava rock ----------
PAINT.cinderback = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const rock = [62, 52, 50], hide = mix(mn, [96, 70, 58], 0.65), fire = [255, 150, 50];
  P.add(nm('cb_shell', pal), 46, 34, 23, 17, (g) => {
    orb(g, 23, 17, 21.5, 15.5, css(rock), { hi: 0.25, lo: 0.65 });
    // glowing cracks between the plates
    g.strokeStyle = css(fire, 0.95); g.lineWidth = 1.1; g.lineCap = 'round';
    const cracks = [[[23, 4], [23, 11]], [[23, 23], [23, 30]], [[15, 11], [31, 11]], [[15, 23], [31, 23]], [[15, 11], [15, 23]], [[31, 11], [31, 23]], [[15, 11], [7, 7]], [[31, 11], [39, 7]], [[15, 23], [7, 27]], [[31, 23], [39, 27]], [[15, 17], [3, 17]], [[31, 17], [43, 17]]];
    for (const [[a, b], [c, d]] of cracks) { g.beginPath(); g.moveTo(a, b); g.lineTo((a + c) / 2 + 0.8, (b + d) / 2 - 0.6); g.lineTo(c, d); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,140,0.8)'; g.lineWidth = 0.4; for (const [[a, b], [c, d]] of cracks.slice(0, 6)) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    // each plate a little domed
    for (const [x, y, w, h] of [[23, 17, 7, 5.4], [11, 9, 4, 3], [35, 9, 4, 3], [11, 25, 4, 3], [35, 25, 4, 3], [23, 7, 6, 2.6], [23, 27, 6, 2.6], [8, 17, 3, 4.6], [38, 17, 3, 4.6]]) orb(g, x, y, w, h, css(mix(rock, [110, 96, 90], 0.35)), { hi: 0.4, lo: 0.55 });
    ell(g, 16, 8, 8, 2.2, 'rgba(255,255,255,0.1)', -0.25);
  });
  P.add(nm('cb_leg', pal), 14, 12, 7, 6, (g) => {
    orb(g, 7, 6, 6.2, 5.2, css(hide), { hi: 0.3, lo: 0.6 });
    for (const [x, y] of [[4, 4], [8, 3], [6, 8], [10, 7]]) ell(g, x, y, 1.3, 1, css(dim(hide, 0.35), 0.6));
    for (const x of [3.5, 7, 10.5]) { g.fillStyle = '#e8d8b0'; g.beginPath(); g.moveTo(x - 1, 10); g.lineTo(x + 1, 10); g.lineTo(x, 12); g.closePath(); g.fill(); }
  });
  P.add(nm('cb_head', pal), 16, 14, 8, 4, (g) => {
    orb(g, 8, 7, 6.8, 6.2, css(hide), { hi: 0.35, lo: 0.55 });
    g.strokeStyle = css(dim(hide, 0.6)); g.lineWidth = 0.7; g.beginPath(); g.moveTo(3, 10.4); g.quadraticCurveTo(8, 12.4, 13, 10.4); g.stroke(); // the beak line
    for (const s of [-1, 1]) { ell(g, 8 + s * 3.4, 6.6, 1.5, 1.2, '#2a0c04'); ell(g, 8 + s * 3.4, 6.6, 1, 0.8, '#ffb040'); ell(g, 8 + s * 3.2, 5, 2.2, 0.7, css(dim(hide, 0.5)), s * 0.4); }
  });
  // on its back: the pale plated belly
  P.add(nm('cb_belly', pal), 42, 30, 21, 15, (g) => {
    orb(g, 21, 15, 20, 14, css(rock), { hi: 0.2, lo: 0.6 });
    orb(g, 21, 15, 15, 10.5, css([226, 200, 150]), { hi: 0.35, lo: 0.4 });
    g.strokeStyle = 'rgba(120,90,60,0.7)'; g.lineWidth = 0.7;
    for (const y of [9.5, 15, 20.5]) { g.beginPath(); g.moveTo(8, y); g.quadraticCurveTo(21, y + 1.2, 34, y); g.stroke(); }
    g.beginPath(); g.moveTo(21, 4.5); g.lineTo(21, 25.5); g.stroke();
  });
};
M.draw.cinderback = (e, ox, oy, api) => {
  need('cinderback', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal, st = e.state;
  const cx = e.x + 24 + ox, cy = e.y + 18 + oy;
  api.shadow(cx, cy + 14, 50, 0.85);
  const glow = 0.15 + Math.sin(e.t * 0.12) * 0.05;
  if (st === 'flip' || st === 'right') {
    const k = st === 'right' ? 1 - e.timer / 24 : 0, wig = Math.sin(e.t * 0.5);
    for (const [x, y, s] of [[-17, -8, -1], [17, -8, 1], [-17, 8, -1], [17, 8, 1]]) part(nm('cb_leg', p), cx + x + s * 3, cy + y - 3, { sx: s, rot: s * (0.9 + wig * 0.4) });
    part(nm('cb_head', p), cx, cy + 15, { rot: Math.PI + wig * 0.2 });
    part(nm('cb_belly', p), cx, cy, { rot: k * 0.4 * Math.sin(e.t * 0.6) });
    return;
  }
  const tucked = st === 'shell' || st === 'roll' || st === 'stop';
  if (!tucked) {
    const step = st === 'walk' ? Math.sin(e.t * 0.2) * 2 : 0;
    for (const [x, y, s, k] of [[-16, -9, -1, 1], [16, -9, 1, -1], [-16, 9, -1, -1], [16, 9, 1, 1]]) part(nm('cb_leg', p), cx + x, cy + y + step * k, { sx: s });
    part(nm('cb_head', p), cx, cy + 15, {});
  }
  const wob = st === 'roll' ? Math.sin(e.t * 0.6) * 0.12 : 0, bob = st === 'walk' ? Math.abs(Math.sin(e.t * 0.2)) * 0.6 : 0;
  part(nm('cb_shell', p), cx, cy - bob, { rot: wob, sx: st === 'roll' ? 1 + Math.sin(e.t * 0.6) * 0.04 : 1 });
  if (!api.mode) D('glow', cx, cy, { add: 1, sx: 1.1, sy: 0.8, r: 1, g: 0.5, b: 0.15, a: st === 'roll' ? glow + 0.1 : glow });
};

// ---------- Dunecoil: a sand wyrm rearing out of its hole (76_dunecoil.js poses it) ----------
PAINT.dunecoil = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const ice = pal === 'frozen'; // frozen: iced over, pale blue
  const plate = ice ? mix(mn, [120, 175, 230], 0.6) : mix(mn, [120, 60, 40], 0.35), bone = ice ? mix(ac, [190, 225, 250], 0.4) : mix(ac, [214, 120, 40], 0.35), seam = dim(plate, 0.6); // bone: the amber horn of its horns, ridge, jaws and spines
  const eye = [196, 190, 182], rim = mix(dk, [70, 14, 28], 0.6);
  // the carapace: a broad blunt wedge, plated, with two swept-back horns and a bone ridge
  P.add(nm('dc_head', pal), 34, 26, 17, 12, (g) => {
    orb(g, 17, 11, 14, 9.5, css(plate), { hi: 0.3, lo: 0.6 });
    for (const s of [-1, 1]) { g.fillStyle = css(bone); g.beginPath(); g.moveTo(17 + s * 8, 5); g.quadraticCurveTo(17 + s * 12.5, 3.5, 17 + s * 13.5, 0.3); g.quadraticCurveTo(17 + s * 13.5, 5, 17 + s * 11.5, 8); g.closePath(); g.fill(); g.strokeStyle = css(dim(bone, 0.5)); g.lineWidth = 0.5; g.stroke(); }
    orb(g, 17, 17, 11, 6.5, css(dim(plate, 0.1)), { hi: 0.2, lo: 0.6 });
    g.strokeStyle = css(seam); g.lineWidth = 0.8;
    for (const [y0, k] of [[5, 3], [9, 4], [13, 3.5]]) { g.beginPath(); g.moveTo(6, y0 + 1.1 * k); g.quadraticCurveTo(17, y0 - 0.9 * k, 28, y0 + 1.1 * k); g.stroke(); }
    for (let y = 3; y <= 15; y += 2.4) orb(g, 17, y, 1.1, 0.9, css(bone), { hi: 0.5, lo: 0.4 });
    for (const [x, y] of [[11, 16], [23, 16], [13, 19], [21, 19]]) { ell(g, x, y, 1.3, 1, css(rim)); ell(g, x, y - 0.2, 0.8, 0.6, css(eye)); }
    ell(g, 12, 6, 7, 2, 'rgba(255,255,255,0.14)', -0.2);
  });
  // one jaw half (the right one; mirrored for the left), a scoop of plate with bone teeth
  P.add(nm('dc_jaw', pal), 12, 11, 2, 2, (g) => {
    orb(g, 6, 5, 5.4, 4.6, css(plate), { hi: 0.3, lo: 0.6 });
    g.fillStyle = css(bone); for (const x of [2, 5, 8]) { g.beginPath(); g.moveTo(x - 1, 8); g.lineTo(x + 1, 8); g.lineTo(x, 10.6); g.closePath(); g.fill(); }
  });
  P.add(nm('dc_maw', pal), 14, 10, 7, 5, (g) => { orb(g, 7, 5, 6.5, 4.6, '#3a0c14', { hi: 0, lo: 0.3 }); ell(g, 7, 6, 3.5, 2, 'rgba(160,40,30,0.6)'); });
  // a body ring: a band of plate, a bone spine on top and a spike at each side
  P.add(nm('dc_seg', pal), 26, 15, 13, 7.5, (g) => {
    for (const s of [-1, 1]) { g.fillStyle = css(bone); g.beginPath(); g.moveTo(13 + s * 9, 6); g.lineTo(13 + s * 12.8, 7.5); g.lineTo(13 + s * 9, 9.5); g.closePath(); g.fill(); }
    orb(g, 13, 7.5, 10.8, 6, css(plate), { hi: 0.3, lo: 0.6 });
    g.strokeStyle = css(seam); g.lineWidth = 0.7; g.beginPath(); g.moveTo(4, 7); g.quadraticCurveTo(13, 3, 22, 7); g.stroke();
    orb(g, 13, 3.2, 1.6, 1.2, css(bone), { hi: 0.5, lo: 0.4 });
  });
};
M.draw.dunecoil = (e, ox, oy, api) => {
  const st = e.state;
  if (st === 'under' || st === 'crack') return api.generic(e, ox, oy); // the ripple and the cracks are ground art
  const p = e.elSt && e.elSt.el === 'frost' ? 'frozen' : e.pal; // frozen: the model ices over, as the sprites do
  need('dunecoil', p, api);
  const { part, D } = kit(e, ox, oy, api), D76 = HH.dunecoil;
  const c = D76.chain(e), rise = e.rise || 0;
  // a long shadow cast from the hole toward the light
  if (!e.headOnly) api.shadow(e.hx + ox + (e.sway || 0) * 0.4, e.hy + oy + 2, 22 + rise * 14, 0.6);
  for (let i = 0; i < c.length - 1 && !e.headOnly; i++) {
    if (rise * D76.SEGS < i - 0.2) break;
    const nx = c[i + 1][0] - c[i][0];
    part(nm('dc_seg', p), c[i][0] + ox, c[i][1] + oy, { rot: nx * 0.03, sx: 1 - i * 0.04, sy: 1 - i * 0.04 });
  }
  if (rise <= 0.15) return;
  const h = c[c.length - 1], hx = h[0] + ox, hy = h[1] + oy, tilt = (e.sway || 0) * 0.012, gape = e.mouth ? 1 : 0;
  if (gape) part(nm('dc_maw', p), hx, hy + 4, {});
  for (const s of [-1, 1]) part(nm('dc_jaw', p), hx + s * (5 + gape * 3.5), hy + 4, { sx: -s, rot: s * (0.12 + gape * 0.35) + tilt });
  part(nm('dc_head', p), hx, hy - 6, { rot: tilt });
  if (!api.mode && st === 'rise') D('glow', e.hx + ox, e.hy + oy, { add: 1, sx: 1.2, sy: 0.4, r: 1, g: 0.85, b: 0.55, a: 0.18 });
};

})(globalThis.HH = globalThis.HH || {});

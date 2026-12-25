// Ultra renderer: hand-built models for the rest of the enemies and traps (original designs).
// Same scheme as 34_hd_models: parts painted per palette, posed every frame. Visual only.
(function (HH) {
'use strict';
const M = HH.hdmodels, X = M._;
const { PAINT, need, nm, palCols, kit, VIEW, STEP, rgbOf, TAU } = X;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SAND = [214, 186, 128];

// ---------- painters ----------
PAINT.lurk = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const shell = mix(mn, [170, 120, 70], 0.35);
  P.add(nm('lk_body', pal), 14, 11, 7, 10, (g) => {
    orb(g, 7, 5.6, 6.4, 5, css(shell), { hi: 0.35, lo: 0.55 });
    g.strokeStyle = css(dim(shell, 0.5)); g.lineWidth = 0.5;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(7, 2.4 + i * 2.6, 6 - Math.abs(i - 1) * 0.8, 1.6, 0, 0.15, Math.PI - 0.15); g.stroke(); }
    g.fillStyle = css(ac, 0.7); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(7, 3.4 + i * 2.6, 1.2, 0.5, 0, 0, TAU); g.fill(); }
    ell(g, 4.6, 2.6, 2, 0.9, 'rgba(255,255,255,0.4)', -0.3);
  });
  const head = (g, v) => {
    orb(g, 5, 4, 4.3, 3.6, css(dim(shell, 0.15)), { hi: 0.35, lo: 0.5 });
    if (v === 'b') { g.fillStyle = css(dim(shell, 0.45)); g.fillRect(4.6, 1, 0.8, 5); return; }
    const eyes = v === 's' ? [[7, 3.2]] : [[3.2, 3.4], [6.8, 3.4]];
    for (const [x, y] of eyes) { ell(g, x, y, 0.95, 0.8, '#140c0a'); ell(g, x - 0.3, y - 0.3, 0.35, 0.3, css(ac)); }
  };
  for (const v of ['f', 'b', 's']) P.add(nm('lk_head_' + v, pal), 10, 8, 5, 6.5, (g) => head(g, v));
  // a hooked mandible pointing up from its root
  P.add(nm('lk_mand', pal), 4, 7, 1, 6.5, (g) => {
    g.fillStyle = vgradOf(g, P, 0, 7, css(lit(IV(mn), 0.1)), css(dim(dk, 0.2)));
    g.beginPath(); g.moveTo(0.2, 6.8); g.quadraticCurveTo(0, 2, 2.4, 0.2); g.quadraticCurveTo(1.6, 3, 2, 6.8); g.closePath(); g.fill();
  });
  P.add(nm('lk_mound', pal), 18, 9, 9, 8, (g) => {
    orb(g, 9, 6, 8.4, 3.4, css(SAND), { hi: 0.3, lo: 0.4 });
    for (let i = 0; i < 7; i++) { const a = i * 0.9; ell(g, 9 + Math.cos(a) * 6, 6 + Math.sin(a) * 2.2, 1, 0.6, css(dim(SAND, 0.25), 0.7)); }
    ell(g, 9, 5.2, 2.6, 1.1, css(dim(SAND, 0.55)));
  });
};
const IV = (c) => c.map((v, i) => v * 0.5 + [243, 234, 210][i] * 0.5);
function vgradOf(g, P, y0, y1, c0, c1) { return P.h.vgrad(g, y0, y1, c0, c1); }

PAINT.sleep = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb, rrect, vgrad } = P.h;
  const st = mix([150, 146, 138], mn, 0.18);
  const stoneFill = (g, y0, y1) => vgrad(g, y0, y1, css(lit(st, 0.2)), css(dim(st, 0.4)));
  P.add(nm('ss_body', pal), 14, 12, 7, 11.5, (g) => {
    g.fillStyle = stoneFill(g, 0, 12); rrect(g, 1, 1, 12, 10.5, 2.2); g.fill();
    g.fillStyle = css(dim(st, 0.3)); rrect(g, 0, 0.5, 4, 4, 1.4); g.fill(); rrect(g, 10, 0.5, 4, 4, 1.4); g.fill();
    g.strokeStyle = css(dim(st, 0.55)); g.lineWidth = 0.4;
    g.beginPath(); g.moveTo(3, 8); g.lineTo(5, 6.5); g.lineTo(4.4, 4.5); g.moveTo(11, 3); g.lineTo(9.5, 5); g.stroke();
    g.strokeStyle = css(ac, 0.9); g.lineWidth = 0.6; g.beginPath(); g.moveTo(7, 3); g.lineTo(7, 8.6); g.moveTo(5, 5); g.lineTo(9, 5); g.moveTo(5.4, 7.6); g.lineTo(8.6, 7.6); g.stroke();
    ell(g, 3.4, 2.4, 2, 0.7, 'rgba(255,255,255,0.3)');
    for (const [x, y] of [[2.2, 9.6], [11.4, 7.2], [6, 10.4]]) ell(g, x, y, 0.9, 0.5, 'rgba(90,120,70,0.55)');
  });
  const head = (g, v) => {
    g.fillStyle = stoneFill(g, 0, 9); rrect(g, 1, 1, 8, 7.6, 2); g.fill();
    g.fillStyle = css(dim(st, 0.15)); g.fillRect(0.6, 3, 8.8, 1.3);
    if (v === 'b') { g.strokeStyle = css(dim(st, 0.5)); g.lineWidth = 0.4; g.beginPath(); g.moveTo(3, 5); g.lineTo(6, 7.5); g.stroke(); return; }
    const eyes = v === 's' ? [6.6] : [3.2, 6.8];
    for (const x of eyes) ell(g, x, 5, 1.1, 0.7, '#1a1512');
    g.fillStyle = css(dim(st, 0.4)); g.fillRect(v === 's' ? 7.6 : 3, 7, v === 's' ? 1.2 : 4, 0.6);
  };
  for (const v of ['f', 'b', 's']) P.add(nm('ss_head_' + v, pal), 10, 9, 5, 8.5, (g) => head(g, v));
  P.add(nm('ss_fist', pal), 5, 5, 2.5, 2.5, (g) => orb(g, 2.5, 2.5, 2.2, 2, css(st), { hi: 0.3, lo: 0.5 }));
  P.add(nm('ss_leg', pal), 5, 5, 2.5, 4.5, (g) => { g.fillStyle = stoneFill(g, 0, 5); rrect(g, 0.4, 0, 4.2, 4.6, 1); g.fill(); });
};

PAINT.peek = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  for (const open of [0, 1]) P.add(nm('pk_head' + open, pal), 16, 13, 8, 12.5, (g) => {
    // fin crest
    g.beginPath(); g.moveTo(3, 5); g.quadraticCurveTo(5, -0.5, 8, 1.4); g.quadraticCurveTo(11, -0.5, 13, 5); g.closePath();
    const fr = g.createLinearGradient(0, 0, 0, 5); fr.addColorStop(0, css(lit(ac, 0.2), 0.85)); fr.addColorStop(1, css(dim(mn, 0.2), 0.95)); g.fillStyle = fr; g.fill();
    g.strokeStyle = css(dim(mn, 0.4), 0.8); g.lineWidth = 0.3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(8, 5); g.lineTo(4 + i * 2, 1.4 + Math.abs(i - 2) * 0.7); g.stroke(); }
    orb(g, 8, 8.4, 6.6, 4.6, css(mn), { hi: 0.4, lo: 0.5 });
    ell(g, 8, 10.6, 5, 2, css(lit(mn, 0.35), 0.8));
    for (let i = 0; i < 6; i++) ell(g, 3.5 + i * 1.8, 6.2 + (i & 1) * 0.6, 0.5, 0.4, css(dim(mn, 0.35), 0.7));
    for (const s of [-1, 1]) { orb(g, 8 + s * 3.4, 5.6, 1.9, 1.9, '#f4f2e6', { hi: 0.1, lo: 0.3 }); ell(g, 8 + s * 3.2, 5.9, 0.75, 1.15, '#101820'); ell(g, 8 + s * 3.6, 5.1, 0.4, 0.4, '#ffffff'); }
    if (open) { ell(g, 8, 9.8, 3.2, 2.2, '#3a0e16'); ell(g, 8, 10.4, 1.8, 1, '#e05a3a'); }
    else { g.strokeStyle = css(dim(mn, 0.6)); g.lineWidth = 0.5; g.beginPath(); g.moveTo(4.2, 9.2); g.quadraticCurveTo(8, 10.8, 11.8, 9.2); g.stroke(); }
  });
  P.add(nm('pk_fin', pal), 6, 5, 0.5, 2.5, (g) => {
    g.beginPath(); g.moveTo(0.4, 2.5); g.quadraticCurveTo(3, -0.4, 5.8, 0.6); g.quadraticCurveTo(4.4, 2.5, 5.8, 4.4); g.quadraticCurveTo(3, 5.4, 0.4, 2.5);
    g.fillStyle = css(ac, 0.85); g.fill();
  });
};

PAINT.slider = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb, rrect, vgrad } = P.h;
  P.add(nm('sl_block', pal), 18, 18, 9, 9, (g) => {
    // spikes on every edge
    const ir = (x0, y0, x1, y1, tx, ty) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#f2f6fa'); gr.addColorStop(1, '#5d6676'); g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(tx, ty); g.lineTo(x1, y1); g.closePath(); g.fill(); };
    for (let i = 0; i < 3; i++) { const o = 4.5 + i * 4.5; ir(o - 1.6, 2.4, o + 1.6, 2.4, o, 0.1); ir(o - 1.6, 15.6, o + 1.6, 15.6, o, 17.9); ir(2.4, o - 1.6, 2.4, o + 1.6, 0.1, o); ir(15.6, o - 1.6, 15.6, o + 1.6, 17.9, o); }
    g.fillStyle = vgrad(g, 2, 16, css(lit(mn, 0.25)), css(dim(mn, 0.5))); rrect(g, 2, 2, 14, 14, 1.6); g.fill();
    g.fillStyle = vgrad(g, 4, 14, css(dim(mn, 0.35)), css(lit(mn, 0.05))); rrect(g, 4, 4, 10, 10, 1.2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(2.6, 15); g.lineTo(2.6, 2.6); g.lineTo(15, 2.6); g.stroke();
    for (const [x, y] of [[3.6, 3.6], [14.4, 3.6], [3.6, 14.4], [14.4, 14.4]]) orb(g, x, y, 0.8, 0.8, '#d8dde6', { hi: 0.5 });
    ell(g, 9, 9, 3, 1.4, '#120c10');
  });
};

PAINT.wailer = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell } = P.h;
  const body = lit(mn, 0.25);
  P.add(nm('wl_body', pal), 14, 17, 7, 8, (g) => {
    g.beginPath(); g.moveTo(1, 15.5); g.bezierCurveTo(0, 7, 1.6, 0.4, 7, 0.4); g.bezierCurveTo(12.4, 0.4, 14, 7, 13, 15.5);
    for (let i = 0; i < 5; i++) { const x = 13 - i * 3; g.quadraticCurveTo(x - 0.8, 13 + (i & 1) * 1.5, x - 1.5, 16.6 - (i & 1) * 2); g.quadraticCurveTo(x - 2.2, 14, x - 3, 15.5); }
    g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 17); gr.addColorStop(0, css(lit(body, 0.45), 0.95)); gr.addColorStop(0.55, css(body, 0.75)); gr.addColorStop(1, css(dim(body, 0.2), 0.15)); g.fillStyle = gr; g.fill();
    ell(g, 4.4, 4, 2, 1.4, 'rgba(255,255,255,0.45)', -0.4);
    for (const s of [-1, 1]) { ell(g, 7 + s * 2.4, 5.6, 1.3, 2.1, css(dim(dk, 0.6), 0.95), s * 0.15); ell(g, 7 + s * 2.4, 6.2, 0.45, 0.5, css(ac)); }
    ell(g, 7, 10, 1.7, 2.2, css(dim(dk, 0.6), 0.9));
  });
  P.add(nm('wl_arm', pal), 4, 9, 2, 0.5, (g) => {
    g.beginPath(); g.moveTo(0.6, 0.4); g.quadraticCurveTo(3.8, 3, 2.6, 8.6); g.quadraticCurveTo(1.6, 5, 0.6, 0.4);
    const gr = g.createLinearGradient(0, 0, 0, 9); gr.addColorStop(0, css(body, 0.8)); gr.addColorStop(1, css(body, 0)); g.fillStyle = gr; g.fill();
  });
};

PAINT.grasp = (P, pal, [dk, mn, ac]) => {
  const { css, mix, dim, ell, orb } = P.h;
  const sk = mix(mn, [176, 168, 196], 0.55);
  P.add(nm('gr_palm', pal), 10, 10, 5, 5, (g) => {
    orb(g, 5, 5, 4.2, 4, css(sk), { hi: 0.3, lo: 0.55 });
    g.strokeStyle = css(dim(sk, 0.45)); g.lineWidth = 0.35; g.beginPath(); g.moveTo(2.4, 6); g.quadraticCurveTo(5, 4, 7.8, 5.6); g.moveTo(3, 3.6); g.quadraticCurveTo(5.4, 5, 6.4, 7.8); g.stroke();
    ell(g, 5, 5, 1.2, 1, css(ac, 0.7));
  });
  P.add(nm('gr_nail', pal), 3, 3, 1.5, 1.5, (g) => orb(g, 1.5, 1.5, 1.2, 1.2, css(dim(sk, 0.5)), { hi: 0.6 }));
  P.add(nm('gr_hole', pal), 20, 10, 10, 5, (g) => {
    const gr = g.createRadialGradient(10, 5, 0.5, 10, 5, 9.5); gr.addColorStop(0, 'rgba(8,6,16,0.95)'); gr.addColorStop(0.6, css(dim(dk, 0.5), 0.7)); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, 0.5); g.fillStyle = gr; g.beginPath(); g.arc(10, 10, 9.6, 0, TAU); g.fill(); g.restore();
  });
};

// armoured walker parts, shared by the Bulwark and the Ashen Warden
function paintKnight(P, pal, [dk, mn, ac], pre, opts) {
  const { css, mix, lit, dim, ell, orb, rrect, vgrad } = P.h;
  const steel = mix(mn, [150, 156, 168], opts.steel), trim = opts.trim || ac;
  const K = opts.k || 1, add = (n, w, h, ax, ay, fn) => P.add(n, w * K, h * K, ax * K, ay * K, (g) => { g.scale(K, K); fn(g); });
  add(nm(pre + '_body', pal), 12, 10, 6, 9.5, (g) => {
    g.fillStyle = vgrad(g, 0, 10, css(lit(steel, 0.25)), css(dim(steel, 0.45))); rrect(g, 1.6, 1.4, 8.8, 8.2, 2.2); g.fill();
    for (const x of [0.2, 8.4]) { orb(g, x + 1.7, 2.6, 2, 1.8, css(steel), { hi: 0.45, lo: 0.5 }); }
    g.fillStyle = css(trim); g.fillRect(1.8, 6.2, 8.4, 1);
    g.strokeStyle = css(dim(steel, 0.5)); g.lineWidth = 0.35; g.beginPath(); g.moveTo(6, 1.6); g.lineTo(6, 6); g.stroke();
    ell(g, 4, 3, 1.6, 0.7, 'rgba(255,255,255,0.35)');
  });
  const head = (g, v) => {
    if (opts.horns) for (const s of [-1, 1]) { g.fillStyle = css(dim(IV(dk), 0.1)); g.beginPath(); g.moveTo(4.5 + s * 2.2, 3.4); g.quadraticCurveTo(4.5 + s * 4.6, 2.4, 4.5 + s * 4.3, 0); g.quadraticCurveTo(4.5 + s * 3.2, 2.6, 4.5 + s * 1.2, 2.8); g.fill(); }
    orb(g, 4.5, 4.8, 3.7, 3.7, css(steel), { hi: 0.45, lo: 0.5 });
    if (!opts.horns) { g.fillStyle = css(trim); g.beginPath(); g.ellipse(4.5, 1.6, 0.9, 1.8, 0, 0, TAU); g.fill(); }
    if (v === 'b') { g.fillStyle = css(dim(steel, 0.3)); g.fillRect(4.1, 2, 0.8, 5.6); return; }
    if (v === 'f') { g.fillStyle = '#0c0c12'; g.fillRect(1.8, 4.4, 5.4, 0.9); g.fillRect(4.1, 4.4, 0.8, 2.6); }
    else { g.fillStyle = '#0c0c12'; g.fillRect(5, 4.4, 3.4, 0.9); }
  };
  for (const v of ['f', 'b', 's']) add(nm(pre + '_head_' + v, pal), 9, 9, 4.5, 8.5, (g) => head(g, v));
  add(nm(pre + '_shield', pal), 12, 15, 6, 14, (g) => {
    g.beginPath(); g.moveTo(1, 1.2); g.quadraticCurveTo(6, -0.2, 11, 1.2); g.lineTo(11, 8); g.quadraticCurveTo(10.6, 12, 6, 14.6); g.quadraticCurveTo(1.4, 12, 1, 8); g.closePath();
    g.fillStyle = vgrad(g, 0, 15, css(lit(steel, 0.35)), css(dim(steel, 0.35))); g.fill();
    g.lineWidth = 0.9; g.strokeStyle = css(dim(trim, 0.15)); g.stroke();
    g.fillStyle = css(trim); g.beginPath(); g.moveTo(6, 3); g.lineTo(8.6, 6.4); g.lineTo(6, 10.6); g.lineTo(3.4, 6.4); g.closePath(); g.fill();
    orb(g, 6, 6.6, 1.2, 1.2, css(lit(trim, 0.3)), { hi: 0.6 });
    ell(g, 3.6, 3, 1.8, 0.8, 'rgba(255,255,255,0.4)', -0.2);
  });
  if (opts.cape) add(nm(pre + '_cape', pal), 12, 12, 6, 0.5, (g) => {
    g.beginPath(); g.moveTo(1.6, 0.4); g.lineTo(10.4, 0.4); g.lineTo(11.6, 11);
    for (let i = 0; i < 4; i++) g.lineTo(11.6 - (i + 0.5) * 2.9, 10 + (i & 1 ? 1.6 : 0));
    g.lineTo(0.4, 11); g.closePath();
    g.fillStyle = vgrad(g, 0, 12, css(dim(opts.cape, 0.1)), css(dim(opts.cape, 0.5))); g.fill();
  });
}
PAINT.bulwark = (P, pal, cols) => paintKnight(P, pal, cols, 'bw', { steel: 0.55 });

PAINT.gulper = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('gp_body', pal), 18, 15, 9, 14.5, (g) => {
    g.beginPath(); g.moveTo(0.6, 14.4); g.bezierCurveTo(0, 5, 4, 0.6, 9, 0.6); g.bezierCurveTo(14, 0.6, 18, 5, 17.4, 14.4); g.closePath();
    const gr = g.createRadialGradient(6, 4.5, 0.5, 9, 8, 10.5); gr.addColorStop(0, css(lit(mn, 0.45))); gr.addColorStop(0.5, css(mn)); gr.addColorStop(1, css(dim(mn, 0.5))); g.fillStyle = gr; g.fill();
    ell(g, 9, 12.4, 6.4, 2.4, css(lit(ac, 0.2), 0.55));
    for (const [x, y, r] of [[3.6, 7, 1], [14.4, 6, 0.9], [11.6, 3.6, 0.7], [5.8, 3.4, 0.6], [15.4, 10.4, 0.8], [2.6, 11, 0.7]]) orb(g, x, y, r, r * 0.85, css(dim(ac, 0.15)), { hi: 0.5 });
    ell(g, 5.6, 3.2, 2.4, 1, 'rgba(255,255,255,0.55)', -0.4);
  });
  P.add(nm('gp_maw', pal), 11, 7, 5.5, 3.5, (g) => {
    ell(g, 5.5, 3.5, 5, 3, '#2a0a14'); ell(g, 5.5, 4.6, 3, 1.4, '#c2405a');
    g.fillStyle = '#f4eedc'; for (let i = 0; i < 5; i++) { const x = 1.8 + i * 1.85; g.beginPath(); g.moveTo(x - 0.6, 0.9 + Math.abs(i - 2) * 0.3); g.lineTo(x, 2.2); g.lineTo(x + 0.6, 0.9 + Math.abs(i - 2) * 0.3); g.fill(); }
  });
};

PAINT.wrap = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb, rrect } = P.h;
  const B = mix(mn, [232, 222, 192], 0.5);
  const wraps = (g, x0, y0, w, h, n) => { g.strokeStyle = css(dim(B, 0.35)); g.lineWidth = 0.45; for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * h / n; g.beginPath(); g.moveTo(x0, y + 0.5); g.lineTo(x0 + w, y - 0.6 + (i & 1) * 0.6); g.stroke(); } };
  P.add(nm('wr_body', pal), 10, 10, 5, 9.5, (g) => {
    g.fillStyle = P.h.vgrad(g, 0, 10, css(lit(B, 0.15)), css(dim(B, 0.35))); rrect(g, 1, 0.6, 8, 9, 2.4); g.fill();
    wraps(g, 1, 0.6, 8, 9, 6);
    ell(g, 3.2, 2.4, 1.5, 0.6, 'rgba(255,255,255,0.35)');
  });
  const head = (g, v) => {
    orb(g, 4.5, 4.6, 3.8, 3.9, css(B), { hi: 0.3, lo: 0.45 });
    g.save(); g.beginPath(); g.ellipse(4.5, 4.6, 3.8, 3.9, 0, 0, TAU); g.clip(); wraps(g, 0, 0.6, 9, 8, 5); g.restore();
    if (v === 'b') return;
    const ex = v === 's' ? 6.6 : 5.6;
    g.fillStyle = '#120c08'; g.fillRect(ex - 1.6, 4, 2.6, 1);
    ell(g, v === 's' ? 7 : 3.2, 6.4, 0.7, 0.4, css(dim(B, 0.5)));
  };
  for (const v of ['f', 'b', 's']) P.add(nm('wr_head_' + v, pal), 9, 9, 4.5, 8.5, (g) => head(g, v));
};

PAINT.boing = (P, pal, [dk, mn, ac]) => {
  const { css, lit, ell } = P.h;
  P.add(nm('bo_core', pal), 12, 12, 6, 6, (g) => {
    const gr = g.createRadialGradient(4.6, 4.4, 0.3, 6, 6, 5.6); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, css(lit(ac, 0.3))); gr.addColorStop(0.75, css(mn)); gr.addColorStop(1, css(dk, 0.9));
    ell(g, 6, 6, 5.4, 5.4, gr);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.5; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(6, 6, 2.2 + i * 1.1, i * 2.1, i * 2.1 + 1.6); g.stroke(); }
  });
};

PAINT.rockfall = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell } = P.h;
  P.add(nm('rf_rock', pal), 15, 14, 7.5, 7, (g) => {
    const pts = [[7.5, 0.5], [11.6, 1.6], [14.4, 5.4], [13.8, 10], [10.4, 13.4], [5, 13.4], [1, 10.4], [0.6, 5], [3.4, 1.4]];
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    const gr = g.createRadialGradient(5, 4, 0.5, 7.5, 7, 9); gr.addColorStop(0, css(lit(mn, 0.4))); gr.addColorStop(0.5, css(mn)); gr.addColorStop(1, css(dim(mn, 0.55))); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(mn, 0.55)); g.lineWidth = 0.45; g.beginPath(); g.moveTo(4, 3); g.lineTo(7, 7); g.lineTo(6, 11); g.moveTo(7, 7); g.lineTo(12, 8); g.stroke();
    g.fillStyle = css(lit(mn, 0.5), 0.7); g.beginPath(); g.moveTo(3.4, 1.8); g.lineTo(7.4, 1); g.lineTo(5.6, 4.2); g.closePath(); g.fill();
    ell(g, 10.8, 10.6, 1.4, 0.8, 'rgba(80,110,60,0.5)');
  });
};

PAINT.hexmage = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb, vgrad } = P.h;
  P.add(nm('hx_robe', pal), 13, 12, 6.5, 11.5, (g) => {
    g.beginPath(); g.moveTo(4.4, 0.4); g.lineTo(8.6, 0.4); g.quadraticCurveTo(12, 6, 12.6, 11.2); g.quadraticCurveTo(6.5, 12.4, 0.4, 11.2); g.quadraticCurveTo(1, 6, 4.4, 0.4); g.closePath();
    g.fillStyle = vgrad(g, 0, 12, css(lit(mn, 0.15)), css(dim(mn, 0.45))); g.fill();
    g.strokeStyle = css(ac); g.lineWidth = 0.6; g.beginPath(); g.moveTo(0.9, 10.6); g.quadraticCurveTo(6.5, 11.8, 12.1, 10.6); g.stroke();
    g.beginPath(); g.moveTo(6.5, 1); g.lineTo(6.5, 11.4); g.lineWidth = 0.45; g.stroke();
    for (let i = 0; i < 3; i++) ell(g, 6.5, 4 + i * 2.4, 0.5, 0.5, css(lit(ac, 0.3)));
  });
  const head = (g, v) => {
    g.fillStyle = vgrad(g, 0, 9, css(lit(mn, 0.2)), css(dim(mn, 0.4)));
    g.beginPath(); g.moveTo(v === 's' ? 2.6 : 4.5, 0); g.quadraticCurveTo(8.4, 3, 8.4, 6.6); g.quadraticCurveTo(4.5, 9.4, 0.6, 6.6); g.quadraticCurveTo(0.6, 3, v === 's' ? 2.6 : 4.5, 0); g.fill();
    if (v === 'b') return;
    ell(g, v === 's' ? 6 : 4.5, 6, v === 's' ? 2 : 2.8, 2.2, '#0a0610');
  };
  for (const v of ['f', 'b', 's']) P.add(nm('hx_head_' + v, pal), 9, 9, 4.5, 8.5, (g) => head(g, v));
  P.add(nm('hx_staff', pal), 5, 20, 2.5, 17, (g) => {
    g.fillStyle = vgrad(g, 0, 20, '#6b4a2e', '#3a2618'); g.fillRect(2, 3.6, 1, 16.2);
    g.strokeStyle = '#8a6a40'; g.lineWidth = 0.5; g.beginPath(); g.arc(2.5, 3.4, 1.8, Math.PI * 0.1, Math.PI * 0.9, true); g.stroke();
    const gr = g.createLinearGradient(1.4, 0, 3.6, 3); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, css(lit(ac, 0.3))); gr.addColorStop(1, css(dim(ac, 0.3)));
    g.fillStyle = gr; g.beginPath(); g.moveTo(2.5, 0); g.lineTo(3.6, 1.8); g.lineTo(2.5, 3.6); g.lineTo(1.4, 1.8); g.closePath(); g.fill();
  });
  P.add(nm('hx_sigil', pal), 24, 12, 12, 6, (g) => {
    g.save(); g.scale(1, 0.5); g.strokeStyle = css(lit(ac, 0.4)); g.lineWidth = 0.7;
    g.beginPath(); g.arc(12, 12, 10.6, 0, TAU); g.stroke(); g.lineWidth = 0.4; g.beginPath(); g.arc(12, 12, 8.2, 0, TAU); g.stroke();
    g.beginPath(); for (let i = 0; i <= 5; i++) { const a = i * TAU * 2 / 5 - Math.PI / 2; g.lineTo(12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8); } g.stroke();
    g.fillStyle = css(lit(ac, 0.4)); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.fillRect(12 + Math.cos(a) * 9.4 - 0.4, 12 + Math.sin(a) * 9.4 - 0.4, 0.8, 0.8); }
    g.restore();
  });
};

PAINT.gazer = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb, rrect, vgrad } = P.h;
  P.add(nm('gz_plate', pal), 16, 16, 8, 8, (g) => {
    g.fillStyle = vgrad(g, 0, 16, css(lit(mn, 0.2)), css(dim(mn, 0.4))); rrect(g, 0.4, 0.4, 15.2, 15.2, 1.4); g.fill();
    g.fillStyle = css(dim(mn, 0.55)); rrect(g, 2, 2, 12, 12, 1.6); g.fill();
    g.strokeStyle = css(lit(mn, 0.35), 0.8); g.lineWidth = 0.4; g.beginPath(); g.moveTo(1, 15); g.lineTo(1, 1); g.lineTo(15, 1); g.stroke();
    g.strokeStyle = css(dim(mn, 0.3)); g.lineWidth = 0.5;
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(8 + Math.cos(a) * 5.2, 8 + Math.sin(a) * 5.2); g.lineTo(8 + Math.cos(a) * 6.4, 8 + Math.sin(a) * 6.4); g.stroke(); }
    ell(g, 8, 8, 5, 3.8, '#14101a');
  });
  P.add(nm('gz_eye', pal), 10, 7, 5, 3.5, (g) => {
    g.save(); g.beginPath(); g.ellipse(5, 3.5, 4.4, 3, 0, 0, TAU); g.clip();
    const gr = g.createRadialGradient(4, 2.6, 0.3, 5, 3.5, 5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#e8dcd0'); gr.addColorStop(1, '#a07870'); g.fillStyle = gr; g.fillRect(0, 0, 10, 7);
    g.strokeStyle = 'rgba(190,40,40,0.5)'; g.lineWidth = 0.25; for (const [x, y] of [[0.8, 2], [1, 5], [9.2, 2.6], [8.8, 5]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(2.6, 3.4, 3, 3.5); g.stroke(); }
    g.restore();
  });
  P.add(nm('gz_pupil', pal), 5, 5, 2.5, 2.5, (g) => { ell(g, 2.5, 2.5, 2.1, 2.1, '#b02a2a'); ell(g, 2.5, 2.5, 1, 1.2, '#0a0608'); ell(g, 1.8, 1.7, 0.45, 0.45, '#ffffff'); });
  P.add(nm('gz_lid', pal), 10, 4, 5, 0, (g) => { g.fillStyle = vgrad(g, 0, 4, css(lit(mn, 0.1)), css(dim(mn, 0.3))); g.beginPath(); g.moveTo(0.4, 0); g.lineTo(9.6, 0); g.quadraticCurveTo(5, 6, 0.4, 0); g.fill(); });
};

PAINT.cinder = (P, pal, [dk, mn, ac]) => {
  const { css, ell, orb } = P.h;
  P.add(nm('cn_body', pal), 11, 10, 5.5, 9.5, (g) => {
    orb(g, 5.5, 5.4, 5, 4.4, '#3a2a28', { hi: 0.25, lo: 0.6 });
    g.strokeStyle = css(ac); g.lineWidth = 0.55; g.lineCap = 'round';
    g.beginPath(); g.moveTo(1.6, 6); g.lineTo(3.4, 7.2); g.lineTo(4.4, 9); g.moveTo(9.4, 4.6); g.lineTo(7.8, 6.6); g.lineTo(8.6, 8.6); g.moveTo(4.6, 2); g.lineTo(5.6, 3.6); g.stroke();
    for (const s of [-1, 1]) { ell(g, 5.5 + s * 1.8, 4.8, 1.1, 0.9, css(mn)); ell(g, 5.5 + s * 1.8, 4.9, 0.55, 0.5, '#fff6c0'); }
    ell(g, 5.5, 7, 1.4, 0.6, css(mn));
  });
};

// ---------- posing ----------
// Sandlurker: a burrowing beetle; a sand mound grows before it bursts out and sinks again
M.draw.lurk = (e, ox, oy, api) => {
  need('lurk', e.pal, api);
  const { part, rod, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 14 + oy;
  const ac = rgbOf(palCols(p)[0], 1.1);
  if (e.phase === 'mound' || e.phase === 'sink') {
    const k = e.phase === 'mound' ? 1 - clamp(e.timer / 24, 0, 1) : clamp(e.timer / 20, 0, 1);
    const sh = Math.sin(e.t * 1.3) * 0.5 * k;
    part(nm('lk_mound', p), bx + sh, by, { sx: 0.4 + k * 0.6, sy: 0.3 + k * 0.7 });
    if (k > 0.55) for (const s of [-1, 1]) part(nm('lk_mand', p), bx + s * 2, by - 2 - (k - 0.55) * 6, { sx: -s, rot: s * (0.3 + Math.sin(e.t * 0.6) * 0.2) });
    if (!api.mode) for (let i = 0; i < 3; i++) { const a = e.t * 0.25 + i * 2.1; D('dust', bx + Math.cos(a) * 7 * k, by - 2 - Math.abs(Math.sin(a * 1.7)) * 4 * k, { a: 0.5 * k, sx: 0.5, sy: 0.5 }); }
    return;
  }
  const v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1, ph = STEP(e) * 1.6;
  api.shadow(bx, by, 15, 0.8);
  const cy = by - 4.5;
  const [fx, fy] = HH.DIRS[e.dir] || [0, 1];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const sw = Math.sin(ph + i * 2.1 + (s > 0 ? Math.PI : 0)) * 1.3;
    const hx = bx + s * 3, hy = cy + (i - 1) * 2.2;
    const tx = bx + s * 7.5 + (v === 's' ? sw * m : 0), ty = hy + 3 + (v !== 's' ? sw : 0);
    rod(hx, hy, (hx + tx) / 2 + s, hy - 1.5, 1.2, ac); rod((hx + tx) / 2 + s, hy - 1.5, tx, ty, 1, ac);
  }
  const head = () => {
    const hx = bx + fx * 5, hy = cy + fy * 4 - 1;
    const snap = Math.sin(e.t * 0.5) * 0.25;
    if (v !== 'b') for (const s of (v === 's' ? [1] : [-1, 1])) {
      if (v === 's') part(nm('lk_mand', p), hx + 3 * m, hy - 1, { sx: m, rot: m * (1.4 + snap) });
      else part(nm('lk_mand', p), hx + s * 1.6, hy + 2.2, { sx: -s * 0.7, sy: 0.7, rot: Math.PI + s * (0.5 + snap) });
    }
    part(nm('lk_head_' + v, p), hx, hy, { sx: v === 's' ? m : 1 });
  };
  if (v === 'b') head();
  part(nm('lk_body', p), bx, by - 1.5 - Math.abs(Math.sin(ph)) * 0.4, { sx: v === 's' ? m : 1 });
  if (v !== 'b') head();
};

// Stonesleeper: a carved guardian; it shudders awake, eyes kindling, then stomps after the hero
M.draw.sleep = (e, ox, oy, api) => {
  need('sleep', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const waking = e.wake > 0, k = waking ? 1 - e.wake / 30 : 1;
  const shake = waking ? Math.sin(e.t * 2.1) * 0.8 * k : 0;
  const v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1, ph = waking ? 0 : STEP(e) * 0.8;
  const bx = e.x + 8 + ox + shake, by = e.y + 15.5 + oy;
  const stomp = -Math.max(0, Math.sin(ph * 2)) * 1.1;
  api.shadow(bx, by - 0.5, 16, 0.9);
  for (const s of [-1, 1]) part(nm('ss_leg', p), bx + s * 3, by - Math.max(0, Math.sin(ph) * s) * 1.4, {});
  const fist = (s) => part(nm('ss_fist', p), bx + s * 6.6, by - 6 + stomp + Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.8, {});
  if (v === 's') fist(-m);
  part(nm('ss_body', p), bx, by - 3.6 + stomp, { sx: v === 's' ? 0.8 * m : 1 });
  part(nm('ss_head_' + v, p), bx + (v === 's' ? m : 0), by - 13.4 + stomp, { sx: v === 's' ? m : 1 });
  if (v !== 's') { fist(-1); fist(1); } else fist(m);
  const [, , acc] = palCols(p);
  const ec = rgbOf(acc, 1);
  if (v !== 'b') {
    const ey = by - 17.9 + stomp, xs = v === 's' ? [bx + 2.6 * m] : [bx - 1.8, bx + 1.8];
    for (const x of xs) D('glow', x, ey, { add: 1, sx: 0.14 + 0.06 * k, sy: 0.1, r: ec.r, g: ec.g, b: ec.b, a: 0.3 + 0.7 * k });
    if (!api.mode && k > 0.2) api.light(bx, ey, 26, [ec.r, ec.g, ec.b], 0.5 * k);
  }
  if (waking && !api.mode && (e.t & 3) === 0) D('dust', bx + Math.sin(e.t) * 6, by - 4 - (e.t & 7), { a: 0.6, sx: 0.6, sy: 0.6 });
};

// Tidepeeker: rings spread on the water, then a finned head rises, puffs and spits
M.draw.peek = (e, ox, oy, api) => {
  need('peek', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, wy = e.y + 12 + oy;
  const ring = (r, a) => D('m_ripple', bx, wy, { sx: r, sy: r, a });
  if (e.phase === 'ripple') {
    const k = 1 - e.timer / 30;
    for (let i = 0; i < 3; i++) { const q = (k * 1.6 + i / 3) % 1; ring(0.3 + q * 0.9, (1 - q) * 0.8); }
    if (!api.mode) for (let i = 0; i < 3; i++) D('glow', bx + Math.sin(e.t * 0.7 + i * 2) * 4, wy - 1 + Math.cos(e.t * 0.5 + i) * 2, { add: 1, sx: 0.08, sy: 0.08, a: 0.6 });
    return;
  }
  const rise = Math.min(1, (70 - e.timer) / 8, e.timer / 8);
  const puff = e.timer > 40 && e.timer < 52 ? (52 - e.timer) / 12 : 0;
  const open = e.timer <= 40 && e.timer > 30 ? 1 : 0;
  const bob = Math.sin(e.t * 0.15) * 0.6;
  const s = 1 + puff * 0.12;
  for (const sd of [-1, 1]) part(nm('pk_fin', p), bx + sd * 6.2 * s, wy - 4 * rise + bob, { sx: sd, rot: sd * Math.sin(e.t * 0.3) * 0.4, sy: rise });
  part(nm('pk_head' + open, p), bx, wy + 1 + bob * rise, { sx: s, sy: s * rise });
  ring(1 + Math.sin(e.t * 0.2) * 0.05, 0.75);
  if (!api.mode && open) { D('glow', bx, wy - 3, { add: 1, sx: 0.5, sy: 0.5, r: 1, g: 0.6, b: 0.3, a: 0.6 }); api.light(bx, wy - 3, 30, [1, 0.6, 0.3], 0.7); }
};

// Slider Trap: a spiked iron block; its slot glows and it streaks when it charges
M.draw.slider = (e, ox, oy, api) => {
  need('slider', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 8 + oy, go = e.phase === 'go';
  api.shadow(bx, by + 6, 18, 0.9);
  const [dx, dy] = HH.DIRS[e.dir] || [0, 0];
  if (go && !api.mode) for (let i = 1; i < 4; i++) D('streak', bx - dx * i * 5, by - dy * i * 5, { rot: Math.atan2(dy, dx), sx: 1.1, sy: 3, add: 1, a: 0.12 * (4 - i), r: 0.8, g: 0.85, b: 1 });
  part(nm('sl_block', p), bx, by - 1, { rot: go ? Math.sin(e.t * 1.7) * 0.03 : 0 });
  const hot = go ? 1 : e.phase === 'back' ? 0.35 : 0.15 + 0.1 * Math.sin(e.t * 0.1);
  if (!api.mode) { D('glow', bx, by - 1, { add: 1, sx: 0.22, sy: 0.1, r: 1, g: 0.25, b: 0.2, a: hot }); if (go) api.light(bx, by, 30, [1, 0.3, 0.2], 0.6); }
};

// Wailer: a tattered, drifting shroud with a hollow wail
M.draw.wailer = (e, ox, oy, api) => {
  need('wailer', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const lift = 7 + Math.sin(e.t * 0.08) * 1.8;
  const bx = e.x + 8 + ox, gy = e.y + 14 + oy, cy = gy - 5 - lift;
  const sway = Math.sin(e.t * 0.06) * 0.12;
  api.shadow(bx, gy, 11, 0.35);
  for (const s of [-1, 1]) part(nm('wl_arm', p), bx + s * 5, cy - 1, { rot: s * (0.5 + Math.sin(e.t * 0.1 + s) * 0.25), sx: s, a: 0.85 });
  part(nm('wl_body', p), bx, cy, { rot: sway, sx: 1 + Math.sin(e.t * 0.12) * 0.05, sy: 1 - Math.sin(e.t * 0.12) * 0.04, a: 0.88 });
  if (!api.mode) { const c = rgbOf(palCols(p)[2], 1); D('glow', bx, cy, { add: 1, sx: 0.7, sy: 0.7, r: c.r, g: c.g, b: c.b, a: 0.18 }); api.light(bx, cy, 32, [c.r * 0.7 + 0.3, c.g * 0.7 + 0.3, c.b * 0.7 + 0.3], 0.45); }
};

// Graspwall: an arm reaches out of a dark hole in the wall, its fingers clutching
M.draw.grasp = (e, ox, oy, api) => {
  need('grasp', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const key = e.t + e.timer;
  if (e._hdK !== key) {
    e._hdK = key;
    const cx = e.x + 8, cy = e.y + 8, d = [cx, 240 - cx, cy, 160 - cy], i = d.indexOf(Math.min(...d));
    e._hdW = [[10, cy], [246, cy], [cx, 10], [cx, 166]][i];
  }
  const [wx, wy] = e._hdW;
  const hx = e.x + 8 + ox, hy = e.y + 8 + oy, ax = wx + ox, ay = wy + oy;
  const a = Math.atan2(hy - ay, hx - ax), fx = Math.cos(a), fy = Math.sin(a), lx = -fy, ly = fx;
  const sk = rgbOf(palCols(p)[1].map((c, i) => c * 0.45 + [176, 168, 196][i] * 0.55), 0.95);
  part(nm('gr_hole', p), ax, ay, { rot: Math.abs(fx) > Math.abs(fy) ? Math.PI / 2 : 0, sx: 0.8, sy: 1 });
  api.shadow(hx, hy + 6, 12, 0.5);
  const wr = { x: hx - fx * 3, y: hy - fy * 3 };
  const len = Math.hypot(wr.x - ax, wr.y - ay), n = Math.max(1, Math.ceil(len / 10));
  for (let i = 0; i < n; i++) {
    const k0 = i / n, k1 = (i + 1) / n, w0 = Math.sin(e.t * 0.12 + i) * 1.2;
    rod(ax + (wr.x - ax) * k0 + lx * w0 * k0, ay + (wr.y - ay) * k0 + ly * w0 * k0, ax + (wr.x - ax) * k1, ay + (wr.y - ay) * k1, 3.6 - k0 * 0.8, sk);
  }
  const curl = 0.5 + 0.5 * Math.sin(e.t * 0.2);
  part(nm('gr_palm', p), hx, hy, { rot: a });
  for (let i = 0; i < 4; i++) {
    const o = (i - 1.5) * 1.8, bxx = hx + fx * 3 + lx * o, byy = hy + fy * 3 + ly * o;
    const sp = (i - 1.5) * 0.18 * (1 - curl), l1 = 3.2 - curl * 0.8, a1 = a + sp;
    const kx = bxx + Math.cos(a1) * l1, ky = byy + Math.sin(a1) * l1;
    const a2 = a1 + (i < 2 ? 1 : -1) * curl * 0.3, l2 = 2.6 - curl * 1.4;
    const tx = kx + Math.cos(a2) * l2, ty = ky + Math.sin(a2) * l2;
    rod(bxx, byy, kx, ky, 1.4, sk); rod(kx, ky, tx, ty, 1.2, sk);
    part(nm('gr_nail', p), tx, ty, { sx: 0.6, sy: 0.6 });
  }
  const th = a + 1.2 - curl * 0.6;
  rod(hx + lx * 3, hy + ly * 3, hx + lx * 3 + Math.cos(th) * 3, hy + ly * 3 + Math.sin(th) * 3, 1.5, sk);
};

// armoured walker: legs, body, helm, a tower shield carried on the facing side
function drawKnight(e, ox, oy, api, pre, k, extra) {
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 * k + ox, by = e.y + 15.5 * k + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const ph = STEP(e) * (k > 1 ? 0.6 : 1), bob = -Math.abs(Math.sin(ph)) * 0.6 * k;
  const kp = extra && extra.big ? 1 : k;
  const S = (o) => Object.assign(o, { sx: (o.sx || 1) * kp, sy: (o.sy || 1) * kp });
  const lc = rgbOf(palCols(p)[0], 1.3);
  api.shadow(bx, by - 0.5, 15 * k, 0.9);
  if (extra && extra.cape && v !== 'f') part(nm(pre + '_cape', p), bx - (v === 's' ? 2 * m * k : 0), by - 11 * k + bob, S({ sx: v === 's' ? 0.6 * m : 1, rot: Math.sin(e.t * 0.08) * 0.05 }));
  for (const s of [-1, 1]) {
    const sw = Math.sin(ph) * s, hx = bx + (v === 's' ? s * 0.5 : s * 2.2) * k;
    rod(hx, by - 6 * k + bob, hx + (v === 's' ? sw * 2 * m * k : 0), by - 0.5 * k - (v === 's' ? 0 : Math.max(0, sw) * 1.2 * k), 2.2 * k, lc);
  }
  const shield = () => {
    if (v === 'f') part(nm(pre + '_shield', p), bx, by - 1 * k + bob, S({}));
    else if (v === 's') part(nm(pre + '_shield', p), bx + 4.5 * m * k, by - 1.5 * k + bob, S({ sx: 0.42 * m }));
    else part(nm(pre + '_shield', p), bx - 5 * k, by - 2 * k + bob, S({ sx: 0.35, a: 0.95 }));
  };
  if (v === 'b') shield();
  part(nm(pre + '_body', p), bx, by - 5 * k + bob, S({ sx: v === 's' ? 0.8 * m : 1 }));
  part(nm(pre + '_head_' + v, p), bx + (v === 's' ? 0.6 * m * k : 0), by - 12.5 * k + bob, S({ sx: v === 's' ? m : 1 }));
  if (v !== 'b') shield();
  return { bx, by, v, m, bob };
}
M.draw.bulwark = (e, ox, oy, api) => { need('bulwark', e.pal, api); drawKnight(e, ox, oy, api, 'bw', 1); };

// Gulper: a lumbering, warty maw; swollen and squirming while it holds the hero
M.draw.gulper = (e, ox, oy, api) => {
  need('gulper', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const full = e.full > 0, bx = e.x + 8 + ox, by = e.y + 15 + oy;
  const ph = full ? 0 : STEP(e) * 0.7, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const sq = full ? Math.sin(e.t * 0.9) * 0.06 : Math.sin(ph * 2) * 0.05;
  const big = full ? 1.18 : 1;
  api.shadow(bx, by - 0.5, 18 * big, 0.85);
  const sx = big * (1 + sq), sy = big * (1 - sq);
  const stalk = rgbOf(palCols(p)[1], 0.9);
  const eyes = (front) => { for (const s of [-1, 1]) { const ex = bx + s * 3.8 + (v === 's' ? 2 * m : 0), ey = by - 15 * sy + Math.sin(e.t * 0.1 + s) * 0.6; if ((v === 'b') === front) continue; rod(bx + s * 2.6 + (v === 's' ? m : 0), by - 11 * sy, ex, ey, 1.2, stalk); part('m_eye', ex, ey, { sx: 0.9, sy: 0.9 }); } };
  eyes(false);
  part(nm('gp_body', p), bx, by, { sx, sy });
  if (!full && v !== 'b') { const open = 0.35 + 0.45 * Math.abs(Math.sin(e.t * 0.06)); part(nm('gp_maw', p), bx + (v === 's' ? 4.5 * m : 0), by - 5.5, { sx: v === 's' ? 0.6 * m : 1, sy: open }); }
  eyes(true);
};

// Wrapling: a shambling bandaged walker with a trailing loose wrap
M.draw.wrap = (e, ox, oy, api) => {
  need('wrap', e.pal, api);
  const { part, rod, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 15.5 + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const ph = STEP(e) * 0.8, lurch = Math.sin(ph) * 0.12, bob = -Math.abs(Math.sin(ph)) * 0.6;
  const bc = rgbOf(palCols(p)[1].map((c, i) => c * 0.5 + [232, 222, 192][i] * 0.5), 0.95);
  const [fx, fy] = HH.DIRS[e.dir] || [0, 1];
  api.shadow(bx, by - 0.5, 14, 0.85);
  for (const s of [-1, 1]) { const sw = Math.sin(ph) * s; const hx = bx + (v === 's' ? s * 0.5 : s * 2); rod(hx, by - 5.5 + bob, hx + (v === 's' ? sw * 1.6 * m : 0), by - 0.5 - (v === 's' ? 0 : Math.max(0, sw)), 2, bc); }
  // loose wrap trailing behind
  let px = bx - fx * 2, py = by - 9 + bob;
  for (let i = 0; i < 4; i++) { const nx = px - fx * 2.4 + Math.sin(e.t * 0.15 + i) * 1.2 * (fy ? 1 : 0), ny = py - fy * 1.6 + 1.2 + Math.sin(e.t * 0.15 + i) * 0.8 * (fx ? 1 : 0); rod(px, py, nx, ny, 1.2 - i * 0.15, bc, { a: 0.95 }); px = nx; py = ny; }
  const arms = () => { for (const s of (v === 's' ? [m] : [-1, 1])) { const sx = bx + (v === 's' ? 0.5 * m : s * 3.4), sy = by - 10 + bob; rod(sx, sy, sx + fx * 5 + (v === 's' ? 0 : s * 0.4), sy + fy * 3 + (fy ? 0 : 1) + Math.sin(ph + s) * 0.6, 1.7, bc); } };
  if (v === 'b') arms();
  part(nm('wr_body', p), bx, by - 4.6 + bob, { sx: v === 's' ? 0.8 * m : 1, rot: lurch * 0.4 });
  part(nm('wr_head_' + v, p), bx + (v === 's' ? m : 0) + lurch * 4, by - 12.6 + bob, { sx: v === 's' ? m : 1, rot: lurch });
  if (v !== 'b') {
    arms();
    if (!api.mode) { const ex = bx + (v === 's' ? 2.1 * m : 0.6) + lurch * 4, ey = by - 16.6 + bob; D('glow', ex, ey, { add: 1, sx: 0.12, sy: 0.09, r: 1, g: 0.75, b: 0.3, a: 0.9 }); api.light(ex, ey, 18, [1, 0.75, 0.3], 0.3); }
  }
};

// Boing: a crackling spark ball that squashes when it bounces
M.draw.boing = (e, ox, oy, api) => {
  need('boing', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  if (!api.mode) {
    if (e._hdVx !== undefined && Math.sign(e._hdVx) !== Math.sign(e.vx)) e._hdSq = [1, 0];
    if (e._hdVy !== undefined && Math.sign(e._hdVy) !== Math.sign(e.vy)) e._hdSq = [0, 1];
    e._hdVx = e.vx; e._hdVy = e.vy;
    if (e._hdSq) { e._hdSq = e._hdSq.map(v => v * 0.8); if (e._hdSq[0] + e._hdSq[1] < 0.05) e._hdSq = null; }
  }
  const q = e._hdSq || [0, 0];
  const bx = e.x + 8 + ox, gy = e.y + 14 + oy, cy = gy - 6 - Math.abs(Math.sin(e.t * 0.15)) * 2;
  const c = rgbOf(palCols(p)[2], 1);
  api.shadow(bx, gy, 10, 0.55);
  if (!api.mode) D('glow', bx, cy, { add: 1, sx: 0.6, sy: 0.6, r: c.r, g: c.g, b: c.b, a: 0.45 + 0.15 * Math.sin(e.t * 0.7) });
  part(nm('bo_core', p), bx, cy, { rot: e.t * 0.2, sx: 1 - q[0] * 0.35 + q[1] * 0.2, sy: 1 - q[1] * 0.35 + q[0] * 0.2 });
  if (!api.mode) {
    for (let i = 0; i < 4; i++) { const a = e.t * 0.3 + i * TAU / 4; D('star', bx + Math.cos(a) * 7, cy + Math.sin(a) * 4, { add: 1, sx: 0.6, sy: 0.6, rot: a, r: c.r, g: c.g, b: c.b, a: 0.8 }); }
    api.light(bx, cy, 34, [c.r, c.g, c.b], 0.8);
  }
};

// Rockfall: a tumbling boulder, spinning as it rolls down the screen
M.draw.rockfall = (e, ox, oy, api) => {
  need('rockfall', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 8 + oy;
  const hop = Math.abs(Math.sin(e.y * 0.09)) * 3;
  api.shadow(bx, by + 6, 15 - hop, 0.8);
  if (!api.mode && (e.t & 3) === 0) D('dust', bx + Math.sin(e.t) * 3, by + 4 - (e.t & 7), { a: 0.35, sx: 0.8, sy: 0.8 });
  part(nm('rf_rock', p), bx, by - hop, { rot: e.y * 0.12 });
};

// Hexmage: blinks in on a sigil, charges the staff crystal, casts and blinks out
M.draw.hexmage = (e, ox, oy, api) => {
  need('hexmage', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 15.5 + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const t = e.timer, al = clamp(Math.min((50 - t) / 10, t / 6), 0, 1);
  const charge = t <= 35 && t > 20 ? (35 - t) / 15 : t <= 20 && t > 14 ? 1 - (20 - t) / 6 : 0;
  const c = rgbOf(palCols(p)[2], 1), float = Math.sin(e.t * 0.1) * 0.8 - 1.5;
  if (!api.mode) part(nm('hx_sigil', p), bx, by - 1, { rot: 0, sx: 0.6 + al * 0.4, sy: 0.6 + al * 0.4, add: 1, a: 0.55 * al, r: c.r, g: c.g, b: c.b });
  api.shadow(bx, by - 0.5, 12 * al, 0.7 * al);
  if (al < 0.05) return;
  const sx = v === 's' ? m : 1, stx = bx + (v === 's' ? 4 * m : v === 'f' ? 5 : -5);
  const srot = v === 's' ? 0.2 * m : (v === 'f' ? 0.1 : -0.1);
  const staff = () => part(nm('hx_staff', p), stx, by - 1 + float, { a: al, rot: srot });
  if (v === 'b') staff();
  part(nm('hx_robe', p), bx, by - 0.5 + float, { a: al, sx: (v === 's' ? 0.85 : 1) * sx * (0.6 + al * 0.4), sy: 1 });
  part(nm('hx_head_' + v, p), bx + (v === 's' ? 0.8 * m : 0), by - 9.6 + float, { sx, a: al });
  if (v !== 'b') {
    staff();
    if (!api.mode) { const xs = v === 's' ? [bx + 2.4 * m] : [bx - 1, bx + 1]; for (const x of xs) D('glow', x, by - 13.4 + float, { add: 1, sx: 0.08, sy: 0.06, r: c.r, g: c.g, b: c.b, a: al }); }
  }
  if (!api.mode) {
    const cx = stx + Math.sin(srot) * 17, cy = by - 1 - Math.cos(srot) * 17 + float;
    if (charge > 0) { D('glow', cx, cy, { add: 1, sx: 0.2 + charge * 0.5, sy: 0.2 + charge * 0.5, r: c.r, g: c.g, b: c.b, a: 0.5 + charge * 0.5 }); api.light(cx, cy, 20 + charge * 30, [c.r, c.g, c.b], 0.5 + charge); }
    if (al < 1) for (let i = 0; i < 4; i++) { const a = e.t * 0.4 + i * TAU / 4, r = 9 * (1 - al) + 2; D('star', bx + Math.cos(a) * r, by - 7 + Math.sin(a) * r * 0.6, { add: 1, sx: 0.5, sy: 0.5, r: c.r, g: c.g, b: c.b, a: 0.8 }); }
  }
};

// Gazer: a carved floor eye that watches the hero, blinks, and glows before it fires
M.draw.gazer = (e, ox, oy, api) => {
  need('gazer', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 8 + oy, pl = HH.game.player;
  part(nm('gz_plate', p), bx, by, {});
  const dx = pl.x - e.x, dy = pl.y - e.y, d = Math.hypot(dx, dy) || 1;
  const blink = (e.t % 150) < 8 ? 1 - Math.abs((e.t % 150) - 4) / 4 : 0;
  const warn = e.cool < 24 ? 1 - e.cool / 24 : 0;
  part(nm('gz_eye', p), bx, by, { sy: 1 + warn * 0.15 });
  part(nm('gz_pupil', p), bx + dx / d * 2, by + dy / d * 1.2, { sx: 0.9 - warn * 0.3, sy: 0.9 });
  const lid = Math.max(blink, 0.25 - warn * 0.25);
  part(nm('gz_lid', p), bx, by - 3.5, { sy: lid * 1.8 });
  if (!api.mode && warn > 0) { D('glow', bx, by, { add: 1, sx: 0.35 + warn * 0.3, sy: 0.3, r: 1, g: 0.2, b: 0.15, a: warn * (0.6 + 0.4 * Math.sin(e.t * 0.8)) }); api.light(bx, by, 30, [1, 0.25, 0.2], warn); }
};

// Cinderling: a hopping coal imp crowned with flame
M.draw.cinder = (e, ox, oy, api) => {
  need('cinder', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const air = e.air || 0, bx = e.x + 8 + ox, gy = e.y + 14 + oy;
  const crouch = !e.jump && e.wait > 0 && e.wait < 10 ? (10 - e.wait) / 10 : 0;
  const st = air > 1 ? 0.12 : -crouch * 0.18;
  api.shadow(bx, gy, 12 - Math.min(6, air * 0.3), 0.8 - Math.min(0.4, air * 0.02));
  const cy = gy - air;
  part(nm('cn_body', p), bx, cy, { sx: 1 - st * 0.6, sy: 1 + st });
  if (!api.mode) {
    const fl = 0.85 + 0.15 * Math.sin(e.t * 0.9);
    D('flame', bx, cy - 6.5 - st * 4, { sx: 0.7 * fl, sy: (0.75 + air * 0.01) * fl, rot: Math.sin(e.t * 0.3) * 0.15, add: 1, a: 0.95 });
    D('glow', bx, cy - 5, { add: 1, sx: 0.5, sy: 0.5, r: 1, g: 0.55, b: 0.2, a: 0.4 });
    api.light(bx, cy - 5, 36, [1, 0.55, 0.25], 0.9);
  }
};

// a water ring (Tidepeeker); painted with the shared parts
// ---------- Thornbow: a hooded archer with a recurved bow and a quiver ----------
PAINT.archer = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb, rrect, vgrad } = P.h;
  const cloak = mix(mn, [70, 80, 60], 0.25), trim = dim(cloak, 0.45), leather = [120, 78, 44];
  P.add(nm('ar_cloak', pal), 12, 11, 6, 10.5, (g) => {
    g.beginPath(); g.moveTo(3.4, 0.4); g.lineTo(8.6, 0.4); g.quadraticCurveTo(11.4, 5, 11.6, 10.2); g.quadraticCurveTo(6, 11.2, 0.4, 10.2); g.quadraticCurveTo(0.6, 5, 3.4, 0.4); g.closePath();
    g.fillStyle = vgrad(g, 0, 11, css(lit(cloak, 0.18)), css(dim(cloak, 0.42))); g.fill();
    g.strokeStyle = css(trim); g.lineWidth = 0.5; g.beginPath(); g.moveTo(6, 1); g.lineTo(6, 10.6); g.stroke();
    g.fillStyle = css(leather); g.fillRect(1.6, 5.4, 8.8, 1.1); orb(g, 6, 6, 0.8, 0.7, css([200, 170, 90]), { hi: 0.5 });
    for (let i = 0; i < 5; i++) { g.fillStyle = css(trim); g.beginPath(); g.moveTo(1 + i * 2.5, 10.4); g.lineTo(2.2 + i * 2.5, 9); g.lineTo(3.4 + i * 2.5, 10.4); g.fill(); }
  });
  const head = (g, v) => {
    // a deep, pointed hood
    g.fillStyle = vgrad(g, 0, 9, css(lit(cloak, 0.22)), css(dim(cloak, 0.35)));
    g.beginPath(); g.moveTo(v === 's' ? 2.6 : 4.5, 0); g.quadraticCurveTo(8.6, 2.6, 8.6, 6.4); g.quadraticCurveTo(4.5, 9.2, 0.4, 6.4); g.quadraticCurveTo(0.4, 2.6, v === 's' ? 2.6 : 4.5, 0); g.fill();
    g.strokeStyle = css(trim); g.lineWidth = 0.45; g.beginPath(); g.moveTo(0.9, 6.6); g.quadraticCurveTo(4.5, 8.6, 8.1, 6.6); g.stroke();
    if (v === 'b') { g.strokeStyle = css(dim(cloak, 0.5)); g.beginPath(); g.moveTo(4.5, 1); g.lineTo(4.5, 7.6); g.stroke(); return; }
    const fx = v === 's' ? 5.8 : 4.5;
    ell(g, fx, 5.4, v === 's' ? 2.1 : 2.8, 2.3, '#0d0b0a');
    const eyes = v === 's' ? [fx + 0.8] : [fx - 1.1, fx + 1.1];
    for (const x of eyes) { ell(g, x, 5.2, 0.55, 0.45, css(lit(ac, 0.45))); ell(g, x - 0.15, 5.1, 0.2, 0.18, '#ffffff'); }
    g.fillStyle = css([110, 160, 70]); g.beginPath(); g.ellipse(v === 's' ? 2.2 : 4.5, 8.2, 0.9, 0.5, 0.5, 0, TAU); g.fill(); // leaf clasp
  };
  for (const v of ['f', 'b', 's']) P.add(nm('ar_head_' + v, pal), 9, 9, 4.5, 8.4, (g) => head(g, v));
  P.add(nm('ar_leg', pal), 4, 5, 2, 0, (g) => { g.fillStyle = vgrad(g, 0, 4, css(dim(cloak, 0.3)), css(dim(cloak, 0.6))); rrect(g, 0.6, 0, 2.8, 3.6, 1); g.fill(); orb(g, 2, 4, 1.7, 1.1, css(leather), { hi: 0.4 }); });
  P.add(nm('ar_arm', pal), 3, 6, 1.5, 0.5, (g) => { g.fillStyle = vgrad(g, 0, 4, css(lit(cloak, 0.1)), css(dim(cloak, 0.4))); rrect(g, 0.3, 0, 2.4, 4.3, 1.1); g.fill(); orb(g, 1.5, 5, 1.2, 1.1, css([214, 176, 136]), { hi: 0.3 }); });
  // the bow: a recurved stave, grip at the anchor, upright
  P.add(nm('ar_bow', pal), 6, 18, 2, 9, (g) => {
    g.strokeStyle = css([150, 100, 58]); g.lineWidth = 1.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(1, 0.6); g.quadraticCurveTo(0.6, 2.4, 2.6, 4); g.quadraticCurveTo(4.4, 9, 2.6, 14); g.quadraticCurveTo(0.6, 15.6, 1, 17.4); g.stroke();
    g.strokeStyle = 'rgba(255,230,190,0.55)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(2.9, 4.6); g.quadraticCurveTo(4.3, 9, 2.9, 13.4); g.stroke();
    g.fillStyle = css(leather); g.fillRect(2.6, 8, 1.6, 2);
    g.strokeStyle = 'rgba(240,240,230,0.85)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(1, 0.8); g.lineTo(1, 17.2); g.stroke();
  });
  // the same bow, string drawn back
  P.add(nm('ar_bow_d', pal), 8, 18, 4, 9, (g) => {
    g.strokeStyle = css([150, 100, 58]); g.lineWidth = 1.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(3, 0.8); g.quadraticCurveTo(2.8, 2.6, 4.8, 4.2); g.quadraticCurveTo(6.6, 9, 4.8, 13.8); g.quadraticCurveTo(2.8, 15.4, 3, 17.2); g.stroke();
    g.fillStyle = css(leather); g.fillRect(4.8, 8, 1.6, 2);
    g.strokeStyle = 'rgba(240,240,230,0.9)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(3, 1); g.lineTo(0.6, 9); g.lineTo(3, 17); g.stroke();
  });
  // an arrow pointing up: steel head, shaft, fletching
  P.add(nm('ar_arrow', pal), 4, 14, 2, 12, (g) => {
    g.fillStyle = vgrad(g, 0, 14, '#b08a5a', '#6a4a2a'); g.fillRect(1.5, 2.6, 1, 10.4);
    const ir = g.createLinearGradient(0.4, 0, 3.6, 0); ir.addColorStop(0, '#dfe6ee'); ir.addColorStop(0.5, '#ffffff'); ir.addColorStop(1, '#6f7a8c');
    g.fillStyle = ir; g.beginPath(); g.moveTo(2, 0); g.lineTo(3.4, 3); g.lineTo(0.6, 3); g.closePath(); g.fill();
    g.fillStyle = css(lit(ac, 0.2)); g.beginPath(); g.moveTo(1.5, 10.6); g.lineTo(0.2, 13.8); g.lineTo(1.5, 13); g.fill(); g.beginPath(); g.moveTo(2.5, 10.6); g.lineTo(3.8, 13.8); g.lineTo(2.5, 13); g.fill();
  });
  P.add(nm('ar_quiver', pal), 5, 11, 2.5, 1, (g) => {
    for (const [x, c] of [[1.2, ac], [2.5, [240, 236, 220]], [3.8, ac]]) { g.fillStyle = css(lit(c, 0.1)); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 0.8, 2.6); g.lineTo(x - 0.8, 2.6); g.fill(); }
    g.fillStyle = vgrad(g, 2, 11, css(lit(leather, 0.15)), css(dim(leather, 0.35))); rrect(g, 0.4, 2.2, 4.2, 8.6, 1.2); g.fill();
    g.fillStyle = css(dim(leather, 0.45)); g.fillRect(0.4, 4, 4.2, 0.6); g.fillRect(0.4, 8.4, 4.2, 0.6);
  });
};
M.draw.archer = (e, ox, oy, api) => {
  need('archer', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  const bx = e.x + 8 + ox, by = e.y + 15.5 + oy, v = VIEW(e.dir), m = e.dir === 'left' ? -1 : 1;
  const ph = STEP(e), bob = e.pause > 0 ? 0 : -Math.abs(Math.sin(ph)) * 0.7;
  const drawn = e.pause > 10, loosed = e.pause > 0 && e.pause <= 10;
  api.shadow(bx, by - 0.5, 14, 0.85);
  const bow = () => {
    const name = nm(drawn ? 'ar_bow_d' : 'ar_bow', p);
    if (v === 's') {
      part(name, bx + 5.5 * m, by - 9 + bob, { sx: m });
      if (drawn) part(nm('ar_arrow', p), bx + 1.5 * m, by - 9, { rot: Math.PI / 2 * m });
    } else if (v === 'f') {
      part(name, bx + 6, by - 9 + bob, { sx: drawn ? -1 : 1 });
      if (drawn) part(nm('ar_arrow', p), bx + 4.5, by - 4, { rot: Math.PI, sx: 0.9, sy: 0.55 });
    } else part(name, bx - 6, by - 9 + bob, { sx: -1 });
  };
  if (v === 'b') { bow(); }
  if (v === 's') { part(nm('ar_leg', p), bx - 2 * m + Math.sin(ph) * 1.4 * m, by - 4.5, { sx: m }); part(nm('ar_leg', p), bx + 1.5 * m - Math.sin(ph) * 1.4 * m, by - 4.5, { sx: m }); }
  else for (const s of [-1, 1]) part(nm('ar_leg', p), bx + s * 2.6, by - 4.6 - Math.max(0, Math.sin(ph) * s) * 1.2, {});
  if (v === 's') part(nm('ar_quiver', p), bx - 4.5 * m, by - 14 + bob, { rot: -0.35 * m, sx: m });
  part(nm('ar_cloak', p), bx, by - 2.6 + bob, { sx: v === 's' ? 0.85 * m : 1 });
  if (v === 'b') part(nm('ar_quiver', p), bx + 2.6, by - 15 + bob, { rot: 0.3 });
  if (v !== 's') for (const s of [-1, 1]) part(nm('ar_arm', p), bx + s * 5, by - 10 + bob, { rot: s * 0.25 + (drawn && s < 0 ? 0.9 : Math.sin(ph) * 0.3 * s), sx: s });
  else part(nm('ar_arm', p), bx + 2 * m, by - 10 + bob, { rot: (drawn ? -1.5 : -1.1) * m, sx: m });
  part(nm('ar_head_' + v, p), bx + (v === 's' ? 1 * m : 0), by - 9.4 + bob, { sx: v === 's' ? m : 1 });
  if (v !== 'b') bow();
  if (loosed && !api.mode) api.D('glow', bx + (v === 's' ? 7 * m : v === 'f' ? 5 : -5), by - 9, { add: 1, sx: 0.08, sy: 0.08, r: 1, g: 0.95, b: 0.8, a: e.pause / 12 });
};

M.paintExtra = function (P) {
  P.add('m_ripple', 18, 9, 9, 4.5, (g) => { g.strokeStyle = 'rgba(235,250,255,0.9)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(9, 4.5, 8, 3.6, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(235,250,255,0.35)'; g.lineWidth = 0.4; g.beginPath(); g.ellipse(9, 4.9, 6.6, 2.8, 0, 0.3, Math.PI - 0.3); g.stroke(); });
};
X.paintKnight = paintKnight; X.drawKnight = drawKnight; X.IV = IV;
})(globalThis.HH = globalThis.HH || {});

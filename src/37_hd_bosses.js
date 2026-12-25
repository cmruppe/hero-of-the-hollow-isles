// Ultra renderer: hand-built boss models (original designs). Big bodies are built from several
// painted parts and posed every frame: breathing, jaws, claws, wings, eyes that follow the hero.
// Visual only: positions, hit boxes and timing stay with the game.
(function (HH) {
'use strict';
const M = HH.hdmodels, X = M._;
const { PAINT, need, nm, palCols, kit, rgbOf, TAU } = X;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hero = () => HH.game.player;
const lerpTo = (e, k, v, r, api) => { if (!api.mode) e[k] = e[k] === undefined ? v : e[k] + (v - e[k]) * r; return e[k] === undefined ? v : e[k]; };

// ---------- painters ----------
PAINT.gorgle = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const rock = mix(mn, [120, 112, 96], 0.4), belly = mix(rock, [214, 200, 160], 0.45);
  const crystal = (g, x, y, h, r) => { g.save(); g.translate(x, y); g.rotate(r); const gr = g.createLinearGradient(-1.2, 0, 1.2, 0); gr.addColorStop(0, css(lit(ac, 0.5))); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, css(dim(ac, 0.3))); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -h); g.lineTo(1.2, -h * 0.55); g.lineTo(1, 0); g.lineTo(-1, 0); g.lineTo(-1.2, -h * 0.55); g.closePath(); g.fill(); g.restore(); };
  P.add(nm('gg_body', pal), 36, 24, 18, 23, (g) => {
    for (const s of [-1, 1]) orb(g, 18 + s * 12, 15, 6.4, 7, css(dim(rock, 0.15)), { hi: 0.3, lo: 0.55 });
    orb(g, 18, 12.5, 15, 11, css(rock), { hi: 0.35, lo: 0.55 });
    ell(g, 18, 17, 9, 5.5, css(belly, 0.9));
    g.strokeStyle = css(dim(belly, 0.25), 0.7); g.lineWidth = 0.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(18, 14 + i * 2, 8 - i * 1.2, 1.4, 0, 0.2, Math.PI - 0.2); g.stroke(); }
    for (const [x, y, r] of [[6, 9, 1.4], [29, 10, 1.3], [11, 4, 1], [24, 4.4, 1.1], [4.4, 15, 1], [31.4, 16, 1], [9, 19, 0.9], [27, 19.6, 0.9]]) orb(g, x, y, r, r * 0.85, css(dim(rock, 0.3)), { hi: 0.5 });
    crystal(g, 7, 8, 5, -0.5); crystal(g, 9.4, 6.6, 3.4, -0.1); crystal(g, 28.6, 8.4, 5.4, 0.45); crystal(g, 26.2, 6.8, 3, 0.1); crystal(g, 18, 3.2, 3.6, 0);
    ell(g, 11, 5, 4, 1.6, 'rgba(255,255,255,0.25)', -0.3);
  });
  P.add(nm('gg_head', pal), 28, 14, 14, 13, (g) => {
    orb(g, 14, 8, 12.6, 5.8, css(lit(rock, 0.08)), { hi: 0.35, lo: 0.5 });
    for (const s of [-1, 1]) {
      orb(g, 14 + s * 8, 5, 4.4, 4, css(rock), { hi: 0.4, lo: 0.5 });
      orb(g, 14 + s * 8, 4.6, 2.8, 2.6, '#ffd84a', { hi: 0.5, lo: 0.4 });
      ell(g, 14 + s * 8, 4.8, 0.7, 2.1, '#1a0f08'); ell(g, 14 + s * 8 - 0.9, 3.7, 0.6, 0.5, 'rgba(255,255,255,0.9)');
      g.fillStyle = css(dim(rock, 0.3)); g.beginPath(); g.moveTo(14 + s * 4.4, 2.4); g.quadraticCurveTo(14 + s * 8, 0, 14 + s * 11.6, 2.6); g.lineTo(14 + s * 11, 3.4); g.quadraticCurveTo(14 + s * 8, 1.4, 14 + s * 4.8, 3.2); g.fill();
    }
    for (const s of [-1, 1]) ell(g, 14 + s * 2, 8.6, 0.6, 0.4, css(dim(rock, 0.6)));
    g.strokeStyle = css(dim(rock, 0.65)); g.lineWidth = 0.7; g.beginPath(); g.moveTo(2.4, 10.6); g.quadraticCurveTo(14, 13.4, 25.6, 10.6); g.stroke();
  });
  P.add(nm('gg_jaw', pal), 24, 10, 12, 0.5, (g) => {
    g.beginPath(); g.moveTo(0.6, 0.6); g.quadraticCurveTo(12, 0, 23.4, 0.6); g.quadraticCurveTo(22, 9, 12, 9.4); g.quadraticCurveTo(2, 9, 0.6, 0.6); g.closePath();
    g.fillStyle = css(belly); g.fill();
    g.beginPath(); g.moveTo(2, 0.8); g.quadraticCurveTo(12, 0.4, 22, 0.8); g.quadraticCurveTo(20.6, 7, 12, 7.4); g.quadraticCurveTo(3.4, 7, 2, 0.8); g.closePath();
    const gr = g.createRadialGradient(12, 2, 0.5, 12, 3, 10); gr.addColorStop(0, '#ffd070'); gr.addColorStop(0.35, '#c0302a'); gr.addColorStop(1, '#3a0a10'); g.fillStyle = gr; g.fill();
    ell(g, 12, 5, 5, 1.6, '#e0607a');
  });
  P.add(nm('gg_foot', pal), 11, 8, 5.5, 7.5, (g) => {
    orb(g, 5.5, 4, 4.4, 3.6, css(dim(rock, 0.1)), { hi: 0.35, lo: 0.55 });
    for (let i = 0; i < 3; i++) orb(g, 2.2 + i * 3.3, 6.4, 1.5, 1.2, css(dim(rock, 0.2)), { hi: 0.4 });
  });
};

PAINT.coilhead = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  // head, seen from above, pointing right (rotated to its heading)
  P.add(nm('ch_head', pal), 20, 18, 9, 9, (g) => {
    orb(g, 9, 9, 8.6, 8, css(mn), { hi: 0.4, lo: 0.55 });
    g.fillStyle = css(dim(mn, 0.3)); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(4 + i * 3, 9, 1.2, 6.6 - i * 0.8, 0, -Math.PI / 2, Math.PI / 2); g.fill(); }
    for (const s of [-1, 1]) { ell(g, 13, 9 + s * 3.4, 1.3, 1.1, css(lit(ac, 0.2))); ell(g, 13.3, 9 + s * 3.4, 0.5, 0.7, '#140808'); ell(g, 10.8, 9 + s * 5.4, 0.9, 0.8, css(lit(ac, 0.2))); }
    g.fillStyle = css(lit(mn, 0.5), 0.5); g.beginPath(); g.ellipse(6, 5.6, 3, 1.2, -0.3, 0, TAU); g.fill();
  });
  P.add(nm('ch_mand', pal), 9, 5, 0.5, 2.5, (g) => {
    const gr = g.createLinearGradient(0, 0, 9, 0); gr.addColorStop(0, css(dim(dk, 0.1))); gr.addColorStop(1, '#f0e6d0'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(0.3, 1.2); g.quadraticCurveTo(6, 0, 8.8, 3.6); g.quadraticCurveTo(5.4, 2.4, 0.3, 4); g.closePath(); g.fill();
  });
  P.add(nm('cs_ring', pal), 16, 18, 8, 9, (g) => {
    for (const s of [-1, 1]) { g.fillStyle = css(dim(ac, 0.1)); g.beginPath(); g.moveTo(5, 9 + s * 5); g.lineTo(8, 9 + s * 8.8); g.lineTo(11, 9 + s * 5); g.fill(); }
    orb(g, 8, 9, 7, 7, css(mn), { hi: 0.4, lo: 0.55 });
    g.strokeStyle = css(dim(mn, 0.45)); g.lineWidth = 0.6; g.beginPath(); g.ellipse(8, 9, 2.4, 6.4, 0, -Math.PI / 2, Math.PI / 2); g.stroke();
    orb(g, 7.6, 9, 2.8, 3.6, css(ac), { hi: 0.5, lo: 0.45 });
  });
};
PAINT.coilseg = PAINT.coilhead;

PAINT.twin = (P, pal, [dk, mn, ac]) => {
  const { css, mix, lit, dim, ell, orb } = P.h;
  const shell = mix(mn, [90, 80, 70], 0.3);
  P.add(nm('tw_shell', pal), 38, 30, 19, 28, (g) => {
    for (const s of [-1, 1]) { g.fillStyle = css(mix(dim(dk, 0.1), [236, 226, 200], 0.35)); g.beginPath(); g.moveTo(19 + s * 9, 8); g.quadraticCurveTo(19 + s * 17, 6, 19 + s * 18, 0.4); g.quadraticCurveTo(19 + s * 13, 7, 19 + s * 7, 11); g.fill(); }
    orb(g, 19, 17, 17.6, 11.6, css(shell), { hi: 0.35, lo: 0.6 });
    const plates = [[19, 12, 5, 3.6], [11, 14, 4, 3.4], [27, 14, 4, 3.4], [15, 20, 4, 3], [23, 20, 4, 3], [6, 19, 3, 2.6], [32, 19, 3, 2.6]];
    for (const [x, y, rx, ry] of plates) { orb(g, x, y, rx, ry, css(lit(shell, 0.1)), { hi: 0.45, lo: 0.4 }); ell(g, x, y + 0.3, rx * 0.45, ry * 0.45, css(ac, 0.75)); }
    g.fillStyle = css(dim(shell, 0.5)); g.fillRect(3, 25, 32, 3);
    ell(g, 12, 8.6, 6, 1.8, 'rgba(255,255,255,0.22)', -0.15);
  });
  for (const open of [0, 1]) P.add(nm('tw_head' + open, pal), 18, 18, 9, 9, (g) => {
    for (const s of [-1, 1]) { g.fillStyle = css(mix(dim(dk, 0.1), [236, 226, 200], 0.35)); g.beginPath(); g.moveTo(9 + s * 3, 4); g.quadraticCurveTo(9 + s * 7.6, 2, 9 + s * 8.4, 0.2); g.quadraticCurveTo(9 + s * 6, 4.6, 9 + s * 4, 6); g.fill(); }
    orb(g, 9, 8, 6.6, 6, css(mn), { hi: 0.4, lo: 0.5 });
    if (open) { ell(g, 9, 13.4, 4.4, 3.4, '#2a0812'); ell(g, 9, 14.2, 2.6, 1.6, '#ff9a40'); g.fillStyle = '#f4eedc'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(9 + s * 3.2, 10.6); g.lineTo(9 + s * 2.6, 12.6); g.lineTo(9 + s * 2, 10.6); g.fill(); } }
    orb(g, 9, open ? 10 : 11.4, 4.6, open ? 2.4 : 3.6, css(lit(mn, 0.08)), { hi: 0.3, lo: 0.45 });
    for (const s of [-1, 1]) { orb(g, 9 + s * 3.6, 6.4, 1.6, 1.5, css(lit(ac, 0.3)), { hi: 0.5 }); ell(g, 9 + s * 3.6, 6.6, 0.45, 1.1, '#120810'); ell(g, 9 + s * 2.2, 13.2 - (open ? 2 : 0), 0.4, 0.3, css(dim(mn, 0.6))); }
    ell(g, 6.4, 4.4, 2.4, 1, 'rgba(255,255,255,0.35)', -0.3);
  });
  P.add(nm('tw_neck', pal), 8, 8, 4, 4, (g) => { orb(g, 4, 4, 3.6, 3.6, css(mn), { hi: 0.4, lo: 0.55 }); ell(g, 4, 4.8, 2, 1.4, css(lit(ac, 0.1), 0.7)); });
};
PAINT.twinhead = PAINT.twin;

PAINT.tyrant = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('ty_shell', pal), 38, 28, 19, 26, (g) => {
    g.beginPath(); g.moveTo(1, 14); g.quadraticCurveTo(2, 2, 19, 1.4); g.quadraticCurveTo(36, 2, 37, 14); g.quadraticCurveTo(34, 26, 19, 27); g.quadraticCurveTo(4, 26, 1, 14); g.closePath();
    const gr = g.createRadialGradient(13, 7, 1, 19, 14, 20); gr.addColorStop(0, css(lit(mn, 0.45))); gr.addColorStop(0.5, css(mn)); gr.addColorStop(1, css(dim(mn, 0.55))); g.fillStyle = gr; g.fill();
    g.fillStyle = css(lit(mn, 0.15)); for (let i = 0; i < 7; i++) { const x = 4 + i * 5; g.beginPath(); g.moveTo(x - 1.6, 3 + Math.abs(i - 3) * 1.2); g.lineTo(x, Math.abs(i - 3) * 1.2); g.lineTo(x + 1.6, 3 + Math.abs(i - 3) * 1.2); g.fill(); }
    g.strokeStyle = css(dim(mn, 0.5)); g.lineWidth = 0.6; g.beginPath(); g.moveTo(10, 8); g.quadraticCurveTo(19, 13, 28, 8); g.moveTo(8, 14); g.quadraticCurveTo(19, 20, 30, 14); g.stroke();
    for (const [x, y, r] of [[19, 9, 1.6], [12, 13, 1.1], [26, 13, 1.1], [16, 17.6, 0.9], [22, 17.6, 0.9]]) orb(g, x, y, r, r, css(ac), { hi: 0.5 });
    ell(g, 12, 6, 5, 1.6, 'rgba(255,255,255,0.35)', -0.25);
    g.fillStyle = css(dim(dk, 0.3)); for (let i = 0; i < 4; i++) ell(g, 15.4 + i * 2.4, 24.2, 0.8, 1.2, css(dim(mn, 0.6)));
  });
  P.add(nm('cl_palm', pal), 14, 12, 4, 6, (g) => {
    orb(g, 6, 6, 5.6, 5, css(mn), { hi: 0.45, lo: 0.55 });
    g.fillStyle = css(lit(mn, 0.2)); g.beginPath(); g.moveTo(8, 6.4); g.quadraticCurveTo(13.6, 7, 13.4, 11.4); g.quadraticCurveTo(10.6, 9.6, 8, 10); g.closePath(); g.fill();
    for (let i = 0; i < 3; i++) ell(g, 10.6 + i * 0.8, 9.6, 0.4, 0.6, '#f4eedc');
    for (const [x, y] of [[4, 4], [7, 3.4], [5, 7.6]]) ell(g, x, y, 0.7, 0.6, css(ac, 0.8));
  });
  P.add(nm('cl_finger', pal), 11, 5, 0.5, 3.5, (g) => {
    g.beginPath(); g.moveTo(0.4, 2.4); g.quadraticCurveTo(6, -0.4, 10.6, 3.2); g.quadraticCurveTo(7, 2.6, 0.4, 4.8); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 5); gr.addColorStop(0, css(lit(mn, 0.35))); gr.addColorStop(1, css(dim(mn, 0.4))); g.fillStyle = gr; g.fill();
    for (let i = 0; i < 3; i++) ell(g, 3.6 + i * 1.8, 3.6 - i * 0.1, 0.4, 0.55, '#f4eedc');
  });
};
PAINT.claw = PAINT.tyrant;

PAINT.devil = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim } = P.h;
  P.add(nm('dv_band', pal), 34, 10, 17, 5, (g) => {
    g.save(); g.scale(1, 0.29);
    const gr = g.createRadialGradient(17, 17, 6, 17, 17, 17); gr.addColorStop(0, css(mn, 0)); gr.addColorStop(0.55, css(lit(mn, 0.2), 0.45)); gr.addColorStop(0.85, css(lit(mn, 0.35), 0.75)); gr.addColorStop(1, css(dim(mn, 0.2), 0));
    g.fillStyle = gr; g.beginPath(); g.arc(17, 17, 17, 0, TAU); g.fill();
    g.strokeStyle = css(lit(ac, 0.3), 0.55); g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(17, 17, 12 + i * 1.3, i * 1.6, i * 1.6 + 1.5); g.stroke(); }
    g.restore();
  });
};
PAINT.dstone = (P, pal, cols) => {
  const { css, lit, dim, ell } = P.h, mn = cols[1];
  P.add(nm('dst_rock', pal), 14, 13, 7, 6.5, (g) => {
    const pts = [[7, 0.5], [11, 1.6], [13.4, 5.6], [12.6, 10], [8.6, 12.6], [3.6, 12], [0.8, 8.4], [1.4, 3.4]];
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    const gr = g.createRadialGradient(4.6, 4, 0.5, 7, 6.5, 8.5); gr.addColorStop(0, css(lit(mn, 0.4))); gr.addColorStop(0.5, css(mn)); gr.addColorStop(1, css(dim(mn, 0.55))); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(mn, 0.55)); g.lineWidth = 0.5; g.beginPath(); g.moveTo(3.6, 3); g.lineTo(7, 6.6); g.lineTo(10.6, 6); g.moveTo(7, 6.6); g.lineTo(6, 11); g.stroke();
    ell(g, 4.6, 2.6, 2, 0.9, 'rgba(255,255,255,0.35)', -0.4);
  });
};

PAINT.eyestalk = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('es_ball', pal), 30, 24, 15, 12, (g) => {
    g.save(); g.beginPath(); g.ellipse(15, 12, 14, 11, 0, 0, TAU); g.clip();
    const gr = g.createRadialGradient(11, 8, 1, 15, 12, 15); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#ece0d6'); gr.addColorStop(1, '#9a6c70'); g.fillStyle = gr; g.fillRect(0, 0, 30, 24);
    g.strokeStyle = 'rgba(190,40,50,0.55)'; g.lineWidth = 0.35;
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.3; g.beginPath(); g.moveTo(15 + Math.cos(a) * 14, 12 + Math.sin(a) * 11); g.quadraticCurveTo(15 + Math.cos(a + 0.3) * 10, 12 + Math.sin(a + 0.3) * 8, 15 + Math.cos(a) * 7, 12 + Math.sin(a) * 5.6); g.stroke(); }
    g.restore();
  });
  P.add(nm('es_iris', pal), 14, 14, 7, 7, (g) => {
    const gr = g.createRadialGradient(7, 7, 1, 7, 7, 6.6); gr.addColorStop(0, css(lit(ac, 0.5))); gr.addColorStop(0.6, css(ac)); gr.addColorStop(1, css(dim(ac, 0.6))); ell(g, 7, 7, 6.4, 6.4, gr);
    g.strokeStyle = css(lit(ac, 0.6), 0.5); g.lineWidth = 0.3; for (let i = 0; i < 16; i++) { const a = i * TAU / 16; g.beginPath(); g.moveTo(7 + Math.cos(a) * 2.6, 7 + Math.sin(a) * 2.6); g.lineTo(7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6); g.stroke(); }
    ell(g, 7, 7, 1.4, 3.6, '#080408'); ell(g, 5, 4.6, 1.2, 1, 'rgba(255,255,255,0.9)');
  });
  // a fleshy lid; the upper lid hangs from y 0, flipped for the lower one
  P.add(nm('es_lid', pal), 32, 13, 16, 0.5, (g) => {
    g.beginPath(); g.moveTo(0.5, 0.5); g.quadraticCurveTo(16, -1, 31.5, 0.5); g.quadraticCurveTo(28, 12.6, 16, 12.6); g.quadraticCurveTo(4, 12.6, 0.5, 0.5); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 13); gr.addColorStop(0, css(dim(mn, 0.35))); gr.addColorStop(0.7, css(mn)); gr.addColorStop(1, css(lit(mn, 0.25))); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(dk, 0.3)); g.lineWidth = 0.7; g.beginPath(); g.moveTo(3, 4); g.quadraticCurveTo(16, 15, 29, 4); g.stroke();
  });
  P.add(nm('es_cup', pal), 34, 14, 17, 7, (g) => {
    orb(g, 17, 7, 16, 6.4, css(dim(mn, 0.2)), { hi: 0.3, lo: 0.6 });
    for (let i = 0; i < 7; i++) { const x = 3 + i * 4.7; orb(g, x, 9.6 + Math.abs(i - 3) * -0.4, 2, 1.6, css(mn), { hi: 0.4 }); }
  });
};

PAINT.storm = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell, orb } = P.h;
  P.add(nm('sw_body', pal), 14, 26, 7, 12, (g) => {
    orb(g, 7, 15, 6, 9.6, css(mn), { hi: 0.4, lo: 0.55 });
    g.fillStyle = css(lit(mn, 0.3), 0.6); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(7, 10 + i * 2.6, 3.8 - i * 0.4, 1, 0, 0, Math.PI); g.fill(); }
    orb(g, 7, 5.2, 4.4, 4.4, css(lit(mn, 0.1)), { hi: 0.4, lo: 0.5 });
    g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(5.4, 7.6); g.lineTo(7, 11); g.lineTo(8.6, 7.6); g.closePath(); g.fill();
    for (const s of [-1, 1]) { ell(g, 7 + s * 2.1, 5.2, 1.1, 0.9, css(lit(ac, 0.4))); ell(g, 7 + s * 2.2, 5.3, 0.4, 0.6, '#0c0c18'); g.fillStyle = css(lit(ac, 0.2)); g.beginPath(); g.moveTo(7 + s * 1.6, 2.4); g.lineTo(7 + s * 3.6, -0.2 + 0.5); g.lineTo(7 + s * 3, 3); g.fill(); }
  });
  P.add(nm('sw_wing', pal), 26, 16, 0.5, 4, (g) => {
    g.beginPath(); g.moveTo(0.4, 1.6); g.quadraticCurveTo(12, -1, 25.6, 2.4);
    for (let i = 0; i < 6; i++) { const x = 25.6 - i * 4.2; g.lineTo(x - 1.2, 8 + i * 1.2); g.lineTo(x - 3, 6 + i * 0.9); }
    g.quadraticCurveTo(4, 9, 0.4, 6.6); g.closePath();
    const gr = g.createLinearGradient(0, 0, 26, 12); gr.addColorStop(0, css(lit(mn, 0.15))); gr.addColorStop(0.7, css(mn)); gr.addColorStop(1, css(lit(ac, 0.2))); g.fillStyle = gr; g.fill();
    g.strokeStyle = css(dim(mn, 0.45), 0.8); g.lineWidth = 0.35; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(1 + i * 2, 3 + i * 0.3); g.lineTo(24.4 - i * 4.2, 8 + i * 1.2); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(1, 1.8); g.quadraticCurveTo(12, -0.4, 25, 2.6); g.stroke();
  });
  P.add(nm('sw_tail', pal), 12, 10, 6, 0.5, (g) => {
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32; g.save(); g.translate(6, 0.5); g.rotate(a); const gr = g.createLinearGradient(0, 0, 0, 9); gr.addColorStop(0, css(mn)); gr.addColorStop(1, css(lit(ac, 0.2))); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 4.6, 1.3, 4.6, 0, 0, TAU); g.fill(); g.restore(); }
  });
};
PAINT.sfeather = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim } = P.h;
  P.add(nm('sf_feather', pal), 6, 16, 3, 8, (g) => {
    g.beginPath(); g.moveTo(3, 0.2); g.quadraticCurveTo(6, 5, 4, 15.6); g.lineTo(3, 14); g.lineTo(2, 15.6); g.quadraticCurveTo(0, 5, 3, 0.2); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 16); gr.addColorStop(0, css(lit(ac, 0.5))); gr.addColorStop(0.6, css(mn)); gr.addColorStop(1, css(dim(mn, 0.3))); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(3, 0.6); g.lineTo(3, 15); g.stroke();
  });
};

PAINT.warden = (P, pal, cols) => X.paintKnight(P, pal, cols, 'wd', { steel: 0.25, horns: true, cape: [120, 40, 34], trim: [226, 120, 54], k: 2 });

PAINT.gast = (P, pal, [dk, mn, ac]) => {
  const { css, lit, dim, ell } = P.h;
  const body = lit(mn, 0.1);
  P.add(nm('mg_body', pal), 32, 34, 16, 17, (g) => {
    for (const s of [-1, 1]) { g.fillStyle = css(dim(body, 0.35), 0.9); g.beginPath(); g.moveTo(16 + s * 6, 6); g.quadraticCurveTo(16 + s * 13, 3, 16 + s * 14, -0.5 + 1); g.quadraticCurveTo(16 + s * 11, 6, 16 + s * 9, 9); g.fill(); }
    g.beginPath(); g.moveTo(2, 31); g.bezierCurveTo(0, 14, 3, 2.6, 16, 2.6); g.bezierCurveTo(29, 2.6, 32, 14, 30, 31);
    for (let i = 0; i < 7; i++) { const x = 30 - i * 4; g.quadraticCurveTo(x - 1, 27 + (i & 1) * 3, x - 2, 33.4 - (i & 1) * 4); g.quadraticCurveTo(x - 3, 28, x - 4, 31); }
    g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 34); gr.addColorStop(0, css(lit(body, 0.4), 0.95)); gr.addColorStop(0.5, css(body, 0.8)); gr.addColorStop(1, css(dim(body, 0.3), 0.1)); g.fillStyle = gr; g.fill();
    for (const s of [-1, 1]) { ell(g, 16 + s * 5, 12, 2.6, 3.6, '#0a0610', s * 0.2); ell(g, 16 + s * 5, 12.8, 1, 1.1, css(lit(ac, 0.4))); }
    ell(g, 16, 21, 4.4, 3.4, '#0a0610'); g.fillStyle = 'rgba(240,230,255,0.85)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(12.6 + i * 1.7, 18.6); g.lineTo(13.4 + i * 1.7, 20.4); g.lineTo(14.2 + i * 1.7, 18.6); g.fill(); }
    ell(g, 10, 7, 4, 1.8, 'rgba(255,255,255,0.4)', -0.4);
  });
  P.add(nm('mg_arm', pal), 7, 16, 3.5, 0.5, (g) => {
    g.beginPath(); g.moveTo(1, 0.4); g.quadraticCurveTo(6.8, 6, 4.6, 15.6); g.lineTo(3.6, 13.4); g.lineTo(2.6, 15.6); g.quadraticCurveTo(2, 8, 1, 0.4);
    const gr = g.createLinearGradient(0, 0, 0, 16); gr.addColorStop(0, css(body, 0.85)); gr.addColorStop(1, css(dim(body, 0.3), 0.3)); g.fillStyle = gr; g.fill();
  });
};

// ---------- posing ----------
// Gorgle: a crystal-backed rock toad; its throat glows before it spits fire
M.draw.gorgle = (e, ox, oy, api) => {
  need('gorgle', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 16 + ox, fy = e.y + 30 + oy, ph = e.t * 0.12;
  const m = e.dir === 'left' ? -1 : 1, breath = Math.sin(e.t * 0.06) * 0.03;
  const open = e.mouth > 0 ? clamp(e.mouth / 6, 0, 1) * clamp((24 - e.mouth) / 4 + 0.25, 0, 1) : 0;
  const warm = e.cool < 30 ? 1 - e.cool / 30 : 0;
  api.shadow(cx, fy - 1, 40, 0.95);
  for (const s of [-1, 1]) part(nm('gg_foot', p), cx + s * 11 + m * 1.2, fy - Math.max(0, Math.sin(ph + (s > 0 ? Math.PI : 0))) * 2, {});
  part(nm('gg_body', p), cx, fy - 2, { sx: 1 + breath + warm * 0.04, sy: 1 - breath, rot: m * 0.03 });
  const hy = fy - 15 - open * 1.5;
  part(nm('gg_jaw', p), cx, hy - 2.4, { sy: 0.15 + open * 0.85 });
  part(nm('gg_head', p), cx, hy, { rot: m * 0.03 });
  if (!api.mode) {
    const c = rgbOf(palCols(p)[2], 1);
    for (const [x, y] of [[-11, -12], [11, -12], [0, -17]]) D('glow', cx + x, fy + y, { add: 1, sx: 0.3, sy: 0.3, r: c.r, g: c.g, b: c.b, a: 0.3 + 0.2 * Math.sin(e.t * 0.1 + x) });
    if (warm > 0 || open > 0) { const k = Math.max(warm * 0.5, open); D('glow', cx, hy + 1, { add: 1, sx: 0.35 + k * 0.3, sy: 0.25 + k * 0.2, r: 1, g: 0.55, b: 0.2, a: k * 0.45 }); api.light(cx, hy + 6, 30 + k * 16, [1, 0.55, 0.25], k * 0.5); }
  }
};

// Coilmaw: an armoured ringworm; mandibles clack, rings scuttle on little legs
M.draw.coilhead = (e, ox, oy, api) => {
  need('coilhead', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 8 + ox, cy = e.y + 8 + oy, a = e.ang || 0;
  const fx = Math.cos(a), fy = Math.sin(a), lx = -fy, ly = fx;
  api.shadow(cx, cy + 7, 20, 0.85);
  const open = 0.15 + 0.35 * Math.abs(Math.sin(e.t * 0.2));
  for (const s of [-1, 1]) part(nm('ch_mand', p), cx + fx * 6 + lx * s * 3, cy - 2 + fy * 6 + ly * s * 3, { rot: a + s * open, sy: s });
  part(nm('ch_head', p), cx, cy - 2, { rot: a });
  const armored = e.segs && e.segs.some(s => !s.dead);
  if (!api.mode) { const c = rgbOf(palCols(p)[2], 1); D('glow', cx + fx * 4, cy - 2 + fy * 4, { add: 1, sx: 0.35, sy: 0.35, r: c.r, g: c.g, b: c.b, a: armored ? 0.25 : 0.5 + 0.3 * Math.sin(e.t * 0.5) }); }
};
M.draw.coilseg = (e, ox, oy, api) => {
  need('coilseg', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 8 + ox, cy = e.y + 8 + oy;
  if (!api.mode) { if (e._hdX !== undefined && Math.abs(e.x - e._hdX) + Math.abs(e.y - e._hdY) > 0.05) e._hdA = Math.atan2(e.y - e._hdY, e.x - e._hdX); e._hdX = e.x; e._hdY = e.y; }
  const a = e._hdA || 0, lx = -Math.sin(a), ly = Math.cos(a);
  const lc = rgbOf(palCols(p)[0], 1.3);
  api.shadow(cx, cy + 6, 16, 0.75);
  for (const s of [-1, 1]) { const sw = Math.sin(e.t * 0.5 + e.idx * 1.3 + (s > 0 ? Math.PI : 0)) * 1.6; rod(cx + lx * s * 3, cy - 1 + ly * s * 3, cx + lx * s * 8 + Math.cos(a) * sw, cy + 2 + ly * s * 8 + Math.sin(a) * sw, 1.3, lc); }
  part(nm('cs_ring', p), cx, cy - 2, { rot: a, sx: 1 - e.idx * 0.04, sy: 1 - e.idx * 0.04 });
};

// Twinheads: a horned shell; two serpent heads sway on long necks, and a severed head flies loose
M.draw.twin = (e, ox, oy, api) => {
  need('twin', e.pal, api);
  const { part } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 16 + ox, fy = e.y + 30 + oy, br = Math.sin(e.t * 0.05) * 0.025;
  api.shadow(cx, fy, 42, 0.95);
  part(nm('tw_shell', p), cx, fy, { sx: 1 + br, sy: 1 - br });
};
M.draw.twinhead = (e, ox, oy, api) => {
  need('twinhead', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const hx = e.x + 8 + ox, hy = e.y + 8 + oy;
  const open = e.mouth > 0 ? 1 : 0;
  if (!e.loose && e.body) {
    const b = e.body, sx = b.x + 16 + e.side * 10 + ox, sy = b.y + 22 + oy;
    api.shadow(hx, hy + 10, 14, 0.6);
    const n = 7;
    for (let i = 1; i < n; i++) {
      const k = i / n, sag = Math.sin(k * Math.PI) * 6;
      const x = sx + (hx - sx) * k + e.side * Math.sin(k * Math.PI) * 4, y = sy + (hy - sy) * k + sag;
      part(nm('tw_neck', p), x, y, { sx: 1.25 - k * 0.35, sy: 1.25 - k * 0.35 });
    }
    part(nm('tw_head' + open, p), hx, hy, { rot: Math.sin(e.t / 40 + e.ph) * 0.15 });
  } else {
    const lift = 6 + Math.sin(e.t * 0.15) * 2;
    api.shadow(hx, hy + 10, 12, 0.45);
    part(nm('tw_neck', p), hx - Math.cos(e.ang || 0) * 6, hy - lift + 4 - Math.sin(e.ang || 0) * 4, { sx: 0.9, sy: 0.9 });
    part(nm('tw_head' + open, p), hx, hy - lift, { rot: Math.sin(e.t * 0.3) * 0.25 });
    if (!api.mode && (e.t & 7) === 0) D('dust', hx, hy - lift + 6, { a: 0.4, sx: 0.4, sy: 0.4 });
  }
  if (!api.mode && open) { D('glow', hx, hy + 5 - (e.loose ? 6 : 0), { add: 1, sx: 0.5, sy: 0.5, r: 1, g: 0.6, b: 0.25, a: 0.7 }); api.light(hx, hy + 5, 34, [1, 0.6, 0.3], 0.8); }
};

// Crabtyrant: a spiked shell on skittering legs, eyes on stalks; its claws reach on jointed arms
M.draw.tyrant = (e, ox, oy, api) => {
  need('tyrant', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 16 + ox, fy = e.y + 28 + oy;
  const fast = !(e.parts || []).some(c => !c.dead), sp = fast ? 0.5 : 0.3;
  const lc = rgbOf(palCols(p)[1], 0.75);
  api.shadow(cx, fy + 1, 44, 0.95);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const sw = Math.sin(e.t * sp + i * 1.6 + (s > 0 ? Math.PI : 0)) * 2;
    const hx = cx + s * 12, hy = fy - 12 + i * 3;
    const kx = cx + s * 20, ky = hy - 4 + sw * 0.5, tx = cx + s * 24 + sw, ty = fy - 4 + i * 2.4;
    rod(hx, hy, kx, ky, 2.4, lc); rod(kx, ky, tx, ty, 1.8, lc);
  }
  part(nm('ty_shell', p), cx, fy - 2 + Math.sin(e.t * sp * 2) * 0.4, {});
  const pl = hero();
  for (const s of [-1, 1]) {
    const bx = cx + s * 5, by = fy - 25, ex = bx + s * 2 + Math.sin(e.t * 0.07 + s) * 1.2, ey = by - 5;
    rod(bx, by, ex, ey, 1.6, lc);
    part('m_eye', ex, ey, { sx: 1.5, sy: 1.5 });
  }
};
M.draw.claw = (e, ox, oy, api) => {
  need('claw', e.pal, api);
  const { part, rod } = kit(e, ox, oy, api), p = e.pal;
  const b = e.body, cx = e.x + 8 + ox, cy = e.y + 8 + oy;
  const lc = rgbOf(palCols(p)[1], 0.85);
  api.shadow(cx, cy + 8, 16, 0.75);
  let a = Math.PI / 2;
  if (b) {
    const sx = b.x + 16 + e.side * 13 + ox, sy = b.y + 16 + oy;
    const ex = (sx + cx) / 2 + e.side * 5, ey = (sy + cy) / 2 - 3;
    rod(sx, sy, ex, ey, 3.4, lc); rod(ex, ey, cx, cy, 3, lc);
    a = Math.atan2(cy - ey, cx - ex);
  }
  const open = e.snap > 0 ? 0.15 + 0.6 * Math.abs(Math.sin(e.snap * 0.26)) : 0.12;
  const mir = e.side < 0 ? -1 : 1;
  part(nm('cl_palm', p), cx, cy, { rot: a, sy: mir });
  part(nm('cl_finger', p), cx + Math.cos(a) * 3 - Math.sin(a) * mir * 2.5, cy + Math.sin(a) * 3 + Math.cos(a) * mir * 2.5 - 0, { rot: a - mir * open, sy: -mir });
};

// Dustdevil: a whirling funnel of sand bands with ember eyes, guarded by orbiting stones
M.draw.devil = (e, ox, oy, api) => {
  need('devil', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 16 + ox, fy = e.y + 30 + oy;
  const guarded = (e.parts || []).some(s => !s.dead);
  api.shadow(cx, fy, 30, 0.8);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), w = 0.3 + k * 0.85;
    const sway = Math.sin(e.t * 0.09 + i * 0.7) * (1 + k * 4);
    const y = fy - 2 - k * 30;
    part(nm('dv_band', p), cx + sway, y, { sx: w * (i & 1 ? -1 : 1), sy: w * 0.9 + 0.2, rot: Math.sin(e.t * 0.2 + i) * 0.05, a: 0.95 });
    if (!api.mode) for (let j = 0; j < 2; j++) { const q = e.t * (0.35 - k * 0.12) + j * Math.PI + i; D('streak', cx + sway + Math.cos(q) * 15 * w, y + Math.sin(q) * 4 * w, { rot: -Math.sin(q) * 0.3, sx: 0.5 * w + 0.2, sy: 0.6, add: 1, a: Math.sin(q) > 0 ? 0.25 : 0.08, r: 1, g: 0.9, b: 0.7 }); }
  }
  if (!api.mode) {
    for (let i = 0; i < 6; i++) { const q = e.t * 0.12 + i * TAU / 6; D('dust', cx + Math.cos(q) * 18, fy - 3 + Math.sin(q) * 5 - (i & 1) * 3, { a: 0.45, sx: 0.8, sy: 0.8 }); }
    const ey = fy - 18, sw = Math.sin(e.t * 0.09 + 4) * 3;
    for (const s of [-1, 1]) D('glow', cx + sw + s * 3.4, ey, { add: 1, sx: 0.16, sy: 0.08, r: 1, g: 0.6, b: 0.2, a: guarded ? 0.8 : 1 });
    api.light(cx + sw, ey, 30, [1, 0.6, 0.25], guarded ? 0.4 : 0.8);
  }
};
M.draw.dstone = (e, ox, oy, api) => {
  need('dstone', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 8 + ox, cy = e.y + 8 + oy, lift = 6 + Math.sin(e.t * 0.1 + e.a0) * 2;
  api.shadow(cx, cy + 6, 10, 0.5);
  if (!api.mode && (e.t & 3) === 0) D('dust', cx, cy - lift + 4, { a: 0.35, sx: 0.6, sy: 0.6 });
  part(nm('dst_rock', p), cx, cy - lift, { rot: e.t * 0.08 + e.a0 });
};

// Eyestalk: a huge eye on a swaying stalk; heavy lids part, the pupil hunts the hero
M.draw.eyestalk = (e, ox, oy, api) => {
  need('eyestalk', e.pal, api);
  const { part, rod, D } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 16 + ox, base = e.y + 34 + oy;
  const sk = rgbOf(palCols(p)[1], 0.9), dkc = rgbOf(palCols(p)[0], 1.2);
  api.shadow(cx, base, 34, 0.9);
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5, w = Math.sin(e.t * 0.05 + i) * 1.5; rod(cx, base - 2, cx + Math.cos(a) * -14 + w, base + 1 + Math.abs(Math.sin(a)) * -1 + (i % 2) * 2, 2.6, dkc); }
  const sway = Math.sin(e.t / 60) * 3, ex = cx + sway, ey = base - 20;
  let px = cx, py = base - 2;
  for (let i = 1; i <= 4; i++) { const k = i / 4, x = cx + sway * k * k, y = base - 2 - k * 16; rod(px, py, x, y, 4.6 - k * 1.2, sk); px = x; py = y; }
  part(nm('es_cup', p), ex, ey + 7, {});
  const target = e.open === 2 ? 1 : e.open === 1 ? 0.4 : 0;
  const o = lerpTo(e, '_hdO', target, 0.25, api);
  part(nm('es_ball', p), ex, ey, {});
  const pl = hero(), dx = pl.x + 8 - (e.x + 16), dy = pl.y + 8 - (e.y + 13), d = Math.hypot(dx, dy) || 1;
  part(nm('es_iris', p), ex + dx / d * 5, ey + dy / d * 3.5, { sx: 0.9 + o * 0.15, sy: 0.9 + o * 0.15 });
  part(nm('es_lid', p), ex, ey - 11.5, { sy: 0.2 + (1 - o) * 0.8 });
  part(nm('es_lid', p), ex, ey + 11.5, { sy: -(0.15 + (1 - o) * 0.75) });
  if (!api.mode && o > 0.5) { D('glow', ex, ey, { add: 1, sx: 0.9, sy: 0.7, r: 1, g: 0.25, b: 0.3, a: (o - 0.5) * 0.6 }); api.light(ex, ey, 50, [1, 0.3, 0.35], o - 0.3); }
};

// Stormwing: a great storm bird; wings beat, lightning crackles along them, it streaks when it swoops
M.draw.storm = (e, ox, oy, api) => {
  need('storm', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const swoop = e.phase === 'swoop';
  const cx = e.x + 16 + ox, gy = e.y + 30 + oy, lift = 16 + Math.sin(e.t * 0.08) * 2, cy = gy - lift;
  api.shadow(cx, gy, 34, 0.45);
  const fl = swoop ? 0 : Math.sin(e.t * 0.22);
  const ang = swoop ? Math.atan2(e.vy, e.vx) - Math.PI / 2 : Math.sin(e.t / 70) * 0.25;
  part(nm('sw_tail', p), cx - Math.sin(ang) * -8, cy + 8, { rot: ang + Math.sin(e.t * 0.1) * 0.1 });
  for (const s of [-1, 1]) part(nm('sw_wing', p), cx + s * 3, cy - 2, { sx: s * (swoop ? 0.6 : 0.85 + fl * 0.2), sy: 1 - Math.abs(fl) * 0.3, rot: s * (swoop ? 0.9 : -fl * 0.45) + ang * 0.3 });
  part(nm('sw_body', p), cx, cy, { rot: ang });
  if (!api.mode) {
    const c = rgbOf(palCols(p)[2], 1);
    if (swoop) for (let i = 1; i < 4; i++) D('streak', cx - e.vx * i * 4, cy - e.vy * i * 4, { rot: Math.atan2(e.vy, e.vx), sx: 1.6, sy: 2.5, add: 1, a: 0.18 * (4 - i), r: c.r, g: c.g, b: 1 });
    if ((e.t % 47) < 5) { const s = (e.t % 94) < 47 ? -1 : 1; for (let i = 0; i < 3; i++) D('streak', cx + s * (8 + i * 6), cy - 1 + (i & 1) * 3, { rot: s * 0.4 + i * 0.7, sx: 0.5, sy: 0.6, add: 1, a: 0.9, r: 0.8, g: 0.9, b: 1 }); api.light(cx, cy, 60, [0.7, 0.8, 1], 1); }
    D('glow', cx, cy - 6, { add: 1, sx: 0.8, sy: 0.8, r: c.r, g: c.g, b: c.b, a: 0.12 });
  }
};
M.draw.sfeather = (e, ox, oy, api) => {
  need('sfeather', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const cx = e.x + 8 + ox, cy = e.y + 8 + oy - 8;
  const b = e.body, a = b ? Math.atan2(e.y - b.y - 8, e.x - b.x - 8) : 0;
  api.shadow(cx, cy + 14, 8, 0.35);
  part(nm('sf_feather', p), cx, cy, { rot: a + Math.PI / 2 + Math.sin(e.t * 0.2) * 0.2 });
  if (!api.mode) { const c = rgbOf(palCols(p)[2], 1); D('glow', cx, cy, { add: 1, sx: 0.4, sy: 0.4, r: c.r, g: c.g, b: c.b, a: 0.35 + 0.2 * Math.sin(e.t * 0.4) }); }
};

// Ashen Warden: a towering horned knight in a smouldering cape, shield before it
M.draw.warden = (e, ox, oy, api) => {
  need('warden', e.pal, api);
  const { D } = kit(e, ox, oy, api);
  const r = X.drawKnight(e, ox, oy, api, 'wd', 2, { cape: true, big: true });
  if (!api.mode) {
    const { bx, by, v, m, bob } = r;
    if (v !== 'b') { const xs = v === 's' ? [bx + 4.4 * m] : [bx - 2.6, bx + 2.6]; for (const x of xs) D('glow', x, by - 32 + bob, { add: 1, sx: 0.16, sy: 0.08, r: 1, g: 0.5, b: 0.15, a: 1 }); }
    for (let i = 0; i < 4; i++) { const q = (e.t * 0.012 + i * 0.25) % 1; D('glow', bx + Math.sin(i * 2.4 + e.t * 0.03) * 10, by - 8 - q * 34, { add: 1, sx: 0.06, sy: 0.06, r: 1, g: 0.55, b: 0.2, a: 1 - q }); }
    api.light(bx, by - 34, 30, [1, 0.5, 0.2], 0.3);
  }
};

// Morrowgast: a horned shade, glimpsed only when struck; reeling, it sags and wobbles
M.draw.gast = (e, ox, oy, api) => {
  if (!e.reel && !(e.seen > 0 && (e.seen & 2))) return;
  need('gast', e.pal, api);
  const { part, D } = kit(e, ox, oy, api), p = e.pal;
  const reel = e.reel > 0;
  const cx = e.x + 16 + ox, gy = e.y + 30 + oy, lift = reel ? 4 : 10 + Math.sin(e.t * 0.07) * 2, cy = gy - 13 - lift;
  const wob = reel ? Math.sin(e.t * 0.3) * 0.12 : Math.sin(e.t * 0.05) * 0.05;
  const al = reel ? 0.95 : 0.7;
  const tint = reel && (e.reel & 8) ? { r: 1.1, g: 0.85, b: 0.7 } : {};
  api.shadow(cx, gy, 28, reel ? 0.7 : 0.35);
  for (const s of [-1, 1]) part(nm('mg_arm', p), cx + s * 11, cy - 2, Object.assign({ sx: s, rot: s * (reel ? 0.15 : 0.5 + Math.sin(e.t * 0.08 + s) * 0.3), a: al }, tint));
  part(nm('mg_body', p), cx, cy, Object.assign({ rot: wob, sy: reel ? 0.92 : 1, a: al }, tint));
  if (!api.mode) {
    const c = rgbOf(palCols(p)[2], 1);
    D('glow', cx, cy, { add: 1, sx: 1.1, sy: 1.1, r: c.r, g: c.g, b: c.b, a: reel ? 0.15 : 0.25 });
    api.light(cx, cy, 60, [c.r * 0.6 + 0.4, c.g * 0.6 + 0.3, c.b * 0.6 + 0.4], 0.6);
    if (reel) for (let i = 0; i < 3; i++) { const q = e.t * 0.12 + i * TAU / 3; D('star', cx + Math.cos(q) * 10, cy - 18 + Math.sin(q) * 3, { add: 1, a: 0.9 }); }
  }
};
})(globalThis.HH = globalThis.HH || {});

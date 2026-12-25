// Townsfolk for Modern and Ultra: painted people on a rig like the hero's, instead of Classic sprites
// scaled up. Each person is a set of painted parts (legs, body, arms, head, hat) lit from the upper
// left, put together each frame with a walk cycle, idle breathing and the right facing. They share the
// hero's proportions: the same head, shoulders and body width, with grown-ups 1 to 2 px taller in the
// leg and body (about 1.06 to 1.10 times his height) and children shorter with a larger head for their
// size. tests/folkbrowser.mjs measures the painted pixels against the hero's.
// Classic keeps its pixel sprites. All designs are original.
(function (HH) {
'use strict';
const F = HH.hdfolk = {};

// garment: tunic (shirt and trousers), robe (to the feet), dress (flared to the feet)
// hat: brim (wide felt), cap (flat cap), rain (oilskin, long at the back), straw (round, with a band)
F.KINDS = {
  sage:      { garment: 'robe', robe: '#5e6e52', robe2: '#3c4834', skin: '#e2b28a', hair: '#dcd8d0', hood: 1, beard: '#ecebe4', beardLong: 1, sash: '#b8904a', staff: '#7a5434', staffTip: '#f6e6a0', k: 1.02 },
  merchant:  { garment: 'tunic', shirt: '#ece0c2', shirt2: '#c4b18e', pants: '#5a4a3c', boot: '#4a3020', skin: '#f0be92', hair: '#5a3a22', mous: '#5a3a22', apron: '#4f7d4a', hat: 'brim', hatCol: '#7a5a3a', band: '#3a2a1e', k: 1.0, wide: 1.1 },
  gambler:   { garment: 'tunic', shirt: '#f2ecdc', shirt2: '#cdc4b0', vest: '#6a3a8a', pants: '#2e2a3a', boot: '#1e1a22', skin: '#e6b28a', hair: '#2a1e1a', mous: '#2a1e1a', hat: 'cap', hatCol: '#3a2a4a', chain: 1, k: 1.02 },
  innkeeper: { garment: 'dress', dress: '#b04a3a', dress2: '#7a2e26', apron: '#f2ece0', skin: '#f2c49c', hair: '#9a4a26', bun: 1, k: 0.98, female: 1 },
  smith:     { garment: 'tunic', shirt: '#8a6a4a', shirt2: '#5e462e', pants: '#4a4038', boot: '#2e241c', skin: '#d49c74', bald: 1, hair: '#3a2418', beard: '#3a2418', apron: '#5a3c28', bareArms: 1, k: 1.04, wide: 1.12 },
  fisher:    { garment: 'tunic', shirt: '#e2b838', shirt2: '#a8821e', pants: '#3e4a56', boot: '#2e3a34', skin: '#e0aa82', hair: '#9a9a96', beard: '#bdbab4', hat: 'rain', hatCol: '#e2b838', band: '#a8821e', k: 1.0 },
  elder:     { garment: 'dress', dress: '#56687a', dress2: '#36444f', shawl: '#7a5a8a', skin: '#ecc0a0', hair: '#d6d2cc', bun: 1, cane: '#6a4a2e', stoop: 1, k: 0.97, female: 1 },
  child:     { garment: 'tunic', shirt: '#4a86c8', shirt2: '#2e5a8e', pants: '#7a5a3a', boot: '#4a3020', skin: '#f4c8a0', hair: '#d89a3a', k: 0.8, headK: 1.12, child: 1 },
};
// the people in caves (Classic sprite + palette) as townsfolk
const ROBES = { npc: ['#5e6e52', '#3c4834'], gray: ['#6e6e74', '#46464c'], green: ['#4e7a4a', '#2e4e2e'], blue: ['#465e8e', '#2a3a5e'], brown: ['#7a5a3e', '#4e3826'],
  gold: ['#a8843a', '#6e5422'], orange: ['#b8683a', '#7a4022'], purple: ['#6a4a86', '#42305a'], red: ['#9a3e36', '#62241e'], teal: ['#3a807a', '#22524e'], white: ['#c8c4bc', '#8a867e'] };
F.kindFor = function (e) {
  if (e.folk) return e.folk;
  if (e.spr === 'trader') return e.pal === 'purple' ? 'gambler' : 'merchant';
  if (e.spr === 'hermit') { const p = e.pal || 'npc'; if (p !== 'npc' && ROBES[p] && !F.KINDS['sage_' + p]) F.KINDS['sage_' + p] = Object.assign({}, F.KINDS.sage, { robe: ROBES[p][0], robe2: ROBES[p][1] }); return p !== 'npc' && ROBES[p] ? 'sage_' + p : 'sage'; }
  return null;
};

const painted = {};
F.paint = function (kind) {
  if (painted[kind]) return;
  const P = HH.hdpaint, K = F.KINDS[kind];
  if (!P || !P.S || !K) return;
  painted[kind] = 1;
  const { hex, css, lit, dim, ell, orb, rrect, vgrad } = P.h;
  const n = (s) => 'f_' + kind + '_' + s;
  const wide = K.wide || 1;
  // legs: trousers and a boot (robes and dresses show only the boots)
  P.add(n('leg'), 4, 7, 2, 0.3, (g) => {
    if (K.garment === 'tunic') { g.fillStyle = vgrad(g, 0, 4, css(lit(hex(K.pants), 0.15)), css(dim(hex(K.pants), 0.35))); rrect(g, 0.6, 0, 2.8, 4.4, 1); g.fill(); }
    orb(g, 2, 5.4, 1.7, 1.5, K.boot || '#3a2a1e', { hi: 0.3 });
  });
  // the body, from three sides
  const body = (g, view) => {
    const side = view === 's', back = view === 'b';
    if (K.garment === 'tunic') {
      const w = (side ? 7 : 9) * wide, x0 = (12 - w) / 2;
      const gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, css(lit(hex(K.shirt), 0.28))); gr.addColorStop(0.5, K.shirt); gr.addColorStop(1, K.shirt2);
      g.fillStyle = gr; rrect(g, x0, 0.6, w, 8, 2.6); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0 + 0.4, 6.2, w - 0.8, 0.5); // the belt line
      if (K.vest && !back) { g.fillStyle = vgrad(g, 0.6, 9, css(lit(hex(K.vest), 0.2)), css(dim(hex(K.vest), 0.3))); if (side) { rrect(g, x0 + w * 0.15, 1, w * 0.7, 7.3, 1.8); g.fill(); } else { rrect(g, x0, 1, w * 0.38, 7.5, 1.8); g.fill(); rrect(g, x0 + w * 0.62, 1, w * 0.38, 7.5, 1.8); g.fill(); for (const y of [3, 4.7, 6.4]) orb(g, x0 + w * 0.36, y, 0.35, 0.35, '#e8c25a', { hi: 0.7 }); } }
      if (K.vest && back) { g.fillStyle = vgrad(g, 0.6, 9, css(lit(hex(K.vest), 0.1)), css(dim(hex(K.vest), 0.35))); rrect(g, x0, 0.8, w, 7.7, 2.4); g.fill(); }
      if (K.chain && !back && !side) { g.strokeStyle = '#e8c25a'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(x0 + w * 0.3, 5.2); g.quadraticCurveTo(x0 + w * 0.5, 6.4, x0 + w * 0.72, 5.0); g.stroke(); }
      if (K.apron && !back) { const aw = side ? w * 0.55 : w * 0.66, ax = side ? x0 + w * 0.42 : x0 + (w - aw) / 2; g.fillStyle = vgrad(g, 2, 12, css(lit(hex(K.apron), 0.2)), css(dim(hex(K.apron), 0.3))); rrect(g, ax, 2.8, aw, 8.4, 1.2); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(ax + aw * 0.2, 5.6, aw * 0.6, 0.4); }
      if (K.apron && back) { g.fillStyle = K.apron; g.fillRect(x0 + 0.4, 5.8, w - 0.8, 0.9); }
      if (!back && !side && !K.vest && !K.apron) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(5.7, 1.2, 0.6, 4.2); }
    } else {
      // robe or dress: from the shoulders to the feet, widening toward the hem
      const c = K.garment === 'robe' ? [K.robe, K.robe2] : [K.dress, K.dress2];
      const top = (side ? 7 : 9) * wide, hem = K.garment === 'dress' ? (side ? 9.4 : 11.2) : (side ? 8.2 : 10), h = 13.6;
      const gr = g.createLinearGradient(6 - hem / 2, 0, 6 + hem / 2, 0); gr.addColorStop(0, css(lit(hex(c[0]), 0.28))); gr.addColorStop(0.5, c[0]); gr.addColorStop(1, c[1]);
      g.fillStyle = gr; g.beginPath(); g.moveTo(6 - top / 2 + 1.2, 0.6); g.lineTo(6 + top / 2 - 1.2, 0.6); g.quadraticCurveTo(6 + top / 2, 0.8, 6 + top / 2, 3);
      g.lineTo(6 + hem / 2, h - 1); g.quadraticCurveTo(6, h + 0.4, 6 - hem / 2, h - 1); g.lineTo(6 - top / 2, 3); g.quadraticCurveTo(6 - top / 2, 0.8, 6 - top / 2 + 1.2, 0.6); g.fill();
      // folds
      g.strokeStyle = css(dim(hex(c[0]), 0.4), 0.55); g.lineWidth = 0.35;
      for (const fx of [-0.3, 0.05, 0.35]) { g.beginPath(); g.moveTo(6 + fx * top, 6); g.quadraticCurveTo(6 + fx * top * 1.2, 10, 6 + fx * hem, h - 1.2); g.stroke(); }
      if (K.sash) { g.fillStyle = vgrad(g, 6, 7.6, css(lit(hex(K.sash), 0.25)), css(dim(hex(K.sash), 0.25))); g.fillRect(6 - top / 2 + 0.3, 5.4, top - 0.6, 1.2); if (!back) g.fillRect(6 + (side ? 1 : 1.6), 6.4, 0.9, 3); }
      if (K.apron && !back) { const aw = side ? 4.6 : 6.4, ax = side ? 6.4 - aw / 2 + 1 : 6 - aw / 2; g.fillStyle = vgrad(g, 4, 14, css(lit(hex(K.apron), 0.1)), css(dim(hex(K.apron), 0.22))); rrect(g, ax, 5, aw, 7.6, 1.2); g.fill(); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(ax + 0.6, 8.2, aw - 1.2, 0.35); }
      if (K.shawl) { g.fillStyle = vgrad(g, 0, 6, css(lit(hex(K.shawl), 0.2)), css(dim(hex(K.shawl), 0.3))); g.beginPath(); g.moveTo(6 - top / 2 - 0.4, 1.4); g.lineTo(6 + top / 2 + 0.4, 1.4); g.lineTo(6 + top / 2 * 0.6, 4.6); g.lineTo(6, back ? 6.6 : 5.2); g.lineTo(6 - top / 2 * 0.6, 4.6); g.closePath(); g.fill(); }
    }
  };
  for (const v of ['f', 'b', 's']) P.add(n('body_' + v), 12, 15, 6, K.garment === 'tunic' ? 8.6 : 13.6, (g) => body(g, v));
  // arms: a sleeve (or a bare arm) and a hand
  P.add(n('arm'), 3.4, 8, 1.7, 0.6, (g) => {
    const sl = K.bareArms ? K.skin : K.garment === 'tunic' ? K.shirt : K.garment === 'robe' ? K.robe : K.dress, sl2 = K.bareArms ? css(dim(hex(K.skin), 0.3)) : K.garment === 'tunic' ? K.shirt2 : K.garment === 'robe' ? K.robe2 : K.dress2;
    g.fillStyle = vgrad(g, 0, 4.4, css(lit(hex(sl), 0.2)), sl2); rrect(g, 0.2, 0, K.bareArms ? 3 : 2.7, 4.6, 1.2); g.fill();
    if (K.garment === 'robe') { g.fillStyle = sl2; rrect(g, -0.1, 3.2, 3.6, 1.7, 0.8); g.fill(); }
    orb(g, 1.6, 5.6, 1.3, 1.2, K.skin, { hi: 0.3 });
  });
  // heads: a grown-up face (small eyes, brows, a nose), hair, hood and beard
  const head = (g, view) => {
    const cx = 5, cy = 5;
    if (K.hood && view !== 'f') orb(g, cx, cy - 0.4, 4.9, 4.9, K.robe, { hi: 0.18, lo: 0.4 });
    orb(g, cx, cy, 4.3, 4.2, K.skin, { hi: 0.25, lo: 0.3 });
    const hairC = K.hair;
    if (view === 'b') {
      if (!K.bald && !K.hood) orb(g, cx, cy - 0.3, 4.1, 4.2, hairC, { hi: 0.2 });
      if (K.bald) ell(g, cx, cy + 2.6, 3.6, 1.6, hairC);
      if (K.bun) orb(g, cx, cy - 3.2, 1.9, 1.6, hairC, { hi: 0.3 });
      if (K.hood) { orb(g, cx, cy, 4.8, 4.9, K.robe, { hi: 0.15, lo: 0.4 }); }
      return;
    }
    const f = view === 'f', ex = f ? [3.4, 6.6] : [6.9], eyeY = 5.4;
    // hair
    if (!K.bald && !K.hood) {
      g.fillStyle = hairC;
      if (f) { g.beginPath(); g.ellipse(cx, 2.8, 4.1, 2.5, 0, Math.PI, 0); g.fill(); if (K.female || K.child) { ell(g, 1.3, 4.6, 0.9, 2.2, hairC); ell(g, 8.7, 4.6, 0.9, 2.2, hairC); } }
      else { g.beginPath(); g.ellipse(4.3, 3.2, 4.0, 3.1, -0.3, Math.PI * 0.85, Math.PI * 2.1); g.fill(); if (K.female) ell(g, 2.2, 5, 1.6, 2.6, hairC); }
      if (K.bun) orb(g, f ? cx : 2.4, f ? 0.9 : 1.6, 1.8, 1.5, hairC, { hi: 0.3 });
    }
    if (K.bald) { if (f) { ell(g, 1.4, 5.2, 0.8, 1.5, hairC); ell(g, 8.6, 5.2, 0.8, 1.5, hairC); } else ell(g, 2.4, 5.2, 1.3, 1.6, hairC); ell(g, f ? 3.6 : 4.6, 2.2, 1.6, 0.8, 'rgba(255,255,255,0.35)'); }
    // eyes: small, with a lid line and brows; the elder's are half closed
    for (const x of ex) {
      if (K.stoop) { g.strokeStyle = '#3a2a22'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x - 0.6, eyeY); g.quadraticCurveTo(x, eyeY + 0.4, x + 0.6, eyeY); g.stroke(); }
      else { ell(g, x, eyeY, K.child ? 0.62 : 0.5, K.child ? 0.8 : 0.62, '#1e2233'); ell(g, x - 0.18, eyeY - 0.25, 0.18, 0.18, '#ffffff'); }
      g.strokeStyle = K.bald || K.beard ? css(dim(hex(K.beard || hairC), 0.2)) : css(dim(hex(hairC), 0.2)); g.lineWidth = 0.42;
      g.beginPath(); g.moveTo(x - 0.8, eyeY - 1.35); g.lineTo(x + 0.7, eyeY - 1.55); g.stroke();
    }
    // nose and mouth
    if (f) { ell(g, cx, 6.6, 0.45, 0.35, css(dim(hex(K.skin), 0.22))); if (!K.beard && !K.mous) { g.strokeStyle = css(dim(hex(K.skin), 0.45)); g.lineWidth = 0.3; g.beginPath(); g.moveTo(4.3, 7.7); g.quadraticCurveTo(5, 8.1, 5.7, 7.7); g.stroke(); } }
    else { ell(g, 8.9, 6.1, 0.7, 0.55, css(dim(hex(K.skin), 0.12))); }
    if (K.child && f) { ell(g, 2.4, 6.8, 0.8, 0.45, 'rgba(240,120,110,0.4)'); ell(g, 7.6, 6.8, 0.8, 0.45, 'rgba(240,120,110,0.4)'); }
    if (K.stoop) { g.strokeStyle = css(dim(hex(K.skin), 0.3), 0.6); g.lineWidth = 0.2; g.beginPath(); g.moveTo(f ? 2 : 5, 7); g.lineTo(f ? 2.6 : 5.6, 7.4); g.stroke(); }
    // mustache and beard
    if (K.mous) { g.fillStyle = K.mous; if (f) { g.beginPath(); g.ellipse(4.1, 7.5, 1.2, 0.55, 0.25, 0, Math.PI * 2); g.ellipse(5.9, 7.5, 1.2, 0.55, -0.25, 0, Math.PI * 2); g.fill(); } else { g.beginPath(); g.ellipse(8.2, 7.4, 1.1, 0.5, -0.2, 0, Math.PI * 2); g.fill(); } }
    if (K.beard) {
      const bl = K.beardLong ? 4.2 : 2.4;
      g.fillStyle = vgrad(g, 6, 7 + bl, css(lit(hex(K.beard), 0.2)), css(dim(hex(K.beard), 0.25)));
      g.beginPath();
      if (f) { g.moveTo(1.6, 5.6); g.quadraticCurveTo(1.8, 7 + bl, 5, 8.6 + bl); g.quadraticCurveTo(8.2, 7 + bl, 8.4, 5.6); g.quadraticCurveTo(7.8, 8, 5, 7.8); g.quadraticCurveTo(2.2, 8, 1.6, 5.6); }
      else { g.moveTo(4.4, 5.8); g.quadraticCurveTo(4.6, 7.4 + bl, 7.2, 8.2 + bl * 0.9); g.quadraticCurveTo(9.2, 7 + bl * 0.5, 9, 6.6); g.quadraticCurveTo(7, 7.6, 4.4, 5.8); }
      g.fill();
      g.strokeStyle = css(dim(hex(K.beard), 0.3), 0.5); g.lineWidth = 0.2;
      for (let i = 0; i < 4; i++) { const x = f ? 3.4 + i * 1.1 : 5.6 + i * 0.8; g.beginPath(); g.moveTo(x, 8.4); g.lineTo(x + (f ? (i - 1.5) * 0.2 : 0.3), 8.2 + bl * 0.8); g.stroke(); }
    }
    // the hood frames the face
    if (K.hood) {
      g.fillStyle = vgrad(g, 0, 10, css(lit(hex(K.robe), 0.22)), css(dim(hex(K.robe), 0.35)));
      g.beginPath();
      if (f) { g.moveTo(5, -0.6); g.bezierCurveTo(10.6, -0.4, 10.6, 7, 9.6, 10); g.lineTo(8.6, 10); g.bezierCurveTo(9, 6, 8.4, 1.6, 5, 1.6); g.bezierCurveTo(1.6, 1.6, 1, 6, 1.4, 10); g.lineTo(0.4, 10); g.bezierCurveTo(-0.6, 7, -0.6, -0.4, 5, -0.6); }
      else { g.moveTo(5.4, -0.6); g.bezierCurveTo(0.2, -0.6, -0.4, 6, 0.6, 10); g.lineTo(5.6, 10); g.bezierCurveTo(5, 6, 6.2, 2.4, 8.6, 1.8); g.bezierCurveTo(8, 0.2, 7, -0.6, 5.4, -0.6); }
      g.fill();
    }
  };
  for (const v of ['f', 'b', 's']) P.add(n('head_' + v), 10, 13, 5, 9.4, (g) => head(g, v));
  // hats
  if (K.hat) {
    const hat = (g, side) => {
      const c = K.hatCol;
      if (K.hat === 'brim') { orb(g, 8, 6.4, side ? 6.6 : 7.4, side ? 2.0 : 2.6, c, { hi: 0.2, lo: 0.45 }); orb(g, side ? 7.4 : 8, 3.8, 3.5, 2.8, c, { hi: 0.3, lo: 0.35 }); g.fillStyle = K.band; g.beginPath(); g.ellipse(side ? 7.4 : 8, 5.1, 3.55, 0.9, 0, 0, Math.PI); g.fill(); }
      else if (K.hat === 'cap') { orb(g, 8, 4.6, 4.3, 2.8, c, { hi: 0.25, lo: 0.4 }); g.fillStyle = css(dim(hex(c), 0.35)); g.beginPath(); if (side) g.ellipse(11.4, 6.2, 2.4, 0.8, 0.15, 0, Math.PI * 2); else g.ellipse(8, 6.6, 3.8, 1.1, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(4, 5.8, 8, 0.4); }
      else if (K.hat === 'rain') { g.fillStyle = vgrad(g, 0, 9, css(lit(hex(c), 0.3)), css(dim(hex(c), 0.3))); g.beginPath(); if (side) { g.moveTo(1.4, 8.8); g.quadraticCurveTo(3, 2, 8, 1.6); g.quadraticCurveTo(12.4, 2, 13.4, 6.4); g.lineTo(11.6, 6.8); g.quadraticCurveTo(8, 6.2, 4, 7.4); g.closePath(); } else { g.ellipse(8, 6.4, 7, 2.4, 0, 0, Math.PI * 2); } g.fill(); orb(g, side ? 8 : 8, 3.8, 3.6, 2.8, c, { hi: 0.4, lo: 0.3 }); g.strokeStyle = K.band; g.lineWidth = 0.3; g.beginPath(); g.ellipse(side ? 8 : 8, 5.4, 3.6, 0.8, 0, 0, Math.PI); g.stroke(); }
    };
    P.add(n('hat_f'), 16, 10, 8, 6.4, (g) => hat(g, false));
    P.add(n('hat_s'), 16, 10, 8, 6.4, (g) => hat(g, true));
  }
  // what they carry: a staff (with a glowing tip) or a cane
  if (K.staff) P.add(n('staff'), 3, 24, 1.5, 23.4, (g) => { g.fillStyle = vgrad(g, 2, 24, css(lit(hex(K.staff), 0.3)), css(dim(hex(K.staff), 0.3))); rrect(g, 0.9, 2.6, 1.2, 21, 0.5); g.fill(); orb(g, 1.5, 2.2, 1.4, 1.5, K.staffTip, { hi: 0.8, lo: 0.2 }); });
  if (K.cane) P.add(n('cane'), 4, 12, 1.5, 11.4, (g) => { g.strokeStyle = K.cane; g.lineWidth = 0.9; g.lineCap = 'round'; g.beginPath(); g.moveTo(1.5, 11.4); g.lineTo(1.5, 2); g.quadraticCurveTo(1.5, 0.4, 3, 0.8); g.stroke(); });
};

// Draw one townsperson. e: an entity with x, y (top left of its 16x16 box), dir, moving and t.
F.draw = function (e, ox, oy, api) {
  const kind = F.kindFor(e), K = kind && F.KINDS[kind];
  if (!K) return false;
  if (!painted[kind]) { F.paint(kind); api.sync(); }
  const { D, shadow } = api;
  const n = (s) => 'f_' + kind + '_' + s;
  const k = K.k || 1, dir = e.dir || 'down', view = dir === 'down' ? 'f' : dir === 'up' ? 'b' : 's', m = dir === 'left' ? -1 : 1;
  const t = api.t + (e.x * 0.37 + e.y * 0.11); // each person breathes on their own beat
  const moving = !!e.moving, ph = moving ? (e.t || 0) * 0.3 : 0;
  const bob = moving ? -Math.abs(Math.sin(ph)) * 0.8 : Math.sin(t * 2) * 0.3;
  const rx = e.x + 8 + ox, gy = e.y + 15.5 + oy;
  const stoop = K.stoop ? 1.2 : 0;
  const put = (name, lx, ly, rot, o) => { o = o || {}; D(name, rx + lx * k * m, gy + ly * k, { rot: (rot || 0) * m, sx: k * m * (o.sx || 1), sy: k * (o.sy || 1), r: o.r, g: o.g, b: o.b, a: o.a }); };
  shadow(rx, gy - 0.5, 15 * k, 0.85);
  const robe = K.garment !== 'tunic';
  const shY = -12.6 + bob, neck = -12.0 + bob, hk = K.headK || 1; // the hero: shoulders -10.4, head -10.6, on 1.4 px shorter legs and body
  const swing = moving ? Math.sin(ph) * 0.45 : Math.sin(t * 2) * 0.03;
  const legs = () => {
    if (view === 's') { const s = moving ? Math.sin(ph) * 0.55 : 0; put(n('leg'), -0.6, -6.6, s, { r: 0.8, g: 0.8, b: 0.85 }); put(n('leg'), 0.6, -6.6, -s); }
    else { const l1 = moving ? Math.max(0, Math.sin(ph)) * 1.3 : 0, l2 = moving ? Math.max(0, -Math.sin(ph)) * 1.3 : 0; put(n('leg'), -2, -6.6 - l1, 0, { sy: 1 - l1 * 0.1 }); put(n('leg'), 2, -6.6 - l2, 0, { sy: 1 - l2 * 0.1 }); }
  };
  const bodyY = robe ? -0.4 + bob * 0.5 : -5.0 + bob;
  const body = () => put(n('body_' + view), 0 + (view === 's' ? stoop * 0.6 : 0), bodyY, 0, { sx: 1 });
  const W = 4.4 * (K.wide || 1);
  const held = K.staff ? 'staff' : K.cane ? 'cane' : null;
  const prop = (lx) => {
    if (!held) return;
    if (held === 'staff') put(n('staff'), lx, -1 + bob * 0.4, moving ? Math.sin(ph) * 0.05 : 0);
    else put(n('cane'), lx + 0.6, -0.2, 0.08);
  };
  const head = () => { put(n('head_' + view), (view === 's' ? 0.8 + stoop : 0), neck + stoop * 0.8, moving ? Math.sin(ph) * 0.03 : 0, { sx: hk, sy: hk }); if (K.hat) put(n(view === 's' ? 'hat_s' : 'hat_f'), view === 's' ? 0.6 + stoop : 0, neck - 6.8 * hk + stoop * 0.8, view === 's' ? -0.05 : 0, { sx: hk, sy: hk }); };
  if (view === 's') {
    put(n('arm'), -0.3, shY, -swing, { r: 0.78, g: 0.78, b: 0.82 }); // the far arm
    if (held) prop(3.4); legs(); body();
    put(n('arm'), 0.6 + stoop * 0.5, shY, held ? -0.35 : swing);
    head();
  } else if (view === 'f') {
    legs(); body();
    put(n('arm'), -W, shY, 0.14 + swing * 0.5);
    put(n('arm'), W, shY, held ? -0.05 : -0.14 - swing * 0.5);
    head();
    if (held) prop(W + 0.9);
  } else {
    if (held) prop(-W - 0.9);
    legs(); body();
    put(n('arm'), -W, shY, 0.14 + swing * 0.5); put(n('arm'), W, shY, -0.14 - swing * 0.5);
    head();
  }
  if (held === 'staff' && api.light && !api.mode) api.light(rx + (view === 'b' ? -W - 0.9 : view === 's' ? 3.4 * m : W + 0.9) * k, gy - 23 * k + bob, 22, [1, 0.9, 0.6], 0.5);
  return true;
};
F.all = () => Object.keys(F.KINDS).filter(k => !k.startsWith('sage_'));
})(globalThis.HH = globalThis.HH || {});

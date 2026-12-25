// Town art for Modern and Ultra (original): buildings in three styles, town props and interior
// furniture, painted into the sprite atlas like the trees and the hero. Lit from the upper left.
// timber (Saltmere): plaster and timber under coloured shingle gables. stone (Cragwell): fieldstone
// under steep slate. adobe (Palmrest): sun-baked walls, flat roofs with beam ends, striped awnings.
// A building sprite is its footprint (w tiles x 3) plus a margin; draw it at the footprint's top left.
(function (HH) {
'use strict';
const T = HH.hdtown = {};
T.ROOFS = { blue: '#3f6fb0', red: '#b0483a', green: '#6a8a3a', slate: '#55606e', moss: '#5a6a52', clay: '#c27a4a' };
T.WALLS = { timber: '#e8dcc0', stone: '#a49c8e', adobe: '#d8a874' };
T.AWNINGS = { red: ['#c8483a', '#f2ead8'], teal: ['#2e8a86', '#f2ead8'], gold: ['#d8a030', '#f6eedc'] };
T.MARGIN = 4;
const painted = {};
const PH = () => HH.hdpaint;

function building(g, style, kind, roofCol, awn, ultra) {
  const { hex, css, lit, dim, orb, rrect, vgrad } = PH().h;
  const M = T.MARGIN, w = ({ inn: 4 })[kind] * 16 || 48, x = M, y = M;
  const wall = T.WALLS[style], R = HH.rng((w * 31 + style.length * 7 + kind.length) | 0);
  const grad = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const shade = (c, f) => css(f > 0 ? lit(hex(c), f) : dim(hex(c), -f));
  // the shadow it casts (down and to the right)
  g.save(); g.fillStyle = 'rgba(10,20,10,.3)'; g.filter = 'blur(1.6px)'; g.beginPath(); g.ellipse(x + w / 2 + 3, y + 47, w / 2 + 2, 4, 0, 0, 7); g.fill(); g.restore();
  const wy = style === 'adobe' ? y + 17 : y + 26, wh = y + 48 - wy;
  // ---- walls ----
  g.fillStyle = grad(x, wy, x + w, wy + wh, [[0, shade(wall, 0.14)], [1, shade(wall, -0.2)]]); rrect(g, x + 1, wy, w - 2, wh, style === 'adobe' ? 2 : 0.6); g.fill();
  if (style === 'timber') {
    g.fillStyle = shade(wall, -0.58);
    for (let px = x + 1; px < x + w - 2; px += (w - 3) / (kind === 'inn' ? 4 : 3)) g.fillRect(px, wy, 1.4, wh);
    g.fillRect(x + w - 2.4, wy, 1.4, wh); g.fillRect(x + 1, wy + 9, w - 2, 1.2);
  } else if (style === 'stone') {
    for (let yy = wy + 1, row = 0; yy < wy + wh - 1; yy += 3.6, row++) for (let xx = x + 1 + (row % 2) * 2.5; xx < x + w - 2; ) {
      const sw = 3.4 + R() * 2.6, c = mixStone(R);
      g.fillStyle = css(c); rrect(g, xx + 0.3, yy + 0.3, Math.min(sw, x + w - 1.5 - xx), 3.1, 1); g.fill();
      g.fillStyle = 'rgba(255,255,240,.25)'; g.fillRect(xx + 0.8, yy + 0.5, Math.min(sw, x + w - 2 - xx) - 1, 0.5);
      xx += sw + 0.4;
    }
  } else {
    g.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { g.fillStyle = R() < 0.5 ? shade(wall, 0.3) : shade(wall, -0.3); g.fillRect(x + 2 + R() * (w - 4), wy + 2 + R() * (wh - 4), 0.8, 0.4); } g.globalAlpha = 1;
  }
  g.fillStyle = grad(0, wy, 0, wy + 5, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(x + 1, wy, w - 2, 5);
  // ---- door ----
  const dw = kind === 'inn' ? 12 : 10, dx = x + w / 2 - dw / 2, dy = y + 35;
  g.fillStyle = '#2a180c'; g.beginPath(); g.moveTo(dx - 0.8, y + 48); g.lineTo(dx - 0.8, dy + 4); g.quadraticCurveTo(dx + dw / 2, dy - 2.6, dx + dw + 0.8, dy + 4); g.lineTo(dx + dw + 0.8, y + 48); g.fill();
  g.fillStyle = grad(dx, 0, dx + dw, 0, [[0, '#7c5232'], [1, '#4a2c16']]); g.beginPath(); g.moveTo(dx + 0.5, y + 48); g.lineTo(dx + 0.5, dy + 4.4); g.quadraticCurveTo(dx + dw / 2, dy - 1, dx + dw - 0.5, dy + 4.4); g.lineTo(dx + dw - 0.5, y + 48); g.fill();
  g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 1; i < 3; i++) g.fillRect(dx + dw * i / 3 - 0.3, dy + 3, 0.6, 48 - 35 - 3);
  orb(g, dx + dw - 2.2, dy + 8, 0.8, 0.8, '#f0d070', { hi: 0.7 });
  if (style === 'stone') { g.fillStyle = '#6a6458'; g.fillRect(dx - 2, y + 46.6, dw + 4, 1.4); }
  // ---- windows ----
  const wyy = style === 'adobe' ? y + 28 : y + 31;
  const wins = kind === 'inn' ? [x + 6, x + 17, x + w - 26, x + w - 15] : kind === 'smithy' ? [x + 5] : [x + 5, x + w - 14];
  for (const wx of wins) {
    if (style === 'adobe') { g.fillStyle = '#3a2416'; rrect(g, wx - 0.5, wyy - 0.5, 10, 9, 3); g.fill(); }
    else { g.fillStyle = '#2a180c'; g.fillRect(wx - 0.5, wyy - 0.5, 10, 9); }
    g.fillStyle = ultra ? grad(wx, wyy, wx, wyy + 8, [[0, '#ffe9a8'], [1, '#e8a040']]) : '#f2d880'; g.fillRect(wx + 0.5, wyy + 0.5, 8, 7);
    g.fillStyle = '#2a180c'; g.fillRect(wx + 4, wyy + 0.5, 1, 7); g.fillRect(wx + 0.5, wyy + 3.5, 8, 0.9);
    if (style === 'timber') { g.fillStyle = shade(wall, -0.5); g.fillRect(wx - 1.5, wyy + 8.5, 12, 1.4); }
    if (style === 'stone') { g.fillStyle = '#7a7266'; g.fillRect(wx - 1.2, wyy - 1.8, 11.4, 1.6); }
    if (style === 'timber') { g.fillStyle = '#4a8a3a'; for (let i = 0; i < 5; i++) orb(g, wx + 1 + i * 1.8, wyy + 9.4, 1.1, 0.9, i % 2 ? '#e06060' : '#4a9a3a', { hi: 0.4 }); }
  }
  // ---- the smithy's open forge ----
  if (kind === 'smithy') {
    const fx = x + w - 18;
    g.fillStyle = '#1a120c'; rrect(g, fx, y + 31, 14, 17, 2); g.fill();
    const q = g.createRadialGradient(fx + 7, y + 43, 0.5, fx + 7, y + 43, 7); q.addColorStop(0, '#fff2a0'); q.addColorStop(0.35, '#ff9a30'); q.addColorStop(1, 'rgba(160,40,10,0)'); g.fillStyle = q; g.fillRect(fx, y + 33, 14, 15);
    g.fillStyle = '#4a4440'; g.fillRect(fx - 1, y + 30, 16, 1.6);
  }
  // ---- roof ----
  if (style === 'adobe') {
    g.fillStyle = grad(x, y + 6, x, y + 18, [[0, shade(wall, 0.2)], [1, shade(wall, -0.1)]]); rrect(g, x + 0.5, y + 6, w - 1, 12, 2); g.fill();
    g.fillStyle = shade(wall, -0.3); g.fillRect(x + 2, y + 8.4, w - 4, 7.6); g.fillStyle = grad(x, y + 8, x, y + 16, [[0, shade(roofCol, -0.1)], [1, shade(roofCol, -0.35)]]); g.fillRect(x + 2.5, y + 9, w - 5, 6.6);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 1, y + 6.4, w - 2, 0.8);
    for (let bx = x + 5; bx < x + w - 4; bx += 9) { g.fillStyle = '#5a3a22'; rrect(g, bx, y + 17.4, 2.4, 2.6, 0.8); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(bx + 0.2, y + 20, 2, 1.6); }
  } else {
    const steep = style === 'stone', ry = y + (steep ? 0 : 2), rh = steep ? 28 : 26, over = steep ? 1.2 : 2.5;
    g.fillStyle = shade(roofCol, -0.62); g.beginPath(); g.moveTo(x - over, ry + rh + 0.5); g.lineTo(x + w / 2, ry - 0.8); g.lineTo(x + w + over, ry + rh + 0.5); g.fill();
    g.fillStyle = grad(x, ry, x + w * 0.5, ry + rh, [[0, shade(roofCol, 0.22)], [1, shade(roofCol, -0.05)]]); g.beginPath(); g.moveTo(x - over + 1.3, ry + rh - 0.6); g.lineTo(x + w / 2, ry + 0.8); g.lineTo(x + w / 2, ry + rh - 0.6); g.fill();
    g.fillStyle = grad(x + w / 2, ry, x + w, ry + rh, [[0, shade(roofCol, -0.22)], [1, shade(roofCol, -0.44)]]); g.beginPath(); g.moveTo(x + w / 2, ry + 0.8); g.lineTo(x + w + over - 1.3, ry + rh - 0.6); g.lineTo(x + w / 2, ry + rh - 0.6); g.fill();
    const step = steep ? 2.6 : (ultra ? 3.2 : 4.4);
    for (let yy = ry + 4; yy < ry + rh - 1; yy += step) {
      const half = (yy - ry) / rh * (w / 2 + over - 1.3);
      g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + w / 2 - half, yy, half * 2, steep ? 0.5 : 0.7);
      if (ultra || steep) for (let xx = x + w / 2 - half + ((yy * 7) % 4); xx < x + w / 2 + half - 1; xx += steep ? 3 : 4) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(xx, yy - step + 0.6, 0.45, step - 0.6); }
    }
    if (steep) { g.globalAlpha = 0.35; for (let i = 0; i < 18; i++) { const yy = ry + 6 + R() * (rh - 8), half = (yy - ry) / rh * (w / 2); g.fillStyle = R() < 0.5 ? '#8a9a6a' : '#7a8494'; g.fillRect(x + w / 2 - half + R() * half * 2, yy, 2, 0.8); } g.globalAlpha = 1; }
    g.fillStyle = grad(0, ry + rh - 4, 0, ry + rh, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); g.fillRect(x - over + 1, ry + rh - 4, w + over * 2 - 2, 3.4);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + w / 2 - 0.5, ry + 1, 1, rh - 2);
    // chimney
    const cx0 = x + w * 0.7, cy0 = ry + 3;
    g.fillStyle = grad(cx0, 0, cx0 + 5, 0, [[0, steep ? '#8a8478' : '#8a7a72'], [1, '#4a3e3a']]); g.fillRect(cx0, cy0, 5, 10); g.fillStyle = '#3a302c'; g.fillRect(cx0 - 0.6, cy0 - 1, 6.2, 1.6);
  }
  // ---- awning (adobe) and signs ----
  if (awn) {
    const ay = y + 19, [c0, c1] = T.AWNINGS[awn];
    for (let i = 0, sx = x + 2; sx < x + w - 2; i++, sx += 4) {
      g.fillStyle = grad(0, ay, 0, ay + 8, [[0, i % 2 ? c1 : c0], [1, shade(i % 2 ? c1 : c0, -0.25)]]); g.beginPath(); g.moveTo(sx, ay); g.lineTo(sx + 4, ay); g.lineTo(sx + 4, ay + 6.5); g.quadraticCurveTo(sx + 2, ay + 8.6, sx, ay + 6.5); g.fill();
    }
    g.fillStyle = '#5a3a22'; g.fillRect(x + 1.5, ay - 0.6, w - 3, 1.2);
    g.save(); g.fillStyle = 'rgba(0,0,0,.22)'; g.filter = 'blur(1px)'; g.fillRect(x + 2, ay + 8, w - 4, 3); g.restore();
  }
  if (kind !== 'house') {
    const sx = x + w / 2 - 5.5, sy = style === 'adobe' ? y + 25.5 : y + 24.5; // hung from the eave over the door
    g.fillStyle = '#2a180c'; g.fillRect(sx + 5, sy - 3, 1.2, 3); g.fillRect(sx - 0.5, sy - 0.5, 12, 10);
    g.fillStyle = grad(sx, sy, sx, sy + 9, [[0, '#ddb878'], [1, '#a07a44']]); g.fillRect(sx + 0.5, sy + 0.5, 10, 8);
    const ink = '#2a180c', cx = sx + 5.5, cy = sy + 4.5;
    g.fillStyle = ink;
    if (kind === 'inn') { g.fillRect(cx - 3, cy - 2.4, 5, 5.4); g.fillRect(cx + 2, cy - 1.2, 1.8, 3); g.fillStyle = '#f0e0a0'; g.fillRect(cx - 2, cy - 1.4, 3, 3.6); }
    else if (kind === 'shop') { g.beginPath(); g.moveTo(cx - 4, cy + 3); g.lineTo(cx, cy - 3); g.lineTo(cx + 4, cy + 3); g.fill(); g.fillStyle = '#f4d070'; g.beginPath(); g.moveTo(cx - 2.6, cy + 2.2); g.lineTo(cx, cy - 1.6); g.lineTo(cx + 2.6, cy + 2.2); g.fill(); }
    else { g.fillRect(cx - 4, cy - 2, 8, 2); g.fillRect(cx - 1, cy, 2, 2); g.fillRect(cx - 3, cy + 2, 6, 1.2); }
  }
}
function mixStone(R) { const k = R(); const b = [[150, 142, 128], [128, 122, 112], [168, 158, 140], [138, 132, 124]][(R() * 4) | 0]; return b.map(v => v * (0.9 + k * 0.2)); }

// The sprite for one building (painted the first time it is wanted).
T.want = function (style, kind, roof, awn, ultra) {
  const P = PH(), key = 'hb_' + style + '_' + kind + '_' + roof + '_' + (awn || '') + (ultra ? '_u' : '');
  if (!P.S[key]) { const w = (kind === 'inn' ? 64 : 48) + T.MARGIN * 2; P.add(key, w, 48 + T.MARGIN, T.MARGIN, T.MARGIN, (g) => building(g, style, kind, T.ROOFS[roof] || roof, awn, ultra)); }
  return key;
};

// ---------- props and furniture ----------
T.paintProps = function () {
  if (painted.props) return; painted.props = 1;
  const P = PH(), { hex, css, lit, dim, orb, rrect, vgrad } = P.h;
  const grad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  P.add('ht_well', 18, 24, 1, 2, (g) => {
    const x = 1, y = 6;
    g.fillStyle = '#3a3a40'; g.beginPath(); g.ellipse(x + 8, y + 12, 8, 4.5, 0, 0, 7); g.fill();
    g.fillStyle = grad(g, x, y + 8, x + 16, y + 16, [[0, '#b8b8c0'], [1, '#6a6a74']]); g.beginPath(); g.ellipse(x + 8, y + 11, 7.2, 4, 0, 0, 7); g.fill();
    g.fillStyle = grad(g, x, y + 9, x, y + 13, [[0, '#2a5a8a'], [1, '#0e2440']]); g.beginPath(); g.ellipse(x + 8, y + 10.6, 5, 2.4, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 6, y + 9.6, 3, 0.5);
    g.fillStyle = '#5a3a20'; g.fillRect(x + 1.5, y - 1, 1.4, 11); g.fillRect(x + 13.1, y - 1, 1.4, 11); g.fillStyle = '#4a2c16'; g.fillRect(x + 2, y + 1.5, 12, 1);
    g.fillStyle = grad(g, x, y - 5, x, y + 1, [[0, '#c04a36'], [1, '#7a2a1e']]); g.beginPath(); g.moveTo(x - 1, y + 0.5); g.lineTo(x + 8, y - 5); g.lineTo(x + 17, y + 0.5); g.fill();
    g.fillStyle = '#6a4a2a'; g.fillRect(x + 7.4, y + 1.5, 1.2, 4); orb(g, x + 8, y + 6.4, 1.1, 1.2, '#8a6a3a', { hi: 0.3 });
  });
  P.add('ht_board', 18, 18, 1, 2, (g) => {
    const x = 1, y = 3;
    g.fillStyle = '#4a2c16'; g.fillRect(x + 2, y + 4, 1.8, 11); g.fillRect(x + 12.2, y + 4, 1.8, 11);
    g.fillStyle = '#2a180c'; g.fillRect(x - 0.5, y - 1.5, 17, 11); g.fillStyle = grad(g, x, y, x, y + 9, [[0, '#b07a48'], [1, '#7a4e2a']]); g.fillRect(x + 0.5, y - 0.5, 15, 9);
    g.save(); g.translate(x + 4, y + 3.5); g.rotate(-0.08); g.fillStyle = '#f2ead4'; g.fillRect(-2.5, -3, 5, 6); g.fillStyle = 'rgba(60,40,30,.5)'; for (let i = 0; i < 3; i++) g.fillRect(-1.8, -1.6 + i * 1.4, 3.6, 0.4); g.restore();
    g.save(); g.translate(x + 9.5, y + 4); g.rotate(0.05); g.fillStyle = '#f4e6c0'; g.fillRect(-2.8, -3.8, 5.6, 7.4); g.fillStyle = '#c03828'; g.fillRect(-2.2, -3.2, 4.4, 1.2); g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(0, 0.6, 1.5, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#f2ead4'; g.fillRect(x + 12.4, y + 1, 2.4, 3); g.fillStyle = '#d04030'; g.beginPath(); g.arc(x + 4, y + 0.6, 0.6, 0, 7); g.arc(x + 9.5, y + 0.4, 0.6, 0, 7); g.fill();
  });
  P.add('ht_post', 28, 18, 2, 2, (g) => {
    const x = 4, y = 3;
    g.fillStyle = '#4a2c16'; g.fillRect(x + 9, y + 4, 2, 11);
    g.fillStyle = '#2a180c'; g.beginPath(); g.moveTo(x - 3, y + 3); g.lineTo(x, y - 0.5); g.lineTo(x + 22, y - 0.5); g.lineTo(x + 22, y + 6.5); g.lineTo(x, y + 6.5); g.fill();
    g.fillStyle = grad(g, 0, y, 0, y + 6, [[0, '#d8b070'], [1, '#a07a44']]); g.beginPath(); g.moveTo(x - 1.6, y + 3); g.lineTo(x + 0.6, y + 0.5); g.lineTo(x + 21, y + 0.5); g.lineTo(x + 21, y + 5.5); g.lineTo(x + 0.6, y + 5.5); g.fill();
    g.fillStyle = 'rgba(42,24,12,.55)'; for (let i = 0; i < 6; i++) g.fillRect(x + 2.5 + i * 3, y + 2.2, 2, 1.6);
  });
  P.add('ht_fence', 16, 10, 0, 2, (g) => { for (const fx of [1, 9]) { g.fillStyle = grad(g, fx, 0, fx + 2, 0, [[0, '#8a6a42'], [1, '#5a3e22']]); g.fillRect(fx, 1, 1.8, 8); } g.fillStyle = '#7a5a36'; g.fillRect(0, 2.6, 16, 1.2); g.fillRect(0, 5.8, 16, 1.2); g.fillStyle = 'rgba(255,240,210,.3)'; g.fillRect(0, 2.6, 16, 0.4); g.fillRect(0, 5.8, 16, 0.4); });
  P.add('ht_palm', 40, 46, 20, 44, (g) => {
    for (let i = 0; i < 26; i++) { const t = i / 26, x = 20 + Math.sin(t * 2.2) * 3, y = 44 - i * 1.25; g.fillStyle = i % 2 ? '#8a6a42' : '#6e5232'; g.beginPath(); g.ellipse(x, y, 1.7 - t * 0.4, 0.9, 0, 0, 7); g.fill(); }
    const top = [22.5, 12];
    for (const [a, l] of [[3.5, 17], [-0.35, 17], [4.3, 13], [-1.1, 13], [2.7, 14], [0.45, 14], [5.0, 9], [-1.7, 9]]) {
      const pts = []; for (let i = 0; i <= 10; i++) { const s = i / 10 * l; pts.push([top[0] + Math.cos(a) * s, top[1] + Math.sin(a) * s * 0.6 + s * s / (l * 1.5)]); }
      g.strokeStyle = '#2f6a2a'; g.lineWidth = 0.6; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
      for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i], wid = (1 - i / pts.length) * 2.6 + 0.6; for (const sgn of [-1, 1]) { g.fillStyle = i % 2 ? '#4a9a3e' : '#3a7e34'; g.beginPath(); g.ellipse(px + sgn * 0.6, py + wid * 0.6, 0.6, wid, a + sgn * 0.7, 0, 7); g.fill(); } }
    }
    for (const [dx, dy] of [[-1.4, 1.4], [1.4, 1.6], [0, 2.4]]) orb(g, top[0] + dx, top[1] + dy, 1.4, 1.4, '#6a4a2a', { hi: 0.4 });
  });
  P.add('ht_barrel', 14, 16, 7, 15, (g) => { orb(g, 7, 9, 5.6, 6.4, '#8a5a32', { hi: 0.25, lo: 0.4 }); g.fillStyle = '#3a3a40'; g.fillRect(1.6, 5, 10.8, 1); g.fillRect(1.4, 12, 11.2, 1); g.fillStyle = grad(g, 0, 2, 0, 5, [[0, '#a8784a'], [1, '#6a4426']]); g.beginPath(); g.ellipse(7, 3.6, 4.6, 1.8, 0, 0, 7); g.fill(); });
  P.add('ht_crate', 16, 16, 8, 15, (g) => { g.fillStyle = grad(g, 1, 3, 15, 15, [[0, '#c09058'], [1, '#7a5430']]); g.fillRect(1.5, 3, 13, 12); g.strokeStyle = '#5a3a1e'; g.lineWidth = 0.8; g.strokeRect(2, 3.5, 12, 11); g.beginPath(); g.moveTo(2.4, 4); g.lineTo(13.6, 14); g.moveTo(13.6, 4); g.lineTo(2.4, 14); g.stroke(); g.fillStyle = 'rgba(255,240,210,.3)'; g.fillRect(1.5, 3, 13, 0.7); });
  // interiors: a plank floor tile, a timber wall tile and the furniture
  P.add('ht_plank', 16, 16, 0, 0, (g) => { const R = HH.rng(55); for (let r = 0; r < 4; r++) { const base = [168, 116, 70].map(v => v * (0.9 + R() * 0.16)); g.fillStyle = grad(g, 0, r * 4, 0, r * 4 + 4, [[0, css(lit(base, 0.12))], [1, css(dim(base, 0.12))]]); g.fillRect(0, r * 4, 16, 4); g.fillStyle = 'rgba(40,20,10,.55)'; g.fillRect(0, r * 4 + 3.6, 16, 0.4); const sx = (r * 5 + 3) % 16; g.fillRect(sx, r * 4, 0.4, 3.6); g.fillStyle = 'rgba(60,30,10,.25)'; for (let i = 0; i < 3; i++) g.fillRect(R() * 16, r * 4 + 1 + R() * 2, 3 + R() * 3, 0.25); } });
  P.add('ht_wallwood', 16, 16, 0, 0, (g) => { g.fillStyle = grad(g, 0, 0, 0, 16, [[0, '#6a4426'], [1, '#4a2c16']]); g.fillRect(0, 0, 16, 16); g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < 16; x += 4) g.fillRect(x, 0, 0.5, 13); g.fillStyle = '#3a2210'; g.fillRect(0, 13, 16, 1.2); g.fillStyle = '#8a5e36'; g.fillRect(0, 14.2, 16, 1.8); });
  P.add('ht_bed', 18, 26, 1, 1, (g) => { g.fillStyle = '#4a2c16'; rrect(g, 1, 1, 16, 24, 2); g.fill(); g.fillStyle = grad(g, 2, 9, 16, 24, [[0, '#4a72b0'], [1, '#2a4678']]); rrect(g, 2, 9, 14, 15, 1.5); g.fill(); orb(g, 9, 5.4, 5.6, 2.8, '#f2ead8', { hi: 0.3, lo: 0.25 }); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(2.5, 9.5, 13, 1); g.fillStyle = '#e8d070'; for (let i = 0; i < 3; i++) g.fillRect(3 + i * 5, 16, 3, 0.6); });
  P.add('ht_table', 26, 18, 1, 1, (g) => { g.fillStyle = '#3a2210'; g.fillRect(3, 12, 2, 5); g.fillRect(21, 12, 2, 5); g.fillStyle = grad(g, 0, 2, 0, 12, [[0, '#b07a46'], [1, '#7a4e2a']]); rrect(g, 1, 2, 24, 10, 1.4); g.fill(); g.fillStyle = 'rgba(255,240,200,.3)'; g.fillRect(2, 2.4, 22, 0.8); orb(g, 8, 6.4, 2.4, 1.5, '#e8e0cc', { hi: 0.4 }); orb(g, 17, 7, 1.6, 2, '#c8a060', { hi: 0.5 }); orb(g, 17, 5.2, 0.9, 0.5, '#f2e8c8', { hi: 0.5 }); });
  P.add('ht_counter', 50, 18, 1, 1, (g) => { g.fillStyle = grad(g, 0, 6, 0, 16, [[0, '#8a5a32'], [1, '#5a3a1e']]); g.fillRect(1, 6, 48, 10); g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 7; x < 48; x += 8) g.fillRect(x, 7, 0.5, 9); g.fillStyle = grad(g, 0, 2, 0, 6, [[0, '#c89060'], [1, '#9a6a3e']]); g.fillRect(0, 2, 50, 4.4); g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(0, 2, 50, 0.7); });
  P.add('ht_shelf', 34, 22, 1, 1, (g) => { g.fillStyle = '#3a2210'; g.fillRect(1, 1, 32, 20); g.fillStyle = '#6a4426'; g.fillRect(2, 2, 30, 18); const R = HH.rng(8); for (const y of [7, 13, 19]) { g.fillStyle = '#8a5e36'; g.fillRect(2, y, 30, 1); } for (let row = 0; row < 3; row++) for (let x = 3; x < 30; x += 4 + R() * 2) { const c = ['#c84a3a', '#3a8a5a', '#d8b040', '#4a6ab0', '#e8e0cc'][(R() * 5) | 0], hgt = 3 + R() * 1.8; orb(g, x + 1.2, row * 6 + 7 - hgt / 2, 1.3, hgt / 2, c, { hi: 0.5 }); } });
  P.add('ht_hearth', 34, 26, 1, 1, (g) => { const R = HH.rng(9); g.fillStyle = '#3a3634'; g.fillRect(1, 1, 32, 24); for (let y = 2, row = 0; y < 24; y += 3.4, row++) for (let x = 2 + (row % 2) * 2; x < 32;) { const w = 3 + R() * 2.4; g.fillStyle = css(mixStone(R)); rrect(g, x, y, Math.min(w, 32.6 - x), 3, 0.8); g.fill(); x += w + 0.4; } g.fillStyle = '#140c08'; rrect(g, 9, 10, 16, 15, 3); g.fill(); g.fillStyle = '#5a5450'; g.fillRect(7, 8.4, 20, 1.8); });
  P.add('ht_fire', 16, 14, 8, 13, (g) => { const q = g.createRadialGradient(8, 11, 0.5, 8, 9, 7); q.addColorStop(0, '#fff6b0'); q.addColorStop(0.4, '#ffa030'); q.addColorStop(1, 'rgba(200,50,10,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(2, 13); g.quadraticCurveTo(3, 5, 8, 0.5); g.quadraticCurveTo(13, 5, 14, 13); g.fill(); g.fillStyle = '#4a2c16'; g.fillRect(3, 12, 10, 1.4); });
  P.add('ht_anvil', 22, 15, 1, 1, (g) => { g.fillStyle = grad(g, 0, 2, 0, 7, [[0, '#9aa0aa'], [1, '#4a4e58']]); g.beginPath(); g.moveTo(1, 3); g.lineTo(6, 2.4); g.lineTo(20, 2.4); g.lineTo(20, 6.6); g.lineTo(6, 6.6); g.lineTo(2, 5); g.fill(); g.fillStyle = '#3a3e46'; g.fillRect(8, 6.6, 7, 3.6); g.fillStyle = grad(g, 0, 10, 0, 14, [[0, '#5a5e68'], [1, '#2a2e36']]); g.fillRect(5, 10, 13, 3.6); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(6, 2.6, 13, 0.5); });
  P.add('ht_rug', 34, 22, 1, 1, (g) => { g.fillStyle = '#7a2a24'; rrect(g, 1, 1, 32, 20, 1.5); g.fill(); g.strokeStyle = '#e0b050'; g.lineWidth = 0.7; g.strokeRect(3, 3, 28, 16); g.fillStyle = '#2e5a6a'; g.fillRect(6, 6, 22, 10); g.fillStyle = '#e0b050'; g.beginPath(); g.moveTo(17, 7); g.lineTo(23, 11); g.lineTo(17, 15); g.lineTo(11, 11); g.fill(); });
};
// The floor and walls of a building's interior (the furniture is drawn as sprites over it). Returns
// what the room painters return (33_hd_rooms.js): the ground canvas, a water mask and the lights.
HH.hdpaint.house = function (view, room) {
  const P = PH(), PS = P.PS, { mk } = P.h;
  T.paintProps();
  const cv = mk(256 * PS, 176 * PS), g = P.roomCtx(cv);
  g.scale(PS, PS);
  const tile = (name, x, y) => { const s = P.S[name]; g.drawImage(s.pg.canvas, s.u0 * 2048, s.v0 * 2048, s.w * PS, s.h * PS, x, y, 16, 16); };
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const k = HH.world.tt(view.get(tx, ty)).k;
    tile(k === 'wallwood' ? 'ht_wallwood' : 'ht_plank', tx * 16, ty * 16);
  }
  // the back wall is two tiles tall: a beam along its top, and shadow where the walls meet the floor
  g.fillStyle = '#2a180c'; g.fillRect(0, 0, 256, 3);
  const sh = (x0, y0, x1, y1, a) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,' + a + ')'); q.addColorStop(1, 'rgba(0,0,0,0)'); return q; };
  g.fillStyle = sh(0, 32, 0, 42, 0.45); g.fillRect(16, 32, 224, 10);
  g.fillStyle = sh(16, 0, 24, 0, 0.4); g.fillRect(16, 32, 8, 112);
  g.fillStyle = sh(240, 0, 232, 0, 0.4); g.fillRect(232, 32, 8, 112);
  // daylight through the doorway
  const q = g.createLinearGradient(0, 176, 0, 140); q.addColorStop(0, 'rgba(255,240,200,0.45)'); q.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = q; g.fillRect(112, 140, 32, 36);
  const mask = new Uint8Array(176);
  const out = { canvas: cv, mask: P.smoothMask ? P.smoothMask(mask) : { data: mask, w: 16, h: 11 }, lights: [], convs: [], flames: [], glows: [], trees: [], bushes: [], tufts: [] };
  for (const d of room.deco || []) if (d.fire) out.lights.push({ x: d.cx, y: d.by - 6, r: 110, c: [1, 0.72, 0.42], k: 1.3, flick: 1 });
  out.lights.push({ x: 128, y: 184, r: 70, c: [1, 0.95, 0.82], k: 1 });
  out.water = { deep: [0.1, 0.2, 0.35], shallow: [0.2, 0.4, 0.5] };
  out.ambient = [0.6, 0.52, 0.46];
  return out;
};
T.paintAll = function (ultra) {
  T.paintProps();
  const list = [];
  for (const [style, roofs, awn] of [['timber', ['blue', 'red', 'green'], null], ['stone', ['slate', 'moss'], null], ['adobe', ['clay'], 'red']])
    for (const kind of ['house', 'inn', 'shop', 'smithy']) for (const roof of roofs) list.push(T.want(style, kind, roof, awn, ultra));
  return list;
};
})(globalThis.HH = globalThis.HH || {});

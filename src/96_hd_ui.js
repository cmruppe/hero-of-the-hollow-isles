// Modern renderer, part 4: the HUD panel and the title screen, drawn with vector shapes on the
// high-resolution 2D canvas. Classic mode keeps the pixel versions.
(function (HH) {
'use strict';
const G = HH.gfx;

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function glass(ctx, x, y, w, h, r) {
  rr(ctx, x, y, w, h, r);
  const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.09)'); gr.addColorStop(1, 'rgba(255,255,255,0.02)');
  ctx.fillStyle = gr; ctx.fill();
  ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(156,240,216,0.35)'; ctx.stroke();
}
HH.hdui = { rr, glass };
const ultra = () => !!(HH.hd && HH.hd.ultra && HH.hd.ultra());
// Ultra: gilded corner brackets and an inner bevel on a glass panel
function gild(ctx, x, y, w, h) {
  ctx.save();
  const gr = ctx.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(0.5, '#d9a441'); gr.addColorStop(1, '#8a5a1c');
  ctx.strokeStyle = gr; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
  const c = Math.min(6, w * 0.25);
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + sx * 0.4, cy + sy * c); ctx.lineTo(cx + sx * 0.4, cy + sy * 0.4); ctx.lineTo(cx + sx * c, cy + sy * 0.4); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(cx + sx * 1.6, cy + sy * 1.6, 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x + 3, y + 1.2); ctx.lineTo(x + w - 3, y + 1.2); ctx.stroke();
  ctx.restore();
}
// Ultra: a cut gem for the A and B badges
function gem(ctx, x, y, r, col) {
  ctx.save();
  // a soft halo (a plain gradient: blur and additive modes can make the browser re-back the canvas)
  const hal = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2); hal.addColorStop(0, col); hal.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.45; ctx.fillStyle = hal; ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); ctx.globalAlpha = 1;
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0.2, x, y, r * 1.1); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(20,20,40,0.9)');
  ctx.fillStyle = gr; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,190,0.9)'; ctx.lineWidth = 0.5; ctx.stroke();
  ctx.restore();
}
// Gradient-heavy Ultra layers are painted once into small images and copied after that: the HUD is
// redrawn often, and big gradient fills are slow to rasterise on some GPUs.
const cache = {};
function cached(key, w, h, paint) {
  const R = G.R, k = key + '@' + R;
  if (!cache[k]) { const c = document.createElement('canvas'); c.width = Math.ceil(w * R); c.height = Math.ceil(h * R); const g = c.getContext('2d'); g.scale(R, R); paint(g); cache[k] = c; }
  return cache[k];
}
// Ultra: soft glow under each filled heart; it throbs when health is low
function heartGlow(ctx, x, y, perRow) {
  const s = HH.game.s, n = s.maxHp / 16, low = s.hp <= 16;
  const pulse = low ? 0.5 + 0.5 * Math.sin(HH.frame * 0.25) : 0.35;
  const img = cached('heart', 16, 16, (g) => { const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, 'rgba(255,70,90,1)'); gr.addColorStop(1, 'rgba(255,70,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 16); });
  ctx.save();
  ctx.globalAlpha = Math.min(1, 0.45 * pulse + (low ? 0.15 : 0));
  for (let i = 0; i < n; i++) {
    const v = HH.clamp(s.hp - i * 16, 0, 16); if (!v) continue;
    const hx = x + (i % perRow) * 8 + 3.5, hy = y + Math.floor(i / perRow) * 9 + 3.5, r = low ? 5 + pulse * 3 : 5;
    ctx.drawImage(img, hx - r, hy - r, r * 2, r * 2);
  }
  ctx.restore();
}

// ---------- HUD ----------
function installHud() {
  const Gm = HH.game;
  if (!Gm || !Gm.drawHud) return;
  const hud0 = Gm.drawHud;
  Gm.drawHud = function (ctx) {
    if (G.R <= 1) return hud0.call(this, ctx);
    const s = Gm.s;
    ctx.save();
    const gr = ctx.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#1c2038'); gr.addColorStop(1, '#0c0d18');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 64);
    const ln = ctx.createLinearGradient(0, 0, 256, 0); ln.addColorStop(0, 'rgba(156,240,216,0)'); ln.addColorStop(0.5, 'rgba(156,240,216,0.45)'); ln.addColorStop(1, 'rgba(156,240,216,0)');
    ctx.fillStyle = ln; ctx.fillRect(0, 63.3, 256, 0.7);
    const U = ultra();
    if (U) {
      // faint star-dust and a cool glow behind the panels (painted once)
      ctx.drawImage(cached('hudbg', 256, 64, (g) => {
        const R = HH.rng(77);
        for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(200,220,255,${0.08 + R() * 0.22})`; const r = 0.2 + R() * 0.4; g.fillRect(R() * 256, R() * 62, r, r); }
        const hg = g.createRadialGradient(128, 70, 4, 128, 70, 150); hg.addColorStop(0, 'rgba(120,160,255,0.12)'); hg.addColorStop(1, 'rgba(120,160,255,0)'); g.fillStyle = hg; g.fillRect(0, 0, 256, 64);
      }), 0, 0, 256, 64);
    }
    glass(ctx, 8, 9, 72, 42, 4);
    if (U) gild(ctx, 8, 9, 72, 42);
    ctx.save(); rr(ctx, 11, 13, 66, 34, 2); ctx.clip(); Gm.drawMinimap(ctx, 12, 14); ctx.restore();
    // counters
    glass(ctx, 82, 7, 46, 46, 4);
    if (U) gild(ctx, 82, 7, 46, 46);
    G.draw(ctx, 'shell', 84, 10, 'shell'); G.text(ctx, 'X' + String(s.shells).padStart(3, '0'), 99, 14, 'w');
    G.draw(ctx, 'key', 84, 24, 'key'); G.text(ctx, 'X' + String(Gm.keyCount ? Gm.keyCount() : 0).padStart(2, '0'), 99, 28, 'w');
    G.draw(ctx, 'bomb', 84, 38, 'blue'); G.text(ctx, 'X' + String(s.bombs).padStart(2, '0'), 99, 42, 'w');
    // item slots
    const slot = (x, label, item, col) => {
      glass(ctx, x, 13, 22, 32, 4);
      if (U) gild(ctx, x, 13, 22, 32);
      const key = Gm.slotKey && Gm.slotKey(label);
      if (key) { // on the keyboard: the key's name in a small cap of the slot's colour
        ctx.font = '800 5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        const w = Math.max(9, ctx.measureText(key).width + 4);
        rr(ctx, x + 11 - w / 2, 6.5, w, 8, 2); ctx.fillStyle = 'rgba(12,13,24,0.92)'; ctx.fill(); ctx.lineWidth = 0.6; ctx.strokeStyle = col; ctx.stroke();
        ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(key, x + 11, 10.7);
      } else {
        if (U) gem(ctx, x + 11, 11, 5.4, col); else { rr(ctx, x + 6.5, 6.5, 9, 9, 4.5); ctx.fillStyle = col; ctx.fill(); }
        ctx.fillStyle = '#0c0d18'; ctx.font = '800 6.4px "Trebuchet MS", "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, x + 11, 11.2);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (item && HH.items) HH.items.drawIcon(ctx, item, x + 3, 22);
    };
    slot(134, 'B', s.bSel, '#e2b4f4');
    Gm.drawAmmo(ctx, 134);
    slot(160, 'A', s.items.sword ? 'sword' + s.items.sword : null, '#9cf0d8');
    G.text(ctx, Gm.areaLabel ? Gm.areaLabel() : '', 190, 10, 'g1');
    if (U) heartGlow(ctx, 190, 26, 8);
    Gm.drawHearts(ctx, 190, 26, 8);
    ctx.restore();
  };
}

// ---------- title ----------
function installTitle() {
  const T = HH.states && HH.states.title;
  if (!T) return;
  const r0 = T.render, u0 = T.update;
  // the title waits (a progress bar in place of the prompt) until the art is painted
  T.update = function () {
    if (HH.hd && !HH.hd.prepStep(12)) { this.t++; this.painting = true; return; }
    this.painting = false;
    return u0.call(this);
  };
  T.render = function () {
    if (G.R <= 1) return r0.call(this);
    const ctx = G.ctx, h = HH.hudH + 176, t = this.t / 60, hz = Math.round(h * 0.56);
    ctx.save();
    // sky
    let gr = ctx.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, '#1b2a5c'); gr.addColorStop(0.55, '#5a6fa8'); gr.addColorStop(0.85, '#f0a982'); gr.addColorStop(1, '#ffd9a0');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, hz);
    // sun and its halo: setting, its centre just under the horizon, so the sea (drawn next) hides
    // its lower part and it sits on the water instead of hovering over it
    const sx = 186, sy = hz + 2;
    gr = ctx.createRadialGradient(sx, sy, 2, sx, sy, 90); gr.addColorStop(0, 'rgba(255,240,200,0.9)'); gr.addColorStop(0.2, 'rgba(255,210,150,0.45)'); gr.addColorStop(1, 'rgba(255,190,140,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, hz);
    ctx.fillStyle = '#fff3d0'; ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2); ctx.fill();
    const U = ultra();
    if (U) {
      // twinkling stars high in the sky, and slow light rays fanning from the sun
      const R = HH.rng(31);
      for (let i = 0; i < 40; i++) { const x = R() * 256, y = R() * hz * 0.45, ph = R() * 6.28, a = (0.15 + 0.6 * R()) * (1 - y / (hz * 0.45)) * (0.55 + 0.45 * Math.sin(t * (1 + R() * 2) + ph)); ctx.fillStyle = `rgba(255,250,235,${a})`; ctx.fillRect(x, y, 0.7, 0.7); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const a0 = Math.PI + 0.12 + i * 0.33 + Math.sin(t * 0.15 + i) * 0.05, a1 = a0 + 0.09 + (i % 3) * 0.03, L = 200;
        const rg = ctx.createRadialGradient(sx, sy, 10, sx, sy, L); rg.addColorStop(0, `rgba(255,225,170,${0.11 + 0.05 * Math.sin(t * 0.7 + i * 1.3)})`); rg.addColorStop(1, 'rgba(255,225,170,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a0) * L, sy + Math.sin(a0) * L); ctx.lineTo(sx + Math.cos(a1) * L, sy + Math.sin(a1) * L); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // drifting clouds
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 71 + t * (3 + i)) % 320) - 32, cy = 18 + i * 13 + (i & 1) * 6;
      ctx.fillStyle = `rgba(255,${226 - i * 8},${210 - i * 12},${0.32 - i * 0.03})`;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 9, cy + (k & 1) * 2, 12 - k, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // sea
    gr = ctx.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, '#3e78a6'); gr.addColorStop(0.4, '#1d4f7e'); gr.addColorStop(1, '#0d2546');
    ctx.fillStyle = gr; ctx.fillRect(0, hz, 256, h - hz);
    // the sun's path on the water
    for (let i = 0; i < 26; i++) {
      const y = hz + 2 + i * i * 0.22 + i * 1.2; if (y > h) break;
      const w = 6 + i * 1.6, fl = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      ctx.fillStyle = `rgba(255,228,170,${(0.55 - i * 0.018) * fl})`;
      ctx.fillRect(sx - w / 2 + Math.sin(t * 2 + i) * 3, y, w, 0.9 + i * 0.05);
    }
    for (let i = 0; i < 40; i++) {
      const y = hz + 4 + ((i * 37) % (h - hz - 4)), x = (i * 53 + t * 8 * ((i & 1) ? 1 : -1)) % 256;
      ctx.fillStyle = `rgba(200,230,255,${0.12 + 0.1 * Math.sin(t * 2 + i)})`; ctx.fillRect((x + 256) % 256, y, 6 + (i % 4) * 3, 0.6);
    }
    // islands: layered hills with round trees, lit from the sun
    const island = (x, w, hgt, c0, c1, seed) => {
      const base = hz + 1;
      gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, base);
      ctx.bezierCurveTo(x + w * 0.2, base - hgt, x + w * 0.6, base - hgt * 1.15, x + w, base); ctx.fill();
      const R = HH.rng(seed);
      for (let i = 0; i < 7; i++) {
        const u = 0.15 + R() * 0.7, tx = x + w * u, ty = base - hgt * Math.sin(Math.PI * u) * 0.95, r = 3 + R() * 3;
        ctx.fillStyle = c0; ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(tx + r * 0.3, ty - r * 0.25, r * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,230,180,0.18)'; ctx.fillRect(x + 2, base, w - 4, 1);
    };
    island(-6, 92, 26, '#163a34', '#2f6a4c', 5);
    island(70, 40, 12, '#1d3f3c', '#3d6a58', 9);
    island(214, 60, 18, '#18332f', '#2b5a48', 13);
    if (U) {
      // surf along the shores and seabirds gliding across
      for (const [x0, w] of [[-6, 92], [70, 40], [214, 60]]) for (let i = 0; i < 5; i++) {
        const u = (i + 0.5) / 5, x = x0 + w * u, ph = t * 1.6 + i * 1.9 + x0;
        ctx.fillStyle = `rgba(235,250,255,${0.25 + 0.25 * Math.sin(ph)})`; ctx.fillRect(x - 3 - Math.sin(ph) * 1.5, hz + 1.6 + (i & 1) * 0.6, 6 + Math.sin(ph) * 3, 0.6);
      }
      ctx.strokeStyle = 'rgba(30,30,50,0.75)'; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const bx = ((t * (9 + i * 2.5) + i * 83) % 300) - 22, by = 28 + i * 9 + Math.sin(t * 0.8 + i) * 3, f = Math.sin(t * (5 + i) + i) * 1.6, k = 1 - i * 0.15;
        ctx.beginPath(); ctx.moveTo(bx - 3.4 * k, by - f * k); ctx.quadraticCurveTo(bx - 1.6 * k, by - 1.6 * k, bx, by); ctx.quadraticCurveTo(bx + 1.6 * k, by - 1.6 * k, bx + 3.4 * k, by - f * k); ctx.stroke();
      }
    }
    // logo
    ctx.textAlign = 'center';
    const ly = Math.round(h * 0.2);
    ctx.font = 'italic 600 9px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillText('Hero of the', 128.5, ly + 0.6);
    ctx.fillStyle = '#ffeec8'; ctx.fillText('Hero of the', 128, ly);
    ctx.font = '700 25px Georgia, "Times New Roman", serif';
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,16,40,0.75)'; ctx.strokeText('HOLLOW ISLES', 128, ly + 26);
    gr = ctx.createLinearGradient(0, ly + 6, 0, ly + 28); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#f6c64a'); gr.addColorStop(1, '#c47a22');
    ctx.shadowColor = 'rgba(255,200,120,0.6)'; ctx.shadowBlur = 8;
    ctx.fillStyle = gr; ctx.fillText('HOLLOW ISLES', 128, ly + 26);
    ctx.shadowBlur = 0;
    if (U) {
      // sparkles that run along the lettering
      const tw = ctx.measureText('HOLLOW ISLES').width;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.35 + i * 0.27) % 1.6; if (q > 1) continue;
        const x = 128 - tw / 2 + q * tw, y = ly + 10 + ((i * 7) % 13), a = Math.sin(q * Math.PI), r = 2.5 + a * 2.5;
        ctx.fillStyle = `rgba(255,250,220,${a})`;
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.22, y - r * 0.22); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.22, y + r * 0.22); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.22, y + r * 0.22); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.22, y - r * 0.22); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    // prompt and version
    const a = 0.55 + 0.45 * Math.sin(this.t / 14);
    ctx.font = '700 8px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    const kb = HH.input.usingKeys();
    if (this.painting) {
      const pi = HH.hd.prepInfo, q = pi.total ? pi.done / pi.total : 0, by = Math.round(h * 0.8);
      ctx.fillStyle = 'rgba(255,238,200,0.85)'; ctx.fillText('PAINTING THE ISLES', 128, by - 3);
      ctx.fillStyle = 'rgba(10,14,30,0.55)'; ctx.fillRect(78, by + 2, 100, 5);
      ctx.strokeStyle = 'rgba(255,230,170,0.7)'; ctx.lineWidth = 0.6; ctx.strokeRect(78, by + 2, 100, 5);
      ctx.fillStyle = '#f6c64a'; ctx.fillRect(79, by + 3, 98 * q, 3);
    } else ctx.fillStyle = `rgba(255,255,255,${a})`, ctx.fillText(kb ? 'PRESS ENTER' : 'PRESS A', 128, Math.round(h * 0.8));
    if (kb && !this.painting) {
      // the keys, as little keycaps with a word beside each
      ctx.font = '700 6px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
      const items = HH.input.controlsHelp(), gap = 9;
      const ws = items.map(([k, w]) => [ctx.measureText(k).width + 6, ctx.measureText(w).width]);
      let x = 128 - (ws.reduce((s, [a, b]) => s + a + 3 + b, 0) + gap * (items.length - 1)) / 2;
      const y = Math.round(h * 0.8) + 13;
      ctx.textAlign = 'left';
      items.forEach(([k, w], i) => {
        const [kw, ww] = ws[i];
        ctx.fillStyle = 'rgba(255,240,200,0.16)'; ctx.strokeStyle = 'rgba(255,230,170,0.55)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y - 5, kw, 9, 2) : ctx.rect(x, y - 5, kw, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffeec8'; ctx.fillText(k, x + 3, y + 2);
        ctx.fillStyle = 'rgba(200,225,240,0.85)'; ctx.fillText(w, x + kw + 3, y + 2);
        x += kw + 3 + ww + gap;
      });
      ctx.textAlign = 'center';
    }
    ctx.font = '600 6px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(166,226,244,0.7)'; ctx.fillText('v' + HH.VERSION, 128, h - 6);
    ctx.textAlign = 'left';
    ctx.restore();
    if (HH.layout.mode !== 'landscape' && G.mctx) G.fillRect(G.mctx, 0, 0, 256, 32, 'k');
  };
}
installHud();
installTitle();
})(globalThis.HH = globalThis.HH || {});

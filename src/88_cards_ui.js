// The card game (C1), part 2: the duel screen. Reached from the towns (89_cards_towns.js: arg.store is
// the save's collection and records) or the debug switch ?cardtest (?cardtest=<opponent id>,<seed>).
// Classic draws pixel cards with the game's sprites; Modern and Ultra draw smooth cards (gradients,
// rounded corners; Ultra adds gilding and a starry table) on the high-resolution canvas.
// Touch: tap a card, then tap a square. Keys and pads: move the cursor, Space or A to choose, B back.
(function (HH) {
'use strict';
const C = HH.cards, G = HH.gfx;
const I = () => HH.input;

// ---------- Classic art (original): warden sigils, element marks, the card back ----------
const P = (n, f, w, h) => G.defPaint(n, f, w, h);
G.PAL.c_reedmaw = ['', 'l4', 'l2', 'y1']; G.PAL.c_galebeak = ['', 'b4', 'b2', 'w']; G.PAL.c_brinehorn = ['', 't4', 't2', 't1'];
G.PAL.c_cinderback = ['', 'r4', 'o1', 'y2']; G.PAL.c_dunecoil = ['', 's5', 's2', 's1'];
G.PAL.ce_fire = ['', 'r3', 'o1', 'y1']; G.PAL.ce_frost = ['', 'b3', 'b1', 'w']; G.PAL.ce_shock = ['', 's5', 'y2', 'y1']; G.PAL.ce_poison = ['', 'p4', 'p2', 'p1'];
G.PAL.c_back = ['', 't4', 't2', 't1'];
// the champions (B1): Quest 1's in gold, Quest 2's in sea colours
G.PAL.c_champ_vault = ['', 's5', 'y2', 'y1']; G.PAL.c_champ_isle = ['', 'b4', 'y2', 'w']; G.PAL.c_champ_vault2 = ['', 't4', 't2', 'y1']; G.PAL.c_champ_isle2 = ['', 'r4', 'o1', 'y1'];
// the Vaultbreaker: a crown over a broken vault door
P('cw_champ_vault', (p) => { p.rect(4, 3, 8, 3, 3); p.px(4, 2, 3); p.px(8, 1, 3); p.px(8, 2, 3); p.px(11, 2, 3); p.rect(4, 5, 8, 1, 2); p.rect(3, 7, 10, 8, 2); p.rect(5, 9, 6, 6, 1); p.line(5, 9, 8, 12, 2); p.line(10, 9, 8, 12, 2); p.px(8, 13, 3); p.outline(1); });
// the Isle Champion: two swords crossed under a crown
P('cw_champ_isle', (p) => { p.rect(4, 2, 8, 3, 3); p.px(4, 1, 3); p.px(8, 0, 3); p.px(11, 1, 3); p.rect(4, 4, 8, 1, 2); p.line(2, 7, 13, 14, 3); p.line(13, 7, 2, 14, 3); p.line(1, 12, 4, 15, 2); p.line(14, 12, 11, 15, 2); p.px(8, 10, 2); p.outline(1); });
// a great marsh toad: a wide body, eyes on top, a long mouth
P('cw_reedmaw', (p) => { p.ell(8, 10, 7, 5, 2); p.disc(4.5, 5.5, 2.2, 2); p.disc(11.5, 5.5, 2.2, 2); p.px(4, 5, 3); p.px(11, 5, 3); p.line(3, 11, 12, 11, 1); p.rect(2, 14, 3, 1, 2); p.rect(11, 14, 3, 1, 2); p.px(6, 13, 3); p.px(10, 13, 3); p.outline(1); });
// a storm roc: a hooked beak, a crest and swept wings
P('cw_galebeak', (p) => { p.ell(8, 9, 4, 5, 2); p.disc(8, 5, 3, 2); p.line(1, 6, 5, 10, 2); p.line(15, 6, 11, 10, 2); p.line(2, 6, 5, 9, 2); p.line(14, 6, 11, 9, 2); p.px(8, 8, 3); p.px(8, 9, 3); p.px(9, 9, 3); p.line(7, 1, 9, 3, 3); p.px(7, 4, 1); p.px(9, 4, 1); p.outline(1); });
// a sea serpent: a coil out of the water, one horn
P('cw_brinehorn', (p) => { p.disc(10, 5, 3, 2); p.line(11, 1, 12, 3, 3); p.rect(6, 7, 3, 5, 2); p.disc(7, 12, 3, 2); p.rect(1, 13, 14, 2, 3); p.px(10, 4, 1); p.px(12, 6, 3); p.outline(1); });
// a lava tortoise: a domed shell with plates, a blunt head
P('cw_cinderback', (p) => { p.ell(8, 9, 7, 5, 2); p.disc(14, 10, 2, 2); p.line(5, 6, 5, 12, 1); p.line(11, 6, 11, 12, 1); p.line(2, 9, 14, 9, 1); p.px(8, 7, 3); p.px(3, 11, 3); p.px(13, 7, 3); p.rect(3, 14, 2, 1, 2); p.rect(10, 14, 2, 1, 2); p.outline(1); });
// a sand wyrm: a ringed body rising from the dunes, an open round mouth
P('cw_dunecoil', (p) => { p.rect(5, 4, 6, 10, 2); p.disc(8, 4, 3.6, 2); p.disc(8, 4, 1.6, 1); for (const y of [7, 9, 11]) p.line(5, y, 10, y, 3); p.ell(8, 14, 8, 2, 3); p.outline(1); });
// element marks, 7x7
P('ce_fire', (p) => { p.disc(3.5, 4.5, 2.6, 2); p.line(3, 0, 3, 3, 2); p.px(5, 1, 2); p.px(1, 2, 2); p.disc(3.5, 5, 1.2, 3); p.outline(1); }, 7, 7);
P('ce_frost', (p) => { p.line(3, 0, 3, 6, 3); p.line(0, 3, 6, 3, 3); p.line(1, 1, 5, 5, 2); p.line(5, 1, 1, 5, 2); p.px(3, 3, 3); }, 7, 7);
P('ce_shock', (p) => { p.line(4, 0, 2, 3, 2); p.line(2, 3, 5, 3, 2); p.line(5, 3, 3, 6, 2); p.px(4, 1, 3); p.outline(1); }, 7, 7);
P('ce_poison', (p) => { p.disc(3.5, 4.5, 2.4, 2); p.line(3, 0, 3, 2, 2); p.px(3, 1, 2); p.px(2, 4, 3); p.outline(1); }, 7, 7);
// the back of a card: a wave over a shell
P('card_back', (p) => { p.disc(8, 8, 7, 1); p.disc(8, 8, 6, 2); p.disc(8, 9, 3.5, 3); p.disc(8, 9, 2, 2); p.line(3, 6, 13, 6, 3); p.px(5, 5, 3); p.px(11, 5, 3); p.px(8, 4, 3); });

// person portraits (Classic sprites; Modern and Ultra paint them smooth from the same sprites)
const PEOPLE = {
  innkeeper: ['folk_innkeeper', 'town_f_innkeeper'], smith: ['folk_smith', 'town_f_smith'], fisher: ['folk_fisher', 'town_f_fisher'],
  elder: ['folk_elder', 'town_f_elder'], child: ['folk_child', 'town_f_child'], sage: ['hermit', 'npc'], merchant: ['trader', 'npc2'], gambler: ['trader', 'purple'],
  m_saltmere: ['trader', 'teal'], m_cragwell: ['hermit', 'gray'], m_palmrest: ['trader', 'gold'],
};
// the sprite and palette that portrays a card: [name, palette]
const fake = (t) => ({ type: t, t: 0, dir: 'down', phase: 'walk', mouth: 0, open: 2, air: 0, snap: 0, spin: 0, reel: 0, e: 0 });
const artCache = {};
C.artOf = function (id) {
  if (artCache[id]) return artCache[id];
  const a = C.CARDS[id].art;
  let r = null;
  if (a.k === 'foe') { try { r = [HH.ENEMY_SPR[a.t](fake(a.t)), a.pal]; } catch (e) { r = null; } }
  else if (a.k === 'warden') r = ['cw_' + a.t, 'c_' + a.t];
  else if (a.k === 'champion') r = ['cw_champ_' + a.t, 'c_' + id]; // (B1: one sigil, a colouring per quest)
  else { const pp = PEOPLE[a.t]; if (pp) r = [pp[0] + '0', pp[1]]; }
  if (r && !G.SPR[r[0]]) r = null;
  return (artCache[id] = r);
};

// ---------- the mode's look ----------
const mode = () => (G.R > 1 ? (HH.hd && HH.hd.ultra && HH.hd.ultra() ? 'ultra' : 'modern') : 'classic');
const OWN = {
  0: { cl: ['b2', 'b4'], hi: ['#5aa8f0', '#22509e', '#122c62'], name: 'YOU' },
  1: { cl: ['r2', 'r4'], hi: ['#f06a5a', '#a82a34', '#5a1424'], name: 'THEM' },
};
const ELCOL = { fire: '#ff8a3a', frost: '#9adcff', shock: '#ffe04a', poison: '#c37ef0' };
const NUMFONT = (px) => `800 ${px}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// Ultra: gold corner brackets
function gild(ctx, x, y, w, h, k) {
  ctx.save();
  const gr = ctx.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(0.5, '#d9a441'); gr.addColorStop(1, '#8a5a1c');
  ctx.strokeStyle = gr; ctx.lineWidth = 0.7 * (k || 1); ctx.lineCap = 'round';
  const c = Math.min(7, w * 0.22);
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + sx * 0.8, cy + sy * c); ctx.lineTo(cx + sx * 0.8, cy + sy * 0.8); ctx.lineTo(cx + sx * c, cy + sy * 0.8); ctx.stroke();
  }
  ctx.restore();
}
// a five-pointed star, for the top value 10
function star(ctx, cx, cy, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i & 1 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.stroke();
}
// element marks drawn as shapes (Modern, Ultra)
function elMark(ctx, el, cx, cy, r, alpha) {
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.fillStyle = 'rgba(8,10,20,0.75)'; ctx.beginPath(); ctx.arc(cx, cy, r + 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ELCOL[el]; ctx.strokeStyle = ELCOL[el]; ctx.lineWidth = r * 0.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (el === 'fire') { ctx.moveTo(cx, cy - r); ctx.quadraticCurveTo(cx + r * 1.1, cy, cx + r * 0.55, cy + r * 0.8); ctx.quadraticCurveTo(cx, cy + r * 1.05, cx - r * 0.55, cy + r * 0.8); ctx.quadraticCurveTo(cx - r * 1.1, cy, cx, cy - r); ctx.fill(); ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.arc(cx, cy + r * 0.35, r * 0.35, 0, Math.PI * 2); ctx.fill(); }
  else if (el === 'frost') { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.stroke(); }
  else if (el === 'shock') { ctx.moveTo(cx + r * 0.3, cy - r); ctx.lineTo(cx - r * 0.55, cy + r * 0.1); ctx.lineTo(cx + r * 0.1, cy + r * 0.1); ctx.lineTo(cx - r * 0.3, cy + r); ctx.lineTo(cx + r * 0.6, cy - r * 0.15); ctx.lineTo(cx - r * 0.05, cy - r * 0.15); ctx.closePath(); ctx.fill(); }
  else if (el === 'poison') { ctx.moveTo(cx, cy - r); ctx.quadraticCurveTo(cx + r * 0.95, cy + r * 0.1, cx + r * 0.6, cy + r * 0.6); ctx.arc(cx, cy + r * 0.3, r * 0.68, 0.4, Math.PI - 0.4); ctx.quadraticCurveTo(cx - r * 0.95, cy + r * 0.1, cx, cy - r); ctx.fill(); }
  ctx.restore();
}

// the portrait, fitted into a box: whole-number scales in Classic so pixels stay square
function portrait(ctx, id, x, y, w, h) {
  const a = C.artOf(id); if (!a) return;
  const s = G.SPR[a[0]], cl = G.R <= 1;
  let k = Math.min(w / s.w, h / s.h);
  if (cl) k = k >= 1 ? Math.floor(k) : 0.5;
  else k = Math.min(k, 2.4);
  ctx.save();
  ctx.translate(Math.round(x + (w - s.w * k) / 2), Math.round(y + (h - s.h * k) / 2)); ctx.scale(k, k);
  G.draw(ctx, a[0], 0, 0, a[1]);
  ctx.restore();
}

// ---------- one card ----------
// o: { owner, hidden, bonus (-1, 0, 1), sel, dim }
function drawCard(ctx, id, x, y, w, h, o) {
  const m = mode(), own = OWN[o.owner], c = C.CARDS[id];
  if (m === 'classic') {
    G.fillRect(ctx, x, y, w, h, 'k');
    if (o.hidden) {
      G.fillRect(ctx, x + 1, y + 1, w - 2, h - 2, 't3'); G.fillRect(ctx, x + 2, y + 2, w - 4, h - 4, 't4');
      for (let yy = y + 4; yy < y + h - 3; yy += 4) G.fillRect(ctx, x + 3, yy, w - 6, 1, 'g4');
      ctx.save(); ctx.translate(x + ((w - 32) >> 1), y + ((h - 32) >> 1)); ctx.scale(2, 2); G.draw(ctx, 'card_back', 0, 0, 'c_back'); ctx.restore();
      return;
    }
    G.fillRect(ctx, x + 1, y + 1, w - 2, h - 2, own.cl[0]); G.fillRect(ctx, x + 2, y + 2, w - 4, h - 4, own.cl[1]);
    G.fillRect(ctx, x + 2, y + 2, w - 4, 1, own.cl[0]);
    portrait(ctx, id, x + 3, y + 5, w - 6, h - 10);
    const num = (v, nx, ny) => { G.fillRect(ctx, nx - 1, ny - 1, 7, 9, 'k'); G.text(ctx, v >= 10 ? '*' : String(v), nx, ny, v >= 10 ? 'y1' : 'w'); };
    num(c.s[0], x + (w >> 1) - 2, y + 2);
    num(c.s[2], x + (w >> 1) - 2, y + h - 9);
    num(c.s[3], x + 2, y + (h >> 1) - 4);
    num(c.s[1], x + w - 7, y + (h >> 1) - 4);
    if (c.el) { G.fillRect(ctx, x + 1, y + 1, 9, 9, 'k'); G.draw(ctx, 'ce_' + c.el, x + 2, y + 2, 'ce_' + c.el); }
    for (let i = 0; i < c.lv; i++) G.fillRect(ctx, x + w - 4 - i * 3, y + 3, 2, 2, 'y1');
    if (o.bonus) { G.fillRect(ctx, x + w - 12, y + h - 9, 11, 8, 'k'); G.tiny(ctx, o.bonus > 0 ? '+1' : '-1', x + w - 11, y + h - 8, o.bonus > 0 ? 'l1' : 'r1'); }
    if (o.dim) { ctx.globalAlpha = 0.45; G.fillRect(ctx, x, y, w, h, 'k'); ctx.globalAlpha = 1; }
    return;
  }
  // Modern and Ultra
  const U = m === 'ultra', r = 2.6;
  ctx.save();
  if (o.sel) { ctx.shadowColor = U ? 'rgba(255,220,120,0.9)' : 'rgba(156,240,216,0.9)'; ctx.shadowBlur = 6 * G.R; }
  else { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 3 * G.R; ctx.shadowOffsetY = 1.2 * G.R; }
  rr(ctx, x, y, w, h, r);
  if (o.hidden) {
    const gr = ctx.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#1e6a68'); gr.addColorStop(1, '#0c2a30');
    ctx.fillStyle = gr; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = U ? '#d9a441' : 'rgba(156,240,216,0.6)'; ctx.lineWidth = 0.8; ctx.stroke();
    // a wave over a shell
    ctx.strokeStyle = 'rgba(156,240,216,0.55)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); const yy = y + h * (0.3 + i * 0.2); ctx.moveTo(x + 4, yy); ctx.bezierCurveTo(x + w * 0.35, yy - 4, x + w * 0.65, yy + 4, x + w - 4, yy); ctx.stroke(); }
    ctx.fillStyle = U ? '#e8c25a' : '#9cf0d8'; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 3.2, 0, Math.PI * 2); ctx.fill();
    if (U) gild(ctx, x + 1.5, y + 1.5, w - 3, h - 3);
    ctx.restore(); return;
  }
  const gr = ctx.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, own.hi[0]); gr.addColorStop(0.45, own.hi[1]); gr.addColorStop(1, own.hi[2]);
  ctx.fillStyle = gr; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.lineWidth = 0.8; ctx.strokeStyle = U ? '#e6b458' : 'rgba(255,255,255,0.55)'; ctx.stroke();
  // the portrait window
  const px = x + 4, py = y + 6, pw = w - 8, ph = h - 12;
  ctx.save(); rr(ctx, px, py, pw, ph, 2);
  const pg = ctx.createRadialGradient(px + pw / 2, py + ph * 0.45, 1, px + pw / 2, py + ph / 2, Math.max(pw, ph) * 0.7);
  pg.addColorStop(0, 'rgba(255,255,255,0.28)'); pg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = pg; ctx.fill(); ctx.clip();
  portrait(ctx, id, px + 2, py + 2, pw - 4, ph - 4);
  ctx.restore();
  if (U) {
    // a sheen across the top and gold corners
    const sh = ctx.createLinearGradient(x, y, x + w, y + h * 0.6); sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    rr(ctx, x, y, w, h, r); ctx.fillStyle = sh; ctx.fill();
    gild(ctx, x + 1, y + 1, w - 2, h - 2);
  }
  // the numbers on dark plates
  const fs = Math.max(7, Math.min(9, w * 0.19));
  ctx.font = NUMFONT(fs); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const num = (v, cx, cy) => {
    ctx.fillStyle = 'rgba(6,8,18,0.78)'; ctx.beginPath(); ctx.arc(cx, cy, fs * 0.62, 0, Math.PI * 2); ctx.fill();
    if (v >= 10) { star(ctx, cx, cy, fs * 0.55, '#ffe27a'); return; }
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(String(v), cx, cy + 0.4);
    ctx.fillStyle = '#fbf8ee'; ctx.fillText(String(v), cx, cy + 0.4);
  };
  const e = fs * 0.62 + 0.8;
  num(c.s[0], x + w / 2, y + e); num(c.s[2], x + w / 2, y + h - e);
  num(c.s[3], x + e, y + h / 2); num(c.s[1], x + w - e, y + h / 2);
  if (c.el) elMark(ctx, c.el, x + 4.6, y + 4.6, 2.8);
  ctx.fillStyle = U ? '#ffe08a' : '#faf09a';
  for (let i = 0; i < c.lv; i++) { ctx.beginPath(); ctx.arc(x + w - 3.6 - i * 2.6, y + 3.4, 0.85, 0, Math.PI * 2); ctx.fill(); }
  if (o.bonus) {
    ctx.font = NUMFONT(5.5); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(6,8,18,0.8)'; rr(ctx, x + w - 10.5, y + h - 8.2, 9, 6.4, 1.5); ctx.fill();
    ctx.fillStyle = o.bonus > 0 ? '#9adc62' : '#f8b0a0'; ctx.fillText(o.bonus > 0 ? '+1' : '-1', x + w - 2.2, y + h - 3);
  }
  if (o.dim) { rr(ctx, x, y, w, h, r); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill(); }
  ctx.restore();
}
C.drawCard = drawCard;

// ---------- layout ----------
// Portrait and desktop: a 256x240 screen; phone landscape: 256x176. Board in the middle, the player's
// hand on the left, the opponent's on the right, the score under the board.
function layout() {
  const h = HH.hudH + 176, tall = h >= 200;
  const cw = tall ? 46 : 38, ch = tall ? 54 : 44, gap = 2;
  const bw = cw * 3 + gap * 2, bh = ch * 3 + gap * 2, top = tall ? 16 : 14;
  const bx = (256 - bw) >> 1, by = top;
  const cells = [];
  for (let i = 0; i < 9; i++) cells.push({ x: bx + (i % 3) * (cw + gap), y: by + ((i / 3) | 0) * (ch + gap), w: cw, h: ch });
  const handTop = top, handBot = tall ? h - 4 : h - 2;
  const step = Math.floor((handBot - handTop - ch) / 4);
  const side = (bx - cw) >> 1;
  const hx = [side + 1, 256 - side - cw - 1];
  // the picked card slides toward the board, but never onto it
  return { h, tall, cw, ch, bx, by, bw, bh, cells, step, handTop, hx, lift: Math.max(2, Math.min(7, bx - 5 - hx[0] - cw)), foot: by + bh + (tall ? 4 : 2) };
}
function handRects(L, n, p, sel) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const lift = p === 0 && k === sel ? L.lift : 0;
    out.push({ x: L.hx[p] + (p === 0 ? lift : 0), y: L.handTop + k * L.step, w: L.cw, h: L.ch });
  }
  return out;
}
const inR = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

// ---------- the duel state ----------
const S = HH.states.cards = {
  enter(arg) {
    arg = arg || {};
    this.oppId = arg.opp && C.OPPONENTS[arg.opp] ? arg.opp : 's_fisher';
    this.seed = arg.seed == null ? 1 : arg.seed;
    this.quest = arg.quest || 1;
    this.town = arg.town && C.TOWN_RULES[arg.town] ? arg.town : null; // a preview of another town's rules
    // where the cards live: the save (a duel in town) or a test collection (?cardtest). A store has
    // collection (ids, changed in place), hand(rng) (the 5 brought) and record(opp), and may have
    // sync(rec) (write a record back), settled(state) and done(state) (leave the screen at the end)
    this.store = arg.store || devStore();
    this.rec = this.store.record(this.oppId);
    this.newDuel();
    if (HH.hasDOM) setupTouch();
  },
  newDuel() {
    const O = C.OPPONENTS[this.oppId], rng = this.rng = HH.rng(this.seed * 7919 + 13);
    const rules = this.rules = this.town ? C.rulesFor(this.town, this.quest) : C.rulesOf(O, this.quest);
    const col = this.store.collection;
    const mine = rules.mirage ? C.mirage(col, rng) : this.store.hand(rng);
    const theirs = C.handFor(this.rec, rng, rules);
    this.d = C.newDuel({ hands: [mine, theirs], rules, first: C.firstFor([mine, theirs], this.rec.played = (this.rec.played | 0) + 1), squares: rules.sands ? C.dealSquares(rng) : null });
    if (this.store.sync) this.store.sync(this.rec);
    this.oppLv = Math.round(theirs.reduce((a, id) => a + C.CARDS[id].lv, 0) / theirs.length);
    this.myLv = Math.round(mine.reduce((a, id) => a + C.CARDS[id].lv, 0) / mine.length);
    this.sel = 0; this.zone = 'hand'; this.cur = 4; this.anim = []; this.think = 0; this.t = 0;
    this.banner = null; this.phase = 'play'; this.result = null; this.taken = null; this.pick = 0; this.taps = [];
    this.lastCell = -1; this.placeT = 0;
    this.shown = this.d.board.map(c => c && c.owner); // owners as drawn (they lag the rules during a flip)
  },
  // the player's move: hand card k on cell i
  play(k, i) {
    const d = this.d;
    if (this.phase !== 'play' || d.turn !== 0 || this.anim.length || d.board[i] || k >= d.hands[0].length) return false;
    this.placeMove(k, i);
    return true;
  },
  placeMove(k, i) {
    const d = this.d, who = d.turn;
    const flips = C.place(d, k, i);
    this.shown[i] = who; this.lastCell = i; this.placeT = 10;
    flips.forEach((f, n) => this.anim.push({ cell: f.cell, to: who, t: -4 * n - 6, by: f.by }));
    const special = flips.find(f => f.by !== 'side');
    if (special) this.banner = { text: C.RULES[special.by] ? C.RULES[special.by].name + '!' : 'LANDSLIDE!', t: 70 };
    if (HH.sfx) HH.sfx(flips.length ? 'hit' : 'select');
    if (who === 0) { this.sel = Math.min(this.sel, Math.max(0, d.hands[0].length - 1)); this.zone = 'hand'; }
    this.think = 0;
  },
  update() {
    this.t++;
    const d = this.d, i = I();
    if (this.banner && --this.banner.t <= 0) this.banner = null;
    if (this.placeT > 0) this.placeT--;
    // flips in progress
    if (this.anim.length) {
      for (const a of this.anim) { a.t++; if (a.t === 7) this.shown[a.cell] = a.to; }
      this.anim = this.anim.filter(a => a.t < 14);
      this.taps.length = 0;
      return;
    }
    if (this.phase === 'play' && C.over(d)) { this.phase = 'end'; this.result = C.winner(d); this.endT = 0; this.taps.length = 0; return; }
    if (this.phase === 'end') return this.updateEnd(i);
    if (d.turn === 1) {
      if (++this.think >= 34) { const m = C.choose(d, { strength: C.OPPONENTS[this.oppId].strength, rng: this.rng, oppLv: this.myLv }); this.placeMove(m[0], m[1]); }
      this.taps.length = 0;
      return;
    }
    // the player's turn: taps first
    const L = layout(), hand = d.hands[0];
    for (const tp of this.taps) {
      const hr = handRects(L, hand.length, 0, this.sel);
      let hit = -1; for (let k = hr.length - 1; k >= 0; k--) if (inR(hr[k], tp.x, tp.y)) { hit = k; break; }
      if (hit >= 0) { this.sel = hit; this.zone = 'board'; if (HH.sfx) HH.sfx('select'); continue; }
      const c = L.cells.findIndex(r => inR(r, tp.x, tp.y));
      if (c >= 0 && !d.board[c] && this.zone === 'board') { this.cur = c; this.play(this.sel, c); break; }
    }
    this.taps.length = 0;
    if (this.anim.length || d.turn !== 0) return;
    // keys and pads
    if (this.zone === 'hand') {
      if (i.rep('up')) this.sel = i.clamp(this.sel, -1, hand.length);
      if (i.rep('down')) this.sel = i.clamp(this.sel, 1, hand.length);
      if (i.pressed.A || i.rep('right')) { this.zone = 'board'; if (d.board[this.cur]) this.cur = C.empty(d).sort((a, b) => dist(a, 4) - dist(b, 4))[0]; if (HH.sfx) HH.sfx('select'); }
    } else {
      const r = (this.cur / 3) | 0, c = this.cur % 3;
      if (i.rep('up') && r > 0) this.cur -= 3;
      if (i.rep('down') && r < 2) this.cur += 3;
      if (i.rep('right') && c < 2) this.cur += 1;
      if (i.rep('left')) { if (c > 0) this.cur -= 1; else this.zone = 'hand'; }
      if (i.pressed.B) this.zone = 'hand';
      else if (i.pressed.A && !d.board[this.cur]) this.play(this.sel, this.cur);
    }
  },
  updateEnd(i) {
    this.endT++;
    const d = this.d, L = layout();
    // a draw: sudden death, played at once with the cards each side now holds
    if (this.result === -1 && C.suddenDeath(d)) {
      if (this.endT >= 70 || (this.endT > 20 && (i.pressed.A || this.taps.length))) this.startSudden();
      this.taps.length = 0;
      return;
    }
    if (this.result === 0 && !this.taken) {
      // pick one of their five
      const n = d.brought[1].length, rs = takeRects(L, n);
      for (const tp of this.taps) { const k = rs.findIndex(r => inR(r, tp.x, tp.y)); if (k >= 0) { if (k === this.pick) this.settle(d.brought[1][k]); else this.pick = k; } }
      this.taps.length = 0;
      if (this.taken) return;
      if (i.rep('left')) this.pick = i.clamp(this.pick, -1, n);
      if (i.rep('right')) this.pick = i.clamp(this.pick, 1, n);
      if (i.pressed.A && this.endT > 30) this.settle(d.brought[1][this.pick]);
      return;
    }
    if (!this.taken && this.endT === 40) this.settle(null);
    const again = this.endT > 60 && (i.pressed.A || this.taps.length);
    this.taps.length = 0;
    if (again && this.store.done) this.store.done(this);
    else if (again) { this.seed++; this.newDuel(); }
  },
  startSudden() {
    this.d = C.suddenDeath(this.d);
    this.sel = 0; this.zone = 'hand'; this.cur = 4; this.anim = []; this.think = 0;
    this.phase = 'play'; this.result = null; this.taken = null; this.pick = 0; this.taps = [];
    this.lastCell = -1; this.placeT = 0; this.shown = this.d.board.map(c => c && c.owner);
    this.banner = { text: 'SUDDEN DEATH ' + this.d.round, t: 70 };
    if (HH.sfx) HH.sfx('select');
  },
  settle(pick) {
    this.taken = { id: C.settle(this.rec, this.d, this.result, this.store.collection, pick) || 'none' };
    if (this.store.sync) this.store.sync(this.rec);
    if (this.store.settled) this.store.settled(this);
    this.endT = Math.max(this.endT, 41);
    if (HH.sfx) HH.sfx('item');
  },
  render() { draw(this); },
};
// the test collection of ?cardtest (not saved)
function devStore() {
  if (C.dev) return C.dev;
  const st = C.dev = { collection: C.STARTER.concat(['bat', 'spid', 'snake']), records: {} };
  st.record = (opp) => (st.records[opp] = st.records[opp] || C.newRecord(opp));
  st.hand = () => st.collection.slice(0, 5);
  return st;
}
const dist = (a, b) => Math.abs((a % 3) - (b % 3)) + Math.abs(((a / 3) | 0) - ((b / 3) | 0));
function takeRects(L, n) {
  const w = L.cw, gap = 3, tw = n * w + (n - 1) * gap, x0 = (256 - tw) >> 1, y = L.by + ((L.bh - L.ch) >> 1) + 6;
  const out = []; for (let k = 0; k < n; k++) out.push({ x: x0 + k * (w + gap), y, w, h: L.ch }); return out;
}

// ---------- touch: taps on the screen canvas, in game pixels ----------
let touchReady = false;
function setupTouch() {
  if (touchReady) return; touchReady = true;
  const cv = G.screen; if (!cv) return;
  cv.addEventListener('pointerdown', (e) => {
    if (HH.stateName !== 'cards') return;
    e.preventDefault();
    const r = cv.getBoundingClientRect(), h = HH.hudH + 176;
    S.taps.push({ x: (e.clientX - r.left) * 256 / r.width, y: (e.clientY - r.top) * h / r.height });
    I().lastDevice = 'touch';
  }, { passive: false });
}
// menu keys (arrows, Enter, Space, Esc) work on the duel screen
if (HH.input && HH.input.NAV_STATES) HH.input.NAV_STATES.add('cards');

// ---------- drawing the screen ----------
function background(ctx, L) {
  const m = mode(), h = L.h;
  if (m === 'classic') {
    G.fillRect(ctx, 0, 0, 256, h, 'k');
    G.fillRect(ctx, L.bx - 3, L.by - 3, L.bw + 6, L.bh + 6, 't3'); G.fillRect(ctx, L.bx - 2, L.by - 2, L.bw + 4, L.bh + 4, 't4');
    return;
  }
  const U = m === 'ultra';
  const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, U ? '#141a36' : '#171a2e'); bg.addColorStop(1, U ? '#07080f' : '#0a0b14');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, h);
  if (U) { const R = HH.rng(91); ctx.fillStyle = '#ffffff'; for (let k = 0; k < 70; k++) { ctx.globalAlpha = 0.15 + R() * 0.45; ctx.fillRect(R() * 256, R() * h, 0.6, 0.6); } ctx.globalAlpha = 1; }
  // the felt under the board
  ctx.save();
  rr(ctx, L.bx - 4, L.by - 4, L.bw + 8, L.bh + 8, 4);
  const fg = ctx.createRadialGradient(128, L.by + L.bh / 2, 8, 128, L.by + L.bh / 2, L.bh * 0.8);
  fg.addColorStop(0, U ? '#1f5a58' : '#1c4c4a'); fg.addColorStop(1, U ? '#0b2426' : '#0d2426');
  ctx.fillStyle = fg; ctx.fill();
  ctx.lineWidth = 0.8; ctx.strokeStyle = U ? '#c9953c' : 'rgba(156,240,216,0.4)'; ctx.stroke();
  if (U) gild(ctx, L.bx - 4, L.by - 4, L.bw + 8, L.bh + 8, 1.4);
  ctx.restore();
}
function drawSquare(ctx, r, el, hot) {
  const m = mode();
  if (m === 'classic') {
    G.fillRect(ctx, r.x, r.y, r.w, r.h, 'g4');
    G.fillRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 'k');
    if (el) { ctx.save(); ctx.translate(r.x + (r.w >> 1) - 7, r.y + (r.h >> 1) - 7); ctx.scale(2, 2); G.draw(ctx, 'ce_' + el, 0, 0, 'ce_' + el); ctx.restore(); }
    if (hot) G.fillRect(ctx, r.x + 1, r.y + 1, r.w - 2, 1, 'g3');
    return;
  }
  ctx.save();
  rr(ctx, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 2.4);
  ctx.fillStyle = el ? hexA(ELCOL[el], 0.12) : 'rgba(255,255,255,0.05)'; ctx.fill();
  ctx.lineWidth = 0.5; ctx.strokeStyle = el ? hexA(ELCOL[el], 0.5) : 'rgba(156,240,216,0.22)'; ctx.stroke();
  if (el) elMark(ctx, el, r.x + r.w / 2, r.y + r.h / 2, 6, 0.8);
  ctx.restore();
}
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// the element of an occupied square, small at the card's lower left
function squareMark(ctx, el, x, y) {
  if (mode() === 'classic') { G.fillRect(ctx, x, y, 9, 8, 'k'); G.draw(ctx, 'ce_' + el, x + 1, y + 1, 'ce_' + el); return; }
  elMark(ctx, el, x + 4, y + 4, 2.6, 0.95);
}
function cursorBox(ctx, r, on) {
  if (!on) return;
  if (mode() === 'classic') {
    const c = (HH.frame >> 3) & 1 ? 'y1' : 'w';
    for (const [x, y, w, h] of [[r.x - 2, r.y - 2, r.w + 4, 2], [r.x - 2, r.y + r.h, r.w + 4, 2], [r.x - 2, r.y, 2, r.h], [r.x + r.w, r.y, 2, r.h]]) G.fillRect(ctx, x, y, w, h, c);
    return;
  }
  ctx.save();
  const a = 0.65 + 0.35 * Math.sin(HH.frame * 0.15);
  ctx.shadowColor = mode() === 'ultra' ? 'rgba(255,214,110,1)' : 'rgba(156,240,216,1)'; ctx.shadowBlur = 5 * G.R;
  rr(ctx, r.x - 1.5, r.y - 1.5, r.w + 3, r.h + 3, 3.4);
  ctx.lineWidth = 1.3; ctx.strokeStyle = mode() === 'ultra' ? `rgba(255,224,138,${a})` : `rgba(156,240,216,${a})`; ctx.stroke();
  ctx.restore();
}
// text helpers: the game's own font (pixel or smooth), with a larger size for the score
function bigText(ctx, str, cx, y, col, k) {
  if (G.R <= 1) { ctx.save(); ctx.translate(Math.round(cx - G.textW(str) * k / 2), y); ctx.scale(k, k); G.text(ctx, str, 0, 0, col); ctx.restore(); return; }
  ctx.save(); ctx.font = NUMFONT(8 * k); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(str, cx, y - 0.5);
  ctx.fillStyle = G.col(col); ctx.fillText(str, cx, y - 0.5); ctx.restore();
}
function panel(ctx, x, y, w, h) {
  const m = mode();
  if (m === 'classic') { G.frame(ctx, x, y, w, h, 't2'); return; }
  ctx.save(); rr(ctx, x, y, w, h, 3);
  ctx.fillStyle = 'rgba(10,12,24,0.9)'; ctx.fill();
  ctx.lineWidth = 0.7; ctx.strokeStyle = m === 'ultra' ? '#d9a441' : 'rgba(156,240,216,0.6)'; ctx.stroke();
  if (m === 'ultra') gild(ctx, x + 1, y + 1, w - 2, h - 2);
  ctx.restore();
}
function draw(st) {
  const ctx = G.ctx, L = layout(), d = st.d, O = C.OPPONENTS[st.oppId], m = mode();
  ctx.save();
  background(ctx, L);
  // the rule banner
  const town = (st.town || O.place || O.town).toUpperCase(), rules = Object.keys(st.rules).map(k => C.RULES[k].name);
  const head = town + ': ' + (rules.join(' + ') || 'PLAIN RULES');
  G.textC(ctx, head, 128, L.tall ? 4 : 1, 'y1');
  // the board
  L.cells.forEach((r, i) => {
    const c = d.board[i];
    if (!c) { drawSquare(ctx, r, d.rules.sands ? d.squares[i] : null, st.zone === 'board' && st.cur === i); return; }
    const a = st.anim.find(x => x.cell === i);
    const owner = st.shown[i] == null ? c.owner : st.shown[i];
    if (a && a.t > 0) {
      // the flip: the card narrows to an edge and opens again in its new colour
      const k = Math.abs(Math.cos(a.t / 14 * Math.PI));
      ctx.save(); ctx.translate(r.x + r.w / 2, 0); ctx.scale(Math.max(0.06, k), 1); ctx.translate(-(r.x + r.w / 2), 0);
      drawCard(ctx, c.id, r.x, r.y, r.w, r.h, { owner, bonus: C.bonus(d, i, c.id) });
      ctx.restore();
    } else {
      const lift = st.lastCell === i && st.placeT > 0 ? -Math.round(st.placeT / 4) : 0;
      drawCard(ctx, c.id, r.x, r.y + lift, r.w, r.h, { owner, bonus: C.bonus(d, i, c.id) });
      if (d.rules.sands && d.squares[i]) squareMark(ctx, d.squares[i], r.x + 1, r.y + r.h - 9);
    }
  });
  if (st.phase === 'play' && d.turn === 0 && !st.anim.length) cursorBox(ctx, L.cells[st.cur], st.zone === 'board');
  // the hands: the player's on the left, the opponent's on the right (face up only with Open Tide)
  const mine = handRects(L, d.hands[0].length, 0, st.zone === 'board' || d.turn !== 0 ? st.sel : st.sel);
  d.hands[0].forEach((id, k) => {
    if (k === st.sel && st.phase === 'play' && d.turn === 0) return;
    drawCard(ctx, id, mine[k].x, mine[k].y, L.cw, L.ch, { owner: 0, dim: d.turn !== 0 && st.phase === 'play' });
  });
  if (st.phase === 'play' && d.turn === 0 && mine[st.sel]) {
    const r = mine[st.sel]; drawCard(ctx, d.hands[0][st.sel], r.x, r.y, L.cw, L.ch, { owner: 0, sel: true });
    cursorBox(ctx, r, st.zone === 'hand');
  }
  const theirs = handRects(L, d.hands[1].length, 1, -1);
  d.hands[1].forEach((id, k) => drawCard(ctx, id, theirs[k].x, theirs[k].y, L.cw, L.ch, { owner: 1, hidden: !d.rules.open && st.phase === 'play' }));
  // the score and whose turn
  const sc = C.score(d);
  if (L.tall) {
    const fy = L.foot;
    bigText(ctx, String(sc[0]), L.bx + 14, fy + 2, 'b1', 2);
    bigText(ctx, String(sc[1]), L.bx + L.bw - 14, fy + 2, 'r1', 2);
    G.textC(ctx, 'YOU', L.bx + 14, fy + 22, 'b1');
    G.textC(ctx, (O.short || O.name.split(' ')[0]), L.bx + L.bw - 14, fy + 22, 'r1');
    G.textC(ctx, turnText(st, O), 128, fy + 6, d.turn === 0 ? 'w' : 'g1');
    G.textC(ctx, 'TURN ' + Math.min(9, d.moves + 1) + ' OF 9', 128, fy + 18, 'g2');
  } else {
    const fy = L.h - 13;
    bigText(ctx, String(sc[0]), L.bx - 14, L.h - 16, 'b1', 1.5);
    bigText(ctx, String(sc[1]), L.bx + L.bw + 14, L.h - 16, 'r1', 1.5);
    G.textC(ctx, turnText(st, O), 128, fy, d.turn === 0 ? 'w' : 'g1');
  }
  if (st.banner) {
    const w = G.textW(st.banner.text) + 16, y = L.by + (L.bh >> 1) - 8;
    panel(ctx, 128 - w / 2, y, w, 16); G.textC(ctx, st.banner.text, 128, y + 4, 'y1');
  }
  if (st.phase === 'end') drawEnd(ctx, L, st, O);
  ctx.restore();
  drawHint(st);
}
function turnText(st, O) {
  if (st.phase === 'end') return '';
  if (st.d.turn === 1) return (O.short || O.name.split(' ')[0]) + ' PLAYS' + '...'.slice(0, (HH.frame >> 4) % 4);
  return st.zone === 'board' ? 'PICK A SQUARE' : 'YOUR TURN';
}
function drawEnd(ctx, L, st, O) {
  const d = st.d;
  ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = G.col('k'); ctx.fillRect(0, 0, 256, L.h); ctx.restore();
  const sc = C.score(d), res = st.result;
  const title = (res === 0 ? 'YOU WIN ' : res === 1 ? 'YOU LOSE ' : 'A DRAW ') + sc[0] + '-' + sc[1];
  const y0 = L.tall ? 26 : 12, big = L.tall ? 2 : 1.5;
  if (res === 0 && !st.taken) {
    // pick one of their five
    const rs = takeRects(L, d.brought[1].length), ny = rs[0].y + L.ch + 5;
    panel(ctx, rs[0].x - 6, y0 - 8, rs[rs.length - 1].x + L.cw - rs[0].x + 12, ny + 14 - (y0 - 8));
    bigText(ctx, title, 128, y0, 'y1', big);
    G.textC(ctx, 'TAKE ONE OF THEIR CARDS', 128, y0 + (L.tall ? 22 : 15), 'w');
    d.brought[1].forEach((id, k) => { const r = rs[k]; drawCard(ctx, id, r.x, r.y - (k === st.pick ? 4 : 0), r.w, r.h, { owner: 1, sel: k === st.pick }); });
    cursorBox(ctx, { x: rs[st.pick].x, y: rs[st.pick].y - 4, w: L.cw, h: L.ch }, true);
    const c = C.CARDS[d.brought[1][st.pick]];
    G.textC(ctx, c.name + '  LV ' + c.lv, 128, ny, 'y1');
    return;
  }
  if (res === -1 && C.suddenDeath(d)) {
    panel(ctx, 40, y0 - 8, 176, (L.tall ? 50 : 40));
    bigText(ctx, title, 128, y0, 'w', big);
    G.textC(ctx, 'SUDDEN DEATH: PLAY ON', 128, y0 + (L.tall ? 22 : 16), 'y1');
    G.textC(ctx, 'WITH THE CARDS YOU HOLD', 128, y0 + (L.tall ? 32 : 25), 'w');
    return;
  }
  const id = st.taken ? st.taken.id : 'none', w = L.cw + 8, h = L.ch + 10, cy = y0 + (L.tall ? 38 : 30);
  const bottom = id !== 'none' ? cy + h + (res === 1 ? 28 : 17) : y0 + (L.tall ? 38 : 30);
  panel(ctx, 40, y0 - 8, 176, bottom - (y0 - 8));
  bigText(ctx, title, 128, y0, res === 0 ? 'y1' : res === 1 ? 'r1' : 'w', big);
  if (st.taken) {
    const line = res === 0 ? 'YOU TOOK' : res === 1 ? (O.short || O.name.split(' ')[0]) + ' TOOK' : 'NO CARDS CHANGE HANDS';
    G.textC(ctx, line, 128, y0 + (L.tall ? 22 : 16), 'w');
    if (id !== 'none') {
      drawCard(ctx, id, 128 - w / 2, cy, w, h, { owner: res === 0 ? 0 : 1 });
      G.textC(ctx, C.CARDS[id].name, 128, cy + h + 5, 'y1');
      if (res === 1) G.textC(ctx, 'BEAT THEM TO WIN IT BACK', 128, cy + h + 16, 'g1');
    }
    if (st.endT > 60 && (HH.frame >> 4) & 1) G.textC(ctx, againText(st), 128, L.h - (L.tall ? 16 : 10), 'w');
  }
}
const againText = (st) => { const t = I().lastDevice === 'touch'; return st.store.done ? (t ? 'TAP TO GO ON' : 'SPACE: GO ON') : t ? 'TAP TO DUEL AGAIN' : 'SPACE: DUEL AGAIN'; };
// the message bar under the screen (portrait and desktop): how to play
function drawHint(st) {
  const mc = G.mctx;
  if (!mc || HH.layout.mode === 'landscape') return;
  if (G.R > 1) { const gr = mc.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, '#10121f'); gr.addColorStop(1, '#07080f'); mc.fillStyle = gr; mc.fillRect(0, 0, 256, 32); }
  else G.fillRect(mc, 0, 0, 256, 32, 'k');
  const touch = I().lastDevice === 'touch' || (G.isTouch && G.isTouch() && I().lastDevice !== 'keyboard');
  const pick = st.phase === 'end' && st.result === 0 && !st.taken;
  const a = pick ? (touch ? 'TAP A CARD TWICE TO TAKE IT' : 'LEFT, RIGHT, THEN SPACE TO TAKE') : st.phase === 'end' ? againText(st) : touch ? 'TAP A CARD, THEN A SQUARE' : 'ARROWS MOVE   SPACE CHOOSES   ESC BACK';
  const c = st.phase === 'play' && st.d.turn === 0 && st.zone === 'board' ? C.CARDS[st.d.hands[0][st.sel]] : null;
  G.textC(mc, c ? c.name + (c.el ? '  ' + c.el.toUpperCase() : '') + '  LV ' + c.lv : (st.store.title || 'CARD DUEL (TEST)'), 128, 6, c ? 'y1' : 'g2');
  G.textC(mc, a, 128, 18, 'g1');
}

// for tests: the layout in game pixels, and a game pixel's place on the page
C.ui = { layout, handRects, takeRects, mode, panel, cursorBox, bigText, rr, gild, toPage(x, y) { const r = G.screen.getBoundingClientRect(), h = HH.hudH + 176; return [r.left + x * r.width / 256, r.top + y * r.height / h]; } };

// the debug switch: ?cardtest, ?cardtest=s_master, ?cardtest=s_master,5 (opponent, seed),
// ?cardtest=s_fisher,5,palmrest,2 (another town's rules, and Quest 2's)
C.debug = function (arg) {
  const [opp, seed, town, quest] = String(arg || '').split(',');
  HH.setState('cards', { opp: opp || 's_fisher', seed: seed ? +seed : 1, town, quest: +quest || 1 });
};
})(globalThis.HH = globalThis.HH || {});

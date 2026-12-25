// The deck builder (C1b): choose the 5 cards you bring to a duel, from your collection. Opened from a
// duel offer (CARDS). The 5 stand in a column on the left; the collection fills a grid on the right,
// strongest first, a page at a time. Classic, Modern and Ultra; touch, keys and pads.
// Touch: tap a card in the grid to bring it (or leave it), tap one in the column to take it out, DONE
// to finish. Keys and pads: arrows move, Space or A picks, Esc or B finishes. A short hand is filled
// with the strongest cards left when you finish.
(function (HH) {
'use strict';
const C = HH.cards, G = HH.gfx;
if (!C || !C.ui) return;
const I = () => HH.input;
const CT = () => HH.cardtowns;
const U = C.ui;
const hud = () => (HH.hudH != null ? HH.hudH : HH.layout ? HH.layout.hudH : 64);

// ---------- layout (in game pixels; the screen is 256 x hudH + 176) ----------
const COLS = 5;
function layout() {
  const h = hud() + 176, tall = h >= 200;
  const dw = 38, dh = 44, dy = tall ? 16 : 14;
  const dstep = Math.min(dh + 2, Math.floor((h - dy - 4 - dh) / 4));
  const deck = []; for (let k = 0; k < 5; k++) deck.push({ x: 5, y: dy + k * dstep, w: dw, h: dh });
  const gw = 36, gh = 42, gx = 52, gap = 3, pitch = gh + 4;
  const rows = Math.floor((h - dy - (tall ? 40 : 18)) / pitch);
  const grid = []; for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) grid.push({ x: gx + c * (gw + gap), y: dy + r * pitch, w: gw, h: gh });
  const gb = dy + rows * pitch - 4;
  return { h, tall, deck, grid, rows, dy, gb, gx, gr: gx + COLS * (gw + gap) - gap,
    done: { x: 214, y: 1, w: 40, h: 12 }, up: { x: 246, y: dy, w: 10, h: 22 }, down: { x: 246, y: gb - 22, w: 10, h: 22 } };
}
const inR = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

// ---------- the state ----------
const S = HH.states.cardsdeck = {
  enter(arg) {
    arg = arg || {};
    this.back = arg.back || (() => HH.setState('play'));
    this.k = CT().state();
    this.list = C.strongest(this.k.c);
    // the chosen 5 as places in the list (repeats pick different copies)
    this.picks = [];
    for (const id of CT().deck(this.k)) { const i = this.list.findIndex((x, j) => x === id && !this.picks.includes(j)); if (i >= 0) this.picks.push(i); }
    this.zone = 'grid'; this.cur = 0; this.slot = 0; this.top = 0; this.t = 0; this.taps = []; this.note = ''; this.noteT = 0;
    CT().setupTaps();
  },
  say(t) { this.note = t; this.noteT = 90; },
  toggle(i) {
    const j = this.picks.indexOf(i);
    if (j >= 0) { this.picks.splice(j, 1); if (HH.sfx) HH.sfx('select'); return; }
    if (this.picks.length >= 5) { this.say('TAKE A CARD OUT FIRST'); if (HH.sfx) HH.sfx('error'); return; }
    this.picks.push(i); if (HH.sfx) HH.sfx('select');
  },
  remove(k) { if (k < this.picks.length) { this.picks.splice(k, 1); if (HH.sfx) HH.sfx('select'); } },
  finish() {
    // fill a short hand with the strongest cards left (the list is strongest first)
    const want = Math.min(5, this.list.length);
    for (let i = 0; i < this.list.length && this.picks.length < want; i++) if (!this.picks.includes(i)) this.picks.push(i);
    this.k.d = this.picks.map(i => this.list[i]);
    if (HH.sfx) HH.sfx('select');
    this.back();
  },
  show() { const L = layout(), row = Math.floor(this.cur / COLS); if (row < this.top) this.top = row; if (row >= this.top + L.rows) this.top = row - L.rows + 1; },
  pages() { const L = layout(); return Math.max(0, Math.ceil(this.list.length / COLS) - L.rows); },
  update() {
    this.t++;
    if (this.noteT > 0) this.noteT--;
    const i = I(), L = layout(), n = this.list.length;
    for (const tp of this.taps) {
      if (inR({ x: L.done.x - 4, y: 0, w: L.done.w + 8, h: L.done.h + 4 }, tp.x, tp.y)) { this.taps.length = 0; return this.finish(); }
      if (this.pages() && inR(L.up, tp.x, tp.y)) { this.top = Math.max(0, this.top - 1); continue; }
      if (this.pages() && inR(L.down, tp.x, tp.y)) { this.top = Math.min(this.pages(), this.top + 1); continue; }
      let hit = -1; for (let k = Math.min(4, this.picks.length - 1); k >= 0; k--) if (inR(L.deck[k], tp.x, tp.y)) { hit = k; break; }
      if (hit >= 0) { this.zone = 'deck'; this.slot = hit; this.remove(hit); continue; }
      const c = L.grid.findIndex(r => inR(r, tp.x, tp.y)), idx = c < 0 ? -1 : this.top * COLS + c;
      if (idx >= 0 && idx < n) { this.zone = 'grid'; this.cur = idx; this.toggle(idx); }
    }
    this.taps.length = 0;
    if (this.t < 4) return;
    if (i.pressed.B || i.pressed.start) return this.finish();
    if (this.zone === 'grid') {
      const col = this.cur % COLS, was = this.cur;
      if (i.rep('up') && this.cur >= COLS) this.cur -= COLS;
      if (i.rep('down') && this.cur + COLS < n) this.cur += COLS;
      else if (i.rep('down') && Math.floor(this.cur / COLS) < Math.floor((n - 1) / COLS)) this.cur = n - 1;
      if (i.rep('right') && col < COLS - 1 && this.cur + 1 < n) this.cur++;
      if (i.rep('left')) { if (col > 0) this.cur--; else { this.zone = 'deck'; this.slot = Math.min(4, Math.floor(this.cur / COLS) - this.top + 1); } }
      if (i.nav.next || i.nav.prev) this.cur = i.step(this.cur, n);
      if (i.pressed.A && n) this.toggle(this.cur);
      if (this.cur !== was) this.show(); // the page follows the cursor (the arrows scroll it freely)
    } else {
      if (i.rep('up')) this.slot = i.clamp(this.slot, -1, 5);
      if (i.rep('down')) this.slot = i.clamp(this.slot, 1, 5);
      if (i.rep('right')) { this.zone = 'grid'; this.cur = Math.min(n - 1, (this.top + Math.max(0, Math.min(L.rows - 1, this.slot - 1))) * COLS); }
      else if (i.pressed.A) this.remove(this.slot);
    }
  },
  render() { draw(this); },
};
if (HH.input && HH.input.NAV_STATES) HH.input.NAV_STATES.add('cardsdeck');

// ---------- drawing ----------
function background(ctx, L) {
  const m = U.mode(), h = L.h;
  if (m === 'classic') { G.fillRect(ctx, 0, 0, 256, h, 'k'); G.fillRect(ctx, 47, L.dy - 2, 1, h - L.dy - 2, 't3'); return; }
  const Uu = m === 'ultra';
  const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, Uu ? '#141a36' : '#171a2e'); bg.addColorStop(1, Uu ? '#07080f' : '#0a0b14');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, h);
  if (Uu) { const R = HH.rng(91); ctx.fillStyle = '#ffffff'; for (let k = 0; k < 70; k++) { ctx.globalAlpha = 0.15 + R() * 0.45; ctx.fillRect(R() * 256, R() * h, 0.6, 0.6); } ctx.globalAlpha = 1; }
  // the felt under the chosen 5
  ctx.save(); U.rr(ctx, 2, L.dy - 3, 44, L.deck[4].y + 44 - L.dy + 6, 3);
  ctx.fillStyle = Uu ? '#123a3a' : '#11302f'; ctx.fill();
  ctx.lineWidth = 0.7; ctx.strokeStyle = Uu ? '#c9953c' : 'rgba(156,240,216,0.4)'; ctx.stroke();
  ctx.restore();
}
function emptySlot(ctx, r) {
  if (U.mode() === 'classic') { G.fillRect(ctx, r.x, r.y, r.w, r.h, 'g4'); G.fillRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 'k'); G.textC(ctx, '+', r.x + r.w / 2, r.y + r.h / 2 - 3, 'g3'); return; }
  ctx.save(); U.rr(ctx, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 2.4);
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fill(); ctx.setLineDash([2, 2]); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(156,240,216,0.45)'; ctx.stroke();
  ctx.restore(); G.textC(ctx, '+', r.x + r.w / 2, r.y + r.h / 2 - 3, 'g3');
}
function arrow(ctx, r, up, on) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  ctx.save(); ctx.fillStyle = G.col(on ? 'y1' : 'g4'); ctx.beginPath();
  if (up) { ctx.moveTo(cx, cy - 4); ctx.lineTo(cx + 4, cy + 3); ctx.lineTo(cx - 4, cy + 3); }
  else { ctx.moveTo(cx, cy + 4); ctx.lineTo(cx + 4, cy - 3); ctx.lineTo(cx - 4, cy - 3); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function draw(st) {
  const ctx = G.ctx, L = layout(), n = st.list.length;
  ctx.save();
  background(ctx, L);
  // headings and DONE
  const hy = L.tall ? 4 : 3;
  G.textC(ctx, 'BRING', 24, hy, 'y1');
  G.text(ctx, 'YOUR CARDS: ' + n, L.gx, hy, 'y1');
  const touch = I().lastDevice === 'touch';
  U.panel(ctx, L.done.x, L.done.y, L.done.w, L.done.h);
  G.textC(ctx, 'DONE', L.done.x + L.done.w / 2, L.done.y + 3, 'w');
  // the chosen 5
  L.deck.forEach((r, k) => {
    const id = k < st.picks.length ? st.list[st.picks[k]] : null;
    if (id) C.drawCard(ctx, id, r.x, r.y, r.w, r.h, { owner: 0, sel: st.zone === 'deck' && st.slot === k });
    else emptySlot(ctx, r);
  });
  if (st.zone === 'deck') U.cursorBox(ctx, L.deck[st.slot], true);
  // the collection, a page of rows
  L.grid.forEach((r, c) => {
    const idx = st.top * COLS + c;
    if (idx >= n) return;
    const on = st.picks.includes(idx);
    C.drawCard(ctx, st.list[idx], r.x, r.y, r.w, r.h, { owner: 0, dim: on, sel: st.zone === 'grid' && st.cur === idx });
    if (on) { G.fillRect(ctx, r.x + 1, r.y + r.h - 10, 13, 9, 'k'); G.text(ctx, 'IN', r.x + 2, r.y + r.h - 9, 'b1'); } // in the 5: a tag in the free corner
  });
  if (st.zone === 'grid' && n) { const c = st.cur - st.top * COLS; if (c >= 0 && c < L.grid.length) U.cursorBox(ctx, L.grid[c], true); }
  if (st.pages()) { arrow(ctx, L.up, true, st.top > 0); arrow(ctx, L.down, false, st.top < st.pages()); }
  // the line under the grid: a note, or the card under the cursor
  const id = st.zone === 'grid' ? st.list[st.cur] : st.list[st.picks[st.slot]];
  const info = st.noteT > 0 ? st.note : id ? cardLine(id) : '';
  const iy = L.tall ? L.gb + 8 : L.h - 10;
  G.textC(ctx, info, (L.gx + L.gr) / 2, iy, st.noteT > 0 ? 'y1' : 'w');
  if (L.tall) G.textC(ctx, st.picks.length + ' OF 5 CHOSEN', (L.gx + L.gr) / 2, iy + 12, st.picks.length === 5 ? 'g2' : 'r1');
  ctx.restore();
  drawHint(st, touch);
}
const cardLine = (id) => { const c = C.CARDS[id]; return c.name + (c.el ? '  ' + c.el.toUpperCase() : '') + '  LV ' + c.lv; };
// the message bar under the screen (portrait and desktop)
function drawHint(st, touch) {
  const mc = G.mctx;
  if (!mc || HH.layout.mode === 'landscape') return;
  if (G.R > 1) { const gr = mc.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, '#10121f'); gr.addColorStop(1, '#07080f'); mc.fillStyle = gr; mc.fillRect(0, 0, 256, 32); }
  else G.fillRect(mc, 0, 0, 256, 32, 'k');
  G.textC(mc, 'CHOOSE THE 5 CARDS YOU BRING', 128, 6, 'y1');
  G.textC(mc, touch ? 'TAP A CARD TO BRING IT OR LEAVE IT' : 'ARROWS MOVE   SPACE PICKS   ESC DONE', 128, 18, 'g1');
}
C.deckUi = { layout };
})(globalThis.HH = globalThis.HH || {});

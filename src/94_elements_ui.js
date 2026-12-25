// Choosing arrows (E1) and pods (E3a), see 89_elements.js and 89_pods.js. The bow and the satchel
// each hold a rack of five kinds (plain, fire, frost, shock, poison), chosen two ways:
//  - The pause menu: A on the bow (or the pods) opens its row of five in the box on the left. Left
//    and right choose, A takes that kind and resumes, B goes back to the grid. Kinds with none left
//    are greyed out.
//  - The item swap: holding B for a moment stops play. Up and down choose the B item, and on the bow
//    or the pods left and right choose the kind (plain at the left end). Let go of B to take it.
// Also here: the Field Notes row that shows what each element does to a beast, and the painted
// element marks for Modern and Ultra.
(function (HH) {
'use strict';
const Gm = HH.game, EL = HH.elements, IT = HH.items, PD = HH.pods;
const menu = HH.states.menu;
if (!EL || !menu) return;
const g = () => HH.gfx;
const I = () => HH.input;

// ---------- the racks: the bow's arrows and the satchel's pods ----------
const RACKS = {
  bow: {
    has: () => EL.hasAny(), count: EL.count, equipped: EL.equipped, equip: EL.equip,
    icon: (el) => el ? ['i_arrow', EL.count(el) > 0 ? EL.PAL[el] : 'gray'] : ['i_arrow', (Gm.s.items.arrows || 1) > 1 ? 'silver' : 'brown'],
    name: (el) => el ? EL.NAME[el] + ' ARROWS' : 'ARROWS', max: (el) => el ? EL.MAX : IT.maxArrows(), what: 'ARROWS',
  },
};
if (PD) RACKS.bombs = {
  has: () => PD.hasAny(), count: PD.count, equipped: PD.equipped, equip: PD.equip,
  icon: (el) => ['bomb', el ? (PD.count(el) > 0 ? EL.PAL[el] : 'gray') : 'blue'],
  name: PD.NAME, max: (el) => el ? PD.MAX : Gm.s.maxBombs, what: 'PODS',
};
EL.RACKS = RACKS;
// the rack of a B item, when it has more than one kind to choose from
EL.rack = (id) => (RACKS[id] && IT.owned(id) && RACKS[id].has() ? RACKS[id] : null);
EL.canSwap = () => EL.bItems().length > 1 || Object.keys(RACKS).some(id => EL.rack(id));
// a rack's own kinds (the horn's tunes, H1), or the five element kinds; and whether a kind can be taken
const TY = (R) => R.types ? R.types() : EL.TYPES;
EL.rackTypes = TY;
const usable = (R, el) => (R.usable ? R.usable(el) : !el || R.count(el) > 0);
// the line under a rack's row: its name and count, or the rack's own words
const subOf = (R, el) => (R.sub ? R.sub(el) : R.name(el) + ' ' + R.count(el) + '/' + R.max(el));
const colOf = (R, el) => (R.col ? R.col(el) : el ? EL.COL[el] : 'w');
EL.usable = (el) => usable(RACKS.bow, el);

// ---------- the pause menu's row ----------
const enter0 = menu.enter;
menu.enter = function (from) { enter0.call(this, from); if (this.zone === 'quiver') this.zone = 'items'; };
const update0 = menu.update;
menu.update = function () {
  const i = I(), s = Gm.s;
  if (this.zone === 'quiver') {
    this.t++;
    const R = RACKS[this.rackId], n = TY(R).length;
    if (i.pressed.B || i.pressed.start || i.rep('up') || i.rep('down')) { this.zone = 'items'; HH.sfx && HH.sfx('select'); return; }
    if (i.rep('left')) this.q = i.clamp(this.q, -1, n);
    if (i.rep('right')) this.q = i.clamp(this.q, 1, n);
    this.q = i.step(this.q, n);
    if (i.pressed.A) {
      const el = TY(R)[this.q];
      if (!usable(R, el)) { HH.sfx && HH.sfx('error'); return; }
      R.equip(el); s.bSel = this.rackId;
      HH.sfx && HH.sfx('select'); HH.setState('play');
    }
    return;
  }
  // A on the bow or the pods opens its row, once there is more than one kind to choose
  const id = IT.BSLOTS[this.sel];
  if (this.zone === 'items' && EL.rack(id) && i.pressed.A && this.t > 4 && !this.ask) {
    this.t++;
    s.bSel = id; this.zone = 'quiver'; this.rackId = id; this.q = Math.max(0, TY(RACKS[id]).indexOf(RACKS[id].equipped()));
    HH.sfx && HH.sfx('select');
    return;
  }
  return update0.call(this);
};
// the item's own line under its name is the row
menu.ownLine = function (hid) { return !!EL.rack(hid) && (this.zone === 'quiver' || this.zone === 'items'); };
const render0 = menu.render;
menu.render = function () {
  render0.call(this);
  const s = Gm.s, on = this.zone === 'quiver';
  const hid = on ? this.rackId : this.zone === 'items' && IT.owned(IT.BSLOTS[this.sel]) ? IT.BSLOTS[this.sel] : s.bSel; // as the menu works it out
  const R = (on || this.zone === 'items') && EL.rack(hid);
  if (!R) return;
  const ctx = g().ctx, hy = HH.hudH, G = g();
  const cur = R.equipped();
  TY(R).forEach((el, k) => {
    const x = 8 + k * 20, y = hy + 66, [spr, pal] = R.icon(el);
    G.draw(ctx, spr, x, y, pal);
    if (el === cur && s.bSel === hid) { ctx.strokeStyle = G.col('p1'); ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, 19, 19); }
    if (on && this.q === k && ((this.t >> 3) & 1)) { ctx.strokeStyle = G.col('t1'); ctx.lineWidth = 1; ctx.strokeRect(x - 2.5, y - 2.5, 21, 21); }
    if (!R.noCount) { const c = String(R.count(el)); G.tiny(ctx, c, x + 17 - G.tinyW(c), y + 11, R.count(el) > 0 ? 'w' : 'g3'); }
  });
  if (on) {
    const el = TY(R)[this.q];
    G.text(ctx, subOf(R, el), 8, hy + 83, colOf(R, el));
  } else if (I().usingKeys()) { G.keycap(ctx, 'ENTER', 8, hy + 83); G.text(ctx, R.what, 8 + G.capTextW('ENTER') + 5, hy + 83, 'g3'); }
  else G.text(ctx, 'A TO CHOOSE ' + R.what, 8, hy + 83, 'g3');
};

// the second B item brings a one-time tip on how to swap
const give0 = IT.give;
IT.give = function (id) {
  const s = Gm.s, before = s ? EL.bItems().length : 0, r = give0.apply(this, arguments);
  if (s && before === 1 && EL.bItems().length === 2 && !s.flags.swapTip && Gm.after) {
    s.flags.swapTip = 1;
    Gm.after(64, () => Gm.say('HOLD ' + (I().usingKeys() ? I().keysFor('B') : 'B') + ' TO SWAP ITEMS. UP AND DOWN CHOOSE.', { wait: false, hold: 160 }));
  }
  return r;
};

// ---------- the item swap: hold B ----------
// A panel over the paused field. Up and down step through the B items you own, wrapping round; on
// the bow or the pods, left and right step through its five kinds, plain at the left end, without
// wrapping, so the far left is always the plain one. Let go of B to take what is chosen. A kind
// with none left can be looked at but not taken.
HH.states.bswap = {
  enter() {
    const s = Gm.s;
    this.t = 0; this.items = EL.bItems();
    this.i = Math.max(0, this.items.indexOf(s.bSel));
    this.qs = {};
    for (const id in RACKS) if (RACKS[id].has()) this.qs[id] = Math.max(0, TY(RACKS[id]).indexOf(RACKS[id].equipped()));
    HH.sfx && HH.sfx('select');
  },
  rack() { return EL.rack(this.items[this.i]); },
  get q() { return (this.qs && this.qs[this.items[this.i]]) || 0; },
  set q(v) { if (this.qs) this.qs[this.items[this.i]] = v; },
  onBow() { return this.items[this.i] === 'bow' && !!this.rack(); },
  update() {
    this.t++;
    const i = I(), n = this.items.length;
    if (n > 1 && (i.rep('up') || i.rep('down'))) { this.i = (this.i + (i.rep('up') ? -1 : 1) + n) % n; HH.sfx && HH.sfx('text'); }
    if (this.rack()) {
      const q = this.q + (i.rep('left') ? -1 : 0) + (i.rep('right') ? 1 : 0);
      if (q !== this.q && q >= 0 && q < TY(this.rack()).length) { this.qs[this.items[this.i]] = q; HH.sfx && HH.sfx('text'); }
    }
    if (i.held.B) return;
    const s = Gm.s, id = this.items[this.i], R = this.rack();
    if (id) s.bSel = id;
    if (R) {
      const el = TY(R)[this.q];
      if (usable(R, el)) R.equip(el); else { HH.sfx && HH.sfx('error'); HH.setState('play'); return; }
    }
    HH.sfx && HH.sfx('select');
    HH.setState('play');
  },
  render() {
    Gm.render();
    const ctx = g().ctx, G = g(), hy = HH.hudH, n = this.items.length;
    const px = 28, py = hy + 22, pw = 200, ph = 132, cx = 52, cy = py + 52;
    G.fillRect(ctx, px, py, pw, ph, 'g4'); G.fillRect(ctx, px + 1, py + 1, pw - 2, ph - 2, 'k');
    // the item column: the chosen one in the middle, its neighbours above and below
    const m = Math.min(n, 5), lo = -((m - 1) >> 1);
    for (let k = lo; k < lo + m; k++) {
      const id = this.items[((this.i + k) % n + n) % n], y = cy + k * 20;
      if (k === 0) { G.fillRect(ctx, cx - 3, y - 3, 22, 22, 't1'); G.fillRect(ctx, cx - 2, y - 2, 20, 20, 'k'); }
      ctx.globalAlpha = k === 0 ? 1 : 0.55;
      IT.drawIcon(ctx, id, cx, y);
      ctx.globalAlpha = 1;
    }
    if (n > 1) { // wrap marks: a small triangle above and below the column
      const ty = cy + lo * 20 - 8, by = cy + (lo + m) * 20 - 1;
      for (let r = 0; r < 3; r++) { G.fillRect(ctx, cx + 8 - r, ty + r, 1 + r * 2, 1, 'g3'); G.fillRect(ctx, cx + 8 - r, by + 2 - r, 1 + r * 2, 1, 'g3'); }
    }
    // the bow's arrows or the satchel's pods, plain at the left end
    const id = this.items[this.i], R = this.rack();
    let label = id ? IT.name(id) : '', lc = 'w', sub = '';
    if (R) {
      TY(R).forEach((el, k) => {
        const x = cx + 30 + k * 26, [spr, pal] = R.icon(el), on = this.q === k;
        if (on) { G.fillRect(ctx, x - 3, cy - 3, 22, 22, 't1'); G.fillRect(ctx, x - 2, cy - 2, 20, 20, 'k'); }
        G.draw(ctx, spr, x, cy, pal);
        if (!R.noCount) { const c = String(R.count(el)); G.tiny(ctx, c, x + 17 - G.tinyW(c), cy + 12, R.count(el) > 0 ? 'w' : 'g3'); }
      });
      const el = TY(R)[this.q];
      sub = subOf(R, el); lc = colOf(R, el);
      if (!usable(R, el)) sub += R.notYet ? '' : '  NONE LEFT';
      if (R.note) { const nt = R.note(el); if (nt) G.text(ctx, nt, cx + 30, cy + 36, 'g2'); }
    }
    G.text(ctx, label, cx + 30, cy - 18, 'w');
    if (sub) G.text(ctx, sub, cx + 30, cy + 24, lc);
    const keys = I().usingKeys(), hint = R ? 'UP/DOWN ITEM  LEFT/RIGHT ' + (R.one || (R.what === 'PODS' ? 'POD' : 'ARROW')) : 'UP/DOWN TO CHOOSE';
    G.text(ctx, hint, px + 8, py + ph - 26, 'g3');
    G.text(ctx, 'LET GO OF ' + (keys ? I().keysFor('B') : 'B') + ' TO TAKE IT', px + 8, py + ph - 14, 'g3');
  },
};

// ---------- Field Notes: what each element does to a beast ----------
// a mark per element: X2 weak, X1 normal, 1/2 resists, NO immune; a dash until it is known
const MARK = { W: ['X2', 'y1'], N: ['X1', 'g2'], R: ['1/2', 'g2'], I: ['NO', 'g3'] };
if (HH.lore) HH.lore.drawBeastExtra = function (ctx, id, x, y) {
  const G = g();
  EL.LIST.forEach((el, k) => {
    const gx = x + k * 23, known = EL.knows(id, el);
    G.draw(ctx, 'elg_' + el, gx, y, known ? EL.PAL[el] : 'gray');
    const [t, c] = known ? MARK[EL.affOf(id, el)] : ['-', 'g3'];
    G.tiny(ctx, t, gx + 10, y + 2, c);
  });
};

// ---------- Modern and Ultra: painted element marks ----------
const IC = HH.hdicons;
if (IC && IC.PAINT) {
  const css = (c, a) => a === undefined ? `rgb(${c.map(Math.round).join(',')})` : `rgba(${c.map(Math.round).join(',')},${a})`;
  const fillOut = (g2, c) => { g2.fillStyle = css(c.m); g2.fill(); g2.lineWidth = 1.1; g2.strokeStyle = css(c.d); g2.stroke(); };
  // an elemental arrow: a wooden shaft, the head and fletching in the element's colour, and a glow
  const arrow0 = IC.PAINT.i_arrow, ELP = Object.fromEntries(EL.LIST.map(el => [EL.PAL[el], el]));
  IC.PAINT.i_arrow = function (g2, c) {
    const el = ELP[c.pal];
    if (!el) return arrow0(g2, c);
    const k = EL.RGB[el].map(v => v * 255), hi = k.map(v => v + (255 - v) * 0.45), lo = k.map(v => v * 0.45);
    const gl = g2.createRadialGradient(8, 3, 0, 8, 3, 5.5); gl.addColorStop(0, css(k, 0.55)); gl.addColorStop(1, css(k, 0));
    g2.fillStyle = gl; g2.fillRect(1, -3, 14, 12);
    g2.lineCap = 'round'; g2.strokeStyle = css([60, 40, 24]); g2.lineWidth = 1.9; g2.beginPath(); g2.moveTo(8, 4); g2.lineTo(8, 13.4); g2.stroke();
    g2.strokeStyle = css([170, 118, 70]); g2.lineWidth = 0.9; g2.stroke();
    g2.beginPath(); g2.moveTo(8, 0.3); g2.lineTo(10.4, 4.6); g2.lineTo(8, 3.9); g2.lineTo(5.6, 4.6); g2.closePath();
    g2.fillStyle = css(hi); g2.fill(); g2.lineWidth = 0.5; g2.strokeStyle = css(lo); g2.stroke();
    for (const s of [-1, 1]) { g2.beginPath(); g2.moveTo(8, 11); g2.lineTo(8 + s * 2.7, 13.3); g2.lineTo(8 + s * 2.7, 15.5); g2.lineTo(8, 13.6); g2.closePath(); g2.fillStyle = css(k); g2.fill(); g2.strokeStyle = css(lo); g2.stroke(); }
  };
  Object.assign(IC.PAINT, {
    elg_fire(g2, c) {
      g2.beginPath(); g2.moveTo(8, 1); g2.bezierCurveTo(12, 5, 14, 8, 13, 11); g2.bezierCurveTo(12, 15, 4, 15, 3, 11); g2.bezierCurveTo(2, 8, 5, 7, 6, 4); g2.bezierCurveTo(7, 6, 8, 6, 8, 1); g2.closePath();
      fillOut(g2, c);
      g2.beginPath(); g2.ellipse(8, 11.2, 2.4, 2.8, 0, 0, Math.PI * 2); g2.fillStyle = css(c.l); g2.fill();
    },
    elg_frost(g2, c) {
      g2.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        g2.save(); g2.translate(8, 8); g2.rotate(k * Math.PI / 3);
        g2.strokeStyle = css(c.d); g2.lineWidth = 3; g2.beginPath(); g2.moveTo(0, -6.5); g2.lineTo(0, 6.5); g2.stroke();
        g2.strokeStyle = css(c.l); g2.lineWidth = 1.5; g2.beginPath(); g2.moveTo(0, -6.5); g2.lineTo(0, 6.5);
        for (const s of [-1, 1]) { g2.moveTo(0, s * 4); g2.lineTo(2, s * 5.8); g2.moveTo(0, s * 4); g2.lineTo(-2, s * 5.8); }
        g2.stroke(); g2.restore();
      }
    },
    elg_shock(g2, c) {
      g2.beginPath(); g2.moveTo(10, 0.5); g2.lineTo(3.5, 8.5); g2.lineTo(7.5, 8.5); g2.lineTo(5.5, 15.5); g2.lineTo(12.5, 6.5); g2.lineTo(8.5, 6.5); g2.closePath();
      fillOut(g2, c);
      g2.beginPath(); g2.moveTo(9, 2.5); g2.lineTo(5.5, 7.5); g2.lineWidth = 0.9; g2.strokeStyle = css(c.l); g2.stroke();
    },
    elg_poison(g2, c) {
      g2.beginPath(); g2.moveTo(8, 1); g2.bezierCurveTo(10, 5, 13.5, 7.5, 13.5, 10.5); g2.bezierCurveTo(13.5, 13.8, 11, 15.2, 8, 15.2); g2.bezierCurveTo(5, 15.2, 2.5, 13.8, 2.5, 10.5); g2.bezierCurveTo(2.5, 7.5, 6, 5, 8, 1); g2.closePath();
      fillOut(g2, c);
      g2.beginPath(); g2.arc(6, 10, 1.6, 0, Math.PI * 2); g2.fillStyle = css(c.l, 0.85); g2.fill();
      g2.beginPath(); g2.arc(9.8, 12, 0.9, 0, Math.PI * 2); g2.fill();
    },
  });
}

})(globalThis.HH = globalThis.HH || {});

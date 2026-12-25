// UI: title, file select, name entry, inventory, options and the save code dialog.
(function (HH) {
'use strict';
const Gm = HH.game;
const g = () => HH.gfx;
const I = () => HH.input;
const H = () => HH.hudH + 176;
const blankMsg = () => { if (HH.layout.mode !== 'landscape' && g().mctx) g().fillRect(g().mctx, 0, 0, 256, 32, 'k'); };
const cursor = (ctx, on, x, y) => { if (on) g().text(ctx, '}', x, y, 'y1'); };
const press = () => I().pressed.A; // outside the game a keyboard Start (Enter) arrives as A
const back = () => I().pressed.B;
// The shared Yes/No dialog. st.ask = { title, sub, yes, then }. NO is picked first; B, Esc and Start answer NO.
const ask = (title, sub, then) => ({ title, sub, yes: false, then });
function askUpdate(st) {
  const q = st.ask, i = I();
  if (!q) return false;
  if (i.rep('left') || i.nav.prev) q.yes = true; // YES sits on the left, NO on the right
  if (i.rep('right') || i.nav.next) q.yes = false;
  if (i.pressed.B || i.pressed.start) st.ask = null;
  else if (i.pressed.A) { st.ask = null; if (q.yes) q.then(); }
  return true;
}
HH.Q2_NAME = 'SEAWARD'; // starting a file under this name opens the Second Quest (Phase 7)

// ---------- title ----------
HH.states.title = {
  enter() { this.t = 0; },
  update() {
    this.t++;
    if (HH.dialogOpen) return;
    if (press() && this.t > 10) { HH.requestWakeLock && HH.requestWakeLock(); HH.setState('files'); }
  },
  render() {
    const ctx = g().ctx, h = H();
    g().fillRect(ctx, 0, 0, 256, h, 'b4');
    // simple horizon art: sea, sun, islands
    g().fillRect(ctx, 0, h * 0.55, 256, h * 0.45, 'b3');
    for (let i = 0; i < 6; i++) g().fillRect(ctx, 0, Math.round(h * 0.55 + i * 9 + ((this.t >> 4) + i) % 3), 256, 1, 'b2');
    ctx.fillStyle = g().col('y2'); ctx.beginPath(); ctx.arc(190, h * 0.55, 22, Math.PI, 0); ctx.fill();
    g().fillRect(ctx, 30, Math.round(h * 0.55) - 10, 50, 10, 'l3'); g().fillRect(ctx, 40, Math.round(h * 0.55) - 18, 26, 8, 'l3');
    g().fillRect(ctx, 150, Math.round(h * 0.55) - 6, 22, 6, 'l4');
    g().textC(ctx, 'HERO OF THE', 128, h * 0.18, 'y1');
    g().textC(ctx, 'HOLLOW ISLES', 128, h * 0.18 + 14, 'w');
    const kb = I().usingKeys();
    if ((this.t >> 5) & 1) g().textC(ctx, kb ? 'PRESS ENTER' : 'PRESS A', 128, h * 0.78, 'w');
    if (kb) {
      const it = I().controlsHelp().map(([k, w]) => [[k], '', w]);
      g().keyRow(ctx, it.slice(0, 2), 128, Math.round(h * 0.78) + 14);
      g().keyRow(ctx, it.slice(2), 128, Math.round(h * 0.78) + 27);
    }
    g().textC(ctx, 'V' + HH.VERSION, 128, h - 12, 'b1');
    blankMsg();
  },
};

// ---------- file select ----------
HH.states.files = {
  enter() { this.sel = 0; this.sub = null; this.ask = null; this.t = 0; this.slots = HH.saves.list(); this.note = ''; },
  rows() { return ['0', '1', '2', 'code', 'custom'].concat(HH.rush && HH.rush.any() ? ['rush'] : [], ['options']); }, // BOSS RUSH once a quest is won (B1)
  update() {
    this.t++;
    if (HH.dialogOpen) return;
    const i = I();
    if (askUpdate(this)) return;
    if (this.sub) return this.updateSub();
    const n = this.rows().length;
    if (i.rep('down')) this.sel = i.clamp(this.sel, 1, n);
    if (i.rep('up')) this.sel = i.clamp(this.sel, -1, n);
    this.sel = i.step(this.sel, n);
    if (back()) { HH.setState('title'); return; }
    if (!press() || this.t < 6) return;
    const r = this.rows()[this.sel];
    if (r === 'code') { HH.ui.openCode('import'); return; }
    if (r === 'options') { HH.setState('options', 'files'); return; }
    if (r === 'custom') { HH.setState('custom'); return; }
    if (r === 'rush') { HH.setState('rushmenu'); return; }
    const slot = +r;
    if (this.slots[slot]) { this.sub = { slot, sel: 0 }; }
    else HH.setState('name', slot);
  },
  subRows() { return ['PLAY', 'SAVE CODE', 'ERASE', 'BACK']; },
  updateSub() {
    const i = I(), sb = this.sub, rows = this.subRows();
    if (i.rep('right') || i.rep('down')) sb.sel = i.clamp(sb.sel, 1, rows.length);
    if (i.rep('left') || i.rep('up')) sb.sel = i.clamp(sb.sel, -1, rows.length);
    sb.sel = i.step(sb.sel, rows.length);
    if (back()) { this.sub = null; return; }
    if (!press()) return;
    const r = rows[sb.sel];
    if (r === 'PLAY') HH.saves.load(sb.slot);
    else if (r === 'SAVE CODE') HH.ui.openCode('export', HH.saves.encode(this.slots[sb.slot]));
    else if (r === 'ERASE') this.ask = ask('ERASE FILE ' + (sb.slot + 1) + '?', 'IT CANNOT BE UNDONE', () => { HH.saves.erase(sb.slot); this.slots = HH.saves.list(); this.sub = null; });
    else this.sub = null;
  },
  render() {
    const ctx = g().ctx, h = H();
    g().fillRect(ctx, 0, 0, 256, h, 'k');
    g().textC(ctx, 'SELECT A FILE', 128, 12, 'y1');
    const y0 = h > 200 ? 40 : 28, step = h > 200 ? 30 : 22;
    for (let k = 0; k < 3; k++) {
      const s = this.slots[k], y = y0 + k * step;
      cursor(ctx, this.sel === k && !this.sub, 18, y);
      g().text(ctx, String(k + 1), 30, y, 'g2');
      if (!s) { g().text(ctx, '- NEW FILE -', 44, y, 'g2'); continue; }
      g().text(ctx, s.name, 44, y, 'w');
      let bx = 44;
      for (const b of g().badgesFor(s)) bx += g().badge(ctx, b, bx, y + 10) + 3;
      const hearts = s.maxHp / 16;
      for (let j = 0; j < hearts; j++) g().text(ctx, '&', 160 + (j % 8) * 7, y + (j >= 8 ? 9 : 0), 'r2');
      if (s.deaths) g().text(ctx, 'X' + s.deaths, 222, y + 10, 'g3');
    }
    const yc = y0 + 3 * step;
    const LBL = { code: 'ENTER A SAVE CODE', custom: 'CUSTOM QUEST', rush: 'BOSS RUSH', options: 'OPTIONS' };
    this.rows().slice(3).forEach((r, j) => { cursor(ctx, this.sel === 3 + j && !this.sub, 18, yc + j * 14); g().text(ctx, LBL[r], 30, yc + j * 14, r === 'rush' ? 'y1' : 'w'); });
    if (this.sub) {
      const rows = this.subRows(), y = h - 30;
      g().fillRect(ctx, 0, y - 8, 256, 30, 'g4');
      g().text(ctx, 'FILE ' + (this.sub.slot + 1), 10, y - 3, 'y1');
      const fin = HH.rush && HH.rush.finishLine(this.slots[this.sub.slot]); // finish times (B1)
      if (fin) g().text(ctx, fin, 246 - g().textW(fin), y - 3, 'g1');
      let x = 10;
      rows.forEach((r, j) => { cursor(ctx, this.sub.sel === j, x, y + 9); g().text(ctx, r, x + 8, y + 9, this.sub.sel === j ? 'w' : 'g2'); x += g().textW(r) + 18; });
    }
    if (this.ask) askBox(ctx, this.ask, 0, h);
    blankMsg();
  },
};

// ---------- name entry ----------
HH.NAME_MAX = 16; // letters in a file's name
const GRID = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ-.\' ', '0123456789'];
HH.states.name = {
  enter(arg) {
    const slot = arg && typeof arg === 'object' ? arg.slot : arg;
    this.custom = arg && typeof arg === 'object' ? arg.custom : null;
    this.slot = slot; this.name = ''; this.cx = 0; this.cy = 0; this.t = 0;
    I().textHandler = (e) => {
      if (HH.stateName !== 'name' || HH.dialogOpen) return false;
      // Shift only changes letter case here: it must not also act as the item key (delete)
      if (e.key === 'Shift') return true;
      if (e.key === 'Backspace') { this.name = this.name.slice(0, -1); return true; }
      if (e.key.length === 1 && /[A-Za-z0-9 .'-]/.test(e.key) && this.name.length < HH.NAME_MAX) { this.name += e.key.toUpperCase(); return true; }
      return false;
    };
  },
  exit() { I().textHandler = null; },
  bottom() { return ['DEL', 'END', 'BACK']; },
  update() {
    this.t++;
    if (HH.dialogOpen) return;
    const i = I();
    const rows = GRID.length + 1;
    if (i.rep('down')) this.cy = i.clamp(this.cy, 1, rows);
    if (i.rep('up')) this.cy = i.clamp(this.cy, -1, rows);
    const w = this.cy < GRID.length ? 10 : 3;
    if (i.rep('right')) this.cx = i.clamp(this.cx, 1, w);
    if (i.rep('left')) this.cx = i.clamp(this.cx, -1, w);
    if (this.cx >= w) this.cx = w - 1;
    if (i.nav.back) { HH.setState(this.custom ? 'custom' : 'files'); return; }
    if (i.nav.next || i.nav.prev) { // reading order: the letter grid, then DEL, END, BACK
      const n = GRID.length * 10 + 3, k = i.step(this.cy < GRID.length ? this.cy * 10 + this.cx : GRID.length * 10 + this.cx, n);
      if (k < GRID.length * 10) { this.cy = (k / 10) | 0; this.cx = k % 10; } else { this.cy = GRID.length; this.cx = k - GRID.length * 10; }
    }
    // B works like Backspace: it deletes a letter, and with nothing left it waits (BACK leaves the screen)
    if (i.pressed.B && this.t > 4) { if (this.name) this.name = this.name.slice(0, -1); return; }
    if (!i.pressed.A || this.t < 6) return;
    if (this.cy < GRID.length) { if (this.name.length < HH.NAME_MAX) this.name += GRID[this.cy][this.cx]; if (this.name.length === HH.NAME_MAX) { this.cy = GRID.length; this.cx = 1; } }
    else if (this.cx === 0) this.name = this.name.slice(0, -1);
    else if (this.cx === 1) this.finish();
    else HH.setState(this.custom ? 'custom' : 'files');
  },
  finish() {
    const name = this.name.trim() || 'WREN';
    if (this.custom) { const save = HH.custom.newSave(name, this.custom); HH.saves.write(this.slot, save); HH.saves.startFrom(save, this.slot); return; }
    const q2 = name === HH.Q2_NAME && !!HH.quests.q2;
    const save = Gm.newSave(name, { quest: q2 ? 2 : 1, sword: 0 });
    HH.saves.write(this.slot, save);
    HH.saves.startFrom(save, this.slot);
  },
  render() {
    const ctx = g().ctx, h = H();
    g().fillRect(ctx, 0, 0, 256, h, 'k');
    const top = h > 200 ? 14 : 6;
    g().textC(ctx, 'REGISTER YOUR NAME', 128, top, 'y1');
    g().text(ctx, 'NAME', 40, top + 20, 'g2');
    const shown = this.name + ((this.t >> 4) & 1 && this.name.length < HH.NAME_MAX ? '_' : ' ');
    g().text(ctx, shown, 80, top + 20, 'w');
    g().fillRect(ctx, 80, top + 29, HH.NAME_MAX * g().adv, 1, 'g3');
    const gy = top + 40, step = h > 200 ? 16 : 13;
    GRID.forEach((row, ry) => {
      for (let k = 0; k < row.length; k++) {
        const on = this.cy === ry && this.cx === k;
        if (on) g().fillRect(ctx, 46 + k * 17, gy + ry * step - 3, 13, 13, 't3');
        g().text(ctx, row[k] === ' ' ? '_' : row[k], 50 + k * 17, gy + ry * step, on ? 'w' : 'g1');
      }
    });
    const by = gy + GRID.length * step + 6;
    const onRow = (k) => this.cy === GRID.length && this.cx === k;
    let x = 92;
    ['DEL', 'END', 'BACK'].forEach((l, j) => { cursor(ctx, onRow(j), x - 8, by); g().text(ctx, l, x, by, onRow(j) ? 'w' : 'g2'); x += g().textW(l) + 14; });
    blankMsg();
  },
};

// ---------- Custom Quest setup ----------
// A seed, the settings, the quest code to share, a spoiler log, then a name in a free file.
HH.states.custom = {
  enter() {
    const C = HH.custom;
    if (!this.set) { this.set = C.defaults(); this.seed = C.randomSeed(); }
    this.sel = 0; this.t = 0; this.note = ''; this.noteT = 0;
    I().textHandler = (e) => {
      if (HH.stateName !== 'custom' || HH.dialogOpen || this.rows()[this.sel] !== 'seed') return false;
      if (e.key === 'Backspace') { this.seed = this.seed.slice(0, -1); return true; }
      const ch = e.key.length === 1 ? e.key.toUpperCase() : '';
      if (ch && /[A-Z0-9]/.test(ch) && this.seed.length < 12) { this.seed += ch; return true; }
      return false;
    };
  },
  exit() { I().textHandler = null; },
  rows() { return ['seed'].concat(HH.custom.SETTINGS.map(s => s.k), ['code', 'paste', 'spoiler', 'start', 'back']); },
  code() { return HH.custom.encode(this.set, this.seed || 'A'); },
  say(t) { this.note = t; this.noteT = 150; HH.sfx && HH.sfx('error'); },
  update() {
    this.t++;
    if (HH.dialogOpen) return;
    const i = I(), C = HH.custom, rows = this.rows(), n = rows.length;
    if (this.noteT > 0) this.noteT--;
    if (i.rep('down')) this.sel = i.clamp(this.sel, 1, n);
    if (i.rep('up')) this.sel = i.clamp(this.sel, -1, n);
    this.sel = i.step(this.sel, n);
    if (back() && this.t > 4) { HH.setState('files'); return; }
    const r = rows[this.sel], st = C.SETTINGS.find(s => s.k === r);
    if (st) {
      const m = st.opts.length, v = this.set[r];
      const to = press() && this.t > 4 ? (v + 1) % m : i.rep('right') ? Math.min(m - 1, v + 1) : i.rep('left') ? Math.max(0, v - 1) : v;
      if (to !== v) { this.set[r] = to; HH.sfx && HH.sfx('select'); }
      return;
    }
    if (!press() || this.t < 6) return;
    if (r === 'seed') { this.seed = C.randomSeed(); HH.sfx && HH.sfx('select'); }
    else if (r === 'code') ui.openCode('export', this.code(), { title: 'Your quest code. The same code makes the same quest on any device, so share it with friends.' });
    else if (r === 'paste') ui.openCode('import', '', { title: 'Paste a quest code (it starts with CQ).', ok: 'USE', onOk: (text) => {
      const p = C.parse(text); if (p.error) return p.error;
      this.set = p.set; this.seed = p.seed; return null;
    } });
    else if (r === 'spoiler') {
      const gen = C.generate(this.code());
      if (gen.error) this.say(gen.error);
      else ui.openCode('export', C.spoiler(this.code()), { title: 'Spoiler log: where everything is, and one route to the end.', tall: true });
    } else if (r === 'start') {
      const slot = HH.saves.list().findIndex(x => !x);
      if (slot < 0) { this.say('ALL FILES ARE FULL. ERASE ONE FIRST.'); return; }
      const gen = C.generate(this.code());
      if (gen.error) { this.say(gen.error); return; }
      HH.setState('name', { slot, custom: gen.code });
    } else HH.setState('files');
  },
  render() {
    const ctx = g().ctx, h = H(), C = HH.custom, rows = this.rows();
    g().fillRect(ctx, 0, 0, 256, h, 'k');
    g().textC(ctx, 'CUSTOM QUEST', 128, 6, 'y1');
    // rows as far apart as fit the screen, every row shown (the last ends 10 above the bottom)
    const y0 = h > 200 ? 24 : 18, step = Math.min(h > 200 ? 15 : 11, Math.floor((h - y0 - 14) / (rows.length - 1)));
    const LABEL = { seed: 'SEED', code: 'QUEST CODE', paste: 'ENTER A QUEST CODE', spoiler: 'SPOILER LOG', start: 'START', back: 'BACK' };
    rows.forEach((r, k) => {
      const y = y0 + k * step + (k > C.SETTINGS.length ? 4 : 0), on = this.sel === k;
      const st = C.SETTINGS.find(s => s.k === r);
      cursor(ctx, on, 8, y);
      g().text(ctx, st ? st.name : LABEL[r], 18, y, on ? 'w' : r === 'start' ? 't2' : 'g2', 112);
      let v = st ? st.opts[this.set[r]] : r === 'seed' ? (this.seed || '') + (on && (this.t >> 4) & 1 ? '_' : '') : r === 'code' ? this.code() : '';
      if (v) g().text(ctx, v, 142, y, on ? 'y1' : 'w', 100);
      if (st && on) { g().text(ctx, '<', 134, y, 'y1'); g().text(ctx, '>', 244, y, 'y1'); }
    });
    if (this.noteT > 0) { g().fillRect(ctx, 0, h - 14, 256, 12, 'g4'); g().textC(ctx, this.note, 128, h - 12, 'y1'); }
    blankMsg();
  },
};

// ---------- inventory (pause) ----------
const SYS0 = ['SAVE', 'CODE', 'OPTIONS', 'QUIT'], SYS1 = ['NOTES'].concat(SYS0);
let SYS = SYS0; // NOTES (the Field Notes book) joins once the Lore Lens is found
HH.states.menu = {
  enter(from) {
    const s = Gm.s;
    SYS = Gm.rush ? ['OPTIONS', 'QUIT'] : s.items.lens ? SYS1 : SYS0; // the rush (B1) keeps no file
    this.t = 0; this.zone = 'items'; this.note = ''; this.noteT = 0;
    const idx = HH.items.BSLOTS.indexOf(s.bSel);
    this.sel = idx >= 0 ? idx : 0; this.sys = 0; this.ask = null;
    if (from === 'book') this.zone = 'sys';
  },
  update() {
    this.t++;
    if (HH.dialogOpen) return;
    const i = I(), s = Gm.s, IT = HH.items;
    if (this.noteT > 0) this.noteT--;
    if (askUpdate(this)) return;
    if ((i.pressed.start || i.pressed.B) && this.t > 4) { HH.setState('play'); return; }
    if (i.nav.next || i.nav.prev) {
      const seq = IT.BSLOTS.map((id, k) => IT.owned(id) ? ['items', k] : null).filter(Boolean).concat(SYS.map((x, k) => ['sys', k]));
      const at = Math.max(0, seq.findIndex(([z, k]) => z === this.zone && k === (z === 'items' ? this.sel : this.sys)));
      const [z, k] = seq[i.step(at, seq.length)];
      this.zone = z; if (z === 'items') this.sel = k; else this.sys = k;
      return;
    }
    if (this.zone === 'items') {
      const col = this.sel % 4, row = (this.sel / 4) | 0, rows = IT.BSLOTS.length / 4;
      if (i.rep('right')) this.sel = row * 4 + Math.min(3, col + 1);
      if (i.rep('left')) this.sel = row * 4 + Math.max(0, col - 1);
      if (i.rep('down')) { if (row < rows - 1) this.sel += 4; else this.zone = 'sys'; }
      if (i.rep('up') && row > 0) this.sel -= 4;
      // moving only highlights; A (Enter or Space, the touch A) puts the highlighted item on B and resumes
      const id = IT.BSLOTS[this.sel];
      if (i.pressed.A && this.t > 4 && IT.owned(id)) { s.bSel = id; HH.sfx && HH.sfx('select'); HH.setState('play'); }
    } else {
      if (i.rep('right')) this.sys = i.clamp(this.sys, 1, SYS.length);
      if (i.rep('left')) this.sys = i.clamp(this.sys, -1, SYS.length);
      if (i.rep('up')) this.zone = 'items';
      if (i.pressed.A && this.t > 4) this.runSys(SYS[this.sys]);
    }
  },
  runSys(k) {
    const SV = HH.saves;
    if (k === 'SAVE') {
      if (SV.slot === null) { const free = SV.list().findIndex(x => !x); SV.slot = free >= 0 ? free : null; }
      const ok = SV.slot !== null && SV.saveCurrent();
      this.note = ok ? 'SAVED TO FILE ' + (SV.slot + 1) : (SV.slot === null ? 'ALL FILES ARE FULL' : 'COULD NOT SAVE. USE A SAVE CODE.'); this.noteT = 120;
      HH.sfx && HH.sfx(ok ? 'item' : 'error');
    } else if (k === 'NOTES') HH.setState('book');
    else if (k === 'CODE') HH.ui.openCode('export', SV.encode(SV.snapshot()));
    else if (k === 'OPTIONS') HH.setState('options', 'menu');
    else if (k === 'QUIT') {
      this.noteT = 0;
      if (Gm.rush) { this.ask = ask('LEAVE THE RUSH?', 'THIS RUN IS NOT RECORDED', () => { HH.rush.end(); HH.setState('rushmenu'); }); return; }
      this.ask = ask('QUIT TO THE TITLE?', Gm.unsaved() ? 'UNSAVED PROGRESS IS LOST' : 'YOUR GAME IS SAVED', () => HH.setState('title'));
    }
  },
  render() {
    Gm.render();
    const ctx = g().ctx, hy = HH.hudH, s = Gm.s, IT = HH.items;
    g().fillRect(ctx, 0, hy, 256, 176, 'k');
    g().text(ctx, 'INVENTORY', 8, hy + 6, 'y1');
    { // this game's quest, past the first
      const bs = g().badgesFor(s); let bx = 248 - bs.reduce((a, b) => a + g().badgeW(b), 0) - 3 * (bs.length - 1);
      for (const b of bs) bx += g().badge(ctx, b, bx, hy + 5) + 3;
    }
    // the highlighted item (the one on B while the cursor is elsewhere), and whether it is on B
    const hid = this.zone === 'items' && IT.owned(IT.BSLOTS[this.sel]) ? IT.BSLOTS[this.sel] : s.bSel;
    g().fillRect(ctx, 16, hy + 22, 28, 28, 'g4'); g().fillRect(ctx, 17, hy + 23, 26, 26, 'k');
    if (hid) IT.drawIcon(ctx, hid, 22, hy + 28);
    g().text(ctx, hid ? IT.name(hid === 'tonic' && !s.potion ? 'letter' : hid) : 'NO ITEM', 8, hy + 56, 'w');
    if (hid === 'tonic' && s.potion) g().text(ctx, 'DOSES ' + s.potion, 8, hy + 66, 'g2');
    const kb = I().usingKeys();
    if (!hid || (this.ownLine && this.ownLine(hid))) { /* nothing to say, or another module says it (the bow's arrows) */ }
    else if (hid === s.bSel) g().text(ctx, 'ON B NOW', 8, hy + 76, 'p1');
    else if (kb) { g().keycap(ctx, 'ENTER', 8, hy + 76); g().text(ctx, 'TO EQUIP', 8 + g().capTextW('ENTER') + 5, hy + 76, 'g3'); }
    else g().text(ctx, 'A TO EQUIP', 8, hy + 76, 'g3');
    // keyboard, and no room for the key strip under the game: a short form inside the picture
    const inside = kb && !(HH.keybar && HH.keybar.shown);
    if (inside && this.noteT <= 0) {
      g().keyRow(ctx, [[['ENTER'], '', 'SELECT'], [['TAB'], '', 'NEXT']], 128, hy + 156);
      g().keyRow(ctx, [[['ESC'], '', 'RESUME']], 128, hy + 167);
    }
    // B item grid
    const GR = IT.grid(hy), rows = GR.rows, ch = GR.ch, tight = rows > 3; // more rows, a little tighter
    g().fillRect(ctx, 118, GR.top, 4 * 30 + 6, rows * ch + 6, 'g4'); g().fillRect(ctx, 119, GR.top + 1, 4 * 30 + 4, rows * ch + 4, 'k');
    IT.BSLOTS.forEach((id, k) => {
      const [x, y] = GR.xy(k);
      if (id && id === s.bSel) { ctx.strokeStyle = g().col('p1'); ctx.lineWidth = 1; ctx.strokeRect(x + 1.5, y - (tight ? -0.5 : 0.5), 21, tight ? 18 : 20); g().tiny(ctx, 'B', x + 19, y + 13, 'p1'); } // what is on B now
      if (IT.owned(id)) IT.drawIcon(ctx, id, x + 4, y + 2);
      if (this.zone === 'items' && this.sel === k && ((this.t >> 3) & 1)) { ctx.strokeStyle = g().col('t1'); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y - (tight ? 0.5 : 1.5), 23, tight ? 20 : 22); }
    });
    // treasures
    g().text(ctx, 'TREASURES', 8, hy + 92, 'y1');
    { // closer together when the row is full
      // errand tokens being carried join the treasures (the relic row's right end holds the charms)
      const tr = IT.PASSIVE.filter(id => s.items[id]).concat(s.items.sword ? ['sword' + s.items.sword] : [], HH.errands ? HH.errands.TOKENS.filter(t => s.items[t]) : []);
      const step = Math.min(19, Math.floor(242 / Math.max(1, tr.length)));
      tr.forEach((id, k) => IT.drawIcon(ctx, id, 8 + k * step, hy + 102));
    }
    { // counts above the treasures, which may fill the row
      const c = [];
      if (s.bombs || s.items.bombs) c.push('PODS ' + s.bombs + '/' + s.maxBombs);
      if (s.arrows || s.items.bow) c.push('ARROWS ' + (s.arrows || 0) + '/' + IT.maxArrows());
      if (c.length) g().tiny(ctx, c.join('  '), 248 - g().tinyW(c.join('  ')), hy + 94, 'g2');
    }
    // relic shards
    g().text(ctx, 'RELIC', 8, hy + 126, 'y1');
    for (let k = 0; k < HH.SHARDS; k++) g().draw(ctx, 'shard', 42 + k * 13, hy + 120, k < (s.shards || 0) ? 'gold' : 'dark'); // the charms sit to the right (94_wardens_ui.js)
    // system row
    let sx = 8;
    SYS.forEach((k, j) => {
      const on = this.zone === 'sys' && this.sys === j;
      const sy = inside ? hy + 142 : hy + 152;
      cursor(ctx, on, sx, sy);
      g().text(ctx, k, sx + 8, sy, on ? 'w' : 'g2');
      if (k === 'SAVE') { const un = Gm.unsaved(); g().tiny(ctx, un ? 'UNSAVED' : 'SAVED', sx + 8, sy + 10, un ? 'y1' : 't2'); }
      sx += g().textW(k) + (SYS.length > 4 ? 16 : 22);
    });
    if (this.noteT > 0) { g().fillRect(ctx, 0, hy + 162, 256, 12, 'g4'); g().textC(ctx, this.note, 128, hy + 164, 'y1'); }
    if (this.ask) askBox(ctx, this.ask, hy, 176);
  },
};

// A classic Yes/No box over the screen below the HUD; the answer in white has the cursor beside it.
function askBox(ctx, q, top, hh) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, top, 256, hh);
  const w = Math.max(184, g().textW(q.sub) + 24, g().textW(q.title) + 24), x = 128 - (w >> 1), h = 66, y = top + ((hh - h) >> 1);
  g().frame(ctx, x, y, w, h, 'y1', g().R > 1 ? 'rgba(16,22,38,0.97)' : null, 3);
  g().textC(ctx, q.title, 128, y + 10, 'w');
  g().textC(ctx, q.sub, 128, y + 24, 'g2');
  [['YES', 92, true], ['NO', 148, false]].forEach(([l, bx, v]) => {
    const on = q.yes === v;
    cursor(ctx, on, bx - 8, y + 46);
    g().text(ctx, l, bx, y + 46, on ? 'w' : 'g3');
  });
}

// ---------- options ----------
const OPTS = [
  ['GRAPHICS', 'gfx', ['modern', 'ultra', 'classic', 'blocky'], ['MODERN', 'ULTRA', 'CLASSIC', 'BLOCKY']],
  ['MUSIC', 'music', [0, 0.3, 0.6, 1], ['OFF', 'LOW', 'MID', 'HIGH']],
  ['SOUND', 'sfx', [0, 0.4, 0.8, 1], ['OFF', 'LOW', 'MID', 'HIGH']],
  ['HAPTICS', 'haptics', [true, false], ['ON', 'OFF']],
  ['CONTROLS', 'controls', ['auto', 'touch', 'keys'], ['AUTO', 'TOUCH', 'KEYS']],
  // CLASSIC: round buttons, a tap counts on or near one. ZONES: the whole button side is shared out,
  // every spot going to the nearest button, shown as bare letters
  ['TOUCH BUTTONS', 'touchStyle', ['classic', 'zones'], ['CLASSIC', 'ZONES']],
  // the slow settings are for looking closely at the drawing: 1/30 runs 2 game frames a second
  ['GAME SPEED', 'speed', [1, 0.75, 0.5, 0.25, 0.1, 1 / 30], ['100%', '75%', '50%', '25%', '10%', '2 FPS']],
  ['COLOUR-BLIND', 'colorBlind', [false, true], ['OFF', 'ON']],
  ['HOLD TO ATTACK', 'holdAttack', [false, true], ['OFF', 'ON']],
  // FREE: a stick or the touch joystick walks at its own angle, slower at a light tilt (keys stay 8-way)
  ['MOVEMENT', 'diagonal', [false, true, 'free'], ['4-WAY', '8-WAY', 'FREE']],
  ['AUTOSAVE', 'autosave', [true, false], ['ON', 'OFF']],
  ['AUTO ANTIDOTE', 'autoCure', [true, false], ['ON', 'OFF']], // drunk by itself when poisoned (E2)
  ['MAP ON SCREEN', 'showMap', [false, true], ['OFF', 'ON']],
  ['PLAY TIMER', 'playTimer', [false, true], ['OFF', 'ON']], // the file's play time over the top of the screen (B1)
];
HH.applyOptions = function () {
  const o = HH.options;
  HH.speed = o.speed;
  HH.gfx.setColorBlind(!!o.colorBlind);
  if (HH.gfx.screen && HH.gfx.R !== HH.gfx.wantR()) HH.gfx.layout();
  if (Gm.s) { Gm.diagonal = !!o.diagonal; Gm.freeMove = o.diagonal === 'free'; }
  if (HH.hasDOM && HH.gfx.layout) HH.gfx.layout();
};
HH.states.options = {
  enter(from) { this.from = from || 'files'; this.sel = 0; this.t = 0; this.top = 0; },
  list() { return OPTS; },
  update() {
    this.t++;
    const i = I(), O = this.list(), n = O.length + 2;
    if (i.rep('down')) this.sel = i.clamp(this.sel, 1, n);
    if (i.rep('up')) this.sel = i.clamp(this.sel, -1, n);
    this.sel = i.step(this.sel, n);
    const leave = () => { HH.saveOptions(); HH.setState(this.from); };
    if (i.pressed.B) { leave(); return; }
    if (this.sel === O.length) { if (i.pressed.A && this.t > 4) { HH.saveOptions(); HH.setState('keys', this.from); } return; }
    if (this.sel === O.length + 1) { if (i.pressed.A && this.t > 4) leave(); return; }
    const [, key, vals] = O[this.sel];
    let k = vals.indexOf(HH.options[key]); if (k < 0) k = 0;
    // arrows stop at the first and last value; A (the one-button way to change it) still cycles
    const to = i.pressed.A && this.t > 4 ? (k + 1) % vals.length : i.rep('right') ? Math.min(vals.length - 1, k + 1) : i.rep('left') ? Math.max(0, k - 1) : k;
    if (to !== k) { HH.options[key] = vals[to]; HH.applyOptions(); HH.sfx && HH.sfx('text'); }
  },
  render() {
    const ctx = g().ctx, h = H(), O = this.list();
    g().fillRect(ctx, 0, 0, 256, h, 'k');
    g().textC(ctx, 'OPTIONS', 128, 8, 'y1');
    const step = h > 200 ? 16 : 13, y0 = h > 200 ? 28 : 22;
    // rows past the bottom scroll: the list keeps the selected row in view
    const fit = Math.floor((h - y0 - 4) / step), total = O.length + 2;
    if (this.top === undefined) this.top = 0;
    this.top = Math.max(0, Math.min(this.top, this.sel, total - fit), this.sel - fit + 1);
    const top = Math.max(0, Math.min(this.top, total - fit));
    if (top > 0) g().textC(ctx, '^', 240, y0, 'g3');
    if (top + fit < total) g().textC(ctx, '~', 240, y0 + (fit - 1) * step, 'g3');
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0 - 3, 256, fit * step); ctx.clip();
    O.forEach(([label, key, vals, names], k) => {
      const y = y0 + (k - top) * step;
      cursor(ctx, this.sel === k, 12, y);
      g().text(ctx, label, 22, y, this.sel === k ? 'w' : 'g2');
      let v = vals.indexOf(HH.options[key]); if (v < 0) v = 0;
      g().text(ctx, '< ' + names[v] + ' >', 170, y, this.sel === k ? 't1' : 'g1');
    });
    const yk = y0 + (O.length - top) * step;
    cursor(ctx, this.sel === O.length, 12, yk); g().text(ctx, 'KEYBOARD KEYS', 22, yk, this.sel === O.length ? 'w' : 'g2');
    g().text(ctx, '>', 170, yk, this.sel === O.length ? 't1' : 'g1');
    const yb = yk + step;
    cursor(ctx, this.sel === O.length + 1, 12, yb); g().text(ctx, 'BACK', 22, yb, 'w');
    ctx.restore();
    blankMsg();
  },
};

// ---------- keyboard keys: two keys per action, pick a slot and press the new key ----------
HH.states.keys = {
  enter(from) { this.from = from || 'files'; this.sel = 0; this.slot = 0; this.t = 0; this.note = ''; this.ask = null; },
  rows() { return I().REMAP.length + 2; }, // actions, RESET, BACK
  update() {
    this.t++;
    const i = I(), n = this.rows(), R = I().REMAP;
    if (i.remapNote) { this.note = i.remapNote; i.remapNote = null; }
    if (i.remapping) return; // waiting for a key
    if (askUpdate(this)) return;
    if (i.rep('down')) this.sel = i.clamp(this.sel, 1, n);
    if (i.rep('up')) this.sel = i.clamp(this.sel, -1, n);
    if (this.sel < R.length && i.rep('left')) this.slot = 0;
    if (this.sel < R.length && i.rep('right')) this.slot = 1;
    if (i.nav.next || i.nav.prev) { // reading order: each action's main then second key, then RESET and BACK
      const m = R.length * 2 + 2, k = i.step(this.sel < R.length ? this.sel * 2 + this.slot : R.length * 2 + this.sel - R.length, m);
      if (k < R.length * 2) { this.sel = k >> 1; this.slot = k & 1; } else this.sel = R.length + k - R.length * 2;
    }
    if (i.pressed.B && this.t > 4) { HH.setState('options', this.from); return; }
    if (!i.pressed.A || this.t <= 4) return;
    if (this.sel === R.length) { this.ask = ask('RESET ALL KEYS?', 'YOUR OWN KEYS ARE LOST', () => { i.resetKeys(); this.note = 'KEYS RESET'; HH.sfx && HH.sfx('item'); }); return; }
    if (this.sel === R.length + 1) { HH.setState('options', this.from); return; }
    i.remapping = { act: R[this.sel][0], slot: this.slot };
    this.note = '';
    HH.sfx && HH.sfx('text');
  },
  render() {
    const ctx = g().ctx, h = H(), i = I(), R = i.REMAP, big = h > 200;
    g().fillRect(ctx, 0, 0, 256, h, 'k');
    g().textC(ctx, 'KEYBOARD KEYS', 128, 8, 'y1');
    const step = big ? 15 : 12, y0 = big ? 26 : 22;
    g().text(ctx, 'MAIN', 120, y0 - 2, 'g3'); g().text(ctx, 'SECOND', 186, y0 - 2, 'g3');
    R.forEach(([act, label], k) => {
      const y = y0 + 10 + k * step, on = this.sel === k;
      cursor(ctx, on, 12, y);
      g().text(ctx, label, 22, y, on ? 'w' : 'g2');
      const keys = i.map[act] || [];
      for (let s = 0; s < 2; s++) {
        const x = s ? 186 : 120, wait = i.remapping && i.remapping.act === act && i.remapping.slot === s;
        const txt = wait ? ((this.t >> 3) & 1 ? 'PRESS A KEY' : '') : keys[s] ? i.keyName(keys[s]) : '---';
        const sel = on && this.slot === s;
        if (sel && !wait) g().fillRect(ctx, x - 3, y - 2, 60, 11, 't4');
        g().text(ctx, txt, x, y, wait ? 'y1' : sel ? 'w' : keys[s] ? 'g1' : (s ? 'g3' : 'r2'));
      }
    });
    let yr = y0 + 10 + R.length * step;
    if (big) { // menus have their own keys, which stay as they are
      g().text(ctx, 'IN MENUS: ARROWS, ENTER, ESC, TAB', 22, yr + 2, 'g3'); g().tiny(ctx, 'FIXED', 226, yr + 3, 'g3');
      yr += step + 4;
    }
    yr += 4;
    cursor(ctx, this.sel === R.length, 12, yr); g().text(ctx, 'RESET TO DEFAULTS', 22, yr, this.sel === R.length ? 'w' : 'g2');
    cursor(ctx, this.sel === R.length + 1, 12, yr + step); g().text(ctx, 'BACK', 22, yr + step, 'w');
    const lost = i.unbound(), yh = h - 14;
    if (i.remapping) g().keyRow(ctx, [[[], '', 'PRESS A KEY'], [['BKSP'], '', 'CLEAR'], [['ESC'], '', 'CANCEL']], 128, yh);
    else if (lost.length) g().textC(ctx, 'NO KEY FOR: ' + lost.map(a => R.find(r => r[0] === a)[1]).join(', '), 128, yh, 'r2');
    else if (this.note) g().textC(ctx, this.note, 128, yh, 'y1');
    else g().keyRow(ctx, [[['ENTER'], '', 'PICK A KEY'], [['ESC'], '', 'BACK']], 128, yh);
    if (this.ask) askBox(ctx, this.ask, 0, h);
    blankMsg();
  },
};

// ---------- save code dialog (DOM: the sandbox refuses prompt()) ----------
const ui = HH.ui = {};
ui.openCode = function (mode, code, opts) {
  opts = opts || {};
  ui.codeOpts = opts;
  if (!HH.hasDOM) { ui.last = { mode, code, opts }; return; }
  const dlg = document.getElementById('dlg');
  if (!dlg) return;
  const ta = document.getElementById('dlgText'), msg = document.getElementById('dlgMsg');
  const ok = document.getElementById('dlgOk'), cp = document.getElementById('dlgCopy');
  document.getElementById('dlgTitle').textContent = opts.title || (mode === 'export' ? 'Your save code. Keep it somewhere safe; it restores this game on any device.' : 'Paste a save code to load it into a free file.');
  ok.textContent = opts.ok || 'LOAD';
  ta.style.height = opts.tall ? 'min(55vh, 420px)' : '';
  ta.style.whiteSpace = opts.tall ? 'pre' : ''; ta.style.wordBreak = opts.tall ? 'normal' : '';
  ta.value = code || ''; ta.readOnly = mode === 'export';
  msg.textContent = '';
  ok.style.display = mode === 'import' ? '' : 'none';
  cp.style.display = mode === 'export' ? '' : 'none';
  dlg.hidden = false; HH.dialogOpen = true; HH.input.clear();
  if (mode === 'import') setTimeout(() => ta.focus(), 50); else ta.select();
};
ui.closeCode = function () {
  const dlg = document.getElementById('dlg');
  if (dlg) dlg.hidden = true;
  HH.dialogOpen = false; HH.input.clear();
};
ui.importCode = function (text) {
  const r = HH.saves.decode(text);
  if (r.error) return r.error;
  const list = HH.saves.list();
  let slot = list.findIndex(x => !x);
  if (slot < 0) return 'ALL THREE FILES ARE IN USE. ERASE ONE FIRST.';
  HH.saves.write(slot, r.save);
  return { slot, save: r.save };
};
ui.setup = function () {
  const dlg = document.getElementById('dlg');
  if (!dlg) return;
  const ta = document.getElementById('dlgText'), msg = document.getElementById('dlgMsg');
  document.getElementById('dlgClose').addEventListener('click', ui.closeCode);
  document.getElementById('dlgCopy').addEventListener('click', () => {
    const done = () => { msg.textContent = 'Copied.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, () => { ta.select(); msg.textContent = 'Select the text and copy it.'; });
    else { ta.select(); msg.textContent = 'Select the text and copy it.'; }
  });
  document.getElementById('dlgOk').addEventListener('click', () => {
    if (ui.codeOpts && ui.codeOpts.onOk) {
      const err = ui.codeOpts.onOk(ta.value);
      if (err) { msg.textContent = err.charAt(0) + err.slice(1).toLowerCase(); return; }
      ui.closeCode(); return;
    }
    const r = ui.importCode(ta.value);
    if (typeof r === 'string') { msg.textContent = r.charAt(0) + r.slice(1).toLowerCase(); return; }
    ui.closeCode();
    HH.saves.startFrom(r.save, r.slot);
    HH.game.savedFrames = r.save.frames || 0; // the code was written to a file
  });
};

})(globalThis.HH = globalThis.HH || {});

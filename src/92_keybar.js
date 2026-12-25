// Keyboard help under the game: the keys for the screen in view, as keycaps with the action beside each.
// Shown on desktop when the player is using the keyboard and the window has room below the game;
// otherwise the pause menu draws a short form inside the picture (see 90_ui.js).
(function (HH) {
'use strict';
const I = () => HH.input;
const uniq = (a) => [...new Set(a.filter(Boolean))];
const caps = (...acts) => uniq([].concat(...acts.map(a => (a.startsWith('=') ? [a.slice(1)] : I().caps(a)))));
const NAV = () => [[['TAB'], '', 'NEXT'], [['SHIFT', 'TAB'], '+', 'PREVIOUS']];
const BACK = (w) => [['ESC'], '', w || 'BACK']; // in menus only Esc goes back; Shift is kept for Shift+Tab
const SEL = (w) => [['ENTER'], '', w]; // menus use fixed keys: arrows, Enter, Esc, Tab
// the arrow keys, whatever the movement keys are in play
const ARW = (d) => (d === 'ud' ? '^ ~' : d === 'lr' ? '{ }' : '{ ^ ~ }');

// Rows of [keys, joiner, what] for the current screen.
function hints() {
  const st = HH.stateName, S = HH.state || {}, Gm = HH.game;
  const mv = st === 'play' ? I().moveCap : ARW;
  if (S.ask && st !== 'play') return [[[[mv('lr')], '', 'YES / NO'], SEL('ANSWER'), BACK('NO')]]; // the Yes/No dialog
  switch (st) {
    case 'play': {
      const r = [[[mv()], '', 'MOVE'], [caps('A'), '/', 'SWORD'], [caps('B'), '/', 'ITEM']];
      if (Gm && Gm.s && Gm.s.items.lens) r.push([caps('C'), '/', 'LENS']);
      if (Gm && Gm.s && HH.elements && HH.elements.canSwap()) r.push([caps('B'), '', 'HOLD: SWAP']);
      r.push([caps('start'), '/', 'MENU']);
      return [r];
    }
    case 'menu': return [[[[mv()], '', 'CHOOSE'], SEL('SELECT'), BACK('RESUME')], NAV()];
    case 'book': return [[[[mv('ud')], '', 'CHOOSE'], [[mv('lr')], '', 'BEASTS / ITEMS'], BACK()], NAV()];
    case 'gameover': return [[[[mv('ud')], '', 'CHOOSE'], SEL('SELECT')], NAV()];
    case 'title': return [[SEL('START')]];
    case 'files': return [[S.sub ? [[mv('lr')], '', 'CHOOSE'] : [[mv('ud')], '', 'CHOOSE'], SEL(S.sub ? 'SELECT' : 'OPEN')], NAV().concat([BACK()])];
    case 'name': return [[[[mv()], '', 'CHOOSE'], SEL('PICK'), [['A-Z'], '', 'TYPE'], [['BACKSPACE'], '', 'DELETE']], NAV().concat([BACK()])];
    case 'options': return [[[[mv('ud')], '', 'CHOOSE'], [[mv('lr')], '', 'CHANGE'], SEL('SELECT')], NAV().concat([BACK()])];
    case 'keys':
      if (I().remapping) return [[[[], '', 'PRESS THE NEW KEY'], [['BACKSPACE'], '', 'CLEAR'], [['ESC'], '', 'CANCEL']]];
      return [[[[mv()], '', 'CHOOSE'], SEL('CHANGE')], NAV().concat([BACK()])];
    default: return [];
  }
}

const ARROWS = { '^': '↑', '~': '↓', '{': '←', '}': '→' };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shown = (s) => esc(String(s).replace(/[\^~{}]/g, c => ARROWS[c]));
function html(rows, note) {
  return rows.map(r => '<div class="row">' + r.map(([ks, j, w]) => '<span class="it">' +
    ks.map(k => '<kbd>' + shown(k) + '</kbd>').join('<span class="j">' + esc(j) + '</span>') + (w ? '<span>' + esc(w) + '</span>' : '') + '</span>').join('') + '</div>').join('') +
    (note ? '<div class="note">Change keys in&nbsp; OPTIONS › KEYBOARD KEYS</div>' : '');
}

const KB = HH.keybar = { shown: false, last: '', wantedLast: null };
KB.hints = hints;
KB.height = () => 92;
KB.wanted = () => !!(HH.hasDOM && HH.input && HH.input.usingKeys());
KB.place = function (on, y, W) {
  KB.shown = !!on;
  if (!HH.hasDOM) return;
  const el = document.getElementById('keybar');
  if (!el) return;
  el.style.display = on ? 'block' : 'none';
  if (!on) return;
  el.style.top = Math.round(y) + 'px';
  el.style.fontSize = Math.max(11, Math.min(15, Math.round(6 * (HH.layout.scale || 2)))) + 'px';
  KB.last = '';
};
// called after each rendered frame: follow the device in use and the screen in view
KB.tick = function () {
  if (!HH.hasDOM) return;
  const w = KB.wanted();
  if (w !== KB.wantedLast) { KB.wantedLast = w; if (HH.gfx && HH.gfx.layout) HH.gfx.layout(); }
  if (!KB.shown || (HH.frame & 3)) return;
  const rows = hints(), key = HH.stateName + JSON.stringify(rows);
  if (key === KB.last) return;
  KB.last = key;
  const el = document.getElementById('keybar');
  if (el) el.innerHTML = html(rows, rows.length && HH.stateName !== 'keys');
};
})(globalThis.HH = globalThis.HH || {});

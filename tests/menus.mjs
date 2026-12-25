// Menu cursors stop at the edges: no menu wraps from the last choice to the first (or back) with the
// arrows, the touch pad or Tab. The Yes/No dialog and the map's two tabs go left and right by position.
import { loadHH, test, eq, ok } from './lib.mjs';

export async function run() {
  const HH = loadHH();
  const I = HH.input, S = HH.states;
  const tap = (dir, n = 1) => { for (let k = 0; k < n; k++) { HH.runFrames(1, { [dir]: true }); HH.runFrames(2); } };
  const open = (name, arg) => { HH.setState(name, arg); HH.runFrames(12); };

  test('menus: lists stop at the top and the bottom', () => {
    HH.quickStart();
    open('files');
    const n = S.files.rows().length;
    tap('up'); eq(S.files.sel, 0, 'files: up from the top stays');
    tap('down', n + 3); eq(S.files.sel, n - 1, 'files: down past the bottom stays');
    open('options', 'files');
    tap('up'); eq(S.options.sel, 0, 'options: top');
    tap('down', 40); eq(S.options.sel, HH.states.options.list().length + 1, 'options: bottom');
    open('gameover');
    const m = S.gameover.options().length;
    tap('up'); eq(S.gameover.sel, 0, 'game over: top');
    tap('down', m + 2); eq(S.gameover.sel, m - 1, 'game over: bottom');
    open('custom');
    tap('up'); eq(S.custom.sel, 0, 'custom setup: top');
    tap('down', 30); eq(S.custom.sel, S.custom.rows().length - 1, 'custom setup: bottom');
  });

  test('menus: setting values stop at their ends with the arrows, and A still steps through them', () => {
    open('options', 'files');
    const O = S.options.list(), k = O.findIndex(o => o[2].length >= 3), [, key, vals] = O[k];
    S.options.sel = k;
    HH.options[key] = vals[0];
    tap('left'); eq(HH.options[key], vals[0], 'left at the first value stays');
    tap('right', vals.length + 2); eq(HH.options[key], vals[vals.length - 1], 'right at the last value stays');
    HH.runFrames(1, { A: true }); HH.runFrames(2); eq(HH.options[key], vals[0], 'A steps on from the last value to the first');
    HH.options[key] = vals[1]; HH.applyOptions && HH.applyOptions();
  });

  test('menus: grids stop at their edges (name letters, pause items and system row)', () => {
    open('name', 0);
    tap('up'); eq(S.name.cy, 0, 'name: top row');
    tap('left'); eq(S.name.cx, 0, 'name: left column');
    tap('right', 14); eq(S.name.cx, 9, 'name: right column');
    tap('down', 12); ok(S.name.cy >= 1 && S.name.cx <= 2, 'name: bottom row');
    const last = S.name.cy; tap('down'); eq(S.name.cy, last, 'name: below the bottom row stays');
    // a name takes up to 16 letters, and the cursor moves to END at the 16th
    open('name', 0); HH.runFrames(8);
    for (let i = 0; i < 16; i++) { HH.runFrames(1, { A: true }); HH.runFrames(1); }
    eq(S.name.name, 'A'.repeat(16), 'name: 16 letters');
    ok(S.name.cy === 4 && S.name.cx === 1, 'name: full, the cursor is on END');
    HH.quickStart();
    open('menu');
    S.menu.zone = 'items'; S.menu.sel = 0;
    tap('left'); eq(S.menu.sel, 0, 'pause: left edge');
    tap('right', 6); eq(S.menu.sel, 3, 'pause: right edge');
    S.menu.zone = 'sys'; S.menu.sys = 0;
    tap('left'); eq(S.menu.sys, 0, 'pause system row: left edge');
    tap('right', 12); ok(S.menu.sys > 0 && S.menu.zone === 'sys', 'pause system row: moves right');
    const end = S.menu.sys; tap('right'); eq(S.menu.sys, end, 'pause system row: right edge');
  });

  test('pause: moving the cursor only highlights; A puts the highlighted item on B; leaving changes nothing', () => {
    HH.quickStart();
    const G = HH.game, s = G.s, IT = HH.items;
    Object.assign(s.items, { boom: 1, bombs: 1, bow: 1 }); s.bSel = 'boom';
    open('menu');
    eq(S.menu.sel, IT.BSLOTS.indexOf('boom'), 'the cursor starts on the item on B');
    tap('right'); eq(IT.BSLOTS[S.menu.sel], 'bombs', 'cursor on the pods'); eq(s.bSel, 'boom', 'moving does not equip');
    I.kbNav.next = true; HH.runFrames(1); HH.runFrames(2); // Tab
    eq(IT.BSLOTS[S.menu.sel], 'bow', 'Tab moves on'); eq(s.bSel, 'boom', 'Tab does not equip');
    HH.runFrames(1, { B: true }); HH.runFrames(2);
    eq(HH.stateName, 'play', 'B leaves the menu'); eq(s.bSel, 'boom', 'leaving keeps the item on B');
    open('menu'); tap('right');
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    eq(s.bSel, 'bombs', 'A equips the highlighted item'); eq(HH.stateName, 'play', 'and resumes');
    open('menu'); S.menu.sel = IT.BSLOTS.indexOf('feather'); s.items.feather = 0;
    HH.runFrames(1, { A: true }); HH.runFrames(2);
    eq(s.bSel, 'bombs', 'A on an empty slot does nothing'); eq(HH.stateName, 'menu', 'and stays in the menu');
    HH.setState('play');
  });

  test('options: GAME SPEED goes down to 2 frames a second and survives a save', () => {
    const row = HH.states.options.list().find(r => r[1] === 'speed');
    ok(row && row[2].includes(1 / 30) && row[3].includes('2 FPS'), 'a 2 FPS setting');
    const keep = HH.options.speed;
    HH.options.speed = 1 / 30; HH.applyOptions(); eq(HH.speed, 1 / 30, 'applied');
    eq(JSON.parse(JSON.stringify(HH.options)).speed, 1 / 30, 'same value after saving');
    HH.options.speed = keep; HH.applyOptions();
  });

  test('menus: Tab stops at the ends too', () => {
    I.nav.next = true; eq(I.step(4, 5), 4, 'Tab at the end stays'); eq(I.step(1, 5), 2, 'Tab moves on');
    I.nav.next = false; I.nav.prev = true; eq(I.step(0, 5), 0, 'Shift+Tab at the start stays'); eq(I.step(3, 5), 2, 'Shift+Tab moves back');
    I.nav.prev = false;
  });

  test('menus: Yes/No goes by position, and the map tabs and Field Notes tabs stop at the ends', () => {
    open('files');
    S.files.ask = { title: 'T', sub: 'S', yes: false, then() {} };
    tap('right'); eq(S.files.ask.yes, false, 'right on NO stays on NO');
    tap('left'); eq(S.files.ask.yes, true, 'left goes to YES');
    tap('left'); eq(S.files.ask.yes, true, 'left on YES stays on YES');
    tap('right'); eq(S.files.ask.yes, false, 'right goes to NO');
    S.files.ask = null;
    HH.quickStart();
    open('map', 'menu');
    S.map.tab = 'up';
    tap('left'); eq(S.map.tab, 'up', 'map: SURFACE is the left end');
    tap('right'); eq(S.map.tab, 'down', 'map: right to BELOW');
    tap('right'); eq(S.map.tab, 'down', 'map: BELOW is the right end');
    open('book');
    const T = HH.lore.TABS();
    S.book.tab = T[0]; tap('left'); eq(S.book.tab, T[0], 'notes: first tab stays');
    S.book.tab = T[T.length - 1]; tap('right'); eq(S.book.tab, T[T.length - 1], 'notes: last tab stays');
  });
}

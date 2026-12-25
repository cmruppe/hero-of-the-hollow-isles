// The bottles in the pause menu (E2, see 89_herostatus.js): the item grid's fourth row. A on a bottle
// that would help now (an antidote while poisoned, water while burning or poisoned) uses it at once and
// resumes; otherwise A puts it on B. The box on the left says what the bottle does.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items, HS = HH.herostatus, G = HH.gfx;
if (!HS) return;
const menu = HH.states.menu;
if (menu) {
  const mupd0 = menu.update;
  menu.update = function () {
    const i = HH.input, k = HS.slot(IT.BSLOTS[this.sel]);
    if (!HH.dialogOpen && !this.ask && this.zone === 'items' && k >= 0 && i.pressed.A && this.t > 4 && IT.owned(IT.BSLOTS[this.sel])) {
      const act = HS.use(k);
      if (act === 'drink' || act === 'pour') { HS.useBottle(Gm.player, k); Gm.s.bSel = IT.BSLOTS[this.sel]; HH.setState('play'); return; }
    }
    return mupd0.call(this);
  };
  const mren0 = menu.render;
  menu.render = function () {
    mren0.call(this);
    const s = Gm.s, hid = this.zone === 'items' && IT.owned(IT.BSLOTS[this.sel]) ? IT.BSLOTS[this.sel] : s.bSel, k = HS.slot(hid);
    if (k < 0 || this.zone !== 'items') return;
    G.text(G.ctx, HS.DOES[HS.bottles()[k] || 'empty'], 8, HH.hudH + 66, 'g2', 104);
  };
}

})(globalThis.HH = globalThis.HH || {});

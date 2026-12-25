// The charms row of the pause menu: the wardens' charms sit at the right end of the relic row.
// Move down from the item grid onto them; A wears the highlighted charm (or takes it off), and
// only one is worn at a time. The box on the left names the charm under the cursor.
(function (HH) {
'use strict';
const Gm = HH.game, WD = HH.wardens, IT = HH.items;
const menu = HH.states.menu;
if (!menu || !WD) return;
const g = () => HH.gfx;
const X0 = 164, STEP = 18;
WD.menuRect = (k) => ({ x: X0 + k * STEP, y: HH.hudH + 120, w: 16, h: 16 });

const enter0 = menu.enter;
menu.enter = function (from) { enter0.call(this, from); this.ch = 0; };

const update0 = menu.update;
menu.update = function () {
  const i = HH.input, own = WD.owned();
  if (HH.dialogOpen || this.ask || !own.length) return update0.call(this);
  if (this.zone === 'items') {
    const rows = IT.BSLOTS.length / 4, row = (this.sel / 4) | 0;
    if (row === rows - 1 && i.rep('down')) { this.zone = 'charms'; this.ch = Math.max(0, own.indexOf(WD.worn())); return; }
  } else if (this.zone === 'sys') {
    if (i.rep('up')) { this.zone = 'charms'; this.ch = Math.max(0, own.indexOf(WD.worn())); return; }
  } else if (this.zone === 'charms') {
    this.t++;
    if (this.noteT > 0) this.noteT--;
    if ((i.pressed.start || i.pressed.B) && this.t > 4) { HH.setState('play'); return; }
    this.ch = Math.min(this.ch, own.length - 1);
    if (i.rep('right')) this.ch = i.clamp(this.ch, 1, own.length);
    if (i.rep('left')) this.ch = i.clamp(this.ch, -1, own.length);
    if (i.rep('up')) this.zone = 'items';
    else if (i.rep('down')) this.zone = 'sys';
    else if (i.pressed.A && this.t > 4) {
      const id = own[this.ch], on = WD.worn() === id;
      WD.wear(on ? null : id);
      this.note = on ? IT.name(id) + ' TAKEN OFF' : IT.name(id) + ' WORN'; this.noteT = 90;
      HH.sfx && HH.sfx('select');
    }
    return;
  }
  update0.call(this);
};

const render0 = menu.render;
menu.render = function () {
  render0.call(this);
  const own = WD.owned();
  if (!own.length) return;
  const ctx = g().ctx, hy = HH.hudH, worn = WD.worn();
  own.forEach((id, k) => {
    const r = WD.menuRect(k);
    if (id === worn) { ctx.strokeStyle = g().col('p1'); ctx.lineWidth = 1; ctx.strokeRect(r.x - 1.5, r.y - 1.5, 19, 19); }
    IT.drawIcon(ctx, id, r.x, r.y);
    if (this.zone === 'charms' && this.ch === k && ((this.t >> 3) & 1)) { ctx.strokeStyle = g().col('t1'); ctx.lineWidth = 1; ctx.strokeRect(r.x - 2.5, r.y - 2.5, 21, 21); }
  });
  if (this.zone !== 'charms') return;
  // the box on the left names the charm under the cursor
  const id = own[Math.min(this.ch, own.length - 1)], G = g();
  G.fillRect(ctx, 0, hy + 20, 112, 66, 'k');
  G.fillRect(ctx, 16, hy + 22, 28, 28, 'g4'); G.fillRect(ctx, 17, hy + 23, 26, 26, 'k');
  IT.drawIcon(ctx, id, 22, hy + 28);
  G.text(ctx, IT.name(id), 8, hy + 56, 'w');
  const el = WD.CHARM_EL[id];
  G.text(ctx, el ? 'HALVES ' + el.toUpperCase() : 'STATUSES PASS FAST', 8, hy + 66, 'g2');
  if (id === worn) G.text(ctx, 'WORN NOW', 8, hy + 76, 'p1');
  else G.text(ctx, HH.input.usingKeys() ? 'ENTER TO WEAR' : 'A TO WEAR', 8, hy + 76, 'g3');
};
})(globalThis.HH = globalThis.HH || {});

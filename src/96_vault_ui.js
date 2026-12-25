// The big key on the HUD (V1, see 84_bigkey.js): a small gold key beside the key count while the hero
// is in a vault whose big key they hold. Every mode draws the HUD through Gm.drawHud.
(function (HH) {
'use strict';
const Gm = HH.game, BK = HH.bigkey;
if (!BK) return;
const inVault = () => Gm.vault && (Gm.area === 'dungeon' || Gm.area === 'cellar');
const hud0 = Gm.drawHud;
Gm.drawHud = function (ctx) {
  hud0.apply(this, arguments);
  if (inVault() && BK.has(Gm.vault.n)) HH.gfx.draw(ctx, 'i_bigkey', 116, 23, 'bigkey');
};
const extra0 = Gm.hudExtra;
Gm.hudExtra = function () { return (extra0 ? extra0.apply(this, arguments) : '') + (inVault() && BK.has(Gm.vault.n) ? '/bk' : ''); };

// a champion's room is never one of the dark rooms (the Lampwing, V1b, brings its own dark)
const isDark0 = HH.game.isDark;
// The Lampwing's room is dark while the moth lives, lantern or no lantern (77_minis_new.js)
const lampRoom = (r) => r && r.rdef && r.rdef.mini === 'lampwing' && r === HH.game.room && HH.newMinis && HH.newMinis.lampAlive();
if (isDark0) HH.game.isDark = function (room) { const r = room || HH.game.room; if (r && r.rdef && r.rdef.mini) return !!lampRoom(r); return isDark0.call(this, room); };
const isLit0 = HH.game.isLit;
if (isLit0) HH.game.isLit = function (room) {
  const r = room || HH.game.room;
  if (lampRoom(r)) {
    const s = HH.game.s;
    if (s && s.items.lantern && !s.flags.lampTold && !HH.game.msg) { s.flags.lampTold = 1; HH.game.say('THE MOTH\'S DUST SMOTHERS EVERY FLAME BUT ITS OWN.', { wait: false, hold: 150 }); }
    return false;
  }
  return isLit0.call(this, room);
};

})(globalThis.HH = globalThis.HH || {});

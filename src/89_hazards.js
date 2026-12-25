// Floor hazards in vault rooms: conveyor belts carry the hero along, ice keeps the hero sliding
// after letting go. A hop (Spring Feather) clears both. Enemies are not affected.
(function (HH) {
'use strict';
const Gm = HH.game, W = HH.world;
const Z = HH.hazards = { BELT: 0.55, KEEP: 0.94, GRIP: 0.2 };

// the tile under the hero's feet
Z.under = function (p, room) {
  const f = p.feet();
  return W.tt(room.get(Math.floor((f.x + f.w / 2) / 16), Math.floor((f.y + f.h / 2) / 16)));
};
Z.step = function (px, py) {
  const p = Gm.player, room = Gm.room;
  if (!p || !room || Gm.area !== 'dungeon' || p.airborne() || p.state === 'dead') { if (p) p.iceV = null; return; }
  const t = Z.under(p, room);
  if (t.conv) {
    p.moveAxis(room, t.conv[0], 0, t.conv[0] ? Z.BELT : 0);
    p.moveAxis(room, 0, t.conv[1], t.conv[1] ? Z.BELT : 0);
  }
  if (!t.ice) { p.iceV = null; return; }
  const v = p.iceV || (p.iceV = { x: 0, y: 0 });
  if (p.moving) { v.x += ((p.x - px) - v.x) * Z.GRIP; v.y += ((p.y - py) - v.y) * Z.GRIP; return; }
  // let go: keep sliding the way the hero was going until a wall stops it
  const mx = p.moveAxis(room, Math.sign(v.x), 0, Math.abs(v.x)), my = p.moveAxis(room, 0, Math.sign(v.y), Math.abs(v.y));
  v.x = mx < Math.abs(v.x) - 0.01 ? 0 : v.x * Z.KEEP; v.y = my < Math.abs(v.y) - 0.01 ? 0 : v.y * Z.KEEP;
  if (Math.abs(v.x) < 0.05) v.x = 0; if (Math.abs(v.y) < 0.05) v.y = 0;
};
const up0 = Gm.update;
Gm.update = function () {
  const p = Gm.player, live = p && !Gm.msg && !Gm.dying && !Gm.scroll && !Gm.transition;
  const px = p ? p.x : 0, py = p ? p.y : 0;
  up0();
  if (live && !Gm.msg && !Gm.scroll && !Gm.transition && Gm.player === p) Z.step(px, py);
};

})(globalThis.HH = globalThis.HH || {});

// Heart pieces lying out on the open land (Quest 2 and Custom Quest; see 67_pieces.js): one on its
// screen until taken, remembered in the save as got 'hp:<id>'.
(function (HH) {
'use strict';
const Gm = HH.game;

const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0.call(this, room);
  const p = room && room.kind === 'ow' && room.screen && room.screen.info && room.screen.info.piece;
  if (p && !Gm.s.got['hp:' + p.id]) Gm.spawn(new HH.Pickup(p.x * 16, p.y * 16, 'item', { timed: false, fixed: true, item: 'piece', pieceId: p.id }));
};
const special0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  if (!pk.pieceId) { if (special0) special0(pk); return; }
  Gm.s.got['hp:' + pk.pieceId] = 1;
  HH.items.give('piece');
  Gm.player.holdUp('piece', 50);
  HH.sfx && HH.sfx('item');
};
// how many pieces a quest holds in all, and how many the hero has found (Field Notes, tests)
HH.pieces = {
  total(Q) {
    if (!Q || !Q.pieces) return 0;
    const g = HH.logic.build(Q);
    return g.locs.reduce((a, l) => a + l.gives.filter(x => x === 'piece').length, 0);
  },
};

})(globalThis.HH = globalThis.HH || {});

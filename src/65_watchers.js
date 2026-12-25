// Watcher caves (H1): three per quest, each a two-wide cave mouth with a stone watcher asleep before each
// half (51_overworld.js stamps them, 94_tunes.js wakes them). The Waking tune lies in a ruin's hall
// (Hollowmark in Quest 1, Gravelight in Quest 2); Custom Quest places its own (94_tunes.js TN.placeWatchers).
// Side rewards: Quest 1 has no heart pieces, so a cache, a card and warden ore; Quest 2 two pieces (its
// heartstones stay whole: 52, the ruins' two, and these two) and warden ore.
(function (HH) {
'use strict';
const QS = HH.quests;
const W = (at, item, text) => ({ at, type: 'gift', hidden: 'wake', item, text, watch: true });
QS.WATCH_TEXT = [
  'THE WATCHERS KEPT THIS FOR ONE WHO COULD WAKE THEM. IT IS YOURS.',
  'DUST, AND OLD QUIET. SOMETHING WAS LEFT HERE, LONG AGO, FOR YOU.',
  'THE WATCHERS DREAMED OF A HORN. THEY LEFT THIS FOR WHOEVER PLAYED IT.',
];
QS.WATCH_Q1 = {
  watch1: W([12, 10], 'cache', QS.WATCH_TEXT[0]),
  watch2: W([2, 10], 'card:bone_g', QS.WATCH_TEXT[1]),
  watch3: W([13, 0], 'ore', QS.WATCH_TEXT[2]),
};
QS.WATCH_Q2 = {
  watch1: W([4, 8], 'piece', QS.WATCH_TEXT[0]),
  watch2: W([25, 10], 'piece', QS.WATCH_TEXT[1]),
  watch3: W([23, 0], 'ore', QS.WATCH_TEXT[2]),
};

})(globalThis.HH = globalThis.HH || {});

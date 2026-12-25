// Regional overworld themes (M1): each region of the overworld has its own theme (HH.audio.REGION).
// Meadow and forest keep "Isles Road"; highland and summit "Long Steppe"; the desert "Glass Sands";
// swamp and graveyard "Moor Lament"; the lake "Haul Away the Tide"; the volcano "Ember Drums".
// Towns, warden lairs and caves keep their own music: this wraps last, after them, and only
// changes the plain overworld song.
// A step over a border keeps the theme playing; it changes once the hero has stayed a moment
// (about a second and a half) on the new side, and then fades across (see startSong).
(function (HH) {
'use strict';
const A = HH.audio;
if (!A || !A.want) return;
A.REGION_HOLD = 90; // frames on the new side before its theme takes over
A.regionSong = function () {
  const G = HH.game, r = G.room, M = G.Q && G.Q.macro;
  const b = r && r.kind === 'ow' ? (r.biome || (M && M.biome[r.sy] && M.biome[r.sy][r.sx])) : null;
  return (b && A.REGION[b]) || 'ow';
};
const want0 = A.want;
A.want = function () {
  const w = want0();
  if (w !== 'ow') return w;
  const G = HH.game, song = A.regionSong(), now = (G.s && G.s.frames) || 0;
  const R = G.musicRegion || (G.musicRegion = { song, at: now });
  if (R.song !== song) { R.song = song; R.at = now; }
  if (song !== A.track && A.REGIONAL.has(A.track) && now - R.at < A.REGION_HOLD) return A.track;
  return song;
};
})(globalThis.HH = globalThis.HH || {});

// Where each Quest 1 and Quest 2 vault room lies under the map: { vault: { room (as drawn in the vault
// tables): 'screen x,y' } }. Fixed: made once by tools/underlay.mjs, then kept (and free to edit by hand).
// CAVE_MOVES: caves (and Quest 2's fourth vault) moved a few screens to make room (old>new), for older saves.
(function (HH) {
'use strict';
const QS = HH.quests;
QS.UNDER_Q1 = {
  10: { '3,7': '8,4', '3,6': '8,5', '3,5': '8,6', '3,4': '8,7', '3,3': '7,7', '3,2': '7,8' },
};
// Quest 1's vaults 1-9 are drawn on their screens (65_vaults_q1.js, V3): the drawing gives the table
for (const [n, def] of Object.entries(QS.VAULTS_Q1)) if (def.underMap) QS.UNDER_Q1[n] = def.underMap;
QS.UNDER_Q2 = {
  10: { '3,7': '21,4', '3,6': '21,5', '3,5': '21,6', '3,4': '21,7', '3,3': '21,8', '3,2': '21,9' },
};
// and so are Quest 2's (67_vaults_q2.js, V3b)
for (const [n, def] of Object.entries(QS.VAULTS_Q2)) if (def.underMap) QS.UNDER_Q2[n] = def.underMap;
QS.CAVE_MOVES = { 1: '28,2>27,3;4,1>4,0;2,2>1,2;16,1>16,0;16,3>17,3;23,2>24,0', 2: '10,3>11,2;2,1>3,1;1,3>4,3;14,1>14,0;29,2>28,3;30,6>31,6;3,12>2,10;21,1>21,0;20,3>22,3;19,3>17,3;2,4>5,4;3,2>3,3' };
})(globalThis.HH = globalThis.HH || {});

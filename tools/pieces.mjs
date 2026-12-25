// Picks the new heart-piece places for Quest 2 once and writes them to src/67_pieces_q2.js: 14 hidden
// caves and 14 pieces out on the open land, spread far from everything else (QS.pieceSpots, seeded).
// Once written, the table is Quest 2's layout: run this again only to start over.
// Run: node tools/pieces.mjs [--write]
import fs from 'node:fs';
import { loadHH, root } from '../tests/lib.mjs';
const HH = loadHH({ skip: ['99_main.js', '67_pieces_q2.js'] });
const QS = HH.quests;
const Q = QS.q2(); // no table yet: heartstones still whole
const spots = QS.pieceSpots(Q, HH.rng(HH.hash('hollow-q2-pieces')));
if (!spots) { console.log('no room'); process.exit(1); }
for (const [id, c] of Object.entries(spots.caves)) console.log('cave', id, c.at + '', c.hidden, Q.macro.biome[c.at[1]][c.at[0]]);
for (const [id, at] of Object.entries(spots.open)) console.log('open', id, at + '', Q.macro.biome[at[1]][at[0]]);
if (process.argv.includes('--write')) {
  const caves = Object.entries(spots.caves).map(([id, c]) => `    ${id}: { at: [${c.at}], hidden: '${c.hidden}', text: ${JSON.stringify(c.text).replace(/"/g, "'")} },`).join('\n');
  const open = Object.entries(spots.open).map(([id, at]) => `    ${id}: [${at}],`).join('\n');
  fs.writeFileSync(root + '/src/67_pieces_q2.js', `// Quest 2's new heart-piece places (see 67_pieces.js). Fixed: made once by tools/pieces.mjs, then
// kept (and free to edit by hand). caves: hidden caves holding a piece; open: pieces out on the land.
(function (HH) {
'use strict';
HH.quests.PIECES_Q2 = {
  caves: {
${caves}
  },
  open: {
${open}
  },
};
})(globalThis.HH = globalThis.HH || {});
`);
  console.log('wrote src/67_pieces_q2.js');
}

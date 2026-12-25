// Lays the Quest 1 and Quest 2 vaults out under the map once and writes the fixed tables to
// src/79_under_data.js ({ vault: { room as drawn in the vault tables: 'screen x,y' } }). Caves in the
// way move to another empty screen of their own 2x2 block; --write also rewrites their at: in
// src/62_q1.js / src/66_q2.js, the Phase 9 old-save table in src/85_saves.js, and records each move
// for saves made before this layout. Run: node tools/underlay.mjs [--write]
// Once written, the tables are the layout: run this again only to start over.
import fs from 'node:fs';
import { loadHH, root } from '../tests/lib.mjs';
const HH = loadHH({ skip: ['99_main.js', '79_under_data.js'] });
const QS = HH.quests, U = HH.under;
const out = {}, moved = {};
for (const q of ['q1', 'q2']) {
  const Q = QS[q]();
  if (Object.values(Q.vaults).some(d => d.under)) { console.log('already laid out; restore the vault and cave tables first'); process.exit(1); }
  const res = U.layout(Q, { budget: 400000 });
  if (!res) { console.log(q, 'DOES NOT FIT'); process.exit(1); }
  out[q] = res.maps;
  moved[q] = Object.entries(res.moves).map(([id, to]) => [id, Q.caves[id].at.slice(), to]);
  for (const [n, map] of Object.entries(res.maps)) {
    const d = JSON.parse(JSON.stringify(Q.vaults[n])), xs = Object.values(map).map(c => c.split(',').map(Number));
    console.log(q, 'vault', n, 'at', Q.dungeons[n] + '', 'rooms', Object.keys(map).length, 'span', (Math.max(...xs.map(p => p[0])) - Math.min(...xs.map(p => p[0])) + 1) + 'x' + (Math.max(...xs.map(p => p[1])) - Math.min(...xs.map(p => p[1])) + 1));
  }
  for (const [id, a, b] of moved[q]) console.log(q, 'cave', id, a + ' -> ' + b);
}
if (process.argv.includes('--write')) {
  const fmt = (t) => '{\n' + Object.keys(t).sort((a, b) => a - b).map(n => '  ' + n + ': { ' + Object.entries(t[n]).map(([a, b]) => `'${a}': '${b}'`).join(', ') + ' },').join('\n') + '\n}';
  const mv = (q) => moved[q].map(([id, a, b]) => a + '>' + b).join(';');
  fs.writeFileSync(root + '/src/79_under_data.js', `// Where each Quest 1 and Quest 2 vault room lies under the map: { vault: { room (as drawn in the vault
// tables): 'screen x,y' } }. Fixed: made once by tools/underlay.mjs, then kept (and free to edit by hand).
// CAVE_MOVES: caves that moved one screen within their 2x2 block to make room (old>new), for older saves.
(function (HH) {
'use strict';
const QS = HH.quests;
QS.UNDER_Q1 = ${fmt(out.q1)};
QS.UNDER_Q2 = ${fmt(out.q2)};
QS.CAVE_MOVES = { 1: '${mv('q1')}', 2: '${mv('q2')}' };
})(globalThis.HH = globalThis.HH || {});
`);
  let sv = fs.readFileSync(root + '/src/85_saves.js', 'utf8');
  for (const [q, file] of [['q1', '62_q1.js'], ['q2', '66_q2.js']]) {
    let src = fs.readFileSync(root + '/src/' + file, 'utf8');
    for (const [id, , b] of moved[q]) {
      const re = new RegExp('(\\b' + id + ':\\s*\\{\\s*at:\\s*\\[)\\s*\\d+,\\s*\\d+');
      if (!re.test(src)) throw new Error('no at: for ' + id + ' in ' + file);
      src = src.replace(re, '$1' + b[0] + ', ' + b[1]);
    }
    fs.writeFileSync(root + '/src/' + file, src);
    // the Phase 9 table sends an old screen to the moved cave's new screen
    const line = q === 'q1' ? 1 : 2;
    sv = sv.replace(new RegExp('(  ' + line + ": ')([^']*)'"), (m, a, body) => a + body.split(';').map(p => { const [o, n] = p.split('>'); const hit = moved[q].find(([, f]) => f + '' === n); return hit ? o + '>' + hit[2] : p; }).join(';') + "'");
  }
  fs.writeFileSync(root + '/src/85_saves.js', sv);
  console.log('wrote src/79_under_data.js, cave sites and the old-save table');
}

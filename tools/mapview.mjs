// Draws a quest's whole overworld to a PNG for review: node tools/mapview.mjs q1|q2 out.png [tilePx]
import { chromium } from 'playwright';
import { loadHH } from '../tests/lib.mjs';

const [qid = 'q1', out = 'tests/out/map-q1.png', px = '3'] = process.argv.slice(2);
const HH = loadHH();
const Q = HH.quests[qid]();
const ow = HH.quests.overworld(Q);
const screens = [];
for (let sy = 0; sy < ow.rows; sy++) for (let sx = 0; sx < ow.cols; sx++) {
  const s = ow.get(sx, sy);
  screens.push({ sx, sy, rows: s.rows, biome: s.biome, doors: s.info.doors, solid: s.rows.map(r => [...r].map(c => HH.world.tt(c).solid ? 1 : 0)) });
}
const data = { cols: ow.cols, rows: ow.rows, px: +px, screens, start: Q.start };
const page = `<html><body style="margin:0;background:#111"><canvas id=c></canvas><script>
const D = ${JSON.stringify(data)};
const P = D.px, SW = 16 * P, SH = 11 * P, G = 1;
const c = document.getElementById('c'); c.width = D.cols * (SW + G); c.height = D.rows * (SH + G) + 0;
const x = c.getContext('2d');
const GROUND = { meadow: '#6fae4a', forest: '#4f8a3a', highland: '#a08a64', graveyard: '#7a7f8c', lake: '#79b85a', desert: '#e0c27a', volcano: '#8a5a48', summit: '#c9c9c0', swamp: '#5f7f48' };
const WALL = { meadow: '#2f6a2a', forest: '#1f4a1f', highland: '#5e4a32', graveyard: '#2f4a2f', lake: '#2f6a2a', desert: '#9a7040', volcano: '#4a2a22', summit: '#77736a', swamp: '#2c4a26' };
const T = { W: '#3a78d8', d: '#9a6a3a', l: '#d0a050', H: '#c04020', K: '#a0a0a0', O: '#707070', G: '#b8b8c8', b: '#2e7a30', E: '#000', D: '#000', Y: '#d8d8d8', ',': null, '*': '#e8d860' };
for (const s of D.screens) {
  const ox = s.sx * (SW + G), oy = s.sy * (SH + G);
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const ch = s.rows[ty][tx];
    let col = T[ch] || (s.solid[ty][tx] ? WALL[s.biome] : GROUND[s.biome]);
    if (ch === ',') col = '#d8c890';
    x.fillStyle = col; x.fillRect(ox + tx * P, oy + ty * P, P, P);
  }
  for (const d of s.doors) {
    x.fillStyle = d.kind === 'dungeon' ? '#ff3030' : d.hidden ? '#ff60ff' : '#ffff40';
    const r = d.kind === 'dungeon' ? P * 2 : P;
    x.fillRect(ox + d.x * P - (r - P) / 2, oy + d.y * P - (r - P) / 2, r * (d.w || 1), r);
    if (d.kind === 'dungeon') { x.font = 'bold ' + (P * 4) + 'px monospace'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 3; x.strokeText(String(d.ref), ox + 2, oy + P * 4); x.fillText(String(d.ref), ox + 2, oy + P * 4); }
  }
}
// old 16x8 block lines
x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1;
for (let i = 0; i <= D.cols; i += 2) { x.beginPath(); x.moveTo(i * (SW + G) - 0.5, 0); x.lineTo(i * (SW + G) - 0.5, c.height); x.stroke(); }
for (let i = 0; i <= D.rows; i += 2) { x.beginPath(); x.moveTo(0, i * (SH + G) - 0.5); x.lineTo(c.width, i * (SH + G) - 0.5); x.stroke(); }
const st = D.start; x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(st.sx * (SW + G) + 1, st.sy * (SH + G) + 1, SW - 2, SH - 2);
</script></body></html>`;
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
await pg.setContent(page);
await pg.locator('#c').screenshot({ path: out });
await b.close();
console.log('wrote', out);

// Schematic of a quest's overworld: screens, walls, gates and features. node tools/mapplan.mjs q1|q2 out.png
// TOWNS='[{"name":"SALTMERE","at":[[19,10],[19,11]],"alt":false}]' outlines proposed town sites (alt: dashed).
import { chromium } from 'playwright';
import { loadHH } from '../tests/lib.mjs';
const [qid = 'q1', out = 'tests/out/plan-q1.png'] = process.argv.slice(2);
const HH = loadHH();
const Q = HH.quests[qid]();
if (!Q.macro) Q.macro = HH.ow.parseMacro(Q.macroText);
const M = Q.macro;
const feats = [];
for (const [id, c] of Object.entries(Q.caves)) feats.push({ at: c.at, k: c.type === 'errand' ? 'E' : c.type === 'game' ? 'G' : (c.type === 'gift' && c.item === 'container') ? 'H' : c.type === 'warp' ? 'W' : c.type === 'shop' ? 'S' : c.type.startsWith('hint') ? '?' : 'c', hidden: c.hidden || c.approach || null });
for (const [n, at] of Object.entries(Q.dungeons)) feats.push({ at, k: 'V' + n });
const edges = [];
for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) for (const d of ['right', 'down']) { const e = HH.ow.edge(M, sx, sy, d); if (e !== null) edges.push([sx, sy, d, e]); }
const towns = process.env.TOWNS ? JSON.parse(process.env.TOWNS) : [];
const data = { cols: M.cols, rows: M.rows, biome: M.biome, edges, feats, start: Q.start, towns };
const html = `<html><body style="margin:0;background:#fff"><canvas id=c></canvas><script>
const D = ${JSON.stringify(data)}, CW = 44, CH = 32, PAD = 6;
const c = document.getElementById('c'); c.width = D.cols * CW + PAD * 2; c.height = D.rows * CH + PAD * 2 + 26;
const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
const COL = { meadow: '#a8d888', forest: '#5f9e4a', highland: '#c8b090', graveyard: '#a8a8b8', lake: '#88c0e8', desert: '#ecd8a0', volcano: '#c07860', summit: '#e8e8e8', swamp: '#88a870' };
const GATE = { l: ['#c08020', 'LADDER'], r: ['#2060d0', 'RAFT'], c: ['#e04020', 'FIRE'], b: ['#606060', 'BOMB'], o: ['#8040a0', 'BRACER'] };
for (let y = 0; y < D.rows; y++) for (let X = 0; X < D.cols; X++) { x.fillStyle = COL[D.biome[y][X]]; x.fillRect(PAD + X * CW, PAD + y * CH, CW, CH); }
x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1;
for (let y = 0; y <= D.rows; y++) { x.beginPath(); x.moveTo(PAD, PAD + y * CH + .5); x.lineTo(PAD + D.cols * CW, PAD + y * CH + .5); x.stroke(); }
for (let X = 0; X <= D.cols; X++) { x.beginPath(); x.moveTo(PAD + X * CW + .5, PAD); x.lineTo(PAD + X * CW + .5, PAD + D.rows * CH); x.stroke(); }
x.lineCap = 'round';
for (const [sx, sy, d, e] of D.edges) {
  let x0, y0, x1, y1;
  if (d === 'right') { x0 = x1 = PAD + (sx + 1) * CW; y0 = PAD + sy * CH; y1 = y0 + CH; } else { y0 = y1 = PAD + (sy + 1) * CH; x0 = PAD + sx * CW; x1 = x0 + CW; }
  if (e === '#') { x.strokeStyle = '#222'; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
  else if (GATE[e]) { x.strokeStyle = GATE[e][0]; x.lineWidth = 7; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; x.beginPath(); if (d === 'right') { x.moveTo(mx, my - 9); x.lineTo(mx, my + 9); } else { x.moveTo(mx - 9, my); x.lineTo(mx + 9, my); } x.stroke(); }
}
x.strokeStyle = '#222'; x.lineWidth = 3; x.strokeRect(PAD, PAD, D.cols * CW, D.rows * CH);
const per = {};
for (const f of D.feats) { const k = f.at + ''; (per[k] = per[k] || []).push(f); }
x.textBaseline = 'middle'; x.textAlign = 'center';
for (const [k, fs] of Object.entries(per)) {
  const [sx, sy] = k.split(',').map(Number);
  fs.forEach((f, i) => {
    const cx = PAD + sx * CW + CW / 2 + (i - (fs.length - 1) / 2) * 16, cy = PAD + sy * CH + CH / 2;
    if (f.k[0] === 'V') { x.fillStyle = '#c00000'; x.fillRect(cx - 12, cy - 10, 24, 20); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.fillText(f.k.slice(1), cx, cy + 1); }
    else { x.fillStyle = f.hidden ? '#fff' : '#222'; x.strokeStyle = '#222'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill(); x.stroke(); x.fillStyle = f.hidden ? '#222' : '#fff'; x.font = 'bold 10px sans-serif'; x.fillText(f.k === 'c' ? '' : f.k, cx, cy + 1); }
  });
}
const st = D.start; x.strokeStyle = '#ff00ff'; x.lineWidth = 3; x.strokeRect(PAD + st.sx * CW + 2, PAD + st.sy * CH + 2, CW - 4, CH - 4);
for (const tw of D.towns) {
  x.save(); x.strokeStyle = tw.alt ? 'rgba(0,110,255,0.75)' : '#0050e0'; x.lineWidth = tw.alt ? 2 : 4; if (tw.alt) x.setLineDash([5, 4]);
  x.fillStyle = tw.alt ? 'rgba(0,90,255,0.10)' : 'rgba(0,90,255,0.28)';
  for (const [sx, sy] of tw.at) { x.fillRect(PAD + sx * CW + 3, PAD + sy * CH + 3, CW - 6, CH - 6); x.strokeRect(PAD + sx * CW + 3, PAD + sy * CH + 3, CW - 6, CH - 6); }
  if (tw.name) { const [sx, sy] = tw.at[0]; x.setLineDash([]); x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; const w = x.measureText(tw.name).width + 8, cx = PAD + sx * CW + CW / 2, cy = PAD + sy * CH - 2; x.fillStyle = tw.alt ? 'rgba(0,80,224,0.7)' : '#0050e0'; x.fillRect(cx - w / 2, cy - 8, w, 14); x.fillStyle = '#fff'; x.fillText(tw.name, cx, cy); }
  x.restore();
}
x.textAlign = 'left'; x.font = '12px sans-serif'; x.fillStyle = '#222'; let lx = PAD, ly = PAD + D.rows * CH + 14;
const leg = (t, f) => { f(lx, ly); x.fillStyle = '#222'; x.fillText(t, lx + 16, ly); lx += x.measureText(t).width + 34; };
leg('VAULT', (a, b) => { x.fillStyle = '#c00000'; x.fillRect(a, b - 6, 12, 12); });
leg('CAVE (white = hidden)', (a, b) => { x.fillStyle = '#222'; x.beginPath(); x.arc(a + 6, b, 6, 0, 7); x.fill(); });
leg('S shop  ? hint  H heart  W warp  E errand  G game', () => {});
for (const [k, [col, n]] of Object.entries(GATE)) leg(n + ' GATE', (a, b) => { x.fillStyle = col; x.fillRect(a, b - 3, 12, 6); });
leg('WALL', (a, b) => { x.fillStyle = '#222'; x.fillRect(a, b - 1.5, 12, 3); });
leg('START', (a, b) => { x.strokeStyle = '#ff00ff'; x.lineWidth = 3; x.strokeRect(a, b - 6, 12, 12); });
if (D.towns.length) leg('TOWN (dashed = other choice)', (a, b) => { x.fillStyle = 'rgba(0,90,255,0.28)'; x.fillRect(a, b - 6, 12, 12); x.strokeStyle = '#0050e0'; x.lineWidth = 2; x.strokeRect(a, b - 6, 12, 12); });
</script></body></html>`;
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1500, height: 700 } });
await pg.setContent(html);
await pg.locator('#c').screenshot({ path: out });
await b.close();
console.log('wrote', out);

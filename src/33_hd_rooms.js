// Modern renderer, part 2c: painters for vault rooms, cellars and caves. Each returns the same shape
// as the overworld painter ({ canvas, mask, trees, bushes, tufts }) plus lights and animated bits:
//   lights: [{ x, y, r, c:[r,g,b], k (strength), flick }]  convs: [{ x, y, d:[dx,dy] }]
//   flames: [{ x, y, s }]  glows: [{ x, y, c, s }]
(function (HH) {
'use strict';
const P = HH.hdpaint, PS = P.PS;
const { hex, css, mix, lit, dim, mk, ell, orb, rrect, vgrad } = P.h;
const TT = (ch) => HH.world.tt(ch);
const colOf = (k) => hex(HH.gfx.col(k));
const grey = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return mix(c, [l, l, l], k); };

const WALLISH = { wall: 1, black: 1 };
function classify(view, room) {
  const K = new Array(176);
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const ch = view.get(tx, ty), p = TT(ch);
    let k = p.k;
    if (p.crys && room.crys) k = ((p.crys === 'a') === (room.crys === 'a') ? p.solid : !p.solid) ? 'crystalUp' : 'crystalDown';
    K[ty * 16 + tx] = k;
  }
  return K;
}
function smoothMask16(mask) { return P.smoothMask ? P.smoothMask(mask) : { data: mask, w: 16, h: 11 }; }

// ---------- vault rooms and cellars ----------
P.dungeon = function (view, room, seed) {
  const W = 256, H = 176;
  const cv = mk(W * PS, H * PS), g = P.roomCtx(cv);
  g.scale(PS, PS);
  const R = HH.rng(seed);
  const pal = room.pal;
  const ruin = !!pal.ruin; // a ruin (R1): its own weathered stone, flagstones a shade lighter than the walls
  const wallC = ruin ? grey(mix(colOf(pal.wall[1]), colOf(pal.wall[2]), 0.3), 0.15) : lit(grey(mix(colOf(pal.wall[1]), colOf(pal.wall[2]), 0.4), 0.3), 0.12);
  const floorC = ruin ? grey(mix(colOf(pal.wall[1]), colOf(pal.wall[2]), 0.6), 0.2) : grey(mix(colOf(pal.floor[0]), colOf(pal.floor[1]), 0.55), 0.3);
  const floorHi = ruin ? grey(colOf(pal.wall[2]), 0.2) : grey(colOf(pal.floor[2]), 0.3);
  const blockC = grey(mix(colOf(pal.block[1]), colOf(pal.block[2]), 0.45), 0.25);
  const K = classify(view, room);
  const at = (x, y) => (x < 0 || y < 0 || x > 15 || y > 10) ? 'wall' : K[y * 16 + x];
  const isWall = (x, y) => !!WALLISH[at(x, y)] || at(x, y) === 'lockdoor' || at(x, y) === 'bigdoor' || at(x, y) === 'shutter';
  const mask = new Uint8Array(176);
  const out = { lights: [], convs: [], flames: [], glows: [], trees: [], bushes: [], tufts: [] };
  // a ruin (R1): open to the sky, its region's ground showing where flagstones and wall stones are gone
  const groundC = ruin ? grey(mix(colOf(pal.ground), colOf(pal.flora[1]), 0.35), 0.1) : null, mossC = ruin ? grey(colOf(pal.flora[1]), 0.2) : null;
  const tuft = (x, y) => out.tufts.push({ x, y, v: (R() * 3) | 0, s: 0.75 + R() * 0.4 });
  // stairs up (V2): a flight rising away between two stone walls that close in toward the top, each
  // step a lit tread over a shaded riser, light spilling down from the way out above
  const stepsUp = (x, y) => {
    const side = dim(floorC, 0.62), sideHi = lit(floorC, 0.22);
    const trap = (y0, y1, a0, a1, b0, b1) => { g.beginPath(); g.moveTo(x + a0, y + y0); g.lineTo(x + b0, y + y0); g.lineTo(x + b1, y + y1); g.lineTo(x + a1, y + y1); g.closePath(); };
    ell(g, x + 8.6, y + 15.4, 8, 1.6, 'rgba(0,0,0,0.35)'); // the flight's shadow on the floor
    // the walls either side: wide at the foot, narrow at the head
    g.fillStyle = vgrad(g, y, y + 16, css(dim(side, 0.15)), css(side)); trap(0.6, 15.6, 2.6, 0.4, 13.4, 15.6); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.6; g.stroke();
    g.fillStyle = css(sideHi, 0.7); trap(0.6, 15.6, 2.6, 0.4, 3.3, 1.3); g.fill(); // the walls' lit top edges
    g.fillStyle = css(sideHi, 0.35); trap(0.6, 15.6, 12.7, 14.7, 13.4, 15.6); g.fill();
    // the way out at the head: warm light
    const gl = g.createLinearGradient(0, y + 0.8, 0, y + 4); gl.addColorStop(0, 'rgba(255,236,190,0.95)'); gl.addColorStop(1, 'rgba(255,220,160,0.25)');
    g.fillStyle = gl; trap(0.8, 3.2, 4.4, 4, 11.6, 12); g.fill();
    // the steps, bottom to top: each narrower, higher and brighter (the light falls from above)
    const N = 5;
    for (let i = 0; i < N; i++) {
      const t0 = 15.4 - i * 2.4, t1 = t0 - 2.4, l0 = 2 + i * 0.42, l1 = l0 + 0.42, r0 = 16 - l0, r1 = 16 - l1, k = i / (N - 1);
      const tread = lit(floorC, 0.2 + k * 0.45), riser = dim(floorC, 0.55 - k * 0.2);
      g.fillStyle = css(riser); trap(t1 + 1, t0, l1, l0, r1, r0); g.fill();
      g.fillStyle = css(tread); trap(t1, t1 + 1.25, l1, l1, r1, r1); g.fill();
      g.fillStyle = 'rgba(255,245,220,' + (0.15 + k * 0.3).toFixed(2) + ')'; g.fillRect(x + l1, y + t1, r1 - l1, 0.35); // the nose of the step catching the light
    }
    // a small chevron on the head step: this way is up
    g.strokeStyle = 'rgba(120,80,30,0.85)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 6.4, y + 3.2); g.lineTo(x + 8, y + 1.7); g.lineTo(x + 9.6, y + 3.2); g.stroke();
    out.lights.push({ x: x + 8, y: y + 2, r: 20, c: [1, 0.9, 0.7], k: 0.45 });
  };
  // stairs down: steps sinking into the dark
  const stepsDown = (x, y) => {
    g.fillStyle = '#07060c'; rrect(g, x + 0.3, y + 0.3, 15.4, 15.4, 1.5); g.fill();
    for (let i = 0; i < 4; i++) {
      const sy = y + 1 + i * 3.4, w = 14 - i * 1.8, sx = x + 8 - w / 2;
      g.fillStyle = vgrad(g, sy, sy + 3, css(dim(floorC, 0.05 + i * 0.2)), css(dim(floorC, 0.35 + i * 0.18))); rrect(g, sx, sy, w, 2.8, 0.6); g.fill();
    }
    const gr = g.createLinearGradient(0, y + 8, 0, y + 16); gr.addColorStop(0, 'rgba(4,3,8,0)'); gr.addColorStop(1, 'rgba(4,3,8,0.85)'); g.fillStyle = gr; g.fillRect(x + 0.3, y + 8, 15.4, 7.7);
  };
  // floor: flagstones, four per tile
  g.fillStyle = css(ruin ? dim(groundC, 0.12) : dim(floorC, 0.35)); g.fillRect(0, 0, W, H);
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const k = at(tx, ty), x = tx * 16, y = ty * 16;
    if (isWall(tx, ty) && k !== 'lockdoor' && k !== 'bigdoor' && k !== 'shutter') continue;
    for (let q = 0; q < 4; q++) {
      const sx = x + (q & 1) * 8, sy = y + (q >> 1) * 8, c = mix(floorC, floorHi, R() * 0.22), cc = dim(c, R() * 0.15);
      if (ruin && k === 'floor' && R() < 0.13) { if (R() < 0.7) tuft(sx + 2 + R() * 4, sy + 4 + R() * 3); continue; } // a flagstone gone
      g.fillStyle = vgrad(g, sy, sy + 8, css(lit(cc, 0.06)), css(dim(cc, 0.08))); rrect(g, sx + 0.35, sy + 0.35, 7.3, 7.3, 1.1); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(sx + 0.8, sy + 0.6, 6.2, 0.5);
      if (ruin && R() < 0.22) { g.fillStyle = css(mossC, 0.45); ell(g, sx + 1.5 + R() * 5, sy + 1.5 + R() * 5, 1.2 + R() * 1.6, 0.9 + R(), css(mossC, 0.45)); }
      if (ruin && R() < 0.1) tuft(sx + (R() < 0.5 ? 0.4 : 7.6), sy + 3 + R() * 5);
      if (R() < 0.08) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(sx + 1 + R() * 3, sy + 1); g.lineTo(sx + 3 + R() * 2, sy + 4); g.lineTo(sx + 2 + R() * 4, sy + 7); g.stroke(); }
    }
  }
  // walls: staggered bricks lit from the top
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const k = at(tx, ty), x = tx * 16, y = ty * 16;
    if (k === 'black') { g.fillStyle = '#050508'; g.fillRect(x, y, 16, 16); continue; }
    if (k !== 'wall') continue;
    // a ruin's wall: stones on the open ground, the outer ring fallen in places
    const outer = tx === 0 || ty === 0 || tx === 15 || ty === 10, gone = ruin ? (outer ? 0.42 : 0.1) : 0;
    g.fillStyle = css(ruin ? dim(groundC, 0.08) : dim(wallC, 0.62)); g.fillRect(x, y, 16, 16);
    for (let r = 0; r < 4; r++) {
      const by = y + r * 4, off = ((ty * 4 + r) & 1) ? 4 : 0;
      for (let bx = x - 8 + off; bx < x + 16; bx += 8) {
        const c = mix(wallC, [255, 255, 255], R() * 0.07), d = dim(c, R() * 0.12);
        const x0 = Math.max(x, bx + 0.3), x1 = Math.min(x + 16, bx + 7.7);
        if (x1 - x0 < 0.5) continue;
        if (ruin && R() < gone) { if (R() < 0.5) tuft(x0 + 2 + R() * 3, by + 3.5); continue; }
        if (ruin) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x0 + 0.4, by + 1.2, x1 - x0, 3.1); } // the stone's own shadow on the ground
        g.fillStyle = vgrad(g, by, by + 4, css(lit(d, 0.2)), css(dim(d, 0.22))); g.fillRect(x0, by + 0.45, x1 - x0, 3.1);
      }
    }
  }
  // depth: the north wall's face, lips on wall edges, contact shadows on the floor
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (at(tx, ty) !== 'wall') continue;
    const x = tx * 16, y = ty * 16;
    if (!isWall(tx, ty + 1) && ty < 5) {
      const gr = g.createLinearGradient(0, y + 5, 0, y + 16); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, ruin ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.58)');
      g.fillStyle = gr; g.fillRect(x, y + 5, 16, 11);
      g.fillStyle = css(lit(wallC, 0.3), 0.7); g.fillRect(x, y + 4.4, 16, 0.6);
    }
    if (!isWall(tx, ty - 1) && ty > 5) { g.fillStyle = vgrad(g, y, y + 2.2, css(lit(wallC, 0.45), 0.9), css(lit(wallC, 0.1), 0)); g.fillRect(x, y, 16, 2.2); }
    if (!isWall(tx + 1, ty) && tx < 8) { const gr = g.createLinearGradient(x + 13.5, 0, x + 16, 0); gr.addColorStop(0, css(lit(wallC, 0.1), 0)); gr.addColorStop(1, css(lit(wallC, 0.4), 0.85)); g.fillStyle = gr; g.fillRect(x + 13.5, y, 2.5, 16); }
    if (!isWall(tx - 1, ty) && tx > 7) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y, 1.2, 16); }
  }
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (isWall(tx, ty)) continue;
    const x = tx * 16, y = ty * 16;
    const sh = (x0, y0, x1, y1, w, h) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, h); };
    if (isWall(tx, ty - 1)) sh(x, y, x, y + 7, 16, 7);
    if (isWall(tx - 1, ty)) sh(x, y, x + 5, y, 5, 16);
    if (isWall(tx + 1, ty)) sh(x + 16, y, x + 12, y, 4, 16);
    if (isWall(tx, ty + 1)) sh(x, y + 16, x, y + 13, 16, 3);
    // corridors in the wall ring fade into darkness toward the screen edge
    if (!ruin && (tx < 2 || tx > 13 || ty < 2 || ty > 8)) {
      const ex = tx < 2 ? 0 : tx > 13 ? 256 : x + 8, ey = ty < 2 ? 0 : ty > 8 ? 176 : y + 8;
      const gr = g.createRadialGradient(ex, ey, 0, ex, ey, 26); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x, y, 16, 16);
    }
  }
  // features
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    const k = at(tx, ty), x = tx * 16, y = ty * 16, ch = view.get(tx, ty);
    if (k === 'block') {
      g.fillStyle = 'rgba(0,0,0,0.35)'; rrect(g, x + 2.5, y + 3, 15, 15, 2.5); g.fill();
      g.fillStyle = vgrad(g, y, y + 16, css(lit(blockC, 0.18)), css(dim(blockC, 0.35))); rrect(g, x + 0.6, y + 0.4, 14.8, 15, 2.2); g.fill();
      g.fillStyle = vgrad(g, y + 1, y + 11, css(lit(blockC, 0.35)), css(blockC)); rrect(g, x + 2, y + 1.6, 12, 10, 1.5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 2.4, y + 1.8, 11, 0.6);
    } else if (k === 'water' || k === 'dwater') {
      mask[ty * 16 + tx] = 255;
    } else if (k === 'hole') {
      const gr = g.createRadialGradient(x + 8, y + 9, 1, x + 8, y + 8, 10); gr.addColorStop(0, '#000'); gr.addColorStop(0.6, '#05040a'); gr.addColorStop(1, 'rgba(5,4,10,0.2)');
      g.fillStyle = gr; rrect(g, x + 0.5, y + 0.5, 15, 15, 3); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 1, y + 0.5, 14, 3);
    } else if (k === 'ice') {
      g.fillStyle = vgrad(g, y, y + 16, '#cfeaf6', '#8cc2dc'); g.fillRect(x, y, 16, 16);
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.5;
      for (let i = 0; i < 2; i++) { const o = R() * 10; g.beginPath(); g.moveTo(x + o, y + 15); g.lineTo(x + o + 6, y + 4); g.stroke(); }
      g.fillStyle = 'rgba(40,90,120,0.25)'; g.fillRect(x, y + 15.4, 16, 0.6);
    } else if (k === 'conv') {
      const p = TT(ch);
      g.fillStyle = '#26242c'; g.fillRect(x, y, 16, 16);
      const horiz = p.conv[0] !== 0;
      g.fillStyle = vgrad(g, y, y + 16, '#5c5a66', '#3a3842');
      if (horiz) { g.fillRect(x, y, 16, 2); g.fillRect(x, y + 14, 16, 2); } else { g.fillRect(x, y, 2, 16); g.fillRect(x + 14, y, 2, 16); }
      out.convs.push({ x: x + 8, y: y + 8, d: p.conv });
    } else if (k === 'crystalUp') {
      g.fillStyle = 'rgba(0,0,0,0.35)'; ell(g, x + 9.5, y + 13, 7, 3.2, 'rgba(0,0,0,0.35)');
      const c = TT(ch).crys === 'a' ? [120, 210, 255] : [230, 140, 255];
      g.fillStyle = css(dim(c, 0.4)); g.beginPath(); g.moveTo(x + 8, y + 0.5); g.lineTo(x + 14, y + 6); g.lineTo(x + 12, y + 14.5); g.lineTo(x + 4, y + 14.5); g.lineTo(x + 2, y + 6); g.closePath(); g.fill();
      g.fillStyle = css(lit(c, 0.35)); g.beginPath(); g.moveTo(x + 8, y + 0.5); g.lineTo(x + 2, y + 6); g.lineTo(x + 4, y + 14.5); g.lineTo(x + 8, y + 12); g.closePath(); g.fill();
      g.fillStyle = css(c); g.beginPath(); g.moveTo(x + 8, y + 0.5); g.lineTo(x + 8, y + 12); g.lineTo(x + 12, y + 14.5); g.lineTo(x + 14, y + 6); g.closePath(); g.fill();
      out.lights.push({ x: x + 8, y: y + 8, r: 22, c: c.map(v => v / 255), k: 0.5 });
    } else if (k === 'crystalDown') {
      const c = TT(ch).crys === 'a' ? [120, 210, 255] : [230, 140, 255];
      g.fillStyle = css(dim(c, 0.55), 0.8); g.beginPath(); g.moveTo(x + 8, y + 3); g.lineTo(x + 13, y + 8); g.lineTo(x + 8, y + 13); g.lineTo(x + 3, y + 8); g.closePath(); g.fill();
      g.strokeStyle = css(c, 0.6); g.lineWidth = 0.5; g.stroke();
    } else if (k === 'crystal') {
      g.fillStyle = vgrad(g, y + 9, y + 16, '#6a6872', '#34323c'); rrect(g, x + 3, y + 9, 10, 6.5, 1.5); g.fill();
      orb(g, x + 8, y + 7, 5, 5, room.crys === 'b' ? '#e08cff' : '#78d2ff', { hi: 0.55, lo: 0.4 });
      out.lights.push({ x: x + 8, y: y + 7, r: 30, c: room.crys === 'b' ? [0.9, 0.55, 1] : [0.47, 0.82, 1], k: 0.7 });
    } else if (k === 'dstairs' || k === 'stairs') {
      // the cellar's stair climbs back to the vault; a vault's stair sinks to its cellar
      if (room.kind === 'cellar') stepsUp(x, y); else stepsDown(x, y);
    } else if (k === 'drychan') {
      // a drained channel (V2b): its bed of dark wet stone, puddles in the joints
      g.fillStyle = vgrad(g, y, y + 16, css(dim(floorC, 0.62)), css(dim(floorC, 0.72))); g.fillRect(x, y, 16, 16);
      g.fillStyle = 'rgba(0,0,0,0.3)'; for (const [a, b] of [[0, 7.5], [7.5, 0]]) g.fillRect(x + a, y + b, a ? 0.6 : 16, a ? 16 : 0.6);
      for (let i = 0; i < 2; i++) { const px = x + 2 + R() * 10, py = y + 2 + R() * 10; ell(g, px, py, 2.2 + R() * 1.5, 0.9, 'rgba(90,150,200,0.45)'); g.fillStyle = 'rgba(220,240,255,0.5)'; g.fillRect(px - 0.8, py - 0.3, 1, 0.3); }
    } else if (k === 'trench' || k === 'sunk') {
      // a drained trench (V2b): one long pit; a stone face where the floor drops away; the pontoon at the bottom
      const top = at(tx, ty - 1) !== 'trench' && at(tx, ty - 1) !== 'sunk';
      g.fillStyle = '#05040a'; g.fillRect(x, y, 16, 16);
      // the last of the water lies at the bottom: a dim sheen with faint ripples
      const wy = top ? y + 7 : y;
      g.fillStyle = vgrad(g, wy, y + 16, 'rgba(20,50,90,0.35)', 'rgba(26,64,112,0.6)'); g.fillRect(x, wy, 16, y + 16 - wy);
      g.strokeStyle = 'rgba(150,200,245,0.22)'; g.lineWidth = 0.5;
      for (let i = 0; i < 2; i++) { const rx = x + 2 + R() * 9, ry = wy + 2 + R() * (y + 14 - wy - 2); g.beginPath(); g.ellipse(rx + 2.5, ry, 2.5 + R() * 1.5, 0.7, 0, 0, Math.PI * 2); g.stroke(); }
      if (top) { g.fillStyle = vgrad(g, y, y + 6, css(dim(floorC, 0.45)), 'rgba(5,4,10,1)'); g.fillRect(x, y, 16, 6); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, 16, 0.6); }
      if (k === 'sunk') {
        // the raft lying at the bottom: smaller and darker, a wide gap all round, the water lapping over its lower edge
        g.save(); if (TT(ch).rot) { g.translate(x + 8, y + 8); g.rotate(Math.PI / 2); g.translate(-x - 8, -y - 8); }
        g.fillStyle = 'rgba(0,0,0,0.5)'; rrect(g, x + 3.8, y + 4.6, 9, 8, 1); g.fill();
        for (let i = 0; i < 3; i++) { g.fillStyle = css(i & 1 ? [58, 42, 28] : [70, 50, 32]); rrect(g, x + 3.5, y + 3.8 + i * 2.6, 9, 2.3, 0.5); g.fill(); }
        g.restore();
        g.fillStyle = 'rgba(26,64,112,0.45)'; g.fillRect(x + 3, y + 10.5, 10, 2.5);
      }
    } else if (k === 'float') {
      // the pontoon on high water: one raft a tile, planks across the way over, a thin gap of water between rafts
      g.fillStyle = '#163c6e'; g.fillRect(x, y, 16, 16);
      g.save(); if (TT(ch).rot) { g.translate(x + 8, y + 8); g.rotate(Math.PI / 2); g.translate(-x - 8, -y - 8); }
      g.fillStyle = 'rgba(170,220,255,0.35)'; g.fillRect(x, y + 0.3, 16, 0.5); g.fillRect(x, y + 15.2, 16, 0.5);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + 2.4, 16, 12.4);
      for (let i = 0; i < 3; i++) { g.fillStyle = css(i & 1 ? [150, 105, 66] : [176, 126, 80]); rrect(g, x + 0.2, y + 1.4 + i * 4.2, 15.6, 3.8, 0.7); g.fill(); }
      g.fillStyle = 'rgba(40,25,15,0.45)'; for (let i = 0; i < 3; i++) g.fillRect(x + 0.2, y + 4.8 + i * 4.2, 15.6, 0.4);
      g.fillStyle = '#2a1c10'; for (const px of [2.2, 13.4]) for (let i = 0; i < 3; i++) g.fillRect(px, y + 2.9 + i * 4.2, 0.8, 0.8);
      g.restore();
    } else if (k === 'leverHi' || k === 'leverLo') {
      // the water lever: a stone block with a slot, an iron handle up (water high) or down (low)
      g.fillStyle = 'rgba(0,0,0,0.35)'; ell(g, x + 9, y + 14.5, 6.5, 2.2, 'rgba(0,0,0,0.35)');
      g.fillStyle = vgrad(g, y + 5, y + 16, css(lit(blockC, 0.15)), css(dim(blockC, 0.4))); rrect(g, x + 1.5, y + 5, 13, 10.5, 2); g.fill();
      g.fillStyle = '#16141c'; rrect(g, x + 6.8, y + 6.5, 2.4, 7.5, 1); g.fill();
      const up = k === 'leverHi', hy = up ? y + 0.8 : y + 12.6;
      g.strokeStyle = '#3a3e48'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 8, y + 10); g.lineTo(x + 8, hy + 1.2); g.stroke();
      orb(g, x + 8, hy + 1, 2.4, 2, '#e8c050', { hi: 0.6 });
      g.fillStyle = up ? '#78c8ff' : '#506070'; g.fillRect(x + 3, y + 7, 2, 2);
    } else if (k === 'fup') {
      stepsUp(x, y);
    } else if (k === 'fdown') {
      stepsDown(x, y);
    } else if (k === 'drop') {
      // a hole to the floor below: a ragged pit with a broken rim
      g.fillStyle = 'rgba(0,0,0,0.3)'; ell(g, x + 8, y + 9, 7.6, 6.8, 'rgba(0,0,0,0.3)');
      g.fillStyle = css(dim(floorC, 0.45)); g.beginPath();
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 7 + ((i * 5) % 3) * 0.35; const px = x + 8 + Math.cos(a) * r, py = y + 8.5 + Math.sin(a) * r * 0.86; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
      g.closePath(); g.fill();
      const gr = g.createRadialGradient(x + 8, y + 9.5, 0.5, x + 8, y + 8.5, 6.6); gr.addColorStop(0, '#000'); gr.addColorStop(0.75, '#04030a'); gr.addColorStop(1, 'rgba(10,8,16,0.9)');
      g.fillStyle = gr; ell(g, x + 8, y + 8.8, 5.8, 5, gr);
      for (const [px, py, r] of [[2.4, 6, 1], [13.4, 5.4, 0.9], [4.4, 13.6, 0.8], [11.6, 13.4, 1], [8, 1.8, 0.7]]) orb(g, x + px, y + py, r, r * 0.8, css(lit(floorC, 0.1)), { hi: 0.4 });
    } else if (k === 'lockdoor') {
      g.fillStyle = vgrad(g, y, y + 16, '#8a5a32', '#5a3418'); g.fillRect(x, y, 16, 16);
      g.fillStyle = 'rgba(40,20,8,0.6)'; for (let i = 1; i < 4; i++) g.fillRect(x + i * 4, y, 0.5, 16);
      g.fillStyle = vgrad(g, y, y + 16, '#9aa0aa', '#50545e'); g.fillRect(x, y + 3, 16, 1.6); g.fillRect(x, y + 11.5, 16, 1.6);
      orb(g, x + 8, y + 8, 2.4, 2.4, '#e8c050', { hi: 0.6 }); g.fillStyle = '#1a1008'; g.fillRect(x + 7.5, y + 7.6, 1, 2.4);
    } else if (k === 'bigdoor') {
      // the guardian's gold door (V1): gilded planks, dark bands, a great lock plate
      g.fillStyle = vgrad(g, y, y + 16, '#f2cc5a', '#9a6a18'); g.fillRect(x, y, 16, 16);
      g.fillStyle = 'rgba(90,50,8,0.55)'; for (let i = 1; i < 4; i++) g.fillRect(x + i * 5 - 0.2, y, 0.6, 16);
      g.fillStyle = vgrad(g, y, y + 16, '#6a4a20', '#3a2408'); g.fillRect(x, y + 2.6, 16, 1.4); g.fillRect(x, y + 12, 16, 1.4);
      orb(g, x + 8, y + 8, 3.6, 3.6, '#fff0a8', { hi: 0.6 }); g.fillStyle = '#2a1804'; g.fillRect(x + 7.3, y + 6.4, 1.4, 1.6); g.fillRect(x + 7.6, y + 8, 0.8, 2.6);
      out.lights.push({ x: x + 8, y: y + 8, r: 26, c: [1, 0.85, 0.4], k: 0.45 });
    } else if (k === 'shutter') {
      g.fillStyle = '#111018'; g.fillRect(x, y, 16, 16);
      for (let i = 0; i < 4; i++) { const gr = g.createLinearGradient(x + i * 4 + 0.6, 0, x + i * 4 + 3.4, 0); gr.addColorStop(0, '#c8ccd6'); gr.addColorStop(1, '#4a4e5a'); g.fillStyle = gr; g.fillRect(x + i * 4 + 0.6, y, 2.8, 16); }
      g.fillStyle = '#3a3e48'; g.fillRect(x, y + 7, 16, 2);
    } else if (k === 'brazier') {
      g.fillStyle = 'rgba(0,0,0,0.35)'; ell(g, x + 9.5, y + 14, 6.5, 2.4, 'rgba(0,0,0,0.35)');
      g.fillStyle = vgrad(g, y + 6, y + 15, '#a07a4a', '#4a3018'); g.beginPath(); g.moveTo(x + 2, y + 7); g.lineTo(x + 14, y + 7); g.lineTo(x + 11, y + 14); g.lineTo(x + 5, y + 14); g.closePath(); g.fill();
      ell(g, x + 8, y + 7, 6, 1.6, '#2a1a10');
      out.flames.push({ x: x + 8, y: y + 6.5, s: 1 });
      out.lights.push({ x: x + 8, y: y + 6, r: 52, c: [1, 0.66, 0.32], k: 1, flick: 1 });
    } else if (!isWall(tx, ty) && k !== 'floor' && k !== 'ground') {
      const e = HH.hdauto.tile(k, pal, 0, TT(ch).rot || 0);
      g.fillStyle = 'rgba(0,0,0,0.3)'; ell(g, x + 9.5, y + 13.5, 6.5, 2.6, 'rgba(0,0,0,0.3)');
      g.drawImage(HH.hdauto.canvas(e), x, y, 16, 16);
    }
  }
  // wall sconces on the north face
  if (room.kind === 'dungeon' && !ruin) for (const tx of [4, 11]) {
    if (at(tx, 1) !== 'wall' || isWall(tx, 2)) continue;
    const x = tx * 16 + 8, y = 22;
    g.fillStyle = vgrad(g, y - 2, y + 4, '#8a8e98', '#3a3e48'); rrect(g, x - 2.2, y - 1.5, 4.4, 4.5, 1); g.fill();
    g.fillStyle = '#2a2018'; g.fillRect(x - 0.6, y - 4, 1.2, 3);
    out.flames.push({ x, y: y - 4.5, s: 0.7 });
    out.lights.push({ x, y: y - 3, r: 70, c: [1, 0.7, 0.4], k: 0.9, flick: 1 });
  }
  out.canvas = cv;
  out.mask = smoothMask16(mask);
  out.water = { deep: colOf(pal.water[1]).map(v => v / 255 * 0.8), shallow: colOf(pal.water[2]).map(v => v / 255) };
  out.day = ruin; // (no glow about the hero in daylight)
  out.ambient = room.kind === 'cellar' ? [0.4, 0.4, 0.48] : ruin ? [0.97, 0.95, 0.9] : [0.58, 0.58, 0.66]; // a ruin lies in daylight
  return out;
};

// ---------- caves ----------
P.cave = function (view, room, seed) {
  const W = 256, H = 176;
  const cv = mk(W * PS, H * PS), g = P.roomCtx(cv);
  g.scale(PS, PS);
  const R = HH.rng(seed);
  const K = classify(view, room);
  const at = (x, y) => (x < 0 || y < 0 || x > 15 || y > 10) ? 'rock' : K[y * 16 + x];
  const rockish = (x, y) => at(x, y) === 'rock';
  const out = { lights: [], convs: [], flames: [], glows: [], trees: [], bushes: [], tufts: [] };
  // earthen floor
  const floor = [92, 74, 58];
  g.fillStyle = css(floor); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) {
    const x = R() * W, y = R() * H, r = 8 + R() * 26, c = R() < 0.5 ? lit(floor, 0.12) : dim(floor, 0.25);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, css(c, 0.5)); gr.addColorStop(1, css(c, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 160; i++) orb(g, R() * W, R() * H, 0.5 + R() * 0.9, 0.4 + R() * 0.6, css(mix(floor, [170, 150, 130], R() * 0.6)), { hi: 0.4 });
  // loose stones and damp patches on the floor
  for (let i = 0; i < 14; i++) P.slab(g, 24 + R() * 208, 24 + R() * 128, 1.2 + R() * 1.6, 0.9 + R() * 1.1, mix([110, 100, 104], floor, R() * 0.4), R, { crack: 0 });
  for (let i = 0; i < 5; i++) { const x = 30 + R() * 196, y = 30 + R() * 116; ell(g, x, y, 6 + R() * 8, 2.5 + R() * 3, 'rgba(30,28,40,0.22)'); ell(g, x - 2, y - 0.8, 2.5, 0.6, 'rgba(200,210,230,0.12)'); }
  // rock walls: a dark mass of layered stone. Where the wall rises above the floor (its lower
  // edge) a cliff face shows strata and drips; along every inner edge, faceted capstones.
  const rockC = [84, 78, 86];
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) if (rockish(tx, ty)) { g.fillStyle = css(dim(rockC, 0.62)); g.fillRect(tx * 16, ty * 16, 16, 16); }
  // the deep mass: big dim slabs and strata so it reads as rock, not a void
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (!rockish(tx, ty)) continue;
    P.slab(g, tx * 16 + 8 + (R() - 0.5) * 6, ty * 16 + 8 + (R() - 0.5) * 6, 9 + R() * 3, 7 + R() * 3, dim(rockC, 0.45), R, { shadow: false, topLit: 0.12, crack: 0.3 });
    g.strokeStyle = css(dim(rockC, 0.75), 0.6); g.lineWidth = 0.4;
    for (let i = 0; i < 2; i++) { const yy = ty * 16 + 3 + R() * 10; g.beginPath(); g.moveTo(tx * 16, yy); g.quadraticCurveTo(tx * 16 + 8, yy + (R() - 0.5) * 3, tx * 16 + 16, yy + (R() - 0.5) * 2); g.stroke(); }
  }
  // cliff faces where wall meets floor below it
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (!rockish(tx, ty) || rockish(tx, ty + 1)) continue;
    const x = tx * 16, y = ty * 16 + 7, h = 9;
    const fg = g.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, css(lit(rockC, 0.08))); fg.addColorStop(1, css(dim(rockC, 0.5)));
    g.fillStyle = fg; g.fillRect(x, y, 16, h);
    g.strokeStyle = css(dim(rockC, 0.65), 0.8); g.lineWidth = 0.35;
    for (let i = 0; i < 4; i++) { const xx = x + 1 + R() * 14; g.beginPath(); g.moveTo(xx, y + 0.5); g.lineTo(xx + (R() - 0.5) * 1.5, y + h - 0.5); g.stroke(); }
    g.strokeStyle = css(lit(rockC, 0.3), 0.5); g.beginPath(); g.moveTo(x, y + 0.3); g.lineTo(x + 16, y + 0.3); g.stroke();
    // drips of stone along the lip
    for (let i = 0; i < 3; i++) {
      const dx = x + 2 + R() * 12, dl = 1.5 + R() * 2.5;
      g.fillStyle = css(dim(rockC, 0.35)); g.beginPath(); g.moveTo(dx - 1, y + h); g.lineTo(dx + 1, y + h); g.lineTo(dx, y + h + dl); g.closePath(); g.fill();
    }
  }
  // capstones along every edge that faces the floor
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (!rockish(tx, ty)) continue;
    const fl = (x, y) => !rockish(x, y) && x >= 0 && y >= 0 && x <= 15 && y <= 10;
    const below = fl(tx, ty + 1), side = fl(tx - 1, ty) || fl(tx + 1, ty), above = fl(tx, ty - 1);
    if (!below && !side && !above) continue;
    const n = below ? 2 : 2;
    for (let i = 0; i < n; i++) {
      const cx = tx * 16 + 4 + i * 8 + (R() - 0.5) * 3, cy = ty * 16 + (below ? 4 : 8) + (R() - 0.5) * 4;
      P.slab(g, cx, cy, 5 + R() * 2.5, 3.8 + R() * 1.8, mix(rockC, [150, 140, 150], R() * 0.25), R);
    }
  }
  // contact shadow where rock meets floor
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) {
    if (rockish(tx, ty)) continue;
    const x = tx * 16, y = ty * 16;
    if (rockish(tx, ty - 1)) { const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, 16, 8); }
  }
  // the exit at the bottom: daylight spills in
  for (let tx = 0; tx < 16; tx++) if (!rockish(tx, 10)) {
    const gr = g.createLinearGradient(0, 176, 0, 150); gr.addColorStop(0, 'rgba(255,240,200,0.5)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = gr; g.fillRect(tx * 16, 150, 16, 26);
    out.lights.push({ x: tx * 16 + 8, y: 182, r: 60, c: [1, 0.95, 0.82], k: 1.1 });
  }
  // pools (the archery range's moat): a dark stone lip, then water from the shader
  const mask = new Uint8Array(176);
  for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) if (at(tx, ty) === 'water') {
    mask[ty * 16 + tx] = 255;
    g.fillStyle = 'rgba(20,18,26,0.85)'; g.fillRect(tx * 16, ty * 16, 16, 16);
  }
  out.canvas = cv;
  out.mask = smoothMask16(mask);
  out.water = { deep: [0.1, 0.2, 0.35], shallow: [0.2, 0.4, 0.5] };
  out.ambient = [0.42, 0.38, 0.4];
  return out;
};
})(globalThis.HH = globalThis.HH || {});

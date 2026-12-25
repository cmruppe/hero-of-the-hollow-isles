// World/quest checks: overworld screen connectivity and determinism; later the solver and seeds.
import { loadHH, test, eq, ok } from './lib.mjs';

// Flood fill a screen treating gate tiles as passable; returns set of reachable indices.
export function screenFlood(HH, rows, startIdx) {
  const t = rows.join('');
  const pass = (ch) => { const p = HH.world.tt(ch); return !p.solid || p.water || p.burn || p.bomb || p.heavy || p.glove || p.ladder; };
  const seen = new Set([startIdx]); const q = [startIdx];
  while (q.length) {
    const c = q.pop(); const x = c % 16, y = (c / 16) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx > 15 || ny > 10) continue;
      const j = ny * 16 + nx; if (!seen.has(j) && pass(t[j])) { seen.add(j); q.push(j); }
    }
  }
  return seen;
}

export function checkOverworld(HH, Q, label) {
  const ow = HH.quests.overworld(Q);
  const problems = [];
  for (let sy = 0; sy < ow.rows; sy++) for (let sx = 0; sx < ow.cols; sx++) {
    const sc = ow.get(sx, sy);
    const o = sc.info.openings;
    const pts = [];
    for (const d of Object.keys(o)) {
      const a = o[d].a;
      if (d === 'up') pts.push(a); if (d === 'down') pts.push(10 * 16 + a);
      if (d === 'left') pts.push(a * 16); if (d === 'right') pts.push(a * 16 + 15);
    }
    // a door behind a side-gear approach (a gap to hop, a pit to grapple) is meant to be cut off on foot
    // a watcher cave's (H1): its sleeping watchers stand below the mouth, so the ground below them
    for (const dr of sc.info.doors) if (!dr.approach) pts.push((dr.y + (dr.hidden === 'wake' ? 2 : 1)) * 16 + dr.x);
    if (!pts.length) { problems.push(`${label} ${sx},${sy}: no openings`); continue; }
    const reach = screenFlood(HH, sc.rows, pts[0]);
    for (const p of pts) if (!reach.has(p)) problems.push(`${label} ${sx},${sy}: point ${p % 16},${(p / 16) | 0} cut off`);
    // edges must match the neighbour's opening
    for (const d of Object.keys(o)) {
      const [dx, dy] = HH.DIRS[d];
      const nb = ow.get(sx + dx, sy + dy);
      const back = nb.info.openings[HH.OPP[d]];
      if (!back || back.a !== o[d].a || back.b !== o[d].b) problems.push(`${label} ${sx},${sy} ${d}: neighbour opening mismatch`);
    }
  }
  return problems;
}

export async function run() {
  const HH = loadHH();
  test('overworld q1 screens connected and edges matched', () => {
    const probs = checkOverworld(HH, HH.quests.sandbox(), 'q1');
    ok(probs.length === 0, probs.slice(0, 8).join('; '));
  });
  test('overworld deterministic', () => {
    const a = HH.quests.overworld(HH.quests.sandbox()), b = loadHH().quests.overworld(loadHH().quests.sandbox());
    for (let sy = 0; sy < a.rows; sy++) for (let sx = 0; sx < a.cols; sx++) eq(a.get(sx, sy).rows.join(''), b.get(sx, sy).rows.join(''), `screen ${sx},${sy}`);
  });
}

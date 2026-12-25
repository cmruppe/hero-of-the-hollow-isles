// A simple player for the side games, shared by tests/sidegames.mjs: runs the footrace (on foot or in
// the Dash Boots), shoots the archery range and bombs the blast course, frame by frame.
export function enterHost(HH, cave) {
  const G = HH.game; G.cave = null; G.area = 'ow'; G.msg = null;
  G.openCave(G.Q.caves[cave], { sx: G.Q.caves[cave].at[0], sy: G.Q.caves[cave].at[1], x: 120, y: 96 });
  return G.ents.find(e => e.sgTicket && !e.dead);
}
// pay, wait out the fade and the countdown; returns false if there was no ticket
export function startRun(HH, cave) {
  const G = HH.game, t = enterHost(HH, cave);
  if (!t) return false;
  G.msg = null; G.buy(t);
  for (let i = 0; i < 300 && !(G.sg && G.sg.go === 0); i++) HH.runFrames(1);
  G.msg = null;
  return !!G.sg;
}
// steps until the run ends and the hero is back with the host; returns the run's frames and result
function finish(HH, run) {
  const G = HH.game;
  for (let i = 0; i < 400 && (G.sg || G.transition); i++) HH.runFrames(1);
  return { t: run.t, win: !!run.win };
}
export function race(HH, opts) {
  const G = HH.game, SG = HH.sidegames, run = G.sg, p = G.player;
  if (opts.boots) { HH.items.give('boots'); }
  let guard = 0;
  while (!run.end && guard++ < 4000) {
    const g = SG.GATES[run.gate];
    const tx = ((g[0] + g[2]) / 2 + 0.5) * 16 - 8, ty = ((g[1] + g[3]) / 2 + 0.5) * 16 - 12;
    const dx = tx - p.x, dy = ty - p.y;
    const ax = Math.abs(dx) > 3, dir = ax ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'), far = ax ? Math.abs(dx) : Math.abs(dy);
    const pad = {};
    // the boots: tap to aim, face the gate, tap again to run; a run keeps going on its own
    if (opts.boots && far > 40 && p.state === 'dash') { if (p.dir !== dir) pad.B = true; }
    else if (opts.boots && far > 40 && (p.state === 'dashc' || p.dir === dir)) { G.s.bSel = 'boots'; if (p.state === 'dashc' && p.dir !== dir) pad[dir] = true; else if (!HH.input.held.B) pad.B = true; if (p.state === 'walk') pad[dir] = true; }
    else if (Math.abs(dx) > 3 || Math.abs(dy) > 3) pad[dir] = true;
    HH.runFrames(1, pad);
  }
  return finish(HH, run);
}
export function archery(HH) {
  const G = HH.game, run = G.sg, p = G.player;
  let guard = 0;
  while (!run.end && guard++ < 4000) {
    // stand in the middle facing the targets and loose an arrow when one will cross its path
    const pad = {};
    if (Math.abs(p.x - 112) > 2) pad[p.x < 112 ? 'right' : 'left'] = true;
    else if (p.dir !== 'up') pad.up = true;
    else if (!G.ents.some(e => e.itemKind === 'arrow' && !e.dead)) {
      const hit = G.ents.some(t => t.itemKind === 'sgtarget' && !t.dead && Math.abs(t.x + t.v * ((p.y - 10 - t.y) / 4) - p.x) < 5);
      if (hit && !(HH.frame & 1)) pad.B = true;
    }
    HH.runFrames(1, pad);
  }
  return finish(HH, run);
}
export function blast(HH) {
  const G = HH.game, run = G.sg, p = G.player;
  let guard = 0;
  while (!run.end && guard++ < 6000) {
    const js = G.ents.filter(e => e.itemKind === 'sgjar' && !e.dead);
    const pad = {};
    if (js.length && !G.ents.some(e => e.itemKind === 'bomb' && !e.dead)) {
      const j = js.reduce((a, b) => (Math.abs(b.x - p.x) + Math.abs(b.y - p.y) < Math.abs(a.x - p.x) + Math.abs(a.y - p.y) ? b : a));
      // line up below the jar, walk up to it, then set a pod and step away
      const dx = j.x - p.x;
      if (p.y < j.y + 14) pad.down = true;
      else if (Math.abs(dx) > 3) pad[dx < 0 ? 'left' : 'right'] = true;
      else if (p.dir === 'up' && p.y - j.y <= 22) pad.B = !(HH.frame & 1);
      else pad.up = true;
    } else if (G.ents.some(e => e.itemKind === 'bomb' && !e.dead)) pad.down = true;
    HH.runFrames(1, pad);
  }
  return finish(HH, run);
}

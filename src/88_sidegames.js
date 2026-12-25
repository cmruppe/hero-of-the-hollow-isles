// Side games: a host in a cave takes an entry fee, then the hero plays a short timed challenge in an
// arena room behind the cave. Each round's first clear wins its prize; once every round is won, the last
// round can be replayed for shells. Three games: the footrace (Dash Boots, a heartstone), the archery
// range (bigger quivers) and the blast course (bigger pod bags, a heartstone). Data: Q.games and caves
// of type 'game'; the solver follows the rounds (see L.build). Original names, text and art.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items;
const SG = HH.sidegames = {};

// ---------- prizes ----------
IT.GOODS.quiver1 = { name: 'BIG QUIVER', icon: ['i_quiver', 'brown'] };
IT.GOODS.quiver2 = { name: 'GREAT QUIVER', icon: ['i_quiver', 'gold'] };
IT.GOODS.ticket = { name: 'ENTRY', icon: ['i_ticket', 'bone'] };
const give0 = IT.give;
IT.give = function (id) {
  const s = Gm.s;
  if (id === 'quiver1' || id === 'quiver2') {
    s.maxArrows = Math.max(s.maxArrows || 30, id === 'quiver1' ? 50 : 99); s.arrows = s.maxArrows;
    HH.sfx && HH.sfx('item'); return IT.GOODS[id].name;
  }
  return give0.call(this, id);
};

// ---------- art ----------
const D = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
D('i_quiver', (p) => { p.rect(5, 4, 6, 11, 2); p.outline(1); for (const x of [6, 8, 10]) { p.line(x, 1, x, 4, 3); p.px(x, 0, 3); } p.rect(5, 8, 6, 1, 3); });
D('i_ticket', (p) => { p.rect(2, 4, 12, 8, 2); p.outline(1); p.line(10, 4, 10, 11, 1); p.rect(4, 6, 4, 1, 3); p.rect(4, 9, 3, 1, 3); });
D('sg_target', (p) => { p.disc(8, 8, 7, 2); p.disc(8, 8, 5, 3); p.disc(8, 8, 3, 2); p.disc(8, 8, 1.2, 3); p.outline(1); });
D('sg_flag', (p) => { p.line(4, 2, 4, 15, 1); p.rect(5, 2, 8, 6, 2); p.line(5, 8, 12, 2, 3); p.outline(1); });
D('sg_jar', (p) => { p.ell(8, 10, 6, 5, 2); p.rect(6, 2, 4, 4, 2); p.outline(1); p.rect(4, 9, 8, 1, 3); p.px(6, 3, 3); p.line(8, 0, 8, 2, 3); });

// ---------- arenas (behind the host's cave; cave tiles only) ----------
const ARENA = {
  race: [
    'RRRRRRRRRRRRRRRR', 'R..............R', 'R..............R', 'R...RRRRRRRR...R', 'R...RRRRRRRR...R', 'R...RRRRRRRR...R',
    'R...RRRRRRRR...R', 'R...RRRRRRRR...R', 'R..............R', 'R..............R', 'RRRRRRRRRRRRRRRR'],
  archery: [
    'RRRRRRRRRRRRRRRR', 'R..............R', 'R..............R', 'R..............R', 'R..............R', 'R..............R',
    'RWWWWWWWWWWWWWWR', 'RWWWWWWWWWWWWWWR', 'R..............R', 'R..............R', 'RRRRRRRRRRRRRRRR'],
  blast: [
    'RRRRRRRRRRRRRRRR', 'R..............R', 'R..............R', 'R..............R', 'R..............R', 'R..............R',
    'R..............R', 'R..............R', 'R..............R', 'R..............R', 'RRRRRRRRRRRRRRRR'],
};
// the race: corner gates in order, round the rocks, then home (tile rectangles x0,y0,x1,y1)
SG.GATES = [[1, 8, 3, 9], [1, 1, 3, 2], [12, 1, 14, 2], [12, 8, 14, 9], [6, 8, 9, 9]];
// where the blast course sets its jars, by round
const JARS = [
  [[3, 2], [12, 2], [7, 4], [3, 6], [12, 6]],
  [[2, 1], [13, 1], [5, 3], [10, 3], [2, 6], [13, 6], [7, 2]],
  [[1, 1], [14, 1], [4, 2], [11, 2], [7, 3], [2, 5], [13, 5], [5, 7], [10, 7]],
  // heart-piece rounds (Quest 2 and Custom Quest)
  [[1, 1], [14, 1], [3, 3], [12, 3], [7, 2], [8, 5], [2, 7], [13, 7], [5, 5], [10, 5]],
  [[1, 1], [14, 1], [4, 1], [11, 1], [2, 4], [13, 4], [7, 3], [6, 6], [9, 6], [1, 7], [14, 7]],
];

// ---------- state ----------
SG.won = (id, r) => !!Gm.s.flags['sg:' + id + ':' + r];
SG.round = (id) => { const G = Gm.Q.games[id]; let r = 0; while (r < G.rounds.length && SG.won(id, r)) r++; return r; };
SG.best = (id) => Gm.s.flags['sgbest:' + id] || 0;
const say = (t, o) => Gm.say(t, Object.assign({ wait: false, lock: true }, o || {}));
const secs = (f) => (f / 60).toFixed(1);
const lacks = (rd) => (rd.needs || []).find(n => n === 'bombs' ? !Gm.s.items.bombs : n !== 'boots' && !Gm.s.items[n]);
SG.goalText = function (G, rd) {
  if (G.kind === 'race') return (rd.laps > 1 ? rd.laps + ' LAPS' : 'ONE LAP') + ' IN ' + secs(rd.time) + ' SECONDS';
  if (G.kind === 'archery') return 'HIT ' + rd.goal + ' TARGETS IN ' + secs(rd.time) + ' SECONDS';
  return 'BREAK ' + JARS[rd.jars].length + ' JARS IN ' + secs(rd.time) + ' SECONDS';
};

// The host: tells the next round's goal and prize, and takes the fee to start it.
SG.visit = function (def) {
  const s = Gm.s, id = def.game, G = Gm.Q.games[id];
  if (!G) return;
  const res = SG.result; SG.result = null;
  const r = SG.round(id), last = G.rounds.length - 1, play = Math.min(r, last), rd = G.rounds[play];
  if (res && res.id === id) {
    // back from a run: the prize, shells for a replay, or try again
    if (res.win && res.prize) {
      // a prize already owned (the boots in an old Expanded save) pays shells instead
      const [b] = IT.split(res.prize), prize = IT.DEF[b] && s.items[b] ? 'shells50' : res.prize;
      const name = IT.give(prize);
      Gm.player.holdUp(prize, 90);
      say(res.text + ' ' + name + '!' + (r <= last ? ' NEXT: ' + SG.goalText(G, rd) + '.' : ''), { hold: 200 }); // at most three lines (tests/sidegames.mjs)
      HH.sfx && HH.sfx('secret');
    } else if (res.win) { s.shells = Math.min(999, s.shells + G.payout); say(res.text + ' +' + G.payout + ' SHELLS.', { hold: 160 }); HH.sfx && HH.sfx('fill'); }
    else say(res.text + ' ' + G.again, { hold: 160 });
  } else {
    const miss = lacks(rd);
    if (miss) { say(G.need); return; }
    // the game first, then the round: each fits the three-line message band
    const line = r > last ? G.replay + ' ' + SG.goalText(G, rd) + ' FOR ' + G.payout + ' SHELLS.' : 'ROUND ' + (r + 1) + ': ' + SG.goalText(G, rd) + '. PRIZE: ' + IT.name(rd.prize) + '.';
    say(G.text, { hold: 70, done: () => { if (Gm.cave && Gm.cave.def === def && !Gm.sg) say(line); } });
  }
  if (lacks(rd)) return;
  Gm.spawn(new HH.Pickup(112, 96, 'shell', { item: 'ticket', timed: false, fixed: true, price: true, shop: { price: G.fee }, sgTicket: id }));
};

// Paying the fee starts the run.
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  if (!pk.sgTicket) { buy0.call(this, pk); return; }
  const s = Gm.s, G = Gm.Q.games[pk.sgTicket];
  if (s.shells < G.fee) { if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('NOT ENOUGH SHELLS.', { wait: false, hold: 60 }); } pk.noFunds = 30; return; }
  s.shells -= G.fee; pk.dead = true;
  HH.sfx && HH.sfx('item');
  SG.start(pk.sgTicket);
};

// ---------- a run ----------
SG.start = function (id) {
  const G = Gm.Q.games[id], r = Math.min(SG.round(id), G.rounds.length - 1), rd = G.rounds[r];
  const p = Gm.player; p.state = 'busy'; p.timer = 40;
  Gm.fade(() => {
    const s = Gm.s;
    const room = new HH.world.Room(ARENA[G.kind], HH.gfx.BIOMES.cave, { kind: 'cave', cave: Gm.cave.def, arena: id });
    room.edgeSolid = true;
    Gm.msg = null;
    const run = Gm.sg = { id, G, r, rd, t: 0, go: 60, end: 0, score: 0, gate: 0, lap: 0, keep: { arrows: s.arrows, bSel: s.bSel, bombs: s.bombs } };
    Gm.enterRoom(room);
    p.kb = null; p.dir = G.kind === 'race' ? 'left' : 'up'; p.state = 'walk'; p.x = 120; p.y = G.kind === 'race' ? 136 : 136;
    if (G.kind === 'archery') { s.bSel = 'bow'; s.arrows = 99; }
    if (G.kind === 'blast') { s.bSel = 'bombs'; s.bombs = 8; JARS[rd.jars].forEach(([x, y]) => Gm.spawn(new Jar(x * 16, y * 16))); }
    if (G.kind === 'race') run.flag = Gm.spawn(new Flag());
    say('ROUND ' + (r + 1) + ': ' + SG.goalText(G, rd) + '. READY...', { hold: 40, lock: false });
  });
};
// Every frame of a run: the countdown, the clock, the goal, and the way back to the host.
SG.tick = function () {
  const run = Gm.sg, p = Gm.player, s = Gm.s;
  if (!run || Gm.transition) return;
  if (run.go > 0) { p.state = 'busy'; p.timer = 2; if (--run.go === 0) { p.state = 'walk'; Gm.say('GO!', { wait: false, hold: 30 }); HH.sfx && HH.sfx('secret'); } return; }
  if (run.end) { p.state = 'busy'; p.timer = 2; if (--run.end === 0) SG.finish(); return; }
  run.t++;
  if (run.G.kind === 'archery') { s.arrows = 99; s.bSel = 'bow'; archery(run); }
  if (run.G.kind === 'blast') { s.bombs = 8; s.bSel = 'bombs'; if (run.score >= JARS[run.rd.jars].length) SG.stop(true); }
  if (run.G.kind === 'race') race(run, p);
  if (!run.end && run.t >= run.rd.time) SG.stop(false);
};
SG.stop = function (win) {
  const run = Gm.sg;
  run.win = win; run.end = 70;
  Gm.say(win ? 'CLEAR! ' + secs(run.t) + ' SECONDS.' : 'TIME!', { wait: false, hold: 60 });
  HH.sfx && HH.sfx(win ? 'secret' : 'error');
};
SG.finish = function () {
  const run = Gm.sg, s = Gm.s, def = Gm.cave.def, ret = Gm.cave.ret;
  Object.assign(s, { arrows: run.keep.arrows, bSel: run.keep.bSel, bombs: run.keep.bombs });
  Gm.ents = Gm.ents.filter(e => !(e instanceof HH.Pickup) && !e.itemKind);
  const first = run.win && !SG.won(run.id, run.r);
  if (run.win) { s.flags['sg:' + run.id + ':' + run.r] = 1; if (!SG.best(run.id) || run.t < SG.best(run.id)) s.flags['sgbest:' + run.id] = run.t; }
  SG.result = { id: run.id, win: run.win, prize: first ? run.rd.prize : null, text: run.win ? run.G.well : run.G.lose };
  Gm.sg = null;
  Gm.player.state = 'busy'; Gm.player.timer = 30;
  Gm.fade(() => Gm.openCave(def, ret));
};
const tick0 = Gm.areaTick;
Gm.areaTick = function () { if (Gm.sg && Gm.area === 'cave') { SG.tick(); return; } if (tick0) tick0(); };

// the race: pass each corner gate in order, round the rocks, as many laps as the round asks
function race(run, p) {
  const f = p.feet(), cx = (f.x + f.w / 2) / 16, cy = (f.y + f.h / 2) / 16;
  const g = SG.GATES[run.gate];
  if (cx >= g[0] && cx < g[2] + 1 && cy >= g[1] && cy < g[3] + 1) {
    run.gate++;
    HH.sfx && HH.sfx('select');
    if (run.gate === SG.GATES.length) { run.lap++; run.gate = 0; if (run.lap >= run.rd.laps) { SG.stop(true); return; } Gm.say('LAP ' + (run.lap + 1) + '!', { wait: false, hold: 30 }); }
  }
}
class Flag extends HH.Ent {
  constructor() { super(0, 0); this.itemKind = 'sgflag'; this.drawBelow = true; }
  update() { this.t++; const run = Gm.sg; if (!run) { this.dead = true; return; } const g = SG.GATES[run.gate]; this.x = ((g[0] + g[2]) / 2) * 16; this.y = ((g[1] + g[3]) / 2) * 16 - 4; }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'sg_flag', this.x + ox, this.y + oy, (this.t >> 3) & 1 ? 'red' : 'gold'); }
}
// the archery range: targets glide across the far side of the moat; an arrow through one scores
class Target extends HH.Ent {
  constructor(y, v) { super(v > 0 ? 16 : 224, y); this.v = v; this.itemKind = 'sgtarget'; }
  update() {
    this.t++; this.x += this.v;
    if (this.x < 16 || this.x > 224) this.v = -this.v;
    const box = { x: this.x + 1, y: this.y + 1, w: 14, h: 14 };
    for (const e of Gm.ents) if (e.itemKind === 'arrow' && !e.dead && HH.overlap(box, { x: e.x + 4, y: e.y + 4, w: 8, h: 8 })) {
      e.dead = true; this.dead = true; HH.puff(this.x, this.y);
      if (Gm.sg) Gm.sg.score++;
      HH.sfx && HH.sfx('hit');
      return;
    }
  }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'sg_target', this.x + ox, this.y + oy, 'red'); }
}
function archery(run) {
  if (run.score >= run.rd.goal) { SG.stop(true); return; }
  const live = Gm.ents.filter(e => e.itemKind === 'sgtarget' && !e.dead).length;
  if (live < 3 && (run.t % 30) === 1) {
    const k = run.spawned = (run.spawned || 0) + 1;
    Gm.spawn(new Target([24, 48, 72][k % 3], (k & 1 ? 1 : -1) * run.rd.speed));
  }
}
// the blast course: clay jars that only a blast breaks
class Jar extends HH.Ent {
  constructor(x, y) { super(x, y); this.itemKind = 'sgjar'; }
  update() { this.t++; }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'sg_jar', this.x + ox, this.y + oy, 'brown'); }
}
const blastAt0 = Gm.bombAt;
Gm.bombAt = function (cx, cy) {
  if (Gm.sg && Gm.sg.G.kind === 'blast') {
    for (const e of Gm.ents) if (e instanceof Jar && !e.dead && Math.hypot(e.x + 8 - cx, e.y + 8 - cy) < 30) { e.dead = true; HH.puff(e.x, e.y); Gm.sg.score++; }
    return;
  }
  if (blastAt0) blastAt0.call(this, cx, cy);
};
// jars and the water stop the hero; nothing else lives in an arena
const canPass0 = HH.Player.prototype.canPass;
HH.Player.prototype.canPass = function (ch, t, tx, ty) {
  if (Gm.sg && Gm.ents.some(e => e instanceof Jar && !e.dead && e.x === tx * 16 && e.y === ty * 16)) return false;
  return canPass0.call(this, ch, t, tx, ty);
};

// ---------- the clock and the goal, drawn over the arena ----------
const extras0 = Gm.areaExtras;
Gm.areaExtras = function (ctx, hy) {
  const run = Gm.sg;
  if (!run) { if (extras0) extras0(ctx, hy); return; }
  const g = HH.gfx, left = Math.max(0, run.rd.time - run.t);
  g.fillRect(ctx, 0, hy, 256, 14, 'k');
  g.text(ctx, 'TIME ' + secs(left), 8, hy + 3, left < 300 ? 'r2' : 'w');
  const goal = run.G.kind === 'race' ? 'LAP ' + Math.min(run.lap + 1, run.rd.laps) + '/' + run.rd.laps + '  GATE ' + (run.gate + 1) + '/' + SG.GATES.length
    : run.G.kind === 'archery' ? 'HITS ' + run.score + '/' + run.rd.goal : 'JARS ' + run.score + '/' + JARS[run.rd.jars].length;
  g.text(ctx, goal, 248 - g.textW(goal), hy + 3, 'y1');
};
SG.JARS = JARS; SG.Target = Target; SG.Jar = Jar;
})(globalThis.HH = globalThis.HH || {});

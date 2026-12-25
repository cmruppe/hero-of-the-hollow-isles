// The card game (C1): the cards' numbers, every capture rule, scoring, seeded AI and Mirage hands,
// the no-card-lost-forever rule, and a balance check (AI against AI over many seeded duels).
// Usage: node tests/cards.mjs [--quiet]   (also run from tests/run.mjs)
import { loadHH, test, eq, ok, report } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const srcDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

// a duel with a hand-built board: cells is { index: [id, owner] }
function duel(C, rules, cells, hands, turn) {
  const d = C.newDuel({ hands: hands || [['crab'], ['crab']], rules: rules || {}, first: turn || 0 });
  for (const [i, [id, o]] of Object.entries(cells || {})) { d.board[+i] = { id, owner: o }; d.moves++; }
  d.turn = turn || 0;
  return d;
}
// a made-up card for exact numbers
function def(C, id, s, el, lv) { C.CARDS[id] = { id, name: id.toUpperCase(), lv: lv || 1, s, el: el || null, kind: 'test', art: {} }; }

export function balance(HH, n) {
  const C = HH.cards, out = {};
  const deal = (rng, lv) => rng.shuffle(C.byLevel(lv).filter(id => !C.CARDS[id].test)).slice(0, 5);
  // equal levels, both AIs at strength 2: how often the first player wins
  for (const rulesName of ['plain', 'open', 'stonecount+landslide', 'sands', 'tally']) {
    const rules = {}; if (rulesName !== 'plain') for (const k of rulesName.split('+')) rules[k] = true;
    let w = [0, 0, 0];
    for (let s = 0; s < n; s++) {
      const rng = HH.rng(1000 + s), lv = 1 + (s % 5);
      const hands = [deal(rng, lv), deal(rng, lv)];
      const squares = rules.sands ? C.dealSquares(rng) : undefined;
      const d = C.autoplay({ hands, rules, first: 0, strength: [2, 2], rng, squares });
      const r = C.winner(d); w[r === -1 ? 2 : r]++;
    }
    out['first:' + rulesName] = w;
  }
  // level gap: a deck of level a against level b
  for (const [a, b] of [[1, 1], [2, 1], [3, 2], [4, 3], [5, 4], [3, 1], [5, 3]]) {
    let w = [0, 0, 0];
    for (let s = 0; s < n; s++) {
      const rng = HH.rng(5000 + s * 7 + a * 31 + b);
      const hands = [deal(rng, a), deal(rng, b)];
      const d = C.autoplay({ hands, rules: {}, first: s & 1, strength: [2, 2], rng });
      const r = C.winner(d); w[r === -1 ? 2 : r]++;
    }
    out[`lv${a}v${b}`] = w;
  }
  // strength: a level-2 deck each, strength x (as the player) against strength y
  for (const [x, y] of [[0, 2], [1, 2], [2, 2], [3, 2], [3, 0]]) {
    let w = [0, 0, 0];
    for (let s = 0; s < n; s++) {
      const rng = HH.rng(9000 + s), hands = [deal(rng, 2), deal(rng, 2)];
      const d = C.autoplay({ hands, rules: { open: true }, first: s & 1, strength: [x, y], rng });
      const r = C.winner(d); w[r === -1 ? 2 : r]++;
    }
    out[`str${x}v${y}`] = w;
  }
  return out;
}
const pct = (w) => { const t = w[0] + w[1] + w[2]; return `${(100 * w[0] / t).toFixed(0)}% / ${(100 * w[1] / t).toFixed(0)}% / draw ${(100 * w[2] / t).toFixed(0)}%`; };
const share = (w) => w[0] / Math.max(1, w[0] + w[1]); // wins only, draws left out

export function run(args) {
  const quiet = (args || []).includes('--quiet');
  const HH = loadHH(), C = HH.cards;

  test('cards: about 60, each foe card named as the foe, every level filled', () => {
    ok(C.LIST.length >= 55 && C.LIST.length <= 65, 'count ' + C.LIST.length);
    const ord = Object.entries(HH.ENEMIES).filter(([, d]) => d.tier).map(([t]) => t);
    eq(ord.length, 26, 'ordinary foes');
    for (const t of ord) ok(C.CARDS[t] && C.CARDS[t].lv <= 2, 'card for ' + t);
    for (const c of C.LIST) if (c.art.k === 'foe') {
      const d = HH.ENEMIES[c.art.t]; ok(d, c.id + ' art ' + c.art.t);
      ok(d.pal.includes(c.art.pal) || c.lv >= 4, c.id + ' palette ' + c.art.pal);
      if (c.lv !== 3) eq(c.name, d.name.toUpperCase(), c.id + ' name');
      else ok(c.name.endsWith(d.name.toUpperCase()) && c.art.pal === d.pal[1], c.id + ' variant');
    }
    const n = (k) => C.LIST.filter(c => c.kind === k).length;
    eq(n('variant'), 10, 'variants'); eq(n('guardian'), 9, 'guardians'); eq(n('warden'), 5, 'wardens');
    ok(n('person') + n('master') >= 10, 'people');
    for (const c of C.LIST) ok(c.el === null || C.ELEMENTS.includes(c.el), c.id + ' element');
    eq(new Set(C.LIST.map(c => c.name)).size, C.LIST.length, 'names unique');
  });
  test('cards: every card inside its level budget, with one weak side', () => {
    const bad = [];
    for (const c of C.LIST) {
      const [lo, hi] = C.BUDGET[c.lv], s = c.s, sum = s[0] + s[1] + s[2] + s[3], mn = Math.min(...s), mx = Math.max(...s);
      if (sum < lo || sum > hi) bad.push(`${c.id} sum ${sum} not in ${lo}-${hi}`);
      if (s.some(v => v < 1 || v > 10 || v !== (v | 0))) bad.push(c.id + ' side out of range');
      if (mx === 10 && c.lv < 4) bad.push(c.id + ' star below level 4');
      if (s.filter(v => v === mn).length !== 1 || mn > c.lv + 1 || mx - mn < 3) bad.push(c.id + ' weak side ' + s);
    }
    ok(!bad.length, bad.join('; '));
    // totals rise with level
    for (let lv = 2; lv <= 5; lv++) {
      const avg = (l) => C.byLevel(l).reduce((a, id) => a + C.sum(id), 0) / C.byLevel(l).length;
      ok(avg(lv) > avg(lv - 1), 'average rises at ' + lv);
    }
  });

  def(C, 't5', [5, 5, 5, 5]); def(C, 't4', [4, 4, 4, 4]); def(C, 't6', [6, 6, 6, 6]); def(C, 't3', [3, 3, 3, 3]);
  def(C, 't9', [9, 9, 9, 9]); def(C, 't1', [1, 1, 1, 1]); def(C, 'tf', [5, 5, 5, 5], 'fire'); def(C, 'tx', [7, 2, 7, 2]);
  for (const id of ['t5', 't4', 't6', 't3', 't9', 't1', 'tf', 'tx']) C.CARDS[id].test = true;

  test('cards: a higher side takes in each of the four directions, equal or lower does not', () => {
    // centre card t5 against neighbours above, right, below, left
    const d = duel(C, {}, { 1: ['t4', 1], 5: ['t4', 1], 7: ['t4', 1], 3: ['t4', 1] }, [['t5'], []]);
    const f = C.place(d, 0, 4);
    eq(f.length, 4, 'four flips');
    for (const i of [1, 3, 5, 7]) eq(d.board[i].owner, 0, 'cell ' + i);
    const e = duel(C, {}, { 1: ['t5', 1], 5: ['t6', 1], 7: ['t4', 1] }, [['t5'], []]);
    C.place(e, 0, 4);
    eq(e.board[1].owner, 1, 'equal stays'); eq(e.board[5].owner, 1, 'higher stays'); eq(e.board[7].owner, 0, 'lower flips');
    // which sides touch: tx is 7 up/down, 2 left/right
    const g = duel(C, {}, { 0: ['t3', 1], 4: ['t3', 1] }, [['tx'], []]);
    C.place(g, 0, 1); // tx at top middle: left side (2) faces cell 0, bottom side (7) faces cell 4
    eq(g.board[0].owner, 1, 'weak side does not take'); eq(g.board[4].owner, 0, 'strong side takes');
    // own cards never flip
    const h = duel(C, {}, { 1: ['t1', 0] }, [['t9'], []]); C.place(h, 0, 4); eq(h.board[1].owner, 0, 'own');
  });
  test('cards: Stonecount takes two equal sides; Landslide carries it on', () => {
    // t5 at 4 matches t5 above (1, opponent) and t5 right (5, own) -> 1 flips even though not higher
    const d = duel(C, { stonecount: true }, { 1: ['t5', 1], 5: ['t5', 0] }, [['t5'], []]);
    const f = C.place(d, 0, 4);
    eq(d.board[1].owner, 0, 'taken by stonecount'); eq(f[0].by, 'stonecount', 'cause');
    // only one match: nothing
    const e = duel(C, { stonecount: true }, { 1: ['t5', 1] }, [['t5'], []]); C.place(e, 0, 4); eq(e.board[1].owner, 1, 'single match');
    // without the rule: nothing
    const g = duel(C, {}, { 1: ['t5', 1], 5: ['t5', 0] }, [['t5'], []]); C.place(g, 0, 4); eq(g.board[1].owner, 1, 'rule off');
    // Landslide: the taken card at 1 (t5) then beats t4 at 0 and t4 at 2; t4 at 0 is beaten by nothing else
    const h = duel(C, { stonecount: true, landslide: true }, { 1: ['t5', 1], 5: ['t5', 0], 0: ['t4', 1], 2: ['t4', 1], 3: ['t9', 1] }, [['t5'], []]);
    const fl = C.place(h, 0, 4);
    eq(h.board[0].owner, 0, 'chain 0'); eq(h.board[2].owner, 0, 'chain 2'); eq(h.board[3].owner, 1, 't9 holds');
    ok(fl.filter(x => x.by === 'landslide').length === 2, 'two by landslide');
    // a longer chain: 1 by Stonecount, then 0, 3 and 6 each by the one before (ts has a weak left side of 1)
    def(C, 'ts', [5, 5, 5, 1]); C.CARDS.ts.test = true;
    const k = duel(C, { stonecount: true, landslide: true }, { 1: ['t5', 1], 5: ['t5', 0], 0: ['t4', 1], 3: ['t3', 1], 6: ['t1', 1] }, [['ts'], []]);
    const kf = C.place(k, 0, 4);
    for (const i of [0, 1, 3, 6]) eq(k.board[i].owner, 0, 'long chain ' + i);
    eq(kf.map(x => x.cell + x.by[0]).join(), '1s,0l,3l,6l', 'chain order');
    // without Landslide the chain stops
    const m = duel(C, { stonecount: true }, { 1: ['t5', 1], 5: ['t5', 0], 0: ['t4', 1] }, [['t5'], []]);
    C.place(m, 0, 4); eq(m.board[0].owner, 1, 'no chain');
  });
  test('cards: Tally takes neighbours whose sums match', () => {
    // tx at 4: top 7 + t3 above (3) = 10, right 2 + t9... use t5 below: bottom 7 + 3? build: above t3 (7+3=10), left t1? (2+1=3)
    // tx top 7 vs t3 bottom 3 -> 10; tx right 2 vs custom 8 -> 10
    def(C, 't8', [8, 8, 8, 8]); C.CARDS.t8.test = true;
    const d = duel(C, { tally: true }, { 1: ['t3', 1], 5: ['t8', 1] }, [['tx'], []]);
    const f = C.place(d, 0, 4);
    eq(d.board[1].owner, 0, 'sum 10 above'); eq(d.board[5].owner, 0, 'sum 10 right (8 > 2 but taken)');
    ok(f.some(x => x.by === 'tally'), 'cause tally');
    const e = duel(C, {}, { 1: ['t3', 1], 5: ['t8', 1] }, [['tx'], []]); C.place(e, 0, 4);
    eq(e.board[5].owner, 1, 'rule off: the 8 holds'); eq(e.board[1].owner, 0, 'plain take');
    const g = duel(C, { tally: true }, { 5: ['t8', 1] }, [['tx'], []]); C.place(g, 0, 4); eq(g.board[5].owner, 1, 'one sum alone');
  });
  test('cards: Shifting Sands gives +1 on a matching square and -1 on another', () => {
    const d = duel(C, { sands: true }, { 1: ['t5', 1] }, [['tf'], []]);
    d.squares = [null, null, null, null, 'fire', null, null, null, null];
    eq(C.side(d, 4, 'tf', 0), 6, 'fire on fire'); eq(C.side(d, 4, 't5', 0), 4, 'plain on fire');
    C.place(d, 0, 4); eq(d.board[1].owner, 0, '6 beats 5');
    const e = duel(C, { sands: true }, { 1: ['t5', 1] }, [['t5'], []]);
    e.squares = d.squares; C.place(e, 0, 4); eq(e.board[1].owner, 1, '4 loses to 5');
    const g = duel(C, {}, {}, [['tf'], []]); g.squares = d.squares; eq(C.side(g, 4, 'tf', 0), 5, 'rule off');
    eq(C.side(e, 4, 't1', 0), 1, 'never below 1');
    const sq = C.dealSquares(HH.rng(3)), n = sq.filter(Boolean).length;
    ok(n >= 2 && n <= 4, 'two to four element squares');
    eq(JSON.stringify(C.dealSquares(HH.rng(3))), JSON.stringify(sq), 'seeded squares');
  });
  test('cards: the card left in hand counts for its owner; 9 moves end the duel', () => {
    const d = C.newDuel({ hands: [['t5', 't5', 't5', 't5', 't5'], ['t5', 't5', 't5', 't5', 't5']], first: 0 });
    for (let i = 0; i < 9; i++) C.place(d, 0, i);
    ok(C.over(d), 'over');
    eq(d.hands[1].length, 1, 'second player keeps one');
    eq(JSON.stringify(C.score(d)), '[5,5]', 'board 5-4 plus the hand card');
    eq(C.winner(d), -1, 'a draw');
    const e = C.newDuel({ hands: [['t9', 't9', 't9', 't9', 't9'], ['t1', 't1', 't1', 't1', 't1']], first: 1 });
    while (!C.over(e)) C.place(e, 0, C.empty(e)[0]);
    eq(C.score(e).reduce((a, b) => a + b), 10, 'ten cards in all');
  });
  test('cards: the AI and Mirage are deterministic with a seed and play legal moves', () => {
    const hands = [['crab', 'blob', 'tusk', 'cinder', 'peek'], ['bat', 'spid', 'seed', 'bone', 'kobold']];
    for (const str of [0, 1, 2, 3]) {
      const a = C.autoplay({ hands, rules: { open: true }, strength: [str, str], rng: HH.rng(42) });
      const b = C.autoplay({ hands, rules: { open: true }, strength: [str, str], rng: HH.rng(42) });
      eq(JSON.stringify(a.board), JSON.stringify(b.board), 'same game at strength ' + str);
      ok(a.board.every(Boolean), 'board full');
    }
    const col = C.byLevel(1).concat(C.byLevel(2));
    const m1 = C.mirage(col, HH.rng(7)), m2 = C.mirage(col, HH.rng(7)), m3 = C.mirage(col, HH.rng(8));
    eq(m1.join(), m2.join(), 'same seed same hand'); ok(m1.join() !== m3.join(), 'other seed other hand');
    eq(m1.length, 5, 'five'); eq(new Set(m1).size, 5, 'all different'); ok(m1.every(id => col.includes(id)), 'from the collection');
    eq(C.mirage(['crab', 'bat'], HH.rng(1)).length, 2, 'a small collection gives what it has');
  });
  test('cards: the AI never reads a hidden hand', () => {
    // the same position with two different hidden player hands must give the same AI move
    const base = { 0: ['t5', 0] };
    const pick = (ph) => { const d = duel(C, {}, base, [ph, ['bat', 'crab', 'tusk']], 1); return C.choose(d, { strength: 2, rng: HH.rng(5) }).join(); };
    eq(pick(['t9', 't9', 't9', 't9']), pick(['t1', 't1', 't1', 't1']), 'hidden hand ignored');
    // with Open Tide it may differ (it is allowed to look); at least it plays
    const d = duel(C, { open: true }, base, [['t9'], ['bat', 'crab']], 1); ok(C.choose(d, { strength: 3, rng: HH.rng(5) }), 'open move');
  });
  test('cards: the AI takes a free capture and prefers stronger play', () => {
    const d = duel(C, {}, { 0: ['t1', 0] }, [[], ['t5', 't3']], 1);
    const m = C.choose(d, { strength: 1, rng: HH.rng(1) });
    ok(m[1] === 1 || m[1] === 3, 'places next to the weak card: ' + m);
  });
  test('cards: no card is lost forever', () => {
    const rec = C.newRecord('s_master'), col = C.STARTER.concat(['gorgle']);
    // the master wins and takes the strongest card (the level 4)
    const d1 = C.newDuel({ hands: [col.slice(1), C.handFor(rec, HH.rng(1))], first: 0 });
    d1.brought[0] = ['gorgle', 'crab', 'blob', 'tusk', 'cinder'];
    eq(C.settle(rec, d1, 1, col, null), 'gorgle', 'took the level 4');
    ok(!col.includes('gorgle') && rec.taken.includes('gorgle'), 'moved to the master');
    // it is in the master's hand for every later duel, Mirage or not
    for (let s = 0; s < 20; s++) ok(C.handFor(rec, HH.rng(s), { mirage: s & 1 }).includes('gorgle'), 'master plays it ' + s);
    // beating the master wins it back
    const d2 = C.newDuel({ hands: [col.slice(0, 5), C.handFor(rec, HH.rng(2))], first: 0 });
    eq(C.settle(rec, d2, 0, col, 'gorgle'), 'gorgle', 'won back');
    ok(col.includes('gorgle') && !rec.taken.length, 'home again');
    // any opponent keeps up to five taken cards in hand; with more, every one still comes round
    const r2 = C.newRecord('s_fisher'), mine = ['crab_b', 'tusk_b', 'lurk_b', 'spid_b', 'sleep_b', 'bone_g', 'archer_r'];
    for (const id of mine) { const d = C.newDuel({ hands: [[id], ['crab']] }); d.brought[0] = [id]; C.settle(r2, d, 1, mine.slice(), null); }
    eq(r2.taken.length, 7, 'seven taken');
    const h = C.handFor(r2, HH.rng(1)); eq(h.length, 5, 'hand of five'); ok(h.every(id => r2.taken.includes(id)), 'all taken cards');
    // win one back each time: the hand always offers a taken card until none are left
    const back = [];
    while (r2.taken.length) {
      const hand = C.handFor(r2, HH.rng(r2.taken.length)); const t = hand.find(id => r2.taken.includes(id)); ok(t, 'a taken card is offered');
      const d = C.newDuel({ hands: [['crab'], hand] }); back.push(C.settle(r2, d, 0, [], t));
    }
    eq(back.sort().join(), mine.slice().sort().join(), 'every card won back');
    // a draw moves nothing
    const r3 = C.newRecord('s_child'), c3 = ['crab']; eq(C.settle(r3, C.newDuel({ hands: [['crab'], ['bat']] }), -1, c3, null), null, 'draw');
  });
  test('cards: town rules, Quest 2 adds Tally', () => {
    eq(Object.keys(C.rulesFor('saltmere', 1)).join(), 'open');
    eq(Object.keys(C.rulesFor('cragwell', 1)).join(), 'stonecount,landslide');
    eq(Object.keys(C.rulesFor('palmrest', 1)).join(), 'sands,mirage');
    for (const t of ['saltmere', 'cragwell', 'palmrest']) ok(C.rulesFor(t, 2).tally && !C.rulesFor(t, 1).tally, t + ' tally in Q2 only');
    for (const O of Object.values(C.OPPONENTS)) { ok(C.CARDS[O.card], O.name + ' card'); ok(O.deck.length >= 5 && O.deck.every(id => C.CARDS[id]), O.name + ' deck'); }
  });
  test('cards: the stronger hand moves first; even hands take turns', () => {
    eq(C.firstFor([['gorgle', 'crab'], ['crab', 'crab']], 1), 0, 'the stronger player moves first');
    eq(C.firstFor([['crab', 'crab'], ['gorgle', 'crab']], 1), 1, 'the stronger opponent moves first');
    eq(C.firstFor([['crab'], ['crab']], 1) + C.firstFor([['crab'], ['crab']], 2), 1, 'even hands alternate');
  });
  test('cards: a draw goes to sudden death with the cards each side holds, then stands', () => {
    const d = C.newDuel({ hands: [['t5', 't5', 't5', 't5', 't5'], ['t5', 't5', 't5', 't5', 't5']], first: 0 });
    d.brought = [['crab', 'bat', 'spid', 'blob', 'snake'], ['tusk', 'lurk', 'seed', 'bone', 'peek']];
    while (!C.over(d)) C.place(d, 0, C.empty(d)[0]);
    eq(C.winner(d), -1, 'a draw');
    const s = C.suddenDeath(d);
    ok(s, 'sudden death'); eq(s.round, 1, 'round 1'); eq(s.first, 1, 'the other side starts');
    eq(s.hands[0].length + ',' + s.hands[1].length, '5,5', 'five each');
    eq(s.brought[1].join(','), d.brought[1].join(','), 'the stakes stay the first round\'s');
    let g = s; for (let r = 2; r <= C.SUDDEN; r++) { while (!C.over(g)) C.place(g, 0, C.empty(g)[0]); g = C.suddenDeath(g); ok(g, 'round ' + r); }
    while (!C.over(g)) C.place(g, 0, C.empty(g)[0]);
    eq(C.suddenDeath(g), null, 'then the draw stands');
    // over many AI duels, sudden death leaves few draws
    let dr = 0; for (let k = 0; k < 120; k++) { const rng = HH.rng(300 + k), h = () => rng.shuffle(C.byLevel(2).filter(id => !C.CARDS[id].test)).slice(0, 5);
      if (C.winner(C.autoplay({ hands: [h(), h()], rules: {}, first: k & 1, strength: [2, 2], rng, sudden: true })) === -1) dr++; }
    ok(dr / 120 < 0.12, 'draws after sudden death ' + (dr / 120).toFixed(2));
  });
  // ---------- C1b: the cards in the real game ----------
  const town = () => {
    const H = loadHH(), G = H.game;
    H.runFrames(5); H.quickStart(); H.runFrames(5);
    return H;
  };
  // walk into Saltmere's fisher (screen 19,11) until the duel offer opens
  const meetFisher = (H) => {
    const G = H.game;
    G.cave = null; G.area = 'ow'; G.sx = 19; G.sy = 11; G.enterRoom(G.makeRoom(19, 11));
    G.player.x = 168; G.player.y = 64; G.player.dir = 'left'; G.msg = null;
    for (let f = 0; f < 300 && H.stateName === 'play'; f++) H.runFrames(1, { left: f < 10, A: f === 12 });
  };
  const press = (H, k) => { H.runFrames(1, { [k]: true }); H.runFrames(1); };
  // play the duel screen to its end with a strong AI on the player's side, then take and go on
  const finishDuel = (H) => {
    const S = H.states.cards, C2 = H.cards;
    for (let k = 0; k < 4000 && !(S.phase === 'end' && (S.taken || (S.result === 0 && S.endT > 31))); k++) {
      if (S.phase === 'play' && S.d.turn === 0 && !S.anim.length) { const m = C2.choose(S.d, { strength: 3, rng: H.rng(k) }); S.play(m[0], m[1]); }
      H.runFrames(1);
    }
    if (S.result === 0 && !S.taken) press(H, 'A');
    H.runFrames(70); press(H, 'A');
    return S;
  };
  test('cards in town: a new save holds the starter set, old saves get it, save codes carry it', () => {
    const H = town(), G = H.game, CT = H.cardtowns, SV = H.saves;
    const k = G.s.cards;
    eq(k.c.join(), CT.STARTER.join(), 'starter collection'); eq(k.d.join(), H.cards.STARTER.join(), 'starter deck');
    ok(k.c.length >= 5 && k.c.every(id => H.cards.CARDS[id].lv <= 2), 'a small starter of level 1-2 cards');
    // an old save without cards
    const old = G.newSave('OLD'); delete old.cards;
    SV.startFrom(old); ok(G.s.cards && G.s.cards.c.join() === CT.STARTER.join(), 'old save given the starter');
    // a changed collection survives a save code, and stays small
    const s = G.s; s.cards.c.push('m_saltmere', 'tyrant'); s.cards.d = ['tyrant', 'm_saltmere', 'crab', 'bat', 'tusk'];
    s.cards.o.s_fisher = { t: ['cinder'], b: 2, p: 5 }; s.cards.m.saltmere = 1; s.cards.n = 7;
    const back = SV.decode(SV.encode(SV.snapshot())).save;
    eq(JSON.stringify(back.cards), JSON.stringify(s.cards), 'round trip');
    ok(JSON.stringify(s.cards).length < 260, 'compact: ' + JSON.stringify(s.cards).length);
    // a code from before the cards gets the starter when it starts
    const c0 = JSON.parse(JSON.stringify(SV.snapshot())); delete c0.cards;
    const d0 = SV.decode(SV.encode(c0)).save; ok(d0.cards && d0.cards.c.length === CT.STARTER.length, 'old code mended');
  });
  test('cards in town: Saltmere folk offer a duel after their rumour; NO walks on, DUEL plays from the save', () => {
    const H = town(), G = H.game, S = H.states.cards;
    meetFisher(H);
    eq(H.stateName, 'cardask', 'offer opened'); eq(H.state.opp, 's_fisher', 'the fisher');
    ok(G.msg && G.msg.lines.join(' ').includes('BITING'), 'the rumour shows above the offer');
    eq(H.state.sel, 2, 'NO is picked first');
    H.runFrames(5); press(H, 'A'); eq(H.stateName, 'play', 'NO goes back to play');
    H.runFrames(20); ok(H.stateName === 'play', 'no second offer while still standing there');
    // walk away and back: asked again
    for (let f = 0; f < 40; f++) H.runFrames(1, { right: true });
    meetFisher(H); eq(H.stateName, 'cardask', 'asked again');
    H.runFrames(5); press(H, 'left'); press(H, 'left'); eq(H.state.sel, 0, 'DUEL'); press(H, 'A');
    eq(H.stateName, 'cards', 'duel screen'); eq(S.oppId, 's_fisher');
    eq(S.d.hands[0].join(), G.s.cards.d.join(), 'brings the chosen 5'); ok(S.d.rules.open, 'Saltmere plays Open Tide');
    const before = JSON.stringify([G.s.items, G.s.got, G.s.keys, G.s.shards, G.s.maxHp]);
    finishDuel(H);
    if (S.result === 0) { eq(H.stateName, 'cardreveal', 'a first win shows the gift'); H.runFrames(25); press(H, 'A'); }
    eq(H.stateName, 'play', 'back in town after the duel');
    const k = G.s.cards; eq(k.n, 1, 'one duel counted'); eq(k.o.s_fisher.p, 1, 'played once');
    ok(S.result === -1 ? k.c.length === 7 : S.result === 0 ? k.c.length === 9 && k.o.s_fisher.b === 1 && k.c.includes('fisher') : k.c.length === 6 && k.o.s_fisher.t.length === 1, 'stakes settled ' + S.result);
    ok(G.msg, 'they say something after');
    eq(JSON.stringify([G.s.items, G.s.got, G.s.keys, G.s.shards, G.s.maxHp]), before, 'a duel changes nothing but cards');
  });
  test('cards in town: who duels in Saltmere; Quest 2 plays its own stronger selves', () => {
    const H = town(), G = H.game, QS = H.quests;
    const all = [];
    for (const k of ['19,10', '19,11', '19,12']) { const [x, y] = k.split(',').map(Number); G.area = 'ow'; G.enterRoom(G.makeRoom(x, y)); for (const e of G.ents) if (e.duel) all.push(e.folk + ':' + e.duel); }
    eq(all.sort().join(), 'child:s_child,elder:s_elder,fisher:s_fisher,merchant:s_merchant', 'every Saltmere walker with a rumour duels');
    for (const k of ['19,10', '19,11', '19,12']) for (const f of QS.TOWNS.saltmere.screens[k].f) ok(f.say.length, 'has a rumour');
    const H2 = loadHH(); H2.runFrames(5); H2.quickStart({ quest: 2 }); H2.runFrames(5);
    H2.game.area = 'ow'; H2.game.enterRoom(H2.game.makeRoom(19, 11)); ok(H2.game.ents.some(e => e.duel === 's_fisher2'), 'Quest 2 fisher');
  });
  test('cards in town: stakes through the save: a lost card leaves the deck, is played against you, and comes back', () => {
    const H = town(), G = H.game, C2 = H.cards, CT = H.cardtowns, k = G.s.cards;
    const st = CT.store(), rec = st.record('s_merchant');
    // the merchant wins and takes the strongest card brought
    const d = C2.newDuel({ hands: [CT.deck(k), C2.handFor(rec, H.rng(1))] });
    const took = C2.settle(rec, d, 1, st.collection, null); st.sync(rec); st.settled({ oppId: 's_merchant', result: 1 });
    ok(!k.c.includes(took) || k.c.filter(x => x === took).length < CT.STARTER.filter(x => x === took).length, 'gone from the collection');
    eq(k.o.s_merchant.t.join(), took, 'the merchant holds it'); eq(k.d.length, 5, 'deck refilled to 5');
    ok(k.d.every(id => k.c.includes(id)), 'the deck only holds owned cards');
    ok(C2.handFor(CT.record(k, 's_merchant'), H.rng(2)).includes(took), 'they play it');
    // win it back
    const rec2 = st.record('s_merchant'), d2 = C2.newDuel({ hands: [CT.deck(k), C2.handFor(rec2, H.rng(3))] });
    eq(C2.settle(rec2, d2, 0, st.collection, took), took, 'won back'); st.sync(rec2);
    ok(k.c.includes(took) && !k.o.s_merchant.t.length && k.o.s_merchant.b === 1, 'home again');
    // short of five: spares top it up before a duel
    k.c.length = 3; eq(CT.topUp(k), 2, 'two spares'); eq(k.c.length, 5);
  });
  test('cards in town: the deck builder picks the 5 you bring, by keys and by taps', () => {
    const H = town(), G = H.game, CT = H.cardtowns, k = G.s.cards;
    k.c.push('tyrant');
    let back = 0;
    H.setState('cardsdeck', { back: () => { back++; H.setState('play'); } });
    const D = H.states.cardsdeck, L = H.cards.deckUi.layout();
    eq(D.list[0], 'tyrant', 'strongest first'); eq(D.picks.length, 5, 'the current 5');
    H.runFrames(5);
    press(H, 'A'); ok(D.noteT > 0 && D.picks.length === 5, 'full: take one out first');
    // into the column, take out the top card, back to the grid, bring the Crabtyrant
    press(H, 'left'); eq(D.zone, 'deck'); press(H, 'up'); press(H, 'up'); press(H, 'A'); eq(D.picks.length, 4, 'one out');
    press(H, 'right'); eq(D.zone, 'grid'); for (let j = 0; j < 6; j++) press(H, 'up'); for (let j = 0; j < 6; j++) press(H, 'left');
    eq(D.zone, 'deck', 'left from the first column goes to the deck'); press(H, 'right'); D.cur = 0; press(H, 'A');
    ok(D.picks.includes(0), 'brought the Crabtyrant');
    // taps: tap a grid card to leave it, a column card to take it out
    const r0 = L.grid[0]; D.taps.push({ x: r0.x + 5, y: r0.y + 5 }); H.runFrames(1); ok(!D.picks.includes(0), 'tap leaves it');
    D.taps.push({ x: r0.x + 5, y: r0.y + 5 }); H.runFrames(1); ok(D.picks.includes(0), 'tap brings it');
    const dr = L.deck[0]; D.taps.push({ x: dr.x + 5, y: dr.y + 5 }); H.runFrames(1); eq(D.picks.length, 4, 'tap in the column takes out');
    // DONE fills a short hand with the strongest left and saves it
    D.taps.push({ x: L.done.x + 5, y: L.done.y + 5 }); H.runFrames(1);
    eq(back, 1, 'DONE leaves'); eq(k.d.length, 5, 'filled to 5'); ok(k.d.includes('tyrant'), 'kept the chosen card');
    // the next duel brings exactly that deck
    k.d = ['tyrant', 'bat', 'snake', 'peek', 'crab'];
    CT.duel('s_child'); eq(H.states.cards.d.hands[0].join(), k.d.join(), 'duel uses the chosen deck');
    // a deck naming cards no longer owned is mended
    k.d = ['gorgle', 'bat', 'bat', 'snake', 'peek']; const dk = CT.deck(k);
    ok(!dk.includes('gorgle') && dk.filter(x => x === 'bat').length === 1 && dk.length === 5, 'mended ' + dk);
  });
  test('cards in town: the offer opens the deck builder and comes back to the offer', () => {
    const H = town();
    meetFisher(H); H.runFrames(5); press(H, 'left'); eq(H.state.sel, 1, 'CARDS'); press(H, 'A');
    eq(H.stateName, 'cardsdeck'); H.runFrames(5); press(H, 'B'); eq(H.stateName, 'cardask', 'back to the offer'); eq(H.state.sel, 0, 'DUEL is next');
  });
  test('cards in town: Tessaly sits in the Saltmere inn, pays her card and a level 4 once; the board shows the rules', () => {
    const H = town(), G = H.game, CT = H.cardtowns, k = G.s.cards;
    G.openCave(G.caveDef('town:saltmere:19,10:0'), { sx: 19, sy: 10, x: 144, y: 64 }); H.runFrames(5);
    const t = G.ents.find(e => e.master); ok(t && t.duel === 's_master', 'Tessaly is here');
    ok(G.room.solidAt(CT.SEAT[0], CT.SEAT[1]) && G.room.solidAt(CT.BOARD[0], CT.BOARD[1]), 'her seat and the board are solid');
    ok(G.room.deco.some(d => d.c && d.c[0] === 't_board'), 'the board is drawn');
    // Cragwell has its own card master
    G.openCave(G.caveDef('town:cragwell:18,6:0'), { sx: 18, sy: 6, x: 48, y: 64 }); H.runFrames(5); ok(G.ents.some(e => e.master && e.duel === 'c_master'), 'Brannock in Cragwell');
    // read the board
    G.openCave(G.caveDef('town:saltmere:19,10:0'), { sx: 19, sy: 10, x: 144, y: 64 }); G.msg = null;
    G.player.x = CT.BOARD[0] * 16; G.player.y = (CT.BOARD[1] + 1) * 16; G.player.dir = 'up'; H.runFrames(4); press(H, 'A'); H.runFrames(8);
    ok(G.msg && G.msg.lines.join(' ').includes('OPEN TIDE'), 'board text: ' + (G.msg && G.msg.lines.join(' ')));
    ok(H.gfx.wrap(CT.boardText('saltmere', 1), 40).length <= 3, 'board fits 3 lines');
    // walk up to her: hello, then the offer
    G.msg = null; G.player.x = (CT.SEAT[0] + 1) * 16 + 2; G.player.y = CT.SEAT[1] * 16; G.player.dir = 'left';
    for (let f = 0; f < 300 && H.stateName === 'play'; f++) H.runFrames(1, { left: f < 8, A: f === 10 });
    eq(H.stateName, 'cardask'); eq(H.state.opp, 's_master');
    // beating her pays once
    const n0 = k.c.length;
    CT.settled(k, { oppId: 's_master', result: 0 }); eq(k.c.length, n0 + 2, 'two cards given');
    const P = H.cards.CARDS.gambler;
    ok(k.c.includes('m_saltmere') && k.c.includes('gambler') && P.lv === 4 && P.kind !== 'guardian' && P.kind !== 'warden', 'her card and a level 4 person card');
    const st = { oppId: 's_master', result: 0 }; CT.settled(k, st); eq(k.c.length, n0 + 2, 'only the first time'); eq(st.gift, null);
    eq(k.m.s_master, 1);
    // a beaten-in-the-UI path: the cards shown, then the gift line
    const st2 = { oppId: 's_master', gift: ['m_saltmere', 'gambler'], result: 0 }; CT.after(st2);
    eq(H.stateName, 'cardreveal'); H.runFrames(25); H.runFrames(1, { A: true }); H.runFrames(2);
    eq(H.stateName, 'play'); ok(G.msg && G.msg.lines.join(' ').includes('CARD MASTER'), 'she says so');
  });
  test('cards in town: every line fits the message box in the game font, and the solver never needs a card', () => {
    const H = town(), CT = H.cardtowns, G = H.gfx;
    const lines = Object.values(CT.AFTER).concat(Object.values(CT.TESSALY), Object.values(CT.GIFT_LINE), [].concat(...Object.values(CT.HELLO), ...Object.values(CT.HELLO2)), [CT.SHORT],
      ['saltmere', 'cragwell', 'palmrest'].map(t => CT.boardText(t, 1)), ['3 NEW CARDS. THE DECK BUILDER IS AT ANY INN RULE BOARD.']);
    const glyphs = /^[A-Z0-9 .,!?\-:/()+%"=<>#*_@^~{}$&]*$/;
    for (const t of lines) { ok(glyphs.test(t), 'glyphs: ' + t); ok(G.wrap(t, 40).length <= 3, '3 lines: ' + t); ok(t === t.toUpperCase() && !t.includes(';'), t); }
    for (const o of Object.keys(H.cards.OPPONENTS)) ok(('PLAY CARDS WITH ' + CT.nameOf(o) + '?').length <= 37, 'offer title fits ' + o);
    const src = fs.readFileSync(path.join(srcDir, '64_logic.js'), 'utf8');
    ok(!/cards/.test(src), 'the solver does not look at cards');
  });
  // ---------- C2 ----------
  const ownTown = (H, x, y) => { const G = H.game, out = []; G.cave = null; G.area = 'ow'; G.sx = x; G.sy = y; G.enterRoom(G.makeRoom(x, y)); for (const e of G.ents) if (e.duel) out.push(e.folk + ':' + e.duel); return out; };
  test('cards C2: Cragwell and Palmrest folk duel by their own rules, with stronger decks', () => {
    const H = town(), C2 = H.cards, QS = H.quests;
    const cw = [].concat(ownTown(H, 17, 6), ownTown(H, 18, 6), ownTown(H, 18, 7)).sort().join();
    eq(cw, 'child:c_child,merchant:c_merchant,sage:c_sage', 'Cragwell walkers');
    const pr = [].concat(ownTown(H, 26, 0), ownTown(H, 26, 1)).sort().join();
    eq(pr, 'elder:p_elder,gambler:p_gambler', 'Palmrest walkers');
    for (const t of ['cragwell', 'palmrest']) for (const k in QS.TOWNS[t].screens) for (const f of QS.TOWNS[t].screens[k].f) if (H.cardtowns.FOLK[t][f.k]) ok(f.say && f.say.length, t + ' ' + f.k + ' has a rumour');
    const avg = (o) => { const d = C2.OPPONENTS[o].deck; return d.reduce((a, id) => a + C2.CARDS[id].lv, 0) / d.length; };
    ok(avg('c_sage') > avg('s_fisher') && avg('p_elder') > avg('s_elder'), 'decks grow away from Saltmere');
    for (const [o, O] of Object.entries(C2.OPPONENTS)) {
      ok(O.deck.length >= 5 && O.deck.every(id => C2.CARDS[id]), o + ' deck is real cards');
      ok(O.gift && O.gift.every(id => C2.CARDS[id]), o + ' has a gift');
      ok(O.gift.every(id => C2.CARDS[id].kind !== 'guardian' && (C2.CARDS[id].kind !== 'warden' || (o === 'p_master2' && id === 'dunecoil'))), o + ' gift is not a guardian or warden (Sefa gives Dunecoil in Quest 2)');
    }
    // a duel in Palmrest plays Shifting Sands + Mirage
    H.cardtowns.duel('p_gambler'); eq(H.stateName, 'cards'); eq(Object.keys(H.state.rules).join(), 'sands,mirage');
  });
  test('cards C2: every inn has its card master and a rule board that opens the deck builder', () => {
    const H = town(), G = H.game, CT = H.cardtowns;
    const INNS = { saltmere: ['town:saltmere:19,10:0', 's_master', 'OPEN TIDE'], cragwell: ['town:cragwell:18,6:0', 'c_master', 'STONECOUNT'], palmrest: ['town:palmrest:26,0:0', 'p_master', 'SHIFTING SANDS'] };
    for (const [t, [ref, opp, rule]] of Object.entries(INNS)) {
      H.setState('play');
      const [sx, sy] = ref.split(':')[2].split(',').map(Number);
      G.openCave(G.caveDef(ref), { sx, sy, x: 48, y: 64 }); H.runFrames(3); G.msg = null;
      const m = G.ents.find(e => e.master);
      ok(m && m.duel === opp && m.master === t, t + ' master');
      // the board: its rules, then CARDS / NO
      G.player.x = CT.BOARD[0] * 16; G.player.y = (CT.BOARD[1] + 1) * 16; G.player.dir = 'up';
      for (let f = 0; f < 400 && H.stateName === 'play'; f++) H.runFrames(1, { A: f === 2 });
      ok(G.msg && G.msg.lines.join(' ').includes(rule), t + ' board: ' + (G.msg && G.msg.lines.join(' ')));
      eq(H.stateName, 'cardask', t + ' board offer'); eq(H.state.opp, null);
      eq(CT.askRects(null).opts.map(r => r.k).join(), '1,2', 'CARDS and NO');
      eq(H.state.sel, 1, 'NO picked first');
      H.runFrames(5); press(H, 'left'); press(H, 'A'); eq(H.stateName, 'cardsdeck', t + ' deck builder');
      H.runFrames(5); press(H, 'B'); H.runFrames(2); eq(H.stateName, 'play', 'back to play');
      // the master: hello, then the offer
      G.msg = null; G.player.x = (CT.SEAT[0] + 1) * 16 + 2; G.player.y = CT.SEAT[1] * 16; G.player.dir = 'left';
      for (let f = 0; f < 300 && H.stateName === 'play'; f++) H.runFrames(1, { left: f < 8, A: f === 10 });
      eq(H.stateName, 'cardask'); eq(H.state.opp, opp);
      H.setState('play');
    }
  });
  test('cards C2: first wins pay a gift once; old C1b saves keep Tessaly paid', () => {
    const H = town(), G = H.game, CT = H.cardtowns, C2 = H.cards, k = G.s.cards;
    for (const [o, O] of Object.entries(C2.OPPONENTS)) {
      const n0 = k.c.length, st = { oppId: o, result: 0 };
      CT.settled(k, st); eq(k.c.length, n0 + O.gift.length, o + ' gift'); eq(st.gift.join(), O.gift.join());
      const st2 = { oppId: o, result: 0 }; CT.settled(k, st2); eq(st2.gift, null, o + ' once');
    }
    eq(C2.OPPONENTS.c_master.gift.join(), 'm_cragwell,smith'); eq(C2.OPPONENTS.p_master.gift.join(), 'm_palmrest,sage');
    for (const id of ['smith', 'sage', 'gambler']) ok(C2.CARDS[id].lv === 4 && C2.CARDS[id].kind === 'person', id + ' level 4 person');
    // a loss or draw pays nothing
    const H2 = town(), k2 = H2.game.s.cards, n2 = k2.c.length;
    H2.cardtowns.settled(k2, { oppId: 'c_child', result: 1 }); H2.cardtowns.settled(k2, { oppId: 'c_child', result: 2 }); eq(k2.c.length, n2);
    // a C1b save: m.saltmere becomes m.s_master
    const s = H2.game.s; s.cards.m = { saltmere: 1 }; H2.cardtowns.state(s); eq(JSON.stringify(s.cards.m), '{"s_master":1}');
    const st = { oppId: 's_master', result: 0 }; H2.cardtowns.settled(s.cards, st); eq(st.gift, null, 'not paid twice');
  });
  test('cards C2: three cave hermits duel by a town rule set, after their hint', () => {
    const H = town(), G = H.game, CT = H.cardtowns, C2 = H.cards;
    eq(Object.keys(CT.CAVES).sort().join(), 'hintB,hintE,hintH');
    for (const [cid, opp] of Object.entries(CT.CAVES)) {
      H.setState('play'); G.s.items.lens = 1;
      const def = G.Q.caves[cid]; ok(def && def.type === 'hint', cid + ' is a hint cave');
      G.openCave(def, { sx: def.at[0], sy: def.at[1], x: 120, y: 80 }); H.runFrames(3);
      const e = G.ents.find(x => x.duel === opp); ok(e, cid + ' hermit duels');
      G.msg = null; G.player.x = 120; G.player.y = 96; G.player.dir = 'up';
      for (let f = 0; f < 400 && H.stateName === 'play'; f++) H.runFrames(1, { up: f < 20 });
      eq(H.stateName, 'cardask', cid + ' offer'); eq(H.state.opp, opp);
      H.runFrames(5); press(H, 'left'); press(H, 'left'); press(H, 'A'); eq(H.stateName, 'cards', cid + ' duel');
      eq(Object.keys(H.state.rules).join(), Object.keys(C2.rulesFor(C2.OPPONENTS[opp].town, 1)).join(), cid + ' rules');
    }
    // other caves do not duel
    H.setState('play'); const d2 = G.Q.caves.hintA; G.openCave(d2, { sx: d2.at[0], sy: d2.at[1], x: 120, y: 80 }); H.runFrames(3); ok(!G.ents.some(e => e.duel), 'hintA keeper does not');
  });
  test('cards C2: card drops: about 1 in 50, from the save counter, never touching the gameplay RNG', () => {
    const H = town(), G = H.game, CC = H.cardcollect, k = G.s.cards;
    let hits = 0; for (let n = 0; n < 5000; n++) if (CC.roll(n) < CC.DROP) hits++;
    ok(hits > 60 && hits < 150, 'rate ' + hits + '/5000');
    eq(CC.roll(17), CC.roll(17), 'deterministic');
    // the card for a killed foe: its colour
    const E = (t, v) => new H.Enemy(t, v, 64, 64);
    eq(CC.dropFor(E('crab', 0)), 'crab'); eq(CC.dropFor(E('crab', 1)), 'crab_b'); eq(CC.dropFor(E('tusk', 1)), 'tusk_b');
    eq(CC.dropFor(E('gorgle', 0)), null, 'no guardian drops');
    // force a drop: the roll index that hits
    let n = 0; while (CC.roll(n) >= CC.DROP) n++;
    k.r = n; G.area = 'ow'; G.enterRoom(G.makeRoom(14, 15));
    const g0 = H.grand.state ? H.grand.state() : null;
    const e = E('crab', 1); G.onEnemyKilled(e);
    eq(k.r, n + 1, 'counter moved');
    const pk = G.ents.find(x => x.kind === 'card'); ok(pk && pk.card === 'crab_b', 'a Blue crab card on the ground');
    const c0 = k.c.length; G.collect(pk); eq(k.c.length, c0 + 1); ok(k.c.includes('crab_b'), 'collected');
    ok(G.msg && G.msg.lines.join(' ').includes('CARD'), 'says so');
    // a miss rolls on
    k.r = n + 1; while (CC.roll(k.r) < CC.DROP) k.r++; const r0 = k.r; G.onEnemyKilled(E('bat', 0)); eq(k.r, r0 + 1);
  });
  test('cards C2: packs in every town shop: 3 cards for 30 shells, from the pack counter, shown, then saved', () => {
    const H = town(), G = H.game, CC = H.cardcollect, k = G.s.cards;
    for (const ref of ['town:saltmere:19,12:0', 'town:cragwell:18,7:0', 'town:palmrest:26,1:0']) {
      const def = G.caveDef(ref);
      ok(def && def.kind === 'shop', ref + ' is a shop');
      H.setState('play'); G.openCave(def, { sx: 0, sy: 0, x: 120, y: 80 }); H.runFrames(2);
      ok(G.ents.some(e => e.item === 'cardpack' && e.shop.price === CC.PACK_PRICE), ref + ' sells packs');
    }
    eq(CC.pack(3).join(), CC.pack(3).join(), 'deterministic');
    const lv = []; for (let n = 0; n < 300; n++) for (const id of CC.pack(n)) lv.push(H.cards.CARDS[id].lv);
    ok(lv.every(l => l <= 3) && lv.filter(l => l === 1).length > lv.filter(l => l === 2).length && lv.filter(l => l === 3).length > 0, 'mostly level 1');
    // buy one
    const pk = G.ents.find(e => e.item === 'cardpack'); G.s.shells = 50; const c0 = k.c.length, p0 = k.p;
    G.buy(pk); eq(G.s.shells, 20); eq(k.c.length, c0 + 3); eq(k.p, p0 + 1); eq(H.stateName, 'cardreveal');
    eq(H.state.cards.join(), k.c.slice(-3).join(), 'shows what it gave');
    H.runFrames(25); press(H, 'A'); eq(H.stateName, 'play');
    G.s.shells = 10; const pk2 = new H.Pickup(0, 0, 'shell', { item: 'cardpack', shop: { price: 30 } }); G.buy(pk2); eq(k.c.length, c0 + 3, 'no shells, no pack');
  });
  test('cards C2: the Field Notes show the cards held and holding one fills in the page and its element marks', () => {
    const H = town(), G = H.game, L = H.lore, CC = H.cardcollect, EL = H.elements, k = G.s.cards;
    for (const t of L.BEASTS) {
      const lines = L.pageLines('e', t), h = lines.reduce((a, l) => a + (l === '' ? 3 : 9), 0);
      ok(78 + h - 9 <= 161, t + ' page fits: ' + h);
    }
    ok(!k.c.some(id => CC.byType.bone.includes(id)), 'no bone card in the starter');
    ok(L.pageLines('e', 'bone').some(l => l.text === 'NO CARD OF IT YET'), 'none yet');
    ok(!EL.knows('bone', 'fire'), 'marks hidden');
    CC.give(['bone_g']); eq(CC.held('bone'), 1);
    ok(L.pageLines('e', 'bone').some(l => l.text === 'CARDS HELD: 1'), 'one held');
    ok(EL.knows('bone', 'fire'), 'marks shown');
    ok(L.available().e.includes('bone') && L.knows('e', 'bone'), 'page filled');
  });
  test('cards C2: the save keeps it all, small', () => {
    const H = town(), G = H.game, SV = H.saves, CC = H.cardcollect, k = G.s.cards;
    CC.openPack(); CC.openPack(); k.r = 41; k.m.c_master = 1; k.m.k_lake = 1;
    const back = SV.decode(SV.encode(SV.snapshot())).save;
    eq(JSON.stringify(back.cards), JSON.stringify(k), 'round trip'); eq(back.cards.p, 2); eq(back.cards.r, 41);
  });
  // ---------- C3 ----------
  const q2 = () => { const H = loadHH(); H.runFrames(5); H.quickStart({ quest: 2 }); H.runFrames(5); return H; };
  const cq = (seed) => { const H = loadHH(); H.runFrames(5); const code = H.custom.encode(H.custom.defaults(), seed); H.saves.startFrom(H.custom.newSave('X', code)); H.runFrames(5); return H; };
  const lvAvg = (C2, d) => d.reduce((a, id) => a + C2.CARDS[id].lv, 0) / d.length;
  test('cards C3: Quest 2 plays stronger selves with Tally added, the guardians in their decks', () => {
    const H = q2(), G = H.game, CT = H.cardtowns, C2 = H.cards;
    eq(CT.mode(), 'q2');
    const all = [].concat(ownTown(H, 19, 10), ownTown(H, 19, 11), ownTown(H, 19, 12), ownTown(H, 17, 6), ownTown(H, 18, 6), ownTown(H, 18, 7), ownTown(H, 26, 0), ownTown(H, 26, 1));
    ok(all.length === 9 && all.every(x => /2$/.test(x)), 'every walker plays a Quest 2 self: ' + all);
    for (const id of Object.keys(C2.OPPONENTS).filter(x => /2$/.test(x))) {
      const O = C2.OPPONENTS[id], O1 = C2.OPPONENTS[id.slice(0, -1)];
      eq(O.name, O1.name); eq(O.town, O1.town); ok(lvAvg(C2, O.deck) > lvAvg(C2, O1.deck), id + ' stronger deck');
      ok(C2.rulesOf(O, 1).tally, id + ' plays Tally');
    }
    const guards = C2.LIST.filter(c => c.kind === 'guardian').map(c => c.id);
    ok(guards.every(g => Object.keys(C2.OPPONENTS).some(o => /2$/.test(o) && C2.OPPONENTS[o].deck.includes(g))), 'every guardian card can be won in Quest 2');
    CT.duel('c_merchant2'); eq(H.stateName, 'cards'); eq(Object.keys(H.state.rules).join(), 'stonecount,landslide,tally');
    H.setState('play');
    // the inn: Quest 2 master, a new greeting, the board with three rules
    G.openCave(G.caveDef('town:palmrest:26,0:0'), { sx: 26, sy: 0, x: 48, y: 64 }); H.runFrames(3);
    ok(G.ents.some(e => e.master && e.duel === 'p_master2'), 'Sefa plays her Quest 2 deck');
    for (const t of ['saltmere', 'cragwell', 'palmrest']) { const b = CT.boardText(t); ok(b.includes('TALLY') && H.gfx.wrap(b, 40).length <= 3, t + ' board: ' + b); }
    G.msg = null; G.player.x = (CT.SEAT[0] + 1) * 16 + 2; G.player.y = CT.SEAT[1] * 16; G.player.dir = 'left';
    for (let f = 0; f < 300 && H.stateName === 'play'; f++) H.runFrames(1, { left: f < 8, A: f === 10 });
    eq(H.stateName, 'cardask'); eq(H.state.opp, 'p_master2'); ok(G.msg.lines.join(' ').includes('DUNES REMEMBER'), 'Quest 2 greeting');
    // the caves
    H.setState('play'); G.s.items.lens = 1; const def = G.Q.caves.hintE; G.openCave(def, { sx: def.at[0], sy: def.at[1], x: 120, y: 80 }); H.runFrames(3);
    ok(G.ents.some(e => e.duel === 'k_lake2'), 'the lake hermit plays a Quest 2 deck');
  });
  test('cards C3: Quest 1 stays as it was', () => {
    const H = town(), CT = H.cardtowns, CC = H.cardcollect;
    eq(CT.mode(), 'q1'); eq(CT.id('s_master'), 's_master'); eq(CC.salt(), 0); eq(CT.caves(), CT.CAVES);
    eq(Object.keys(CT.townRules('cragwell')).join(), 'stonecount,landslide');
    eq(CC.roll(5), H.rng(0xCA4D0 + 5 * 7919)(), 'drop rolls as in C2');
  });
  test('cards C3: Custom Quest deals decks, rules and cave players from the seed, the same in a fresh game', () => {
    const A = cq('CARDSEED'), B = cq('CARDSEED'), D = cq('OTHERSD1');
    const snap = (H) => JSON.stringify([H.cardtowns.cx, Object.keys(H.cards.OPPONENTS).filter(x => x.startsWith('x_')).map(x => [x, H.cards.OPPONENTS[x].deck, H.cards.OPPONENTS[x].gift, H.cards.OPPONENTS[x].rules])]);
    eq(A.cardtowns.mode(), 'x');
    eq(snap(A), snap(B), 'same seed, same deal'); ok(snap(A) !== snap(D), 'another seed, another deal');
    const C2 = A.cards, CT = A.cardtowns;
    for (const id of Object.keys(C2.OPPONENTS).filter(x => x.startsWith('x_'))) {
      const O = C2.OPPONENTS[id], O1 = C2.OPPONENTS[id.slice(2)];
      eq(O.deck.map(c => Math.min(3, C2.CARDS[c].lv)).join(), O1.deck.map(c => Math.min(3, C2.CARDS[c].lv)).join(), id + ' keeps its levels');
      eq(O.rules.slice(0, -1).join(), C2.TOWN_RULES[O.town][1].join(), id + ' town rules plus one');
    }
    eq(C2.OPPONENTS.s_child.deck.join(), 'blobs,bat,crab,snake,spid', 'Quest 1 decks untouched');
    const caves = CT.caves(); eq(Object.keys(caves).length, 3);
    for (const k of Object.keys(caves)) eq(A.game.Q.caves[k].type, 'hint', k);
    const G = A.game; ownTown(A, 19, 11); ok(G.ents.some(e => e.duel === 'x_s_fisher'), 'the fisher plays the dealt deck');
    const [cid, opp] = Object.entries(caves)[0], def = G.Q.caves[cid];
    G.s.items.lens = 1; G.openCave(def, { sx: def.at[0], sy: def.at[1], x: 120, y: 80 }); A.runFrames(3);
    G.msg = null; G.player.x = 120; G.player.y = 96; G.player.dir = 'up';
    for (let f = 0; f < 400 && A.stateName === 'play'; f++) A.runFrames(1, { up: f < 20 });
    eq(A.stateName, 'cardask'); eq(A.state.opp, opp);
    A.runFrames(5); press(A, 'left'); press(A, 'left'); press(A, 'A'); eq(A.stateName, 'cards');
    eq(Object.keys(A.state.rules).join(), C2.OPPONENTS[opp].rules.join(), 'the dealt rules');
    for (const t of ['saltmere', 'cragwell', 'palmrest']) ok(A.gfx.wrap(CT.boardText(t), 40).length <= 3, t + ' board fits');
  });
  test('cards C3: a warden leaves its card once, and it waits on the lair screen until picked up', () => {
    const H = town(), G = H.game, k = G.s.cards, WD = H.wardens, QS = H.quests;
    const [sx, sy] = WD.sites().reedmaw;
    G.area = 'ow'; G.sx = sx; G.sy = sy; G.enterRoom(G.makeRoom(sx, sy)); G.player.x = 24; G.player.y = 140;
    const flags0 = JSON.stringify(G.s.flags);
    G.onWardenDown({ warden: 'reedmaw', type: QS.WARDENS.reedmaw.enemy }); H.runFrames(70);
    ok(WD.down('reedmaw'), 'down as before'); ok(JSON.stringify(G.s.flags) !== flags0);
    let pk = G.ents.find(e => e.kind === 'card' && e.warden === 'reedmaw' && !e.dead); ok(pk, 'the card lies there');
    // walk off without it: it is there again next time
    pk.dead = true; G.enterRoom(G.makeRoom(sx, sy)); pk = G.ents.find(e => e.kind === 'card' && e.warden === 'reedmaw' && !e.dead); ok(pk, 'still there');
    G.collect(pk); ok(k.c.includes('reedmaw') && k.m['w:reedmaw'], 'collected');
    G.enterRoom(G.makeRoom(sx, sy)); ok(!G.ents.some(e => e.kind === 'card' && !e.dead), 'once only');
    const H2 = q2(), [x2, y2] = H2.wardens.sites().galebeak; H2.game.area = 'ow'; H2.game.enterRoom(H2.game.makeRoom(x2, y2));
    H2.game.onWardenDown({ warden: 'galebeak', type: QS.WARDENS.galebeak.enemy }); H2.runFrames(70);
    ok(H2.game.ents.some(e => e.kind === 'card' && e.card === 'galebeak'), 'Quest 2 too');
    const src = ['87_wardens.js', '76_reedmaw.js', '76_galebeak.js', '76_brinehorn.js', '76_cinderback.js'].map(f => fs.readFileSync(path.join(srcDir, f), 'utf8')).join('\n');
    ok(!/cards/.test(src), 'no warden fight looks at cards');
  });
  test('cards C3: the Quest 1 cards come along to Quest 2, the ones opponents hold handed back', () => {
    const H = town(), G = H.game, k = G.s.cards;
    k.c.push('m_saltmere'); k.o.s_fisher = { t: ['tusk'], b: 0, p: 2 }; k.d = ['m_saltmere', 'crab', 'blob', 'cinder', 'peek'];
    const n = k.c.length;
    H.setState('ending'); const q = H.state.saved;
    eq(q.quest, 2); eq(q.cards.c.length, n + 1, 'collection plus the held card'); ok(q.cards.c.includes('m_saltmere'));
    eq(JSON.stringify(q.cards.o), '{}', 'new opponents'); eq(q.cards.d.join(), k.d.join(), 'the chosen 5');
  });
  test('cards C3: shops put the pack on the ware row unless the row is full; reveal names fit their cards', () => {
    const H = town(), G = H.game, CC = H.cardcollect, s = G.s;
    const shop = (ref) => { H.setState('play'); G.cave = null; G.openCave(G.caveDef(ref), { sx: 0, sy: 0, x: 120, y: 80 }); H.runFrames(2); return G.ents.filter(e => e.shop && !e.dead).sort((a, b) => a.x - b.x); };
    s.flags['bt:shop'] = 1; // Saltmere's bottle, sold once: statuses.mjs
    let w = shop('town:saltmere:19,12:0'); eq(w.map(e => e.item + '@' + (e.x + 8)).join(), 'cardpack@120', 'alone: in the middle of the row'); eq(w[0].y, 88);
    H.items.give('bombs4'); s.bombs = 0;
    w = shop('town:saltmere:19,12:0'); eq(w.map(e => e.item + '@' + (e.x + 8)).join(), 'bombs4@72,frost_pods@120,cardpack@168', 'beside the pods (and Saltmere\'s frost pods, E3a)');
    s.items.bow = 1; s.items.arrows = 1; s.items.letter = 1; s.items.bombs = 1;
    w = shop(H.quests.townBuildings().find(b => b.kind === 'shop' && b.town === 'cragwell').id);
    const pk = w.find(e => e.item === 'cardpack');
    ok(w.length === 8 && pk.offRow && pk.x + 8 === CC.PACK_AT[0], 'a full row: the pack sits apart ' + w.map(e => e.item));
    for (const c of H.cards.LIST) for (const l of H.gfx.wrap(c.name, 9)) ok(H.gfx.textW(l) <= 56 || H.gfx.tinyW(l) <= 56, c.id + ' name fits: ' + l);
  });
  test('cards: balance: even at equal levels, a modest first-move edge, level and strength tell', () => {
    const b = balance(HH, 400);
    if (!quiet) for (const [k, w] of Object.entries(b)) console.log(`  balance ${k.padEnd(28)} ${pct(w)}`);
    for (const k of Object.keys(b).filter(k => k.startsWith('first:'))) { const s = share(b[k]); ok(s > 0.25 && s < 0.75, k + ' first-move share ' + s.toFixed(2)); } // the stronger hand moves first to even it out
    ok(Math.abs(share(b.lv1v1) - 0.5) < 0.12, 'equal levels near even ' + share(b.lv1v1).toFixed(2));
    for (const k of ['lv2v1', 'lv3v2', 'lv4v3', 'lv5v4']) ok(share(b[k]) > 0.6, k + ' higher level wins more ' + share(b[k]).toFixed(2));
    for (const k of ['lv3v1', 'lv5v3']) ok(share(b[k]) > 0.8, k + ' two levels up wins most ' + share(b[k]).toFixed(2));
    ok(share(b.str2v2) > 0.35 && share(b.str2v2) < 0.65, 'same strength near even');
    ok(share(b.str0v2) < 0.4, 'strength 0 loses to 2 ' + share(b.str0v2).toFixed(2));
    ok(share(b.str3v0) > 0.65, 'strength 3 beats 0 ' + share(b.str3v0).toFixed(2));
  });
}

if (process.argv[1] && process.argv[1].endsWith('cards.mjs')) {
  const t0 = Date.now();
  run(process.argv.slice(2));
  process.exit(report(`cards tests (${((Date.now() - t0) / 1000).toFixed(1)}s)`) ? 1 : 0);
}

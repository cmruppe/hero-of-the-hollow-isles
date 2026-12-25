// The card game (C1), part 1: the cards and the rules. Pure logic, no drawing.
// A duel: two players bring 5 cards each and take turns placing one on a 3x3 board. A card placed
// next to an opponent's card compares the touching sides; the higher number takes the neighbour.
// When the board is full, the card left in hand counts for its owner; more cards wins.
// Rule names, cards and text are the game's own (see PLAN_CARDS.md). Randomness takes a seeded rng.
(function (HH) {
'use strict';
const C = HH.cards = HH.cards || {};

// ---------- the cards ----------
// Sides are [top, right, bottom, left]; 10 is the top value, shown as a star.
// Level budgets (sum of the four sides): see C.BUDGET. Every card has one weak side (a lowest side
// no other side shares, at most level + 1, and at least 3 under its best side).
// art: f = a foe sprite (HH.ENEMY_SPR) in a palette, p = a person sprite, w = a warden sigil,
// c = a champion's sigil (won in the boss rush, B1: 97_rush.js; never in a deck, a pack or a drop).
const E = { F: 'fire', I: 'frost', S: 'shock', P: 'poison', N: null };
// id            name                   lv  top rgt bot lft el   art
const TABLE = `
crab            Spitcrab                1   5   3   2   4   N    f:crab:red
bat             Flitter                 1   2   5   4   1   N    f:bat:blue
spid            Skitterjack             1   4   2   5   3   P    f:spid:red
blob            Mireblob                1   3   5   2   4   P    f:blob:slime
blobs           Mireling                1   2   3   5   3   P    f:blobs:slime
slider          Slider_Trap             1   1   6   2   6   N    f:slider:silver
snake           Coilsnake               1   4   1   5   3   P    f:snake:orange
boing           Boing                   1   5   4   1   4   F    f:boing:fire
rockfall        Rockfall                1   6   3   4   2   N    f:rockfall:brown
gazer           Gazer                   1   3   5   2   5   S    f:gazer:gray
tusk            Tusker                  2   6   4   2   4   N    f:tusk:orange
lurk            Sandlurker              2   3   6   5   2   N    f:lurk:red
seed            Whirlseed               2   4   2   6   4   S    f:seed:green
sleep           Stonesleeper            2   7   3   4   2   N    f:sleep:red
peek            Tidepeeker              2   2   6   4   4   I    f:peek:teal
bone            Bonewalker              2   6   4   2   4   N    f:bone:bone
kobold          Kobold_Ranger           2   6   2   4   4   F    f:kobold:orange
wailer          Wailer                  2   4   6   2   4   I    f:wailer:ghost
grasp           Graspwall               2   3   6   4   4   N    f:grasp:blue
bulwark         Bulwark                 2   7   4   2   4   N    f:bulwark:blue
gulper          Gulper                  2   4   4   7   2   P    f:gulper:slime
wrap            Wrapling                2   4   2   4   6   N    f:wrap:bone
wraith          Batwraith               2   6   4   1   5   I    f:wraith:purple
hexmage         Hexmage                 2   7   3   5   2   S    f:hexmage:purple
cinder          Cinderling              2   4   6   2   4   F    f:cinder:fire
archer          Thornbow                2   6   4   5   1   N    f:archer:green
crab_b          Blue_Spitcrab           3   6   4   3   4   N    f:crab:blue
tusk_b          Blue_Tusker             3   7   4   3   4   N    f:tusk:blue
lurk_b          Blue_Sandlurker         3   4   7   4   3   N    f:lurk:blue
spid_b          Blue_Skitterjack        3   4   3   7   4   P    f:spid:blue
sleep_b         Blue_Stonesleeper       3   8   4   4   2   N    f:sleep:blue
kobold_r        Red_Kobold_Ranger       3   7   3   4   5   F    f:kobold:red
bone_g          Gray_Bonewalker         3   7   4   3   4   N    f:bone:gray
archer_r        Red_Thornbow            3   7   4   5   2   N    f:archer:red
snake_b         Blue_Coilsnake          3   4   2   7   4   P    f:snake:blue
blob_p          Purple_Mireblob         3   4   6   3   4   P    f:blob:purple
gorgle          Gorgle                  4   8   4   3   5   N    f:gorgle:green
coilhead        Coilmaw                 4   5   8   2   5   F    f:coilhead:orange
twin            Twinheads               4   4   7   5   3   I    f:twin:teal
tyrant          Crabtyrant              4   9   4   4   3   N    f:tyrant:red
devil           Dustdevil               4   4   7   5   5   N    f:devil:orange
eyestalk        Eyestalk                4   4   3   8   5   P    f:eyestalk:purple
storm           Stormwing               4   8   5   2   5   S    f:storm:blue
warden          Ashen_Warden            4   7   5   4   5   F    f:warden:gray
gast            Morrowgast              4   10  4   3   4   P    f:gast:purple
reedmaw         Reedmaw                 5   5   8   4   5   P    w:reedmaw
galebeak        Galebeak                5   10  4   3   5   S    w:galebeak
brinehorn       Brinehorn               5   6   7   3   6   I    w:brinehorn
cinderback      Cinderback              5   8   5   5   4   F    w:cinderback
dunecoil        Dunecoil                5   10  5   2   6   N    w:dunecoil
child           Child                   3   6   3   4   4   N    p:child
fisher          Fisher                  3   5   7   2   4   I    p:fisher
innkeeper       Innkeeper               3   6   5   2   5   F    p:innkeeper
merchant        Merchant                3   6   4   3   5   N    p:merchant
elder           Elder                   4   7   4   5   5   N    p:elder
smith           Smith                   4   5   7   4   5   F    p:smith
sage            Sage                    4   7   5   3   5   S    p:sage
gambler         Gambler                 4   5   7   4   5   N    p:gambler
m_saltmere      Tessaly_the_Dealer      4   7   5   4   5   I    p:m_saltmere
m_cragwell      Old_Brannock            5   9   5   4   5   S    p:m_cragwell
m_palmrest      Sefa_Sandhand           5   4   10  3   5   F    p:m_palmrest
champ_vault     Vaultbreaker            5   8   6   2   5   N    c:vault
champ_isle      Isle_Champion           5   10  5   3   4   S    c:isle
champ_vault2    Tidebreaker             5   9   6   2   6   N    c:vault
champ_isle2     Sea_Champion            5   10  6   3   4   F    c:isle
`;
// a gentle curve (2026-12-19): one level up wins most duels, not nearly all, so play still counts
C.BUDGET = { 1: [12, 15], 2: [15, 17], 3: [17, 19], 4: [19, 21], 5: [21, 23] };
C.ELEMENTS = ['fire', 'frost', 'shock', 'poison'];
C.CARDS = {};
C.LIST = [];
for (const ln of TABLE.trim().split('\n')) {
  const [id, name, lv, t, r, b, l, el, art] = ln.trim().split(/\s+/);
  const a = art.split(':');
  const kind = a[0] === 'c' ? 'champion' : a[0] === 'w' ? 'warden' : a[0] === 'p' ? (id.startsWith('m_') ? 'master' : 'person') : +lv === 3 ? 'variant' : +lv === 4 ? 'guardian' : 'foe';
  const c = { id, name: name.replace(/_/g, ' ').toUpperCase(), lv: +lv, s: [+t, +r, +b, +l], el: E[el], kind,
    art: a[0] === 'f' ? { k: 'foe', t: a[1], pal: a[2] } : a[0] === 'c' ? { k: 'champion', t: a[1] } : a[0] === 'w' ? { k: 'warden', t: a[1] } : { k: 'person', t: a[1] } };
  C.CARDS[id] = c; C.LIST.push(c);
}
C.card = (id) => C.CARDS[id];
C.sum = (id) => { const s = C.CARDS[id].s; return s[0] + s[1] + s[2] + s[3]; };
C.byLevel = (lv) => C.LIST.filter(c => c.lv === lv).map(c => c.id);

// ---------- rules ----------
// open: Open Tide (both hands face up). stonecount, landslide, sands (Shifting Sands), mirage, tally.
C.RULES = {
  open: { name: 'OPEN TIDE', text: 'BOTH HANDS FACE UP' },
  stonecount: { name: 'STONECOUNT', text: 'MATCH TWO SIDES TO TAKE BOTH' },
  landslide: { name: 'LANDSLIDE', text: 'TAKEN CARDS TAKE IN TURN' },
  sands: { name: 'SHIFTING SANDS', text: 'ELEMENT SQUARES +1 OR -1' },
  mirage: { name: 'MIRAGE', text: 'HANDS DEALT AT RANDOM' },
  tally: { name: 'TALLY', text: 'EQUAL SUMS TAKE TOGETHER' },
};
C.TOWN_RULES = {
  saltmere: { 1: ['open'], 2: ['open', 'tally'] },
  cragwell: { 1: ['stonecount', 'landslide'], 2: ['stonecount', 'landslide', 'tally'] },
  palmrest: { 1: ['sands', 'mirage'], 2: ['sands', 'mirage', 'tally'] },
};
C.rulesFor = function (town, quest) {
  const list = (C.TOWN_RULES[town] || {})[quest >= 2 ? 2 : 1] || [];
  const r = {}; for (const k of list) r[k] = true; return r;
};

// ---------- the board ----------
// Cells 0..8, row by row. A cell holds null or { id, owner } (owner 0 = player, 1 = opponent).
// Neighbours: [cell, my side, their side] for each direction.
const NB = [];
for (let i = 0; i < 9; i++) {
  const r = (i / 3) | 0, c = i % 3, n = [];
  if (r > 0) n.push([i - 3, 0, 2]);
  if (c < 2) n.push([i + 1, 1, 3]);
  if (r < 2) n.push([i + 3, 2, 0]);
  if (c > 0) n.push([i - 1, 3, 1]);
  NB.push(n);
}
C.NB = NB;

// A new duel. o: { hands: [[ids], [ids]], rules, first (0|1), squares (9 elements or null) }
C.newDuel = function (o) {
  return {
    board: new Array(9).fill(null),
    squares: o.squares || new Array(9).fill(null),
    hands: [o.hands[0].slice(), o.hands[1].slice()],
    // the cards each side brought to the duel (sudden death keeps the first round's, so stakes come from them)
    brought: o.brought ? [o.brought[0].slice(), o.brought[1].slice()] : [o.hands[0].slice(), o.hands[1].slice()],
    round: o.round || 0,
    rules: o.rules || {},
    turn: o.first || 0, first: o.first || 0, moves: 0,
  };
};
C.clone = function (d) {
  return { board: d.board.map(c => c && { id: c.id, owner: c.owner }), squares: d.squares, hands: [d.hands[0].slice(), d.hands[1].slice()],
    brought: d.brought, round: d.round, rules: d.rules, turn: d.turn, first: d.first, moves: d.moves };
};
// Shifting Sands squares: n squares (2 to 4 by default) carry a random element.
C.dealSquares = function (rng, n) {
  const sq = new Array(9).fill(null);
  n = n == null ? 2 + rng.int(3) : n;
  const cells = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n);
  for (const i of cells) sq[i] = C.ELEMENTS[rng.int(4)];
  return sq;
};
// the bonus a card gets on a square: +1 on its own element, -1 on another, 0 on a plain square
C.bonus = function (d, i, id) {
  const e = d.rules.sands ? d.squares[i] : null;
  if (!e) return 0;
  return C.CARDS[id].el === e ? 1 : -1;
};
// a card's side as it plays on square i (1..10)
C.side = function (d, i, id, s) { const v = C.CARDS[id].s[s] + C.bonus(d, i, id); return v < 1 ? 1 : v > 10 ? 10 : v; };
C.empty = (d) => { const out = []; for (let i = 0; i < 9; i++) if (!d.board[i]) out.push(i); return out; };
C.over = (d) => d.moves >= 9;

// Place hand card k of the player to move on cell i. Mutates d; returns the captures in order:
// [{ cell, by: 'side' | 'stonecount' | 'tally' | 'landslide' }].
C.place = function (d, k, i) {
  const me = d.turn, id = d.hands[me][k];
  if (id === undefined || d.board[i]) throw new Error('bad move ' + k + ' ' + i);
  d.hands[me].splice(k, 1);
  d.board[i] = { id, owner: me };
  const flips = [], chain = [];
  const take = (j, by) => { d.board[j].owner = me; flips.push({ cell: j, by }); };
  // Stonecount and Tally look at every neighbour (either owner) and take the opponent's among them
  if (d.rules.stonecount || d.rules.tally) {
    const same = [], sums = {};
    for (const [j, ms, ts] of NB[i]) {
      const n = d.board[j]; if (!n) continue;
      const a = C.side(d, i, id, ms), b = C.side(d, j, n.id, ts);
      if (a === b) same.push(j);
      (sums[a + b] = sums[a + b] || []).push(j);
    }
    if (d.rules.stonecount && same.length >= 2) for (const j of same) if (d.board[j].owner !== me) { take(j, 'stonecount'); chain.push(j); }
    if (d.rules.tally) for (const s in sums) if (sums[s].length >= 2) for (const j of sums[s]) if (d.board[j].owner !== me) { take(j, 'tally'); chain.push(j); }
  }
  // the plain rule: a higher touching side takes the neighbour
  for (const [j, ms, ts] of NB[i]) {
    const n = d.board[j];
    if (n && n.owner !== me && C.side(d, i, id, ms) > C.side(d, j, n.id, ts)) take(j, 'side');
  }
  // Landslide: cards taken by Stonecount or Tally take their own neighbours by the plain rule, in turn
  if (d.rules.landslide) {
    while (chain.length) {
      const c = chain.shift(), cid = d.board[c].id;
      for (const [j, ms, ts] of NB[c]) {
        const n = d.board[j];
        if (n && n.owner !== me && C.side(d, c, cid, ms) > C.side(d, j, n.id, ts)) { take(j, 'landslide'); chain.push(j); }
      }
    }
  }
  d.moves++;
  d.turn = 1 - me;
  return flips;
};
// cards owned: on the board, plus the cards still in hand
C.score = function (d) {
  const s = [d.hands[0].length, d.hands[1].length];
  for (const c of d.board) if (c) s[c.owner]++;
  return s;
};
// 0 or 1 for a winner, -1 for a draw (only meaningful once the board is full)
C.winner = function (d) { const s = C.score(d); return s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1; };

// ---------- hands ----------
// Mirage: a hand of n different cards dealt at random from a collection (a list of ids).
C.mirage = function (collection, rng, n) {
  n = n || 5;
  const pool = rng.shuffle(collection.slice());
  return pool.slice(0, Math.min(n, pool.length));
};

// ---------- the opponent ----------
// Evaluation from player p's view: cards owned, less the open sides the other hand could beat, plus the
// other side's open sides p's own hand could beat. Without Open Tide the AI never looks at the other
// hand: it judges its open sides against a typical card of the opponent's level (which is public).
function exposure(d, p, threat) {
  // threat(j, v, ts): how likely (0..1) a card placed on j beats value v with its side ts
  let risk = 0;
  for (let i = 0; i < 9; i++) {
    const c = d.board[i]; if (!c || c.owner !== p) continue;
    for (const [j, ms, ts] of NB[i]) if (!d.board[j]) risk += threat(j, C.side(d, i, c.id, ms), ts);
  }
  return risk;
}
// a known hand: does any card in it beat v from square j?
const knownThreat = (d, hand) => (j, v, ts) => { for (const id of hand) if (C.side(d, j, id, ts) > v) return 1; return 0; };
// a hidden hand of level lv: a typical side is about 3 + lv, so a low side is likely beaten
const guessThreat = (lv) => (j, v) => HH.clamp((lv + 5.5 - v) / 6, 0, 1);
C.evaluate = function (d, p, o) {
  const s = C.score(d), q = 1 - p;
  let v = (s[p] - s[q]) * 10;
  if (o.wRisk) v -= o.wRisk * exposure(d, p, o.sees ? knownThreat(d, d.hands[q]) : guessThreat(o.guessLv || 2));
  if (o.wGain) v += o.wGain * exposure(d, q, knownThreat(d, d.hands[p]));
  return v;
};
// All legal moves [k, i]; duplicate cards in hand are only tried once.
C.moves = function (d) {
  const out = [], seen = new Set(), cells = C.empty(d), h = d.hands[d.turn];
  for (let k = 0; k < h.length; k++) { if (seen.has(h[k])) continue; seen.add(h[k]); for (const i of cells) out.push([k, i]); }
  return out;
};
// Pick a move [hand index, cell] for the player to move. o: { strength 0..3, rng, oppLv }
//  0: plays at random half the time, otherwise takes the most cards
//  1: takes the most cards
//  2: also keeps its open sides safe and leaves the other side's weak sides open for later
//  3: with Open Tide, also looks at every reply and plays the move whose worst reply is best
C.choose = function (d, o) {
  const rng = o.rng, p = d.turn, str = o.strength | 0, sees = !!d.rules.open;
  const ms = C.moves(d);
  if (str === 0 && rng() < 0.5) return ms[rng.int(ms.length)];
  const ev = str >= 2 ? { sees, guessLv: o.oppLv || 2, wRisk: 3, wGain: 2 } : {};
  let best = null, bestV = -Infinity;
  for (const m of ms) {
    const e = C.clone(d); C.place(e, m[0], m[1]);
    let v;
    if (str >= 3 && sees && !C.over(e)) {
      v = Infinity;
      for (const r of C.moves(e)) { const f = C.clone(e); C.place(f, r[0], r[1]); const w = C.evaluate(f, p, ev); if (w < v) v = w; }
    } else v = C.evaluate(e, p, ev);
    v += rng() * 0.01; // a seeded tie-break
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
};

// ---------- opponents, stakes ----------
// Each opponent: a person card for their portrait, an AI strength, a fixed deck, the town whose rules
// they play (cave players pick one; place names where they sit) and gift, the cards they give the first
// time they are beaten (townsfolk their own person card, card masters theirs and a level 4 person card,
// cave players a level 3 card). Decks grow stronger away from Saltmere: Saltmere plays level 1-2,
// Cragwell 2 with some 3, Palmrest and the caves 2-3, the card masters 3-5.
C.OPPONENTS = {
  s_child: { name: 'CHILD', card: 'child', town: 'saltmere', strength: 0, deck: ['blobs', 'bat', 'crab', 'snake', 'spid'], gift: ['child'] },
  s_fisher: { name: 'FISHER', card: 'fisher', town: 'saltmere', strength: 1, deck: ['crab', 'peek', 'blob', 'bat', 'boing', 'wailer'], gift: ['fisher'] },
  s_elder: { name: 'ELDER', card: 'elder', town: 'saltmere', strength: 1, deck: ['snake', 'bone', 'gazer', 'seed', 'rockfall'], gift: ['elder'] },
  s_merchant: { name: 'MERCHANT', card: 'merchant', town: 'saltmere', strength: 2, deck: ['tusk', 'kobold', 'slider', 'crab', 'peek', 'gulper'], gift: ['merchant'] },
  s_master: { name: 'TESSALY THE DEALER', card: 'm_saltmere', town: 'saltmere', strength: 3, master: true, deck: ['m_saltmere', 'crab_b', 'wailer', 'hexmage', 'gulper', 'blob_p'], gift: ['m_saltmere', 'gambler'] },
  c_child: { name: 'CHILD', card: 'child', town: 'cragwell', strength: 1, deck: ['bat', 'seed', 'tusk', 'rockfall', 'sleep', 'snake'], gift: ['child'] },
  c_sage: { name: 'SAGE', card: 'sage', town: 'cragwell', strength: 2, deck: ['hexmage', 'wailer', 'bone', 'sleep', 'seed', 'bone_g'], gift: ['sage'] },
  c_merchant: { name: 'MERCHANT', card: 'merchant', town: 'cragwell', strength: 2, deck: ['kobold', 'bulwark', 'grasp', 'tusk', 'gulper', 'sleep_b'], gift: ['merchant'] },
  c_master: { name: 'OLD BRANNOCK', short: 'BRANNOCK', card: 'm_cragwell', town: 'cragwell', strength: 3, master: true, deck: ['m_cragwell', 'tusk_b', 'sleep_b', 'bone_g', 'kobold_r', 'bulwark'], gift: ['m_cragwell', 'smith'] },
  p_gambler: { name: 'GAMBLER', card: 'gambler', town: 'palmrest', strength: 2, deck: ['lurk', 'cinder', 'kobold', 'archer', 'lurk_b', 'boing'], gift: ['gambler'] },
  p_elder: { name: 'ELDER', card: 'elder', town: 'palmrest', strength: 2, deck: ['seed', 'wrap', 'lurk', 'gazer', 'snake_b', 'spid_b'], gift: ['elder'] },
  p_master: { name: 'SEFA SANDHAND', card: 'm_palmrest', town: 'palmrest', strength: 3, master: true, deck: ['m_palmrest', 'lurk_b', 'archer_r', 'spid_b', 'blob_p', 'cinder'], gift: ['m_palmrest', 'sage'] },
  k_moor: { name: 'HERMIT', card: 'sage', town: 'cragwell', place: 'CAVE', strength: 2, deck: ['wraith', 'hexmage', 'grasp', 'peek', 'bone_g', 'archer_r'], gift: ['kobold_r'] },
  k_lake: { name: 'HERMIT', card: 'sage', town: 'saltmere', place: 'CAVE', strength: 2, deck: ['crab_b', 'peek', 'gulper', 'wailer', 'snake_b', 'blob_p'], gift: ['tusk_b'] },
  k_dune: { name: 'HERMIT', card: 'sage', town: 'palmrest', place: 'CAVE', strength: 3, deck: ['lurk_b', 'cinder', 'seed', 'spid_b', 'kobold_r', 'boing'], gift: ['archer_r'] },
};
// Quest 2 (C3): the same people, with Tally added to every town's rules and stronger decks (level 2-3
// for the townsfolk, level 3-4 with the vault guardians for the card masters and hermits). Their ids
// end in 2. The guardian cards are won from these decks; Sefa gives the Dunecoil warden card.
Object.assign(C.OPPONENTS, {
  s_child2: { deck: ['crab_b', 'bat', 'snake_b', 'spid', 'blob_p', 'peek'], strength: 1, gift: ['blob_p'] },
  s_fisher2: { deck: ['crab_b', 'gulper', 'peek', 'wailer', 'snake_b', 'lurk'], strength: 2, gift: ['snake_b'] },
  s_elder2: { deck: ['bone_g', 'seed', 'gazer', 'rockfall', 'wraith', 'sleep_b'], strength: 2, gift: ['bone_g'] },
  s_merchant2: { deck: ['tusk_b', 'kobold_r', 'slider', 'crab_b', 'bulwark', 'gulper'], strength: 2, gift: ['kobold_r'] },
  s_master2: { deck: ['m_saltmere', 'tyrant', 'gorgle', 'crab_b', 'hexmage', 'blob_p'], strength: 3, gift: ['m_saltmere', 'innkeeper'] },
  c_child2: { deck: ['tusk_b', 'sleep', 'rockfall', 'seed', 'bone_g', 'kobold'], strength: 2, gift: ['sleep_b'] },
  c_sage2: { deck: ['hexmage', 'wraith', 'bone_g', 'sleep_b', 'wailer', 'grasp'], strength: 2, gift: ['lurk_b'] },
  c_merchant2: { deck: ['kobold_r', 'bulwark', 'grasp', 'tusk_b', 'sleep_b', 'gulper'], strength: 3, gift: ['tusk_b'] },
  c_master2: { deck: ['m_cragwell', 'storm', 'warden', 'sleep_b', 'tusk_b', 'kobold_r'], strength: 3, gift: ['m_cragwell', 'elder'] },
  p_gambler2: { deck: ['lurk_b', 'cinder', 'archer_r', 'kobold_r', 'spid_b', 'boing'], strength: 3, gift: ['spid_b'] },
  p_elder2: { deck: ['snake_b', 'spid_b', 'wrap', 'seed', 'lurk_b', 'gazer'], strength: 3, gift: ['snake_b'] },
  p_master2: { deck: ['m_palmrest', 'devil', 'eyestalk', 'lurk_b', 'archer_r', 'spid_b'], strength: 3, gift: ['m_palmrest', 'dunecoil'] },
  k_moor2: { deck: ['wraith', 'gast', 'hexmage', 'bone_g', 'archer_r', 'grasp'], strength: 3, gift: ['bone_g'] },
  k_lake2: { deck: ['crab_b', 'twin', 'gulper', 'wailer', 'snake_b', 'blob_p'], strength: 3, gift: ['crab_b'] },
  k_dune2: { deck: ['lurk_b', 'coilhead', 'seed', 'spid_b', 'kobold_r', 'cinder'], strength: 3, gift: ['lurk_b'] },
});
// a Quest 2 opponent takes the rest (name, portrait, town, master, place) from their Quest 1 self
for (const id in C.OPPONENTS) if (/2$/.test(id)) { const O = C.OPPONENTS[id]; C.OPPONENTS[id] = Object.assign({}, C.OPPONENTS[id.slice(0, -1)], O, { quest: 2 }); }
// the rules an opponent plays: their own list (Custom Quest deals them), else their town's for the quest
C.rulesOf = function (O, quest) {
  if (O.rules) { const r = {}; for (const k of O.rules) r[k] = true; return r; }
  return C.rulesFor(O.town, O.quest || quest);
};
C.STARTER = ['crab', 'blob', 'tusk', 'cinder', 'peek'];

// the strongest first: level, then the sum of its sides, then its name (so the order never ties)
C.strongest = (ids) => ids.slice().sort((a, b) => (C.CARDS[b].lv - C.CARDS[a].lv) || (C.sum(b) - C.sum(a)) || (a < b ? -1 : 1));
// The winner takes one card from the loser's 5. Opponents take the strongest.
C.oppTake = (loserCards) => C.strongest(loserCards)[0];

// The record of one opponent between duels: the cards they took from the player.
// No card is lost forever: a card they take goes into their hand for every later duel (up to 5), so
// beating them again wins it back. A card master always plays a level 4-5 card they took.
C.newRecord = (oppId) => ({ opp: oppId, taken: [], beaten: 0 });
C.handFor = function (rec, rng, rules) {
  const O = C.OPPONENTS[rec.opp];
  let taken = rec.taken.slice();
  // a master's level 4-5 prizes come first; otherwise the oldest first, so each takes its turn
  if (O.master) taken = taken.filter(id => C.CARDS[id].lv >= 4).concat(taken.filter(id => C.CARDS[id].lv < 4));
  const hand = taken.slice(0, 5);
  const rest = O.deck.slice();
  const fill = rules && rules.mirage ? rng.shuffle(rest) : rest;
  for (const id of fill) { if (hand.length >= 5) break; hand.push(id); }
  return hand;
};
// Settle a finished duel. res: 0 player won, 1 opponent won, -1 draw. pick: the player's chosen card
// (when they win). collection: the player's cards (a list of ids; changed in place). Returns the card
// that changed hands, or null.
C.settle = function (rec, d, res, collection, pick) {
  if (res === -1) return null;
  if (res === 0) {
    const from = d.brought[1];
    const id = pick && from.includes(pick) ? pick : C.strongest(from)[0];
    // a card of the player's they had taken comes back; otherwise it is one of their own deck's
    const t = rec.taken.indexOf(id);
    if (t >= 0) rec.taken.splice(t, 1);
    collection.push(id);
    rec.beaten++;
    return id;
  }
  const id = C.oppTake(d.brought[0]);
  const k = collection.indexOf(id);
  if (k >= 0) collection.splice(k, 1);
  rec.taken.push(id);
  return id;
};

// Who moves first. Moving second is the stronger seat (the last card down cannot be answered), so the
// side with the stronger hand (by levels, then sides) moves first; even hands take turns by duel count n.
C.handPower = (h) => h.reduce((a, id) => a + C.CARDS[id].lv * 100 + C.sum(id), 0);
C.firstFor = function (hands, n) {
  const a = C.handPower(hands[0]), b = C.handPower(hands[1]);
  return a > b ? 0 : b > a ? 1 : (n | 0) & 1;
};
// Sudden death: a drawn duel is played again at once, each side holding the cards it owned at the end,
// up to C.SUDDEN times; the other side moves first. After that the draw stands and no card changes hands.
C.SUDDEN = 3;
C.suddenDeath = function (d) {
  if (C.winner(d) !== -1 || d.round >= C.SUDDEN) return null;
  const hands = [d.hands[0].slice(), d.hands[1].slice()];
  for (const c of d.board) if (c) hands[c.owner].push(c.id);
  return C.newDuel({ hands, brought: d.brought, round: d.round + 1, rules: d.rules, first: 1 - d.first, squares: d.squares });
};

// Play a whole duel between two AIs (tests and the balance check).
C.autoplay = function (o) {
  const rng = o.rng;
  const d = C.newDuel({ hands: o.hands, rules: o.rules || {}, first: o.first || 0, squares: o.squares });
  const lv = (h) => Math.round(h.reduce((a, id) => a + C.CARDS[id].lv, 0) / h.length);
  const oppLv = [lv(o.hands[1]), lv(o.hands[0])];
  let g = d;
  for (;;) {
    while (!C.over(g)) {
      const p = g.turn, m = C.choose(g, { strength: o.strength[p], rng, oppLv: oppLv[p] });
      C.place(g, m[0], m[1]);
    }
    const nx = o.sudden ? C.suddenDeath(g) : null;
    if (!nx) return g;
    g = nx;
  }
};
})(globalThis.HH = globalThis.HH || {});

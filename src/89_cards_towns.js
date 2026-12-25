// The card game in the real game (C1b, C2): townsfolk with a rumour duel in Saltmere, Cragwell and
// Palmrest; a card master sits in each town's inn beside a rule board; three cave hermits duel by one
// town's rules. The cards live in the save. Talking to someone who duels shows their rumour, then a
// box: DUEL, CARDS (the deck builder, 89_cards_deck.js) or NO; reading a rule board offers CARDS.
// The first win over anyone pays their gift (O.gift in 58_cards.js), once. Duels are side play:
// nothing on the way to the ending needs a card, and a duel never blocks anything. Quest 1 only for
// now (Quest 2 and Custom Quest come in C3). Drops, packs and the Field Notes: 89_cards_collect.js.
//
// The save keeps it small, in s.cards:
//   c: the collection (card ids, repeats allowed)   d: the 5 the player brings (ids, a sub-list of c)
//   o: { opponent: { t: cards they took, b: times beaten, p: duels played } }
//   m: { opponent: 1 } once their gift is paid   n: duels finished (seeds the next one)
//   p: packs opened   r: card drop rolls (each seeds the next; see 89_cards_collect.js)
(function (HH) {
'use strict';
const Gm = HH.game, C = HH.cards, TW = HH.towns;
if (!C || !Gm || !TW) return;
const CT = HH.cardtowns = {};
const hud = () => (HH.hudH != null ? HH.hudH : HH.layout ? HH.layout.hudH : 64);

// ---------- the save ----------
CT.STARTER = C.STARTER.concat(['bat', 'snake']); // a new save's cards: 5 to bring and 2 to swap in
CT.SPARE = ['crab', 'bat', 'blobs', 'snake', 'spid', 'gazer']; // level 1 spares, handed over when short of 5
CT.on = () => !!(Gm.s && Gm.Q); // every quest (C3: Quest 2 and Custom Quest too)
// The cards in a save, made (or mended) on first use. Old saves get the starter set.
CT.state = function (s) {
  s = s || Gm.s;
  if (!s) return null;
  let k = s.cards;
  if (!k || typeof k !== 'object' || !Array.isArray(k.c)) k = s.cards = { c: CT.STARTER.slice(), d: C.STARTER.slice(), o: {}, m: {}, n: 0 };
  k.c = k.c.filter(id => C.CARDS[id]);
  if (!Array.isArray(k.d)) k.d = [];
  if (!k.o || typeof k.o !== 'object') k.o = {};
  if (!k.m || typeof k.m !== 'object') k.m = {};
  if (k.m.saltmere) { k.m.s_master = 1; delete k.m.saltmere; } // C1b kept Tessaly's gift by town
  k.n = k.n | 0; k.p = k.p | 0; k.r = k.r | 0;
  return k;
};
// a new save starts with the starter set; an old one gets it when it starts
const newSave0 = Gm.newSave;
Gm.newSave = function (name, opts) { const s = newSave0.call(this, name, opts); CT.state(s); return s; };
const start0 = Gm.start;
Gm.start = function (Q, save) { CT.state(save); if (Q && Q.custom) CT.dealCustom(Q); return start0.call(this, Q, save); };
// The 5 the player brings: the chosen cards still in the collection, then the strongest others.
CT.deck = function (k) {
  const left = k.c.slice(), out = [];
  for (const id of k.d) { const i = left.indexOf(id); if (i >= 0 && out.length < 5) { out.push(id); left.splice(i, 1); } }
  for (const id of C.strongest(left)) { if (out.length >= 5) break; out.push(id); }
  return out;
};
// Fewer than 5 cards cannot duel: the opponent hands over level 1 spares. Returns how many.
CT.topUp = function (k) {
  let n = 0;
  while (k.c.length < 5) { k.c.push(CT.SPARE[(k.c.length + n) % CT.SPARE.length]); n++; }
  return n;
};
// An opponent's record as the engine wants it, and back.
CT.record = function (k, opp) {
  const r = k.o[opp] || {};
  return { opp, taken: (r.t || []).slice(), beaten: r.b | 0, played: r.p | 0 };
};
CT.sync = function (k, rec) { k.o[rec.opp] = { t: rec.taken.slice(), b: rec.beaten, p: rec.played }; };

// ---------- who duels ----------
// The townsfolk with a rumour (by town and folk kind), the card master in each inn (with the sprite,
// palette and folk rig they wear), and the hermits of three hint caves (by cave id, Quest 1).
CT.FOLK = {
  saltmere: { child: 's_child', fisher: 's_fisher', elder: 's_elder', merchant: 's_merchant' },
  cragwell: { child: 'c_child', sage: 'c_sage', merchant: 'c_merchant' },
  palmrest: { gambler: 'p_gambler', elder: 'p_elder' },
};
CT.MASTERS = {
  saltmere: { opp: 's_master', look: ['trader', 'teal', 'dealer'] },
  cragwell: { opp: 'c_master', look: ['hermit', 'gray', 'brannock'] },
  palmrest: { opp: 'p_master', look: ['trader', 'gold', 'sefa'] },
};
CT.CAVES = { hintB: 'k_moor', hintE: 'k_lake', hintH: 'k_dune' };
// The opponent who plays as a Quest 1 id in this quest: Quest 2 has stronger decks (id + '2', in
// 58_cards.js); Custom Quest deals its own from the quest seed (id 'x_' + id, CT.dealCustom).
CT.mode = () => (Gm.Q && Gm.Q.custom ? 'x' : Gm.Q && Gm.Q.quest === 2 ? 'q2' : 'q1');
CT.id = function (base) {
  const m = CT.mode();
  if (m === 'q2') return C.OPPONENTS[base + '2'] ? base + '2' : base;
  if (m === 'x') { if (!CT.cx || CT.cx.seed !== Gm.Q.seed) CT.dealCustom(Gm.Q); return C.OPPONENTS['x_' + base] ? 'x_' + base : base; }
  return base;
};
CT.base = (id) => id.replace(/^x_/, '').replace(/2$/, '');
// the hint caves whose keeper plays, by cave id: fixed in Quests 1 and 2, dealt in Custom Quest
CT.caves = function () {
  if (CT.mode() !== 'x') return CT.CAVES;
  if (!CT.cx || CT.cx.seed !== Gm.Q.seed) CT.dealCustom(Gm.Q);
  return CT.cx.caves;
};
// Custom Quest: everything dealt from the quest seed with HH.rng, the same on every device. Each
// opponent keeps their Quest 1 deck's levels, but each card is drawn from the cards of that level
// (a card master keeps their own card); each town adds one rule to its Quest 1 rules; three hint
// caves (of those the quest has) get a card-playing keeper, each by one town's rules, whose gift is a
// level 3 card. Opponents are registered in C.OPPONENTS as 'x_' + their Quest 1 id.
CT.EXTRA = { saltmere: ['tally', 'stonecount', 'mirage'], cragwell: ['tally', 'open', 'mirage'], palmrest: ['tally', 'open', 'stonecount'] };
CT.dealCustom = function (Q) {
  const r = HH.rng(HH.hash(Q.seed + ':cards')), byLv = {};
  for (const c of C.LIST) if ((c.kind === 'foe' || c.kind === 'variant') && c.lv <= 3) (byLv[c.lv] = byLv[c.lv] || []).push(c.id);
  const rules = {};
  for (const t of Object.keys(C.TOWN_RULES)) rules[t] = C.TOWN_RULES[t][1].concat([r.pick(CT.EXTRA[t])]);
  const hints = Object.keys(Q.caves || {}).filter(k => Q.caves[k].type === 'hint').sort();
  const picked = r.shuffle(hints.slice()).slice(0, 3), caves = {};
  const keepers = ['k_lake', 'k_moor', 'k_dune'];
  picked.forEach((k, i) => { caves[k] = 'x_' + keepers[i]; });
  for (const id of Object.keys(C.OPPONENTS)) {
    if (/2$/.test(id) || id.startsWith('x_')) continue;
    const O = C.OPPONENTS[id];
    const deck = O.deck.map(c => (c === O.card && O.master) ? c : r.pick(byLv[Math.min(3, C.CARDS[c].lv)]));
    const gift = O.place ? [r.pick(byLv[3])] : O.gift.slice();
    C.OPPONENTS['x_' + id] = Object.assign({}, O, { deck, gift, rules: rules[O.town], custom: 1 });
  }
  CT.cx = { seed: Q.seed, rules, caves };
  return CT.cx;
};
// the rules a town plays in this quest
CT.townRules = function (town) {
  if (CT.mode() === 'x') { if (!CT.cx || CT.cx.seed !== Gm.Q.seed) CT.dealCustom(Gm.Q); const o = {}; for (const k of CT.cx.rules[town]) o[k] = true; return o; }
  return C.rulesFor(town, CT.mode() === 'q2' ? 2 : 1);
};
const nameOf = CT.nameOf = (opp) => { const O = C.OPPONENTS[opp]; return O.master ? O.name : 'THE ' + O.name; };
// what each says after a duel (player won, lost, drew), and with a first-win gift (by kind)
CT.AFTER = {
  win: 'WELL PLAYED. KEEP THE CARD, BUT I WILL WIN IT BACK ONE DAY.',
  lose: 'THANK YOU FOR THE CARD. BEAT ME AND IT IS YOURS AGAIN.',
  draw: 'A DRAW. NO CARD CHANGES HANDS TODAY.',
};
CT.GIFT_LINE = {
  folk: 'YOU BEAT ME FAIR AND SQUARE. HAVE MY OWN CARD TOO, TO REMEMBER ME BY.',
  master: 'NOBODY BEATS A CARD MASTER. YET HERE WE ARE. MY OWN CARD IS YOURS, AND ONE MORE BESIDES.',
  cave: 'NOBODY HAS BEATEN ME IN YEARS. HAVE A CARD FROM MY OLD DECK, AND TELL NO ONE.',
};
// what the card masters and the hermits say when you walk up (before and after their first loss)
CT.HELLO = {
  s_master: ['I AM TESSALY. I DEAL THE CARDS IN SALTMERE. BEAT ME ONCE AND I PAY IN CARDS.', 'BACK FOR MORE? THE TABLE IS ALWAYS OPEN, AND MY DECK IS ALWAYS HUNGRY.'],
  c_master: ['OLD BRANNOCK, AT YOUR SERVICE. HERE WE MATCH SIDES AND THE STONES COME DOWN. CARE TO TRY?', 'THE MOUNTAIN REMEMBERS YOU. SO DO I. ANOTHER HAND?'],
  p_master: ['SEFA SANDHAND. OUT HERE THE SAND PICKS YOUR HAND FOR YOU. SIT, IF YOU DARE.', 'THE DUNES HAVE SHIFTED SINCE LAST TIME. SHALL WE?'],
  k_moor: ['A VISITOR WHO PLAYS CARDS? I KEEP CRAGWELL RULES DOWN HERE. STONES AND ALL.', 'BACK FOR ANOTHER HAND? THE STONES ARE PATIENT.'],
  k_lake: ['THE LAKE IS QUIET AND SO AM I. BUT I PLAY OPEN TIDE, IF YOU ASK NICELY.', 'THE WATER SAYS YOU WANT ANOTHER HAND.'],
  k_dune: ['SAND GETS IN THE CARDS, BUT I PLAY ANYWAY. PALMREST RULES, NO ARGUING.', 'THE SAND LIKES YOU. LET US SEE IF THE CARDS DO.'],
};
// Quest 2 and Custom Quest: the card masters know a new rule is on the table
CT.HELLO2 = {
  s_master: ['THE TIDE CAME BACK AROUND, AND SO DID YOU. MY TABLE KEEPS A NEW RULE NOW. CARE TO LEARN IT?', 'AGAIN? GOOD. THE CARDS GET LONELY.'],
  c_master: ['THE MOUNTAIN SHIFTED IN THE NIGHT, AND MY DECK GREW HEAVIER. SIT DOWN, YOUNG ONE.', 'THE STONES ARE STILL WARM FROM LAST TIME. ANOTHER?'],
  p_master: ['THE DUNES REMEMBER EVERY HAND EVER PLAYED. MINE ARE STRONGER NOW. DEAL?', 'THE WIND IS RIGHT FOR CARDS. SHALL WE?'],
};
CT.hello = (base) => (CT.mode() !== 'q1' && CT.HELLO2[base]) || CT.HELLO[base] || ['', ''];
CT.TESSALY = { hello: CT.HELLO.s_master[0], again: CT.HELLO.s_master[1] };
CT.SHORT = 'SHORT OF CARDS? HAVE A FEW SPARES.';
// The inn's rule board: the rules (with what each does, and the stakes, when they fit the box). The
// rules come from the quest (quest: 1 or 2), or from this quest's own deal when none is given.
CT.boardText = function (town, quest) {
  const R = quest ? C.rulesFor(town, quest) : CT.townRules(town), ks = Object.keys(R), fits = (t) => HH.gfx.wrap(t, 40).length <= 3;
  const head = town.toUpperCase() + ' CARD RULES', full = head + '. ' + ks.map(r => C.RULES[r].name + ': ' + C.RULES[r].text).join('. ') + '.';
  const more = full + ' THE WINNER TAKES ONE CARD. DRAWS PLAY ON.';
  if (fits(more)) return more;
  if (fits(full)) return full;
  // too long: the names, then what the newest rule does
  const last = ks[ks.length - 1], short = head + ': ' + ks.map(r => C.RULES[r].name).join(', ') + '. NEW HERE: ' + C.RULES[last].name + ', ' + C.RULES[last].text + '.';
  return fits(short) ? short : head + ': ' + ks.map(r => C.RULES[r].name).join(', ') + '.';
};
// the line under a duel offer: the rules played
CT.rulesLine = (opp) => Object.keys(C.rulesOf(C.OPPONENTS[opp], 1)).map(r => C.RULES[r].name).join(' + ');

// ---------- a duel from the save ----------
CT.store = function (opp) {
  const k = CT.state();
  return {
    collection: k.c, title: opp ? 'CARD DUEL WITH ' + nameOf(opp) : '',
    hand: () => CT.deck(k),
    record: (opp) => CT.record(k, opp),
    sync: (rec) => CT.sync(k, rec),
    settled(st) { CT.settled(k, st); },
    done(st) { HH.setState('play'); CT.after(st); },
  };
};
// after the take: the deck loses a card it no longer holds; a first win pays the gift, once
CT.settled = function (k, st) {
  k.n++;
  k.d = CT.deck(k);
  const O = C.OPPONENTS[st.oppId];
  st.gift = null;
  if (st.result === 0 && st.taken && st.taken.id) learn(st.taken.id);
  if (st.result === 0 && O.gift && !k.m[st.oppId]) {
    k.m[st.oppId] = 1;
    for (const id of O.gift) { k.c.push(id); learn(id); }
    st.gift = O.gift.slice();
  }
};
const learn = (id) => { if (HH.cardcollect) HH.cardcollect.learn(id); }; // a card won fills in its beast's Field Notes page
CT.giftLine = (opp) => { const O = C.OPPONENTS[opp]; return O.master ? CT.GIFT_LINE.master : O.place ? CT.GIFT_LINE.cave : CT.GIFT_LINE.folk; };
CT.after = function (st) {
  if (st.gift) {
    const line = CT.giftLine(st.oppId);
    HH.setState('cardreveal', { title: (C.OPPONENTS[st.oppId].short || nameOf(st.oppId)) + ' GIVES YOU', cards: st.gift, then: () => Gm.say(line, { wait: false, hold: 220 }) });
    return;
  }
  const line = st.result === 0 ? CT.AFTER.win : st.result === 1 ? CT.AFTER.lose : CT.AFTER.draw;
  Gm.say(line, { wait: false, hold: 150 });
};
// Start a duel against opp (an id in C.OPPONENTS).
CT.duel = function (opp) {
  const k = CT.state();
  CT.topUp(k);
  Gm.msg = null;
  HH.setState('cards', { opp, seed: (k.n + 1) * 101 + Object.keys(C.OPPONENTS).indexOf(opp), store: CT.store(opp), quest: C.OPPONENTS[opp].quest || 1 });
};

// ---------- talking ----------
let pending = null; // a duel offer (or a board's CARDS offer) waiting for the words to finish
const far = (e) => { const p = Gm.player; return Math.abs(p.x - e.x) > 30 || Math.abs(p.y - e.y) > 30; };
CT.offer = function (opp, who) {
  const k = CT.state(), short = opp && k.c.length < 5;
  CT.song = HH.audio && HH.audio.want ? HH.audio.want() : ''; // the song of where you stand plays on
  HH.setState('cardask', { opp, who, note: short ? CT.SHORT : '' });
};
// townsfolk on a town screen learn whom they play as
const enter0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  enter0(room);
  pending = null;
  const art = room && room.kind === 'ow' && room.screen && room.screen.info && room.screen.info.town;
  const F = art && CT.FOLK[art.id];
  if (!F || !CT.on()) return;
  for (const e of Gm.ents) if (e instanceof TW.Walker && !e.ferry && F[e.folk]) e.duel = CT.id(F[e.folk]);
};
// Each inn: the rule board by the wall and the card master at the table. Three hint caves: the
// hermit who keeps the cave also plays (walk up to them after their hint).
CT.BOARD = [6, 2]; CT.SEAT = [5, 7];
CT.caveId = (def) => { const cv = Gm.Q && Gm.Q.caves; if (!cv) return null; for (const k in cv) if (cv[k] === def) return k; return null; };
const open0 = Gm.openCave;
Gm.openCave = function (def, ret) {
  open0(def, ret);
  if (!def || !CT.on()) return;
  if (!def.town) {
    const opp = CT.caves()[CT.caveId(def)], e = opp && Gm.ents.find(x => x instanceof HH.Npc);
    if (e) { e.duel = CT.mode() === 'x' ? opp : CT.id(opp); e.armed = true; e.talker = CT.base(opp); }
    return;
  }
  if (def.kind !== 'inn') return;
  const M = CT.MASTERS[def.town];
  if (!M) return;
  const r = Gm.room, [bx, by] = CT.BOARD, [sx, sy] = CT.SEAT;
  r.set(bx, by, 'x');
  r.deco.push({ c: ['t_board', 'board'], h: 'ht_board', cx: bx * 16 + 8, by: by * 16 + 16 });
  r.set(sx, sy, 'x');
  const t = Gm.spawn(new HH.Npc(sx * 16, sy * 16 - 2, M.look[0], M.look[1]));
  t.folk = M.look[2]; t.dir = 'left'; t.duel = CT.id(M.opp); t.armed = true; t.master = def.town; t.talker = M.opp;
};
function talkTick() {
  const p = Gm.player;
  if (Gm.transition || Gm.scroll || p.state !== 'walk') return;
  if (Gm.area === 'cave' && Gm.cave && Gm.cave.def && !Gm.msgLock()) {
    const hb = p.hitbox(), near = { x: hb.x - 3, y: hb.y - 3, w: hb.w + 6, h: hb.h + 6 };
    for (const e of Gm.ents) {
      if (!e.talker) continue;
      // a cave keeper stands behind a solid row, so their reach goes a little lower
      if (HH.overlap(near, { x: e.x + 1, y: e.y + 1, w: 14, h: e.master ? 16 : 22 })) {
        // in town A asks (it never swings there); a cave keeper outside town is still met by walking up
        if (!pending && (Gm.cave.def.town ? TW.aNow() : e.armed)) {
          if (Gm.cave.def.town) TW.takeA(); e.armed = false;
          const H = CT.hello(e.talker);
          Gm.say(CT.state().m[e.duel] ? H[1] : H[0], { wait: false, hold: 170 });
          pending = { opp: e.duel, who: e, t: 0 };
        }
      } else if (far(e)) e.armed = true;
    }
    // the rule board: stand facing it; then the deck builder is offered
    const [dx, dy] = HH.DIRS[p.dir], fx = Math.floor((p.x + 8 + dx * 12) / 16), fy = Math.floor((p.y + 12 + dy * 14) / 16);
    const on = !!Gm.cave.def.town && Gm.ents.some(e => e.master) && fx === CT.BOARD[0] && fy === CT.BOARD[1];
    if (on && !pending && TW.aNow()) {
      TW.takeA();
      Gm.say(CT.boardText(Gm.cave.def.town), { wait: false, hold: 200 });
      pending = { opp: null, who: { x: CT.BOARD[0] * 16, y: CT.BOARD[1] * 16 + 16 }, t: 0 };
    }
  }
  if (!pending) return;
  const e = pending.who, m = Gm.msg;
  if (!m || far(e) || HH.stateName !== 'play') { pending = null; return; }
  if (++pending.t > 8 && m.n >= m.lines.join('').length) { const o = pending; pending = null; CT.offer(o.opp, o.who); }
}
const tick0 = Gm.areaTick;
Gm.areaTick = function () {
  const ws = CT.on() && Gm.area === 'ow' ? Gm.ents.filter(e => e.duel && e.armed) : [];
  if (tick0) tick0();
  if (!CT.on()) { pending = null; return; }
  for (const e of ws) if (!e.armed && !pending) pending = { opp: e.duel, who: e, t: 0 };
  talkTick();
};

// ---------- the offer: DUEL, CARDS or NO ----------
const g = () => HH.gfx;
const OPTS = ['DUEL', 'CARDS', 'NO'];
// a board's offer has CARDS and NO only (opp null)
CT.askOpts = (opp) => (opp ? [0, 1, 2] : [1, 2]);
CT.askRects = function (opp) {
  const hy = hud(), y = hy + 36, h = 80, ks = CT.askOpts(opp === undefined ? 1 : opp), n = ks.length;
  return { box: { x: 16, y, w: 224, h }, opts: ks.map((k, j) => { const cx = 128 + (j - (n - 1) / 2) * 64, w = g().textW(OPTS[k]) + 16; return { k, x: cx - w / 2, y: y + h - 22, w, h: 16, cx }; }) };
};
HH.states.cardask = {
  enter(a) {
    a = a || {};
    this.opp = a.opp || null; this.who = a.who; this.note = a.note || ''; this.t = 0; this.taps = [];
    const ks = CT.askOpts(this.opp); this.sel = Math.max(0, ks.indexOf(a.sel == null ? 2 : a.sel)); // NO first
    if (Gm.msg) Gm.msg.n = Gm.msg.lines.join('').length; // the rumour stays, whole
  },
  update() {
    this.t++;
    const i = HH.input, R = CT.askRects(this.opp), n = R.opts.length;
    for (const tp of this.taps) { const r = R.opts.find(r => tp.x >= r.x - 4 && tp.x < r.x + r.w + 4 && tp.y >= r.y - 4 && tp.y < r.y + r.h + 4); if (r) { this.taps.length = 0; return this.choose(r.k); } }
    this.taps.length = 0;
    if (this.t < 4) return;
    if (i.rep('left') || i.nav.prev) this.sel = i.clamp(this.sel, -1, n);
    if (i.rep('right') || i.nav.next) this.sel = i.clamp(this.sel, 1, n);
    if (i.pressed.B || i.pressed.start) this.choose(2);
    else if (i.pressed.A) this.choose(R.opts[this.sel].k);
  },
  choose(k) {
    if (HH.sfx) HH.sfx('select');
    const opp = this.opp, who = this.who, note = this.note;
    if (k === 0) CT.duel(opp);
    else if (k === 1) HH.setState('cardsdeck', { back: () => (opp ? HH.setState('cardask', { opp, who, note, sel: 0 }) : HH.setState('play')) });
    else HH.setState('play');
  },
  render() {
    Gm.render();
    const ctx = g().ctx, G = g(), R = CT.askRects(this.opp), b = R.box, k = CT.state();
    ctx.save(); ctx.globalAlpha = 0.45; G.fillRect(ctx, 0, hud(), 256, 176, 'k'); ctx.restore();
    G.frame(ctx, b.x, b.y, b.w, b.h, 'y1', G.R > 1 ? 'rgb(16,22,38)' : null, 3); // opaque: nothing under it shows through
    if (this.opp) {
      const rec = CT.record(k, this.opp);
      G.textC(ctx, 'PLAY CARDS WITH ' + nameOf(this.opp) + '?', 128, b.y + 8, 'w');
      G.textC(ctx, CT.rulesLine(this.opp), 128, b.y + 20, 'g2');
      G.textC(ctx, 'THE WINNER TAKES A CARD.', 128, b.y + 30, 'g2');
      const fourth = this.note || (rec.taken.length ? 'THEY HOLD ' + rec.taken.length + ' OF YOUR CARDS' : !k.m[this.opp] && C.OPPONENTS[this.opp].gift ? 'A FIRST WIN EARNS A GIFT' : '');
      if (fourth) G.textC(ctx, fourth, 128, b.y + 42, this.note ? 'y1' : rec.taken.length ? 'r1' : 't1');
    } else {
      G.textC(ctx, 'CHOOSE THE 5 CARDS YOU BRING?', 128, b.y + 14, 'w');
      G.textC(ctx, 'YOU HOLD ' + k.c.length + ' CARDS', 128, b.y + 30, 'g2');
    }
    R.opts.forEach((r, i) => {
      const on = this.sel === i;
      if (on) G.text(ctx, '}', r.x, r.y + 4, 'y1');
      G.text(ctx, OPTS[r.k], r.x + 8, r.y + 4, on ? 'w' : 'g3');
    });
  },
};
if (HH.input && HH.input.NAV_STATES) { HH.input.NAV_STATES.add('cardask'); HH.input.NAV_STATES.add('cardsdeck'); }
// taps on the screen canvas, in game pixels, for the offer and the deck builder
let tapReady = false;
CT.setupTaps = function () {
  if (tapReady || !HH.hasDOM) return; tapReady = true;
  const cv = g().screen; if (!cv) return;
  cv.addEventListener('pointerdown', (e) => {
    const st = HH.state;
    if (!CARD_STATES[HH.stateName] || !st || !st.taps) return;
    e.preventDefault();
    const r = cv.getBoundingClientRect(), h = hud() + 176;
    st.taps.push({ x: (e.clientX - r.left) * 256 / r.width, y: (e.clientY - r.top) * h / r.height });
    HH.input.lastDevice = 'touch';
  }, { passive: false });
};
const askEnter0 = HH.states.cardask.enter;
HH.states.cardask.enter = function (a) { CT.setupTaps(); askEnter0.call(this, a); };

// ---------- Modern and Ultra: the card masters on the folk rig; the song plays on through a duel ----------
if (HH.hdfolk && HH.hdfolk.KINDS) Object.assign(HH.hdfolk.KINDS, {
  dealer: { garment: 'dress', dress: '#2f7a74', dress2: '#1d4e4a', shawl: '#d9a441', skin: '#eab48c', hair: '#2a1e1a', bun: 1, k: 0.99, female: 1 },
  brannock: { garment: 'robe', robe: '#6e6e74', robe2: '#46464c', skin: '#dcae8a', hair: '#cfcac2', beard: '#e4e0d8', beardLong: 1, sash: '#7a5434', k: 1.02 },
  sefa: { garment: 'dress', dress: '#a8843a', dress2: '#6e5422', shawl: '#3a807a', skin: '#b98258', hair: '#1e1612', bun: 1, k: 0.98, female: 1 },
});
TW.FOLK_CL.dealer = ['trader', 'teal']; TW.FOLK_CL.brannock = ['hermit', 'gray']; TW.FOLK_CL.sefa = ['trader', 'gold'];
const CARD_STATES = { cardask: 1, cardsdeck: 1, cardreveal: 1 };
if (HH.audio && HH.audio.want) {
  const want0 = HH.audio.want;
  HH.audio.want = function () {
    const st = HH.stateName;
    if (CARD_STATES[st] || (st === 'cards' && HH.state.store && HH.state.store.done)) return CT.song || 'town';
    return want0();
  };
}
})(globalThis.HH = globalThis.HH || {});

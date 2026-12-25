// Errands: side quests told through people in caves. Each chain is a short run of steps (ask, help,
// reward) with hand-off tokens carried between them, like the healer's letter. The data lives in the
// quest (Q.errands, Q.caves type 'errand'); the solver follows the same steps (see L.build).
// Original names, text and art.
(function (HH) {
'use strict';
const Gm = HH.game, IT = HH.items;
const E = HH.errands = {};

// ---------- items: hand-off tokens and the Tide Whirl ----------
Object.assign(IT.DEF, {
  net:     { tiers: ['GULL NET'], icon: ['i_net', ['bone']], token: 1 },
  oldpick: { tiers: ['CHIPPED PICK'], icon: ['i_pick', ['gray']], token: 1 },
  newpick: { tiers: ['KEEN PICK'], icon: ['i_pick', ['silver']], token: 1 },
  pearl:   { tiers: ['SINGING PEARL'], icon: ['i_pearl', ['white']], token: 1 },
  flask:   { tiers: ['EMPTY FLASK'], icon: ['i_flask', ['gray']], token: 1 },
  oil:     { tiers: ['LAMP OIL'], icon: ['i_flask', ['gold']], token: 1 },
  scroll:  { tiers: ['OLD SCROLL'], icon: ['i_scroll', ['bone']], token: 1 },
  spin:    { tiers: ['TIDE WHIRL'], icon: ['i_whirl', ['teal']] },
});
E.TOKENS = ['net', 'oldpick', 'newpick', 'pearl', 'flask', 'oil', 'scroll'];
IT.PASSIVE.push('spin'); // the tokens show beside the relic shards in the menu (90_ui.js)

const D = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);
D('i_net', (p) => { for (let i = 3; i <= 13; i += 3) { p.line(i, 2, i, 13, 2); p.line(2, i, 13, i, 2); } p.outline(1); p.line(2, 14, 13, 14, 3); });
D('i_pick', (p) => { p.line(4, 14, 10, 4, 2); p.line(5, 14, 11, 4, 2); p.line(4, 4, 13, 3, 3); p.line(4, 5, 13, 4, 3); p.line(3, 6, 4, 5, 3); p.line(13, 3, 14, 5, 3); p.outline(1); });
D('i_pearl', (p) => { p.ell(8, 11, 6, 3, 1); p.disc(8, 8, 4.5, 2); p.outline(1); p.px(6, 6, 3); p.px(7, 6, 3); p.px(6, 7, 3); });
D('i_flask', (p) => { p.rect(6, 2, 4, 3, 1); p.rect(7, 4, 2, 2, 2); p.disc(8, 10, 5, 2); p.outline(1); p.rect(5, 10, 6, 3, 3); p.px(6, 8, 3); });
D('i_scroll', (p) => { p.rect(4, 3, 8, 10, 2); p.rect(3, 2, 10, 2, 3); p.rect(3, 12, 10, 2, 3); p.outline(1); for (const y of [6, 8, 10]) p.line(6, y, 10, y, 1); });
D('i_whirl', (p) => {
  for (let a = 0; a < 20; a++) { const r = 1.5 + a * 0.3, t = a * 0.55; p.px(Math.round(8 + Math.cos(t) * r), Math.round(8 + Math.sin(t) * r), a > 13 ? 3 : 2); }
  p.line(8, 1, 8, 6, 3); p.outline(1);
});
IT.GOODS.purse = { name: 'PURSE OF 200 SHELLS', icon: ['shell5', 'gold'] };
IT.GOODS.shells50 = { name: '50 SHELLS', icon: ['shell5', 'blue'] };

// ---------- state ----------
E.chains = () => (Gm.Q && Gm.Q.errands) || {};
E.done = (ch, i) => !!Gm.s.flags['er:' + ch + ':' + i];
E.next = (ch) => { const C = E.chains()[ch]; let i = 0; while (i < C.steps.length && E.done(ch, i)) i++; return i; };
E.finished = (ch) => E.next(ch) >= E.chains()[ch].steps.length;
E.met = (ch) => !!Gm.s.flags['erm:' + ch] || E.done(ch, 0);
// what a step's logic needs that the hero lacks (hearts:N, items or the sword)
const meets = (st) => (st.needs || []).every(n => n.split('|').some(t => { const m = /^hearts:(\d+)$/.exec(t); return m ? Gm.s.maxHp >= +m[1] * 16 : !!Gm.s.items[t]; }));
const say = (t) => Gm.say(t, { wait: false, lock: true });

// A person in an errand cave: the chain's next step if it happens here, else what they say while waiting.
E.visit = function (def) {
  const s = Gm.s, ch = def.chain, C = E.chains()[ch];
  if (!C) return;
  s.flags['erm:' + ch] = 1;
  const n = E.next(ch), st = C.steps[n];
  if (!st || st.cave !== def.id) {
    // not this person's turn: a later step here waits (ask), else they are done (after)
    const later = C.steps.find((x, i) => i > n && x.cave === def.id);
    if (later) { say(later.ask || later.text); return; }
    const mine = C.steps.filter(x => x.cave === def.id);
    say(mine.length ? (mine[mine.length - 1].after || mine[mine.length - 1].text) : '...');
    return;
  }
  if (st.want && !s.items[st.want]) { say(st.ask || st.text); return; }
  if (!meets(st)) { say(st.refuse || st.ask || st.text); return; }
  say(st.text);
  if (!st.give) { s.flags['er:' + ch + ':' + n] = 1; HH.sfx && HH.sfx('secret'); return; }
  // a reward already owned (a save from before the errands) pays shells instead
  const [base, tier] = IT.split(st.give), d = IT.DEF[base];
  const give = d && !d.token && (s.items[base] || 0) >= (tier || 1) ? 'shells50' : st.give;
  Gm.spawn(new HH.Pickup(112, 96, 'shell', { item: give, timed: false, fixed: true, price: true, shop: { price: 0 }, oneShot: true, errand: [ch, n] }));
};

// Taking the step's gift: the step is done and the token it wanted is handed over.
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  buy0.call(this, pk);
  if (!pk.errand || !pk.dead) return;
  const [ch, n] = pk.errand, st = E.chains()[ch].steps[n], s = Gm.s;
  s.flags['er:' + ch + ':' + n] = 1;
  if (st.want) delete s.items[st.want];
  if (n === E.chains()[ch].steps.length - 1) {
    Gm.after(130, () => Gm.say((st.after ? st.after + ' ' : '') + '(ERRAND DONE: ' + E.chains()[ch].title + ')', { wait: false, hold: 160 }));
    HH.sfx && HH.sfx('secret');
  }
};
const give0 = IT.give;
IT.give = function (id) {
  const s = Gm.s;
  if (id === 'purse') { s.shells = Math.min(999, s.shells + 200); HH.sfx && HH.sfx('fill'); return IT.GOODS.purse.name; }
  if (id === 'shells50') { s.shells = Math.min(999, s.shells + 50); HH.sfx && HH.sfx('fill'); return IT.GOODS.shells50.name; }
  return give0.call(this, id);
};

// ---------- the Sunken Forge: the guardian's purse, then back outside ----------
const special0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  special0.call(this, pk);
  if (pk.vaultItem && Gm.vault && Gm.vault.def.side && pk.vaultItem === Gm.vault.def.prize) {
    Gm.s.flags['done:' + Gm.vault.n] = 1;
    Gm.after(150, () => HH.dungeon.leave());
  }
};

// ---------- Field Notes: one page per errand ----------
// lines for a chain's page: who asked, then what to do next, or done
E.pageLines = function (ch) {
  const C = E.chains()[ch], n = E.next(ch), out = [];
  out.push(...wrapLines('ASKED BY THE ' + C.who + '.', 'g2'), '');
  if (n >= C.steps.length) { out.push({ text: 'REWARD', col: 'y1' }, ...wrapLines(IT.name(C.reward), 't1')); return out; }
  const next = n > 0 && C.steps[n - 1].note;
  out.push({ text: 'NEXT', col: 'y1' }, ...wrapLines(n === 0 ? C.find : next, 't1'));
  return out;
};
const wrapLines = (text, col) => {
  const lines = []; let line = '';
  for (const w of text.split(' ')) { if ((line + ' ' + w).trim().length > (HH.lore ? HH.lore.WRAP : 21)) { lines.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) lines.push(line);
  return lines.map(t => ({ text: t, col }));
};

})(globalThis.HH = globalThis.HH || {});

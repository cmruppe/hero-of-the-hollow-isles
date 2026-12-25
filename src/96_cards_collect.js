// The card game in the real game (C2): more ways to gain cards, and cards in the Field Notes.
//  - Drops: a beast that has a card (level 1-3, never a guardian or a warden) sometimes leaves it
//    behind, about one kill in 50. The roll uses its own HH.rng, seeded from a save counter (s.cards.r),
//    so the gameplay RNG (HH.grand) is never touched and a reload replays the same rolls.
//  - Packs: every town shop sells a CARD PACK (3 cards, mostly level 1-2) beside its usual wares. The
//    contents come from HH.rng seeded from the packs-opened counter (s.cards.p).
//  - A reveal shows the cards a pack, a first-win gift or a drop gave (state 'cardreveal').
//  - Field Notes: a beast's page shows how many of its cards you hold (a badge on the portrait, and a
//    line under the text when it fits); holding one fills in its page and reveals its element marks.
// Cards stay side rewards: the solver never reads them and nothing on the way to the ending needs one.
// Quest 1 only for now, like the rest of the card game (HH.cardtowns.on()).
(function (HH) {
'use strict';
const Gm = HH.game, C = HH.cards, CT = HH.cardtowns, IT = HH.items, G = HH.gfx;
if (!Gm || !C || !CT || !IT) return;
const CC = HH.cardcollect = {};
const hud = () => (HH.hudH != null ? HH.hudH : HH.layout ? HH.layout.hudH : 64);

// ---------- which card shows which beast ----------
// cards by beast type (foe and warden art), and by type + palette for drops
CC.byType = {};
const byPal = {};
for (const c of C.LIST) {
  const a = c.art;
  if (a.k !== 'foe' && a.k !== 'warden') continue;
  (CC.byType[a.t] = CC.byType[a.t] || []).push(c.id);
  if (a.k === 'foe') { const key = a.t + ':' + a.pal; if (!byPal[key] || C.CARDS[byPal[key]].lv > c.lv) byPal[key] = c.id; }
}
// the card a killed foe may drop: its own colour's card, level 3 at most
CC.dropFor = function (e) {
  const d = e && e.def;
  if (!d || d.boss || d.warden || d.bossPart || d.trap || d.noDrop || e.noDrop) return null;
  const id = byPal[e.type + ':' + (e.pal || d.pal[e.v | 0])];
  return id && C.CARDS[id].lv <= 3 ? id : null;
};
// how many of a beast's cards the save holds
CC.held = function (type) {
  const k = Gm.s && Gm.s.cards, ids = CC.byType[type];
  if (!k || !ids || !Array.isArray(k.c)) return 0;
  let n = 0; for (const id of k.c) if (ids.includes(id)) n++;
  return n;
};
// a card gained fills in its beast's Field Notes page
CC.learn = function (id) {
  const c = C.CARDS[id];
  if (!c || !HH.lore || !HH.lore.record) return;
  if (c.art.k !== 'foe' && c.art.k !== 'warden') return;
  const av = HH.lore.available ? HH.lore.available() : null;
  if (av && av.e && av.e.includes(c.art.t)) HH.lore.record('e', c.art.t); // only pages this quest holds
};
CC.give = function (ids) { const k = CT.state(); for (const id of ids) { k.c.push(id); CC.learn(id); } };

// ---------- drops ----------
CC.DROP = 1 / 50;
// Quest 1 rolls from the counter alone; Quest 2 and Custom Quest mix in their quest seed (Custom Quest: the
// same seed rolls the same on any device)
CC.salt = () => (Gm.Q && (Gm.Q.custom || Gm.Q.quest === 2) ? HH.hash(Gm.Q.seed) : 0);
CC.roll = (n) => HH.rng(((0xCA4D0 + n * 7919) ^ CC.salt()) >>> 0)();
const killed0 = Gm.onEnemyKilled;
Gm.onEnemyKilled = function (e) {
  killed0.call(this, e);
  if (!CT.on()) return;
  const id = CC.dropFor(e);
  if (!id) return;
  const k = CT.state();
  if (CC.roll(k.r++) >= CC.DROP) return;
  Gm.spawn(new HH.Pickup(Math.round(e.x), Math.round(e.y), 'card', { card: id, item: 'card' }));
};
const special0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  if (pk.kind !== 'card' || !pk.card || pk.vaultItem) return special0 ? special0(pk) : undefined; // a ruin's card goes the vault way (83_dungeons.js)
  CC.give([pk.card]);
  if (pk.warden) CT.state().m['w:' + pk.warden] = 1;
  if (HH.sfx) HH.sfx('item');
  Gm.say('A CARD! ' + C.CARDS[pk.card].name + ' JOINS YOUR CARDS.', { wait: false, hold: 120 });
};
if (HH.PICK) HH.PICK.card = { spr: 'i_card', pal: 'c_back' };

// ---------- warden cards (C3) ----------
// A warden leaves its card on the ground the first time it falls, beside its charm and ore, in every
// quest. The card is a reward only: nothing about the fight looks at cards. It stays on the lair
// screen until it is picked up (s.cards.m['w:' + id] once it is), so it can never be lost.
const WD = HH.wardens;
CC.WARDEN_AT = [120, 80]; // between the charm (104) and the ore (136)
CC.wardenCard = (id) => (C.CARDS[id] && C.CARDS[id].kind === 'warden' ? id : null);
const spawnWardenCard = (id) => {
  if (Gm.ents.some(e => e.kind === 'card' && e.warden === id && !e.dead)) return;
  Gm.spawn(new HH.Pickup(CC.WARDEN_AT[0], CC.WARDEN_AT[1], 'card', { card: id, item: 'card', timed: false, fixed: true, warden: id }));
};
if (WD && Gm.onWardenDown) {
  const down0 = Gm.onWardenDown;
  Gm.onWardenDown = function (e) {
    const id = e.warden || Object.keys(HH.quests.WARDENS).find(k => HH.quests.WARDENS[k].enemy === e.type);
    const first = id && !WD.down(id);
    down0.call(this, e);
    if (first && CT.on() && CC.wardenCard(id) && !CT.state().m['w:' + id]) Gm.after(62, () => spawnWardenCard(id));
  };
  const enter0 = Gm.enterRoom;
  Gm.enterRoom = function (room) {
    enter0(room);
    if (!CT.on() || Gm.area !== 'ow' || !room || room.kind !== 'ow') return;
    const k = CT.state();
    for (const [id, at] of Object.entries(WD.sites())) if (at[0] === room.sx && at[1] === room.sy && WD.down(id) && CC.wardenCard(id) && !k.m['w:' + id]) spawnWardenCard(id);
  };
}

// ---------- from Quest 1 to Quest 2 (C3) ----------
// The ending makes a fresh Quest 2 file. The cards come along: the collection, every card a Quest 1
// opponent still holds (handed back, so none is lost) and the chosen 5. Records, gifts paid and the
// counters start again, since the Quest 2 players are new opponents.
CC.carry = function (from, to) {
  const k = CT.state(from), out = CT.state(to);
  out.c = k.c.slice();
  for (const r of Object.values(k.o)) for (const id of r.t || []) if (C.CARDS[id]) out.c.push(id);
  out.d = k.d.filter(id => out.c.includes(id));
  return out;
};
if (HH.states.ending) {
  const end0 = HH.states.ending.enter;
  HH.states.ending.enter = function () {
    const s = Gm.s;
    end0.call(this);
    const q2 = this.saved;
    if (q2 && q2 !== s && q2.quest === 2 && s && s.cards) {
      CC.carry(s, q2);
      if (HH.saves.slot !== null && HH.saves.slot !== undefined) HH.saves.write(HH.saves.slot, q2);
    }
  };
}

// ---------- packs ----------
CC.PACK_PRICE = 30;
CC.POOL = { 1: [], 2: [], 3: [] };
for (const c of C.LIST) if (c.art.k === 'foe' && CC.POOL[c.lv] && (c.kind === 'foe' || c.kind === 'variant')) CC.POOL[c.lv].push(c.id);
// a pack's 3 cards: mostly level 1, some level 2, now and then a level 3
CC.pack = function (n) {
  const r = HH.rng(((0x9ACC5 + n * 104729) ^ CC.salt()) >>> 0), out = [];
  for (let i = 0; i < 3; i++) { const x = r(), lv = x < 0.1 ? 3 : x < 0.45 ? 2 : 1; out.push(r.pick(CC.POOL[lv])); }
  return out;
};
CC.openPack = function () {
  const k = CT.state(), ids = CC.pack(k.p++);
  CC.give(ids);
  return ids;
};
IT.GOODS.cardpack = { name: 'CARD PACK', icon: ['i_cardpack', 'c_pack'] };
IT.GOODS.card = { name: 'CARD', icon: ['i_card', 'c_back'] };
G.PAL.c_pack = ['', 's5', 'y2', 'y1'];
G.defPaint('i_card', (p) => { p.rect(4, 2, 8, 12, 1); p.rect(5, 3, 6, 10, 2); p.disc(8, 8, 2, 3); p.px(8, 5, 3); p.px(8, 11, 3); });
G.defPaint('i_cardpack', (p) => { p.rect(3, 2, 10, 13, 1); p.rect(4, 3, 8, 11, 2); p.rect(4, 3, 8, 2, 3); p.rect(4, 12, 8, 2, 3); p.disc(8, 8, 2, 1); p.px(8, 8, 3); });
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  if (pk.item !== 'cardpack') return buy0(pk);
  const s = Gm.s, price = pk.shop.price;
  if (s.shells < price) { if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('NOT ENOUGH SHELLS.', { wait: false, hold: 60 }); } pk.noFunds = 30; return; }
  s.shells -= price; pk.dead = true;
  const ids = CC.openPack();
  if (HH.sfx) HH.sfx('item');
  CT.song = HH.audio && HH.audio.want ? HH.audio.want() : 'town';
  HH.setState('cardreveal', { title: 'THE PACK HOLDS', cards: ids, then: () => Gm.say('3 NEW CARDS. THE DECK BUILDER IS AT ANY INN RULE BOARD.', { wait: false, hold: 150 }) });
};
// Modern and Ultra: a painted card and a foil pack
const IC = HH.hdicons;
if (IC && IC.PAINT) {
  const css = (c, a) => a === undefined ? `rgb(${c.map(Math.round).join(',')})` : `rgba(${c.map(Math.round).join(',')},${a})`;
  const rrect = (g2, x, y, w, h, r) => { g2.beginPath(); g2.moveTo(x + r, y); g2.arcTo(x + w, y, x + w, y + h, r); g2.arcTo(x + w, y + h, x, y + h, r); g2.arcTo(x, y + h, x, y, r); g2.arcTo(x, y, x + w, y, r); g2.closePath(); };
  Object.assign(IC.PAINT, {
    i_card(g2) {
      g2.save(); g2.translate(8, 8); g2.rotate(-0.12); g2.translate(-8, -8);
      rrect(g2, 3.5, 1.5, 9, 13, 1.6);
      const gr = g2.createLinearGradient(0, 1.5, 0, 14.5); gr.addColorStop(0, css([84, 196, 188])); gr.addColorStop(1, css([26, 98, 104]));
      g2.fillStyle = gr; g2.fill(); g2.lineWidth = 1.1; g2.strokeStyle = css([14, 40, 46]); g2.stroke();
      rrect(g2, 5, 3, 6, 10, 1); g2.lineWidth = 0.6; g2.strokeStyle = css([210, 240, 230], 0.8); g2.stroke();
      g2.beginPath(); g2.arc(8, 8.5, 1.9, Math.PI, 0); g2.lineTo(8, 10.6); g2.closePath(); g2.fillStyle = css([246, 226, 160]); g2.fill();
      g2.restore();
    },
    i_cardpack(g2) {
      g2.beginPath(); g2.moveTo(3, 2.5);
      for (let x = 3; x <= 13; x += 2) { g2.lineTo(x + 1, 1.5); g2.lineTo(x + 2, 2.5); }
      g2.lineTo(13, 14); for (let x = 13; x >= 3; x -= 2) { g2.lineTo(x - 1, 15); g2.lineTo(x - 2, 14); }
      g2.closePath();
      const gr = g2.createLinearGradient(3, 0, 13, 16); gr.addColorStop(0, css([255, 226, 120])); gr.addColorStop(0.5, css([214, 160, 52])); gr.addColorStop(1, css([140, 92, 28]));
      g2.fillStyle = gr; g2.fill(); g2.lineWidth = 1; g2.strokeStyle = css([70, 44, 16]); g2.stroke();
      rrect(g2, 5, 4.5, 6, 7.5, 1); g2.fillStyle = css([30, 110, 112]); g2.fill(); g2.lineWidth = 0.6; g2.strokeStyle = css([250, 236, 190]); g2.stroke();
      g2.beginPath(); g2.arc(8, 8.6, 1.6, Math.PI, 0); g2.lineTo(8, 10.4); g2.closePath(); g2.fillStyle = css([250, 236, 190]); g2.fill();
      g2.beginPath(); g2.moveTo(4, 3.4); g2.lineTo(6.5, 3.4); g2.lineWidth = 0.7; g2.strokeStyle = css([255, 250, 220], 0.8); g2.stroke();
    },
  });
}
// every town shop: the pack sits at the lower right, apart from the usual wares (up to 5 at by 104)
// The pack joins the ware row (by 104), and the row is spaced again with it at the right end. Only
// when the row is already full (5 wares) does it sit apart, at the lower right (PACK_AT).
CC.PACK_AT = [208, 136]; CC.ROW_BY = 104;
CC.ROW_XS = { 1: [120], 2: [88, 152], 3: [72, 120, 168], 4: [60, 100, 140, 180], 5: [48, 84, 120, 156, 192] };
const open0 = Gm.openCave;
Gm.openCave = function (def, ret) {
  open0(def, ret);
  if (!def || !def.town || def.kind !== 'shop' || !CT.on()) return;
  const row = Gm.ents.filter(e => e.shop && !e.dead && !e.rest).sort((a, b) => a.x - b.x);
  const pk = new HH.Pickup(0, CC.ROW_BY - 16, 'shell', { item: 'cardpack', timed: false, fixed: true, price: true, shop: { price: CC.PACK_PRICE } });
  if (row.length < 5) {
    const xs = CC.ROW_XS[row.length + 1];
    row.forEach((e, i) => { e.x = xs[i] - 8; });
    pk.x = xs[row.length] - 8;
  } else { pk.x = CC.PACK_AT[0] - 8; pk.y = CC.PACK_AT[1] - 16; pk.offRow = true; }
  Gm.spawn(pk);
};

// ---------- the reveal: the cards just gained, then back to play ----------
CC.revealRects = function (n) {
  const hy = hud(), w = 56, h = 72, gap = 14, x0 = 128 - (n * w + (n - 1) * gap) / 2, y = hy + 40;
  return { box: { x: 12, y: hy + 14, w: 232, h: 148 }, cards: Array.from({ length: n }, (_, i) => ({ x: Math.round(x0 + i * (w + gap)), y, w, h })) };
};
// a name line of up to 9 letters fits the card in the game font; a longer word uses the small font
CC.NAME_FIT = 9;
HH.states.cardreveal = {
  enter(a) {
    a = a || {};
    this.cards = (a.cards || []).filter(id => C.CARDS[id]).slice(0, 3); this.title = a.title || 'NEW CARDS'; this.then = a.then; this.t = 0; this.taps = [];
    if (CT.setupTaps) CT.setupTaps();
  },
  update() {
    this.t++;
    const i = HH.input, tap = this.taps.length > 0; this.taps.length = 0;
    if (this.t < 20) return;
    if (tap || i.pressed.A || i.pressed.B || i.pressed.start) {
      if (HH.sfx) HH.sfx('select');
      const then = this.then; HH.setState('play'); if (then) then();
    }
  },
  render() {
    Gm.render();
    const ctx = G.ctx, R = CC.revealRects(this.cards.length), b = R.box;
    ctx.save(); ctx.globalAlpha = 0.55; G.fillRect(ctx, 0, hud(), 256, 176, 'k'); ctx.restore();
    G.frame(ctx, b.x, b.y, b.w, b.h, 'y1', G.R > 1 ? 'rgb(16,22,38)' : null, 3); // opaque: nothing under it shows through
    G.textC(ctx, this.title, 128, b.y + 10, 'y1');
    this.cards.forEach((id, i) => {
      const r = R.cards[i], rise = Math.max(0, 12 - this.t + i * 6) * 2;
      if (this.t < i * 6) return;
      C.drawCard(ctx, id, r.x, r.y + rise, r.w, r.h, { owner: 0 });
      // the name under the card: wrapped, and a word too long for the card's width in the small font
      const nm = C.CARDS[id].name, lines = nm.length > 9 ? G.wrap(nm, 9) : [nm];
      lines.slice(0, 3).forEach((l, j) => {
        const y = r.y + r.h + 5 + j * 9;
        if (l.length <= CC.NAME_FIT) G.textC(ctx, l, r.x + r.w / 2, y, 'w');
        else G.tiny(ctx, l, Math.round(r.x + (r.w - G.tinyW(l)) / 2), y + 1, 'w');
      });
    });
    if (this.t >= 20 && ((this.t >> 4) & 1)) G.textC(ctx, HH.input.lastDevice === 'touch' ? 'TAP TO GO ON' : 'PRESS A TO GO ON', 128, b.y + b.h - 14, 'g2');
  },
};
if (HH.input && HH.input.NAV_STATES) HH.input.NAV_STATES.add('cardreveal');

// ---------- Field Notes ----------
const L = HH.lore;
if (L) {
  // a line under the text, when the page has room for it (the page ends at hy+170)
  const lines0 = L.pageLines;
  L.pageLines = function (tab, id) {
    const out = lines0.call(this, tab, id);
    if (tab !== 'e' || !CT.on() || !CC.byType[id]) return out;
    const used = out.reduce((a, l) => a + (l === '' ? 3 : 9), 0), n = CC.held(id);
    const line = { text: n ? 'CARDS HELD: ' + n : 'NO CARD OF IT YET', col: n ? 'y1' : 'g3' };
    if (used <= 80) return out.concat([''], [line]);
    if (used <= 83) return out.concat([line]);
    return out;
  };
  // a badge on the portrait: a small card and the count
  // (drawBeastExtra is called with x = x0+44, y = hy+66; the portrait's corner is x0+5, hy+39)
  const extra0 = L.drawBeastExtra;
  L.drawBeastExtra = function (ctx, id, x, y) {
    if (extra0) extra0.call(this, ctx, id, x, y);
    if (!CT.on() || !CC.byType[id]) return;
    const n = CC.held(id);
    if (!n) return;
    const bx = x - 39, by = y - 27;
    G.fillRect(ctx, bx + 18, by + 22, 14, 10, 'k');
    G.draw(ctx, 'i_card', bx + 13, by + 17, 'c_back');
    G.tiny(ctx, String(Math.min(9, n)), bx + 26, by + 25, 'y1');
  };
  // holding a beast's card tells you what the elements do to it
  const EL = HH.elements;
  if (EL && EL.knows) {
    const knows0 = EL.knows;
    EL.knows = (type, el) => knows0(type, el) || (CT.on() && CC.held(type) > 0);
  }
}
})(globalThis.HH = globalThis.HH || {});

// Elements on foes (E1, see PLAN_ELEMENTS.md): fire, frost, shock and poison arrows.
//  - Four quivers beside the plain arrows, ten of each (s.ammo), and the one on the bow (s.arrowEl).
//    Bought in towns (Saltmere frost, Cragwell fire and shock, Palmrest poison; Custom Quest shuffles
//    which town sells which), and dropped by elemental Thornbows in Quest 2 and Custom Quest.
//  - Every foe is weak to, resists or is immune to each element (EL.AFF). Weak: double damage and a
//    longer status. Resists: half damage, a short status. Immune: half damage, no status. Guardians
//    and wardens shake statuses off twice as fast.
//  - Statuses on a foe: fire burns (a point every second for 3 s), frost freezes it solid (3 s),
//    shock stuns it and its armour stops working (2 s), poison hurts it slowly (a point every 1.5 s
//    for 6 s). One status at a time: the newest element wins (fire melts ice).
//  - What a foe is weak to is learned by hitting it with that element, or all at once with the
//    Lore Lens. The Field Notes show it.
// Statuses on the hero, pods, the boomerang, oils, the world and weather come in E2 and E3.
(function (HH) {
'use strict';
const EL = HH.elements = {};
const Gm = HH.game, IT = HH.items, G = HH.gfx;

EL.LIST = ['fire', 'frost', 'shock', 'poison'];
EL.TYPES = [null, 'fire', 'frost', 'shock', 'poison']; // the quiver, plain first
EL.NAME = { fire: 'FIRE', frost: 'FROST', shock: 'SHOCK', poison: 'POISON' };
EL.PAL = { fire: 'el_fire', frost: 'el_frost', shock: 'el_shock', poison: 'el_poison' };
EL.COL = { fire: 'o1', frost: 'b1', shock: 'y2', poison: 'p1' }; // text colours
EL.RGB = { fire: [1, 0.55, 0.2], frost: [0.55, 0.85, 1], shock: [1, 0.95, 0.45], poison: [0.75, 0.45, 1] };
EL.MAX = 10;
EL.PRICE = 50;
EL.DUR = { fire: 180, frost: 180, shock: 120, poison: 360 };
EL.TICK = { fire: 60, poison: 90 };
EL.SFX = { fire: 'burn', frost: 'freeze', shock: 'zap', poison: 'sick' };

// ---------- palettes ----------
Object.assign(G.PAL, {
  el_fire: ['', 'r3', 'o1', 'y1'], el_frost: ['', 'b3', 'b1', 'w'], el_shock: ['', 's5', 'y2', 'w'], el_poison: ['', 'p4', 'p2', 'l1'],
  poisoned: ['', 'p4', 'l2', 'p1'], frozen: ['', 'b3', 'n2', 'w'],
  // elemental Thornbows: the hood in their element's colour
  arch_fire: ['', 'r4', 'o2', 'y1'], arch_frost: ['', 'b4', 'b2', 'w'], arch_shock: ['', 's5', 'y2', 'w'], arch_poison: ['', 'p4', 'p2', 'l1'],
});

// ---------- what each foe makes of each element ----------
// W weak, R resists, I immune; anything unlisted is normal. Each warden is immune to the element of
// the charm it guards. Traps shrug everything off.
const A = (s) => Object.fromEntries(s.split(' ').map(x => x.split(':')).map(([e, v]) => [e, v]));
EL.AFF = {
  crab: A('shock:W frost:R'), tusk: A('fire:W'), lurk: A('frost:W fire:R'), bat: A('shock:W'), spid: A('fire:W poison:R'),
  seed: A('fire:W frost:R'), sleep: A('frost:W fire:R poison:I'), peek: A('shock:W fire:R'), blob: A('fire:W poison:I'),
  blobs: A('fire:W poison:I'), bone: A('fire:W frost:R poison:I'), kobold: A('poison:W'), gorgle: A('frost:W poison:R'),
  coilhead: A('shock:W poison:R'), coilseg: A('shock:W poison:R'), twin: A('frost:W fire:R'), twinhead: A('frost:W fire:R'),
  wailer: A('fire:W poison:I'), grasp: A('fire:W poison:I'), bulwark: A('shock:W poison:I'), gulper: A('shock:W frost:R'),
  wrap: A('fire:W poison:I'), wraith: A('fire:W poison:I'), snake: A('frost:W poison:I'), hexmage: A('frost:W shock:R'),
  cinder: A('frost:W fire:I'), tyrant: A('shock:W frost:R'), claw: A('shock:W frost:R'), devil: A('frost:W poison:I'),
  dstone: A('frost:W poison:I'), eyestalk: A('poison:W shock:R'), storm: A('frost:W shock:I'), sfeather: A('frost:W shock:I'),
  warden: A('frost:W fire:I poison:I'), gast: A('shock:W poison:I'),
  reedmaw: A('fire:W poison:I'), reedtongue: A('fire:W poison:I'), galebeak: A('frost:W shock:I'),
  brinehorn: A('shock:W frost:I'), cinderback: A('frost:W fire:I'), archer: A('fire:W'),
  dunecoil: A('poison:R'), // weak to the combos instead (76_dunecoil.js)
  // the champions (V1): as their foes, a little hardier
  kchief: A('poison:W frost:R'), tchief: A('fire:W poison:R'), bcapt: A('shock:W poison:I'), wmatron: A('fire:W poison:I'), wshade: A('fire:W poison:I'),
  gqueen: A('shock:W frost:R'), ehex: A('frost:W shock:R'),
  cragjaw: A('shock:W fire:R poison:I'), mirewhorl: A('frost:W shock:W poison:R'), lampwing: A('frost:W fire:I'),
};
// a foe's stance toward an element: 'W', 'N', 'R' or 'I'
EL.affOf = function (type, el, e) {
  const d = HH.ENEMIES[type];
  if (!d || d.trap) return 'I';
  if (e && e.el === el) return 'I'; // an elemental Thornbow shrugs off its own element
  return (EL.AFF[type] && EL.AFF[type][el]) || 'N';
};
EL.tough = (e) => !!(e.def.boss || e.def.warden || e.def.bossPart);

// ---------- what the hero knows of each foe ----------
const know = () => Gm.s.elKnow || (Gm.s.elKnow = {});
EL.knows = (type, el) => !!((know()[type] || 0) & (1 << EL.LIST.indexOf(el)));
EL.learn = function (type, el) { const k = know(); k[type] = (k[type] || 0) | (el ? 1 << EL.LIST.indexOf(el) : 15); };
// for the lens message: "WEAK TO FIRE. IMMUNE TO POISON."
EL.summary = function (type) {
  const by = { W: [], R: [], I: [] };
  for (const el of EL.LIST) { const a = EL.affOf(type, el); if (by[a]) by[a].push(EL.NAME[el]); }
  const out = [];
  if (by.W.length) out.push('WEAK TO ' + by.W.join(' AND ') + '.');
  if (by.I.length) out.push('IMMUNE TO ' + by.I.join(' AND ') + '.');
  else if (by.R.length && out.length < 1) out.push('RESISTS ' + by.R.join(' AND ') + '.');
  return out.join(' ');
};

// ---------- the quivers ----------
const ammo = () => Gm.s.ammo || (Gm.s.ammo = {});
EL.count = (el) => el ? (ammo()[el] || 0) : (Gm.s.arrows || 0);
EL.add = function (el, n) { const a = ammo(); a[el] = Math.min(EL.MAX, (a[el] || 0) + n); };
EL.hasAny = () => EL.LIST.some(el => EL.count(el) > 0);
EL.equipped = () => { const el = Gm.s.arrowEl; return el && EL.LIST.includes(el) ? el : null; };
EL.equip = function (el) { Gm.s.arrowEl = el || null; };

// goods: ten arrows of an element
EL.GOOD = {};
for (const el of EL.LIST) {
  const id = el + '_arrows';
  EL.GOOD[el] = id;
  IT.GOODS[id] = { name: '10 ' + EL.NAME[el] + ' ARROWS', icon: ['i_arrow', EL.PAL[el]] };
}
EL.goodEl = (id) => EL.LIST.find(el => EL.GOOD[el] === id) || null;
const give0 = IT.give;
IT.give = function (id) {
  const el = EL.goodEl(id);
  if (!el) return give0.call(this, id);
  EL.add(el, 10);
  HH.sfx && HH.sfx('item');
  return IT.GOODS[id].name;
};
// a full quiver turns the shopkeeper away
const buy0 = Gm.buy;
Gm.buy = function (pk) {
  const el = pk && EL.goodEl(pk.item);
  if (el && EL.count(el) >= EL.MAX) {
    if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('YOUR QUIVER HOLDS NO MORE ' + EL.NAME[el] + ' ARROWS.', { wait: false, hold: 70 }); }
    pk.noFunds = 30; return;
  }
  buy0.call(this, pk);
  if (el && pk.dead && !Gm.s.flags.elTold) {
    Gm.s.flags.elTold = 1;
    Gm.after(64, () => Gm.say('HOLD ' + (HH.input.usingKeys() ? HH.input.keysFor('B') : 'B') + ' ON THE BOW, THEN LEFT AND RIGHT CHOOSE YOUR ARROWS.', { wait: false, hold: 200 }));
  }
};

// Which town sells which element. Quests 1 and 2: Saltmere frost, Cragwell fire and shock, Palmrest
// poison. Custom Quest deals the four out from the seed, in the same shape.
EL.townEls = function (Q) {
  Q = Q || Gm.Q;
  if (!Q || !Q.custom) return { saltmere: ['frost'], cragwell: ['fire', 'shock'], palmrest: ['poison'] };
  let h = 2166136261;
  for (const ch of String(Q.id || '') + '|' + String(Q.seed || Q.code || '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r = HH.rng(h), deck = EL.LIST.slice();
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return { saltmere: [deck[0]], cragwell: [deck[1], deck[2]], palmrest: [deck[3]] };
};
if (HH.towns && HH.towns.stock) {
  const stock0 = HH.towns.stock;
  HH.towns.stock = function (town) {
    const st = stock0.call(this, town);
    if (!Gm.s.items.bow) return st;
    return st.concat((EL.townEls()[town] || []).map(el => [EL.GOOD[el], EL.PRICE]));
  };
}

// ---------- firing ----------
EL.ARROW_SPR = 'arrow';
EL.arrowGlow = function (ox, oy, api, base) {
  const c = EL.RGB[this.el];
  api.D('glow', this.x + 8 + ox, this.y + 8 + oy, { add: 1, sx: 0.4, sy: 0.4, r: c[0], g: c[1], b: c[2], a: 0.75 });
  base();
};
EL.fire = function (p, G2, s, el) {
  if (G2.ents.some(e => e.itemKind === 'arrow' && !e.dead)) return;
  if (!(EL.count(el) > 0)) { HH.sfx && HH.sfx('error'); return; }
  ammo()[el]--;
  const [dx, dy] = HH.DIRS[p.dir];
  const tier = s.items.arrows || 1;
  G2.spawn(new HH.Projectile(p.x + dx * 10, p.y + dy * 10, dx * 4, dy * 4, {
    owner: 'player', hits: true, dmg: tier > 1 ? 4 : 2, spr: 'arrow', pal: EL.PAL[el], kind: 'arrow', itemKind: 'arrow', glass: tier > 1, el,
    hdDraw: EL.arrowGlow,
    onWall() { HH.spark(this.x, this.y); }, onEnd() { if (this.t < 60) HH.spark(this.x, this.y); },
  }));
  HH.sfx && HH.sfx('arrow');
  p.state = 'busy'; p.timer = 8; p.useT = 8;
  if (EL.count(el) === 0) {
    EL.equip(null);
    Gm.say('OUT OF ' + EL.NAME[el] + ' ARROWS. BACK TO PLAIN ONES.', { wait: false, hold: 90 });
  }
};
// shoot whatever is on the bow (only with the bow in the B slot: the arrows stay on it while another item is used)
EL.shoot = function (p) {
  const s = Gm.s, el = EL.equipped();
  if (el && !Gm.sg && s.bSel === 'bow') return EL.fire(p, Gm, s, el);
  return useB0.call(IT, p);
};
// The item swap: holding B for a moment stops play and opens the swap (94_elements_ui.js): up and
// down step through the B items, left and right through the bow's arrows. A tap of B still uses the
// item, on release. It only waits for the release when there is something to swap to (two B items,
// or elemental arrows for the bow); otherwise B acts at once, as it always has.
EL.HOLD = 20; // frames B is held before the swap panel opens (a third of a second); a shorter press uses the item
const useB0 = IT.useB;
EL.bItems = () => IT.BSLOTS.filter(id => id && IT.owned(id));
EL.canSwap = () => EL.bItems().length > 1 || (IT.owned('bow') && EL.hasAny());
IT.useB = function (p) {
  if (p.state !== 'walk' || Gm.sg || !EL.canSwap()) return EL.shoot(p);
  Gm.bHold = { t: 0 };
};
const pupd0 = HH.Player.prototype.update;
HH.Player.prototype.update = function () {
  pupd0.call(this);
  const h = Gm.bHold;
  if (!h || this !== Gm.player) return;
  if (HH.input.held.B) {
    if (++h.t >= EL.HOLD && HH.states.bswap) { Gm.bHold = null; HH.setState('bswap'); }
    return;
  }
  Gm.bHold = null;
  if (this.state === 'walk') EL.shoot(this);
};

// ---------- the HUD count shows the arrow on the bow ----------
Gm.drawArrowCount = function (ctx, x, y) {
  const s = Gm.s, el = EL.equipped(), k = EL.count(el), n = String(k), col = k > 0 ? 'w' : 'r2', tip = el ? EL.COL[el] : 'y2';
  G.fillRect(ctx, x + 1, y, 1, 1, tip); G.fillRect(ctx, x, y + 1, 3, 1, tip); // head
  G.fillRect(ctx, x + 1, y + 2, 1, 4, 'y2'); // shaft
  G.fillRect(ctx, x, y + 5, 1, 2, tip); G.fillRect(ctx, x + 2, y + 5, 1, 2, tip); // fletching
  G.text(ctx, n, x + 5, y, col);
  return 5 + G.textW(n);
};
Gm.drawAmmo = function (ctx, x) {
  if (Gm.s.bSel !== 'bow') return;
  const w = 5 + G.textW(String(EL.count(EL.equipped())));
  Gm.drawArrowCount(ctx, Math.round(x + 11 - w / 2), 47);
};

// ---------- statuses on foes ----------
const En = HH.Enemy.prototype;
// shock: a stunned foe's armour stops working (not a guardian's or a warden's: their rules hold)
En.armourDown = function () { return !!(this.elSt && this.elSt.el === 'shock' && !EL.tough(this)); };
EL.inflict = function (e, el, a) {
  let t = EL.DUR[el] * (a === 'W' ? 1.5 : a === 'R' ? 0.5 : 1);
  if (EL.tough(e)) t *= 0.5;
  // the charm wearer's elements would go here for the hero (E2); a foe only holds one at a time
  e.elSt = { el, t: Math.round(t), n: 0 };
  if (!e.elFx || e.elFx.dead) e.elFx = Gm.spawn(new StatusFx(e));
  HH.sfx && HH.sfx(EL.SFX[el]);
};
EL.tick = function (e, n) {
  if (e.dead || !e.hittable()) return;
  e.hp -= n; e.elFlash = 6;
  HH.sfx && HH.sfx('hit');
  if (e.hp <= 0) { e.hp = 0; e.die(); }
};
const hit0 = En.hit;
En.hit = function (dmg, dx, dy, src, srcEnt) {
  const el = srcEnt && srcEnt.owner === 'player' && srcEnt.el;
  if (!el) {
    // a strike shatters the ice: one more point of damage, and the foe is free
    const st = this.elSt, r = hit0.call(this, dmg + (st && st.el === 'frost' && this.hittable() && !(this.inv > 0) ? 1 : 0), dx, dy, src, srcEnt);
    if (st && st.el === 'frost' && r === 'hit') { this.elSt = null; HH.spark && HH.spark(this.x, this.y); HH.sfx && HH.sfx('freeze'); }
    return r;
  }
  const a = EL.affOf(this.type, el, this);
  const d = a === 'W' ? dmg * 2 : a === 'N' ? dmg : Math.max(1, Math.ceil(dmg / 2));
  const r = hit0.call(this, d, dx, dy, src, srcEnt);
  if (r !== 'ignore') EL.learn(this.type, el);
  if (r === 'hit' && !this.dead && a !== 'I') EL.inflict(this, el, a);
  if (r === 'hit' && a === 'I') HH.spark && HH.spark(this.x, this.y);
  return r;
};
const upd0 = En.update;
En.update = function () {
  if (this.elFlash > 0) this.elFlash--;
  const st = this.elSt;
  if (!st || this.dead || this.spawnT > 0) return upd0.call(this);
  st.n++;
  if (EL.TICK[st.el] && st.n % EL.TICK[st.el] === 0) { EL.tick(this, 1); if (this.dead) return; }
  if (--st.t <= 0) { this.elSt = null; return upd0.call(this); }
  if (st.el === 'frost' || st.el === 'shock') {
    // held fast: no moving and no harm by touch (a knock still slides it)
    const mine = !(this.stun > 0);
    if (mine) this.stun = 2;
    upd0.call(this);
    if (mine && this.stun === 1) this.stun = 0;
    return;
  }
  return upd0.call(this);
};
// a tint while poisoned or frozen, a white blink on each burn or poison tick (sprite-drawn foes)
const draw0 = En.draw;
En.draw = function (ctx, ox, oy) {
  const st = this.elSt, tint = this.elFlash > 0 ? 'flash1' : st && st.el === 'frost' ? 'frozen' : st && st.el === 'poison' && ((st.n >> 3) & 1) ? 'poisoned' : null;
  if (!tint || this.inv > 0) return draw0.call(this, ctx, ox, oy);
  const p = this.pal; this.pal = tint;
  try { draw0.call(this, ctx, ox, oy); } finally { this.pal = p; }
};

// what each status looks like on a foe: flames, ice shards, sparks or bubbles about its body
class StatusFx extends HH.Ent {
  constructor(target) { super(target.x, target.y); this.target = target; this.drawAbove = true; this.itemKind = 'elfx'; }
  update() {
    this.t++;
    const e = this.target;
    if (e.dead || !e.elSt || Gm.ents.indexOf(e) < 0) { this.dead = true; return; }
    this.x = e.x; this.y = e.y;
  }
  parts() {
    const e = this.target, st = e.elSt, b = e.box(), t = this.t, out = [];
    if (!st || e.hidden) return out;
    const lift = e.air || 0, big = b.w > 24;
    if (st.el === 'fire') {
      const n = big ? 3 : 2;
      for (let k = 0; k < n; k++) out.push(['stflame' + (((t >> 3) + k) & 1), b.x + (k + 0.5) * b.w / n - 4, b.y - 5 - lift - ((t + k * 5) % 10 < 5 ? 1 : 0)]);
    } else if (st.el === 'frost') {
      for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push(['stice', b.x - 3 + fx * (b.w - 2), b.y - 3 - lift + fy * (b.h - 2)]);
    } else if (st.el === 'shock') {
      const j = (t >> 2) & 1;
      out.push(['stzap' + j, b.x - 5, b.y - lift + (j ? 2 : -1)], ['stzap' + (1 - j), b.x + b.w - 3, b.y - lift + (j ? -1 : 3)]);
    } else if (st.el === 'poison') {
      for (let k = 0; k < (big ? 3 : 2); k++) { const ph = (t + k * 17) % 34; out.push(['stbub', b.x + 2 + k * (b.w - 6) / (big ? 2 : 1), b.y - lift - ph / 3]); }
    }
    return out;
  }
  draw(ctx, ox, oy) {
    const st = this.target.elSt; if (!st) return;
    const pal = EL.PAL[st.el];
    // blinks as it wears off
    if (st.t < 40 && (st.t & 4)) return;
    for (const [nm, x, y] of this.parts()) G.draw(ctx, nm, Math.round(x + ox), Math.round(y + oy), pal);
  }
  // Modern and Ultra: a soft glow of the element behind the same pieces
  hdDraw(ox, oy, api, base) {
    const e = this.target, st = e.elSt; if (!st || e.hidden) return;
    const c = EL.RGB[st.el], b = e.box(), s = Math.max(b.w, b.h) / 26;
    api.D('glow', b.x + b.w / 2 + ox, b.y + b.h / 2 - (e.air || 0) + oy, { add: 1, sx: s, sy: s, r: c[0], g: c[1], b: c[2], a: 0.35 + 0.1 * Math.sin(this.t * 0.3) });
    base();
  }
}
EL.StatusFx = StatusFx;

// ---------- elemental Thornbows (Quest 2 and Custom Quest; Quest 1's stay plain) ----------
EL.BIOME_EL = { volcano: 'fire', lake: 'frost', highland: 'shock', summit: 'shock', swamp: 'poison', desert: 'poison' };
EL.archerEl = function (room) {
  const Q = Gm.Q;
  if (!Q || Q.id === 'q1' || !room || room.kind !== 'ow') return null;
  const b = room.screen && room.screen.biome;
  return EL.BIOME_EL[b] || null;
};
const spawned0 = Gm.onSpawnEnemy;
Gm.onSpawnEnemy = function (e, room) {
  if (spawned0) spawned0.call(this, e, room);
  if (e.type !== 'archer') return;
  const el = EL.archerEl(room);
  if (el) { e.el = el; e.pal = 'arch_' + el; }
};
// their arrows carry the element's colour (what it does to the hero comes with E2)
EL.foeArrow = (e) => e.el ? { pal: EL.PAL[e.el], el: e.el, hdDraw: EL.arrowGlow } : {};
// and they drop their own arrows
HH.PICK && EL.LIST.forEach(el => { HH.PICK['arrows_' + el] = { spr: 'i_arrow', pal: EL.PAL[el] }; });
const killed0 = Gm.onEnemyKilled;
Gm.onEnemyKilled = function (e) {
  const n0 = Gm.ents.length;
  killed0.call(this, e);
  if (e.type !== 'archer' || !e.el) return;
  for (let i = n0; i < Gm.ents.length; i++) { const pk = Gm.ents[i]; if (pk instanceof HH.Pickup && pk.kind === 'arrows') pk.kind = 'arrows_' + e.el; }
};
const collect0 = Gm.collect;
Gm.collect = function (pk) {
  const el = pk && typeof pk.kind === 'string' && pk.kind.startsWith('arrows_') ? pk.kind.slice(7) : null;
  if (!el || !EL.LIST.includes(el)) return collect0.call(this, pk);
  pk.dead = true;
  EL.add(el, 3);
  HH.sfx && HH.sfx('item');
};

// ---------- sounds ----------
if (HH.audio && HH.audio.sfx) Object.assign(HH.audio.sfx, {
  burn:   [['n', 0.6, 1.6, 0.25, 0.28], ['p25', 220, 520, 0.18, 0.12]],
  freeze: [['p12', 2200, 3400, 0.08, 0.12], ['m', 3, 3, 0.05, 0.18, 0.06], ['p12', 3000, 2600, 0.12, 0.1, 0.1]],
  zap:    [['m', 1.2, 3, 0.12, 0.28], ['p12', 900, 2400, 0.06, 0.12], ['p12', 2400, 700, 0.06, 0.1, 0.07]],
  sick:   [['t', 300, 150, 0.12, 0.3], ['t', 260, 120, 0.14, 0.25, 0.12], ['p25', 180, 160, 0.1, 0.08, 0.06]],
});

// ---------- Classic art: element marks and status pieces ----------
const P = (n, f, w, h) => G.defPaint(n, f, w || 8, h || 8);
// element marks, 8x8: a flame, a snowflake, a bolt, a drop
P('elg_fire', (p) => { p.ell(4, 5, 2.6, 2.6, 2); p.px(4, 1, 2); p.rect(3, 2, 2, 2, 2); p.px(5, 1, 2); p.ell(4, 5.6, 1.3, 1.5, 3); p.outline(1); });
P('elg_frost', (p) => { p.line(4, 0, 4, 7, 2); p.line(1, 2, 7, 6, 2); p.line(1, 6, 7, 2, 2); p.px(4, 4, 3); p.px(3, 1, 3); p.px(5, 1, 3); p.px(3, 6, 3); p.px(5, 6, 3); });
P('elg_shock', (p) => { p.line(5, 0, 2, 4, 2); p.line(2, 4, 6, 3, 2); p.line(6, 3, 3, 7, 2); p.px(4, 1, 3); p.px(4, 5, 3); p.outline(1); });
P('elg_poison', (p) => { p.ell(4, 5, 2.6, 2.4, 2); p.line(4, 1, 4, 3, 2); p.px(3, 2, 2); p.px(5, 2, 2); p.px(3, 4, 3); p.outline(1); });
// on a foe: flickering flames, ice shards, sparks and bubbles
P('stflame0', (p) => { p.ell(4, 5.5, 2.5, 2.4, 2); p.line(4, 1, 4, 4, 2); p.px(3, 2, 2); p.ell(4, 6, 1.2, 1.4, 3); p.outline(1); });
P('stflame1', (p) => { p.ell(4, 5.5, 2.3, 2.4, 2); p.line(5, 0, 4, 4, 2); p.px(3, 3, 2); p.ell(4, 6, 1.1, 1.3, 3); p.outline(1); });
P('stice', (p) => { p.line(1, 6, 4, 0, 2); p.line(2, 7, 6, 1, 2); p.line(4, 0, 6, 1, 3); p.px(3, 3, 3); p.px(5, 4, 2); p.outline(1); });
P('stzap0', (p) => { p.line(4, 0, 1, 3, 2); p.line(1, 3, 6, 4, 2); p.line(6, 4, 3, 7, 3); });
P('stzap1', (p) => { p.line(3, 0, 6, 3, 2); p.line(6, 3, 1, 4, 2); p.line(1, 4, 4, 7, 3); });
P('stbub', (p) => { p.disc(4, 4, 2.6, 2); p.disc(4, 4, 1.4, 0); p.px(3, 3, 3); p.outline(1); });

})(globalThis.HH = globalThis.HH || {});

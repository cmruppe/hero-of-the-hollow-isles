// Cave interiors: gifts, shops, healers, caches, gamblers, hint givers, tolls, choices and warp stairs.
(function (HH) {
'use strict';
const Gm = HH.game;

const CAVE_ROWS = [
  'RRRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRR',
  'RR............RR',
  'RR............RR',
  'RR..Z..ZZ..Z..RR',
  'RR............RR',
  'RR............RR',
  'RR............RR',
  'RR............RR',
  'RRRRRRR..RRRRRRR',
  'RRRRRRR..RRRRRRR',
];
const ITEM_Y = 96;
const SLOTS = { 1: [120], 2: [88, 152], 3: [72, 120, 168] };

class Npc extends HH.Ent {
  constructor(x, y, spr, pal) { super(x, y); this.spr = spr; this.pal = pal; }
  update() { this.t++; }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, this.spr + ((this.t >> 4) & 1), this.x + ox, this.y + oy, this.pal); }
}
class Fire extends HH.Ent {
  update() { this.t++; }
  draw(ctx, ox, oy) { HH.gfx.draw(ctx, 'flame' + ((this.t >> 3) & 1), this.x + ox, this.y + oy, 'fire'); }
}
HH.Npc = Npc;

Gm.caveDef = (ref) => Gm.Q.caves && Gm.Q.caves[ref];

// Enter a cave from an overworld door.
Gm.enterCave = function (door) {
  const def = Gm.caveDef(door.ref);
  if (!def) return;
  const ret = { sx: Gm.sx, sy: Gm.sy, x: door.x * 16, y: (door.y + 1) * 16 };
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  HH.sfx && HH.sfx('stairs');
  Gm.fade(() => Gm.openCave(def, ret));
};

Gm.openCave = function (def, ret) {
  const s = Gm.s;
  const room = new HH.world.Room(CAVE_ROWS, HH.gfx.BIOMES.cave, { kind: 'cave', cave: def });
  room.edgeSolid = false;
  Gm.area = 'cave';
  Gm.cave = { def, ret };
  Gm.msg = null;
  const p = Gm.player;
  p.x = 120; p.y = 144; p.dir = 'up'; p.state = 'walk'; p.kb = null;
  Gm.enterRoom(room);
  if (HH.options.autosave && HH.saves) HH.saves.autosave();
  fillCave(def);
  if (!Gm.ents.some(e => e instanceof Npc)) clearBlockers();
};

Gm.exitCave = function (toWarp) {
  const c = Gm.cave;
  if (!c) return;
  const ret = toWarp || c.ret;
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  Gm.fade(() => {
    Gm.cave = null; Gm.msg = null;
    Gm.area = 'ow'; Gm.sx = ret.sx; Gm.sy = ret.sy;
    const p = Gm.player;
    p.x = ret.x; p.y = ret.y; p.dir = 'down'; p.state = 'walk';
    Gm.enterRoom(Gm.makeRoom(ret.sx, ret.sy));
    if (toWarp) Gm.placePlayerSafe();
  });
};

const got = (def) => !!Gm.s.got['cave:' + def.id];
// remembers what the cave gave (an item id), or 1 when there was no item
const setGot = (def, item) => { Gm.s.got['cave:' + def.id] = item || 1; };
const npcFor = (def) => {
  const shop = { shop: 1, tonic: 1, bombup: 1 }[def.type];
  if (def.type === 'gamble') return new Npc(120, 64, 'trader', 'purple');
  return shop ? new Npc(120, 64, 'trader', 'npc2') : new Npc(120, 64, 'hermit', def.pal || 'npc');
};
const fires = () => { Gm.spawn(new Fire(64, 64)); Gm.spawn(new Fire(176, 64)); };
// The solid tiles in row 4 stand under the keeper and the two fires. A cave without a keeper
// clears them, so nothing invisible ever blocks the way.
const clearBlockers = () => { for (let x = 0; x < 16; x++) if (Gm.room.get(x, 4) === 'Z') Gm.room.set(x, 4, '.'); };

// What a keeper says when you come back after taking their gift. Original lines.
const REMEMBER = {
  sword1: 'BACK AGAIN? THAT BLADE HAS A FEW NICKS NOW. GOOD. A CLEAN BLADE IS AN UNUSED ONE.',
  sword2: 'IRONWOOD BENDS BUT NEVER BREAKS. THE DEEPER YOU GO, THE MORE YOU WILL NEED THAT.',
  sword3: 'THE STAR STILL BURNS IN THAT BLADE. IT WAITED A LONG TIME FOR YOUR HAND.',
  satchel: 'HOW IS THE SATCHEL? LISTEN FOR WALLS THAT SOUND HOLLOW, AND STAND WELL BACK.',
  letter: 'DID THE HEALERS READ MY LETTER? THEY NEVER WRITE BACK, BUT THEY ALWAYS SELL.',
  container: 'THAT HEARTSTONE BEATS STRONGER IN YOU THAN IT EVER DID ON MY SHELF.',
};
const MONEY_AGAIN = [
  'NOTHING LEFT IN THE STASH BUT DUST. THE FIRE IS STILL WARM, THOUGH.',
  'SPENT IT ALREADY? SHELLS ARE FOR SPENDING. HOARDING IS FOR CRABS.',
  'YOU AGAIN. THE STASH IS GONE, BUT I KEEP YOUR SECRET ALL THE SAME.',
];
const pickOf = (id, list) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return list[Math.abs(h) % list.length]; };
function remember(def) {
  const v = Gm.s.got['cave:' + def.id], T = def.type;
  if (T === 'money') return pickOf(def.id, MONEY_AGAIN);
  if (T === 'toll') return 'YOUR TOLL IS PAID. THE MASON THANKS YOU. THE WALL DOES NOT.';
  if (T === 'choice') return typeof v === 'string' ? 'YOU CHOSE THE ' + HH.items.name(v) + '. THE OTHER WENT BACK TO THE SEA. I HOPE YOU CHOSE WELL.' : 'ONE GIFT ONLY, AND YOU HAVE IT. MAY IT SERVE YOU.';
  const item = typeof v === 'string' ? v : def.item;
  return REMEMBER[item] || 'I HAVE NOTHING LEFT TO GIVE, BUT YOU ARE ALWAYS WELCOME BY THE FIRE.';
}
HH.caveRemember = remember; // for tests
const say = (t) => Gm.say(t, { wait: false, lock: true });
const ware = (x, item, price, extra) => Gm.spawn(new HH.Pickup(x - 8, ITEM_Y, 'shell', Object.assign({ item, timed: false, fixed: true, price: true, shop: { price } }, extra || {})));

function owns(item) {
  const s = Gm.s;
  const [base, t] = HH.items.split(item);
  if (item === 'tonic1' || item === 'tonic2') return s.potion >= 2;
  if (item === 'bombs4') return s.bombs >= s.maxBombs && !!s.items.bombs;
  if (!HH.items.DEF[base]) return false;
  return (s.items[base] || 0) >= (t || 1);
}

function fillCave(def) {
  const s = Gm.s;
  const T = def.type;
  Gm.spawn(npcFor(def)); fires();
  // one-shot caves that are used up: the keeper is still home and remembers you
  if ((T === 'money' || T === 'toll' || T === 'choice' || T === 'gift') && got(def)) { say(remember(def)); return; }
  if (T === 'errand') { if (HH.errands) HH.errands.visit(def); return; }
  if (T === 'game') { if (HH.sidegames) HH.sidegames.visit(def); return; }
  if (T === 'gift') {
    if (def.need && def.need.item && !s.items[def.need.item]) { say(def.refuseItem || def.refuse || def.text); return; }
    const need = def.need && def.need.hearts && s.maxHp < def.need.hearts * 16;
    if (need) { say(def.refuse || def.text); return; }
    say(def.text);
    ware(120, def.item, 0, { oneShot: true });
  } else if (T === 'shop' || T === 'bombup' || T === 'tonic') {
    if (T === 'tonic' && !s.items.letter) { say('NO LETTER, NO TONIC. THE HERMIT OF THE WEST WOODS CAN VOUCH FOR YOU.'); return; }
    say(def.text);
    // shops sell arrows by the bundle of 10
    const stock0 = T === 'bombup' ? null : def.stock.map(([it, pr]) => it === 'arrows1' ? ['arrows10', Math.max(25, Math.round(pr * 3 / 8))] : [it, pr]);
    if (T === 'bombup' && got(def)) { say('THAT WAS THE LAST BIG SATCHEL I HAD. MIND THE EXTRA WEIGHT ON THE STAIRS.'); return; }
    const stock = T === 'bombup' ? (got(def) ? [] : [['bombup', def.price]]) : stock0.filter(([it]) => !owns(it) || it === 'bombs4' || it === 'arrows10' || it.startsWith('tonic'));
    const xs = SLOTS[Math.max(1, stock.length)] || SLOTS[3];
    stock.forEach(([it, price], i) => ware(xs[i], it, price, { oneShot: T === 'bombup' }));
  } else if (T === 'money') {
    say(def.text + ' (+' + def.amount + ')');
    s.shells = Math.min(999, s.shells + def.amount); setGot(def);
    HH.sfx && HH.sfx('fill');
  } else if (T === 'toll') {
    const pay = Math.min(s.shells, def.amount);
    s.shells -= pay; setGot(def);
    say(def.text);
  } else if (T === 'gamble') {
    say(def.text);
    SLOTS[3].forEach(x => ware(x, 'shell', 10, { gamble: true }));
  } else if (T === 'hint' && !s.items.lens && HH.lore) {
    // the first hint cave visited hands over the Lore Lens
    say(HH.lore.LENS_GIFT);
    ware(120, 'lens', 0, {});
  } else if (T === 'hint') {
    // a guide hint names the lowest-numbered vault not yet finished
    if (def.guide) {
      const n = Object.keys(def.guide).map(Number).sort((a, b) => a - b).find(k => !Gm.s.flags['done:' + k]);
      say(n ? def.guide[n] : def.text);
    } else say(def.text);
  } else if (T === 'hintpay') {
    say(def.text);
    def.prices.forEach((pr, i) => ware(SLOTS[3][i], 'shell', pr, { hint: def.hints[i] }));
  } else if (T === 'choice') {
    say(def.text);
    const xs = SLOTS[def.stock.length];
    def.stock.forEach(([it], i) => ware(xs[i], it, 0, { oneShot: true }));
  } else if (T === 'warp') {
    say(def.text);
    // Stairs lead only to warp caves already found on foot.
    Gm.s.flags['warp:' + def.id] = 1;
    const others = (Gm.Q.warps || []).filter(id => id !== def.id && Gm.s.flags['warp:' + id]);
    if (!others.length) Gm.say('THE OLD STAIRS RUN BENEATH THE SEA, BUT YOU KNOW NO OTHER WAY OUT OF THEM YET.', { wait: false, hold: 150 });
    const cols = [4, 7, 11];
    Gm.cave.stairs = {};
    others.slice(0, 3).forEach((id, i) => { Gm.room.set(cols[i], 7, 's'); Gm.cave.stairs[cols[i] + ',7'] = id; });
  }
}

// Touching a ware buys or takes it.
Gm.buy = function (pk) {
  const s = Gm.s, def = Gm.cave.def;
  const price = pk.shop.price || 0;
  if (s.shells < price) { if (!pk.noFunds) { HH.sfx && HH.sfx('error'); Gm.say('NOT ENOUGH SHELLS.', { wait: false, hold: 60 }); } pk.noFunds = 30; return; }
  s.shells -= price;
  if (pk.gamble) {
    const r = HH.grand();
    const win = r < 0.1 ? 50 : r < 0.4 ? 20 : r < 0.8 ? -10 : -40;
    s.shells = Math.max(0, Math.min(999, s.shells + 10 + win));
    Gm.say(win > 0 ? 'THE SEA GIVES. YOU WIN ' + win + ' SHELLS.' : 'THE SEA TAKES. YOU LOSE ' + (-win) + ' SHELLS.', { wait: false });
    HH.sfx && HH.sfx(win > 0 ? 'fill' : 'error');
    for (const e of Gm.ents) if (e.shop) e.dead = true;
    return;
  }
  if (pk.hint) { Gm.say(pk.hint, { wait: false, lock: true }); HH.sfx && HH.sfx('item'); return; }
  pk.dead = true;
  const name = HH.items.give(pk.item);
  Gm.player.holdUp(pk.item, 60);
  if (pk.oneShot) {
    // the gift is taken; any other choices vanish, but the keeper and the fires stay
    setGot(def, pk.item);
    for (const e of Gm.ents) if (e.shop && e !== pk && !e.dead) { e.dead = true; HH.puff(e.x, e.y); }
  }
  Gm.say(name + (price ? ' FOR ' + price + ' SHELLS.' : '.'), { wait: false, hold: 120 });
};

Gm.areaTick = function () {
  if (Gm.area !== 'cave' || !Gm.cave || Gm.transition) return;
  const p = Gm.player;
  if (p.y >= 150 && p.dir === 'down' && p.state === 'walk') { Gm.exitCave(); return; }
  if (Gm.msgLock()) return;
  const hb = p.hitbox();
  for (const e of Gm.ents) {
    if (!e.shop || e.dead) continue;
    if (e.noFunds > 0) { e.noFunds--; continue; }
    if (p.state === 'walk' && HH.overlap(hb, e.box())) { Gm.buy(e); break; }
  }
};
Gm.areaTrigger = function (trig, tx, ty) {
  if (Gm.area === 'cave' && Gm.cave && Gm.cave.stairs) {
    const id = Gm.cave.stairs[tx + ',' + ty];
    if (!id) return;
    const def = Gm.caveDef(id);
    const door = (Gm.ow.get(def.at[0], def.at[1]).info.doors || []).find(d => d.ref === id);
    HH.sfx && HH.sfx('stairs');
    Gm.exitCave({ sx: def.at[0], sy: def.at[1], x: door ? door.x * 16 : 120, y: door ? (door.y + 1) * 16 : 96 });
  }
};
Gm.areaExtras = function (ctx, hy) {
  if (Gm.area !== 'cave') return;
  for (const e of Gm.ents) {
    if (!e.shop || e.dead) continue;
    const pr = e.shop.price;
    if (pr) HH.gfx.textC(ctx, String(pr), e.x + 8, e.y + hy + 20, 'w');
    else if (e.oneShot && Gm.cave.def.type === 'choice') HH.gfx.textC(ctx, 'FREE', e.x + 8, e.y + hy + 20, 'g1');
  }
  if (Gm.cave.def.type === 'shop' || Gm.cave.def.type === 'gamble' || Gm.cave.def.type === 'hintpay' || Gm.cave.def.type === 'tonic' || Gm.cave.def.type === 'bombup') {
    // the shell-X key: only beside a row of priced wares, and only when the row leaves it room
    const row = Gm.ents.filter(e => e.shop && !e.dead && e.shop.price && !e.offRow);
    if (row.length && row.every(e => e.x >= 56)) { HH.gfx.draw(ctx, 'shell', 34, hy + ITEM_Y + 1, 'shell'); HH.gfx.text(ctx, 'X', 48, hy + ITEM_Y + 5, 'w'); }
  }
};
// The ware sprites: gamble and hint piles show a shell; others their item icon.
const pdraw = HH.Pickup.prototype.draw;
HH.Pickup.prototype.draw = function (ctx, ox, oy) {
  if (this.shop && (this.gamble || this.hint)) { HH.gfx.draw(ctx, 'shell', this.x + ox, this.y + oy, 'shell'); return; }
  pdraw.call(this, ctx, ox, oy);
};

// Cave respawn: dying in a cave returns you to the overworld door.
const respawn0 = Gm.respawn;
Gm.respawn = function () {
  if (Gm.area === 'cave' && Gm.cave) {
    const r = Gm.cave.ret; Gm.cave = null;
    Gm.s.hp = Math.min(Gm.s.maxHp, 48);
    Gm.area = 'ow'; Gm.sx = r.sx; Gm.sy = r.sy;
    Gm.player = new HH.Player(r.x, r.y);
    Gm.enterRoom(Gm.makeRoom(r.sx, r.sy));
    return;
  }
  respawn0();
};

})(globalThis.HH = globalThis.HH || {});

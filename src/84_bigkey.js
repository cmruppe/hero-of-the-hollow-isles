// Big keys, mini-boss rooms and big chests in the vaults (V1; where they go: 69_minis.js).
//  - A mini-boss room seals like any shut room; once its foes are all down (a split Wraith Matron
//    included) the mini-boss stays beaten (s.flags 'mini:<n>:<x,y>') and the big key appears.
//  - The big key (s.flags 'bk:<n>') opens the guardian's gold door and the big chest in the cellar.
//    Old saves: a vault whose cellar item is taken, or whose guardian or shard is done, has it already.
//  - The HUD shows it beside the key count; the compass marks the mini-boss room until it falls.
(function (HH) {
'use strict';
const Gm = HH.game, D = HH.dungeon, G = HH.gfx, IT = HH.items;
if (!D) return;
const BK = HH.bigkey = {};

BK.has = function (n) {
  const s = Gm.s;
  if (!s) return false;
  if (s.flags['bk:' + n] || s.flags['done:' + n]) return true;
  for (const k in s.got) if (k.startsWith('vi:' + n + ':cellar:')) return true;
  const def = Gm.Q && Gm.Q.vaults && Gm.Q.vaults[n];
  const bossKey = def && Object.keys(def.rooms).find(k => def.rooms[k].boss);
  return !!(bossKey && s.flags['boss:' + n + ':' + bossKey]);
};
BK.miniKey = (def) => Object.keys(def.rooms).find(k => def.rooms[k].mini) || null;
BK.beaten = (n, k) => !!(Gm.s && Gm.s.flags['mini:' + n + ':' + k]);

// ---------- the gold door ----------
BK.told = 0;
D.tryBig = function (dir) {
  const n = Gm.vault.n;
  if (BK.has(n)) { D.openDoor(dir, true); HH.sfx && HH.sfx('unlock'); HH.spark && HH.spark(Gm.player.x, Gm.player.y - 8); return; }
  if (HH.frame - BK.told < 150 || Gm.msg) return;
  BK.told = HH.frame;
  HH.sfx && HH.sfx('error');
  Gm.say('A GOLD DOOR WITH A GREAT LOCK. IT WANTS THIS VAULT\'S BIG KEY.', { wait: false, hold: 130 });
};

// ---------- the mini-boss room ----------
// a second free spot near the middle (the room's own prize may take the first)
D.itemSpot2 = function (room) {
  const [ax, ay] = D.itemSpot(room);
  let best = [ax + 2, ay], bd = 1e9;
  for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) {
    if (room.get(tx, ty) !== '_' || (Math.abs(tx - ax) < 2 && Math.abs(ty - ay) < 2)) continue;
    const d = Math.abs(tx - 7.5) * 2 + Math.abs(ty - 5) * 3;
    if (d < bd) { bd = d; best = [tx, ty]; }
  }
  return best;
};
BK.spawnKey = function (room) {
  const [tx, ty] = D.itemSpot2(room);
  Gm.spawn(new HH.Pickup(tx * 16, ty * 16, 'item', { timed: false, fixed: true, vaultItem: 'bigkey', tag: 'bk', item: 'bigkey' }));
};
const setup0 = D.setupRoom;
D.setupRoom = function (room) {
  setup0.apply(this, arguments);
  const rdef = room.rdef, k = D.key(room);
  if (rdef.mini && BK.beaten(room.n, room.rx + ',' + room.ry) && !BK.has(room.n) && !Gm.s.got['vi:' + k + ':bk']) BK.spawnKey(room);
};
const tick0 = Gm.areaTick;
Gm.areaTick = function () {
  if (tick0) tick0();
  if (Gm.area !== 'dungeon' || !Gm.vault || !Gm.room || Gm.room.kind !== 'dungeon' || Gm.transition || Gm.scroll) return;
  const room = Gm.room, rdef = room.rdef, rk = room.rx + ',' + room.ry;
  if (!rdef.mini || BK.beaten(room.n, rk) || !Gm.vault.cleared[D.key(room)]) return;
  Gm.s.flags['mini:' + room.n + ':' + rk] = 1;
  if (!BK.has(room.n)) Gm.after(30, () => { if (Gm.room === room) { BK.spawnKey(room); HH.sfx && HH.sfx('secret'); } });
};
const collect0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  if (pk.vaultItem !== 'bigkey') return collect0.apply(this, arguments);
  const s = Gm.s, v = Gm.vault;
  s.got['vi:' + D.key(Gm.room) + ':bk'] = 1;
  s.flags['bk:' + v.n] = 1;
  Gm.player.holdUp('bigkey', 60);
  HH.sfx && HH.sfx('item');
  Gm.say('THE BIG KEY! IT OPENS THE GREAT CHEST AND THE GUARDIAN\'S GOLD DOOR.', { wait: false, hold: 150 });
};

// ---------- the big chest (the cellar's treasure) ----------
const setupCellar0 = D.setupCellar;
D.setupCellar = function (room) {
  const c = Gm.vault.def.cellars[room.cellar];
  if (!c || !c.big) return setupCellar0.apply(this, arguments);
  // its bottom row is solid (drawn as floor under the chest), so the hero stops at its front
  room.hidden = room.hidden || {};
  for (const tx of [10, 11]) { room.hidden[5 * 16 + tx] = room.t[5 * 16 + tx]; room.t[5 * 16 + tx] = '#'; }
  Gm.spawn(new BigChest(room, c));
};
class BigChest extends HH.Ent {
  constructor(room, c) {
    super(160, 72); this.room = room; this.c = c; this.itemKind = 'bigchest'; this.footY = 72 + 24;
    this.gotKey = 'vi:' + Gm.vault.n + ':cellar:' + room.cellar;
  }
  hittable() { return false; }
  get open() { return !!(Gm.s.got[this.gotKey] || this.opened); }
  update() {
    this.t++;
    if (Gm.room !== this.room) { this.dead = true; return; }
    const p = Gm.player;
    if (this.open || !p || p.state !== 'walk') return;
    // the hero reaches the chest's front (its left side, facing it)
    if (p.x + 16 < this.x - 4 || p.x > this.x + 32 || p.y + 16 < this.y || p.y > this.y + 24) return;
    if (BK.has(Gm.vault.n)) {
      this.opened = true;
      HH.sfx && HH.sfx('secret');
      Gm.after(20, () => Gm.spawn(new HH.Pickup(p.x, p.y, 'item', { timed: false, fixed: true, vaultItem: this.c.item, item: this.c.item })));
    } else {
      if (HH.frame - BK.told > 150 && !Gm.msg) { BK.told = HH.frame; HH.sfx && HH.sfx('error'); Gm.say('A GREAT CHEST BOUND IN GOLD. IT WANTS THIS VAULT\'S BIG KEY.', { wait: false, hold: 130 }); }
    }
  }
  draw(ctx, ox, oy) { G.draw(ctx, this.open ? 'bigchesto' : 'bigchest', this.x + ox, this.y + oy - (this.open ? 8 : 0), 'bigchest'); }
}
BK.BigChest = BigChest;

// ---------- the map: the compass marks the mini-boss until it falls ----------
const map0 = Gm.drawDungeonMap;
Gm.drawDungeonMap = function (ctx, x, y) {
  map0.apply(this, arguments);
  const v = Gm.vault, s = Gm.s;
  if (!v) return;
  const mk = BK.miniKey(v.def);
  if (!mk || BK.beaten(v.n, mk) || !(s.flags['comp:' + v.n] || s.flags['compass:' + v.n])) return;
  const F = HH.floors;
  if (F && F.idx(mk) !== F.here()) return; // on another floor
  if (((HH.frame >> 3) & 1) === 0) { const [mx, my] = F ? F.local(mk) : mk.split(',').map(Number); G.fillRect(ctx, x + mx * 8 + 3, y + my * 4 + 1, 2, 1, 'y2'); }
};

// ---------- art ----------
// the gold door tile: banded gold planks, a great keyhole plate (Modern and Ultra: 33_hd_rooms.js)
G.PAINT.bigdoor = function (g) {
  const R = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) g[yy * 16 + xx] = c; };
  R(0, 0, 16, 16, 3); R(1, 1, 14, 14, 2); for (let x = 5; x < 15; x += 5) R(x, 1, 1, 14, 3);
  R(0, 3, 16, 1, 1); R(0, 12, 16, 1, 1);
  R(5, 5, 6, 6, 3); R(7, 6, 2, 2, 1); R(7, 8, 1, 2, 1);
};
G.TILEART.bigdoor = ['bigdoor', 'gold'];
for (const p of G.DPAL) p.gold = ['s5', 'y2', 'y1'];
Object.assign(G.PAL, { bigchest: ['', 'k', 's3', 'y1'], bigkey: ['', 's5', 'y2', 'y1'] });
// the big key: a long gold key with a ring and a crown-shaped bit
G.defPaint('i_bigkey', (p) => {
  p.disc(5, 6, 3.4, 2); p.disc(5, 6, 1.3, 0); p.rect(7, 5, 6, 2, 2); p.rect(10, 7, 1, 2, 2); p.rect(12, 7, 1, 3, 2); p.outline(1); p.px(4, 4, 3); p.px(8, 5, 3);
});
// the big chest: 32 wide, a domed lid with gold bands and a heavy lock; open: the lid up behind it
G.defPaint('bigchest', (p) => {
  p.rect(2, 6, 28, 17, 1); p.rect(3, 7, 26, 15, 2); p.ell(16, 7, 13, 5, 2); p.rect(3, 11, 26, 2, 1);
  for (const x of [7, 24]) p.rect(x, 3, 2, 19, 3);
  p.rect(13, 10, 6, 7, 3); p.rect(15, 12, 2, 3, 1); p.outline(1);
}, 32, 24);
G.defPaint('bigchesto', (p) => {
  // the lid tipped back behind the body, its underside showing
  p.rect(4, 4, 24, 11, 2); for (const x of [8, 23]) p.rect(x, 4, 2, 11, 3); p.rect(5, 9, 22, 5, 1);
  // the body, open: a dark inside with a gold glint
  p.rect(2, 14, 28, 17, 2); p.rect(4, 15, 24, 5, 1); p.px(10, 16, 3); p.px(20, 17, 3);
  for (const x of [7, 24]) p.rect(x, 20, 2, 11, 3); p.rect(2, 20, 28, 1, 1);
  p.outline(1);
}, 32, 32);
IT.GOODS.bigkey = { name: 'BIG KEY', icon: ['i_bigkey', 'bigkey'] };

// Modern and Ultra: the big chest painted by hand (dark wood, gold straps and rim, a heavy lock plate),
// closed and open, in place of the automatic painter's smoothed sprite. Icons are painted in a 16 x 16
// space stretched to the sprite, so each one first undoes the stretch and draws in sprite pixels.
if (HH.hdicons) {
  const PAINT = HH.hdicons.PAINT, TAU = Math.PI * 2;
  const WOOD = [128, 80, 44], GOLD = [232, 184, 72];
  const css = (c, a) => a === undefined ? 'rgb(' + c.map(Math.round).join(',') + ')' : 'rgba(' + c.map(Math.round).join(',') + ',' + a + ')';
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const lit = (c, t) => mix(c, [255, 255, 255], t), dim = (c, t) => mix(c, [0, 0, 0], t);
  const grad = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const rivet = (g, x, y) => { const gr = g.createRadialGradient(x - 0.25, y - 0.3, 0.05, x, y, 0.75); gr.addColorStop(0, css(lit(GOLD, 0.7))); gr.addColorStop(1, css(dim(GOLD, 0.45))); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 0.7, 0, TAU); g.fill(); };
  const planks = (g, x0, x1, ys) => { g.fillStyle = css(dim(WOOD, 0.6), 0.8); for (const y of ys) g.fillRect(x0, y, x1 - x0, 0.45); };
  const grain = (g, x0, y0, x1, y1, seed) => { let r = seed; const R = () => ((r = (r * 16807) % 2147483647) / 2147483647); g.strokeStyle = css(dim(WOOD, 0.35), 0.45); g.lineWidth = 0.25; for (let i = 0; i < 10; i++) { const x = x0 + R() * (x1 - x0 - 3), y = y0 + R() * (y1 - y0); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1.5, y + (R() - 0.5) * 0.6, x + 2 + R() * 2, y); g.stroke(); } };
  const strap = (g, x, y0, y1) => { g.fillStyle = grad(g, x, 0, x + 2.6, 0, [[0, css(lit(GOLD, 0.35))], [0.5, css(GOLD)], [1, css(dim(GOLD, 0.4))]]); g.fillRect(x, y0, 2.6, y1 - y0); g.fillStyle = css(dim(GOLD, 0.6), 0.7); g.fillRect(x + 2.4, y0, 0.3, y1 - y0); };
  const lockPlate = (g, cx, y, open) => {
    rr(g, cx - 3.6, y, 7.2, 7.6, 1.4); g.fillStyle = grad(g, 0, y, 0, y + 7.6, [[0, css(lit(GOLD, 0.45))], [0.55, css(GOLD)], [1, css(dim(GOLD, 0.4))]]); g.fill();
    g.strokeStyle = css(dim(GOLD, 0.65)); g.lineWidth = 0.4; g.stroke();
    if (open) { g.fillStyle = css(dim(GOLD, 0.55)); rr(g, cx - 1.6, y + 2.6, 3.2, 2.4, 0.6); g.fill(); return; }
    g.fillStyle = '#1a0f08'; g.beginPath(); g.arc(cx, y + 3.1, 1.05, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 0.5, y + 3.4); g.lineTo(cx + 0.5, y + 3.4); g.lineTo(cx + 0.8, y + 5.9); g.lineTo(cx - 0.8, y + 5.9); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(cx - 2.8, y + 0.6, 2.2, 0.4);
  };
  PAINT.bigchest = function (g) {
    g.scale(16 / 32, 16 / 24);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(16, 22.6, 14.5, 1.5, 0, 0, TAU); g.fill();
    // the body
    rr(g, 2, 10.5, 28, 12.3, 1.2); g.fillStyle = grad(g, 0, 10.5, 0, 22.8, [[0, css(lit(WOOD, 0.08))], [1, css(dim(WOOD, 0.45))]]); g.fill();
    g.save(); rr(g, 2, 10.5, 28, 12.3, 1.2); g.clip(); planks(g, 2, 30, [14.8, 18.8]); grain(g, 3, 12, 29, 22, 11); g.restore();
    // the domed lid
    const lid = () => { g.beginPath(); g.moveTo(2, 11.5); g.lineTo(2, 7); g.bezierCurveTo(2.5, 2.2, 29.5, 2.2, 30, 7); g.lineTo(30, 11.5); g.closePath(); };
    lid(); g.fillStyle = grad(g, 0, 2.5, 0, 11.5, [[0, css(lit(WOOD, 0.3))], [0.6, css(WOOD)], [1, css(dim(WOOD, 0.25))]]); g.fill();
    g.save(); lid(); g.clip(); planks(g, 2, 30, [5.4, 8.4]); grain(g, 3, 3.5, 29, 10.5, 29);
    g.fillStyle = 'rgba(255,240,210,0.28)'; g.beginPath(); g.ellipse(13, 4.6, 9, 1.2, -0.05, 0, TAU); g.fill(); g.restore();
    // the gold: straps over lid and body, the rim between them, corner caps, rivets
    g.save(); g.beginPath(); lid(); g.rect(2, 10.5, 28, 12.3); g.clip(); strap(g, 6, 2, 23); strap(g, 23.4, 2, 23); g.restore();
    g.fillStyle = grad(g, 0, 10.3, 0, 12.4, [[0, css(lit(GOLD, 0.5))], [0.5, css(GOLD)], [1, css(dim(GOLD, 0.45))]]); g.fillRect(1.6, 10.3, 28.8, 2.1);
    for (const x of [1.6, 27.2]) { g.fillStyle = grad(g, 0, 19.6, 0, 22.8, [[0, css(GOLD)], [1, css(dim(GOLD, 0.45))]]); rr(g, x, 19.6, 3.2, 3.2, 0.7); g.fill(); }
    for (const x of [7.3, 24.7]) for (const y of [7.4, 15.5, 20.5]) rivet(g, x, y);
    lockPlate(g, 16, 9.2, false);
    // the outline
    g.strokeStyle = css(dim(WOOD, 0.75)); g.lineWidth = 0.55; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(2, 22.4); g.lineTo(2, 7); g.bezierCurveTo(2.5, 2.2, 29.5, 2.2, 30, 7); g.lineTo(30, 22.4); g.closePath(); g.stroke();
  };
  PAINT.bigchesto = function (g) {
    g.scale(0.5, 0.5);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(16, 30.6, 14.5, 1.5, 0, 0, TAU); g.fill();
    // the lid tipped back, its underside showing
    rr(g, 3.5, 3, 25, 11.5, 1.5); g.fillStyle = grad(g, 0, 3, 0, 14.5, [[0, css(dim(WOOD, 0.55))], [1, css(dim(WOOD, 0.25))]]); g.fill();
    g.save(); rr(g, 3.5, 3, 25, 11.5, 1.5); g.clip(); planks(g, 3.5, 28.5, [6.6, 10.2]); g.restore();
    strap(g, 7.4, 3, 14.5); strap(g, 22, 3, 14.5);
    g.fillStyle = grad(g, 0, 12.6, 0, 14.6, [[0, css(GOLD)], [1, css(dim(GOLD, 0.45))]]); g.fillRect(3.5, 12.6, 25, 2);
    g.strokeStyle = css(dim(WOOD, 0.75)); g.lineWidth = 0.55; rr(g, 3.5, 3, 25, 11.5, 1.5); g.stroke();
    // the body: the open top, dark inside with treasure light rising from it
    rr(g, 2, 14, 28, 16.8, 1.2); g.fillStyle = grad(g, 0, 14, 0, 30.8, [[0, css(lit(WOOD, 0.05))], [1, css(dim(WOOD, 0.45))]]); g.fill();
    g.fillStyle = '#140b06'; rr(g, 3.6, 14.8, 24.8, 5.4, 0.8); g.fill();
    const gl = g.createRadialGradient(16, 18, 0.3, 16, 18, 10); gl.addColorStop(0, 'rgba(255,226,140,0.95)'); gl.addColorStop(0.35, 'rgba(240,180,70,0.55)'); gl.addColorStop(1, 'rgba(240,180,70,0)');
    g.save(); rr(g, 3.6, 14.8, 24.8, 5.4, 0.8); g.clip(); g.fillStyle = gl; g.fillRect(3.6, 14.8, 24.8, 5.4); g.restore();
    for (const [x, y] of [[11, 17.4], [19.5, 16.6], [15.5, 18.6]]) { g.fillStyle = 'rgba(255,250,220,0.95)'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i & 1 ? 0.25 : 0.9; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
    g.save(); rr(g, 2, 20.2, 28, 10.6, 1); g.clip(); planks(g, 2, 30, [24.6]); grain(g, 3, 21, 29, 30, 47); g.restore();
    g.fillStyle = grad(g, 0, 19.8, 0, 21.6, [[0, css(lit(GOLD, 0.5))], [1, css(dim(GOLD, 0.4))]]); g.fillRect(1.6, 19.8, 28.8, 1.8);
    strap(g, 6, 21.6, 30.8); strap(g, 23.4, 21.6, 30.8);
    for (const x of [1.6, 27.2]) { g.fillStyle = grad(g, 0, 27.6, 0, 30.8, [[0, css(GOLD)], [1, css(dim(GOLD, 0.45))]]); rr(g, x, 27.6, 3.2, 3.2, 0.7); g.fill(); }
    for (const x of [7.3, 24.7]) for (const y of [23.5, 28.5]) rivet(g, x, y);
    lockPlate(g, 16, 21.2, true);
    g.strokeStyle = css(dim(WOOD, 0.75)); g.lineWidth = 0.55; rr(g, 2, 14, 28, 16.8, 1.2); g.stroke();
    // the glow lifting out of the chest
    const up = g.createLinearGradient(0, 4, 0, 16); up.addColorStop(0, 'rgba(255,220,130,0)'); up.addColorStop(1, 'rgba(255,220,130,0.3)');
    g.fillStyle = up; g.beginPath(); g.moveTo(6, 15); g.lineTo(10, 5); g.lineTo(22, 5); g.lineTo(26, 15); g.closePath(); g.fill();
  };
}
if (HH.blocky && HH.blocky.ART) {
  const A = HH.blocky.ART;
  A.i_bigkey = ['........', '.11.....', '1..1111.', '1..1..1.', '.11..1..', '........', '........', '........'];
  A.bigchest = ['................', '.....111111.....', '..111111111111..', '.11111111111111.', '.12111111111121.', '1111111111111111', '.12111133111121.', '.12111133111121.', '.12111111111121.', '.12111111111121.', '.11111111111111.', '................'];
  A.bigchesto = ['................', '................', '..111111111111..', '..121111111121..', '..111111111111..', '..111111111111..', '................', '1111111111111111', '1..............1', '1121111111111211', '1121111111111211', '1121111111111211', '1121111111111211', '1111111111111111', '................', '................'];
  HH.blocky.FIXED.i_bigkey = ['yellow', 'tan']; HH.blocky.FIXED.bigchest = ['brown', 'yellow']; HH.blocky.FIXED.bigchesto = ['brown', 'yellow'];
  if (HH.blocky.THIRD) { HH.blocky.THIRD.bigchest = 'yellow'; HH.blocky.THIRD.bigchesto = 'yellow'; }
}

})(globalThis.HH = globalThis.HH || {});

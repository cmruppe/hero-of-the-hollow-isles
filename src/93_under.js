// The underground in play: what each layer shows of the other, the shortcut ladders and the skylights.
// Echoes (looks and sound only): a vault room takes on the land above it (drips under water, roots
// under woods, sand under the desert, embers under the volcano, dust under the heights, webs under
// the graves); the land above a vault shows cracks, and steam vents over a guardian who still lives.
// Shortcut ladder: a room deep in a vault holds a ladder; climbing it unbolts a hatch on the screen
// above, which then leads straight back down. Skylight: a mossy grate above a dark room; cut the
// moss away and daylight reaches the room. Drop-in: a ring of cracks marks thin ground over a sealed
// room; a blast pod breaks it open, and the hole drops the hero into the room and its stash, whose
// barred door then opens into the vault. Layouts live in 78_underground.js.
(function (HH) {
'use strict';
const Gm = HH.game, U = HH.under, D = HH.dungeon, g = () => HH.gfx;
const P = (n, f, w, h) => HH.gfx.defPaint(n, f, w, h);

// ---------- art (original) ----------
P('u_drip', (p) => { p.rect(1, 0, 1, 1, 3); p.rect(0, 1, 3, 2, 2); p.px(1, 1, 3); p.rect(1, 3, 1, 1, 1); }, 3, 4);
P('u_splash', (p) => { p.px(0, 2, 2); p.px(1, 1, 3); p.px(3, 0, 3); p.px(5, 1, 3); p.px(6, 2, 2); }, 7, 3);
P('u_puddle', (p) => { p.ell(6, 3, 6, 2.6, 1); p.ell(6, 3, 5, 1.8, 2); p.rect(3, 2, 3, 1, 3); }, 12, 6);
P('u_roots', (p) => {
  for (const [x, len, bend] of [[2, 9, 1], [6, 13, -1], [9, 7, 1], [13, 11, -1]]) {
    for (let y = 0; y < len; y++) p.px(x + Math.round(Math.sin(y * 0.5) * bend), y, y < 3 ? 1 : 2);
    p.px(x + bend, len - 2, 3);
  }
});
P('u_rootlets', (p) => { for (const [x, len] of [[3, 5], [7, 8], [12, 4]]) for (let y = 0; y < len; y++) p.px(x + (y > len / 2 ? 1 : 0), y, y % 3 ? 2 : 3); });
P('u_web', (p) => {
  for (let i = 0; i < 12; i++) { p.px(i, 0, 2); p.px(0, i, 2); }
  for (let i = 0; i < 10; i++) p.px(i, i, 3);
  for (const r of [4, 7, 10]) for (let i = 0; i <= r; i++) p.px(i, r - i, 2);
});
P('u_sand', (p) => { for (let y = 0; y < 24; y++) { p.px(1, y, 2); if (y % 3) p.px(2, y, 3); if (y % 4 === 1) p.px(0, y, 2); } }, 3, 24);
P('u_sandpile', (p) => { p.ell(6, 5, 6, 3, 2); p.ell(6, 4.5, 4, 2, 3); }, 12, 6);
P('u_ember', (p) => { p.px(1, 0, 3); p.rect(0, 1, 3, 1, 2); p.px(1, 2, 1); }, 3, 3);
P('u_dust', (p) => { p.px(0, 0, 3); p.px(1, 1, 2); }, 2, 2);
P('u_pebbles', (p) => { p.disc(2.5, 3.5, 1.6, 2); p.disc(7, 4.5, 1.2, 2); p.disc(10, 3, 1, 3); p.px(5, 2, 3); }, 12, 6);
P('u_crack', (p) => {
  p.line(2, 9, 6, 7, 1); p.line(6, 7, 9, 9, 1); p.line(9, 9, 13, 6, 1); p.line(6, 7, 7, 4, 1); p.line(9, 9, 10, 12, 1);
  p.px(4, 8, 2); p.px(11, 8, 2);
});
P('u_vent', (p) => {
  p.line(3, 8, 12, 7, 1); p.line(4, 9, 11, 9, 1); p.line(2, 10, 5, 8, 1); p.line(11, 7, 14, 6, 1);
  p.rect(5, 8, 6, 1, 3); p.px(8, 7, 2); p.px(9, 9, 2);
});
P('u_steam', (p) => { p.disc(4, 4, 3.4, 2); p.disc(3, 3, 1.6, 3); }, 8, 8);
P('u_hatch', (p) => {
  p.rect(1, 2, 14, 12, 1); p.rect(2, 3, 12, 10, 2);
  for (const x of [5, 8, 11]) p.rect(x, 3, 1, 10, 1);
  p.rect(2, 6, 12, 1, 3); p.rect(2, 10, 12, 1, 3); p.rect(7, 7, 2, 2, 1);
});
P('u_grate', (p) => {
  p.rect(1, 2, 14, 12, 1);
  for (let y = 3; y < 13; y += 3) p.rect(2, y, 12, 2, 2);
  for (let x = 3; x < 14; x += 3) p.rect(x, 3, 1, 10, 1);
  p.rect(2, 3, 12, 1, 3);
});
P('u_moss', (p) => { p.disc(5, 6, 4.4, 2); p.disc(11, 9, 4.2, 2); p.disc(7, 11, 3.6, 2); p.disc(4, 5, 1.6, 3); p.disc(11, 8, 1.4, 3); p.outline(1); });
P('u_ladder', (p) => { p.rect(3, 0, 2, 32, 1); p.rect(11, 0, 2, 32, 1); p.rect(3, 0, 1, 32, 2); p.rect(11, 0, 1, 32, 2); for (let y = 2; y < 32; y += 5) { p.rect(5, y, 6, 2, 2); p.rect(5, y, 6, 1, 3); } }, 16, 32);
P('u_shaft', (p) => { for (let y = 0; y < 64; y++) { const w = 10 + Math.round(y * 0.22); p.rect(16 - w, y, w * 2, 1, 3); } }, 32, 64);
P('u_pool', (p) => { p.ell(16, 6, 16, 6, 3); }, 32, 12);
P('u_thin', (p) => {
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 5.6 + ((i * 5) % 3) * 0.5; p.px(Math.round(8 + Math.cos(a) * r), Math.round(8 + Math.sin(a) * r * 0.8), i % 3 ? 1 : 2); }
  p.line(8, 8, 4, 5, 1); p.line(8, 8, 12, 6, 1); p.line(8, 8, 9, 12, 1); p.px(8, 8, 3); p.px(7, 9, 2);
});
P('u_hole', (p) => { p.ell(8, 8.5, 7.4, 6.2, 2); p.ell(8, 9, 6.4, 5.2, 1); p.ell(8, 10, 5, 3.6, 1); p.px(3, 5, 3); p.px(12, 6, 3); p.px(5, 13, 3); }, 16, 16);
P('u_rubble', (p) => { p.ell(8, 9, 7, 3.4, 2); p.disc(4, 8, 2, 3); p.disc(10, 7, 2.4, 3); p.disc(7, 10, 1.6, 1); p.disc(13, 9, 1.4, 1); p.outline(1); }, 16, 14);

// ---------- what each room shows (worked out once per room) ----------
const SOLID = (ch) => ch === null || HH.world.tt(ch).solid || HH.world.tt(ch).trig || HH.world.tt(ch).water;
// free floor spots in the middle of a room, in a fixed order for this room
function spots(room, seed, n, test) {
  const r = HH.rng(HH.hash(seed)), out = [];
  for (let i = 0; i < 60 && out.length < n; i++) {
    const tx = r.range(3, 12), ty = r.range(3, 7);
    if (out.some(([x, y]) => Math.abs(x - tx) + Math.abs(y - ty) < 3)) continue;
    if (test(tx, ty)) out.push([tx, ty]);
  }
  return out;
}
const echoes = new WeakMap();
U.echoOf = function (room) {
  let e = echoes.get(room);
  if (e) return e;
  e = { list: [] };
  echoes.set(room, e);
  const Q = Gm.Q;
  if (!Q || !Q.macro) return e;
  if (room.kind === 'dungeon' && Gm.vault && Gm.vault.def.under) {
    const def = Gm.vault.def, k = room.rx + ',' + room.ry, [wx, wy] = U.screenOf(def, HH.floors ? HH.floors.local(k).join(',') : k);
    const b = Q.macro.biome[wy] && Q.macro.biome[wy][wx];
    e.biome = b;
    const seed = 'echo:' + Gm.vault.n + ':' + k;
    const floor = (tx, ty) => room.get(tx, ty) === '_' && room.get(tx, ty - 1) !== null;
    const L = e.list;
    if (b === 'lake' || b === 'swamp') for (const [tx, ty] of spots(room, seed, b === 'lake' ? 3 : 2, floor)) L.push({ k: 'drip', x: tx * 16 + 6, y: ty * 16 + 10, per: 100 + ((tx * 37 + ty * 11) % 70), ph: (tx * 13 + ty * 29) % 97 });
    else if (b === 'forest' || b === 'meadow' || b === 'graveyard') {
      const cols = [3, 4, 10, 11, 12].filter((c, i) => (HH.hash(seed + c) & 1) || i === 1).slice(0, 3);
      for (const c of cols) L.push({ k: b === 'meadow' ? 'rootlets' : 'roots', x: c * 16, y: 32 });
      if (b === 'graveyard') { L.push({ k: 'web', x: 32, y: 32 }); L.push({ k: 'web', x: 212, y: 32, flip: true }); }
    } else if (b === 'desert') for (const [tx, ty] of spots(room, seed, 2, floor)) L.push({ k: 'sand', x: tx * 16 + 6, y: ty * 16 + 10 });
    else if (b === 'volcano') for (const [tx, ty] of spots(room, seed, 2, floor)) L.push({ k: 'embers', x: tx * 16, y: ty * 16 });
    else if (b === 'highland' || b === 'summit') {
      for (const [tx, ty] of spots(room, seed, 2, floor)) L.push({ k: 'pebbles', x: tx * 16 + 2, y: ty * 16 + 8 });
      L.push({ k: 'dust', x: 0, y: 0 });
    }
    const sky = def.under.sky && def.under.sky.k === k;
    if (sky) e.sky = true;
  } else if (room.kind === 'ow') {
    const u = U.at(Q, room.sx, room.sy);
    if (!u || u.n === undefined) return e;
    const def = Q.vaults[u.n], rd = def && def.rooms[u.k];
    if (!rd || u.k === def.entry.join(',')) return e;
    const seed = 'above:' + room.sx + ',' + room.sy;
    const ground = (tx, ty) => !SOLID(room.get(tx, ty)) && !SOLID(room.get(tx + 1, ty)) && !U.featureTile(room, tx, ty);
    if (rd.boss) {
      const sp = spots(room, seed, 1, ground)[0];
      if (sp) e.list.push({ k: 'vent', x: sp[0] * 16, y: sp[1] * 16, boss: u.n + ':' + u.k });
    } else {
      for (const [tx, ty] of spots(room, seed, 1 + (HH.hash(seed) % 2), ground)) e.list.push({ k: 'crack', x: tx * 16, y: ty * 16, flip: (tx + ty) & 1 });
    }
  }
  return e;
};
// tiles taken by a hatch or a grate (no crack drawn over them)
U.featureTile = (room, tx, ty) => { const i = room.screen && room.screen.info; return !!i && ((i.hatch && i.hatch.x === tx && i.hatch.y === ty) || (i.grate && i.grate.x === tx && i.grate.y === ty) || (i.thin && i.thin.x === tx && i.thin.y === ty)); };

// ---------- drawing ----------
function drawEcho(ctx, hy) {
  const room = Gm.room, e = U.echoOf(room), f = HH.frame, G = g();
  for (const it of e.list) {
    const x = it.x, y = it.y + hy;
    switch (it.k) {
      case 'drip': {
        G.draw(ctx, 'u_puddle', x - 4, y - 2, 'blue');
        const t = (f + it.ph) % it.per, fall = 26;
        if (t < fall) { const k = t / fall; G.draw(ctx, 'u_drip', x, 32 + hy + (it.y - 34) * k * k, 'blue'); }
        else if (t < fall + 8) G.draw(ctx, 'u_splash', x - 2, y - 2, 'blue');
        if (t === fall && it === e.list[0] && room === Gm.room && !Gm.transition && !G.capture) HH.sfx && HH.sfx('drip');
        break;
      }
      case 'roots': G.draw(ctx, 'u_roots', x, y - 2, 'brown'); break;
      case 'rootlets': G.draw(ctx, 'u_rootlets', x, y - 2, 'bone'); break;
      case 'web': G.draw(ctx, 'u_web', x, y, 'bone', !!it.flip); break;
      case 'sand': {
        G.draw(ctx, 'u_sandpile', x - 4, y - 2, 'gold');
        const off = (f >> 2) % 3;
        for (let yy = 32 + off; yy < it.y - 4; yy += 24) G.draw(ctx, 'u_sand', x, yy + hy, 'gold');
        break;
      }
      case 'embers': {
        G.draw(ctx, 'u_crack', x, y, 'ember');
        for (let i = 0; i < 2; i++) { const t = (f + i * 47 + x) % 90; G.draw(ctx, 'u_ember', x + 6 + Math.round(Math.sin((t + i * 20) * 0.12) * 3), y + 8 - t * 0.5, 'ember'); }
        break;
      }
      case 'pebbles': G.draw(ctx, 'u_pebbles', x, y, 'gray'); break;
      case 'dust': {
        for (let i = 0; i < 3; i++) { const t = (f + i * 61) % 180; if (t < 120) G.draw(ctx, 'u_dust', 48 + ((i * 67 + ((f / 180) | 0) * 29) % 160), 34 + hy + t, 'gray'); }
        break;
      }
      case 'crack': G.draw(ctx, 'u_crack', x, y, 'dark', !!it.flip); break;
      case 'vent': {
        if (Gm.s.flags['boss:' + it.boss]) { G.draw(ctx, 'u_crack', x, y, 'dark'); break; }
        G.draw(ctx, 'u_vent', x, y, 'ember');
        for (let i = 0; i < 3; i++) {
          const t = (f + i * 40) % 120;
          const pa = ctx.globalAlpha; ctx.globalAlpha = pa * Math.max(0, 0.7 - t / 140);
          G.draw(ctx, 'u_steam', x + 4 + Math.round(Math.sin((t + i * 30) * 0.08) * 3), y - t * 0.35, 'white');
          ctx.globalAlpha = pa;
        }
        break;
      }
    }
  }
  // the skylight, from below: a shaft of daylight once the moss is cut, a thin glimmer before
  if (e.sky && Gm.vault) {
    const lit = U.skyLit(Gm.s, Gm.vault.n, Gm.vault.def, room.rx + ',' + room.ry);
    const pa = ctx.globalAlpha;
    ctx.globalAlpha = pa * (lit ? 0.28 : 0.07);
    G.draw(ctx, 'u_shaft', 112, 32 + hy, 'gold');
    G.draw(ctx, 'u_pool', 112, 90 + hy, 'gold');
    ctx.globalAlpha = pa;
    G.draw(ctx, 'u_grate', 120, 16 + hy, 'gray');
  }
}
function drawAbove(ctx, hy) {
  const room = Gm.room, i = room.screen && room.screen.info, G = g(), s = Gm.s;
  if (!i) return;
  if (i.hatch && room.get(i.hatch.x, i.hatch.y) !== 'S') G.draw(ctx, 'u_hatch', i.hatch.x * 16, i.hatch.y * 16 + hy, 'brown');
  if (i.thin) G.draw(ctx, room.get(i.thin.x, i.thin.y) === 'S' ? 'u_hole' : 'u_thin', i.thin.x * 16, i.thin.y * 16 + hy, 'dark');
  if (i.grate) {
    G.draw(ctx, 'u_grate', i.grate.x * 16, i.grate.y * 16 + hy, 'gray');
    if (!s.flags['sky:' + i.grate.n]) G.draw(ctx, 'u_moss', i.grate.x * 16, i.grate.y * 16 + hy, 'green');
  }
}
// the drop-in room: daylight through the hole, and the rubble the hero came down with
function drawDrop(ctx, hy) {
  const v = Gm.vault, d = v && v.def.under && v.def.under.drop, room = Gm.room;
  if (!d || room.kind !== 'dungeon' || d.k !== room.rx + ',' + room.ry) return;
  const G = g(), [lx, ly] = U.LAND, pa = ctx.globalAlpha;
  ctx.globalAlpha = pa * 0.22;
  G.draw(ctx, 'u_shaft', lx - 8, 32 + hy, 'gold');
  ctx.globalAlpha = pa;
  G.draw(ctx, 'u_hole', lx, 16 + hy, 'dark');
  G.draw(ctx, 'u_rubble', lx, ly + 6 + hy, 'gray');
}
function drawLadder(ctx, hy) {
  const v = Gm.vault, L = v && v.def.under && v.def.under.ladder, room = Gm.room;
  if (!L || room.kind !== 'dungeon' || L.k !== room.rx + ',' + room.ry) return;
  g().draw(ctx, 'u_ladder', L.tile[0] * 16, 16 + hy, 'brown');
}
const extras0 = Gm.areaExtras;
Gm.areaExtras = function (ctx, hy) {
  const r = Gm.room;
  if (r && (r.kind === 'dungeon' || r.kind === 'ow') && Gm.Q && Gm.Q.under) {
    drawEcho(ctx, hy);
    if (r.kind === 'ow') drawAbove(ctx, hy); else { drawLadder(ctx, hy); drawDrop(ctx, hy); }
  }
  if (extras0) extras0(ctx, hy);
};

// ---------- the overworld: open hatches, the hatch underfoot, cutting the moss ----------
const makeRoom0 = Gm.makeRoom;
Gm.makeRoom = function (sx, sy) {
  const r = makeRoom0(sx, sy);
  const h = r && r.screen && r.screen.info && r.screen.info.hatch;
  if (h && U.hatchOpen(Gm.s, h.n)) r.t[h.y * 16 + h.x] = 'S';
  const th = r && r.screen && r.screen.info && r.screen.info.thin;
  if (th && Gm.s.flags['thin:' + th.n]) r.t[th.y * 16 + th.x] = 'S';
  return r;
};
const onTrigger0 = Gm.onTrigger;
Gm.onTrigger = function (trig, tx, ty) {
  if (Gm.area === 'ow') {
    const d = Gm.doorAt(tx, ty);
    if (d && d.kind === 'hatch') { U.downHatch(d.ref); return; }
    if (d && d.kind === 'pit') { U.dropIn(d.ref); return; }
  }
  onTrigger0(trig, tx, ty);
};
// The main door of vault n (where the hero comes out of its entrance).
U.mainDoor = function (n) {
  const at = Gm.Q.dungeons[n], sc = Gm.ow.get(at[0], at[1]);
  const d = sc && sc.info.doors.find(x => x.kind === 'dungeon' && x.ref === +n);
  return { sx: at[0], sy: at[1], x: d ? d.x * 16 + 8 : 128, y: d ? (d.y + 1) * 16 : 112 };
};
U.downHatch = function (n) {
  const def = Gm.Q.vaults[n], L = def && def.under && def.under.ladder;
  if (!L) return;
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  HH.sfx && HH.sfx('stairs');
  Gm.fade(() => {
    D.open(n, U.mainDoor(n));
    const [x, y] = L.k.split(',').map(Number);
    Gm.sx = x; Gm.sy = y;
    const p = Gm.player;
    p.x = L.tile[0] * 16; p.y = (L.tile[1] + 1) * 16; p.dir = 'down'; p.state = 'walk';
    Gm.enterRoom(D.makeRoom(n, x, y));
    Gm.msg = null;
  });
};
// where the hero lands in a drop-in room (under the hole), as [x, y]
U.LAND = [88, 104];
U.dropIn = function (n) {
  const def = Gm.Q.vaults[n], d = def && def.under && def.under.drop;
  if (!d) return;
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  HH.sfx && HH.sfx('fall');
  Gm.fade(() => {
    D.open(n, U.mainDoor(n));
    const [x, y] = d.k.split(',').map(Number);
    Gm.sx = x; Gm.sy = y;
    const p = Gm.player;
    [p.x, p.y] = U.LAND; p.dir = 'down'; p.state = 'walk';
    Gm.enterRoom(D.makeRoom(n, x, y));
    Gm.msg = null; Gm.shake = 8; HH.sfx && HH.sfx('bomb');
    if (!Gm.s.flags['fell:' + n]) { Gm.s.flags['fell:' + n] = 1; Gm.say('YOU LAND IN A SEALED ROOM. SOMEONE HID THINGS DOWN HERE.', { wait: false, hold: 150 }); }
  });
};
// blast pods break thin ground
const bombAt0 = Gm.bombAt;
Gm.bombAt = function (cx, cy) {
  bombAt0(cx, cy);
  const r = Gm.room, th = Gm.area === 'ow' && r && r.screen && r.screen.info && r.screen.info.thin;
  if (!th || Gm.s.flags['thin:' + th.n] || Math.hypot(th.x * 16 + 8 - cx, th.y * 16 + 8 - cy) >= 30) return;
  Gm.s.flags['thin:' + th.n] = 1;
  r.set(th.x, th.y, 'S');
  HH.puff(th.x * 16, th.y * 16);
  Gm.secret();
  Gm.say('THE THIN GROUND GIVES WAY. A HOLE OPENS INTO THE DARK BELOW.', { wait: false, hold: 140 });
};
// The barred door of a drop-in room: a plain wall from the vault side until the bar is lifted inside.
const vaultRoom0 = D.makeRoom;
D.makeRoom = function (n, x, y) {
  const room = vaultRoom0(n, x, y);
  if (!room) return room;
  for (const dir of D.DIRS) {
    const d = room.doors[dir];
    if (!d || d.kind !== 'x' || d.open) continue;
    if (room.rdef.drop) D.paintDoor(room, dir, '=', '_'); else { D.paintDoor(room, dir, '#', '#'); delete room.doors[dir]; }
  }
  return room;
};
const unlock0 = D.tryUnlock;
D.tryUnlock = function (dir) {
  const d = Gm.room.doors[dir];
  if (d && d.kind === 'x' && !d.open && Gm.room.rdef.drop) {
    D.openDoor(dir, true);
    HH.sfx && HH.sfx('unlock');
    Gm.say('YOU LIFT THE BAR. THE DOOR OPENS INTO THE VAULT.', { wait: false, hold: 110 });
    return;
  }
  unlock0(dir);
};
U.upLadder = function () {
  const v = Gm.vault, L = v.def.under.ladder, n = v.n;
  const first = !U.hatchOpen(Gm.s, n);
  Gm.s.flags['hatch:' + n] = 1;
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  HH.sfx && HH.sfx('stairs');
  Gm.fade(() => {
    Gm.vault = null; Gm.area = 'ow'; Gm.msg = null;
    Gm.sx = L.at[0]; Gm.sy = L.at[1];
    const room = Gm.makeRoom(Gm.sx, Gm.sy), h = room.screen.info.hatch;
    const p = Gm.player;
    p.x = h.x * 16; p.y = (h.y + 1) * 16; p.dir = 'down'; p.state = 'walk';
    Gm.enterRoom(room);
    if (first) { HH.sfx && HH.sfx('secret'); Gm.say('THE LADDER ENDS AT A HATCH. YOU SLIDE ITS BOLT. THE WAY DOWN STAYS OPEN NOW.', { wait: false, hold: 170 }); }
  });
};
const touch0 = Gm.swordTouch;
Gm.swordTouch = function (box) {
  if (touch0) touch0(box);
  const r = Gm.room, i = Gm.area === 'ow' && r.screen && r.screen.info, gr = i && i.grate;
  if (!gr || Gm.s.flags['sky:' + gr.n]) return;
  if (!HH.overlap(box, { x: gr.x * 16 + 2, y: gr.y * 16 + 2, w: 12, h: 12 })) return;
  Gm.s.flags['sky:' + gr.n] = 1;
  HH.puff(gr.x * 16, gr.y * 16);
  Gm.secret();
  Gm.say('THE MOSS FALLS AWAY. DAYLIGHT SPILLS THROUGH THE GRATE INTO THE DARK BELOW.', { wait: false, hold: 150 });
};

// ---------- per frame: the hatch underfoot, the ladder, the rumble over a guardian ----------
const tick0 = Gm.areaTick;
Gm.areaTick = function () {
  if (tick0) tick0();
  const p = Gm.player, r = Gm.room;
  if (!r || Gm.transition || Gm.scroll || p.state !== 'walk' || !Gm.Q || !Gm.Q.under) return;
  const [tx, ty] = p.feetTile();
  if (Gm.area === 'ow') {
    const h = r.screen && r.screen.info && r.screen.info.hatch;
    if (h && tx === h.x && ty === h.y && r.get(tx, ty) !== 'S') {
      if (!r.hatchSaid) { r.hatchSaid = true; Gm.say('A WOODEN HATCH, BOLTED FROM BELOW.', { wait: false, hold: 90 }); }
    }
    const th = r.screen && r.screen.info && r.screen.info.thin;
    if (th && tx === th.x && ty === th.y && r.get(tx, ty) !== 'S' && !r.thinSaid) { r.thinSaid = true; Gm.say('THE GROUND HERE SOUNDS HOLLOW UNDERFOOT.', { wait: false, hold: 100 }); }
    // a guardian below shakes the ground now and then
    const e = U.echoOf(r), vent = e.list.find(x => x.k === 'vent');
    if (vent && !Gm.s.flags['boss:' + vent.boss] && HH.frame % 420 === 200) { Gm.shake = 10; HH.sfx && HH.sfx('rumble'); }
  } else if (Gm.area === 'dungeon' && r.kind === 'dungeon' && Gm.vault) {
    const L = Gm.vault.def.under && Gm.vault.def.under.ladder;
    if (L && L.k === r.rx + ',' + r.ry && tx === L.tile[0] && ty === L.tile[1] && p.dir === 'up' && p.pushT >= 2) U.upLadder();
  }
};

// Where room x,y of vault n (as the vault tables draw it) lies now, as [x, y] (tests and tools).
D.tableRoom = function (n, x, y) {
  const def = Gm.Q && Gm.Q.vaults[n], k = def && def.under && def.under.remap[x + ',' + y];
  return k ? k.split(',').map(Number) : [x, y];
};

// ---------- skylit rooms are not dark ----------
const isLit0 = Gm.isLit;
Gm.isLit = function (room) {
  room = room || Gm.room;
  if (Gm.vault && room && room.kind === 'dungeon' && U.skyLit(Gm.s, Gm.vault.n, Gm.vault.def, room.rx + ',' + room.ry)) return true;
  return isLit0(room);
};

})(globalThis.HH = globalThis.HH || {});

// Vaults (dungeons): rooms from templates, doors (open, locked, bombable, shutters), keys,
// push-block puzzles, cellars, items, bosses, the relic shard, and the vault map in the HUD.
(function (HH) {
'use strict';
const Gm = HH.game;
const W = HH.world;
const D = HH.dungeon = {};

// extra tiles: locked door, shutter, hidden bombable wall (looks like wall)
Object.assign(W.TT, {
  '=': { k: 'lockdoor', solid: 1, lock: 1 },
  '|': { k: 'shutter', solid: 1, shut: 1 },
  '%': { k: 'wall', solid: 1, dbomb: 1 },
  '~': { k: 'wall', fake: 1 }, // a wall the hero can walk through (Second Quest secrets)
  '\u2261': { k: 'bigdoor', solid: 1, lock: 1, big: 1 }, // the guardian's gold door: the big key opens it (V1)
});
D.BIGDOOR = '\u2261';
// what a closed door of this kind looks like from inside
D.closedCh = (kind) => (kind === 'k' ? '=' : kind === 'K' ? D.BIGDOOR : kind === 'b' ? '%' : '_');

D.DIRS = ['up', 'down', 'left', 'right'];
// the side of the entry room whose stair climbs to the entrance (the bottom wall unless the room below is taken)
D.exitDir = (def) => (def.under && def.under.exit) || 'down';
// where the hero stands on arriving down that stair, and which way they face
D.ARRIVE = { down: [120, 136, 'up'], up: [120, 24, 'down'], left: [24, 80, 'right'], right: [216, 80, 'left'] };
D.arrive = function (p, def) { const [x, y, dir] = D.ARRIVE[D.exitDir(def)]; p.x = x; p.y = y; p.dir = dir; };
D.DOOR = {
  up:    { inner: [[7, 1], [8, 1]], outer: [[7, 0], [8, 0]], d: [0, -1] },
  down:  { inner: [[7, 9], [8, 9]], outer: [[7, 10], [8, 10]], d: [0, 1] },
  left:  { inner: [[1, 5]], outer: [[0, 5]], d: [-1, 0] },
  right: { inner: [[14, 5]], outer: [[15, 5]], d: [1, 0] },
};
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

// Door table for a vault: 'x,y,dir' -> kind (both sides).
D.doorTable = function (def) {
  if (def._doors) return def._doors;
  const t = {};
  for (const [x, y, dir, kind] of def.doors) {
    const [dx, dy] = D.DOOR[dir].d;
    t[x + ',' + y + ',' + dir] = kind;
    t[(x + dx) + ',' + (y + dy) + ',' + OPP[dir]] = kind;
  }
  Object.defineProperty(def, '_doors', { value: t, configurable: true, writable: true }); // a cache: never copied or saved
  return t;
};
// Canonical flag key for a door so both sides share its opened state.
D.doorKey = function (n, x, y, dir) {
  if (dir === 'up') return 'dr:' + n + ':' + x + ',' + (y - 1) + ',down';
  if (dir === 'left') return 'dr:' + n + ':' + (x - 1) + ',' + y + ',right';
  return 'dr:' + n + ':' + x + ',' + y + ',' + dir;
};

D.rows = function (def, x, y) {
  const r = def.rooms[x + ',' + y];
  const tpl = HH.quests.TEMPLATES[r.t] || HH.quests.TEMPLATES.empty;
  const rows = [];
  for (let ty = 0; ty < 11; ty++) {
    let line = '';
    for (let tx = 0; tx < 16; tx++) {
      if (tx < 2 || tx > 13 || ty < 2 || ty > 8) line += '#';
      else line += tpl[ty - 2][tx - 2];
    }
    rows.push(line);
  }
  return rows;
};

// Build a vault room with its doors in their current state.
D.makeRoom = function (n, x, y) {
  const def = Gm.Q.vaults[n];
  const rdef = def.rooms[x + ',' + y];
  if (!rdef) return null;
  const s = Gm.s;
  const pal = def.ruin ? HH.gfx.ruinPal(def.ruin) : HH.gfx.DPAL[def.pal % HH.gfx.DPAL.length]; // a ruin (R1) under the sky, in its region's colours
  const room = new W.Room(D.rows(def, x, y), pal, { kind: 'dungeon', n, rx: x, ry: y, rdef, doors: {}, ruin: def.ruin || null });
  room.edgeSolid = false;
  const table = D.doorTable(def);
  const isEntry = x === def.entry[0] && y === def.entry[1];
  for (const dir of D.DIRS) {
    let kind = table[x + ',' + y + ',' + dir];
    if (!kind && isEntry && dir === D.exitDir(def)) kind = 'exit';
    if (!kind) continue;
    const open = kind === 'o' || kind === 'exit' || kind === 'w' || !!s.flags[D.doorKey(n, x, y, dir)];
    room.doors[dir] = { kind, open };
    if (kind === 'w') { D.paintDoor(room, dir, '~', '~'); continue; }
    D.paintDoor(room, dir, open ? '_' : D.closedCh(kind), kind === 'b' && !open ? '%' : '_');
  }
  const k = n + ':' + x + ',' + y;
  if (rdef.push && s.flags['vp:' + k]) { room.t[rdef.push[1] * 16 + rdef.push[0]] = '_'; if (rdef.stairs) room.t[rdef.stairs[1] * 16 + rdef.stairs[0]] = 's'; }
  const cleared = Gm.vault && Gm.vault.cleared[k];
  const en = [];
  if (!cleared && !(rdef.mini && s.flags['mini:' + k])) for (const [type, v, count] of rdef.e || []) for (let i = 0; i < count; i++) en.push({ type, v });
  room.screen = { enemies: en.filter(e => HH.ENEMIES[e.type] && !HH.ENEMIES[e.type].trap) };
  room.traps = (rdef.e || []).filter(([t]) => HH.ENEMIES[t] && HH.ENEMIES[t].trap);
  return room;
};
D.paintDoor = function (room, dir, inner, outer) {
  const dd = D.DOOR[dir];
  for (const [tx, ty] of dd.inner) room.set(tx, ty, inner);
  for (const [tx, ty] of dd.outer) room.set(tx, ty, outer);
};
D.openDoor = function (dir, persist) {
  const r = Gm.room, d = r.doors[dir];
  if (!d) return;
  d.open = true; d.shut = false;
  D.paintDoor(r, dir, '_', '_');
  if (persist) Gm.s.flags[D.doorKey(r.n, r.rx, r.ry, dir)] = 1;
};

// ---------- entering and leaving ----------
Gm.enterDungeon = function (door) {
  const n = door.ref;
  const def = Gm.Q.vaults && Gm.Q.vaults[n];
  if (!def) { Gm.say('THE VAULT DOOR IS SEALED. ITS LOCK WAITS FOR ANOTHER DAY.', { wait: false, hold: 120 }); Gm.player.y += 8; return; }
  if (def.needs && def.needs.shards && (Gm.s.shards || 0) < def.needs.shards) {
    const k = def.needs.shards, W = ['NO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'];
    Gm.say('THE DOOR BEARS ' + W[k] + ' EMPTY NOTCH' + (k > 1 ? 'ES' : '') + '. ' + (k >= 8 ? 'IT WANTS THE WHOLE RELIC.' : 'IT WANTS ' + W[k] + ' SHARD' + (k > 1 ? 'S.' : '.')), { wait: false, hold: 150 }); Gm.player.y += 8; return;
  }
  const ret = { sx: Gm.sx, sy: Gm.sy, x: door.x * 16 + 8, y: (door.y + 1) * 16 };
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  HH.sfx && HH.sfx('stairs');
  Gm.fade(() => D.open(n, ret));
};
D.open = function (n, ret) {
  const def = Gm.Q.vaults[n];
  Gm.vault = { n, def, ret, cleared: {}, solved: {} };
  D.plan(Gm.vault);
  Gm.area = 'dungeon'; Gm.cave = null; Gm.msg = null;
  Gm.sx = def.entry[0]; Gm.sy = def.entry[1];
  const p = Gm.player;
  D.arrive(p, def); p.state = 'walk'; p.kb = null;
  Gm.enterRoom(D.makeRoom(n, Gm.sx, Gm.sy));
  if (HH.options.autosave && HH.saves) HH.saves.autosave();
  Gm.say(def.name, { wait: false, hold: 90 });
};
D.leave = function () {
  const v = Gm.vault;
  if (!v) return;
  Gm.player.state = 'busy'; Gm.player.timer = 40;
  Gm.fade(() => {
    const r = v.ret;
    Gm.vault = null; Gm.area = 'ow'; Gm.msg = null;
    Gm.sx = r.sx; Gm.sy = r.sy;
    const p = Gm.player; p.x = r.x - 8; p.y = r.y; p.dir = 'down'; p.state = 'walk';
    Gm.enterRoom(Gm.makeRoom(r.sx, r.sy));
  });
};

// ---------- foes placed ahead of time ----------
// Entering a vault places every room's foes at once, away from every doorway. A room shows them
// standing in place as it scrolls in (no puff of dust), and in the same spots each time it is
// entered during this visit. Ultra paints the whole cast on entry too (see 95_hd.js).
const ENTRIES = [[120, 0], [120, 160], [0, 80], [240, 80], [120, 136]];
D.plan = function (v) {
  v.plan = {};
  for (const key in v.def.rooms) {
    const [x, y] = key.split(',').map(Number);
    const room = D.makeRoom(v.n, x, y);
    if (!room || !room.screen.enemies.length) continue;
    const used = new Set();
    const pick = (ok) => { const c = []; for (let ty = 0; ty < 11; ty++) for (let tx = 0; tx < 16; tx++) if (!used.has(tx + ',' + ty) && ok(room.get(tx, ty), tx, ty)) c.push([tx, ty]); return c.length ? c[HH.grand.int(c.length)] : null; };
    const open = (ch, tx, ty) => !W.tt(ch).solid && !W.tt(ch).trig && tx >= 2 && ty >= 2 && tx <= 13 && ty <= 8;
    const far = (tx, ty) => ENTRIES.every(([ex, ey]) => Math.abs(tx * 16 - ex) + Math.abs(ty * 16 - ey) > 56);
    v.plan[key] = room.screen.enemies.map((en) => {
      const sp = en.type === 'sleep'
        ? pick((ch, tx, ty) => ch === '.' && tx >= 3 && tx <= 12 && ty >= 3 && ty <= 7 && room.get(tx, ty + 1) === '.' && room.get(tx, ty - 1) === '.')
        : pick((ch, tx, ty) => open(ch, tx, ty) && far(tx, ty)) || pick(open);
      if (sp) used.add(sp[0] + ',' + sp[1]);
      return sp;
    });
  }
};
// the foes of one room, made from the plan (null when there is no plan)
D.placeFoes = function (room) {
  const v = Gm.vault, plan = v && v.plan && v.plan[room.rx + ',' + room.ry];
  if (!plan || !room.screen) return null;
  const out = [];
  room.screen.enemies.forEach((en, i) => {
    const sp = plan[i];
    if (!sp) return;
    if (en.type === 'sleep') { room.set(sp[0], sp[1], 'Y'); (room.sleepers = room.sleepers || []).push({ tx: sp[0], ty: sp[1], v: en.v }); return; }
    out.push(new HH.Enemy(en.type, en.v, sp[0] * 16, sp[1] * 16, { spawnT: 0 }));
  });
  return out;
};
const spawnEnemies0 = Gm.spawnEnemies;
Gm.spawnEnemies = function (room) {
  if (room.kind === 'dungeon') {
    const es = room.preEnts || D.placeFoes(room);
    room.preEnts = null;
    if (es) { for (const e of es) Gm.spawn(e); return; }
  }
  spawnEnemies0(room);
};

// Room setup after entering: items, traps, shutters.
const enterRoom0 = Gm.enterRoom;
Gm.enterRoom = function (room) {
  if (Gm.player) Gm.player.drag = null;
  enterRoom0(room);
  if (room.kind === 'dungeon') D.setupRoom(room);
  if (room.kind === 'cellar') D.setupCellar(room);
};
D.key = (room) => room.n + ':' + room.rx + ',' + room.ry;
D.setupRoom = function (room) {
  const s = Gm.s, v = Gm.vault, rdef = room.rdef, k = D.key(room);
  s.visited['v' + room.n + ':' + room.rx + ',' + room.ry] = 1;
  for (const [type, vv, count] of room.traps) {
    const spots = rdef.traps || [[2, 2], [13, 2], [2, 8], [13, 8]];
    for (let i = 0; i < count && i < spots.length; i++) Gm.spawn(new HH.Enemy(type, vv, spots[i][0] * 16, spots[i][1] * 16, { spawnT: 0 }));
  }
  if (rdef.boss && !s.flags['boss:' + k]) {
    const b = new HH.Enemy(rdef.boss, Gm.Q.harder ? 1 : 0, 176, 64, { spawnT: 0 });
    Gm.spawn(b);
  }
  if (rdef.boss && s.flags['boss:' + k] && !Gm.vault.def.final && !s.got['vi:' + k + ':hc']) D.spawnItem(room, D.prize(), 'hc');
  if (rdef.boss && s.flags['boss:' + k] && Gm.vault.def.final && !s.got['vi:' + k + ':sh']) D.spawnItem(room, 'shard', 'sh');
  room.pendingShut = false;
  if (rdef.shut && !D.solved(room)) room.pendingShut = true;
  if (rdef.item && !s.got['vi:' + k] && (rdef.how !== 'clear' || v.cleared[k])) D.spawnItem(room, rdef.item);
};
// what a guardian leaves: a heartstone, or an optional vault's own prize
D.prize = () => Gm.vault.def.side ? Gm.vault.def.prize || 'purse' : Gm.vault.def.heart || 'container';
// the doors a sealing room closes: all of them when beating its foes opens it, else its own list
D.sealDirs = function (room) {
  const all = room.rdef.opens !== 'push';
  return (all ? D.DIRS : room.rdef.shut).filter(dir => { const d = room.doors[dir]; return d && d.kind !== 'w' && d.kind !== 'exit' && (all ? !(d.kind === 'b' && !d.open) : d.kind !== 'k' && d.kind !== 'K'); });
};
D.solved = function (room) {
  const rdef = room.rdef, k = D.key(room), s = Gm.s;
  if (rdef.opens === 'push') return !!s.flags['vp:' + k];
  if (rdef.opens === 'boss') return !!s.flags['boss:' + k];
  return !!Gm.vault.cleared[k];
};
// Free floor spot nearest the room centre.
D.itemSpot = function (room) {
  let best = [7, 5], bd = 1e9;
  for (let ty = 2; ty <= 8; ty++) for (let tx = 2; tx <= 13; tx++) {
    if (room.get(tx, ty) !== '_') continue;
    const d = Math.abs(tx - 7.5) * 2 + Math.abs(ty - 5) * 3;
    if (d < bd) { bd = d; best = [tx, ty]; }
  }
  return best;
};
D.spawnItem = function (room, item, tag) {
  const [tx, ty] = D.itemSpot(room);
  const card = typeof item === 'string' && item.startsWith('card:') ? item.slice(5) : null; // a ruin's card (97_ruins.js)
  const kind = item === 'key' ? 'key' : item === 'container' ? 'container' : item === 'shard' ? 'shard' : card ? 'card' : 'item';
  const pk = new HH.Pickup(tx * 16, ty * 16, kind, { timed: false, fixed: true, vaultItem: item, tag: tag || null, item: kind === 'item' ? item : card ? 'card' : undefined, card: card || undefined });
  if (item === 'map') pk.item = 'map';
  if (item === 'compass') pk.item = 'compass';
  Gm.spawn(pk);
  return pk;
};

const collect0 = Gm.collectSpecial;
Gm.collectSpecial = function (pk) {
  if (!pk.vaultItem || Gm.area !== 'dungeon' && Gm.area !== 'cellar') { if (collect0) collect0(pk); return; }
  const s = Gm.s, v = Gm.vault, room = Gm.room;
  const k = room.kind === 'cellar' ? v.n + ':cellar:' + room.cellar : D.key(room);
  s.got['vi:' + k + (pk.tag ? ':' + pk.tag : '')] = 1;
  const it = pk.vaultItem;
  if (it === 'key') { s.keys[v.n] = (s.keys[v.n] || 0) + 1; HH.sfx && HH.sfx('key'); return; }
  if (it === 'map' || it === 'compass') { s.flags[it + ':' + v.n] = 1; Gm.player.holdUp(it, 40); HH.sfx && HH.sfx('item'); return; }
  if (it === 'shard') {
    HH.items.give('shard');
    s.flags['done:' + v.n] = 1;
    s.hp = s.maxHp;
    Gm.player.holdUp('shard', 200);
    const left = HH.SHARDS - s.shards;
    Gm.say('A RELIC SHARD! ' + (left <= 0 ? 'THE TIDESTONE IS WHOLE AT LAST.' : left + ' MORE TO FIND.'), { wait: false, hold: 160 });
    if (v.def.final) Gm.finishQuest(); else Gm.after(210, () => D.leave());
    return;
  }
  if (it.startsWith('card:')) { // a ruin's card; shells when the card game is off
    const id = it.slice(5);
    if (HH.ruins && HH.ruins.cardOn() && HH.cardcollect && HH.cards.CARDS[id]) { HH.cardcollect.give([id]); HH.sfx && HH.sfx('item'); Gm.say('A CARD! ' + HH.cards.CARDS[id].name + ' JOINS YOUR CARDS.', { wait: false, hold: 120 }); }
    else { HH.items.give('shells50'); Gm.say('AN OLD PURSE: 50 SHELLS!', { wait: false, hold: 120 }); }
    return;
  }
  const name = HH.items.give(it);
  Gm.player.holdUp(it, 60);
  if (it !== 'container' && it !== 'bombs4' && it !== 'piece') Gm.say((it === 'purse' ? (room.rdef && room.rdef.drop ? 'A HIDDEN STASH: A ' : 'THE GUARDIAN\'S HOARD: A ') : 'YOU FOUND THE ') + name + '!', { wait: false, hold: 120 });
};

// ---------- per-frame vault logic ----------
const tick0 = Gm.areaTick;
Gm.areaTick = function () {
  if (tick0) tick0();
  if ((Gm.area !== 'dungeon' && Gm.area !== 'cellar') || !Gm.vault || Gm.transition || Gm.scroll) return;
  const room = Gm.room, p = Gm.player;
  if (room.kind === 'cellar') return;
  const k = D.key(room);
  // room cleared
  const live = Gm.ents.some(e => e.isEnemy && !e.dead && !e.def.trap);
  if (!live && !Gm.vault.cleared[k] && Gm.vault.enteredT !== undefined) {
    Gm.vault.cleared[k] = true;
    if (room.rdef.item && room.rdef.how === 'clear' && !Gm.s.got['vi:' + k]) { D.spawnItem(room, room.rdef.item); HH.sfx && HH.sfx('secret'); }
  }
  // A room that seals drags the hero in past the doorway (there is no stepping back out), then its
  // shutters slam. One that opens when its foes (or its guardian) are beaten seals every door, locked
  // ones too; a hidden cracked wall stays hidden. They open again when the room is solved.
  if (room.pendingShut) {
    const f = p.feet();
    const inside = f.x >= 34 && f.x + f.w <= 222 && f.y >= 34 && f.y + f.h <= 142;
    if (inside && !p.drag) {
      room.pendingShut = false;
      for (const dir of D.sealDirs(room)) { room.doors[dir].shut = true; D.paintDoor(room, dir, '|', '_'); }
      HH.sfx && HH.sfx('shut');
    } else if (!inside && !p.drag && !p.kb) {
      // pulled in from whichever edge the hero stands at, to a few pixels past the doorway
      const dx = f.x < 34 ? 1 : f.x + f.w > 222 ? -1 : 0, dy = dx ? 0 : f.y < 34 ? 1 : f.y + f.h > 142 ? -1 : 0;
      const need = dx > 0 ? 34 - f.x : dx < 0 ? f.x + f.w - 222 : dy > 0 ? 34 - f.y : f.y + f.h - 142;
      if (dx || dy) p.drag = { dx, dy, left: need + 6 };
    }
  }
  if (room.rdef.shut && !room.pendingShut && D.solved(room) && D.DIRS.some(d => room.doors[d] && room.doors[d].shut)) {
    // a gold door behind the bars opens with them when the hero already holds the big key
    for (const dir of D.DIRS) if (room.doors[dir] && room.doors[dir].shut) {
      const d = room.doors[dir]; d.shut = false;
      if (d.kind === 'K' && !d.open && HH.bigkey && HH.bigkey.has(Gm.vault.n)) { D.openDoor(dir, true); continue; }
      D.paintDoor(room, dir, d.open ? '_' : D.closedCh(d.kind), '_');
    }
    HH.sfx && HH.sfx('secret');
  }
  Gm.vault.enteredT = (Gm.vault.enteredT || 0) + 1;
  // locked doors open when the hero walks into them holding a key
  if (p.pushT >= 2) {
    const [dx, dy] = HH.DIRS[p.dir];
    const f = p.feet();
    const tx = Math.floor((f.x + f.w / 2 + dx * 9) / 16), ty = Math.floor((f.y + f.h / 2 + dy * 9) / 16);
    const ch = room.get(tx, ty);
    if (ch === '=' || ch === D.BIGDOOR) D.tryUnlock(p.dir);
  }
  D.checkEdges();
};
D.tryUnlock = function (dir) {
  const s = Gm.s, n = Gm.vault.n;
  const d = Gm.room.doors[dir];
  if (d && d.kind === 'K' && !d.open && D.tryBig) { D.tryBig(dir); return; }
  if (!d || d.kind !== 'k' || d.open) return;
  if (!s.items.mkey) { if (!(s.keys[n] > 0)) return; s.keys[n]--; }
  D.openDoor(dir, true);
  HH.sfx && HH.sfx('unlock');
};
D.checkEdges = function () {
  const p = Gm.player, room = Gm.room;
  let dir = null;
  if (p.x < -3) dir = 'left'; else if (p.x > 243) dir = 'right'; else if (p.y < -3) dir = 'up'; else if (p.y > 163) dir = 'down';
  if (!dir) return;
  const door = room.doors[dir];
  if (door && door.kind === 'exit') { D.leave(); return; }
  const [dx, dy] = D.DOOR[dir].d;
  const to = D.makeRoom(room.n, room.rx + dx, room.ry + dy);
  if (!to) { p.x = HH.clamp(p.x, 0, 240); p.y = HH.clamp(p.y, 0, 160); return; }
  to.preEnts = D.placeFoes(to); // already standing in place while the room scrolls in
  Gm.vault.enteredT = undefined;
  Gm.beginScroll(dx, dy, to);
};

// ---------- bombs, pushing, stairs ----------
Gm.bombHook = function (cx, cy) {
  if (Gm.area !== 'dungeon') return;
  const room = Gm.room;
  for (const dir of D.DIRS) {
    const d = room.doors[dir];
    if (!d || d.kind !== 'b' || d.open) continue;
    const [tx, ty] = D.DOOR[dir].inner[0];
    const ix = tx * 16 + (dir === 'up' || dir === 'down' ? 16 : 8), iy = ty * 16 + 8;
    if (Math.hypot(ix - cx, iy - cy) < 30) { D.openDoor(dir, true); HH.puff(tx * 16, ty * 16); Gm.secret(); }
  }
};
Gm.pushHook = function (ch, tx, ty) {
  if (Gm.area !== 'dungeon') return undefined;
  const r = Gm.room, rd = r.rdef;
  if (!rd || !rd.push || ch !== 'B') return false;
  if (Gm.s.flags['vp:' + D.key(r)]) return false;
  if (rd.opens === 'push' || rd.stairs || rd.push) {
    // shutter rooms keep the block fixed until the enemies are gone
    if (rd.shut && rd.opens !== 'push' && !D.solved(r)) return false;
  }
  return tx === rd.push[0] && ty === rd.push[1];
};
Gm.onPushed = function () {
  if (Gm.area !== 'dungeon') return;
  const r = Gm.room, rd = r.rdef;
  Gm.s.flags['vp:' + D.key(r)] = 1;
  if (rd.stairs) Gm.after(16, () => { r.set(rd.stairs[0], rd.stairs[1], 's'); Gm.secret(); });
};
const trig0 = Gm.areaTrigger;
Gm.areaTrigger = function (trig, tx, ty) {
  if (Gm.area === 'dungeon' && Gm.room.kind === 'dungeon' && trig === 'stairs') {
    const rd = Gm.room.rdef;
    if (rd.cellar) { const from = { x: Gm.room.rx, y: Gm.room.ry, tx, ty }; Gm.player.state = 'busy'; Gm.player.timer = 40; HH.sfx && HH.sfx('stairs'); Gm.fade(() => D.openCellar(rd.cellar, from)); }
    return;
  }
  if (Gm.area === 'dungeon' && Gm.room.kind === 'cellar' && trig === 'stairs') {
    const from = Gm.room.from;
    Gm.player.state = 'busy'; Gm.player.timer = 40; HH.sfx && HH.sfx('stairs');
    Gm.fade(() => {
      Gm.sx = from.x; Gm.sy = from.y;
      const room = D.makeRoom(Gm.vault.n, from.x, from.y);
      Gm.player.x = from.tx * 16; Gm.player.y = (from.ty + 1) * 16; Gm.player.dir = 'down'; Gm.player.state = 'walk';
      Gm.enterRoom(room);
    });
    return;
  }
  if (trig0) trig0(trig, tx, ty);
};
const CELLAR = [
  'ZZZZZZZZZZZZZZZZ', 'ZZZZZZZZZZZZZZZZ', 'ZZZZZZZZZZZZZZZZ', 'ZZ############ZZ',
  'ZZ#__________#ZZ', 'ZZ#s_________#ZZ', 'ZZ#__________#ZZ', 'ZZ############ZZ',
  'ZZZZZZZZZZZZZZZZ', 'ZZZZZZZZZZZZZZZZ', 'ZZZZZZZZZZZZZZZZ',
];
D.openCellar = function (id, from) {
  const def = Gm.vault.def;
  const room = new W.Room(CELLAR, HH.gfx.DPAL[def.pal % HH.gfx.DPAL.length], { kind: 'cellar', cellar: id, from, n: Gm.vault.n });
  const p = Gm.player;
  p.x = 64; p.y = 80; p.dir = 'right'; p.state = 'walk';
  Gm.enterRoom(room);
};
D.setupCellar = function (room) {
  const c = Gm.vault.def.cellars[room.cellar];
  if (c.item && !Gm.s.got['vi:' + Gm.vault.n + ':cellar:' + room.cellar]) {
    Gm.spawn(new HH.Pickup(176, 80, 'item', { timed: false, fixed: true, vaultItem: c.item, item: c.item }));
  }
};

// ---------- bosses ----------
Gm.onBossDead = function (e) {
  if (Gm.area !== 'dungeon' || (e.def && e.def.bossPart)) return;
  const room = Gm.room, k = D.key(room);
  Gm.s.flags['boss:' + k] = 1;
  HH.sfx && HH.sfx('bossdie');
  for (const x of Gm.ents) if (x.isEnemy && x.def.bossPart && !x.dead) { x.dead = true; HH.puff(x.x, x.y); }
  if (Gm.vault.def.final) { Gm.after(60, () => { if (!Gm.s.got['vi:' + k + ':sh']) D.spawnItem(room, 'shard', 'sh'); }); return; }
  Gm.after(40, () => { if (!Gm.s.got['vi:' + k + ':hc']) D.spawnItem(room, D.prize(), 'hc'); });
};
const killed0 = Gm.onEnemyKilled;
Gm.onEnemyKilled = function (e) {
  if (e.def && (e.def.noDrop || e.def.boss || e.def.bossPart)) { Gm.kills = (Gm.kills || 0) + 1; return; }
  killed0(e);
};

// Enemies stay inside vault rooms (out of the doorways).
const blocked0 = HH.Enemy.prototype.blockedAt;
HH.Enemy.prototype.blockedAt = function (x, y) {
  const r = Gm.room;
  if (r && (r.kind === 'dungeon' || r.kind === 'cellar') && (x < 32 || y < 32 || x > 208 || y > 128)) return true;
  return blocked0.call(this, x, y);
};

// ---------- saving, dying, HUD ----------
Gm.savePos = function (s) {
  const v = Gm.vault;
  if (!v) return;
  s.sx = v.ret.sx; s.sy = v.ret.sy; s.px = v.ret.x - 8; s.py = v.ret.y;
};
const respawn0 = Gm.respawn;
Gm.respawn = function () {
  if (Gm.vault) {
    const v = Gm.vault;
    Gm.s.hp = Math.min(Gm.s.maxHp, 48);
    Gm.player = new HH.Player(120, 136);
    D.arrive(Gm.player, v.def);
    Gm.vault = { n: v.n, def: v.def, ret: v.ret, cleared: {}, solved: {} };
    D.plan(Gm.vault);
    Gm.area = 'dungeon';
    Gm.sx = v.def.entry[0]; Gm.sy = v.def.entry[1];
    Gm.enterRoom(D.makeRoom(v.n, Gm.sx, Gm.sy));
    return;
  }
  respawn0();
};
Gm.keyCount = function () {
  if (!Gm.vault) return 0;
  return Gm.s.items.mkey ? 'A' : (Gm.s.keys[Gm.vault.n] || 0);
};
Gm.areaLabel = function () { return Gm.vault && (Gm.area === 'dungeon' || Gm.area === 'cellar') ? Gm.vault.def.short || (Gm.vault.def.ruin ? 'RUIN' : 'VAULT ' + Gm.vault.n) : ''; };
// the compass marks a vault's guardian until it is beaten
Gm.compassMarks = function (n, k) { const s = Gm.s; return !!(s.flags['comp:' + n] || s.flags['compass:' + n]) && !s.flags['boss:' + n + ':' + k]; };
Gm.drawDungeonMap = function (ctx, x, y) {
  const g = HH.gfx, v = Gm.vault, s = Gm.s;
  g.fillRect(ctx, x - 1, y - 1, 66, 34, 'g4');
  if (!v) return;
  const hasMap = s.flags['map:' + v.n], hasComp = s.flags['comp:' + v.n] || s.flags['compass:' + v.n];
  for (const key of Object.keys(v.def.rooms)) {
    const [rx, ry] = key.split(',').map(Number);
    const seen = s.visited['v' + v.n + ':' + key];
    if (!seen && (!hasMap || v.def.rooms[key].drop)) continue; // a drop-in room is on no map
    g.fillRect(ctx, x + rx * 8 + 1, y + ry * 4, 6, 3, seen ? 'b2' : 'b4');
  }
  if (hasComp) {
    const bk = Object.keys(v.def.rooms).find(k => v.def.rooms[k].boss);
    if (bk && Gm.compassMarks(v.n, bk) && (HH.frame >> 3) & 1) { const [bx, by] = bk.split(',').map(Number); g.fillRect(ctx, x + bx * 8 + 3, y + by * 4 + 1, 2, 1, 'r2'); }
  }
  const rx = Gm.room.kind === 'cellar' ? Gm.room.from.x : Gm.room.rx, ry = Gm.room.kind === 'cellar' ? Gm.room.from.y : Gm.room.ry;
  // you are here: the current room flashes between bright yellow and a white frame around it
  const hx = x + rx * 8, hy = y + ry * 4;
  if ((HH.frame >> 4) & 1) g.fillRect(ctx, hx + 1, hy, 6, 3, 'y1');
  else { g.fillRect(ctx, hx, hy - 1, 8, 5, 'w'); g.fillRect(ctx, hx + 1, hy, 6, 3, 'b2'); g.fillRect(ctx, hx + 3, hy + 1, 2, 1, 'y2'); }
};

})(globalThis.HH = globalThis.HH || {});

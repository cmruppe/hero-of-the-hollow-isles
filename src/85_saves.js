// Saves: 3 slots in localStorage, options, and portable save codes.
(function (HH) {
'use strict';
const Gm = HH.game;
const SV = HH.saves = { slot: null };
HH.options = { gfx: 'modern', haptics: true, controls: 'auto', touchStyle: 'classic', speed: 1, colorBlind: false, diagonal: false, holdAttack: false, showMap: false, playTimer: false, autosave: true, autoCure: true, music: 0.6, sfx: 0.8 };

// Test and debug helper: start Quest 1 with a fresh in-memory save (no file slot).
HH.quickStart = function (opts) {
  opts = opts || {};
  const save = HH.game.newSave(opts.name || 'WREN', { quest: opts.quest || 1, sword: opts.sword === undefined ? 1 : opts.sword });
  HH.saves.startFrom(save, opts.slot);
  return save;
};

const KEY = (i) => 'hh.slot.' + i;

SV.read = function (i) {
  const t = HH.store.get(KEY(i));
  if (!t) return null;
  try { const s = JSON.parse(t); return s && s.v ? s : null; } catch (e) { return null; }
};
SV.list = () => [0, 1, 2].map(SV.read);
SV.erase = (i) => HH.store.del(KEY(i));
SV.write = (i, save) => HH.store.set(KEY(i), JSON.stringify(save));

// Copy of the running save with the current position.
SV.snapshot = function () {
  const s = JSON.parse(JSON.stringify(Gm.s));
  if (Gm.area === 'cave' && Gm.cave) { s.sx = Gm.cave.ret.sx; s.sy = Gm.cave.ret.sy; s.px = Gm.cave.ret.x; s.py = Gm.cave.ret.y; }
  else if (Gm.area === 'ow') { s.sx = Gm.sx; s.sy = Gm.sy; s.px = Math.round(Gm.player.x / 8) * 8; s.py = Math.round(Gm.player.y / 8) * 8; }
  else if (Gm.savePos) Gm.savePos(s);
  s.hp = Math.max(s.hp, 48);
  return s;
};
SV.saveCurrent = function () {
  if (SV.slot === null || !Gm.s) return false;
  const ok = SV.write(SV.slot, SV.snapshot());
  if (ok !== false) Gm.savedFrames = Gm.s.frames;
  return ok;
};
SV.autosave = function () { return SV.saveCurrent(); };

// Older saves picked an Original or Expanded mode. There is one rule set now: arrows are counted
// for everyone, so an Original save that could already shoot gets a full quiver.
SV.migrate = function (save) {
  const orig = save.expanded === false;
  // Expanded saves could always spin; the Tide Whirl is now an errand reward
  if (save.expanded === true && save.items) save.items.spin = 1;
  delete save.expanded;
  if (!save.maxArrows) save.maxArrows = 30;
  if (!(save.arrows >= 0)) save.arrows = 0;
  if (orig && save.items && save.items.arrows && !save.arrows) save.arrows = save.maxArrows;
  return save;
};

// ---------- the 32x16 world (Phase 9) ----------
// Saves made before the map doubled (no w, or w 1) name 16x8 screens. Each old screen is a 2x2 block
// now; a screen that held a cave or vault maps to the screen that holds it today.
SV.OW_COLS = 32; SV.OW_ROWS = 16;
const OLD_SCREENS = {
  1: '7,7>14,15;6,7>13,15;8,7>16,15;7,6>14,13;2,5>5,11;5,6>10,13;4,6>8,12;8,5>16,10;9,6>18,13;0,3>0,7;8,3>16,6;4,4>8,8;0,5>1,10;9,3>19,6;6,4>13,9;5,2>10,5;3,1>6,3;8,2>17,5;9,0>18,1;6,1>12,2;0,0>1,1;2,1>4,3;1,1>1,2;8,0>16,0;6,0>13,1;10,7>20,14;12,7>24,14;11,4>23,8;13,6>27,12;10,3>21,7;12,5>25,11;15,7>30,14;15,5>31,11;13,1>26,2;15,0>30,0;13,0>27,0;15,2>31,5;14,1>27,3;15,1>30,3;10,1>20,3;12,2>24,4;10,0>21,0;12,0>25,0;6,5>13,11;9,7>18,15;4,1>9,3;7,3>15,7;12,4>25,8;11,3>23,7;5,5>10,10;13,2>27,5;8,1>17,3;2,0>4,0;9,4>19,8;2,4>4,8;14,6>28,12;11,1>24,0;2,2>5,4;7,2>14,5;9,2>18,4;13,3>26,6;14,2>29,4;5,3>10,6;1,3>3,6;4,0>8,0;11,6>22,12;14,0>28,0;1,0>3,0;0,6>0,12;11,0>23,0;7,0>15,0;4,2>8,4',
  2: '7,7>14,15;9,7>19,14;6,7>13,15;8,6>17,13;5,5>10,10;2,4>5,9;4,4>9,9;7,5>14,11;4,6>9,12;1,2>5,4;6,2>12,5;3,3>6,7;0,5>1,11;9,4>18,8;6,4>13,8;4,2>8,5;3,1>7,3;9,2>19,4;9,0>18,0;5,1>11,2;2,0>4,1;0,1>4,3;2,1>5,2;7,0>14,0;8,0>16,1;11,7>23,14;14,7>28,15;12,5>24,11;10,6>21,13;12,3>24,7;11,4>22,8;15,6>30,13;13,7>27,15;14,1>28,3;13,0>27,1;15,0>30,1;13,2>27,5;14,0>29,0;15,3>31,6;11,0>23,1;10,1>22,3;12,0>25,1;12,2>25,5;2,3>5,6;1,6>2,10;3,0>6,0;8,3>16,7;15,5>31,10;11,3>22,7;7,3>14,7;14,6>28,13;9,1>17,3;1,0>3,1;5,3>10,6;13,6>27,13;3,5>7,10;10,0>21,0;5,6>10,12;4,3>8,7;8,2>17,4;14,3>29,6;14,2>28,4;3,6>7,12;1,7>3,14;5,0>10,0;1,1>3,3;13,4>27,8;11,1>22,2;15,1>30,2;6,0>13,0;0,0>1,0;10,2>21,4',
};
const oldTable = (save) => {
  const t = {};
  for (const p of OLD_SCREENS[save.quest === 2 && !save.custom ? 2 : 1].split(';')) { const [a, b] = p.split('>'); t[a] = b.split(',').map(Number); }
  return t;
};
function upTo2(save, Q) {
  save.w = 2;
  const tab = oldTable(save);
  const vis = {};
  for (const k of Object.keys(save.visited || {})) {
    if (!k.startsWith('ow:')) { vis[k] = 1; continue; }
    const [x, y] = k.slice(3).split(',').map(Number);
    for (let i = 0; i < 4; i++) vis['ow:' + (x * 2 + (i & 1)) + ',' + (y * 2 + (i >> 1))] = 1;
  }
  save.visited = vis;
  if (save.sx !== null && save.sx !== undefined) {
    const t = tab[save.sx + ',' + save.sy];
    const px = save.px === undefined || save.px === null ? 120 : save.px, py = save.py === undefined || save.py === null ? 96 : save.py;
    if (t) [save.sx, save.sy] = t;
    else { save.sx = save.sx * 2 + (px >= 128 ? 1 : 0); save.sy = save.sy * 2 + (py >= 88 ? 1 : 0); }
  }
  // tile changes: a hidden cave already opened stays open on its new screen; other changes (a burnt
  // thicket, a moved boulder) are on screens that no longer line up, so they reset
  const flags = save.flags || {}, open = [];
  for (const k of Object.keys(flags)) {
    if (!k.startsWith('o:')) continue;
    const t = tab[k.slice(2)];
    if (t && Object.values(flags[k]).some(ch => ch === 'D' || ch === 'S')) open.push(t);
    delete flags[k];
  }
  reopen(flags, open, Q);
}
// hidden caves already opened: their doors open again on the screens that hold them now
function reopen(flags, open, Q) {
  if (!open.length || !Q) return;
  const ow = HH.quests.overworld(Q);
  for (const [x, y] of open) {
    const sc = ow.get(x, y);
    for (const d of (sc && sc.info.doors) || []) {
      if (d.kind !== 'cave' || !d.hidden) continue;
      (flags['o:' + x + ',' + y] = flags['o:' + x + ',' + y] || {})[d.y * 16 + d.x] = d.hidden === 'bomb' ? 'D' : 'S';
    }
  }
}

// ---------- the underground (Phase 10) ----------
// Saves before w 3 name vault rooms where the vault tables draw them; the vaults now lie under the
// map, so each room key moves (def.under.remap). A few caves moved to make room (QS.CAVE_MOVES):
// a w 2 save's tile changes on those screens reset, and an opened hidden cave stays open.
function movedCaves(save, Q) {
  const t = !save.custom && HH.quests.CAVE_MOVES && HH.quests.CAVE_MOVES[save.quest === 2 ? 2 : 1];
  if (!t) return;
  const flags = save.flags || (save.flags = {}), open = [];
  for (const p of t.split(';')) {
    const [a, b] = p.split('>');
    if (flags['o:' + a] && Object.values(flags['o:' + a]).some(ch => ch === 'D' || ch === 'S')) open.push(b.split(',').map(Number));
    delete flags['o:' + a]; delete flags['o:' + b];
  }
  reopen(flags, open, Q);
}
const DD = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ROOM = /^(vp|boss|vi):(\d+):(\d+,\d+)(.*)$/, DOOR = /^dr:(\d+):(\d+),(\d+),(\w+)$/;
function upVaults(save, Q) {
  const vaults = (Q && Q.vaults) || {};
  const rm = (n) => vaults[n] && vaults[n].under && vaults[n].under.remap;
  const vis = {};
  for (const k of Object.keys(save.visited || {})) {
    const m = /^v(\d+):(\d+,\d+)$/.exec(k), r = m && rm(m[1]);
    vis[r && r[m[2]] ? 'v' + m[1] + ':' + r[m[2]] : k] = save.visited[k];
  }
  save.visited = vis;
  for (const bag of [save.flags || {}, save.got || {}]) {
    const out = {};
    for (const k of Object.keys(bag)) {
      let nk = k, m = ROOM.exec(k), r;
      if (m && (r = rm(m[2])) && r[m[3]]) nk = m[1] + ':' + m[2] + ':' + r[m[3]] + m[4];
      else if ((m = DOOR.exec(k)) && (r = rm(m[1]))) {
        const ax = +m[2], ay = +m[3], a = ax + ',' + ay, b = (ax + DD[m[4]][0]) + ',' + (ay + DD[m[4]][1]);
        if (r[a] && r[b]) {
          const [Ax, Ay] = r[a].split(',').map(Number), [Bx, By] = r[b].split(',').map(Number);
          const nd = Object.keys(DD).find(d => DD[d][0] === Bx - Ax && DD[d][1] === By - Ay);
          if (nd) nk = HH.dungeon.doorKey(m[1], Ax, Ay, nd);
        }
      }
      out[nk] = bag[k];
    }
    for (const k of Object.keys(bag)) delete bag[k];
    Object.assign(bag, out);
  }
}
SV.upWorld = function (save, Q) {
  const w = save.w || 1;
  if (w >= 3) return save;
  if (w < 2) upTo2(save, Q); else movedCaves(save, Q);
  upVaults(save, Q);
  save.w = 3;
  return save;
};

SV.questFor = function (save) {
  if (save.custom && HH.custom) return HH.custom.questFor(save.custom);
  if (save.quest === 2 && HH.quests.q2) return HH.quests.q2();
  return HH.quests.q1();
};
SV.startFrom = function (save, slot) {
  SV.slot = slot === undefined ? null : slot;
  SV.migrate(save);
  const Q = SV.questFor(save);
  SV.upWorld(save, Q);
  Gm.start(Q, save);
  if (save.px !== undefined && save.px !== null && Gm.area === 'ow') {
    Gm.player.x = save.px; Gm.player.y = save.py;
    Gm.placePlayerSafe();
  }
  if (Gm.afterLoad) Gm.afterLoad(save);
  HH.setState('play');
};
SV.load = function (i) { const s = SV.read(i); if (s) { SV.startFrom(s, i); Gm.savedFrames = s.frames || 0; } return !!s; }; // loaded: nothing new yet

// ---------- save codes ----------
// Code = 'HH1.' + base64url(utf8(JSON)) + '.' + checksum. Visited screens pack into a bitmask.
SV.encode = function (save) {
  const c = JSON.parse(JSON.stringify(save));
  const vis = c.visited || {};
  let bits = '';
  const old = (c.w || 1) < 2, cols = old ? 16 : SV.OW_COLS, n = old ? 128 : SV.OW_COLS * SV.OW_ROWS;
  for (let i = 0; i < n; i++) bits += vis['ow:' + (i % cols) + ',' + ((i / cols) | 0)] ? '1' : '0';
  let hex = '';
  for (let i = 0; i < n; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  const other = {};
  for (const k of Object.keys(vis)) if (!k.startsWith('ow:')) other[k] = 1;
  c.visited = { m: hex, o: Object.keys(other) };
  const body = HH.b64enc(HH.utf8(JSON.stringify(c)));
  return 'HH1.' + body + '.' + (HH.hash(body) % 1679616).toString(36).padStart(4, '0');
};
SV.decode = function (code) {
  code = String(code || '').replace(/\s+/g, '');
  const m = /^HH1\.([A-Za-z0-9_-]+)\.([0-9a-z]{4})$/.exec(code);
  if (!m) return { error: 'THAT IS NOT A SAVE CODE.' };
  if ((HH.hash(m[1]) % 1679616).toString(36).padStart(4, '0') !== m[2]) return { error: 'THE CODE HAS A TYPO. CHECK IT AND TRY AGAIN.' };
  let c;
  try { c = JSON.parse(HH.unutf8(HH.b64dec(m[1]))); } catch (e) { return { error: 'THE CODE COULD NOT BE READ.' }; }
  if (!c || c.v !== 1 || typeof c.items !== 'object') return { error: 'THE CODE IS FROM AN UNKNOWN VERSION.' };
  const vis = {};
  if (!c.w) c.w = 1; // a code from before the map doubled: converted when the game starts
  const hex = (c.visited && c.visited.m) || '';
  const cols = c.w < 2 ? 16 : SV.OW_COLS;
  for (let i = 0; i < hex.length; i++) {
    const n = parseInt(hex[i], 16);
    for (let b = 0; b < 4; b++) if (n & (8 >> b)) { const k = i * 4 + b; vis['ow:' + (k % cols) + ',' + ((k / cols) | 0)] = 1; }
  }
  for (const k of (c.visited && c.visited.o) || []) vis[k] = 1;
  c.visited = vis;
  const base = Gm.newSave(c.name);
  return { save: Object.assign(base, c) };
};

// ---------- options ----------
const OPT_KEY = 'hh.options';
HH.saveOptions = function () {
  const o = Object.assign({}, HH.options, { keys: HH.input.map });
  HH.store.set(OPT_KEY, JSON.stringify(o));
};
HH.loadOptions = function () {
  const t = HH.store.get(OPT_KEY);
  if (!t) return;
  try {
    const o = JSON.parse(t);
    if (o.keys) {
      const I = HH.input, old = I.OLD_DEFAULTS || {};
      const moved = [];
      for (const k of Object.keys(I.map)) if (Array.isArray(o.keys[k])) { const m = old[k] && old[k].includes(o.keys[k].join()); I.map[k] = m ? I.DEFAULT_MAP[k].slice() : o.keys[k]; if (m) moved.push(k); }
      // a new default never takes a key the player gave to something else
      for (const k of moved) I.map[k] = I.map[k].filter(c => !Object.keys(I.map).some(j => j !== k && !moved.includes(j) && I.map[j].includes(c)));
      delete o.keys;
    }
    Object.assign(HH.options, o);
  } catch (e) { /* ignore bad options */ }
  if (HH.gfx.setColorBlind && HH.options.colorBlind) HH.gfx.setColorBlind(true);
};

})(globalThis.HH = globalThis.HH || {});

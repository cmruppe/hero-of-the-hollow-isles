// Vaults redrawn (V3): a save made before keeps what it can. QS.VAULT_LAYOUT names each quest's
// vault layout (Quest 1 redrawn in V3a, Quest 2 in V3b); a save remembers the one it was made with (save.vl, 1 if none).
// Loading an older one, each vault of that quest:
//  - starts fresh: its doors shut again, its foes, mini-boss and guardian back, its small keys gone;
//  - but what was taken from it stays taken: each item the old layout held and the save had picked up
//    (map, compass, the major item, a bottle, the shard...) marks the same kind of item taken in the
//    new layout, so nothing comes twice and nothing is lost;
//  - a finished vault (its shard won) stays finished: guardian and mini-boss beaten, the big key held,
//    every lock and cracked wall open and every block pushed.
// OLD_VAULTS[quest][vault]: the old layout of each redrawn vault: remap (room as once drawn in the vault tables ->
// room as it lay under the map, for saves older still, w < 3) and spots (where each item lay: room,
// room:hc for the guardian's heart, room:sh for the last vault's shard, cellar:c1 for the big chest).
(function (HH) {
'use strict';
const QS = HH.quests, SV = HH.saves;
QS.VAULT_LAYOUT = { 1: 2, 2: 2 };
const OLD_VAULTS = {
  1: {
      1: { remap: {'3,7': '1,0', '3,6': '1,1', '2,6': '2,1', '4,6': '0,1', '2,5': '2,2', '3,5': '1,2', '4,5': '0,2', '3,4': '1,3', '4,4': '0,3', '3,3': '2,3', '3,2': '2,4', '3,1': '2,5'},
        spots: '2,1=key 0,1=compass 2,2=map 1,2=key 0,2=key 0,3=bombs4 2,4:hc=container 2,5=shard 3,2=purse cellar:c1=boom1' },
      2: { remap: {'4,7': '1,0', '4,6': '1,1', '3,6': '0,1', '5,6': '2,1', '3,5': '0,2', '4,5': '1,2', '5,5': '2,0', '5,4': '0,3', '4,4': '1,3', '3,4': '2,3', '4,3': '1,4', '4,2': '1,5', '4,1': '1,6'},
        spots: '0,1=key 2,1=map 0,2=compass 1,2=key 2,0=key 1,3=bottle 2,3=key 1,4=bombs4 1,5:hc=container 1,6=shard 3,0=purse cellar:c1=bow' },
      3: { remap: {'2,7': '1,0', '2,6': '1,1', '1,6': '2,1', '3,6': '0,1', '2,5': '1,2', '3,5': '0,2', '3,4': '0,3', '2,4': '2,2', '2,3': '3,2', '1,3': '4,2', '2,2': '3,3', '2,1': '3,4'},
        spots: '1,1=key 2,1=map 0,1=key 1,2=compass 0,2=key 2,2=key 4,2=bombs4 3,3:hc=container 3,4=shard 1,3=purse cellar:c1=raft' },
      4: { remap: {'5,7': '1,6', '5,6': '1,5', '4,6': '0,5', '6,6': '2,5', '5,5': '1,4', '4,5': '0,4', '6,5': '2,4', '6,4': '2,3', '5,4': '1,3', '5,3': '1,2', '4,3': '0,2', '5,2': '1,1', '5,1': '1,0'},
        spots: '0,5=key 2,5=compass 1,4=key 0,4=map 2,4=key 1,3=bombs4 1,2=key 1,1:hc=container 1,0=shard cellar:c1=ladder' },
      5: { remap: {'3,7': '1,0', '3,6': '1,1', '2,6': '0,1', '4,6': '2,1', '3,5': '1,2', '2,5': '0,2', '4,5': '2,2', '4,4': '2,3', '3,4': '1,3', '3,3': '1,4', '2,3': '0,4', '3,2': '1,5', '3,1': '1,6'},
        spots: '0,1=key 2,1=key 1,2=map 0,2=compass 2,2=key 1,4=bombs4 0,4=key 1,5:hc=container 1,6=shard cellar:c1=horn' },
      6: { remap: {'4,7': '1,0', '4,6': '1,1', '3,6': '2,1', '5,6': '0,1', '4,5': '1,2', '3,5': '2,2', '5,5': '0,2', '5,4': '0,3', '4,4': '1,3', '4,3': '1,4', '3,3': '2,4', '4,2': '1,5', '4,1': '0,5'},
        spots: '2,1=key 0,1=compass 1,2=key 2,2=map 0,2=key 1,4=key 2,4=bombs4 1,5:hc=container 0,5=shard cellar:c1=wand' },
      7: { remap: {'3,7': '0,1', '3,6': '1,1', '2,6': '1,0', '4,6': '1,2', '3,5': '2,1', '2,5': '2,0', '4,5': '1,3', '4,4': '2,3', '3,4': '2,2', '3,3': '3,2', '2,3': '4,2', '3,2': '3,3', '3,1': '3,4'},
        spots: '1,0=key 1,2=map 2,1=key 2,0=compass 1,3=key 3,2=key 4,2=bombs4 3,3:hc=container 3,4=shard cellar:c1=bracer' },
      8: { remap: {'4,7': '1,0', '4,6': '1,1', '3,6': '0,1', '5,6': '2,1', '4,5': '1,2', '3,5': '0,2', '5,5': '2,2', '5,4': '2,3', '4,4': '1,3', '4,3': '1,4', '3,4': '0,3', '4,2': '1,5', '4,1': '1,6'},
        spots: '0,1=key 2,1=map 1,2=key 0,2=compass 2,2=key 1,3=mkey 1,4=key 0,3=candle2 1,5:hc=container 1,6=shard cellar:c1=arrows2' },
      9: { remap: {'3,7': '1,0', '3,6': '1,1', '2,6': '0,1', '4,6': '2,1', '3,5': '1,2', '2,5': '0,2', '4,5': '2,2', '4,4': '2,3', '3,4': '1,3', '2,4': '0,3', '3,3': '1,4', '2,3': '0,4', '3,2': '1,5', '3,1': '1,6'},
        spots: '0,1=key 2,1=map 1,2=key 0,2=compass 2,2=key 0,3=key 1,4=bombs4 0,4=key 1,6:sh=shard cellar:c1=ring2' },
  },
  2: {
      1: { remap: {'4,7': '1,0', '3,7': '0,0', '4,6': '1,1', '5,6': '2,1', '6,6': '3,1', '3,6': '0,1', '4,5': '1,2', '5,5': '2,2', '3,5': '0,2', '3,4': '0,3', '4,4': '1,3', '4,3': '2,3', '4,2': '3,3'},
        spots: '0,0=key 2,1=map 3,1=key 0,1=compass 1,2=key 0,2=key 0,3=bombs4 2,3:hc=container 3,3=shard 2,0=purse cellar:c1=ladder' },
      2: { remap: {'3,7': '2,5', '2,7': '1,5', '3,6': '2,4', '4,6': '3,4', '2,6': '1,4', '3,5': '2,3', '4,5': '3,3', '2,5': '1,3', '1,5': '0,3', '2,4': '1,2', '3,4': '2,2', '3,3': '2,1', '3,2': '2,0'},
        spots: '1,5=key 3,4=map 1,4=compass 2,3=key 1,3=key 0,3=key 1,2=bombs4 2,2=key 2,1:hc=container 2,0=shard cellar:c1=boom1' },
      3: { remap: {'3,7': '2,0', '3,6': '2,1', '2,6': '3,1', '4,6': '1,1', '4,5': '1,2', '5,5': '0,2', '3,5': '2,2', '3,4': '2,3', '2,4': '3,3', '4,4': '1,3', '3,3': '2,4', '3,2': '2,5', '3,1': '1,5'},
        spots: '3,1=key 1,1=map 1,2=key 0,2=key 2,2=compass 2,3=key 1,3=bombs4 2,4=bottle 2,5:hc=container 1,5=shard cellar:c1=bow' },
      4: { remap: {'4,7': '1,0', '4,6': '1,1', '3,6': '0,1', '5,6': '2,1', '5,5': '2,2', '6,5': '3,2', '4,5': '1,2', '3,5': '0,2', '3,4': '0,3', '4,4': '1,3', '5,4': '2,3', '4,3': '1,4', '4,2': '1,5', '4,1': '0,5'},
        spots: '0,1=key 2,1=map 2,2=key 3,2=key 1,2=compass 0,2=key 2,3=bombs4 1,4=key 1,5:hc=container 0,5=shard cellar:c1=raft' },
      5: { remap: {'3,7': '2,0', '3,6': '2,1', '2,6': '1,1', '1,6': '0,1', '4,6': '3,1', '3,5': '2,2', '2,5': '1,2', '4,5': '3,2', '4,4': '3,3', '3,4': '2,3', '2,4': '1,3', '3,3': '2,4', '3,2': '1,4', '3,1': '1,5'},
        spots: '1,1=key 0,1=key 3,1=map 2,2=key 1,2=compass 3,2=key 1,3=bombs4 2,4=key 1,4:hc=container 1,5=shard 4,2=purse cellar:c1=bracer' },
      6: { remap: {'4,7': '4,1', '4,6': '3,1', '3,6': '3,0', '5,6': '3,2', '4,5': '2,1', '3,5': '2,0', '5,5': '2,2', '6,5': '1,2', '5,4': '2,3', '4,4': '1,1', '3,4': '1,0', '4,3': '0,1', '4,2': '0,2', '4,1': '0,3'},
        spots: '3,0=key 3,2=map 2,1=key 2,0=compass 2,2=key 1,2=key 1,0=bombs4 0,1=key 0,2:hc=container 0,3=shard cellar:c1=horn' },
      7: { remap: {'3,7': '2,1', '3,6': '2,2', '2,6': '3,2', '4,6': '1,2', '3,5': '2,3', '2,5': '3,3', '4,5': '1,1', '5,5': '0,1', '4,4': '1,0', '3,4': '2,4', '2,4': '3,4', '3,3': '2,5', '3,2': '2,6', '3,1': '2,7'},
        spots: '3,2=key 1,2=map 2,3=key 3,3=compass 1,1=key 0,1=key 3,4=bombs4 2,5=key 2,6:hc=container 2,7=shard cellar:c1=arrows2' },
      8: { remap: {'4,7': '1,0', '4,6': '1,1', '3,6': '2,1', '2,6': '3,1', '5,6': '0,1', '4,5': '1,2', '3,5': '2,2', '5,5': '0,2', '3,4': '2,3', '4,4': '1,3', '5,4': '0,3', '4,3': '1,4', '4,2': '1,5', '4,1': '1,6'},
        spots: '2,1=key 3,1=key 0,1=map 1,2=key 2,2=compass 0,2=key 0,3=bombs4 1,4=key 1,5:hc=container 1,6=shard 3,2=purse cellar:c1=wand' },
      9: { remap: {'3,7': '1,0', '3,6': '1,1', '2,6': '0,1', '4,6': '2,1', '3,5': '1,2', '2,5': '0,2', '4,5': '2,2', '5,5': '3,2', '4,4': '2,3', '3,4': '1,3', '2,4': '0,3', '3,3': '1,4', '2,3': '0,4', '3,2': '1,5', '3,1': '1,6'},
        spots: '0,1=key 2,1=map 1,2=key 0,2=compass 2,2=key 3,2=key 0,3=key 1,4=bombs4 0,4=key 1,6:sh=shard cellar:c1=ring2' },
  },
};

// the item spots of a vault as laid out now: [[spot, item]]
function spotsOf(def) {
  const out = [];
  for (const [k, r] of Object.entries(def.rooms)) {
    if (r.item) out.push([k, r.item]);
    if (r.boss) out.push(def.final ? [k + ':sh', 'shard'] : [k + ':hc', 'container']);
  }
  for (const [c, v] of Object.entries(def.cellars || {})) if (v.item) out.push(['cellar:' + c, v.item]);
  return out;
}

function relayout(save, Q, old) {
  const flags = save.flags || (save.flags = {}), got = save.got || (save.got = {}), vis = save.visited || (save.visited = {});
  for (const [n, o] of Object.entries(old)) {
    const def = Q.vaults[n];
    if (!def) continue;
    const spots = Object.fromEntries(o.spots.split(' ').map(p => p.split('=')));
    const pre = 'vi:' + n + ':', taken = [];
    for (const g of Object.keys(got)) if (g.startsWith(pre)) { const it = spots[g.slice(pre.length)]; if (it && it !== 'key') taken.push(it); delete got[g]; }
    for (const f of Object.keys(flags)) {
      const m = /^(dr|vp|boss|mini|fl):(\d+):/.exec(f);
      if (m && m[2] === String(n)) delete flags[f];
    }
    delete flags['wl:' + n]; delete flags['bk:' + n];
    for (const v of Object.keys(vis)) if (v.startsWith('v' + n + ':')) delete vis[v];
    if (save.keys) save.keys[n] = 0;
    for (const [id, it] of spotsOf(def)) { const i = taken.indexOf(it); if (i >= 0) { got[pre + id] = 1; taken.splice(i, 1); } }
    if (!flags['done:' + n]) continue;
    // finished: everything in it beaten and open
    flags['bk:' + n] = 1;
    for (const [k, r] of Object.entries(def.rooms)) {
      if (r.boss) flags['boss:' + n + ':' + k] = 1;
      if (r.mini) flags['mini:' + n + ':' + k] = 1;
      if (r.push) flags['vp:' + n + ':' + k] = 1;
    }
    for (const [x, y, dir, kind] of def.doors) if (kind === 'k' || kind === 'b' || kind === 'K') flags[HH.dungeon.doorKey(n, x, y, dir)] = 1;
  }
}

const up0 = SV.upWorld;
SV.upWorld = function (save, Q) {
  const q = save.quest === 2 ? 2 : 1, want = QS.VAULT_LAYOUT[q] || 1;
  if (save.custom || (save.vl || 1) >= want) { up0(save, Q); return save; }
  const old = OLD_VAULTS[q] || {};
  if ((save.w || 1) < 3) {
    // room keys of saves older still move through the old layout first
    const vaults = Object.assign({}, Q.vaults);
    for (const [n, o] of Object.entries(old)) vaults[n] = { under: { remap: o.remap } };
    up0(save, Object.assign({}, Q, { vaults }));
  } else up0(save, Q);
  relayout(save, Q, old);
  save.vl = want;
  return save;
};
SV.OLD_VAULTS = OLD_VAULTS; // (for tests)

})(globalThis.HH = globalThis.HH || {});

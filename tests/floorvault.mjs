// A test vault for floors (V2a): Quest 1's vault 1 with a basement and an upper floor added.
//   B1: two rooms down a stairway from a room near the entry; the far one holds a prize.
//   2F: two rooms up a stairway from another main-floor room; the far one has a hole that drops back
//       into the main floor (by the first stairway), so the fall never strands the hero.
// Plain JS with no imports, so the browser previews can run the same function (addFloors.toString()).
export function addFloors(HH, def) {
  const F = HH.floors, D = HH.dungeon, entry = def.entry.join(',');
  // a floor tile for a stairway or a hole: near the middle, open floor around it
  const spot = (k, avoid) => {
    const [x, y] = k.split(',').map(Number), rows = D.rows(def, x, y);
    const ok = (tx, ty) => rows[ty] && rows[ty][tx] === '_' && tx >= 3 && tx <= 12 && ty >= 3 && ty <= 7 && rows[ty + 1][tx] === '_' && (!avoid || Math.abs(tx - avoid[0]) + Math.abs(ty - avoid[1]) > 2);
    for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (ok(7 + dx, 4 + dy)) return [7 + dx, 4 + dy];
    return null;
  };
  // two plain main-floor rooms near the entry
  const plain = Object.keys(def.rooms).filter(k => {
    const r = def.rooms[k];
    return F.main(k) && k !== entry && !r.boss && !r.cellar && !r.push && !r.stairs && !r.mini && !r.gate && !r.drop && spot(k);
  });
  const [ex, ey] = def.entry, dist = (k) => { const [x, y] = k.split(',').map(Number); return Math.abs(x - ex) + Math.abs(y - ey); };
  plain.sort((a, b) => dist(a) - dist(b) || (a < b ? -1 : 1));
  const [A, B] = plain;
  def.floors = [{ name: '1F', level: 0 }, { name: 'B1', level: -1 }, { name: '2F', level: 1 }];
  const b1a = F.key(0, 0, 1), b1b = F.key(1, 0, 1), up1 = F.key(0, 0, 2), up2 = F.key(1, 0, 2);
  def.rooms[b1a] = { t: 'pillars', e: [['bat', 0, 2]] };
  def.rooms[b1b] = { t: 'empty', e: [], item: 'bombs4' };
  def.rooms[up1] = { t: 'empty', e: [['blob', 0, 2]] };
  def.rooms[up2] = { t: 'corners', e: [] };
  def.doors.push([0, F.STRIDE, 'right', 'o'], [0, 2 * F.STRIDE, 'right', 'o']);
  delete def._doors;
  const sa = spot(A), sb = spot(B), hole = spot(up2);
  def.links = [
    { kind: 'stairs', a: A, at: sa, b: b1a, bt: [7, 4] },
    { kind: 'stairs', a: B, at: sb, b: up1, bt: [7, 4] },
    { kind: 'hole', a: up2, at: [hole, [hole[0] + 1, hole[1]]], b: A },
  ];
  return { A, B, b1a, b1b, up1, up2, sa, sb, hole };
}

// The water switch (V2b) on the test vault (after addFloors): the lever on 2F, water on B1.
//   B1's prize room (b1b) is behind a channel at its left door: lower the water to cross.
//   A third basement room (b1c, under b1a) is behind a trench with a pontoon: cross while the water is high.
export function addWater(HH, def, I) {
  const F = HH.floors;
  const b1c = F.key(0, 1, 1);
  def.rooms[b1c] = { t: 'empty', e: [] };
  def.doors.push([0, F.STRIDE, 'down', 'o']);
  delete def._doors;
  // the lever: open floor in the hole room, away from the holes
  const lever = [11, 6];
  def.water = { lever: I.up2, at: lever, floor: 1, start: 'high', doors: [[1, F.STRIDE, 'left', 'low'], [0, 1 + F.STRIDE, 'up', 'high']] };
  return Object.assign(I, { b1c, lever });
}

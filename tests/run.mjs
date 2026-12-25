// Node test runner: unit tests + quest solver checks. Usage: node tests/run.mjs [--seeds N]
import { report } from './lib.mjs';
import { runUnit } from './unit.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { root } from './lib.mjs';

const t0 = Date.now();
runUnit();
for (const f of ['quests.mjs', 'items.mjs', 'lore.mjs', 'vaults.mjs', 'quest1.mjs', 'gear.mjs', 'errands.mjs', 'towns.mjs', 'critters.mjs', 'mounts.mjs', 'wardens.mjs', 'elements.mjs', 'statuses.mjs', 'pods.mjs', 'rang.mjs', 'worldel.mjs', 'weather.mjs', 'gates.mjs', 'fog.mjs', 'basins.mjs', 'wisps.mjs', 'minis.mjs', 'floors.mjs', 'water.mjs', 'vaultfloors.mjs', 'vaultsq1.mjs', 'vaultsq2.mjs', 'ruins.mjs', 'ruinsq1.mjs', 'ruinsq2.mjs', 'tunes.mjs', 'travel.mjs', 'rush.mjs', 'dunecoil.mjs', 'cards.mjs', 'sidegames.mjs', 'quest2.mjs', 'custom.mjs', 'world.mjs', 'under.mjs', 'rooms.mjs', 'pieces.mjs', 'menus.mjs', 'audio.mjs', 'stuck.mjs', 'musicxml.mjs', 'ipcheck.mjs', 'routebot.mjs']) {
  const p = path.join(root, 'tests', f);
  if (fs.existsSync(p)) { const m = await import('./' + f); await m.run(process.argv.slice(2)); }
}
const failed = report(`node tests (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
process.exit(failed ? 1 : 0);

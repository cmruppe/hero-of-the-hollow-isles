# Hero of the Hollow Isles — project rules

An original top-down action-adventure in one self-contained HTML file. The full design is in `SPEC.md`; progress, decisions and known issues are in `PROGRESS.md`.

## IP guardrails (apply to every change)

**Original names, art, maps, music and text only. No asset, name or layout may be copied from any existing game.**

Copy the classic genre's systems and feel, which are generally not protected. Do not copy its expression.

| Keep (mechanics and structure) | Replace with original content |
| --- | --- |
| Top-down view with flip-screen scrolling, 16x11 tile screens | Any Nintendo names: the hero, the princess, the villain, the realm, the item and enemy names |
| A 32x16 overworld grid (doubled from the classic 16x8 in Phase 9) plus 9 dungeons, each holding one shard of a relic | Sprites, tiles, title screen, HUD art and font. Draw new pixel art in our own palette |
| Hearts, currency, keys, bombs, a sword in 3 upgrades | Music and sound effects. Compose new chiptune melodies |
| Hidden caves, bombable walls, burnable bushes, pushable blocks | Exact overworld and dungeon layouts. Use original maps with similar density and pacing |
| A harder second quest that remixes the world | All dialogue, including famous lines. Write new ones |
| Item-gated progression (raft, ladder, whistle-style warp) | Logos and trade dress, including the gold cartridge look |

`tests/ipcheck.mjs` scans the build for a blocklist of protected names and phrases; it must stay clean.

## Acceptance criteria (the game is done when all are true on a real phone and a desktop browser)

- [ ] Holds 60 fps on a mid-range phone from 2022 or later, in Safari and Chrome
- [ ] Moving and attacking at the same time works on touch, with no zooming, scrolling or accidental text selection
- [ ] Quest 1 can be finished from a new save. The solver confirms all 9 dungeons and the ending are reachable
- [ ] Quest 2 unlocks after the ending and can be finished, also confirmed by the solver
- [ ] 1,000 random Custom Quest seeds on default settings all pass the solver, and no seed takes more than 50 re-rolls
- [ ] The same seed and settings code always generates the same quest on any device
- [ ] Saves survive closing the browser, and a save code restores a game on a different device
- [ ] Every quest's ending is reachable with no side items, and every side reward is reachable (solver-checked)
- [ ] A search for names, text and melodies from the original game finds nothing copied
- [ ] The whole game is one HTML file under 5 MB that works offline once loaded

## Working in this repo

- Node is installed locally in `.tools/node` (not on PATH). In bash: `export PATH="$PWD/.tools/node:$PATH"`.
- Source modules: `src/NN_name.js` (plain scripts wrapped in an IIFE that write to the global `HH` namespace), template `src/index.html`.
- Build: `node tools/build.mjs` inlines everything into `docs/index.html` (the single shipped file).
- Serve for phone testing: `node tools/serve.mjs` serves `docs/` on port 65269 (`PORT=n` to pick another, `PORT=0` for a random free one; `NET=192.168.5` to use one network), bound only to 192.168.5.* and 10.0.0.* (whichever exist); it prints the URLs. `start-server.cmd` does the same from a Windows command prompt, on 192.168.5.* only by default.
- Tests: `node tests/run.mjs` (unit + quest solver + seeds + route bot), `node tests/browser.mjs` (Playwright: phone/landscape/desktop, multi-touch, console errors, frame budget at 4x CPU throttle, screenshots in `tests/out/`), `node tests/folkbrowser.mjs` (townsfolk keep the hero's proportions), `node tests/townsbrowser.mjs` (towns and interiors in all four modes), `node tests/wardensbrowser.mjs` (warden fights in all four modes, and Dunecoil asleep, posed and in its fight), `node tests/elementsbrowser.mjs` (elemental arrows and pods, the boomerang's sources and blade oils, grass fire, ice, charged water, vents and embers, weather in a storm, statuses on foes and the hero, bottles, the hold-B swap panel and menu row in all four modes), `node tests/blockybrowser.mjs` (Blocky: blocks, 16 colours, contrast, bold font, switching back), `node tests/offline.mjs` (nothing fetched after the page; the page reopens with the server off via `src/sw.js`).
- World generation must stay deterministic: use `HH.rng` (mulberry32) and integer math only; never `Math.random` in generation code.
- Don't move to the next phase until all tests pass and screenshots have been reviewed. Commit after each working step.

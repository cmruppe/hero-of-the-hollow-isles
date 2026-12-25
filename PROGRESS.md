# Progress log

## Setup (2026-12-06)

- Local git repo, no remote. Node v26.14.0 LTS (portable, checksum-verified) in `.tools/node`; Playwright + Chromium in `node_modules`.
- LAN server: `node tools/serve.mjs` serves `docs/` on 0.0.0.0:8080 → http://192.168.5.107:8080/ from a phone on the same Wi-Fi.
- `.claude/settings.proposed.json` holds the requested pre-approvals (node, npm, npx, playwright, git). Claude does not change its own permission settings, so it is a proposal: rename it to `.claude/settings.json` to apply it.

### Decisions
- **No remote → no push/Pages.** The setup asked for a local repo with no remote, so "push and update Pages" is replaced by: the LAN server above, plus the build republished as a private Claude artifact at each checkpoint (viewable from the phone anywhere). If a GitHub repo is added later, `docs/` is already laid out for Pages (`docs/index.html`, `.nojekyll`).
- Modules are plain scripts in `src/` sharing one `HH` namespace; the build inlines them. Node tests load the same files in a VM context, so the solver/randomizer that ships in the game is the one under test.

## Phase 1 — Engine skeleton

- Loop: fixed 60 Hz timestep (max 4 catch-up steps), 256x240 frame (64 HUD + 176 play) plus a 256x32 message band canvas.
- Layouts: portrait touch (HUD, play at full width, message band, controller band), landscape touch (no HUD band, compact HUD overlay, d-pad zone left and buttons right of the play area), desktop (no controller).
- Input: one virtual pad fed by keyboard (remappable), multi-touch pointer events (relative d-pad, 12 px dead zone, 4-way in Classic, 8-way when diagonal movement is on), Gamepad API. HUD swipe-down opens the inventory. Wake lock and haptics.
- Harness: `tests/run.mjs` (unit tests), `tests/browser.mjs` (phone/landscape/desktop, scripted scenarios in `tests/scenarios/`, console-error check, multi-touch move+attack, no-scroll/zoom check, frame budget at 4x CPU throttle), `tools/contact.mjs` (screenshot contact sheets for review).
- Debug overlay: press backtick (or `?debug` in the URL): area, screen, tile coordinates, fps, ms per frame.

### Decision
- Landscape: the spec says the controller surface stays a "bottom band"; in landscape there is no height to spare, so the controller surface is split into the side margins left and right of the play area, which still never covers it.

## Phase 2 — Player and combat (done)

- Overworld builder (`src/51_overworld.js`): an authored 16x8 macro map (biome per screen, edge codes for walls, openings and gates) becomes 16x11 tile screens deterministically. Openings match on both sides of each edge; a connectivity pass carves or fills so every opening, door and feature is reachable. The full First Quest terrain is authored (`src/61_quests.js`), so Phase 2 plays on the real 16x8 map instead of a 4x4 sandbox.
- Player: 1.5 px/frame, half-tile grid snap, sword thrust (12 frames), full-health beam, 32 frames of invincibility, 8-frame knockback, frontal shield block, Expanded spin attack (hold A).
- Enemies (8): Spitcrab (rock-spitter), Tusker (spear-throwing guard), Sandlurker (burrower), Flitter (bat), Skitterjack (hopper), Whirlseed (spinning, immune while spinning), Stonesleeper (statue that wakes when touched), Tidepeeker (surfaces from water and spits fire). Each has weak and strong variants; strong ones get likelier with distance from the start.
- Drops: shells, hearts, bombs, 5-shell, wisps.
- Tests: overworld connectivity + neighbour opening match for all 128 screens, determinism, sword kill, contact damage.

### Checkpoint 1 (2026-12-06)
- Build published as a private artifact: https://claude.ai/artifact/3Rpk4Cakb9f8WQAyDXuyKH (slug 13a98cd0-80fb-4a7b-9c10-bf4c596e9104, since 2026-12-16 after an organization change; the earlier b7c05da4 artifact belongs to the old organization), and on the LAN at http://192.168.5.107:8080/.

- **Feedback (2026-12-06):** movement, sword, scrolling and damage feel reasonable. Requested: (1) forgiveness when entering passages a few pixels off, (2) a longer no-damage window after a hit.
- **Changes from feedback:** passage forgiveness — when the grid-aligned lane is blocked ahead but an opening lies close by, the hero slides into it (up to 6 px sideways for vertical passages, up to 8 px up / 4 px down for horizontal ones, so it triggers only when the sprite already overlaps the opening by about half and never slides around a lone obstacle); feet box narrowed from 14 to 12 px. Post-hit invincibility raised from 32 to 80 frames (~1.3 s), `HH.HURT_INV`. Unit tests cover both passage directions and the no-slide case.

### Known issues
- Windows Firewall created a **Block** rule for `.tools\node\node.exe`, so the phone cannot reach port 8080 yet. Claude cannot change firewall rules (needs admin and is a security setting). Fix (admin PowerShell): `Get-NetFirewallRule -DisplayName "Node.js JavaScript Runtime" | Set-NetFirewallRule -Action Allow -Profile Private`. The artifact link works meanwhile.
- No sound yet (Phase 6). Placeholder shell icon art. Caves, items, saves come in Phase 3.

## Phase 3 — Items and economy (done)

- Items (`src/74_items.js`, art in `src/23_sprites_items.js`): Wingstone/Galewing (boomerang, 2 tiers, stuns, fetches drops), Blast Pods (bombs, satchel upgrades), Reed Bow with Reed/Glass Arrows (each shot costs a shell), Ember/Sun Lamp (candle; Ember once per screen), Tide Wand, Gull Horn, Honeycomb (bait; walkers drift toward it), Kelp Tonic (2 doses, heals over time), Sealed Letter, Reed Raft, Rope Ladder, Bear Bracer, Warden Key, Driftwood/Shellback Shield, Sea/Deep Ring, Chart, Lodestone. The B item is chosen in the inventory.
- Overworld secrets (`src/81_secrets.js`): bombs open cracked walls that hide caves, the lamp burns bushes to show stairs and clears thickets, graves and (with the Bracer) boulders can be pushed. Changes are stored per screen as tile overrides in the save. Ladder crossings, raft sailing dock to dock across the screen edge, the Gull Horn reveals the stone-circle vault or warps between finished vaults. Fade transitions.
- Caves (`src/82_caves.js`, data in `src/62_q1.js`): 44 First Quest caves: the sword cave on the start screen, 6 shops, 2 healers (need the letter), caches, 2 gamblers, free and paid hint givers, a toll, a choose-one gift, 4 linked warp caves, 2 satchel upgrades, 5 heartstones, and the Ironwood (5 hearts) and Starsteel (12 hearts) blades. Vault entrances are in place but sealed until Phase 4.
- Saves (`src/85_saves.js`): 3 slots in localStorage (memory fallback when storage is blocked); options are saved too. Save codes are `HH1.<base64url JSON>.<checksum>` with visited screens packed into a bitmask; typos are caught. Import uses an in-page dialog because the artifact sandbox refuses prompt().
- UI (`src/90_ui.js`): title, file select (play, save code, erase with confirm), name entry with a Classic/Expanded choice, inventory (items, treasures, relic shards, SAVE / CODE / OPTIONS / QUIT), options (sound levels, haptics, controls, 75%/100% speed, colour-blind, hold to attack, 8-way move and on-screen map for Expanded).
- New files now start with no sword; the first cave gives it.
- Tests: `tests/items.mjs` (sword cave in and out, shop purchase and refusal, bomb/burn/push secrets and persistence, heart-gated gift, ladder, raft crossing, boomerang return, arrow cost, tonic, save slot and code round trip into a fresh VM), `tests/ipcheck.mjs` (blocklist of names and phrases from the classic game; it caught one line, now reworded), browser scenario `04_ui.mjs` (file select, typing a name with the pad, inventory selection, saving from the menu, a shop cave, the code dialog, slots surviving a reload, code import into a free slot).

### Decisions
- Second Quest file name: SEAWARD (Phase 7 makes it open Quest 2).
- Autosave on entering a cave happens in Expanded mode only, since the spec lists it with the Expanded extras. Classic saves from the inventory menu or the game-over screen.
- Small keys stay dungeon-local, so shops sell no keys.

### Known issues
- The artifact sandbox may block localStorage; then saves last only for the session. Use SAVE CODE there to keep progress.
- No sound until Phase 6. The title screen art is a placeholder until Phase 6.

## Phase 4 — Dungeon system (done)

- Vault engine (`src/83_dungeons.js`): rooms on an 8x8 grid built from 12x7 interior templates inside a 2-tile wall ring. Doors are open, locked (keys are per vault; the Warden Key opens all), bombable (hidden, look like wall) or shutters that close behind the hero and open when the room is cleared, a block is pushed, or the boss falls. Opened doors and taken items are saved; cleared rooms stay cleared until you leave the vault. Flip-screen scrolling between rooms, exit through the entry room's south door, respawn at the entry after a defeat, saving inside a vault resumes outside its door.
- Puzzles: push block (one marked block; pushing it reveals stairs), stairs to a cellar holding an item and leading back up, bombable walls between rooms.
- Templates (`src/63_vaults.js`): 20 room interiors (pillars, moat, ring, maze, islands, push rows and more); a test checks every doorway stays open.
- Dungeon enemies (`src/72_enemies_dungeon.js`): Mireblob (big ones split into two Mirelings), Bonewalker, Kobold Ranger (throws a stick that comes back), Slider Trap (lines up with the hero, slides, creeps home; cannot be hurt; does not count for clearing).
- Bosses (`src/73_bosses.js`): Gorgle (rock toad, fans of three fireballs), Coilmaw (ringed serpent; rings first, then the head), Twinheads (armoured body with two heads on swaying necks; a cut head flies loose and must be struck again). Each drops a heartstone.
- Vault 1, the Tidepool Vault: 12 rooms, 3 keys for 2 locks, compass, chart, a bombable wall, a shutter room, a push-block puzzle with a cellar holding the Wingstone, Gorgle, and the first relic shard, which returns you outside.
- HUD: vault map (visited rooms, all rooms with the Chart, boss room blinking with the Lodestone), key count, vault label.
- Tests: `tests/vaults.mjs` (templates, door sanity, a key-logic solver for vaults, a scripted walk through all of Vault 1 including keys, locks, shutters, the push puzzle, cellar, boss, heartstone and shard, persistence, and each boss beaten with the sword); browser scenario `05_vault.mjs` (scrolling between rooms on all three layouts, screenshots of rooms and bosses).

### Decisions
- Underground passages are top-down cellars rather than side-view rooms: it keeps one control scheme and one collision model.
- Twinheads' loose heads can be killed (2 hits) so the fight always ends.

### Known issues
- Vaults 2 to 9 are still sealed; they are Phase 5 content. Dark rooms and floor hazards (ice, conveyors, holes, crystal switches) have tiles but no vault uses them until Phase 7.

## Phase 5 — First Quest content (done)

- Vaults 2 to 9 (`src/65_vaults_q1.js`), each with its own layout, keys, chart, lodestone, a cellar holding its main item, and a guardian:

  | Vault | Name | Main item | Guardian |
  | --- | --- | --- | --- |
  | 2 | Bramble Vault | Reed Bow | Coilmaw |
  | 3 | Highcrag Vault | Reed Raft | Crabtyrant |
  | 4 | Mirror Lake Vault | Rope Ladder | Twinheads |
  | 5 | Dune Vault | Gull Horn | Dustdevil |
  | 6 | Graveward Vault | Tide Wand | Eyestalk (needs the bow) |
  | 7 | Fen Stone Vault | Bear Bracer | Stormwing |
  | 8 | Ember Vault | Glass Arrows (also the Warden Key and Sun Lamp) | Ashen Warden |
  | 9 | Summit Vault | Deep Ring | Morrowgast (needs 8 shards and Glass Arrows) |

- Enemies (`src/75_enemies_more.js`): Wailer, Graspwall (drags you back to the vault entrance), Bulwark (blocks from the front), Gulper (swallows bombs), Wrapling (fire burns it), Batwraith, Coilsnake, Boing (a trap that jinxes your sword), Rockfall, Hexmage, Gazer (a trap) and Cinderling. The roster now has 25 regular enemy types (counting the small Mireling) and 9 guardians. The overworld groups now use Wailers in the graveyard, Rockfall on the summit, Cinderlings in the volcano, and Coilsnakes in the meadow and fen.
- Guardians (`src/76_bosses_more.js`):
  - Crabtyrant: two claws to cut off first.
  - Dustdevil: orbiting stones and a wind pull.
  - Eyestalk: only an arrow into the open eye hurts it.
  - Stormwing: a feather ring, then dives.
  - Ashen Warden: front shield; summons Cinderlings.
  - Morrowgast: unseen until struck. Sword blows wear it down until it reels, and then only a Glass Arrow ends it.
- Ending (`src/91_ending.js`):
  1. The Morrowgast drops the ninth shard.
  2. Taking it makes the relic whole and starts the credits. The credits stop at the end; any button returns to the title.
  3. The file records the win and becomes a fresh Second Quest file, keeping the name, wins and deaths. Until Phase 7 adds Quest 2, that file plays Quest 1 again.
- Quest logic (`src/64_logic.js`), the in-game solver from the spec:
  - The graph comes from the macro map gates, the cave entrances (bomb, burn, push or bracer, horn) and the gift heart requirements.
  - Each vault's key logic is solved room by room, so items behind bombable walls need bombs.
- Map changes found by the solver and the route bot:
  - Vault 7 moved into the fen, so the ladder is required.
  - The raft is now the only way into the lake.
  - Warp stairs lead only to warp caves you have already found on foot, so they never bypass a gate.
- Bugs found by the route bot and fixed:
  - A raft landing left the hero half on the water, unable to step off the dock. Landings now snap onto the dock.
  - A boulder blocking a screen edge could not be pushed from inside its own screen. Boulders now roll aside for good with the bracer.
  - The HUD kept a vault label after leaving the vault by other means.
- Tests:
  - `tests/quest1.mjs`:
    - All 9 vaults pass the key solver, and every room is reachable.
    - The guardian and the main item can be reached without bombs.
    - Every enemy type runs both variants without errors.
    - Every guardian can be beaten with the weapon the quest gives by then.
    - The solver reaches all 9 vaults, every location and the ending.
    - Removing the ladder, raft, bow, horn or bracer each blocks the ending.
    - A scripted summit run: turned away with 7 shards, let in with 8, then the 9th shard, the ending, and a Quest 2 file saved.
  - `tests/routebot.mjs`, the route bot from the spec:
    - It follows the solver's 54 stops screen by screen with the virtual pad, entering 44 caves and 10 vault entries.
    - It opens the thicket, cracked rock and boulder with the real items and sails the raft (6 crossings).
    - It fails on any crash, stuck screen or unreachable door. It currently needs 0 teleports.
  - Browser scenario `06_quest1.mjs`: a room from each vault, the six new guardians, new overworld residents, the full inventory and the ending.

### Decisions
- Nine shards, one per vault, as the spec says. The ninth is the summit guardian's drop, and taking it ends the quest.
- Vault entrances need the sword in the solver, since no vault is fair without it.

### Known issues
- No music or sound yet (Phase 6). The ending is silent.
- ~~The Second Quest file still plays Quest 1 until Phase 7.~~ Done in Phase 7 (2026-12-10).

## Checkpoint 2 feedback

- **Bug: shutters closed on the hero in the doorway.** The "hero is inside" check let the feet overlap the doorway tiles by up to 3 px, so the hero froze until the room was cleared. Shutters now close only once the feet are at least 2 px clear of every doorway.
- **Bug: the hero got stuck in a pushed block.** The block slid at 1 px per frame while the hero followed at 1.5, so the hero overtook it and stood where it landed. The landing cell is now solid from the first frame, drawn as floor until the block arrives. This applies to vault blocks, graves and boulders.
- **Safety net:** a hero caught inside a solid tile by any other path can now always walk out. While overlapping, moves that don't deepen the overlap are allowed.
- **Tests:** `tests/stuck.mjs` covers shutters entered from all four sides at three sub-pixel offsets, a vault block push and a grave push checked every frame, and the walk-out safety net. Browser scenario `05_vault.mjs` adds mid-slide and finished push screenshots plus an overlap check.
- **Request: show the swipe region.** The D-pad's swipe area now has a faint rounded panel with a small MOVE label, and it brightens while a thumb is on it. The hit area is unchanged: the left half of the controller band in portrait, the lower three quarters of the left side in landscape.

## Feedback: finding Vault 3, sword reach

- **Vault 3 was hard to find.** It needs no items. It sits on the top edge of the map, above Vault 1, and is entered from the west (north to the second row, one screen west, up, then east). No hint pointed there. The hint giver one screen north of the start is now a **guide**: it names the lowest-numbered vault not yet finished, and says how to get there and what to bring. It thanks you once all nine are done. The Vault 5 hint mentions the ladder, because its route crosses a river.
- **Sword reach.** The hit box was a thin 6×14 strip. It is now a full tile in front of the hero, 24 px across, so an enemy one tile away that is up to 10 px off the hero's row or column is still hit. The reach is still one tile.
- **Sword swing.** The blade starts diagonally beside the hero and sweeps 90° clockwise to the front, with a short fading arc trail. The new diagonal blade sprite is `sword_d`.
- **Tests:**
  - A sword reach test: every direction, 5 offsets, plus a miss check at two tiles away.
  - A guide hint test.
  - The test VM now pins the gameplay RNG seed, so runs repeat exactly. `HH_SEED=<n>` reruns with another seed.
  - Running 15 seeds exposed two seed-dependent tests, now fixed. One was the boomerang test: a leftover knockback could swallow the throw. The other was the Vault 1 walkthrough: after the hero left the vault, an overworld enemy could knock them back in through the door, so it now checks the moment the hero is outside.

## Feedback: sword reach too long, stunned enemies

- **Sword reach.** It was reaching almost 2 tiles centre to centre. The hit box now ends 23 px out (`HH.SWORD_FAR`), so an enemy is hit only when its centre is within 1.3 tiles (about 21 px) of the hero's centre. That is one tile plus at most 30% extra, as requested. The side forgiveness of ±10 px stays. The blade, the starting diagonal and the arc trail are drawn 4 px closer so the picture matches the reach. The test checks hits at 1 and 1.25 tiles at 5 side offsets, and misses at 1.5 and 2.2 tiles.
- **Stunned enemies are harmless.** While stunned, an enemy does no contact damage and can't grab (Graspwall), swallow (Gulper) or jinx (Boing). The hero walks straight through it, since enemies never block movement. The test covers six enemy types.
- **Test fix.** Walking enemies snap to the 16 px grid when created, which had quietly moved test enemies. The reach test now places them exactly, in an empty vault room.

## Checkpoint policy change (user request, 2026-12-07)

- At checkpoint 2 and at every later checkpoint, wait for the user's go-ahead for as long as it takes. There is no 1-day timeout any more; Phase 6 starts only when the user says so.

## Proposal: modern graphics (prototype, awaiting approval)

The user asked for modern-looking graphics with the 1980s mechanics unchanged. They chose a painterly, 3D-lit style and a one-screen prototype first. The prototype ships as `docs/hd-prototype.html`. It is the same game with modern graphics on by default. `docs/index.html` stays classic.

- **Renderer.** A WebGL canvas sits under the 2D canvas on overworld screens. The 2D canvas's play area is now transparent there (`alpha: true`). It is purely visual: collision, hit boxes, timing and game state are untouched. Caves and vaults still use classic art. The modern renderer turns itself off and falls back to classic if WebGL is missing or throws.
- **Modules.**
  - `src/30_hd_gl.js`: the sprite batcher (premultiplied alpha, wind sway, hit flash), the terrain shader and the post chain.
    - Terrain shader: animated water with soft shores, foam, caustics and glints, plus drifting cloud shadows.
    - Post chain: bloom, saturation, warm grade, filmic shoulder and vignette.
  - `src/31_hd_paint.js`: procedural painting.
    - Each screen's ground is painted with Canvas 2D at 4× (1024×704) and cached. Neighbouring screens are pre-painted a little at a time.
    - The sprite atlas holds trees, bushes, grass tufts, the hero's parts, the crab's parts, the sword, pickups and glows.
  - `src/95_hd.js`: the scene. It draws y-sorted trees, bushes and tufts. The grass leans away from the hero, and tree tops fade when the hero walks behind them. It draws the hero and Spitcrab rigs, the sword swing trail and beam, pickups, puffs and sparks. Anything not yet converted is drawn by the 2D canvas on top.
- **Original design.** The hero is an island kid in a straw hat with a red band, a teal tunic and a red scarf that trails in the wind. Everything is painted in code; there are no external images.
- **Toggles.** Press G on a keyboard, or use `?gfx=classic` or `?gfx=modern` in the URL. The choice is saved in `HH.options.gfx`.
- **Tests.**
  - `tests/hd.mjs`: WebGL active on phone and desktop, no console errors, the classic toggle works, and screenshots.
  - `tests/hdzoom.mjs`: close-ups of the hero four ways, the crabs and the swing.
  - `tests/hdbiomes.mjs`: one screen per biome.
- **Not yet measured: GPU cost on a real phone.** Headless Chrome renders WebGL in software, so its fps means nothing here. CPU time is about 3 ms a frame unthrottled. A real phone is the test.
- **Still classic in the prototype:** the HUD, the title screen, the other enemies, items in use, caves and vaults.

## Modern graphics for the whole game (approved 2026-12-07)

The user approved the prototype and asked for the whole game. Modern graphics are now the default in `docs/index.html`. Classic pixel art stays one switch away: OPTIONS > GRAPHICS, the G key, or `?gfx=classic`. The prototype page has been removed.

- **High-resolution 2D layer.** In modern mode the 2D canvases (the screen and the message bar) render at 4× (`HH.gfx.R`). All existing drawing code still works in 256-pixel coordinates. Three central hooks upgrade everything drawn through them:
  - `G.drawHi`: every sprite is auto-painted (see below).
  - `G.textHi`: smooth proportional text fitted to the old 6 px character grid, with vector hearts, shells and arrows.
  - `G.fillHi`: full-width black panels become a deep gradient.
- **Auto-paint (`src/32_hd_auto.js`).** Any of the game's own pixel sprites or tiles becomes a smooth, lit picture at 4×. Edges are smoothed with scale2x applied twice. Height comes from the distance to the sprite's edge plus its brightness. It is lit from the upper left with a soft specular. This covers every enemy, boss, NPC, item, projectile and HUD icon without per-sprite work. The hero, the Spitcrab and the coin pickups keep their hand-built rigs.
- **Draw capture.** Each entity's own `draw()` runs unchanged, but with `HH.gfx.capture` set, so its sprite, rectangle and text calls are recorded. The scene replays them in WebGL, y-sorted, with a ground shadow, auto-painted sprites, a hit flash instead of flash palettes, stars over stunned enemies and dust when one spawns. Text, such as shop prices, is replayed on the 2D canvas.
- **Rooms (`src/33_hd_rooms.js`).**
  - **Vaults:** flagstone floors, brick walls with a lit lip, a shaded north face and contact shadows, and corridors fading into darkness. They also get raised blocks, pits, ice, animated conveyor chevrons, glowing crystal pillars and switches, stairs, oak doors with keyholes, barred shutters, braziers and wall sconces with live flames.
  - **Caves:** earthen floors, boulder walls and daylight spilling in from the exit.
  - **Cellars:** the same painter as vaults, dimmer.
- **Lighting.** Indoors a light map (quarter resolution, stored at half scale so lights can brighten up to 2×) multiplies the scene. Light sources:
  - ambient light for each room
  - sconces and braziers, with flicker
  - crystals
  - fires, fireballs, wisps, magic, blasts and sword beams, recognised by sprite name
  - shards
  - a soft glow around the hero
- **HUD and title (`src/96_hd_ui.js`).**
  - HUD: a glass-panel style with rounded boxes, coloured B and A badges, painted icons and smooth numbers.
  - Title: a painted sunset over the sea, with drifting clouds, a shimmering sun path, wooded islands and a gold serif logo.
- **Performance.**
  - The HUD and message bar redraw only when their content changes.
  - Painted rooms are cached, six at a time. Neighbouring screens and vault rooms are painted ahead, one every 20 frames.
  - CPU time with software WebGL at 4× throttle is about 8.6 ms a frame. A real phone GPU is still the true test.
  - `tests/browser.mjs` keeps its 8 ms game-logic budget, measured in classic mode. `tests/hd.mjs` guards the modern frame at 14 ms.
- **Tests.**
  - `tests/hd.mjs` now runs on the shipped page. It checks phone, landscape and desktop, and screenshots the title, start screen, swing (with four enemy types, a shell and a key), a shop cave, vaults 1 and 6, a boss room, a cellar, the inventory and the options.
  - It also checks the classic toggle and scrolling.
  - `tests/hdbiomes.mjs` screenshots one overworld screen per biome. `tests/hdzoom.mjs` takes close-ups of the characters.

## Ultra graphics: prototype (2026-12-07, awaiting the user's review)

The user asked for a "10 out of 10" graphics level beside Classic (1) and Modern (5). They chose "hand-built painterly" and a prototype first. ULTRA is now a third choice in OPTIONS > GRAPHICS. It is also available as `?gfx=ultra` and through the G key, which cycles classic > modern > ultra. Modern stays the default. Ultra builds on the Modern renderer:

- **Cast shadows outdoors.** Every tree, bush, enemy, pickup and the hero is redrawn as a silhouette, sheared away from the sun. These go into a quarter-size buffer where the darkest wins (EXT_blend_minmax), which is blurred and multiplied over the ground. Blob shadows become soft contact shadows.
- **Water.** Each object is also drawn mirrored about its ground line into a reflection buffer, which the terrain shader shows under water with ripples. The water also gets see-through shallows, caustics, sky colour and shore waves.
- **Vault and cave floors.** A normal map is made from the brightness of the painted floor. The terrain shader lights it from the nearest 8 lights (torches, the hero's glow), so stones catch the light and glint.
- **Wind.** Gusts roll across the screen and bend grass, bushes and trees. Grass is denser.
- **Grade and atmosphere.** Each place has its own colour grade, sunbeams, fog, heat haze, film grain and lightning flashes.
- **Weather and particles (`src/35_hd_fx.js`).**
  - Weather by biome: butterflies and petals (meadow), falling leaves (forest, highland), rain, fog and lightning (graveyard), mist (lake), blowing sand and haze (desert), embers and ash (volcano), snow (summit), fireflies and drizzle (swamp). Indoors there are dust motes and embers rising from torches.
  - Events: sparks and chips on hits, a burst when an enemy dies, sparks on blocked hits, footstep dust or water rings, and ember trails on fireballs and magic.
  - Sword swings cut the grass tufts they pass through, and the grass regrows. A cut bush throws leaves and a bombed wall throws rubble, found by comparing a room's tiles when it is repainted.
- **Hand-built enemy models (`src/34_hd_models.js`).** Tusker, Skitterjack, Whirlseed, Flitter, Batwraith, Bonewalker, Mireblob, Mireling, Coilsnake and Kobold Ranger. Parts are painted in each enemy's palette and posed every frame: walk cycles, wing beats, squash and stretch, spinning wings and a body that follows its head. All other enemies use the Modern auto-painted sprite in Ultra for now.
- **Renderer restructure.** Each room is first collected into a list of drawables, each with its ground line, so the same draw code serves the normal pass, the shadow pass and the reflection pass. Captured entity draws are reused within a frame. Modern output is unchanged, and its tests pass at 8.3 ms.
- **Performance.**
  - `tests/hdultra.mjs` runs on software WebGL at 4× throttle. Ultra measured about 15–22 ms there, against about 8 ms for Modern. A CPU profile shows the game's own script is a small share. Most of the time is the software rasteriser filling Ultra's extra full-screen passes, which a phone GPU does cheaply. The guard is 25 ms and only catches regressions.
  - Real-phone fps for Ultra is unverified and is the deciding test. `HH.hd.off = {shadow, refl, fx, tufts}` switches features off to find costs.
- **Still to do if approved:**
  - models for the remaining enemies and the bosses
  - Ultra touches for the HUD and title
  - a lower-cost fallback if a phone can't hold 60 fps

### Ultra: flashing fix (2026-12-07)

On the user's phone, Ultra flashed about three times when play began on the overworld. Vaults were fine. It did not reproduce in software WebGL. Three Ultra-only causes that run only outdoors were fixed:

- **Shadow pop after scrolls.** Cast shadows had been skipped during screen scrolls to save time, so they snapped on when each scroll ended. They now draw during scrolls too.
- **Mid-frame painting.** New enemy models were painted the first time each type appeared, often inside the outdoor-only shadow and reflection passes. That forced a full 2048 px atlas upload in mid-frame. Every model palette and every particle sprite is now painted once, before the first Ultra frame, with a single upload.
- **Shader precision.** The final post shader used mediump, and its hash and noise inputs (grain, sunbeams, fog, haze) could overflow fp16 on phone GPUs. It now uses highp where available, with bounded inputs.

All tests pass. Modern measures about 9 ms and Ultra about 20 ms on software GL at 4× throttle.

### Frame gaps at the start (2026-12-07)

The user clarified that the "flashing" was dropped frames: a few gaps soon after starting, mostly on the starting screens. `tests/hitch.mjs` records animation-frame gaps over 50 ms for the first seconds of play. Set THROTTLE=4 to slow the CPU. Before the fixes it showed stalls of about a second, every 1.5 s, in both modes. The causes:

- **HUD icon readback.** The first time each HUD icon (shell, key, bomb, sword) was auto-painted, the game read its pixels back from a GPU-backed canvas, which took about 1.2 s each here. Sprite canvases now keep the pixel data they were made from (`cv.pixels`), and their contexts are created with `willReadFrequently`.
- **Background painting of neighbouring screens.** Each neighbour was painted in a single frame on a GPU-backed canvas, so its thousands of brush strokes were rasterised in the GPU process when uploaded. Room canvases are now CPU-backed. Painting is a generator (`P.groundGen`, `bakeGen`) run as a background job for at most 4 ms per frame. A room needed at once is still painted synchronously.
- **Atlas uploads.** Sprites added after start-up now upload only their own rectangle. New 2048 px pages are created empty and filled rectangle by rectangle, instead of re-uploading 16 MB.
- **Ultra models.** These are painted one palette per frame in the background. Models for enemies already on screen are painted at the start of the frame, outside the render passes.

After the fixes, play has no frames over 70 ms in the headless test. A few gaps remain in the first 2 s after a start, in both modes. The game's code is idle during them; that time is browser start-up work. Ultra now measures about 11 ms on software GL at 4× throttle, down from about 20 ms.

### Ultra for the whole game (2026-12-07)

The user approved the prototype and asked for the rest. Every enemy, trap and boss now has a hand-built Ultra model. The models are painted per palette and posed in code each frame. As before, they are visual only: positions, hit boxes and timing are unchanged.

- **Enemies and traps** (`src/36_hd_models2.js`):
  - Sandlurker: a sand mound grows, then a burrowing beetle bursts out.
  - Stonesleeper: shudders awake as its eyes kindle.
  - Tidepeeker: rings spread on the water, then a finned head rises, puffs and spits.
  - Slider Trap: a spiked block whose slot glows as it charges.
  - Wailer: a tattered shroud.
  - Graspwall: an arm reaching from a hole in the wall, with clutching fingers.
  - Bulwark: a knight with a tower shield.
  - Gulper: a warty maw on eye stalks that swells while it holds the hero.
  - Wrapling: a shambling mummy with a trailing wrap.
  - Boing: a spark ball that squashes on each bounce.
  - Rockfall: a tumbling boulder.
  - Hexmage: blinks in on a sigil and charges its staff.
  - Gazer: a floor eye that tracks the hero, blinks, and glows before it fires.
  - Cinderling: a coal imp crowned with flame.
- **Bosses** (`src/37_hd_bosses.js`):
  - Gorgle: a crystal-backed rock toad whose throat glows and jaw drops.
  - Coilmaw: an armoured ringworm with clacking mandibles and legged rings.
  - Twinheads: a horned shell with heads on sagging necks; a severed head flies loose.
  - Crabtyrant: legs, eye stalks, and claws on jointed arms that snap.
  - Dustdevil: a swaying funnel of sand bands with ember eyes, and orbiting stones.
  - Eyestalk: lids that part while the pupil hunts the hero.
  - Stormwing: beating wings, crackling lightning, and a streak when it swoops.
  - Ashen Warden: a horned knight with a smouldering cape and embers.
  - Morrowgast: a horned shade, still unseen except when struck or reeling.
- **HUD (Ultra)**: gilded corner frames and faint star-dust on the panel, cut-gem A and B badges, and a glow under the hearts that throbs at low health. The HUD is still redrawn only when it changes; at low health it redraws every 4 frames.
- **Title (Ultra)**: twinkling stars, slow light rays from the sun, seabirds, surf on the island shores, and sparkles that run along the logo.
- **Tests**: `tests/hdultra.mjs` adds a title shot, a gallery of all 14 newer models in their key states, and one scene for each of the 9 bosses.
- **Performance**: background preparation now paints only the 10 common models (all palettes). An early version painted every model in every palette in the background. Its small atlas uploads ran for many seconds and pushed the Ultra frame from about 12 ms to 25 ms (software GL, 4× throttle). The other models are painted by `M.ensure` on their first appearance, before that frame's drawing begins. The Ultra frame is back to about 11–17 ms.
- **Start-up stall in the headless test**: `tests/hitch.mjs` often shows a single gap of 1.5–2 s about 3 s after start, and up to 4 s on the title screen. The previous commit shows the same thing. A Chrome trace shows a browser-internal compositor teardown (`LayerTreeHost` destructor) waiting for the software-GL command queue to drain; the game's script is idle meanwhile. Its timing varies from run to run. It is a headless/SwiftShader artifact rather than game work, but it should be checked on a real phone.

### Ultra: bubble arrivals and vault preloading (2026-12-07, user idea)

- **Bubbles.** In Ultra, the less common enemies arrive in a shimmering, iridescent bubble with their colour swirling inside. It grows while they spawn and pops with a ring, a flash and droplets. The 10 common types keep their dust puff. An enemy whose model is not painted yet stays in its bubble until the model is ready, so painting never shows as a hitch or a blank. The Morrowgast stays unseen.
- **Paint queue.** Models are painted one palette per frame, at the start of the frame, outside the render passes. Enemies on screen come first, then preloads. Types that share parts (Twinheads heads, claws, rings, Batwraith, Mireling) share one painted set.
- **Vault preload.** Entering a vault queues every enemy in it, its boss, and the boss's parts and summons. They are painted during the fade and the first moments inside. A check on vaults 2, 5 and 9 found everything ready within 1.5 s of entry.
- **Tests.** `tests/hdultra.mjs` adds `bubbles` and `hatch` shots.

### Vault preload, vault map marker, Lore Lens and Field Notes (2026-12-07, user request)

- **Vaults never show the bubble.** Entering a vault paints every enemy in it, plus its boss, parts and summons, all at once while the screen is dark. Rooms inside the vault never show a bubble. The bubble is now only a fallback for a model that is not painted yet. Common and less common types alike arrive with the normal spawn puff once painted.
- **You are here, in vaults.** On the vault minimap, the current room flashes between a bright yellow cell and a white frame. The cached Modern/Ultra HUD now redraws for the blink in vaults (its key carries the blink phase), so the marker and the compass's boss dot animate there too.
- **Lore Lens (Expanded only).** This is a new key item. The first hint cave you enter (the hermit by the start in Quest 1) offers it free, before the usual hint. Press C to cast a short teal scan beam. The first visible foe or item it touches gets corner brackets and is recorded. Walls stop the beam. Hidden or still-spawning foes, gamble piles and paid hints are skipped. Scanning never harms anything. A boss's parts (rings, heads, claws, stones, feathers) record the boss.
- **Field Notes.** NOTES appears first on the menu's system row once you hold the lens. There are two tabs, BEASTS (34) and ITEMS (27). Each page shows the name, picture, toughness and damage per hit in hearts (beasts) or number of kinds (items), a description, and a HOW TO WIN / USE tip. All the text is original and checked against the game's rules. Unknown entries read "? ? ? ? ?".
- **Auto-recording.** In Expanded mode, picking up a key item, a vault key, map, compass, heartstone, shard or satchel records it. Getting the lens backfills what you already carry. Hearts, shells and wisps must be scanned. The book is `s.book` in the save, so it rides along in save files and save codes.
- **Classic stays untouched.** There is no lens in caves, C does nothing, and there is no book.
- **Tests.** `tests/lore.mjs` (11, part of `run.mjs`) covers placement, scanning, walls, spawning, items, boss parts, pickups, vault items, page data (every enemy type listed, every line fits and uses only font glyphs), save codes and the menu. `tests/lorebrowser.mjs` takes screenshots of the scan, the book and the vault map in Classic, Modern and Ultra, and fails on console errors.

### Field Notes completion and arrows as ammunition (2026-12-07, user request)

- **One-time things are always recorded (Expanded).** Beaten guardians are recorded the moment they fall, with or without the lens. Older saves are backfilled from their `boss:` flags on load and when the book opens. One-time items were already recorded on pickup. The lens still scans everything.
- **Completion percentage.** The book header shows `NN%` and a bar. 100% is the completionist's goal, and a note marks reaching it, once. The book lists only the pages this quest holds: every overworld screen's enemies, every vault room's enemies, traps and guardian, what they summon or split into, and every item a cave or vault gives or sells, plus the pickups every quest has. So 100% is always reachable. Quest 1 holds all 34 beasts and 27 items.
- **Arrows are ammunition (Expanded).**
  - You can carry up to 30 arrows, counted like blast pods, and gather them before you own the bow.
  - Each shot uses one arrow, not a shell.
  - Tuskers and Kobold Rangers (the weapon throwers) drop a bundle of 5 more than half the time.
  - Shops that sold reed arrows sell bundles of 10 for a quarter of the old price (20 to 23 shells).
  - Glass arrows stay a permanent upgrade, double damage and the Morrowgast's bane, and come with 10 arrows.
  - Safety net: while you hold the bow with no arrows left, any foe may drop a bundle in its pod slot.
  - The count shows under the B slot while the bow is selected, and in the menu as ARROWS n/30.
  - The quest solver's rules are unchanged. It still requires the arrow source before the bow gates, so they still hold in Expanded.
- **Classic is unchanged.** The bow costs a shell per shot, shops sell reed arrows, and nothing drops arrows.
- **Tests.** `tests/lore.mjs` now has 15 tests: guardians on defeat and from old flags, completion to 100% with its note, Expanded arrows (drops, carrying before the bow, use, cap, shop bundles) and Classic arrows.

### Thornbow archers (2026-12-09, user request)

- **New enemy (Expanded only): the Thornbow.** It's a hooded archer with a recurved bow and a quiver, in green (weak) and red (strong). It walks the grid like the others. When the hero shares its row or column, it turns, draws its bow for about half a second and looses a fast arrow: half a heart, or a full heart for the red one. A shield stops the arrow from the front. It has 2 or 3 toughness.
- **Main source of arrows.** It drops a bundle of 5 arrows 60% of the time. Tuskers and Kobold Rangers no longer drop arrows. The safety net stays: any foe may drop arrows while you hold the bow with none left.
- **Placement.** In Expanded, a fixed rule (`HH.archerSwap`: screen x, y and the foe's place in its group) turns about one in six Spitcrabs and Tuskers into Thornbows. In Quest 1 that's 37 Thornbows on 37 screens, a few of them near the start. The same rule drives the Field Notes, so the book counts the Thornbow page only where archers appear. Classic places none.
- **Art.**
  - Classic: 16x16 pixel sprites with walk frames and a drawn-bow frame in each facing.
  - Modern: upscaled from the Classic sprites, as other overworld foes are.
  - Ultra: a hand-built model with a hood, glowing eyes, a leaf clasp, cloak, quiver, a bow with its string drawn back while aiming, a nocked arrow, and a flash on release. It's painted up front with the common types.
- **Field Notes.** There's a new Thornbow page, and the arrows page now names Thornbows as the source.
- **Tests.** `tests/lore.mjs` checks that archers are placed in Expanded only and how many screens hold them. It also checks the archer lines up, turns, shoots, the shield blocks it, it hits when you're not facing it, and the arrow drops. `tests/lorebrowser.mjs` adds a Thornbow line-up shot in all three graphics modes.

### Weather per screen and new cave art (2026-12-09, user request)
- **Weather belongs to its screen.** Previously Ultra's weather and air were a layer over the whole view. That includes falling leaves, petals, snow, rain, embers, sand, butterflies, fireflies, sun shafts, fog, heat haze, colour grade and lightning. When the view scrolled, that layer stayed put. Now:
  - Each screen keeps its own particle set in its own coordinates (`35_hd_fx.js`, `sets` keyed by room). It's drawn at the offset the renderer uses for that screen (`FX.place`), so it scrolls in and out with the terrain and enemies.
  - A screen scrolled into is pre-warmed, so its weather is already falling.
  - Screens that leave the view drop their sets. Play effects (hits, footsteps, flames) go to the current screen.
  - The final post shader (`30_hd_gl.js`) splits the view along the scroll seam. Each half gets its own screen's sun shafts, fog, haze, grade and lightning flash, laid out in that screen's own coordinates (uniforms `uScrollP`, `uScrollD`, `uFx2`, `uGrade2`).
  - Modern's floating motes are in world space, so they also travel with the ground.
- **Cave mouths (Modern and Ultra).** The old mouth was a round grey lump with a dark smear. Now a cave mouth is an arch set into a small outcrop: faceted stones (`P.slab`), a lintel and jambs, darkness that deepens inward, moss on top, pebbles, and a trodden path.
- **Cave interiors.** The walls were made of round boulders. Now they are layered stone: faceted capstones along the floor edge, cliff faces with strata and stone drips where the wall rises above the floor, a dim faceted mass behind, plus loose stones and damp patches on the floor.
- **Tests.** `tests/scrollfx.mjs` (Ultra) does three things:
  - Scrolls between pairs of screens with different biomes and checks there are exactly two air sets mid-scroll and one after.
  - Takes mid-scroll shots (`scrollfx-*.png`), plus shots of the cave mouth and the inside.
  - Fails on console errors.

### Cave keepers stay, satchel art, keyboard help (2026-12-09, user request)
- **No more invisible walls in caves.** Taking a one-time gift used to make the keeper and fires vanish, but the solid tiles under them stayed. Now:
  - The keeper and fires stay. Only the item (and, in a choice cave, the other choices) goes.
  - The blocker row (`CAVE_ROWS` row 4) is narrowed to exactly the keeper's two columns and the fire columns. The old row also blocked empty floor beside the keeper.
  - Any cave that ends up with no keeper clears the row.
- **Keepers remember you.** On a return visit to a used-up gift, choice, cache, toll or big-satchel cave, the keeper says a line about what they gave: one per gift item, the item you picked in a choice cave, and a few lines for emptied caches. `s.got['cave:<id>']` now stores the item id. Old saves with `1` fall back to the cave's gift.
- **Satchel art.** The satchel had no icon (`satchel` was in neither `IT.DEF` nor `IT.GOODS`), so it was invisible on the cave floor in every renderer. It's now a GOOD with the `i_satchel` sprite, named POD SATCHEL.
- **Keyboard help.** All labels follow remapped keys.
  - Title screen: says PRESS ENTER, plus the keys (keycaps in Modern/Ultra, two text lines in Classic).
  - Pause menu: says USE WITH Z/K and shows a key strip along the bottom.
  - First time play starts on a keyboard: a one-time KEYS tip.
  - Shown only when the last input was a key on a non-touch-first device, or when CONTROLS is set to KEYS. Helpers: `HH.input.controlsHelp`, `keysFor`, `usingKeys`.
- **Tests.** `tests/items.mjs` checks the cave's memory, that the keeper and fires stay, that every blocker has something on it, the remembered lines, and the satchel icon.
- **Note.** The 4x-throttle frame checks (`hd.mjs`, `hdultra.mjs`) failed during this step because another process was loading the machine. The previous commit failed the same way when re-run, so this change is not the cause. Re-run them on an idle machine.

### Arrow keys by default, key remapping, painted item icons (2026-12-09, user request)
- **Arrows by default.** Moving uses the arrow keys only. Sword X, item Z, lens C, menu Enter, with no second keys. A saved key map that still matches the first release's defaults (arrows plus WASD, X/J, Z/K, C/L) moves to the new defaults on load. Custom maps are kept.
- **Keyboard remapping.** Options > KEYBOARD KEYS lists move, sword, item, lens and menu, each with a MAIN and a SECOND key.
  - Choose a slot, press the sword key, then press the new key. Esc cancels. Del clears a second key.
  - A key taken for one action leaves the action that had it. If that leaves an action with no key, it shows in red. The main key can't be cleared.
  - There's also RESET TO DEFAULTS. All on-screen key help follows the map.
  - Helpers: `HH.input.bind`, `unbind`, `resetKeys`, `unbound`, `REMAP`.
- **Painted item icons (Modern and Ultra).** Item icons came from the automatic painter, which smooths and lights the pixel sprites. On small icons that looked lumpy. `src/38_hd_icons.js` paints each icon as vector shapes at 4x, in the item's palette so tiers keep their colours:
  - the sword, wingstone, pods, bow, arrow, lamp, horn, honeycomb, tonics, letter, wand, raft, ladder, bracer, keys, shield, ring, satchel, chart, lodestone, bigger satchel, shard, heart, heartstone and shell.
  - It hooks `HH.hdauto.sprite`, so the HUD, inventory, Field Notes, shop floors, pickups, the hold-up pose and the sword swing all use them. Classic is unchanged.
- **Tests.** `tests/items.mjs` checks the new defaults, migrating an old saved map, binding, stealing a key and clearing a key.
- **Performance** on an idle machine, 4x throttle with software GL: Modern 12.7 ms and 7.2 ms (limit 14), Ultra 14.5 ms and 17.7 ms (limit 25). All other browser suites pass.

### Ctrl and Shift by default (2026-12-09, user request)
- **New defaults.** Sword is Ctrl and item is Shift (were X and Z). Arrows move, C lens, Enter menu. The second-key column stays (main plus alternate bindings are common in PC games) but is empty by default.
- **Left and right modifiers are one key.** Right Ctrl, Shift, Alt and Meta count as the left ones. One binding covers both, and the remap screen shows one name.
- **Select.** The unused keyboard "select" action is now Tab only, so Shift does one thing.
- **Saved maps.** A saved map equal to either earlier default set (X/J and Z/K, or X and Z) moves to the new defaults. Custom maps are kept.
- **Name entry.** The name screen ignores Shift (letters are upper-cased anyway), so typing a capital doesn't also delete a letter.
- **Pause menu strip.** Drops MOVE so the longer key names fit in Classic.
- **Platform caveats.** Not handled in code; a player can remap:
  - On macOS, Ctrl plus an arrow key is taken by the system for Spaces and Mission Control.
  - On Windows set up with a Ctrl+Shift keyboard-layout hotkey, pressing both together can switch layouts.

### Start and Select outside the game (2026-12-09, user request)
- **Title, files, name entry, options and keyboard keys** are "outside the game" (`HH.input.MENU_STATES`). There a keyboard or gamepad Start (Enter by default) arrives as A, and Select does nothing.
- **Touch:** the Start and Select pills do nothing on those screens and are dimmed. The HUD swipe-down does nothing there either. The title says PRESS A on touch.
- **Unchanged:** in play, Start opens the pause menu and closes it again, and the Field Notes book still closes with Start.
- **Name entry:** typing a name on the keyboard and pressing Enter still finishes it, which is the usual behaviour of a text box. Without typing, Enter acts as A on the letter grid, and END finishes.
- Tests: a node test covers each screen for Enter, touch Start and touch Select. The UI browser scenario now finishes the name with END instead of Start.

### Keyboard help, menu keys, and mode badges (2026-12-09, user approved from mockups)
- **Key strip under the game** (`src/92_keybar.js`, `#keybar`): on desktop, when the keyboard is in use and the window has room, the keys for the screen in view appear below the frame as keycaps with the action beside each, plus "Change keys in OPTIONS › KEYBOARD KEYS". It follows remapping. In play it lists Move, Sword, Item, Lens (Expanded game with the lens) and Menu. Menu screens add a second row: Tab next, Shift+Tab previous, Esc/Shift back. No room: the pause menu draws a short form inside the picture.
- **HUD:** on the keyboard the item and sword slots are labelled with their keys (SHIFT, CTRL) instead of B and A, in Modern/Ultra and in Classic (new 3x5 pixel font, `G.tiny`). Touch keeps A and B.
- **Keycaps inside the game:** title help, "USE WITH [SHIFT]", the Keyboard Keys help line (`G.keycap`, `G.keyRow`). The old Keyboard Keys help line overflowed the screen; fixed.
- **Menu keys:** Esc goes back and Tab / Shift+Tab step through the choices, on title, files, name entry, options, keys, the pause menu, Field Notes and game over; never while playing. Esc and Tab are fixed (refused by remapping, listed as FIXED). In menus a modifier bound to Item (Shift) acts when tapped alone on release, so Shift+Tab never also goes back; in play it still acts on press. Tab no longer belongs to the unused select action (saved maps migrate).
- **Mode and quest badges** (`G.badge`, `G.badgesFor`): ◇ ORIGINAL or ✦ EXPANDED always; II SECOND QUEST or CUSTOM QUEST only past the first quest. On file select (replacing "Q1 EX"), name entry (MODE: ORIGINAL / EXPANDED, the picked one lit) and the pause menu.
- **Options:** inside an Original game the Expanded-only rows (8-way move, map on screen) are left out; from the title or an Expanded game they show with an EXPANDED badge instead of "(EX)".
- Tests: node tests for nav keys, fixed keys, badges, Options rows and key strip hints (74 pass). Real key presses checked in Chromium: Esc/Tab/Shift+Tab/Shift tap on every menu, Shift still uses the item at once in play, Tab and Esc do nothing in play.

### Enter is the action key in every menu; Shift only for Shift+Tab (2026-12-09, user request)
- In every menu (title, files, name entry, options, keys, the pause menu, Field Notes, game over) the keyboard Enter acts as A, and the item key (Shift by default) does nothing. Only Esc goes back or resumes. Shift's one menu job is Shift+Tab.
- An Enter still held when a menu returns to play does not reopen the pause menu.
- Name entry: Enter no longer finishes the name; it acts as A (on MODE it switches Original/Expanded, on a letter it adds it, on END it finishes).
- Touch and gamepad: touch Start still closes the pause menu and Field Notes (touch has no Esc); the gamepad works as before.
- The key strip and in-picture help now read [CTRL]/[ENTER] SELECT and [ESC] RESUME/BACK.

### Menus have their own fixed controls (2026-12-09, user approved plan)
- **Keyboard in menus:** only the arrow keys (choose), Enter (select or toggle), Esc (back, or resume from the pause menu and Field Notes), Tab / Shift+Tab (next / previous). The gameplay keys (Ctrl, Shift, C, any remapped keys) do nothing in menus; menus use the real arrow keys even when movement is remapped. Play is unchanged: the MENU key (Enter) opens the pause menu.
- **Touch and gamepad in menus:** d-pad chooses, A selects or toggles, B goes back, C and Select do nothing, Start leaves the pause menu and Field Notes. Outside the game Start does nothing (a gamepad Start used to act as A there). B no longer starts the game from the title. Game over: A only.
- **Name entry:** B works like Backspace: it deletes a letter and, with nothing left, does nothing. A new BACK entry on the bottom row (MODE, DEL, END, BACK) leaves the screen; on the keyboard Esc also goes back. Typing letters and Backspace still work.
- A key held while the screen switches between play and a menu is ignored until released, so the Enter that opens the pause menu never also selects in it, and the other way round.
- Help: menus always show [ARROWS] CHOOSE, [ENTER] SELECT, [ESC] BACK/RESUME, [TAB] NEXT, [SHIFT]+[TAB] PREVIOUS. The title says PRESS ENTER. Keyboard Keys shows one line: IN MENUS: ARROWS, ENTER, ESC, TAB (FIXED).
- Exceptions kept: typing a name, the key capture on Keyboard Keys, and the browser's own save-code text box.

### Quit asks Yes/No (2026-12-09, user request)
- QUIT in the pause menu opens a classic box: "QUIT TO THE TITLE?" / "UNSAVED PROGRESS IS LOST" with YES and NO. NO is picked first. Arrows or Tab switch, A/Enter answers, B/Esc/Start answer NO and stay in the menu. Replaces the old note bar text that was cut off and named the A button.
- The key strip shows [← →] YES / NO, [ENTER] ANSWER, [ESC] NO while the box is open.

### Shared Yes/No dialog, Field Notes portraits, vault foes placed ahead, overworld foes stay beaten (2026-12-09, user request)
- **Yes/No dialog everywhere:** QUIT (pause menu), ERASE (file select, replaces the old NO/YES row) and RESET TO DEFAULTS (Keyboard Keys, which had no confirmation) all use the same box. NO is picked first; arrows or Tab switch; Enter/A answers; Esc/B/Start answer NO.
- **Field Notes portraits follow the graphics mode:** in Modern and Ultra the beast is drawn by the WebGL scene with the same code as in play (Modern's painted sprites and special drawings such as the crab, Ultra's models), lit at 1x whatever the room's darkness. Morrowgast is shown as if struck. Classic is unchanged. The "B BACK" label shows [ESC] BACK on a keyboard.
- **Vault foes placed ahead of time:** entering a vault plans every room's foe spots at once (kept more than 56 px from every doorway when the room allows), and Ultra paints the whole cast during the fade (as before). A room shows its foes standing in place while it scrolls in, with no dust puff, and uses the same spots on each entry during the visit.
- **Overworld foes stay beaten for the session:** beaten foes do not return when you come back to a screen (survivors do). Never saved: loading a save brings every screen back. A screen's foes return once 3 minutes of play have passed and 10 foes have fallen elsewhere since its last kill, or after 10 minutes regardless (`Gm.OW_RETURN`).

### Expanded gear and small additions (2026-12-09, user request)
**Small additions**
- **Pause on lost focus** (both modes): hiding the tab, switching apps, a phone call or the window losing focus opens the pause menu (not mid-scroll, mid-message, dying or in a fade).
- **Unsaved marker** (both modes): under SAVE in the pause menu, UNSAVED (yellow) or SAVED (teal). A new game is unsaved; saving, loading a file or importing a code clears it; it returns after 5 s of play. The Quit dialog says "YOUR GAME IS SAVED" when nothing would be lost.
- **Overworld returner:** on a cleared screen, every 4th visit at least 1 minute after the last kill brings one foe back (`Gm.OW_RETURN.visits/visitFrames`), on top of the 3-minute + 10-kill / 10-minute rule.
- **Quick item swap** (Expanded): the SWAP key (Q by default; Select on touch and pad) steps the B slot through owned items. Remappable on Keyboard Keys. An old saved map gets Q only when no other action uses it.

**Expanded gear** (`src/86_gear.js`; Classic unchanged: the items exist only in Expanded games and Expanded Quest 1)
- **Spring Feather** (B): a 24-frame hop over one tile of water, pit or hole; shots and ground foes pass under. Landing in a gap puts you back on the last safe ground for half a heart.
- **Grapple Claw** (B): flies 6 tiles; bites posts and reels you to the tile before the post; stuns small foes (6 HP or less) for 1.5 s; fetches pickups.
- **Dash Boots** (B): hold the item key 20 frames, then run at 3 px/frame while held; breaks cracked rock (the cave approach and the cracked-rock overworld gate), knocks foes for 2; a wall stops you with a bump.
- **Grip / Titan Gloves**: A in front of a pot, light rock or bush (Grip) or a great boulder (Titan) lifts it; A or B throws it 4 tiles for 2 (boulder 4) damage. Lifting a bush over hidden stairs uncovers them (logic: burn = candle or glove).
- **Seal Fins**: swim in overworld deep water at 70% speed; no sword or items while swimming.
- **Storm Lantern**: dark vault rooms (Expanded, vaults 3 to 9, never the entry or guardian room) are dim with a small circle of sight unless you carry the lantern or used a flame in that room this visit.
- **Inventory:** Expanded adds a third B-slot row (feather, claw, boots); counts move above the treasures. Field Notes have pages for all six.
- **Expanded Quest 1 caves** (free screens only, so every Classic screen keeps its layout): gifts of feather (6,5), Grip Gloves (3,3), boots (9,4), fins (12,4), claw (4,2), Titan Gloves (11,1, 8 hearts), a lantern shop (5,5); rewards behind approaches: feather gap (2,2), cracked rock (7,2), great boulder (9,2, heartstone), deep water (13,3), grapple pit (14,2, heartstone). The solver reaches everything in Expanded; the grapple approach stamp was reworked so the post is reachable.
- `tests/gear.mjs`: each item used on its real approach, the Expanded solver, Classic screens unchanged, dark rooms, swap, unsaved marker, returner.
- **Modern and Ultra gear animation** (95_hd rig, 35_hd_fx particles): hop lifts the rig over a shrinking shadow with legs tucked and arms out; swimming sinks the hero into a water disc tinted from the biome, with widening rings and a breast stroke; lifting swings the object from the ground in front up overhead, and the hands grip it above the hat; thrown pots, rocks, bushes and boulders spin over a growing shadow; the boots lean the body into the run with fast legs and speed lines (charge kicks dust); the claw arm points along a painted chain of links to a steel claw that glints where it bites; dark rooms darken the lit scene (room torches still light it) and the Storm Lantern hangs at the belt with a warm flickering light.
- Ultra adds splashes and droplets entering water, dust rings on take-off and landing, dash dust and wind, sparks at the post, and leaves, rubble or clay chips when a thrown thing breaks. Broken rock and smashed pots raise dust instead of the bright foe-defeat flash.

### LAN server (2026-12-10, user request)
- `tools/serve.mjs` now picks a random free port on each start (`PORT=n` still forces one) and listens only on this machine's 192.168.5.* and 10.0.0.* addresses, whichever exist (no localhost; it exits if neither exists). It no longer binds 0.0.0.0. The phone uses the 10.0.0.* URL it prints.

### One rule set: side-quest plan, Phase A (2026-12-10, user decision)
The Original/Expanded split is gone (see `PLAN_SIDE_QUESTS.md`). Everything above marked "Expanded only" or "Classic unchanged" now applies to every game.
- **No mode:** name entry has no MODE row (DEL, END, BACK only); the ORIGINAL/EXPANDED badges are removed (SECOND QUEST and CUSTOM QUEST badges remain). `save.expanded` and `Gm.expanded` no longer exist; `QS.q1()` always includes the side caves (quest id `q1`).
- **For everyone:** the 12-slot B grid, archers (`archerSwap`), counted arrows (quiver 30; shops sell bundles of 10; archers drop arrows), dark vault rooms with the lantern, Lore Lens and Field Notes, spin attack (gated in Phase B), Modern/Ultra gear effects.
- **Options:** new QUICK SWAP (on) and AUTOSAVE (on) rows; 8-WAY MOVE and MAP ON SCREEN are plain rows. The Options list scrolls when it is taller than the screen (landscape).
- **Side-quest rule in the solver:** `L.SIDE` lists side tokens (feather, grapple, boots, glove, glove2, fins, lantern, lens, spin, quiver); `L.solve(Q, {noSide:true})` picks them up but never counts them; `L.check(Q)` = ending reachable without side items, and every location reachable with them. Quest 1 passes. The route bot follows the no-side route and skips the side-gear approach doors (walked in `tests/gear.mjs`).
- **Hearts:** the boulder (9,2) and grapple-pit (14,2) caves now give 100 shells instead of heartstones, so Quest 1 has 5 overworld heartstones again (16 max).
- **Old saves:** `SV.migrate` drops the mode flag; an Original save that could already shoot gets a full quiver of 30.
- Still to come (Phases B to D): errand chains, the optional claw vault, side games, Quest 2 and Custom Quest side content. Until Phase B the gear still sits in its temporary gift caves and the lantern shop.

### Side quests, Phase B: errands and the optional vault (2026-12-10)
- **Errand chains** (`src/87_errands.js`, data `QS.ERRANDS_Q1` in `src/62_q1.js`): five chains of three steps each, at ten new people in caves (type `errand`). The one who asks, a helper, then the one who asked again with the reward. Hand-off tokens are items like the letter (GULL NET, CHIPPED PICK, KEEN PICK, SINGING PEARL, EMPTY FLASK, LAMP OIL, OLD SCROLL) and are handed over at the next step. Out of order, people only point the way.
  - Spring Feather: gull-keeper (6,5), net-mender (9,7).
  - Grip Gloves: quarry worker (4,1), smith (7,3).
  - Seal Fins: seal-watcher (12,4), diver (11,3, by raft).
  - Storm Lantern: lamp-maker (5,5), oil press (13,2, raft and ladder). The lantern shop is gone.
  - Tide Whirl (the spin attack): swordmaster (8,1, needs a sword), grave-keeper (2,0).
  - A save that already owns a reward (old Expanded files) gets 50 shells at the last step instead. Old Expanded saves keep the spin.
- **Tide Whirl:** holding the sword charges only once it is learned (`s.items.spin`). Modern and Ultra add a glow on the charging blade and a ring of light on release; Ultra adds sparks sweeping with the blade and a ring of dust.
- **Titan Gloves** (11,1) need Grip Gloves and 8 hearts (two refusal lines).
- **Sunken Forge** (vault 10 at (4,2), `side: true`, HUD label FORGE): six rooms, no shard. The Grapple Claw is halfway in; past it, a three-row chasm with a post on each bank, a key on an island the claw fetches, and a Crabtyrant guarding a purse of 200 shells. Taking the purse leads back outside. Holes (`h`) are now solid gaps (hop or claw across). Room field `gate` marks rooms that need a token; `L.vault(def, {tok})` and `L.build` split the vault into plain, bombs and gated locations.
- **Solver:** errand steps are locations (`errand:chain:i`) that need the step before (`er:chain:i-1`), their token and any needs. Tokens and `er:` steps count as side items. `L.check(Q1)` passes: ending with no side items, every errand and the forge's purse with them.
- **Field Notes:** a third tab, ERRANDS: who asked, what to do next or the reward once done. Finished errands count toward the completion percentage. Unmet errands show as ? ? ? ? ?.
- **Menu:** carried tokens show beside the relic shards; the treasure row closes up when full.
- **Tests:** `tests/errands.mjs` (every chain played through in order; out-of-order visits; owned-reward shells; solver steps; spin gate; Titan gate; the forge's chasm, island key, guardian and exit; Notes tab) and `tests/errandsbrowser.mjs` (screenshots `tests/out/errands-*.png` in Classic, Modern and Ultra; fails on console errors). Route bot counts 10 vault entries plus bombs.
- Hearts stay at 16. Phase C moves two heartstones to side games. Dash Boots stay a gift cave (9,4) until the footrace in Phase C.

### Side quests, Phase C: side games (2026-12-10)
- **Framework** (`src/88_sidegames.js`, data `QS.GAMES_Q1` in `src/62_q1.js`, caves of type `game`): a host takes a 10-shell entry fee (a ticket on the cave floor), then the run happens in an arena room behind the cave: a countdown, a clock and the goal across the top, and back to the host at the end. The first clear of each round wins its prize; once every round is won, the last round pays 30 shells. Arrows, pods and the selected item are lent for the run and handed back. A prize already owned (boots in an old Expanded save) pays 50 shells. Hosts speak in two parts so every line fits the three-line message band.
- **Footrace** (9,4, replaces the boots gift cave): round the central rocks through five gates in order. Round 1: one lap in 12 s for the Dash Boots. Round 2: two laps in 16 s for a heartstone. A bot runs them in 5.7 s and 11.6 s.
- **Archery range** (2,4): targets glide beyond a moat. Round 1: 8 hits in 30 s for the Big Quiver (50). Round 2: 12 faster targets in 25 s for the Great Quiver (99). Needs a bow.
- **Blast course** (14,6, replaces the first pod-bag cave): clay jars that only a blast breaks. Rounds: 5, 7 and 9 jars in 25, 30 and 30 s, for two bigger satchels (bag 8 → 12 → 16, capped at 16) and a heartstone. Needs the satchel. The second pod-bag cave (15,1) is now a hint pointing to the course.
- **Hearts:** heartA (9,0) and heartD (15,0) now give 100 shells. Hearts: 3 to start, 8 from guardians, 3 from caves (two heartstone caves and the choice cave), 2 from side games: 16.
- **Solver:** each round is a location (`game:id:i`) that needs the round before (`gm:id:i-1`) and its own needs. Errand and side-game locations are marked `side`: with `noSide` they give nothing, so the ending never counts on their hearts or pods.
- **Modern:** cave rooms now paint pools (the range's moat uses the water shader).
- **Tests:** `tests/sidegames.mjs` (a bot plays every round of every game in time; prizes once; the payout; losing on time; fees; no bow or satchel, no ticket; shells for owned boots; the solver's rounds; every side-quest line fits three lines). `tests/sgbot.mjs` is the bot. `tests/sidegamesbrowser.mjs` takes screenshots (`tests/out/games-*.png`) in Classic, Modern and Ultra and fails on console errors.

## Phase 7: Second Quest, with its side content (2026-12-10, user go: side-quest Phase D, option 1)
Audio (Phase 6) stays on hold. Quest 1 is unchanged, and neither quest is ever shuffled (user decision).
- **Quest 2** (`src/66_q2.js`): the same terrain; a file named SEAWARD, or the file the Quest 1 ending writes, plays it. Foes and guardians use their strong forms (`harder`).
  - New vault sites and a new item order: Roothold (3,6) ladder, Mire (1,7, swamp) boomerang, Cragspire (5,0) bow, Barrow (1,1, graves, needs bow and arrows) raft, Tideglass (13,4) bracer, Cinderdeep (11,1, past the boulder) horn, Sandglass (15,1, a desert stone circle) glass arrows, Skyward (6,0, summit) wand, and the Crown Vault (0,0, graves) for the end. The Sunken Forge sits at (10,2).
  - Every cave moved (all 58 sites differ), with new text. Hints and the guide point to the new places.
  - Errands with new people: the bird-watcher and the fisher (feather), the stonecutter and the tinker (Grip Gloves), the lighthouse keeper and the oyster-picker (Seal Fins), the night-watch and the whaler (Storm Lantern), the duelist and the archivist (Tide Whirl). The footrace, range and blast course keep their rounds in new places.
- **Vaults** (`src/67_vaults_q2.js`): 9 new layouts with more strong foes (about twice the First Quest's), new room shapes (cross, checker, pits) and two hazards: conveyor belts carry the hero, ice keeps the hero sliding after letting go (`src/89_hazards.js`; a hop clears both). Each vault has a wall you can walk through (door kind `w`) hiding a spare key.
- Fixes found on the way: Classic drew belt arrows backwards (no room used belts before); two vault sites whose facade cut a screen's top opening were moved (the route bot caught both).
- **Tests:** `tests/quest2.mjs` (SEAWARD and save codes, every site new, vault sanity and key routes, the solver's rule and real gates, the route bot walking Quest 2 with no hops, walk-through walls, belts, ice, every strong guardian beatable, the Crown Vault ending, the guide). `tests/quest2browser.mjs` (screenshots `tests/out/q2-*.png` in Classic, Modern and Ultra). The line-length test now covers both quests.

## Phase 6: Audio (2026-12-10, user go)
- **Synth** (`src/40_audio.js`): Web Audio with two pulse voices (12.5/25/50% duty from periodic waves), a triangle and a 15-bit LFSR noise voice (long and short modes). Music and effects are note data; nothing is sampled. It starts on the first tap, key or click (browsers require one), pauses when the tab is hidden, and runs through a compressor.
- **Music** (all original, written for this game): title "Hollow Isles" (A minor), overworld "Isles Road" (6/8, D major), vaults "Under the Stones" (E phrygian), the last vault "Crown of Ash" (B minor march), guardians "Teeth of the Deep" (C minor), caves and shops "Lantern Light" (G major), side games "Fair Day" (F major), the ending "Home Shore" (D major) and a short game-over phrase. The song is picked from the game state each tick (`HH.audio.want()`): the pause menu keeps the current song, a living guardian switches to the guardian theme, falling goes silent.
- **Effects:** about 50 (every `HH.sfx` call the game already made), longer jingles dip the music, the same effect plays at most once per 50 ms, and a soft beep repeats at one heart or less.
- **Options:** the existing MUSIC and SOUND levels (OFF/LOW/MID/HIGH) apply at once.
- **Tests:** `tests/audio.mjs` (channels line up in whole bars, every effect the game asks for exists, the music follows the game, nothing throws without a sound card, and no tune or jingle shares a melodic contour with the 1986 game's overworld opening, secret jingle or item fanfare). `tests/audiobrowser.mjs` (starts only after input, follows title → overworld → pause → vault → guardian → game over, renders every song and effect offline: none silent, none clipping; writes WAV previews to `tests/out/audio/`).
- **Title screen:** Modern and Ultra already have a painted title. A Classic pixel-art title is mocked up (`tests/out/prop_title_classic_*.png`) and waits for approval.

### Sound follows the graphics mode (2026-12-10, user request)
The same notes, three levels of richness, chosen by the GRAPHICS option (switching restarts the song in the new sound):
- **Classic:** the chip, as before (2 pulse, triangle, noise; dry, mono).
- **Modern:** a warm 16-bit-style band: a soft lead with vibrato, electric piano (or a pad for the slow songs), a filtered synth bass, a drum kit, a pad drawn from each bar's chord, a small room reverb.
- **Ultra:** a synthesized orchestra, scored per song: horns and violins on the title, flute with violins over harp and pizzicato on the overworld, clarinet and low strings in the vaults, horns and brass in the last vault, brass over spiccato strings for guardians, flute and harp in caves, clarinet and flute with pizzicato for side games, violins with horns over harp for the ending. Timpani tuned to the bass, snare and shaker, string chords drawn from the harmony, a stereo stage and a concert-hall reverb.
- **Effects:** jingles play on harp (Ultra) or a bell (Modern); the other effects get a softening filter and a little reverb.
- **Cost:** instruments are persistent voices (oscillators run for the whole song; notes only move pitch, volume and filter), so playing makes no new audio nodes. Scheduling the busiest song in Ultra costs about 1 ms per 30 ms tick at 4x CPU throttle (`tests/audiobrowser.mjs` fails above 1.5 ms). The first try, which built nodes for every note, cost 4.6 ms.
- **Tests:** `tests/audiobrowser.mjs` renders every song and effect in all three tiers (stereo WAVs in `tests/out/audio/`) and checks the tier follows the graphics option.

### Ultra: all four orchestra sections in every song (2026-12-10, user request)
Every Ultra song now uses strings, brass, woodwinds and percussion (`HH.audio.ORCH`, checked by `tests/audio.mjs`). New voices: oboe, bassoon, tuba and held horn chords. The bass line is doubled by tuba or bassoon; caves, the overworld and side games get horn chords; songs with no drums (caves, the ending, game over) get a soft timpani stroke on each bar, tuned to the bass. Instruments sit on a stage: violins and harp left, cellos and brass right, woodwinds in the middle. Scheduling cost is unchanged (about 1 ms per tick at 4x throttle).

### Ultra plays recorded instruments (2026-12-10, user approved the download)
- **Source:** 140 recordings (198 MB of WAVs) from VS Chamber Orchestra 2: Community Edition by Versilian Studios, CC0 1.0 (github.com/sgossner/VSCO-2-CE; licence checked on the repository). `tools/fetch_samples.sh` fetches the list in `tools/vsco_pick.txt` into `.cache/vsco` (ignored by git). One loudness layer; a recorded note every 2 to 4 semitones.
- **Packing** (`tools/samples.mjs` → `src/41_samples.js`, 2.33 MB as text): each note is mixed to mono, its pitch measured (the library names most notes an octave low; each instrument takes its usual offset from the majority, and the measurement fine-tunes a note only within a semitone of that), trimmed, resampled to 22.05 kHz, kept for 1.3 s (held notes get a crossfaded loop of whole pitch periods) or faded (plucked and struck notes), peak-normalized and stored as 4-bit IMA ADPCM. 159 s of audio in all. The game file grows from 0.8 MB to 3.1 MB.
- **Playback:** Ultra unpacks the recordings a few instruments per tick the first time it plays (the song starts once they are ready), then plays the nearest recorded note at the needed speed; held notes loop until released. Strings (violins, cellos, pizzicato, spiccato, harp), brass (horn, trumpet, tuba), woodwinds (flute, oboe, clarinet, bassoon) and percussion (timpani tuned to the bass, snare, shaker) are all recorded; the scoring per song is unchanged. Jingles play on the recorded harp. Classic and Modern are unchanged.
- **Cost:** plucked and struck notes use one audio node each, held notes two. The busiest song costs about 1.6 to 1.8 ms per 30 ms tick at 4x CPU throttle, about 1 ms per frame beside a game frame of about 5 ms; the test limit is 2 ms (it was 1.5 ms for the synth).
- **Credit** in the ending credits: "ULTRA ORCHESTRA RECORDINGS: VS CHAMBER ORCHESTRA 2 COMMUNITY EDITION BY VERSILIAN STUDIOS (CC0)".
- **Tests:** `tests/audio.mjs` unpacks every note (finite, sensible level, valid loop points, plausible pitch) and checks every Ultra part has recordings; `tests/audiobrowser.mjs` waits for the unpacking, checks Ultra is playing the recordings, and renders every song.

### Sound starts on any tap; the silent switch is respected (2026-12-10, user request)
- Sound also starts on `pointerup` and `click` (Safari counts those as the tap that may start sound). The browser audio test now runs with the real "user gesture required" rule (it had been switched off).
- An iPhone on silent stays silent: the game never asks iOS for a media-playback session (user decision).

## Phase 8: Custom Quest (2026-12-10, user go)
Quest 1 and Quest 2 are unchanged and never shuffled.
- **Setup screen** (FILE SELECT → CUSTOM QUEST): a seed (random on entry; A rolls a new one, keys can type one), eight settings, the QUEST CODE to share, ENTER A QUEST CODE, SPOILER LOG, START (asks for a name, then uses the first free file). The badge "CQ" marks the file. The code is `CQ` + one character per setting + `-` + seed, e.g. `CQ11311107-TIDE42`; the save keeps it, so files and save codes reload the same quest on any device.
- **Settings** (defaults first): item shuffle (major items plus heartstones; or major items only; or everything, shop stock included); vault entrances (shuffled among the nine sites, or fixed); vault layouts (generated, or First Quest rooms, Second Quest rooms, or a mix); secrets (shuffled: cave contents swap places and the hiding methods are dealt out again; or fixed); enemies (shuffled within each tier, keeping the terrain-bound ones such as tidepeekers and sandlurkers in their biomes; or fixed); starting kit (sword; nothing, so the first blade is shuffled in; or sword and a random non-progression extra: shield, ring or two-dose tonic); logic (standard, or harder: half the hint caves say nothing useful and the guide is gone); shards for vault 9 (1 to 8).
- **Generator** (`src/68_custom.js`): the First Quest isles, errands and side games (their people stay put, as their texts point at them). Assumed fill: progression items go first, each into a spot reachable assuming every unplaced item is owned; then the rest. The items are always the First Quest's, whatever the vault layouts (a layout brings rooms, not treasure; vaults short of spots get a floor item in an empty room). Then the solver replays from the starting kit, including the side-quest rule and a money guard (shop goods need a reachable money cave first). A failed seed re-rolls, up to 50 times. Only `HH.rng`, seeded from the code and the try number. About 11 ms per try; nearly every seed passes on the first try.
- **Generated vaults** (`src/69_vaultgen.js`): a main path climbs from the entrance to the guardian (shard room above). Locked doors sit only on the main path and each key lies before its door, so keys can never be wasted. Side branches hold the cellar with the main item (push puzzle), the map, the compass and pods, sometimes behind a cracked wall. 12 to 15 rooms from the 21 room shapes, foes by tier growing with the vault number, a shutter before the guardian, guardians dealt among vaults 1 to 8 (the eyestalk vault needs the bow), the final guardian in vault 9, and original names with no word repeated in one quest.
- **Hints** are generated and true: "THE REED RAFT WAITS IN THE SALT WARREN, THE WEST WOODS." The hint cave nearest the start guides from vault to vault. The shard door says how many shards it wants.
- **Spoiler log:** settings, kit, vault sites and layouts, every shuffled item and its place, and one route to the end (the solver's order).
- **Not done as written in SPEC.md:** the generated vaults use the 21 existing room shapes, not 120 templates; there are no quarter-heart fragments (SPEC already says hearts come whole).
- **Tests:** `tests/custom.mjs` (codes; the same code gives the same quest, in a fresh copy of the game too; 1,000 random seeds on default settings pass the solver and the side-quest rule, no seed past 50 tries; every option of every setting; settings do what they say; the starting kit and reloading; generated vaults with keys spent on random locks never strand the hero; hints name real items; the spoiler log; the route bot walks three seeds with the real controls). The route bot now starts from a quest's starting kit. `tests/custombrowser.mjs` (screenshots `tests/out/cq-*.png` in Classic, Modern on a phone, and Ultra: the file row, setup, spoiler, pasting a code, START → name → play, reload, every room of every vault drawn, the inventory).
- **Known issues:** two timing checks sit at their limits on this machine and flip between runs: Modern frame time (11.0 and 14.5 ms on two reruns of the same build, limit 14 ms, software GL) and Ultra audio scheduling (1.84 to 2.04 ms per tick, limit 2 ms; the build before Phase 8 measured 1.84 to 1.87 ms, and the audio code did not change). Real-phone timing is still to be checked.

## Phase 9: the 32x16 overworld (2026-12-11, user go; layout approved from the preview)
The map doubled in each direction so the vaults can lie under it in Phase 10 (about 165 vault and cave rooms would not fit under 128 screens).
- **How:** `tools/upscale.mjs` (run once) turned each old screen into a 2x2 block. Every old route is kept: an old gate (ladder, raft, fire, bomb, bracer) is still the only crossing on its border, with the twin edge walled; an old open border stays open on one or both edges; the four screens of a block always connect (at most one inner wall). About a third of the filler screens on a region's border take the neighbouring land. One macro map still serves all three quests.
- **Features:** every cave, vault entrance, errand, side game and warp moved to one screen of its old block (places next to the start stay close to it). Vault entrances sit in the top row of their block, with the edge above shut (a facade fills the top of its screen). The start is now 14,15. About 400 screens are filler, kept for the underground (Phase 10) and quarter-heart spots (Phase 12).
- **Enemies** grow stronger with distance as before (distance counted in old screens). The minimap keeps its size (2x2 px per screen). Hint and guide texts were checked against the new spots; one changed ("A FEW SCREENS SOUTH-WEST").
- **Saves:** saves carry a world version (`w: 2`). Older saves and save codes are converted on load: the hero moves to the screen holding the same cave or vault (or the matching half of the block), seen screens fill their blocks, opened hidden caves stay open, and other tile changes (a burnt thicket, a moved boulder) reset. Save codes now pack 512 screens.
- **Review tools:** `tools/mapplan.mjs` (schematic of screens, walls, gates and features) and `tools/mapview.mjs` (every tile).
- **Tests:** `tests/world.mjs` (size, start, one connected map, no shared screens, 512-screen save codes, old slot and old code conversion); tests that named old screens now look the spots up. The route bots walk all three quests on the new map.

## Phase 10: the underground (2026-12-11, user go: levels 1 and 2)
Every vault room now lies under one overworld screen, and the two layers affect each other.
- **Layout:** each vault keeps its rooms, doors and contents, but may be turned or mirrored, and each room sits under its own screen with the entry room under the entrance. No vault room lies under another vault's room or under a cave (a cave is one room under its own screen). Room keys stay local to an 8x8 block, so saves stay small. Quest 1 and Quest 2 use fixed tables (`src/79_under_data.js`, made once by `tools/underlay.mjs --write`); Custom Quest lays its vaults out from the seed, so each generated game is fixed once made.
- **Moves needed to fit:** 6 Quest 1 caves and 11 Quest 2 caves moved by one to three screens (same land where possible). Quest 2's vault 4 entrance moved from 3,2 to 3,3, with the edge between them closed. Each vault's exit stair is on the entry room's first free side (down, left, right, up).
- **Echoes (level 1):** rooms take on the land above them: drips (with sound) under lake and swamp, roots under woods, webs under graves, rootlets under meadows, sand streams under desert, ember cracks under volcano, pebbles and dust under highland and summit. Above a vault, the ground shows cracks, and a steaming vent over each guardian. While a guardian lives, its rooms rumble now and then.
- **Links (level 2):** most vaults have a shortcut ladder in a deep room. Climbing it unbolts a wooden hatch on the screen above, which then leads straight down. The hatch is on a screen reachable from the vault door without any item. Most vaults also have a mossy grate over one dark room; cutting the moss lets daylight in and lights that room for good.
- **Maps:** a WORLD MAP slot in the pause grid (its empty last slot) shows SURFACE (walked land, outlines of known vaults, vault doors) and BELOW (known vault rooms and doors, entered caves, open hatches and cleared skylights). A vault shows only rooms you have visited, or all of them once you hold its map. The vault map in the HUD shows the walked land above each room.
- **Saves:** saves move to world version 3. Visited rooms, doors, guardians and treasures follow their rooms to the new keys. A cave that moved keeps its opened state.
- **Fixes:** Custom Quest's start was still 7,7 after Phase 9 (now 14,15). Statue foes no longer stand next to a door, where they could box in a stair.
- **Tests:** `tests/under.mjs` (layout rules for Q1, Q2 and 150 seeds, determinism, ladders, hatches, skylights, echoes, save conversion) and `tests/underbrowser.mjs` (screenshots in all three graphics modes).
- **Note:** Custom Quest codes from before Phase 10 now make a different underground layout.

### Drop-ins (level 3) (2026-12-11, user go)
- Each quest has 3 drop-ins (Custom Quest picks 3 from its seed, under the same rules). A ring of cracks marks thin ground on an otherwise empty screen ("THE GROUND HERE SOUNDS HOLLOW"). A blast pod breaks it open for good, and the hole drops the hero into a sealed room beside the vault.
- The sealed room holds a hidden stash (a purse) and a barred door. From inside, walking into the bar lifts it, and the door opens into a vault room. From the vault side it is plain wall until then.
- Rules (solver-checked): the room next door is reached from the entry through open doors only, with no locks, shutters, gates or guardian on the way, so a hero who drops in can always walk out. The thin ground is reachable from the vault door with no gear. Never in the final vault. A drop-in is a side reward needing blast pods. The world map and the vault map keep the room secret until it has been seen.
- Quest 1: vaults 1, 2 and 3. Quest 2: vaults 1, 5 and 8.
- The on/off setting for Custom Quest was left out: a new setting would change the quest-code format and break every code already shared.

## Phase 11: room layouts (2026-12-11, user go)
- 118 room layouts, up from 27: 91 new, all original (`src/63_vaults_rooms.js`). They come in sets: plain (blocks and statues, 52), water (16), gaps (9), ice (7), belts (7), mixed (8), item-friendly (7: long runs for the boots, galleries for the bow, posts and gaps for the claw, each with a way round on foot) and arenas (7: open middles for guardians). Plus 5 special rooms: the forge's two, the two cellar puzzles and the shard room.
- `QS.checkTemplate` checks every layout: the doorway tiles are floor, every walkable tile joins up (so every doorway reaches every other and nothing sits in a sealed pocket), and at least half the room is walkable.
- The vault generator (Custom Quest, GENERATED layouts) draws from the sets by depth: plain, water and item-friendly rooms from vault 1, gaps and mixed from vault 3, ice and belts from vault 5, more hazards from vault 7. Guardians fight in an arena. Custom codes from before Phase 11 now generate different rooms.
- **Bug fixed:** the 'diamond' room sealed off its middle, where the item appears, so the keys in Quest 1 vaults 6 and 8 and Quest 2 vaults 3, 5, 6, 7 and 8 (and pods in others) could not be picked up. Its left and right points are now open. The solver could not see this, since it reads doors, not room shapes.
- **Tests:** `tests/rooms.mjs` checks every layout, and every real vault room with its doors (Quest 1, Quest 2, 200 generated seeds) for crossable doorways and reachable items, ladders and cellar stairs. `tests/roomsbrowser.mjs` draws every layout in each graphics mode as a contact sheet, and fights each guardian in each arena.

## Phase 12: heart pieces (2026-12-11, user go)
- In Quest 2 and Custom Quest every heartstone is split into four heart pieces (Quest 1 keeps whole heartstones). Four pieces make a whole heart; hearts gates (the blades, the glove) still count whole hearts. 13 heartstones become 52 pieces in each quest.
- Every old heartstone place (guardians, caves, the choice cave, side-game prizes) now gives one piece. The other 39 come from new places (`src/67_pieces.js`):
  - 14 new hidden caves, each with someone in it handing over a piece, opened by a mix of bombing, burning and pushing.
  - 14 pieces lying out on the open land, in clear ground so they are easy to see. Taken pieces stay taken (save key `got['hp:<id>']`, `src/86_pieces.js`).
  - 6 new side-game rounds, 2 each for the race, archery and blast course (2 new jar layouts).
  - 5 errand thank-yous: once an errand is done, its helper has a piece for you (the last step's note says who to thank).
- Quest 2's new places are a fixed table (`src/67_pieces_q2.js`, made once by `tools/pieces.mjs`). Custom Quest picks its own from the seed with the same rules: screens with nothing else on them, never over a vault room, reachable, spread far from everything else. With "plus hearts" or "everything" item settings the pieces join the shuffle.
- The HUD shows pieces toward the next heart as a dark heart filled a quarter at a time. New pixel art for Classic and a painted icon for Modern and Ultra: a dark heart with one quarter whole.
- Save codes carry the piece count (`pieces`) with no format change.
- Statues never stand beside a hatch, grate, thin ground or piece.
- **Tests:** `tests/pieces.mjs` (52 pieces per quest, places keep the rules, solver counts, open pieces walkable, play: pieces fill hearts, the guardian's piece, save codes; 40 Custom seeds plus determinism) and `tests/piecesbrowser.mjs` (screenshots `tests/out/pieces-*.png` in all three modes). The route bot collects open pieces.
- Custom Quest codes from before this phase now generate a different world.

## Menu cursors stop at the edges (2026-12-11, user decision)
- No menu cursor wraps around any more, with the arrow keys, the touch pad or Tab and Shift+Tab. At the first or last choice of a list, or the edge of a grid (name letters, the pause item grid and its system row, Field Notes tabs), the cursor stays put.
- The Yes/No dialog goes by position: left (or Shift+Tab) is YES, right (or Tab) is NO. The world map's tabs likewise: left is SURFACE, right is BELOW (A still swaps them).
- Setting values (options, Custom Quest setup) stop at their first and last value with left and right; A, the one-button way to change a setting, still steps on from the last value to the first.
- **Tests:** `tests/menus.mjs` (fails on the old wrapping code). `tests/items.mjs`, `tests/lore.mjs` and the desktop UI scenario were updated where they relied on wrapping.

## Sword reach up and down, and taller sword targets (2026-12-13, user decision)
- Playtest on a phone (Ultra): sword hits up and down felt stricter than sideways. The hit rules were the same every way, but the models stand taller than their tiles: the hero's head rises ~7 px above its tile, tall foes 5-8 px and floating foes 6-12 px. Measured at the old limit, a sideways hit landed with ~4-5 px of visible gap, while up and down needed the models to look touching. The drawn blade also reached 3-5 px past the hit area.
- Reference check: A Link to the Past's disassembly shows small per-frame sword boxes along the arc (no exact reach comparison possible); no published hitbox data for the Switch Link's Awakening or Echoes of Wisdom.
- **Change 1:** up and down swings reach 25 px (centre to centre) instead of 21 (`HH.SWORD_FAR_V`); left and right stay at 21. Same in every graphics mode.
- **Change 2:** for the sword only (swing and Tide Whirl), tall and floating foes are struck where they are drawn: `HH.SWORD_TALL` raises their target box 4-8 px (Bonewalker, Tusker, Flitter, Stonesleeper, Twinheads heads, Wailer, Bulwark, Wrapling, Batwraith, Stormwing feathers). Contact damage, arrows, beams and other items still use the plain box.
- **Tests:** `tests/stuck.mjs` checks the reach each way and the taller targets (both fail on the old code), and that the taller target never causes contact damage.
- **Follow-up (same day, playtest: Coilsnakes and Spitcrabs in the starting meadow still missed with the blade visibly on them):** the taller-target table became `HH.SWORD_SHAPE`, each foe's drawn body per facing (pixel diff of the Ultra models with shadows left out, trimmed 1 px, bottom capped at the tile foot, sideways growth capped at 7 px). A Coilsnake slithering sideways leads with its head 7 px past its tile; Spitcrab claws stick out 3 px. The sword (swing and Tide Whirl) strikes the union of the box and that shape; contact damage still uses the plain box.
- The swing now hits on every frame the blade is drawn (1-11, was 1-9), so a foe stepping into the end of a swing is struck.
- `tools/serve.mjs` uses port 65269 by default (`PORT=0` for a random one).

## Arrow count on the HUD (2026-12-13, user request)
- While the bow is the selected B item, the arrow count shows with a small arrow icon: under the B slot in the full HUD (desktop and portrait phone), and under the key/bomb counts in the landscape phone HUD, which had no arrow count before. It turns red at none left.
- **Test:** `tests/items.mjs` checks both HUDs show the count with the bow selected and hide it otherwise (fails on the old code).

## Sound comes back after switching apps (2026-12-14, playtest)
- On the phone, leaving the game for another app and coming back left it silent. Phones (iPhone Safari above all) can leave the Web Audio context 'interrupted', or 'running' with a stopped clock, where `resume()` alone never brings sound back.
- The game now resumes on return (visibilitychange, pageshow, focus) and checks 0.6 s later that the context runs and its clock moves; a running context whose clock stands still for a second also counts as stuck. On the next tap a stuck, interrupted or closed context is replaced by a fresh one and the current song restarts (`HH.audio.rebuild`). A context made in a tap still follows the ring/silent switch; no 'playback' audio session or silent looping audio is used.
- **Follow-up (user: on iPhone Safari it is always muted after the app switcher, every time):** a context resumed without a tap there can report 'running' with a moving clock and still be silent, so the stuck checks never fire. On iOS (every iOS browser is WebKit) the first tap after the page was hidden or blurred now always builds a fresh context. Elsewhere the old one is resumed and kept. Also fixed: closing a replaced context rejected its pending resume, which wrongly marked the new one stuck.
- **Test:** `tests/audiobrowser.mjs` suspends, closes and marks the context stuck, then taps, and checks the sound runs again; it also hides and shows the page as the app switcher does, and checks that iOS builds a fresh context on the next tap while other phones keep theirs (fails on the old code).

### Pause menu: confirm to equip; every item painted; the hero wears his gear (Modern and Ultra)
- Moving the cursor in the inventory (arrows, Tab, the touch pad) only highlights an item. A (Enter, Space, the touch A) puts it on B and resumes; B, Start or Esc leave with the B item unchanged. The cell holding the B item has a purple frame and a small B; the left box shows the highlighted item with "ON B NOW" or "ENTER/A TO EQUIP".
- 16 icons had no hand-painted Modern/Ultra version and fell back to the auto-upscaled pixel art (the Dash Boots were the worst): boots, feather, grapple, gloves, fins, lantern, lens, net, picks, pearl, flask/oil, scroll, spin scroll, shell purses, quivers, ticket. All now painted; a test checks every item icon has one. Classic keeps its pixel art.
- The hero rig (shared by Modern and Ultra) now shows: the shield on the off arm by tier (face when facing down, back when facing up, edge-on from the side; put away when swimming, lifting or holding up an item), Dash Boots on the feet, gloves and their tier colour on the hands, the ring on one hand, the Bear Bracer on the forearms, the Spring Feather in the hat band and the Storm Lantern at the belt. Classic keeps its 16x16 sprite.
- Follow-up: the shield is raised in front whenever it can block (standing or walking, matching `Player.blocks`). Facing down it covers the front of the body, facing up its edge shows past the off arm, and from the side it is held forward. It swings back to the side for a sword stroke, an item, a dash or a jump, easing over a few game frames, and is put away while swimming, on the raft, lifting, carrying or holding up a find. An Ultra test checks it is raised while walking and stowed during a swing.
- Follow-up 2: facing down, the arms were drawn a second time after the hat, over the shield (the overhead-arms pass fell through on ordinary frames; it now only draws arms held over the head). The raised shield facing down now sits over the off arm, matching the facing-up spot seen from the front. Stowed for a strike or an item, it pivots edge-on to the hero's right when facing down or up: the face narrows as it turns, then the edge-on shield takes over.
- Follow-up 3: the hero is left-handed (sword in the left hand facing down and up), but facing east the rig swung the sword with the near arm, which is the right one. Facing east the far arm now swings it and the blade is drawn behind the body, as facing north. The shield is on the near arm: held forward edge-on, and turned to the hero's right when stowed, which shows its face to the viewer. Facing west is unchanged (sword in the near arm, shield on the far arm, stowed behind the back).
- Note: the Modern frame-time check (14 ms) failed repeatedly on 2026-12-16 for both the old and new builds (21-37 ms), so the machine was slower that day; it isn't a regression.
- Follow-up 4: facing west, the shield vanished whenever it was stowed (tucked fully behind the back). It now turns to the hero's right there too, away from the viewer, and its back shows past the hero's back.

### GAME SPEED down to 2 frames a second
- GAME SPEED now offers 100%, 75%, 50%, 25%, 10% and 2 FPS (1/30 speed) for checking the drawing frame by frame. It slows everything drawn alike (play, menus, title, Classic, Modern and Ultra), because the Modern/Ultra animation clock (`HD.t`, `HD.dt`) and the flying bugs now run on game frames (`HH.frame / 60`) instead of the wall clock. Sound and music keep normal time. Tests: the option and its saved value (menus), and the HD clock following frames rather than time (hdultra).
- At 2 FPS input is read only twice a second, so hold a key or button until it acts.
- Follow-up 5: west is now drawn as east mirrored, as the classic flipped side sprite is (so facing west the sword is in the right hand). Before, west kept the left-handed pose and the shield looked like it floated behind the near arm. The side rig takes no account of which way it faces beyond the mirror factor m. The scarf, blade and glint flip with it, and the swing arc for west is east's reflected (`Player.swingArc`: angle -> 180 - angle, north sweeping down to west; drawing only, hits use swordBox).
  - Checked by tests. hdultra records every part the rig draws (sprite, x, y, turn, scale) for east and west in 11 poses (standing, walking, the shield turning, 7 swing frames) and requires x -> 2c - x, turn -> -turn, horizontal scale negated, and all else equal (the scene-lit shadow excepted). It also checks that north and south hold the shield on opposite sides. stuck.mjs checks that the swing angle facing north is south's turned 180 degrees and east is south's turned -90 degrees (one left-handed stroke turned), and that west is 180 minus east's.
- Follow-up 6 (replaces 5): the hero is left-handed in every facing; west is no longer a mirror of east. The swing is one stroke turned for all four facings (`Player.swingArc` = [facing - 90, facing]: it starts on the hero's left). Facing west, the near (left) arm swings and the blade is drawn in front; facing east and north, it's the far arm and the blade is drawn behind. The right arm now reaches for the shield wherever it is (`toward()` points the arm from the shoulder at the shield), so the shield no longer floats: facing west, the far arm holds it forward across the chest, and stowed it turns away with its back showing past the hero's back.
  - Checked by tests. hdultra derives the hero's left from the facing (turned 90 degrees anticlockwise: south -> screen right, north -> screen left, east -> far, west -> near). For each facing, in 10 poses, the arm that follows the blade must be on that side (by x, or drawn behind or in front of the body), and the other arm's hand must be on the shield. This fails on the mirrored build (sword in the right hand facing west, shield not in hand). stuck.mjs checks that north, east and west are south's stroke turned 180, -90 and +90 degrees.
- Follow-up 7 (user: the shield's depth against the scarf was wrong; verify the z-axis and z-index logic mathematically): the hand-made draw slots are replaced by a 3D rig. Each part attached to the body has a point in the hero's own frame (a toward the hero's right, b forward, h up). Turning to a facing rotates that frame about the vertical axis: forward f = the facing, right r = (-f.y, f.x), which is west facing south, east facing north, the near side facing east and the far side facing west. A part's screen x is the world x of a*r + b*f; its depth toward the viewer is the world y. Turning to face the opposite way negates f and r, so every depth changes sign and the order inverts. Parts are drawn far to near around the body core (legs, torso, water line). A part goes behind or in front of the core by its depth where it meets the body (an arm at its shoulder), and among parts on one side by its own depth (an arm at the midpoint from shoulder to hand). The head and hat come last. The shield now has one place for every facing (raised [4.1, 2.7], stowed [5.7, -2.5]). Its look follows its face normal: forward when raised, the hero's right when stowed. Pointing at the viewer shows the face, pointing away shows the back, sideways shows the edge. Results:
  - Facing west, the stowed shield (far side) is under the scarf, and the raised one is behind the chest with the far hand over it.
  - Facing east, both are on the near side, over the body and the scarf.
  - Facing south, the stowed shield is slung behind the right arm; facing north it is in front of it.
  - The lantern hangs on the left hip and the ring is on the left hand in every facing. The north scarf now goes under the head.
  - Checked by tests. hdultra records each part's depth for south/north and east/west in 8 poses. For every part, the depth one way must be the exact negative of the other, and a part behind the body must come in front of it the other way. The parts must be drawn in depth order, and the sprites must reach the screen in that order. Facing west, the stowed shield must be drawn before the scarf; facing east, after the torso. drawHero costs about 1 µs more per frame (about 4 µs in all).

### Vault seals, compass mark, title sun (2026-12-18, user requests)
- **The compass mark goes away once the guardian is beaten.** `Gm.compassMarks(n, room)` is true while the vault's compass is held and its `boss:` flag is unset. The vault map's blinking dot, the world map's red room and the red surface outline all use it.
- **Sealing rooms drag the hero in.** A room with shutters no longer waits for the hero to walk inside. On entry the hero is pulled 2 px a frame, with no control, from whichever edge they stand at to 6 px past the doorway (`Player.drag`), and then the shutters slam. There is no stepping back out.
- **Every door seals.** A room that opens when its foes or its guardian are beaten seals all its doors, locked ones included (`D.sealDirs`). A hidden cracked wall is left alone so the seal doesn't give it away, as are water passages. Push-puzzle rooms keep their own list. Clearing the room puts each door back as it was: locked doors stay locked.
  - **Tests:** stuck.mjs drags the hero from each of the four doorways with no input (moved 5–24 px, shutters closed, not stuck in a wall). vaults.mjs checks that every door of Vault 1's 3,5 room seals (its locked door too, its hidden wall still a wall) and reopens with the lock intact, and that the compass mark clears.
  - **No trapped player:** the route bot and the 1,000 seeds still finish every vault.
- **Title sun:** in Modern and Ultra it was drawn 4 px above the horizon with a flat bottom, so it floated. It is now a full disc centred 2 px under the waterline, with the sea hiding its lower part, as in Classic.

### Touch ZONES, Space/Ctrl keys, painting up front, offline copy (2026-12-18, user requests)
- **TOUCH BUTTONS option (CLASSIC or ZONES; CLASSIC by default).**
  - CLASSIC is unchanged: round buttons, and a tap counts within 1.35 times a button's radius.
  - ZONES shares out the whole button side (`HH.layout.zone`: the right half under the pills in portrait, the right panel under START in landscape). Every spot belongs to the nearest of A, B and C, so a tap can't miss. The regions themselves are drawn (`I.drawZones`), each tinted in its button's colour (A teal, B purple, C gold) with a line along the borders. The shares are unequal on purpose: A (sword) 44%, B (item) 36%, C (lens) 20%. A spot belongs to the button with the smallest squared distance minus that button's weight (a power diagram), so the borders stay straight. The weights are solved by bisection for each layout (`I.zonePts`), so the shares are the same on any phone, and the drawing and the touch test (`I.zoneAt`) share them. Each letter is drawn at the centroid of its region, as a CSS offset, so the regions never move. On them the buttons show as bare letters, with no circles; a pressed region brightens and its letter lights up and grows. SELECT and START keep their pills.
  - Sliding a thumb into another zone (or onto another button, in CLASSIC) switches to it.
  - No A+B strip: nothing in the game uses both at once.
  - Checked by tests. browser.mjs, on the phone and in landscape: a tap in the bottom corner of the button side (outside every circle) presses the nearest button, and sliding into B's zone switches to B. ZONES leaves no ring on the buttons, its three regions together cover the button side exactly, with A, B and C at 44%, 36% and 20% (within 1%), and they are hidden again in CLASSIC.
- **Keys: Space is the sword (A) and Ctrl the item (B).** Ctrl sits left of Space, as B sits left of A on a pad. Shift is no longer used, because five presses of it bring up the Windows Sticky Keys prompt. A saved map still on the old Ctrl/Shift defaults (or the older X/Z ones) moves to the new defaults. Key help and keycaps follow automatically.
- **Painting up front (`HD.prepStep`).** All art and sound are made on the device by code in the page; nothing is ever fetched.
  - The title now paints, behind a "PAINTING THE ISLES" progress bar in place of the prompt, what was painted on first use: the hero's gear, every biome's trees and bushes, and in Ultra the particle sprites, every enemy and guardian model in every colour (78) and the recorded instruments unpacked.
  - It runs in slices of 12 ms per title frame and is done again if the graphics mode changes.
  - On this PC (software GL, other tests running) it took about 1.6 s in Ultra; Modern is a fraction of that, and Classic needs nothing.
  - Room floors are still painted as you go, with the neighbouring screens done in the background as before.
- **Offline copy (`sw.js`, copied to docs/ by the build).**
  - The page registers a service worker where the browser allows one (HTTPS or localhost; never plain http or file://, so the LAN server over http doesn't use it).
  - It works network first, so a reachable server always gives the newest build and refreshes the saved copy. If the server can't be reached within 4 s, it serves the saved copy.
  - The game is still the one HTML file; sw.js only lets that page reopen with the server off.
  - Checked by `tests/offline.mjs` (served from 127.0.0.1), in Ultra, Modern and Classic. Through the title, a new game, play, a vault and a Custom Quest, the only requests are the page and sw.js. Then, with the browser offline, a reload boots from the saved copy and the game plays.

## Sheet music export (MusicXML)

`node tools/musicxml.mjs` writes every song to `music/NN-song-title.musicxml` (MusicXML 3.1, uncompressed), for Crescendo, MuseScore or Finale. Each song has three pitched parts plus drums, left out when the song has none: melody, harmony and bass, each named and voiced as the instrument Ultra gives it. Each part has the song's key, time signature (4/4, or 6/8 for Isles Road) and tempo. Notes that cross a bar line are split and tied, and looping songs get repeat bars. `tests/musicxml.mjs` reads each score back and checks that every bar is full and that the notes, ties joined, are the game's notes. The export is one-way: edits made in a notation program come back to the game by hand, as note strings in `src/40_audio.js`.

## Townsfolk drawn like the hero (2026-12-18, user feedback)
In Modern and Ultra, people were Classic sprites scaled up and smoothed, which looked childish next to the painted hero. `src/39_hd_folk.js` paints people as parts, like the hero's rig: legs, body (tunic, robe or dress, from the front, side and back), arms, head (adult face with small eyes, brows and a nose, plus hair, bun, hood, beard or moustache), hats (brim, cap, rain), and a staff or cane. Each frame puts them together with a walk cycle, idle breathing and facing. Adults stand a little taller than the hero, with smaller heads.
- **Eight people:** sage, merchant, gambler, innkeeper, smith, fisher, elder and child.
- **Cave people use them:** hermits become sages robed in their cave's colour, traders become merchants, and the purple trader becomes the gambler. An entity can name its person with `e.folk`.
- **Painted up front:** the title painting step covers every person, so nothing is painted mid-game.
- **Not yet:** Classic sprites for the five new people (innkeeper, smith, fisher, elder and child). They come with the town art (plan T1).
- **Proportions fixed (user feedback, same day):** measured from the painted pixels, the first people were 1.20–1.30× the hero's height and 1.2–1.4× his width, with long bodies, about 2.6 heads tall to his 2.2. The child's head was 0.73× his. They now use the hero's rig measurements: the same head, shoulders and body width, 1–2 px more leg and body for adults (1.00–1.10× his height), and the child at 0.90× with his heads-per-height. `tests/folkbrowser.mjs` checks every person against the hero.

## Towns playable (T2, 2026-12-18)
Three towns on eight overworld screens, the same land in every quest: Saltmere (meadow, 19,10–19,12), Cragwell (highlands, 17,6, 18,6 and 18,7) and Palmrest (desert, 26,0–26,1). The plan is `PLAN_TOWNS_WARDENS.md`.
- **Layouts (`src/62_towns.js`):** each town screen is laid out by hand: buildings, props (well, notice board, signpost, fences, barrels, crates, palms), trees, rocks, flowers and the oasis.
  - The generator keeps the screen's edges and openings (and the Saltmere raft dock), stamps solid footprints under the art, and makes building doors work like cave doors.
  - Town screens have no foes. Caves, hatches, grates, thin ground and heart pieces stay off them, in Custom Quest too.
- **Buildings (`src/87_towns.js`):** walking in through a door opens an interior with plank floors, timber walls, a hearth and furniture.
  - **Inn:** 10 shells mends every heart and saves the game (a fade to sleep). Stays are counted in the save flags (`rest:<town>`).
  - **Shop:** sells refills only of what you already carry: arrows (with the bow), blast pods (with the satchel), and a tonic (with the healer's letter). Nothing in a town gives a new item, so the solver needs no change.
  - **Smithy (Cragwell):** for now, the smith talks about ore. Tempering comes with the wardens.
  - **Homes:** a resident with a rumour. Rumours marked as hints are true for their quest (Q1 and Q2 have their own), and Custom Quest swaps them for a line that promises nothing.
- **Townsfolk:** 9 walk set paths and stop and turn to you when you come near. Walk into them to hear the next of their lines.
- **Board and signpost:** standing at the notice board reads the open errands one by one (the same chains as the Field Notes). The signpost names the town and its buildings.
- **Art:** Classic draws the T1 pixel layers into the room's tile canvas (`Room.overlay`). Modern and Ultra paint each building into the atlas the first time its room is painted, then sort buildings, props and furniture with the trees and people. Interiors have their own floor painter (`HH.hdpaint.house`) with hearth light.
- **Town song "Market Morning"** (A major, 4/4) plays in the streets and indoors, in all three sound modes. `music/` now has 10 scores (renumbered: town is 08).
- **Checked by:**
  - `tests/towns.mjs` (Node):
    - Every door and walker path can be reached from the screen's edges in Q1, Q2 and 40 Custom Quest seeds.
    - Text fits the message box.
    - Inn, shop, walkers, board and signpost all work in play.
    - The rumours match where things really are.
  - `tests/townsbrowser.mjs` (each mode):
    - Every town screen and each kind of interior draws without errors.
    - Walking into the inn door enters it, and the town song plays.

## Fewer shells, dearer refills (2026-12-19, user request)
Shells were too plentiful, so drops are down by about a third and refills cost about twice as much. One-off items (shield, ring, candle, bait, quivers) keep their prices.
- **Drops:** one shell now drops 20% of the time (was 27%). The sure five-shell drop comes every 25th kill (was every 10th).
- **Prices:**

| Item | Was | Now |
| --- | --- | --- |
| 4 blast pods (shop caves) | 20 | 40 |
| 4 blast pods (Saltmere, Cragwell, Palmrest) | 20, 18, 24 | 40, 36, 45 |
| 10 arrows (shop caves, after the quiver) | 20 | 30 |
| 10 arrows (towns) | 15, 15, 18 | 30, 30, 35 |
| Kelp tonic / full flask (Quest 1) | 40 / 68 | 80 / 140 |
| Kelp tonic / full flask (Quest 2) | 45 / 75 | 90 / 150 |
| Kelp tonic (towns) | 45, 40, 50 | 85, 80, 90 |
| Inn stay | 10 | 25 |

## Wardens W1: the framework, with Reedmaw (2026-12-19)
Wardens are big optional foes, each on one overworld screen of its own (plan: `PLAN_TOWNS_WARDENS.md`). W1 builds the framework with the first warden, Reedmaw, a marsh toad.
- **Lairs (`src/62_wardens.js`):**
  - Reedmaw lives on swamp screen 2,14 in Quest 1 and 1,9 in Quest 2. Custom Quest picks a swamp screen by the seed.
  - A lair is a feature of its screen, as towns are: caves, hatches, grates and heart pieces stay off it, and no other foes spawn there.
  - Its ground is laid out open for the fight, with a little of the swamp at the corners.
- **The fight (`src/76_reedmaw.js`):**
  - **Tongue:** lined up with you, its throat swells, then the tongue lashes out in a straight line.
    - A caught hero is reeled in and bitten. Tapping A or B wriggles free.
    - Striking the tongue snaps it back and leaves the toad gaping for longer. A hit in the open mouth does double damage.
  - **Leaps:** otherwise it leaps at you. It can't be struck in the air, and the landing sends out a ring of mud that hurts anyone on the ground it passes (the Spring Feather's hop clears it). Below half health it leaps twice in a row.
  - **Pods:** it swallows blast pods dropped near its mouth and spits them back, lit. A strike while its cheeks bulge sets the pod off inside it.
  - **Quest 2:** quicker, with more health and a longer tongue, and it always leaps twice.
- **Framework (`src/87_wardens.js`):**
  - **Fleeing:** the edges stay open. A warden you leave is whole again when you return.
  - **Warnings:** big webbed footprints on the neighbouring screens lead toward the lair, with a warning the first time. The Saltmere elder mentions the toad. Stepping into the lair gives a line.
  - **During the fight:** a health bar with the warden's name shows at the top of the play area, and the guardian song plays.
  - **After the win:** it stays down (flag `wd:<id>`). Its screen keeps a mark (a sunken mound of mud and broken reeds) and goes quiet. It drops its charm and a lump of warden ore (`s.ore`, for tempering in W2).
  - **Bounties:** each living warden has a WANTED poster on the town notice boards, read in turn with the errand notices. Reading it adds the warden's Field Notes page. After the win, the next board you read pays the bounty (150 shells for Reedmaw).
  - **Field Notes:** Reedmaw has a WARDEN page. Its charm gets an item page. The Marsh Charm's poison resistance does nothing until the elements arrive.
  - **Solver:** each warden is a side location (needs the sword; gives `wd:<id>`, its charm and ore). The side-quest rule checks the ending never needs one.
- **Art:**
  - Classic has a 48×40 toad in four poses (sitting, throat swollen, crouched, gaping), the tongue, footprints, the mark, and the charm and ore icons.
  - Ultra has a painted model (`src/37_hd_wardens.js`): mottled warty skin, heavy-lidded eyes that follow the hero, reeds with cattails on its back, a throat sac, a pink gullet, and the tongue as a rod with a sticky tip.
  - Wardens sort by their real feet in Modern and Ultra, so grass no longer draws over them.
- **Also fixed:** the Saltmere elder still said a bed cost ten shells. It now says 25.
- **Checked by:**
  - `tests/wardens.mjs` (9 tests):
    - The lairs in Quests 1 and 2 and 30 Custom Quest seeds: biome, alone, with room to fight, and stable for a code.
    - The solver rules.
    - Every move of the fight.
    - Fleeing, the rewards and the mark, the trail and warning, posters and bounty, Quest 2's tougher toad, and text sizes.
  - `tests/wardensbrowser.mjs`: all three modes draw the fight without errors, Ultra paints the model, and the song plays.

## Card game C1a: rules engine and duel prototype (2026-12-19)
A 3×3 grid card duel (plan: `PLAN_CARDS.md`), built as a prototype that is not yet reachable from the towns. Open it with `?cardtest`, or `?cardtest=<opp>,<seed>[,<town>[,<quest>]]`.
- `src/58_cards.js` holds:
  - 61 cards: 50 foes and wardens, 8 townsfolk and 3 card masters.
  - The rules engine with the town rules: Open Tide, Stonecount, Landslide, Shifting Sands, Mirage and Tally.
  - A seeded AI with strengths 0 to 3 that never reads a hidden hand.
  - Five Saltmere opponents.
  - The stakes, so no card is lost forever: a taken card goes into the taker's hand for every later duel and can be won back.
- `src/88_cards_ui.js` draws the duel screen in Classic, Modern and Ultra, for touch, keys and pad.
- Tests: `tests/cards.mjs` (13 tests) and `tests/cardsbrowser.mjs` (3 modes × phone, landscape and desktop).
- **Balance notes still open:**
  - The second player wins about 60% of decided duels.
  - 31–50% of duels are draws, and a draw trades no card.
  - A deck one level higher wins 71–93%.
- **Placeholders to confirm:**
  - The card masters' names (Tessaly, Brannock, Sefa).
  - The colour-variant card names.
  - Some element guesses.

## Wardens W2: Galebeak, Brinehorn, Cinderback, charms and tempering (2026-12-19)
Three more wardens, built on the W1 framework, in Quest 1, Quest 2 and Custom Quest. Each has Classic pixel art, an Ultra model and a Quest 2 version.
- **Galebeak, a storm roc** (`src/76_galebeak.js`):
  - **Lairs:** summit screen 15,1 in Quest 1 and 14,1 in Quest 2.
  - **Soaring:** it flies out of the sword's reach.
  - **Gusts:** its wings shove the hero away toward the edges (never out through an opening) while it flings feathers.
  - **Dives:** it swoops across the screen through the hero's spot. It is low enough to strike as it passes.
  - **Arrows bring it down:** an arrow grounds it, dazed, and then the sword works. The solver says it needs the bow and arrows.
  - **Quest 2:** stronger gusts, five feathers instead of three, and two dives in a row.
- **Brinehorn, a horned sea serpent** (`src/76_brinehorn.js`):
  - **Lairs:** lake screen 23,6 in Quest 1 and 28,9 in Quest 2. The lair is a lake crossed by docks.
  - **Rising:** bubbles show where it will rise, always in water beside somewhere to stand.
  - **Attack:** it rears up and spits jets of water.
  - **Hitting it:** strike or shoot the head while it is up. Two hits and it dives.
  - **Quest 2:** three jets at a time, and it always rises twice.
- **Cinderback, a lava tortoise** (`src/76_cinderback.js`):
  - **Lairs:** volcano screen 21,1 in Quest 1 and 24,1 in Quest 2.
  - **Its shell** turns blades and arrows.
  - **Rolling:** it draws in and rolls at you, bouncing off the rocks and leaving fire that burns for a while.
  - **Pods tip it:** a pod that goes off beside it tips it onto its back, and its belly takes the sword. Blasts now reach a warden within 14 pixels of its body's edge instead of 26 of its middle. The solver says it needs pods.
  - **Quest 2:** faster, it rights itself sooner, and it throws a ring of fire when it stops rolling.
  - **New palette:** `lavarock`, dark rock with glowing cracks.
- **Each warden** has its own trail on neighbouring screens (storm feathers, shed scales, scorched claw prints), its own mark once fallen, a WANTED poster, a bounty (Galebeak and Brinehorn 200 shells, Cinderback 250) and a Field Notes page.
- **Charms** (`src/94_wardens_ui.js`):
  - The charms sit at the right end of the pause menu's relic row. Move down from the item grid onto them, and A wears or removes one. One is worn at a time (`s.charm`).
  - The box on the left names the charm and its effect.
  - Errand tokens moved to the treasures row to make room.
  - `HH.wardens.resist(el)` and `statusRate(el)` are ready for the elements (E1). Nothing deals elemental damage yet.
- **Tempering** at the Cragwell smithy:
  - With a blade and ore, the smith offers the next step: honed (+1 damage; 1 ore, 100 shells), keen (the beam flies one heart short of full; 2 ore, 200 shells), then tempered (the beam goes on through the first foe it hits; 3 ore, 300 shells).
  - `s.temper` holds the step. `HH.swordDmg(s)` now gives every sword's damage.
  - Modern and Ultra brighten a tempered blade's edge, and add a faint glow at the last step.
- **Checked by:**
  - `tests/wardens.mjs` (15 tests): all four lairs in both quests and 30 Custom Quest seeds; the solver's needs; each new fight's moves; prizes and marks; posters for all four in turn; charms in the menu; and all three tempering steps, including the keen beam and the piercing beam.
  - `tests/wardensbrowser.mjs`: every warden in Classic, Modern and Ultra.

## Elements E1: elemental arrows and statuses on foes (2026-12-19)
Fire, frost, shock and poison arrows, in Quest 1, Quest 2 and Custom Quest, in all three graphics modes (`src/89_elements.js`, `src/94_elements_ui.js`).
- **Quivers:** ten of each element beside the plain arrows (`s.ammo`); the one on the bow is `s.arrowEl`. Old saves load with empty quivers.
- **Towns sell them,** ten for 50 shells, once you hold the bow:
  - Quests 1 and 2: Saltmere frost, Cragwell fire and shock, Palmrest poison.
  - Custom Quest deals the four out to the towns from the seed, in the same shape.
  - A shop now lays out up to five wares. A full quiver turns the shopkeeper away.
- **Choosing:**
  - **Pause menu:** A on the bow opens a row of its five arrows under its name. Left and right choose, A takes one and resumes, B goes back. Kinds with none left are greyed.
  - **Arrow ring:** holding B (Ctrl) with the bow for a moment stops play and rings the hero with the five kinds. Lean toward one and let go. A tap still shoots, on release. With no elemental arrows the bow shoots at once, as before.
  - The HUD count shows the arrow on the bow, its tip in the element's colour. The last elemental arrow puts plain ones back on the bow.
- **Weaknesses** (`HH.elements.AFF`): every foe is weak to (double damage, longer status), normal, resists (half, short) or immune to (half, no status) each element.
  - Each warden is immune to its charm's element. Traps shrug everything off.
  - Guardians and wardens shake statuses off twice as fast.
- **Statuses on foes:**
  - **Fire** burns a point a second for 3 s.
  - **Frost** freezes the foe solid for 3 s. It is harmless while frozen, and a strike shatters the ice for one more point.
  - **Shock** stuns for 2 s, and a shielded foe's guard fails.
  - **Poison** hurts a point every 1.5 s for 6 s.
  - One status at a time: the newest wins. A burn or poison can finish a foe.
  - Each shows as flames, ice shards, sparks or bubbles about the foe (with the element's glow in Modern and Ultra), and frozen and poisoned foes are tinted.
- **Learning:** hitting a foe with an element learns what it does. The Lore Lens learns all four and says it ("WEAK TO FIRE. IMMUNE TO POISON.").
  - A beast's Field Notes page has a row of element marks: X2 weak, X1 normal, 1/2 resists, NO immune, a dash until known.
- **Elemental Thornbows** (Quest 2 and Custom Quest; Quest 1's stay plain):
  - Archers in the volcano (fire), lake (frost), highlands and summit (shock), and swamp and desert (poison) wear their element's colours and shoot its arrows.
  - They are immune to their own element and drop three of its arrows.
  - Their arrows do plain damage to the hero for now; statuses on the hero come in E2.
- **Art and sound:**
  - New Classic sprites for the element marks, flames, ice shards, sparks and bubbles.
  - Painted elemental arrows and element marks for Modern and Ultra.
  - Four new sounds: burn, freeze, zap and sick.
- **Hooks added to shared code:**
  - `Gm.onSpawnEnemy` (`80_game.js`).
  - The armour check in `Enemy.hit` (`71_enemies.js`).
  - `hdDraw` for any entity's Modern/Ultra touch (`95_hd.js`).
  - `menu.ownLine` (`90_ui.js`).
  - `HH.hdicons.PAINT` (`38_hd_icons.js`).
  - `lore.drawBeastExtra` (`84_lore.js`).
- **Later phases:**
  - Fire arrows don't yet burn bushes or light torches; elements in the world are E3.
  - Frozen foes can't be pushed yet.
- **Tests:**
  - `tests/elements.mjs` (11): stances for every foe, town stock in each quest, Custom Quest dealing, the shop, shooting and running out, damage per stance, each status, the lens and Field Notes, the menu row and the ring, Thornbows in Quests 1 and 2, save codes.
  - `tests/elementsbrowser.mjs`: all of it in Classic, Modern and Ultra, with screenshots.


## M1: Regional music (2026-12-19)

Each region of the overworld now has its own theme, in all three sound modes (chip, band and orchestra). All melodies are new. Each region's character comes from its scale and rhythm, so it still comes through on the Classic chip.

| Regions | Theme | Character |
| --- | --- | --- |
| Meadow, forest | "Isles Road" (unchanged) | The existing 6/8 walk in D major |
| Desert | "Glass Sands" | D Hijaz mode (the raised step), an oud-like plucked figure, a doum-tek drum. Oboe lead in Ultra |
| Highland, summit | "Long Steppe" | Broad A minor, harmony picked in tremolo like a balalaika, heavy horns over low brass |
| Swamp, graveyard | "Moor Lament" | Slow E Dorian 6/8, a lone whistle (flute) over a string drone |
| Lake | "Haul Away the Tide" | A rolling G major shanty in 6/8, stomp and clap, squeezebox-like reeds |
| Volcano | "Ember Drums" | D minor pentatonic over big taiko-style drums (don, don, ka), low brass |

- **Changing regions:** a step over a border keeps the old theme. After about a second and a half on the new side (`HH.audio.REGION_HOLD`, 90 frames), the old theme fades out and the new one fades in, so walking along a border doesn't flip the music back and forth.
- Towns, warden fights, caves and vaults keep their own music. The region wrapper (`src/98_music.js`) loads last and only changes the plain overworld song.
- Modern's band swaps its lead for a regional colour (oboe, horns, flute, clarinet or brass).
- **Later:** M2 (weather variations: foggy, harsher, the bass–snare drive in harsh weather) waits for the weather in E3.
- **Tests:**
  - `tests/audio.mjs`: every region has a scored theme; the hold at a border; graveyard shares the moor; caves keep theirs.
  - The contour check against protected themes covers the new songs.
  - `tests/audiobrowser.mjs`: walking into the volcano plays Ember Drums live; every new song renders in all three tiers without silence or clipping (WAVs in `tests/out/audio/`).

## C1b: Card game in Saltmere, Quest 1 (2026-12-19, built in the background, merged)
- **Duels from townsfolk** (`src/89_cards_towns.js`): Saltmere's four walkers with a rumour (child, fisher, elder, merchant) play the Saltmere opponents from C1a. Walk into one: the rumour shows as before, and once it has typed out a box asks **PLAY CARDS WITH THE FISHER?** with **DUEL / CARDS / NO** (NO picked first; B, Esc and Start answer NO; taps work on the box). Nobody asks again until you have walked away and back.
- **Tessaly the Dealer** sits at the table in Saltmere's inn (a new HD folk kind `dealer`; Classic uses the teal trader sprite). The first time you beat her she gives her own card (Tessaly the Dealer, level 4) and a **Crabtyrant** (level 4), as well as the normal take. Only once (`s.cards.m.saltmere`).
- **The rule board** stands in Saltmere's inn: face it and it reads *SALTMERE CARD RULES. OPEN TIDE: BOTH HANDS FACE UP. THE WINNER TAKES ONE CARD. DRAWS PLAY ON.*
- **Stakes** as decided: the winner takes one of the loser's 5; whoever takes a card keeps it in their hand until you win it back; a card master always plays a level 4-5 card she took. Sudden death and the stronger hand moving first come from the engine. After the duel the screen hands back to the town and the opponent says one line.
- **The save** (`s.cards`, compact keys, carried by save codes as JSON): `c` the collection, `d` the 5 you bring, `o` each opponent's record `{ t: cards they took, b: times beaten, p: duels played }`, `m` card masters who have paid out, `n` duels finished (seeds the next duel). A new save, an old save and an old save code all get the starter set.
- **Starter set:** Spitcrab, Mireblob, Tusker, Cinderling, Tidepeeker (the 5 brought) plus Flitter and Coilsnake to swap in: 7 cards, levels 1-2. If losses ever leave fewer than 5, the next opponent hands over level 1 spares (*SHORT OF CARDS? HAVE A FEW SPARES.*) so you can always play to win cards back.
- **The deck builder** (`src/89_cards_deck.js`, state `cardsdeck`): opened with **CARDS** in a duel offer, and it returns to the offer with DUEL picked. The 5 you bring stand in a column on the left; your collection fills a grid on the right (strongest first, pages with arrows). Tap a grid card to bring or leave it, tap a column card to take it out, DONE to finish; keys and pads move a cursor, Space/A picks, Esc/B finishes. A full hand says *TAKE A CARD OUT FIRST*; a short hand is filled with the strongest cards left. Classic, Modern and Ultra; portrait, landscape and desktop.
- **The duel screen** (`src/88_cards_ui.js`) now takes a *store* (where the cards live): the save for town duels, the old test collection for `?cardtest`. In town it ends with *TAP TO GO ON* and goes back to play.
- **Side play only:** nothing in the solver looks at cards (tested), a duel changes nothing but `s.cards` (tested), and Quest 2, Custom Quest, Cragwell and Palmrest have no duels yet. The town song plays through the offer, the deck builder and a town duel.
- **Tests:** `tests/cards.mjs` adds 8 (starter and old saves, save code round trip, the fisher's offer from a real walk, NO and re-asking, a whole duel from the town, stakes and win-back through the save, spares, the deck builder by keys and taps, offer to deck builder and back, Tessaly, the board and her gift once, line lengths and glyphs, the solver never reads cards). `tests/cardsbrowser.mjs` adds, in all 3 modes x phone, landscape and desktop: walk into the fisher, open CARDS, change the deck by taps or keys, page the grid, DONE, DUEL, play it out, go on back to town, and the inn. Screenshots: `plans/cards-c1b-{offer,deck,duel,end,inn}-<mode>-<layout>.png`.
- **Decided after C1b** (my picks, per the earlier "go with your picks"): Tessaly's level-4 gift becomes a card that is not a guardian or warden; inn rule boards also open the deck builder (C2); no pause-menu row for now.

## C2: Card collection, Quest 1 (2026-12-19, built in the background, merged)
Answers from the C1b questions: Tessaly gives a level 4 card that is no guardian or warden (the **Gambler** person card); the inn rule boards open the deck builder (no pause-menu row); Quest 2 and Custom Quest wait for C3.
- **Cragwell and Palmrest** (`src/58_cards.js` `C.OPPONENTS`, `src/89_cards_towns.js` `CT.FOLK`): Cragwell's child, sage and merchant play **Stonecount + Landslide** with level 1-3 decks; Palmrest's gambler and elder play **Shifting Sands + Mirage** with level 2-3 decks. Decks grow stronger away from Saltmere (tested).
- **Card masters in every inn** (`CT.MASTERS`): Tessaly (Saltmere), **Old Brannock** (Cragwell: Classic gray hermit, HD folk kind `brannock`, a gray robe and long white beard) and **Sefa Sandhand** (Palmrest: Classic gold trader, HD kind `sefa`, an ochre dress and teal shawl). Each has a greeting before and after their first loss (`CT.HELLO`). First win: their own card plus a level 4 person card (Tessaly: Gambler, Brannock: Smith, Sefa: Sage).
- **Gifts from everyone** (`O.gift`): the first win over any opponent pays once (`s.cards.m[opponent]`). Townsfolk give their own person card, masters theirs and a level 4 person card, cave hermits a level 3 card (Red Kobold Ranger, Blue Tusker, Red Thornbow). No gift is a guardian or warden card. The gift is shown on a card reveal (`cardreveal`, below), then they say one line (`CT.GIFT_LINE`). The offer box says *A FIRST WIN EARNS A GIFT* until it is paid. C1b saves: `m.saltmere` becomes `m.s_master`, so Tessaly never pays twice.
- **Rule boards** in all three inns read the town's rules (with the stakes when they fit 3 lines), then offer **CARDS / NO** (NO first): CARDS opens the deck builder, DONE goes back to the inn.
- **Cave players** (`CT.CAVES`): the keepers of three hint caves also duel after their hint (walk up to them): the moor cave `hintB` (Cragwell rules, level 2-3), the lake cave `hintE` (Saltmere rules) and the desert cave `hintH` (Palmrest rules, the strongest, AI strength 3). Quest 1 stays hand-placed: these are fixed.
- **Drops** (`src/96_cards_collect.js`): a beast with a card of level 1-3 (never a guardian, warden or boss part) drops its own colour's card about one kill in 50 (a Blue Spitcrab drops the Blue Spitcrab card). The roll uses its own `HH.rng` seeded from a save counter (`s.cards.r`), so `HH.grand` is never touched and reloads replay the same rolls. The card lies on the ground like any drop (it fades after 8 seconds) and says *A CARD! ... JOINS YOUR CARDS.*
- **Packs**: every town shop sells a **CARD PACK** for 30 shells, at the lower right away from the usual wares (a Classic sprite and painted Modern/Ultra icons for the pack and the card). A pack holds 3 cards: about 55% level 1, 35% level 2, 10% a level 3 colour variant, from `HH.rng` seeded by the packs-opened counter (`s.cards.p`). The reveal shows them.
- **The reveal** (state `cardreveal`): up to 4 cards dealt onto a panel with their names; tap, A, B or Start goes on. Used by packs and first-win gifts. The song of the place plays on through the offer, the deck builder, the reveal and a duel (`CT.song`).
- **Field Notes**: a beast's page shows a small card badge with the count on its portrait, and a *CARDS HELD: N* (or *NO CARD OF IT YET*) line under the text when the page has room (it never runs off the page: tested for all 39 beasts). Gaining a card fills in its beast's page (only beasts this quest holds) and **holding a beast's card reveals its element marks** (wraps `HH.elements.knows`). The badge is drawn after E1's element row through the same `drawBeastExtra` hook (wrapped, not replaced).
- **The save**: `s.cards` gains `p` (packs opened) and `r` (drop rolls); `m` now keys by opponent. Old saves are mended on start. Save codes round-trip it (tested).
- **Side play only**: the solver still never reads cards (tested); drops use their own RNG; packs only cost shells.
- **Tests:** `tests/cards.mjs` adds 8 (Cragwell and Palmrest walkers, rules and decks; every inn's master and board to deck builder; gifts once and the C1b save mend; three cave hermits by keys; drop rate, colour and determinism; packs in every shop, contents and the reveal; Field Notes lines, badge data and element marks; the save round trip). `tests/towns.mjs` and `tests/elements.mjs` leave the card pack out of their ware counts. `tests/cardsbrowser.mjs` adds a C2 flow in all 3 modes x 3 layouts: Cragwell's board to the deck builder and back, Brannock's offer, a Palmrest duel, buying a pack in the Cragwell shop, the lake hermit's offer and the Bonewalker page. Screenshots: `plans/cards-c2-{board,brannock,palmrest,shop,pack,hermit,notes}-<mode>-phone.png` and `plans/cards-c2-pack-<mode>-{land,desktop}.png`.
- **Notes:** `tests/wardens.mjs` has 2 failures that come from master (M1 music: the lair tests expect `ow` and now get `moor`); they fail the same on 92c1846 without C2.

## C3: Cards in Quest 2 and Custom Quest (2026-12-19, built in the background, merged)
- **Every quest duels** (`CT.on()` is true in all quests). Who plays is chosen per quest by `CT.id(base)` (`src/89_cards_towns.js`). Quest 1 is unchanged: the same ids, decks, rules, caves and drop and pack rolls (tested).
- **Quest 2** (`src/58_cards.js`): every townsperson, card master and hermit has a Quest 2 self (id + `2`) with the same name, look and town, a stronger deck (level 2-3 for townsfolk, 3-4 for masters and hermits) and a higher AI strength. Every town adds **Tally**. All nine vault guardian cards sit in the masters' and hermits' Quest 2 decks, so you win them by beating those players. First-win gifts in Quest 2:
  - townsfolk: a level 3 colour variant
  - Tessaly: her card and the Innkeeper
  - Brannock: his card and the Elder
  - Sefa: her card and the **Dunecoil** warden card, the one warden without a lair
  - The masters also greet you differently in Quest 2 (`CT.HELLO2`).
- **Custom Quest**: `CT.dealCustom(Q)` deals everything from `HH.rng(HH.hash(Q.seed + ':cards'))`:
  - Each opponent's deck keeps its Quest 1 card levels, but each card is drawn from all the cards of that level. A card master keeps their own card.
  - Each town plays its Quest 1 rules plus one extra rule (Saltmere: Tally, Stonecount or Mirage; Cragwell: Tally, Open Tide or Mirage; Palmrest: Tally, Open Tide or Stonecount).
  - Three of the quest's hint caves get a card-playing keeper, each by one town's rules, who gives a dealt level 3 card.
  - These opponents are registered as `x_` + their Quest 1 id. The same seed deals the same in a fresh game, and the Quest 1 data is never changed (tested). Drop and pack rolls in Quest 2 and Custom Quest mix in the quest seed; Quest 1 rolls as before.
- **Rule boards** for three rules: when the full text does not fit 3 lines, the board names the rules and explains the newest (*CRAGWELL CARD RULES: STONECOUNT, LANDSLIDE, TALLY. NEW HERE: TALLY, EQUAL SUMS TAKE TOGETHER.*).
- **Warden cards** (`src/96_cards_collect.js`): the first time a warden falls, its card lies between its charm and its ore, in every quest. It waits on the lair screen until it is picked up (`s.cards.m['w:' + id]`), so it is never lost. Nothing in the warden fights reads cards (tested).
- **Quest 1 to Quest 2**: the ending's fresh Quest 2 file gets the collection and the chosen 5. Every card a Quest 1 opponent still held is handed back, so nothing is lost. Records, gifts and counters start again.
- **Fixes:**
  - The offer box and the reveal panel are fully opaque: the inn bed's 25 no longer shows through in Modern.
  - Reveal names wrap at 9 letters, and a word too wide for the card (SKITTERJACK, STONESLEEPER) is drawn in the small font. The reveal shows at most 3 cards, with wider gaps.
  - **Shop row:** the shell-X price key came from the C2 pack: it was drawn whenever any priced ware existed, including the pack alone in the corner. Now the pack joins the ware row and the row is spaced again (alone it sits in the middle), and only a full row of 5 sends it to the corner.
  - **Price key (shared edit, `src/82_caves.js`):** the shell-X key now shows only beside a row of priced wares that leaves it room. That also fixes a five-ware row overlapping it, as in the Cragwell shop after E1.
- **Tests:** `tests/cards.mjs` adds 6 tests:
  - Quest 2 selves, rules, greetings, board and caves
  - Quest 1 unchanged
  - Custom Quest deal determinism and its hermit duel
  - the warden card: once only, it waits on the lair, and the fights never read cards
  - the Quest 1 to Quest 2 carry-over
  - the shop row layout and that reveal names fit
- **Browser tests:** `tests/cardsbrowser.mjs` adds a C3 flow in all 3 modes x 3 layouts. Screenshots are `plans/cards-c3-{shop-alone,shop-full,inn-offer,warden,q2-board,q2-duel,custom-hermit}-<mode>-phone.png` and `plans/cards-c3-names-<mode>-<layout>.png`.

## Hold-B item swap and tap-to-aim Dash Boots (2026-12-21)
- **SELECT is gone:** the touch pill, its keys (Q or Tab, and the gamepad's back and shoulder buttons) and the QUICK SWAP option. START sits alone at the top.
- **Hold B** for a moment (`EL.HOLD`, 14 frames, about a quarter second for now) and play pauses on the swap panel (`HH.states.bswap`, `src/94_elements_ui.js`):
  - Up and down step through the B items you own, wrapping round.
  - On the bow, left and right step through its five arrows without wrapping: plain at the left end, then fire, frost, shock, poison.
  - Let go of B to take what is chosen. An arrow kind with none left is refused.
- **A tap of B** still uses the item, on release. It waits for the release only when there is something to swap to (two B items, or elemental arrows); otherwise B acts at once.
- **Hints:** the key strip shows "B HOLD: SWAP" once swapping is possible, and the second B item brings a one-time tip.
- **Dash Boots:**
  - A tap of B sets the hero's feet. While aiming, the directions only turn the hero; they don't move.
  - A second tap runs that way until something is in the way (cracked rock still breaks).
  - A tap of B or the sword stops the run. The sword also calls off the aim.
- **Tests:** `gear.mjs` (the swap, a tap, the boots), `elements.mjs` (arrows without wrapping, a kind with none left), `items.mjs` (no Select key or option), the side-game bot and `elementsbrowser.mjs` updated.

## Blocky graphics, B1 (2026-12-21)
A fourth graphics mode, **BLOCKY** (Options › Graphics, `?gfx=blocky`, and G on a keyboard cycles classic › modern › ultra › blocky). It's in the style of the earliest home consoles, with our own colours and art. The plan is in `PLAN_BLOCKY.md`; the approved preview is in `plans/blocky/`.
- **`src/21_blocky.js`** sits on Classic's drawing layer, so play, the HUD, menus, Field Notes and the card game all turn Blocky with no code of their own:
  - **Colours:** every colour snaps to our 16 (`G.snap`, asked by `C()` in `20_gfx.js`).
  - **Playfield:** the room canvas becomes 32×22 blocks of 8×8, each the commonest colour under it. A solid tile fills its whole 2×2 with its own main colour (not the floor's), so pots, statues and trees never melt into the ground. Animated fire tiles swap red and orange.
  - **Sprites:** 8×8 shapes at 2×2 pixels in one colour, taken from the sprite's own palette (its commonest colour that isn't an outline). Hand drawn in `ART`: the hero (every facing, step and strike), the sword (an arrow pointing where it strikes), beam, arrow, hearts, heartstone, shells, key, bombs, shard, wisps, smoke, flames and fireballs. Everything else is shrunk from Classic until B2 and B3 draw it.
  - **Contrast:** a sprite on a block of its own colour takes a partner colour.
  - **Font:** bold, 7 pixels a letter (`G.adv`); `G.wrap` fits fewer letters to a line to match.
    - A line that would run off the screen, or past an optional width (`G.text(..., maxW)`), closes its letters up, down to Classic's 6.
    - Custom Quest's columns pass a width.
    - The Field Notes percentage follows the title instead of sitting at a fixed spot.
  - **Room readback:** rooms are read back through a scratch canvas made for reading, so Chrome raises no warning about it.
  - **Switching:** turning Blocky on or off clears every sprite, glyph and tile cache.
- **Sound:** a `blocky` tier (`A.tier()` follows the mode). Square tune, thin buzz, square bass, a harder metallic noise kit, and every pitch snapped to a coarse divider table (`A.tia`), so notes land a little sour like the early chips. Effects use the same table.
- **Tests:** new `tests/blockybrowser.mjs`:
  - the playfield is whole blocks in the 16 colours, and every pixel on screen is one of the 16;
  - the partner colour, the 2×2 hand art, the fire swap, bold text widths and wrapping;
  - switching back to Classic.
  Every browser suite that loops over the modes now includes Blocky, and the audio suite renders every song and effect in the blocky tier.

## Blocky graphics, B2: foes drawn by hand (2026-12-21)
- **`src/22_blocky_foes.js`** draws every foe, vault guardian and warden by hand, at 2×2 pixels:
  - 8×8 for the 16-pixel foes, every direction and step frame, plus what they throw;
  - 16×16 for the 32-pixel guardians (Gorgle, the twin-headed beast, the tyrant, the devil, the great eye, the winged one, the vault warden, the gast);
  - 16×20 or 24×18–20 for the wardens: Brinehorn rising, up, spitting and rearing; Cinderback walking, in its shell and flipped; Galebeak flapping, diving and grounded; Reedmaw sitting, puffed, crouched and gaping.
  - Eyes and mouths are gaps in the shape. A partner colour marks shields, shell plates, scales and Brinehorn's water.
- **Art size:** art may be any size up to half the sprite's (`B.fits`), and it's centred.
- **One colour per family:** all frames of a foe (`tusk_d0` … `tusk_r1`, `brinehorn0`–`3`) share the colour of its first frame, so nothing changes colour as it turns or steps.
- **Art sheet:** `plans/blocky/foes-0.png` (field foes) and `foes-1.png` (guardians and wardens).
- **Tests:** `blockybrowser.mjs` checks that every piece of art fits its sprite, each family keeps one colour, and every warden frame has art.

## Blocky graphics, B3: towns, folk, items and the rest (2026-12-21)
- **`src/25_blocky_town.js`:**
  - **Buildings** are part of the playfield, laid out in 8×8 blocks: roof, wall, windows, a black doorway centred in the bottom row (where Classic's door is), a yellow trade sign over it on inns, shops and smithies, a forge glow on smithies, and an awning on adobe.
    - A wall never matches the ground or the roof: white ground gives grey walls; otherwise the wall takes its partner colour.
    - The gaps beside a gabled roof show the ground.
  - **Hand drawn at 2×2 pixels:**
    - all five kinds of townsfolk, the hermit and the trader;
    - every prop and piece of furniture (well, board, post, fence, barrel, crate, palm, bed, table, counter, shelf, hearth and its fire, anvil, rug, forge fire, signs);
    - all 39 item and menu icons and the card back;
    - Stonesleeper, the heart piece, ripples, pots, rocks, bushes, boulders, the grapple head, warden charms, drops and lair marks;
    - the side-game targets, flags and jars;
    - the underground ladders, hatches, grates, holes, cracks, webs, roots, moss, vents, pools and rubble.
  - The only sprite not drawn by hand is the underground shaft (`u_shaft`, 32×64), which keeps its shrunk Classic art.
- **The room is painted in one step (`B.paint`):**
  - The ground becomes blocks first.
  - Any solid tile a town piece stands on takes the ground colour (water stays water).
  - The town's buildings, props and furniture are drawn on top, each kept apart from the floor colour.
- **Small marks** (under 12 pixels: element marks, sparks, drips) keep their Classic shape in the 16 colours rather than shrinking to a dot or two.
- **Tests:** `blockybrowser.mjs` checks that hand art covers every sprite of 12 pixels or more, and that a town building is whole 8×8 blocks with a black doorway.

## Elements E2: statuses on the hero, bottles and antidotes (2026-12-21)
- **Statuses** (src/89_herostatus.js). Poisoned: a quarter heart every 1.5 s for 8 s. On fire: a quarter heart every second for 4 s, burning out twice as fast while moving. Frozen: 3 s held fast. Stunned: 2 s with no sword or items at half speed.
  - **Counters.** An antidote cures poison and fire. Swimming puts out fire and washes away half the poison. Turning and pressing buttons chip the ice, 12 frames each. A foe's hit shatters the ice for a quarter heart more. Fire and frost cancel each other to nothing. Each button press shortens a stun.
  - **Rules.** One status at a time; the newest takes over. Statuses can kill. The ring halves each tick like any hit.
  - **Charms.** A worn charm halves its element's damage and status time. The Sun Charm halves every status time.
  - **Causes**, as [element, chance]:
    - elemental foe arrows (Quest 2 and Custom only): 1
    - fireballs: fire, 0.35
    - hex bolts: shock, 0.5
    - Cinderling touch: fire, 1
    - Coilsnake: poison, 0.5
    - Mireblob and Mireling: poison, 0.3
    - Skitterjack: poison, 0.25
    - Stormwing and its feathers: shock, 0.5
    - the Ashen Warden: fire, 0.5
    - any blow during a warden fight: that warden's charm element, 0.35
  - **Display.** The first status of each kind says what to do. The hero is tinted (blue when frozen, a green blink when poisoned, white on each tick), with the foes' flames, sparks and bubbles about them and a block of ice when frozen, in all four modes. The HUD shows the status icon and a time bar under the hearts (beside them in the compact HUD); the Modern and Ultra HUD key follows it (`Gm.hudExtra`).
- **Bottles.** `s.bottles` holds what each one carries: 'empty', 'water' or 'anti'. They are B items bt1 to bt4, the item grid's new fourth row; the grid packs its rows to 18 px and starts 4 px higher (`IT.grid`, shared with the map slot).
  - **Using one.** B on an empty bottle scoops water from a pool or the sea in front. Water puts out a burn, thaws ice, or washes away half the poison. An antidote cures poison or a burn. Otherwise the bottle is kept, with a word.
  - **While frozen,** B pours water over the ice: the bottle on B, or the first that holds water.
  - **Antidotes** are drunk by themselves half a second into a poisoning (option AUTO ANTIDOTE, on by default). In the pause menu, A on a bottle that would help now uses it and resumes (src/94_bottles_ui.js).
- **Where the four bottles are**, all side items (`L.SIDE`), each a solver location:
  - Quest 1: a 60-shell bottle at the Saltmere stall, the end of the lamp-maker's errand, Vault 2 room 4,4, and Reedmaw's bounty.
  - Quest 2: Palmrest, the seal-keeper's errand, Vault 3 room 3,3, and Brinehorn's bounty.
  - Custom Quest keeps Quest 1's places, except that the vault bottle shuffles with the other items (`shuffled()`). QS.BOTTLES_Q1 and QS.BOTTLES_Q2 hold the places; `L.bottles(Q)` reads them.
- **Shops.** Every town shop sells antidotes (30) once the hero owns a bottle, but only into an empty one; the shopkeeper says so otherwise. Shops now lay out six wares.
- **Tests:** tests/statuses.mjs (17), and elementsbrowser in all four modes (the frozen hero, a sixth ware, the bottle row). The towns test marks Saltmere's bottle as bought, to keep checking refills alone.
- **Not yet:** terrain causes (swamp pools, embers, freezing water). They come with the weather in E3.

### E2 rework: statuses that combine, and what makes each worse (2026-12-21)
After play feedback, the hero's statuses were reworked (src/89_herostatus.js, PLAN_ELEMENTS.md):
- **Combining.** `p.sts` holds one of each kind (`HS.sts()`, `HS.has(el)`, `HS.list()`); the same kind again only resets its time. Fire on frost (or frost on fire) halves what is left of the other and does not take hold.
- **Poisoned:** hearts heal half as much (`Gm.heal` wrapper). Water halves the rest once; swimming spreads green rings over the water about the hero (`HS.Stain`, water tiles only, one colour and no fade in Blocky).
- **On fire:** always 4 s; damage comes from heat, 1 a frame standing, 1.5 walking, 3 dashing, a quarter heart per 90. Only water puts it out; antidotes no longer do.
- **Frozen:** turning and buttons (B included) chip the ice; water no longer thaws it; a hit still shatters it for a quarter heart more.
- **Stunned:** no moving or acting for 2 s, shaking; nothing shortens it. A hit while stunned has no knockback and leaves only 20 frames of mercy (`HS.STUN_GAP`); the shock takes a quarter heart 15 frames in (double in water), and shock hits in water do double.
- **Real water.** `HS.wet(room, ch)` and `HS.lava(room)`: rooms that draw water as lava (the volcano, the fire dungeons) cannot be scooped or wash anything off.
- **HUD:** an icon and a short bar per status. The Modern and Ultra HUD key lists them all.
- **Tests:** statuses.mjs (19) rewritten for the new rules. Its `open()` helper used `sy || 7`, so screen row 0 quietly became row 7; now `??`. elementsbrowser shows three statuses at once and the stain on the desert oasis at screen 26,0.

## Elements E3a: filled blast pods and the first combos (2026-12-21)
E3 is split into four parts (PLAN_ELEMENTS.md): E3a pods and combos, E3b the boomerang and blade oils, E3c elements in the world, E3d weather.
- **Pods** (src/89_pods.js, `HH.pods`). Four of each element (`s.pods`), the one in the satchel `s.podEl`. Sold four for 60 by the town that sells the matching arrows (Custom Quest's shuffle included), once the hero has the satchel; a full satchel turns the shopkeeper away. The first buy says how to choose them. The last one of a kind goes back to plain.
- **Blasts** (`PD.ElBlast`): a plain blast (walls, 4 damage) that carries its element to each foe hit (weakness, status, Lore).
  - Fire: burns bushes within 26, and leaves **burning ground** for 3 s (`PD.Ground`): foes walking in catch fire, so does the hero.
  - Frost freezes the foes it hits and puts out burning ground within 40. (Freezing water into a crossing comes with E3c.)
  - Shock stuns the foes it hits.
  - Poison leaves a **gas cloud** for 4 s (`PD.Gas`): it poisons foes walking in (not the immune, and their stance is learned) and the hero.
- **Combos:** fire near a cloud (a fire blast, burning ground, a fire arrow, a candle's flame) sets it ablaze in a bigger fire blast (6 damage, reach 36, no walls). Shock on a frozen foe (not a guardian or warden) does double damage and shatters the ice instead of stunning. Fire on a frozen foe melts it (the newest status wins, as before).
- **Choosing** (src/94_elements_ui.js): the bow's arrow row became a rack per item (`EL.RACKS`, `EL.rack(id)`), so the pause menu's row and the hold-B swap work the same for the satchel's pods. The swap keeps a choice per rack.
- **HUD:** the B slot shows the pod's colour, and under it the element mark and count (beside the bombs in the compact HUD); the HD HUD key follows it.
- **Shops** with more than six wares put the rest in a lower row (`TW.ROW2`, x 40, 76, 172 at by 136), clear of the rug and the card pack. Cragwell can show eight.
- **Tests:** tests/pods.mjs (9). The towns, elements and cards tests now expect the pods in stock. elementsbrowser adds the pods on the field, the swap and menu row on the pods, and the eight-ware shop, in all four modes.

## Elements E3b: the element-catching boomerang and blade oils (2026-12-21)
- **The boomerang** (src/89_rang.js, `HH.sources`) catches an element when it flies through a source (`b.el`), keeps it for the rest of the throw, and gives it to the first thing it strikes. Then it is plain again.
  - A foe takes the element as from an arrow (weakness, status, Lore), on top of the boomerang's stun.
  - Fire burns a thicket it strikes (`Gm.burnAt`) and sets a gas cloud ablaze. Frost puts out burning ground.
  - Sources: braziers (`F`), lava, burning ground and a candle's flame give fire; a gas cloud gives poison.
  - The first catch explains itself (flag `rangTold`). Trail pieces and a glow show the element it carries.
- **World sources** (`SR.siteFor`): grave lanterns (graveyard, fire), frost crystals (summit rocks, lake water), spark coils (highland rocks), bog vents (swamp water).
  - One sits on a tile that already blocks the way, so paths never change.
  - A fixed hash of the quest and screen picks the screens (one in 2 graveyard, summit and swamp screens, one in 3 highland, one in 4 lake) and the tile. It is the same every time, Quest 1 included. Never in towns or on warden screens.
  - Quest 1 has 11 lanterns, 7 summit crystals, 30 lake crystals, 23 coils and 14 bog vents. Touching one does nothing to the hero.
- **Blade oils** (src/89_swordoil.js, `HH.oils`): the Cragwell smith lays out four flasks (40 shells) under the tempering, for a hero with a sword.
  - An oil coats the blade for 20 strikes that land (`s.oil = { el, n }`). A miss uses none. A new oil replaces the old; the same one tops it up, and when already full the smith turns the hero away.
  - Sword hits, the spin and the sword beam each give the element (the beam flies in the oil's colour). Each foe hit uses one strike.
  - Pieces of the element fly off the blade as it swings, ring the hero in the spin, and drip now and then.
  - The A slot shows the oil's mark and the strikes left (beside the ammo in the compact HUD), in all four modes. The HD HUD key follows it. It survives a save code.
- **Art:** lanterns, crystals, coils and bog vents (Classic and Blocky by hand; Modern and Ultra add a glow), the oil flask (painted for Modern and Ultra).
- **Tests:** tests/rang.mjs (8). elementsbrowser adds the four sources with a burning boomerang and a frost-oiled swing, and the smithy's oils, in all four modes.

## Elements E3c: elements in the world (2026-12-21)
All in src/89_world.js (`HH.worldel`). `WE.touch(el, tx, ty)` is what an element does to a tile. Arrows (the hero's and foes'), pod blasts, the boomerang's carried element, an oiled blade (`Gm.swordTouch`) and anything that burns a tile (`Gm.burnAt`) all call it.
- **Dry grass** (one screen in 4 of meadow, one in 3 of highland and desert; 64 in Quest 1): a patch of 4 to 7 tufts on open ground, away from doors, stairs and water.
  - Fire lights a tuft. It spreads to its neighbours after a third of a second and burns out to scorched ground after 1.5 s.
  - Burning grass sets foes and the hero alight, and sets gas clouds ablaze. Frost puts out a burning tuft.
- **Shock through water** (`WE.electrify`): the whole pool is charged for two thirds of a second. Every foe in it (not flying) is struck with shock, and a swimming hero is stunned (double damage in water, as before). A shock arrow ends in the water; a shock pod runs into water within reach.
- **Swamp pools** (`HS.foul`: a swamp screen, not a town): swimming in one poisons the hero after two thirds of a second, and does not wash or stain. Foul water can't be scooped.
- **Frost vents** (one summit screen in 2; 11 in Quest 1): a vent in a rock beside open ground puffs cold over the two tiles in front for 3/4 s every 3 s.
  - What stands in the puff freezes: the hero, and foes that are not immune.
  - Water in the puff ices over.
- **Ice** (`WE.freeze`): frost turns water into ice the hero can walk on, for 6 s. It blinks for its last second.
  - What freezes: each water tile a frost arrow flies over, all water within reach of a frost pod, the first water a frosted boomerang meets, water under a frost-oiled swing, and a vent's puff.
  - Fire melts it at once.
  - When it melts, a hero standing on it drops back to the last dry ground for a quarter heart (or swims, with the fins). A foe on it drowns.
  - The room reads an iced tile as floor (`room.get` gives `@`). Drawing reads the real tile (`room.raw`, used by the HD room builder too), so the water stays under it.
- **Ice never opens a way:** only a pond wholly inside one screen, with no river gate tile in it, whose ice would join no two pieces of land that are not already joined. So the ladder, the raft and the fins stay the only ways past their gates. The test checks every pond in Quest 1.
- **Embers** (one volcano screen in 2; 17 in Quest 1): 2 to 4 tiles of glowing coals, each flaring for 0.6 s in every 2.5 s. A flare sets the hero and foes alight. Frost puts them out for the visit.
- Where grass, vents and embers lie comes from a fixed hash of the quest and screen, the same every time (Quest 1 included). Never in towns or on warden screens.
- **Art:** dry tufts, scorched ground, an ice sheet with a rim where it ends (Classic and Blocky; HD draws it as slabs), embers, a rimed vent with its puff. Modern and Ultra add glows.
- **Tests:** tests/worldel.mjs (9). elementsbrowser adds a world scene (burning grass, an iced strip, a charged pool, embers, a vent's puff) in all four modes.


## Elements E3d: weather that affects play (2026-12-21)
All in src/89_weather.js (`HH.weather`). `WX.at(room)` gives the weather on an overworld screen; it is the same on every screen of a region. Indoors, towns' caves, dungeons, meadows and forests have none.
- **The cycle:** 80 s on play time (`s.frames`), so a save brings it back as it was. Each region's storm takes the first 25 s of its own cycle (offsets differ), ramping in and out over 2 s. `WX.storm(biome)` is the hook for Dunecoil and the weather music.
- **Rain** (graveyard and swamp always, a downpour in their storms; the lake only in storms): the hero's and foes' burns, and burning ground from fire pods, go out twice as fast. In a downpour a fire arrow fizzles to a plain arrow after 20 frames, and a shock arrow or shock pod that comes down sends a charge through the puddles 36 px around: foes on the ground and the hero are stunned.
- **Sandstorm** (desert storms): sight shrinks to a 56 px circle around the hero (a sand-coloured fade; 8x8 blocks in Blocky), and arrows drift east.
- **Wind** (highland and summit always, harder in their storms, and lake storms): a gust every 4 s blows east: the hero walking east goes faster, walking west slower, and standing still drifts; walking north or south is not pushed (classic movement keeps the hero on the grid, and a sideways push there only stalled them). Arrows and a thrown boomerang are pushed east. Never within about a tile and a half of a door, stairs, an entrance or a dock, so the way in stays easy to take (the route bots found this).
- **Cold** (summit): frost lasts 1.5x, fire 0.5x (on the hero and foes). Standing still for 5 s (3 s in a blizzard) chills the hero: walking at 0.6x for 2 s, with frosty breath.
- **Heat** (volcano): frost lasts 0.5x. In its storms an ember falls every 50 frames near the hero; its shadow grows for 40 frames, then it lands: it sets alight the hero and foes there, lights dry grass and melts ice.
- The first storm of each kind (and the first chill) says what it does, once a save.
- **Look:** Ultra's particles (35_hd_fx.js) read `WX.fx(biome)` and swell in a storm, with the gusts driving its wind. Classic, Modern and Blocky draw rain streaks, snow, sand streaks, rising sparks and gust lines over the play area (`Gm.drawOverlay`). The sandstorm's circle is drawn in every mode.
- Tests: tests/weather.mjs (8), and a weather section in tests/elementsbrowser.mjs (graveyard, desert, summit and volcano storms in all four modes).

## Wardens W3a: Dunecoil asleep, and its art (2026-12-22)
The last warden, a sand wyrm (plan: `PLAN_TOWNS_WARDENS.md`, "W3 in parts"). W3a gives it a lair, the sleep and wake rule, the quest logic and its art; the fight is W3b.
- **Lairs:** Quest 1 at 29,3 (the deep desert), Quest 2 at 30,4 (the east of the desert): open sand with a rock in two corners. Custom Quest picks a desert screen by the seed, like the others (it is added last, so the other wardens' lairs do not move).
- **Asleep until the other four fall** (`after: 'all'`; `WD.awake(id)`). Its lair shows a vast shed skin and a sealed sand hollow, with a line on entry; no foe, no health bar, and no furrows on the neighbouring screens. Its poster says it is asleep and wakes when the other four fall.
- **Waking:** the fourth warden's fall shakes the screen a few seconds after its prize, with a line (`wdwake:dunecoil`). The first walker on each town screen then leads with a rumour of it while it lives, its poster changes, and furrows lead to its lair.
- **Logic:** a side location that needs the sword, bow and arrows and every other warden of the quest (`wd:<id>`); the ending never needs it. Its Sun Charm has a Field Notes page.
- **Art** (src/76_dunecoil.js, the Ultra model in src/37_hd_wardens.js): a russet sand wyrm (Quest 2: dusky violet). It rears out of a hole as a chain of plated rings under a blunt digging head: closed, one tapered wedge whose mandibles meet at the tip; open, split jaws round a maw.
  - **Colours (reviewed with the user, 2026-12-22):** one amber horn material for the curved horns, the ridge of dots down the head, the mandibles, the teeth and the rings' spines; four dim, milky eyes (it lives in the dark), on the head plate above the jaws in every frame; dark maroon outlines (dark violet in Quest 2), not black. Blocky: the horn is the orange of the ring bands and the eyes black, the third colour hand art can now take ('3' in the art, `HH.blocky.THIRD` by sprite name). The Classic palette has a fourth colour for the eyes (`flash1` gained one, so a struck wyrm's eyes flash too). Also its hole, a glassed hole, the ripple it makes under the sand, the ring of cracks before it erupts, the shed skin, the sealed hollow, the spine a fallen wyrm leaves and the furrows. Classic and Modern draw the sprites, Blocky has its own blocks (glass fixed to light blue), and Ultra paints the head, jaws, maw and rings as a posed model.
  - The Modern and Ultra depth sort now takes an entity's `footY` (the wyrm sorts by its hole, not its head), and the Field Notes portrait calls `posePortrait` (the head alone fills the box). `HD.api.generic` lets a model fall back to the Classic drawing (the ripple and cracks).
- Tests: tests/dunecoil.mjs (6), wardens.mjs updated for five wardens, and a Dunecoil section in tests/wardensbrowser.mjs (asleep, posed, its page, in all four modes).

## Wardens W3b: Dunecoil's fight (2026-12-22)
The fight in `src/76_dunecoil.js` (`HH.AI.dunecoil`, `fight: true`, so the wyrm wakes once the other four fall). Numbers are `DC.*` constants at the top of the fight code.
- **Below:** a ripple hunts the hero (`DC.HUNT` 1 or 1.25 px a frame; x1.6 in a desert sandstorm, `WX.storm('desert')`; x1.25 below half health), stops under them and the ground cracks in a ring (`DC.CRACK_T`). It erupts there: the hero within `DC.ERUPT_R` is bitten, and a hole is left (at most four open holes; the oldest closes). Nothing reaches it below.
- **Up** about 3 s (`DC.UP_T`): it sways, spits a fan of three sand grains, and lunges at a hero within 64 px (`e.lx`, `e.ly` bend the chain), then dives. The head is the hit box, only once it is half out.
- **Plain blows do 1** with any weapon (its own `e.hit`: no knockback, no boomerang stun) and it recoils for `DC.PLAIN_INV` (40 frames), so mashing barely scratches it.
- **Shatter:** frost freezes it in place for `DC.FROZEN_T` (plain blows leave the ice); a shock hit breaks it for `DC.SHATTER` (8), and it reels and dives: one shatter a surfacing.
- **Firestorm:** fire on it while it is in a poison cloud, or within `DC.GAS_MEMORY` of leaving one (a fire arrow through the cloud does it), burns it 1 every 20 frames for 5 s, above ground or below; flames lick up its body.
- **Glassing:** fire on its hole while it is up (a fire arrow, a flame, a fire pod's blast or burning ground) turns the hole to glass: it is stranded and thrashing for 4 s, plain blows do 2, then it bores a new hole beside the glass. Fire on a hole it is not in does nothing.
- **Below half health** every other surfacing is short (`DC.SHORT_T`) and it hunts again at once.
- **Ultra** ices the model over while it is frozen (the `frozen` palette paints a pale blue wyrm), as the sprites' tint does in the other modes. Stills: `e.posed` makes the AI only place it.
- **Balance** (a bot fighting perfectly; tests/dunecoil.mjs): plain blows 6 surfacings, 29 s (Quest 2: 10, 39 s); shatter 2, 7 s; firestorm 2, 8 s; glassing 2, 12 s. The first try let a bot swapping frost and shock shatter it to death in one surfacing; it now dives after each shatter.
- **Tests:** tests/dunecoil.mjs (8 more: the hunt and eruption, plain blows, each combo, half health and the sandstorm, a fight bot each way with its prizes, Quest 2); tests/wardensbrowser.mjs shoots its fight in all four modes (`warden-<mode>-dunecoil-fight.png`).


## Wardens W3c: Dunecoil in Quest 2 and Custom Quest (2026-12-22)
- **Quest 2** (and a harder Custom Quest): the wyrm is tougher (32 health) and quicker (ripple 1.25, shorter cracks and surfacings), and every hunt sends a **decoy ripple** (`DC.Decoy`) from the far side of the screen. It hunts a point 30 px to one side of the hero at 0.9 of the wyrm's speed, cracks the ground when the real one does, and caves in with a puff when the wyrm erupts: no bite, no hole. It draws with the same ripple and crack art, so the hero must dodge both. It goes when the wyrm falls.
- **Custom Quest:** the lair is a desert screen picked by the seed (W3a), laid out like Quests 1 and 2 (`QS.wardenGround`: open sand, two rocks), with the same wake rule.
- **Solver:** the 1,000-seed test (tests/custom.mjs) now also checks on each seed that Dunecoil lairs in the desert and needs the other four wardens; the solver already reaches it and the side-quest rule keeps the ending free of it.
- **Tests:** tests/dunecoil.mjs (the decoy cracks elsewhere, caves in harmlessly, comes back each hunt, goes with the wyrm; none in Quest 1); tests/wardensbrowser.mjs draws a decoy ripple and crack in the fight screenshot.

## M2a: the volcano, bass heavy (2026-12-22)
M2 (the regional music under the weather) is in two parts: **M2a** rescores the volcano (user: bass heavy, bass drum, timpani, tuba, trombone, with a trombone gliss); **M2b** makes each region's theme change with its weather.
- **Gliss notation:** a `~` before a note (`~d4`) slides into it from the note before, over most of a short note (at most a third of a second, `HH.audio.glissT`). The chip slides its pitch, the synth voices sweep their oscillators (without retriggering a brass filter), and recordings bend their playback rate.
- **"Ember Drums"** keeps its tune, an octave down for trombone, sliding into the ends of its phrases. Low brass chords, a tuba walking the root and a low fifth, and a bass drum (k) under tuned low drums (s, h) in place of the taiko (`kit: 'volcano'`).
  - **Classic and Blocky:** a deep thump and a low tom tuned near the bass.
  - **Modern:** a trombone lead, a tuba bass, a heavy kit (`bigkit`).
  - **Ultra:** a recorded trombone lead (doubled by horns and cellos), horns on the harmony, a tuba bass with bassoon, a recorded bass drum under timpani (`ORCH.ember.lv` lifts the bass and drums).
  - The share of the mix below 200 Hz rose in every tier: Classic 0.71 to 0.83, Modern 0.56 to 0.73, Ultra 0.47 to 0.59, Blocky 0.41 to 0.65; no clipping.
- **New recordings** (VS Chamber Orchestra 2 CE, CC0; fetched with the user's OK): 8 sustained tenor trombone notes (D#2 to F4) and one bass drum hit, added to `tools/vsco_pick.txt` and `tools/samples.mjs` (149 notes, 2.5 MB packed as text). An unpitched one-shot may be a single recording (tests/audio.mjs).


## M2b: the weather in the music (2026-12-22)
Each region's theme stays the same song in its weather (`HH.audio.weatherMix`, read from `HH.weather.at()`; approved from audio previews in all four modes).
- **Fog muffles:** the graveyard (more) and the swamp, always, through a lowpass on the music.
- **A sandstorm muffles the desert** much more, rising and falling with the storm.
- **Cold sharpens:** the summit's theme always has a little high shelf and drive, more in a blizzard. The highland, sharing "Long Steppe", is not cold.
- **The storm drive:** in any storm, a quarter-note bass drum and snare comes in on the theme's own bar line and fades with the storm. It is a drums-only layer per theme (`storm_<theme>`), as long as the theme, so its tuned drums follow the bass. Each region drives with its own pattern and kit:
  - **Desert:** doum and tek, with a double tek every other bar.
  - **Highland and summit:** a march.
  - **Swamp and graveyard:** a 6/8 frame-drum lilt, with a roll every fourth bar.
  - **Lake:** stomp and clap.
  - **Volcano:** bass drum and timpani.
- **Below a warden fight:** no more than five hits a bar, slower than the fight's drive, written no louder than the theme's drums (the bus plays it at `HH.audio.STORM_LV`). The theme dips a little as the weather adds, so nothing clips: preview peaks were 0.29 to 0.99.
- **Unchanged:** meadows and forests (no weather), towns, caves, vaults and warden fights. A warden fight ends the drive.
- **Rig:** the music bus now runs through a lowpass, a high shelf and a parallel soft drive before the master; the reverb send is taken after them. `renderOffline` takes a weather mix (with `at` and `from` to turn mid-clip) for previews.
- **Tests:**
  - `tests/audio.mjs` (2 new): the mix in calm and storm for every region, fog, sand, cold and blizzard, none in caves or fights; each drive's length, tempo, bass, no tune, level, beat and density against a warden fight.
  - `tests/audiobrowser.mjs`: a live volcano storm starts the drive, and calm lets it go.

## E4a: the element gates (2026-12-22)
Four gates that only elements open (`src/90_gates.js`, `HH.gates`), approved from stills in all four modes. They are not placed anywhere yet: Quest 2 (E4b) and Custom Quest (E4c) place them.
- **Thorn wall:** fire burns it away, poison wilts it to dust. The whole wall goes at once.
- **Cold channel:** fast water between pale rimed kerbs. Nobody swims it, fins or not: the current throws a swimmer back to the bank, with a line saying why. Frost freezes the whole channel at once; the ice holds while the hero is on it or within about 2 tiles, then melts like other ice. Fire melts it early.
- **Dead gate:** iron bars that rise when a shock reaches the copper rod beside them, often across a pit.
- **Brazier gate:** bars that rise once every brazier beside them is lit with fire. Each lit brazier is remembered.
- **What reaches them:** elemental arrows (one dying on a gate tile counts), pods (fire and poison by their blast), the boomerang carrying an element, oiled blades, anything that touches a tile through `HH.worldel.touch`. The lamp's flame does not (it still lights grass and bushes), so no gate becomes a lamp gate. Each gate takes no more than three shots.
- **Saved:** an opened gate stays open (`g:<place>:<n>` flags; lit braziers `:b<i>`), so save codes keep them.
- **Where gates live:** a screen's `info.elGates` or the quest's `Q.elGates['sx,sy']`, or a vault room's `elGates` (you said both, and gates may also guard major items). The old edge gates keep `info.gates`.
- **Look:** Classic and Modern sprites, Ultra's glows (fire, shock, frost), Blocky blocks. Each standing gate is its own sprite sorted by its lowest tile, so the hero and Ultra's grass stand in front of or behind it properly. The bars rise in steps into the lintel.
- **The first meeting** with each kind says what opens it, once.
- **Tests:** `tests/gates.mjs` (9: blocking, each gate's rule, persistence, the channel's hold and the no-swim rule, arrows, pods, the world touch, the lamp excluded, the first-time line, vault rooms). `tests/gatesbrowser.mjs`: the four gates shut and opening in all four modes, the depth sort, no console errors (screenshots `tests/out/gates-<mode>-<shut|open>.png`).

## E4b: element gates in Quest 2 (2026-12-22)
Twelve gates, hand-placed, three of each kind (`QS.EL_EDGES_Q2`, `QS.EL_CAVES_Q2`, `QS.EL_VAULTS_Q2` in `src/66_q2.js`). Quest 1 has none and its solver is unchanged.
- **On the land (6):** an open edge becomes a gate (`Q.elEdges`), stamped in the screen on its right or bottom side.
  - Thorns: the west woods before the warp stairs (6,6↓), and the swamp road to the Mire Vault (2,14→, on the main road).
  - Channels: the swamp south to Reedmaw's water and a heart piece (1,9↓), and the summit road to the Skyward Vault (13,1→, on the main road).
  - Dead gate: the summit's north rim to the hint-giver (14,0↓).
  - Brazier gate: the volcano's east door to the desert cache (24,3→).
  - Thorns stand one tile in; a channel runs two tiles deep. A rod or braziers stand in the wall beside the bars, hit from the corridor outside or from a nook inside, so a gate opens from either side.
- **Before cave doors (3):** a dead gate before the warp stairs at 30,13, braziers before the shells at 18,0, and a channel before the gambler at 24,11 (`elGate` on the cave). The gate stands on the one tile below the door.
- **In vault doorways (3):** thorns into a room in the Mire Vault (2), braziers in the Tideglass Vault (5), a dead gate in the Skyward Vault (8). Each stands in the doorway to a dead-end room with a prize, its rod or braziers in the wall. The room behind needs the element in the solver (`room.gate`), as the grapple island does in Quest 1.
- **Solver:** each gate needs its element (`HH.ow.EL_NEEDS`: thorns fire or poison, channel frost, dead gate shock, braziers fire). A town's arrows are a location (`elshop:<town>`) that needs the bow: Saltmere frost, Cragwell fire and shock (both reached right after the Cragspire Vault's bow), Palmrest poison (behind the boulder). Only a quest with element gates gets these locations. Without frost the Skyward Vault and the ending are out of reach.
- **Route bot:** walks Quest 2 through the gates. It goes to the towns, stands beside the thorn, channel, rod or unlit brazier, and shoots the matching arrow (16 gate openings on the route, no hops).
- **Fixed (from E1):** with elemental arrows on the bow, B shot them even with another item (bombs, the lamp) in the B slot. Now they fire only with the bow selected.
- **Tests:** `tests/gates.mjs` (6 new):
  - twelve gates, three of each kind, and none in Quest 1;
  - the solver needs each element where it stands, with towns and the bow;
  - no way round a shut gate on the land, with its target hittable from both sides and the way clear once open;
  - cave gates are the only way in;
  - vault doorways agree with the solver;
  - the bow-only fix.

  `tests/quest2.mjs`: the vault rooms count gate tokens, and the route bot counts gate re-entries. `tests/rooms.mjs` crosses gated rooms with their gate open. `tests/gatesbrowser.mjs` shows four Quest 2 places in all four modes (`gates-<mode>-q2-<place>.png`).

## E4c: element gates in Custom Quest (2026-12-22)
Every Custom Quest seed places twelve gates, as in Quest 2: three of each kind, six on open edges of the land, three before cave doors, three in vault doorways (`placeGates` in `src/68_custom.js`, from its own rng per attempt). No new setting, so codes keep their format.
- **Before the items:** gates are placed first, so the assumed fill knows them. Arrows are a town's location once the bow is found (which town sells which is dealt by the seed, as in E1).
- **Where:**
  - Land gates never touch the start screen, a town, a warden's lair or a vault's own screen, one gate to a screen.
  - Cave gates stand only before open top-wall doors (not hidden, not side-gear approaches, errands or side games).
  - Vault gates stand in the doorway to a dead-end room with a prize behind an open door, one to a vault, never the ladder's room or a drop-in room. The underground picks those again whenever a quest is rebuilt, and a gate there would move them. Vaults get thorns, a dead gate and braziers, no channels.
- **Sound where they stand (`HH.ow.elGateSound`):** with every gate on the screen shut, only the doorway is reachable from outside, the way on is open inside, and the target (thorn, channel, rod, brazier) has open ground beside it on both sides. Cave gates: the walls beside the door hold, and no other door is close. An unsound spot is skipped.
- **Words:**
  - Hints add where a gate stands in the way ("PAST THE THORNS", "OVER A COLD CHANNEL", "PAST A DEAD GATE", "PAST THE BRAZIERS").
  - The spoiler log has an ELEMENT GATES section (each gate, where it is, what opens it, and which town sells which arrows).
  - The spoiler's route names the towns where arrows are bought.
- **1,000 seeds on default settings:** all pass, median 1 try, max 3. The route bot walks its three seeds through the gates with no hops.
- **Tests:**
  - `tests/gates.mjs` (3 new): twelve gates by seed with three of each kind, every one sound, vault gates before dead-end prizes, and the same code gives the same gates; never on busy screens, and every layout setting still gets vault gates; the spoiler lists every gate and the towns, and gated items say so.
  - `tests/gatesbrowser.mjs` shows a seed's gates in all four modes (`gates-<mode>-q2-cq*.png`).

## E5a: fog (2026-12-22)
Fog hides foes, never the way (`src/90_fog.js`). The graveyard always has fog, thicker in its storms; the swamp has light fog; the lake has mist in its storms.
- **Sight:** a foe beyond the clear circle round the hero fades out over a tile and then can't be seen. The circle is 3 tiles in the graveyard, 2 at the height of its storm, a little more in the swamp, and closes from the screen's edge to 3 tiles as a lake storm builds.
- **Never hidden:** doors, caves, items, wisps and the land; foes' shots; a foe for a second after it is struck or strikes the hero; guardians and wardens.
- **The Lore Lens** shows each hidden foe as a faint shape with purple corner marks.
- **The look:**
  - Classic and Modern: a tinted haze with soft dithered banks drifting east, clear round the hero.
  - Blocky: a checker of pale fog blocks, and a hidden foe as a thin outline of corner marks, not nothing.
  - Ultra: its own fog, thicker in graveyard and lake storms; far foes fade and cast no shadow (`GL.alphaMul`).
- **Tests:** `tests/fog.mjs` (3): where and how thick (the storm closes in, no fog indoors or on calm lakes); far foes fade, near and struck ones show and a struck one hides again later, the lens marks hidden foes, clear in the meadow; guardians and wardens are never hidden.

## E5b: rain basins (2026-12-22)
Old stone basins in rainy regions fill in their region's storm and drain slowly after (`src/67_basins.js` places them, `src/90_basins.js` runs them; the stamp is in `src/51_overworld.js`). The level follows play time like the weather, so a save brings it back as it was. A basin starts filling about 2 s into the storm, is full about 7 s later, and stays usable for about 25 s of the 80 s cycle.
- **Chest basins:** a 3x2 pool. Dry, its chest sits dark at the bottom; full, the chest floats up and the hero opens it facing it from below. Once opened it floats up empty.
- **Vine troughs:** a 2x1 trough beside a rock outcrop with a ledge and a small cache. Full, a vine climbs the middle rock and the hero walks up it. The vine holds while the hero is on it or on the ledge, so the drain never strands anyone.
- **Bottles:** facing any full basin fills an empty bottle with clean water, even in the swamp.
- **Messages:** a first-visit line (the old basins fill when it rains) and a line the first time each kind fills.
- **Where:**
  - Quest 1: chests in the graveyard (purse) and swamp (50 shells), vines on the lake shore and in the graveyard (50 shells). No heart pieces in Quest 1.
  - Quest 2: chests in the swamp (a heart piece, moved from open piece `pieceO7`, so still 52 pieces) and graveyard (purse), vines on the lake shore and in the swamp.
  - Custom Quest: two of each by seed on reachable rainy screens with no other feature, spread apart, each checked sound where it stands (`QS.basinSound`: the screen stays connected, the chest and the vine's foot are reachable, the cache only by the vine). A spoiler log section lists them; a hint cave may say the basins fill in the rain.
- **Solver:** each basin is a side location with no needs (the rain always comes), so the ending never needs one. The route bot checks each basin is on its screen.
- **Art:** one sprite per basin, so Modern and Ultra paint a single stone pool; Blocky has its own dark stone and blue water. No foe spawns on the ledge or beside a basin.
- **Tests:** `tests/basins.mjs` (7): the level over the cycle in all three regions; the chest (solid basin, out of reach dry, gives its item once, empty after); the vine (rock dry, climbable full, holds on the ledge after the drain, gone once down, cache taken once); a bottle fills in the swamp; no foe on the ledge or beside a basin; four per quest, sound and reached, the Quest 2 piece count; Custom seeds deterministic and sound, mostly four. `tests/pieces.mjs` counts a basin's piece as one of the 28 new places.

## F1: wisps in bottles (2026-12-22)
The wisp foes sometimes drop is far stronger and can be caught (`src/90_wisps.js`; hollows placed by `src/67_wisps.js`).
- **Mending:** a free wisp touching the hero cures every status, then mends 8 hearts (6 if the hero had a status; the cure comes first, so poison never halves it). At full health with no status it drifts on by, so a hollow's wisps aren't wasted.
- **Bottles:** B with an empty bottle and a wisp within a tile and a half catches it ("BOTTLED WISP", the fourth bottle content). Drunk (B, or A in the pause menu) it cures poison and burning and mends the same; never while frozen or stunned, and not at full health with no status.
- **Falling:** one bottled wisp comes out by itself when the hero falls (any cause, a status included): every status cured, the same mending, 1.5 s of safety. `HS.burn` no longer clears statuses before `Gm.die`, which does it, so the wisp sees them.
- **Drops:** 1% of defeated foes (was 2%).
- **Wisp hollows:** three per quest on pond-side screens (inland still water, nothing else there): Quest 1 at 4,11 (swamp), 22,9 and 29,8 (lake); Quest 2 at 1,14, 25,12 and 29,5; Custom Quest three from the seed, spread apart, listed in the spoiler log. No foes; three wisps drift over the pond and come back on the foes' return timer (kept in `Gm.owGone`). Side locations for the solver; the route bot checks the wisps are there.
- **Look and sound:** a bottled-wisp icon (`i_btwisp`) in all four modes, a wisp rising from the hero when one comes out, a rising five-note chime, first-time lines, and the Field Notes wisp page rewritten.
- **Tests:** `tests/wisps.mjs` (7): free-wisp mending and cures, drifting by at full health; catching; drinking (rules, frozen and stunned, from the pause menu); falls (one wisp per fall, a fatal status too, none left); the 1% drop; hollows (three wisps, no foes, staying by the pond, coming back); placement in Quests 1, 2 and Custom (still water, solver-reached, deterministic, spoiler log).

## V1a: big keys and champions (2026-12-22)
Every vault 1–9 in all three quests now has a champion guarding its big key (`src/69_minis.js` places them, `src/84_bigkey.js` runs the key, door and chest, `src/76_champions.js` the champions, `src/96_vault_ui.js` the HUD). The Sunken Forge has none.
- **Placement:** the main-path room nearest halfway from the entry to the guardian (never a push, stair, cellar, gate, drop-in or trap room). A room with water, gaps or many blocks becomes one of four open arenas so a big foe can move. The champion is alone there and the room shuts until it falls; a prize already in the room waits for the fight. Every door into the guardian's room becomes a gold door (`≡`, it replaces an open doorway or a small-key lock). The cellar's chest becomes the big chest.
- **Quests:** Quest 1: Kobold Chief, Tusker Chief, (Cragjaw), (Mirewhorl), Bulwark Captain, Wraith Matron, Gulper Queen, (Lampwing), Elder Hexmage. Quest 2 reshuffles them, all harder. Custom Quest deals them by depth from the seed (tiers of three vaults, harder in 7–9). Until V1b the three new designs are stood in for by champions.
- **The big key:** dropped half a second after the champion falls; left lying, it is there again on return. It opens the gold door (a message without it) and the big chest, which stops the hero at its front and hands over the major item. Shown on the HUD beside the small keys and as a gold mark on the vault map with the compass. Old saves: the key counts as found once the major item is taken, the guardian beaten or the vault finished.
- **Solver:** `L.vault` treats gold doors and the big chest as shut until the champion's room is reached; Quests 1 and 2 and Custom seeds stay sound.
- **Champions:** twice their foe's size, recoloured, 32x32 boxes, free movement, boss music, never knocked back. Kobold Chief circles and throws three crescents; Tusker Chief paws, stampedes (a hit stuns briefly) and is dazed by walls; Bulwark Captain's tower shield blocks from the front and it shield-bashes when lined up; Wraith Matron splits into two Matron Shades at half health; Gulper Queen swallows the hero (buttons free them sooner) and spits them across the room with a bite; Elder Hexmage blinks about and casts three bolts. Drawn from doubled sprites in Classic, Modern and Blocky and from their foe's model at double scale in Ultra. Field Notes pages and element affinities for each. A champion's room is never a dark room.
- **Art:** the gold door (all modes, a painted lock in Modern and Ultra), the big chest shut and open, and the big key (a hand-painted icon for Modern and Ultra).
- **Tests:** `tests/minis.mjs` (9): one champion per vault from the tables, on the main path, with gold doors and big chests; gold doors touch only the guardian; the solver needs the champion; Custom by depth and deterministic; the room shuts, the key drops, opens the door and stays won; the key comes back, the chest wants it and gives the item; old saves; each champion acts, the Matron splits, the Queen spits; lit rooms and the HUD. `vaults.mjs`, `rooms.mjs` and `under.mjs` know the gold door and the big chest.
## V1b: three new mini-bosses (2026-12-22)
The Cragjaw, the Mirewhorl and the Lampwing (`src/77_minis_new.js`, Ultra models in `src/37_hd_minis.js`) take the place of the stand-in champions: Quest 1 vaults 3, 4 and 8, Quest 2 vaults 5, 7 and 9. Custom Quest now deals each tier's three in a shuffled order, so every seed has all nine.
- **Cragjaw:** a stone beetle whose shell turns every blade (bombs still hurt, and shock breaks its armour as usual). It plods after the hero, and when lined up scrapes its feet and charges; a wall flips it on its back, dazed and harmless for about two seconds (1.5 in Quest 2), and then it can be struck.
- **Mirewhorl:** a pool eel in its own room of four pools (`whorlpools`, a room set of its own the generator never draws). It sinks out of reach and rises in a pool near the hero: close by it lunges to bite, further off it spits two mud globs (three in Quest 2). Struck, it dives sooner. Freezing its pool while it is up holds it fast and open to blows; it never rises in a frozen pool.
- **Lampwing:** a great moth that is its dark room's only light: the room stays dark even with the lantern (a line says its dust smothers every flame but its own). It loops about the room, swoops at the hero and drops embers that can set them burning. When it falls the room is lit.
- **Light from foes:** a foe with `lightR` cuts its own hole in the darkness in Classic and Blocky and adds a light in Modern and Ultra.
- **Art:** 32-pixel sprites for all three (the Cragjaw turns to face its way and lies belly-up when dazed; the Mirewhorl rises from ripples and opens its jaws to bite; the Lampwing flaps), Blocky art, and Ultra models (a stone shell with moss and cracks, a finned eel on a swaying neck, a moth with eye spots, feathered feelers and a glowing tail). Field Notes pages, element affinities, and the Lampwing's touch can burn.
- **Tests:** `tests/minis.mjs` (13 now): the tables and the pool room, all nine in every Custom seed; the Cragjaw's shell, charge, daze and recovery; the Mirewhorl's pools, rising and sinking, bite, mud, and freezing fast; the Lampwing's dark room with the lantern smothered, its flight, swoop and embers, and the light once it falls. `rooms.mjs` knows the pool room's set.

## V2a: vault floors, the engine (2026-12-22)
A vault can now have basements and upper floors (`src/61_floors.js` for the data and checks, `src/83_floors.js` for play, the map and the art). Quests 1 and 2 are unchanged until V3 redraws them; Custom Quest learns floors in V2c.
- **Storage:** each extra floor is a block of the same room grid 16 rows further down (floor i holds rows 16i–16i+15), so room keys stay plain `x,y` and saves, flags, doors and the solver need no change; old saves need no conversion. `def.floors` names the floors and their levels (1F, B1, 2F...). Only the main floor lies under the overworld map; the under-the-map layout (`U.mainRooms`) ignores the rest and keeps their rooms and doors when it moves the main floor, links following.
- **Stairs** join two rooms on different floors, both ways: stepping on a stairway fades to its partner and the hero comes out beside it (below first), never on it. **Holes** are one way: the hero flickers out, falls unhurt and lands in the room a floor below on the same tile, or the nearest open floor. The first time on each other floor its name shows (BASEMENT 1, FLOOR 2).
- **Checks** (`F.check`): links join existing rooms on different floors, a hole drops exactly one floor, every floor is reached from the entry, and from where a hole lands there is a way back to the hole's room. The solver and the main path follow stairs and holes.
- **HUD map:** one floor at a time at its own position, the floor's name and a tab for each floor (highest on top, the current one lit); rooms with stairs or holes get a mark; with the compass the guardian blinks on its floor's tab when it is on another floor. The mini-boss mark and the land under the rooms show only on their floor.
- **Art:** stairs up (steps climbing to a pale top), stairs down (steps into the dark) and a ragged hole, in their own colours in every vault so they stand out on any floor, in all four modes.
- **Tests:** `tests/floors.mjs` (11) on a test vault (`tests/floorvault.mjs`: Quest 1's vault 1 with a basement and an upper floor): keys and names, the checks and what they catch, links, the solver and the main path through links, the under layout, painted tiles, stairs down and back up, and a fall that costs no hearts.

## V2b: the water switch (2026-12-22)
A lever on one floor of a vault raises or lowers the water across another floor (`src/61_water.js` for the data and checks, `src/83_water.js` for play, the map and the art). Quests 1 and 2 get it in V3; Custom Quest in V2c.
- **Data:** `def.water = { lever, at, floor, start, doors: [[x, y, dir, need]] }`. Each listed door has a band of water three tiles deep inside the room in front of it. A **channel** (need low) is water at high level and drains to wet stone the hero walks over at low. A **trench** (need high) floats a pontoon level with the floor at high water, a chain of rafts across the door's line, turned for a side door. At low it is a pit, the rafts lying at the bottom in the last of the water.
- **The lever** is always on another floor, so the water never moves under the hero. A sword blow turns it: the level turns over (kept in the save as flag `wl:n`), the lever flips, and a line names the floor ("…FAR BELOW, THE WATER DRAINS OUT OF BASEMENT 1."). Rooms are painted at the level when the hero walks in. Foes are never placed in a band at either level.
- **Solver:** walks rooms together with the level, turning it at the lever. `HH.water.check` finds unsound water: the lever on the floor it floods, a band at no door or off the flooded floor, stairs, holes or the lever in a band, and any place the hero can reach, at either level, with no way back to the lever.
- **Map:** the flooded floor's tab shows a blue line while the water is high.
- **Art in all four modes:** wet stone, the floating and sunken rafts, the dry trench (a stone drop with the last water at the bottom), and the lever up and down. In Ultra the water's tile changes throw no rubble. **Blocky** now draws all water blue (lava keeps its red and orange). A drained channel is the floor's grey with blue threads, the dry trench black with blue threads. The rafts are brown planks on the water (no gaps) and small dark squares at the bottom of the pit. Tiles can name their own Blocky colour (`blk`), threads (`threads`) or drawing (`bdraw`).
- **Tests:** `tests/water.mjs` (7) on the test vault, now with the lever on 2F, a channel before the basement prize room and a trench before a third basement room: bands and their tiles, crossability, the checks and what they catch (including a hole into a room a dry trench strands), the solver at both levels, the lever by sword with its line and one turn a swing, walking over a drained channel and not a full one, and foes kept out of bands.

## V2c: floors in Custom Quest (2026-12-22)
Generated vaults in Custom Quest get floors, holes and water switches (`src/69_vaultfloors.js`, run in `68_custom.js` after the vaults are built).
- **Setting:** VAULT FLOORS (OFF/ON, on by default), the last setting. Codes have 9 setting characters now. An 8-character code from before reads as floors off and makes exactly the quest it made before (checked against fingerprints of the old build). Floors-off codes draw no extra random numbers.
- **Which vaults:** only GENERATED layouts (Quest 1 and 2 layouts in Custom Quest get floors in V3). Vaults 1–3 keep one floor. Vaults 4–6 get a basement or a tower about 60% of the time. Vaults 7–9 always get a second floor and about half the time a third (one basement and one tower).
- **How:** a branch of the finished vault (2–9 rooms behind an open door, never holding the entry, the guardian's door, a shut room or a mini-boss's door) moves to the new floor. Stairs stand where its door was, so the vault's keys and locks still hold. The guardian, the mini-boss or the big chest sometimes end up on another floor.
  - About half get a **hole** from a tower room to a room below the hero has already reached, or from a main-floor room into a basement with stairs back up.
  - About 55% get a **water switch**: the lever on one floor, one or two channels or trenches before doors on another, a random starting level.
  - Every addition is checked (floor checks, water checks, the guardian without pods, all treasure with them); one that fails is left out.
- **Under the map:** laying the vault under the map can turn its doors, so water bands turn with their doors. Stairs, holes, bands and the lever leave every side of a room reachable, not only its doors. After layout `HH.vaultfloors.settle` checks again and drops a water switch that no longer fits (it hides a room, blocks the shortcut ladder, or a band no longer joins). The shortcut ladder keeps clear of stairways and holes.
- **Spoiler log:** a VAULT FLOORS section lists each vault's floors, where the guardian, mini-boss and big chest are, its stairways and holes, and its water switch.
- **Setup screen:** the rows space themselves to fit with the extra setting (BACK was cut off).
- **Numbers (1,000 seeds, default settings):** at most 3 re-rolls (median 1), about 0.1 s a seed.
- **Tests:** `tests/vaultfloors.mjs` (9): the setting and codes, old codes unchanged, determinism, only generated layouts, 80 seeds sound (floor and water checks, guardian and treasure reachable, the share of floors, three floors, holes, water), stairways, holes, bands and levers keeping their rooms whole, only the main floor under the map, the spoiler log, and a generated vault played through its stairs, hole and lever. `tests/rooms.mjs` now walks rooms entered only by stairs, and leaves out a door with a water band before it (the solver walks those). `tests/under.mjs` checks the main floor only.

## V3a: Quest 1's vaults redrawn (2026-12-22)
Quest 1's nine vaults are redrawn by hand with original layouts (`src/65_vaults_q1.js`), approved from a map sheet (`tests/out/v3/V3-q1-vaults.png`). The Sunken Forge is unchanged.
- **Drawn as maps:** `QS.drawVault` (`63_vaults.js`) reads one text map per floor: room letters on even lines and columns, doors between them (`-`/`|` open, `k` locked, `b` cracked, `w` walk-through). Room specs go by letter, with stairs, holes and the water switch by letter and tile. The drawing also gives the under-the-map table (`def.underMap`, used by `79_under_data.js`). Every vault's main floor keeps to the screens it had, so no cave or overworld screen moved.
- **Mini-bosses and big chests by hand:** a drawn room marked `miniHere` holds the vault's mini-boss (`QS.addMini` uses it), along the shortest way to the guardian and near halfway. The big chest (the major item) lies under a push block in a room chosen for it.
- **Vaults:** 1–5 stay on one floor, 12–13 rooms, with new and more winding routes.
  - **6 Graveward:** a hole in an old grave drops into the crypt (B1). The guardian, the shard and the big chest are below.
  - **7 Fen Stone:** the halls start flooded, with a lever in the basement. A channel stands before the guardian's door, and a trench (pontoon at high water) before the pods.
  - **8 Ember:** a forge basement with the master key, and a small tower with the big chest and a hole back down to the hub.
  - **9 Summit:** up a tower to the guardian at the top (3F). The tower holds the big chest and a hole back down.
- **Shortcut ladder:** never in a mini-boss room or a room that seals (it was landing in some). This also moves it in a few Quest 2 and Custom Quest vaults.
- **Old saves (`src/85_saves_v3.js`):** `QS.VAULT_LAYOUT` names each quest's layout (Quest 1: 2, Quest 2: 1), and a save keeps its own (`save.vl`; new saves get the current one). A Quest 1 save from before:
  - Each vault starts fresh: doors shut, foes, mini-boss and guardian back, small keys gone.
  - Every item it took (looked up in the old layout, kept as `OLD_VAULTS`) marks the same kind of item taken in the new one, so nothing comes twice and nothing is lost.
  - A finished vault stays finished: guardian and mini-boss beaten, big key held, all locks, cracks and blocks open.
  - Saves from before the vaults moved under the map (w < 3) go through the old layout first. Save codes load the same way.
- **Fixed (from V2c):** the setup screen shows an old 8-character code with its new 9th character 0, and that made another quest, since a quest grows from its code. With floors off, a quest now grows from the code as it was before the setting (`C.parse` gives the key), so both spellings make the same quest. `tests/custombrowser.mjs` expects the 9-character form.
- **Tests:** `tests/vaultsq1.mjs` (9): the old screens and entries; soundness (floors, water, the guardian with no pods, every treasure with them, keys, one gold door, one big chest with the major item); the mini-boss in its drawn room on the main path near halfway; the floors as planned; old saves (half done, finished, older still and by code, new saves untouched); the Fen Stone played down the stairs to the lever, draining the guardian's channel. Updated for the new rooms: `vaults.mjs` (the Vault 1 walkthrough, now with the compass behind a lock, the push room and big chest, the Kobold Chief, a sealing room with a cracked wall and the gold door), `stuck.mjs`, `under.mjs`, `world.mjs`, `floors.mjs`, `vaultfloors.mjs`, `underbrowser.mjs` and the browser scenarios 05 and 06 (rooms by their map letters).

## V3b: Quest 2's vaults redrawn (2026-12-22)
Quest 2's nine vaults are redrawn by hand with original layouts (`src/67_vaults_q2.js`, drawn with `QS.drawVault` as in V3a), approved from a map sheet (`tests/out/v3/V3-q2-vaults.png`). The Sunken Forge is unchanged. Every vault's main floor keeps to the screens it had, entrance in place, and its old items: map, compass, keys, pods, the Cragspire's bottle and each big chest's item. Each has a wall to walk through, ice or conveyor rooms, and its mini-boss in a room drawn for it, near halfway.
- **Vaults 1–3** stay on one floor.
- **4 Barrow:** the tombs below (B1) hold the big chest (raft) and the key to the guardian's hall.
- **5 Tideglass (water switch):** the cistern below starts flooded, the lever up in the halls. Drained, a channel opens to the guardian, below in the cistern; high water floats a pontoon to the big chest. (Redrawn after the preview: the guardian was first drawn back on the main floor up a second stairway, joined to the rest by no door, which Custom Quest's layout step cannot place.)
- **6 Cinderdeep:** two floors down to the guardian on B2; a hole in a far cell drops onto the big chest on B1.
- **7 Sandglass (water switch):** the halls start dry, the lever up on 2F floods them, floating a pontoon to the guardian's corridor; drained, a channel leads to the big chest. A hole drops from 2F back into the halls.
- **8 Skyward:** a long hall south to the stair, the guardian on 2F, the big chest on 3F with a hole back down.
- **9 Crown (water switch):** the throne on 2F beyond a moat, drained by the lever in the cistern (B1); high water floats a pontoon to a side room with a key.
- **Element gates:** `QS.EL_VAULTS_Q2` names its rooms by letter; the thorn, fire and shock gates still stand in vaults 2, 5 and 8 before dead ends with the pods.
- **Old saves:** `QS.VAULT_LAYOUT` is now 2 for Quest 2 too, and `OLD_VAULTS[2]` keeps Quest 2's old layout; a Quest 2 save from before is carried over as Quest 1's were in V3a.
- **Custom Quest:** with SECOND QUEST or MIXED layouts it deals the new drawings, floors and water included (codes are not versioned). 1000 seeds on default settings still pass with at most 3 re-rolls.
- **Tests:** `tests/vaultsq2.mjs` (9): the old screens and entries; soundness (floors, water, the guardian and big chest with no pods, every room with pods and elements, keys, false walls, one gold door, one big chest); the element gates; the mini-bosses; floors, guardians, big chests and water switches as planned; old saves (half done, finished, by code); the Tideglass lever drains the channel to the guardian. Updated for the new rooms: `quest2.mjs`, `gates.mjs`, `floors.mjs`, `under.mjs`, `vaultsq1.mjs`, `quest2browser.mjs` and `gatesbrowser.mjs` (rooms by their map letters).

## R1a: ruins, the engine (2026-12-22)
Ruins are small side vaults open to the sky (`src/97_ruins.js`), approved from previews (`tests/out/r1/R1a-look.png`, `R1a-arch.png`, the theme `R1a-ruin-theme-*.wav`). No quest has ruins yet: Quest 1's six come in R1b.
- **Data:** a quest's `Q.ruins` maps a ruin's number (from 11) to its screen; its rooms are an ordinary vault table in `Q.vaults[n]` with `ruin: biome`, drawn with `QS.drawVault` (a ruin gets no under-the-map table). Rooms, doors, keys, blocks and floors work as in a vault; no guardian, map or compass.
- **The archway on the land:** stamped at cols 3-12, rows 2-4: a lintel (worn at its right end) on two columns, the ruin's sunlit floor seen through it, a broken wall stepping down from each column and fallen stones at its ends. New tiles f, y, g, m, t, a, r, k, q in the region's ruin stone (`G.RUINSTONE`); `a` opens the ruin like a vault door. Redrawn twice after review: the first slab read as floor and the black opening as a way underground.
- **The look inside:** each region's own ground about weathered stone walls with fallen stones and grass in the flagstones; never dark; daylight in Modern and Ultra (no torches, no hero glow). Blocky: walls in stone and grass blocks, the archway one stone colour kept apart from the ground and path, floor through the arch.
- **The theme:** "Fallen Stones", D lydian in 3/4 (`S.ruin`): a chip lead over plucked arpeggios; flute over plucked strings (Modern); flute, harp, cellos and horn chords (Ultra). A cellar under a ruin keeps the vault song.
- **HUD:** RUIN.
- **Solver:** each ruin is a side location `ruin:n` giving its rewards and `rn:n` (a side token), so the ending never needs one.
- **Rewards:** heart pieces, warden ore, a card (`card:id`; 50 shells with the card game off) and the SUPPLY CACHE (pods and arrows full, started quivers full, empty bottles of remedy).
- **Tests:** `tests/ruins.mjs` (6): a test ruin in Quest 1: drawn under no land; the archway opens it and leaving comes back below it; a side location with Quest 1 still sound; never dark, the label and song; the rewards.

## R1b: Quest 1's six ruins (2026-12-23)
Quest 1's six ruins are drawn by hand (`src/65_ruins_q1.js`, `QS.RUINS_Q1` and `QS.RUINS_Q1_AT`), approved from a map sheet (`tests/out/v3/R1b-q1-ruins.png`) and their screens (`tests/out/r1/R1b-screens-modern.png`). One to a region, each on an empty screen with its top closed, one puzzle and one reward each; Quest 1 has no element gates, so the puzzles use what Quest 1 has.
- **1 Wayside** (meadow, 15,14): push the block in the hall to open the sealed door. Supply cache.
- **2 Mossgate** (forest, 4,6): a false wall hides the key to the locked shrine. A card (Blue Stonesleeper).
- **3 Cairn** (highland, 10,4): stairs to the undercroft, a cracked wall to bomb. Warden ore.
- **4 Drowned** (lake, 22,6): the undercroft starts flooded; the lever in the court drains it, opening a channel. Supply cache.
- **5 Sandwatch** (desert, 29,2): a watchtower: the key upstairs, a hole back down, the locked door. A whole heartstone.
- **6 Hollowmark** (graveyard, 1,0): the key in a side chapel, the claw across the chasm to the locked shrine. Warden ore.
- **Rewards:** Quest 1 has no heart pieces, so two pieces would leave half a heartstone; its ruins give one whole heartstone and a second supply cache instead (decided 2026-12-23). Quests 2 and Custom keep the mix of two pieces.
- **Solver:** a ruin's location is split as a vault's: with nothing, with pods, past its gates, both. The ending still needs no ruin.
- **Blocky:** the gaps between a ruin's wall stones never take a water blue (the lake's walls showed blue as grass).
- **Tests:** quest1, under and the route bot now count ruins apart from vaults (the bot walks into all six through their archways). `tests/ruinsq1.mjs` (9): six in six regions alone on their screens; floors, water and rewards; the reward mix; side locations and the ending; each archway on open ground with every way off its screen still reached; in play: the Wayside block and cache, the heartstone, ore and card, the Drowned lever, the HUD and song.


## R1c: Quest 2's six ruins and Custom Quest's (2026-12-23)
Quest 2's six ruins are drawn by hand (`src/65_ruins_q2.js`, `QS.RUINS_Q2` and `QS.RUINS_Q2_AT`), approved from a map sheet (`tests/out/v3/R1c-q2-ruins.png`) and their screens (`tests/out/r1/R1c-screens-q2-modern.png`). One to a region, none on a Quest 1 ruin's screen. Four hold an element gate, one of each kind; a lock and an element gate never share a doorway, and a channel only takes a two-tile doorway (in a side doorway it is one tile set in the wall and reads as a grate).
- **11 Thornwall** (forest, 2,6): the key in the side room opens the nave; thorns choke the shrine door beyond (fire or poison). A heart piece.
- **12 Frostmere** (lake, 26,6): the key in the pool court opens the hall; a channel runs across the shrine's doorway (frost). Warden ore.
- **13 Sparkspire** (highland, 9,2): a broken tower; upstairs a dead spark coil bars the last room (shock). A card (Red Kobold Ranger).
- **14 Emberfall** (volcano, 24,4): a cracked wall to the inner court, then braziers to light before the last room (fire). A heart piece.
- **15 Dunesea** (desert, 28,2): the undercroft lies dry across a deep trench; the lever in the court lets the water in, and the pontoon floats to the cache. Supply cache.
- **16 Gravelight** (graveyard, 3,2): push the block in the chapel to open the stair down to the crypt; the ore is in the crypt. Warden ore.
- **Custom Quest** (`HH.ruins.place` in `97_ruins.js`, called last in `attempt()` from its own rng `cq:code:a:ruins`): six of the twelve drawn ruins (the element ones only in a seed with element gates), each on an empty screen joined to the start, with its top edge closed, not over a vault, three or more screens from another ruin, a new region each while one is left, and drawn in that region's stone. Each site is tried with the archway stamped (`R.siteOpen`): it must stand on open ground and leave every way off the screen open. The rewards are dealt anew: two pieces, two ore, a card, a cache. A ruin's needs never make an item count as progress in the fill, so an existing code makes exactly what it made, with ruins added (checked over 40 codes, and in the tests). 1000 seeds still pass with at most 3 re-rolls.
- **Spoiler log:** a RUINS section: each ruin, where, its reward and its element gates.
- **Heart pieces:** a ruin is not a vault, so `addPieces` leaves it alone (no vault-heart piece). Quest 2 and Custom count 52 pieces besides the ruins' two.
- **Blocky:** the volcano's ruin stone no longer uses black (its blocks drew as pits).
- **Tests:** gates, quest2, vaultfloors, pieces and basins count ruins apart from vaults; the Quest 2 and Custom route bots walk into all six ruins. `tests/ruinsq2.mjs` (6): Quest 2's six in six regions on their own screens, drawn in them; sound (floors, water, reward reachable, alone on the screen, the screen still open); the mix; side; the four gates before their rewards; in play, the Gravelight block opens the crypt stair and the Dunesea lever lets the water in; 60 Custom seeds (six ruins, sound, the mix, element ruins only with element gates, spread out, six regions in most); codes make what they made, the spoiler log lists the ruins.

## H1: tunes on the horn (2026-12-23)
The horn plays tunes (`src/94_tunes.js`, `HH.tunes`). Approved from audio previews (`tests/out/h1/H1a-horn-tunes-*.wav`), the ring (`tests/out/h1/H1a-ring.png`), the watchers (`tests/out/h1/H1b-crop-hd.png`, `H1b-crop-px.png`) and the placed caves (`tests/out/h1/H1c-placed.png`).
- **The tunes** (original melodies, short songs that play once, in all four sound modes; as sounds when the music is off): **Homeward** (the old horn: the warp, and the stone-circle vault), **Rain**, **Waking**, **Calm**. The world waits while a tune plays; A, B or start cut it short after half a second.
- **The ring:** once a second tune is known, holding B on the horn opens a ring of the four, like the arrow ring (the rack code in `94_elements_ui.js` now takes any rack: `types`, `usable`, `note`, `noCount`, `notYet`). Unknown tunes show greyed and can't be taken.
- **Rain** (`89_weather.js`: `WX.callRain`, `WX.setPhase`): in a rainy region, the region's own storm comes now (a basin goes on from its level). In a dry one, a downpour for a storm's length: sand and embers wash out, the region's own storm stops counting (`WX.storm` false), Ultra rains. Indoors: "no sky hears it".
- **Calm:** ends a called rain, and a natural storm (its basin starts to drain from full; the water stays).
- **Waking:** sleeping watchers (two stone figures, new solid tiles '\u2617' asleep and '\u2616' aside) stand before a two-wide cave mouth (new tiles '\u25d6'/'\u25d7'; `51_overworld.js` stamps the 'wake' cave). The tune stands them aside for good (`Gm.setTile` persistent). The logic: hidden 'wake' needs horn and tune:wake.
- **Where the tunes are:** Rain from the elder in Saltmere (home 19,10:1), Calm from Palmrest (home 26,0:1), on the first visit; their old lines after (`QS.townLine` gives `after`). Waking is carved in a ruin's hall (an item 'tune:wake' in the entry room, taken when the room is cleared; no new tablet art): Hollowmark in Quest 1, Gravelight in Quest 2; Custom Quest one of its six ruins by its ruin rng (drawn last; a ruin's reward is never the tune).
- **Watcher caves** (`src/65_watchers.js`): three per quest, gift caves, side rewards, three regions. Quest 1: a supply cache (meadow 12,10), a card (Bone Golem, swamp 2,10; a cave card gives 50 shells with the card game off), warden ore (summit 13,0). Quest 2: heart pieces (forest 4,8; lake 25,10), warden ore (volcano 23,0); Quest 2 now has 56 pieces (14 heartstones). Custom Quest (`TN.placeWatchers`, own rng `cq:code:a:watch`, after the item fill, so a code makes what it made before): two pieces and ore, on empty screens joined to the start with the top closed and a mouth that cuts no way off the screen (`TN.siteOpen`), spread out. Spoiler log: TUNES and WATCHER CAVES sections.
- **Tests:** `tests/tunes.mjs` (11); pieces and basins count the watchers' pieces apart; the route bot plays Waking at watcher doors; `tests/audio.mjs` checks the tunes against more protected themes.

## T1: ferries and caravans (2026-12-23)
Travel between the three towns for shells (`src/87_travel.js`, `HH.travel`). Approved from stills in all four modes (`tests/out/t1/T1-posts.png`, the crops beside it; Blocky's cart cover widened after review).
- **The posts:** Saltmere (19,11): a striped ferry moored in a new slip below the raft dock (the raft's way untouched), the ferryman on a plank. Cragwell (18,6): a mule cart by the inn (the sage walks a row lower). Palmrest (26,0): a camel cart by the oasis; the elder (26,1) now says the caravans run again. Art in Classic, HD (Modern/Ultra) and Blocky (grey covers: white vanishes on a town floor).
- **Towns:** `62_towns.js` gains wide props (`QS.TOWN_PROP_W`, water props stamp nothing solid) and a `late` list stamped after the openings are carved (the slip). Walkers take `ferry`; walking up to one opens the box.
- **The box, WHERE TO?:** the other towns walked into (a flag `town:<id>` set on entering a town screen, so it saves), with prices: 20, or 30 between Saltmere and Palmrest; red when you can't pay; NO, THANK YOU. With no other town walked into, the driver says to walk there once first.
- **The trip:** pay, fade out, stand by the other post facing down, fade in: "THE FERRY BRINGS YOU TO X." The driver there doesn't ask again until you step away. Too few shells: "NOT ENOUGH SHELLS."
- **The solver and codes:** unchanged; travel only reaches towns already walked into.
- **Tests:** `tests/travel.mjs` (9).

## B1: boss rush and play timer (2026-12-23)
A boss rush on the file menu (`src/97_rush.js`, `HH.rush`), outside every save file. Approved from stills in all four modes (`tests/out/b1/B1-sheet.png`; the pool hall took the lake vault's colours after review, as the final vault's water is lava-red).
- **Unlocking** (kept for the whole game beside the options, store key `hh.rush`): a Quest 1 win on any file opens Quest 1's GUARDIAN RUSH (its nine guardians); clearing it opens the GRAND RUSH (a warden after every second guardian, Dunecoil before the last: 14 fights). Quest 2 the same at its strength. Custom Quest none. The file menu shows BOSS RUSH once one is open; the ending is unchanged.
- **A run:** a fixed kit (what the solver collects by the quest's end, less shards, keys, errand goods, shells and ore; full hearts, bombs, arrows). One hall in the final vault's colours, no doors; Brinehorn fights in a twin hall with four pools (template `rushpool`). Each foe spawns as in its own fight; their deaths are caught (`Gm.onBossDead`, `Gm.onWardenDown`) so nothing drops and no flag is set. After every third foe a wisp floats in: catching it fills hearts, bombs and arrows. The clock, the foe's name and strength and the count show over the top of the hall; the guardian song plays.
- **Records:** before a rush's first clear, a fall still counts: the most foes beaten, then the fastest time to the last of them; after a clear only faster clears. The menu shows each.
- **Champion cards:** the first clear of each rush gives one: Vaultbreaker and Isle Champion (Quest 1), Tidebreaker and Sea Champion (Quest 2), two sigils in two colourings (Classic, Blocky; HD paints from the sprites). Never in decks, packs or drops. A won card joins every file's cards when it loads.
- **Leaving:** the pause menu holds only OPTIONS and QUIT (no saving); QUIT leaves without a record. A fall ends the run (no game over screen).
- **Play timer:** option PLAY TIMER (off) shows the file's play time over the top of the screen. A won file keeps its finish time (`s.fin`, carried onto Quest 2's fresh file); the file menu shows it when the file is chosen.
- **Tests:** `tests/rush.mjs` (10), including every foe of both Grand Rushes fighting and falling in the hall.

## Statuses: a clean meadow and hearts while afflicted (2026-12-23)
Play feedback: a Skitterjack's poison early in Quest 1, with three hearts, no bottle and no water near, was a slow certain death. The statuses themselves are unchanged; in every quest:
- **The clean meadow:** every quest starts in the meadow (117 of the 512 screens), and every other region has its statuses, so the meadow has none. No foe's blow brings a status on a meadow screen, or in a cave, house or ruin entered from one (`HS.clean`, `HS.cleanAt`, by the macro biome of the screen or the cave's or ruin's return screen). The blows still hurt. Vaults and the boss rush are never clean. A charging mini-boss's one-second stun (a fight's own move) still lands. (A grace period until the first guardian was tried first and replaced by this, uncommitted.)
- **Hearts while afflicted:** while any status is on the hero, a beaten foe drops a heart half the time (`HS.DROP`, through `Gm.statusDrop` in `Gm.onEnemyKilled`).
- **Tests:** statuses.mjs (21): the meadow is clean in Quest 1, Quest 2 and a Custom Quest (open land, a cave and a ruin from it; a vault is not; a forest screen and cave are not), and the drop rate with and without poison. The other status tests run on a forest screen.

## FREE movement, gold doors behind bars, the big chest and cellar stairs (2026-12-24)
Play feedback from an Xbox One (Edge, controller):
- **MOVEMENT option (was 8-WAY MOVE):** 4-WAY / 8-WAY / FREE (`diagonal`: false / true / 'free'; `Gm.freeMove`). In FREE an analog stick (`I.padVec`) or the touch joystick (`I.touchVec`) walks at its own angle, through `I.tilt` (dead zone 0.25 of the stick, 12 px of the joystick; a light tilt about half speed, full at about 0.8 or 30 px); `I.move` gives the hero that or the 8-way pad. Keys and the D-pad stay 8-way. `walkFree` takes any vector (8-way unchanged), faces the stronger axis with a little hysteresis near 45 degrees, and still slides into gaps at a slight slant. Facing and swings stay 4-way.
- **Gold door behind bars:** where a room's bars sit on the guardian's gold door (Quest 1 vaults 1, 2, 3, 4, 5, 8, 9; Quest 2 vault 9), the gold door opens with the bars when the hero holds the big key (kept open by its door flag); without the key it shows and asks as before.
- **The big chest in Modern and Ultra:** painted by hand (`hdicons.PAINT.bigchest` / `bigchesto` in 84_bigkey.js): dark wood, gold straps, rim, corner caps, rivets, a lock plate; open: the lid tipped back, light rising from inside. Classic and Blocky unchanged.
- **Stairs in Modern and Ultra:** the cellar's stair is drawn climbing to a lit opening and a vault's stair to its cellar sinking into the dark (the floor stairs' drawings, now `stepsUp` / `stepsDown` in 33_hd_rooms.js); the cellar's was a dark square.
- **Blocky vaults:** a solid tile never takes the floor's colour (statues in vault 1 were invisible obstacles), and the cellar stair shows: black down in a vault, white up in the cellar.
- **Ultra "black triangle" on the Xbox:** not reproduced: all 298 vault rooms of both quests shot in Ultra and every corner scanned; waiting on a picture.
- **Tests:** unit (FREE movement: tilt, angle, speed, facing, keys, gap slide, the option), minis (bars on a gold door with and without the big key). 490 unit tests and all 13 browser suites pass.

## Xbox: a corner missing from room pictures, and a GPU panel (2026-12-24)

- On the Xbox One (Edge, ANGLE D3D11 at feature level 10_1, renderer "SraKmd", max texture 8192) a black triangle showed in the top-right corner of some vault rooms' walls, in Modern and Ultra. It never showed on this PC, under SwiftShader or the real GPU.
- `?gpuinfo` shows a panel: the GPU, the scene size and switches for each Modern/Ultra pass. The passes are wall relief, light map, bloom, shadows, reflections, ground effects, tufts, floor shader, final colour pass, all sprites and the 2D layer. A COLLAPSE button folds it down to one small button. It also has SHOW ROOM PICTURE, which shows the room as painted, before the GPU sees it, over pink. `?hdoff=a,b` turns passes off from the address.
- With every pass off the triangle stayed. The room picture showed it as a pink hole, so Edge on the Xbox lost part of the 2D canvas the room is painted on. Nothing in the painting erases pixels.
- The fix (95_hd.js `holey`, `fillHoles`): every room picture is checked for transparent pixels (every 4th pixel, about 3 ms per painted room). One with holes is painted again on the other kind of canvas (`P.gpuCanvas`, `P.roomCtx` in 31_hd_paint.js), and that kind is kept if it comes out whole. Otherwise the hole is filled with the picture's average colour. The panel counts holes found, repaints and fills.
- tests/hd.mjs cuts a hole in a painted vault room: once, so it is repainted whole; and twice, so it is filled in. No room in Quest 1's vaults reports a hole on this PC.

## The B swap waits longer (2026-12-24)

- B must now be held for 20 frames (a third of a second; it was 14, and 30 felt too slow) before the swap panel opens (`EL.HOLD`, 89_elements.js). A shorter press uses the item on release, as before. With nothing to swap to, B still acts at once. tests/gear.mjs checks the throw right after the press, because over the longer hold the boomerang had already come back.

## Names up to 16 letters (2026-12-24)

- A file's name takes up to 16 letters (`HH.NAME_MAX`, 90_ui.js; it was 8), typed or picked from the grid. The cursor moves to END at the 16th. The underline on the name screen grows to fit. Save codes hold the name as text, so they need no change. Sixteen Ws or Ms fit on the file list ahead of the hearts in all four modes. tests/menus.mjs enters 16 letters.

## Touch is never lost on KEYS (2026-12-24)

- CONTROLS on KEYS hides the touch pad, which left a touch-only device stuck (also after options set to KEYS on another visit). Any finger on the screen while CONTROLS is KEYS now shows a USE TOUCH CONTROLS button for 5 seconds (10_input.js `I.offerTouch`). Tapping it sets CONTROLS to AUTO and saves the options, and the pad comes back. A mouse or keyboard never shows it, and on a touch laptop a stray touch only shows the button for a moment. tests/browser.mjs checks the phone and landscape layouts: KEYS hides the pad, a touch offers the button, the button brings the pad back and saves AUTO, and a mouse click does not offer it.

## A talks in town (2026-12-24)

- In a town, and inside its buildings, A never swings the sword. The hero faces a townsperson, the ferryman, the notice board, the signpost, a card master or the inn's rule board and presses A to talk or read (`TW.aNow`, `TW.takeA`, `TW.reach` in 87_towns.js). Walking into people no longer starts talk.
- Card keepers in caves outside towns are still met by walking up, since A swings there.
- Tests in towns.mjs, travel.mjs and cards.mjs press A, and check that walking up says nothing and A never swings in town.

## Critters (2026-12-24)

- Cute animals, just for fun. They are never hurt, never hurt the hero, are never solid and are never saved (src/86_critters.js).
  - Towns: two or three cats (tabby, grey, black) and dogs (brown, white) wander the town screens. Dogs follow the hero a little.
  - In the wild, each region has its own animals:
    - meadow: rabbits, robins, bluebirds, squirrels, deer, horses
    - forest: squirrels, rabbits, birds, deer, owls
    - highland: goats, marmots, elk
    - graveyard: owls, black cats
    - lake: white and brown ducks, frogs, turtles, gulls
    - desert: lizards, fennec foxes
    - volcano: salamanders, lizards
    - summit: snow hares, goats, marmots
    - swamp: frogs, turtles, ducks
  - Wild animals appear on about two in three screens with no foes. A screen whose foes are all beaten has a 70% chance that one or two walk (or fly) in from the edge 1.5 seconds later. If foes come back, the animals leave.
- Face an animal and press A to pet it: it shuts its eyes happily, two hearts float up and a little chirp plays ('pet'). This works in towns and in the wild; there, A swings the sword only when no animal is in front. In town a person in reach answers before a pet beside them. Birds and gulls fly off when the hero comes near.
- Art for every kind in all four modes: Classic sprites and Blocky art in 26_critters_art.js, Modern and Ultra paintings in 39_hd_critters.js. Every kind has three frames: standing, stepping (or hopping, pecking) and happy. The Blocky horses and elk were made fatter and shorter after review.
- Critters use their own random numbers, so the game dice, the quest, the solver and the route bot are untouched (tested).
- Modern and Ultra: a tree turns see-through over any foe it would hide, as it already did over the hero (95_hd.js).
- Tests: tests/critters.mjs.

## M3: riding horses, deer and elk (2026-12-24)

- **Getting on:** pet a horse (brown or grey), deer or elk with A; while its hearts show, A again climbs on (86_mounts.js, `HH.critters.tryPet`). Other animals are only petted.
- **While riding:**
  - Faster: the horse is 1.8x walking, the deer 1.6x, the elk 1.4x.
  - Trampling is the only attack: walking into a foe hurts it (horse and deer 1, elk 2) and knocks it back. The same foe can be trampled again after half a second, and touching foes does the rider no harm.
  - A climbs off; in town, a person in reach answers A first. The sword, B items and C are off.
- **Spooked:** enemy fire, a warden (or any boss), or anything else that would hurt the rider.
  - The animal rears, the hero takes half the hit (at least 1) and is thrown off, and the animal bolts off the edge away from the danger.
  - Once every foe on the screen is beaten it walks back in from that edge. Leave the screen first and it is gone.
  - The elk shrugs off its first shot. The deer also bolts when a strong foe survives its trample.
- **Home regions:**

  | Animal | Home | Away from home |
  | --- | --- | --- |
  | Horse | meadow | 60 s |
  | Deer | forest, meadow | 40 s |
  | Elk | highland, summit | 90 s |

  The time away runs twice as fast in the desert, volcano and graveyard. At two thirds the animal is uneasy (a sweat drop, 25% slower). At the end it lets the hero down and trots off home for good. At home the time winds back at half speed.
- **Never indoors:** horses, deer and elk never go into vaults, homes, shops, inns, caves or ruins. At any doorway or stair the hero climbs off; the animal waits a step back and is there again when the hero comes out onto that screen (`CR.parked`). Water, the ladder's river, pits and holes are walls to a rider. Docks for the raft: the hero climbs off and sails.
- **Not saved, never needed:** riding is never saved and never needed for anything. Walls stop a rider exactly as they stop the hero on foot, so riding reaches nothing new.
- **Art in all four modes** (27_mounts_art.js for Classic and Blocky, 39_hd_critters.js for Modern and Ultra):
  - Side on: standing, two gallop frames and rearing. The rearing frame is the animal turned up about its hind hooves, forelegs tucked.
  - From the front and from behind, two steps each.
  - The elk's antlers over the rider from the front, and a sweat drop for an uneasy animal.
  - The rider: Classic and Blocky draw the top of the hero astride (rider_s, rider_f, rider_b). Modern and Ultra raise the hero's own rig into the saddle, legs astride and the shield put away (95_hd.js `drawRidden`).
  - Blocky's riding poses are made from the Classic sprites. The grey horse has its own names there (mt_ghorse_*) so it stays grey.
- **Sounds:** 'hoof' (a soft double tick while riding) and 'whinny' (spooked, or heading home).
- **Tests:** tests/mounts.mjs.

### More mounts: camel, yak, water buffalo, the black horse (2026-12-25)

Every region but the volcano now has an animal to ride. The volcano stays without one (the user: no ram).

| Animal | Met in | Speed | Trample | Away from home | Knack |
| --- | --- | --- | --- | --- | --- |
| Camel | desert | 1.5x | 1 | 120 s | the heat of the desert and the volcano doesn't hurry its time away (the graveyard still does) |
| Yak | summit, highland | 1.3x | 2 | 90 s | never slowed when uneasy |
| Water buffalo | swamp, lake | 1.3x | 2 | 90 s | shrugs off its first shot, like the elk |
| Black horse | graveyard | 1.8x | 1 | 60 s | at home in the graveyard (`MT.HOME_PAL`), where other animals' time runs double |
| Elk | now on the summit too | | | | |

- **The knacks are in `MT.WAYS`:** `shrug` (the elk and the buffalo), `steady` (the yak) and `noHeat` (the camel).
- **Rules unchanged:** water is a wall, nothing goes indoors, and riding never reaches anywhere new. The buffalo doesn't wade.
- **Where they turn up:** summit and graveyard screens in Quest 1 all have foes, so those animals wander in after a screen is cleared. Roughly 1 in 5 cleared graveyard screens brings the black horse, and 1 in 8 cleared summit screens an elk or yak. The camel and buffalo can also be waiting on the quiet screens of their regions.
- **Art:**
  - Classic sprites (27_mounts_art.js) give each new animal its critter frames and every riding pose: side on, gallop, rearing, front and back with steps.
  - Modern and Ultra painters are in 39_hd_critters.js. The yak's hair is edged only down the sides and along the hem, so it doesn't look boxy.
  - Blocky is made from the Classic sprites. The yak's and buffalo's thin horns are kept by counting a cell as light if any pixel in it is light.
  - The black horse has its own names (`an_bhorse*`, `mt_bhorse_*`, `C.ALIAS`, `M.ALIAS`) so Blocky can colour it black with light grey markings.
- **Fixed:** petting hearts in Classic and Blocky were drawn one HUD-height below the animal, because the vertical offset was added twice in `Critter.draw`.
- **Tests:** tests/mounts.mjs covers regions, art names in every mode, speeds, the buffalo's shrug, the steady yak, the black horse's home, and the camel and the heat.

## Stairs that show their way (2026-12-25)

The user asked for Classic's stairs to face the way Modern and Ultra's do, a black frame on every stair down, a
real stair mark in Blocky, and a better Modern/Ultra stair up.

- **Classic:** a vault's stair to its cellar now uses the stair-down art (steps sinking into a black pit), and the
  cellar's stair back up uses the stair-up art (rising steps, an arrowhead), chosen by the room's kind in
  `Room.draw` (`dstairs` → `fup` in a cellar, `fdown` elsewhere, cave warp stairs included). Every stair down is
  framed in black: the land's steps keep their region's stone inside a black box (a `stairs` palette role on each
  region and ruin palette); cave and ruin stairs get the vault's `stepsUp`/`stepsDown`/`pit` roles. The graveyard's
  mist greys the frame a little.
- **Blocky:** `B.stairDir(kind, room)` (1 up, -1 down). A stair down is a black block with three light grey steps
  narrowing toward the bottom; a stair up a white block with three dark grey steps narrowing toward the top. Hidden
  stairs (under a bush or grave) stay hidden.
- **Modern/Ultra stair up** (`stepsUp` in 33_hd_rooms.js): a flight rising away between dark stone walls that
  close in toward the top, five lit treads over shaded risers brightening upward, a warm lit opening at the head
  with a small chevron, a soft shadow below. The stair down is unchanged.
- Preview: `tests/out/_stairprev.mjs [tag]` (every stair kind in all four modes → tests/out/stairs/).

## Trample only on the move; a quiet opening screen (2026-12-25)

The user saw a standing horse knock back a foe that walked into it, and asked for no animals on the opening screen.

- **Trample:** only when the animal is moving, and only a foe ahead of it (`MT.ahead`: the foe's centre is not behind
  the hero's facing). A foe that walks into a standing mount, or catches it from behind, touches the rider like
  any hit: the animal is spooked (thrown off, half the hit; the elk and the water buffalo shrug off the first).
- **Opening screen:** `CR.opening(room)`: no wild animals on the screen a quest starts on, neither on arrival nor
  wandering in after its foes fall. Its neighbours are unchanged.
- Tests: mounts.mjs gains two (standing, from behind and walking into a foe; nothing on the opening screen in 12
  seeds, even after a clear).

## The sideways-phone HUD in icons (2026-12-25)

The user saw "K0 B0" in the top right on a phone held sideways. The compact HUD (`Gm.drawCompactHud`) now uses the
full HUD's icons: hearts and a shell with its count top left; bombs top right, with a vault's keys before them (keys
are hidden outside vaults, where they always read 0); each side on a faint dark backing. The arrow or pod count and
the blade oil sit in a small panel under the bombs, rows at `Gm.COMPACT_Y` (the oil moves up when there is no ammo
row). Preview: `tests/out/_hudland.mjs [tag]` → tests/out/hud/.

## The touch pad never stays stuck (2026-12-25)

The user found the touch pad sometimes locked up. Cause: a finger's lift the browser never reported (a notification,
a system swipe, the page losing focus) left `touchState.dpad` set, and a new touch on the pad was ignored while it
was. Now (10_input.js, `I.resetTouch`): the first finger on the screen (`isPrimary`) lets go of anything still held;
a new touch on the pad takes it over from a held one, and a new press of a button replaces a held press of the same
button; every finger lifted (`touchend`/`touchcancel` with no touches left) and `I.clear` (focus lost, page hidden,
a dialog) let go of everything. browser.mjs: a pad stuck on right and A recovers on a new touch and lets go on lift.

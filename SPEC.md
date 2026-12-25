# Hero of the Hollow Isles — Build Estimate & Model-Ready Spec

Dec 6, 2026 · Curtis Ruppe

## Summary

Plan on **8 build phases over 3–5 weeks**, roughly **30–50 hours of your time** spent prompting, playtesting and reporting bugs. Use **Claude Opus 5.5** as the main builder, and switch to **Claude Sonnet 5.5** for bulk data work like screen maps, enemy tables and dialogue.

- **What it is:** an original top-down action-adventure (working title *Hero of the Hollow Isles*). It has the same structure and feel as the 1986 NES classic, but its own world, names, art, maps and music.
- **Format:** one self-contained **HTML file with JavaScript and Canvas**, published as an artifact. It plays in a phone browser with touch controls and on desktop with a keyboard or gamepad.
- **Python:** not needed. A phone can't run Python in the browser. The quest checker and randomizer solver are written in JavaScript so they can run inside the game. They're also exported as a Node test script that runs during development.
- **Size:** the code is about 6,000–9,000 lines of JavaScript, and the quest data adds about 1–2 MB. No single model reply can produce all of that, so it's built in phases. Each phase starts from this spec plus the current file.
- **Biggest risks:** the randomizer must always produce a quest that can be finished, and touch controls must feel tight. Both get their own phase and automated tests.

| Model | Use it for | Why |
| --- | --- | --- |
| Claude Opus 5.5 | Engine, combat, collision, save system, randomizer logic | Strongest at long, interlocking code that has to stay consistent across phases |
| Claude Sonnet 5.5 | Screen data, enemy and item tables, text, sprite strings, small fixes | Faster and cheaper for high-volume, low-risk content once the formats are fixed |
| Claude Fable 5.2 | Optional: one review pass of the randomizer solver if seeds still fail | Top tier. Worth it only for a stubborn logic bug, not for routine building |
| Claude Haiku 5.5 | Not recommended | Too likely to break invariants in a large codebase |

## IP guardrails

Copy the game's systems and feel, which are generally not protected. Don't copy its expression: names, art, music, text or exact maps. This is a practical guide, not legal advice.

| Keep (mechanics and structure) | Replace with original content |
| --- | --- |
| Top-down view with flip-screen scrolling, 16×11 tile screens | Any Nintendo names: the hero, the princess, the villain, the realm, the item and enemy names |
| A 32×16 overworld grid (doubled from the classic 16×8, user decision) plus 9 dungeons, each holding one shard of a relic | Sprites, tiles, title screen, HUD art and font. Draw new pixel art in your own palette |
| Hearts, rupee-style currency, keys, bombs, a sword in 3 upgrades | Music and sound effects. Compose new chiptune melodies |
| Hidden caves, bombable walls, burnable bushes, pushable blocks | Exact overworld and dungeon layouts. Use original maps with similar density and pacing |
| A harder second quest that remixes the world | All dialogue, including the famous lines. Write new ones |
| Item-gated progression (raft, ladder, whistle-style warp) | Logos and trade dress, including the gold cartridge look |

Tell the model this in every prompt: *"Original names, art, maps, music and text only. No asset, name or layout may be copied from any existing game."*

## Tech architecture

The game ships as one `index.html` with plain ES2020 JavaScript and no frameworks or external assets. It draws to a 256×240 internal canvas at 60 fps with a fixed timestep, then scales up by an integer factor with nearest-neighbour filtering.

- **Rendering:** Canvas 2D. Sprites are 16×16 strings of palette indices that get cached to offscreen canvases.
- **Audio:** music and sound effects are stored as note data and follow the graphics mode. Classic plays them on a Web Audio synth that emulates 2 pulse channels, 1 triangle and 1 noise; Modern on a warmer synth band; Ultra on recorded orchestral instruments (VS Chamber Orchestra 2 Community Edition, CC0), packed into the file as 4-bit ADPCM. The compositions are original.
- **Saves:** 3 save slots in `localStorage`, wrapped in try/catch. Each slot can be exported and imported as a code string, because some phone browsers clear storage.
- **Determinism:** one seeded PRNG (mulberry32). The same seed always produces the same Custom Quest.
- **Development:** the source is split into modules while building, then inlined into one file for publishing. During development, a Node script (`tests/run.mjs`) runs the quest checker on all three quests and on 1,000 random seeds.

| Module | Responsibility | Rough lines |
| --- | --- | --- |
| `core` | Game loop, state machine (title, play, menu, transition, game over), PRNG | 400 |
| `input` | Keyboard, touch, gamepad mapped to one virtual pad | 450 |
| `render` | Tiles, sprites, palettes, HUD, screen scroll, effects | 900 |
| `world` | Screen and tile data, collision, secrets, warps, cave interiors | 900 |
| `entities` | Player, 25+ enemy types, 9 bosses, projectiles, pickups | 2,200 |
| `items` | Inventory, the item use system, shops, upgrades | 600 |
| `audio` | Synth, music sequencer, sound effects | 500 |
| `quests` | Data for Quests 1 and 2, plus the shared logic graph format | 600 + data |
| `randomizer` | Custom Quest generator and solver | 1,200 |
| `ui` | Menus, inventory screen, map, options, save codes | 700 |

## Core gameplay

The base game should feel like the NES original: grid-snapped movement in 4 directions, one sword thrust, knockback, and a screen that scrolls when you reach an edge.

**Player**

- Moves in 4 directions at 1.5 px per frame and snaps to a half-tile grid when turning, like the original. Gets 32 frames of invincibility after a hit.
- Starts with 3 hearts and can reach 16. Picks up heart containers, quarter-heart fragments (Custom Quest only), and fairies.
- A full-health sword beam fires when hearts are full. There are 3 sword tiers, with damage 1, 2 and 4.
- Has an A slot for the sword and a B slot for the selected item. A third slot (C) is optional for jump and other extras.

**Items (original names, classic roles)**

- Combat: boomerang in 2 tiers, bow with 2 arrow tiers, bombs, a wand that fires magic, a candle in 2 tiers.
- Movement: raft, ladder, a warp instrument, a dungeon-door key that opens every door, and a power bracelet for pushing heavy blocks.
- Defense: a shield in 2 tiers and armor rings in 2 tiers that halve damage, then halve it again.
- Other: a potion in 2 doses, a dungeon map, a dungeon compass, a bait item, and a letter that unlocks potion shops.

**Overworld:** a 32×16 grid of screens, each 16×11 tiles (16×8 until Phase 9 doubled it, so the vaults can lie under the map). It has about 40 hidden caves: shops, gamblers, heart-container rooms, hint givers, warp stairs and money-making rooms. Enemies respawn when you re-enter a screen.

**Dungeons:** 9, each built from 8×8 room grids. Rooms can contain locked doors, bombable walls, shutters that open when every enemy is defeated, push-block puzzles and underground item passages. Each dungeon has 1 major item, 1 boss and 1 relic shard. Dungeon 9 needs all 8 shards to enter.

**Enemies:** about 25 original types that cover the classic roles: rock-spitters, charging armored foot soldiers, burrowing sand creatures, bats, ghosts that summon more ghosts, wall hands, and shield-bearers that block from the front. Each type has a weak and a strong colour variant. There are 9 bosses, with some reused in harder forms.

**HUD:** a separate band above the play area shows a minimap, currency, keys, bombs, the B and A slots, and hearts. Pausing opens a full inventory screen.

## Quests

All three quests share one data format: a **logic graph** of regions joined by edges, where each edge lists the items it requires. Example: `{from:'lake-east', to:'isle-cave', needs:['raft']}`. The same solver checks the hand-made quests and every random seed, so any quest that loads can be finished.

**First Quest:** a hand-designed original world. It follows the classic pacing: an open start, a sword cave on the first screen, dungeons 1–3 reachable early, the raft and ladder opening the east, and the warp instrument revealing dungeon 7.

**Second Quest:** unlocks after finishing Quest 1, or when you start a save file under a special name of your choice. It uses the same overworld terrain with these changes:

- Every dungeon is new, in a new location, with harder room layouts.
- Secrets move: caves sit behind different bushes, walls and blocks, and some dungeon walls can be walked through.
- Stronger enemy variants appear earlier and drop more damage.
- Some items move, such as the major item that opens the final dungeon.
- The side quests come back in new places, with new people giving the errands.

Quest 2 is hand-placed like Quest 1 (`src/66_q2.js`, `src/67_vaults_q2.js`). Neither quest is ever shuffled; only Custom Quest randomizes.

**Custom Quest (randomizer):** a setup screen with a seed field and toggles. It uses **assumed fill**: place progression items one at a time, each into a location that is reachable assuming all items not yet placed are owned. Then the solver replays from an empty inventory. If the replay fails, the seed is re-rolled, up to 50 tries.

| Setting | Options | Default |
| --- | --- | --- |
| Item shuffle | Major items only, plus heart containers, or everything including shop stock | Major plus hearts |
| Dungeon entrances | Vanilla or shuffled among the 9 sites | Shuffled |
| Dungeon layouts | Quest 1 rooms, Quest 2 rooms, a mix, or generated from the room templates | Generated |
| Overworld secrets | Vanilla or shuffled among eligible bushes, walls and blocks | Shuffled |
| Enemies | Vanilla or shuffled by difficulty tier per region | Shuffled |
| Starting kit | None, sword only, or a random non-progression item | Sword only |
| Logic | Standard, or glitch-free but harder (dark rooms without a light, fewer hints) | Standard |
| Shards for the final dungeon | 1 to 8 | 8 |

Custom Quest rules:

- A seed plus a settings string fully defines the quest, so it can be shared as a short code.
- The game can export a spoiler log that lists where everything is and one valid route to the end.
- Hint caves give true, generated hints such as *"the bow sleeps in the northern dungeon"*.
- Soft-lock guards: a key can never be locked behind the door it opens, and at least one money room is reachable before any shop item the logic requires.

## Extra features

There is one rule set: every extra is in every game. The new gear comes from **side quests** (errand chains, an optional vault, side games), and side quests are never critical. They only make life easier. The plan and the agreed decisions are in `PLAN_SIDE_QUESTS.md`.

**The side-quest rule** (checked by the solver, `L.check`, for every quest including Custom Quest):

1. The ending is reachable with no side items at all.
2. Every side reward is reachable.
3. A side item may open a shortcut, never the only way.

Side items: Spring Feather, Grapple Claw, Dash Boots, Grip and Titan Gloves, Seal Fins, Storm Lantern, Lore Lens, the spin attack and the bigger quivers. Nothing is behind a pay wall except the first ring; the stronger ring is in the final vault. Comfort features (quick swap, autosave, 8-way movement, on-screen map, hold to attack) are Options, switchable at any time.

**Errands:** short chains of people in caves (the one who asks, a helper, then the reward). Hand-off tokens are carried between them like the healer's letter, and the Field Notes ERRANDS tab tracks each chain. Quest 1 has five: Spring Feather, Grip Gloves, Seal Fins, Storm Lantern and the Tide Whirl (spin attack). **Optional vault:** the Sunken Forge holds the Grapple Claw; the rooms past it need the claw, and its guardian pays shells, not a heartstone. **Side games:** a host takes an entry fee, then a short timed run in an arena behind the cave. The footrace gives the Dash Boots and a heartstone, the archery range the bigger quivers (50, 99), the blast course two bigger pod bags (12, 16) and a heartstone. Later wins pay shells.

| Feature | Inspired by | How it works | Effect on logic |
| --- | --- | --- | --- |
| Jump (Spring Feather) | Later handheld entries | Hop for 24 frames and clear 1 tile of water, a pit or a low hazard. Projectiles pass under you mid-air | New edges with `needs:['feather']`. Ladder spots become either-or |
| Grapple Claw | 16-bit and handheld entries | Fires 4 tiles, pulls you to posts and chests, stuns small enemies | Crosses 2–4 tile gaps |
| Dash Boots | 16-bit entry | Hold to charge, then run in a straight line. Breaks cracked rocks, knocks items off trees | Opens rock-blocked paths |
| Lift and throw | 16-bit entry | Pick up bushes, pots and light rocks, then throw them for damage | A glove tier gates heavy rocks |
| Swim (Flippers) | Later entries | Swim in deep water, but you can't use items while swimming | Alternative to the raft on some edges |
| Spin attack | 16-bit entry | Hold the sword to charge, release to hit everything around you | Combat only. The Tide Whirl, a side reward from a swordmaster's errand |
| Diagonal movement | 16-bit entry | 8-direction movement with no grid snap | None. An option |
| Dark rooms and lantern | Several entries | Dark rooms show a small circle of light around the hero. A flame lights one room; the Storm Lantern lights every dark room | Never required |
| Floor hazards | Many top-down games | Ice, conveyor belts, holes that drop you to a lower floor, crystal switches that toggle blocks | Room-template content |
| Counted arrows | Later entries | The quiver starts at 30. Shops sell bundles, archers drop arrows. Side games raise it to 50 and 99 | An arrow source is reachable before every arrow gate |

There are no heart pieces: hearts come as whole heartstones, 16 at most (3 to start, 8 from vault guardians, 5 from caves and side games).

**Quality-of-life options:** a quick item swap button, an optional on-screen map, adjustable game speed (75%, 100%), a hold-to-attack option, 8-way movement and a colour-blind palette. Autosave on entering a cave or vault is on by default and can be turned off.

## Controls

Phones are the main target, but every input maps to the same virtual pad (up, down, left, right, A, B, C, Start, Select), so the game logic never knows which device is in use.

**Phone, portrait (default, letterbox):** the screen is split into stacked bands, so nothing covers the play area. From top to bottom:

1. The HUD band: minimap, hearts, currency, keys, bombs and item slots.
2. The play area, scaled to the full width.
3. A message band for dialogue, shop text and hints.
4. The controller surface: a floating D-pad on the left, A, B and C buttons on the right, and Start and Select as small pills.

- The D-pad is relative: wherever your thumb lands becomes its centre, with a dead zone of about 12 px.
- Buttons are at least 56 px, with optional haptic feedback through `navigator.vibrate`.
- Use the `touch-action: none` CSS rule, disable double-tap zoom, and handle multi-touch so you can move and attack at once.
- Swipe from the HUD to open the inventory. A screen wake lock keeps the phone from sleeping while playing.

**Phone, landscape:** the top HUD band is removed so the play area can scale up. A compact HUD with hearts, keys and bombs overlays the top edge of the play area. The bottom band stays as the controller surface. The game can be installed as a web app, with a manifest, for fullscreen play.

**Desktop:** the controller surface is hidden, and the keyboard, mouse or a gamepad does the controlling. The HUD band stays above the play area and the message band below it.

**Keyboard defaults (all remappable):**

| Action | Keys |
| --- | --- |
| Move | Arrow keys or W A S D |
| A (sword) | X or J |
| B (item) | Z or K |
| C (jump or extra) | C or L |
| Start (inventory) | Enter |
| Select (map) | Shift or Tab |

**Gamepad:** standard mapping through the Gamepad API. It works with phone Bluetooth controllers too.

## Build plan and estimate

The build takes 8 phases and 30–50 hours of your time. Hours cover prompting, playtesting and bug reports, not model generation time. Each phase ends with a playable file.

| # | Phase | Model | Deliverable you can play | Your hours |
| --- | --- | --- | --- | --- |
| 1 | Engine skeleton | Opus 5.5 | Loop, scaling, input on all devices, one test screen, screen scrolling | 3–5 |
| 2 | Player and combat | Opus 5.5 | Movement, sword, knockback, 8 enemy types, a 4×4 overworld region | 4–6 |
| 3 | Items and economy | Opus 5.5 | Inventory, HUD, caves, shops, 3 save slots, save codes | 4–6 |
| 4 | Dungeon system | Opus 5.5 | Room template format, doors, keys, puzzles, 3 bosses, 1 full dungeon | 4–7 |
| 5 | First Quest content | Sonnet 5.5 for data, Opus 5.5 for bosses | Full 16×8 overworld, 9 dungeons, all enemies and bosses, ending | 5–8 |
| 6 | Audio and polish | Sonnet 5.5 | Synth, original music and sound effects, title screen, touch tuning | 3–5 |
| 7 | Second Quest and extras | Opus 5.5 | Quest 2 data, the extra features from the table above | 3–6 |
| 8 | Custom Quest | Opus 5.5, optional Fable 5.2 review | Randomizer, solver, setup screen, spoiler log, 1,000-seed test | 4–7 |

**How to prompt each phase:**

1. Start a fresh conversation for each phase. Attach this spec and the current `index.html`.
2. Open with: *"Implement Phase N of the attached spec. Keep every existing feature working. Return complete replacements for each module you change, and update the CHANGELOG comment at the top of the file."*
3. Ask for the artifact to be republished, then play it on your phone the same day.
4. Report bugs as *what you did, what you expected, what happened*. Give screen coordinates if you can, using the debug overlay from Phase 1.
5. Before moving on, ask the model to run the quest checker and to list any spec item from this phase that's still missing.

**Tip:** Phases 5 and 8 go faster in Claude Code. It can keep the modules as separate files, run the Node test script itself and inline everything at the end.

## Autonomous build

Claude Code can build the whole game on its own, testing and fixing its own work, and stop only at 4 playtest checkpoints. That cuts your time to about **5–10 hours**. The phases and models stay the same as in the table above. What changes is that automated tests replace most of your bug reports.

**Where it runs:** on your laptop, in Claude Code with Remote Control. The work happens on the laptop, and you watch, approve and answer checkpoints from the Claude phone app. The laptop has to stay on and awake during long runs.

- **Phone testing:** Claude pushes each build to a GitHub repo with GitHub Pages turned on, so the latest version is always at one URL on your phone. Pages on a private repo needs a paid GitHub plan.
- **Cloud alternative:** Claude Code on the web runs in Anthropic's cloud from the same repo, so the laptop can be off. It's a fallback if keeping the laptop awake is a problem.

**One-time setup (about 30 minutes):**

1. Create an empty folder and an empty GitHub repo for it.
2. Save this doc into the folder as `SPEC.md`. You can export it from the doc's menu.
3. Start Claude Code in that folder. With Remote Control on by default, the session shows up in the Claude app.
4. Paste the kickoff prompt below. Claude handles the rest of the setup: git, Node, Playwright, the project rules file and GitHub Pages.

**Self-testing harness (Claude builds this in Phase 1):**

| Test | What it checks | Runs |
| --- | --- | --- |
| Unit tests (Node) | Collision, damage, inventory, save codes, PRNG determinism | Every change |
| Quest solver | Quests 1 and 2 can be finished, and 1,000 Custom Quest seeds pass | Every change to world or quest data |
| Route bot | Follows the solver's route screen by screen and enters every dungeon and cave, with no crash or soft-lock | End of each phase |
| Headless browser (Playwright) | Loads the game at phone and desktop sizes, plays scripted inputs, fails on any console error | End of each phase |
| Screenshot review | Claude saves screenshots of each new screen, then looks at them for clipped HUD, wrong tiles or offscreen sprites | End of each phase |
| Frame budget | Average update plus render time under 8 ms per frame, with 4× CPU throttling | End of each phase |

**Your 4 checkpoints:**

1. **After Phase 2:** movement and sword feel on your phone. This is the most important one, so be picky.
2. **After Phase 5:** play the first two dungeons of Quest 1. Note anything that's too hard, too easy or confusing.
3. **After Phase 7:** try each side-quest feature once.
4. **After Phase 8:** play one Custom Quest seed for 20 minutes, then sign off.

At each checkpoint, reply with short notes or just *"looks good, continue"*. If you don't reply within a day, Claude carries on, notes what it assumed, and you can correct it later.

**Kickoff prompt (paste into Claude Code):**

```
Read SPEC.md. Build the whole game it describes, Phases 1 to 8, working autonomously.

Setup first: initialise a local git repo (no remote) and set up a local web server on
port 8080 that my phone can reach over Wi-Fi, install Node and Playwright locally,
create CLAUDE.md holding the IP guardrails and acceptance criteria from the spec, and
add a .claude/settings.json that pre-approves node, npm, npx, playwright and git
commands in this folder only.

Rules for every phase:
- Build the self-testing harness from the spec in Phase 1 and extend it each phase.
- Don't move to the next phase until all tests pass and you have reviewed screenshots.
- Commit after each working step. Push and update Pages at the end of each phase.
- Keep a PROGRESS.md log: what was done, decisions made, known issues.
- Original names, art, maps, music and text only. Copy nothing from any existing game.
- Only stop for me at the 4 checkpoints in the spec. Message me the Pages URL and
  what to test. If I haven't replied after a day, continue and log your assumptions.
- If you are blocked for any other reason, try two different approaches before asking.
```

## Acceptance criteria

The game is done when every box below is ticked on a real phone and on a desktop browser.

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

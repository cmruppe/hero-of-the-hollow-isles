# Plan: the road ahead (after M2)

Status: **planned 2026-12-22, not started.** Each phase waits for the user's go, with a checkpoint after each. Art and music changes get previews in all four graphics modes (Classic, Modern, Ultra, Blocky) before tests are run.

The order (the user, 2026-12-22):

1. **E4:** the element gates in Quest 2 and Custom Quest (already planned in `PLAN_ELEMENTS.md`).
2. **E5:** the rest of the weather (#11): fog that hides foes, and rain that fills basins.
3. **F1:** wisps in bottles (from #3; added 2026-12-22): the existing wisp, catchable in a bottle, revives the hero when they fall and cures statuses.
4. **V1–V3:** a mini-boss and big key in every vault (#6), and vaults with more than one floor (#7).
5. **R1:** ruins (#8).
6. **H1:** tunes learned on the horn (#9).
7. **T1:** ferries and caravans (#12).
8. **B1:** a boss rush and a timer (#19).

The numbers (#6 and so on) are from the list of 19 ideas (2026-12-19).

## Rules for every phase
- **Quest 1 stays hand-placed and never shuffled.** New things in Quest 1 are placed by hand; Custom Quest places them from the seed.
- **The solver checks everything:** the ending must stay reachable with no side items, every side reward must stay reachable, and 1,000 Custom Quest seeds must pass with no more than 50 re-rolls.
- **Weather never blocks the way.**
- **Old saves keep working.** Each phase converts what it changes.
- **Custom Quest codes are not versioned** (decided 2026-12-22). A phase that changes what a seed generates simply changes it: an old code makes whatever the new version makes. There is nothing to build for this.
- **Size:** the game file is 3.93 MB of the 5 MB limit. New art and music are budgeted per phase (below), and the build fails a phase that goes over.

## E4: element gates (Quest 2 and Custom Quest)
*Size: M. About 0.03 MB.*

Four gates:

| Gate | Opened by |
| --- | --- |
| Thorn wall | fire burns it; poison wilts it |
| Frozen channel | frost freezes a marked channel into a crossing that holds while the hero is on or near it |
| Dead gate | a shock arrow or pod hits its conduit from across a gap |
| Braziers | lit with fire (arrows, the boomerang, an oiled blade) to open a door |

Each gate needs at most 3 shots. Shops never run out, so a gate is never a dead end.

- **E4a: the gates.** Their tiles, behaviour and look in all four modes, and the first-time message. Still previews before tests. **Done 2026-12-22** (see `PROGRESS.md`).
- **E4b: Quest 2.** About 8–12 gates placed by hand on the overworld and in vaults. The solver counts an element as available once the hero has the bow (or the satchel, for a pod) and can reach a town that sells it. The route bot walks Quest 2 with them. **Done 2026-12-22:** 12 gates (6 on the land, 3 before caves, 3 in vaults); the solver counts arrows only (the bow), not pods.
- **E4c: Custom Quest.** Gates placed with the rest of the logic, named in hints and the spoiler log. The 1,000-seed run must pass. **Done 2026-12-22:** 12 gates per seed, 1,000 seeds pass (max 3 tries). E4 is complete.

**Decided:** gates go both on the overworld and inside vaults, and a gate may guard a major item as well as the way to places.

## E5: fog and basins (the rest of #11)
**E5a (fog) and E5b (rain basins) done 2026-12-22; E5 is complete.** Decided: fog hides foes only (Q3); basins do both, one thing each (Q4); no lake vault mist pockets.
*Size: S–M. About 0.02 MB.*

- **Fog:**
  - **Where:** the graveyard always has fog, thicker in its storms; the swamp has light fog; the lake gets mist in its storms.
  - **Foes:** a foe farther than about 3 tiles fades out and can't be seen.
  - **The Lore Lens** outlines hidden foes through the fog.
  - **The look:** Ultra has fog already; Classic, Modern and Blocky get a dithered overlay.
  - **Music:** the fog already muffles it (M2b).
- **Basins:** dry stone basins in rainy regions fill during a storm and drain a while after.
  - A full basin is a place to fill a bottle with water.
  - It can also be side content: it floats a sunken chest up, or lets a plant grow into a ladder to a ledge.
  - Never required, because weather never blocks the way. H1 (the rain tune) is the way to fill one on demand.

**Questions:**
3. Should fog hide only foes, or items and doors too?
4. What should a full basin give: a raised chest, a climbable plant, or both?

## F1: wisps in bottles (from #3; decided 2026-12-22; **done 2026-12-22**)
*Size: S. About 0.01 MB.*

The "fairy" is the **wisp** the game already has (a drifting light that foes sometimes drop), made stronger and catchable in a bottle. There is no new creature.

**Three ways a wisp helps:**

| How | Cures | Heals |
| --- | --- | --- |
| A free wisp touches the hero (a drop, or in a hollow) | every status: poison, burning, frozen and stunned | 6 hearts if the hero had any status, else 8 |
| The hero drinks a bottled wisp (B, or from the pause menu) | poison and burning only | 6 hearts if the hero had any status, else 8 |
| A bottled wisp comes out by itself when the hero falls | every status | 6 hearts if the hero had any status, else 8 |

- **Healing** adds that many hearts, capped at the hero's maximum. The cure comes first, so poison never halves a wisp's healing.
- **Frozen or stunned means no items.** A bottled wisp can't be drunk then. Only a free wisp drifting into the hero, or falling, helps.
- **Falling:** a bottled wisp comes out only when the hero falls, never for a status. With two or more bottled, one comes out per fall.
- **Catching:** walking into a free wisp still heals and cures, even with an empty bottle. Using an empty bottle (B) with a wisp within about a tile and a half catches it.
- **Drops:** wisps are rarer, since they are far stronger. Today a defeated foe drops one 2% of the time; this becomes 1%.
- **Wisp hollows:** 3 per quest, each a quiet spot (a cave or a pond-side) where wisps drift.
  - Hand-placed in Quests 1 and 2; Custom Quest places them from the seed.
  - Its wisps come back as foes do, when the hero re-enters the screen.
- **Bottles:** a wisp is a fourth bottle content, alongside empty, water and antidote. The pause menu, the hold-B swap and Field Notes show it.
- **The solver:** wisps are side content and never required. The ending stays reachable without one.
- **Art and sound:** a bottled-wisp icon in all four modes, with previews first, and a chime when one comes out.

## V1–V3: big keys, mini-bosses and floors (#6, #7)
*Size: L. About 0.1–0.15 MB.*

These two rework the same vaults. Each engine is built first, so Quest 1 and Quest 2's vaults are redrawn only once, with both features together.

- **V1: big keys and mini-bosses (the engine).** *Done 2026-12-22: V1a (engine and six champions) and V1b (Cragjaw, Mirewhorl, Lampwing).*
  - About halfway through a vault, a mini-boss holds the **big key**. The big key opens the **big chest** with the vault's major item, and the door to the guardian.
  - The solver and the vault generator place them like keys, on the main path. Custom Quest gets them at once.
  - Old saves mid-vault: if the major item is already taken, the big key counts as found.
- **V2: floors (the engine).** *V2a (engine: stairs, holes, map tabs, solver) and V2b (the water switch: channels, trenches with pontoons, the lever, the solver with the water level) and V2c (Custom Quest: the VAULT FLOORS setting, on by default; floors, holes and water switches in generated vaults) done 2026-12-22.*
  - A vault can go down into basements or up into a tower: stairs, holes you fall through to the floor below, and a switch on one floor that raises or lowers water on another.
  - The map and compass show the floors. Rooms on other floors keep plain keys 16 rows down per floor, so old saves need no conversion.
  - The vault generator learns floors (a setting, on by default).
- **V3: Quest 1 and Quest 2 vaults redrawn by hand** with mini-bosses, big chests and, in the larger vaults, floors. *V3a (Quest 1: floors in vaults 6–9, the Fen Stone water switch; old saves carried over) done 2026-12-22; V3b (Quest 2: floors in vaults 4–9, water switches in the Tideglass, Sandglass and Crown) done 2026-12-22.*
  - **Suggestion:** floors in Quest 1's vaults 6–9 and most of Quest 2's.
  - Original layouts, with the same density and pacing as now.

**Questions:**
5. ~~Mini-bosses in every vault, or only in vaults 4–9?~~ **Decided: every vault, 1–9, in all quests** (2026-12-22).
6. ~~New designs or champions?~~ **Decided: a mix** (2026-12-22). Some vaults get new mini-boss designs (art in four modes, previews first), and the others get champion versions of existing foes (larger, recoloured, with one new move). Which vaults get which is proposed in V1.
   **Decided (2026-12-22):** 3 new designs (Cragjaw, a charging stone beetle; Mirewhorl, a pool eel; Lampwing, a moth that is a dark room's only light) and 6 champions (Kobold Chief, Tusker Chief, Bulwark Captain, Wraith Matron, Gulper Queen, Elder Hexmage). Quest 1: 1 Kobold Chief, 2 Tusker Chief, 3 Cragjaw, 4 Mirewhorl, 5 Bulwark Captain, 6 Wraith Matron, 7 Gulper Queen, 8 Lampwing, 9 Elder Hexmage; Quest 2 reshuffles them (harder variants); Custom Quest deals them by depth. The big chest is the major item's place (the cellar under the push block); the guardian's door gets a gold big-key lock. Quests 1 and 2 get them now by light touch (one mid-path room becomes the mini-boss room), redrawn in V3. Built as **V1a** (the engine and the six champions) then **V1b** (the three new designs).
7. ~~Which vaults get floors?~~ **Decided (2026-12-22):** Quest 1 vaults 6–9 (Graveward crypt, Fen Stone basement with the one water switch, Ember forge and tower, Summit tower to the guardian); Quest 2 vaults 4–9 with about three water switches (V3b).

## R1: ruins (#8)
*Size: M. About 0.06 MB.*

- **What a ruin is:** a small dungeon above ground, of 3–5 rooms, on an empty overworld screen. Each holds one puzzle and a reward, and has no guardian.
- **The engine:** the vault engine, with an outdoor ruined-wall look in all four modes and a short theme of its own in all four sound modes.
- **Puzzles** use what exists: blocks, switches, elements, gates and floors.
- **Placement:** about one per region (6–8 per quest), placed by hand in Quests 1 and 2 and from the seed in Custom Quest. They are side content, checked by the solver.

**Questions:**
8. ~~How many ruins?~~ **Decided (2026-12-22):** 6 per quest (Quests 1 and 2 and every Custom Quest seed).
9. ~~What rewards?~~ **Decided (2026-12-22):** a mix. Per quest: 2 heart pieces, 2 warden ore, 1 card, and 1 bottle refill or cache of elemental ammo.

**Steps:** ~~R1a the engine, the ruin look in all four modes and its theme (previews first)~~ **done 2026-12-22**; ~~R1b Quest 1's six ruins~~ **done 2026-12-23** (Quest 1 has no heart pieces, so its ruins give a whole heartstone and a second supply cache in place of the two pieces; decided 2026-12-23); ~~R1c Quest 2's and Custom Quest's~~ **done 2026-12-23** (Custom Quest: six of the twelve drawn ruins by seed, from their own rng).

## H1: tunes learned on the horn (#9)
*Size: M. About 0.02 MB.*

- **How you choose a tune:** the horn learns short tunes from people and stone tablets. Holding B with the horn opens a ring of the tunes learned, like the arrow ring.
- **The tunes** (each melody original, in all four sound modes):

| Tune | What it does |
| --- | --- |
| Homeward | Today's horn: it warps between finished vaults, and still reveals the stone-circle vault |
| Rain | Calls a storm on this region now. It fills basins (E5) and puts out burning ground |
| Waking | Wakes sleeping statues: they step aside, or point the way to a secret |
| Calm | Ends a storm early |

**Questions:**
10. Should tunes stay side content, or can they gate the way in Quest 2 and Custom Quest (as elements now do)?
11. Are these four tunes right?

**Answers (the user, 2026-12-23):** side content; the four tunes as listed. Rain works anywhere (in a dry region it brings a downpour that washes out sand and embers and fizzles fire; in a rainy one it brings the region's own storm).

**Steps:** ~~H1a the tunes and the ring~~; ~~H1b the effects and the sleeping watchers~~; ~~H1c the teachers, the Waking tune and three watcher caves per quest~~ **done 2026-12-23**. The stone tablet became notes carved in a ruin's hall, taken as a pickup (no new art); a watcher cave's mouth is two wide, with a watcher before each half.

## T1: ferries and caravans (#12)
*Size: S. About 0.01 MB.*

- **The routes:** once you've visited a town, you can pay to travel between the towns you've visited.
  - Saltmere's ferry leaves from its dock.
  - Cragwell and Palmrest each have a caravan post.
- **The solver:** it treats travel as adding no new reach, because you can only travel to places you've already been. So no gate can ever be skipped.
- **Shells:** it gives shells another use.

**Questions:**
12. Prices: about 20–40 shells a trip?
13. Towns only, or other stops too (the lake islands, a desert oasis)?

**Answers (the user, 2026-12-23):** 20 shells near, 30 far (Saltmere to Palmrest); the three towns only.

**Done 2026-12-23.** The ferry at a new slip below Saltmere's raft dock; mule and camel caravans by Cragwell's inn and Palmrest's oasis. The box lists only towns walked into.

## B1: boss rush and timer (#19)
*Size: S. About 0.01 MB.*

- **The rush:** after the ending, a cave opens where you fight all 9 vault guardians back to back.
  - Hearts refill only at a rest point every third fight.
  - Your best time is saved with the game, and beating it gives a card.
- **The timer:** an optional play-time display on the HUD, with the finish time shown on the save file.

**Questions:**
14. Should the wardens be in the rush too (14 fights instead of 9), or have a second, longer rush?
15. Should Quest 2's guardians get their own rush?

**Answers (the user, 2026-12-23):** two rushes per quest (the nine guardians; then a Grand Rush with the five wardens, 14 fights); Quest 1 and Quest 2 only; a menu option for the whole game, unlocked by the win, not a place in the world; new champion cards. Records: before the first clear a fall counts (most foes beaten, then the fastest time to the last of them); after a clear only clears count.

**Done 2026-12-23.**

## Parked (kept, not planned)
These stay on the list but are unlikely for this game (the user, 2026-12-22):
- the fury meter (#4)
- day and night (#10)
- inn cooking (#15)
- a jukebox at the inn (#16)
- achievements with a trophy house (#18)
- inn meals in bottles (the wisp in a bottle is planned, F1)

## M3: riding horses, deer and elk (#13, planned and done 2026-12-24)
Unparked by the user on 2026-12-24 and built on the critters (86_critters.js). Never needed for anything. Walls stop the rider exactly as they stop the hero on foot, so riding reaches nothing new. The animals keep their own dice, so the solver and route bot are unchanged. Riding is not saved.

Decisions (the user, 2026-12-24):
- **Getting on:** pet a horse, deer or elk with A; while its hearts show, A again climbs on. No item is needed.
- **While riding:** trampling is the only attack. A climbs off (or talks to a person in reach). B items are off.
- **Spooked by enemy fire:** the hero takes half the damage (rounded down, at least a quarter heart) and is thrown off.
- **Art:** four directions. Front, back and side views of each animal with the hero on top, in all four modes.

The plan:
- **Where:** the overworld only, towns included. Horses, deer and elk never go into vaults, homes, shops, inns, caves, ruins or anything else behind a door (the user, 2026-12-24). At every door, stair, ladder, raft and the water's edge the hero climbs off; the animal waits on that screen and is there when the hero comes back out.
- **The animals:**

  | Animal | Speed | Trample | Home regions | Away from home |
  | --- | --- | --- | --- | --- |
  | Horse | about 1.8x walking | 1 damage | meadow | about 60 s |
  | Deer | 1.6x | 1 damage | forest, meadow | about 40 s; spooks easiest |
  | Elk | 1.4x | 2 damage, antlers | highland, summit | about 90 s; ignores the first shot |

- **Trample:** walking into a foe hits it and knocks it back (each foe has a short cooldown), and the rider takes no touch damage. Wardens can't be trampled: bumping one spooks the animal.
- **Spooked:** enemy fire that reaches the rider, or bumping a warden. The animal rears, throws the hero off beside it and bolts off the nearest edge away from the danger. It walks back in from that edge once every foe on the screen is beaten. If the hero leaves the screen first, it is gone.
- **Far from home:** outside its home regions a hidden timer runs (faster in the desert, volcano and graveyard). At two thirds the animal shows unease: ears back, a sweat drop, slower. At the end it stops, lets the hero down and trots off home for good. Back home, the timer winds back slowly.
- **Steps:**
  1. Art previews in all four modes: the hero riding each animal in four directions, gallop frames, rearing, unease. A hoofbeat sound and a spooked call (original).
  2. Wait for approval.
  3. Behaviour and tests (mounting, trample, spook and half damage, the return after clearing, the home timer, climbing off at doors, unchanged dice, solver and route bot), browser checks in all four modes, docs, commit, artifact.

**Done 2026-12-24.** See PROGRESS.md.

**More mounts (the user, 2026-12-25):** every region but the volcano now has something to ride. The elk is also met on the summit; a black horse belongs to the graveyard; and three new animals: the camel (desert), the yak (summit, highland) and the water buffalo (swamp, lake). No ram: the volcano stays without a mount (the user). Art previews in all four modes were approved before the behaviour was built. See PROGRESS.md.

## Critters (done 2026-12-24)
Cats and dogs in the towns, wild animals by region on quiet screens and after a fight, petted with A; trees show foes through their leaves in Modern and Ultra. See PROGRESS.md.

## Q0: old Custom Quest codes (decided 2026-12-22)
Codes are not versioned. Once the game is finished, old codes have no use, so a code from before a change simply makes whatever the current version makes. There is nothing to build for this.

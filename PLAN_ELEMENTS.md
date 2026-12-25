# Plan: elements and status effects

Status: **E1 (elemental arrows and statuses on foes) done 2026-12-19. E2 (statuses on the hero, bottles and antidotes) done 2026-12-21. E3a (filled pods, the first combos) done 2026-12-21. E3b (the element-catching boomerang, world sources, blade oils) done 2026-12-21. E3c (elements in the world) done 2026-12-21. E3d (weather that affects play) built 2026-12-21.** E3 is complete. Dunecoil (W3) follows E3.

Four elements: **fire, frost, shock and poison.** They come from arrows, blast pods, the boomerang, blade oils and the world itself. Foes take them, and so does the hero.

## Decisions (the user, 2026-12-19)
1. Elemental arrows are **bought in towns** (each town sells its own types) and **dropped by archers**, whose element depends on the area.
2. Choose the arrow (or pod) **in the pause menu, and with a hold-B ring.** Both.
3. The hero can be **poisoned, frozen, stunned and set on fire.** Each wears off on its own; the right counter makes it end sooner (an antidote, shaking free of ice, and so on).
4. Elements are **required in Quest 2 and Custom Quest.** Quest 1 keeps them as side content (Quest 1 stays hand-placed and its progression doesn't change).
5. Ways to deliver elements, all chosen: **filled blast pods, the element-catching boomerang, blade oils, elements in the world, combos, and resistance gear.** (Wand charms dropped.)
6. The town picks stand: Saltmere frost, Cragwell fire and shock, Palmrest poison. Consumable prices go up (see the shell economy in `PLAN_TOWNS_WARDENS.md`); one-off items keep their prices.
7. **Statuses can kill.** No special rule for the last quarter heart.
8. Elements come **after the wardens.**
9. The archer areas and the prices below stand (10 elemental arrows 50, 4 elemental pods 60, an antidote 30).
10. **An antidote needs an empty bottle to hold it,** so bottles come with the elements (see Bottles).
11. **Weather affects play,** built with the elements (see Weather).
12. **Quest 1:** Thornbows stay plain, and elemental arrows come only from town shops. **Quest 2 and Custom Quest:** elemental Thornbows appear by area, alongside Quest 2's stronger foes, and drop their element's arrows. (Proposed after correcting the roster note; to be confirmed.)

## Ammunition
Each type has its own count in the save, which is a few bytes. Old saves load with every elemental count at 0.

| Type | Holds | Sold in (proposal) | Archers that drop it (proposal) |
| --- | --- | --- | --- |
| Plain arrows | 30 (as now) | every town, shop caves | meadow, forest |
| Fire arrows | 10 | Cragwell | volcano |
| Frost arrows | 10 | Saltmere | lake, coast |
| Shock arrows | 10 | Cragwell | highlands, summit |
| Poison arrows | 10 | Palmrest | swamp, desert |
| Fire, frost, shock and poison pods | 4 each | the town that sells the matching arrows (needs the satchel) | not dropped |

- **Elemental Thornbows** (Quest 2 and Custom Quest only): an archer tinted for its area fires that element and drops those arrows. In Quest 1 every Thornbow stays plain.
- **Custom Quest:** which town sells which element is shuffled with the seed, as shop stock is.

## Choosing
- **Pause menu:** the bow's slot opens a row of five arrows, and the satchel's a row of five pods (plain bomb plus four). Confirm to equip, as with other gear.
- **Hold-B ring:** holding B (Ctrl on a keyboard, B zone or button on touch) for about a quarter second, with the bow or satchel equipped, opens a ring of that item's types around the hero. Slide (or press a direction) to pick; let go to equip. A quick tap still fires.
- Types with no ammo are greyed out. The HUD arrow count shows the equipped type's icon and count.

## Elements on foes
- Every foe gets an entry for each element: **weak** (double damage and a longer status), **normal**, **resists** (half, short status) or **immune**. Guardians and wardens take statuses for a shorter time.
- **The Lore Lens** shows a foe's weaknesses. A defeated foe's Field Notes page records them too.

| Element | Status on a foe | Also |
| --- | --- | --- |
| Fire | burns: damage every second for 3 s | burns bushes and dry grass, lights torches and braziers, melts ice |
| Frost | frozen solid for 3 s (a frozen foe can be pushed; it shatters if hit hard) | freezes shallow water into tiles you can walk on, for 6 s |
| Shock | stunned for 2 s; armour stops working while stunned | powers switches and gates from a distance; travels through water |
| Poison | poisoned: damage every 1.5 s for 6 s, foe tinted green | wilts thorn plants. Undead, stone, metal and swamp foes are immune |

## Elements on the hero
Each status wears off on its own. Each has something that makes it worse, and most have a counter that ends it sooner. The status shows on the hero in all four graphics modes, and as a small icon with a time bar by the hearts (one each).

| Status | Caused by | Effect | Wears off | Counter | Made worse by |
| --- | --- | --- | --- | --- | --- |
| Poisoned | poison arrows, bites, gas clouds, swamp pools | a quarter heart every 1.5 s, green tint | 8 s | an antidote ends it; water (swimming, which stains the water green about the hero, or a bottle of water) halves the rest, once | hearts heal half as much |
| On fire | fire arrows, flames, burning grass, embers | a quarter heart per 1.5 s of heat; flames on the hero | 4 s | water only (swimming, or a bottle of water) | moving: walking heats half again as fast, dashing three times |
| Frozen | frost arrows, frost breath, freezing water | can't move or act, ice block around the hero | 3 s | turning and pressing buttons chip the ice away | a foe's hit shatters it for a quarter heart more; more frost sets it back to full |
| Stunned | shock, lightning, a shocked pool | can't move or act, shaking, sparks | 2 s | none | no knockback and no mercy after a blow, only a third of a second between hits; the shock takes a quarter heart in its first half second; in water a shock does double damage |

- **Combining.** One of each kind at a time, never stacked: the same status again sets its time back to full. Different kinds run together (three at most). Fire and frost oppose: one landing on the other halves what is left of the other and does not take hold, though the blow still hurts.
- **Antidote:** sold in town shops for 30, but only into an empty bottle; with no empty bottle the shopkeeper says so. It cures poison only. Drink it from the pause menu, or let it be drunk automatically when poisoned, as the player chooses in options.

## Bottles
- **Four bottles** in each quest, all side items (the ending never needs one). Quest 1: hand-placed, one bought (a Saltmere stall), one an errand reward, one in a vault side room, one from a warden bounty. Quest 2 moves them; Custom Quest shuffles them with the other side items.
- A bottle holds one thing: an antidote, a kelp tonic dose, a meal or a caught fairy (later ideas), or water. **Water** puts out a burn when drunk and thaws a freeze when poured.
- The pause menu shows the bottles in a row; B uses the equipped one. An empty bottle can scoop water from any pool or the sea.
- **The kelp tonic** keeps its own flask as now, so nothing a player owns today changes.
- The solver lists bottles as side locations and checks every one can be reached.

## Weather
The weather each screen already shows in Ultra now changes play in every graphics mode (Classic and Modern get a simple version of the look).
| Weather | Where | Effect |
| --- | --- | --- |
| Rain | graveyard, swamp, storms on the lake | fire arrows fizzle in heavy rain; burning ends sooner; shock spreads through puddles; a basin fills |
| Sandstorm | desert | sight shrinks to a circle around the hero; arrows drift with the wind; Dunecoil burrows faster |
| Wind gusts | summit, coast | gusts push the hero and arrows sideways; boomerang throws curve |
| Snow and cold | summit peaks | frost lasts longer, fire shorter; standing still too long chills (a short slow) |
| Heat and embers | volcano | frost melts fast; standing in embers can set the hero alight |
| Fog and mist | lake, graveyard | foes are hidden until close; the Lore Lens shows them through it |
- **Storms come and go** on a timer per screen, so weather can be waited out; a screen never stays in its worst weather. The first time each kind appears, a short message explains it.
- **No weather blocks the way.** The solver treats it as never required and never fatal.

## Other ways to deliver elements
- **Filled pods.** Fire leaves burning ground for 3 s, frost freezes the water and foes around it, shock stuns everything in its blast, and poison leaves a gas cloud for 4 s that poisons anyone walking into it, the hero included.
- **The element-catching boomerang.** Thrown through a torch it comes back burning, through a frost crystal freezing, past a spark coil shocked, and through bog gas poisonous. It carries the element for one throw and passes it to the first thing it hits. No ammo; a puzzle tool.
- **Blade oils** (Cragwell smith, with tempering). Coat the sword in one element for the next 20 hits. The spin attack spreads it in a circle, and the sword beam carries it.
- **Elements in the world.** Fire spreads through dry grass (and burns out). Shock in water hits everything standing in it. Swamp pools and some bites poison. Frost vents and lake ice chill.
- **Combos** (kept to a few): fire sets a poison cloud ablaze; shocking a frozen foe shatters it for double damage; fire melts frost; shock spreads through water.
- **Resistance.** The warden charms halve one element's damage and status time (see below).

## Required in Quest 2 and Custom Quest
- New gates: a **thorn wall** (fire or poison), a **channel** frozen into a crossing (frost), a **dead gate** powered from across a gap (shock), and **braziers** lit to open a door (fire).
- **The solver:** an element counts as available once the hero has the bow (or satchel, for a pod gate) and can reach a town that sells it. Shops never run out, so a gate is never a dead end: a hero out of ammo walks back and buys more. Each gate needs at most 3 shots.
- **Custom Quest:** gates are placed with the rest of the logic, and every 1,000-seed run must still pass with no more than 50 re-rolls.
- **Quest 1:** shops, archers and statuses all work, but no gate needs an element.

## Phases (a checkpoint after each)
1. **E1 — elements on foes:** the five quivers, the pause-menu row and hold-B ring, town stock, elemental Thornbows, weakness tables, foe statuses, Lore Lens and Field Notes, art and sounds in all three modes.
2. **E2 — statuses on the hero:** the four statuses with counters, bottles and antidotes, the foes and hazards that cause them, resistance gear.
3. **E3 — more ways to deliver them**, in four parts with a checkpoint after each:
   - **E3a:** filled pods (fire ground, frost, shock, gas clouds), choosing them in the menu and the hold-B swap, town stock; combos: fire sets gas ablaze, shock shatters ice, frost puts out burning ground, fire melts frost.
   - **E3b:** the element-catching boomerang and the world sources it catches from (grave lanterns, frost crystals, spark coils, bog vents; braziers, lava, burning ground, a candle's flame and gas clouds too); blade oils at the Cragwell smith (40 shells, 20 strikes).
   - **E3c:** elements in the world: dry grass burns and spreads, shock runs through water, swamp pools poison, frost vents chill, frost freezes water into a crossing for 6 s (arrows, pods, the boomerang, an oiled blade, a vent; only ponds inside one screen whose ice joins no two pieces of land, so never a way past a gate), embers set the hero alight.
   - **E3d:** weather that affects play, in all four modes (src/89_weather.js). Each region runs an 80 s cycle on play time, with a 25 s storm (offset per region). Rain (graveyard, swamp; lake storms): burns go out twice as fast; in a downpour fire arrows fizzle after 1/3 s and shock runs through puddles 36 px round. Sandstorm (desert storms): sight shrinks to a 56 px circle; arrows drift. Wind (highland, summit; harder in storms; lake storms): gusts every 4 s blow east: with or against the hero walking east or west, or drifting them standing still (never beside a door, stairs, an entrance or a dock); arrows and the boomerang are pushed east. Cold (summit): frost x1.5, fire x0.5; 5 s still (3 s in a blizzard) chills, walking x0.6 for 2 s. Heat (volcano): frost x0.5; in storms, embers fall where a shadow shows and set alight what is there. Ultra's particles swell with the storms; Classic, Modern and Blocky draw rain, snow, sand, embers and gust lines. `WX.storm(biome)` is the hook for Dunecoil (W3) and for the weather music (M2).
4. **E4 — required in Quest 2 and Custom Quest:** gates, solver, Custom Quest placement, a 1,000-seed run. **Done 2026-12-22** (E4a–E4c, see PROGRESS.md).

## Resistance (decided 2026-12-19)
Each warden gives its region's resistance charm: Reedmaw poison, Galebeak shock, Brinehorn frost, Cinderback fire. Dunecoil, the last warden, gives the Sun Charm (every status wears off twice as fast) and is weak to combos. See `PLAN_TOWNS_WARDENS.md`.

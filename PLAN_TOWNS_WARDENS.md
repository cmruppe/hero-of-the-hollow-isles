# Plan: towns and wardens

Status: **T1 and T2 (towns) done 2026-12-18. W1 (warden framework with Reedmaw) and W2 (Galebeak, Brinehorn and Cinderback, charms and tempering) done 2026-12-19. W3 (Dunecoil: asleep, its art, its fight, Quest 2 and Custom Quest) done 2026-12-22.** Mockups: `plans/town-classic.png`, `town-modern.png`, `town-ultra.png` and `town-ultra-phone.png`: a real game screen laid out with existing tiles, with the buildings painted over it in each mode's style.

Both features follow the side-quest rule: nothing in a town or a warden fight is needed for the ending, and the solver checks this in every quest. Quest 1 and Quest 2 are hand-placed. Only Custom Quest shuffles.

## Towns

### What a town is
- **Size:** 2 or 3 overworld screens that join up, with no foes. Townsfolk walk set paths, and each has a line to say.
- **Buildings** are new multi-tile stamps on the overworld: a roof, a wall and a door. Walking into the door enters an interior, a room like a cave with its own floor, furniture and lighting. The engine needs no change for this, because a building door works like a cave door.
- **In the plaza:** a well, a notice board, a signpost with the town's name, fences and docks.
- **Music:** a town song, original like the others and arranged for all three sound modes. It's exported to MusicXML with the rest.

### Buildings
| Building | What it does |
| --- | --- |
| Inn | Pay 25 shells: hearts refill and the game saves ("REST UNTIL MORNING?"). |
| Shop | Sells supplies. A town's stock is a little wider than a shop cave's. |
| Smithy | Sword tempering (see below), plus rumours. |
| Notice board | Lists open errands with who asked and where, plus warden bounties. It reads the Field Notes ERRANDS tab, so the two always agree. |
| Homes | 2–3 per town: rumours, which are true hints like the hint caves, and errand people. |

### Where
- **Quest 1 sites (proposed, `plans/town-sites-map.png` and `plans/town-sites-tiles.png`):** every screen is free in both Quest 1 and Quest 2: no cave, vault door, piece, hatch or thin ground, and not over a vault room. Each town's screens are joined by open edges and share one biome.
  - **Saltmere**, 3 screens at 19,10 to 19,12 in the meadow, 9 screens from the start, needing no gear. The middle screen has the dock where the raft sets out east, so the harbour is the raft's launch point. North: inn and homes. Middle: plaza, well, notice board and dock. South: shop and homes.
  - **Cragwell**, 3 screens at 17,6, 18,6 and 18,7 in the highlands, needing no gear but further out. The smithy (tempering) is on the west screen; the inn, plaza and board are in the middle; the shop and homes are south.
  - **Palmrest**, 2 screens at 26,0 and 26,1 in the desert, needing the ladder and the raft (not the bracer: the desert is gated by those). An oasis pool with palms, plus an inn, shop, homes and board.
  - Other choices, if wanted: a meadow site nearer the start (14,9 and 14,10, but with no water), highlands at 11,4 and 12,4, a 3-screen desert corner at 31,0 to 31,2, or an island village on the lake at 24,10 and 25,10 (needs the raft).
- `tools/mapplan.mjs` draws proposed sites with `TOWNS='[...]'`.
- **Shop caves stay.** Town shops are added on top.
- **Quest 2:** the same towns on the same land, but different people, rumours, errands and bounties.
- **Custom Quest:** the towns stay where they are. Shop stock and the bounty board follow the seed.
- **Saves:** only new flags (bounties taken and paid, inn visits), so the world version doesn't change. A screen that becomes a town in Custom Quest changes what the seed generates, so older Custom Quest codes will make a different world, as in earlier phases.

### Art (most of the work)
- **Buildings:** roofs in 4 colours, timber walls, doors, windows, signs, chimneys, the well, the board and fences. Classic needs pixel art in the game palette. Modern and Ultra are painted. Ultra adds chimney smoke, glowing windows and the forge glow.
- **Interiors:** wooden floors, tables and beds for the inn, a counter for the shop, an anvil and forge for the smithy.
- **Townsfolk:** in Modern and Ultra, people are painted on a rig like the hero's (`src/39_hd_folk.js`), with adult proportions, faces, clothes and walk cycles. Eight are drawn so far: sage, merchant, gambler, innkeeper, smith, fisher, elder and child. The cave people use them too. Classic still needs pixel sprites for the new ones.

## Wardens (optional overworld bosses)

### What a warden is
- **The fight:** a big foe that lives on one overworld screen. The edges stay open, so you can flee. A warden you leave heals to full, and it stays on its own screen.
- **Warnings:** the screen gives notice before you step in. A neighbouring screen shows signs such as claw marks, scorched grass or a shed skin, and a townsperson mentions it.
- **During the fight:** a health bar shows above the play area.
- **Bounties:** each warden has a WANTED poster on the notice board. Taking it adds a Field Notes page, and going back after the win pays the bounty.
- **Fallen wardens stay down.** Their screen goes quiet and keeps a mark, such as a bone pile or a cooled crater.

### Quest 1 wardens (original designs)
| Warden | Biome | Reach | Fight |
| --- | --- | --- | --- |
| Reedmaw, a great marsh toad | Swamp | Early, on foot | Its tongue lash pulls you in. It swallows bombs and spits them back; its leaps shake the ground. |
| Dunecoil, a sand wyrm | Desert | Last: only after the other four have fallen | Burrows under the sand, then erupts under you. Hit the head while it is above ground. Elemental combos hurt it most (see below). |
| Galebeak, a storm roc | Summit | Mid, ladder | Wing gusts push you toward the edges. It dives from off screen. Arrows ground it. |
| Brinehorn, a sea serpent | Lake | Raft or fins | Surfaces at random holes along the docks. The claw or arrows hit it; it spits water jets. |
| Cinderback, a lava tortoise | Volcano | Late | Its shell is immune. A bomb flips it, then you strike the belly. It rolls into fire rings. |

- **Quest 2:** the same five, stronger, with new attacks, and some on different screens.
- **Custom Quest:** each warden is placed in its biome by the seed, under the same rules: reachable, and never on a screen with a cave, piece or vault entrance.

### Rewards
Each warden pays a bounty in shells (100–250), adds a trophy to the Field Notes and drops **warden ore** for the smithy. Hearts stay at 16, so wardens don't add hearts in Quest 1.

**Charms** (side items, never logic). One per warden, and you wear one at a time, chosen in the pause menu:
| Charm | From | Effect |
| --- | --- | --- |
| Marsh Charm | Reedmaw | Poison does half damage, and poisoning lasts half as long. |
| Gale Charm | Galebeak | Shock does half damage, and stuns last half as long. |
| Brine Charm | Brinehorn | Frost does half damage, and freezes last half as long. |
| Cinder Charm | Cinderback | Fire does half damage, and burning lasts half as long. |
| Sun Charm | Dunecoil | Every status wears off twice as fast. |

The charms were changed on 2026-12-19 (user): each warden gives its region's resistance, and the Sun Charm comes from Dunecoil. The first plan's effects (a longer flash after a hit, more shells, a faster spin charge, more hearts) are dropped.

### Sword tempering
The smithy in Cragwell tempers whatever blade you carry. Each step needs warden ore and shells. The tiers are side upgrades, and the sword tiers stay the main items the solver uses.
1. **Honed:** +1 damage. One ore, 100 shells.
2. **Keen:** the beam fires with one heart short of full. Two ore, 200 shells.
3. **Tempered:** the beam goes through the first foe it hits. Three ore, 300 shells.

The Field Notes record the steps, and the hero's blade shows them in Modern and Ultra: a brighter edge, then a faint glow.

### Logic
Each warden is a side location that needs whatever reaching its screen needs, plus the gear its fight needs: arrows for Galebeak, bombs for Cinderback. The solver checks that the ending needs no warden, and that every warden and bounty can be reached.

### Art (T1, drawn 2026-12-18; contact sheet `plans/town-art-sheet.png`)
- **Classic** (`src/24_sprites_town.js`): each building is three pixel layers (walls, roof, trim) in their own palettes, put together by `HH.townArt.drawClassic`. Three styles: timber (Saltmere), stone (Cragwell) and adobe (Palmrest, with a striped awning). Each comes as a house, inn (4 tiles wide), shop and smithy (open forge). Also props (well, notice board, signpost, fence, palm, barrel, crate), interior plank and wall tiles, furniture (bed, table, counter, shelf, hearth and fire, anvil, rug) and the five new townsfolk.
- **Modern and Ultra** (`src/39_hd_town.js`): the same set painted into the atlas. `HH.hdtown.want(style, kind, roof, awning, ultra)` paints a building the first time it is needed. Ultra adds warmer window glass and finer shingles.
- Signs hang from the eave over the door.
- In the game since T2.

## Phases (a checkpoint after each)
1. **T1 — map preview:** the town screens on the overworld, then a decision on where they go. Then the building, interior and townsfolk art in all three modes, shown as a contact sheet before it is used.
2. **T2 — towns playable:** buildings, interiors, inn, shop, townsfolk paths and rumours, notice board and town song. Quest 1 first, then Quest 2 and Custom Quest.
3. **W1 — warden framework:** sealed screens, the health bar, posters and bounties, Field Notes pages and solver locations, built with one warden (Reedmaw).
4. **W2 — Galebeak, Brinehorn and Cinderback,** one at a time, each with its art in all three modes, plus charms and tempering. Then the Quest 2 versions and Custom Quest placement.
5. **W3 — Dunecoil,** after the elements' combos (E3).

Each phase adds Node tests (solver, determinism, saves, a bot that fights each warden) and browser screenshots in all three modes, and updates PROGRESS.md and the artifact.

### Dunecoil, the last warden (user, 2026-12-19)
- **Sleeps until the other four fall.** Before then its screen shows only a vast shed skin and a sealed sand hollow, and the WANTED poster says the wyrm hasn't woken. Once the fourth warden falls, a townsperson tells of the ground shaking in the desert.
- **Combos are its weakness.** Plain hits do little. The combos from `PLAN_ELEMENTS.md` hurt it most:
  - **Shatter:** frost freezes the head while it is up; a shock hit then breaks the ice for heavy damage.
  - **Firestorm:** a poison cloud it surfaces into, set alight with fire, burns it for a long time.
  - **Glassing:** fire melts the sand round a hole into glass, so it can't burrow from that hole again.
- **Built last, after E3** (the combos), so its fight can use them. W2 builds the other three wardens.
- **Quest 2 and Custom Quest** keep the rule: Dunecoil wakes only after the other four fall.
- Bounties (100–250) and tempering costs (100, 200, 300) stay as planned after the shell changes (user, 2026-12-19).
- **Logic:** Dunecoil needs the other four wardens, plus the bow and the elements its combos need. The solver checks it can be reached, and that the ending never needs it.

### W3 in parts (2026-12-22), a checkpoint after each
- **W3a — the sleeping wyrm and its art.** The data (`QS.WARDENS.dunecoil`), its lair (Quest 1: 29,3, Quest 2: 30,4; both deep desert screens with nothing else on them), the sleeping lair (a vast shed skin and a sealed sand hollow), the wake rule, the poster that says it hasn't woken, the townsfolk line once the fourth warden falls, and the solver location. Its art in all four modes, shown as a contact sheet before the fight uses it.
- **W3b — the fight.**
  - **Below:** a ripple in the sand hunts the hero (faster in a sandstorm: `WX.storm('desert')`), stops under them, and the ground cracks in a ring. Then it erupts there, which hurts anything on the ring, and leaves a hole.
  - **Up:** the head sways above the hole for about 3 s, spits sand and lunges, then dives back into a hole. Plain hits on the head do 1 damage. Below half health it hunts twice in a row.
  - **Shatter:** frost on the head while it is up freezes it in place; a shock hit then breaks the ice for heavy damage.
  - **Firestorm:** a poison cloud it surfaces into or sways through, set alight, burns it for a long time.
  - **Glassing:** fire on its hole while it is up turns the sand to glass. It can't burrow back from that hole, so it is stranded and thrashing (plain hits do double) until it digs a new way down.
  - Gives the Sun Charm, a bounty of 250 and warden ore; a fight bot, browser screenshots in all four modes.
- **W3c — Quest 2 and Custom Quest.** Quest 2's Dunecoil (faster, a second ripple as a decoy), Custom Quest placement in the desert by the seed, the same wake rule, solver checks on 1,000 seeds.


## Decisions (the user, 2026-12-18)
1. Three towns in Quest 1: Saltmere, Cragwell and Palmrest.
2. Keep every shop cave. Town shops are added.
3. Each warden gives a charm, and you wear one at a time.
4. Warden fights can be fled, because the edges stay open.
5. Sword tempering is in now, using ore from wardens.
6. People in Modern and Ultra must match the hero's art, not look like scaled-up sprites. The folk rig is in, and the cave people use it.

# Plan: one game, with side quests (replaces the Classic/Expanded split)

Status: **approved 2026-12-10.** Phases A to C done. Phase D: Quest 2's side content is done (built with Quest 2, main Phase 7); the Custom Quest part waits for main Phase 8.

## The rule

The main quest needs only main-quest items. Side quests only ever make life easier.

- **Main items:** sword, bow, reed and glass arrows, bracer, horn, raft, ladder, the 9 shards.
- **Side items:** everything else: the new gear, bigger quivers and pod bags, extra heartstones and the spin attack.
- **Bought items:** basic supplies (shields, candle, bait, arrows, pods), the first ring and tonic (once you have the letter).
- **The stronger ring** stays in the final vault.

The solver checks three things in every quest, Custom Quest included:

1. The ending can be reached with no side items.
2. Every side reward can be reached.
3. A side item may open a shortcut, never the only way.

## Decisions (agreed 2026-12-10)

**Arrows**
- Arrows are counted ammo. The quiver starts at 30.
- Two side-game prizes raise it to 50, then 99.
- Shops sell packs of 10, and archer foes drop arrows.
- Each vault that needs arrows has an arrow source before it that needs no side items.

**Blast pods**
- The bag starts at 8. Side-game prizes raise it.
- The two pod-bag caves that sell upgrades today become side-game prizes.

**Hearts**
- The maximum is 16: 3 to start, 8 from vault containers and 5 more from caves and side games.
- No heart pieces.
- Today Expanded gives 7 extra hearts (5 heartstone caves, plus the boulder and claw caves). These are rebalanced to 5 in total.

**Gloves**
- Grip Gloves come from an errand chain.
- Titan Gloves stay behind a heart gate.

**Storm Lantern**
- Dark rooms are in every game. Without the lantern you see a small circle of light; the candle lights one room at a time.
- The lantern lights every dark room in full.
- It is no longer sold in a shop. It comes from an errand chain.

**Other extras**
- The spin attack is a side reward from a swordmaster.
- Floor hazards are in every game.
- Diagonal movement is an option.

**Shells**
- Side games cost shells per try.
- The first clear wins the prize. Later plays pay out shells.
- The gamble caves stay.

**Field Notes**
- On for everyone.
- Tracks each side quest: who asked, what's next, done.

**Quest 2**
- The same side quests and games, moved to new places.
- Different people give the errands.

**Custom Quest**
- Side rewards shuffle among side locations.
- An advanced "mix everything" setting lets main and side items swap places. The solver still checks rule 1.

**Old saves**
- Classic saves gain the side content.
- Expanded saves keep their gear. If you reach a side quest whose reward you already own, you get shells instead.

**Spec**
- "Classic mode has no Expanded features" is replaced by: "The ending is reachable with no side items, and every side reward is reachable."
- There is no separate Classic preset.

## Where each side reward comes from (Quest 1, first draft)

| Reward | Source | Notes |
| --- | --- | --- |
| Spring Feather | Errand chain: the gull-keeper | 2–3 people, coast |
| Grip Gloves | Errand chain: the quarry worker | Starts early |
| Titan Gloves | Heart gate (8 hearts) | Also needs Grip Gloves |
| Seal Fins | Errand chain | Starts once you have the raft |
| Storm Lantern | Errand chain: the lamp-maker | Replaces the shop |
| Spin attack | Errand chain: the swordmaster | Ends a chain, needs the sword |
| Grapple Claw | Optional vault | 4–6 rooms built around the claw, guardian at the end |
| Dash Boots | Side game: footrace | First clear gives the boots, a faster time gives a heartstone |
| Quiver 50 / 99 | Side game: archery range | Needs the bow; two difficulty rounds |
| Pod bag +4 / +8 | Side game: blast course | Break targets against the clock |
| Heartstones (5) | 3 existing heartstone caves, plus the race and one more side game | |

Errands use hand-off tokens like the existing letter (for example, deliver a net and get a feather). Each token is a logic item, so the solver can follow the chain.

## Phases

Each phase ends with all tests passing, screenshots for you to review, a commit, and the artifact republished. I wait for your go before each next phase.

### Phase A: one rule set (done)
- Remove the Classic/Expanded split. Everything is on.
- Add Options for quick swap, autosave and diagonal movement.
- Add counted arrows (quiver 30) and the pod bag (8) for everyone.
- Logic: tag main and side items, and add solver checks 1–3.
- Make the old gear caves temporary side locations until Phase B replaces them.
- Old-save migration, including shells for duplicates.
- Update SPEC.md, the acceptance criterion and PROGRESS.md.
- Tests: solver without side items, save migration, Options.

### Phase B: errands and the optional vault (done)
- An errand-chain system: people, hand-off tokens and dialogue (original text).
- Five chains: feather, gloves, fins, lantern, spin attack (the Tide Whirl).
- The spin attack itself, with Modern and Ultra animation.
- The Grapple Claw optional vault (the Sunken Forge, vault 10), plus the Titan Gloves heart gate.
- Field Notes side-quest pages (the ERRANDS tab).
- Hearts stay at 16 (rebalanced in Phase A).

### Phase C: side games (done)
- A side-game framework: entry fee, timer or score, first-clear prize, then a shell payout.
- Footrace (boots, heartstone), archery range (quivers) and blast course (pod bags), with art and UI for each.

### Phase D: Quest 2 and Custom Quest
- Quest 2 placements, with new errand givers. **Done 2026-12-10, with Quest 2 itself (main Phase 7).**
- The randomizer side pool and the "mix everything" setting. *Waits for Custom Quest (main Phase 8).*
- 1,000-seed run against all three checks. *Waits for Custom Quest (main Phase 8).*
- Quest 1's placements, side quests included, are never randomized (user decision, 2026-12-10).

Audio (Phase 6) stays on hold until you say go.

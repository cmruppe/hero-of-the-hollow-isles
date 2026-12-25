# Plan: the card game

Status: **C3 done 2026-12-19:** the card game runs in all three quests: Quest 2 plays stronger selves with Tally added (the vault guardians are won from their decks), Custom Quest deals decks, an extra town rule and its cave players from the quest seed, wardens leave their cards, and Quest 1 cards carry into Quest 2. All phases (C1-C3) are done.

An original card game played against townsfolk and cave dwellers. Only the mechanics are borrowed from the grid-style genre; every name, card, rule name and piece of art is our own.

## Decisions (the user, 2026-12-19)
1. **Grid style:** each card has four side numbers, and you capture neighbours on a 3×3 board.
2. **Stakes:** the winner takes one of the loser's cards.
3. **Different rules in each town.**
4. Size is my call; the user expects it to be tied closely to the creature log.

## How a duel plays
- Each player brings 5 cards. Players take turns placing a card on an empty square of a 3×3 board.
- A card placed next to an opponent's card compares the touching sides. If its number is higher, the neighbour flips to its colour.
- When the board is full, whoever owns more cards wins (the card left in hand counts for its owner).
- The winner takes one card: from the loser's 5, chosen by the winner. Opponents choose by strength.
- **Losing a card isn't forever:** the person who took it keeps it in their hand, so beating them again wins it back.
- A duel takes about 2 minutes, which suits a phone. Touch: tap a card, then tap a square. Keyboard and pad: move a cursor.

## The cards (about 60)
The collection is the creature log: every foe's Field Notes page has a slot for its card, and owning a card fills in the page's lore and elemental weaknesses.

| Level | Cards | Count | How you get them |
| --- | --- | --- | --- |
| 1–2 | Every ordinary foe | 26 | duels, and a rare drop from that foe (about 1 in 50) |
| 3 | Stronger colour variants of foes (red, blue) | 10 | duels, rare drops from the variant |
| 4 | Vault guardians | 9 | from the person guarding each set, after that vault is cleared |
| 5 | Wardens | 5 | the warden drops its card the first time it falls |
| 3–5 | People: innkeepers, the smith, sages, the card players themselves | about 10 | beating that person for the first time |

- Every card carries **one element or none.** Foes carry the element they use (Cinderling fire, Mireblob poison and so on).
- Numbers run 1–9, plus a top value shown as a star. Higher levels have higher totals, and every card has a weak side.
- **Card packs** of 3 random level 1–2 cards are sold in town shops: a shell sink that never decides a duel alone.

## Rules by town (original names)
| Town | Rule | What it does |
| --- | --- | --- |
| Saltmere | **Open Tide** | Both hands are shown face up. The starting town, easy to learn. |
| Cragwell | **Stonecount** | If a placed card's sides equal the touching sides of two or more neighbours, it captures all of them. |
| Cragwell | **Landslide** | Cards captured by a Stonecount capture their own neighbours in turn. |
| Palmrest | **Shifting Sands** | Some squares carry an element. A card of that element gets +1 on every side there; any other card gets −1. |
| Palmrest | **Mirage** | Your hand is dealt at random from your collection. |
| Caves | each card player picks one of the town rules | |

- Quest 2 adds one more rule per town (for example **Tally**: two or more neighbours whose sums with the placed card match are all captured).
- A rule board in each town's inn shows its rules.

## Where duels happen
- Every townsperson with a rumour will also duel, from the start. Each has a fixed deck that grows stronger with the town's distance from Saltmere.
- A few cave dwellers (the hermits and traders) duel with stronger decks and give level 3–4 cards.
- A **card master** in each town gives their own people card and a level 4 card the first time you beat them. Card rewards are side rewards: the solver never needs one.

## Phases (a checkpoint after each)
1. **C1 — the game itself:** board, rules, opponents' play, the card art for every card in all three modes, Saltmere's players.
2. **C2 — collection:** cards in the Field Notes and creature log, drops, packs, Cragwell's and Palmrest's rules and players, cave players, saves.
3. **C3 — Quest 2 and Custom Quest:** extra rules, stronger decks, warden cards.

## Decided (the user, 2026-12-19)
- About 60 cards, people and wardens included.
- Cards can be lost from the first duel, but **no card is lost forever:** whoever wins one keeps it in their hand until you win it back, and a card master who takes a level 4 or 5 card always plays it.

## Decisions after the C1a prototype (2026-12-19, user: "go with your picks")
1. **Draws:** sudden death. A drawn duel is played again at once, each side holding the cards it owned at the end, up to 3 times, with the other side moving first. After that the draw stands and no card changes hands. Stakes come from the cards each side first brought.
2. **First move:** moving second is the stronger seat, so the side with the stronger hand moves first; even hands take turns.
3. **Level curve:** gentler budgets (L1 12–15, L2 15–17, L3 17–19, L4 19–21, L5 21–23). One level up wins about 60% of duels outright (66–86% of the decided ones), two levels up still wins most.
4. **Names:** the card masters (Tessaly the Dealer, Old Brannock, Sefa Sandhand) and colour-variant names stay.
5. **Art:** small cards keep the smoothed sprites in Modern and Ultra.

## C1b done (2026-12-19): the card game in the real game, Quest 1, Saltmere
- **Duels from townsfolk** (`src/89_cards_towns.js`): Saltmere's four walkers with a rumour (child, fisher, elder, merchant) play the Saltmere opponents from C1a. Walk into one: the rumour shows as before, and once it has typed out a box asks **PLAY CARDS WITH THE FISHER?** with **DUEL / CARDS / NO** (NO picked first; B, Esc and Start answer NO; taps work on the box). Nobody asks again until you have walked away and back.
- **Tessaly the Dealer** sits at the table in Saltmere's inn (a new HD folk kind `dealer`; Classic uses the teal trader sprite). The first time you beat her she gives her own card (Tessaly the Dealer, level 4) and a **Crabtyrant** (level 4), as well as the normal take. Only once (`s.cards.m.saltmere`). *(C2: the level 4 card is now the Gambler person card, and the flag is `s.cards.m.s_master`.)*
- **The rule board** stands in Saltmere's inn: face it and it reads *SALTMERE CARD RULES. OPEN TIDE: BOTH HANDS FACE UP. THE WINNER TAKES ONE CARD. DRAWS PLAY ON.*
- **Stakes** as decided: the winner takes one of the loser's 5; whoever takes a card keeps it in their hand until you win it back; a card master always plays a level 4-5 card she took. Sudden death and the stronger hand moving first come from the engine. After the duel the screen hands back to the town and the opponent says one line.
- **The save** (`s.cards`, compact keys, carried by save codes as JSON): `c` the collection, `d` the 5 you bring, `o` each opponent's record `{ t: cards they took, b: times beaten, p: duels played }`, `m` card masters who have paid out, `n` duels finished (seeds the next duel). A new save, an old save and an old save code all get the starter set.
- **Starter set:** Spitcrab, Mireblob, Tusker, Cinderling, Tidepeeker (the 5 brought) plus Flitter and Coilsnake to swap in: 7 cards, levels 1-2. If losses ever leave fewer than 5, the next opponent hands over level 1 spares (*SHORT OF CARDS? HAVE A FEW SPARES.*) so you can always play to win cards back.
- **The deck builder** (`src/89_cards_deck.js`, state `cardsdeck`): opened with **CARDS** in a duel offer, and it returns to the offer with DUEL picked. The 5 you bring stand in a column on the left; your collection fills a grid on the right (strongest first, pages with arrows). Tap a grid card to bring or leave it, tap a column card to take it out, DONE to finish; keys and pads move a cursor, Space/A picks, Esc/B finishes. A full hand says *TAKE A CARD OUT FIRST*; a short hand is filled with the strongest cards left. Classic, Modern and Ultra; portrait, landscape and desktop.
- **The duel screen** (`src/88_cards_ui.js`) now takes a *store* (where the cards live): the save for town duels, the old test collection for `?cardtest`. In town it ends with *TAP TO GO ON* and goes back to play.
- **Side play only:** nothing in the solver looks at cards (tested), a duel changes nothing but `s.cards` (tested), and Quest 2, Custom Quest, Cragwell and Palmrest have no duels yet. The town song plays through the offer, the deck builder and a town duel.
- **Tests:** `tests/cards.mjs` adds 8 (starter and old saves, save code round trip, the fisher's offer from a real walk, NO and re-asking, a whole duel from the town, stakes and win-back through the save, spares, the deck builder by keys and taps, offer to deck builder and back, Tessaly, the board and her gift once, line lengths and glyphs, the solver never reads cards). `tests/cardsbrowser.mjs` adds, in all 3 modes x phone, landscape and desktop: walk into the fisher, open CARDS, change the deck by taps or keys, page the grid, DONE, DUEL, play it out, go on back to town, and the inn. Screenshots: `plans/cards-c1b-{offer,deck,duel,end,inn}-<mode>-<layout>.png`.
- **Open questions for the user:**
  1. Tessaly's level 4 gift is a Crabtyrant (a vault guardian card, so later its vault's guardian will give a second copy). Another pick is fine.
  2. Should the deck builder also be reachable without a duel offer (the inn's rule board, or a pause menu row after E1 lands)?
  3. Quest 2 and Custom Quest have no duels until C3; the offer only appears in Quest 1.

## C2 done (2026-12-19): the collection, Quest 1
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

## C3 done (2026-12-19): Quest 2 and Custom Quest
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

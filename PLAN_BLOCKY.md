# Blocky graphics mode: plan

Status: **B1, B2 and B3 built 2026-12-21** (`src/21_blocky.js`, `src/22_blocky_foes.js`, `src/25_blocky_town.js`, the blocky sound tier in `src/40_audio.js`). Blocky is complete.

A fourth graphics mode, "Blocky", in the style of the earliest home consoles: a coarse block playfield, small one-colour sprites, flat bright colours, and a harsher two-voice sound. Original art only. It must not use any company's name or copy any game's sprites; the style is all it borrows.

## Decided (the user, 2026-12-21)
- The name is **Blocky**, not a trademark.
- The preview's look is good enough for now: 32×22 blocks of 8×8 game pixels, sprites 8×8 at 2×2 game pixels, and our own 16 colours.
- Foes, folk and items are **drawn by hand**, not shrunk automatically.
- The font is **bold**: strokes two pixels wide, 7 pixels a letter (samples: `plans/blocky/fonts.png`).
- A **harsher sound** of its own.

## How it works
Blocky reuses Classic's drawing layer. Gameplay, hitboxes, maps, the solver and saves are untouched.
- `G.sprite(name, pal)` gives the hand-drawn Blocky art for that name, in one colour taken from the palette `pal` (its commonest non-outline colour, matched to the nearest of the 16). Until a sprite is drawn by hand, Classic's art is shrunk to 8×8 as a stand-in.
- `C(col)`: every colour snaps to the nearest of the 16, so menus, the HUD, Field Notes and the card game turn Blocky with no change of their own.
- `Room.canvas`: the playfield as blocks. Each 8×8 block takes the commonest colour under it, and a solid tile fills its whole 2×2 with its own main colour.
- **Contrast:** a sprite the same colour as the block under it takes a partner colour.
- **Fire** and other animations are at most two frames, often just a colour swap (fire: red and orange every 8 frames).
- **Sound:** a "blocky" tier: square and buzz waves only, with pitches snapped to a coarse divider table for the slightly sour tuning of early chips, and a hard noise drum.

## Phases (a checkpoint after each)
1. **B1, the mode:**
   - The option and `?gfx=blocky`.
   - Colour snapping, the block playfield, and stand-in sprites shrunk automatically.
   - The hand-drawn hero, sword, fire, hearts, pickups and HUD icons.
   - The font (per the user's pick) and the harsh sound tier.
   - Tests in all four modes.
2. **B2, foes:** all beasts, vault guardians and wardens, drawn by hand.
3. **B3, the rest:** folk, towns, interiors, items, menu icons and card portraits.

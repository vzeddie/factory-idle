# Switching looks: pay to switch, "???" for locked looks, and a Look sub-menu

Covers four of the 2026-12-02 ideas. **Built** (work package 1). **Agreed with the user on 2026-12-02**, including the answers below.

## Today

- A new factory picks a starting look (Foundry Floor, Harvest Home or Greenwood; `first` in `SKINS`, `src/words.js`).
- Until prestige 1 the factory keeps that look (`skinOpen` in `src/engine.js`). From prestige 1 every look is open and switching is free.
- The Menu's Look section (`skinBody` in `src/ui.js`) and the new-game picker (`skinPicker`) both name the locked looks: "Star Foundry and Arcane Works open at prestige 1."

## Plan

### 1. Switching always costs money

- **At every prestige level** (user's decision). Prestige 1 only changes *which* looks you can switch to: it opens the fun looks (Star Foundry, Arcane Works, and later Encore and Lullaby Works). At prestige 0 you can switch only between the starting looks.
- Price by how many times you've switched **this run** (`s.skinBuys`, a new save field defaulting to 0, reset at each fresh start):

  | Switch this run | Price | When a strong player has earned that much (pacing model, rough) |
  |---|---|---|
  | 1st | $50K | ~15 min (the Annex is $100K at 19 min) |
  | 2nd | $500K | ~35 min |
  | 3rd | $5M | ~2 h |
  | 4th and after | $50M | ~10 h |

  ×10 a time, then flat: it bites in the first hour or two and is pocket change by mid game. It resets each run because money does; otherwise a veteran's first switch after a prestige would cost $50M at minute one.
- Spent through `pay(s, cost, 'look')`, so it shows in the Ledger like any other spending.
- Engine: `skinCost(s)` gives the table; `chooseSkin` checks and charges it. The new-game pick (`final`) stays free.

### 2. "Are you sure?" the first time

Before the first paid switch ever (a flag kept across prestige, in `legacy`): a modal saying "Switching costs $50K. The next switch this run will cost $500K." with Switch / Cancel. Later switches use the usual two-tap `armed()` confirm, so the price is always seen before it's paid.

### 3. Greyed button when you can't pay

The Use button gets `data-cost` like every other priced button, so the existing greyed-button code greys it out, and its label shows the price ("Use · $500K").

### 4. "???" for locked looks, with a count

- Menu and new-game picker at prestige 0: one line, "??? · 2 more looks open later" (the count is `ready` looks that aren't open yet). No names.
- A test asserts that no locked look's name (`n`) appears in any prestige-0 screen text.
- The welcome card at prestige 1 reveals them by name: "New looks open: Star Foundry, Arcane Works."

### 5. Look sub-menu

The Menu shows one row: "Look: Foundry Floor ›". Tapping it opens a sub-panel with the cards in a compact two-column grid (small art preview, name, price or "In use"). Back returns to the Menu. The new-game picker uses the same grid, which it needs once there are five starting looks (see 2026-12-02-NEW_THEMES.md).

## Tests

- `skinCost` table; resets at a fresh start; refused without money; old saves load with 0.
- At prestige 0 only `first` looks can be bought; at prestige 1 every `ready` look can.
- No locked look named at prestige 0; the count is right.

## Size

Small: ~60 lines of engine and UI, two save fields. No pacing change (the model never switches).

## Tasks (work package 1, see 2026-12-02-AGENT_TASKS.md)

- [x] Engine: `skinCost(s)`; `s.skinBuys` (default 0, reset in the fresh-start code); `legacy.skinWarned` flag; `skinOpen` → prestige 0 allows `first` looks, prestige 1+ allows every `ready` look; `chooseSkin` charges via `pay(s, cost, 'look')` (the new-game pick, `final`, stays free). Save defaults where `owed`/`warp` are defaulted on load.
- [x] Ledger: "look" spending shows as its own kind.
- [x] UI: Menu row "Look: <name> ›" opening a sub-panel; cards in a compact two-column grid with a small preview; Use button labelled with the price and carrying `data-cost` (greys out by itself).
- [x] First-ever paid switch: confirm modal with this price and the next; later switches use `armed()`.
- [x] "??? · N more looks open later" in the sub-panel and the new-game picker; no locked names anywhere at prestige 0. Prestige 1 welcome card names the newly opened looks.
- [x] New-game picker uses the same grid (it must fit five starting looks on a phone).
- [x] Tests from the plan; extend `tools/skin-check.js` or a test so no locked look's name shows at prestige 0.

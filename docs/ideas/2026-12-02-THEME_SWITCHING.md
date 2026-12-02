# Switching looks: pay instead of wait, hide what's locked, and a Look sub-menu

Covers four of the 2026-12-02 ideas: switching costs money, a greyed button when you can't pay, "???" for locked looks, and a sub-menu for looks. Nothing here is built.

## Today

- A new factory picks a starting look (Foundry Floor, Harvest Home or Greenwood; `first` in `SKINS`, `src/words.js`).
- Until prestige 1 the factory keeps that look (`skinOpen` in `src/engine.js`). From prestige 1 every look is open and switching is free.
- The Menu's Look section (`skinBody` in `src/ui.js`) and the new-game picker (`skinPicker`) both name the locked looks: "Star Foundry and Arcane Works open at prestige 1."

## Proposal

### 1. Switching costs money at prestige 0

- Only between the starting looks (`first`). Star Foundry, Arcane Works and the other prestige-time looks stay locked until prestige 1, as you said.
- Price by how many times this factory has switched (`s.skinBuys`, a new save field defaulting to 0):

  | Switch | Price | When a strong player has earned that much (pacing model, rough) |
  |---|---|---|
  | 1st | $50K | ~15 min (the Annex is $100K at 19 min) |
  | 2nd | $500K | ~35 min |
  | 3rd | $5M | ~2 h |
  | 4th and after | $50M | ~10 h |

  ×10 a time and then flat: it bites in the first hour or two and is pocket change by mid game, which is what I took "hard to get to later but mid game is trivial" to mean. If you meant it should keep climbing, make it ×10 with no ceiling and it stops being affordable around the 6th switch.
- **From prestige 1, switching is free** (as now). Charging for a cosmetic once everything is open is just a tax. Say if you'd rather it cost money at every level.
- Money is spent through `pay(s, cost, 'look')` so it shows in the Ledger like any other spending.
- Engine: `skinCost(s)` → 0 at prestige 1+, else the table above; `chooseSkin` checks and charges it. The new-game pick (`final`) stays free.

### 2. "Are you sure?" the first time

Before the first paid switch: a modal (same as the other two-step confirms) saying "Switching costs $50K. The next switch will cost $500K." with Switch / Cancel. Later switches use the normal two-tap `armed()` confirm so the price is still seen before it's paid.

### 3. Greyed button when you can't pay

The Use button gets `data-cost` like every other priced button, so it greys out by itself through the existing "greyed buttons" code, and its label is the price ("Use · $500K").

### 4. "???" for locked looks

- Menu, prestige 0: one line, "??? More looks open later." No names, no count. (You said "??? Themes"; I'd avoid the count because it gives away how many there are, but it's one word to change.)
- New-game picker: the same line in place of the names.
- `tools/skin-check.js` or a test should assert that no locked look's name (`n`) appears in any prestige-0 screen text.
- The prestige teaser and the welcome card at prestige 1 can then reveal them: "New looks open: Star Foundry, Arcane Works, …" — a small reward moment.

### 5. Look sub-menu

The Menu shows one row: "Look: Foundry Floor ›". Tapping it opens a sub-panel with the cards (a compact two-column grid, small art preview, name, price/In use). Back returns to the Menu. The same grid is what the new-game picker needs once there are more than three starting looks (see 2026-12-02-NEW_THEMES.md).

## Tests

- `skinCost` table; free at prestige 1+; refused without money; `s.skinBuys` counts; old saves load with 0.
- No locked look named at prestige 0.

## Size

Small: ~60 lines of engine and UI, one save field. No pacing change (cosmetic spending; the model never switches).

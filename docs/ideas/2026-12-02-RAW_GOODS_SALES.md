# Selling raw goods and refuse: barely worth it

**Built** (work package 2): see the spec section "Reach rolls, no guaranteed Rare, unpaid juniors and raw goods".

**Agreed with the user on 2026-12-02.**

## Today

A raw good sells for its full value (`ITEMS[].v`, markup 1): iron ore $1, coal and sand $2, rare earth $6. Purchasers charge nothing per ore once built. So a purchaser next to a seller is a two-tile line:

| Line | Earns per purchaser |
|---|---|
| iron ore → seller | ~$1/s (1 ore/s) |
| iron ore → 2 smelters → seller | ~$4/s (the tutorial's line) |

25% of a real line with no machines at all is the cheese. Labs are the same: iron ore gives 0.3 RP, an ingot ~1.06.

Refuse is already near worthless: slag $0.05 (0.02 RP), scrap $0.10 (0.03 RP).

## Plan

- **Raw goods** (anything a purchaser sells, `BUY_COST`, which includes coal and sand when they come out as byproducts) sell and study for **10%** of their value: iron ore $0.10, 0.03 RP. One `RAW = 0.1` factor in `saleValue` and `labValue`.
- **Refuse drops by the same 10%** so it stays below raw ore: slag $0.005 (0.002 RP), scrap $0.01 (0.003 RP). Otherwise scrap would sell for as much as iron ore. (User: "scrap and slag should also generate very small amounts of money.")
- The bare ore line becomes ~2.5% of the smelting line: it earns something, so nobody is stuck at $0, but nobody would choose it.
- The seller's tip and the goods' info say so as a fact: "Raw goods fetch a tenth of their value. Make something of them."
- At prestige 1+ purity scales value first and the 10% applies after it, so washed ore isn't a back door.

## Byproduct coal and sand

Coal (blast furnace) and sand (refinery, grinder, crusher) are raw goods **and** byproducts, so their sale value drops too. Players sell them today, and so does the pacing model (`tools/pacing.js` prices each line's byproducts with `saleValue`). Expect a small income drop; re-run pacing and nudge if needed. It also pushes byproducts into recipes, which fits the game. Pollution already counts selling slag or scrap as dumping; unchanged.

## Tests

- `saleValue` / `labValue` of each raw good is 10% of before; slag and scrap likewise.
- Every recipe still at least doubles its inputs' value (inputs only got cheaper).
- Pacing band still passes.

## Tasks (work package 2, see 2026-12-02-AGENT_TASKS.md)

- [x] `RAW = 0.1` applied in `saleValue` and `labValue` for goods in `BUY_COST` (after purity's `worth`).
- [x] Slag and scrap values and RP to a tenth in `ITEMS`.
- [x] Seller tip and item info: the "tenth of their value" fact, in every look.
- [x] Tests from the plan; pacing band (byproduct coal and sand income drops).

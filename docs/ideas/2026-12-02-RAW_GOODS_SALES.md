# Selling raw ore: barely worth it

Nothing here is built.

## Today

A raw good sells for its full value (`ITEMS[].v`, markup 1): iron ore $1, coal and sand $2, rare earth $6. Purchasers charge nothing per ore after they're built. So a purchaser next to a seller is a two-tile line that earns:

| Line | Earns per purchaser | Note |
|---|---|---|
| iron ore → seller | ~$1/s | 1 ore/s |
| iron ore → 2 smelters → seller | ~$4/s | the tutorial's line |

25% of the real line for no machines is the cheese you spotted. Labs are the same: iron ore gives 0.3 RP, an ingot ~1.06.

## Proposal

- A raw good (anything a purchaser sells, `BUY_COST`) sells and studies for **10%** of its value: iron ore $0.10, 0.03 RP. One `RAW = 0.1` factor in `saleValue` and `labValue`.
- That makes the bare line ~2.5% of the smelting line. It still earns something, so a player with room for nothing else isn't stuck at $0, but nobody would choose it.
- The seller's tip and the item's info say so as a fact: "Raw goods fetch a tenth of their value. Make something of them."

## Watch out: byproducts that are also raw

Coal (from the blast furnace) and sand (from the refinery, grinder and crusher) are raw goods **and** byproducts. Players sell them today, and so does the pacing model (`tools/pacing.js`, where each line's byproducts are priced with `saleValue`). Two options:

1. Only bought ore is discounted: mark goods with a flag when a purchaser makes them. Accurate, but a good would then carry a hidden "where from" — confusing.
2. Discount coal and sand everywhere too (my pick). Byproduct income drops a little; the crusher (slag → sand) becomes worth less as a money-maker. Re-run pacing and nudge if needed. This also pushes byproducts into recipes, which fits the game.

## Prestige note

At prestige 1+ purity scales value. The 10% applies after it, so washed ore isn't a back door.

## Tests

- `saleValue` of each raw good is 10% of value × markup; `labValue` likewise.
- Every recipe still at least doubles its inputs' value (it will: inputs only got cheaper).
- Pacing band still passes.

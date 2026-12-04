# Open question: is pollution too easy since scrubber tiers? (v3.0.0)

Status: **open**, waiting on play-testing. Nothing here is built.

## What changed

Scrubber tiers (work package 23, PR #70, v3.0.0) made scrubbers reach squares of 5×5, 7×7 and 9×9 instead of the old 3×3, and put tier 1 on the floor from the start of every run with pollution on. In the pacing model that makes smog cheap to answer:

| Model figure | Before (v2.37.0) | After (v3.0.0) |
|---|---|---|
| Pollution alone at prestige 1: income on day 20 against no pressures (`node tools/pacing.js --every`) | ×0.80 | ×1.03 |
| Pollution alone at prestige 1: everything done | 34.6 days | 31.6 days |
| Prestige 2: everything done | over 60 days | 29.1 days |
| Hangar at prestige 3 to 6 | about 3.0 days | 2.6 days |

Pollution's stars went from 2 to 1 (`STARS` in `src/engine.js`). The model now earns slightly *more* with pollution on than without, because its achievements' bonuses outweigh the little floor the scrubbers take. The old 3×3 scrubber cost about 16% of the floor; the new squares cost 3 to 9%.

The model plays perfectly, so real play will be harder than it says. Play-testing decides which way to go.

## If pollution feels too easy

Try one at a time, then re-run `node tools/pacing.js --every` and the levels with pollution, and recompute `STARS`. Keep the balance-rule test (a fully tuned tier just beats the next tier untuned) passing.

1. **Lower the cuts** (`SCRUBBERS` in `src/engine.js`): e.g. 20% / 40% / 55% untuned, with `top` moved to stay about 5% above the next tier's cut. The likeliest single fix: it leaves the reach squares the user asked for alone.
2. **Dearer scrubbers or tuning:** raise tier 1 above $3,000 (tier 2 is $8,000, tier 3 $90,000), or raise the Scrubber tuning trigger above 5,000 smog scrubbed (the model reaches it at 27 minutes).
3. **More fuel:** shorter burns (`BURNERS.*.every`, 8 s now), so each scrubber needs a bigger coal or flux line.
4. **More power:** a higher draw while burning (`SCRUBBERS.*.kw`: 0.3, 0.5, 1 kW), which only bites in runs with power on too.

## If pollution feels too hard

Unlikely given the model, but the levers run the other way:

1. Raise the cuts (keep `top` at most 0.9, the cap in `scrubCut`).
2. Lower the Scrubber tuning trigger, or tier 1's price.
3. Longer burns, or a larger `hold`, so fuel lines can be thinner.
4. More air: `SMOG.air` (smog each floor tile clears a second) instead of touching scrubbers.

## Related

- The plan: `docs/ideas/2026-12-03-SCRUBBER_TIERS.md` (the user's answers under "Decided").
- The spec: "Scrubber tiers (added after Achievements)" in `docs/foundry-floor-v2-spec.md`.
- Older drift, not from this change: on main before v3.0.0, `--every` already disagreed with `STARS` for purity, power and charters.

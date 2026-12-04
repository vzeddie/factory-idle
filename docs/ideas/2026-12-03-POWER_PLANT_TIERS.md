# Power from the start: three tiers of plants, a bundle bonus, and smog by tier (work package 24)

The user's ideas (2026-12-03, fourth batch): "For Power Pressure... Make sure you're able to generate power from the beginning. 3 tiers of power outputters. Does it make conceptual sense to boost power output the more of them are linked together? Sort of like a bundle bonus? Would discourage having them thrown into empty spaces only. Higher tier power outputters generate more power per unit but also get a better bonus for adjacency. If Charters are on, they may affect that adjacency bonus." And: "If both Power and Smog are together, lower tiered power generators generate more smog." **Built** (work package 24, 2026-12-04); the user's answers are under "Decided". **After package 23** (both change burners, early research, charter clauses and pollution pacing).

## Today (read the code to confirm)

- The mains give 0.2 kW per floor tile of every room owned (`POWER.mains`).
- Solar panel: $300, 2 kW always, research Solar (60 RP, after Logistics). Coal generator: $1,200, 8 kW while it burns coal (one every 4 s), research Coal power (900 RP, after Alloys), 1.5 smog a second where pollution is on.
- Brownouts and trips (package 14) when the floor wants more than it gets.
- Coal can't be bought at minute one: a new factory buys only iron ore (`oreList`).

## Does a bundle bonus make sense?

Yes, both ways:
- **Conceptually:** real plants built together share what's expensive: a solar farm shares inverters and a substation, generators share a boiler house, fuel handling and the switchgear. Grouped capacity really is cheaper per kW.
- **For play:** without it the best place for a plant is any leftover tile, so power is an afterthought. With it, a planned power block beats scattered plants, which asks for a layout decision: floor for power next to floor for lines.

The risk is that it pushes every plant into one block and nothing else matters; keep it modest and capped (below).

## The plan

| Tier | Opens | kW per plant | Bundle bonus per touching plant | Smog where pollution is also on |
|---|---|---|---|---|
| 1 | **from the start** in runs with power on | lowest | smallest (e.g. +5%) | most per kW |
| 2 | research | middle | e.g. +10% | middle |
| 3 | later research | highest | e.g. +15% | least (or none) |

- **Bundle bonus:** for each plant touching this one on a side (up to 4), this plant makes its tier's percentage more. Any tier counts as a neighbour; the bonus rate is this plant's own tier. A plant's inspector shows its neighbours and bonus as facts. (Diagonals: question 3.)
- **Smog by tier** applies only when both power and pollution are on (`mech()` checks for each, so either alone works: package 10's rule). Lower tiers are dirtier per kW, as the user asked.
- **Charters (package 8):** a clause on the bundle bonus (±), offered only with power on, next to today's power budget clause (`gen`).
- **Which buildings are the tiers** is question 1: today's solar and generator are candidates for two of them.
- **Names and art in every look; `double()`; the bare build gets them through the first look.**
- **Tutorials (package 11):** the power topic's demo line uses a tier-1 plant and shows a bundle of two.
- **Pacing:** power runs change; the model must learn to build bundles. Re-run `--pressures power`, `--pressures power,pollution` and every level; recompute `STARS`.

## Ask the user first

1. **Which plants are the tiers?** A new factory has only iron ore, so tier 1 must run on nothing or on what can be bought at minute one.
   - (a) **Tier 1: a new small coal burner, with coal purchasers open from the start in runs with power on; tier 2: today's coal generator; tier 3: a new clean, high-output plant late in research. Solar stays as it is, outside the tiers, counted as a neighbour for bundles.** *(recommended: lower tiers burn, so "lower tiers make more smog" reads naturally)*
   - (b) Tier 1: solar (moved to minute one); tier 2: the coal generator; tier 3: a new plant. Solar is clean, so the smog rule only orders tiers 2 and 3.
   - (c) The user describes others.
2. **How strong the bundle is**: +5/+10/+15% per touching plant, up to 4 *(recommended)*, or stronger (+10/+20/+30%).
3. **Diagonals count?** (a) no, sides only *(recommended: easy to see)*; (b) yes, up to 8.
4. **Tier 3 smog**: (a) none *(recommended: the reward for getting there)*; (b) a little.

## Tasks (work package 24; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the questions above; record under "Decided".
- [x] Engine: the three tiers as decided (tier 1 from the start with power on, any fuel opening it needs), kW by tier, bundle bonus by tier and side neighbours, smog by tier with both pressures on; save migration for existing plants.
- [x] Research for tiers 2 and 3 as decided; the charter clause on the bundle bonus.
- [x] Inspector and Power overlay: each plant's kW, neighbours and bonus as facts.
- [x] Names and art in every look; `tools/skin-check.js` clean; bare build test passes.
- [x] Pacing model builds bundles; every level in its band; `STARS`.
- [x] Tests: bundle maths, smog by tier only with pollution on, tier 1 buildable at minute one with power on, migration.
- [x] Spec, README. Release: **major** (a mechanic reworked; see 2026-12-03-VERSIONING.md).

## Decided

Asked 2026-12-04; the user's answers:

1. **(a) Tier 1 is a new small coal burner**, buildable from the start in runs with power on, fed by package 23's free coal purchaser, which power runs now get too (one in all when pollution is also on; it moves but can't be sold until Alloys). Tier 2 is today's coal generator; tier 3 is a new clean, high-output plant late in research. Solar stays outside the tiers and counts as a neighbour for bundles.
2. **+5 / +10 / +15%** per touching plant, up to 4 (recommended).
3. **Sides only** (recommended).
4. **(b) Tier 3 makes a little smog** (not none), far less per kW than tier 2.

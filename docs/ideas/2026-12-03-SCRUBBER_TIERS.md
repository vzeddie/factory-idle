# Scrubbers from the start, in three tiers, tunable (work package 23)

**Built** (2026-12-04): see the spec's "Scrubber tiers" section.

The user's idea (2026-12-03, fourth batch): "For Smog, ensure that basic scrubbers are available in the beginning. Scrubbers should have a short range and tier 1 versions should be available from the start. Maybe a 5x5 square centering around the scrubber as the first level one. There should be scrubber tiers. 3 of them. Each going to 7x7 square then 9x9 square and each being able to scrub more at 0 tune. Research idea to tune scrubbers unlocks after you've scrubbed a certain amount. Then you can power em up to scrub more (same mechanism as tuning). But they should be balanced so that tier 1 full tune is marginally better at scrubbing per second than a tier 2 with 0 tune but tier 2 reaches farther. Have certain Charters in that Pressure allow scrubbers to gain or lose radius or scrubbing power." **Agreed 2026-12-03**; the user's answers are under "Decided".

## Today (read the code to confirm)

- One scrubber (`BUILD.scrubber`, $8,000, `mech: 'pollution'`), from the research Scrubbing (60K RP, after Fluxing). It's a burner (`BURNERS.scrubber`): burns one flux every 8 s, holds 4, reach 2 (the 8 tiles around it, a 3×3 square; this plan first said 5×5), draws 0.5 kW where power is on.
- While it burns, every building in reach makes **half** its smog (`SMOG.scrub = 0.5`); several scrubbers over one building still halve it once (`coverOf`).
- So with pollution on, nothing clears smog early but the rooms' air, and Fluxing → Scrubbing comes mid-game.

## The plan

| Tier | Reach | Opens | Strength at tune 0 | Notes |
|---|---|---|---|---|
| 1 | 2 (5×5) | **from the start** in every run with pollution on | lowest | must run on something a new factory has (question 1) |
| 2 | 3 (7×7) | research (today's Scrubbing, or near it) | middle | today's scrubber, so old saves' scrubbers become tier 2 |
| 3 | 4 (9×9) | later research | highest | |

- **Strength** is what a scrubber takes off the smog of the buildings in reach (question 2 decides share or amount).
- **Tuning:** a research "Scrubber tuning" (name per look) appears once the factory has scrubbed a set amount of smog (a counter, like `s.runs`), and then each tier is tuned like a machine kind (`s.tune`, `TUNE` costs and steps), raising its strength.
- **The user's balance rule, as a test:** tier 1 fully tuned scrubs *marginally* more per second than tier 2 at tune 0 (e.g. 3–8% more over the same buildings), and tier 2 reaches farther. The same between tiers 2 and 3.
- **Overlap:** the strongest scrubber reaching a building counts; they don't stack (as today). Keeps the numbers predictable.
- **Charters (package 8):** new clause kinds, offered only in runs with pollution on: scrubber reach ±1 (never below reach 1), scrubber strength ±. Through `CLAUSES` and `charterSum`, like the power budget clause (`gen`).
- **Power:** each tier draws power where power is on (tier 3 more).
- **Names and art in every look** for tiers 1 and 3 (tier 2 keeps today's art); `double()` for sprites; the bare build gets them through the first look.
- **Tutorials (package 11):** the pollution topic and its demo line can now use a tier-1 scrubber, which is the obvious first answer to smog.
- **Pacing:** pollution runs change (smog is answered earlier): re-run `tools/pacing.js --pressures pollution` and the levels with pollution, recompute `STARS` with `--every`.

## Ask the user first

Ask with the question tool, recommended option first, before writing code; record answers under "Decided".

1. **What does tier 1 burn**, since a new factory has only iron ore? (a) **nothing: it runs on its own, and draws power where power is on** *(recommended: works from minute one; flux stays the fuel of tiers 2 and 3)*; (b) iron ore; (c) flux, with the flux mill opened from the start.
2. **What "scrub more" means**: (a) **a share: tier 1 cuts the smog of buildings in reach by ~30%, tier 2 ~50% (today's), tier 3 ~65%, tuning adds up to the next tier's figure and a little** *(recommended: never removes more than the buildings make, keeps today's model)*; (b) an amount: each scrubber removes up to N smog a second from what's in reach.
3. **The tuning research's trigger**: (a) **after the factory has scrubbed a set amount (e.g. 5,000 smog in this run)** *(recommended)*; (b) after a number of scrubber-hours.
4. **Charter clauses**: reach ±1 and strength ± *(recommended)*; also flux use ±?

## Tasks (work package 23; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the questions above; record under "Decided".
- [x] Engine: three scrubber buildings (or one with a tier field: choose what fits `BUILD`/`BURNERS`), reach per tier, strength per tier and tune, strongest-counts overlap, tier 1 buildable from the start with pollution on; save migration (old scrubbers are tier 2).
- [x] Research: tier 3, the tuning research with its smog-scrubbed trigger; tuning reaches scrubbers.
- [x] Charter clauses for scrubbers (only with pollution on).
- [x] Names and art in every look; inspector shows reach and strength as facts; the reach overlay.
- [x] Pacing and `STARS`; the balance rule as a test (tier 1 full tune vs tier 2 at 0, and 2 vs 3).
- [x] Tests: reach squares, strength by tier and tune, overlap, migration, charters only with pollution.
- [x] Spec section, README. Release: **major** (a mechanic reworked; see 2026-12-03-VERSIONING.md).

## Decided

Asked 2026-12-03; the user's answers:

1. **Tier 1 burns coal.** "Give the player 1 free coal purchaser from the start at a random square. They will have to work around it until they can buy new coal purchasers. Make it so that the player can move the free one but cannot delete it until they unlock coal purchasers as insurance against accidental mess ups." Follow-up: the free coal purchaser appears **only in runs with pollution on**, on a random free Garage square; it can be moved but not sold until Alloys (the research that opens coal purchasers). Flux stays the fuel of tiers 2 and 3.
2. **A share** (recommended): tier 1 cuts the smog of buildings in reach by ~30%, tier 2 ~50% (today's), tier 3 ~65%; tuning raises a tier to just past the next tier's figure.
3. **Smog scrubbed** (recommended): the tuning research opens after the factory has scrubbed a set amount of smog this run.
4. **Reach ±1, strength ± and fuel use ±.** Follow-up: the fuel-use clause changes how fast **every** tier burns its fuel (coal for tier 1, flux for 2 and 3).

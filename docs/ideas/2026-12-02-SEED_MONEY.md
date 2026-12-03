# Seed money and RP at each fresh start

The user's idea (2026-12-02), revised the same day: no ready-built factory ("each prestige adds new mechanics so giving them a factory to maintain might be too much"), just money and RP that double each level up to prestige 5. **Built** (work package 3): `seedOf`, `sow` and `s.seed`, shown on the Journal card, the last start-over screen, the welcome card and the Ledger.

## What each fresh start gets

| Starting prestige | Seed money | Seed RP |
|---|---|---|
| 1 | $10K | 2K |
| 2 | $20K | 4K |
| 3 | $40K | 8K |
| 4 | $80K | 16K |
| 5 and up | $160K | 32K |

`seed(n) = min(n, 5)`: $10K × 2^(n−1) and 2K × 2^(n−1), nothing at prestige 0.

## Thoughts

- **Dropping the hand-me-down factory is right.** From prestige 2 it would make smog from minute one, from 3 it needs power, from 4 it wears and from 5 its belts rust, so it would need its own design per level, and the player would start by fixing someone else's factory. Money lets them build what they know works, from their own blueprints.
- **What the amounts buy.** Garage buildings cost $25–$250, so $10K at prestige 1 fills the Garage with lines at once. The Annex is $100K, so from prestige 5 it can be bought at minute one. 2K RP is Smart routing or a handful of cheap ideas; 32K RP covers nearly all the early research (everything up to about 12K each is ~25K together).
- **Effect on pace is small, which is fine.** In the model, $100K and 10K RP at prestige 2 moved the Annex from 13 to 10 minutes and the Hangar from 2.0 days to 43 hours, on top of the faster speeds. The seed smooths the first minutes; the free 2× and prestige speed do the real skipping.
- **Doubling then capping fits the rest.** Kept staff also stop growing at prestige 5 (up to 6), and prestige speed stops at prestige 10, so all the "more each level" rewards end by then.

## Details to get right

- **Seed money isn't earnings.** It goes into `s.money`, not `s.earned`, so it doesn't count towards the money milestones or the staff odds (which slide with money earned). Seed RP likewise doesn't count as RP studied.
- **Shown before and after.** The last start-over screen lists it with what comes along ("$40K seed money and 8K RP"), and the welcome card repeats it.
- **The Ledger** shows it as its own line ("Seed money") so the run's totals still add up.
- **Words** for every look, e.g. Star Foundry "Startup grant", Arcane Works "Patron's purse", Harvest Home "Inheritance", Greenwood "Planting grant".

## Work

- Engine: in the fresh-start code (next to the kept staff), add `seed(level)` to money and RP. ~10 lines.
- UI: the line on the last start-over screen and the welcome card.
- Tests: amounts per level and the cap; seed not counted as earned or studied.
- Pacing model: start prestige runs with the seed (`node tools/pacing.js --prestige N` should show slightly earlier first rooms).

## Tasks (work package 3, see 2026-12-02-AGENT_TASKS.md)

- [x] `seedOf(level)` in the engine; added to money and RP in the fresh-start code, not to `earned` or studied totals; Ledger line "Seed money".
- [x] Last start-over screen and welcome card show the amounts; words for each look.
- [x] Pacing model starts prestige runs with the seed.
- [x] Tests from the plan.

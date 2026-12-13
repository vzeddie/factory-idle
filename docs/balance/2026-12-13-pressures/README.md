# Pressure balance check: each pressure alone (2026-12-13)

Combinations come later. This pass looks at each pressure on its own at prestige 1, in two ways:

1. **The pacing model** (`tools/pacing.js`): a strong player at 3 h a day, playing each pressure with the best strategy the sweeps found.
2. **Your real floor**: the save from 2026-12-13 02:24 (prestige 0) with each pressure switched on, measured by the engine's own sim (`F.project`). First as it is, then with the counters a player would add.

`x1.00` is the same run at prestige 1 with no pressures. The model's noise is about ±0.07: for example, the Assayer settings gave x1.04, x1.11 and x1.15 in no particular order. Only differences bigger than that mean anything.

## Your save

| | Your save | Model (same $ earned) |
|---|---|---|
| Time | 10.2 days since start, 13.1 h played | 37.5 h since start, ~5.5 h played |
| Rooms | Garage, Annex, Mill (+18 tiles blasted) | 3, buying the Foundry right then |
| Earned / bank | $3.47B / $316M | $3.79B / $2.87B |
| Income | $58.5k/s, 182 RP/s | $39k/s, 129 RP/s |
| Research / completion | 46 of 65, 51% | 32 of 65, 40% |
| Where the money went | **tuning $3.01B (87% of earnings)**, staff $81M, buildings $40M | Saves for the Foundry first |

At the same earnings you are ahead of the model on income, research and completion, and behind it on rooms: you put the money into tuning before the Foundry. In wall-clock time you are much slower. Even a model player at a third of the strong player's efficiency, on your 1.3 h a day, earns $3.47B by day 5.7, and you took 10.2 days. That gap is partly real and partly because the save started on an older dev build whose balance has since changed. **Treat the model's days as a lower bound, maybe 2–4× faster than a real player.**

## Each pressure alone, played well (model, prestige 1)

| Pressure (stars in game) | Day-1 income | Earned by day 5 | Earned by day 20 | Hangar | Launch site | Everything |
|---|---|---|---|---|---|---|
| none | x1.00 | x1.00 | x1.00 | 2.6 d | 24.8 d | 32.6 d |
| Purity (1) | x1.33 | x1.19 | x1.04 | +0.0 d | +0.8 d | 34.6 d |
| Pollution (1) | x0.73 | x1.01 | **x1.18** | +0.0 d | −1.8 d | **31.1 d** |
| Power (2) | x0.96 | x0.92 | **x1.07** | +0.2 d | −1.0 d | not in 60 d* |
| Wear (3) | x0.82 | x0.83 | x0.85 | +0.4 d | +2.8 d | not in 60 d* |
| Rust (1) | x0.96 | x0.99 | x0.99 | +0.0 d | +0.2 d | 32.8 d |
| Charters (2) | x0.82 | x0.87 | x0.94 | +0.2 d | +0.8 d | 33.6 d |

\* The model never goes after Red Lining and Surplus (power), or Crew chief and Overhaul (wear), so it stops at 99.7%. A real player would get them.

For reference, prestige 0 takes 39.6 days to everything. Prestige 1's +20% speed and seed cut that to 32.6.

## The best way to play each one (model sweeps)

| Pressure | What the sweeps show |
|---|---|
| Purity | Buy contracts when they pay back. Assayers on staff make no measurable difference. |
| Pollution | **Scrubbers are essential**: without them, x0.24 earned by day 20 and the Launch site on day 41. **Recycling refuse early matters most**: without crushers and recyclers, day-5 earnings fall to x0.22 and the Mill waits 13.5 h instead of 0.6 h. Move up to Scrubber towers: tier 2 only gives x1.11 and tier 1 only x1.12, against x1.18. How tightly scrubbers are packed barely matters (x1.13 to x1.18). |
| Power | **Never ride a brownout**: x0.18 and the Launch site on day 53. Plants beat solar: solar only gives x0.88 and the Launch site 3 days later. How tightly plants are bundled doesn't matter. |
| Wear | **Depots don't pay for their floor.** One per 8 tiles gives x0.76, against x0.85 with none. One per 16 tiles gives x0.90, about break-even. Best play: let the floor wear, and build depots only for the two achievements. |
| Rust | Belt length between stages (1 to 6 tiles) changes nothing measurable (x0.99 to x1.02). |
| Charters | Depends on how well the player picks. Counting a charter's net demerits at 25% to 100% gives x0.90 to x0.94. |

## Your real floor under each pressure (engine sim)

Base: your floor at prestige 1, no pressures, makes $66.2k/s.

| Pressure | As it stands | With counters |
|---|---|---|
| Purity | **x0.03** | Every contract at the best grade ($766M): **x0.14**. Still broken: see below. |
| Pollution | x0.11. Smog 166 against 29 cleared, so the levy takes 90%. | With research and no scrubbers: x0.10. Every building under a scrubber: tier 1 tuned, levy 36%; tier 2 tuned, 8%; Scrubber towers untuned, 13%; towers tuned, 0%. |
| Power | x0.50: 90 kW used against 73 from the mains, volt 0.80, plus trips | Research: x0.61. **+11 solar panels on your free tiles: x1.00.** |
| Wear | x0.84: machines settle 24% slow | Hardened parts: x0.89 (no depots tried) |
| Rust | x0.91: $1.6k/s lost | Coated belts (60k RP): x0.98. Sealed lines: x1.00. |
| Charters | x0 until the first pick | 24 rolled charters: any one averages **x0.92** (range 0.59 to 1.44). **The best of each three averages x1.13.** A lapsed charter's penalty: x0.27. |

## Findings

1. **Pollution and power are now net boons for a strong player.** Their own achievements outweigh what they cost once scrubbers or plants are up. Pollution gives +5% value and +5% speed. Power gives +5% value, +8% speed and +10% mains. They have drifted easier since the stars were set on 12-04, measured by the stars' own metric (day-20 income at that commit, then today):

   | Pressure | 12-04 | Today |
   |---|---|---|
   | Power | 0.85 | 1.00 |
   | Pollution | 1.03 | 1.17 |
   | Wear | 0.70 | 0.84 |

   By the 0.97 and 0.85 lines, power is now 1 star rather than 2. Wear sits right on the line between 2 and 3 stars.
2. **The model is far kinder to pollution than a dense real floor.** Your floor makes 5.7× the smog its air clears (3.6× with the research), and nothing short of tuned tier-2 scrubbers over *every* building gets the levy under 10%. The model assumes complete, well-tuned cover from day 2, so pollution will feel much harder than 1 star to a real player, above all one who pastes a prestige-0 blueprint.
3. **Purity is a trap for prestige-0 layouts.** Your floor feeds recycled and byproduct goods back into its main lines. Under purity some arrive as low as 1% pure, machines with a minimum refuse them, and the head of each belt jams: analytics, the drone bay, the stress lab and the etchers starve. Even with every contract maxed, the floor makes x0.14, and the dossier and drone lines (over 80% of your income) never run. Blueprints carry into purity runs, but these layouts won't work there without purity sorters.
4. **Wear's counterplay doesn't pay.** Depots cost more floor than the speed they save, so the best play is to ignore them. Wear then becomes a flat 10–15% tax with nothing to decide.
5. **Rust is solved by one cheap research.** Coated belts (60k RP) leaves 2% of the loss, and Sealed lines leaves none. Nothing about layout matters.
6. **Charters reward skill and punish lapses.** A good pick gives +13% and a random one −8%. A lapse leaves about a quarter of income, as designed.
7. **Measurement:** day-20 income (what `--every` uses for stars) moves ±10% between near-identical runs. Total earned by day 20 is steadier. The model also needs to chase the four achievements above before "everything" means anything for power and wear.

## Options (nothing changed yet)

- Re-star power to 1 and keep wear at 3, or trim the boons from pollution's and power's achievements so a pressure can't come out ahead.
- Make depots worth their floor: a longer reach, or less floor for each depot.
- Give rust some layout weight: Coated belts later or dearer, or a bigger loss a point.
- Warn when switching to purity, or pasting a prestige-0 blueprint into a purity run, that recycled goods will jam machines that have a minimum.
- Teach the model the four missing achievements, and base stars on earnings rather than income.

## How to re-run

```
cd docs/balance/2026-12-13-pressures
node mk.js                                    # builds pace2.js: tools/pacing.js with strategy knobs
node batch.js solo.out.json solo.json && node table.js solo.out.json   # each pressure alone (~30 s)
node batch.js sweep.out.json sweep.json       # the strategy sweeps (~80 s)
SAVE=/path/to/save.json node floor2.js        # a real floor under each pressure (~2 min)
SAVE=/path/to/save.json node pur2.js          # purity with goods flushed, contracts by grade
SAVE=/path/to/save.json node chart.js         # 24 charters measured on the floor
```

The knobs in `pace2.js` (`o.knobs`) are `scrub` (best, none or a tier), `scrubUse`, `power` (best, brown, solar or plant), `bundle`, `wear` (best, none or depot), `depotEvery`, `depotFloor` and `recycle`. `o.player.ride` and `o.player.charter` cover rust and charters. The combinations pass can reuse `batch.js` with a list of mixes.

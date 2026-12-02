# Head start from prestige 2: seed money and a hand-me-down factory

The user's idea (2026-12-02): "starting at prestige 2, you get 'seed money' and a 'hand me down factory' which contains a basic factory setup in the first room that's pretty good and like 100k in seed money and 10k in RP." Nothing here is built.

## What it gives

Every fresh start at prestige 2 or higher begins with:

- **$100K seed money.** That's the Annex's price, so a veteran can buy the second room at once.
- **10K RP.** It buys a good part of the early research: everything up to Smart routing, Double doors and Bookkeeping costs about 25K RP in all, so the player picks which half they want first.
- **A hand-me-down factory in the Garage**: a fixed, decent starter layout, already built. For example two iron lines (purchaser → two smelters → seller) and a copper line (purchaser → crucibles → wire drawer → seller), laid out cleanly but not perfectly, with room left to improve it. It uses only buildings open at the start of a run, so nothing in it is locked.

## What the pacing model says

Measured with a scratch copy of `tools/pacing.js`, prestige 2, at the agreed flat speed (1.4×) and the agreed free 2× until the Foundry:

| Prestige 2 run | Annex | Mill | Foundry | Hangar | Launch site |
|---|---|---|---|---|---|
| Today's rules (1.1² speed) | 39 min | 65 min | 24.0 h | 2.6 d | 23.0 d |
| 1.4× speed | 30 min | 55 min | 18.5 h | 2.6 d | 18.0 d |
| 1.4× + free 2× until the Foundry | 13 min | 27 min | 13.5 h | 2.0 d | 19.8 d |
| **… + $100K and 10K RP** | **10 min** | **25 min** | **13.5 h** | **43 h** | **18.6 d** |

The model can't place a ready-built layout, so the hand-me-down isn't in these numbers. It mostly saves the first few minutes of building, which the model already does quickly.

**Reading it:** the seed is a nice welcome but a small effect, because the free 2× and the prestige speed already do most of the skipping. Together they take a prestige 2 run to the Mill in under half an hour, while the mid and late game (Hangar onwards) moves by hours, not days. That's the "skip the beginning, still struggle later" shape you wanted.

## Details to get right

- **Seed money isn't earnings.** It goes into `s.money` but not `s.earned`, so it doesn't count towards the money milestones, the staff odds (which slide with money earned) or the $250K free-2× unlock at prestige 0. The same goes for seed RP and the research milestones: only RP studied counts.
- **No refunds for the hand-me-down.** Each of its buildings is placed with `paid: 0`, so knocking it down gives nothing back. Otherwise the hand-me-down would be worth extra money.
- **Built from a blueprint.** The layout is a blueprint shipped with the game and stamped at the start with the existing `usableBp` code, free of charge. If a mechanic in play leaves part of it unusable, that part is left out the same way locked parts of a player's blueprints are.
- **Pollution and power are on from prestige 2.** The hand-me-down makes smog from minute one (pollution is prestige 2), so it must be small enough not to trip the levy before the player has a scrubber; and from prestige 3 it needs a power supply in the layout. Either give it a generator from prestige 3, or accept a brownout as the first thing the player fixes. My pick: include what the level needs, so the hand-me-down works the moment the run starts.
- **Player's choice.** The last start-over screen shows a tick box: "Start with a hand-me-down factory" (on by default). A player who'd rather paste their own Garage blueprint can untick it; the seed money and RP come either way.
- **Shown on that screen**, next to what carries over: "$100K seed money, 10K RP and a hand-me-down factory".

## Work

- Engine: in the fresh-start code (where `keepCount` staff are added), from level 2 add money and RP, and stamp the starter blueprint with `paid: 0`. ~25 lines plus the blueprint.
- UI: the tick box and the line on the last start-over screen.
- Words: names for "seed money" and "hand-me-down factory" in every look (e.g. Star Foundry "Startup grant" / "Surplus rig", Harvest Home "Inheritance" / "Old farmstead kit").
- Tests: seed doesn't count as earned; hand-me-down buildings refund 0; the starter layout runs and earns at levels 2–5.
- Pacing model: start prestige 2+ runs with the seed, and with the hand-me-down as starting lines.

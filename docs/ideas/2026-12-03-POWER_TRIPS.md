# Power: machines trip when the grid is overloaded

**Built** (work package 14). Names approved by the user 2026-12-03: see the spec's "Power trips and the rebooter".

The user's idea (2026-12-03): "when you end up taking more than supply, random machines start to malfunction. Every so often a machine might shut down for 3 minutes unless you manually reboot it (a new button in Inspect). A new building analogous to [the Tool crib] should exist in this prestige that can automatically go to a nearby unit and restart the machine (same radius and fix rate)." **Agreed 2026-12-03.**

## Today (prestige 3)

- One power pool for the whole factory, every room: the mains give 0.2 kW per floor tile owned; solar panels 2 kW; coal generators 8 kW while burning. No wiring; plants go anywhere.
- Purchasers and machines draw while working (0.5–3 kW); belts draw nothing.
- **Brownout:** when demand exceeds supply, every purchaser and machine runs at supply ÷ demand of its speed (`voltage`). Nothing stops.

## Plan

### Trips

- **Brownout stays**, and on top of it **machines trip** while the grid is overloaded.
- **Rate:** every 10 seconds of overload, a trip happens with chance equal to the overload (demand ÷ supply − 1, at most 1). At 10% over, about one trip every 100 s; at 50% over, one every 20 s; at double, one every 10 s.
- **Which:** a random working machine or purchaser, weighted by what it draws (seeded `random(s)`, so replays and tests repeat).
- **Tripped:** it stops and draws nothing for **3 minutes** of game time, then restarts by itself. Because it draws nothing, each trip lowers the overload: the grid sheds load until it fits, so things never spiral.
- **Reboot:** the inspector of a tripped machine has a **Reboot** button: free, instant, works while paused (like Unjam). Rebooting while still overloaded may well trip something again; that's the hint to add power.
- **Shown:** a red ⚡ mark with a countdown on tripped machines, a tripped count next to the ⚡ meter in the rooms bar, and a Ledger Conditions line ("Trips: 14 today, 31 machine-minutes lost").

### The rebooter

A new building, prestige 3 only (`mech: 'power'`), the twin of the Tool crib (`fixer`):

- Same reach, look interval and walker speed as the fixer, and the same research upgrades (`fixer2`, `fixer3`): handyman, then overhead arm, then drones. It reuses the fixer's code with a job type: reboot instead of clear.
- It looks for tripped machines in its reach and walks out to reboot them. No fee (the fixer charges for the goods it throws away; a reboot throws nothing away).
- Troubleshooter staff and the Butterfingers flaw work on it as on fixers.
- Unlocked by a research after Coal power (e.g. "Breakers", ~2,000 RP), $2,500 like the fixer.
- Names in every look come with the name sheet (avoid "Electrician": it's already a staff title).

## Notes

- **Why it's harsher than brownout:** brownout slows every machine evenly; a trip can stop the one machine a line depends on. That's the point: it makes power shortfalls worth fixing, not just tolerating.
- **Still within the game's rules:** no permanent loss, no fail state; trips are temporary and the rate is a fact the tip states ("Over by 20%: a trip about every 50 s").
- **Away pay and projection** measure the floor over a few minutes; trips settle within 3 minutes, so they fit.
- **Pacing:** the model treats brownout as a uniform slowdown. Measure trips on a few layouts in the engine and give the model's brownout an extra cost to match (the model may then build plants sooner).
- **Pressures** (2026-12-03-PRESTIGE_PRESSURES.md): trips come and go with power, whichever other pressures are on.
- **Tutorial and demo:** the prestige 3 topic in 2026-12-03-TUTORIALS_AND_DEMOS.md shows a trip and the Reboot button.

## Tasks (work package 14)

- [x] Engine: overload check every 10 s; trip a weighted random worker; `c.trip` seconds left; tripped machines skip work and draw nothing; `reboot(s, r, i)`.
- [x] Rebooter building: `BUILD` entry with `mech: 'power'`, research, fixer code generalised to a job type; staff perks apply.
- [x] UI: Reboot button in the inspector, ⚡ mark with countdown, tripped count by the meter, Ledger line, tip text with the rate.
- [x] Words in every look; art for the rebooter and the tripped mark in every look.
- [x] Tests: no trips at or under capacity; rate follows overload; a tripped machine draws nothing and restarts after 180 s; reboot works paused; rebooter reaches and reboots within the fixer's reach.
- [x] Pacing: brownout cost adjusted, prestige 3–5 bands hold.
- [x] Spec "Power, prestige 3" section, README.

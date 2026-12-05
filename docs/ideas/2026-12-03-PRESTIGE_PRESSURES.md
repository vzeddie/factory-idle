# Prestige with pressures you choose, and every member of staff kept

The user's idea (2026-12-03), replacing the separate "custom runs" plan: "after prestige 1, users can simply pick and choose mechanics. There can be short descriptions in the menu … (sub menu opens with switches to flip). Difficulty ratings. And prestige number is basically how many maximum you have enabled during a run. Like I can start with Power and not Purity to get prestige 1 complete." Then: "Lock your mechanics when you choose them. And also at any time you can give up and prestige again and pick fewer features. We can call features, pressures … I'd like to keep all staff between prestiges now too." **Agreed 2026-12-03. Built** (work package 10): see the spec's "Prestige with chosen pressures". Changes from this plan: rust without purity costs 2% of a good's value a point (the user's choice after the audit; it cost nothing before), and the stars come from income on day 20, not days to everything, which the model can't reach with power or wear on.

This is still just **Prestige**, not a new mode. On screen the five mechanics (purity, pollution, power, wear, rust) are now called **pressures**. In code they keep their names (`mech`, `MECHS`, `LEVELS`).

## The rules

- **Prestige N lets you switch on up to N pressures** (all five from prestige 5 on), in any mix. `full(N) = min(N, 5)`.
- **You choose when you start over, and the choice is locked for the run.** Changing it means starting over again.
- **Advancing:** start over from a run that owns the Hangar *and* had `full(N)` pressures on, and you go to prestige N+1. Prestige 0 runs have none and always count, so the first prestige works as it does today.
- **Giving up:** you can start over at any time, Hangar or not. If the run doesn't advance, you stay at prestige N and pick again, up to `full(N)`: fewer, the same, or a different mix. That covers the old "custom run" idea.
- **From prestige 5 on, advancing needs all five on.** Speed keeps rising to its 3× cap at prestige 10, as today.
- **Your prestige level sets speed (`speedOf`), seed money and RP (`seedOf`)**, whatever is switched on. A give-up start gets seed money again; that's fine, because it also costs the whole factory.
- **Example:** at prestige 1, pick Power. Reach the Hangar and start over → prestige 2, pick any two (say Power and Rust). At prestige 2, give up with Rust only → still prestige 2.

## Every member of staff is kept

- A fresh start, advancing or not, keeps **every** member of staff. The staff pick screen is removed, and `keepCount`, `PRESTIGE.keepMax` and the levels' "staff place" text go. Anyone you don't want can be dismissed in the Staff tab, as at any other time.
- As today, they rejoin on the bench with `paid` reset to a beginner's, so wages start small. Wages are a share of sales that grows with rooms owned, so a big roster costs almost nothing in the Garage.
- **Bought seats (`s.seats`) carry over** with the staff. Seats from research (25/50/100) come back only with that research. Until then a roster over the seat count stays, but no one new can be hired: the rule that already applies to old saves over the cap.
- **Perks and flaws of pressures that are off go dormant; they aren't re-rolled.** Today `fitStaff` re-rolls any perk whose mechanic isn't in play, which would permanently strip a Legendary's rust perk the first time someone plays without rust. Instead a perk for a pressure that's off shows greyed ("needs Rust") and does nothing that run, and it works again in a run with that pressure on. Dormant perks don't count toward wage weight. Flaws are the same. `fitStaff` keeps its job of fixing staff from old saves and the flaw rule at prestige 0.
- The hiring wait (60 s × staff^1.5) counts the kept roster, so a big crew waits a long time for its next hire. That's intended: it's the same rule as within a run.

## The Prestige sub-menu

Journal → Prestige card → **"Start over…"** (available at all times from prestige 1; at prestige 0 it still waits for the Hangar) opens the sub-menu:

- **A header that states the result as a fact**, for example "This run counts: starting over takes you to prestige 3", or "This run had 1 of 2 pressures on: starting over keeps you at prestige 2", or "Buy the Hangar for this run to count".
- **One switch per pressure, with the next run's cap**: "2 of 3 on". Flipping a third one when the cap is reached refuses with a toast, like the old staff pick.
- **For each pressure:** its name, a one-line description (new dictionary field `short`, in every look), and **difficulty stars (1–3)**. The full description `d` is behind a tap.
- **The default selection** is the pressures of the last run, plus, when advancing, the first one in `LEVELS` order not yet on. So a new player at prestige 1 sees purity preselected, which is the gentle route the game was tuned for, but can switch to anything.
- **The confirm screen** says what goes and what comes ("Your factory, money and research go. All N staff, blueprints and the names of what you've found come along. Speed 1.4×, seed $20K and 4K RP."). It also says that the 10-minute backups still hold this factory for about half an hour. No extra backup slot.
- **The current run's pressures are shown read-only** by the prestige level in the HUD and the Journal (e.g. "Prestige 2 · Power, Rust"). The Ledger's Conditions card already lists only the pressures in play.
- **No more teasers ("???") from prestige 1:** all five are shown. At prestige 0 the Prestige card keeps a single teaser for the idea ("Pressures: new rules you choose to play under").
- **The welcome card moves** from "first run at level N" to "first run with that pressure on". Package 11 hangs its tutorial and demo off the same moment (`legacy.demos[id]`).

## Difficulty stars, measured

- `tools/pacing.js --pressures power,rust` plays a run at a level with exactly those pressures on. The model already has an `always` option; this flag sets the list and clears the level's own.
- Each pressure's stars come from the **days it adds** compared with no pressures, at prestige 1 speed: 1 star under ~1.5 extra days, 2 under ~4, 3 above (cut-offs set from the five results so they spread out). They are stored as `stars` on each `LEVELS` entry; the agent copies them from the tool's output.
- The model plays perfectly, so stars measure lost time, not confusion. The user may adjust them by hand after playing; say so in a code comment.

## Each pressure works on its own

Until now each mechanic was only ever played on top of every earlier one (wear always with purity, pollution and power). Audit and test:

- Research and milestones with a `mech` must not require research from another pressure's tree. Check `reqs` across `RESEARCH`, and buildings with `mech`.
- Recipes and buildings a pressure brings must not need goods only another pressure makes. Check the washer, depot, scrubber and rebooter feeds.
- Rules that read two pressures (e.g. pollution from power plants, power drawn by scrubbers) must ask `mech()` for each and work with either one alone.
- A test runs each pressure alone for a few in-game hours on a small factory: it earns, nothing throws, and `live()` lists nothing unbuildable. A pacing check runs each pressure alone at prestige 1 and all five at prestige 5 in the band. All 31 combinations take about 17 s each in the model, so the tool gets an `--every` option for a full sweep that is run by hand, not in the tests.

## Engine

- `s.pressures`: the run's list, locked (save default: `MECHS.slice(0, full(level))` plus anything in `s.always`, so every existing save carries on exactly as it is). `mech(s, id) = s.pressures.includes(id)`. `s.always` folds into it on load and is then dropped.
- `counts(s) = canPrestige(s) && s.pressures.length >= full(level(s))`; the next level = `level(s) + (counts(s) ? 1 : 0)`.
- `prestige(s, pressures, now)`: any time from prestige 1 (from prestige 0 only once the Hangar is owned); refuses more than `full(next)` or an unknown id; keeps all staff and `s.seats`; records `pressures` and `counted` in `legacy.runs`. The `keep` argument and `force` go. (The dev build's "prestige here" button calls it with the full list.)
- `prestigeInfo` returns `next`, `counts`, `cap`, the default selection, speed and seed for `next`, and the staff count.
- `fitStaff`: dormant instead of re-rolled for pressures that are off (see above); `computeMods` and `wageWeight` skip dormant perks.
- `setLevel` (dev build): sets the level and `pressures = MECHS.slice(0, full(n))`, so it still behaves as it does today.
- Milestones: any run earns them (they're for that run only). The greyed list of earlier runs (package 13) is unchanged. The old "custom runs earn none" rule is dropped.
- Pacing model: kept staff are the whole crew of the last run (today `keepCount`, ≤ 3 Legendaries). Re-run every level's band; the bigger kept crew makes fresh starts faster, so expect to retune the seed or the crew's start.

## Tasks (work package 10, see the work-package table in 2026-12-03-OVERVIEW.md)

- [x] Engine: `s.pressures` with save migration from level and `always`; `mech()` reads it; `full`, `counts`; `prestige()` with a pressure list, give-up at any time, the next level from `counts`; `legacy.runs` records pressures and whether the run counted.
- [x] Staff: keep everyone and bought seats; remove `keepCount`/`keepMax`/the staff pick; dormant perks and flaws in `fitStaff`, `computeMods`, `wageWeight`; greyed perk lines on the staff card.
- [x] Each pressure alone: audit `reqs`, buildings and cross-pressure rules; fix what assumes an earlier pressure.
- [x] Pacing: `--pressures` and `--every`; stars per pressure into `LEVELS`; kept crew modelled; every level in its band (the Hangar band, as the test measures it; prestige 3 and up already didn't finish everything within 60 model days before this).
- [x] UI: the Prestige sub-menu (header fact, switches with cap, `short`, stars, tap for `d`), confirm screen, pressures by the level in the HUD and Journal, no teasers past prestige 0, welcome card on a pressure's first run.
- [x] Words: "pressure(s)" and each pressure's `short` in every look; `tools/skin-check.js` clean.
- [x] Tests: migration keeps every old save's mechanics; cap enforced; advancing only with the Hangar and a full set; give-up keeps the level; all staff and seats kept; a dormant perk survives a run without its pressure and works again after; each pressure alone runs and earns; seed and speed follow the level.
- [x] Spec section (replacing "kept staff" in "Prestige"), README.

## Future pressure idea — Per-machine tuning

Proposed for a future expansion. In a run with this pressure, each machine purchases and applies its own tuning. Tuning one iron smelter leaves every other iron smelter at its own level. A new machine starts at base speed. After its first purchase, the player can freely select any active level from 1 through the highest level purchased for that machine.

This gives players a reason to tune the bottleneck in each production line. The same kind of machine might run at level 6 in a long line with plenty of feed and at level 1 beside a slower downstream machine. The inspector should show both the active and highest purchased level for the selected machine.

For the expansion design, decide what opens tuning, how per-machine prices scale, and how Mastery is earned under this pressure. Moving a machine should carry its tuning with it. Blueprint copies should start with fresh tuning so copying a layout keeps the placement pattern without duplicating purchased upgrades.

## Future pressure idea — Oversized

In an Oversized run, existing nodes occupy more floor space. A one-square node takes two squares, a two-square node takes four, and a four-square node takes six. The larger footprints make players rethink fits, routing and connections in the same rooms.

Possible footprints are 1×2, 2×2 and 2×3, respectively. Decide the shapes, default port positions and treatment of any other footprint sizes during design. Larger nodes can turn 90° when the footprint fits. Their input, output and waste ports rotate with the footprint while the icons stay upright. Retooling lets players move those ports as its research becomes available.

This is a selectable Pressure for existing nodes. [Megaworks](2026-12-02-EXPANSION_IDEAS.md) is the separate expansion idea for adding new large machines.

## Future pressure idea — Intake Limits

Sellers and research buildings can accept only so many goods per second. Their open inputs share that building's intake rate. When goods arrive faster than it can accept them, they queue on the incoming belts and can back up the line.

This makes selling or studying surplus goods a capacity choice. Players can spread a flow across multiple buildings or reduce upstream output. The inspector should show the intake rate and whether the building is at capacity. Set the rates and how they scale for larger buildings during balancing.

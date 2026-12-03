# The Ledger: power and smog over time, graphs per run, totals across runs (work package 25)

The user's ideas (2026-12-03, fourth batch): "For Power and Smog, add in the Journal Ledger graphs for them (percentages over time)"; "All Journal Ledgers graphs should restart at every prestige"; "Ledger should keep a tally of total money, research, goods sold, goods researched across all prestiges but the main metrics are specifically for the current run." **Agreed 2026-12-03. Built** (work package 25): see the spec, "Ledger history: power and smog, per run, all runs".

## Today (read the code to confirm)

- The Ledger's graph reads `s.hist`: a point `[time, money earned, research earned]` every 5 minutes, halving its density past 120 points (`HIST`, `record` in `src/engine.js`).
- `s.hist` lives in the run's state, so a fresh start begins a new one. **Check that the graph really restarts after a prestige** (time axis included: `born`, `skew`); if anything carries over (a device cache, the page's own copy), fix it. The user reports it should restart, so test it.
- Earlier runs are in `legacy.runs` (level, money earned, RP, start and end, pressures).

## The plan

1. **Two new series in the same history:** each point gains power use as a share of supply (`use ÷ supplied`, 100% = everything drawn; over 100% is a brownout) and smog as a share of what the air clears (`smog ÷ clearing`, 100% = the levy starts). Old points without them are fine (gaps).
   - Each point takes the **average over its interval**, not the reading at that instant, so a brownout between two points shows (keep a running sum in the state, cleared when a point is recorded).
   - The Ledger shows a power graph only in runs with power on and a smog graph only with pollution on, each with a line at 100% and the share on the axis.
2. **Every graph is this run's.** Confirmed by a test: after `prestige()`, `s.hist.pts` is empty and the first point is from the new run.
3. **Totals across every run**, in a small "All runs" card under the run's own figures: money earned, research earned, goods sold, goods studied, summed over `legacy.runs` plus this run. The big figures at the top stay this run's.
   - `legacy.runs[]` gains `sold` and `studied` (counts) from now on. Old runs have no counts: the card says "since vX.Y.Z" for goods (the version this ships in) and counts money and research from every run.

## Tasks (work package 25; see 2026-12-02-AGENT_TASKS.md)

- [x] Power and smog shares averaged per history point; old saves' points load.
- [x] Ledger: power and smog graphs (only with their pressures on), 100% line.
- [x] Graph restarts at every fresh start (test; fix if not). Checked first: it already did (`prestige()` starts from `newState()`; the page reads only `S.hist`), so only the test was added.
- [x] "All runs" totals card; `sold` and `studied` recorded per run. The "since" version is not fixed in the code: the page stamps `legacy.goodsFrom` with its own version the first time it loads a save that has runs without counts.
- [x] Words in every look; `tools/skin-check.js` clean.
- [x] Tests: averages, restart after prestige, totals with and without counts.
- [x] Spec, README. Release: **minor** (see 2026-12-03-VERSIONING.md).

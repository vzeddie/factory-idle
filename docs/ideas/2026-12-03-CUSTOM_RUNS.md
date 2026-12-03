# Custom runs: pick your mechanics

The user's idea (2026-12-03): "Starting at prestige 1, allow a player to turn on and off features … purity, rust, power etc … mix and match. It would cause their entire factory to start anew (seed money based on their prestige) and it would not count towards unlocking the next prestige but it's like a Custom Prestige." **Agreed 2026-12-03, with both decisions below as recommended.** Nothing here is built.

## Verdict

Yes. It's cheap, because the engine already has most of it: `mech(s, id)` decides per mechanic whether it's on, and `s.always` already turns mechanics on regardless of level (old saves use it for purity; the dev build's level switch uses the same idea). A custom run is a fresh start with an explicit list instead.

## How it works

- **Where:** Journal → Prestige card, a second button next to "Start over…": "Custom run…". Shown from prestige 1.
- **Choosing:** one toggle per mechanic the player has reached (purity at prestige 1+, pollution at 2+, …). Mechanics not reached yet show as "???" and can't be picked.
- **What it starts:** a fresh factory, exactly like a prestige start: the seed money and RP of their prestige level, their prestige speed, kept staff picked the same way, blueprints carried. Only the mechanics differ.
- **The state:** `s.custom = ['purity', 'rust']` (or null for a normal run). `mech(s, id)` checks `s.custom` when it's set, and the level otherwise. Everything gated by `mech` (research, milestones, buildings, staff perks and flaws via `fitRoster`) follows by itself.
- **No progress:** a custom run can't prestige: the start-over card says "Custom runs don't count towards prestige N+1. Start a normal run to go on." Its prestige level doesn't change.
- **Getting back:** "Start a normal run" from the same card is a normal fresh start at their level.
- **The factory left behind** goes into a kept backup slot that the 10-minute backups (`BACKUPS = 3`) don't overwrite, so a player who regrets it can restore their real factory from Menu → Backups. One kept slot, replaced by the next custom start.
- **Shown everywhere it matters:** a "Custom" tag by the prestige level in the HUD and Journal, and the Ledger's Conditions card lists only the mechanics on.

## Decided

1. **Custom runs earn no milestones.** The Journal says so on the custom run's card.
2. **Only mechanics already reached** can be picked; later ones show as "???".

## Tasks (work package 10, see the work-package table in 2026-12-03-OVERVIEW.md)

- [ ] Engine: `s.custom` (save default null); `mech()` reads it; `customStart(s, list, keep)` built on `prestige()` without raising the level; `canPrestige` false in a custom run.
- [ ] Kept backup slot for the factory left behind (`src/ui.js` backups).
- [ ] UI: "Custom run…" picker with one toggle per reached mechanic, the staff pick, a confirm screen; "Custom" tag; start-over card text.
- [ ] No milestones in a custom run (`discover` skips them when `s.custom` is set).
- [ ] Tests: `mech` with `s.custom`; no prestige from a custom run; seed and speed match the level; roster refit drops perks and flaws of mechanics turned off.
- [ ] Spec section, README.

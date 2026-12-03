# Four new looks: Living Reef, Stardust, Encore, Lullaby Works

The pitches are in 2026-12-02-THEME_IDEAS.md. This is the plan for building them. **Living Reef: Built** (work package 4). **Encore: Built** (work package 5). **Stardust: Built** (work package 6). Lullaby Works is not built yet.

## Order and where each opens

| # | Look | Kind | Opens | Why this order |
|---|---|---|---|---|
| 1 | Living Reef | educational (🧠) | starting pick | Reuses Greenwood's fact plumbing; biology facts are easy to source |
| 2 | Encore | fun | prestige 1 | No facts, quickest to write; gives prestige 1 a third new look |
| 3 | Stardust | educational (🧠) | starting pick | Facts need the most care (nucleosynthesis is easy to get subtly wrong) |
| 4 | Lullaby Works | fun | prestige 1 | Softest palette; the hardest art to make readable on the floor |

That gives 9 looks: 5 starting picks (Foundry Floor, Harvest Home, Greenwood, Living Reef, Stardust) and 4 at prestige 1 (Star Foundry, Arcane Works, Encore, Lullaby Works).

## Before the first one: two prerequisites

1. **Compact picker and the Look sub-menu** (2026-12-02-THEME_SWITCHING.md). The new-game picker is already a phone screen tall with three choices; five need a grid. Build that first.
2. **"???" for locked looks**, also in THEME_SWITCHING. Otherwise the menu at prestige 0 lists four names the player can't use.

## Per look, the work (Greenwood, PR #36, is the worked example)

1. **Name sheet first, for your review**: every good, machine, building, research, milestone, staff title, perk, flaw, mechanic word, money and RP unit — ~350 entries. Published for review before any art, as for sci-fi and fantasy.
2. `src/words.js`: a new column on every entry; `SKINS` entry (`first`, `edu`); `FACTS` for educational looks (one per good, ~45).
3. `src/art-<id>.js`: ~33 goods, ~47 machines (animated), the special buildings, 9 floors, walls, textures, staff sprite; `A.addSkin`.
4. `build.js` art list, a `:root[data-skin]` colour block in `src/style.css`, the art test.
5. `node test/…`, `node tools/pacing.js` (must not change), `node build.js && node tools/skin-check.js`.
6. README and the spec's "Skins" section.

Roughly the size of PR #36 each.

## Rules each must keep (from earlier feedback)

- Nothing on the floor is drawn or named as a whole building: no roofs, gables, sheds or towers. A reef "nursery" is a frame or rack, a concert "venue" is a stage rig.
- Short RP units (the HUD clips long ones): Reef "logs", Stardust "spectra" may clip — test it, fall back to "data".
- Facts never give away a recipe. Anything not real science gets the red "Game licence" note.
- **Facts must be checked against sources**, not written from memory. THEME_IDEAS.md's sample facts are unchecked. For Stardust in particular: GW170817 and kilonova gold are real, but "much of Earth's gold" is still debated — word it with "probably".

## Look-specific notes

- **Living Reef**: rust → bleaching is a lovely fit. The final good "Atoll" needs a red note (atolls take a sinking volcano and ~100,000+ years).
- **Stardust**: the periodic-table goods list from the pitch is a new UI feature, not a reskin. I'd leave it out of the first version and add it after, if you still want it.
- **Encore**: staff ranks busker → session player → headliner → legend map onto Common … Legendary rarity names, not titles. Avoid real band or song names.
- **Lullaby Works**: the dreamcatcher as scrubber is good; keep nightmares mild (no horror art) so it stays a calm look.

## Size

The HTML is 683 KB with five looks (432 KB before any). Four more adds roughly 250 KB, to ~930 KB; the APK grows less (it's compressed). Fine for a single file, but worth knowing if you plan many more: past ~10 looks I'd lazy-load art per look.

## Tasks (work packages 4–7, one look each, strictly one after another; see 2026-12-02-AGENT_TASKS.md)

For each look (ticked for Stardust, after Living Reef and Encore; untick for the next look):
- [x] Name sheet: every dictionary entry in `src/words.js` for the new column, plus money and RP units. Publish it for the user's review and **stop until they approve it**.
- [x] Facts (educational looks only): one per good, each checked against a source; red "Game licence" notes where needed.
- [x] `src/words.js`: the column, the `SKINS` entry (`first` for Living Reef and Stardust; `edu` for both), `FACTS`. Encore: neither flag, no facts.
- [x] `src/art-<id>.js`, `build.js`, `src/style.css` colour block, the art test.
- [x] `node test/engine.test.js`, `node tools/pacing.js` (unchanged), `node build.js && node tools/skin-check.js`; screenshots of the picker, the Garage and a late room for the user.
- [x] README and the spec's "Skins" section.

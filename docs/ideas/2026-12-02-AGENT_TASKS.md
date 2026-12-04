# Work packages for agents (2026-12-02 plans)

The 2026-12-02 plans are split into **work packages**, one agent each. A package groups plans that touch the same code, so its agent reads that code once; packages are kept apart where their code doesn't overlap, so they can run side by side. Each plan file ends with a "Tasks" checklist; tick it as you go.

## At a glance

| # | Package | Plans | Main code | Can start | Size |
|---|---|---|---|---|---|
| 1 | Floor and looks UI | CLEAN_FLOOR_SETTINGS, THEME_SWITCHING | `src/ui.js` (Menu, floor draw, picker), `skinOpen`/`chooseSkin` in `src/engine.js`, `src/style.css` | now | medium |
| 2 | Staff and goods balance | STAFF_REACH_RARITY_WAGES, RAW_GOODS_SALES | `src/engine.js` staff (RARITY, reach, makeStaff, wages) and goods (ITEMS, saleValue, labValue), staff card in `src/ui.js` | now | medium |
| 3 | Speed, prestige and seed | PRESTIGE_SPEED, GAME_SPEED_UNLOCKS, SEED_MONEY | `clock`/`speedOf`/`prestige()` in `src/engine.js`, speed button and frame loop in `src/ui.js`, `tools/pacing.js` | now | medium |
| 4 | Living Reef look | NEW_THEMES (+ THEME_IDEAS pitch) | `src/words.js`, new `src/art-reef.js` | after 1 is merged | large |
| 5 | Encore look | NEW_THEMES | `src/words.js`, new art file | after 4 is merged | large |
| 6 | Stardust look | NEW_THEMES | `src/words.js`, new art file | after 5 is merged | large |
| 7 | Lullaby Works look | NEW_THEMES | `src/words.js`, new art file | after 6 is merged | large |
| 8 | Charters (prestige 6) | spec: "Plan: prestige 6 and beyond" | `LEVELS`, `bonuses()`, the start-over screens | **reopened** (2026-12-03): ask the user first; see 2026-12-03-CHARTERS.md | medium |
| 9 | Megaworks expansion (prestige 7) | EXPANSION_IDEAS | engine machines, pacing, art in every look | **reopened** (2026-12-03): ask the user first | very large |

Skipped, no package: SPLITTER_THROUGHPUT.

## Order and conflicts

```
1 ──► 4 ──► 5 ──► 6 ──► 7
2 ─┐
3 ─┘   (8 and 9: reopened, ask first)
```

- **1, 2 and 3 run in parallel** from `main`. They touch different parts of `src/engine.js` and `src/ui.js`; a merge of `main` before the PR should resolve cleanly or with small hand fixes.
- **2 and 3 both move the pacing model.** Merge 2 first. Package 3 then merges `main`, re-runs `node tools/pacing.js` (and `--prestige 1` … `5`) and fixes the band before its own PR.
- **Looks run strictly one at a time.** Each adds a column to every entry in `src/words.js` (hundreds of lines), so two at once conflict on every line. Each needs package 1's sub-menu and compact picker first.
- **Charters (8) adds dictionary entries.** A look package in flight when 8 merges must add its column to those new entries too (the completeness test will say which).
- **Package 9 starts with questions for the user**, not code: which machines, and a name sheet.

## Every agent: how to start

Read only what your package needs:

1. This file, `2026-12-02-OVERVIEW.md`, and your package's plan files in full.
2. `README.md`, "Develop" and the table of files below it.
3. The spec sections your plans name (`docs/foundry-floor-v2-spec.md`; search its headings, don't read all ~560 lines).
4. Code: `src/engine.js` is ~2,900 lines and `src/ui.js` ~2,500. **Don't read them whole.** Grep for the functions and tables named in your plan's Tasks (each names them) and read around them. Balance tables are at the top of `src/engine.js`; every on-screen name is in `src/words.js`.

Each package then:

- Works on its own branch from `main`.
- Runs `node test/engine.test.js`, `node tools/pacing.js` (every room and the whole game in the 24–40-day band), `node build.js`, and for anything with on-screen words `node tools/skin-check.js` (needs Playwright; it's installed in cloud sessions).
- Adds a note to the spec ("… (added after …)" sections, as the others do) and updates the README if players see the change.
- Ticks its plan's Tasks checklist and marks the plan **Built** at its top.
- Opens a PR. Merge only when the user says so. Every push to `main` publishes a release.
- **Says its release kind** (the full rule, and how the user overrides it, is in `CLAUDE.md` at the root; see also 2026-12-03-VERSIONING.md): in the PR description, "Release: major|minor|patch", and as a label `release:major`, `release:minor` or `release:patch` (create it with `gh api` if missing). The user's meaning: **X (major)** large changes, expansions, big balance passes, reworked mechanics such as Retooling; **Y (minor)** smaller balances like tuning numbers, cosmetics like looks, accessibility options; **Z (patch)** small bug fixes and small UI changes like the build info in the Menu. Refer to releases as vX.Y.Z.

## Rules from the user that every package keeps

These are settled; don't re-ask.

- Ratios clean in the Garage, deliberately awkward after it. Helpers show facts (rates, busy %), never "build N of X".
- Problems show by default (back-ups, jams); forgiving behaviour is an opt-in.
- No seller or lab throughput caps, no market prices.
- Mechanics are predictable: no exponential losses, no debt.
- Nothing on the floor is drawn or named as a whole building, in any look.
- Every name exists in every look; `tools/skin-check.js` must find no leaked words.
- Prestige mechanics are *pressures* the player picks at each start, up to their prestige level, in any mix (2026-12-03-PRESTIGE_PRESSURES.md). Each must work on its own and with any other. Its welcome card shows on the first run with it on.
- On screen, milestones are called achievements (2026-12-03-ACHIEVEMENTS.md); code and saves keep `mile`.
- Every new prestige mechanic comes with a short tutorial topic and a tiny demo line on the first run with it on (2026-12-03-TUTORIALS_AND_DEMOS.md). Any later mechanic adds its own.

## Package briefs

### 1. Floor and looks UI
Settings to hide arrows and floor warnings; paid look switching (prestige 0: starting looks; prestige 1: every look; price ladder per run, $50K ×10 to $50M); first-switch confirm; greyed Use button; "??? · N more looks" with no locked names; Look sub-menu and a compact grid shared with the new-game picker. Done when: both settings persist per device, switching charges and greys correctly at prestige 0 and 1, no locked name shows at prestige 0, the picker fits five looks on a phone screen.

### 2. Staff and goods balance
Reach ladder up to 9×9 with per-rarity rolls; no guaranteed Rare; Rare odds from 0; wages under 0.01% become 0 with a themed line; raw goods, slag and scrap sell and study for a tenth. Done when: tests from both plans pass and the pacing band holds.

### 3. Speed, prestige and seed
Prestige speed 1 + 0.2n capped at 3×; every speed-up together capped at 15×; free 2× until the Foundry (from $250K at prestige 0, from minute one after); seed money and RP ($10K/2K doubling to $160K/32K at prestige 5) not counted as earned. Done when: the pacing model knows free 2× and seed, the band holds at prestige 0, and each level from 1 to 5 stays in its band after retuning.

### 4–7. One look each
Name sheet first, **stop for the user's approval**, then facts (educational looks), dictionary column, art, colours, tests, screenshots. Living Reef and Stardust are starting looks with facts; Encore and Lullaby Works open at prestige 1.

### 8. Charters (reopened 2026-12-03)
Plan: 2026-12-03-CHARTERS.md. **Start by asking the user** the questions in it (Charters is a true prestige, already decided; ask how the charter is picked and what is traded), then propose the charter list. Build after they answer.

### 9. Megaworks (reopened 2026-12-03)
See EXPANSION_IDEAS, "Questions to ask first". The user has decided it is an expansion of the whole game, outside prestige (no pressure, no `LEVELS` entry). **Start by asking the user** the rest (where it opens, how long the game becomes, which machines, fixed sides), then a name sheet. Build after they answer.

## Asking the user first (packages 8 and 9)

Both packages begin with questions, not code. Use the question tool, at most four a batch, recommended option first; write the answers into the plan under "Decided" before building. Don't guess an answer because a recommendation exists: the recommendations are starting points.

## More packages (2026-12-03)

Packages 10–26 are in 2026-12-03-OVERVIEW.md, which also lists what's done and what to run next. They follow the same "how to start" and "rules" sections above.

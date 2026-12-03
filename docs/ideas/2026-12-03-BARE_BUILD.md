# A bare build: the whole game in the original look only

The user's idea (2026-12-03): after measuring the build (≈800 KB, none of it minified), "build a 'bare' version of the html and a dev version of bare where it's just the original theme … a system to just build the simple bare versions dropping all themes except the original." **Agreed 2026-12-03. Built** (work package 16): see the spec's "The bare build", which also lists where it differs from this plan. Work package 16, after packages 10 and 11 (both rewrite code the bare build must keep working).

## What it is

`node build.js` keeps making `factory-idle[-vX.Y].html` and `…-dev.html` (the full game) and now also makes the **bare** pair:

- `factory-idle-bare.html` and `factory-idle-bare-dev.html` (versioned: `factory-idle-vX.Y-bare.html`, `…-bare-dev.html`).
- Every mechanic, research, milestone and pressure exactly as in the full build. Only the looks are gone: **Foundry Floor stays, every other look is dropped.** "The original" is whichever look is first in `SKINS` (today `industrial`), never a hard-coded id.
- For: quick mechanics testing and a smaller file. Not for: the release APK, which stays the full game.

**Expected size** (to be measured, not promised): the full file is ≈800 KB; each look adds ≈30 KB of art plus a dictionary column, so bare should land near 450–500 KB, or about 55–60% of full. The agent reports the real numbers.

## Why it's feasible (checked 2026-12-03)

- Each look's art is its own file (`src/art-<id>.js`) that registers itself with `art.js`'s `addSkin`. Leaving a file out of the `@@ART@@` list is enough; `useSkin` already falls back to the industrial art for an unknown id.
- The dictionary (`DICT` in `src/words.js`) is plain data with no functions: 26 tables, ≈94 KB as JSON, plus ≈15 KB of facts (`FACTS`). Every entry holds one column per look in `SKINS` order, so keeping column 0 keeps the original names.
- The engine and UI already tolerate one look: `Words.use` falls back to the first look for an unknown id, and the new-game picker is skipped when fewer than two looks are on offer (`first.length < 2` in `src/ui.js`).

## How

1. **Cut the dictionary at build time, not at run time.** Slicing at run time saves no bytes. `build.js` loads `src/words.js` in Node (it already exports `DICT`, `FACTS`, `SKINS`), keeps the first `n` columns of every entry (`n = 1` for bare), and writes the result back into the page in place of the data. Put one marker pair around the data in `words.js` so the source file stays readable and the full build is byte-for-byte what it is today. The slicer must know the shapes: a plain entry is `[a, b, c…]`; an entry with several fields (a name and a description) is an array of arrays; `"Name|Names"` plurals stay as one string. Anything it can't recognise fails the build loudly.
2. **Only the listed art files go in.** `build.js` takes the art list from one array, and bare uses just `art.js`. The same step drops every look's block in `src/style.css` (per-look colours and fonts), marked the same way if they aren't already.
3. **One flag for the interface**, like `@@DEV@@`: `@@BARE@@`, or better, derived at run time from `Words.SKINS.length < 2` so there's nothing to keep in sync. It hides: Menu → "Look ›", the look-switch confirm, "??? · N more looks", and any sentence that mentions looks (the prestige welcome, the tutorial and the settings text). Search `src/ui.js` and the dictionary for "look".
4. **Saves.** The save format doesn't change. A bare build reads and writes the same save keys as its full twin (`foundry-floor-save`, `foundry-floor-dev-save`), so a tester can open a real save in bare. A save made on another look shows in the original look and keeps its look field, so going back to the full build shows it again. Bare never charges for or changes the look. A test covers this round trip.
5. **Release.** `.github/workflows/release.yml` already uploads `dist/factory-idle-$VERSION.html` and `-dev.html`; add the two bare files to the same upload. The APK stays built from the full file. (If the user would rather not clutter releases, drop this one step; the files still build locally.)
6. **Guard against rot.** A new look (Lullaby Works, Jade Dispensary, any later one) adds a file and a column and changes nothing here, because bare keeps only the first look. The test below fails if that stops being true.

## Rules to keep

- The full build is unchanged: same output, same tests (`node test/engine.test.js` still checks every look).
- No look-specific names, art or facts in bare: the check is against the actual built text, not the source.
- `tools/skin-check.js` (Playwright) learns to open a bare file and walk the first screens.
- The pacing tool and engine tests read `src/` directly and don't change.

## Tasks (work package 16, after 10 and 11; see 2026-12-03-OVERVIEW.md)

- [x] `build.js`: a bare variant of `page()`: art list, CSS, and dictionary cut to the first look; file names; the existing `dev` loop makes four files.
- [x] `src/words.js`: markers around `DICT` and `FACTS`; the build-time slicer with shape checks; `src/style.css`: markers around per-look rules if missing.
- [x] `src/ui.js` and the dictionary: hide everything about looks when only one is present; no leftover "look" wording.
- [x] Save round trip: a save from the full build opens in bare and back, look field kept.
- [x] `.github/workflows/release.yml`: upload the bare pair next to the full pair (leave the APK step alone).
- [x] `test/bare.test.js` (or a section of the engine test): build bare in a temp directory; assert exactly one look in `Words.SKINS`; assert no other look's name, art id or facts appear in the text (every `SKINS[i].n` and `.id` for `i ≥ 1`, plus a sample of names from each column); assert the page's script parses and the engine runs a few simulated minutes; assert the size is under the full build's by at least 30%.
- [x] `tools/skin-check.js`: open bare, check no console errors and no look menu.
- [x] README: a "Builds" note (what bare is, file names, that the APK is full); spec: a short section.
- [x] Report the real sizes (HTML and gzip) of all four files.

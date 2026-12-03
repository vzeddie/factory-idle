# About the game, and build info in every save (work package 20)

The user's ideas (2026-12-03): "Save files should contain meta info like version of the game and the short commit hash for debugging purposes" and "Menu should contain About Game button that opens a modal containing version, commit hash, release date, and a link to the GH repo". **Agreed 2026-12-03.** Nothing here is built. Small; can run any time.

## Build info

- `build.js` already fills `@@VERSION@@` into `src/ui.js`. Add `@@COMMIT@@` (short hash) and `@@DATE@@`:
  - commit: `GITHUB_SHA` in Actions (first 7 characters), else `git rev-parse --short HEAD`, else `unknown`; add `-dirty` when `git status --porcelain` shows changes to `src/` locally.
  - date: the commit's date (`git log -1 --format=%cs`), so rebuilding the same commit gives the same file; `unknown` without git.
- The release workflow's checkout already has full history (`fetch-depth: 0`); the Pages workflow needs at least a shallow checkout with the commit, which it has.
- The bare build (package 16) gets the same values.

## In every save

- `S.meta = { v, commit, saved }` written at each save (`persist`, the file export, the 10-minute backups): the version and commit that wrote it, and when.
- `S.meta.first = { v, commit }` set once, when the factory was created, and kept: "made in v1.4, last saved by v2.3".
- `load()` ignores `meta` for play (it's for debugging) but keeps it, and never refuses a save over it.
- Shown in Menu → Backups next to each backup ("v2.3 · a1b2c3d"), so a bug report can say which build wrote a save.

## About the game

- Menu → **"About the game"** opens a modal: the game's name in the look in use, version, commit (tap to copy), release date, build kind (release, dev, bare), and a link to the repository on GitHub (`https://github.com/vzeddie/factory-idle`, opens in a new tab; on Android it opens the browser). Plus the font's licence line that's already in the page.
- The Menu's existing line ("Foundry Floor v2.3 (dev build)") stays and becomes the button.

## Tasks (work package 20; see 2026-12-02-AGENT_TASKS.md)

- [ ] `build.js`: `@@COMMIT@@`, `@@DATE@@` for every build (full, dev, bare).
- [ ] Save: `S.meta` with `first`; written on every save path; kept on load; shown in Backups.
- [ ] About modal from the Menu; copy commit; repository link.
- [ ] Tests: a built page has a 7-character commit or `unknown`; a save round trip keeps `meta.first`; old saves without `meta` load.
- [ ] README ("Reporting a bug: Menu → About the game"), spec.

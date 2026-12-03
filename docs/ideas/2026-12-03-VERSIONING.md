# Versions as vX.Y.Z, chosen for each change (work package 26)

The user (2026-12-03): "I'd like to change the way versioning is done. Can Claude be sure to reference game changes with vX.Y.Z instead? X would be large changes including expansions, big balances, larger changes like the recent Retooling changes, etc... Y would be smaller balances like tuning numbers, adding cosmetics like themes, adding accessibility options. Z would be small bug fixes or small UI changes like adding the build info to Menu." **Agreed 2026-12-03. Built** (work package 26): the first release after it is v2.33.0.

## The rule (also in 2026-12-02-AGENT_TASKS.md, for every agent)

| Bump | For | Examples from this game |
|---|---|---|
| **X (major)** | large changes: expansions, big balance passes, reworked mechanics | Retooling I–III, Megaworks, pressures, scrubber or power plant tiers |
| **Y (minor)** | smaller balances (tuning numbers), cosmetics (looks), accessibility options, new achievements | a new look, text size, a price change |
| **Z (patch)** | small bug fixes, small UI changes | build info in the Menu, a typo, a misaligned button |

Every PR says its bump in its description ("Release: minor, vX.Y+1.0") and carries a label `release:major`, `release:minor` or `release:patch`. Plans and notes refer to releases as vX.Y.Z.

## Today

- `.github/scripts/next-version.sh` tags each release `vX.Y` with Y + 1; a new major comes from `.github/major` (now 2). The latest is v2.32.
- `build.js` accepts `vX.Y` or `dev`; `android/build-apk.sh` turns `vX.Y` into versionName X.Y and versionCode X×10000+Y (v2.32 → 20032).
- Docs-only pushes don't release (`paths-ignore: ['docs/**']`).

## The plan

- **Picking the bump:** the release workflow finds the PR merged into the commit (`gh api repos/{owner}/{repo}/commits/{sha}/pulls`) and reads its `release:*` label. No PR or no label: **minor** (what every release is today). A push to main without a PR (rare) is minor too. The "Run workflow" button gets an input to choose.
- **Numbering:** the newest `vX.Y` tag counts as `vX.Y.0`. From v2.32: a patch is v2.32.1, a minor v2.33.0, a major v3.0.0. Old tags stay as they are.
- `.github/major` is retired (a `release:major` label does its job); delete it and its mention in the script.
- **Labels:** the package creates the three labels in the repository once (`gh api repos/{owner}/{repo}/labels`), with short descriptions from the table above.
- **build.js** accepts `vX.Y.Z` (and still `vX.Y`, to rebuild an old tag). The About modal and save `meta` (package 20) show the full version.
- **APK:** versionName X.Y.Z; versionCode X×1,000,000 + Y×1,000 + Z, which is above every old code (v2.32 was 20032; v2.33.0 is 2,033,000), so updates still install over old versions. Y and Z must stay under 1,000 (a check in the script). Built: the APK names and codes it so; an old `vX.Y` counts as `vX.Y.0`.
- **Agents:** 2026-12-02-AGENT_TASKS.md tells every agent to label its PR and state the bump (done with this plan, so it applies already; the label does nothing until this package ships).

## Tasks (work package 26; see 2026-12-02-AGENT_TASKS.md)

- [x] `next-version.sh`: three-part tags, bump from the PR label (default minor), the button's input; retire `.github/major`.
- [x] `release.yml`: pass the bump; keep the "already released" check working with three-part tags.
- [x] Create the three labels.
- [x] `build.js`, About modal, save meta: `vX.Y.Z` (About and meta already show whatever version the build carries).
- [x] `android/build-apk.sh`: versionName and versionCode as above, with the check.
- [x] Test the script locally against a fake tag list (v2.32 → patch/minor/major) without pushing tags: `test/next-version.test.sh`, a throwaway repo and a fake `gh`; the release run runs it too.
- [x] README "Releases" section: the three kinds and the label. Release: **minor** (it changes how releases work, not the game).

# Notes for Claude

## Releases: you pick the kind, the user can override it

Every merge to `main` publishes a release numbered `vX.Y.Z`. The merged PR's label decides which number goes up (`.github/scripts/next-version.sh`); a PR without one is a minor release.

**When you open a PR, choose its kind yourself.** Don't ask the user.

| Kind | Label | For |
| --- | --- | --- |
| major (X) | `release:major` | large changes: expansions, big balance passes, reworked mechanics (Retooling I–III, pressures, scrubber or power plant tiers) |
| minor (Y) | `release:minor` | smaller balances (tuning numbers), cosmetics (a new look), accessibility options, new achievements, changes to how releases work |
| patch (Z) | `release:patch` | small bug fixes, small UI changes (build info in the Menu, a typo, a misaligned button) |

If a PR spans several kinds, choose the biggest. Docs-only PRs don't release, so they need no label.

1. Add exactly one label: `gh api repos/vzeddie/factory-idle/issues/<n>/labels -f "labels[]=release:<kind>"`.
2. Start the PR description with `Release: <kind>, v<next>` and one line on why that kind was chosen. Look up the newest release with `gh api repos/vzeddie/factory-idle/releases/latest --jq .tag_name`.
3. In your reply, say which kind you chose and why, in one line, so the user can change it.

**The user's choice always wins.** They can override you in two ways:
- **In chat**, e.g. "make it a patch". Swap the label (remove the old one, add the new one) and fix the `Release:` line.
- **On GitHub**, by changing the label. Don't change it back.

**Before you merge** (only when the user says to), read the PR's labels again. Release with whatever `release:*` label is on the PR at that point, and don't change it. If none is left, ask the user. After the merge, check that a Release run started for the merge commit and that its tag matches the label. If no run starts within a few minutes, say so: the user starts it with **Actions → Release → Run workflow**, whose bump input can also override the kind.

Call releases `vX.Y.Z` in PRs, plans and notes.

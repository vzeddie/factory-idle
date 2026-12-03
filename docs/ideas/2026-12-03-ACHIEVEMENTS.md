# Achievements: the new name, and new ones for lifts, rooms, looks and red-lining (work package 17)

The user's ideas (2026-12-03, third batch). **Built** (2026-12-03); the user's answers are under "Decided".

## 1. "Milestones" becomes "Achievements"

- The user: "Change all Milestone references to Achievements."
- On screen the word comes from the dictionary (`term.miles` and `term.milestone` in `src/words.js`), one per look: today Milestones, Milestones, Deeds, Ribbons, Landmarks, Badges, Awards, Discoveries. **Foundry Floor and Star Foundry become "Achievements"/"achievement".** The other looks keep their own words (Deeds, Ribbons…), as every other term in a look does; ask the user (question 1).
- Hard-coded "milestone" text in `src/ui.js` (13 places), the README (3) and the spec go through the dictionary or say "achievement".
- **Code and saves keep their ids** (`MILESTONES`, `Mi`, `s.mile`, `legacy.mile`): renaming them breaks every save for nothing. One comment at `MILESTONES` says the screen calls them achievements.

## 2. New achievements

Every one is an entry in `MILESTONES` (named in every look, with a goal), shown in the Journal like the rest, and earned again each run (package 13's rule; earlier runs' ones show greyed).

| Id (suggested) | Name (Foundry Floor) | Goal | Shown when | Gives |
|---|---|---|---|---|
| `portals` | **Now you're thinking with portals!** | Build a lift for the first time | the second room is owned | Lifts are "On Sale!": every lift costs $0.01 less (Annex lift $1,999.99), with a small "On Sale!" badge on the lift in the build bar and its price |
| `fullchain` | **Full chain** | Every room joined to the next by a lift (see question 3) | after `estate` | +2% sale value (the user: "marginally") |
| `room_<id>` for each buyable room after the Annex | one name per room, e.g. **Elbow room** stays for the Annex | Buy that room | the room before is owned | a small bonus each, e.g. +2% speed (see question 4) |
| `look_<skin>` | **The Foundry** (Foundry Floor), **The Forester** (Greenwood), **The Marine Biologist** (Living Reef), **The Farmer** (Harvest Home), and one each for Star Foundry, Arcane Works, Encore, Stardust and any later look | Own the Foundry room (the fourth) while that look is in use | the Foundry is owned | nothing but the pin (see question 5) |
| `redline` | **Red Lining** | With power on, keep the floor drawing 95–100% of the power supplied, without a trip, for 10 minutes | the Mill is owned and power is on | Mains give more per floor tile: +10% of `POWER.mains` (more headroom) |

Notes:
- **The lift sale is a joke with a setting.** Menu → Settings gets "Lift sale" (on by default once earned). It is **greyed out, with "Earn *Now you're thinking with portals!* first", until the achievement is earned** in this run, as the user asked. Prices show cents only for this ($1,999.99); `money()` must not round it away. The cent is taken off in `price()`/`liftCost`, so the refund matches what was paid.
- **Elbow room already exists** (`elbow`, the Annex, gives away pay). It stays as the Annex's room achievement; the new room achievements follow its pattern for the Mill, Foundry, Hangar, Yard, Works and Launch site. The hidden room already announces itself; ask whether it gets one (question 4).
- **Look achievements**: the user doesn't mind the cheese of switching looks after reaching the Foundry ("I don't mind that you could cheese these"). Switching costs money per run, so it's a small cost. They exist only for looks in the build: **the bare build (package 16) has only The Foundry**, which falls out by itself if the entries are made from `Words.SKINS` (as the bare build keeps only the first look). The names are new dictionary entries in every look's column, but each achievement's *own* name is the look it's for; the other looks' columns can give the same name (ask the user in the name sheet).
- **Red Lining** needs a timer like Flawless (`s.flow`): it runs while `use ≥ 0.95 × supply` and nothing trips (package 14), and resets otherwise. With power off it doesn't exist (`mech: 'power'`). The bonus goes through `bonuses()` as a new kind (`mains`), read in `mains()`.

## Ask the user first

Ask with the question tool, recommended option first, before writing code; record answers under "Decided".

1. **Other looks' word for achievements**: (a) keep their themed words (Deeds, Ribbons…) *(recommended)*, (b) "Achievements" everywhere.
2. **Lift sale**: (a) one cent off every lift, the badge on the lift in the build bar and its tip *(recommended)*; (b) one cent off and a badge on the floor's lifts too.
3. **Full chain** means: (a) every room owned (Estate) and every next-door pair joined by a lift *(recommended)*; (b) every room you own has at least one lift.
4. **Room achievements**: (a) one per buyable room, +2% speed each *(recommended; the old Estate still gives its 10%)*; (b) no reward, just the pin; and does the hidden room get one?
5. **Look achievements' reward**: (a) the pin only *(recommended: the bare build can't earn most of them, so a bonus would make bare weaker)*; (b) a small bonus.
6. **Names** for the looks the user didn't name (Star Foundry, Arcane Works, Encore, Stardust), and the room achievements' names: the agent proposes a sheet.

## Tasks (work package 17; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the questions above; record under "Decided".
- [x] Dictionary: the achievements word in Foundry Floor and Star Foundry; hard-coded "milestone" text in `src/ui.js`, README and spec.
- [x] `portals` + the lift sale in `liftCost`/`price`, cents in `money()` for it, the "On Sale!" badge, the greyed setting.
- [x] `fullchain`, `room_<id>`, `look_<skin>` (built from `Words.SKINS`), `redline` (timer, `mains` bonus).
- [x] Names in every look; `tools/skin-check.js` clean; the bare build still passes its test.
- [x] Pacing: the new bonuses are small; re-run `node tools/pacing.js` and `--prestige 3` (power) to check the band.
- [x] Tests: each new achievement's goal and reward; the sale setting greyed until earned; refunds after the sale; Red Lining resets on a trip or a drop under 95%.
- [x] Spec section, README.

## Decided

Asked 2026-12-03; the user's answers:

1. **"Achievements" in every look** (not the themed words): `term.miles`/`term.milestone` say Achievements/achievement in all eight columns.
2. **Lift sale**: one cent off every lift; the "On Sale!" badge on the lift in the build bar and its price/tip only, not on the floor.
3. **Full chain**: every buyable room owned and every next-door pair joined by at least one lift.
4. **Room achievements**: +2% speed each, for the Mill, Foundry, Hangar, Yard, Works and Launch site (Elbow room stays the Annex's). The hidden room gets none.
5. **Look achievements**: the pin only, no bonus.
6. **Names**: look achievements: The Foundry, The Engineer (Star Foundry), The Wizard (Arcane Works), The Farmer (Harvest Home), The Forester (Greenwood), The Marine Biologist (Living Reef), The Rock Star (Encore), The Astronomer (Stardust); each keeps its own name in every look's column (only the goal follows the look's room word). Room achievements in Foundry Floor: Milling about (Mill), Hot work (Foundry), Room to taxi (Hangar), Breathing room (Yard), Works in progress (Works), Countdown (Launch site); the other looks get themed names in the same plain spirit.

Charters (package 8) added no achievements, so the rename has none of theirs to cover.

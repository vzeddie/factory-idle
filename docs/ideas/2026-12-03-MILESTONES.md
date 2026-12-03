# More milestones, and keeping them across prestige

**Built** (work package 13; spec: "Flawless per room, Wall to wall, Mastery and earlier runs").

The user's ideas (2026-12-03). **All agreed 2026-12-03**, with the decisions noted in each section.

## 1. "Unlock all rooms" — already exists

**Estate** ("Own every room", +10% speed) is exactly this. No change; maybe make its card easier to spot.

## 2. Wall to wall

"Unlock all rooms and have every square occupied." Every floor tile of every buyable room has something on it (belts, partitions left standing and staff count; blasted-open floor counts as floor to fill). The hidden room is excluded, since finding it is its own secret.

- A stretch goal after Estate and Open plan. Reward: +5% value.
- Pushback (mild): belts count, so it can be met by painting belts. That's fine for a completionist badge; it isn't meant to reward ingenuity. Per-room Flawless below is the ingenuity one.

## 3. Flawless, per room, with variety

Today **Flawless** is one milestone: some room with 20+ machines averages 95% busy (`roomLoad`), +10% speed. As the user says, a room of identical iron → smelter lines earns it.

Plan: replace it with one Flawless per room (Flawless Garage, Flawless Annex, … Flawless Launch site), each needing the room's machines to average **95% busy for 5 minutes in a row**, with at least **N machines of K different kinds**:

| Room | Machines | Kinds |
|---|---|---|
| Garage | 6 | 3 |
| Annex | 12 | 4 |
| Mill | 18 | 6 |
| Foundry | 24 | 8 |
| Hangar | 30 | 10 |
| Yard | 36 | 12 |
| Works | 40 | 14 |
| Launch site | 45 | 16 |

- Kinds make a single long line impossible: you need a real chain. The 95% then rewards a balanced one, which is the hard part of the game past the Garage.
- **"5 minutes in a row"** needs a timer per room (`s.flow[r]`, seconds the condition has held, reset when it drops). It counts while the game runs, open and idle included. It can't count time away, because away time isn't simulated, only paid.
- Rewards: +2% speed each (the old Flawless gave 10%; eight of these give 16%). The old milestone's id maps to "Flawless Garage" or whichever is met, so saves that earned it don't lose it.
- The pacing model: teach it which room is balanced enough to pass, or mark these as stretch goals the band doesn't need.

## 4. Mastery: one per machine at full tuning

"One for each machine: max tuning." That's ~40 machines (tuning goes to level 15: 10 plus 5 fine). Decided: a collection, not 40 milestones.

- A **Mastery** section in the Journal: a grid of every machine, lit when fully tuned, "Mastery 12/40".
- A fully tuned machine gets a small gold mark on the floor.
- No extra bonus: tuning pays for itself, and Perfectionist, Clockmaker and Virtuoso already reward tuning.

## 5. Milestones from earlier runs

The user first wanted milestones and rewards kept across prestige; once they saw the totals (**+220% value, +132% speed, +105% RP**, plus three features and four upgrades), they chose instead:

> "keep the milestone sort of unlocked. You basically keep it in a visible but grayed out list noting (you got this in another prestige) and detailing how to get them again."

So:
- **Nothing is carried** into a new run: no bonus, feature or upgrade. Each is earned again.
- In the Journal, a milestone earned in an earlier run but not yet in this one shows **greyed**, with "Earned in an earlier run (prestige N)", its goal ("Keep a room of 12 machines of 4 kinds 95% busy for 5 minutes") and its reward.
- The game already keeps the names and rewards of milestones found in any run (`legacy`); this adds the greyed state, the run it was earned in (`legacy.mile[id] = level`), and the goal text. Small.
- (2026-12-03, package 10: PRESTIGE_PRESSURES) Any run earns milestones now, including runs with fewer pressures on; this list is unchanged.

## Tasks (work package 13)

- [x] Wall to wall: milestone, progress (tiles filled / tiles).
- [x] Per-room Flawless: `s.flow` timers, eight milestones, kinds count, save migration from `flawless`; remove the old one.
- [x] Mastery: Journal section and floor mark.
- [x] Earlier-run milestones: `legacy.mile[id] = level`, greyed Journal entries with the goal, the reward and "Earned in an earlier run".
- [x] Words in every look; pacing (modelled: each Flawless as its room is bought, Wall to wall after Estate); tests.

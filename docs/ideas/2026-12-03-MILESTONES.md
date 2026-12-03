# More milestones, and keeping them across prestige

The user's ideas (2026-12-03). Nothing here is built.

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

"One for each machine: max tuning." That's ~40 machines (tuning goes to level 15: 10 plus 5 fine). As 40 separate milestones they'd swamp the Journal (61 milestones today). Plan:

- A **Mastery** section in the Journal: a grid of every machine, lit when fully tuned, "Mastery 12/40".
- A fully tuned machine gets a small gold mark on the floor.
- No extra bonus: tuning already pays for itself, and Perfectionist, Clockmaker and Virtuoso already reward tuning broadly. If you want a reward, +1% value per mastered machine (40% at most) is simple.

## 5. Keep milestones across prestige?

"Milestones and their rewards should be kept past prestige I think."

**Pushback on the rewards.** Milestones give, in total, **+220% sale value, +132% speed and +105% RP** (54 bonuses), plus three features and four upgrades. Kept from minute one of every run, they would:
- make each new run start about 2.3× faster and 3.2× richer, more than the whole prestige speed (capped at 3×), and on top of it;
- empty prestige of its re-climb, and break the pacing bands at every level;
- make custom runs with mechanics off a milestone farm.

**My recommendation:**
- **Kept:** the milestone itself (shown as earned in the Journal, with the run it was first earned in), and its **feature and upgrade unlocks** (labs, staff, Night shift and the like are open from the start of later runs). That's what makes a veteran's start smoother.
- **Earned again each run:** the **bonuses**. The Journal shows "Earned before · bonus returns when you reach it again".
- Alternative if you want some carry-over: a **legacy share**, e.g. 20% of every milestone bonus ever earned stays permanently (+44% value, +26% speed, +21% RP at most), and re-earning a milestone in the run tops it to 100%. Needs a pacing pass at each prestige level.

## Tasks (work package 13)

- [ ] Wall to wall: milestone, progress (tiles filled / tiles).
- [ ] Per-room Flawless: `s.flow` timers, eight milestones, kinds count, save migration from `flawless`; remove the old one.
- [ ] Mastery: Journal section, floor mark, the (optional) bonus.
- [ ] Keeping across prestige per the user's decision: `legacy.mile`, unlocks applied at a fresh start, Journal wording.
- [ ] Words in every look; pacing (stretch goals or modelled); tests.

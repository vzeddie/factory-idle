# Prestige speed: +20% a level, flat, with a cap

**Built** (work package 3): `speedOf(n) = min(3, 1 + 0.2n)` and the 15× cap (`FAST.cap`, `topSpeed`). Retuning: the air clears 0.08 smog a tile (was 0.15) so prestige 2 stays in its band; power, wear and rust needed nothing. See the spec's "Prestige speed, free 2× and seed money". **Agreed with the user on 2026-12-02: flat +20% a level, capped at 3× (prestige 10). Levels past 10 give no more speed and nothing else in its place**; the user will design prestige features instead. The free game speed tops out at 2× (2026-12-02-GAME_SPEED_UNLOCKS.md), so the most a player sees early in a run is 3× × 2× = 6×.

## Today

`PRESTIGE.speed = 1.1`, compounding: `speedOf(n) = 1.1^n`, applied in `clock()` to purchasers, machines and belts. Away pay and warp follow automatically. Each mechanic (purity, pollution, power, wear, rust) was tuned so it costs about what its level's speed and extra kept staffer give back.

## Flat +20%

`speedOf(n) = 1 + 0.2n`: prestige 1 runs at 1.2×, 5 at 2.0×, 10 at 3.0×. Re-run `node tools/pacing.js --prestige 1..5` afterwards and retune each mechanic so its level stays in the test band (each level is now faster than it was tuned for, so expect to make wear and rust a little harsher).

## The 15× cap (decided 2026-12-02)

"Let's have all final speed ups capped at like 15x. 10x is insane already so 15x must be wild. If all bonuses add up to more than 15x, just do 15x."

- **What counts:** the speed of the whole clock, i.e. prestige speed (up to 3×) × Overclock (up to 1.3×) × the speed button (up to 4× with warp). At the very top that's 15.6×, so the cap trims the button to just under 4× there; below prestige 10 it never bites (prestige 9 with full Overclock at 4× is 14.6×).
- **What doesn't count:** bonuses on single machines or belts (tuning, staff perks, research, Overdrive, belt upgrades). They're rates, not time: capping them would bend ratios, because a boosted machine would stop speeding up while the others didn't.
- **How:** one line where the frame loop picks the speed: the button runs at `min(ui.speed, 15 / F.clock(S))`, and the speed button shows the real figure.
- **The dev build too**, so testing matches play: its 10× button would be trimmed at high prestige.

## Where the real limit is (it isn't animation)

- **Animation**: the floor's animations are capped at 3× (`ANIM_MAX`) whatever the speed, so they never strobe. Not a limit.
- **The speed button** (2×, 4×, the dev 10×) runs *more* simulation steps per frame. It costs CPU, but each step is the same size, so the simulation stays correct. "10× was insane" is the button: lots of motion and phone CPU.
- **Prestige speed** makes each step *bigger*: goods move further per 0.1 s step. With every belt upgrade and full Overclock a belt moves 2.08 tiles a second, so at prestige speed × a belt crosses 0.21 × tiles per step. Past ~4.8× goods would cross more than a tile a step, which the belt code was never written for.
- They multiply in what you see (prestige 2.0× × button 4× looks like 8×), but only prestige speed hits the per-step limit.

## Ideas considered (1 chosen, the rest not wanted)

1. **Cap prestige speed at 3× (prestige 10).** Belts stay at 0.62 tiles a step, well inside the limit, and it's a round "three times as fast as your first run". My pick.
2. **Past the cap, prestige gives a head start instead of speed.** For example each level past 10 starts the run with more money, then with the Annex already bought, then the Mill. Veterans skip the beginning outright, which is what you want from the speed button anyway, and the mid and late game stay as hard as ever.
3. **Prestige widens the free fast start** (from 2026-12-02-GAME_SPEED_UNLOCKS.md). The free 2×/4× window ends at the Foundry at prestige 0–4, at the Hangar from prestige 5. A smaller version of idea 2 that uses the speed button.
4. **Past the cap, prestige gives warp**: a bigger warp bank, or faster banking. Speed you choose when to use.
5. **Show both speeds as one number** on the speed button ("2× · factory 2.0×") so a player sees how fast things really are.

Idea 2's head start became seed money and RP from prestige 1 (2026-12-02-SEED_MONEY.md), not tied to the cap.

## Work

- `speedOf` (one line, plus the cap), and the text that says "10% faster" (levels in `src/words.js`, welcome and teaser cards in `src/ui.js`).
- Retune mechanics with the pacing model at each level.
- A test that the fastest belt at the cap moves less than a tile per step.

## Tasks (work package 3, see 2026-12-02-AGENT_TASKS.md)

- [x] `speedOf(n) = min(3, 1 + 0.2n)`; drop `PRESTIGE.speed` or repurpose it as the step (0.2) and add the cap (3).
- [x] Every text that says "10% faster" (level text in `words.js`, welcome, teaser and Journal cards in `ui.js`, README, spec).
- [x] 15× cap in the frame loop: run at `min(ui.speed, 15 / F.clock(S))`, dev build included; the speed button shows the real figure.
- [x] Test: the fastest belt at the cap (all belt upgrades, full Overclock, prestige 10) moves under a tile per step.
- [x] `node tools/pacing.js --prestige 1` … `5`: retune each mechanic so its level stays in band.

# Game speed: skip the beginning fast, struggle in the middle

Covers the 2026-12-02 ideas on unlocking 2×/4×/8× and keeping 2× after prestige. **Built** (work package 3): `freeFast`, `FAST`, free 2× in `cycleSpeed` and `spendWarp`, toasts, and the pacing model plays at 2× while it's free (prestige 0, with package 2 merged: Mill 41 min, Foundry 25.7 h, everything 38.1 days).

## Decided (2026-12-02)

- **Free 2× until the Foundry is bought.** At prestige 0 it unlocks at $250K earned; from prestige 1 on it's there from minute one.
- **2× is the most the free speed gives** ("so as to not go too stupid fast as prestige speed ups add up"). The free 4× and the 8× unlock are dropped.
- After the Foundry, speed is as it is today: 2× and 4× by spending banked warp.
- **Everything together is capped at 15×** (user, 2026-12-02: "If all bonuses add up to more than 15x, just do 15x"). See "The 15× cap" in 2026-12-02-PRESTIGE_SPEED.md.
- Measured: prestige 0 with free 2× from $250K until the Foundry ends at 39.1 days (today 38.8); the Mill comes at 41 min instead of 51.

The rest of this file is the analysis that led there.

## What the user wants

"Strong players basically run the game fast enough to skip the beginning part of the game quickly but still struggle with the mid and late game. 1× speed is pretty slow. I play the dev version at 2× speed at least." On the first round they leaned towards keeping banked warp time ("Banked time, I think").

## Today

- The speed button cycles ½× and 1×. With warp banked it also offers 2× and 4× (`cycleSpeed`, `src/ui.js`).
- Faster than 1× **spends warp** (`spendWarp`): at 4× each real second uses three banked seconds. Warp comes only from time away, banked instead of collected.

## What the pacing model says (measured 2026-12-02)

I ran `tools/pacing.js` with the play-time speed changed (a copy in the scratchpad, not committed). The model's player plays 3 h a day; build speed stays real time, production and waits run at the game speed.

| Case | Annex | Mill | Foundry | Hangar | Yard | Works | Launch site | Everything |
|---|---|---|---|---|---|---|---|---|
| Today (1×) | 19 min | 51 min | 37.5 h | 3.6 d | 8.8 d | 16.6 d | 28.0 d | **38.8 d** |
| Free 2× always (from $250K) | 19 min | 41 min | 37.5 h | 3.0 d | 8.6 d | 15.6 d | 25.6 d | **34.1 d** |
| Free 2×/4× always | 19 min | 38 min | 18.5 h | 2.6 d | 6.6 d | 12.0 d | 21.6 d | **28.8 d** |
| Free 2×/4×/8× always | 19 min | 38 min | 18.5 h | 2.0 d | 4.8 d | 9.0 d | 16.0 d | **21.1 d** |
| Free 2×/4× **until the Foundry**, then warp | 19 min | 38 min | 18.5 h | 3.0 d | 8.6 d | 15.8 d | 27.6 d | **37.8 d** |
| Free 2×/4× until the Hangar, then warp | 19 min | 38 min | 18.5 h | 2.6 d | 7.8 d | 15.6 d | 27.6 d | **38.6 d** |
| 2× from minute 1, 4× at $1M, until the Foundry | 12 min | 29 min | 18.5 h | 3.0 d | 8.6 d | 15.6 d | 27.0 d | **37.1 d** |
| Prestige 1, today | 18 min | 42 min | 37.5 h | 3.0 d | 7.0 d | 13.8 d | 25.0 d | **35.8 d** |
| Prestige 1, 2× from minute 1, 4× at $1M, until the Foundry | 11 min | 24 min | 13.5 h | 2.6 d | 7.0 d | 13.8 d | 26.0 d | **36.8 d** |

**Correction to my first write-up:** I said free speed would cut the month to a week or two. It doesn't: even free 8× forever ends at 21 days, because time away (21 h a day) and building speed dominate. Free 2× forever (34 days) would still pass the 24–40-day test. The model is a strong, tireless player, so treat these as relative, not absolute.

## Recommendation: a free "fast start", then warp

This is exactly "skip the beginning, struggle in the middle":

- **Free 2×** from $250K earned at prestige 0 (after the ~30 minutes of learning at 1× that the Annex price was set for), and **from minute one in every run after a prestige** (the "leave 2× available after prestige" idea).
- **Free 4×** from $1M earned.
- Both stay free **until the Foundry is bought**. That's where the model's mid game starts: the Foundry halves from 37.5 h to 18.5 h, and everything after it is within a day of today.
- After the Foundry, faster than 1× spends warp as today. **8× unlocks at $1B** and is warp-only.
- A toast the first time each speed unlocks ("2× speed unlocked: tap the speed button"), and another when the free window closes ("From here on, speeding up uses {warp}").
- Total: 37–38 days, inside the band, with the early game about twice as fast for anyone who wants it. A new player who never taps the button plays exactly as today.

If you'd rather keep it purely banked time: unlocks only decide which speeds the button offers, and all of them spend warp. That changes nothing in the pacing table above (today's row).

## Notes

- Each extra step of game speed runs one more simulation step per frame. The drop-a-notch-on-lag guard already exists; check 8× with eight rooms on a mid-range phone.
- Animations are capped at `ANIM_MAX` (3×), so higher speeds don't strobe.
- The dev build keeps its free 10×.
- See 2026-12-02-PRESTIGE_SPEED.md for how this meets prestige speed.

## Tests

- Speeds offered by earnings, level and rooms; free before the Foundry, warp after; 8× spends 7 s of warp a second.
- Pacing: teach the model the free window and keep the band.

## Tasks (work package 3, see 2026-12-02-AGENT_TASKS.md)

- [x] Engine helper `freeFast(s)`: true while the Foundry isn't bought (rooms < 4) and either `level(s) >= 1` or `s.earned >= 250000`.
- [x] `cycleSpeed`: offer 2× when `freeFast` or warp is banked; 4× only with warp. In the frame loop, 2× during `freeFast` spends no warp; above 2× spends warp as today.
- [x] Toasts: when free 2× first unlocks, and when buying the Foundry ends it.
- [x] Pacing model: play at 2× while `freeFast` (production and waits at 2×, building at real time), as measured in the plan.
- [x] Tests: offered speeds by earnings, level and rooms; no warp spent at free 2×.

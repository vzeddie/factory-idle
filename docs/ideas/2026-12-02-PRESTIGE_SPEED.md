# Prestige speed: +20% a level instead of +10%

Nothing here is built.

## Today

`PRESTIGE.speed = 1.1`, compounding: `speedOf(n) = 1.1^n`, applied in `clock()` to purchasers, machines and belts. Away pay and warp follow automatically. Each mechanic (purity, pollution, power, wear, rust) was tuned so it costs about what its level's speed and extra kept staffer give back.

## The numbers

| Level | 1.1^n (now) | 1.2^n (compounding) | 1 + 0.2n (flat) |
|---|---|---|---|
| 1 | 1.10 | 1.20 | 1.20 |
| 3 | 1.33 | 1.73 | 1.60 |
| 5 | 1.61 | 2.49 | 2.00 |
| 7 | 1.95 | 3.58 | 2.40 |
| 10 | 2.59 | 6.19 | 3.00 |
| 20 | 6.73 | 38.3 | 5.00 |

## Pushback

Agreed that 10% is hard to feel; 20% at prestige 1 is a good number. Two concerns with compounding it:

1. **Levels keep going past the last mechanic** (speed and a staff place each). At 1.2^n a player at prestige 15–20 runs 15–38× faster. With `DT = 0.1`, belts at that speed move more than a tile per step, which the belt code was never tested for. Goods could skip or jam oddly.
2. **Mechanics get easier each level.** Each one was balanced against 10%; at 20% compounding the run at prestige 5 is ~55% faster than it was tuned for, and the expansion (2026-12-02-EXPANSION_IDEAS.md) would start from 3.6×.

## Recommendation

**+20% flat per level (1 + 0.2n).** It feels like double the current bonus at every level you've played (P1 1.2, P5 2.0), it doesn't run away, and it stays safe for belts until about prestige 40. If you'd rather keep compounding, cap the speed (e.g. at 3×) and give later levels something else.

## Work

- `speedOf` one line, plus the welcome/teaser text that says "10% faster" (in `src/words.js` levels and `src/ui.js`).
- Re-run `node tools/pacing.js --prestige 1..5` and retune each mechanic's cost so each level stays in its test band (expect wear and rust to need a nudge harsher).
- A test that belts at the highest reachable speed don't skip tiles (or a clamp).

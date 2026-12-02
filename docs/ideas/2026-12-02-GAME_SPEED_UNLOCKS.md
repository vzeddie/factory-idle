# Faster game speed: 2× at $250K, 4× at $1M, 8× at $1B

Covers two of the 2026-12-02 ideas: unlocking speed-ups by money earned, and keeping 2× after prestige. Nothing here is built.

## Today

- The speed button cycles ½× and 1×. Once warp time is banked it also offers 2× and 4× (`cycleSpeed`, `src/ui.js`).
- Faster than 1× **spends warp**: at 4× each real second uses three banked seconds (`spendWarp`). Warp comes only from time away, banked instead of collected (up to `warpCap`, 4 h plus 4 h per Night shift).
- So speed is never free: it replays time you were away.

## Pushback: free speed-ups would cut the month to about a week or two

If 2×/4×/8× are free (no warp spent), every hour of active play becomes 2–8 hours of factory time. The pacing model gets its month from ~3 h of play a day plus time away at a reduced rate. When a strong player crosses your thresholds in the model:

| Earned | Model time | Your speed |
|---|---|---|
| $250K | ~25 min | 2× |
| $1M | 41 min (Tycoon) | 4× |
| $1B | ~1.5 days | 8× |

From day 1.5 the 3 h of play would count as 24 h, so a day of play-plus-away would be worth several times what it is now. I haven't run it, but I'd expect "everything" to land well under the 24-day floor of the pacing test, and the room waits (minutes, then days, then weeks) would collapse. It also makes away pay and Night shift upgrades much less worth buying.

## Recommendation: unlock the speeds, keep spending warp

- The thresholds unlock **which speeds the button offers**: 2× at $250K earned, 4× at $1M, 8× at $1B. 8× is new.
- Using them still spends warp, as now. Pacing stays where it is, because warp is time you already earned by being away.
- To make 8× worth having, warp needs to be easier to bank: e.g. warpCap 8 h base, and let the "collect or bank" choice bank the whole absence rather than only what fits.
- "After prestige, leave 2× available": 2× stays unlocked through prestige (a `legacy` flag), and the button shows it from the first minute of the new run. 4× and 8× unlock again by earnings.
- The unlock is a toast ("2× speed unlocked: tap the speed button") the first time each crosses, which covers "auto discover".

If you do want free speed, the honest version is: free 2× only, and rebalance (raise room prices and machine paybacks ~2×) so the month holds. That's a large balance pass; I'd only do it after play-testing the warp version.

## Notes

- 8× runs eight simulation steps per frame per room. There's already a drop-a-notch-on-lag guard; check it on a mid-range phone with eight rooms.
- Animations already cap at `ANIM_MAX`, so 8× won't strobe.
- Dev build keeps its free 10×.

## Tests

- Speeds offered by earnings; 2× kept after prestige; warp spent at 8× is 7 s per second.
- Pacing unchanged (it never uses warp).

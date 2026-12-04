# Enamel pins: one for every achievement and every finished prestige (work package 18)

The user's idea (2026-12-03): "for each finished prestige you get a small badge in the Menu screen in enamel pin style like Pokemon gym badges. And mark it with the copper ore equivalent at the corner of the badge … actually every achievement should have an enamel pin icon appropriate to the achievement. Each finished achievement will have the pin attached to the achievement info. You can override the prestige pin by redoing the prestige with a different theme." **Built after package 17.** The final choices are under “Decided”.

## Pins for achievements

The Journal shows a black outline for each visible goal, the enamel pin when earned this run, and a grey pin when earned only in an earlier run. All 86 full-build achievements have designs in `PINS`. Shared dies carry individual emblems, graduation marks and goods from the game’s own art. The composer uses `double()` before adding the final black border on transparency.

- [Rooms, people and places — 45 pins](enamel-pins-places.png)
- [Goods, research and pressures — 41 pins](enamel-pins-craft.png)
- [Earned pins in the Journal](enamel-pins-journal.png)

## Pins for prestige

After reaching the Hangar, starting over records the finishing look and awards the badge for the outgoing number of pressures. Repeat finishes update the matching stamp. Older counted runs use the look loaded with the save. Bare displays the original copper ore and preserves the recorded look. The row wraps on narrow screens and appears only on the Journal’s Prestige card. [Prestige badges in the Journal](enamel-pins-prestige.png)

## Ask the user first

1. **What "redoing a prestige" means now that a run counts once:** (a) a run that reaches the Hangar with exactly N−1 pressures on re-stamps pin N with its look (so a give-up run at a lower count can restyle an old pin) *(recommended)*; (b) only the next counted run sets a pin, so pins never change; (c) the player picks a pin's look in the Menu among looks they've counted a run with.
2. **Shapes and metals**: accept the proposed reward shapes and difficulty metals, or the user describes another. Show a mock-up sheet of ~10 pins (a PNG via Playwright) before doing all of them.
3. **Where the prestige row sits**: (a) the top of the Menu *(recommended)*; (b) the Journal's Prestige card.

## Tasks (work package 18; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the questions above, show the mock-up sheet; record under "Decided".
- [x] Art: the pin composer (shape, enamel, rim, metal, emblem, glyphs) through `double()`; `PINS` for every achievement; greyed and outline states.
- [x] Journal: the pin on each achievement card.
- [x] Prestige pins: `legacy.runs[].skin` recorded (old runs: the look in use when loaded), the Prestige card row, the corner copper ore, re-stamping as decided.
- [x] Bare build: pins draw with the first look; its test still passes.
- [x] Tests: every achievement has a pin; every look draws every pin; re-stamping as decided.
- [x] `tools/skin-check.js` screenshots of the Prestige card row and the Journal; spec, README.

## Decided

- Starting a new prestige unlocks a badge for the prestige just finished, with a small icon of the look used to finish it (the look’s copper-ore equivalent). The example is finishing prestige 3 in Forestry and receiving an ornate P3 with its plane seed. Finishing with zero pressures earns a generic **P**. The number is the count of enabled pressures in the finished run, whatever level or mix comes next. Finishing again with the same count re-stamps that badge with the latest finishing look. Starting over before reaching the Hangar awards nothing.
- Prestige materials: bronze P1, silver P2, gold P3, diamond P4, embellished diamond P5, diamond with gold embellishments P6. Discuss higher levels with the user before designing them.
- Give each achievement a badge about the specific thing achieved. Related achievements form a series whose designs grow more ornate. This replaces the proposed reward shapes and metal-by-table-order scheme.
- Prestige badges appear only on the Journal’s Prestige card. Achievement pins stay on their achievement cards.
- [Ten-pin mock-up sheet](2026-12-03-enamel-pins-study.png), rendered via Playwright and updated with the final black edging. The art direction was approved. Keep the handmade irregularities, add individual character, and leave the background of every in-game pin transparent. After reviewing the first in-game render, the user requested a continuous black outer outline for every badge.

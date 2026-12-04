# Enamel pins: one for every achievement and every finished prestige (work package 18)

The user's idea (2026-12-03): "for each finished prestige you get a small badge in the Menu screen in enamel pin style like Pokemon gym badges. And mark it with the copper ore equivalent at the corner of the badge … actually every achievement should have an enamel pin icon appropriate to the achievement. Each finished achievement will have the pin attached to the achievement info. You can override the prestige pin by redoing the prestige with a different theme." **Agreed 2026-12-03**; open points under "Ask the user first". Nothing here is built. **After package 17** (it adds achievements that need pins).

## Pins for achievements

- **Made, not hand-drawn one by one.** There are ~70 achievements and every look would need its own. A pin is composed in code from parts, then drawn through `double()` like the big sprites:
  - a **shape** by kind of reward (round for value, shield for speed, hexagon for research, star for features, a room outline for room achievements);
  - **enamel colour** from the look's palette, a lighter rim and a highlight, a metal edge (gold, silver or bronze by how hard the achievement is: order in `MILESTONES` or a `tier` field);
  - **an emblem in the middle reused from the game's own art**: the good or building it's about (`A.item`, the building sprites), so a pin is in the look in use automatically. Achievements about money, research, time or tuning get a few small glyphs drawn once ($, a flask, a clock, a wrench).
- A table `PINS` (id → emblem and shape) in the art code; a test fails if an achievement has none.
- **Where they show:** the Journal's achievement card shows its pin when earned (the user: "the pin attached to the achievement info"), greyed when earned only in an earlier run, an empty outline while not earned.

## Pins for prestige

- One pin per prestige reached, shown in a **row of pins in the Menu**, like gym badges: numbered (1, 2, 3…), each in the enamel colour of the pressures that run had on.
- **The corner mark is that run's copper ore**: the copper ore of the look in use when the run counted (each look draws its own copper ore). The look is recorded in `legacy.runs` (`skin`), so the pin keeps it after switching looks.
- **Overriding:** redoing a prestige with a different look re-stamps that pin's corner. With pressures (package 10), a prestige can't be counted twice, so "redoing" needs a definition (question 1).
- In the bare build every corner shows the original look's copper ore (it has no other art); the recorded look is kept, so the full build shows it again.

## Ask the user first

1. **What "redoing a prestige" means now that a run counts once:** (a) a run that reaches the Hangar with exactly N−1 pressures on re-stamps pin N with its look (so a give-up run at a lower count can restyle an old pin) *(recommended)*; (b) only the next counted run sets a pin, so pins never change; (c) the player picks a pin's look in the Menu among looks they've counted a run with.
2. **Shapes and metals**: accept the scheme above, or the user describes another. Show a mock-up sheet of ~10 pins (a PNG via Playwright) before doing all of them.
3. **Where the prestige row sits**: (a) the top of the Menu *(recommended)*; (b) the Journal's Prestige card.

## Tasks (work package 18; see 2026-12-02-AGENT_TASKS.md)

- [ ] Ask the questions above, show the mock-up sheet; record under "Decided".
- [ ] Art: the pin composer (shape, enamel, rim, metal, emblem, glyphs) through `double()`; `PINS` for every achievement; greyed and outline states.
- [ ] Journal: the pin on each achievement card.
- [ ] Prestige pins: `legacy.runs[].skin` recorded (old runs: the look in use when loaded), the Menu row, the corner copper ore, re-stamping as decided.
- [ ] Bare build: pins draw with the first look; its test still passes.
- [ ] Tests: every achievement has a pin; every look draws every pin; re-stamping as decided.
- [ ] `tools/skin-check.js` screenshots of the Menu row and the Journal; spec, README.

## Decided

- Starting a new prestige unlocks a badge for the prestige just finished, with a small icon of the look used to finish it (the look’s copper-ore equivalent). The example is finishing prestige 3 in Forestry and receiving an ornate P3 with its plane seed. Include the first transition out of P0. The P0 design and the treatment of repeat starts are open.
- Prestige materials: bronze P1, silver P2, gold P3, diamond P4, embellished diamond P5, diamond with gold embellishments P6. Discuss higher levels with the user before designing them.
- Give each achievement a badge about the specific thing achieved. Related achievements form a series whose designs grow more ornate. This replaces the proposed reward shapes and metal-by-table-order scheme.
- Prestige badges appear only on the Journal’s Prestige card. Achievement pins stay on their achievement cards.
- [Ten-pin mock-up sheet](2026-12-03-enamel-pins-study.png), rendered via Playwright. Awaiting visual approval before drawing the remaining pins.

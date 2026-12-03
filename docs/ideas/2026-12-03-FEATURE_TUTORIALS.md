# Short tutorials when labs, staff and each mechanic open

From play-testing (2026-12-03): one tester "was confused about what [the lab] was and never got any RP for a while", and "ended up not using any staff". The same applies to power (the user wasn't sure how it works either; see the explanation in this session's answer and the spec's "Power, prestige 3"). Nothing here is built.

## Today

- The tutorial is five cards at the start (`TUTORIAL` in `src/ui.js`, text in the dictionary's `tutorial` in every look): purchaser, smelter, seller, then two general cards. `S.tut` counts how far the player got.
- Labs unlock with the "In the black" milestone ($250 earned) and staff with "Payroll" ($2,000). Each is a toast and a new button; nothing explains them.
- Prestige mechanics get a welcome card with their description (`d`), which is prose, not a walk-through.

## Plan

The same coach card, reused for small topic tutorials of two or three cards, shown once when the thing first opens:

| Topic | When | Cards (what they point at) |
|---|---|---|
| Labs | labs feature unlocks | 1. "Labs turn goods into research points (RP)" — pulses the Lab in the build bar. 2. "Feed it like a seller: any good works, better goods teach more" — frames a seller on the floor as the example. 3. "Spend RP in the Research tab" — pulses the tab. |
| Staff | staff feature unlocks | 1. "Recruit applicants in the Staff tab" — pulses the tab. 2. "Place staff on the floor: they boost what's in reach (the shaded tiles)". 3. "Wages are a share of sales and stay tiny early on". |
| Purity (P1) | first run at prestige 1 | ore grade → purity pips → machines' minimum → washer |
| Pollution (P2) | prestige 2 | smog meter → levy on sales → scrubbers and recyclers |
| Power (P3) | prestige 3 | power meter → mains per floor tile → plants anywhere → brownout slows everything |
| Wear (P4), Rust (P5) | their levels | one or two cards each |

- **State:** `S.tips = { labs: 0, staff: 0, … }` — the card reached per topic (absent = not shown yet). "Show the tutorial again" in the Menu also resets these.
- **Nudge if ignored:** if labs have been open 10 minutes and no lab is built, the Lab button pulses once more with a one-line toast. Same for staff with no hire after 10 minutes. No more than once each.
- **Text in every look,** like the existing tutorial, via the dictionary.
- **Facts, not answers:** cards say what a thing does, never "build 2 labs".

## Tasks (work package 11)

- [ ] Generalise `renderCoach` to take a topic (main tutorial stays topic `main` with `S.tut`); `S.tips` save field.
- [ ] Topic triggers: when `feature(s, 'labs')` / `'staff'` first turns true, and in the prestige welcome flow for each mechanic.
- [ ] Coach pulses: the build-bar button, a tab, a framed tile (existing `coach` styles).
- [ ] Dictionary entries for every card in every look; `tools/skin-check.js` clean.
- [ ] The 10-minute nudge.
- [ ] Menu "Show the tutorial again" resets topics too.

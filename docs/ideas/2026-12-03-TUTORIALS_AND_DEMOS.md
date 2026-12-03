# Tutorials for labs, staff and every prestige mechanic, with a demo line per mechanic

From play-testing (2026-12-03): a tester "was confused about what [the lab] was and never got any RP for a while" and "ended up not using any staff"; the user wasn't sure how power worked either. The user then asked: "Every new mechanic at a prestige should be explained with a tutorial and ideally a pre-made starter factory that's very basic showing an example of the mechanic." **Agreed 2026-12-03.** Nothing here is built.

## Today

- Every fresh factory starts with a starter line in the Garage (`newState`: purchaser → belt → smelter → belt → seller on tiles 8–12).
- The tutorial is five cards (`TUTORIAL`, `renderCoach` in `src/ui.js`, text in the dictionary's `tutorial` in every look); `S.tut` is how far the player got. Cards frame a tile of the starter line and pulse buttons (`coach` styles).
- Labs open with "In the black" ($250 earned), staff with "Payroll" ($2,000): a toast and a button, nothing more.
- A prestige level's welcome card shows the mechanic's description (`d`), prose only.

## Plan

### 1. Topic tutorials

The coach card, reused for short topics of two to four cards, each shown once when its thing first opens:

| Topic | When | Cards |
|---|---|---|
| Labs | labs open | Labs turn goods into research points (pulse the Lab in the build bar) → feed one like a seller, better goods teach more → spend RP in the Research tab |
| Staff | staff open | Recruit in the Staff tab → place staff on the floor, they boost what's in reach (shaded) → wages are a share of sales, tiny early on |
| Purity | first run at prestige 1 | see the demo below |
| Pollution | prestige 2 | 〃 |
| Power | prestige 3 | 〃, including trips and rebooting (2026-12-03-POWER_TRIPS.md) |
| Wear | prestige 4 | 〃 |
| Rust | prestige 5 | 〃 |
| Later mechanics | when any are added (Charters and Megaworks are parked) | their packages add a topic and a demo the same way |

- State: `S.tips = { labs: 0, … }`, the card reached per topic. Menu → "Show the tutorial again" resets topics too.
- If labs have been open 10 minutes with no lab built, the Lab button pulses once more with a one-line toast; the same for staff with no hire. Once each.
- Text in every look, via the dictionary. Facts, never "build 2 labs".

### 2. A demo line per mechanic

On the **first run that reaches a level** (`legacy.demos`), the Garage gets a tiny extra line next to the starter line that shows the new mechanic working, and the topic's cards point at its tiles:

| Level | Demo | What the cards show |
|---|---|---|
| 1 Purity | A second iron line whose purchaser is on an upgraded contract (grade 1) | the purity pips on goods, the higher sale price, where to upgrade a contract |
| 2 Pollution | A copper line whose crucible's slag goes to a crusher (slag → sand) | the smog meter, the levy on sales, that recycling refuse removes smog, scrubbers later |
| 3 Power | One more smelter and a solar panel, set so the floor draws a little more than it gets; the first trip is forced on the demo smelter | the ⚡ meter, mains per floor tile, plants anywhere, brownout slowing everything, a tripped machine and its Reboot button |
| 4 Wear | A smelter already 60% worn and a maintenance depot in reach with 20 gears stocked | the wear overlay, worn machines run slower, the depot repairs while it has gears |
| 5 Rust | A long belt loop beside a short one | the rust overlay, goods lose value on long belts |

- **Tiny and forgettable on purpose** (the user dropped a full "hand-me-down factory" because of upkeep): one line, at most six tiles, once per level, never again in later runs.
- **Built with `paid: 0`**: removing it refunds nothing.
- **It may hold a building not yet researched** (the solar panel, the depot). It works, but building more still needs the research; its tip says so.
- **It must work under every mechanic on at that level** (the power demo also makes smog, the wear demo also draws power). Test each demo at its level: it runs and earns.
- **Laid out with the blueprint code** (`usableBp`): each demo is a small blueprint shipped with the game, stamped free at the start of the run.

## Tasks (work package 11)

- [ ] Generalise `renderCoach` to a topic (`main` keeps `S.tut`); `S.tips` save field; triggers when `feature(s, 'labs' | 'staff')` first turns true and in the prestige welcome flow.
- [ ] Coach pulses for build-bar buttons and tabs; framing for demo tiles.
- [ ] The 10-minute nudge for labs and staff.
- [ ] Five demo blueprints; `legacy.demos`; stamped `paid: 0` on the first run at each level.
- [ ] Power demo: one forced trip on the demo smelter (needs package 14 merged first).
- [ ] Dictionary entries for every card in every look; `tools/skin-check.js` clean.
- [ ] Tests: each demo runs and earns at its level; demos appear once per level; topics show once; reset works.

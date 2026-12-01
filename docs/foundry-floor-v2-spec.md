# Foundry Floor v2 — Revised Specification

This spec revises an outside proposal ("Foundry Floor v2 Master Specification") against the game as it is built.
That proposal replaced most of the game: new rooms, goods, machines and research, a flatter purity curve,
upkeep, tick-integer recipes and belts too fast to fill. This version keeps what makes Foundry Floor work and
takes only the ideas that add to it.

Ground rules are unchanged: no dependencies or network requests, one offline `dist/factory-idle.html` built by
`node build.js`, a DOM-free deterministic `src/engine.js` with declarative tables, pixel art drawn in code in
`src/art.js`, and every phase ending with `node test/engine.test.js` and `node build.js` passing and the game
playable.

---

## 1. Keep unchanged (the pillars)

| Pillar | Where it lives |
|---|---|
| Five rooms, Garage → Hangar, with their walls and pillars | `ROOMS` |
| 31 goods, 25 machines (one building per product), 27 hidden research ideas | `ITEMS`, `MACHINES`, `RESEARCH` |
| Purity: goods carry 0–100, worth 0.3×–2.3× (`worth()`), machines have minimum purity (since prestige: the prestige 1 mechanic) | `worth`, `TIERS`, `MACHINES[].min` |
| Purchaser contract grades as the main way to raise purity (prestige 1 and up) | `purityRange`, `upgradeBuyer` |
| Staff: rarities, perks, reach, promotion | `RARITY`, `PERKS`, `computeMods` |
| Machine tuning, +12% per level | `TUNE` |
| "???" research found through clues; milestones that surprise | `discover`, `ideaState`, `MILESTONES` |
| Continuous sim at `DT = 0.1`; 3-slot belts at 0.8 tiles/s that saturate and back up | `SLOTS`, `beltSpeed` |
| 2-item output and byproduct buffers; a full byproduct buffer halts the machine | `blocked()` |
| Splitters that work out their own inputs and outputs from what is connected | `splitLinks` |
| Port colours: green in, yellow out, orange-striped byproduct | `PORT` in `art.js` |

Already built, so not re-specified: drag-to-paint belts with auto-bridge (`strokeStep`), the Time and Motion
ratio helper (`ratios`), purity sorters, the "Rejecting" impurity status, save codes, and the Claude cloud save.

## 2. Dropped from the proposal

| Proposal item | Why it was dropped |
|---|---|
| New catalogue: 44 goods, 48 nodes, 33 recipes, 40 research, new rooms | Replaces the game instead of extending it |
| Sell price `0.75 + 0.005·P` | Shrinks purity's effect on price to ±25%, flattening the purity pillar |
| Upkeep and per-item purchaser cost | Adds bankruptcy with no failure rule; purchasers already get dearer as you own more |
| Integer-tick recipes, 5 items/s belts | Belts would never fill, undoing the saturating-belt design |
| Crate Packing I–III | Fixes a throughput problem the game doesn't have. If late belts run short, raise `REPEAT.belt.max` |
| Lift channels 1–6 | Each lift is already its own isolated pair |
| Waste Incinerator, trash fee on byproducts | Byproducts already sell, and the crusher and recycler reuse them |
| Bulk Export Terminal and "contract" orders | Never specified |
| IndexedDB mirror | The app's localStorage is private to it and there is a cloud save; backups cover the rest |
| 4-item output buffer, blue input arrows, "1×1 only" in Room 1 | Change tuned behaviour for no gain |

## 3. Refactored ideas

### 3.1 Shift Bank (warp time)
- Coming back after more than 5 minutes, the "While you were away" card offers a choice:
  **Collect $X** (as now) or **Bank the time as warp** at the same away rate. Offline time never pays twice.
- Warp is capped at 4 hours, plus 4 hours for each Night shift upgrade.
- A HUD button cycles 1× → 2× → 4× while warp is banked. Speed scales elapsed time, so 4× is four times real
  time, and the time beyond 1× is drawn from the bank. It drops back to 1× when the bank is empty or when a
  frame's simulation takes too long for the device.

### 3.2 Operating modes (per machine, unlocked by research)
- **Standard:** as now.
- **Clean** (machines with a byproduct only): no byproduct, cycle time +20%.
- **Overdrive:** cycle time −25%, a byproduct every cycle, output purity −10 points. It stacks
  multiplicatively with tuning. The purity cost replaces the proposal's "+10% minimum purity", which could
  soft-lock recipes; this way Overdrive trades against the purity pillar instead.

### 3.3 Logistics
- **Sorter item mode:** a sorter switches between Purity (as now) and Item, which filters one good or
  "all byproducts" to its side lane.
- **Splitter priority:** an optional priority side, picked from the outputs the splitter already works out.
  Goods go there first; overflow is shared among the rest. Splitters still configure themselves.
- **Lift readout:** the inspector shows items per second and how congested the lift is.
- Sorter item mode and splitter priority come from one research idea, *Smart routing*.

### 3.4 Partitions
Some wall blocks in the Mill, Foundry and Hangar become partitions. Tapping one offers to blast it open for
money (about 5% of the room's price per block), turning it into floor. Room sizes don't change.

### 3.5 Stall badges
Stalled machines show a small badge on the floor: **STARVED** (waiting for inputs), **BLOCKED** (output backed
up), **CHOKED** (byproduct has nowhere to go), **IMPURE** (rejecting goods below its minimum purity).

### 3.6 Purity path
The endgame stays reachable through contract grades, Better suppliers and Assayer staff. The Flux washer (4.3)
adds a second path, fuelled by slag.

## 4. Added

### 4.1 Multi-tile machines
- The anchor (top-left) cell holds the machine; each covered cell is `{ t: 'sub', at: anchor }`, so taps,
  belts, staff and demolition resolve to the anchor in one step.
- A `FOOT` table gives sizes; ports are listed for facing East and rotated with the facing. Odd rotations swap
  width and height. Any input port takes any of the recipe's inputs, as today.
- Staff next to any covered tile boost the machine.

| Building | Footprint |
|---|---|
| Engine works, Computer plant | 2×1 |
| Drone hangar, Robot foundry, Satellite bay | 2×2 |
| Stress lab | 2×1 |
| Analytics lab, Research Center | 2×2 |

### 4.2 New goods (values provisional, balanced by tests)

| Good | Value | Research |
|---|---|---|
| Flux | 6 | from value |
| Assay report | 30 | set high |
| Stress report | 250 | set high |
| Systems dossier | 1500 | set high |

### 4.3 New buildings

| Building | Size | Recipe |
|---|---|---|
| Flux mill | 1×1 | slag + coal → flux |
| Flux washer | 1×1 | any ore + flux → the same ore at +12 purity (max 100) |
| Assay lab | 1×1 | steel + glass → assay report |
| Stress lab | 2×1 | beam + foil + assay report → stress report (min 40%) |
| Analytics lab | 2×2 | computer + engine + stress report → systems dossier (min 55%) |
| Research Center | 2×2 | takes reports only, at 2.5× their research points |

### 4.4 Research and milestones
About six new ideas, each found through a clue: *Smart routing*, *Operating modes*, *Fluxing*,
*Assay reports*, *Stress testing*, *Systems analytics*. One or two milestones for the new layer.

### 4.5 Building tools
- **Filtered erase:** an `All | Belts | Buildings` toggle while erasing. Staff are never erased in Belts mode.
- **Marquee select** with a 4-way nudge that moves a selection one tile, keeping state, tuning and staff.
- **Copy-stamp** with rotate and mirror. It pays current prices and doesn't copy staff.
- **Blueprints:** 8 named slots kept on the device.
- Every control is at least 44×44 px.

### 4.6 Backups
- A ring of three automatic backups on the device, rotated every 10 minutes and at start-up, under
  Menu → Restore backup.
- Download and Import a `.json` save file. The Android app gets a JavaScript bridge to save the file and a
  file chooser to import, because downloads fail silently in its built-in browser otherwise.

### 4.7 Save version 4
Resizing machines changes the save format. Saves only need to keep loading, not to keep every machine:
a version 3 save loads with resized assemblers removed and refunded, and walls that became partitions
converted. The version 1 → 3 conversion stays.

## 5. Phases

1. **Quality of life:** filtered erase, stall badges, backups with JSON export and import (including the
   Android bridge), Shift Bank and the speed button.
2. **Logistics and modes:** sorter item mode, splitter priority, lift readout, Clean and Overdrive,
   the *Smart routing* and *Operating modes* research.
3. **Multi-tile engine:** footprint and port tables, anchor resolution, place, remove, move and refund, staff
   reach, 2×1 and 2×2 art and placement ghost, the five resized assemblers, save version 4.
4. **Late layer and partitions:** flux, reports, labs, Research Center, their research and milestones,
   partition blasting.
5. **Building tools:** marquee select, nudge, stamp with rotate and mirror, blueprints. After Phase 3 so they
   handle footprints.

Each phase adds engine tests to `test/engine.test.js`, passes `node test/engine.test.js` and `node build.js`,
and gets a phone-sized browser check of `dist/factory-idle.html`.

---

## 6. As built

All five phases are in. Where the build settled something this spec left open, or differs from it:

| Area | As built |
|---|---|
| Warp | Away time over 5 minutes waits in the save (`owed`) until the player picks Collect or Bank, so closing the game first loses nothing. The speed button appears once warp is banked. The cap is 4 h per level of Night shift plus one (no separate upgrade). |
| Stall badges | New: an amber "…" tag for starved machines and an orange striped flag for a choked byproduct port. Blocked (red flag) and impure (red cross) are the existing marks. |
| Smart routing | Research for 250 RP after Assaying, clue: sell 2,500 goods. In item mode, goods that match go ahead and the rest aside, the same rule as purity mode. "Waste" means slag and scrap. |
| Operating modes | Research for 1,200 RP after Lubrication. Overdrive's byproduct comes from counting two cycles per cycle. |
| Big buildings | No port table: the output leaves the front-right corner (facing East: the bottom-right tile) and every other outside edge takes goods in. A 2×1 always has room to turn, because opposite facings share a footprint. Placing one picks the first facing whose output leads onto open floor. |
| Save version 4 | Loading lays big buildings out again; one that has no room is removed and refunded. Partition tiles that were blasted are kept in `open`. |
| Goods | Flux $6; Assay report $50 / 15 RP; Stress report $300 / 90 RP; Systems dossier $3,000 / 600 RP (prices raised so every recipe at least doubles its inputs' value). |
| Buildings | Flux mill $600; Flux washer $900 (takes ore and flux from its sides); Assay lab $1,200; Stress lab $6,000 (2×1); Analytics lab $20,000 (2×2); Research center $25,000 (2×2, in the Sell menu). |
| Research | Fluxing 400 RP (after Recycling and Alloys); Assay reports 500 RP (Alloys, Glassworks); Stress testing 3,000 RP (Assay reports, Rolled steel, Aluminium) also unlocks the Research center; Systems analytics 12,000 RP (Stress testing, Computing, Assembly). |
| Milestones | Clean ore (wash 200 ores, +5% sale value); Peer review (labs study 50 reports, +10% research). |
| Partitions | The Mill's top-right block and one bar of its dividing wall, the Foundry's centre and right blocks, and the Hangar's dividing wall. A connected stretch blasts open at 2% of the room's price per tile. |
| Building tools | No separate tool: with Move, a tap moves one building and a drag selects an area. Blueprints are named "Blueprint N" when saved and renamed in the Menu. Mirroring a 2×2 puts its output on the matching corner for its new facing, which is not always the mirror image. |
| Android | The app has a JavaScript bridge to save a file and a file chooser to import one. It compiles against Android 7 (API 24); the APK itself was not built here. |

### Staff wages and the bench (added after v2)

- **Wages are paid every tick.** A worker costs `hire price ÷ 2,400 × (0.5 + total perk strength) × (1 + ¼ per extra tile of reach)` a second, so a common costs roughly their hire price every 50 minutes and a Legendary about 2.5 times that. Benched staff are on half pay. Promoted staff inherit the hire prices of the three they replace, so their pay does too.
- **No debt.** If a tick's wages can't be met, nobody is paid that tick and every staff bonus stops until there is money again. The money shows red, unpaid staff fade on the floor, and the Staff tab flags it.
- **Earnings are after wages.** The HUD rate, the ledger, away pay and warp all count wages. Away pay can be a loss, but never takes money below $0.
- **The bench holds 3.** Up to 3 more seats can be bought for $2.5K, $10K and $40K. With the bench full you can't recruit, hire, or send anyone back from the floor. Saves already over the limit keep everyone.

### Ratios: clean in the Garage, messy after (added after v2)

The Garage teaches ratios with clean numbers: one purchaser feeds two smelters, four smelters feed three presses or wire drawers, and a press feeds one gear cutter. Past the Garage, recipes are tuned so that no line balances within 2% using fewer than seven machines (suppliers and users together). Efficient layouts take planning, tuning and staff, and the Time and motion helper shows the exact rates.

- The Recipe Book (after Time and motion) shows what each machine eats and makes a second, and how fast a purchaser delivers, but never how many of each to build: that is for the player to work out.
- Recipes can take several of an input (`q`, e.g. a motor takes a gear and 2 wire) and make several products (`makes`, e.g. 3 steel make 2 beams). Purity is the average of every good that goes in. Input buffers hold two cycles' worth.
- Cycle times past the Garage are deliberately awkward (2.2 s, 2.6 s, 3.3 s … 13.3 s).
- Where a recipe now takes more, its product's price rose so that every recipe still at least doubles the value of what goes in. Late goods are worth roughly 1.5 to 2 times what they were.
- A test enforces the seven-machine rule for every machine past the Garage, and another keeps the Garage ratios exact.

### Upgrades and Overclock (added after v2)

- Research-point upgrades now cost `base × mult^n × steep^(n(n−1)/2)` for level n, so each step is steeper than the last. Early levels cost about what they did; maxing an upgrade costs 10⁴–10⁷ RP, an end-game sum. Caps came down (e.g. Process methods 20 → 10 levels at +10% each, Better contracts 30 → 12) so that the last level is reachable at all; saves above a new cap are brought down to it.
- **Overclock** (opened by Precision tooling): +5% speed for purchasers, machines and belts alike, 6 levels, from 25,000 RP to about 11 million RP for the last.
- The Belt tool starts on Auto. Tapping Auto switches to Manual, which reveals the twelve belt pieces.
- **The steel converter is softer than later machines.** As the first two-ingredient machine, it takes iron ingots and coal together on one belt from behind, sends steel out of the front and slag out of a flippable side. Anything it has no room for passes out of that side too, so an unbalanced mixed belt wastes a little instead of jamming. Later machines keep their stricter side-specific ports.

### Open sides and retooling (added after v2)

- **Sellers and labs start with one open side**, the way they face (a green arrow). Turn moves it, placing one faces a belt that already arrives, and a belt drawn up to one turns it to meet the belt unless another belt already feeds it.
- **Research opens more:** Double doors (400 RP) two opposite sides; Loading bays (2,500 RP) any two, chosen per building; Wide intake (12,000 RP) up to three; Open floor (40,000 RP) all four. Each step applies at once to every seller and lab.
- **Wholesale dock and Lab hall** (2×1, from Wide intake, $2,500 and $6,000): take goods along both long sides, up to four belts, and pay 15% more money or research.
- **Retooling** (800 RP, after Time and motion): choose which sides of a small machine take goods in, keeping the same number. A byproduct takes a side that is left. The first re-arrangement costs 2× the machine's price, so late machines cost far more to retool; after that it is free. Blueprints carry the arrangement and stamping pays the retooling. Big buildings already take goods from every edge.
- Saves from before open sides keep every side open on their sellers and labs.

### Smarter splitters (added after v2)

- **Clog sensing** (1,500 RP, after Smart routing): a splitter looks up to six tiles down each line, following belts, through bridges and on through other splitters, and skips lines that have backed up while any other is moving. A priority side that has backed up spills to the others. If every line is backed up it takes turns as before.
- **Load balancing** (9,000 RP, after Clog sensing, Motors and Rolled steel): each good goes down the line with the most free room within those six tiles; ties take turns. Sellers and labs never fill, so lines that end in them count as equally roomy; a machine counts the free places in its input buffers.

### Undo and greyed buttons (added after v2)

- **Undo** (the ↶ button in the top bar, with a count): each touch that changes the floor (a placement, a delete, a whole belt or erase drag, a move, turn, retool, stamp, nudge or blast) is one undoable edit. Undo puts back only the tiles that edit changed and exactly the money it cost or refunded; money earned since stays, and so does everything else on the floor. An undo is refused if those tiles have changed since, and waits if it can't be paid for. Research, upgrades, hiring and rooms are not floor edits.
- 5 edits can be undone; **Second thoughts** (2,000 RP, after Time and motion) raises it to 10 and **Hindsight** (15,000 RP, after Second thoughts and Motors) to 15.
- Every button that costs money or research points is greyed while you can't afford it, and stays up to date as money comes in.

### Pause and half speed (added after v2)

- A **pause** button (⏸/▶) sits in the top bar from the start. While paused nothing runs and the floor stands still (its animations keep pace with the game speed), but you can still build, delete and plan. Pausing only lasts while the game is open: switching away resumes it, so away earnings work as usual.
- The **speed** button is there from the start and cycles ½× and 1×; once warp time is banked it cycles ½×, 1×, 2× and 4×. Half speed is free and spends no warp.
- **Redo** (↷, beside undo): every undo banks a redo that puts the edit back exactly, money included, and a redo can itself be undone. Doing anything new on the floor clears the redos. Redos follow the same 5/10/15 cap and are refused if those tiles have changed since.

### Exact belts and splitters (added after v2)

- A belt's input is now a set of sides (`ins`): any of the three sides other than its out. That covers every piece: 4 straights, 8 corners, 12 two-way and 4 three-way merges. Pieces from older saves keep their one side.
- A splitter can be set by hand with exact `ins` and `outs`; it then ignores its neighbours, and automatic splitters beside it respect what it sends and takes.
- One side editor serves both: each side cycles closed → in → out. In the Belt tool's Manual mode it sets the piece a tap lays; in the inspector it edits a belt or splitter in place, with an Auto button to hand it back. Pieces set by hand show a small padlock. Turning, blueprints, stamps and undo carry the sides.
- Fixed: turning a lift exit no longer changes which room its lift is in.

### Wrong goods and machine tips (added after v2)

- A machine offered a good it has no use for (say an iron ingot at a beam mill) now says so: the engine notes it (`odd`, `oddIt`), `stall()` reports `'wrong'`, the floor shows a flashing red cross beside that good, and the inspector reads "Blocked: an iron ingot it can't use is in the way". The belt in front reads "Stuck: the beam mill can't use iron ingot". Before this it looked like an ordinary starved machine.
- Belts, splitters, sorters, bridges and lifts have a **Clear goods** button that throws away what they carry, for a line stuck behind a stray good. Stray goods usually come from an earlier layout, such as a converter that faced another way and spilled spare ingots out of its side.
- Every machine's (i) tip, on its build card and in the inspector, is built from its recipe: what it eats per run, what it makes, its waste and how often, any purity floor, and where goods go in and come out. In the inspector the sides are named as the machine now stands (top, right, bottom, left).

### The long game (added after v2)

Goal: getting everything (all research, milestones, goods, rooms, walls, upgrades, tuning, night shifts and bench seats) takes about a month of regular play, easy at first and harder with each room. Before this, an hour of play and a night away earned about $1M: every product line paid for itself within seconds to minutes, even satellites, so money compounded almost unchecked.

**Measuring it.** `tools/pacing.js` models a strong player: lines built in exact ratios (85% of the ideal rate), 8 floor tiles laid a minute, sessions at 07:30 (½ h), 12:30 (½ h) and 18:00 (2 h), and away pay in between. It buys whatever pays back soonest (counting the wait to afford it), keeps enough output going to labs to afford the next research within a day, spends a tenth of its income on odds and ends while saving, and hires staff only while wages stay small next to income. It doesn't learn the game, so the first hours run faster than for a new player; after that, waiting for money dominates and the model is closer to the truth. A test runs it and checks the bands below.

| Player | Mill | Foundry | Hangar | Yard | Works | Launch site | Rocketry | Everything |
|---|---|---|---|---|---|---|---|---|
| Strong (3 h a day) | 39 min | 0.8 d | 2.6 d | 6.6 d | 12.6 d | 23.6 d | 21.6 d | 32.6 d |
| Lighter (2 h a day, sloppier lines) | 49 min | 1.0 d | 3.0 d | 7.0 d | 14.0 d | 25.5 d | 22.5 d | 37.1 d |
| Heavy (6 h a day) | 38 min | 0.6 d | 2.6 d | 5.8 d | 11.6 d | 22.1 d | 20.6 d | 30.6 d |

Once the night-shift upgrades are bought, time away pays in full, so playing more hours changes the finish less than playing well does.

The test requires the Annex within the first hour, each room's wait longer than the one before, rockets after day 14, and everything between 24 and 40 days.

**Prices.**

| What | Now | Before |
|---|---|---|
| Refuse | Slag $0.05 (0.02 RP), scrap $0.10 (0.03 RP) | $0.50, $1.50 |
| Rare ores | Gold ore $3, bauxite $3, lithium $4, so selling them raw earns less per tile than refining | $6, $5, $10 |
| Machines | The Garage's six keep their prices. Every later machine costs its value added a second (output and byproduct, less inputs, at base speed) times a payback for its era: Annex 10 min, Mill 40 min, Foundry 2.5 h, Hangar 10 h, then about 18 h and 30 h for the aerospace machines. E.g. Motor winder $11K, Chip fab $91K, Computer plant $940K, Satellite bay $10M, Rocket yard $130M | $800, $2.5K, $8K, $50K |
| Purchasers | Coal $300, sand $400, gold ore $7K, bauxite $27K, lithium $36K, titanium ore $500K, rare earth $600K, each 15% dearer than the last of its ore | $60 … $5K |
| Contracts | Six grades, at 6, 25, 120, 600 and 4,000 times the purchaser's base price; the sixth buys 90–100% | Five grades, up to 240× |
| Rooms | Annex $3K, Mill $2M, Foundry $1.5B, Hangar $8B, Yard $50B, Works $200B, Launch site $500B | $3K, $40K, $400K, $3M |
| Research | Garage era unchanged (15–80 RP); Annex era ~8× (720–6,400); Mill era ~100× (35K–200K); Foundry era ~1,500× (2.3M–9M); Hangar era ~4,000× (36M–120M); aerospace 120M–1B RP | 15–30K RP |
| Upgrades | Same first levels; last levels 50M–1B RP (Overclock from 30M) | last levels 10⁴–10⁷ RP |
| Tuning | Level n costs 10 × the machine's price × 1.45ⁿ. Fine tuning (research) allows levels 11–15 | 5 × price × 2ⁿ, ten levels |
| Night shift | ×8 and ×9 a level | ×6, ×7 |
| Hiring | 20% dearer each recruit, so three Legendaries stay within reach while wages follow the hire price | 35% |

**New goods and buildings.** Two ores (titanium ore, rare earth) and eight goods past satellites, ending in the rocket. Every ratio past the Garage still needs at least seven machines to balance, and every recipe at least doubles its inputs' value.

| Building | Size | Recipe | Min purity |
|---|---|---|---|
| Titanium furnace ($430K) | 1×1 | 2 titanium ore + coal → titanium ($40), slag every 2 | 40 |
| Magnetizer ($390K) | 1×1 | rare earth + 2 iron ingots → magnet ($36) | 40 |
| Fuel blender ($380K) | 1×1, three inputs | 2 coal + lithium + flux → rocket fuel ($40) | 40 |
| Frame welder ($4.6M) | 1×1 | 3 titanium + 2 steel beams → airframe ($700), scrap every 3 | 55 |
| Servo line ($3.3M) | 2×1 | motor + 2 magnets + circuit → servo ($560) | 55 |
| Thruster works ($12M) | 2×2 | engine + 2 titanium + 3 fuel → thruster ($2,300) | 70 |
| Avionics bay ($40M) | 2×2 | computer + 2 sensors + 2 servos → avionics ($8,800) | 70 |
| Rocket yard ($130M) | 3×3 | 4 airframes + 3 thrusters + avionics + satellite → rocket ($60,000) | 85 |

Research: Titanium, Magnetics, Propellants, Airframes, Servos, Thrusters, Avionics and Rocketry open them, each found through a clue as before, and **Fine tuning** (800M RP, after Precision tooling and Robotics; clue: make 5M goods) adds five tuning levels.

**Rooms.** Yard (16×17, crates and two fences to blast), Works (17×18, wall blocks and three partitions) and Launch site (18×20, cut corners and two partitions). Each has more floor than the room before, and new floors: gravel, painted walkways, scorched concrete slabs.

**Milestones.** 28 more, 50 in all. The long ones: Mass production (10M goods), Top grade, Hundred percent, Symphony (40+ machines 97% busy), Perfectionist, Clockmaker and Virtuoso (tuning every kind to 5, then 10), Grand master (every kind to 15), Dream team (3 Legendaries), Estate, Open plan, Night owl, Collector, Polymath, Fully upgraded, Think tank (1M goods studied), Archivist, Zero waste and Clean sweep (1M each), Swarm, Workforce, Constellation, Titanic, Industrialist ($100B), Mogul ($1T), Escape velocity, Space program (1,000 rockets) and Armada (100,000 rockets). Each gives a small bonus.

**Interface.** The Journal's Goals tab opens with an *Everything* card: a percentage and a count for each part (research, milestones, goods found, rooms, walls blasted, upgrades, tuning, night shift, bench seats). Each part weighs as the square root of its size, so the three bench seats count for little and the 570 tuning levels for most; the strong player model reads about 40% after the first evening, 66% at day 10 and 90% at day 25. The ledger now reads "Sales a second" and shows each good's rate and price (e.g. "1.00/s at $3.95") beside the dollars a second, so a busy byproduct's total isn't mistaken for its price.

**Save version 5.** Saves load as before. Buildings bought before this change refund what they cost then (their price is stored as `paid`), so deleting an old machine doesn't pay out today's dearer price; anything built afterwards refunds today's price.

### Tutorial (added after the long game)

- A new run opens with five cards, one at a time at the foot of the floor: **Purchasers**, **Machines**, **Sellers**, **Pause and speed** and **Unlocking more**. Each has Next (Start playing on the last), Back and Skip.
- Each card points at what it describes: the starter line's purchaser, smelter or seller gets a blinking frame on the floor, and the buttons it names pulse (Belt and Ores; Make; Sell and the money; pause and speed; the Journal tab).
- Progress is kept in the save (`tut`, the steps seen), so a reload carries on where it was. Saves from before the tutorial skip it. Menu → Help → *Show the tutorial again* replays it.
- The card sits on the floor but keeps taps to itself, so the floor's gestures don't swallow its buttons.

### Dev build (added after the tutorial)

- `node build.js` writes the game and `factory-idle-dev.html` (`factory-idle-vX.Y-dev.html` in a release). Both come from the same source; `@@DEV@@` switches the dev parts on.
- **Speed:** the speed button cycles ½×, 1×, 2×, 5× and 10×, without spending warp. If a frame's simulation runs too long for the device, it drops to the next speed down, as warp does.
- **Animations:** goods on belts, money and everything the simulation does run at the full speed, but machines' animations, belt chevrons and sale coins top out at 3× (in the game too, where warp reaches 4×). Faster than that they flicker at 60 frames a second instead of looking busy.
- **Skip ahead** (Menu → Dev tools): 1 hour, 8 hours or 1 day at the rate the floor earns now, measured as for the $/s figure, after wages. It also adds the goods made, sold and studied and the machine runs it measured, so clues, tuning and milestones move as they would in play (`fastForward` in the engine). Away time and warp are untouched.
- **Separate save:** the dev build saves under its own key, ignores the account's cloud save and Claude's hot reload, and is titled "Foundry Floor (dev)", so a test factory can't overwrite the real one.
- In a headless desktop browser, a floor of 234 lines across all eight rooms keeps a true 10×.

### Hiring waits, rising odds, totals and the income graph (added after the dev build)

- **Hiring wait.** After each recruit the next waits 1 minute × 3 for every member of staff at that moment, on the floor or benched (`HIRING`, `hireWait`): 1 min with nobody, 3, 9, 27, 81 min, 4 h with five, 12 h with six, 36 h with seven, 4.5 days with eight. Letting someone go afterwards doesn't shorten it. It counts down in game time and while away (`s.wait`). The Staff page shows "Next applicants in m:ss", and what the next wait would be. In practice a roster tops out around six or seven; growing it means promoting or letting people go.
- **Rising odds.** Each rarity's chance slides with total money earned, from the first $1K to the first $1T (`RARITY[].odds`, `oddsOf`): 80/18/2/0/0% at first, about 68/22/7/2/0.3% at $1M, 54/26/13/5/1.3% at $1B, 40/30/18/9/3% at $1T. Epic and Legendary ramp in late. The Staff page shows today's odds. The Rare-or-better guarantee every 8 recruits stays.
- **Totals.** Every purchase and refund goes through `pay(s, cost, kind)`, so `s.spent` holds money spent by kind: buildings (refunds and undos come off), rooms and walls, tuning, contracts, hiring and seats, wages, night shift. Research points earned and spent (`rpEarned`, `rpSpent`), time away and the start date are kept too. Time away now counts its gross sales as earned and its wages as spent (`credit`). Saves from before keep their earnings, and the ledger notes that spending is counted from the update.
- **Income graph.** `record(s, now)` keeps `[time, money earned, research earned]` every 5 minutes. Past 120 points every other one is dropped and the spacing doubles; totals are cumulative, so each remaining stretch shows the average of the two it replaced, and a month of play fits in the same points as an hour. The Ledger draws it as average earnings (or research) a second over each stretch, on a log scale, time away included. Nothing is recorded while time away waits to be collected, and skipping ahead in the dev build moves the history's clock on.
- **Pacing.** The model now keeps five staff and finds Legendaries at the day's odds. Staff count for less than the model assumed before (it had let up to 25 add their boosts), so late research and upgrades were trimmed 20% to hold the month: strong player 34.6 days (Star hire day 2, Dream team day 5.8), lighter 44.5, heavy 32.2.


### Prestige (added after hiring waits)

- **When.** Once the Hangar is bought (`PRESTIGE.gate`, the fifth room, about day 3.6 for the strong player model), the Journal's Goals tab opens with a card offering a fresh start, and a toast says so the first time. Prestiging is always optional: a run can carry on to rockets and beyond. At that point the strong player model still has 14 goods (drones, robots, satellites and everything aerospace), 17 ideas and 23 milestones to find, and the card counts them, so the choice is between playing on and seeing what comes next. A test keeps at least 8 goods and 8 ideas unfound at the gate.
- **What comes next stays a teaser.** Each level in `LEVELS` has a name, a `tease` and a description `d`. Before starting over the player sees only "Prestige N: ???" and the teaser ("Not all ore is equal…", then "Something in the air…"); the description appears in a welcome card once the new run starts, and on the Journal card afterwards.
- **Two steps to confirm.** "Start over…" opens a picker for the staff who come along (skipped when there are none), then a last screen: what ends (money, rooms, research, milestones, upgrades, tuning, contracts), what comes along, the teaser, and one "Yes, start prestige N" button. The factory left behind goes into the backup ring first.
- **What a level gives.** Purchasers, machines and belts all run 10% faster per level, compounding (`clock()`), so ratios are unchanged and away pay, warp and the dev skip carry it with no extra code: they measure the floor. Each level turns on the next mechanic in `LEVELS`; mechanics stack. Levels past the last mechanic give speed and a staff place only.
- **What carries over.** Blueprints (kept on the device, apart from the save), the names of every good, idea and milestone found in any run (`legacy`: unknown goods and "???" ideas show their names, milestones their rewards, but discovering them still counts only in this run), a record of each run, the tutorial as seen, banked warp up to the new cap, and staff: 1 at the first prestige and 1 more each time after, up to 6, the most a bench can ever hold (`keepCount`). Kept staff rejoin on the bench at the first recruit's price ($150), so their wages are small and a run never starts in debt to its stars; the Staff tab opens at once to place them, and hiring opens again with the Payroll milestone. Everything else starts over.
- **Mechanic gating.** `mech(s, id)` says whether a mechanic is on. Research, milestones, upgrades and buildings carry an optional `mech` and exist only at levels that have it (`live`, `ideas`, `goals`, `kindsOf`, `unlocked`); the Everything card, Polymath, Fully upgraded and the tune-every-kind milestones count only what exists in the run, and research out of play counts for nothing (no unlocks, features or bonuses). A prerequisite that belongs to a mechanic not in play is replaced by its own prerequisites (`reqs`), so the tree holds together at every level. A mechanic's rules in the simulation ask `mech()` before they apply.
- **Levels.** 1: purity. 2: pollution. The order lives only in `LEVELS`, so mechanics can be reordered without touching their code, as purity and pollution were.
- **Save.** `prestige`, `legacy`, `smog` and `always` are new fields with defaults, so older saves load at prestige 0. `always` lists mechanics on whatever the level: a save from before prestige keeps purity that way (see below). Dev tools have "Prestige now", which skips the Hangar and keeps the best staff.

### Purity, prestige 1 (moved from the base game)

Purity was in the base game from the start; it is now the prestige 1 mechanic, so a new player learns layouts, ratios and byproducts first, and purity arrives as a reward for players who know the game. Everything that belongs to it moved:

| System | At prestige 0 | Prestige 1 and up |
|---|---|---|
| What a good is worth | its value × its era markup (`ITEMS[].std`) | its value × `worth(purity)`, 0.3× to 2.3× |
| Purchases | everything bought at par (35%) | at a random purity in the contract's range |
| Contracts | none | six grades, as before |
| Machines' minimum purity | none (`minPu` is 0) | as before (40% up to 85% for the rocket yard) |
| Sorters | arrive with Smart routing and sort by good (slag and scrap aside by default) | arrive with Assaying, by purity; Smart routing adds by good |
| Research | no Assaying: Smart routing and Circuits take its prerequisites instead | Assaying |
| Upgrades | no Better suppliers | Better suppliers |
| Flux washer | doesn't exist (Fluxing gives the flux mill only) | as before |
| Staff | no Assayers rolled | Assayers |
| Overdrive | faster and dirtier only | also −10 purity |
| Milestones | 44: none of Fine work, Pristine, Top grade, Hundred percent, Clean ore, Clean sweep | all 50 |
| Interface | no purity pips on goods, gems on machines, purity bars, contract buttons, thresholds or purity figures | as before |

- **The markup.** Without purity, the value that contracts used to add is a fixed markup by how far up the chain a good is: 1 for raw goods and up to value 4, rising with the log of the value to 2.8 from value 4,000 (`STD`). Ingots stay at their value (the starter line still earns $2 a second), a gear is worth 1.5× its value, a chip 2.15×, robots and rockets 2.8×. Labs get the same markup on research. Calibrated with the pacing model so the base month is what it was: the rooms at 6 min, 46 min, 1.6, 3.6, 8.6, 15.6 and 26.0 days, everything at 34.6 days (before: Yard 7.6, Works 14.0, Launch site 24.6).
- **Old saves keep purity.** A save from before prestige (no `prestige` field) gets `always: ['purity']`, so a factory built around contracts, sorters and washers keeps working exactly as it did. Its first prestige (to purity, which it already has) brings only the speed and a kept star; everything after follows the levels. A new game, or Start over, has no purity.
- **Balance.** At prestige 1 the strong player model reaches the Hangar at 2.8 days (0.78 of the base game) and everything at 32.6 days: purity's contracts and its speed and kept star outweigh what contracts cost and the minimums ask. A test keeps prestige 1 between 0.6 and 1 of the base game's time to the Hangar.

### Pollution, prestige 2 (added with prestige; prestige 1 until purity moved)

Work makes smog. The rule is per second of work, not per run, so tuning, Overclock and prestige speed get more out of the same smog, and a floor's smog per tile stays about the same all game (0.22–0.34 a second per built tile for the strong model, unchecked), which lets one air rate serve every era.

| Source | Smog |
|---|---|
| Purchaser, while buying | 0.5 a second |
| Smelting machine, while running | 1 a second |
| Shaping, combining, assembling machine, while running | 0.5 a second |
| Recycler, slag crusher, flux mill, while running | −1.5 a second (they take smog out) |
| Each good sold | 0.25 |
| Each slag or scrap sold or studied (dumped) | 3 |
| Clean mode / Overdrive | ×0.5 / ×2 |
| A building on one of the 8 tiles around a scrubber that has flux | ×0.5 |

- **Air.** Every owned room clears 0.15 smog a second per floor tile (blasted partitions count), twice that in the open-air Yard and Launch site (`clearing`). The Garage clears 9.45, the Garage and Annex 30.5.
- **The levy is a straight line.** Each 10% of smog over what the air clears takes 5% of every sale, up to 90% (`levyOf`): 120% takes 10%, 200% takes 50%. It comes off each sale, so it never takes more than sales bring in: pollution can thin a factory's profit but never sink it, and no layout can soft-lock a run. Smog is smoothed over about 20 seconds (`s.smog`), and each tick's sales pay the levy for the smog as it stands. The projection, the ledger ("Pollution levy" under spending, and the levy in "Right now"), away pay and warp all count it.
- **Scrubbers** (Scrubbing, 60K RP after Fluxing; clue: make 30 flux; $8,000) take flux from any side, hold 4, and burn one every 8 seconds. While one burns, the buildings on the 8 tiles around it make half their smog; scrubbers don't stack. Selecting one shows its reach on the floor. This puts slag to work: slag and coal make flux, and flux runs scrubbers.
- **Research and milestones (prestige 2 and up).** Catalysts (2.5M RP, −20% smog), Tall stacks (20M RP, +25% air). Blue skies (own 20 machines while the air clears all your smog, +5% sale value), Fresh air (burn 1,000 flux, −10% smog), Net zero (take out all the smog you make with 40+ machines, +5% speed): a stretch goal the model never reaches.
- **Interface.** A smog meter leads the rooms bar: "132% smog · levy 16%", green, amber near 100% and red when a levy is taken; tapping it gives the numbers and what makes and removes smog. The inspector states each building's smog as facts, and whether a scrubber covers it. Smog over the air hangs on the floor as a brown haze that thickens with the levy. Scrubbers have their own Air menu.
- **Overlays.** The Loads button now cycles off → Loads → Smog → off (`OVERLAYS` in `ui.js`); without pollution it toggles Loads as before. The Smog overlay puts each building's own smog a second on it (`c.sm`, measured and smoothed like the factory's reading, so idle time and scrubbers show; idle buildings read 0.0, green machines a negative blue figure), shades the tiles burning scrubbers are halving, and gives the room's total on the button. Readings, flux and burn time are volatile state, so undo doesn't count them as changes to the floor.
- **Balance.** The pacing model models pollution (`--prestige 2`): it recycles refuse once it can, judges every purchase by what it earns after the levy it adds or lifts, and covers its lines with scrubbers (a scrubber and its share of flux and belts for every 8 tiles) whenever that leaves more money. An unchecked floor would sit near 180% of its air (a 40% levy); the model keeps the levy under about 10%. With ×1.21 speed and two kept stars it reaches the Hangar at 2.8 days, the same as at prestige 1: pollution takes back what the level's speed and second star give. A test keeps prestige 2 between 0.85 and 1.3 of prestige 1's time, and scrubbers between the Annex and the Foundry.

### Plan: prestiges 3 to 6 and beyond

Each is an entry in `LEVELS` with its own `mech` id, built from the hooks purity and pollution use, and each keeps the game's rules: no timers, no fail state, no market prices or seller limits, and facts rather than answers in the interface.

| Hook | Used by purity and pollution | Used next by |
|---|---|---|
| `LEVELS` entry: name, teaser, description | Purity, Pollution | every level |
| `mech` on research, milestones, upgrades and buildings | Assaying, Better suppliers, the washer, six purity milestones; Scrubbing, Catalysts, Tall stacks, three milestones, the scrubber | every level |
| `reqs`: prerequisites from a mechanic not in play are replaced by their own | Smart routing and Circuits without Assaying | any research a later mechanic inserts |
| `mech(s, id)` checks in the simulation | purity's worth, minimums and purchases; smog and the levy | power, wear, rust |
| A factory-wide reading worked out at the start of each tick | smog → levy on sales | power → machine speed |
| A building that burns a good and helps the tiles in its reach | scrubber (flux) | maintenance depot (gears, plates) |
| Bonus kinds in `bonuses()` | smog, air | power, wear |
| Choices made at prestige time, kept in the new state | the staff who come along | charters |
| Pacing model: a per-good cost on each line, and gains judged after it | smog per good, the levy | power per good, upkeep per good |
| An entry in `OVERLAYS`: a figure per building, cycled on the Loads button | Smog | Power drawn, Wear, Rust (purity lost per tile) |

Everything a mechanic does lives in the simulation, so the projection, away pay, warp and the dev skip follow it with no extra work. One constraint follows: the projection measures about five minutes, so any slow build-up (wear) must settle within minutes, or the measured rate will not match a long absence.

1. **Power (prestige 3).** Machines draw power while they run (by kind, like smog); purchasers draw a little. Coal generators (belt-fed coal, Annex era) are cheap and make smog; solar arrays (2×2, Foundry era) need no fuel but take floor; battery banks, built from battery cells, add capacity late. When demand passes supply every machine runs at supply ÷ demand speed, a brownout, never a stop, shown on a power meter beside the smog meter. Power and pollution pull against each other: coal is cheap and dirty, clean power costs floor.
2. **Wear (prestige 4).** Each machine wears with use and slows, down to about half speed. A maintenance depot, fed gears or plates, keeps the machines in its reach in repair, giving the earliest goods a late-game use. Wear settles within a few minutes of running, so the projection still holds for time away.
3. **Rust (prestige 5).** Goods lose a little purity for every belt tile they ride (lifts and bridges excepted), so compact layouts pay and the big late rooms invite trouble. Coated belts (research) slow it. It needs purity in play, which every level from 1 has.
4. **Charters (prestige 6).** At each fresh start from here, the confirm screen offers three charters to choose from, for example electronics sell for 50% more while smelting runs 20% slower. The charter lives in the state and works through `bonuses()`, `saleValue` and `craftRate`. It is cheap to build and makes each later run different.
5. **Beyond.** Levels past the last mechanic keep adding 10% speed and a staff place (up to 6). New mechanics append to `LEVELS`; their order is the only thing that numbers them, so they can be reordered without touching their code, as purity and pollution were.

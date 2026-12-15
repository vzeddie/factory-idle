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
- Warp is spent as a skip ahead, not as speed (the user, 2026-12-15: "Don't keep speed. Replace it."). While warp is
  banked, a button in the rooms bar's right end shows the bank; it opens a card that says only "3h 20m of warp
  banked." with Use it all or Cancel: all of it or none, never a part, and no word on what it will pay (the user:
  "Don't tell the player how much they'll get"; the toast after names what it paid). A skip credits that long at the
  rate the floor earns when it is spent, measured afresh then (`skipAhead` runs `project`, about 5½ minutes of
  simulated floor, so a new achievement's bonus counts), as the dev build's skip does, goods tallies included. Banking
  early and spending on a bigger floor pays more.
  The speed button no longer draws on the bank (see "Free 2×" below).

### 3.2 Operating modes (per machine, unlocked by research)
- **Standard:** as now.
A mode is offered only where it changes more than speed (`opFits`): on any machine with a byproduct; with pollution
on, on any machine whose smog it changes (not the green ones); and Overdrive alone with purity or wear on. Power draw
ignores modes, so power alone opens none.
- **Clean:** no byproduct, cycle time +20%.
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
- **Blueprints:** named slots kept on the device: 5 to start, 10 with **Drafting** (64,000 RP, after Time and motion) and 20 with **Plan library** (9,000,000 RP, after Drafting and Computing). The Menu lists them with a small picture, size, how many pieces are locked in this run, Place and Delete.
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
| Warp | Away time over 5 minutes waits in the save (`owed`) until the player picks Collect or Bank, so closing the game first loses nothing. The warp button in the rooms bar appears once warp is banked. The cap is 4 h per level of Night shift plus one (no separate upgrade). |
| Stall badges | New: an amber "…" tag for starved machines and an orange striped flag for a choked byproduct port. Blocked (red flag) and impure (red cross) are the existing marks. |
| Smart routing | Research for 250 RP after Assaying, clue: sell 2,500 goods. In item mode, goods that match go ahead and the rest aside, the same rule as purity mode. "Waste" means slag and scrap. |
| Operating modes | Research for 1,200 RP after Lubrication. Overdrive's byproduct comes from counting two cycles per cycle. |
| Big buildings | No port table: the output leaves the front-right corner (facing East: the bottom-right tile) and every other outside edge takes goods in. **A big machine starts a cycle only when every one of those input edges has something delivering into it** (`unfedEdges`: a belt, a machine's output or a splitter's side, through bridges; edges against a wall, pillar or partition don't count), so a 2×1 has five to wire, a 2×2 seven and a rocket yard eleven, and Retooling III and IV are how to close the ones you can't. The inspector says how many edges are bare. A 2×1 always has room to turn, because opposite facings share a footprint. Placing one picks the first facing whose output leads onto open floor. |
| Save version 4 | Loading lays big buildings out again; one that has no room is removed and refunded. Partition tiles that were blasted are kept in `open`. |
| Goods | Flux $6; Assay report $50 / 15 RP; Stress report $300 / 90 RP; Systems dossier $3,000 / 600 RP (prices raised so every recipe at least doubles its inputs' value). |
| Buildings | Flux mill $600; Flux washer $900 (takes ore and flux from its sides); Assay lab $1,200; Stress lab $6,000 (2×1); Analytics lab $20,000 (2×2); Research center $25,000 (2×2, in the Sell menu). |
| Research | Fluxing 400 RP (after Recycling and Alloys); Assay reports 500 RP (Alloys, Glassworks); Stress testing 3,000 RP (Assay reports, Rolled steel, Aluminium) also unlocks the Research center; Systems analytics 12,000 RP (Stress testing, Computing, Assembly). |
| Milestones | Clean ore (wash 200 ores, +5% sale value); Peer review (labs study 50 reports, +10% research). |
| Partitions | A connected stretch blasts open at 2% of the room's price per tile. Which stretches there are changed with the room redesign (see its section below). |
| Building tools | No separate tool: with Move, a tap moves one building and a drag selects an area. Blueprints are named "Blueprint N" when saved and renamed in the Menu. Mirroring a 2×2 puts its output on the matching corner for its new facing, which is not always the mirror image. |
| Android | The app has a JavaScript bridge to save a file and a file chooser to import one. It compiles against Android 7 (API 24); the APK itself was not built here. |

### Staff wages and the bench (added after v2; replaced by "Seats, waits and wages" below)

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
- **The steel converter is softer than later machines.** As the first two-ingredient machine, it takes iron ingots and coal together on one belt from behind, sends steel out of the front and slag out of a flippable side. Later machines keep their stricter side-specific ports.
- **Mixed belts back up; spilling is a choice.** A mixed machine stores up to `MIX_HOLD` (10) of each input instead of two cycles' worth (`holdOf`), so a belt that runs a little rich in one good backs up late rather than at once. When it is full of the good at the head of its belt and can't start for want of another, what it needs is stuck behind and the line jams: the engine notes it (`full`, `fullIt`), `stall()` reports `'jammed'`, the floor shows the red cross beside that good, the inspector reads "Jammed: full of coal, iron ingot stuck behind" and the belt in front "Stuck: the steel converter is full of coal". Clear goods on the machine, or a better-balanced belt, gets it going. **Smart routing** (the research that brings sorters) adds a per-machine Back up / Spill choice; machines still start on Back up, and set to Spill (`c.spill`) anything it has no room for passes out of the byproduct side as before. Blueprints carry the setting where the research is done. (It first came with a separate Overflow valves research; jams came too often before it, so it moved to Smart routing.)
- **Jams and fixers.** A jam is a machine that can't recover by itself: a stray good it can't use at the head of its line (`refusing`) or a mixed machine stuck full (`jammed`); `jamAt` is either. An ordinary back-up clears itself and isn't one. `fixJam` throws away every good the machine holds and, for a stray good, that good at the head of whatever feeds it (`oddAt`, recorded when it was refused).
  - **By hand, free:** while paused, the row above the floor has **Unjam** (in place of the old "Paused" label), with a count of this room's jams (`clearJams`). Every room with a jam shows a red "!" on its button in the rooms bar.
  - **Troubleshooting** (300 RP after Logistics) is found by machines spending 10 seconds jammed in all: a new clue kind, `['jam', '*', n]`, counting `s.jammed` (seconds by kind of machine, a tally like `made`). Time away counts at a sixtieth, so ten minutes away jammed count as ten seconds. It brings the **fixer** (Tool crib / Service hub / Gnome nook), $2,500, in the Route menu.
  - **A fixer** (`FIXER`, `fixerStat`, the sim's `fixerStat`/`fixerStep`) looks every 5 s for jams within 4 tiles (a square, counted to the nearest tile of a big building) that no other fixer is heading for, goes to the nearest at 3 tiles a second, works 1.5 s, frees it, and comes back: one jam at a time. It keeps 10% of what the thrown-away goods would have sold for, charged as it frees the machine (ledger: Fixers), and in the projection and away pay. Its trip (`c.job`: target, phase, seconds left, distance) is kept in the save.
  - **Robot arms** (90,000 RP after Troubleshooting and Motors; clue: make 150 motors) and **Fix-it drones** (30M RP after Robot arms and Drones; clue: study 10 drones) bring reach 6 / every 3 s / 5 tiles a second / 1 s of work, then 8 / 2 s / 7 / 0.8 s.
  - **On the floor:** tier 1 is a person who walks out with a toolbox and hammers (industrial handyman, sci-fi suited tech, fantasy gnome in a red cap); tier 2 a claw on an arm from its housing (a hazard-striped girder, a manipulator arm, a spectral hand on a ribbon of light); tier 3 a drone that flies an arc (a quadcopter, a drone, a pixie). Each brings what it took back home. Each is a housing, not a building: a steel tool crib whose shutter rolls up, a lit docking bay, a carved stone alcove under a rune arch; it shows its reach when selected and stands open and dark while its helper is out.
  - **Staff:** Troubleshooters (`['fix', 'fixer']`) make fixers in reach look and move faster by their strength and reach further by ⌊4 × strength⌋ tiles; the Butterfingers flaw does the opposite. Both roll only once Troubleshooting is known, in this run or an earlier one (`inPlay`), so kept staff keep them across a fresh start.
  - The pacing model has a strong player jam a converter for a few seconds after Alloys; everything lands at about 38.6 days. Before this change every converter spilled, which hid unbalanced belts behind a trickle of wasted goods.

### Open sides and retooling (added after v2)

- **Sellers and labs start with one open side**, the way they face (a green arrow). Turn moves it, placing one faces a belt that already arrives, and a belt drawn up to one turns it to meet the belt unless another belt already feeds it.
- **Research opens more:** Double doors (400 RP) two opposite sides; Loading bays (2,500 RP) any two, chosen per building; Wide intake (12,000 RP) up to three; Open floor (40,000 RP) all four. Each step applies at once to every seller and lab.
- **Wholesale dock and Lab hall** (2×1, from Wide intake, $2,500 and $6,000): take goods along both long sides, up to four belts, and pay 15% more money or research.
- **Retooling** (6,400 RP, after Time and motion): choose which sides of a small machine take goods in, keeping the same number. A byproduct takes a side that is left. The first re-arrangement of a machine costs its price times one more than the machines of its kind already retooled factory-wide (`retoolCost`): the nth retooled smelter costs n smelters, so a whole floor of retooled machines gets dear, and late machines cost far more. After that it is free; removing a retooled machine brings the price back down. Stamping climbs the same ladder. Blueprints carry the arrangement and stamping pays the retooling. Big buildings already take goods from every edge.
- **Retooling I and II** (added after the 2026-12-03 plans): the inspector shows a chip for each side of a small machine, **in**, **out**, **waste** or **closed**; a tap moves that side to the next role that still makes a working machine, swapping with the side that had it. Exactly one out, anywhere (choosing it turns the machine, so the sides the player picked stay put); with Retooling I as many ins as the machine has today; waste on a side left over if it makes a byproduct. Turning rotates the whole arrangement. Two-input machines keep their waste side as `bySide`. **Sorters** are retooled the same way (`retoolable`): in, ahead (out), aside (their reject lane, the waste chip, `c.side`) and closed, priced as one more of the sorters already retooled (`retoolCost`, from the sorter's base price); the output moves by turning the sorter, and blueprints, mirroring and saves carry `inRel` and a side behind.
  - **Retooling II** (150,000 RP, after Retooling and Smart routing; clue: make 20,000 goods): one to three input sides, whatever the recipe. A machine whose recipe takes several goods fed on **one** side is mixed: it holds up to 10 of each (`MIX_HOLD`) and backs its belt up, or jams, when the belt runs rich in one good, as the steel converter does. Smart routing's Spill works on it; one without a byproduct needs a waste side to spill from, which only a single-track machine may have. Two or more input sides make it an ordinary machine again, and the few spares passing through are lost.
  - **Big machines** with Retooling II: the inspector maps the building's outside edges; tapping one makes it the output (`outAt`, stored as if the building faced East, so it turns and moves with it). Still one output; every other edge takes goods in.
  - **Retooling III** (150,000,000 RP, after Retooling II and Orbital; clue: make 2,000,000 goods): a big machine can take goods on only some edges. In the edge map a **Choose inputs** toggle makes a tap close or reopen that edge (`inAt`, edges stored as if facing East like `outAt`). Every edge but the output starts open; at least one edge for each good the recipe takes stays open (`inMin`), so the loop of belts a 2×1 or 2×2 needed for its spare edges goes, but each good still needs its edge. Closed edges take nothing and draw no arrow. Moving the output onto an input edge closes that input. Blueprints carry `inAt` (mirrored) and stamping applies it only when this run's research allows that many edges.
  - **Retooling IV** (1,000,000,000 RP, after Retooling III and Rocketry; clue: make 10,000,000 goods): down to one edge, any of them. A big machine on one edge is mixed (holds `MIX_HOLD` of each, backs its belt up). Split from Retooling III on 2026-12-15 (the user's design); a save with a big machine already on fewer edges than goods (the old Retooling III allowed one) gets Retooling IV on load.
  - The first change pays the retooling price once per machine. Blueprints carry `inRel`, `bySide` and `outAt`; mirroring swaps left and right. Stamping applies an arrangement only if this run's research allows it. Old saves keep their `inRel`; a two-input machine without `bySide` sends waste out of the side left over, as before.
  - 60,000 RP, as first planned, put Retooling II early in the pacing model and slowed the third room; 150,000 RP leaves every room's time as it was.
- Saves from before open sides keep every side open on their sellers and labs.

### Smarter splitters (added after v2)

- **Clog sensing** (1,500 RP, after Smart routing): a splitter looks up to six tiles down each line, following belts, through bridges and on through other splitters, and skips lines that are queuing or backed up (yellow or red on the floor) while any other is moving. A priority side that has backed up spills to the others. If every line is backed up it takes turns as before.
- **Load balancing** (9,000 RP, after Clog sensing, Motors and Rolled steel): each good goes down the line with the most free room within those six tiles; ties take turns. Sellers and labs never fill, so lines that end in them count as equally roomy; a machine counts the free places in its input buffers.

### Undo and greyed buttons (added after v2)

- **Undo** (the ↶ button, with a count, in a row above the floor that shows only while paused; undo and redo keep fixed places there and grey out when empty, so repeated taps never land on the wrong one): each touch that changes the floor (a placement, a delete, a whole belt or erase drag, a move, turn, retool, stamp, nudge or blast) is one undoable edit. Undo puts back only the tiles that edit changed and exactly the money it cost or refunded; money earned since stays, and so does everything else on the floor. An undo is refused if those tiles have changed since, and waits if it can't be paid for. Research, upgrades, hiring and rooms are not floor edits.
- 5 edits can be undone; **Second thoughts** (2,000 RP, after Time and motion) raises it to 10 and **Hindsight** (15,000 RP, after Second thoughts and Motors) to 15.
- Every button that costs money or research points is greyed while you can't afford it, and stays up to date as money comes in.

### Pause and half speed (added after v2)

- A **pause** button (⏸/▶) sits in the top bar from the start. While paused nothing runs and the floor stands still (its animations keep pace with the game speed), but you can still build, delete, plan, and undo or redo. Pausing only lasts while the game is open: switching away resumes it, so away earnings work as usual.
- The **speed** button is there from the start and cycles ½× and 1×. (2× is also free until the Foundry: see "Prestige speed, free 2× and seed money".)
- **Redo** (↷, in the paused row, on the far side of the Paused label from undo): every undo banks a redo that puts the edit back exactly, money included, and a redo can itself be undone. Doing anything new on the floor clears the redos. Redos follow the same 5/10/15 cap and are refused if those tiles have changed since.

### Exact belts and splitters (added after v2)

- A belt's input is now a set of sides (`ins`): any of the three sides other than its out. That covers every piece: 4 straights, 8 corners, 12 two-way and 4 three-way merges. Pieces from older saves keep their one side.
- A splitter can be set by hand with exact `ins` and `outs`; it then ignores its neighbours, and automatic splitters beside it respect what it sends and takes.
- One side editor serves both: each side cycles closed → in → out. In the Belt tool's Manual mode it sets the piece a tap lays; in the inspector it edits a belt or splitter in place, with an Auto button to hand it back. Pieces set by hand show a small padlock. Turning, blueprints, stamps and undo carry the sides.
- Fixed: turning a lift exit no longer changes which room its lift is in.

### Wrong goods and machine tips (added after v2)

- A machine offered a good it has no use for (say an iron ingot at a beam mill) now says so: the engine notes it (`odd`, `oddIt`), `stall()` reports `'wrong'`, the floor shows a flashing red cross beside that good, and the inspector reads "Blocked: an iron ingot it can't use is in the way". The belt in front reads "Stuck: the beam mill can't use iron ingot". Before this it looked like an ordinary starved machine.
- Belts, splitters, sorters, bridges and lifts have a **Clear goods** button that throws away what they carry, for a line stuck behind a stray good. Machines have one too: it throws away the inputs they have stored and any spares waiting to pass on, but keeps a cycle under way and finished goods. Stray goods usually come from an earlier layout, such as a converter that faced another way and spilled spare ingots out of its side.
- Every machine's (i) tip, on its build card and in the inspector, is built from its recipe: what it eats per run, what it makes, its waste and how often, any purity floor, and where goods go in and come out. In the inspector the sides are named as the machine now stands (top, right, bottom, left).

### The long game (added after v2)

Goal: getting everything (all research, milestones, goods, rooms, walls, upgrades, tuning, night shifts and seats) takes about a month of regular play, easy at first and harder with each room. Before this, an hour of play and a night away earned about $1M: every product line paid for itself within seconds to minutes, even satellites, so money compounded almost unchecked.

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
| Rooms | Annex $100K (it was $3K at first; a slower start gives new players time to learn the ropes. The aim is about 30 minutes of play before it can be bought: the model's strong player buys it at 19 minutes instead of 6, and a newcomer is slower than the model), Mill $2M, Foundry $1.5B, Hangar $8.2B (it was $8B until the room achievements' speed made the model's Hangar a session early), Yard $40B (it was $50B until crates brought the Hangar 0.6 days earlier and left the wait for the Yard longer than the one after it), Works $200B, Launch site $500B | $3K, $40K, $400K, $3M |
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

- `node build.js` writes the game and `factory-idle-dev.html` (`factory-idle-vX.Y.Z-dev.html` in a release). Both come from the same source; `@@DEV@@` switches the dev parts on.
- **Speed:** the speed button cycles ½×, 1×, 2×, 5× and 10×, without spending warp. If a frame's simulation runs too long for the device, it drops to the next speed down.
- **Animations:** goods on belts, money and everything the simulation does run at the full speed, but machines' animations and sale coins top out at 5× the game speed, and belt chevrons at 5× a first run's belt speed counting every speed-up (game speed, Overclock, prestige, belt research, charters; `ANIM_MAX`). Faster than that they flicker at 60 frames a second instead of looking busy. (3× of game speed alone until Accessibility, below.)
- **Skip ahead** (Menu → Dev tools): 1 hour, 8 hours or 1 day at the rate the floor earns now, measured as for the $/s figure, after wages. It also adds the goods made, sold and studied and the machine runs it measured, so clues, tuning and milestones move as they would in play (`fastForward` in the engine). Away time and warp are untouched.
- **Separate save:** the dev build saves under its own key, ignores the account's cloud save and Claude's hot reload, and is titled "Foundry Floor (dev)", so a test factory can't overwrite the real one.
- In a headless desktop browser, a floor of 234 lines across all eight rooms keeps a true 10×.

### Hiring waits, rising odds, totals and the income graph (added after the dev build)

- **Hiring wait** (since made gentler: see "Seats, waits and wages"). After each recruit the next waits 1 minute × 3 for every member of staff at that moment, on the floor or benched (`HIRING`, `hireWait`): 1 min with nobody, 3, 9, 27, 81 min, 4 h with five, 12 h with six, 36 h with seven, 4.5 days with eight. Letting someone go afterwards doesn't shorten it. It counts down in game time and while away (`s.wait`). The Staff page shows "Next applicants in m:ss", and what the next wait would be. In practice a roster tops out around six or seven; growing it means promoting or letting people go.
- **Rising odds.** Each rarity's chance slides with total money earned, from the first $1K to the first $1T (`RARITY[].odds`, `oddsOf`): 80/18/2/0/0% at first, about 68/22/7/2/0.3% at $1M, 54/26/13/5/1.3% at $1B, 40/30/18/9/3% at $1T. Epic and Legendary ramp in late. The Staff page shows today's odds. The Rare-or-better guarantee every 8 recruits stays (removed later, with Rares starting at 0%: see "Reach rolls, no guaranteed Rare, unpaid juniors and raw goods").
- **Totals.** Every purchase and refund goes through `pay(s, cost, kind)`, so `s.spent` holds money spent by kind: buildings (refunds and undos come off), rooms and walls, tuning, contracts, hiring and seats, wages, night shift. Research points earned and spent (`rpEarned`, `rpSpent`), time away and the start date are kept too. Time away now counts its gross sales as earned and its wages as spent (`credit`). Saves from before keep their earnings, and the ledger notes that spending is counted from the update.
- **Income graph.** `record(s, now)` keeps `[time, money earned, research earned]` every 5 minutes. Past 120 points every other one is dropped and the spacing doubles; totals are cumulative, so each remaining stretch shows the average of the two it replaced, and a month of play fits in the same points as an hour. The Ledger draws it as average earnings (or research) a second over each stretch, on a log scale, time away included. Nothing is recorded while time away waits to be collected, and skipping ahead in the dev build moves the history's clock on.
- **Pacing.** The model now keeps five staff and finds Legendaries at the day's odds. Staff count for less than the model assumed before (it had let up to 25 add their boosts), so late research and upgrades were trimmed 20% to hold the month: strong player 34.6 days (Star hire day 2, Dream team day 5.8), lighter 44.5, heavy 32.2.


### Prestige (added after hiring waits)

- **When.** Once the Hangar is bought (`PRESTIGE.gate`, the fifth room, about day 3.6 for the strong player model), the Journal's Goals tab opens with a card offering a fresh start, and a toast says so the first time. Prestiging is always optional: a run can carry on to rockets and beyond. At that point the strong player model still has 14 goods (drones, robots, satellites and everything aerospace), 18 ideas and 23 milestones to find, and the card counts them, so the choice is between playing on and seeing what comes next. A test keeps at least 8 goods and 8 ideas unfound at the gate.
- **What comes next stays a teaser.** Each level in `LEVELS` has a name, a `tease` and a description `d`. Before starting over the player sees only "Prestige N: ???" and the teaser ("Not all ore is equal…", then "Something in the air…"); the description appears in a welcome card once the new run starts, and on the Journal card afterwards.
- **Two steps to confirm.** "Start over…" opens a picker for the staff who come along (skipped when there are none), then a last screen: what ends (money, rooms, research, milestones, upgrades, tuning, contracts), what comes along, the teaser, and one "Yes, start prestige N" button. The factory left behind goes into the backup ring first.
- **What a level gives.** Purchasers, machines and belts all run faster per level (`clock()`; 10% compounding at first, now 20% of a first run's speed a level up to 3×: see "Prestige speed, free 2× and seed money" below), so ratios are unchanged and away pay, warp and the dev skip carry it with no extra code: they measure the floor. Each level turns on the next mechanic in `LEVELS`; mechanics stack. Levels past the last mechanic give speed and a staff place only.
- **Keeping layouts.** The last confirmation screen has a card suggesting the player save the layouts they like as blueprints first, with how many slots are used, a button that closes the screen and opens the Move tool, and one that opens the Menu's blueprint list to review and delete them. Research resets, so the slots drop back to 5 (`bpCap`); the card says so when they would. Blueprints are never deleted for that: all of them still place, and saving a new one waits until there are fewer than the cap. A blueprint can hold buildings or ores the new run hasn't unlocked (`bpLocked`). Stamping builds the rest (`usableBp`) and leaves those out: they cost nothing, need no free floor and draw as a faint hatched ghost. The bar shows "🔒 N locked: left out", and the toast after building says how many were left out. A blueprint with nothing unlocked is refused.
- **What carries over.** Blueprints (kept on the device, apart from the save), the names of every good, idea and milestone found in any run (`legacy`: unknown goods and "???" ideas show their names, milestones their rewards, but discovering them still counts only in this run), a record of each run, the tutorial as seen, banked warp up to the new cap, the seats bought, and every member of staff (until "Prestige with chosen pressures" below: 1 at the first prestige and 1 more each time after, up to 6, picked on a screen of their own). Kept staff rejoin on the bench at the first recruit's price ($150, which only sets what letting them go refunds); a run with more of them than its three free seats can't recruit until it buys seats. The Staff tab opens at once to place them, and hiring opens again with the Payroll milestone. Everything else starts over.
- **Mechanic gating.** `mech(s, id)` says whether a mechanic is on. Research, milestones, upgrades and buildings carry an optional `mech` and exist only at levels that have it (`live`, `ideas`, `goals`, `kindsOf`, `unlocked`); the Everything card, Polymath, Fully upgraded and the tune-every-kind milestones count only what exists in the run, and research out of play counts for nothing (no unlocks, features or bonuses). A prerequisite that belongs to a mechanic not in play is replaced by its own prerequisites (`reqs`), so the tree holds together at every level. A mechanic's rules in the simulation ask `mech()` before they apply.
- **Levels.** 1: purity. 2: pollution. 3: power. 4: wear. 5: rust. The order lives only in `LEVELS`, so mechanics can be reordered without touching their code, as purity and pollution were. Since "Prestige with chosen pressures" below, a level sets how many mechanics a run may have on, and the order only picks the one offered first.
- **Save.** `prestige`, `legacy`, `smog` and `always` are new fields with defaults, so older saves load at prestige 0. `always` lists mechanics on whatever the level: a save from before prestige keeps purity that way (see below). Dev tools have "Prestige now", which skips the Hangar and keeps the best staff.

### Purity, prestige 1 (moved from the base game)

Purity was in the base game from the start; it is now the prestige 1 mechanic, so a new player learns layouts, ratios and byproducts first, and purity arrives as a reward for players who know the game. Everything that belongs to it moved:

| System | At prestige 0 | Prestige 1 and up |
|---|---|---|
| What a good is worth | its value × its era markup (`ITEMS[].std`) | its value × `worth(purity)`, 0.3× to 2.3× |
| Purchases | everything bought at par (35%) | at a random purity in the contract's range |
| Contracts | none | six grades, as before |
| Machines' minimum purity | none (`minPu` is 0) | as before (40% up to 85% for the rocket yard) |
| Sorters | arrive with Smart routing and sort by good (slag and scrap aside by default) | the same; Assaying also lets a sorter split a line by purity (picked when placing it, or in its inspector) |
| Research | no Assaying: Circuits takes its prerequisites instead | Assaying (Better suppliers, purity sorting) |
| Upgrades | no Better suppliers | Better suppliers |
| Flux washer | doesn't exist (Fluxing gives the flux mill only) | as before |
| Staff | no Assayers, Refiners or Graders rolled | Assayers, Refiners and Graders (see Staff perks and flaws) |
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

- **Air.** Every owned room clears 0.08 smog a second per floor tile (blasted partitions count), twice that in the open-air Yard and Launch site (`clearing`). The Garage clears 5.04, the Garage and Annex 16.2. (It was 0.15 until prestige speed went up to 20% a level: see below.)
- **The levy is a straight line.** Each 10% of smog over what the air clears takes 5% of every sale, up to 90% (`levyOf`): 120% takes 10%, 200% takes 50%. It comes off each sale, so it never takes more than sales bring in: pollution can thin a factory's profit but never sink it, and no layout can soft-lock a run. Smog is smoothed over about 20 seconds (`s.smog`), and each tick's sales pay the levy for the smog as it stands. The projection, the ledger ("Pollution levy" under spending, and the levy in "Right now"), away pay and warp all count it.
- **Scrubbers** (Scrubbing, 60K RP after Fluxing; clue: make 30 flux; $8,000) take flux from any side, hold 4, and burn one every 8 seconds. While one burns, the buildings on the 8 tiles around it make half their smog; scrubbers don't stack. Selecting one shows its reach on the floor. This puts slag to work: slag and coal make flux, and flux runs scrubbers.
- **Research and milestones (prestige 2 and up).** Catalysts (2.5M RP, −20% smog), Tall stacks (20M RP, +25% air). Blue skies (own 20 machines while the air clears all your smog, +2% sale value), Fresh air (burn 1,000 flux, −10% smog), Net zero (take out all the smog you make with 40+ machines, +2% speed): a stretch goal the model never reaches.
- **Interface.** A smog meter leads the rooms bar: "132% smog · levy 16%", green, amber near 100% and red when a levy is taken; tapping it gives the numbers and what makes and removes smog. The inspector states each building's smog as facts, and whether a scrubber covers it. Smog over the air hangs on the floor as a brown haze that thickens with the levy. Scrubbers have their own Air menu.
- **Overlays.** The Loads button opens a menu of Basic, Clean (no arrows or warnings either), Loads, Smog, Power, Wear and Rust, each figure with its live number for the room (`OVERLAYS` in `ui.js`), each only where its mechanic is in play; in the base game it toggles Loads as before. The Smog overlay puts each building's own smog a second on it (`c.sm`, measured and smoothed like the factory's reading, so idle time and scrubbers show; idle buildings read 0.0, green machines a negative blue figure), shades the tiles burning scrubbers are halving, and gives the room's total on the button. Readings, flux and burn time are volatile state, so undo doesn't count them as changes to the floor.
- **Balance.** The pacing model models pollution (`--prestige 2`): it recycles refuse once it can, judges every purchase by what it earns after the levy it adds or lifts, and covers its lines with scrubbers (a scrubber and its share of flux and belts for every 8 tiles) whenever that leaves more money. An unchecked floor would sit near 180% of its air (a 40% levy); the model keeps the levy under about 10%. With ×1.21 speed and two kept stars it reaches the Hangar at 2.8 days, the same as at prestige 1: pollution takes back what the level's speed and second star give. A test keeps prestige 2 between 0.85 and 1.3 of prestige 1's time, and scrubbers between the Annex and the Foundry.

### Power, prestige 3 (added after prestige)

Purchasers and machines draw power while they work, like smog: by the second, not by the run, so faster machines draw no more.

| What | Power |
|---|---|
| Purchaser, while buying | 0.5 kW drawn |
| Smelting / shaping / combining / assembling machine, while running | 2 / 1 / 1.5 / 3 kW drawn |
| Scrubber or depot, while it burns | 0.5 kW drawn |
| The mains, for every floor tile of every room owned | 0.15 kW (the Garage 9.45) |
| Solar panel (1×1, $300; Solar power, 60 RP after Logistics) | 2 kW, always |
| Coal generator (1×1, $1,200; Coal power, 900 RP after Alloys) | 8 kW while it burns a coal (one every 4 s), and 1.5 smog a second |

- **Brownout.** When the floor draws more than the mains and plants give, every purchaser and machine runs at supply ÷ demand of its speed (`voltage`). Belts need no power. (Since Power trips, below, an overload also trips machines.) Both readings are smoothed over about 5 seconds (`s.pw`).
- **Burners.** Scrubbers, generators and maintenance depots share one pattern (`BURNERS`): a good fed from any side, one burned every so often, and the job done while it burns.
- **Research and milestones.** Efficient drives (150K RP, −20% drawn), Smart grid (6M RP, +25% from plants). Lights on (20 machines and no brownout, +2% value), Sunny side (40 solar panels, +1% speed), Surplus (twice the power you use, with 40+ machines, +2% speed).
- **Interface.** A power meter leads the rooms bar ("⚡136% power", red as "brownout"), with a tip giving the numbers. The Power overlay shows what each building draws and what plants make (+8.0). The inspector states each building's draw. Scrubbers, panels, generators and depots share a Plant menu.
- **Balance.** The pacing model draws power per good on every line. Past the mains it builds whichever leaves the most output: coal generators (a generator, belts and its share of a coal purchaser per 8 kW, with their smog), solar panels (a tile and a bit per 2 kW) or a brownout. Prestige 3 reaches every room within a day of prestige 2.

### Wear, prestige 4 (added after power)

- **Wear.** A machine wears while it runs; a fully worn machine runs 30% slower (`wornSpeed`). Machines come in three wear classes by price (`wearClass`: under $1,000, under $100K, the rest). A class-1 machine goes from new to fully worn in 5 minutes of work; each class up wears three times as fast, and Overdrive twice as fast (`wearRate`). Idle machines neither wear nor recover on their own. Wear settles within minutes, so the measured rate holds for time away.
- **Maintenance depots** ($1,000, there from the start of every run with wear, no research) burn any Shape good every 10 seconds: plates and wire are tier 1, gears and lenses tier 2, beams and foil tier 3 (`REPAIR`). While one burns, machines on the 12 tiles around it (a diamond of radius 2) shed a share of their wear each second, three times as much per tier, so a machine at work settles where wear and repair meet (`wearHold`): 5% when the tier matches its class, 15% one tier short, 45% two short. Where several depots reach a machine, the best tier counts. A depot keeps its fuel in order (`fq`) and names the good burning (`fi`); depots from older saves held gears.
- **Never circular.** Every class has a good of its tier or better made by a machine of a lower class (gears for class 2, beams for class 3), so no machine needs its own goods to stay in repair: the lens grinder is kept by gears, the foil roller by beams. A test holds this for every machine.
- **Research and milestones.** Hardened parts (120K RP after Beams: worn machines lose 30% less), Field crews (4M RP: depots reach the 24 tiles of a 5×5). Well kept (20 machines, none worn past 10%), Crew chief (1,000 goods burnt in depots, a further 10% less lost), Overhaul (10 depots at work at once). Upkeep, the research that used to bring depots, is gone.
- **Interface.** The inspector gives a machine's wear and the speed it keeps, and whether a depot covers it. The Wear overlay shows each machine's wear and shades the tiles working depots reach.
- **Balance.** The model either lets machines run worn (each line needs more of them) or keeps them in repair (a depot and its share of a line of Shape goods per 8 tiles, each fed the tier its machines want, so they hold at 5%), whichever leaves more output; the two come out close, so either is a fair way to play. Prestige 4 reaches every room within a day of prestige 3.

### Rust, prestige 5 (added after wear)

- **Rust.** A good loses a point of purity for every 2 belt tiles it rides (`RUST`); splitters, sorters, lifts and bridges all count (a lift once; its exit not). Each good counts its own tiles (`w`) and the points it has lost (`l`), so a route always costs the same. A 30-tile trunk line costs 15 points, enough to drop late goods below their machines' minimums.
- **Research and milestones.** Coated belts (1M RP: a point every 4 tiles), Sealed lines (9M RP: every 8). Spotless (sell 10,000 goods that lost nothing on the way), Tight ship (30 machines whose goods arrive less than a point the worse).
- **Interface.** Machines, sellers and labs keep a reading of what their goods lost on the way (`rl`); the Rust overlay shows it (−4.0), and the inspector of a belt says how fast it rusts.
- **Balance.** The model has goods ride 3 tiles between machines, so rust costs it under a point a stage, which contracts make up; real layouts with long trunks and lifts lose more. Prestige 5 reaches the Hangar with prestige 4 and the last room a little sooner.

### The Ledger's conditions (added after rust)

- **Right now** in the Ledger gains a **Conditions** card, one line for each mechanic in play, measured with everything else over the same three minutes: the purity of goods sold and what it makes them worth; smog against the air and the levy it takes; power drawn against the mains and plants, and the speed a shortfall leaves; machines' average wear, the speed they keep and how many depots keep in repair; how much purity goods lose on the way and what that costs at the sellers; and any generator, scrubber or depot out of fuel. Problems show in red. In the base game there is nothing to show.
- **Totals** gain what rust has cost at the sellers (`s.lost.rust`, the money goods would have fetched without the points they lost on the way) and the full output lost to brownouts (`s.lost.brown`, seconds of the whole floor's output). Time away counts both, at the measured rates. The pollution levy was already there, under spending.

### Room redesign and the hidden room (added after the Ledger's conditions)
From the Mill on, a room's shape sets a puzzle instead of being one open rectangle. Walls, pillars and partitions are still the only fixtures; the plans are the `ROOMS` table.

| Room | Size | Floor | Shape | Partitions (blast price) |
| --- | --- | --- | --- | --- |
| Mill | 14×15 | 144 | An L: a tall hall, and an east wing walled off from it | the wing's door, 2 tiles ($80K); a block that lengthens the wing, 16 tiles ($640K) |
| Foundry | 13×15 | 146 | A ring road round a sealed 3×5 furnace core | the core with its two gates, one stretch of 17 tiles ($510M): a north-south shortcut |
| Hangar | 16×16 | 186 | A pillared hall: two columns of pillars make aisles for the 2×2 machines | four 3×2 side bays, 6 tiles each ($960M each) |
| Yard (outdoor) | 16×18 | 246 | Three bands joined by open gates at opposite ends, so a line snakes | two stretches of fence, 6 tiles each ($6B each): shortcuts |
| Works | 17×18 | 262 | Two big halls joined by a 3-wide, 4-long neck all traffic must cross | two slabs beside the neck, 9 tiles each ($36B each): extra crossings |
| Launch site (outdoor) | 18×20 | 306 | A sealed 6×6 pad, the size for the 3×3 rocket yard | four 2-tile gates ($20B each); four 6-tile corners ($60B each) |

- **Partitions are bonus floor.** A room's price buys everything but its partitions; blasting a stretch (2% of the room's price a tile, `BLAST`) adds tiles on top. Floor still grows room by room (a test checks it).
- **Sealed floor is allowed, behind partitions only.** The Mill's wing and the Launch site's pad are shut until a door is blasted. A test checks that every open tile can be reached once every partition is gone. Doors are two tiles wide so one belt can go in and another out.
- **Pacing barely moves,** since the model only counts floor tiles and partition stretches. The redesign adds about a day: everything done at 37.6 days against 36.6 without it, with rooms at 0, 0, 1.6, 3.6, 8.6, 15.8 and 27.0 days. That is inside the 24 to 40 day band but near its top.
- **Old saves.** The version 1 conversion put a 7×9 floor into each room at a fixed offset, which cannot work in a ring, so it is gone and `revive` refuses version 1. Floors that don't match their room's size are refused too. A refused save is kept in the browser under its own key. Saves that only had the Garage and Annex still load.

**The hidden room.** A ninth room, 22×24 and bare (528 tiles, more than any other), is in `ROOMS` with `hidden: true`. It is never for sale (`BUYABLE` counts the rooms that are, and `roomShown` and `buyRoom` stop there). It opens by itself, once, inside `discover()`, when `hiddenReady(s)` holds: every buyable room is owned, no partition is left, and no tile is free, belts, staff and the parts of big buildings included. That includes the floor the blasted partitions reveal. A banner says so and its button joins the rooms bar. It is a secret: the Rooms count, the Everything card and the Estate milestone count only the buyable rooms, and the README does not mention it. Its floor adds to the air and the mains like any other room's.

### Staff perks and flaws (added after the Ledger's conditions)

Each mechanic brings staff who help with it, and from prestige 1 most applicants come with a flaw.

**Perks for each mechanic.** A perk carries the mechanic it belongs to (`PERKS`, sixth column) and is rolled only while that mechanic is in play, as the Assayer always was. Like every perk they work on the tiles in reach, except whole-room perks.

| Mechanic | In reach (any rarity) | Whole room (Epic and Legendary only) |
|---|---|---|
| Purity | Assayer: purchasers buy purer (as before). Refiner: machines' goods come out purer (strength × 50 points, ×0.6). Grader: machines take goods that many points under their minimum (×1). | none |
| Pollution | Steward: buildings make less smog (×1.5, up to −60%) | Air warden: the room's air clears more (×0.8) |
| Power | Electrician: buildings draw less (×1.5, up to −60%) | Grid boss: the room's mains give more (×1) |
| Wear | Mechanic: worn machines lose less speed (×2.5, up to all of it) | Crew boss: the same for every machine in the room (×0.8) |
| Rust | Greaser: goods rust slower on belts, splitters and sorters (×3, up to not at all) | Line boss: the same for every belt in the room (×0.8) |

- New targets: `machine` (machines, not purchasers), `all` (purchasers, machines, sellers, labs and burners) and `belt` (belts, splitters and sorters). Belts can now carry staff figures, so rust counts a fraction of a tile where staff slow it (`g.w` is no longer a whole number).
- **Whole room.** `computeMods` also returns `mods.room[r]`: for each kind, the strongest whole-room perk placed in that room; two Air wardens in one room don't add up. A tile's wear and rust are what staff in reach give plus the room's, within the caps (`staffStat`). Air and mains are worked out per room (`clearing`, `mains`), so the smog and power meters, the levy and the brownout all follow.
- **Wages.** Perks with a big multiplier are paid for their strength before it (`PERKS`, seventh column): a Greaser costs about what a Smelter of the same rarity does, not three times as much. Whole-room perks are paid a quarter more.
- Unpaid staff give nothing, whole-room perks included.

**Flaws, from prestige 1** (`FLAWS`, `FLAW`). A flaw works like a perk turned around, on the tiles in the staffer's reach, with a negative strength:

| Flaw | Does | From |
|---|---|---|
| Pushover | sellers pay less (×0.8) | prestige 1 |
| Chatterbox | labs study less (×1) | prestige 1 |
| Slowcoach | one family (purchasers, smelting, shaping, combining or assembly) runs slower (×1) | prestige 1 |
| Pricey | paid half as much again; touches nothing on the floor | prestige 1 |
| Sloppy | machines' goods come out less pure (×0.6) | purity |
| Smoker | buildings make more smog (×1.5) | pollution |
| Wasteful | buildings draw more power (×1.5) | power |
| Heavy-handed | worn machines lose more speed (×2.5) | wear |
| Careless | goods rust faster on belts (×3) | rust |

- **Odds.** Common 70%, Uncommon 55%, Rare 35%, Epic 20%, Legendary never. At today's hiring odds that is about two applicants in three early in a run and one in two late. Prestige 0, including old saves that kept purity, has none.
- **The trade.** A flawed staffer's perks roll 35% stronger, and their wage drops by their rarity's strength (Pricey's rises by half instead). Placed so the flaw touches nothing that matters, they beat a clean staffer; placed carelessly, they cost more than they give.
- **Never against themselves.** A flaw is never the same figure as one of the staffer's perks on targets that overlap (`clash`): a Smelter is never slow at smelting, a Foreman never slow at anything, a Steward never a Smoker, a Crew boss never Heavy-handed. Other pairings are fair: a Smelter can be a Smoker, so their smelters run faster and dirtier.
- **Limits.** A tile's figures are summed, then held between `FLOOR` and `CAPS`: flaws can take at most half of a tile's speed, sale value or research, 20 points of purity, or double its smog, power drawn, wear loss or rust.
- **Getting rid of one.** Promotion makes a new staffer at the next rarity, rolled at that rarity's odds, so three flawed Epics promote into a Legendary with no flaw. There is no other way to remove one.
- **Carried over.** Kept staff keep their flaws at prestige; staff from before this change have none. `revive` checks a flaw's kind and strength.
- **Only what is in play.** New staff are rolled only from the perks and flaws of the mechanics in play, so prestige 1 brings Pushover, Chatterbox, Slowcoach, Pricey and Sloppy, and nothing about smog, power, wear or rust. Prestige only goes up, so kept staff always fit. Where a roster could fall out of step (the dev build's level switch, or a save from a higher level loaded at a lower one), `fitRoster` retrains staff and waiting applicants as the level changes and as a save loads: a perk or flaw out of play is rolled again from those in play, as strong a roll as before (a new first perk brings a new job title), and below prestige 1 the flaw goes with the extra strength it gave. Staff who already fit are left alone.

**Interface.** Staff cards (applicants, your staff, the inspector) list the flaw in red under the perks, by name ("Pushover: −16% sale value for sellers"). Selected staff shade their reach green, and red where the flaw reaches a building it affects. A tile a flaw reaches shows a red minus on the floor, beside the green plus of a boost. A building's inspector lists who does what to it ("Staff: +24% speed (Moss), −41% smog (Cleo)") and, in red, the flaws ("Flaws: +20% smog (Moss)"); its smog, power, wear and rust lines include staff. The Staff page gives the flaw odds from prestige 1, the welcome card of each level names its new staff, and prestige 1's explains flaws. The keep picker shows each staffer's flaw.

**Balance.** The pacing model counts staff in aggregate (a share of output for each member, more for Legendaries) rather than perk by perk, so these change none of its numbers. A strong player can usually pick a clean applicant (one of three is clean about 70% of the time early in a run) or place a flawed one where the flaw touches nothing, and then the stronger perks come out a little ahead; the mechanic perks make each mechanic a little cheaper. Both are small next to what the model already gives staff, so the level-to-level bands stand as they were.

### Declining applicants, and rerolls (added after staff perks and flaws)

- **Decline all.** Three applicants still come with each recruit, and now none of them has to be hired: "Decline all" (tap twice) sends them away (`decline`). It is free and doesn't count as a recruit. The next batch comes when the wait that began with that recruit runs out, so a player who took longer than the wait to decide can recruit again at once.
- **Rerolls.** Headhunting (12M RP after Bookkeeping and Computing; clue: sell 60,000 goods; about day 4 for the strong player model, just after the Hangar) adds a reroll bank (`reroll`, `bankRerolls`, `s.reroll`): a reroll sends the applicants on show away and brings three new ones at once, without the wait, at no cost and without counting as a recruit. The new ones are hired on the same terms (`paid`) as the ones they replace, and the guaranteed Rare of every eighth recruit survives a reroll (the guarantee was removed later).
- **The bank** holds 1 reroll, and Talent scouts (an upgrade Headhunting opens; 60M then 300M RP) adds one a level, up to 3. A new place comes with a reroll in it, so the research gives one at once. A spent reroll is banked again after the same wait as the next batch of applicants would take (`hireWait`, as it stands when that wait starts: 3 minutes with one on staff, 4 hours with five), one at a time, in game time, while away and in the dev build's skip.
- **Interface.** Under the applicants: "Decline all", "Reroll (n of 3)", how long declining would leave you waiting, and the bank with a countdown to its next reroll. With nobody on show, the recruit card shows the bank too.
- **Save.** `reroll: { n, wait, cap }`, defaulting to empty; `cap` is the bank's size when last looked at, so a bank that grows fills its new places.
- **Balance.** A reroll banks in the same wait as the next batch, so the pacing model counts two batches a wait towards Legendaries once it has Headhunting: Dream team comes at day 4.8 instead of 5.8, and everything at 35.1 days instead of 34.6 (Talent scouts is maxed at day 25.6).

### Seats, waits and wages (added after rerolls)

Play-testing found the bench's three extra seats bought within the first hour, and wages too small to notice: in the pacing model they were 0.001–0.003% of income in every era, because they followed the hire price ($150, +20% a recruit) while income grew a millionfold.

- **Seats are for everyone.** Every member of staff takes a seat, on the floor or on the bench (`seatsOf`, `seatsFull`); with every seat taken you can't recruit or hire. Three are free and seven more can be bought, each 11 times the last: $5K, $55K, $605K, $6.7M, $73M, $805M and $8.9B, so the tenth comes about with the Hangar. Then research raises the number of seats outright (`SEAT_CAPS`): Personnel office to 25 (40M RP, after Headhunting and Robotics; about the Yard), Staff quarters to 50 (150M RP; about day 13), Company town to 100 (400M RP; about day 20). Sending staff back to the bench needs no seat; they keep theirs. Saves with more staff than seats keep everyone but can't recruit until under. The Everything card's "Seats" part counts seats bought, or brought by research.
- **A gentler hiring wait.** The next batch waits 1 minute × staff^1.5 (`HIRING.pow`): 1 minute with one, 8 with four, 32 with ten, 2 hours with 25, 6 with 50 and 17 with 100. Reaching 25 staff takes about a day of waits, 50 about five days and 100 about a month. Letting someone go still doesn't shorten a wait under way.
- **Wages are a share of every sale**, taken after the pollution levy (`wageOf`, `payroll`): each member of staff's weight (0.5 + perk strength, as before, with flaws and reach) times a rate that grows with the rooms owned, `0.2% × (rooms ÷ 8)²` (`wageRate`). In the Garage a point of weight takes 0.003% of sales; with three rooms 0.028%; with five 0.08%; with all eight 0.2%. So a Common takes about 0.14% and a Legendary about 0.5% late in the game, half on the bench; 10 staff come to about 2–3% of sales late on, 25 about 6%, 50 about 12–15% and 100 about 30%. All staff together take at most 90%.
- **No debt, no unpaid staff.** A share of each sale can always be paid, so the unpaid state (bonuses stopping, the red money, staff fading) is gone. Earnings, the ledger, away pay and warp are all after wages, as before.
- **Does a member of staff pay their way?** Measured on small layouts: a Smelter perk beside the starter's smelter (the bottleneck) adds 18%, beside the purchaser nothing; on a balanced line one speed perk alone adds nothing, the matching pair 15%; a Broker beside one of two sellers 6%; bonus output on both smelters 18%. A staffer pays back when their perk times the share of sales through the tiles they help beats their wage: late in the game a Common Broker needs about 1% of sales through its sellers and a Smelter at a bottleneck a line worth about 0.8% of income, so good placement, not perfect, pays; a staffer beside nothing just costs their wage.
- **Balance.** The pacing model pays wages as this share (a typical hire weighs 0.8, a Legendary 2.5), needs a seat for each hire and buys seats as it can. With the gentler wait it sees many more applicants early: Star hire at 19 hours and Dream team at day 1.8 (before: day 2 and 4.8). Rooms at 0, 0, 1.6, 3.6, 8.6, 15.6 and 27.0 days, everything at 36.6 (before: 25.8 and 35.1).

### Plots (added after the Loads views)
From the second room on (`PLOT.from`; the Hangar still floors what a plot's pieces cost), **Journal → Rooms** sells an open copy of any room already owned: the same width and height, all floor, no walls, pillars or partitions. A run can buy 3 of each size, and owning a size's room is what opens it: the Yard's plots appear once the Yard is bought. Each plot is named for its room (Garage I, Garage II, Garage III), can be renamed in the Rooms table (24 characters; blank goes back to the default), and gets its room's floor art.

| Size | Tiles | I | II | III |
| --- | --- | --- | --- | --- |
| Garage | 63 | $5B | $10B | $20B |
| Annex | 143 | $11B | $22B | $44B |
| Mill | 210 | $17B | $34B | $68B |
| Foundry | 195 | $16B | $32B | $64B |
| Hangar | 256 | $20B | $40B | $80B |
| Yard | 288 | $60B | $120B | $240B |
| Works | 306 | $300B | $600B | $1.2T |
| Launch site | 360 | $750B | $1.5T | $3T |

- **Price.** $80M a tile or 1.5× the room's own price, whichever is more, to two figures; each one bought of a size doubles the next. So an open copy of the newest room always costs more than the room itself (the Hangar plot $20B against $8.2B, the Yard plot $60B against $40B), while early sizes are a cheaper step than waiting for the next room. Charter cost clauses on rooms apply to plots too.
- **Not rooms.** Plots don't count toward the Rooms count, Estate, the room achievements, Flawless, staff wages, charter sizes or the prestige gate, and charters never name one. The hidden room doesn't wait for plots to be built on. They go when you start over, like rooms; a sandbox keeps them.
- **Lifts.** A lift joins a plot to any room or plot (rooms still only join next door), at 2% of the dearer one's price. A plot lift is no link in Full chain. Routing, power, scrubber and depot pieces in a plot cost what they cost in its room, or in the Hangar if that's dearer.
- **Floor.** Plot tiles clear smog and bring mains power like any floor; Yard and Launch site plots are outdoors. With vents on, a plot's vents fall on its free floor when it's bought, as in a room.
- **In the save.** Plots sit after the hidden room in `ROOMS`; `s.rooms` holds `[]` for any room or plot not owned below the last one that is, and `roomCount` counts the real rooms. `s.names` holds renamed plots.
- **Full sets** (added 2026-12-13). Owning all 3 plots of a size earns that size's achievement (Full set: Garage, and so on, one for each of the 8 sizes; shown once the size's plots are for sale). It gives +5% speed to every machine, purchaser and belt in the room and its 3 plots (a Garage and Garage I to III), on top of everything else, and its belts, splitters, sorters, bridges and lifts hold one more good a tile, as a level of Deeper belts would. A lift hands goods on at the speed and spacing of the room they go to. It is earned again each run, as plots go at prestige. The sets don't count toward completion: plots are a side option, and buying all 24 would add weeks.
- **Balance.** The pacing model buys plots when their floor pays back: Garage I on day 8.6, then five more on day 24.8. Rooms at 0, 0, 1.6, 3.6, 9.8, 17.0 and 30.0 days, everything at 41.8 (42.6 without plots).

### Deeper belts (added after the room redesign)
A belt tile holds three goods (`SLOTS`), spaced a third of a tile apart. The **Deeper belts** upgrade (`depth`) adds a good a level, two levels, and the goods sit closer (`gap = 1 / slots`), so a deeper belt does two things: it holds more before a jam backs up the line, and it carries more a second. At base speed one belt carries 2.4, then 3.2, then 4.0 goods a second; Faster belts, Overclock and prestige multiply that as before.

- **Opening and price.** Clog sensing opens it (150,000 RP, in the Mill's era). The levels cost 300,000 and then 30,000,000 RP, close to the prices of Faster belts' third level (211,680) and fourth (40,007,520).
- **In the code.** `slotsOf(s)` and `gapOf(s)` come from `s.rep.depth`. The queue helpers (`advance`, `settle`, `enqueue`, `hasRoom`) take the slot count and default to three; `canTake` and the splitters' look-ahead (`branchAhead`) count free room in slots; the floor draws goods at the state's gap; a save with a longer queue than its belts allow is refused. Nothing changes for a factory with no levels.
- **Looks.** Five goods a tile overlap into a dense rope on a jammed belt, but each is still its own good.
- **Balance.** The pacing model has no belt throughput in it, so it only buys the upgrade: everything done at 37.6 days. What changes is layouts: a line that needed two belts may now fit on one.

### Skins (added after Deeper belts)
> **Archived 2026-12-13:** Star Foundry, Arcane Works and Encore are out of the game, at the user's request ("too many themes now and it's bogging down the development"). Their names (`words.json`, one column of the dictionary each, as it was) and art (`art-<id>.js`) are in `docs/archive/looks/<id>/`, which no workflow builds; the five starting looks remain, all of them `first`. What follows describes the eight as they were.

The game has eight skins: **Foundry Floor** (industrial, the look it began with), **Star Foundry** (sci-fi: an orbital station that mines asteroids to build starships), **Arcane Works** (fantasy: an enchanted workshop that builds sky galleons) **Harvest Home** (agrarian: a farm estate of fields, presses and ovens that lays on harvest feasts), **Greenwood** (forestry: a tree nursery that grows seed into saplings, crosses and grafts new trees, and plants woodland, with a true fact for every good) and **Living Reef** (reef: a coral nursery that rears spawn into larvae, crosses and grows corals, and plants them out as reefs, also with facts; added after prestige speed) and **Encore** (music: a band turning hums, beats and scribbled lyrics into songs and albums and taking them on a world tour; added after Living Reef, opening at prestige 1) and **Stardust** (astrophysics: stars fuse hydrogen into heavier elements, supernovae and neutron-star mergers forge the rest, and dust, ice and rock come together as rocky planets, with facts; added after Encore, a starting look). A skin changes words, and later colours, icons and animations; it never changes a number, a rule or the save's format, so any save plays in any skin and a save code moves between them unchanged.

- **The master dictionary.** `src/words.js` holds every name and word the game shows, in each skin: goods, machines, buildings, rooms, research, upgrades, milestones (name and goal), prestige mechanics (name, teaser, description and the staff they bring), rarities, purity tiers, operating modes, machine groups, job titles, flaws, staff names, ledger and completion labels, tabs, menus, tools, the tutorial, money (`$12K`, `12K cr`, `12K gp`, `£12K`, `€12K`, `A$12K`, and Encore's `$12K` in royalties) and research points (RP, data, lore, notes, finds, logs, licks). Each entry lists the skins in order, `[industrial, sci-fi, fantasy, agrarian, forestry, reef, encore]`. The engine's tables hold ids and numbers only: `named()` gives their `n` (and `d`, `goal` and so on) as getters that read the dictionary in whatever skin is in use, so `ITEMS.rocket.n` is Rocket, Starship, Galleon, Harvest feast, Old-growth forest, Atoll or World tour.
- **Words in sentences.** Text in the engine and the interface carries tokens that `tr()` fills in when shown: `{belt}` is belt, rail or ley line; `{Belt/s}` is Belts, Rails or Ley lines; `{build:seller/la}` is "a seller", "a trade port", "a market stall" or "a farm stand"; `{item:coal/l}` and `{research:retool}` name things. `el()`, toasts, tips and the engine's refusals (`no()`) all go through `tr()`. The `term` table holds the running vocabulary (floor, room, machine, staff, purity, smog, power, wear, rust and the rest) with its plurals and the few verbs that change with them ("the mains give", "the grid gives").
- **What the save keeps.** Everything is saved by id, as it always was. Staff are the one place a save kept text: a member of staff keeps their industrial name and title, and each skin shows the name in the same place in its own list (`staffName`) and the title of their first perk (`staffTitle`). The skin in use is `s.skin`; it carries across prestige, and a save without one, or with one this version doesn't know, is industrial.
- **Unlocking.** A new factory opens on a card that asks which look to play in, between the skins marked `first` in `SKINS` (Foundry Floor, Harvest Home, Greenwood, Living Reef and Stardust), saying that a look is purely cosmetic. A skin marked `edu` (Greenwood, Living Reef, Stardust) wears a small brain badge on its choice. Each choice shows that look's first line (purchaser, first machine and seller, and their goods); tapping one puts it on at once behind the card, and Start settles it (`chooseSkin(s, id, true)` sets `s.chosen`). The tutorial waits until then. The factory keeps that skin until the first prestige (`skinsOpen`: at prestige 1 or with an earlier run), when every skin opens at once, so none of the rest is worth more than another; before that the Menu's Look section offers the starting looks and only counts the others (see "Paid look switching" below), and starting over from scratch asks again. A save from before the pick counts as having picked (`chosen` missing is true), and prestige and the dev tools' fresh factories carry the pick. The dev build has every skin from the start.
- **Art.** `art.js` holds what every skin shares and the industrial skin; each other skin is a file of its own (`art-scifi.js`, `art-fantasy.js`, `art-agrarian.js`, `art-forestry.js`, `art-reef.js`, `art-encore.js`) that registers with `addSkin`. A skin gives its outline, accent and glow colours, belt and bridge colours, every good's shape and colour (with shapes of its own), a machine body, big-building body and hatch, a look for every machine and the labs and big buildings (body colour, hatch colour and animated parts), the purchaser, seller, lift, splitter, sorter, burners, solar, partition and pillar, its staff sprite and clothes, the coin, lab and sale icons, a floor for every room, walls, page textures and the colour of smog's haze. `useSkin` puts one in use and clears the sprite cache; the interface sets `data-skin` on the page so `style.css` takes that skin's colours, and repaints the page textures. A skin's `ready` flag in `SKINS` says its art exists; one without art would show only in the dev build, in the industrial art. Whatever stands on the floor is drawn as a machine, bench, cabinet or piece of kit, never as a building of its own (no roofs, gables, sheds or towers), and named the same way where the industrial name is a machine. A big building draws its good twice the size through `double()` (Scale2x, then its outer outline thinned back to one pixel), so it is as fine as the building's own lines instead of a blurred stretch; a big lab or market does the same with its flask or coin.
  - **Star Foundry:** panels with cut corners and a status strip, screens for hatches, arcs, fans, tanks of glowing fluid, beams, scan lines and dishes; asteroid rocks and crystals, bars with a glowing stripe, wafers, qubits, reactors, androids and starships; a landing pad whose pod comes down a tractor beam; helmeted crew; deck plates, grating, a reactor ring ruled in light, lunar regolith; navy, gunmetal and cyan.
  - **Arcane Works:** coursed stone under oak lintels, arched hearth mouths, braziers, bubbling vessels, runes lighting in turn, brass cogs, candles, crystals, hammers, shelves of books and waxing orbs; stones, embers, wisps, runes, soulgems, grimoires, owls, golems and galleons; a trader's cart with turning wheels; hirelings in pointed hats; flagstones, a scorched dragon's lair, a courtyard of grass, a crypt of faint runes; castle stone, oak, vellum, violet and teal.
  - **Harvest Home:** oak cabinets with iron corner brackets, millstones grinding meal into sacks, presses, churns, ovens, flue pipes, milk pails, hens, bee skeps, saws, axes, lanterns and bunting; wheat, grapes, milk, honeycomb, flour, butter, bread, cheese, pies, hampers, roasts, cakes and harvest feasts; a slatted produce crate the crop tumbles into; a treadwheel always turning; a bird table, a traction engine and a tool rack whose tools go out to work; farmhands in hats and overalls; terracotta tiles, straw-strewn boards, packed earth, cobbles, lawn and pasture; barn red, oak, straw and green.
  - **Greenwood:** timber-sided raised beds under a mossy rim, seedlings coming up in turn, watering cans, mist nozzles, worms, steaming heaps, sieves, secateurs, plant labels, mushrooms, birds, bees, butterflies, cones opening, spades, rakes and grow lamps; birch and plane seed, wood chips, leaf mould, spores, seedlings, saplings, whips, transplants, potted trees, grafts, hybrids and an old-growth forest; a green supply crate, a plant stall with a striped awning, a ropeway, a waymark, a beetle bank, a chip boiler, a woven shelter screen whose birch go out to be planted, a cold frame and a ranger post; rangers in beanies and campaign hats; concrete, weed membrane, raked soil, mown strips, leaf-strewn grass, moss over stone, bracken, leaf litter and bluebells; pine bark, weathered timber, forest green and kraft paper.
  - **Living Reef** (added after prestige speed): PVC-framed tanks with a water line and a sandy floor, a glass window for the hatch; spawn bundles rising, bubbles, polyps opening, fish, swaying weed, LED bars, crabs, snails, clams gaping, tags on ties, sea cucumbers, streaks of current, sea fans and band-saw wheels; coral and clam spawn, larvae, frags on plugs, recruits, colonies, seeded rubble, gardens, giant clams, bommies, fringing and barrier reefs and an atoll; a mesh collection bag on a float, an adoption desk under a coral-and-white cloth, an airlift standpipe, a PVC tee, a sorting screen, a protein skimmer, a calcium reactor full of rubble, a spares rack of frags, an aragonite bed, a rope line of floats, coral heads on rock and a dive ladder whose dive flag flies while the diver is out; crew in hoods and dive masks, helpers as divers; wet tiles, blue epoxy, rippled sand, seagrass, rubble, pink coralline, deep sand, dark rock and a glinting blue hole; reef rock, a bleached teak deck, deep-sea blue, sea water and coral.
  - **Encore** (added after Living Reef): road cases in black tolex with aluminium edging and corner caps, a coloured front panel and a lit screen for the hatch; piano keys pressed in turn, speaker cones pumping, drumsticks tapping, faders sliding, LEDs chasing, knobs turning, notes drifting up, strings humming, tape reels and records spinning, VU meters and equalizer bars, patch cables swinging, coffee steaming, flame jets, spotlights and twinkling stars; hums, beats, a pencil for scribbles, brainwaves, a mic, a synth's keys, a trumpet, a note crossed out; the melody line in notes (one, a beamed pair, a pair beamed twice) and the rhythm line in rests (one, two, a four-bar rest), a treble clef for the topline, a chord for the chorus, picks, verses, scores, discs, singles, EPs, albums and a globe for the world tour; a phone recording a voice memo, a merch stand under a red-and-cream banner, a snake of multicore cable, a Y-cable, a patch bay, grey foam panels, an amp head with a feedback loop, a tech table whose guitars go out to be restrung, a bike dynamo, red velvet curtains, stacked road cases and a flight case whose lid stands open while its roadie is out; musicians with spiky hair in their rank's colour and shades, helpers as roadies in crew T-shirts; carpet and a rug, oily concrete, carpet tiles with gaffer tape, studio wood, a club's chequers, festival grass, black stage boards, an arena's court lines and a green room; black acoustic panels, a worn stage floor, tolex, a cream gig poster, stage red and amber. Machines are named as kit (a piano, a fuzz pedal, a mixing desk, a tour rig), never as a venue, and no real band or song is named.
  - **Stardust** (added after Encore): framed panels of night sky with star specks and a glow along the top, a window onto deeper space for the hatch; stars twinkling and flaring, planets orbiting, stars pulsing, loops of hot gas, jets of bright knots, falling streaks, pulsar beams sweeping, waves, sparks bursting, drops sinking and tilting rings; elements as periodic-table tiles with their symbols (H, He, C, O, Ne, Mg, Si, Fe, Ni, Au, Sr, Ba, Ti, B, Li), and a gas cloud, dust, a neutron-star pair, a white dwarf, a massive star, cosmic rays, an ejecta shell, unstable nuclei, ice, organics, silicates, clay, iron droplets, a gold vein, an asteroid, a meteorite, a two-lobed planetesimal, a comet, a moon, a planetary embryo, a liquid core, plasma, a light curve, a star catalogue, a sky atlas, crust, volatiles, an atmosphere, a magnetic field and a rocky planet; a gravity well of closing rings, a stellar wind blowing past a star coin, a jet, a branching knot, a prism, a magnetosphere, a protostar in its disk, a mass donor feeding its companion, a pulsar, a dust lane, a stray asteroid and a shepherd moon on its ring arc that leaves a glint while it is out; astronomers in bobble hats in their rank's colour and glasses; nine skies, from a dusty Bok globule and a pink stellar nursery to the nearly empty cosmic void; walls of dark dust lit violet, the night sky, a telescope's painted steel, a deep-sky blackboard and a gridded star chart. Elements' symbols and every fact are real; red notes say where the game's recipes take a licence with nucleosynthesis or planet formation.
- **Facts.** A skin marked `edu` gives every good a true one-line fact (`FACTS` in `words.js`, read with `fact(table, id)`), written for adults, with scientific names. It shows at the end of a machine's or purchaser's tip and in the Herbarium's goods once a good has been seen. Where the step the game draws is not plain biology (forestry or reef practice, urban planning, a report) or bends it (game licence: a mist bench gives off no wood chips), a note says so in red under the fact; a note on a machine, with no fact, covers the step rather than the good. Facts never give away a recipe.
- **Strict matching.** The engine tests fail if any id lacks an entry in any skin, if the dictionary names something the game doesn't have, if two things share a name within a skin, if a token in the code doesn't resolve in every skin, if a term goes unused, if a toolbar or tab label is too long for its button, or if a skin lacks a sprite, a machine look, a floor or any other part of its art (or two machines look alike, or the build leaves out a skin's art file). `tools/skin-check.js` opens the dev build in each skin with a late-game factory, walks every screen it can reach and reports any industrial word that shows in another skin, any unfilled token and any page error. Adding a good, machine or idea means one line in `words.js` (four names) as well as its numbers in the engine.
- **Industrial is unchanged.** Every line of text on every screen the check walks reads as it did before skins, and screenshots of the industrial skin match the build from before them pixel for pixel, apart from goods caught at different moments and the big buildings' goods, which are drawn finer since Harvest Home.

### Paid look switching and a clean floor (added after Greenwood)
- **Looks are bought once and owned (changed 2026-12-12).** Foundry Floor (the first skin) is always owned, the new-game pick is owned, and a look bought is owned for good, across fresh starts (`s.legacy.looks`, `owns(s, id)`); switching between owned looks is free. A save from before owns the look it is in and the looks its earlier runs used. The paragraph below now prices buying a look, not each switch.
- **Switching costs money, at every level.** The new-game pick, and trying looks on before it, stay free. After that a switch costs $50K, then $500K, $5M and $50M for the fourth and every later one (`SKIN_COST`, `skinCost(s)`), counted by `s.skinBuys`, which starts again at each fresh start because money does. It is paid through `pay(s, cost, 'look')`, so the Ledger lists it as its own kind ("Changes of look"). At prestige 0 the factory can switch only between the starting looks (`first`); from prestige 1 every look opens. Whether a look's art is drawn (`ready`) is left to the page, so the dev build can still try an unfinished one.
- **The first paid switch ever asks.** A dialog gives this switch's price and the next one's; `s.legacy.skinWarned` remembers it across fresh starts. Later switches take the usual two taps, the second showing the price again. The Use button carries `data-cost`, so it greys out like any other priced button when the money isn't there.
- **Look sub-panel and the shared grid.** The Menu has one row, "Look: <name> ›", opening a sub-panel with a Back button. It and the new-game picker share a compact two-column grid of small cards: the look's first line (purchaser, first machine, seller) drawn in that look, its name, and in the sub-panel its line and a Use · price or In use button. The picker shows the chosen look's line under the grid, so five starting looks fit a phone screen.
- **"???" for looks still to open.** Before prestige 1 the picker and the sub-panel say "??? · N more looks open later" and never name them; `tools/skin-check.js` checks the release build's picker and sub-panel for any locked name. The card for prestige 1 names them: "New looks open: Star Foundry and Arcane Works."
- **Clean view.** Two per-device settings, now set only by Clean and Basic in the Loads menu (no longer in the Menu's settings), on until turned off and kept in localStorage, not the save: **Arrows on buildings** (the arrowheads on every building's edges, small and big) and **Warnings on the floor** (clog, jam, starving, wrong goods, rejects, staff boost and flaw marks, hand-set locks, and the red ! on a room with a jam). Overlays still draw their figures, and the inspector still says why a building is stopped. While warnings are off, a small red "! hidden" chip sits beside the pause button; tapping it turns them back on.

### Reach rolls, no guaranteed Rare, unpaid juniors and raw goods (added after paid look switching)
From the 2026-12-02 ideas (`docs/ideas/2026-12-02-STAFF_REACH_RARITY_WAGES.md`, `2026-12-02-RAW_GOODS_SALES.md`). Late rooms are huge (the Hangar 16×16, the hidden room 22×24), so the user wanted Legendaries to reach much further, Rares to stop showing up in the first hour, tiny wages to round to nothing, and a purchaser beside a seller to stop being a cheap line.

- **Reach rolls.** `reachCells` knows six reaches: 1 the four sides, 2 the eight around, 3 a diamond of radius 2 (12 tiles), then squares of 5×5, 7×7 and 9×9 (24, 48 and 80 tiles); `inReach(dx, dy, reach)` is the shape. Each new member of staff rolls `a.reach` in `makeStaff` (`RARITY[].reach` is the base, `RARITY[].rolls` the chances of more): Common 1; Uncommon 1, 15% 2; Rare 1, 35% 2, 5% 3; Epic 2, 30% 3, 10% 4; Legendary 5×5, 35% 7×7, 15% 9×9. Promotion makes a new member of staff, so it rolls reach afresh at the new rarity. `staffReach(a)` reads it, falling back to the rarity's base for staff from before (old Legendaries go from the 12-tile diamond to 5×5). Burners and scrubbers keep their reaches. A save with a reach outside 1–6 is refused.
- **Reach costs.** The wage weight still rises a quarter for each step of reach past the first, now the staffer's own: a 9×9 Legendary weighs 2.25× a reach-1 one. The perk caps (`CAPS`) keep stacked big reaches in check.
- **On screen.** Staff cards and the inspector say "Reaches N tiles", and cards show a 9×9 map of the reach in the rarity's colour beside the portrait, so the roll is visible before hiring. A selected staffer shades their own reach on the floor.
- **No guaranteed Rare.** `PITY` and `pity()` are gone ("this isn't gacha"); rerolls stay. Rare's odds start at 0 (`odds: [0, 18, 1.2]`): about 4.6% of applicants at $1M earned, 9% at $1B, 18% at $1T. A new factory sees nobody better than Uncommon. The Staff page no longer counts down to a guarantee.
- **Working for the experience.** A wage share under 0.01% (`WAGE.min`) is exactly 0 (`wageOf`), so it drops out of the payroll and the Ledger. That covers everyone in the Garage and Commons and Uncommons in the Annex; pay starts around the Mill. The card says so in each skin's words (`term.experience`: working for the experience, logging flight hours, apprenticed for the lore, working for room and board, volunteering) instead of a percentage.
- **Raw goods fetch a tenth.** `saleValue` and `labValue` multiply goods a purchaser sells (`BUY_COST`, so byproduct coal and sand too) by `RAW = 0.1`, after purity's worth, so washed ore is no back door: iron ore $0.10 and 0.03 RP. Slag and scrap drop to a tenth with it ($0.005 / 0.002 RP and $0.01 / 0.003 RP), so refuse stays below raw ore. A bare purchaser-to-seller line now earns about 2.5% of the starter's smelting line. The seller's, lab's and purchaser's tips say so (`term.raw`). A test checks that every recipe still at least doubles its inputs' value.
- **Balance.** Star hire (24 hours) and Dream team (day 1.8) are unchanged in the pacing model, which counts Rares as a third of a Legendary at the day's odds. Byproduct coal and sand and early ore sales earn less: rooms at 0, 0, 1.6, 3.6, 8.8, 16.6 and 28.6 days, everything at 39.6 (before: 28.0 and 38.8), inside the band but near its 40-day top. Package 3's free 2× (2026-12-02-GAME_SPEED_UNLOCKS) shortens runs, which leaves room.

### Prestige speed, free 2× and seed money (added after reach rolls)

- **Prestige speed is flat.** `speedOf(n) = min(3, 1 + 0.2n)` (`PRESTIGE.speed`, `PRESTIGE.speedMax`): prestige 1 runs at 1.2×, 5 at 2×, 10 and beyond at 3×, and levels past 10 give no more speed. The cap keeps belts sound: a step is 0.1 s, and with every belt upgrade and full Overclock at 3× the fastest belt moves about 0.6 of a tile a step; past about 4.8× goods would skip tiles. A test checks it stays under one.
- **Free 2× until the Foundry** (`freeFast`, `FAST`). At prestige 0 it opens once $250K has been earned (after the half hour of learning the Annex price is set for); from prestige 1 it's there from minute one. While it lasts the speed button offers ½×, 1× and 2×. Buying the Foundry ends it: from then on the button is ½× and 1× (`freeSpeed`), and banked warp is skipped ahead instead. A toast says when it opens ("2× speed is free until you buy the Foundry") and when it ends, and the speed button reads "free" under the figure.
- **Everything together is capped at 15×** (`FAST.cap`, `topSpeed`): the whole clock, prestige speed × Overclock × the speed button, dev build included. Only the button gives way, and only near the top (prestige 10 with full Overclock is 3.9×, so 4× is trimmed to 3.85×); the button shows the figure it really runs at. Per-machine and per-belt bonuses (tuning, staff, research, Overdrive, belt upgrades) don't count: they are rates, and capping them would bend ratios.
- **Seed money and RP** (`seedOf`, `sow`): each fresh start brings $10K and 2K RP at prestige 1, doubling each level to $160K and 32K RP at prestige 5, and staying there. They go into the bank (`money`, `rp`) and nowhere else, so they don't count as earned or studied (milestones and staff odds ignore them). The run keeps what it got in `seed` for the Ledger's "Seed money" line. The Journal card, the last start-over screen and the welcome card name the amounts. Each look has its own word: seed money, startup grant, patron’s purse, inheritance, planting grant.
- **Pacing.** The model plays at 2× while it's free (the floor and the waits twice as fast, building at real time) and starts prestige runs with the seed. Measured after reach rolls and raw goods were merged. Prestige 0: Annex 19 min, Mill 41 min (was 51), Foundry 25.7 h (was 37.5), Hangar 3.0 days (was 3.6), everything at 38.1 days (was 39.6). The Hangar at prestige 0 to 5 comes at 3.0, 2.6, 2.6, 3.0, 3.0 and 3.0 days. Faster levels made pollution cost too little (prestige 2 bought the Hangar a day before prestige 1), so the air now clears 0.08 smog a tile instead of 0.15: the model scrubs from the first half day of a prestige 2 run instead of paying the levy. Power, wear and rust needed no change.

### Power trips and the rebooter (added after prestige speed)

An overloaded grid now does more than brown out (`TRIP` in the engine; plan in `docs/ideas/2026-12-03-POWER_TRIPS.md`).

- **Trips.** For every 10 seconds the grid runs over (`s.pw.ot` counts them), one working purchaser or machine trips with a chance equal to the overload: demand ÷ supply − 1, at most 1 (`overload`). At 10% over that is a trip about every 100 s, at 50% every 20 s, at double or more every 10 s. Which one is random (`random(s)`, so replays repeat), weighted by what it draws (`tripOne`).
- **Tripped.** It stops and draws nothing for 3 minutes of game time (`c.trip`, seconds left), then restarts by itself; each trip sheds load, so the grid settles where it fits. **Reboot** in its inspector restarts it at once, free, paused too (`reboot`). Brownout stays as well.
- **The rebooter.** A 1×1 building, $2,500, prestige 3 and up (`mech: 'power'`), from **Breakers** (2,000 RP after Coal power; found by 3 trips, `s.tripped`). It is the fixer's twin: the same reach, look interval, walker speed and upgrades (Robot arms, Fix-it drones), and Troubleshooters and Butterfingers work on it, but it goes to tripped buildings and reboots them, for no fee (`fixerStep` with a job type).
- **Interface.** A red sign and a countdown on tripped buildings (each look has its own sign: a bolt, a snuffed candle, a horseshoe, a snowflake, a drop); a tripped count by the power meter; the power tip and the Ledger state the rate ("over by 20%, a trip stops something about every 50 s"); a Trips line in the Ledger's conditions with the machine-minutes lost (`s.lost.trip`).
- **Names.** Breaker cabinet / Reset relay / Wisp lantern / Water trough / Smudge pot / Dosing pump / Power distro; a trip is a trip, fault, fizzle, balk, frost, stall or blown fuse, and Reboot is Reboot, Restart, Rekindle, Water, Thaw, Dose or Reset.
- **Balance.** On test lines (purchaser, smelter and press rows at 30–90% of the power they want) trips cost another 3–11% of output on top of the brownout, so the pacing model's brownout keeps 93% (`TRIP_KEEP`). The Hangar still comes at 3.0 days at prestige 3 to 5.

### Flawless per room, Wall to wall, Mastery and earlier runs (added after power trips)

From docs/ideas/2026-12-03-MILESTONES.md.

- **Flawless, one per room** (`FLAWLESS`, `roomFlow`, `flowOK`). The single Flawless (any room of 20+ machines 95% busy, +10% speed) is replaced by eight, Flawless: Garage to Flawless: Launch site (the hidden room has none). Each needs the room's machines (not purchasers) to average 95% busy for 5 minutes in a row, with at least 6/3, 12/4, 18/6, 24/8, 30/10, 36/12, 40/14 and 45/16 machines/kinds. The kinds rule out one long line of a single machine, so the 95% rewards a balanced chain. `s.flow[r]` counts the seconds a room has held the rule. The simulation checks once a second and resets the count when the room drops out. Away time isn't simulated, so it doesn't count. Each gives +2% speed (16% for all eight). The Journal card's meter is the 5:00 clock, with a "Now: 14 machines of 3 kinds, 88% busy" line, so a clock stuck at 0:00 says why. Symphony now shows after any Flawless. A save that had the old Flawless gets Flawless: Garage (`revive`), and earlier runs' records map the same way.
- **Wall to wall** (`filled`, `FLOOR_TILES`): every floor tile of the eight buyable rooms has something on it, +5% sale value, in sight after Estate. Partitions left standing count as built on; blasted, they are floor to fill. Walls and pillars aren't floor. Belts and staff count, so it's a completionist badge, not an ingenuity one. 1,614 tiles in all.
- **Mastery** (`mastered`): a kind of machine tuned to 15 (10 plus 5 fine). It's a collection, not a milestone, and gives nothing more. The Journal's Goals tab ends with a Mastery grid ("1 of 38 machines tuned to level 15"; lit, gold-edged cards for mastered kinds, greyed ones with their level for the rest), and a mastered machine shows a small gold bar, bottom centre, on the floor, whatever the warnings setting.
- **Milestones from earlier runs.** Nothing carries over: no bonus, feature or upgrade. `legacy.mile[id]` keeps the level of the latest run each milestone was reached in. In the Journal, one reached in an earlier run but not yet in this one shows under "From earlier runs", greyed, with "Earned in an earlier run (prestige N)", its goal, progress and reward. Factories from before this have the names but no levels, and show no "(prestige N)".
- **Pacing.** The model's stand-in machines now cycle through every kind it has unlocked (a real chain mixes them), and a room whose stand-ins pass the rule counts as having held it 5 minutes. So the model earns each Flawless as it buys the room. Once Estate is reached, it paints the rest of the floor with belts (the cost is nothing by then) and earns Wall to wall with the Launch site. Losing the old Flawless's early +10% slows the middle: Foundry 37.6 h (was 25.7), Hangar 3.6 days (was 3.0), rooms at 0, 0, 1.6, 3.6, 9.6, 17.0 and 28.6 days, everything at 38.6 (was 38.1). The Hangar at prestige 0 to 5 comes at 3.6, 2.6, 2.6, 3.0, 3.0 and 2.8 days (measured with power trips merged).

### Prestige with chosen pressures (added after earlier runs)

From docs/ideas/2026-12-03-PRESTIGE_PRESSURES.md. On screen the five mechanics are now **pressures** (each look has its own word: hazards, curses, hardships, stresses, stressors, challenges); in code they keep their names.

- **The rule.** Prestige N lets a run switch on up to `full(N) = min(N, 5)` pressures, in any mix, chosen when starting over (`s.pressures`; `mech(s, id)` reads it). Once starting over is open, the Journal gains a **Prestige** tab with **Prestige** and **Sandbox** buttons (the Hangar announces it). Sandbox (`sandbox`) removes and refunds every building in every room (staff go to the bench; rooms, money, research and upgrades stay), then turns on any mix of pressures, whatever the level, and lays demo lines for pressures new to the player plus the free coal purchaser. It can be used again to switch. A sandbox run (`s.sandbox`) earns no milestones and never counts: moving up takes a fresh run from the Garage. Both confirmations suggest downloading the save and saving blueprints. A run **counts** (`counts`) when it owns the Hangar with `full(N)` on and isn't a sandbox: starting over from it goes to N+1. Starting over records every building the run had unlocked in `legacy.builds`; Build shows those greyed until this run unlocks them again (tapping one names the research), and a 🔒 Show locked chip hides them (a per-device setting). From prestige 1 a player may start over at any time (`canStartOver`); a run that doesn't count keeps prestige N, with the level's seed money and RP again, and the next run's pressures are picked again up to `full(N)`. Prestige 0 runs have none and count with the Hangar, so the first prestige is as before. Speed and seed follow the level alone. `legacy.runs` records each run's `pressures` and whether it `counted`.
- **Every member of staff is kept**, and the seats bought with them (`s.seats`); seats from research come back with the research. `keepCount`, `PRESTIGE.keepMax` and the staff pick screen are gone; anyone unwanted can be dismissed in the Staff tab. Kept staff rejoin on the bench at a beginner's price, as before.
- **Dormant perks.** A perk or flaw of a pressure that's off isn't re-rolled any more (`fitStaff` used to, which would have stripped a Legendary's rust perk the first time someone played without rust). It rests (`dormant`): `computeMods` skips it, `wageWeight` doesn't pay for it, and the staff card and inspector grey it with "(needs Rust)". It works again in a run with that pressure on. `fitStaff` still re-rolls perks and flaws this version doesn't know, whole-room perks below Epic, a flaw that clashes with a perk, and drops flaws below prestige 1.
- **Each pressure on its own.** Until now each mechanic had only been played on top of the earlier ones. The audit: research crosses trees once (Circuits needs Assaying), which `reqs` already handles; every pressure's buildings are fed by base goods (the washer and scrubber flux, depots gears, generators coal); generator smog and scrubber draw each ask `mech` for their own pressure. **Rust alone cost nothing**, since it took purity points that only purity prices. Without purity, every good now starts at par (35) and only rust lowers it, through every stage of a line, so each point costs 2% of a good's value (`rustCut`: `worth(pu) / worth(PAR)`); byproducts keep their input's points instead of coming out dirtier. With purity on, nothing changes. Power's description no longer says coal makes smog (the welcome card adds it when pollution is on too), and rust's says what it costs without purity. A test runs each pressure alone: its research all opens, every building it brings can be fed, a starter line earns for half an hour, and rust alone loses exactly what the points are worth.
- **The menu.** Journal → Prestige tab (from prestige 1: "Prestige 2 · Power, Rust", each pressure's one-line `short` and stars) → **Prestige…**: a header stating the result as a fact ("This run counts: starting over takes you to prestige 3", "This run has 1 of 2 pressures on: starting over keeps you at prestige 2", "Buy the Hangar for this run to count"), one On/Off switch per pressure with "2 of 3 on" (a third past the cap is refused with a toast), each with its `short`, difficulty stars and an ⓘ for its description `d`. The default is the last run's pressures plus, when moving up, the first in `LEVELS` order not yet on, so a new player at prestige 1 sees purity, the route the game was tuned for. The confirm screen lists the next run's pressures, what goes and what comes along (all N staff, blueprints, names), speed and seed, the blueprint card, and that the 10-minute backups hold the factory for about half an hour (it is backed up as it starts over). At prestige 0 the tab is headed "Prestige 0", with no teaser. A "P2" chip leads the rooms bar from prestige 1; tapping it names the run's pressures.
- **Welcome.** The welcome card shows a pressure's full description, staff line and how-to note on the **first run it is on** (in no earlier run's `pressures`), and a one-line `short` for the rest; the flaw explainer and newly opened looks show once, on the first run at prestige 1. Package 11's topic and demo line come at the same moment: the first run with that pressure on.
- **Stars** (`STARS`, on each `LEVELS` entry). The plan was the days each pressure adds to everything, but with power or wear on the model never finishes within 60 days (true at prestige 3 and up before this change too), so `node tools/pacing.js --every` measures income on day 20 of a prestige 1 run with only that pressure on, against none: purity ×1.04 and rust ×1.11 (their milestones' bonuses outweigh a perfect player's losses), pollution ×0.90, power ×0.91, wear ×0.78. 1 star at ×0.97 or more, 2 at ×0.85 or more: purity 1, rust 1, pollution 2, power 2, wear 3. The model plays perfectly, so these measure lost income, not confusion; they're for adjusting by hand after play-testing. `--every` then lists all 31 mixes at prestige 5; `--pressures power,rust` plays one mix.
- **Pacing.** A fresh start now keeps the model's whole crew (5, 3 of them Legendaries, what it has by the Hangar) instead of `keepCount` Legendaries. Prestige 0 is unchanged (everything at 37.8 days). The Hangar at prestige 0 to 5 comes at 3.6, 2.6, 2.6, 3.0, 3.0 and 2.8 days, and each pressure alone at prestige 1 at 0.72 to 0.78 of a first run's time (a test keeps it between 0.6 and 1).
- **Save.** `pressures` replaces `always`: a save without it gets its level's set plus anything in `always` (purity, for a factory from before purity moved), so every existing save carries on exactly as it was; `always` is then dropped. Old `legacy.runs` get their level's set and count as counted. `pressures: null` means "all the level allows", which the dev build's level switch and the tests use; real runs always have a list. Dev tools' "Prestige now" opens the real menu and counts the run as if the Hangar were owned.
- **Milestones.** Any run earns them, for that run only; the greyed list of earlier runs is unchanged.

### Topic tutorials and pressure demos (added after Flawless per room)

- **Topics.** After the first tutorial, the same card shows short topics of two to four cards, once each: **Labs** when labs open, **Staff** when staff open, and one per pressure (purity, pollution, power, wear, rust) on the first run with it on. They show in that order, one at a time, after the welcome card closes. `S.tips` holds the card each topic has reached (`TIP_DONE`, 99, once read or skipped); a new run keeps only finished topics, so one left half-read starts again when its thing next opens. Menu → Help → *Show the tutorial again* replays the first tutorial and every topic whose thing is open now (`replayTips`). A save from before topics counts what is open as read.
- **Pointing.** A pressure's cards frame tiles of its demo line; the buttons they name pulse (the Sell menu and the Lab, the Research and Staff tabs, Upgrade, Reboot, the smog and ⚡ meters, the Loads button). When the framed tile is in the lower half of the Garage the card moves to the top. The words are English with dictionary tokens, so every look reads in its own words and a new look needs nothing.
- **Reminders.** If labs stay open 10 minutes of play with no lab built, or staff with nobody hired, a one-line toast says where they are and the button pulses for a few seconds (`nudges`, `NUDGE`). Once each, for the life of the factory.
- **Demo lines.** On the first run with a pressure on (`legacy.demos[id]`, for the life of the factory), the Garage gets a tiny free line below the starter line (`DEMOS`, laid by `demo` at each fresh start; `S.demoAt` says where): purity, a second iron line on a grade-1 contract; pollution, a copper line whose crucible's slag goes on to a slag crusher; power, an iron line whose smelter starts tripped, beside a solar panel; wear, an iron line whose smelter starts 60% worn, with a maintenance depot full of gears under it; rust, an iron line whose goods ride a U of six belt tiles. Each is at most two rows, keeps its goods inside its own rectangle, works with any other pressures on or off, and is built with `paid: 0`, so removing it refunds nothing. It may hold a building not researched yet (crusher, solar panel, depot): it works, but building more still needs the research, and its card says so. Several new at once stack down the Garage, a row apart when there is room; three always fit, and one that doesn't waits for a later run with that pressure on. A save from before demos counts the pressures below its level, and those it plays under, as shown.
- **Not as planned.** The power demo can't overdraw: the Garage's mains alone give 12.6 kW against a line's 2.5, so its trip is forced instead and the brownout is explained in words. The depot holds 4 gears (its most), not 20: about 50 s of repair, which takes the smelter from 60% back to new. The rust demo has 9 tiles, not 6, so its goods lose a visible two points.

### The bare build (added after topic tutorials)

- **What.** `node build.js` also writes `factory-idle-bare.html` and `factory-idle-bare-dev.html` (`…-vX.Y.Z-bare…` in a release): every mechanic as in the full build, in the first look in `SKINS` only. Releases carry both pairs; the APK is built from the full file.
- **How.** A pair of `/*@@LOOKS@@*/` lines in `src/words.js` (around `SKINS`, `DICT` and `FACTS`) and in `src/style.css` (around the other looks' colours) marks what bare replaces: the dictionary with its first column only, as JSON (`firstLook` in `build.js`, which stops the build on any entry without one column per look), and the colours with nothing. Only `art.js` goes in. The marker lines never reach a build, so the full build is what it was.
- **Interface.** Nothing is flagged: with one look, the Menu's Look row, the new-game picker and the first prestige's "New looks open" line are already left out.
- **Saves.** The same keys as the full build. A save from another look plays in the first look and keeps its `skin`, so it shows in its own look again back in the full build; a build with several looks still turns an unknown look into the first. Bare never charges for or changes the look.
- **Checks.** `test/bare.test.js` builds into a temporary folder and checks the page: one look; no other look's name, id, facts, or names of goods, machines and rooms; the save round trip; at least 30% smaller. `tools/skin-check.js` opens the bare dev build on a save from another look.
- **Sizes** (v-dev, 2026-12-03): full 900,548 B (285,624 B gzipped), bare 536,517 B (185,079 B), 60% and 65% of full; the dev builds are within a few bytes of each.

### Lift, routing and power prices (added after the bare build)

- **Lifts** join next-door rooms only (Garage↔Annex, Annex↔Mill, …), for placing and for moving either end. One costs 2% of the dearer of its two rooms (`liftCost`): $2K Garage↔Annex, $40K Annex↔Mill, $30M Mill↔Foundry. Moving an end to another room pays or refunds the difference.
- **Routing and power pieces** (splitter, sorter, bridge, fixer, solar panel, generator, rebooter, scrubber, depot; `BY_ROOM`) double in price with each room further on: a splitter is $10 in the Garage, $20 in the Annex, $40 in the Mill. Moving one to another room settles the difference; stamped blueprints pay the room's prices.
- Both keep what was paid in `paid`, so refunds return it. Old saves were not migrated: a lift that skips rooms keeps working and refunds $500.

### Charters, the sixth pressure (added after lift prices)

From docs/ideas/2026-12-03-CHARTERS.md, where the user's answers are recorded. Charters is a pressure like the other five (`LEVELS`, `mech: 'charters'`, 2 stars), so prestige 6 needs it on to count. Each look names it: charters, mandates, covenants, tenancies, licences, leases, residencies, epochs.

- **A charter** is a list of clauses `{ k, t, m }`: a stat, what it reaches, and a signed size (+ is good for the player). They are drawn at random (`rollCharter`) from `CLAUSES`: speed of all purchasers and machines, purchasers, one ore's purchasers, a machine group, one machine or everything in a room; what sellers pay and labs earn, in all or in one room; the worth to sellers or labs of one good or of the goods a group makes; belt speed; building prices (only ever dearer, so building under one charter and selling back under another can't make money), the next room's price and research costs in RP (upgrades too); wages and the hiring wait; the strength of one job's perks, of staff named A–L or M–Z, or of one rarity; and, only with their pressure on, purity from purchasers, smog made, the rooms' air, power drawn, the power budget (mains and plants together), speed lost to wear and rust. A clause is offered only when what it names is open (rooms owned, ores and machines unlocked, goods seen, staff on the roster), and no two in a charter share a stat and target.
- **Size.** `charterShape`: 2 clauses a room owned, up to 10 at the Hangar; about half boons (n/2 ± 1), always at least one of each. A clause is `base × spec`: `base` from 10% in the Garage to 20% at the Hangar (25% with seven rooms), `spec` rolled from its scope's range (`SPEC`: whole factory 0.7–1.3, a group or room 1–2, one machine, ore or good 2–3.5, a slice of the staff 5–10), the roll leaning to the top of its range by the Hangar. Demerits weigh `lean` times the boons in total, 2 in the Garage falling to 1 at the Hangar; none takes more than 60% off a speed, value or study figure, and price boons stop at 60% off.
- **Where they work.** Clauses on buildings go into `computeMods` after the staff caps (each tile's figures; nothing falls below a tenth), with `by` entries marked `charter`, so Inspect lists them ("Charter: Iron smelters: 40% faster") and the floor's staff marks leave them out. Clauses on goods work in `saleValue`/`labValue` (`charterWorth`), staff ones on perk strength in `computeMods` (`staffBoost`; flaws as they were), and the rest in `beltSpeed`, `price`, `roomCost`, `ideaCost`, `repeatCost`, `wageOf`, `hireWait`, `supplied` and `bonuses()` (air). The simulation refreshes its figures when the charter changes or lapses.
- **The clock.** `s.charter = { now, left, term, len, offer, rolls }`; `charterPhase` names where it stands. **Held**: a run with Charters on starts with no charter and an open offer, and the floor waits (`sim.step` returns; the interface shows it paused, opens Journal → Charters, and refuses play) until the first pick; time away while held pays nothing and the clock doesn't run. **Term** (green): the charter runs `term` seconds, 3 hours, or the 2–6 chosen with Term sheets (Charters-only research, 20K RP after Ledger; `setCharterLen`, applied from the next pick). **Lapsed** (yellow): an offer of three new charters opens (sized to the rooms owned then; kept in the save, so reloading never rerolls), and the old one stays in force while the pick is due, 3 hours whatever the term. The player must pick from the new three. **Penalty** (red): at `left = 0` (`penalized`) the old charter stops counting, and until a pick the whole floor runs at `CHARTER.penalty` (half) of its speed (`clock`) and goods sell and teach for half (`charterWorth`): a quarter of the income and research. The user chose this over a −50% on every clause, which stacked to a few percent of income on a big charter, so that a day away still pays: a counted 24 h away keeps 44% of normal pay with 3 h charters and 53% with 6 h, an 8 h night 81% and 100%. The clock runs like the hiring wait: every tick, and by the time away (`collectOwed`, the dev skip). Away pay counts the part before the penalty at the measured rate and the rest at a rate measured on a copy under the penalty (`charterAway`, `penaltyCopy`). One reroll of each offer; Negotiation and Lobbying (Charters-only research, 60K and 5M RP) make it 2 and 3. The user chose the penalty, a timer with a cost, knowingly, against the "no timers" line in the plan below.
- **Screens.** Journal → **Charters** tab: a bar with the term in green, the 3 hours to pick in yellow and the penalty in red, a marker at now, and the line "Within charter time – 2:25:30 left" / "Charter lapse – 1:09:59 until the penalty" / "Penalty – …"; then the charter's clauses (boons green, demerits red; none under the penalty), the length picker with Term sheets, the offer as three cards with Pick, and Reroll. The Journal button and the tab pulse yellow while a pick is due (and before the first) and red under the penalty (steady colours with reduced motion). The bar's colours are fixed, not the look's. The Ledger's Conditions card has a line for it, and the welcome card says the factory waits for the first pick.
- **Tutorial and demo.** A three-card topic (what a charter is, renewal and the yellow lapse, the red penalty) on the first run with it on. There is no demo line: a charter isn't a building, so `demo` only starts the topic, and the topic points at the Journal.
- **Pacing.** The model can't play random charters, so it takes an average one's cost on income: `P.charter` (0.5) × base × boons × (lean − 1), so about 5–11% from the Garage to the Foundry and nothing from the Hangar; it picks at once and never lapses. Charters alone at prestige 1: income ×0.92 on day 20 (2 stars), the Hangar at 0.78 of a first run's time. Prestige 6 reaches the Hangar at 3.0 days against prestige 5's 2.8. Prestige 0 is unchanged (everything at 37.8 days). The model never finishes everything at prestige 6 within 60 days, as at prestige 3 and up before.
- **Save.** `charter` is checked on load (`okCharter`); a broken one is dropped and made anew.

### About the game and build info (added after Charters)

From docs/ideas/2026-12-03-ABOUT_AND_SAVE_INFO.md. `build.js` fills `@@COMMIT@@` (first 7 characters of `GITHUB_SHA`, else `git rev-parse`, `-dirty` added when `src/` has local changes, else `unknown`), `@@DATE@@` (the commit's date, so one commit always builds the same file) and `@@KIND@@` (`release`, `dev`, `bare` or `bare dev`) into `src/ui.js` for all four pages. `snap()` in `ui.js` stamps `S.meta = { v, commit, saved, first }` on every path that writes a save (the local save, the cloud copy, backups, the file, the save code); `first` is whoever first stamped the factory and is never overwritten (a factory from before this has the first build that saved it). `revive` keeps `meta` when it is well formed and drops it silently otherwise; play never reads it. Backups list "v · commit". Menu → the name-and-version line at its foot is a button for **About the game**, a modal with version, commit (Copy commit), release date, build kind, the save's first build, the repository link and the font licence.

### Accessibility (added after About the game)

From docs/ideas/2026-12-03-ACCESSIBILITY.md, where the user's answers are recorded. **Menu → Accessibility** is a sub-menu like Look; the arrows and warnings settings and Menu side moved into it. Every setting is per device (`localStorage`), not in the save.

- **Text size** small, normal, large, extra large: `--text` 0.85, 1, 1.2, 1.4 (extra large added 2026-12-12; on a phone under 420 px wide the figures bar stays at 1.2 so it fits), a CSS `zoom` on everything but the floor, multiplied by the big-screen `--z` (the wide column widens with it). At large the tool bar keeps room for each name and scrolls sideways on a narrow phone; the pause bar's buttons shrink to fit.
- **The rooms dropdown and the Journal's Rooms** (2026-12-14, replacing the bar that folded only when full, then a picker that also sold rooms): above the floor, one button naming the room in view ("Garage ▾") opens a picker of the rooms owned, each with its jam mark, and nothing else. **Journal → Rooms** holds the rest: a table with a row per room owned (a plot's name is an input there), a column per figure the Loads menu offers now (each overlay's `head` for that room, on its `tone`: the floor badges' colours applied to the room's average, or its load for Loads; live through `liveMeters`), and a **Mods** button, gold when `roomMods` finds anything (full set, whole-room staff, charter clauses on the room, open air) and greyed when not. Under the table, a line for each room on sale (`forSale`: the next room once `roomShown`, and the next plot of each owned size; nothing further on, so later rooms stay a surprise): a buy button (two taps) and **Preview**, the room's plan, size and price with a one-tap buy.
- **Plain goods** (the user's "minimal nodes"), off by default. Every good is drawn (on belts, in machines, in icons) as a plain shape in a dull colour, the same in every look (`PLAIN` in `src/art.js`). The shape is its stage: square for raw goods and waste, circle for parts, diamond for assemblies, hexagon for the top products (`PLAIN_STAGES`). A pattern (plain, stripes, dots, checks, cross, rows, columns), its place in its stage's list, tells goods of one stage apart without colour; dark goods get a light pattern. A test checks every good has one and no two look alike. The user chose buildings too: machines, big buildings, purchasers, sellers, labs and the power, smog, wear and fixing buildings become dull blocks with a label of up to four capitals from their name in the look in use (each word's first letter and its consonants: Smelter SMLT; a digit where two would match; capitals added to the pixel font) in the middle (`plainLabel`, drawn again by the floor over the arrows so they don't hide its ends), the good they make or buy above it (full size on a building two tiles tall, else a 6-px plain shape), progress below, and purity marks as before (`plainBlock`). Belts, splitters, sorters, bridges and lifts keep their art.
- **The cap**, always on: machine and coin animations run at the game speed up to `ANIM_MAX` (5×, the user's choice), and belt chevrons on their own clock (`ui.belt`) at the goods' speed against a first run's (`BELT`, 0.8 tiles a second) up to 5×. Goods themselves always move at their real speed.
- **Calm animations**, off by default: every decoration (chevrons, machines, coins, sparks, warning flashes) runs at 1×. Goods keep their real speed (drawing them slower would put them where they aren't); while that is over 3× a first run's, only one good in `thin` (2, 4, 8…, the smallest power of two that brings it to 3× or under) is drawn on belts, splitters, sorters, bridges and lifts, each standing for the rest. The user chose this over leaving goods as they are, knowing a crowded belt then looks emptier than it is. Goods keep their object from tile to tile, so a number given at first sight (`serial`) picks the same goods all along a line.

### Language: English and Chinese (added 2026-12-12)

**Menu → Settings → Language · 语言**, per device (`localStorage` `-lang`; a browser in Chinese starts in Chinese). Chinese (简体中文) is `src/zh.js`, loaded after `words.js`: names for every dictionary entry of the first look (`dict`, same tables and fields as `DICT`), the staff names, and the interface's sentences (`TEXT`, English as the code writes it → Chinese, tokens kept). While Chinese is in use `FW.use()` picks the first look for any look zh.js doesn't name (`FW.speaks`), so the save's own look (`s.skin`) is untouched and comes back with English. The user's call: one look to translate, not eight. **Harvest Home added (2026-12-12):** `ZH.looks` holds a column per look, `industrial` (= `dict`) and `agrarian`; a look's column lists only what it names differently in English, and `fill()` takes the first look's Chinese for the rest. The Look sub-panel and the new-game picker in Chinese offer only the looks Chinese names, with a note saying so. Staff names are shared; `canon()` and `english()` always read English, so a hire made in Chinese saves English names and the pixel font gets the look's English labels. The Chinese was translated by AI, and the selector says so: the choice reads 中文（AI 翻译）, the row's line "The Chinese is AI-translated", and its help that some lines may read oddly.

`FW.tr()` hands every text to `ZH.say()` first: an exact line, else a pattern (`{0}`, `{1}` in the English stand for any text: numbers, names; each hole's text is translated too; holes never take two sentences, and a pattern of under four fixed letters only fits a short text), else line by line or sentence by sentence (the code often joins several), whichever leaves less English, else listed words on their own. Anything unlisted stays English. Time units, lists (`andList`), articles and ordinals in `ui.js` follow the language; the pixel font has Latin capitals only, so plain buildings keep their English labels. `tools/skin-check.js` walks every screen in Chinese too and lists any English left (`ZH.missed` holds what `say()` couldn't place). On a narrow phone in Chinese the figures shrink a little and the tool bar scrolls, as with large text.

### Achievements (added after Accessibility)

From docs/ideas/2026-12-03-ACHIEVEMENTS.md, where the user's answers are recorded.

- **The name.** On screen milestones are *achievements* in every look (`term.milestone`, `part.miles`, the tutorial's unlocking card). Code and saves keep their ids (`MILESTONES`, `Mi`, `s.mile`, `legacy.mile`). Charters added none.
- **Now you're thinking with portals!** (`portals`): build a lift. It gives the lift sale (`feature: 'liftsale'`): `price()` takes $0.01 off every lift while `onSale(s)` (earned this run and `s.sale`, on by default). The price paid is kept on the lift, so refunds match; moving a lift settles the difference at the sale price. The build bar and the lift's context row show the price in cents with an "On Sale!" badge; Menu → Settings has the switch, greyed until it is earned.
- **Room achievements** (`room_mill` … `room_launch`): open that room, +2% speed each, shown once the room before it is owned. Elbow room stays the Annex's; the hidden room has none.
- **Full chain** (`fullchain`): every room you can buy owned and each next-door pair joined by at least one lift (`chained`), +2% sale value; shown after Estate.
- **Look achievements** (`look_<skin>`, made from `Words.SKINS`, so the bare build has only The Foundry): own the Foundry while using that look. They give nothing (Reward: bragging rights) and are shown only for looks open to the player (`skinOpen`), so prestige 0 names no locked look; the Everything card counts only those. Each has the same name in every look's column; skin-check skips them as leaks.
- **Red Lining** (`redline`, power only): `s.red` counts seconds while the smoothed draw is 95–100% of `supplied` (`REDLINE`), checked once a second; under 95%, overload or a trip (`tripOne`) sets it to 0. 10 minutes gives +10% to the mains (`mains()` reads it directly; `bonuses().mains` shows it).
- **Pacing.** The model puts a lift between each pair of owned rooms (free: it is cheap) and, with the Foundry owned, switches through the open looks at `skinCost`. Everything comes at 38.6 days (was 38.1). The +2% room speed brought the model's Hangar a session early (3.1 days, breaking "each room waits longer than the last"), so the Hangar is $8.2B instead of $8B, which puts it back at 3.6 days.

### Enamel pins (added after Achievements)

All 86 full-build achievements have a distinct enamel pin on their Journal card. A visible goal starts with an empty black outline. Its pin fills with colour when earned this run and appears grey when earned only in an earlier run. Related achievements share designs. For example, the Annex has a floor-plan key, the Mill a toothed wheel key, and the Hangar a winged key. Each look’s own Foundry achievement uses that look’s art.

Starting over after reaching the Hangar stamps the outgoing pressure count on the Journal’s Prestige tab. Zero earns **P**, then P1 bronze, P2 silver, P3 gold, P4 diamond, P5 embellished diamond and P6 diamond with gold trim. Each corner carries the finishing look’s copper ore. Another finish at the same pressure count replaces its stamp, including finishes below the player’s pressure cap. Giving up before the Hangar leaves the stamps alone.

Run history records `finished` and `skin` alongside `counted` and `pressures`. Older counted runs recover their pin using the save’s look on first load. Earlier uncounted runs did not record whether the player reached the Hangar. Bare draws every saved stamp with the first look and preserves the recorded look for the full game.

### Scrubber tiers (added after Achievements)

From docs/ideas/2026-12-03-SCRUBBER_TIERS.md, where the user's answers are recorded. This replaces the single scrubber of "Pollution, prestige 2" above: its ×0.5 line, its 8-tile reach and its pacing note no longer hold.

- **Three tiers** (`SCRUBBERS`, `BURNERS`, `BUILD`): tier 1 `scrub1` ($3,000) is buildable from the start of every run with pollution on and burns coal; tier 2 `scrubber` ($8,000, Scrubbing) and tier 3 `scrub3` ($90,000, Scrubber towers: 4M RP after Scrubbing, clue: 200,000 smog scrubbed) burn flux. Each takes one fuel every 8 s and holds 4. Reaches are squares: 5×5, 7×7 and 9×9 (`reachOf` → `inReach` 4, 5, 6). Old saves' scrubbers are tier 2 (same id), so they grow from the 3×3 to the 7×7. Power drawn while burning: 0.3, 0.5 and 1 kW. Prices double per room as before (`BY_ROOM`).
- **Strength is a share** (the user's choice): a burning scrubber cuts the smog of each building in its reach by `cut` (30%, 50%, 65%). Where several reach a building only the strongest counts (`bestScrub`), so the numbers stay predictable. What it takes out is counted in `s.scrubbed` by kind (a tally like `s.tripped`, not in `TALLIES`; old saves start at none).
- **Scrubber tuning** (`scrubtune`, 3K RP, no prerequisites; clue `['scrub', '*', 5000]`: 5,000 smog scrubbed this run) lets each tier be tuned like a machine kind (`s.tune[kind]`, `tuneCost` from the building's price, `buyTune`), in ten even steps from `cut` to `top`: 52.5%, 68% and 80%. Fine tuning is for machines; scrubber tuning counts for no tuning achievement or completion. **The balance rule, as a test:** a fully tuned tier takes 4–5% more smog than the next tier untuned (between 3% and 8%), and the next tier reaches farther.
- **The free coal purchaser** (the user's answer to "what does tier 1 burn"): a run with pollution on starts with one coal purchaser (`coalStart`, from `prestige()`) on a random free Garage tile with nothing beside it, facing a random way, `paid: 0` and `free: 1`. It can be moved but not sold (`keptFree`, refused in `remove`) until Alloys opens coal purchasers; then it is like any other and refunds nothing. Runs without pollution have none.
- **Charter clauses** (only with pollution on): `scrub` (scrubbers take x% more or less smog, multiplying `cut`, at most 90%), `reach` (one ring more or less whatever the size, never under the 3×3) and `fuel` (fuel lasts x% longer or shorter, every tier; `burnTime`).
- **Names and art in every look.** Tier 1 and tier 3 have names in every look (smoke hood and scrubber tower; shield emitter and shield array; ward charm and ward circle; bird box and dovecote; bug hotel and wildflower strip; filter sock and algae scrubber; foam tile and bass trap; ionosphere and heliosphere), as do the two research ideas and the new clue word. Each look's scrubber art serves all three (`scrubberTier` in `art.js`): tier 1 drawn two-thirds size on a plinth, tier 3 inside a ring, and one to three pips for the tier. The Plant menu lists all three; the inspector gives reach, cut and tier as facts, the tuning button, and on the free purchaser that it stays until Alloys; the Smog overlay shades each scrubber's own square; Fresh air counts flux burnt in tiers 2 and 3. The pollution demo line has a stocked tier-1 scrubber with its own tutorial card.
- **Pacing.** The model scrubs with whichever open tier leaves the most money (a scrubber and its share of fuel and belts for every 60% of its square), tunes the one at work when the levy it lifts pays, and, out for Net zero, tunes it anyway and sells its purchasers back for a minute once it has crushers and recyclers (Net zero's reading is the whole factory's, and the model's lines never get there on their own: on main it came only from a dip as Scrubbing switched on). Everything: prestige 0 unchanged at 38.6 days; pollution alone at prestige 1, 31.6 days (was 34.6); prestige 2, 29.1 days; prestige 3 to 6 don't finish within 60 days, as before. The Hangar at 3.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6 days at prestige 0 to 6 (main: 3.0 from prestige 3). `--every`: pollution alone now earns ×1.03 of no pressures on day 20 (was ×0.80), so it has 1 star: smog is answered from minute one, and the wider squares cost far less floor than the old 8-tile scrubber.

### Power plant tiers (added after scrubber tiers)

From docs/ideas/2026-12-03-POWER_PLANT_TIERS.md, where the user's answers are recorded. This replaces the single coal generator of "Power, prestige 3" above: its 8 kW and its "past the mains" pacing note no longer hold.

- **Three tiers, all burners** (`PLANTS`, `BURNERS`, `BUILD`): tier 1 `gen1` ($500) is buildable from the start of every run with power on and burns a coal every 6 s for 3 kW; tier 2 `generator` ($1,200, Coal power, as before) a coal every 4 s for 6.5 kW (was 8: bundled three deep it makes about what a lone one did); tier 3 `gen3` ($150,000, Fuel cells: 30M RP after Grid and Batteries, clue: 300 battery cells studied) a battery cell every 20 s for 40 kW. Each holds 4, draws nothing, and doubles in price per room (`BY_ROOM`). Old saves' generators are tier 2 (same id). Solar panels stay outside the tiers.
- **The bundle bonus** (`bundleOf`, `bondOf`, `plantKw`): a burning plant makes its tier's `bond` more (+5%, +10%, +15%) for each plant of any tier or solar panel touching one of its four sides (diagonals don't count: the user's choice). A panel counts as a neighbour but gets no bonus itself. The inspector shows a plant's kW, how many sides touch and the bonus as facts; the Power overlay's +kW figure includes it.
- **Smog by tier** applies only with pollution on too (every plant needs power on, and smog needs pollution on): 1.2, 1.5 and 0.8 smog a second while burning, so 0.4, 0.23 and 0.02 a kW: lower tiers are dirtier for their power, and tier 3 makes a little (the user's choice, not none).
- **The free coal purchaser** (package 23's) now comes with power on as well as pollution, one in all with both (`coalStart`). A power run saved before plant tiers, before Alloys and with no coal purchaser, gets one when it loads (`revive`).
- **Charter clause** `bond` (only with power on): the bundle bonus x% stronger or weaker, never below none.
- **Names and art in every look**: tier 1 and tier 3 (donkey boiler and fuel-cell stack; carbon burner and fusion core; brazier and soulforge; stationary engine and showman's engine; wood stove and gasifier; kalk stirrer and refugium; practice amp and wall of sound; brown dwarf and quasar), and Fuel cells. Each look's generator art serves all three (`plantTier` in `art.js`): tier 1 two-thirds size on a plinth, tier 3 inside a gold ring, one to three pips. The Plant menu lists the three tiers first. The power demo line has two stocked tier-1 plants side by side, and its card explains the bundle.
- **Pacing.** The model builds the plant tier that leaves the most output, in a block where each plant touches 3 others on average (a long strip two wide), at 2, 2.5 and 4 tiles a plant with its fuel line; before Alloys, tier 1 burns only what the free coal purchaser brings. Prestige 0 unchanged at 38.6 days; the Hangar at 3.6, 2.6, 2.6, 2.6, 2.6, 2.6, 2.6 days at prestige 0 to 6, as before. Power alone at prestige 1: rooms at 0, 0, 0.8, 2.8, 7.0, 13.6, 24.6 days (main: last at 25.0); power and pollution: 0, 0, 1.6, 3.6, 7.6, 13.0, 22.8 (main: 24.6); Fuel cells at about day 6 to 7. `--every`: power alone earns ×0.846 of no pressures on day 20 (main ×0.845), so it keeps 2 stars; power with pollution now earns ×1.04 (main ×0.90), since tier 3 is nearly clean and bundles need fewer plants.

### Ledger history: power and smog, per run, all runs (added after Achievements)

From docs/ideas/2026-12-03-LEDGER_HISTORY.md.

- **Per run.** Checked before building: `prestige()` (and the dev build's fresh level switch) starts from `newState()`, so the history (`hist`), `skew` and `born` start afresh, and the page reads only `S.hist`. The graphs already restarted; a test now holds it.
- **Shares in the history.** A point is `[time, money, research, power, smog]`. Power is `pw.use ÷ supplied`, smog is `smog ÷ clearing` (1 = 100%, capped at `HIST.cap` = 10). Each is the average over the stretch the point closes: the sim adds a reading once a second to `hist.sum` (`[seconds, power·s, smog·s]`), `credit()` adds time away and the dev skip at the projection's shares (`p.shares`), and `record()` takes the average and clears the sums. The share is null when that pressure is off. Points from before have three numbers and draw as gaps. When the history thins, a dropped point's shares go into the next one, weighted by how long each stretch was.
- **Graphs.** The Ledger's chips add Power and Smog, but only in runs with that pressure on. They use a straight scale from 0 with gridlines every 50% (100% once the top passes 300%), at least up to 150%, and a dashed line at 100%: past it is a brownout or the levy.
- **All runs.** `legacy.runs[]` gains `sold` and `studied` (goods sold and studied that run). Under "This run" (the old Totals), an "All runs" card sums runs, money, research, goods sold and goods studied over `legacy.runs` and this run. It shows from the second run on. Runs from before goods were counted are left out of the goods totals. The card says so, naming the version that began counting (`legacy.goodsFrom`, written by the page the first time it loads a save with such runs).

### Modals interface (added after Achievements)

From docs/ideas/2026-12-03-MODAL_INTERFACE.md, where the user's answers are recorded. **Menu → Accessibility → Interface: Compact / Modals**, a per-device setting (`ui.modals`, `localStorage` `-modals`; `data-ui` on `#app`). Compact is the interface as it was, unchanged. Modals is the default since 2026-12-12 (a device that picked Compact keeps it).

- **The bar**: exactly five big tools, Inspect, Move, Delete, Belt and **Build** (`tool.build` in the dictionary, in every look). Build stands for every build menu at once: it shows the building picked, if any, and is pressed while one is.
- **The Build window**: the build sheet (`renderSheet`) with every menu and the Make groups, as on a wide screen, but over the floor between the top bar and the tab bar, like the Journal and Menu, with its own title and ✕. Bigger cards (art, name, price, recipe), greyed when you can't afford them (`data-cost`, as everywhere). A tap picks and closes; ✕ closes and keeps the tool.
- **Hold a building** (`HOLD_MS`, 450 ms, `holdable`): a larger card (`bigInfo`, in `#modal`) with its art, price, recipe and what its (i) tip says, with Close and Pick. The tap that ends a hold picks nothing; scrolling cancels a hold.
- **The inspector** covers the floor from the top bar down, its content at 1.2×, with Close at its top as before. Side pickers (belts, splitters and a retoolable machine's sides) are a cross: a 64-px picture of the tile (a belt piece as set, a machine as it stands) with a chip on each side. A big machine's edge map has 50-px cells.
- **Staff**: the first tap on a staffer only selects them, and the floor shades their reach in faint green. A second tap opens their window (`ui.sel.open`), where a grid of faint green boxes with dark outlines (`reachGrid`) shows the reach round their portrait. The buildings on those tiles are drawn faint; those the staffer boosts or flaws are at full strength with the floor's + or − mark.
- **Wide screens**: the same; the Build window and the inspector cover the floor and the column, and the sheet no longer stays up in the column.
- **Coach cards** that pulse a build menu (the first tutorial's purchaser, machine and seller cards, labs, the labs nudge) pulse Build instead.
- `tools/skin-check.js` walks the Build window, a hold and a machine's inspector in Modals in every look, and with `--dump` saves screenshots of each.

### Megaworks: the heat core and the 3×3s (added 2026-12-13)

From the conversation recorded in docs/ideas/2026-12-02-EXPANSION_IDEAS.md ("Decided"). Not a pressure: no `LEVELS` entry and no `mech`; it is late research in every run.

- **One good to a port** (the user's rule): a machine of more than 6 tiles (`ported`: the Rocket yard and the three new 3×3s) takes one good on each input edge and never a mixed belt (`portOk`, checked in `wants`/`accepts`; `landing` gives a big machine's port as `from: -2 - n`). 2×2s and smaller keep taking mixed belts. Each good gets at least one port (`spread`); the player sets them in the inspector's edge map (`setPortGood`, free, no research): a tap moves a port to its recipe's next good, and a good leaving its last port swaps with the port that had the arriving good. Choices are kept by edge (`c.eg` in, `c.og` out). The Rocket yard's edges are its usual ones (every edge but the output, or those Retooling III leaves open; with Retooling III its first tap closes one edge and it needs one per good).
- **Fixed ports** (`PORTS`, as if facing East; turning turns them, Retooling can't move them, refused in `setOut`/`setIn`): the **Arc foundry** (`arcfoundry`, $40M) takes 12 iron ore, 6 copper ore and 4 coal in 4.5 s on its West column and gives 6 iron ingots, 8 copper ingots and 5 steel from its East column, slag every cycle from the bottom middle. The **Catalytic reactor** (`reactor`, $80M, inputs 55%+) takes 6 wire, 3 glass and 1 gold ingot in 5.2 s, plus a catalyst on its top-left edge, and gives 3 circuits and 1 chip; 9 in 10 catalysts come back out of its top-right edge (`cat: 0.9`, `c.ca` counts the share, `c.cq` holds the ones going out) to be looped back by belt. The **Scrap digester** (`digester`, $60M) takes 12 slag and 6 scrap in 2 s on four assignable ports and gives 3 iron ore, 2 copper ore, 1 gold ore and 1 rare earth from four. Several products (`outs`) queue by good (`c.po`) and each leaves from its own port; it stops when any product's queue holds two cycles' worth. `makes` reads `outs[out]`.
- **Demonstrably better** (the user's bar, as a test): the Arc foundry's products are worth 1.29× what smelters, crucibles and converters make from the same ore; the reactor's 1.33× an etcher and chip fab on the same inputs. The digester turns waste worth almost nothing into ore.
- **The catalyst** is a new good (`catalyst`, a pellet, worth 6), bought by purchaser ($2M, opened by Catalysis). It is built as a recipe property (`cat`), so later machines can use it.
- **The heat core** (`heatcore`, 2×2, $20M) is a burner: flux, one every 5 s, holds 4, reach 4 from each of its four tiles (two tiles round its footprint; `coverOf` now reaches from every tile of a big burner). While it burns, machines in reach run 1.5× as fast, sellers there pay 80% and labs (and lab halls and research centers) study at 70% (`HEAT`, `heated`). It makes 4 smog a second where pollution is on. One to a room, two after Twin cores (`heatCap`; `place`, `move` and `stamp` refuse more). Floor marks: an orange flame top left on a boosted machine, three orange-red wavy lines bottom left on a dulled seller or lab, and an orange reach tint while it is selected; the inspector says what it does and, on a building in its heat, what that building gains or loses.
- **Research**: Heat cores (60M RP, after Fluxing and Precision, clue 5,000 flux made), Arc foundries (150M, after Titanium and Beams, 20,000 steel made), Catalysis (250M, after Arc foundries and Orbital, 200 chips studied), Scrap digesters (350M, after Arc foundries and Recycling, 100,000 slag made), Twin cores (500M, after Heat cores and Arc foundries, 5M goods made).
- **Names and art in every look**, Chinese for Foundry Floor and Harvest Home, and a true fact for the catalyst in the three teaching looks (root trainers, the long-spined sea urchin, CNO nuclei).
- **Pacing.** The model leaves the Megaworks research until every room is bought and doesn't build them, so it counts their cost but not what they give. Rooms at 0.0, 0.0, 1.6, 3.6, 9.6, 17.6, 30.0 days (was 29.8 for the last); everything at 42.6 days (was 39.6). The user chose to ignore the month ceiling this late, so the test's bound is now 45 days.

### Purchaser boosters (added 2026-12-13)

The user's ask: a mid-game building that speeds every purchaser in the 8 tiles round it, a late upgrade that reaches one tile further and adds more, tunable, eating waste or flux. Their answers: tier 1 is the 3×3, tier 2 the 5×5 (2026-12-14: the user made the office a 5×5 too, so both reach the same square and the hub is stronger only); boosts stack additively, never compounding; a boosted purchaser shows the staffer's green plus; flux counts for more than waste because it is made on purpose.

- **Buildings** (`BOOSTERS`, both burners in `BURNERS`, 1×1): the **dispatch office** (`booster`, $8,000, reach 4: the 5×5) adds 25% to a purchaser's speed, up to 50% at `TUNE.max`; the **logistics hub** (`booster2`, $3M, reach 4: the 5×5) adds 50%, up to 75% at level 9 and 100% at level 10 (`peak`). `boostOf` gives a kind's boost with its tuning.
- **Fuel** (`BOOST_FUEL`): a load is `every` (10) seconds; slag and scrap are a third of a load each, in any mix, flux two loads. Each holds 6 goods (`fq`, as the depot's), burning one at a time (`fi`, `fuelTime`).
- **Stacking**: `sim.boosts = coverOf(s, BOOST_KINDS)`; a purchaser's rate is multiplied by `1 + boostSum` over the burning boosters reaching it.
- **Tuning** is by kind, as scrubbers' are, open with the kind (`kindTunable`), priced like scrubber tuning (`TUNE.scrub`).
- **Research**: Dispatching (30,000 RP, after Recycling and Motors, clue 300 scrap made), Logistics hubs (60M RP, after Dispatching, Robotics and Fluxing, clue 3,000 flux made). Not a pressure.
- **UI**: the plant menu lists both; the inspector shows reach, boost, fuel and the Tune button; a purchaser in reach says how much faster it buys, or that its booster is out of fuel, and carries the green plus.
- **Pacing.** The model leaves booster research until every room is bought and never builds one, so its times stay an upper bound (unchanged: rooms at 0.0, 0.0, 1.6, 3.6, 9.6, 17.6, 30.0 days; everything at 42.6).
- **Belts.** A purchaser at base buys about 1 good a second and a belt carries about 2.4, so two hubs and an office on one maxed purchaser (+250%) outrun a belt: boosted purchasers want to feed their machine directly.

### Waste depots, and staff and charters for them and the heat core (added 2026-12-13)

The user's ask: a 1×1 **waste depot** that sucks up the slag and scrap in a 5×5 radius, the machines' waste arrows marked blue when their waste goes to it, an inspector that shows its range and the machines it serves, staff that change its range and charter clauses that add or subtract from it, one mixed belt out chosen with Retooling, unlocked around the Foundry; an upgraded 2×2 **sanitation depot** with a 10×10 range that can send a mixed belt out of any side. And for the heat core: staff that change its range and power, and charter clauses that add or subtract from them.

- **Buildings** (`DUMPS`, not burners): the waste depot (`wastedepot`, $10M, holds 12, dumps 2 a second) and the sanitation depot (`sanitation`, 2×2 in `FOOT`, $250M, holds 40, dumps 8 a second). Reach in rings round every tile of theirs (`RINGS`: 2 and 4, so the 5×5 and the 10×10). `sim.dumps = coverOf(s, DUMP_KINDS, mods)`.
- **Sweeping.** When a machine's byproduct is slag or scrap and a depot reaches it with room, the byproduct goes straight into the depot (`sweep` in the sim) instead of out of the waste side. Full depots take nothing, and waste leaves by the waste side as before: back-pressure stays visible. Belts can bring waste too (any side but its outlet). Megaworks' fixed waste ports are swept the same way.
- **Out.** By default a depot dumps its waste at its rate, as smog like waste sold (`SMOG.dump`) where Pollution is on. With Retooling (`setDump`, paid once like any retool) it sends it all out of one side instead (`c.oe`: a side for the 1×1, an outside edge for the 2×2), one mixed belt at belt speed, and stops dumping. Side −1 dumps again.
- **Reach and power.** `ringOf`: base ring + the building's whole-number staff `reach` stat + one ring by the sign of the charter's `span` clause, never under 1. Heat cores use the same (ring 2). `heatPower`: `1 + (HEAT.speed − 1) × max(0.1, 1 + staff heat + charter heat)`; a machine in reach of several takes the strongest (`heatAt`). Sellers' and labs' penalties are unchanged.
- **Staff.** Perks: Sweeper (`reach:wastedepot`, both sizes), Ductman (`reach:heatcore`), Stoker (`heat:heatcore`). Reach perks and flaws are whole rings, at least one (`wholeReach`); caps ±2 rings, heat +100% / −90%. Flaws from prestige 1: Litterer, Draughty, Damper. Rolled only once their building is unlocked.
- **Charters.** `span` clauses on waste depots and on heat cores (a ring more or less), and `heat` on heat cores (stronger or weaker). The scrubbers' `reach` clause now counts only for scrubbers.
- **Research**: Sweeping (5M RP, after Fluxing and Assembly, clue 20,000 slag made, needs the Foundry), Sanitation (150M RP, after Sweeping and Titanium, clue 200,000 scrap made, needs the Hangar).
- **UI**: plant menu; a machine's waste arrow turns blue while a depot takes its waste; selecting a depot shades its reach blue and frames the machines it serves; the inspector gives reach, how many machines, what it holds and where the waste goes, with the outlet picker (four arrows on the 1×1, the edge map on the 2×2). Names and art in all five looks, Chinese for Foundry Floor and Harvest Home.
- **Pacing.** The model leaves the depot research until every room is bought and never builds one: times unchanged (everything at 42.6 days).

### Plan: prestige 6 and beyond

Each is an entry in `LEVELS` with its own `mech` id, built from the hooks the first five mechanics use, and each keeps the game's rules: no timers, no fail state, no market prices or seller limits, and facts rather than answers in the interface.

| Hook | Used by | Used next by |
|---|---|---|
| `LEVELS` entry: name, teaser, description | Purity, Pollution | every level |
| `mech` on research, milestones, upgrades and buildings | Assaying, Better suppliers, the washer, six purity milestones; Scrubbing, Catalysts, Tall stacks, three milestones, the scrubber | every level |
| `reqs`: prerequisites from a mechanic not in play are replaced by their own | Circuits without Assaying | any research a later mechanic inserts |
| `mech(s, id)` checks in the simulation | purity's worth, minimums and purchases; smog and the levy; brownout; wear; rust | charters |
| A factory-wide reading worked out at the start of each tick | smog → levy on sales; power → voltage | |
| A burner (`BURNERS`): a good fed from any side, burned to do a job, maybe for the tiles in reach | scrubber (flux), generator (coal), depot (gears) | |
| Bonus kinds in `bonuses()` | smog, air, power, gen, wear | charters |
| Choices made at prestige time, kept in the new state | the staff who come along | charters |
| Staff perks with a `mech`, rolled only while it is in play, and whole-room perks (`mods.room`) | Assayer, Refiner, Grader; Steward, Air warden; Electrician, Grid boss; Mechanic, Crew boss; Greaser, Line boss | each new mechanic |
| Pacing model: a per-good cost on each line, and gains judged after it | smog and kW per good; the levy, plants, depots and rust | charters |
| An entry in `OVERLAYS`: a figure per building, a row in the Loads menu | Smog, Power, Wear, Rust | |

Everything a mechanic does lives in the simulation, so the projection, away pay, warp and the dev skip follow it with no extra work. One constraint follows: the projection measures about five minutes, so any slow build-up must settle within minutes (as wear does), or the measured rate will not match a long absence.

1. **Charters (prestige 6).** Built: see "Charters, the sixth pressure" above. Instead of three named charters picked once at the start, charters are drawn at random from clauses, renewed every 3 hours (2–6 with research), with a penalty if not renewed in time.
2. **Beyond.** Levels past the last mechanic keep adding 10% speed and a staff place (up to 6). New mechanics append to `LEVELS`; their order is the only thing that numbers them, so they can be reordered without touching their code, as purity and pollution were.

### Vents, the seventh pressure (added after the Megaworks)

Prestige 7 brings a seventh pressure, picked like the others (3 stars: income x0.78 on day 20 alone at prestige 1, the hardest).
- Every room has `ventsFor(r)` vents: one per 45 floor tiles, at least 2 (Garage 2 … Hidden room 12). They are fixed cells
  (`{ t: 'vent' }`, `isFixed`), placed by `placeVents` from the run's own random numbers when the room comes: on free floor,
  two tiles or more from the room's edge, never touching another vent, with every side reachable. They count as built
  on for Wall to wall. A save keeps them; a save whose run has vents off drops them.
- A fresh run's Garage always gets the same two vents (`ventStart`, the user's call: start easy): (3, 2) under the
  starter line's smelter, with free pipes at (1, 2) and (2, 2) along the row, which also feed a pressure's demo line
  below, and (5, 2) under its seller, free in every mix of pressures (the demo lines fill most of the rest); a pipe at
  (4, 2) joins them into a header. They go in before the free coal purchaser; the Garage then has its `ventsFor` (2), so
  none fall at random there. Other rooms' vents fall at random.
- A machine right beside a vent, with no pipe, takes from that vent's own budget: the vent is the header of its network.
- `pipe` is a 1×1 building ($50, doubling each room on, in the Plant menu, drag to lay). Pipes and vents joined side to
  side make a network. Every machine (not purchasers: the user's call) with a tile beside one of a network's tiles draws
  `drawOf(t)` from it, working or not. Steam flows as pressure (`steamOf`), the user's model:
  - A network's **header** is its vents and every tile on a shortest path between two of them: one pool giving
    `vents × 20 × (1 + steam bonus) − (header pipes) × 0.05 × (1 − fade bonus)` (two vents one apart: 40 − 0.05).
  - From the header, steam flows out along shortest paths (a BFS from the header). Each pipe tile fades 0.05 as steam
    enters it (`VENT.leak`); where a line forks, the header included, what is left splits evenly among the branches.
  - A tile's pressure goes first to the machines beside it (pro rata if short), then to any condenser beside it, which
    takes all the rest; what is left goes on. So machines nearest the vents take first and the end of a line starves.
  - A machine touching several tiles asks each in proportion to what it carries with nothing drawn (8 and 4: two parts
    to one), across networks too. Its speed is the share of its draw it gets, never below 0.1 (`VENT.crawl`); one on no
    network runs at 0.1. A network's `D` and `got` count only the parts asked of it and given by it.
  The sim recomputes it on every floor change and once a second, and multiplies machine speed by it. The pacing model
  uses `steamSpeed(S, D)` = 1 while D ≤ S, else S/D + 0.1 × (1 − S/D): the first served in full, the rest crawling.
- Research: Steam traps (pipes leak half), Superheating and Supercritical steam (+25% each), Condensers (3M RP, after
  Supercritical steam, clue 300 motors studied).
- **Condensers** (`condenser`, 2×1, $400K, no ports): each takes whatever pressure reaches the tiles it touches after
  their machines (`took`), so one belongs at a line's end; one mid-line takes all and starves what lies past it. They
  pay `took × condenseValue` a second, where `condenseValue(rate, drawn, given) = 0.3 × rate / max(1, drawn, given)`:
  `rate` is the factory's income over about the last minute, condensers left out (seeded from the ledger), `drawn` all
  machines' draw and `given` all vents' supply. A unit of steam so pays about 0.3 of what it earns in a machine: worth
  catching, never worth more than building machines on it.
- **Staff**: the Pipefitter perk (`steam:machine`, ×1.5, weight 7) cuts what machines in reach draw (`CAPS.steam` 0.6);
  the Leaky flaw (`leak:pipe`, ×3, weight 5) makes pipes in reach leak more, at most triple (`FLOOR.leak` −2). Pipes
  are a staff type of their own in the Types view.
- **Charter clauses** (all, Vents on): `steam` (vents give more or less, never below a tenth) and `leak` (pipes leak less
  or more).
- **Achievements**: Full head of steam (a room's 12+ machines all at full speed for 300 s, `s.puff`, +10% steam), Short
  runs (6+ machines at full speed with fewer than 6 pipes in the room, +3% speed), One main (every vent of a room with
  3+ on one network, −10% leaks).
- **The Steam view**, on a button of its own beside Loads (the user's call; `own` keeps it out of the Loads cycle and
  picker), shown in runs with Vents: each network tinted its own colour (`NET_INKS`), machines and condensers on it a
  lighter wash, machines on none red; each machine badged with the steam it takes of what it draws (`1.5/2`, `want` and
  `got` from steamOf: blue in full, yellow short, red at the crawl); the button's figure is the room's average machine
  speed on steam; each pipe badged with the steam it carries and a small blue arrow (`A.steamArrow`) on each tile's
  edge toward each tile it feeds; the legend lists each
  network's supply, demand and share given, and a tap shows only that network.
- The pacing model plays as if every room's vents were joined for free, with a fifth of a pipe tile for every tile of
  line; real floors, where the vents fell, do worse.

## Pressure balance pass (2026-12-13)

From docs/balance/2026-12-13-pressures, at the user's request. Measured on the model and on a real prestige 0 floor, each pressure alone at prestige 1: pollution and power came out ahead of no pressures (their milestones outweighed their cost), wear's depots cost more floor than they saved, and rust was solved by one cheap research.

- **Power:** mains 0.2 → 0.15 kW a tile; Lights on +5% → +2% value, Sunny side +3% → +1% speed, Surplus +5% → +2% speed. 2 stars → 1.
- **Pollution:** Blue skies +5% → +2% value, Net zero +5% → +2% speed. Still 1 star.
- **Wear:** depots reach 12 tiles (was 8), 24 with Field crews (was 12); a fully worn machine runs 30% slower (was 25%). Depots are now the better choice in the model. 3 stars → 2.
- **Rust:** a point every 2 belt tiles (was 3); Coated belts 1M RP (was 60K). Compact layouts lose about nothing, 6-tile hops between stages about 14%.
- **Purity:** no number changed. Recycled goods and byproducts come out dirtier and jam machines with a minimum, which breaks prestige 0 layouts that recycle: the sandbox and start-over confirmations say so when purity is about to be on, and so does pasting a blueprint with a recycler, crusher or byproduct machine in a purity run.
- **Pacing model:** stars come from money earned in the first 20 days (`--every`), not income on day 20, which swung ±10%; depots are modelled one per 12 tiles (24 with Field crews); the model now goes after Red Lining, Surplus, Crew chief and Overhaul, so power and wear runs finish. Each pressure alone, earned against none: purity ×1.04, pollution ×1.14, power ×1.02, wear ×0.90, rust ×1.02, charters ×0.94; everything at 34.6, 31.6, 32.6, 34.6, 32.6 and 33.6 days (none: 32.6). Prestige 0 unchanged at 39.6 days.

### Crates (added 2026-12-14)

The user wanted to reward active play, like the golden cookie in Cookie Clicker, and to liven up the long wait after the Foundry. They asked for random and frequent crates, stacking, Overtime with up to 8 hours banked, crates from the Mill, and achievements that give +2% per crate.

- **When** (`CRATE`, `crateTick`): with the Mill owned (`crateOpen`), a crate comes up after 60 s of play, then every 2 to 6 minutes of game time. Nothing comes up during time away. One waiting (`s.box.up`) lands on a random floor tile in view, one tile in size, so it is harder to spot on a big floor (the user's choice: on the floor, under every menu). It fades in over 3 s, rattles now and then, and fades out over the last 3 s of 15 (`syncCrate`). It stays on its tile in its room, so it keeps fading while you look at another room. It never lands under anything open over the floor (the build bar, the inspector, the tutorial card, the legend). Its time stands still, and it hides, while the game is paused, anything opened later covers its tile (a screen, the build bar, Build/Inspect in Modals), a modal is open, or Menu → Settings → Crates is off. Then it goes (`missCrate`). Tap it to open it (`openCrate`). A crate never holds research while labs make none, nor money while the floor earns none (`crateKinds`).
- **What** (odds 30/25/15/15/15): **Windfall**, 1 + 9u³ minutes (u even in 0–1, so 3¼ on average, 10 at most) of the measured income (`ui.proj`, wages taken off), counted as earned; **Eureka**, the same of research; **Rush**, sellers pay ×3 for 60–90 s; **Spark**, labs give ×3 for 60–90 s; **Overtime**, 15–60 min of warp, banked up to 8 h even past the Night shift cap (`warpHold`). Overtime isn't offered with 8 h banked (`crateKinds`). Boost time runs in game time.
- **Stacking**: a Windfall opened during a Rush pays ×3, and so does a Eureka during a Spark; a second Rush or Spark adds its time, up to 10 min. The measured rate leaves boosts out (`projector` clears them), so the HUD rate and Windfall's base stay the floor's own; a badge at the right end of the rooms bar shows the time left, beside the warp button.
- **Achievements** `crates_20`, `_100`, `_400`, `_1000`: open that many this run; each makes Windfall, Eureka, Rush and Spark 2% bigger (`bonus.crate`), never Overtime. Each look names crates in its own way (`term.crate`: crate 📦, four-leaf clover 🍀, acorn 🌰, pearl 🦪, shooting star 🌠).
- **Golden crates** (the user: "very rare as they are a significant boost"): a crate comes up golden 1 time in 40 (`CRATE.gold`, rolled when it comes up, `s.box.gold`). It looks gold (`#crate.gold`). Windfall and Eureka pay ×7 (and still ×3 or ×7 more in a Rush or Spark); a golden Rush or Spark makes ×7, not ×3, on its own clock (`grush`, `gspark`; `crateBoost` takes the bigger); golden Overtime banks 2–4 h, still up to 8 h. Achievement `golden`: open 5 golden crates; it raises the chance by 10% of itself, 1 in 40 to about 1 in 36 (`bonus.gold`).
- **Saves**: `s.box` holds { n, wait, up, rush, spark, gold, g, grush, gspark }; older saves start with none opened, and none golden. Banking time away and loading never cut warp that Overtime banked past the cap.
- **Pacing**: the model opens 90% of crates and takes the average one's money and research (Overtime unspent), about a third more while playing. Its stand-in machines now go to rooms, not plots, and it buys no plot before the Hangar (with more money it bought one just short of the Hangar and lost a session). `until` now stops at the event, not at the end of the session. Rooms at 0, 0, 1.0, 3.0, 7.6, 15.0, 29.6 days (main: 0, 0, 1.6, 3.6, 9.8, 17.0, 30.0) with the Yard at $40B; everything at 40.1 days (main 41.8). The Hangar at 3.0, 2.0, 1.8, 2.6, 2.6, 2.6, 2.6, 2.8 days at prestige 0 to 7. Golden crates add about 15% to the average crate: rooms at 0, 0, 1.0, 3.0, 7.6, 14.8, 26.8 days, everything at 37.8 days, the `golden` achievement at about 4 days. With them, vents alone at prestige 1 misses a session by minutes and lands in the first run's (72 h), so that test allows ≤ 1. Prestige 2 now makes the Hangar a session sooner than prestige 3, so the balance test allows one level 1.5× the one before (was 1.3×).

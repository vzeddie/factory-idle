# Expansion: complicated, powerful machines

> **Reopened on 2026-12-03** (parked earlier the same day, "core mechanics first"). The user: "Since now we have togglable pressures, lets open Charters and Megastructures back up. I know there are a few decisions to make so in their work packages, ensure the agent asks me clarifying questions about those pressures and how they work." **The agent asks the questions in "Questions to ask first" below before writing any code.**
>
> **Decided 2026-12-03 (the user): "Megaworks is a straight expansion of the entire game outside of prestige."** It is not a pressure and not a prestige level: no `LEVELS` entry, no switch, no stars, no `mech` gate, no dormant staff perks. Its machines, research and goods are part of the game in every run at every prestige, and in every build. (The prestige 7 placement in the old text below is dropped.)

Ideas for a later prestige level, kept for later. Nothing here is built.

## Where it sits (agreed 2026-12-02: prestige 7, after Charters; reopened 2026-12-03: with pressures the order only matters if the answers to question 1 below make it so)

- Levels 1–5 are built: purity, pollution, power, wear, rust.
- **Prestige 6 is Charters**, already planned in the spec ("Plan: prestige 6 and beyond"): at each fresh start from prestige 6 on, the last confirmation screen offers three charters and the player picks one for the run. A charter is a trade-off that makes the run play differently, e.g. "Electronics sell for 50% more, but smelting runs 20% slower", or "Belts run 25% faster, but every machine draws 20% more power". It lives in the save and works through the existing bonus code (`bonuses()`, `saleValue`, `craftRate`). Cheap to build: no new buildings or art beyond names.
- **The expansion is prestige 7.** The order lives only in `LEVELS`, so it can still move.
- Working name for the level: **Megaworks**. Teaser: "Bigger than anything you've built."

## Questions to ask first (work package 9)

**Do not write engine code until the user has answered these.** Ask with the question tool, at most four a batch, the options below as choices with the recommended one first; write the answers under "Decided" at the end of this file. Already decided: Megaworks is an expansion of the whole game, outside prestige (see the top of this file). Pressures still touch it in the usual way: a machine's power draw, smog, wear and rust apply only in runs where those pressures are on, through the existing `mech()` checks in the simulation, with no `mech` on the machines themselves.

**1. Where does it open?** It sits after the current end of the game.
- (a) **A research chain after the last current research,** needing the last room, available in every run. *(Recommended: nothing new to learn at the start.)*
- (b) Behind a milestone, such as Wall to wall or Mastery.
- (c) A new room that arrives with the expansion; the machines are built there.

**2. How long is the game now?** Today a whole game at prestige 0 fits 24–40 model days (`tools/pacing.js`), and prestige speed shortens later runs.
- (a) **The expansion extends the game:** the model's whole-game band grows (say to ~40–60 days for everything) and the base game's own band stays where it is. *(Recommended: it is an expansion; the old part isn't to be slowed.)*
- (b) It fits inside the band by shifting later research earlier.
Ask the user for the new band's top end, with (a).

**3. Which machines?** Big machines "have enough space for multiple outputs. I guess that's the expansion idea" (the user, 2026-12-03). Which of the six below now: Arc foundry (3 outputs), Catalytic reactor (a catalyst loop), Heat core (a booster), Programmable assembler, Scrap digester, Megaproject (a staged goal). *(Recommended first set: Arc foundry, Catalytic reactor, Heat core.)*

**4. How do big machines relate to Retooling II?** Package 12 lets the player choose sides of big machines (`outTile`, `portAt`). (a) Megaworks machines have *fixed* sides: part of the puzzle. *(Recommended.)* (b) They can be retooled like any big machine.

Second batch:

**5. Where do they go?** The late rooms are already full. (a) No new room: they compete for floor. (b) A new room sized for big machines. (If 1 is (c), already answered.)
**6. Power and smog numbers.** Offer heavy defaults (about 5× a smelter's draw for 6× its output) and ask lighter or heavier.
**7. Extras that come with an expansion:** new milestones (no `mech`) and a staff perk or two for big machines? And a tutorial topic when the first one opens (the rule for prestige mechanics doesn't bind an expansion, but a first-machine tip helps). *(Recommended: milestones and a tutorial topic yes, staff perks no.)*
**8. Names.** Offer the name sheet for every look (tables below) and have the user approve it first. The bare build (package 16) takes the first look's column and needs nothing special.

## Rules it has to keep

These come from earlier decisions; every idea below is checked against them.

- No timers, no fail state, no market prices or seller limits.
- Facts on screen, not answers: no "you need N of X" hints, even for these.
- Ratios messy past the Garage: each recipe needs 7+ machines to balance within 2%.
- Backed-up, visible problems by default; forgiving behaviour only as an opt-in.
- Nothing on the floor is drawn or named as a whole building.
- Every name in every look (9 by then). Big sprites go through `double()` so they aren't low resolution.
- Anything slow must settle within minutes, or the projection and away pay won't match.

## What "complicated but powerful" means here

Each machine is worth **3–6× its footprint** in ordinary machines, so a player who gets one running well clearly comes out ahead. What makes them hard:

- **Big footprints** (2×3 up to 4×4) with **fixed sides** for each input and output, so they don't fit an existing layout; you build around them.
- **Mixed inputs in awkward ratios** on one belt (like the steel converter, but 3–4 goods).
- **Several outputs** on different sides, each needing a home or it backs up.
- **Loops**: something comes back out and must be routed back in.
- **Interactions with the prestige mechanics**: each draws heavy power, makes smog, wears fast or rusts its feed lines, so they also stress everything the earlier levels taught.

## The machines

### 1. Arc foundry (3×3) — the mega-smelter

(The user, 2026-12-03: big machines "have enough space for multiple outputs. I guess that's the expansion idea." This is where several outputs live; ordinary machines keep one.)

Takes iron ore, copper ore and coal on **one mixed belt** in a 5 : 3 : 2 ratio. Makes iron ingots, copper ingots and steel, each out of its own side, at about 6× a smelter's rate for its 9 tiles. Slag out of the fourth side.
**Hard because:** feeding an exact three-ore mix, and three outputs that all must flow. **Powerful because:** replaces ~20 tiles of smelters, converters and belts.

| Foundry Floor | Star Foundry | Arcane Works | Harvest Home | Greenwood |
|---|---|---|---|---|
| Arc foundry | Fusion torch | Dragon crucible | Steam thresher | Mist propagator |

### 2. Catalytic reactor (2×3) — the loop

Makes chips and circuits at 3× the rate of their machines, but each cycle also takes one **catalyst**, a new good, and gives 9 in 10 back out of a separate side. The player buys or makes a starting stock and routes the catalyst back round, topping up the loss.
**Hard because:** a closed loop: if the return line backs up, the reactor stops. **Powerful because:** the best value-per-tile in the game for its tier.

| | Foundry Floor | Star Foundry | Arcane Works | Harvest Home | Greenwood |
|---|---|---|---|---|---|
| Machine | Catalytic reactor | Quantum lattice | Athanor | Sourdough crock | Mycorrhizal bed |
| Catalyst | Platinum catalyst | Exotic matter | Philosopher's stone | Sourdough starter | Fungal inoculant |

Harvest Home's sourdough starter and Greenwood's mycorrhizal fungi are real things you keep some of and feed back, so the loop is true to life (Greenwood gets a fact; the 3× is a red "Game licence" note).

### 3. Heat core (2×2) — the booster

Makes nothing. Fed a fixed mix of slag, coal and flux on one belt, it speeds up every machine within 2 tiles by 50% (the strongest core in reach counts, they don't stack). Unfed, the bonus fades to nothing — no penalty beyond losing it. Makes heavy smog at prestige 2+.
**Hard because:** turns waste into a feed you have to balance, and placing it means designing a cluster around it. **Powerful because:** +50% on up to ~10 machines.

| Foundry Floor | Star Foundry | Arcane Works | Harvest Home | Greenwood |
|---|---|---|---|---|
| Heat core | Fusion heart | Phoenix hearth | Great oven | Hotbed |

Greenwood's hotbed is real (a bed of rotting manure that warms seedlings, used in Victorian kitchen gardens).

### 4. Programmable assembler (3×3) — the flexible one

You pick any assembly-tier recipe in its inspector. It runs that recipe 2.5× faster than the dedicated machine, takes every input on one mixed belt, and uses one dossier as "instructions" every 50 cycles. Changing the recipe empties it.
**Hard because:** a mixed belt of 3–4 goods in exact amounts plus a dossier line. **Powerful because:** one machine instead of a dozen, and it can switch when the factory's needs change.

| Foundry Floor | Star Foundry | Arcane Works | Harvest Home | Greenwood |
|---|---|---|---|---|
| Programmable assembler | Fabricator AI | Clockwork homunculus | Head cook's table | Tissue culture bench |

Tissue culture (micropropagation) really does clone plants quickly; good fact material.

### 5. Scrap digester (2×3) — closing the loop

Takes slag, scrap and any byproduct on one belt and gives back raw ores in fixed proportions (mostly iron and copper, a little gold and rare earth). Pairs with 2026-12-02-RAW_GOODS_SALES.md: once raw goods sell for little, turning waste back into feed is the only way to get value from it.
**Hard because:** its outputs are a mix you then have to sort. **Powerful because:** cuts purchaser costs late, where rare-earth and titanium purchasers cost $500K+.

| Foundry Floor | Star Foundry | Arcane Works | Harvest Home | Greenwood |
|---|---|---|---|---|
| Scrap digester | Matter recompiler | Unmaking cauldron | Stock pot | Wormery |

(Not "Reclaimer": Star Foundry already uses that for the recycler.)

### 6. Megaproject (4×4, one per factory) — the long goal

A huge build that takes deliveries in stages: e.g. 5,000 robots, then 2,000 satellites, then 500 rockets. Each finished stage gives a permanent bonus **for the run** (+10% value, +1 staff reach, …). No timer: it fills as fast as you feed it. Shows its stage and how much is left as a fact.
**Hard because:** it eats the whole factory's top output for days. **Powerful because:** the bonuses compound with everything.

| Foundry Floor | Star Foundry | Arcane Works | Harvest Home | Greenwood |
|---|---|---|---|---|
| Skyhook | Dyson segment | World-tree seed | Great maypole | Seed bank freezer |

## Rough plan if you go ahead

1. Pick which of the six (I'd start with **Arc foundry, Catalytic reactor and Heat core**: three different kinds of hard).
2. Engine: no new level (Megaworks is outside prestige): machines, research and goods in the ordinary tables; machines use existing hooks (`isBig`/`footSize` for footprints, `mixed` for one-belt inputs, `makes` for several outputs, `BURNERS` for the heat core, reach for its bonus). The catalyst loop and the programmable recipe are the only truly new code.
3. Pacing: `node tools/pacing.js` (the whole-game band as decided in question 2) and `--prestige N` with the model taught to build them; each should pay back in the band the spec sets for its era.
4. Names in all looks, art (big sprites, animated), a name sheet for your review first.
5. Maybe a new room sized for big machines, since the late rooms are already full by then. Optional.

Big: roughly the size of the pollution or power levels each, plus art for 9 looks.

## Tasks (work package 9, after Charters; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the user the questions above, record the answers under "Decided"; pick which machines (suggested: Arc foundry, Catalytic reactor, Heat core).
- [x] Name sheet for those machines and any new goods (the catalyst) in every look; user review.
- [x] Engine: no `LEVELS` entry and no `mech` (the expansion is outside prestige); machines using `isBig`/`footSize`, `mixed`, `makes`, `BURNERS`; new code for the catalyst loop (and programmable recipe if chosen); research and milestones in the ordinary tables.
- [ ] Pacing model taught to build them (for now it researches them after the last room and leaves them unbuilt; the whole-game band is 45 days).
- [x] Art for every look (big, animated, through `double()`).
- [x] Spec section, README, tests.

## Decided

Recorded 2026-12-13 from the conversation with the user.

- **Machines:** the heat core, the Arc foundry, the Catalytic reactor and the Scrap digester. The programmable assembler and odd footprints (L, T) are left for later: odd shapes only if they beat regular buildings. The Megaproject is dropped (too like Charters). New rooms are tabled: late rooms cost too much.
- **Heat core:** 2×2, burns flux, machines within 2 tiles of it run 50% faster; labs and sellers in its heat do worse (sellers pay 20% less, labs study 30% slower: first guesses). The marks must be obvious: an orange flame top left on boosted machines, an orange-red heat shimmer bottom left on dulled labs and sellers, beside the staff plus and minus. One per room; a research raises it to two.
- **One good to a port:** any machine bigger than 6 tiles takes specific belts, one good per input port, configurable, never mixed. 2×2s keep mixed belts. The goods are set in the Retooling edge-map UI (item chips instead of arrows), free and with no research. (The user had been feeding the Drone hangar and Analytics lab mixed belts on every edge; the rule starts at the 3×3s.)
- **Arc foundry:** its inputs are in fixed places, so turning it moves them and it can't be retooled; which input takes which ore is the player's choice, as is which output gives which product. Slag always leaves from the bottom-middle tile. It must be demonstrably better than separate iron, copper and steel chains.
- **Scrap digester:** it needs lots of waste for its ores, since waste is plentiful.
- **Catalyst:** a catalyst goes in each cycle and 9 in 10 come back out of their own port to loop round; built as a recipe property so other machines can use it later. Bought by purchaser.
- **Pacing:** ignore the month ceiling this late in the game.
- **Later idea (not built):** a pressure where each room has random charge stations and the player wires power from them to machines with a budget per station. Before that, the user chose a different new pressure, Vents (steam vents, pipes on floor tiles), to design next.

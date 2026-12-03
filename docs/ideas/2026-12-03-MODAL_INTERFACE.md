# Modals: a roomier way to build and inspect (work package 22)

The user's idea (2026-12-03): "Compact or Modals - currently compact. Modals are if you click on build you open up a whole modal like Journal and Menu does which lists out the items. And when you hold down the button for a build item, it opens up another pop-up on top of that which shows the info tooltips information but larger. Replaces the bottom bar with Inspect, Move, Delete, Belt, and Build. And inspecting a node opens up a modal. Especially useful for things like belts or large machines where you want to mess with inputs and output routing." **Agreed 2026-12-03**; the user's answers are under "Decided". **Built** (2026-12-03): see the spec's "Modals interface" section. **After package 21**, whose Accessibility sub-menu holds the switch.

## The switch

Menu → Accessibility → **Interface: Compact / Modals**. Compact is today's interface and stays the default. A device setting (`localStorage`).

## Modals mode

- **Bottom bar**: five big buttons, **Inspect, Move, Delete, Belt, Build** (the tools in the look's words). Belt is the belt tool as today (drag to lay); Inspect, Move and Delete are today's tools.
- **Build** opens a full modal like the Journal and Menu: every building you can build, in groups (the build bar's own grouping), each with its art, name and price, greyed when you can't afford it. Tap one to pick it and close the modal; then tap the floor to place, as now.
- **Hold a building** in that modal: a larger pop-up on top with what the build bar's tip says today, bigger (what it does, its recipe, power, rates), and "Pick".
- **Inspecting** a tile opens a modal instead of the side/bottom panel, with everything the inspector shows today, at a larger size: belts' sides, a machine's input, output and waste sides (Retooling I–III), a big machine's edges, splitters, sorters, purchasers' contracts, staff. Side pickers get a large diagram of the tile with tap targets on each side.
- Closing any modal returns to the floor with the same tool picked.
- **Wide screens** (#54 puts the panels in a column beside the floor): modals open over the floor there too; ask, question 2.

## Ask the user first

1. **The bottom bar in Modals mode**: exactly the five (Inspect, Move, Delete, Belt, Build) *(recommended)*, or keep any of today's other buttons (Loads overlay, room switch, speed) there.
2. **Wide screens**: (a) modals in Modals mode everywhere *(recommended: one behaviour per setting)*; (b) wide screens keep the side column even in Modals mode.
3. **The inspect modal and the floor**: (a) the modal covers the floor *(recommended, simplest)*; (b) a large sheet over the lower half, so the tile stays visible above it.

## Tasks (work package 22; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the questions above; record under "Decided".
- [x] The setting in Accessibility (package 21's sub-menu).
- [x] Bottom bar of five; Build modal with groups, prices, greying; hold for the large info pop-up.
- [x] Inspect modal reusing the inspector's content; large side pickers for belts, machines and big machines.
- [x] Coach cards (tutorials, package 11) point at the right buttons in both modes.
- [x] Playwright screenshots of both modes on a phone and a wide screen; `tools/skin-check.js` clean.
- [x] Spec, README.

## Decided

Asked 2026-12-03; the user's answers:

1. **Bottom bar**: exactly the five, Inspect, Move, Delete, Belt, Build. Nothing else in the bar in Modals mode.
2. **Wide screens**: modals in Modals mode everywhere; one behaviour per setting.
3. **Inspect modal**: covers the floor, like the Journal and Menu.

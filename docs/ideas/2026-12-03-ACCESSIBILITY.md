# Accessibility: text size, plain goods, calm animations (work package 21)

**Built** (2026-12-03): see the spec's "Accessibility" section.

The user's ideas (2026-12-03): "Accessibility options as a sub menu"; "Font size changer: small, normal, large"; "Minimal Nodes - default off but if switched on, simply sets up all nodes to be basic colors or patterns. Like a dull brown square instead of Iron Ore. Dull orange instead of Copper Ore"; "In the menu, allow a player to use the original 1x speed animations … Keep the same rates at the end but animation speed should be 1x"; "In any case, animation speed ups should cap at a certain point even if stats continue to rise." **Agreed 2026-12-03**; the open points were answered ("Decided", below). The compact/modals interface is its own package (22), which adds its switch to this sub-menu.

All settings here are **per device** (`localStorage`, like the arrows and warnings settings), not in the save.

## Menu → Accessibility

A sub-menu like Look. Move into it the settings that are about seeing the game: arrows on buildings and floor warnings (from package 1), and Menu side (wide screens). Add:

### Text size: small, normal, large

- A root scale (`--text` CSS variable) of 0.85 / 1 / 1.2 on top of the big-screen scaling from #55, so they multiply.
- Covers every panel, modal, toast, the HUD and the floor's canvas text (`g.font` in `src/ui.js`).
- Check at large on a 360-px-wide phone: no clipped buttons, the build bar still fits or scrolls.

### Plain goods (the user's "Minimal Nodes")

- Off by default. On: every good is drawn as a plain shape in a dull colour instead of its art, on belts, in machines, in icons and in tips. Brown square for iron ore, dull orange for copper ore, and so on.
- To keep goods apart without colour alone (colour-blind players), each good also gets a **pattern** (plain, stripes, dots, checks, cross) and the **shape shows its stage**: square for raw goods, circle for parts, diamond for assemblies, hexagon for the top products. A table in `art.js`, one entry per good, the same in every look.
- "Nodes" read as goods; buildings keep their art (ask, question 2).

### Calm animations

How it works today: goods move at their real speed. The belts' moving chevrons and the machines' flicker run at the game speed (1×, 2×, 4×…) **capped at 3×** (`ANIM_MAX` in `src/ui.js`), but they are **also** multiplied by Overclock, prestige speed and belt research (`beltSpeed` includes `clock()`), and that part has no cap. So a late prestige run at 4× can show chevrons racing at 3 × 3 × 1.5 ≈ 13×.

- **The cap the user asked for, always on:** the decoration speed (game speed × everything in `beltSpeed`) is capped as a whole, at `ANIM_MAX` times the base belt speed. Stats keep rising; the chevrons and flicker stop getting faster.
- **"Calm animations" setting (off by default):** decorations run at exactly the first-run speed (1×, no bonuses): belts' chevrons, machine flicker, coins, smoke and sparks.
- **Goods on belts can't be slowed honestly.** They are the factory: where a good is drawn is where it is, and jams are read from it. Drawing them slower than they move would put goods on the screen in the wrong place, and the throughput (goods a second) can't fit at a slower speed without drawing them closer together than they are. So calm mode slows everything else; goods keep their real speed. (If the user wants goods calmer too, the honest version is question 3 (b).)

## Ask the user first

1. **Text sizes**: 0.85 / 1 / 1.2 *(recommended)*, or bigger steps (0.8 / 1 / 1.35).
2. **Plain goods for buildings too?** (a) goods only *(recommended: buildings' shapes are how you tell machines apart)*; (b) buildings as plain labelled blocks as well.
3. **Goods in calm mode**: (a) real speed, decorations calm *(recommended)*; (b) when the game runs faster than 3×, draw only some of the goods on belts (every 2nd, 4th…), each standing for several, so the motion is calmer while positions stay true: more work, and a crowded belt looks emptier than it is.
4. **The always-on cap**: 3× the base (as `ANIM_MAX` is now) *(recommended)*, or another number.

## Tasks (work package 21; see 2026-12-02-AGENT_TASKS.md)

- [x] Ask the questions above; record under "Decided".
- [x] Menu → Accessibility sub-menu; move the existing seeing settings into it.
- [x] Text size: CSS scale, canvas text, phone check at large.
- [x] Plain goods: the shape/colour/pattern table, used by `A.item` and icons when on; every good covered (a test).
- [x] Animation: cap the whole decoration speed; calm mode; goods as decided.
- [x] Dictionary words for the new settings in every look; `tools/skin-check.js` screenshots at each text size and with plain goods.
- [x] Spec, README.

## Decided

Asked 2026-12-03; the user's answers:

1. **Text sizes**: 0.85 / 1 / 1.2.
2. **Plain goods for buildings too**: (b) yes. With the setting on, buildings are drawn as plain labelled blocks as well (a dull block in their footprint with a short label), goods as plain shapes.
3. **Goods in calm mode**: (b) when the goods on belts move faster than 3× their first-run speed, draw only every 2nd, 4th… good, each standing for several; positions stay true.
4. **The always-on cap**: 5× the base belt speed (`ANIM_MAX` becomes 5, and covers every speed-up, not only game speed).

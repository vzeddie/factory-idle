# The Badges Bin: a drawer of pins to play with (work package 19)

The user's idea (2026-12-03): "a button for Badges Bin that is simply a physics enabled bin of badges. You open it and a drawer comes out the top edge and enamel pins are inside. They jostle as you open the bin like real pins in a drawer would. You can touch a pin and move it around which moves all the pins around too. You can close the drawer by taking the drawer knob and pushing it back up. You retain pins of previously acquired achievements but they're greyed out pins. Literally just cosmetic and fun." **Agreed 2026-12-03.** Nothing here is built. **After package 18** (it draws package 18's pins).

## How it works

- **Menu → "Badges Bin"** (the word in each look via the dictionary; Living Reef already calls achievements "Badges").
- **Opening:** a drawer slides down from the top edge of the screen over the floor, with a little ease and overshoot; the pins inside slide with it and **jostle** (the drawer's motion pushes them, they bump and settle).
- **Pins inside:** every achievement pin earned this run (bright), every one earned in an earlier run (greyed, the user: "you retain pins of previously acquired achievements but they're greyed out"), and the prestige pins. Never-earned ones are not in the bin.
- **Touch:** drag a pin; it pushes the others. Flick and it slides and stops by friction. Pins are round-ish discs for the physics (their art can be any shape).
- **Closing:** drag the drawer's knob up past half way and let go: it slides shut. A tap outside does nothing (it's a toy, not a menu).
- **Purely cosmetic:** nothing is saved but, at most, the pins' last positions on the device (optional); nothing in the engine.

## Physics, small and our own

- No library (the game is one file; a physics engine would be most of the bin's size). Discs with position, velocity and radius; gravity toward the drawer floor *(the drawer is seen from above, so "gravity" is just the drawer's motion and friction; ask question 1)*; disc–disc and disc–wall collisions with restitution ~0.3 and friction; 4–8 sub-steps a frame. About 150–250 lines.
- A dragged pin follows the finger as a heavy body, so it shoves the rest.
- Runs only while the drawer is open; the floor's simulation keeps running underneath (the drawer covers the view, not the game).
- Up to ~100 pins at 60 fps on a phone: simple O(n²) collision is fine at that size; check on the slowest test device.
- Respects "reduce motion" (the OS setting) and the accessibility menu (package 21): no jostle on open, pins still draggable.

## Ask the user first

1. **View:** (a) from above, like looking into a real drawer: pins lie flat, the drawer's motion and the finger move them, friction stops them *(recommended)*; (b) from the front with gravity, pins piled at the bottom.
2. **Do pins keep their positions** between openings (saved on the device)? (a) yes *(recommended: it's satisfying to arrange them)*; (b) no, shaken fresh each time.
3. **Sound**: none today in the game; (a) none *(recommended)*; (b) a soft clink on bumps.

## Tasks (work package 19; see 2026-12-02-AGENT_TASKS.md)

- [ ] Ask the questions above; record under "Decided".
- [ ] Menu button and dictionary word in every look.
- [ ] Drawer: open (slide, overshoot, jostle), knob, close by dragging up.
- [ ] Physics: discs, collisions, friction, dragging; sub-steps; reduce motion.
- [ ] Pins from package 18: bright, greyed, prestige.
- [ ] A Playwright check: open, drag, close, no console errors, steady frame time with 100 pins.
- [ ] README note.

## Decided

(Filled in by the agent after asking.)

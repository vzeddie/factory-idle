# Clean floor: settings to hide port arrows and floor warnings

Covers two of the 2026-12-02 ideas. **Built** (work package 1).

## Today

- Every building draws arrowheads on its edges for inputs and outputs (`ports` / `port` in `src/art.js`), and each machine draws its product's icon in the middle.
- Warnings on the floor: the flashing clog mark (`A.warn`), the amber starved tag (`A.starve`), wrong goods and jams (`A.wrong`), purity rejects (`A.reject`), boost/flaw marks, the hand-set lock, and the red "!" on jammed rooms in the room bar.
- Settings already has one toggle in this style: "Goods held in machines" (`setHeld` in `menuBody`, stored per device in localStorage).

## Proposal

Two more toggles under Settings, same pattern (per device, not in the save, default On):

1. **Arrows on buildings** — On / Off. Off skips `ports()` and the big-machine `port()` calls in the floor draw. I read "input/output icons" as these arrows. If you also meant the product icon in the middle of each machine, that can be a third option ("Arrows and product icons"), but I'd keep the product icon: without it, machines in some looks are hard to tell apart.
2. **Warnings on the floor** — On / Off. Off skips warn, starve, wrong, reject, the lock mark and staff boost/flaw marks on the floor, and the room bar's red "!".

What stays even when warnings are off:
- The inspector still lists why a building is stopped (it's a fact, and you only see it when you tap).
- Overlays (Loads, Smog, Power…) still draw when you pick one; picking one is asking for figures.
- A small "warnings hidden" chip next to the pause button, so a player who forgets the setting knows why their factory looks fine while it isn't. Tapping it turns warnings back on.

## Pushback (mild)

The game leans on visible back-pressure and jams as the way players learn a layout is wrong (see "Mixed machines back up" and "Jams" in the spec). Hidden warnings make that silent. That's fine as an opt-in for screenshots and admiring the floor, which is why the defaults stay On and the reminder chip exists.

## Work

~30 lines in `src/ui.js` (two flags, two button rows, guards around the draw calls) and the chip. No engine or save change.

## Tasks (work package 1, see 2026-12-02-AGENT_TASKS.md)

- [x] Two per-device flags next to `ui.heldMeters` (localStorage keys `LOCAL + '-ports'`, `LOCAL + '-warn'`), default on.
- [x] Two On/Off rows under Settings in `menuBody`, same pattern as `setHeld`.
- [x] Floor draw (`src/ui.js`, the loop around `A.ports` / `A.port` / `A.warn` / `A.starve` / `A.wrong` / `A.reject` / `A.lock` / `A.boost` / `A.flawMark`): skip ports when arrows are off; skip the rest when warnings are off. Overlay badges still draw.
- [x] Room bar: hide the red "!" on jammed rooms when warnings are off.
- [x] "Warnings hidden" chip by the pause button; tapping it turns warnings back on.
- [x] Check in the built HTML that both settings survive a reload.

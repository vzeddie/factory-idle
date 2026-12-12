# Possible engine optimizations

Written 2026-12-12, after the first performance pass for low and mid-range tablets. That pass is described under
"Done" below; the rest of this file is what could still be done, roughly from most to least useful.

## How it was measured

- **Two test factories**, built with the engine's own `place`:
  - *Simple*: about 520 tiles of purchaser → belt → smelter → belt → seller lines in every room, no splitters.
  - *Late-game*: about 820 tiles: in every room, rows of purchasers feeding a column of splitters (about 100 in all)
    into small machines, belts and bridges, plus 2×2 and 3×3 machines (rocket yard, drone bays, …) kept stocked,
    whose output goes through more splitters to sellers.
  - Each also *with every pressure on* (purity, pollution, power, wear, rust, charters with a charter in force), 20
    staff on the floor and about 300 generators, scrubbers, depots and solar panels kept fuelled.
- **Tablets emulated** in headless Chromium (Playwright) with the CPU slowed 4× (mid-range) and 6× (low-end), on a
  1280×800 screen at 2× pixel density. Headless Chromium draws without a GPU, so drawing costs are a rough guide;
  simulation costs are not affected by that.
- **Measures**: frames drawn a second; main-thread time a second (CDP `Performance.getMetrics`); the longest task after
  pretending the player was away (`S.lastSeen` moved back, read with a `longtask` PerformanceObserver); a simulation
  tick and a full income estimate (`project`) timed in Node; single-pixel `fillRect` calls in one frame.
- **Sameness checks** for any change: the old and new engines run side by side for 3,000 ticks on a copy of the same
  state and must end with identical JSON and identical `project()` results; every building in every look drawn at
  1×, 3× and ⅔ size must match the old build pixel for pixel (`toDataURL`).

## Done in the first pass

| Measure | Before | After |
| --- | --- | --- |
| Late-game factory, mid-range tablet (4×), pressures on | 2 fps | 18 fps |
| Late-game factory, low-end tablet (6×), pressures on | 1 fps | 12 fps |
| Simple factory, low-end tablet (6×), pressures on | 14 fps | 23 fps |
| One tick, late-game factory, pressures on | 12.4 ms | 1.5 ms |
| Income estimate after an edit, late-game factory (desktop CPU) | 34.7 s | 4.5 s |
| Freeze on coming back after 4½ minutes, late-game factory (desktop) | 29.5 s | none |
| Single-pixel draws a frame, simple factory, no pressures | 6,464 | 225 |
| Floor redraws a second on a 120 Hz screen | 120 | 60 |

What changed: splitter links are kept for the length of a tick or a drawn frame (`memoLinks`); the jam check asks its
cheap question first; still art is painted once and copied (`still()` in art.js); the floor is drawn at most 60 times
a second, with a Frame rate setting (Auto drops to 30 on a device that can't keep up); the floor isn't drawn behind a
full-screen panel; a short absence is caught up over the next frames; the income estimate works one tick at a time.

## Still possible

### 1. Keep splitter links across ticks (simulation, biggest left)

In the late-game factory about a third of each tick is still spent working out every splitter's ins and outs
(`linkedSides`, through `splitOrder`), once per tick. They only change when the layout does.

- **How**: keep the memo across ticks and clear it when the layout changes, with a layout counter on the state that
  every edit bumps: `place`, removing, rotating, setting a splitter's or belt's sides by hand, Retooling sides, moves,
  undo and redo, blueprints, buying a room, adopting another save. The UI's `changed()` (which already calls
  `sim.refresh()`) is close to such a hook, but engine calls made outside it would need it too.
- **Gain**: roughly 1.5 ms → 1 ms a tick in the late-game factory; the income estimate shrinks by the same share.
- **Risk**: an edit path that forgets the bump routes goods by a stale layout. The side-by-side 3,000-tick check
  wouldn't catch that; it needs a test that edits between ticks, through each edit path.

### 2. Run the income estimate off the main thread

After every edit the estimate runs 3,300 ticks (150 s to warm up, 180 s measured) on a copy of the state, at 4 ms a
frame. In the late-game factory that is about 4.5 s of desktop CPU, so on a slow tablet the figure takes a couple of
minutes to update and costs 4 ms of every frame meanwhile.

- **Option A, a Web Worker**: `projector` already works on a JSON copy, so it can run in a worker that loads
  engine.js and words.js. The main thread then pays nothing. The single-file build would need the worker's code
  inlined (a Blob URL), and the Android app's WebView must allow it.
- **Option B, measure less in big factories**: fewer warm-up or measured seconds once the floor is large. Faster, but
  less accurate; a design decision.
- **Option C, wait for edits to settle**: a longer delay before starting while the player is still building, so a run
  of edits starts one estimate, not many.

### 3. Cache still art in the other looks

The still-art caching covers the industrial look's sellers, purchasers, scrubbers, generators, depots and solar
panels, and, in every look, machine bodies, pillars and partitions. The other looks' own sellers, purchasers and fuel
buildings (art-scifi.js, art-fantasy.js and the rest) still paint every pixel every frame. The same `still()` helper
(add it to `kit`) would cover them; check each with the pixel-for-pixel comparison.

### 4. Cache animation frames

Most animations step through a few frames (`step(time, n, …)`): scrubber blades, generator flames and stacks, machine
looks (`LOOK[t][2]`), the falling ore in purchasers. Each frame could be cached under a key that includes its step,
turning a moving building into one copy. About 1,400 single-pixel draws a frame are left in the simple factory with
pressures on, and most are these. Gains are smaller than the still-art pass, and keys must include everything the
art reads (fuel held, tier, on or off).

### 5. A smaller floor canvas on weak devices

The floor's canvas holds the room at up to 4× its art size and is scaled down by the browser (`MAX_SCALE` in ui.js).
On a weak GPU, or where Chrome falls back to drawing canvases without one, that is a lot of pixels each frame. Capping
it at 2× or 3× on Saver would cut them by up to 4×, but art pixels would come out slightly uneven when the browser
scales the rest of the way. A look decision; try it on a real tablet first.

### 6. Draw only what changed

Today the whole room is drawn every frame. A static layer (floor, walls, still buildings) drawn once per layout change,
with belts, goods and animations drawn over it, would cut most of the remaining drawing. A larger change: belts'
chevrons animate everywhere, so they'd be on the moving layer, and every warning mark and selection would need to
know its layer.

### 7. Smaller simulation costs

- In `step`, the `while (moved)` loop retries every waiting source after any good moves, and each failed push
  reruns its diagnostics (rejected, odd good, jammed). Skipping sources whose target hasn't changed since their last
  failure would save work in backed-up factories.
- Per-tick allocations (the `src` list, the routing `ahead` map, the link memo) show up as garbage collection; they
  could be reused between ticks.
- Every room is simulated every tick. That's needed (rooms keep working off screen), but rooms with nothing moving
  could skip belt work.

## Not worth it (measured)

- Saving: writing the save every 5 seconds takes about 1 ms.
- The quarter-second UI refresh (HUD, discoveries, open panel): a few ms a second.
- Layout and style recalculation: almost nothing; the DOM isn't the bottleneck.

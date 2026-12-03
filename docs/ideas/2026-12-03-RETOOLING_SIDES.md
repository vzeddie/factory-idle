# Retooling I, II and III: choose every side of a machine

**Built** (work package 12). Retooling II costs 150,000 RP rather than 60K: at 60K the pacing model bought it early and the third room came later. A machine without a byproduct gets a waste chip only when fed on one side, so it can spill.

The user's ideas (2026-12-03), **agreed**: "Retooling 1 should still allow the player to modify manually the input, output, and waste sides of a 1 square machine." "[Retooling 2] should be able to make it so that all machines can have a single track input but that means you'll load up the track. I think that adds a dimension if the player chooses." Big machines with several outputs belong to the expansion.

## Today

Small machines:
- The **output** is the side the machine faces.
- **Inputs** by default: one from behind; two from the two sides; three from the sides and behind.
- **Retooling** (6,400 RP, after Time and motion) picks which of the three non-output sides are inputs, keeping the same number (`setPorts`, `c.inRel`). It costs 2× the machine's price once per machine. Three-input machines can't be retooled.
- The **byproduct** leaves by the side left over (two-input machines) or a chosen side (`c.side`, one-input machines).
- Mixed machines (the steel converter) take every input on one side and hold more of each (`MIX_HOLD`).

Big machines: one output tile on the facing side's far corner (`outTile`); every other outside edge is an input; no retooling.

## Retooling I (same research, more freedom)

For a 1×1 machine, the inspector shows the four sides, each with a role chip: **in**, **out**, **waste** (only if it has a byproduct) or **closed**:
- Exactly one **out**, anywhere.
- As many **in** as the machine has inputs today (its `portsOf`), anywhere else.
- **waste** on any side left, if it has a byproduct.
- Turning a machine still rotates the whole arrangement.

Engine: the output is still the facing; choosing it elsewhere turns the machine (`c.d`) and re-expresses the inputs and byproduct relative to it, so the absolute sides the player picked stay put. Two-input machines get an explicit byproduct side (`c.bySide`) instead of "the one left over". Three-input machines can now move their output (the inputs fill the rest).

## Retooling II (new research, 150K RP, after Retooling and Smart routing)

- **Any number of input sides, 1 to 3**, whatever the recipe needs. Any input side takes any input, as now.
- **One input side = single track.** The machine becomes mixed: all its inputs arrive on one belt, and it gets the bigger mixed store (`MIX_HOLD`). The catch is the one the user named: a single belt now carries several goods, so it fills and needs balancing, and a line that runs rich in one good backs up (visibly, as converters do today). Smart routing's Spill works on it as on any mixed machine.
- **Big machines:** tap an edge tile in the inspector to make it the output. Still one output tile; everything else stays input.
- Already-retooled machines change for free; others pay the once-per-machine price.

## Not planned: several outputs

Two sides sending the same product would make each machine a splitter; splitting lines is part of the puzzle. Several *different* products from several sides, including big machines with room for many outputs, are the expansion's Arc foundry (2026-12-02-EXPANSION_IDEAS.md).

## Tasks (work package 12)

- [x] Engine: `setSides(s, r, i, roles)` validating the rules above for Retooling I and II; `c.bySide`; mixed behaviour when a non-mixed machine has one input side; big machines' `c.outAt` read by `outTile`/`portAt`/`footPorts`.
- [x] Research entry for Retooling II.
- [x] Inspector: four role chips per side for small machines; "make this the output" on a big machine's edge tile.
- [x] Blueprints, undo and `layoutSig` carry the new fields; old saves' `inRel` still load.
- [x] Floor arrows follow the arrangement.
- [x] Tests: every legal arrangement routes correctly; byproduct never on an input side; a single-track machine takes mixed goods and backs up when one runs rich; a big machine's moved output works.
- [x] Spec ("Open sides and retooling") and README.

## Retooling III (added 2026-12-03, user's request)

"Retooling 3 very late game that can set machines with multiple inputs into just 1 input (between 1 and X inputs) so goods can flow in from anywhere, or can come from one lane (although the bottleneck is that 1 lane)." Small machines already had this from Retooling II, so III is for big machines, which took goods on every edge. X is the number of goods the recipe takes. Built as `inAt` / `setIn`; see the spec's "Open sides and retooling".

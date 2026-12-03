# Choosing every side of a machine, big machines included

The user's ideas (2026-12-03): "Once machine modding is available, I should be able to specify more manually the input, output, and waste sides. Right now some orientations are not possible." And: "Do the big machines output multiple sides? How would modding them work?" "Should there be machines that generate waste on both sides? Or outputs on both sides?" Nothing here is built.

## Today

Small machines:
- The **output** is always the side the machine faces; turning it points it anywhere.
- **Inputs** by default: one input from behind; two from the two sides; three from the sides and behind.
- **Retooling** (6,400 RP, after Time and motion) chooses which of the three non-output sides take goods in, **keeping the same number** (`setPorts`). It costs 2× the machine's price once per machine. Three-input machines can't be retooled (all three sides already are inputs).
- The **byproduct** goes out of whatever side is left: a one-input machine has a chosen side (`c.side`); a two-input machine uses the leftover.

So what can't be done today: a one-input machine taking goods on two or three sides (handy to merge two belts without a merger), a two-input machine with no byproduct using its spare side as a third input, and a byproduct on a side that's also wanted for input.

Big machines (2×1 up to the 3×3 Rocket yard):
- **One output**: a single edge tile, on the facing side at the far corner (`outTile`). Every other outside edge takes inputs. They can't be retooled.

## Plan: Retooling II

A later research (e.g. 60K RP, after Retooling and Smart routing) that lets the inspector set each non-output side of a small machine to **in**, **out-byproduct** (if it has one) or **closed**, freely:

- Any number of input sides from 1 to 3, whatever the recipe's input count (any input side takes any input, as now).
- The byproduct side is any non-output side.
- Already-retooled machines change for free; others pay the existing once-per-machine price.
- Blueprints carry the arrangement (as `inRel` does now; add the byproduct side).

**Big machines** under Retooling II: tap an edge tile in the inspector to make it the output. The output stays one tile; everything else stays input. That's the useful freedom (where the product leaves) without a per-edge editor on a phone.

## Pushback: outputs or waste on two sides

- **Product out of two sides** would make every machine a built-in splitter. Splitting lines is one of the puzzles of the game, and machines spilling evenly into two lines would remove it. I'd not add it to ordinary machines.
- **Waste on two sides** adds nothing to decide: it's one more line to clear.
- **Several different outputs** is the interesting version, and it belongs to the expansion: the Arc foundry (EXPANSION_IDEAS) sends three products out of three sides. That's where it makes the machine both powerful and hard.

## Tasks (work package 12)

- [ ] Engine: research entry; `setPorts` accepts 1–3 input sides and a byproduct side under the new feature; `byDir` reads an explicit `c.bySide`; big machines get `c.outAt` (an edge tile) read by `outTile`/`portAt`.
- [ ] Inspector: per-side chips (in / byproduct / closed) for small machines; "make this the output" for big ones.
- [ ] Blueprints and undo carry the new fields; `layoutSig` includes them.
- [ ] Floor arrows follow the arrangement.
- [ ] Tests: every arrangement routes goods correctly; a byproduct never shares a side with an input; big machine output moves.

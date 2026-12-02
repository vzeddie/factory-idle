# Theme ideas

Ideas for more skins, written after Greenwood (#36). Nothing here is built. Like every skin, each one is purely cosmetic: same recipes, numbers and rules, new names, colours and sprites.

Recommendation: build **Living Reef** next. It reuses all of Greenwood's fact plumbing, and bleaching as the rust mechanic teaches something real. If you'd rather ship something this December, build **Frostworks**.

> The sample facts below come from memory and haven't been checked against sources. Check them, and Greenwood's 45 facts, before treating any of them as reference material.

## Educational

Each gets the `edu` flag: the 🧠 badge on the picker, a true one-line fact for every good, and a red note for anything outside its science or anything the game invents.

### 1. Living Reef (marine biology)
A coral restoration nursery.

- **Pipeline:** coral larva → polyp → frag (a cut fragment) → colony → reef → **Atoll** (the final good).
- **Cross step:** polyp + zooxanthellae → fed coral, the reef's version of the London plane.
- **New words:** purity → health, pollution → nitrates, power → light, wear → fouling, scrubber → protein skimmer, generator → wave maker.
- **Rust → bleaching:** corals left waiting lose their colour, just as heat stress does to real reefs.
- **Sample fact:** "Reef-building corals get most of their food from zooxanthellae, single-celled algae (family Symbiodiniaceae) living in their tissue."
- **Sample red note:** "Game licence: an atoll takes a sinking volcano and hundreds of thousands of years."

### 2. Inner Workings (cell biology)
A cell building an organism.

- **Pipeline:** amino acids → polypeptide (Ribosome) → folded protein (ER) → enzyme (Golgi) → organelle → cell → tissue → organ → **Organism**.
- **Power fits exactly:** generator → mitochondrion, power → ATP, brownout → fatigue.
- **New words:** pollution → free radicals, scrubber → lysosome, waste → misfolded protein, rust → denaturing.
- **Belts → microtubules,** and the fixer's walker becomes a kinesin motor protein. That's roughly how cells really move cargo.
- **Sample fact:** "A ribosome reads messenger RNA three bases at a time; each codon names one amino acid."

### 3. Stardust (astrophysics)
Stars make the elements.

- **Pipeline:** hydrogen → helium (proton–proton chain) → carbon (triple-alpha) → oxygen → silicon → iron. The final good is a **Rocky planet**.
- **Gold** comes only from a combine step: two neutron stars → kilonova → gold.
- **New words:** rust → radioactive decay (half-lives), pollution → radiation, research points → spectra.
- **Something extra:** the goods list is laid out as the periodic table and fills in as you discover elements.
- **Sample fact:** "Much of Earth's gold was likely forged in neutron-star mergers; one was observed in 2017 (GW170817)."

## Fun, for prestige time

These open at prestige 1, like Star Foundry and Arcane Works.

### 4. Frostworks (seasonal)
A winter toy workshop.

- **Pipeline:** pine log → wooden block → toy train → … → **Sleigh**. Hot cocoa fuels the burners.
- **New words:** purity → sparkle, pollution → grumbles, power → cocoa (brownout → cold hands), rust → melting, money → cookies, research points → wishlists.
- **Fixer:** a reindeer that trots out to repairs.

### 5. Encore (music)
From a hum to a world tour.

- **Pipeline:** hum / beat / lyric → riff → verse → chorus → song → album → **World tour**.
- **Machines are gear, not rooms:** loop pedal, drum machine, mixing desk, tape machine, vinyl press.
- **New words:** pollution → noise complaints (scrubber → acoustic foam), power → amps (brownout → blown fuse), wear → worn strings, rust → out of tune, money → royalties.
- **Staff ranks:** busker → session player → headliner → legend.

### 6. Spare Parts (mad science)
A monster lab.

- **Pipeline:** bones, bolts, jars → skeleton, brain in a jar → stitched limb → creature → **Behemoth**.
- **New words:** power → lightning (generator → a Tesla coil bench, brownout → calm weather), pollution → angry villagers, purity → stitch count, rust → decay, money → grants, research points → hypotheses.

### 7. Lullaby Works (dreams)
A dream factory.

- **Pipeline:** counted sheep / yawns / moonbeams → daydream → dream → recurring dream → **Perfect night's sleep**.
- **Waste → nightmares,** and the scrubber is a dreamcatcher that eats them.
- **New words:** purity → lucidity, power → moonlight (brownout → new moon), wear → restlessness, money → Zs.
- **Rust → forgetting:** a dream left waiting fades, like real ones after you wake.

## Rules every skin keeps

- Nothing on the floor is drawn as a building (no roofs, gables, sheds or towers), and machines aren't named after whole buildings.
- Within a skin, no two things share a name, and no industrial word another skin renames shows on screen (`tools/skin-check.js` checks this).
- Research-point units stay short (RP, data, lore, notes, finds), or the HUD clips them.
- Facts never give away a recipe.
- The picker is already a phone screen tall with three starting picks. Making more educational skins starting picks needs a compact grid first.

## Adding a skin: checklist

Greenwood (#36) is the worked example.

1. `src/words.js`: add the skin to `SKINS` (`ready`, `first`, `edu`) and a new column to every dictionary entry. For an `edu` skin, add its `FACTS`.
2. `src/art-<id>.js`: goods, a look for every machine, the special buildings, nine floors, walls, textures and staff; register it with `A.addSkin`.
3. `build.js`: add the art file to the art list.
4. `src/style.css`: add a `:root[data-skin="<id>"]` colour block.
5. `test/engine.test.js`: require the art file in the art test, and update the first-skins test if it's a starting pick.
6. Run the tests, `node tools/pacing.js` (should be unchanged), and `node build.js && node tools/skin-check.js`.
7. Update README and the spec's "Skins" section.

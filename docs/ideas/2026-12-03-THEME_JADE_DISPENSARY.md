# Look: Jade Dispensary (an imperial court apothecary, Tang-era China)

The user's idea (2026-12-03): "ancient Japan or feudal China (Apothecary Diaries inspired)". **Decided 2026-12-03: China; educational (🧠, a true fact per good); opens at prestige 1, not a starting pick, "since it's a bit fun too".** Other countries may get looks of their own later. Nothing here is built.

## Inspired, not copied

*The Apothecary Diaries* is someone else's story: no characters, places, plot points, names or distinctive art from it. What we use is the real setting it draws on: a palace dispensary at an imperial Chinese court, its herbs and poisons, and the history of the pharmacist's craft.

## The look

- **Setting:** the dispensary of a Tang-dynasty (618–907) palace. Roots and herbs are dried, sliced, ground, decocted and rolled into pills; the final good is an **Elixir of immortality** (the rocket).
- **Educational content:** the *history* of pharmacy, botany and the court, never a claim that a remedy works. Real material: the *Shennong Bencao Jing*; the *Xinxiu Bencao* (659), compiled by imperial order and often called the first state pharmacopoeia; alchemists' elixirs of mercury and lead, which are thought to have poisoned several Tang emperors (a red "Game licence" note on the final good).
- **Red notes:** anything about what a herb is said to do gets "Traditional use, not medical advice", alongside the usual "Game licence" notes for what the game invents.
- **Every fact checked against a source** before it ships, as for every educational look.

## Sketch for the name sheet

- **Raw goods** (purchasers): ginseng root, ginger, liquorice root, chrysanthemum, goji berries, rhubarb root, cinnabar (mercury ore; red note), pearl, deer antler.
- **Chain:** herb → dried herb (drying rack) → sliced herb (herb knife) → powder (stone mill) → decoction (clay pot) → pills (pill board) → formula → … → Elixir of immortality.
- **Mechanic words:** purity → potency; pollution → a word other than Arcane Works' "Miasma" (e.g. "smoke"); power → charcoal; wear → cracked pots; rust → mould; money → strings of cash (wén); RP → short, e.g. "notes".
- **Rules:** nothing on the floor is a building (drying racks, mortars, stoves, cabinets; no pagodas, halls or gates); a short RP unit; no stereotyped "chopstick" lettering; Chinese names in correct pinyin, with tone marks where the pixel font allows.

## Tasks (work package 15, after Lullaby Works; the same steps as 2026-12-02-NEW_THEMES.md)

- [ ] Name sheet for every dictionary entry; publish it and **stop for the user's approval**.
- [ ] Facts with sources, one per good; red notes.
- [ ] `src/words.js` column and `SKINS` entry (`edu: true`, not `first`), `FACTS`.
- [ ] `src/art-<id>.js`, `build.js`, `src/style.css`, the art test.
- [ ] Tests, pacing (unchanged), `node build.js && node tools/skin-check.js`, screenshots; README and the spec's "Skins" section.

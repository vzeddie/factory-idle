# Archived looks

Star Foundry (`scifi`), Arcane Works (`fantasy`) and Encore (`encore`) were taken out of the game on 2026-12-13, to keep
development to the five starting looks. Nothing here is built, tested or released: `docs/**` is ignored by both workflows.

Each folder holds what the look had when it left:

- `art-<id>.js`: its art, as it registered with `art.js` (`addSkin`).
- `style.css` (shared by all three): their page colours, as they were in `src/style.css`.
- `words.json`: its `SKINS` entry, its column of every dictionary table (`dict`, keyed like `DICT` in `src/words.js`) and
  its facts, if any.

To bring one back: put its column back into every `DICT` entry in `src/words.js` at its place in `SKINS`, add its `SKINS`
line, move `art-<id>.js` back to `src/` and into `ART` in `build.js`, its colours back into `src/style.css`, and add its `look_<id>` pin (`src/art-pins.js`)
and Chinese achievement lines (`src/zh.js`). Anything added to the game since will need its names and art in that look
too: the tests say what is missing.

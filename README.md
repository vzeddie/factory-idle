# Foundry Floor

A phone-first idle factory game about layout optimization. Drills dig ore, belts carry it, machines combine it, sellers pay for it and labs turn it into research. The whole game compiles to one HTML file that runs offline.

## Play

Download `factory-idle-vX.Y.html` from the latest release and open it in a browser. Progress is saved in that browser; **Menu → Copy save code** backs it up or moves it to another device. Browsers may treat each downloaded file separately, so copy the code before switching to a newer version.

## What's in it

- **Layout puzzle:** colour-coded input and output arrows, splitters, bridges, lifts between rooms, five rooms with obstacles.
- **Throughput:** each belt tile queues three goods. Overfeed a line and it visibly backs up, turns red and stalls the machines behind it.
- **Two smelters:** the basic one is slow; the turbo one is 2.5x faster but spits coal out of a second port that you have to route somewhere.
- **Deep recipe tree:** 29 items, from ore to drones, robots and satellites.
- **Staff:** random rarities and perks. They occupy a floor tile and boost only the tiles in reach. Three benched staff of one rarity promote into one of the next.
- **Idle:** away earnings from a measured copy of your factory (50% rate for up to 8 hours, both upgradable).
- **Optimization tools:** projected $/s after every change, a per-machine load overlay and a recipe table. No timers and no fail state.

## Develop

Needs Node. No dependencies.

```sh
node test/engine.test.js   # simulation tests
node build.js              # dist/factory-idle.html
```

| Path | Contents |
| --- | --- |
| `src/engine.js` | Rules and fixed-tick simulation, no DOM |
| `src/art.js` | Pixel art: item sprites, machines, belts, staff, floors, page textures |
| `src/ui.js` | Canvas rendering, touch input, panels, saving |
| `src/index.html`, `src/style.css` | Page shell and styles |
| `build.js` | Inlines everything, fonts included, into one file |

Balance numbers (item values, recipe times, costs, rarity odds) are tables at the top of `src/engine.js`.

## Releases

Every push to `main` runs the tests, builds the single file and publishes a release. The first is `v0.1`; each later one raises the minor number of the newest major. To start a new major, tag it by hand (`git tag v1.0 && git push origin v1.0`); the next push to `main` releases `v1.1`.

## Credits

All pixel art is drawn in code. Font: Jersey 15, SIL Open Font License 1.1 (see `src/fonts/`).

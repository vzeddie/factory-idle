# Foundry Floor

A phone-first idle factory game about layout optimization. Purchasers buy ore, belts carry it, machines process it, sellers pay for it and labs turn it into research. The whole game compiles to one HTML file that runs offline.

## Play

Download `factory-idle-vX.Y.html` from the latest release and open it in a browser. Progress is saved in that browser; **Menu → Copy save code** backs it up or moves it to another device. Browsers may treat each downloaded file separately, so copy the code before switching to a newer version.

Saves from earlier versions are converted on load, and a copy of the old save stays in the same browser.

On Android you can install `factory-idle-vX.Y.apk` from the same release instead (allow installs from your browser or file manager when asked). It’s the same game in a bare WebView, with no permissions. Unless the repository has a signing key set up (see below), each release is signed with a different key, so uninstall the old version before installing a new one, and copy your save code first.

## What's in it

- **Layout puzzle:** colour-coded input and output arrows, splitters, bridges, lifts between rooms. A splitter has no facing: it takes goods from whatever leads into it and shares them among the other connected sides.
- **Five rooms:** a small first floor, a much bigger second one, then larger and oddly shaped floors with walls and pillars. Pinch to zoom, drag to pan.
- **Ore purchasers:** each buys one ore at a steady rate, at a random purity within its contract's range. Contract upgrades raise the range.
- **Purity:** purer goods sell for more, and advanced machines refuse inputs below their minimum. A sorter splits a line at a chosen purity.
- **One building per product:** 25 machines and 31 goods, from ore to drones, robots and satellites. Several machines also emit a byproduct that needs somewhere to go.
- **Throughput:** each belt tile queues three goods. Overfeed a line and it visibly backs up, turns red and stalls the machines behind it.
- **Staff:** random rarities and perks. They occupy a floor tile and boost only the tiles in reach. Three benched staff of one rarity promote into one of the next.
- **Idle:** away earnings from a measured copy of your factory (50% rate for up to 8 hours, both upgradable).
- **Optimization tools:** projected $/s after every change, a per-machine load overlay and a recipe table. No timers and no fail state.

## Develop

Needs Node. No dependencies.

```sh
node test/engine.test.js   # simulation tests
node build.js              # dist/factory-idle.html
bash android/build-apk.sh dist/factory-idle.html dev dist/factory-idle.apk   # needs ANDROID_HOME and a JDK
```

| Path | Contents |
| --- | --- |
| `src/engine.js` | Rules and fixed-tick simulation, no DOM |
| `src/art.js` | Pixel art: item sprites, machines, belts, staff, floors, page textures |
| `src/ui.js` | Canvas rendering, camera, touch gestures, build menu, panels, saving |
| `src/index.html`, `src/style.css` | Page shell and styles |
| `build.js` | Inlines everything, fonts included, into one file |
| `android/` | The APK wrapper: manifest, one WebView activity, icon, and `build-apk.sh`, which uses the SDK's build tools directly (no Gradle) |

Balance numbers (room plans, item values, recipe times, costs, purity ranges, rarity odds) are tables at the top of `src/engine.js`.

## Releases

Every push to `main` runs the tests, builds the single file and publishes a release. The first is `v0.1`; each later one raises the minor number of the newest major. To start a new major, tag it by hand (`git tag v1.0 && git push origin v1.0`); the next push to `main` releases `v1.1`.

## Credits

All pixel art is drawn in code. Font: Jersey 15, SIL Open Font License 1.1 (see `src/fonts/`).

Each release also gets `factory-idle-vX.Y.apk`, built after the HTML is published. To sign every APK with the same key, so a new version installs over the old one and keeps its save, add two repository secrets: `ANDROID_KEYSTORE_BASE64` (a keystore, base64-encoded) and `ANDROID_KEYSTORE_PASSWORD` (its password, also used for the key). For example:

```sh
keytool -genkeypair -keystore release.jks -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname CN=FactoryIdle
base64 -w0 release.jks   # paste as ANDROID_KEYSTORE_BASE64
```

Keep `release.jks` somewhere safe: an APK signed with a different key can't update one that's installed.

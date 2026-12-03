# Foundry Floor

A phone-first idle factory game about layout optimization and discovery. Purchasers buy ore, belts carry it, machines process it, sellers pay for it and labs study it. Most of the game starts hidden: labs, research, upgrades, staff and the later rooms turn up as the factory grows. Getting everything takes about a month of regular play: the first rooms come within the hour, the last after three weeks. Once the Hangar is bought you can start over at a prestige level, faster, choosing the new rules (pressures) you play under. The whole game compiles to one HTML file that runs offline.

## Play

The easiest way: open <https://vzeddie.github.io/factory-idle/>. Every push to `main` updates it, and your save stays in that browser across updates. (Needs Settings → Pages → Source set to *GitHub Actions* once.)

Or download a file:

Download `factory-idle-vX.Y.html` from the latest release and open it in a browser. Progress is saved in that browser; **Menu → Copy save code** backs it up or moves it to another device. Browsers may treat each downloaded file separately, so copy the code before switching to a newer version.

Each release also has `factory-idle-vX.Y-dev.html`, a dev build for testing the late game: its speed button goes up to 10× without warp, and **Menu → Dev tools** skips ahead an hour, 8 hours or a day at the rate the floor earns, counting goods made, sold and studied as play would. It can also prestige at once without waiting for the Hangar, switch the factory to any prestige level as it stands (to try a mechanic on a layout you already have), or start a fresh factory at any level. Its Menu lists every skin, unfinished ones included; switching follows the game's rules (paid, and every skin only from prestige 1), so set prestige 1 with the dev tools to try them all. It keeps its own save, separate from the game's, and never uses the account save.

Saves from before the rooms were redesigned no longer load if they had bought the Mill or any later room, because those rooms changed shape; an unreadable save is kept in the browser under its own key rather than overwritten. Saves that stayed within the first two rooms still load, and are converted if they come from an older version.

On Android you can install `factory-idle-vX.Y.apk` from the same release instead (allow installs from your browser or file manager when asked). It’s the same game in a bare WebView, with no permissions. Unless the repository has a signing key set up (see below), each release is signed with a different key, so uninstall the old version before installing a new one, and copy your save code first.

## What's in it

- **Tutorial:** a new run opens with five short cards on purchasers, machines, sellers, pausing and speed, and how things unlock. Each points at what it describes; skip it any time, or see it again from the Menu. Short topics follow when labs and staff open, and on the first run with each prestige pressure on, when a tiny free demo line in the Garage shows it working.
- **Game speed:** the speed button cycles ½× and 1×. Once you've earned $250K, 2× is free until you buy the Foundry (from the very start after a prestige); after that, and for 4×, it spends warp banked from time away. All speed-ups together (prestige, Overclock and the button) stop at 15×.
- **Hidden research:** an idea shows up as a "???" clue once the research before it is done, such as "Iron ingot, lab study 0/10". Meet the clue by feeding goods to a lab, making them or selling them, and the idea opens for research points. The tree has 60 ideas, a few of them side discoveries that give bonuses or tools.
- **Milestones:** the Journal lists goals in sight, with "Reward: ???". Reaching one unlocks something: labs, the Staff screen, an upgrade, night-shift upgrades, or a lasting bonus. Some reward efficiency, such as keeping a room of 8+ machines 90% busy, and each room has its own *Flawless*: enough machines of enough kinds averaging 95% busy for 5 minutes in a row. *Wall to wall* asks for every tile of every room built on. There are 52 in a first run, the last of them weeks away, and an *Everything* card counts how much of the game you have: research, milestones, goods, rooms, upgrades and tuning. After a fresh start, milestones reached in earlier runs show greyed, with the level they were reached at and how to reach them again; their rewards are earned again each run. The Journal's *Mastery* grid collects every kind of machine tuned all the way, and a mastered machine shows a gold mark on the floor.
- **Discovered goods:** byproducts and goods nobody has made yet show as question marks. The recipe book counts what has been found.
- **Tuning:** once a kind of machine has run 50 cycles, its inspector offers tuning: +12% speed for every machine of that kind, up to ten times (fifteen with late research). Tuning one stage shifts the ratios around it.
- **Tools you research:** Time and motion shows what each machine eats per second and how many suppliers feed it. Bookkeeping adds a ledger of money and research by product.

- **Layout puzzle:** colour-coded input and output arrows, splitters, bridges, lifts between next-door rooms (2% of the dearer room's price; routing, power, scrubber and depot pieces double in price each room up). A splitter has no facing: it takes goods from whatever leads into it and shares them among the other connected sides.
- **Retooling:** research lets you set each side of a small machine to in, out, waste or closed (tap a side in the inspector), keeping how many sides take goods in. **Retooling II** allows one to three input sides: on one, a single belt brings everything the machine needs, mixed like a converter's, so it backs up if the belt runs rich in one good. It also moves a big machine's output to any outside edge. The first change to a machine costs twice its price; after that it is free.
- **Eight rooms:** a small first floor, a much bigger second one, then floors with a shape of their own: an L-shaped mill with a walled-off wing, a foundry built round a sealed furnace, a pillared hangar, an outdoor yard whose bands make a line snake, a works of two halls joined by a narrow neck, and an outdoor launch site with a sealed pad. Hazard-striped partitions are bonus floor you can pay to blast open. Each room costs far more than the last. Pinch to zoom, drag to pan.
- **Ore purchasers:** each buys one ore at a steady rate. Raw goods (ore, and coal and sand wherever they come from) sell and study for a tenth of their value, so make something of them. With purity on, at a random purity within its contract's range, and contract upgrades raise the range.
- **One building per product:** 38 machines and 45 goods, from ore to drones, robots, satellites and rockets. Several machines also emit a byproduct (slag or scrap) that needs somewhere to go; it is worth even less than raw ore until a crusher, recycler or flux mill makes it into something.
- **Sorters:** they arrive with Smart routing and send one good (slag and scrap, unless you pick another) aside. With purity on, Assaying lets a sorter split a line by purity instead.
- **Jams:** a steel converter stores up to ten of each input from its mixed belt, then backs the belt up; full of one good with the other stuck behind it, it jams. A stray good at the head of a machine's line jams it too. Rooms with a jam show a red "!" on their button, and while paused **Unjam** clears this room's jams for free. Smart routing lets a converter spill spares out of its side instead. Machines jammed for ten seconds bring the idea of a **tool crib**: its handyman walks out to jams within a few tiles, clears them and keeps a tenth of what was thrown away. Later research swaps the handyman for a claw on an arm and then drones that reach further, and Troubleshooters on staff speed them up.
- **Throughput:** each belt tile queues three goods, and the Deeper belts upgrade (opened by Clog sensing) adds up to two more, packed closer, so a belt carries more and a jam holds more before it backs up. Overfeed a line and it queues, turning yellow while it still moves. If whatever is ahead stops taking goods, the line backs up, turns red and stalls the machines behind it.
- **Staff:** random rarities and perks. They occupy a floor tile and boost only the tiles in reach. Three benched staff of one rarity promote into one of the next. Each recruit brings three applicants: hire one or decline them all. Everyone on staff needs a seat: three are free, seven more can be bought, and research later raises the seats to 25, 50 and 100. Each recruit makes the next wait longer the more staff you have (a minute with one, half an hour with ten, 17 hours with a hundred), and the odds of rare applicants grow with what the factory has earned. Staff take a small share of every sale, growing with each room you own; under 0.01% it is nothing at all, and they work for the experience (everyone in the Garage). How far a staffer reaches rolls with their rarity, from the four tiles beside them up to a 9×9 square for a lucky Legendary, shown as a small map on their card; reaching further costs more in wages. No Rare is guaranteed: Rares start appearing from about $1M earned. Later, Headhunting banks rerolls (one, up to three with Talent scouts) that bring three new applicants without the wait; each banks again after as long as the next batch would take. Each prestige mechanic brings staff who help with it (Refiners and Graders for purity, Stewards for smog, Electricians for power, Mechanics for wear, Greasers for rust), and Epic and Legendary staff can help a whole room. From prestige 1 most applicants have a flaw that makes something worse around them; they are better at their job for it, rarer staff have flaws less often, and Legendaries never do.
- **Idle:** away earnings from a measured copy of your factory (50% rate for up to 8 hours, both upgradable).
- **Ledger:** once Bookkeeping is researched, the Journal's Ledger graphs earnings (or research) a second over the factory's whole life, totals what was earned and spent and where, and shows what each good brings in now. At prestige levels it also lists the conditions to watch (purity, smog, power, wear, rust, burners out of fuel) and what each costs.
- **Optimization tools:** projected $/s after every change, per-building overlays (load, and smog, power, wear and rust once they are in play: tap the Loads button to cycle) and a recipe table. No timers and no fail state.
- **Prestige:** once you own the Hangar, the Journal offers a fresh start, with a count of what this run still hides. Starting over goes one level up: everything runs faster (1.2× at prestige 1, 0.2× more each level, up to 3× at prestige 10, idle time included), and you start with seed money and research points ($10K and 2K at prestige 1, doubling to $160K and 32K at prestige 5). Each level lets you switch on one more **pressure** (purity, pollution, power, wear and rust, below), in any mix: pick them in the start-over menu, where each has a one-line summary and difficulty stars (1 to 3), and they are locked for the run. A run moves you up only if it owns the Hangar with as many pressures on as its level allows (all five from prestige 5); from prestige 1 you can also give up and start over at any time, staying at your level and picking again, fewer or different. Blueprints, the names of everything found, every member of staff and the seats you bought come along; staff perks for a pressure that's off rest, greyed, until a run that has it. A "P2" chip in the rooms bar names the run's pressures. The confirmation screen suggests saving the layouts you like as blueprints first. A blueprint can hold buildings the new run hasn't unlocked yet: pasting builds the rest and leaves those out. You get 5 blueprint slots to start; research raises it to 10, then 20, and a fresh start puts it back to 5 without deleting any.
- **Purity (a pressure):** every good gets a purity. Purer goods sell and teach for more, up to 2.3 times as much, advanced machines refuse inputs below their minimum, Assaying lets sorters split a line at a chosen purity, and the flux washer cleans ore. Without it, in the base game, a good's worth simply rises the further up the chain it is. Saves from before purity moved keep it.
- **Pollution (a pressure):** purchasers and machines make smog while they work, sales a little and dumped slag or scrap a lot. The air of your rooms clears some; each 10% over it takes 5% of every sale, up to 90%, so it can thin your profit but never sink you. Recyclers, slag crushers and flux mills take smog out, Clean mode halves a machine's, and scrubbers fed with flux halve it for the tiles around them. A meter in the rooms bar shows where you stand.
- **Power (a pressure):** purchasers and machines draw power while they work. Each room's mains give a little; solar panels and coal generators (which make smog, with pollution on) give more, from the Plant menu. Short of power, everything runs slower in proportion, and the further over you are, the more often a purchaser or machine trips and stops for three minutes: **Reboot** it in the inspector, or research Breakers for a **breaker cabinet** whose handyman reboots tripped machines nearby. A meter in the rooms bar shows where you stand and how many are tripped.
- **Wear (a pressure):** machines wear as they run and lose up to a quarter of their speed within minutes. Maintenance depots fed with gears keep the machines around them in repair.
- **Skins:** a new factory starts by picking its look, Foundry Floor, Harvest Home, Greenwood, Living Reef or Stardust (free); after that **Menu → Look** switches for money: $50K the first time in a run, then $500K, $5M and $50M, starting again after each fresh start. Before prestige 1 it switches between the starting looks only, and the rest show as "???"; from prestige 1 it switches the whole game between eight looks: Foundry Floor (industrial, the look it began with), Star Foundry (sci-fi: an orbital station mining asteroids to build starships), Arcane Works (fantasy: an enchanted workshop building sky galleons) Harvest Home (agrarian: a farm estate of fields, presses and ovens laying on harvest feasts), Greenwood (forestry: a tree nursery growing seed into saplings, crossing and grafting new trees and planting woodland) and Living Reef (reef: a coral nursery rearing spawn into larvae, crossing and growing corals and planting them out as reefs, all the way to an atoll) and Encore (music: a band turning hums, beats and scribbled lyrics into songs and albums on a stage full of kit, all the way to a world tour) and Stardust (astrophysics: stars fusing hydrogen into heavier elements, supernovae and neutron-star mergers forging the rest, and dust, ice and rock coming together as rocky planets). Greenwood, Living Reef and Stardust are educational, marked with a brain on the picker: every good comes with a true one-line fact, scientific names included, and a red note says where a step isn't purely biology or astrophysics or where the game takes a licence. Every name, word, colour, icon and animation changes with it, money and research points included; nothing else does, and any save, or save code, works in any skin.
- **Settings:** **Menu → Settings** can hide the arrows on buildings and the warnings on the floor (clogs, jams, starving, staff marks and the red ! on a room), for a clean floor to admire or screenshot. They are on by default and kept per device; while warnings are hidden, a red "! hidden" chip by the pause button turns them back on.
- **Rust (a pressure):** goods lose a point of purity for every 3 belt tiles they ride (lifts and bridges excepted), so compact layouts pay; with purity off, each point costs 2% of the good's value instead. Coated belts and Sealed lines slow it.

## Develop

Needs Node. No dependencies.

```sh
node test/engine.test.js   # simulation tests
node test/bare.test.js     # the bare build: one look, nothing of the others, same saves
node build.js              # dist/factory-idle.html and -dev.html, and the bare pair (see Builds)
node tools/pacing.js       # how long a strong player takes to reach each room and milestone (--all for research too, --prestige 1 for a prestige run, --pressures power,rust for a mix, --every for each pressure's stars and every mix)
node tools/skin-check.js   # after node build.js: walks every screen in each skin for leftover words (needs Playwright)
bash android/build-apk.sh dist/factory-idle.html dev dist/factory-idle.apk   # needs ANDROID_HOME and a JDK
```

| Path | Contents |
| --- | --- |
| `src/words.js` | The master dictionary: every name and word the game shows, in each skin (industrial, sci-fi, fantasy, agrarian, forestry, reef, encore, stardust), and the educational skins' facts |
| `src/engine.js` | Rules and fixed-tick simulation, no DOM |
| `src/art.js` | Pixel art shared by every skin, and the industrial skin's: item sprites, machines, belts, staff, floors, page textures |
| `src/art-scifi.js`, `src/art-fantasy.js`, `src/art-agrarian.js`, `src/art-forestry.js`, `src/art-reef.js`, `src/art-encore.js`, `src/art-stardust.js` | The sci-fi, fantasy, agrarian, forestry, reef, music and astrophysics skins' art, each registering with `art.js` |
| `src/ui.js` | Canvas rendering, camera, touch gestures, build menu, panels, saving |
| `src/index.html`, `src/style.css` | Page shell and styles |
| `build.js` | Inlines everything, fonts included, into one file, plus the dev build, and both again bare |
| `tools/pacing.js` | A model of a strong player, used to balance the game's length; a test keeps it at about a month |
| `android/` | The APK wrapper: manifest, one WebView activity, icon, and `build-apk.sh`, which uses the SDK's build tools directly (no Gradle) |

Balance numbers (room plans, item values, recipe times, costs, purity ranges, rarity odds) are tables at the top of `src/engine.js`, by id; their names, in every skin, are in `src/words.js`, and a new good, machine or idea needs a line there too, and a good or machine a sprite or look in each skin's art file (the tests fail without them). So are the research clues (`RESEARCH`), the milestones and what they give (`MILESTONES`), and tuning (`TUNE`).

## Builds

| File | What |
| --- | --- |
| `factory-idle.html` | The game, every look (about 880 KB) |
| `factory-idle-dev.html` | The same, playing at up to 10x and able to skip ahead, with its own save |
| `factory-idle-bare.html`, `factory-idle-bare-dev.html` | The same pair with only the first look, Foundry Floor (about 525 KB): for testing mechanics and a smaller file. Same saves as the full pair; a save from another look plays in Foundry Floor and shows in its own look again in the full build |

Releases add the version: `factory-idle-vX.Y.html`, `-dev.html`, `-bare.html`, `-bare-dev.html`. The APK is always the full game.

## Releases

Every push to `main` runs the tests, builds the single file and publishes a release. The first is `v0.1`; each later one raises the minor number of the newest major. To start a new major, set the number in `.github/major` (for example to `2`) in the commit that should begin it: its release is `v2.0`, and later pushes count up from there. Tagging `vN.0` by hand also works; the next push to `main` then releases `vN.1`. GitHub sometimes starts a push's run late or not at all: then **Actions → Release → Run workflow** releases `main` as it stands. A run that comes late for a commit already released, or older than the newest release, does nothing.

## Credits

All pixel art is drawn in code. Font: Jersey 15, SIL Open Font License 1.1 (see `src/fonts/`).

Each release also gets `factory-idle-vX.Y.apk`, built after the HTML is published. To sign every APK with the same key, so a new version installs over the old one and keeps its save, add two repository secrets: `ANDROID_KEYSTORE_BASE64` (a keystore, base64-encoded) and `ANDROID_KEYSTORE_PASSWORD` (its password, also used for the key). For example:

```sh
keytool -genkeypair -keystore release.jks -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname CN=FactoryIdle
base64 -w0 release.jks   # paste as ANDROID_KEYSTORE_BASE64
```

Keep `release.jks` somewhere safe: an APK signed with a different key can't update one that's installed.

/* The master dictionary: every name and word the game shows, in each skin. The engine and the interface refer to
   things only by id and look their names up here, so a new good, machine or idea is named once, in this file, for
   every skin. A test fails if any id lacks a name in any skin, or a name here belongs to nothing.

   Each entry lists the skins in order: [industrial, sci-fi, fantasy]. An entry with several fields (a name and a
   description, say) gives each skin an array of them. "Name|Names" gives a plural that adding -s would get wrong.

   Text elsewhere can carry tokens that are filled in from here when it is shown (see tr):
     {term}          a word from `term`, as written: {belt} is "belt", "rail" or "ley line"
     {Term}          the same with a capital: {Belt}
     {table:id}      a name from a table: {item:slag}, {build:seller}, {machine:crusher}
     .../s  .../l  .../a   plural, lower case first letter, with "a" or "an": {build:buyer/sla} is "ore purchasers"
                           (s and l), {build:seller/la} is "a seller" */
(function (root) {
'use strict';

const SKINS = [
  // `ready`: its art is drawn (art-<id>.js). Until then a skin shows only in the dev build, with the industrial art.
  { id: 'industrial', n: 'Foundry Floor', d: 'Brick, timber and furnaces: the factory as it began.', ready: true },
  { id: 'scifi', n: 'Star Foundry', d: 'An orbital fabrication station, mining asteroids to build starships.', ready: true },
  { id: 'fantasy', n: 'Arcane Works', d: 'An enchanted workshop of forges and familiars, building sky galleons.', ready: true },
];

const DICT = {
  /* ---------- goods ---------- */
  item: {
    iron_ore: ['Iron ore', 'Ferrite', 'Ironstone'],
    copper_ore: ['Copper ore', 'Cuprite', 'Malachite'],
    coal: ['Coal', 'Carbon', 'Emberstone'],
    sand: ['Sand', 'Silica', 'Moonsand'],
    gold_ore: ['Gold ore', 'Aurite', 'Goldstone'],
    bauxite: ['Bauxite', 'Alumite', 'Glimmerstone'],
    lithium: ['Lithium', 'Ionite', 'Wisp'],
    titanium_ore: ['Titanium ore', 'Titanite', 'Darkstone'],
    rare_earth: ['Rare earth', 'Xenite', 'Dragonbone'],
    slag: ['Slag', 'Residue', 'Ash'],
    scrap: ['Scrap', 'Debris', 'Shards'],
    iron_ingot: ['Iron ingot', 'Ferrobar', 'Iron'],
    copper_ingot: ['Copper ingot', 'Cuprobar', 'Copper'],
    glass: ['Glass', 'Silicon', 'Crystal'],
    gold_ingot: ['Gold ingot', 'Aurobar', 'Gold'],
    aluminium: ['Aluminium', 'Aerium', 'Mithril'],
    plate: ['Iron plate', 'Plating', 'Plate'],
    wire: ['Copper wire', 'Filament', 'Filigree'],
    gear: ['Gear', 'Rotor', 'Cog'],
    lens: ['Lens|Lenses', 'Optic', 'Prism'],
    foil: ['Foil', 'Film', 'Leaf|Leaves'],
    steel: ['Steel', 'Durasteel', 'Bluesteel'],
    beam: ['Steel beam', 'Strut', 'Spar'],
    motor: ['Motor', 'Dynamo', 'Clockwork'],
    circuit: ['Circuit', 'Wafer', 'Rune'],
    cell: ['Battery cell', 'Powercell', 'Soulgem'],
    chip: ['Chip', 'Qubit', 'Sigil'],
    engine: ['Engine', 'Reactor', 'Mainspring'],
    sensor: ['Sensor', 'Scanner', 'Oculus|Oculi'],
    computer: ['Computer', 'Cortex|Cortices', 'Grimoire'],
    drone: ['Drone', 'Scout', 'Familiar'],
    robot: ['Robot', 'Android', 'Golem'],
    satellite: ['Satellite', 'Probe', 'Orb'],
    flux: ['Flux', 'Catalyst', 'Salt'],
    assay_report: ['Assay report', 'Survey', 'Notes|Notes'],
    stress_report: ['Stress report', 'Simulation', 'Treatise'],
    dossier: ['Systems dossier', 'Archive', 'Codex|Codices'],
    titanium: ['Titanium', 'Hullmetal', 'Adamant'],
    magnet: ['Magnet', 'Magcore', 'Lodestone'],
    frame: ['Airframe', 'Hull', 'Keel'],
    servo: ['Servo', 'Actuator', 'Armature'],
    fuel: ['Rocket fuel', 'Plasma', 'Dragonfire'],
    thruster: ['Thruster', 'Warp coil', 'Skysail'],
    avionics: ['Avionics|Avionics', 'Navcom', 'Astrolabe'],
    rocket: ['Rocket', 'Starship', 'Galleon'],
  },

  /* ---------- machines ---------- */
  machine: {
    smelter: ['Iron smelter', 'Plasma smelter', 'Forge'],
    blast: ['Blast furnace', 'Arc furnace', 'Great forge'],
    crucible: ['Copper crucible', 'Ion crucible', 'Crucible'],
    kiln: ['Glass kiln', 'Crystallizer', 'Crystal kiln'],
    refinery: ['Gold refinery', 'Aurite refinery', 'Alembic'],
    electro: ['Electrolyzer', 'Ion separator', 'Moonforge'],
    crusher: ['Slag crusher', 'Compactor', 'Ash mill'],
    recycler: ['Recycler', 'Reclaimer', 'Mender'],
    press: ['Plate press|Plate presses', 'Stamper', 'Anvil'],
    drawer: ['Wire drawer', 'Spinner', 'Spinning wheel'],
    cutter: ['Gear cutter', 'Lathe', 'Cog bench|Cog benches'],
    grinder: ['Lens grinder', 'Polisher', 'Prism cutter'],
    roller: ['Foil roller', 'Laminator', 'Leafbeater'],
    beammill: ['Beam mill', 'Extruder', 'Spar mill'],
    converter: ['Steel converter', 'Alloy vat', 'Tempering vat'],
    winder: ['Motor winder', 'Dynamo winder', 'Spring winder'],
    etcher: ['Circuit etcher', 'Lithographer', 'Rune carver'],
    chipfab: ['Chip fab', 'Qubit fab', 'Sigil press|Sigil presses'],
    cellplant: ['Cell plant', 'Cell forge', 'Soulbinder'],
    bench: ['Sensor bench|Sensor benches', 'Scanner works|Scanner works', 'Oculist'],
    motorshop: ['Engine works|Engine works', 'Reactor works|Reactor works', 'Springworks|Springworks'],
    compute: ['Computer plant', 'Mind forge', 'Bindery|Binderies'],
    dronebay: ['Drone hangar', 'Scout bay', 'Menagerie'],
    robotshop: ['Robot foundry|Robot foundries', 'Android foundry|Android foundries', 'Golemworks|Golemworks'],
    satbay: ['Satellite bay', 'Probe bay', 'Orb sanctum'],
    fluxmill: ['Flux mill', 'Catalyzer', 'Salt still'],
    washer: ['Flux washer', 'Recalibrator', 'Font'],
    assaylab: ['Assay lab', 'Surveyor', 'Scribe desk'],
    stresslab: ['Stress lab', 'Sim lab', 'Scholarium|Scholaria'],
    analytics: ['Analytics lab', 'Data vault', 'Great library|Great libraries'],
    tifurnace: ['Titanium furnace', 'Hull foundry|Hull foundries', 'Deep furnace'],
    magnetizer: ['Magnetizer', 'Polarizer', 'Lodecaller'],
    welder: ['Frame welder', 'Hull welder', 'Keel yard'],
    fuelplant: ['Fuel blender', 'Plasma still', 'Fire vat'],
    servoline: ['Servo line', 'Actuator line', 'Armature bench|Armature benches'],
    thrusterworks: ['Thruster works|Thruster works', 'Coil works|Coil works', 'Sailmaker'],
    avionics: ['Avionics bay', 'Navcom bay', 'Observatory|Observatories'],
    rocketyard: ['Rocket yard', 'Shipyard', 'Skydock'],
  },

  /* ---------- everything else you can build ---------- */
  build: {
    belt: ['Belt', 'Grav-rail', 'Ley line'],
    buyer: ['Ore purchaser', 'Cargo drop', 'Trader’s cart'],
    seller: ['Seller', 'Trade port', 'Market stall'],
    lab: ['Lab', 'Analyzer', 'Scriptorium|Scriptoria'],
    split: ['Splitter', 'Junction', 'Fork'],
    bridge: ['Bridge', 'Flyover', 'Arch|Arches'],
    sorter: ['Sorter', 'Filter', 'Sieve'],
    lift: ['Lift', 'Teleporter', 'Portal'],
    exit: ['Lift exit', 'Teleporter pad', 'Portal exit'],
    center: ['Research center', 'Science hub', 'Academy|Academies'],
    bigsell: ['Wholesale dock', 'Trade hub', 'Bazaar'],
    biglab: ['Lab hall', 'Analysis wing', 'Lecture hall'],
    scrubber: ['Scrubber', 'Shield node', 'Wardstone'],
    generator: ['Coal generator', 'Carbon reactor', 'Ember well'],
    depot: ['Maintenance depot', 'Repair bay', 'Tinkery|Tinkeries'],
    solar: ['Solar panel', 'Solar array', 'Sun altar'],
    fixer: ['Fixer’s shed', 'Service hub', 'Brownie nook'],
  },

  /* ---------- rooms, by ROOMS' ids ---------- */
  room: {
    garage: ['Garage', 'Docking bay', 'Cellar'],
    annex: ['Annex', 'Cargo hold', 'Undercroft'],
    mill: ['Mill', 'Hab wing', 'Watermill'],
    foundry: ['Foundry', 'Reactor ring', 'Dragon’s lair'],
    hangar: ['Hangar', 'Shuttle bay', 'Great hall'],
    yard: ['Yard', 'Surface', 'Courtyard'],
    works: ['Works', 'Twin hull', 'Twin keep'],
    launch: ['Launch site', 'Mass driver', 'Sky harbour'],
    hidden: ['Hidden Room', 'Derelict vault', 'Lost crypt'],
  },

  /* ---------- research ---------- */
  research: {
    shaping: ['Shaping', 'Fabrication', 'Smithing'],
    copper: ['Copper', 'Cuprite', 'Malachite'],
    logistics: ['Logistics', 'Rail networks', 'Leycraft'],
    fixing: ['Troubleshooting', 'Fault response', 'Brownie lore'],
    fixarm: ['Robot arms', 'Manipulator arms', 'Spectral hands'],
    fixdrone: ['Fix-it drones', 'Repair swarms', 'Pixie swarms'],
    assaying: ['Assaying', 'Spectrometry', 'Scrying'],
    turbo: ['Blast smelting', 'Arc smelting', 'Bellows'],
    wire: ['Wire drawing', 'Filament spinning', 'Filigree'],
    gears: ['Gear cutting', 'Rotor milling', 'Cogwork'],
    routing: ['Smart routing', 'Pathing AI', 'Ley divination'],
    sensing: ['Clog sensing', 'Jam detection', 'Clog charms'],
    dock1: ['Double doors', 'Twin hatches', 'Side doors'],
    dock2: ['Loading bays', 'Cargo bays', 'Loading yards'],
    dock3: ['Wide intake', 'Bulk intake', 'Great gates'],
    dock4: ['Open floor', 'Open deck', 'Open halls'],
    timing: ['Time and motion', 'Throughput sims', 'Hourglass study'],
    undo2: ['Second thoughts', 'Rollback', 'Second sight'],
    retool: ['Retooling', 'Reconfiguring', 'Rebinding'],
    recycling: ['Recycling', 'Reclamation', 'Mending'],
    alloys: ['Alloys', 'Composites', 'Transmutation'],
    lube: ['Lubrication', 'Nano-lubricant', 'Unguents'],
    modes: ['Operating modes', 'Run profiles', 'Temperaments'],
    glass: ['Glassworks', 'Silicon', 'Crystalcraft'],
    motors: ['Motors', 'Dynamos', 'Clockwork'],
    beams: ['Rolled steel', 'Struts', 'Spars'],
    ledger: ['Bookkeeping', 'Telemetry', 'Accounts'],
    circuits: ['Circuits', 'Wafers', 'Runes'],
    gold: ['Gold and chips', 'Aurite and qubits', 'Gold and sigils'],
    undo3: ['Hindsight', 'Deep rollback', 'Time weaving'],
    balance: ['Load balancing', 'Flow AI', 'Balance charms'],
    assembly: ['Assembly', 'Integration', 'Craftsmanship'],
    appraisal: ['Appraisal', 'Market analysis', 'Haggling'],
    aluminium: ['Aluminium', 'Aerium', 'Mithril'],
    computing: ['Computing', 'Cortex design', 'Spellbooks'],
    batteries: ['Batteries', 'Powercells', 'Soulbinding'],
    optics: ['Optics', 'Scanning', 'Far-seeing'],
    fluxing: ['Fluxing', 'Catalysis', 'Salt alchemy'],
    reports: ['Assay reports', 'Surveys', 'Note-taking'],
    testing: ['Stress testing', 'Simulation', 'Treatises'],
    analytics: ['Systems analytics', 'Data archives', 'Codices'],
    precision: ['Precision tooling', 'Nano-tooling', 'Masterwork'],
    headhunting: ['Headhunting', 'Talent search', 'Town criers'],
    drones: ['Drones', 'Scouts', 'Familiars'],
    robotics: ['Robotics', 'Androids', 'Golemcraft'],
    orbital: ['Orbital', 'Probes', 'Scrying orbs'],
    titanium: ['Titanium', 'Hullmetal', 'Adamant'],
    magnetics: ['Magnetics', 'Magcores', 'Lodestones'],
    propellant: ['Propellants', 'Plasma', 'Dragonfire'],
    airframes: ['Airframes', 'Hulls', 'Keels'],
    servos: ['Servos', 'Actuators', 'Armatures'],
    thrust: ['Thrusters', 'Warp coils', 'Skysails'],
    avionics: ['Avionics', 'Navcom', 'Astrolabes'],
    rocketry: ['Rocketry', 'Starships', 'Galleons'],
    finetune: ['Fine tuning', 'Microtuning', 'Fine craft'],
    personnel: ['Personnel office', 'Crew office', 'Guildhall'],
    quarters: ['Staff quarters', 'Crew quarters', 'Lodgings'],
    township: ['Company town', 'Colony', 'Guild town'],
    scrubbing: ['Scrubbing', 'Shielding', 'Warding'],
    catalysts: ['Catalysts', 'Rad sinks', 'Incense'],
    stacks: ['Tall stacks', 'Exhaust vents', 'Wind charms'],
    solar: ['Solar power', 'Solar arrays', 'Sun altars'],
    coalpower: ['Coal power', 'Carbon reactors', 'Ember wells'],
    drives: ['Efficient drives', 'Low-draw cores', 'Thrift charms'],
    grid: ['Smart grid', 'Power AI', 'Ley weaving'],
    upkeep: ['Upkeep', 'Repair bays', 'Tinkering'],
    hardened: ['Hardened parts', 'Reinforced parts', 'Runed parts'],
    crews: ['Field crews', 'Repair drones', 'Wandering tinkers'],
    coating: ['Coated belts', 'Shielded rails', 'Warded leys'],
    sealed: ['Sealed lines', 'Sealed rails', 'Bound leys'],
  },

  /* ---------- upgrades bought with research: [name, what a level gives] ---------- */
  upgrade: {
    belt: [['Faster belts', '+25% belt speed'], ['Faster rails', '+25% rail speed'], ['Swifter leys', '+25% ley line speed']],
    depth: [['Deeper belts', '+1 good per belt tile, packed closer'], ['Denser rails', '+1 good per rail tile, packed closer'], ['Deeper leys', '+1 good per ley line tile, packed closer']],
    buy: [['Faster delivery', '+10% purchase rate'], ['Faster drops', '+10% cargo drop rate'], ['Swifter traders', '+10% trade rate']],
    assay: [['Better suppliers', '+2% ore purity'], ['Prime suppliers', '+2% ore calibration'], ['Honest traders', '+2% ore potency']],
    mach: [['Process methods', '+10% speed for every machine'], ['Process AI', '+10% speed for every fabricator'], ['Old recipes', '+10% speed for every contraption']],
    market: [['Better contracts', '+10% sale value'], ['Trade deals', '+10% sale value'], ['Better pacts', '+10% sale value']],
    labs: [['Lab methods', '+15% research'], ['Analysis methods', '+15% data'], ['Study methods', '+15% lore']],
    tick: [['Overclock', '+5% speed for purchasers, machines and belts alike'], ['Time dilation', '+5% speed for cargo drops, fabricators and rails alike'], ['Quickening', '+5% speed for traders, contraptions and ley lines alike']],
    scouts: [['Talent scouts', '+1 reroll in the bank'], ['Talent AI', '+1 reroll in the bank'], ['Heralds', '+1 reroll in the bank']],
  },
  away: {
    cap: [['Night shift', '+4 hours away'], ['Night cycle', '+4 hours away'], ['Moonlight', '+4 hours away']],
    eff: [['Remote monitoring', '+12.5% away rate'], ['Remote telemetry', '+12.5% away rate'], ['Crystal ball', '+12.5% away rate']],
  },

  /* ---------- milestones: [name, goal] ---------- */
  milestone: {
    black: [['In the black', 'Earn $250 in total'], ['Solvent', 'Earn 250 cr in total'], ['First coin', 'Earn 250 gp in total']],
    supply: [['Supply chain', 'Own 4 ore purchasers'], ['Supply line', 'Own 4 cargo drops'], ['Caravan', 'Own 4 trader’s carts']],
    curious: [['Curious minds', 'Have labs study 40 goods'], ['First data', 'Have analyzers study 40 goods'], ['Bookish', 'Have scriptoria study 40 goods']],
    payroll: [['Payroll', 'Earn $2,000 in total'], ['Crew budget', 'Earn 2,000 cr in total'], ['Full purse', 'Earn 2,000 gp in total']],
    line: [['Production line', 'Make 1,000 goods in machines'], ['Fab line', 'Make 1,000 goods in fabricators'], ['Busy hands', 'Make 1,000 goods in contraptions']],
    elbow: [['Elbow room', 'Open a second room'], ['Expansion', 'Open a second module'], ['New wing', 'Open a second chamber']],
    fine: [['Fine work', 'Sell a good of Fine purity (55%+)'], ['In spec', 'Sell a good of Fine calibration (55%+)'], ['Strong stuff', 'Sell a good of Strong potency (55%+)']],
    clock: [['Clockwork', 'Keep a room of 8+ machines 90% busy'], ['Synchronized', 'Keep a module of 8+ fabricators 90% busy'], ['Humming', 'Keep a chamber of 8+ contraptions 90% busy']],
    scholar: [['Scholar', 'Complete 6 research'], ['Analyst', 'Complete 6 research'], ['Bookworm', 'Complete 6 studies']],
    tinker: [['Tinkerer', 'Tune one kind of machine to level 3'], ['Tweaker', 'Tune one kind of fabricator to level 3'], ['Fiddler', 'Tune one kind of contraption to level 3']],
    trader: [['Trader', 'Earn $25,000 in total'], ['Dealer', 'Earn 25,000 cr in total'], ['Coin counter', 'Earn 25,000 gp in total']],
    pristine: [['Pristine', 'Sell a good of Pristine purity (85%+)'], ['Exacting', 'Sell a good of Exact calibration (85%+)'], ['Mythic', 'Sell a good of Mythic potency (85%+)']],
    star: [['Star hire', 'Have a Legendary on staff'], ['S-rank', 'Have a Class S in your crew'], ['Archmage', 'Have an Archmage among your hirelings']],
    waste: [['Waste not', 'Run recyclers and slag crushers 300 times'], ['Reclaimer', 'Run reclaimers and compactors 300 times'], ['Thrifty', 'Run menders and ash mills 300 times']],
    flawless: [['Flawless', 'Keep a room of 20+ machines 95% busy'], ['Zero downtime', 'Keep a module of 20+ fabricators 95% busy'], ['Spellbound', 'Keep a chamber of 20+ contraptions 95% busy']],
    professor: [['Professor', 'Complete 15 research'], ['Lead scientist', 'Complete 15 research'], ['Loremaster', 'Complete 15 studies']],
    tycoon: [['Tycoon', 'Earn $1M in total'], ['Credit baron', 'Earn 1M cr in total'], ['Gold hoard', 'Earn 1M gp in total']],
    automaton: [['Automaton', 'Make a robot'], ['Synthetic', 'Make an android'], ['It lives!', 'Make a golem']],
    liftoff: [['Liftoff', 'Make a satellite'], ['First probe', 'Make a probe'], ['Far sight', 'Make an orb']],
    washed: [['Clean ore', 'Wash 200 ores with flux'], ['Recalibrated', 'Recalibrate 200 ores with catalyst'], ['Cleansed', 'Cleanse 200 ores with salt']],
    peer: [['Peer review', 'Have labs study 50 reports'], ['Data review', 'Have analyzers study 50 reports'], ['Debate', 'Have scriptoria study 50 texts']],
    magnate: [['Magnate', 'Earn $100M in total'], ['Corporation', 'Earn 100M cr in total'], ['Treasury', 'Earn 100M gp in total']],
    mass: [['Mass production', 'Make 10M goods in machines'], ['Megafab', 'Make 10M goods in fabricators'], ['Endless toil', 'Make 10M goods in contraptions']],
    topgrade: [['Top grade', 'Run a purchaser on the best contract'], ['Premium supply', 'Run a cargo drop on the best contract'], ['Royal pact', 'Run a trader’s cart on the best pact']],
    perfect: [['Hundred percent', 'Sell a good of 100% purity'], ['Perfect calibration', 'Sell a good of 100% calibration'], ['Quintessence', 'Sell a good of 100% potency']],
    symphony: [['Symphony', 'Keep a room of 40+ machines 97% busy'], ['Harmonic', 'Keep a module of 40+ fabricators 97% busy'], ['Chorus', 'Keep a chamber of 40+ contraptions 97% busy']],
    perfectionist: [['Perfectionist', 'Tune one kind of machine to level 10'], ['Optimizer', 'Tune one kind of fabricator to level 10'], ['Finicky', 'Tune one kind of contraption to level 10']],
    clockmaker: [['Clockmaker', 'Tune every kind of machine to level 5'], ['Systems engineer', 'Tune every kind of fabricator to level 5'], ['Clocksmith', 'Tune every kind of contraption to level 5']],
    virtuoso: [['Virtuoso', 'Tune every kind of machine to level 10'], ['Prodigy', 'Tune every kind of fabricator to level 10'], ['Maestro', 'Tune every kind of contraption to level 10']],
    grandmaster: [['Grand master', 'Tune every kind of machine to level 15'], ['Singularity', 'Tune every kind of fabricator to level 15'], ['Grand artificer', 'Tune every kind of contraption to level 15']],
    dreamteam: [['Dream team', 'Have 3 Legendaries on staff'], ['Elite squad', 'Have 3 Class S in your crew'], ['Council of mages', 'Have 3 Archmages among your hirelings']],
    estate: [['Estate', 'Own every room'], ['Full station', 'Own every module'], ['Castle', 'Own every chamber']],
    openplan: [['Open plan', 'Blast open every partition'], ['Open decks', 'Cut open every bulkhead'], ['No more walls', 'Shatter every inner wall']],
    nightowl: [['Night owl', 'Max both night-shift upgrades'], ['Night watch', 'Max both night-cycle upgrades'], ['Moonlighter', 'Max both moonlight boons']],
    collector: [['Collector', 'Discover every good'], ['Catalogued', 'Discover every good'], ['Hoarder', 'Discover every good']],
    polymath: [['Polymath', 'Complete every research'], ['Omniscient', 'Complete every research'], ['Archsage', 'Complete every study']],
    maxed: [['Fully upgraded', 'Max every research upgrade'], ['Maxed out', 'Max every research upgrade'], ['Fully enchanted', 'Max every lore boon']],
    thinktank: [['Think tank', 'Have labs study 1M goods'], ['Data lake', 'Have analyzers study 1M goods'], ['Ivory tower', 'Have scriptoria study 1M goods']],
    archivist: [['Archivist', 'Have labs study 500 systems dossiers'], ['Data hoarder', 'Have analyzers study 500 archives'], ['Keeper of codices', 'Have scriptoria study 500 codices']],
    zerowaste: [['Zero waste', 'Run recyclers and slag crushers 1M times'], ['Closed loop', 'Run reclaimers and compactors 1M times'], ['Nothing wasted', 'Run menders and ash mills 1M times']],
    sweep: [['Clean sweep', 'Wash 1M ores with flux'], ['True north', 'Recalibrate 1M ores with catalyst'], ['Purified', 'Cleanse 1M ores with salt']],
    swarm: [['Swarm', 'Make 1,000 drones'], ['Scout fleet', 'Make 1,000 scouts'], ['Flock', 'Make 1,000 familiars']],
    workforce: [['Workforce', 'Make 1,000 robots'], ['Synthetic legion', 'Make 1,000 androids'], ['Golem army', 'Make 1,000 golems']],
    constellation: [['Constellation', 'Make 500 satellites'], ['Probe network', 'Make 500 probes'], ['All-seeing', 'Make 500 orbs']],
    titanic: [['Titanic', 'Make 10,000 titanium'], ['Hull stock', 'Make 10,000 hullmetal'], ['Unbreakable', 'Make 10,000 adamant']],
    industry: [['Industrialist', 'Earn $100B in total'], ['Megacorp', 'Earn 100B cr in total'], ['Dragon’s hoard', 'Earn 100B gp in total']],
    mogul: [['Mogul', 'Earn $1T in total'], ['Galactic', 'Earn 1T cr in total'], ['Emperor', 'Earn 1T gp in total']],
    escape: [['Escape velocity', 'Make a rocket'], ['Maiden voyage', 'Make a starship'], ['Set sail', 'Make a galleon']],
    program: [['Space program', 'Make 1,000 rockets'], ['Fleet', 'Make 1,000 starships'], ['Sky fleet', 'Make 1,000 galleons']],
    armada: [['Armada', 'Make 100,000 rockets'], ['Galactic armada', 'Make 100,000 starships'], ['Grand armada', 'Make 100,000 galleons']],
    blueskies: [['Blue skies', 'Own 20 machines while the air clears all your smog'], ['Clean readings', 'Own 20 fabricators while the shielding absorbs all your radiation'], ['Fresh breeze', 'Own 20 contraptions while the warding clears all your miasma']],
    freshair: [['Fresh air', 'Burn 1,000 flux in scrubbers'], ['Shields up', 'Burn 1,000 catalyst in shield nodes'], ['Warded', 'Burn 1,000 salt in wardstones']],
    lightson: [['Lights on', 'Own 20 machines with no brownout'], ['Full power', 'Own 20 fabricators with no brownout'], ['Flowing mana', 'Own 20 contraptions with no drought']],
    sunny: [['Sunny side', 'Own 40 solar panels'], ['Sun catcher', 'Own 40 solar arrays'], ['Sun worship', 'Own 40 sun altars']],
    surplus: [['Surplus', 'Have twice the power you use, with 40+ machines'], ['Overcapacity', 'Have twice the energy you use, with 40+ fabricators'], ['Overflowing', 'Have twice the mana you use, with 40+ contraptions']],
    spotless: [['Spotless', 'Sell 10,000 goods that lost no purity on the way'], ['Zero drift', 'Sell 10,000 goods that lost no calibration on the way'], ['Unfaded', 'Sell 10,000 goods that lost no potency on the way']],
    tightship: [['Tight ship', 'Have 30 machines whose goods arrive less than a point the worse'], ['Tight orbit', 'Have 30 fabricators whose goods arrive less than a point the worse'], ['Short roads', 'Have 30 contraptions whose goods arrive less than a point the worse']],
    wellkept: [['Well kept', 'Own 20 machines, none worn past 10%'], ['Mint condition', 'Own 20 fabricators, none fatigued past 10%'], ['Well tended', 'Own 20 contraptions, none strained past 10%']],
    crewchief: [['Crew chief', 'Use 1,000 gears in maintenance depots'], ['Repair log', 'Use 1,000 rotors in repair bays'], ['Busy tinkers', 'Use 1,000 cogs in tinkeries']],
    overhaul: [['Overhaul', 'Have 10 maintenance depots at work at once'], ['Dry dock', 'Have 10 repair bays at work at once'], ['Tinker town', 'Have 10 tinkeries at work at once']],
    netzero: [['Net zero', 'Take out all the smog you make, with 40+ machines'], ['Rad neutral', 'Absorb all the radiation you make, with 40+ fabricators'], ['Purified air', 'Clear all the miasma you make, with 40+ contraptions']],
  },

  /* ---------- prestige mechanics: [name, teaser, what it does, the staff it brings] ---------- */
  level: {
    purity: [
      ['Purity', 'Not all ore is equal. Look closer at what comes off the trucks, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a purity, from 0 to 100%. Purer goods sell and teach for more, up to 2.3 times as much, and advanced machines turn away anything below their minimum. Better contracts buy purer ore, sorters can split a line by purity, and the flux washer cleans ore.',
        'New staff apply: Refiners make the goods of the machines around them purer, and Graders let those machines take goods under their minimum.'],
      ['Calibration', 'Not all ore is equal. Scan closer at what the cargo drops bring in, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a calibration, from 0 to 100%. Better calibrated goods sell and teach for more, up to 2.3 times as much, and advanced fabricators turn away anything below their minimum. Upgraded contracts bring in better calibrated ore, filters can split a line by calibration, and the recalibrator tunes ore up.',
        'New crew apply: Aligners raise the calibration of what the fabricators around them make, and Riggers let those fabricators take goods under their minimum.'],
      ['Potency', 'Not every stone is equal. Look closer at what the traders bring, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a potency, from 0 to 100%. More potent goods sell and teach for more, up to 2.3 times as much, and advanced contraptions turn away anything below their minimum. Better pacts buy more potent ore, sieves can split a line by potency, and the font cleanses ore.',
        'New hirelings apply: Enchanters make the goods of the contraptions around them more potent, and Hedge witches let those contraptions take goods under their minimum.'],
    ],
    pollution: [
      ['Pollution', 'Something in the air. The next factory\'s work will leave a mark on the sky, and someone will want paying for it.',
        'Purchasers, machines and sellers make smog as they work. Smog beyond what the air of your rooms can clear takes a share of every sale. Recycling waste, Clean mode and scrubbers cut it.',
        'New staff apply: Stewards cut the smog of the buildings around them, and an Epic or Legendary Air warden helps the air of a whole room clear more.'],
      ['Radiation', 'Something on the hull readings. The next station\'s work will leave it glowing, and someone will want paying for it.',
        'Cargo drops, fabricators and trade ports give off radiation as they work. Radiation beyond what the shielding of your modules can absorb takes a share of every sale. Reclaiming waste, Eco mode and shield nodes cut it.',
        'New crew apply: Rad techs cut the radiation of the buildings around them, and a Class A or Class S Shield chief helps the shielding of a whole module absorb more.'],
      ['Miasma', 'Something foul in the air. The next workshop\'s work will leave a stain on the sky, and someone will want paying for it.',
        'Traders\' carts, contraptions and market stalls give off miasma as they work. Miasma beyond what the warding of your chambers can clear takes a share of every sale. Mending waste, Pure mode and wardstones cut it.',
        'New hirelings apply: Cleansers cut the miasma of the buildings around them, and a Master or Archmage Wardmaster helps the warding of a whole chamber clear more.'],
    ],
    power: [
      ['Power', 'The lights flicker. The next factory will want more than the mains can give it.',
        'Purchasers and machines draw power while they work. Every room brings a little from the mains; solar panels and coal generators make more, though coal makes smog. When the floor wants more than it has, everything runs slower in proportion: a brownout, never a stop.',
        'New staff apply: Electricians cut what the buildings around them draw, and an Epic or Legendary Grid boss raises the mains of a whole room.'],
      ['Energy', 'The lights flicker. The next station will want more than the grid can give it.',
        'Cargo drops and fabricators draw energy while they work. Every module brings a little from the grid; solar arrays and carbon reactors make more, though carbon makes radiation. When the deck wants more than it has, everything runs slower in proportion: a brownout, never a stop.',
        'New crew apply: Sparks cut what the buildings around them draw, and a Class A or Class S Reactor chief raises the grid of a whole module.'],
      ['Mana', 'The candles gutter. The next workshop will want more than the wellspring can give it.',
        'Traders\' carts and contraptions draw mana while they work. Every chamber brings a little from the wellspring; sun altars and ember wells make more, though embers make miasma. When the floor wants more than it has, everything runs slower in proportion: a drought, never a stop.',
        'New hirelings apply: Channelers cut what the buildings around them draw, and a Master or Archmage Wellwarden raises the wellspring of a whole chamber.'],
    ],
    wear: [
      ['Wear', 'Things will start to rattle. The next factory\'s machines won\'t stay new for long.',
        'Machines wear as they run, and a worn machine runs a quarter slower; it takes a few minutes of work. Maintenance depots, fed with gears, keep the machines around them in repair and bring worn ones back to new.',
        'New staff apply: Mechanics make wear cost the machines around them less speed, and an Epic or Legendary Crew boss does it for a whole room.'],
      ['Fatigue', 'Things will start to rattle. The next station\'s fabricators won\'t stay new for long.',
        'Fabricators fatigue as they run, and a fatigued fabricator runs a quarter slower; it takes a few minutes of work. Repair bays, fed with rotors, keep the fabricators around them in repair and bring fatigued ones back to new.',
        'New crew apply: Droid techs make fatigue cost the fabricators around them less speed, and a Class A or Class S Chief engineer does it for a whole module.'],
      ['Strain', 'Things will start to creak. The next workshop\'s contraptions won\'t stay new for long.',
        'Contraptions strain as they run, and a strained contraption runs a quarter slower; it takes a few minutes of work. Tinkeries, fed with cogs, keep the contraptions around them in repair and bring strained ones back to new.',
        'New hirelings apply: Tinkers make strain cost the contraptions around them less speed, and a Master or Archmage Grand tinker does it for a whole chamber.'],
    ],
    rust: [
      ['Rust', 'Damp gets in. In the next factory, goods won\'t keep for long out on the belts.',
        'Goods lose purity as they ride: a point for every 3 belt tiles (splitters and sorters count; lifts and bridges don\'t). Short lines keep goods pure; Coated belts and Sealed lines, from research, slow it.',
        'New staff apply: Greasers slow rust on the belts around them, and an Epic or Legendary Line boss on a whole room\'s belts.'],
      ['Drift', 'Signals wander. In the next station, goods won\'t hold their calibration for long out on the rails.',
        'Goods lose calibration as they ride: a point for every 3 rail tiles (junctions and filters count; teleporters and flyovers don\'t). Short lines keep goods calibrated; Shielded rails and Sealed rails, from research, slow it.',
        'New crew apply: Rail techs slow drift on the rails around them, and a Class A or Class S Rail chief on a whole module\'s rails.'],
      ['Fading', 'The magic thins. In the next workshop, goods won\'t keep their potency for long out on the ley lines.',
        'Goods lose potency as they ride: a point for every 3 ley line tiles (forks and sieves count; portals and arches don\'t). Short lines keep goods potent; Warded leys and Bound leys, from your studies, slow it.',
        'New hirelings apply: Pathkeepers slow fading on the ley lines around them, and a Master or Archmage Pathmaster on a whole chamber\'s ley lines.'],
    ],
  },

  /* ---------- staff ---------- */
  rarity: {
    0: ['Common', 'Class D', 'Apprentice'],
    1: ['Uncommon', 'Class C', 'Journeyman|Journeymen'],
    2: ['Rare', 'Class B', 'Adept'],
    3: ['Epic', 'Class A', 'Master'],
    4: ['Legendary|Legendaries', 'Class S|Class S', 'Archmage'],
  },
  // Job titles, by a perk's stat and target. A member of staff is named for their first perk.
  perk: {
    'speed:buyer': ['Buyer', 'Quartermaster', 'Peddler'],
    'speed:smelt': ['Smelter', 'Plasma tech', 'Forgewright'],
    'speed:parts': ['Machinist', 'Fabber', 'Artificer'],
    'speed:combine': ['Chemist', 'Synthesist', 'Alchemist'],
    'speed:assemble': ['Fitter', 'Integrator', 'Crafter'],
    'speed:any': ['Foreman|Foremen', 'Overseer', 'Taskmaster'],
    'yield:buyer': ['Haggler', 'Prospector', 'Bargainer'],
    'yield:smelt': ['Metallurgist', 'Alloyist', 'Runesmith'],
    'yield:parts': ['Toolmaker', 'Nanosmith', 'Toolwright'],
    'yield:combine': ['Blender', 'Compounder', 'Brewer'],
    'yield:assemble': ['Inspector', 'Auditor', 'Appraiser'],
    'value:seller': ['Broker', 'Negotiator', 'Merchant'],
    'rp:lab': ['Scientist', 'Xenologist', 'Sage'],
    'purity:buyer': ['Assayer', 'Calibrator', 'Diviner'],
    'refine:machine': ['Refiner', 'Aligner', 'Enchanter'],
    'grade:machine': ['Grader', 'Rigger', 'Hedge witch|Hedge witches'],
    'smog:all': ['Steward', 'Rad tech', 'Cleanser'],
    'power:all': ['Electrician', 'Sparks|Sparks', 'Channeler'],
    'wear:machine': ['Mechanic', 'Droid tech', 'Tinker'],
    'rust:belt': ['Greaser', 'Rail tech', 'Pathkeeper'],
    'air:room': ['Air warden', 'Shield chief', 'Wardmaster'],
    'mains:room': ['Grid boss|Grid bosses', 'Reactor chief', 'Wellwarden'],
    'wear:room': ['Crew boss|Crew bosses', 'Chief engineer', 'Grand tinker'],
    'rust:room': ['Line boss|Line bosses', 'Rail chief', 'Pathmaster'],
    'fix:fixer': ['Troubleshooter', 'Fault tech', 'Hearthkeeper'],
  },
  // Flaws, by stat and target. Several targets can share a name.
  flaw: {
    'value:seller': ['Pushover', 'Soft touch', 'Softheart'],
    'rp:lab': ['Chatterbox|Chatterboxes', 'Chatterbot', 'Gossip'],
    'speed:buyer': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler'],
    'speed:smelt': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler'],
    'speed:parts': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler'],
    'speed:combine': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler'],
    'speed:assemble': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler'],
    'wage:self': ['Pricey', 'Premium', 'Greedy'],
    'refine:machine': ['Sloppy', 'Glitchy', 'Bungler'],
    'smog:all': ['Smoker', 'Leaky', 'Blighted'],
    'power:all': ['Wasteful', 'Power hog', 'Drainer'],
    'wear:machine': ['Heavy-handed', 'Butterfingers', 'Ham-fisted'],
    'rust:belt': ['Careless', 'Scatterbrain', 'Forgetful'],
    'fix:fixer': ['Butterfingers', 'Fumbler', 'Clumsy'],
  },
  // Staff names, by position: a save keeps the industrial name and each skin shows the name in the same place.
  names: [
    ['Ada', 'Bram', 'Cleo', 'Dario', 'Edie', 'Faisal', 'Greta', 'Hollis', 'Ines', 'Juno', 'Kofi', 'Lupe',
      'Milo', 'Nia', 'Otto', 'Pilar', 'Quinn', 'Rafi', 'Sunny', 'Teo', 'Uma', 'Vera', 'Wren', 'Yusuf', 'Zed', 'Mags',
      'Hiro', 'Noor', 'Bex', 'Cato', 'Dell', 'Fern', 'Gil', 'Ivo', 'Lark', 'Moss', 'Opal', 'Pax', 'Sol', 'Tove'],
    ['Axa', 'Brix', 'Cyra', 'Dax', 'Eon', 'Fyx', 'Gaia', 'Hux', 'Io', 'Jett', 'Kael', 'Lux',
      'Mira', 'Nyx', 'Orin', 'Pike', 'Qix', 'Rho', 'Sora', 'Tal', 'Ume', 'Vex', 'Wyn', 'Yara', 'Zane', 'Mox',
      'Hal', 'Nova', 'Bix', 'Cass', 'Doc', 'Flint', 'Glim', 'Ixa', 'Lyra', 'Mako', 'Onyx', 'Pyx', 'Syl', 'Tycho'],
    ['Aldric', 'Brynja', 'Corwin', 'Dagny', 'Elowen', 'Fenwick', 'Gwyn', 'Halvard', 'Isolde', 'Jory', 'Kestrel', 'Linnea',
      'Merrick', 'Nessa', 'Osric', 'Perrin', 'Quenby', 'Rowan', 'Sigrun', 'Tamsin', 'Ulric', 'Vesna', 'Wystan', 'Ygraine', 'Zorya', 'Maud',
      'Hob', 'Nell', 'Briar', 'Cedric', 'Dunstan', 'Fenna', 'Godric', 'Ivor', 'Linden', 'Mabyn', 'Odo', 'Piers', 'Sabine', 'Thane'],
  ],

  /* ---------- modifiers and the like ---------- */
  tier: { // purity tiers, lowest first
    0: ['Crude', 'Rough', 'Inert'],
    1: ['Common', 'Standard', 'Faint'],
    2: ['Fine', 'Fine', 'Strong'],
    3: ['Pure', 'Precise', 'Potent'],
    4: ['Pristine', 'Exact', 'Mythic'],
  },
  op: { // operating modes
    std: ['Standard', 'Nominal', 'Steady'],
    clean: ['Clean', 'Eco', 'Pure'],
    over: ['Overdrive', 'Redline', 'Frenzy'],
  },
  group: { // kinds of machine: [heading in the build menu, the work as a noun, the work as a verb]
    smelt: [['Smelt', 'smelting', 'smelting'], ['Refine', 'refining', 'refining'], ['Forge', 'forging', 'forging']],
    parts: [['Shape', 'shaping', 'shaping'], ['Fabricate', 'fabrication', 'fabricating'], ['Shape', 'shaping', 'shaping']],
    combine: [['Combine', 'combining', 'combining'], ['Synthesize', 'synthesis', 'synthesizing'], ['Brew', 'brewing', 'brewing']],
    assemble: [['Assemble', 'assembly', 'assembling'], ['Integrate', 'integration', 'integrating'], ['Build', 'building', 'building']],
  },
  spent: { // where money went, in the ledger
    build: ['Buildings', 'Buildings', 'Buildings'],
    rooms: ['Rooms and walls', 'Modules and bulkheads', 'Chambers and walls'],
    tuning: ['Tuning', 'Tuning', 'Tuning'],
    contracts: ['Contracts', 'Contracts', 'Pacts'],
    staff: ['Hiring and seats', 'Crew and bunks', 'Hirelings and beds'],
    wages: ['Wages', 'Wages', 'Wages'],
    levy: ['Pollution levy', 'Radiation fines', 'Miasma tithe'],
    night: ['Night shift', 'Night cycle', 'Moonlight'],
    fixes: ['Fixers', 'Service fees', 'Cream for brownies'],
  },
  part: { // what counts toward having everything
    research: ['Research', 'Research', 'Lore'],
    miles: ['Milestones', 'Milestones', 'Deeds'],
    goods: ['Goods found', 'Goods found', 'Goods found'],
    rooms: ['Rooms', 'Modules', 'Chambers'],
    walls: ['Walls blasted', 'Bulkheads cut', 'Walls shattered'],
    ups: ['Upgrades', 'Upgrades', 'Boons'],
    tuning: ['Tuning', 'Tuning', 'Tuning'],
    night: ['Night shift', 'Night cycle', 'Moonlight'],
    seats: ['Seats', 'Bunks', 'Beds'],
  },

  /* ---------- the interface's own labels ---------- */
  tab: {
    floor: ['Floor', 'Deck', 'Floor'],
    research: ['Research', 'Research', 'Lore'],
    staff: ['Staff', 'Crew', 'Hirelings'],
    journal: ['Journal', 'Log', 'Chronicle'],
    menu: ['Menu', 'Menu', 'Menu'],
  },
  menu: { // the build menus (as short as the tools)
    ores: ['Ores', 'Mining', 'Traders'],
    make: ['Make', 'Fab', 'Craft'],
    route: ['Route', 'Route', 'Paths'],
    sell: ['Sell', 'Trade', 'Market'],
    plant: ['Plant', 'Utility', 'Arcana'],
  },
  tool: { // the pinned tools (keep them as short as these: the toolbar's buttons are narrow)
    select: ['Inspect', 'Scan', 'Scry'],
    move: ['Move', 'Move', 'Move'],
    erase: ['Delete', 'Delete', 'Banish'],
    belt: ['Belt', 'Rail', 'Ley'],
  },
  clue: { // what a research clue asks
    study: ['lab study', 'analysis', 'study'],
    make: ['make', 'make', 'craft'],
    sell: ['sell', 'sell', 'sell'],
    jam: ['seconds jammed', 'seconds jammed', 'seconds stuck'],
  },
  // The tutorial: [title, text] for each card, in order.
  tutorial: {
    0: [['Purchasers', 'This hatch is an ore purchaser. It buys iron ore and sends it out of its yellow arrow onto the belt. More are under Ores; each costs a little more than the last. Drag with the Belt tool to join things up.'],
      ['Cargo drops', 'This pod is a cargo drop. It brings in ferrite and sends it out of its yellow arrow onto the rail. More are under Mining; each costs a little more than the last. Drag with the Rail tool to join things up.'],
      ['Traders', 'This is a trader’s cart. It buys ironstone and sends it out of its yellow arrow onto the ley line. More are under Traders; each costs a little more than the last. Drag with the Ley tool to join things up.']],
    1: [['Machines', 'The smelter turns ore into iron ingots. Goods go in at green arrows and come out at yellow ones. One purchaser keeps two smelters busy, so this line has room for another. Every machine is under Make.'],
      ['Fabricators', 'The plasma smelter turns ferrite into ferrobars. Goods go in at green arrows and come out at yellow ones. One cargo drop keeps two smelters busy, so this line has room for another. Every fabricator is under Fabricate.'],
      ['Contraptions', 'The forge turns ironstone into iron. Goods go in at green arrows and come out at yellow ones. One trader’s cart keeps two forges busy, so this line has room for another. Every contraption is under Craft.']],
    2: [['Sellers', 'The seller pays for whatever reaches its open side. Each step of making is worth more than the last. Your money, and what you earn a second, are at the top.'],
      ['Trade ports', 'The trade port pays for whatever reaches its open side. Each step of making is worth more than the last. Your credits, and what you earn a second, are at the top.'],
      ['Market stalls', 'The market stall pays for whatever reaches its open side. Each step of making is worth more than the last. Your gold, and what you earn a second, are at the top.']],
    3: [['Pause and speed', '⏸ stops the floor so you can plan: you can still build and delete, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as warp to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the deck so you can plan: you can still build and delete, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as warp to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the floor so you can plan: you can still build and banish, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as haste to play back at 2× or 4×.']],
    4: [['Unlocking more', 'Most of the game is hidden at first. Goals turn up in the Journal, and reaching one unlocks something new, starting with labs. Labs turn goods into research points, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Goals turn up in the Log, and reaching one unlocks something new, starting with analyzers. Analyzers turn goods into data, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Deeds turn up in the Chronicle, and doing one unlocks something new, starting with scriptoria. Scriptoria turn goods into lore, and ideas show up as ??? clues to chase. Tap any i for help.']],
  },

  /* ---------- words that run through the interface's sentences ---------- */
  term: {
    factory: ['factory|factories', 'station', 'workshop'],
    floor: ['floor', 'deck', 'floor'],
    room: ['room', 'module', 'chamber'],
    wall: ['wall', 'bulkhead', 'wall'],
    blast: ['blast', 'cut', 'shatter'],
    blasted: ['blasted', 'cut', 'shattered'],
    belt: ['belt', 'rail', 'ley line'],
    machine: ['machine', 'fabricator', 'contraption'],
    staff: ['staff|staff', 'crew|crew', 'hirelings|hirelings'],
    staffer: ['staffer', 'crewmate', 'hireling'],
    member: ['member of staff|members of staff', 'crewmate', 'hireling'], // "up to 3 members of staff"
    onstaff: ['on staff', 'in the crew', 'among your hirelings'], // "everyone on staff"
    scrubbing: ['scrubbing', 'shielding', 'warding'], // what a working scrubber is doing
    seat: ['seat', 'bunk', 'bed'],
    purchaser: ['purchaser', 'cargo drop', 'trader’s cart'],
    buys: ['purchaser', 'drop', 'cart'], // after a good's name: "Iron ore purchaser", "Ferrite drop"
    smelter: ['smelter', 'refiner', 'forge'], // the first machines, as a kind
    generator: ['generator', 'reactor', 'well'],
    panel: ['panel', 'array', 'altar'],
    depot: ['depot', 'repair bay', 'tinkery|tinkeries'],
    dossier: ['dossier', 'archive', 'codex|codices'],
    partition: ['partition', 'bulkhead', 'inner wall'],
    sentup: ['sent up', 'sent through', 'sent through'], // goods and a lift
    nightshift: ['night-shift', 'night-cycle', 'moonlight'],
    learn: ['research', 'research', 'study'], // the verb
    contract: ['contract', 'contract', 'pact'],
    research: ['research|research', 'research|research', 'lore|lore'],
    rp: ['research points|research points', 'data|data', 'lore|lore'],
    milestone: ['milestone', 'milestone', 'deed'],
    upgrade: ['upgrade', 'upgrade', 'boon'],
    warp: ['warp|warp', 'warp|warp', 'haste|haste'],
    purity: ['purity|purity', 'calibration|calibration', 'potency|potency'],
    pure: ['pure', 'calibrated', 'potent'],
    purer: ['purer', 'better calibrated', 'more potent'],
    smog: ['smog|smog', 'radiation|radiation', 'miasma|miasma'],
    air: ['air', 'shielding', 'warding'],
    levy: ['levy|levies', 'fine', 'tithe'],
    power: ['power|power', 'energy|energy', 'mana|mana'],
    kW: ['kW|kW', 'MW|MW', 'motes|motes'],
    mains: ['mains|mains', 'grid', 'wellspring'],
    mainsgive: ['give', 'gives', 'gives'], // "the mains give", "the grid gives"
    brownout: ['brownout', 'brownout', 'drought'],
    wear: ['wear|wear', 'fatigue|fatigue', 'strain|strain'],
    worn: ['worn', 'fatigued', 'strained'],
    rust: ['rust|rust', 'drift|drift', 'fading|fading'],
    rustverb: ['rust', 'drift', 'fade'], // "belts rust faster"
    rusts: ['rusts', 'drifts', 'fades'],
  },

  /* ---------- money and research points, as numbers are shown ---------- */
  money: [['$', ''], ['', ' cr'], ['', ' gp']], // before and after the figure
  rp: ['RP', 'data', 'lore'],
};

/* ---------- looking things up ---------- */
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
let at = 0; // the skin in use
const skin = () => SKINS[at].id;
const skinAt = () => at;
/* Changes the skin in use; an unknown id means the first. Returns the id now in use. */
function use(id) { const k = SKINS.findIndex(s => s.id === id); at = k < 0 ? 0 : k; return SKINS[at].id; }
const raw = (table, key, field = 0, k = at) => {
  const e = DICT[table] && DICT[table][key];
  if (!e) throw new Error(`No ${table} "${key}" in the dictionary`);
  const v = e[k];
  return Array.isArray(v) ? v[field] : v;
};
const head = s => s.split('|')[0];
/* A name in the skin in use: word('item', 'iron_ore') is "Iron ore", "Ferrite" or "Ironstone". */
const word = (table, key, field = 0, k = at) => head(raw(table, key, field, k));
/* The industrial name: what a save keeps where it keeps a name at all (staff names and titles). */
const canon = (table, key, field = 0) => word(table, key, field, 0);
/* Plural of a name or term: its own "|plural" if it gives one, otherwise the usual English endings. */
function plural(table, key, field = 0, k = at) {
  const v = raw(table, key, field, k), bar = v.indexOf('|');
  return bar >= 0 ? v.slice(bar + 1) : pluralOf(v);
}
function pluralOf(w) {
  if (/(s|x|z|ch|sh)$/.test(w)) return w + 'es';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
const names = (k = at) => DICT.names[k];
/* A staff member's name in the skin in use, from the industrial name a save keeps. */
const staffName = name => { const i = DICT.names[0].indexOf(name); return i >= 0 ? DICT.names[at][i] : name; };
const cash = text => DICT.money[at][0] + text + DICT.money[at][1];
const rpUnit = () => DICT.rp[at];
const article = w => (/^[aeiouAEIOU]/.test(w) && !/^(uni|eu|one)/i.test(w) ? 'an ' : 'a ') + w;
const lowerFirst = w => w && w[0].toLowerCase() + w.slice(1);
const upperFirst = w => w && w[0].toUpperCase() + w.slice(1);

/* Fills in the tokens in a piece of text (see the top of this file). An unknown token is left as it is, so a
   typo shows on screen and the tests catch it. */
const TOKEN = /\{([A-Za-z][\w]*)(?::([\w*]+))?(?:\/([sla]+))?\}/g;
function tr(text) {
  if (typeof text !== 'string' || text.indexOf('{') < 0) return text;
  return text.replace(TOKEN, (all, a, key, mods) => resolve(a, key, mods) || all);
}
function resolve(a, key, mods = '') {
  // A capital first letter ({Belt}, {Build:split}) asks for a capital at the start of what comes out.
  const name = own(DICT, a) || own(DICT.term, a) ? a : lowerFirst(a), cap = name !== a;
  let w;
  if (key !== undefined) {
    if (!own(DICT, name) || !own(DICT[name], key) || name === 'term') return null;
    w = mods.includes('s') ? plural(name, key) : word(name, key);
  } else {
    if (!own(DICT.term, name)) return null;
    w = mods.includes('s') ? plural('term', name) : word('term', name);
  }
  if (mods.includes('l')) w = lowerFirst(w);
  if (mods.includes('a')) w = article(w);
  return cap ? upperFirst(w) : w;
}
/* Gives `obj` properties that read their names from the dictionary, in whatever skin is in use when read:
   named(ITEMS.slag, 'item', 'slag', ['n']) makes ITEMS.slag.n "Slag", "Residue" or "Ash". */
function named(obj, table, key, fields) {
  raw(table, key); // fail at once if the dictionary lacks it
  fields.forEach((f, i) => Object.defineProperty(obj, f, { get: () => word(table, key, i), enumerable: true, configurable: true }));
  return obj;
}

const api = { SKINS, DICT, use, skin, skinAt, word, canon, plural, pluralOf, names, staffName, cash, rpUnit, article, lowerFirst, upperFirst, tr, resolve, named, TOKEN };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.FW = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

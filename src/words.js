/* The master dictionary: every name and word the game shows, in each skin. The engine and the interface refer to
   things only by id and look their names up here, so a new good, machine or idea is named once, in this file, for
   every skin. A test fails if any id lacks a name in any skin, or a name here belongs to nothing.

   Each entry lists the skins in order: [industrial, sci-fi, fantasy, agrarian]. An entry with several fields (a name and a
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
  // `first`: a new factory can pick it; the rest open at prestige 1.
  { id: 'industrial', n: 'Foundry Floor', d: 'Brick, timber and furnaces: the factory as it began.', ready: true, first: true },
  { id: 'scifi', n: 'Star Foundry', d: 'An orbital fabrication station, mining asteroids to build starships.', ready: true },
  { id: 'fantasy', n: 'Arcane Works', d: 'An enchanted workshop of forges and familiars, building sky galleons.', ready: true },
  { id: 'agrarian', n: 'Harvest Home', d: 'A farm estate of fields, presses and ovens, laying on harvest feasts.', ready: true, first: true },
];

const DICT = {
  /* ---------- goods ---------- */
  item: {
    iron_ore: ['Iron ore', 'Ferrite', 'Ironstone', 'Wheat|Wheat'],
    copper_ore: ['Copper ore', 'Cuprite', 'Malachite', 'Grapes|Grapes'],
    coal: ['Coal', 'Carbon', 'Emberstone', 'Firewood|Firewood'],
    sand: ['Sand', 'Silica', 'Moonsand', 'Milk|Milk'],
    gold_ore: ['Gold ore', 'Aurite', 'Goldstone', 'Honeycomb'],
    bauxite: ['Bauxite', 'Alumite', 'Glimmerstone', 'Apples|Apples'],
    lithium: ['Lithium', 'Ionite', 'Wisp', 'Cucumbers|Cucumbers'],
    titanium_ore: ['Titanium ore', 'Titanite', 'Darkstone', 'Timber|Timber'],
    rare_earth: ['Rare earth', 'Xenite', 'Dragonbone', 'Eggs|Eggs'],
    slag: ['Slag', 'Residue', 'Ash', 'Mulch|Mulch'],
    scrap: ['Scrap', 'Debris', 'Shards', 'Crumbs|Crumbs'],
    iron_ingot: ['Iron ingot', 'Ferrobar', 'Iron', 'Flour|Flour'],
    copper_ingot: ['Copper ingot', 'Cuprobar', 'Copper', 'Must|Must'],
    glass: ['Glass', 'Silicon', 'Crystal', 'Butter|Butter'],
    gold_ingot: ['Gold ingot', 'Aurobar', 'Gold', 'Honey|Honey'],
    aluminium: ['Aluminium', 'Aerium', 'Mithril', 'Cider|Cider'],
    plate: ['Iron plate', 'Plating', 'Plate', 'Dough|Dough'],
    wire: ['Copper wire', 'Filament', 'Filigree', 'Wine|Wine'],
    gear: ['Gear', 'Rotor', 'Cog', 'Bread|Bread'],
    lens: ['Lens|Lenses', 'Optic', 'Prism', 'Cheese|Cheese'],
    foil: ['Foil', 'Film', 'Leaf|Leaves', 'Vinegar|Vinegar'],
    steel: ['Steel', 'Durasteel', 'Bluesteel', 'Biscuit'],
    beam: ['Steel beam', 'Strut', 'Spar', 'Pie'],
    motor: ['Motor', 'Dynamo', 'Clockwork', 'Picnic basket'],
    circuit: ['Circuit', 'Wafer', 'Rune', 'Sauce'],
    cell: ['Battery cell', 'Powercell', 'Soulgem', 'Pickles|Pickles'],
    chip: ['Chip', 'Qubit', 'Sigil', 'Glaze|Glaze'],
    engine: ['Engine', 'Reactor', 'Mainspring', 'Hamper'],
    sensor: ['Sensor', 'Scanner', 'Oculus|Oculi', 'Cheeseboard'],
    computer: ['Computer', 'Cortex|Cortices', 'Grimoire', 'Roast'],
    drone: ['Drone', 'Scout', 'Familiar', 'Picnic'],
    robot: ['Robot', 'Android', 'Golem', 'Banquet'],
    satellite: ['Satellite', 'Probe', 'Orb', 'Buffet'],
    flux: ['Flux', 'Catalyst', 'Salt', 'Compost|Compost'],
    assay_report: ['Assay report', 'Survey', 'Notes|Notes', 'Recipe'],
    stress_report: ['Stress report', 'Simulation', 'Treatise', 'Cookbook'],
    dossier: ['Systems dossier', 'Archive', 'Codex|Codices', 'Almanac'],
    titanium: ['Titanium', 'Hullmetal', 'Adamant', 'Planks|Planks'],
    magnet: ['Magnet', 'Magcore', 'Lodestone', 'Batter|Batter'],
    frame: ['Airframe', 'Hull', 'Keel', 'Long table'],
    servo: ['Servo', 'Actuator', 'Armature', 'Cake'],
    fuel: ['Rocket fuel', 'Plasma', 'Dragonfire', 'Kindling|Kindling'],
    thruster: ['Thruster', 'Warp coil', 'Skysail', 'Bonfire'],
    avionics: ['Avionics|Avionics', 'Navcom', 'Astrolabe', 'Tea service'],
    rocket: ['Rocket', 'Starship', 'Galleon', 'Harvest feast'],
  },

  /* ---------- machines ---------- */
  machine: {
    smelter: ['Iron smelter', 'Plasma smelter', 'Forge', 'Grist mill'],
    blast: ['Blast furnace', 'Arc furnace', 'Great forge', 'Roller mill'],
    crucible: ['Copper crucible', 'Ion crucible', 'Crucible', 'Grape press'],
    kiln: ['Glass kiln', 'Crystallizer', 'Crystal kiln', 'Butter churn'],
    refinery: ['Gold refinery', 'Aurite refinery', 'Alembic', 'Honey press'],
    electro: ['Electrolyzer', 'Ion separator', 'Moonforge', 'Cider press'],
    crusher: ['Slag crusher', 'Compactor', 'Ash mill', 'Milking stall'],
    recycler: ['Recycler', 'Reclaimer', 'Mender', 'Crumb mill'],
    press: ['Plate press|Plate presses', 'Stamper', 'Anvil', 'Kneading trough'],
    drawer: ['Wire drawer', 'Spinner', 'Spinning wheel', 'Wine vat'],
    cutter: ['Gear cutter', 'Lathe', 'Cog bench|Cog benches', 'Bread oven'],
    grinder: ['Lens grinder', 'Polisher', 'Prism cutter', 'Cheese press'],
    roller: ['Foil roller', 'Laminator', 'Leafbeater', 'Vinegar barrel'],
    beammill: ['Beam mill', 'Extruder', 'Spar mill', 'Pie oven'],
    converter: ['Steel converter', 'Alloy vat', 'Tempering vat', 'Griddle'],
    winder: ['Motor winder', 'Dynamo winder', 'Spring winder', 'Basket weaver'],
    etcher: ['Circuit etcher', 'Lithographer', 'Rune carver', 'Stockpot'],
    chipfab: ['Chip fab', 'Qubit fab', 'Sigil press|Sigil presses', 'Glaze pot'],
    cellplant: ['Cell plant', 'Cell forge', 'Soulbinder', 'Pickling crock'],
    bench: ['Sensor bench|Sensor benches', 'Scanner works|Scanner works', 'Oculist', 'Cheesemonger'],
    motorshop: ['Engine works|Engine works', 'Reactor works|Reactor works', 'Springworks|Springworks', 'Hamper packer'],
    compute: ['Computer plant', 'Mind forge', 'Bindery|Binderies', 'Roasting spit'],
    dronebay: ['Drone hangar', 'Scout bay', 'Menagerie', 'Picnic ground'],
    robotshop: ['Robot foundry|Robot foundries', 'Android foundry|Android foundries', 'Golemworks|Golemworks', 'Banquet range'],
    satbay: ['Satellite bay', 'Probe bay', 'Orb sanctum', 'Buffet bar'],
    fluxmill: ['Flux mill', 'Catalyzer', 'Salt still', 'Compost heap'],
    washer: ['Flux washer', 'Recalibrator', 'Font', 'Compost bed'],
    assaylab: ['Assay lab', 'Surveyor', 'Scribe desk', 'Recipe desk'],
    stresslab: ['Stress lab', 'Sim lab', 'Scholarium|Scholaria', 'Cookery|Cookeries'],
    analytics: ['Analytics lab', 'Data vault', 'Great library|Great libraries', 'Printing press|Printing presses'],
    tifurnace: ['Titanium furnace', 'Hull foundry|Hull foundries', 'Deep furnace', 'Saw bench|Saw benches'],
    magnetizer: ['Magnetizer', 'Polarizer', 'Lodecaller', 'Batter bowl'],
    welder: ['Frame welder', 'Hull welder', 'Keel yard', 'Joiner’s bench|Joiner’s benches'],
    fuelplant: ['Fuel blender', 'Plasma still', 'Fire vat', 'Chopping block'],
    servoline: ['Servo line', 'Actuator line', 'Armature bench|Armature benches', 'Icing table'],
    thrusterworks: ['Thruster works|Thruster works', 'Coil works|Coil works', 'Sailmaker', 'Bonfire yard'],
    avionics: ['Avionics bay', 'Navcom bay', 'Observatory|Observatories', 'Tea urn'],
    rocketyard: ['Rocket yard', 'Shipyard', 'Skydock', 'Festival field'],
  },

  /* ---------- everything else you can build ---------- */
  build: {
    belt: ['Belt', 'Grav-rail', 'Ley line', 'Cart track'],
    buyer: ['Ore purchaser', 'Cargo drop', 'Trader’s cart', 'Produce crate'],
    seller: ['Seller', 'Trade port', 'Market stall', 'Farm stand'],
    lab: ['Lab', 'Analyzer', 'Scriptorium|Scriptoria', 'Tasting table'],
    split: ['Splitter', 'Junction', 'Fork', 'Signpost'],
    bridge: ['Bridge', 'Flyover', 'Arch|Arches', 'Stile'],
    sorter: ['Sorter', 'Filter', 'Sieve', 'Sorting table'],
    lift: ['Lift', 'Teleporter', 'Portal', 'Hoist'],
    exit: ['Lift exit', 'Teleporter pad', 'Portal exit', 'Hoist drop'],
    center: ['Research center', 'Science hub', 'Academy|Academies', 'Grange hall'],
    bigsell: ['Wholesale dock', 'Trade hub', 'Bazaar', 'Farmers’ market'],
    biglab: ['Lab hall', 'Analysis wing', 'Lecture hall', 'Tasting hall'],
    scrubber: ['Scrubber', 'Shield node', 'Wardstone', 'Bird table'],
    generator: ['Coal generator', 'Carbon reactor', 'Ember well', 'Traction engine'],
    depot: ['Maintenance depot', 'Repair bay', 'Tinkery|Tinkeries', 'Tool rack'],
    solar: ['Solar panel', 'Solar array', 'Sun altar', 'Treadwheel'],
    fixer: ['Tool crib', 'Service hub', 'Gnome nook', 'Bell post'],
  },

  /* ---------- rooms, by ROOMS' ids ---------- */
  room: {
    garage: ['Garage', 'Docking bay', 'Cellar', 'Cottage'],
    annex: ['Annex', 'Cargo hold', 'Undercroft', 'Barn'],
    mill: ['Mill', 'Hab wing', 'Watermill', 'Granary'],
    foundry: ['Foundry', 'Reactor ring', 'Dragon’s lair', 'Walled garden'],
    hangar: ['Hangar', 'Shuttle bay', 'Great hall', 'Tithe barn'],
    yard: ['Yard', 'Surface', 'Courtyard', 'Pasture'],
    works: ['Works', 'Twin hull', 'Twin keep', 'Stable block'],
    launch: ['Launch site', 'Mass driver', 'Sky harbour', 'Village green'],
    hidden: ['Hidden Room', 'Derelict vault', 'Lost crypt', 'Root cellar'],
  },

  /* ---------- research ---------- */
  research: {
    shaping: ['Shaping', 'Fabrication', 'Smithing', 'Kneading'],
    copper: ['Copper', 'Cuprite', 'Malachite', 'Vineyards'],
    logistics: ['Logistics', 'Rail networks', 'Leycraft', 'Cart tracks'],
    fixing: ['Troubleshooting', 'Fault response', 'Gnome lore', 'Odd jobs'],
    fixarm: ['Robot arms', 'Manipulator arms', 'Spectral hands', 'Grapple forks'],
    fixdrone: ['Fix-it drones', 'Repair swarms', 'Pixie swarms', 'Carrier pigeons'],
    assaying: ['Assaying', 'Spectrometry', 'Scrying', 'Ripeness tests'],
    turbo: ['Blast smelting', 'Arc smelting', 'Bellows', 'Water power'],
    wire: ['Wire drawing', 'Filament spinning', 'Filigree', 'Winemaking'],
    gears: ['Gear cutting', 'Rotor milling', 'Cogwork', 'Baking'],
    routing: ['Smart routing', 'Pathing AI', 'Ley divination', 'Signposting'],
    sensing: ['Clog sensing', 'Jam detection', 'Clog charms', 'Lane watching'],
    dock1: ['Double doors', 'Twin hatches', 'Side doors', 'Side gates'],
    dock2: ['Loading bays', 'Cargo bays', 'Loading yards', 'Cart bays'],
    dock3: ['Wide intake', 'Bulk intake', 'Great gates', 'Wide gates'],
    dock4: ['Open floor', 'Open deck', 'Open halls', 'Open stalls'],
    timing: ['Time and motion', 'Throughput sims', 'Hourglass study', 'Field notes'],
    undo2: ['Second thoughts', 'Rollback', 'Second sight', 'Rethinking'],
    retool: ['Retooling', 'Reconfiguring', 'Rebinding', 'Rearranging'],
    drafting: ['Drafting', 'Schematics', 'Glyph copying', 'Pattern books'],
    recycling: ['Recycling', 'Reclamation', 'Mending', 'Gleaning'],
    alloys: ['Alloys', 'Composites', 'Transmutation', 'Ovens'],
    lube: ['Lubrication', 'Nano-lubricant', 'Unguents', 'Goose grease'],
    modes: ['Operating modes', 'Run profiles', 'Temperaments', 'Farming methods'],
    glass: ['Glassworks', 'Silicon', 'Crystalcraft', 'Dairying'],
    motors: ['Motors', 'Dynamos', 'Clockwork', 'Basketry'],
    beams: ['Rolled steel', 'Struts', 'Spars', 'Pie making'],
    ledger: ['Bookkeeping', 'Telemetry', 'Accounts', 'Farm accounts'],
    circuits: ['Circuits', 'Wafers', 'Runes', 'Sauces'],
    gold: ['Gold and chips', 'Aurite and qubits', 'Gold and sigils', 'Honey and glazes'],
    undo3: ['Hindsight', 'Deep rollback', 'Time weaving', 'Long memory'],
    archives: ['Plan library', 'Pattern vaults', 'Grimoires', 'Seed catalogues'],
    balance: ['Load balancing', 'Flow AI', 'Balance charms', 'Even loads'],
    assembly: ['Assembly', 'Integration', 'Craftsmanship', 'Hampers'],
    appraisal: ['Appraisal', 'Market analysis', 'Haggling', 'Market sense'],
    aluminium: ['Aluminium', 'Aerium', 'Mithril', 'Orchards'],
    computing: ['Computing', 'Cortex design', 'Spellbooks', 'Roasting'],
    batteries: ['Batteries', 'Powercells', 'Soulbinding', 'Pickling'],
    optics: ['Optics', 'Scanning', 'Far-seeing', 'Cheese boards'],
    fluxing: ['Fluxing', 'Catalysis', 'Salt alchemy', 'Composting'],
    reports: ['Assay reports', 'Surveys', 'Note-taking', 'Recipes'],
    testing: ['Stress testing', 'Simulation', 'Treatises', 'Cookbooks'],
    analytics: ['Systems analytics', 'Data archives', 'Codices', 'Almanacs'],
    precision: ['Precision tooling', 'Nano-tooling', 'Masterwork', 'Master cooking'],
    headhunting: ['Headhunting', 'Talent search', 'Town criers', 'Hiring fairs'],
    drones: ['Drones', 'Scouts', 'Familiars', 'Picnics'],
    robotics: ['Robotics', 'Androids', 'Golemcraft', 'Banquets'],
    orbital: ['Orbital', 'Probes', 'Scrying orbs', 'Buffets'],
    titanium: ['Titanium', 'Hullmetal', 'Adamant', 'Woodland'],
    magnetics: ['Magnetics', 'Magcores', 'Lodestones', 'Poultry'],
    propellant: ['Propellants', 'Plasma', 'Dragonfire', 'Kindling'],
    airframes: ['Airframes', 'Hulls', 'Keels', 'Long tables'],
    servos: ['Servos', 'Actuators', 'Armatures', 'Cakes'],
    thrust: ['Thrusters', 'Warp coils', 'Skysails', 'Bonfires'],
    avionics: ['Avionics', 'Navcom', 'Astrolabes', 'Tea parties'],
    rocketry: ['Rocketry', 'Starships', 'Galleons', 'Harvest festival'],
    finetune: ['Fine tuning', 'Microtuning', 'Fine craft', 'Perfecting'],
    personnel: ['Personnel office', 'Crew office', 'Guildhall', 'Farm office'],
    quarters: ['Staff quarters', 'Crew quarters', 'Lodgings', 'Bunkhouse'],
    township: ['Company town', 'Colony', 'Guild town', 'Village'],
    scrubbing: ['Scrubbing', 'Shielding', 'Warding', 'Bird tables'],
    catalysts: ['Catalysts', 'Rad sinks', 'Incense', 'Herb borders'],
    stacks: ['Tall stacks', 'Exhaust vents', 'Wind charms', 'Hedgerows'],
    solar: ['Solar power', 'Solar arrays', 'Sun altars', 'Treadwheels'],
    coalpower: ['Coal power', 'Carbon reactors', 'Ember wells', 'Traction engines'],
    drives: ['Efficient drives', 'Low-draw cores', 'Thrift charms', 'Lighter loads'],
    grid: ['Smart grid', 'Power AI', 'Ley weaving', 'Bigger stables'],
    upkeep: ['Upkeep', 'Repair bays', 'Tinkering', 'Tool racks'],
    hardened: ['Hardened parts', 'Reinforced parts', 'Runed parts', 'Oiled tools'],
    crews: ['Field crews', 'Repair drones', 'Wandering tinkers', 'Travelling smiths'],
    coating: ['Coated belts', 'Shielded rails', 'Warded leys', 'Covered carts'],
    sealed: ['Sealed lines', 'Sealed rails', 'Bound leys', 'Cold stores'],
  },

  /* ---------- upgrades bought with research: [name, what a level gives] ---------- */
  upgrade: {
    belt: [['Faster belts', '+25% belt speed'], ['Faster rails', '+25% rail speed'], ['Swifter leys', '+25% ley line speed'], ['Faster carts', '+25% track speed']],
    depth: [['Deeper belts', '+1 good per belt tile, packed closer'], ['Denser rails', '+1 good per rail tile, packed closer'], ['Deeper leys', '+1 good per ley line tile, packed closer'], ['Bigger carts', '+1 good per track tile, packed closer']],
    buy: [['Faster delivery', '+10% purchase rate'], ['Faster drops', '+10% cargo drop rate'], ['Swifter traders', '+10% trade rate'], ['Busier farms', '+10% produce crate rate']],
    assay: [['Better suppliers', '+2% ore purity'], ['Prime suppliers', '+2% ore calibration'], ['Honest traders', '+2% ore potency'], ['Better seed', '+2% crop freshness']],
    mach: [['Process methods', '+10% speed for every machine'], ['Process AI', '+10% speed for every fabricator'], ['Old recipes', '+10% speed for every contraption'], ['Better tools', '+10% speed for every workbench']],
    market: [['Better contracts', '+10% sale value'], ['Trade deals', '+10% sale value'], ['Better pacts', '+10% sale value'], ['Better deals', '+10% sale value']],
    labs: [['Lab methods', '+15% research'], ['Analysis methods', '+15% data'], ['Study methods', '+15% lore'], ['Sharper palates', '+15% know-how']],
    tick: [['Overclock', '+5% speed for purchasers, machines and belts alike'], ['Time dilation', '+5% speed for cargo drops, fabricators and rails alike'], ['Quickening', '+5% speed for traders, contraptions and ley lines alike'], ['Early risers', '+5% speed for produce crates, workbenches and tracks alike']],
    scouts: [['Talent scouts', '+1 reroll in the bank'], ['Talent AI', '+1 reroll in the bank'], ['Heralds', '+1 reroll in the bank'], ['Word of mouth', '+1 reroll in the bank']],
  },
  away: {
    cap: [['Night shift', '+4 hours away'], ['Night cycle', '+4 hours away'], ['Moonlight', '+4 hours away'], ['Lamplight', '+4 hours away']],
    eff: [['Remote monitoring', '+12.5% away rate'], ['Remote telemetry', '+12.5% away rate'], ['Crystal ball', '+12.5% away rate'], ['Farm dog', '+12.5% away rate']],
  },

  /* ---------- milestones: [name, goal] ---------- */
  milestone: {
    black: [['In the black', 'Earn $250 in total'], ['Solvent', 'Earn 250 cr in total'], ['First coin', 'Earn 250 gp in total'], ['First sale', 'Earn £250 in total']],
    supply: [['Supply chain', 'Own 4 ore purchasers'], ['Supply line', 'Own 4 cargo drops'], ['Caravan', 'Own 4 trader’s carts'], ['Well stocked', 'Own 4 produce crates']],
    curious: [['Curious minds', 'Have labs study 40 goods'], ['First data', 'Have analyzers study 40 goods'], ['Bookish', 'Have scriptoria study 40 goods'], ['Good taste', 'Have tasting tables taste 40 goods']],
    payroll: [['Payroll', 'Earn $2,000 in total'], ['Crew budget', 'Earn 2,000 cr in total'], ['Full purse', 'Earn 2,000 gp in total'], ['Wage day', 'Earn £2,000 in total']],
    line: [['Production line', 'Make 1,000 goods in machines'], ['Fab line', 'Make 1,000 goods in fabricators'], ['Busy hands', 'Make 1,000 goods in contraptions'], ['Busy kitchen', 'Make 1,000 goods on workbenches']],
    elbow: [['Elbow room', 'Open a second room'], ['Expansion', 'Open a second module'], ['New wing', 'Open a second chamber'], ['More land', 'Open a second plot']],
    fine: [['Fine work', 'Sell a good of Fine purity (55%+)'], ['In spec', 'Sell a good of Fine calibration (55%+)'], ['Strong stuff', 'Sell a good of Strong potency (55%+)'], ['Good crop', 'Sell a good of Good freshness (55%+)']],
    clock: [['Clockwork', 'Keep a room of 8+ machines 90% busy'], ['Synchronized', 'Keep a module of 8+ fabricators 90% busy'], ['Humming', 'Keep a chamber of 8+ contraptions 90% busy'], ['Well run', 'Keep a plot of 8+ workbenches 90% busy']],
    scholar: [['Scholar', 'Complete 6 research'], ['Analyst', 'Complete 6 research'], ['Bookworm', 'Complete 6 studies'], ['Green thumb', 'Complete 6 studies']],
    tinker: [['Tinkerer', 'Tune one kind of machine to level 3'], ['Tweaker', 'Tune one kind of fabricator to level 3'], ['Fiddler', 'Tune one kind of contraption to level 3'], ['Handy', 'Tune one kind of workbench to level 3']],
    trader: [['Trader', 'Earn $25,000 in total'], ['Dealer', 'Earn 25,000 cr in total'], ['Coin counter', 'Earn 25,000 gp in total'], ['Market day', 'Earn £25,000 in total']],
    pristine: [['Pristine', 'Sell a good of Pristine purity (85%+)'], ['Exacting', 'Sell a good of Exact calibration (85%+)'], ['Mythic', 'Sell a good of Mythic potency (85%+)'], ['Prize produce', 'Sell a good of Prize freshness (85%+)']],
    star: [['Star hire', 'Have a Legendary on staff'], ['S-rank', 'Have a Class S in your crew'], ['Archmage', 'Have an Archmage among your hirelings'], ['Squire', 'Have a Squire among your hands']],
    waste: [['Waste not', 'Run recyclers and slag crushers 300 times'], ['Reclaimer', 'Run reclaimers and compactors 300 times'], ['Thrifty', 'Run menders and ash mills 300 times'], ['Thrifty farm', 'Run milking stalls and crumb mills 300 times']],
    flawless: [['Flawless', 'Keep a room of 20+ machines 95% busy'], ['Zero downtime', 'Keep a module of 20+ fabricators 95% busy'], ['Spellbound', 'Keep a chamber of 20+ contraptions 95% busy'], ['Smooth harvest', 'Keep a plot of 20+ workbenches 95% busy']],
    professor: [['Professor', 'Complete 15 research'], ['Lead scientist', 'Complete 15 research'], ['Loremaster', 'Complete 15 studies'], ['Wise farmer', 'Complete 15 studies']],
    tycoon: [['Tycoon', 'Earn $1M in total'], ['Credit baron', 'Earn 1M cr in total'], ['Gold hoard', 'Earn 1M gp in total'], ['Landowner', 'Earn £1M in total']],
    automaton: [['Automaton', 'Make a robot'], ['Synthetic', 'Make an android'], ['It lives!', 'Make a golem'], ['First banquet', 'Make a banquet']],
    liftoff: [['Liftoff', 'Make a satellite'], ['First probe', 'Make a probe'], ['Far sight', 'Make an orb'], ['First buffet', 'Make a buffet']],
    washed: [['Clean ore', 'Wash 200 ores with flux'], ['Recalibrated', 'Recalibrate 200 ores with catalyst'], ['Cleansed', 'Cleanse 200 ores with salt'], ['Composted', 'Freshen 200 crops with compost']],
    peer: [['Peer review', 'Have labs study 50 reports'], ['Data review', 'Have analyzers study 50 reports'], ['Debate', 'Have scriptoria study 50 texts'], ['Second opinion', 'Have tasting tables read 50 recipes and books']],
    magnate: [['Magnate', 'Earn $100M in total'], ['Corporation', 'Earn 100M cr in total'], ['Treasury', 'Earn 100M gp in total'], ['Lord of the manor', 'Earn £100M in total']],
    mass: [['Mass production', 'Make 10M goods in machines'], ['Megafab', 'Make 10M goods in fabricators'], ['Endless toil', 'Make 10M goods in contraptions'], ['Bumper crop', 'Make 10M goods on workbenches']],
    topgrade: [['Top grade', 'Run a purchaser on the best contract'], ['Premium supply', 'Run a cargo drop on the best contract'], ['Royal pact', 'Run a trader’s cart on the best pact'], ['Best seed', 'Run a produce crate on the best deal']],
    perfect: [['Hundred percent', 'Sell a good of 100% purity'], ['Perfect calibration', 'Sell a good of 100% calibration'], ['Quintessence', 'Sell a good of 100% potency'], ['Picked this morning', 'Sell a good of 100% freshness']],
    symphony: [['Symphony', 'Keep a room of 40+ machines 97% busy'], ['Harmonic', 'Keep a module of 40+ fabricators 97% busy'], ['Chorus', 'Keep a chamber of 40+ contraptions 97% busy'], ['Harvest song', 'Keep a plot of 40+ workbenches 97% busy']],
    perfectionist: [['Perfectionist', 'Tune one kind of machine to level 10'], ['Optimizer', 'Tune one kind of fabricator to level 10'], ['Finicky', 'Tune one kind of contraption to level 10'], ['Fussy', 'Tune one kind of workbench to level 10']],
    clockmaker: [['Clockmaker', 'Tune every kind of machine to level 5'], ['Systems engineer', 'Tune every kind of fabricator to level 5'], ['Clocksmith', 'Tune every kind of contraption to level 5'], ['Well oiled', 'Tune every kind of workbench to level 5']],
    virtuoso: [['Virtuoso', 'Tune every kind of machine to level 10'], ['Prodigy', 'Tune every kind of fabricator to level 10'], ['Maestro', 'Tune every kind of contraption to level 10'], ['Master craftsman', 'Tune every kind of workbench to level 10']],
    grandmaster: [['Grand master', 'Tune every kind of machine to level 15'], ['Singularity', 'Tune every kind of fabricator to level 15'], ['Grand artificer', 'Tune every kind of contraption to level 15'], ['Blue ribbon', 'Tune every kind of workbench to level 15']],
    dreamteam: [['Dream team', 'Have 3 Legendaries on staff'], ['Elite squad', 'Have 3 Class S in your crew'], ['Council of mages', 'Have 3 Archmages among your hirelings'], ['Gentry', 'Have 3 Squires among your hands']],
    estate: [['Estate', 'Own every room'], ['Full station', 'Own every module'], ['Castle', 'Own every chamber'], ['Whole estate', 'Own every plot']],
    openplan: [['Open plan', 'Blast open every partition'], ['Open decks', 'Cut open every bulkhead'], ['No more walls', 'Shatter every inner wall'], ['Open fields', 'Knock down every hedge']],
    nightowl: [['Night owl', 'Max both night-shift upgrades'], ['Night watch', 'Max both night-cycle upgrades'], ['Moonlighter', 'Max both moonlight boons'], ['Lamplighter', 'Max both lamplight improvements']],
    collector: [['Collector', 'Discover every good'], ['Catalogued', 'Discover every good'], ['Hoarder', 'Discover every good'], ['Full larder', 'Discover every good']],
    polymath: [['Polymath', 'Complete every research'], ['Omniscient', 'Complete every research'], ['Archsage', 'Complete every study'], ['Know-it-all', 'Complete every study']],
    maxed: [['Fully upgraded', 'Max every research upgrade'], ['Maxed out', 'Max every research upgrade'], ['Fully enchanted', 'Max every lore boon'], ['Fully improved', 'Max every know-how improvement']],
    thinktank: [['Think tank', 'Have labs study 1M goods'], ['Data lake', 'Have analyzers study 1M goods'], ['Ivory tower', 'Have scriptoria study 1M goods'], ['Gourmet', 'Have tasting tables taste 1M goods']],
    archivist: [['Archivist', 'Have labs study 500 systems dossiers'], ['Data hoarder', 'Have analyzers study 500 archives'], ['Keeper of codices', 'Have scriptoria study 500 codices'], ['Well read', 'Have tasting tables read 500 almanacs']],
    zerowaste: [['Zero waste', 'Run recyclers and slag crushers 1M times'], ['Closed loop', 'Run reclaimers and compactors 1M times'], ['Nothing wasted', 'Run menders and ash mills 1M times'], ['Nothing goes to waste', 'Run milking stalls and crumb mills 1M times']],
    sweep: [['Clean sweep', 'Wash 1M ores with flux'], ['True north', 'Recalibrate 1M ores with catalyst'], ['Purified', 'Cleanse 1M ores with salt'], ['Rich soil', 'Freshen 1M crops with compost']],
    swarm: [['Swarm', 'Make 1,000 drones'], ['Scout fleet', 'Make 1,000 scouts'], ['Flock', 'Make 1,000 familiars'], ['Picnic season', 'Make 1,000 picnics']],
    workforce: [['Workforce', 'Make 1,000 robots'], ['Synthetic legion', 'Make 1,000 androids'], ['Golem army', 'Make 1,000 golems'], ['Feast days', 'Make 1,000 banquets']],
    constellation: [['Constellation', 'Make 500 satellites'], ['Probe network', 'Make 500 probes'], ['All-seeing', 'Make 500 orbs'], ['All you can eat', 'Make 500 buffets']],
    titanic: [['Titanic', 'Make 10,000 titanium'], ['Hull stock', 'Make 10,000 hullmetal'], ['Unbreakable', 'Make 10,000 adamant'], ['Timber yard', 'Make 10,000 planks']],
    industry: [['Industrialist', 'Earn $100B in total'], ['Megacorp', 'Earn 100B cr in total'], ['Dragon’s hoard', 'Earn 100B gp in total'], ['Gentleman farmer', 'Earn £100B in total']],
    mogul: [['Mogul', 'Earn $1T in total'], ['Galactic', 'Earn 1T cr in total'], ['Emperor', 'Earn 1T gp in total'], ['Lord of the shire', 'Earn £1T in total']],
    escape: [['Escape velocity', 'Make a rocket'], ['Maiden voyage', 'Make a starship'], ['Set sail', 'Make a galleon'], ['First feast', 'Make a harvest feast']],
    program: [['Space program', 'Make 1,000 rockets'], ['Fleet', 'Make 1,000 starships'], ['Sky fleet', 'Make 1,000 galleons'], ['Festival season', 'Make 1,000 harvest feasts']],
    armada: [['Armada', 'Make 100,000 rockets'], ['Galactic armada', 'Make 100,000 starships'], ['Grand armada', 'Make 100,000 galleons'], ['Land of plenty', 'Make 100,000 harvest feasts']],
    blueskies: [['Blue skies', 'Own 20 machines while the air clears all your smog'], ['Clean readings', 'Own 20 fabricators while the shielding absorbs all your radiation'], ['Fresh breeze', 'Own 20 contraptions while the warding clears all your miasma'], ['Clean barns', 'Own 20 workbenches while the wildlife clears all your vermin']],
    freshair: [['Fresh air', 'Burn 1,000 flux in scrubbers'], ['Shields up', 'Burn 1,000 catalyst in shield nodes'], ['Warded', 'Burn 1,000 salt in wardstones'], ['Birdsong', 'Feed 1,000 compost to bird tables']],
    lightson: [['Lights on', 'Own 20 machines with no brownout'], ['Full power', 'Own 20 fabricators with no brownout'], ['Flowing mana', 'Own 20 contraptions with no drought'], ['Full team', 'Own 20 workbenches with no slog']],
    sunny: [['Sunny side', 'Own 40 solar panels'], ['Sun catcher', 'Own 40 solar arrays'], ['Sun worship', 'Own 40 sun altars'], ['Round and round', 'Own 40 treadwheels']],
    surplus: [['Surplus', 'Have twice the power you use, with 40+ machines'], ['Overcapacity', 'Have twice the energy you use, with 40+ fabricators'], ['Overflowing', 'Have twice the mana you use, with 40+ contraptions'], ['Fresh horses', 'Have twice the horsepower you use, with 40+ workbenches']],
    spotless: [['Spotless', 'Sell 10,000 goods that lost no purity on the way'], ['Zero drift', 'Sell 10,000 goods that lost no calibration on the way'], ['Unfaded', 'Sell 10,000 goods that lost no potency on the way'], ['Farm fresh', 'Sell 10,000 goods that lost no freshness on the way']],
    tightship: [['Tight ship', 'Have 30 machines whose goods arrive less than a point the worse'], ['Tight orbit', 'Have 30 fabricators whose goods arrive less than a point the worse'], ['Short roads', 'Have 30 contraptions whose goods arrive less than a point the worse'], ['Short trips', 'Have 30 workbenches whose goods arrive less than a point the worse']],
    wellkept: [['Well kept', 'Own 20 machines, none worn past 10%'], ['Mint condition', 'Own 20 fabricators, none fatigued past 10%'], ['Well tended', 'Own 20 contraptions, none strained past 10%'], ['Spick and span', 'Own 20 workbenches, none weathered past 10%']],
    crewchief: [['Crew chief', 'Use 1,000 gears in maintenance depots'], ['Repair log', 'Use 1,000 rotors in repair bays'], ['Busy tinkers', 'Use 1,000 cogs in tinkeries'], ['Busy smithy', 'Use 1,000 bread in tool racks']],
    overhaul: [['Overhaul', 'Have 10 maintenance depots at work at once'], ['Dry dock', 'Have 10 repair bays at work at once'], ['Tinker town', 'Have 10 tinkeries at work at once'], ['Tool village', 'Have 10 tool racks at work at once']],
    netzero: [['Net zero', 'Take out all the smog you make, with 40+ machines'], ['Rad neutral', 'Absorb all the radiation you make, with 40+ fabricators'], ['Purified air', 'Clear all the miasma you make, with 40+ contraptions'], ['In balance', 'Clear all the vermin you make, with 40+ workbenches']],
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
      ['Freshness', 'Not every crop is equal. Look closer at what the produce crates bring in, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a freshness, from 0 to 100%. Fresher goods sell and teach for more, up to 2.3 times as much, and finer workbenches turn away anything below their minimum. Better deals buy fresher crops, sorting tables can split a track by freshness, and the compost bed freshens crops.',
        'New hands apply: Preservers make the goods of the workbenches around them fresher, and Scroungers let those workbenches take goods under their minimum.'],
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
      ['Vermin', 'Something is nibbling. The next farm’s work will draw rats and pests, and someone will want paying for the damage.',
        'Produce crates, workbenches and farm stands draw vermin as they work. Vermin beyond what the wildlife of your plots can clear takes a share of every sale. Composting waste, Organic mode and bird tables cut it.',
        'New hands apply: Ratcatchers cut the vermin of the buildings around them, and a Reeve or Squire Gamekeeper helps the wildlife of a whole plot clear more.'],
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
      ['Horsepower', 'The horses are tiring. The next farm will want more than its stables can give.',
        'Produce crates and workbenches draw horsepower while they work. Every plot brings a little from its stables; treadwheels and traction engines make more, though engines draw vermin. When the ground wants more than it has, everything runs slower in proportion: a slog, never a stop.',
        'New hands apply: Grooms cut what the buildings around them draw, and a Reeve or Squire Horsemaster raises the stables of a whole plot.'],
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
      ['Weathering', 'Things will start to creak. The next farm’s workbenches won’t stay new for long.',
        'Workbenches weather as they run, and a weathered workbench runs a quarter slower; it takes a few minutes of work. Tool racks, fed with bread, keep the workbenches around them in repair and bring weathered ones back to new.',
        'New hands apply: Blacksmiths make weathering cost the workbenches around them less speed, and a Reeve or Squire Master smith does it for a whole plot.'],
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
      ['Spoilage', 'Things go off. In the next farm, goods won’t stay fresh for long out on the tracks.',
        'Goods lose freshness as they ride: a point for every 3 track tiles (signposts and sorting tables count; hoists and stiles don’t). Short lines keep goods fresh; Covered carts and Cold stores, from your studies, slow it.',
        'New hands apply: Icemen slow spoilage on the tracks around them, and a Reeve or Squire Cellarer on a whole plot’s tracks.'],
    ],
  },

  /* ---------- staff ---------- */
  rarity: {
    0: ['Common', 'Class D', 'Apprentice', 'Labourer'],
    1: ['Uncommon', 'Class C', 'Journeyman|Journeymen', 'Yeoman|Yeomen'],
    2: ['Rare', 'Class B', 'Adept', 'Bailiff'],
    3: ['Epic', 'Class A', 'Master', 'Reeve'],
    4: ['Legendary|Legendaries', 'Class S|Class S', 'Archmage', 'Squire'],
  },
  // Job titles, by a perk's stat and target. A member of staff is named for their first perk.
  perk: {
    'speed:buyer': ['Buyer', 'Quartermaster', 'Peddler', 'Drover'],
    'speed:smelt': ['Smelter', 'Plasma tech', 'Forgewright', 'Miller'],
    'speed:parts': ['Machinist', 'Fabber', 'Artificer', 'Baker'],
    'speed:combine': ['Chemist', 'Synthesist', 'Alchemist', 'Cook'],
    'speed:assemble': ['Fitter', 'Integrator', 'Crafter', 'Caterer'],
    'speed:any': ['Foreman|Foremen', 'Overseer', 'Taskmaster', 'Gaffer'],
    'yield:buyer': ['Haggler', 'Prospector', 'Bargainer', 'Gleaner'],
    'yield:smelt': ['Metallurgist', 'Alloyist', 'Runesmith', 'Thresher'],
    'yield:parts': ['Toolmaker', 'Nanosmith', 'Toolwright', 'Pastry chef'],
    'yield:combine': ['Blender', 'Compounder', 'Brewer', 'Saucier'],
    'yield:assemble': ['Inspector', 'Auditor', 'Appraiser', 'Taster'],
    'value:seller': ['Broker', 'Negotiator', 'Merchant', 'Trader'],
    'rp:lab': ['Scientist', 'Xenologist', 'Sage', 'Agronomist'],
    'purity:buyer': ['Assayer', 'Calibrator', 'Diviner', 'Picker'],
    'refine:machine': ['Refiner', 'Aligner', 'Enchanter', 'Preserver'],
    'grade:machine': ['Grader', 'Rigger', 'Hedge witch|Hedge witches', 'Scrounger'],
    'smog:all': ['Steward', 'Rad tech', 'Cleanser', 'Ratcatcher'],
    'power:all': ['Electrician', 'Sparks|Sparks', 'Channeler', 'Groom'],
    'wear:machine': ['Mechanic', 'Droid tech', 'Tinker', 'Blacksmith'],
    'rust:belt': ['Greaser', 'Rail tech', 'Pathkeeper', 'Iceman|Icemen'],
    'air:room': ['Air warden', 'Shield chief', 'Wardmaster', 'Gamekeeper'],
    'mains:room': ['Grid boss|Grid bosses', 'Reactor chief', 'Wellwarden', 'Horsemaster'],
    'wear:room': ['Crew boss|Crew bosses', 'Chief engineer', 'Grand tinker', 'Master smith'],
    'rust:room': ['Line boss|Line bosses', 'Rail chief', 'Pathmaster', 'Cellarer'],
    'fix:fixer': ['Troubleshooter', 'Fault tech', 'Hearthkeeper', 'Handyman|Handymen'],
  },
  // Flaws, by stat and target. Several targets can share a name.
  flaw: {
    'value:seller': ['Pushover', 'Soft touch', 'Softheart', 'Gullible'],
    'rp:lab': ['Chatterbox|Chatterboxes', 'Chatterbot', 'Gossip', 'Daydreamer'],
    'speed:buyer': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder'],
    'speed:smelt': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder'],
    'speed:parts': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder'],
    'speed:combine': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder'],
    'speed:assemble': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder'],
    'wage:self': ['Pricey', 'Premium', 'Greedy', 'Costly'],
    'refine:machine': ['Sloppy', 'Glitchy', 'Bungler', 'Slapdash'],
    'smog:all': ['Smoker', 'Leaky', 'Blighted', 'Litterbug'],
    'power:all': ['Wasteful', 'Power hog', 'Drainer', 'Overfeeder'],
    'wear:machine': ['Heavy-handed', 'Butterfingers', 'Ham-fisted', 'Clumsy'],
    'rust:belt': ['Careless', 'Scatterbrain', 'Forgetful', 'Dozy'],
    'fix:fixer': ['Butterfingers', 'Fumbler', 'Clumsy', 'All thumbs'],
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
    ['Abe', 'Bess', 'Clem', 'Dot', 'Eli', 'Flo', 'Gus', 'Hattie', 'Ike', 'Jess', 'Kit', 'Lottie',
      'Mabel', 'Ned', 'Ollie', 'Peg', 'Queenie', 'Rufus', 'Silas', 'Tilly', 'Ulla', 'Violet', 'Walt', 'Yetta', 'Zeke', 'Maggie',
      'Hank', 'Nellie', 'Bert', 'Cora', 'Doris', 'Frank', 'Gertie', 'Ivy', 'Lou', 'Molly', 'Otis', 'Pip', 'Sam', 'Tom'],
  ],

  /* ---------- modifiers and the like ---------- */
  tier: { // purity tiers, lowest first
    0: ['Crude', 'Rough', 'Inert', 'Bruised'],
    1: ['Common', 'Standard', 'Faint', 'Plain'],
    2: ['Fine', 'Fine', 'Strong', 'Good'],
    3: ['Pure', 'Precise', 'Potent', 'Choice'],
    4: ['Pristine', 'Exact', 'Mythic', 'Prize'],
  },
  op: { // operating modes
    std: ['Standard', 'Nominal', 'Steady', 'Easy'],
    clean: ['Clean', 'Eco', 'Pure', 'Organic'],
    over: ['Overdrive', 'Redline', 'Frenzy', 'Rush'],
  },
  group: { // kinds of machine: [heading in the build menu, the work as a noun, the work as a verb]
    smelt: [['Smelt', 'smelting', 'smelting'], ['Refine', 'refining', 'refining'], ['Forge', 'forging', 'forging'], ['Press', 'pressing', 'pressing']],
    parts: [['Shape', 'shaping', 'shaping'], ['Fabricate', 'fabrication', 'fabricating'], ['Shape', 'shaping', 'shaping'], ['Prepare', 'preparing', 'preparing']],
    combine: [['Combine', 'combining', 'combining'], ['Synthesize', 'synthesis', 'synthesizing'], ['Brew', 'brewing', 'brewing'], ['Mix', 'mixing', 'mixing']],
    assemble: [['Assemble', 'assembly', 'assembling'], ['Integrate', 'integration', 'integrating'], ['Build', 'building', 'building'], ['Serve', 'serving', 'serving']],
  },
  spent: { // where money went, in the ledger
    build: ['Buildings', 'Buildings', 'Buildings', 'Buildings'],
    rooms: ['Rooms and walls', 'Modules and bulkheads', 'Chambers and walls', 'Plots and fences'],
    tuning: ['Tuning', 'Tuning', 'Tuning', 'Tuning'],
    contracts: ['Contracts', 'Contracts', 'Pacts', 'Deals'],
    staff: ['Hiring and seats', 'Crew and bunks', 'Hirelings and beds', 'Hands and cots'],
    wages: ['Wages', 'Wages', 'Wages', 'Wages'],
    levy: ['Pollution levy', 'Radiation fines', 'Miasma tithe', 'Vermin damage'],
    night: ['Night shift', 'Night cycle', 'Moonlight', 'Lamplight'],
    fixes: ['Fixers', 'Service fees', 'Gnome wages', 'Odd-job pay'],
  },
  part: { // what counts toward having everything
    research: ['Research', 'Research', 'Lore', 'Know-how'],
    miles: ['Milestones', 'Milestones', 'Deeds', 'Ribbons'],
    goods: ['Goods found', 'Goods found', 'Goods found', 'Goods found'],
    rooms: ['Rooms', 'Modules', 'Chambers', 'Plots'],
    walls: ['Walls blasted', 'Bulkheads cut', 'Walls shattered', 'Hedges cleared'],
    ups: ['Upgrades', 'Upgrades', 'Boons', 'Improvements'],
    tuning: ['Tuning', 'Tuning', 'Tuning', 'Tuning'],
    night: ['Night shift', 'Night cycle', 'Moonlight', 'Lamplight'],
    seats: ['Seats', 'Bunks', 'Beds', 'Cots'],
  },

  /* ---------- the interface's own labels ---------- */
  tab: {
    floor: ['Floor', 'Deck', 'Floor', 'Farm'],
    research: ['Research', 'Research', 'Lore', 'Almanac'],
    staff: ['Staff', 'Crew', 'Hirelings', 'Hands'],
    journal: ['Journal', 'Log', 'Chronicle', 'Diary'],
    menu: ['Menu', 'Menu', 'Menu', 'Menu'],
  },
  menu: { // the build menus (as short as the tools)
    ores: ['Ores', 'Mining', 'Traders', 'Farms'],
    make: ['Make', 'Fab', 'Craft', 'Cook'],
    route: ['Route', 'Route', 'Paths', 'Tracks'],
    sell: ['Sell', 'Trade', 'Market', 'Market'],
    plant: ['Plant', 'Utility', 'Arcana', 'Yard'],
  },
  tool: { // the pinned tools (keep them as short as these: the toolbar's buttons are narrow)
    select: ['Inspect', 'Scan', 'Scry', 'Look'],
    move: ['Move', 'Move', 'Move', 'Move'],
    erase: ['Delete', 'Delete', 'Banish', 'Clear'],
    belt: ['Belt', 'Rail', 'Ley', 'Track'],
  },
  clue: { // what a research clue asks
    study: ['lab study', 'analysis', 'study', 'taste'],
    make: ['make', 'make', 'craft', 'make'],
    sell: ['sell', 'sell', 'sell', 'sell'],
    jam: ['seconds jammed', 'seconds jammed', 'seconds stuck', 'seconds stuck'],
  },
  // The tutorial: [title, text] for each card, in order.
  tutorial: {
    0: [['Purchasers', 'This hatch is an ore purchaser. It buys iron ore and sends it out of its yellow arrow onto the belt. More are under Ores; each costs a little more than the last. Drag with the Belt tool to join things up.'],
      ['Cargo drops', 'This pod is a cargo drop. It brings in ferrite and sends it out of its yellow arrow onto the rail. More are under Mining; each costs a little more than the last. Drag with the Rail tool to join things up.'],
      ['Traders', 'This is a trader’s cart. It buys ironstone and sends it out of its yellow arrow onto the ley line. More are under Traders; each costs a little more than the last. Drag with the Ley tool to join things up.'],
      ['Produce crates', 'This is a produce crate. Wheat comes in from the fields and goes out of its yellow arrow onto the cart track. More are under Farms; each costs a little more than the last. Drag with the Track tool to join things up.']],
    1: [['Machines', 'The smelter turns ore into iron ingots. Goods go in at green arrows and come out at yellow ones. One purchaser keeps two smelters busy, so this line has room for another. Every machine is under Make.'],
      ['Fabricators', 'The plasma smelter turns ferrite into ferrobars. Goods go in at green arrows and come out at yellow ones. One cargo drop keeps two smelters busy, so this line has room for another. Every fabricator is under Fabricate.'],
      ['Contraptions', 'The forge turns ironstone into iron. Goods go in at green arrows and come out at yellow ones. One trader’s cart keeps two forges busy, so this line has room for another. Every contraption is under Craft.'],
      ['Workbenches', 'The grist mill turns wheat into flour. Goods go in at green arrows and come out at yellow ones. One produce crate keeps two mills busy, so this line has room for another. Every workbench is under Cook.']],
    2: [['Sellers', 'The seller pays for whatever reaches its open side. Each step of making is worth more than the last. Your money, and what you earn a second, are at the top.'],
      ['Trade ports', 'The trade port pays for whatever reaches its open side. Each step of making is worth more than the last. Your credits, and what you earn a second, are at the top.'],
      ['Market stalls', 'The market stall pays for whatever reaches its open side. Each step of making is worth more than the last. Your gold, and what you earn a second, are at the top.'],
      ['Farm stands', 'The farm stand pays for whatever reaches its open side. Each step of making is worth more than the last. Your money, and what you earn a second, are at the top.']],
    3: [['Pause and speed', '⏸ stops the floor so you can plan: you can still build and delete, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as warp to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the deck so you can plan: you can still build and delete, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as warp to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the floor so you can plan: you can still build and banish, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as haste to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the farm so you can plan: you can still build and clear, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as daylight to play back at 2× or 4×.']],
    4: [['Unlocking more', 'Most of the game is hidden at first. Goals turn up in the Journal, and reaching one unlocks something new, starting with labs. Labs turn goods into research points, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Goals turn up in the Log, and reaching one unlocks something new, starting with analyzers. Analyzers turn goods into data, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Deeds turn up in the Chronicle, and doing one unlocks something new, starting with scriptoria. Scriptoria turn goods into lore, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Ribbons turn up in the Diary, and winning one unlocks something new, starting with tasting tables. Tasting tables turn goods into almanac notes, and ideas show up as ??? clues to chase. Tap any i for help.']],
  },

  /* ---------- words that run through the interface's sentences ---------- */
  term: {
    factory: ['factory|factories', 'station', 'workshop', 'farm'],
    floor: ['floor', 'deck', 'floor', 'ground'],
    room: ['room', 'module', 'chamber', 'plot'],
    wall: ['wall', 'bulkhead', 'wall', 'fence'],
    blast: ['blast', 'cut', 'shatter', 'knock'],
    blasted: ['blasted', 'cut', 'shattered', 'knocked'],
    belt: ['belt', 'rail', 'ley line', 'track'],
    machine: ['machine', 'fabricator', 'contraption', 'workbench'],
    staff: ['staff|staff', 'crew|crew', 'hirelings|hirelings', 'hands|hands'],
    staffer: ['staffer', 'crewmate', 'hireling', 'hand'],
    member: ['member of staff|members of staff', 'crewmate', 'hireling', 'farmhand'], // "up to 3 members of staff"
    onstaff: ['on staff', 'in the crew', 'among your hirelings', 'on the farm'], // "everyone on staff"
    scrubbing: ['scrubbing', 'shielding', 'warding', 'hunting'], // what a working scrubber is doing
    seat: ['seat', 'bunk', 'bed', 'cot'],
    purchaser: ['purchaser', 'cargo drop', 'trader’s cart', 'produce crate'],
    buys: ['purchaser', 'drop', 'cart', 'crate'], // after a good's name: "Iron ore purchaser", "Ferrite drop"
    smelter: ['smelter', 'refiner', 'forge', 'mill'], // the first machines, as a kind
    generator: ['generator', 'reactor', 'well', 'engine'],
    panel: ['panel', 'array', 'altar', 'treadwheel'],
    depot: ['depot', 'repair bay', 'tinkery|tinkeries', 'tool rack'],
    dossier: ['dossier', 'archive', 'codex|codices', 'almanac'],
    partition: ['partition', 'bulkhead', 'inner wall', 'hedge'],
    sentup: ['sent up', 'sent through', 'sent through', 'sent up'], // goods and a lift
    nightshift: ['night-shift', 'night-cycle', 'moonlight', 'lamplight'],
    learn: ['research', 'research', 'study', 'study'], // the verb
    contract: ['contract', 'contract', 'pact', 'deal'],
    research: ['research|research', 'research|research', 'lore|lore', 'know-how|know-how'],
    rp: ['research points|research points', 'data|data', 'lore|lore', 'almanac notes|almanac notes'],
    milestone: ['milestone', 'milestone', 'deed', 'ribbon'],
    upgrade: ['upgrade', 'upgrade', 'boon', 'improvement'],
    warp: ['warp|warp', 'warp|warp', 'haste|haste', 'daylight|daylight'],
    purity: ['purity|purity', 'calibration|calibration', 'potency|potency', 'freshness|freshness'],
    pure: ['pure', 'calibrated', 'potent', 'fresh'],
    purer: ['purer', 'better calibrated', 'more potent', 'fresher'],
    smog: ['smog|smog', 'radiation|radiation', 'miasma|miasma', 'vermin|vermin'],
    air: ['air', 'shielding', 'warding', 'wildlife'],
    levy: ['levy|levies', 'fine', 'tithe', 'damage|damage'],
    power: ['power|power', 'energy|energy', 'mana|mana', 'horsepower|horsepower'],
    kW: ['kW|kW', 'MW|MW', 'motes|motes', 'hp|hp'],
    mains: ['mains|mains', 'grid', 'wellspring', 'stables|stables'],
    mainsgive: ['give', 'gives', 'gives', 'give'], // "the mains give", "the grid gives"
    brownout: ['brownout', 'brownout', 'drought', 'slog'],
    wear: ['wear|wear', 'fatigue|fatigue', 'strain|strain', 'weathering|weathering'],
    worn: ['worn', 'fatigued', 'strained', 'weathered'],
    rust: ['rust|rust', 'drift|drift', 'fading|fading', 'spoilage|spoilage'],
    rustverb: ['rust', 'drift', 'fade', 'spoil'], // "belts rust faster"
    rusts: ['rusts', 'drifts', 'fades', 'spoils'],
  },

  /* ---------- money and research points, as numbers are shown ---------- */
  money: [['$', ''], ['', ' cr'], ['', ' gp'], ['£', '']], // before and after the figure
  rp: ['RP', 'data', 'lore', 'notes'],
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

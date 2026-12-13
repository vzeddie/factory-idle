/* The master dictionary: every name and word the game shows, in each skin. The engine and the interface refer to
   things only by id and look their names up here, so a new good, machine or idea is named once, in this file, for
   every skin. A test fails if any id lacks a name in any skin, or a name here belongs to nothing.

   Each entry lists the skins in SKINS order, industrial first. An entry with several
   fields (a name and a description, say) gives each skin an array of them. "Name|Names" gives a plural that adding -s would get wrong.

   Text elsewhere can carry tokens that are filled in from here when it is shown (see tr):
     {term}          a word from `term`, as written: {belt} is "belt" in the industrial skin
     {Term}          the same with a capital: {Belt}
     {table:id}      a name from a table: {item:slag}, {build:seller}, {machine:crusher}
     .../s  .../l  .../a   plural, lower case first letter, with "a" or "an": {build:buyer/sla} is "ore purchasers"
                           (s and l), {build:seller/la} is "a seller" */
(function (root) {
'use strict';

/*@@LOOKS@@*/ // build.js cuts everything to the next marker down to the first look for the bare build
const SKINS = [
  // `ready`: its art is drawn (art-<id>.js). Until then a skin shows only in the dev build, with the industrial art.
  // `first`: a new factory can pick it; the rest open at prestige 1. `edu`: every good comes with a true fact (FACTS).
  { id: 'industrial', n: 'Foundry Floor', d: 'Brick, timber and furnaces: the factory as it began.', ready: true, first: true },
  { id: 'scifi', n: 'Star Foundry', d: 'An orbital fabrication station, mining asteroids to build starships.', ready: true },
  { id: 'fantasy', n: 'Arcane Works', d: 'An enchanted workshop of forges and familiars, building sky galleons.', ready: true },
  { id: 'agrarian', n: 'Harvest Home', d: 'A farm estate of fields, presses and ovens, laying on harvest feasts.', ready: true, first: true },
  { id: 'forestry', n: 'Greenwood', d: 'A tree nursery that grows seed into saplings, crosses and grafts new trees, and plants woodland. Every good comes with a true fact.', ready: true, first: true, edu: true },
  { id: 'reef', n: 'Living Reef', d: 'A coral nursery that rears spawn into larvae, crosses and grows corals, and plants them out as reefs. Every good comes with a true fact.', ready: true, first: true, edu: true },
  { id: 'encore', n: 'Encore', d: 'A band on the rise, turning hums and beats into songs and albums, and taking them on a world tour.', ready: true },
  { id: 'stardust', n: 'Stardust', d: 'The cosmos at work: stars fuse hydrogen into heavier elements, supernovae and neutron-star mergers forge the rest, and it all comes together as rocky planets. Every good comes with a true fact.', ready: true, first: true, edu: true },
];

const DICT = {
  /* ---------- goods ---------- */
  item: {
    iron_ore: ['Iron ore', 'Ferrite', 'Ironstone', 'Wheat|Wheat', 'Birch seed|Birch seed', 'Coral spawn|Coral spawn', 'Hum', 'Hydrogen|Hydrogen'],
    copper_ore: ['Copper ore', 'Cuprite', 'Malachite', 'Grapes|Grapes', 'Plane seed|Plane seed', 'Staghorn branch|Staghorn branches', 'Beat', 'Neon|Neon'],
    coal: ['Coal', 'Carbon', 'Emberstone', 'Firewood|Firewood', 'Wood chips|Wood chips', 'Rubble|Rubble', 'Feedback|Feedback', 'Gas cloud'],
    sand: ['Sand', 'Silica', 'Moonsand', 'Milk|Milk', 'Leaf mould|Leaf mould', 'Coral sand|Coral sand', 'Scribble', 'Dust|Dust'],
    gold_ore: ['Gold ore', 'Aurite', 'Goldstone', 'Honeycomb', 'Sycamore flowers|Sycamore flowers', 'Elkhorn spawn|Elkhorn spawn', 'Brainwave', 'Neutron-star pair'],
    bauxite: ['Bauxite', 'Alumite', 'Glimmerstone', 'Apples|Apples', 'Pine cones|Pine cones', 'Clam eggs|Clam eggs', 'Field recording', 'White dwarf'],
    lithium: ['Lithium', 'Ionite', 'Wisp', 'Cucumbers|Cucumbers', 'Spores|Spores', 'Zooxanthellae|Zooxanthellae', 'Synth patch|Synth patches', 'Lithium|Lithium'],
    titanium_ore: ['Titanium ore', 'Titanite', 'Darkstone', 'Timber|Timber', 'Hybrid larch seed|Hybrid larch seed', 'Boulder coral|Boulder coral', 'Brass section', 'Massive star'],
    rare_earth: ['Rare earth', 'Xenite', 'Dragonbone', 'Eggs|Eggs', 'Scion wood|Scion wood', 'Hardy symbionts|Hardy symbionts', 'Rare record', 'Cosmic rays|Cosmic rays'],
    slag: ['Slag', 'Residue', 'Ash', 'Mulch|Mulch', 'Leaf litter|Leaf litter', 'Detritus|Detritus', 'Outtake', 'Ejecta|Ejecta'],
    scrap: ['Scrap', 'Debris', 'Shards', 'Crumbs|Crumbs', 'Prunings|Prunings', 'Fragments|Fragments', 'Wrong note', 'Unstable nuclei|Unstable nuclei'],
    iron_ingot: ['Iron ingot', 'Ferrobar', 'Iron', 'Flour|Flour', 'Birch seedling', 'Coral larva|Coral larvae', 'Melody|Melodies', 'Helium|Helium'],
    copper_ingot: ['Copper ingot', 'Cuprobar', 'Copper', 'Must|Must', 'Plane seedling', 'Staghorn frag', 'Groove', 'Magnesium|Magnesium'],
    glass: ['Glass', 'Silicon', 'Crystal', 'Butter|Butter', 'Worm casts|Worm casts', 'Frag plug', 'Lyric', 'Ice|Ice'],
    gold_ingot: ['Gold ingot', 'Aurobar', 'Gold', 'Honey|Honey', 'Sycamore pollen|Sycamore pollen', 'Elkhorn sperm|Elkhorn sperm', 'Big idea', 'Gold|Gold'],
    aluminium: ['Aluminium', 'Aerium', 'Mithril', 'Cider|Cider', 'Pine seed|Pine seed', 'Clam larva|Clam larvae', 'Sample', 'Nickel|Nickel'],
    plate: ['Iron plate', 'Plating', 'Plate', 'Dough|Dough', 'Birch sapling', 'Coral recruit', 'Riff', 'Carbon|Carbon'],
    wire: ['Copper wire', 'Filament', 'Filigree', 'Wine|Wine', 'Plane whip', 'Staghorn colony|Staghorn colonies', 'Drum loop', 'Silicon|Silicon'],
    gear: ['Gear', 'Rotor', 'Cog', 'Bread|Bread', 'Birch tree', 'Coral colony|Coral colonies', 'Hook', 'Oxygen|Oxygen'],
    lens: ['Lens|Lenses', 'Optic', 'Prism', 'Cheese|Cheese', 'Humus|Humus', 'Conditioned plug', 'Couplet', 'Organics|Organics'],
    foil: ['Foil', 'Film', 'Leaf|Leaves', 'Vinegar|Vinegar', 'Pine seedling', 'Clam seed|Clam seed', 'Sample pack', 'Iron|Iron'],
    steel: ['Steel', 'Durasteel', 'Bluesteel', 'Biscuit', 'Birch transplant', 'Seeded rubble|Seeded rubble', 'Solo', 'Strontium|Strontium'],
    beam: ['Steel beam', 'Strut', 'Spar', 'Pie', 'Birch pole', 'Rubble mat', 'Middle eight', 'Barium|Barium'],
    motor: ['Motor', 'Dynamo', 'Clockwork', 'Picnic basket', 'Nurse crop', 'Coral garden', 'Backing track', 'Silicates|Silicates'],
    circuit: ['Circuit', 'Wafer', 'Rune', 'Sauce', 'Potted plane', 'Mounted staghorn|Mounted staghorn', 'Verse', 'Clay|Clay'],
    cell: ['Battery cell', 'Powercell', 'Soulgem', 'Pickles|Pickles', 'Mycorrhizal pine', 'Giant clam', 'Remix|Remixes', 'Iron droplets|Iron droplets'],
    chip: ['Chip', 'Qubit', 'Sigil', 'Glaze|Glaze', 'London plane', 'Fused staghorn|Fused staghorn', 'Chorus|Choruses', 'Gold vein'],
    engine: ['Engine', 'Reactor', 'Mainspring', 'Hamper', 'Coppice', 'Patch reef', 'Arrangement', 'Asteroid'],
    sensor: ['Sensor', 'Scanner', 'Oculus|Oculi', 'Cheeseboard', 'Street tree', 'Outplant', 'Topline', 'Meteorite'],
    computer: ['Computer', 'Cortex|Cortices', 'Grimoire', 'Roast', 'Arboretum|Arboreta', 'Gene bank', 'Song', 'Planetesimal'],
    drone: ['Drone', 'Scout', 'Familiar', 'Picnic', 'Shelterbelt', 'Bommie|Bommies', 'Single', 'Comet'],
    robot: ['Robot', 'Android', 'Golem', 'Banquet', 'Mixed woodland', 'Fringing reef', 'EP', 'Moon'],
    satellite: ['Satellite', 'Probe', 'Orb', 'Buffet', 'Urban forest', 'Barrier reef', 'Album', 'Planetary embryo'],
    flux: ['Flux', 'Catalyst', 'Salt', 'Compost|Compost', 'Compost|Compost', 'Probiotics|Probiotics', 'Coffee|Coffee', 'Plasma|Plasma'],
    assay_report: ['Assay report', 'Survey', 'Notes|Notes', 'Recipe', 'Soil report', 'Settlement survey', 'Gig review', 'Light curve'],
    stress_report: ['Stress report', 'Simulation', 'Treatise', 'Cookbook', 'Tree survey', 'Heat stress test', 'Magazine feature', 'Star catalogue'],
    dossier: ['Systems dossier', 'Archive', 'Codex|Codices', 'Almanac', 'Management plan', 'Restoration plan', 'Biography|Biographies', 'Sky atlas|Sky atlases'],
    titanium: ['Titanium', 'Hullmetal', 'Adamant', 'Planks|Planks', 'Hybrid larch|Hybrid larch', 'Microfrag', 'Fanfare', 'Titanium|Titanium'],
    magnet: ['Magnet', 'Magcore', 'Lodestone', 'Batter|Batter', 'Grafted birch|Grafted birch', 'Hardy larva|Hardy larvae', 'Earworm', 'Boron|Boron'],
    frame: ['Airframe', 'Hull', 'Keel', 'Long table', 'Larch plantation', 'Reskinned boulder', 'Overture', 'Crust'],
    servo: ['Servo', 'Actuator', 'Armature', 'Cake', 'Avenue', 'Resilient garden', 'Radio edit', 'Liquid core'],
    fuel: ['Rocket fuel', 'Plasma', 'Dragonfire', 'Kindling|Kindling', 'Mushroom spawn|Mushroom spawn', 'Coralline algae|Coralline algae', 'Pyro|Pyro', 'Volatiles|Volatiles'],
    thruster: ['Thruster', 'Warp coil', 'Skysail', 'Bonfire', 'Deadwood|Deadwood', 'Reef framework', 'Showstopper', 'Atmosphere'],
    avionics: ['Avionics|Avionics', 'Navcom', 'Astrolabe', 'Tea service', 'Parkland|Parkland', 'Reef refuge', 'Greatest hits|Greatest hits', 'Magnetic field'],
    rocket: ['Rocket', 'Starship', 'Galleon', 'Harvest feast', 'Old-growth forest', 'Atoll', 'World tour', 'Rocky planet'],
  },

  /* ---------- machines ---------- */
  machine: {
    smelter: ['Iron smelter', 'Plasma smelter', 'Forge', 'Grist mill', 'Seed tray', 'Rearing tank', 'Piano', 'Red dwarf'],
    blast: ['Blast furnace', 'Arc furnace', 'Great forge', 'Roller mill', 'Mist bench|Mist benches', 'Kreisel', 'Fuzz pedal', 'Blue giant'],
    crucible: ['Copper crucible', 'Ion crucible', 'Crucible', 'Grape press', 'Seedbed', 'Fragging bench|Fragging benches', 'Drum kit', 'Neon shell'],
    kiln: ['Glass kiln', 'Crystallizer', 'Crystal kiln', 'Butter churn', 'Wormery|Wormeries', 'Plug mould', 'Typewriter', 'Cold core'],
    refinery: ['Gold refinery', 'Aurite refinery', 'Alembic', 'Honey press', 'Pollen sieve', 'Gamete sieve', 'Notebook', 'Kilonova|Kilonovae'],
    electro: ['Electrolyzer', 'Ion separator', 'Moonforge', 'Cider press', 'Cone drier', 'Hatching tank', 'Sampler', 'Type Ia supernova|Type Ia supernovae'],
    crusher: ['Slag crusher', 'Compactor', 'Ash mill', 'Milking stall', 'Leaf shredder', 'Sea cucumber pen', 'Tape splicer', 'Supernova remnant'],
    recycler: ['Recycler', 'Reclaimer', 'Mender', 'Crumb mill', 'Cutting bed', 'Fragment tray', 'Pitch corrector', 'Alpha decay'],
    press: ['Plate press|Plate presses', 'Stamper', 'Anvil', 'Kneading trough', 'Transplant bed', 'Settlement tray', 'Guitar', 'Helium flash'],
    drawer: ['Wire drawer', 'Spinner', 'Spinning wheel', 'Wine vat', 'Whip bed', 'Nursery table', 'Loop pedal', 'Supergiant'],
    cutter: ['Gear cutter', 'Lathe', 'Cog bench|Cog benches', 'Bread oven', 'Growing-on bed', 'Grow-out tank', 'Four-track', 'Red giant'],
    grinder: ['Lens grinder', 'Polisher', 'Prism cutter', 'Cheese press', 'Humus sieve', 'Conditioning rack', 'Rhyming dictionary|Rhyming dictionaries', 'Hot core'],
    roller: ['Foil roller', 'Laminator', 'Leafbeater', 'Vinegar barrel', 'Cell tray', 'Setting tank', 'Sequencer', 'Cobalt glow'],
    beammill: ['Beam mill', 'Extruder', 'Spar mill', 'Pie oven', 'Thinning rack', 'Netting frame', 'Tape echo|Tape echoes', 'Thermal pulse'],
    converter: ['Steel converter', 'Alloy vat', 'Tempering vat', 'Griddle', 'Mulch bed', 'Seeding tank', 'Wah pedal', 'AGB star'],
    winder: ['Motor winder', 'Dynamo winder', 'Spring winder', 'Basket weaver', 'Nurse bed', 'Coral tree', 'Groovebox|Grooveboxes', 'Dust shell'],
    etcher: ['Circuit etcher', 'Lithographer', 'Rune carver', 'Stockpot', 'Potting bench|Potting benches', 'Mounting bench|Mounting benches', 'Vocal mic', 'Snow line'],
    chipfab: ['Chip fab', 'Qubit fab', 'Sigil press|Sigil presses', 'Glaze pot', 'Pollination bench|Pollination benches', 'Crossing bowl', 'Harmonizer', 'Hydrothermal vent'],
    cellplant: ['Cell plant', 'Cell forge', 'Soulbinder', 'Pickling crock', 'Inoculation bench|Inoculation benches', 'Clam cage', 'Turntable', 'Magma ocean'],
    bench: ['Sensor bench|Sensor benches', 'Scanner works|Scanner works', 'Oculist', 'Cheesemonger', 'Tree pit', 'Epoxy kit', 'Music stand', 'Fireball'],
    motorshop: ['Engine works|Engine works', 'Reactor works|Reactor works', 'Springworks|Springworks', 'Hamper packer', 'Coppice frame', 'Planting grid', 'Grand piano', 'Inner disk'],
    compute: ['Computer plant', 'Mind forge', 'Bindery|Binderies', 'Roasting spit', 'Label bench|Label benches', 'Tagging bench|Tagging benches', 'Mixing desk', 'Pebble cloud'],
    dronebay: ['Drone hangar', 'Scout bay', 'Menagerie', 'Picnic ground', 'Shelterbelt rig', 'Bommie frame', 'Reel-to-reel|Reel-to-reels', 'Outer disk'],
    robotshop: ['Robot foundry|Robot foundries', 'Android foundry|Android foundries', 'Golemworks|Golemworks', 'Banquet range', 'Woodland planter', 'Fringe line', 'Mastering rack', 'Giant impact'],
    satbay: ['Satellite bay', 'Probe bay', 'Orb sanctum', 'Buffet bar', 'Street planter', 'Barrier line', 'Vinyl press|Vinyl presses', 'Runaway growth|Runaway growths'],
    fluxmill: ['Flux mill', 'Catalyzer', 'Salt still', 'Compost heap', 'Compost bin', 'Culture tank', 'Coffee grinder', 'Shock front'],
    washer: ['Flux washer', 'Recalibrator', 'Font', 'Compost bed', 'Feeding bench|Feeding benches', 'Probiotic dip', 'Percolator', 'Aurora|Auroras'],
    assaylab: ['Assay lab', 'Surveyor', 'Scribe desk', 'Recipe desk', 'Soil kit', 'Survey slate', 'Fanzine desk', 'Photometer'],
    stresslab: ['Stress lab', 'Sim lab', 'Scholarium|Scholaria', 'Cookery|Cookeries', 'Survey table', 'Heat-stress rig', 'Hi-fi', 'Astrograph'],
    analytics: ['Analytics lab', 'Data vault', 'Great library|Great libraries', 'Printing press|Printing presses', 'Planning desk', 'Chart table', 'Record collection', 'Survey camera'],
    tifurnace: ['Titanium furnace', 'Hull foundry|Hull foundries', 'Deep furnace', 'Saw bench|Saw benches', 'Larch bed', 'Band saw', 'Trumpet', 'Core collapse'],
    magnetizer: ['Magnetizer', 'Polarizer', 'Lodecaller', 'Batter bowl', 'Grafting bench|Grafting benches', 'Inoculation tank', 'Jukebox|Jukeboxes', 'Spallation|Spallation sites'],
    welder: ['Frame welder', 'Hull welder', 'Keel yard', 'Joiner’s bench|Joiner’s benches', 'Plantation line', 'Fusing table', 'Podium', 'Lava field'],
    fuelplant: ['Fuel blender', 'Plasma still', 'Fire vat', 'Chopping block', 'Spawn bench|Spawn benches', 'Coralline tank', 'Flame cannon', 'Cold trap'],
    servoline: ['Servo line', 'Actuator line', 'Armature bench|Armature benches', 'Icing table', 'Avenue line', 'Hardening tank', 'Edit suite', 'Core convection|Core convection sites'],
    thrusterworks: ['Thruster works|Thruster works', 'Coil works|Coil works', 'Sailmaker', 'Bonfire yard', 'Log pile', 'Framework rig', 'Light rig', 'Outgassing|Outgassing sites'],
    avionics: ['Avionics bay', 'Navcom bay', 'Observatory|Observatories', 'Tea urn', 'Parkland planter', 'Refuge grid', 'Cassette deck', 'Dynamo'],
    rocketyard: ['Rocket yard', 'Shipyard', 'Skydock', 'Festival field', 'Forest reserve', 'Reef ring', 'Tour rig', 'Protoplanetary disk'],
  },

  /* ---------- everything else you can build ---------- */
  build: {
    belt: ['Belt', 'Grav-rail', 'Ley line', 'Cart track', 'Path', 'Flume', 'Cable', 'Stream'],
    buyer: ['Ore purchaser', 'Cargo drop', 'Trader’s cart', 'Produce crate', 'Supply crate', 'Collection bag', 'Voice memo', 'Gravity well'],
    seller: ['Seller', 'Trade port', 'Market stall', 'Farm stand', 'Plant stall', 'Adoption desk', 'Merch stand', 'Stellar wind'],
    lab: ['Lab', 'Analyzer', 'Scriptorium|Scriptoria', 'Tasting table', 'Plant press|Plant presses', 'Microscope', 'Headset', 'Spectrograph'],
    split: ['Splitter', 'Junction', 'Fork', 'Signpost', 'Waymark', 'Tee', 'Y-cable', 'Branch|Branches'],
    cache: ['Cache', 'Cargo buffer', 'Holding vault', 'Storehouse', 'Supply rack', 'Holding basin', 'Staging rack', 'Accretion ring'],
    bigcache: ['Large cache', 'Cargo depot', 'Grand holding vault', 'Granary', 'Supply shed', 'Holding lagoon', 'Staging bay', 'Accretion disc'],
    bridge: ['Bridge', 'Flyover', 'Arch|Arches', 'Stile', 'Boardwalk', 'Siphon', 'Cable ramp', 'Prominence'],
    sorter: ['Sorter', 'Filter', 'Sieve', 'Sorting table', 'Sorting tray', 'Sorting screen', 'Patch bay', 'Prism'],
    lift: ['Lift', 'Teleporter', 'Portal', 'Hoist', 'Ropeway', 'Airlift', 'Snake', 'Jet'],
    exit: ['Lift exit', 'Teleporter pad', 'Portal exit', 'Hoist drop', 'Ropeway end', 'Airlift outlet', 'Stage box|Stage boxes', 'Radio lobe'],
    center: ['Research center', 'Science hub', 'Academy|Academies', 'Grange hall', 'Herbarium|Herbaria', 'Monitoring buoy', 'Corkboard', 'Sky survey'],
    bigsell: ['Wholesale dock', 'Trade hub', 'Bazaar', 'Farmers’ market', 'Trade counter', 'Sponsors’ stand', 'Label desk', 'Superwind'],
    biglab: ['Lab hall', 'Analysis wing', 'Lecture hall', 'Tasting hall', 'Specimen cabinet', 'Imaging rig', 'Studio monitor', 'Space telescope'],
    scrub1: ['Smoke hood', 'Shield emitter', 'Ward charm', 'Bird box|Bird boxes', 'Bug hotel', 'Filter sock', 'Foam tile', 'Ionosphere'], // scrubber tier 1
    scrubber: ['Scrubber', 'Shield node', 'Wardstone', 'Bird table', 'Beetle bank', 'Protein skimmer', 'Foam panel', 'Magnetosphere'], // tier 2
    scrub3: ['Scrubber tower', 'Shield array', 'Ward circle', 'Dovecote', 'Wildflower strip', 'Algae scrubber', 'Bass trap', 'Heliosphere'], // tier 3
    gen1: ['Donkey boiler', 'Carbon burner', 'Brazier', 'Stationary engine', 'Wood stove', 'Kalk stirrer', 'Practice amp', 'Brown dwarf'], // power plant tier 1
    generator: ['Coal generator', 'Carbon reactor', 'Ember well', 'Traction engine', 'Chip boiler', 'Calcium reactor', 'Feedback loop', 'Protostar'], // tier 2
    gen3: ['Fuel-cell stack', 'Fusion core', 'Soulforge', 'Showman’s engine', 'Gasifier', 'Refugium|Refugia', 'Wall of sound|Walls of sound', 'Quasar'], // tier 3
    depot: ['Maintenance depot', 'Repair bay', 'Tinkery|Tinkeries', 'Tool rack', 'Shelter screen', 'Spares rack', 'Tech table', 'Mass donor'],
    solar: ['Solar panel', 'Solar array', 'Sun altar', 'Treadwheel', 'Cold frame', 'Aragonite bed', 'Bike dynamo', 'Pulsar'],
    fixer: ['Tool crib', 'Service hub', 'Gnome nook', 'Bell post', 'Ranger post', 'Dive ladder', 'Flight case', 'Shepherd moon'],
    rebooter: ['Breaker cabinet', 'Reset relay', 'Wisp lantern', 'Water trough', 'Smudge pot', 'Dosing pump', 'Power distro', 'Density wave'],
  },

  /* ---------- rooms, by ROOMS' ids ---------- */
  room: {
    garage: ['Garage', 'Docking bay', 'Cellar', 'Cottage', 'Potting shed', 'Wet lab', 'Bedroom', 'Bok globule'],
    annex: ['Annex', 'Cargo hold', 'Undercroft', 'Barn', 'Polytunnel', 'Tank room', 'Garage', 'Dark cloud'],
    mill: ['Mill', 'Hab wing', 'Watermill', 'Granary', 'Nursery beds|Nursery beds', 'Lagoon', 'Rehearsal room', 'Open cluster'],
    foundry: ['Foundry', 'Reactor ring', 'Dragon’s lair', 'Walled garden', 'Seed orchard', 'Back reef', 'Studio', 'Stellar nursery|Stellar nurseries'],
    hangar: ['Hangar', 'Shuttle bay', 'Great hall', 'Tithe barn', 'Clearing', 'Reef flat', 'Club', 'Spiral arm'],
    yard: ['Yard', 'Surface', 'Courtyard', 'Pasture', 'Hillside', 'Reef crest', 'Festival field', 'Galactic halo'],
    works: ['Works', 'Twin hull', 'Twin keep', 'Stable block', 'Twin glens|Twin glens', 'Twin bommies|Twin bommies', 'Twin stages|Twin stages', 'Twin galaxies|Twin galaxies'],
    launch: ['Launch site', 'Mass driver', 'Sky harbour', 'Village green', 'Wildwood', 'Drop-off', 'Arena', 'Habitable zone'],
    hidden: ['Hidden Room', 'Derelict vault', 'Lost crypt', 'Root cellar', 'Secret glade', 'Blue hole', 'Green room', 'Cosmic void'],
  },

  /* ---------- research ---------- */
  research: {
    shaping: ['Shaping', 'Fabrication', 'Smithing', 'Kneading', 'Transplanting', 'Settlement', 'Riffing', 'Helium flashes'],
    copper: ['Copper', 'Cuprite', 'Malachite', 'Vineyards', 'Planes', 'Staghorn', 'Beats', 'Neon burning'],
    logistics: ['Logistics', 'Rail networks', 'Leycraft', 'Cart tracks', 'Path laying', 'Flume laying', 'Cabling', 'Stellar streams'],
    fixing: ['Troubleshooting', 'Fault response', 'Gnome lore', 'Odd jobs', 'Trail work', 'Dive teams', 'Roadies', 'Shepherding'],
    fixarm: ['Robot arms', 'Manipulator arms', 'Spectral hands', 'Grapple forks', 'Timber cranes', 'Dive scooters', 'Stagehands', 'Resonances'],
    fixdrone: ['Fix-it drones', 'Repair swarms', 'Pixie swarms', 'Carrier pigeons', 'Survey drones', 'ROVs', 'Tech crews', 'Moonlets'],
    assaying: ['Assaying', 'Spectrometry', 'Scrying', 'Ripeness tests', 'Seed testing', 'Water testing', 'Critical listening', 'Photometry'],
    turbo: ['Blast smelting', 'Arc smelting', 'Bellows', 'Water power', 'Mist propagation', 'Kreisels', 'Fuzz', 'CNO cycle'],
    wire: ['Wire drawing', 'Filament spinning', 'Filigree', 'Winemaking', 'Whips', 'Nursery tables', 'Looping', 'Supergiants'],
    gears: ['Gear cutting', 'Rotor milling', 'Cogwork', 'Baking', 'Growing on', 'Grow-out', 'Hooks', 'Red giants'],
    routing: ['Smart routing', 'Pathing AI', 'Ley divination', 'Signposting', 'Waymarking', 'Flow routing', 'Patching', 'Tidal routing'],
    buffers: ['Material buffers', 'Cargo buffering', 'Vault storage', 'Storekeeping', 'Supply storage', 'Holding tanks', 'Staging equipment', 'Matter rings'],
    bulkstorage: ['Bulk storage', 'Cargo depots', 'Expanded vaults', 'Granaries', 'Bulk nursery storage', 'Holding lagoons', 'Staging bays', 'Matter discs'],
    sensing: ['Clog sensing', 'Jam detection', 'Clog charms', 'Lane watching', 'Blockage spotting', 'Clog checks', 'Signal checks', 'Stall alerts'],
    dock1: ['Double doors', 'Twin hatches', 'Side doors', 'Side gates', 'Side paths', 'Side channels', 'Stage doors', 'Twin inflows'],
    dock2: ['Loading bays', 'Cargo bays', 'Loading yards', 'Cart bays', 'Barrow bays', 'Boat moorings', 'Load-in bays', 'Broad inflows'],
    dock3: ['Wide intake', 'Bulk intake', 'Great gates', 'Wide gates', 'Wide gates', 'Wide inlets', 'Wide doors', 'Wide accretion'],
    dock4: ['Open floor', 'Open deck', 'Open halls', 'Open stalls', 'Open ground', 'Open water', 'Open air', 'Open sky'],
    timing: ['Time and motion', 'Throughput sims', 'Hourglass study', 'Field notes', 'Growth records', 'Growth logs', 'Metronome', 'Light-travel time'],
    activetune: ['Active tuning', 'Active tuning', 'Active tuning', 'Active tuning', 'Active tuning', 'Active tuning', 'Active tuning', 'Active tuning'],
    undo2: ['Second thoughts', 'Rollback', 'Second sight', 'Rethinking', 'Second looks', 'Safety stops', 'Retakes', 'Second looks'],
    retool: ['Retooling', 'Reconfiguring', 'Rebinding', 'Rearranging', 'Re-bedding', 'Re-rigging', 'Rewiring', 'Re-pointing'],
    retool2: ['Retooling II', 'Reconfiguring II', 'Rebinding II', 'Rearranging II', 'Re-bedding II', 'Re-rigging II', 'Rewiring II', 'Re-pointing II'],
    retool3: ['Retooling III', 'Reconfiguring III', 'Rebinding III', 'Rearranging III', 'Re-bedding III', 'Re-rigging III', 'Rewiring III', 'Re-pointing III'],
    drafting: ['Drafting', 'Schematics', 'Glyph copying', 'Pattern books', 'Planting plans', 'Site maps', 'Chord charts', 'Sky charts'],
    recycling: ['Recycling', 'Reclamation', 'Mending', 'Gleaning', 'Cuttings', 'Fragment rescue', 'Pitch correction', 'Alpha emitters'],
    alloys: ['Alloys', 'Composites', 'Transmutation', 'Ovens', 'Mulching', 'Larval seeding', 'Solos', 'Slow capture'],
    lube: ['Lubrication', 'Nano-lubricant', 'Unguents', 'Goose grease', 'Watering', 'Grazer snails', 'String cleaner', 'Fast rotation'],
    modes: ['Operating modes', 'Run profiles', 'Temperaments', 'Farming methods', 'Growing regimes', 'Tank regimes', 'Playing styles', 'Stellar modes'],
    glass: ['Glassworks', 'Silicon', 'Crystalcraft', 'Dairying', 'Wormeries', 'Plug casting', 'Lyric writing', 'Ice mantles'],
    motors: ['Motors', 'Dynamos', 'Clockwork', 'Basketry', 'Nurse crops', 'Coral trees', 'Backing tracks', 'Dust shells'],
    beams: ['Rolled steel', 'Struts', 'Spars', 'Pie making', 'Thinning', 'Rubble netting', 'Middle eights', 'Thermal pulses'],
    ledger: ['Bookkeeping', 'Telemetry', 'Accounts', 'Farm accounts', 'Nursery accounts', 'Grant accounts', 'Royalty accounts', 'Funding bids'],
    circuits: ['Circuits', 'Wafers', 'Runes', 'Sauces', 'Potting', 'Frag mounting', 'Verses', 'Snow lines'],
    gold: ['Gold and chips', 'Aurite and qubits', 'Gold and sigils', 'Honey and glazes', 'Hybridising', 'Hybrid crosses', 'Choruses', 'Kilonovae'],
    undo3: ['Hindsight', 'Deep rollback', 'Time weaving', 'Long memory', 'Long view', 'Deep stops', 'Multitracking', 'Lookback time'],
    archives: ['Plan library', 'Pattern vaults', 'Grimoires', 'Seed catalogues', 'Seed lists', 'Genotype records', 'Songbooks', 'Plate archives'],
    balance: ['Load balancing', 'Flow AI', 'Balance charms', 'Even loads', 'Even rows', 'Even flow', 'Gain staging', 'Equilibrium'],
    assembly: ['Assembly', 'Integration', 'Craftsmanship', 'Hampers', 'Planting design', 'Reef building', 'Arranging', 'Accretion'],
    appraisal: ['Appraisal', 'Market analysis', 'Haggling', 'Market sense', 'Valuation', 'Impact reports', 'Chart watching', 'Abundances'],
    aluminium: ['Aluminium', 'Aerium', 'Mithril', 'Orchards', 'Pines', 'Clam hatching', 'Sampling', 'White dwarfs'],
    computing: ['Computing', 'Cortex design', 'Spellbooks', 'Roasting', 'Arboreta', 'Gene banking', 'Songwriting', 'Pebble accretion'],
    batteries: ['Batteries', 'Powercells', 'Soulbinding', 'Pickling', 'Mycorrhiza', 'Clam rearing', 'Remixing', 'Core formation'],
    optics: ['Optics', 'Scanning', 'Far-seeing', 'Cheese boards', 'Street trees', 'Epoxy work', 'Toplining', 'Astrochemistry'],
    fluxing: ['Fluxing', 'Catalysis', 'Salt alchemy', 'Composting', 'Composting', 'Probiotic culture', 'Coffee runs', 'Shock physics'],
    reports: ['Assay reports', 'Surveys', 'Note-taking', 'Recipes', 'Soil science', 'Settlement surveys', 'Gig reviews', 'Variable stars'],
    testing: ['Stress testing', 'Simulation', 'Treatises', 'Cookbooks', 'Tree surveys', 'Heat-stress testing', 'Press features', 'Astrometry'],
    analytics: ['Systems analytics', 'Data archives', 'Codices', 'Almanacs', 'Management planning', 'Restoration planning', 'Biographies', 'All-sky mapping'],
    precision: ['Precision tooling', 'Nano-tooling', 'Masterwork', 'Master cooking', 'Precision sowing', 'Precision fragging', 'Perfect pitch', 'Precision optics'],
    talentnetwork: ['Talent network', 'Talent network', 'Talent network', 'Talent network', 'Talent network', 'Talent network', 'Talent network', 'Talent network'],
    headhunting: ['Headhunting', 'Talent search', 'Town criers', 'Hiring fairs', 'Recruitment', 'Recruitment', 'Auditions', 'Fellowships'],
    drones: ['Drones', 'Scouts', 'Familiars', 'Picnics', 'Shelterbelts', 'Bommies', 'Singles', 'Comets'],
    robotics: ['Robotics', 'Androids', 'Golemcraft', 'Banquets', 'Woodland creation', 'Fringing reefs', 'EPs', 'Giant impacts'],
    orbital: ['Orbital', 'Probes', 'Scrying orbs', 'Buffets', 'Urban forestry', 'Barrier reefs', 'Albums', 'Planet formation'],
    titanium: ['Titanium', 'Hullmetal', 'Adamant', 'Woodland', 'Hybrid larches', 'Micro-fragmenting', 'Fanfares', 'Supernovae'],
    magnetics: ['Magnetics', 'Magcores', 'Lodestones', 'Poultry', 'Grafting', 'Symbiont swaps', 'Earworms', 'Light elements'],
    propellant: ['Propellants', 'Plasma', 'Dragonfire', 'Kindling', 'Mushroom growing', 'Coralline culture', 'Pyrotechnics', 'Ice chemistry'],
    airframes: ['Airframes', 'Hulls', 'Keels', 'Long tables', 'Plantations', 'Reskinning', 'Overtures', 'Crust formation'],
    servos: ['Servos', 'Actuators', 'Armatures', 'Cakes', 'Avenues', 'Heat hardening', 'Radio edits', 'Convection'],
    thrust: ['Thrusters', 'Warp coils', 'Skysails', 'Bonfires', 'Deadwood habitat', 'Framework building', 'Showstoppers', 'Atmospheres'],
    avionics: ['Avionics', 'Navcom', 'Astrolabes', 'Tea parties', 'Wood pasture', 'Refuge mapping', 'Compilations', 'Geodynamos'],
    rocketry: ['Rocketry', 'Starships', 'Galleons', 'Harvest festival', 'Rewilding', 'Atoll restoration', 'Touring', 'Habitability'],
    finetune: ['Fine tuning', 'Microtuning', 'Fine craft', 'Perfecting', 'Fine growing', 'Fine husbandry', 'Intonation', 'Fine calibration'],
    personnel: ['Personnel office', 'Crew office', 'Guildhall', 'Farm office', 'Ranger office', 'Volunteer desk', 'Band office', 'Hiring committee'],
    quarters: ['Staff quarters', 'Crew quarters', 'Lodgings', 'Bunkhouse', 'Bothy|Bothies', 'Liveaboards', 'Tour buses', 'Visiting posts'],
    township: ['Company town', 'Colony', 'Guild town', 'Village', 'Forest village', 'Island village', 'Music scene', 'Campus'],
    scrubbing: ['Scrubbing', 'Shielding', 'Warding', 'Bird tables', 'Beetle banks', 'Skimming', 'Acoustic foam', 'Deflection'],
    scrubbing3: ['Scrubber towers', 'Shield arrays', 'Ward circles', 'Dovecotes', 'Wildflower strips', 'Algae scrubbers', 'Bass traps', 'Heliospheres'],
    scrubtune: ['Scrubber tuning', 'Shield tuning', 'Ward tuning', 'Bird feeding', 'Habitat care', 'Filter tuning', 'Room tuning', 'Field tuning'],
    catalysts: ['Catalysts', 'Rad sinks', 'Incense', 'Herb borders', 'Pest-resistant stock', 'Low-waste feeds', 'Soft pedals', 'Quiet burning'],
    stacks: ['Tall stacks', 'Exhaust vents', 'Wind charms', 'Hedgerows', 'Hedge margins', 'Seagrass planting', 'Double glazing', 'Thick shielding'],
    solar: ['Solar power', 'Solar arrays', 'Sun altars', 'Treadwheels', 'Cold frames', 'Aragonite beds', 'Bike dynamos', 'Pulsars'],
    breakers: ['Breakers', 'Surge breakers', 'Rekindling', 'Watering', 'Frost watch', 'Kalkwasser', 'Spare fuses', 'Relighting'],
    coalpower: ['Coal power', 'Carbon reactors', 'Ember wells', 'Traction engines', 'Chip boilers', 'Calcium reactors', 'Feedback loops', 'Star formation'],
    fuelcells: ['Fuel cells', 'Fusion cores', 'Soulforges', 'Showman’s engines', 'Gasifiers', 'Refugia', 'Walls of sound', 'Quasars'],
    drives: ['Efficient drives', 'Low-draw cores', 'Thrift charms', 'Lighter loads', 'Insulation', 'Lean dosing', 'Low-draw pedals', 'Lean burning'],
    grid: ['Smart grid', 'Power AI', 'Ley weaving', 'Bigger stables', 'Heat sharing', 'Dosing pumps', 'Power conditioning', 'Light sharing'],
    hardened: ['Hardened parts', 'Reinforced parts', 'Runed parts', 'Oiled tools', 'Hardening off', 'Antifouling', 'Coated strings', 'Slow ageing'],
    crews: ['Field crews', 'Repair drones', 'Wandering tinkers', 'Travelling smiths', 'Fencing crews', 'Cleaning dives', 'Touring techs', 'Blue stragglers'],
    coating: ['Coated belts', 'Shielded rails', 'Warded leys', 'Covered carts', 'Damp sacking', 'Shade cloth', 'Shielded cables', 'Stable isotopes'],
    terms: ['Term sheets', 'Mandate cycles', 'Sworn terms', 'Quarter days', 'Licence periods', 'Tide tables', 'Tour dates', 'Time dilation'],
    negotiation: ['Negotiation', 'Diplomacy', 'Bargaining', 'Haggling', 'Consultations', 'Public hearings', 'Booking agents', 'Fine tuning'],
    lobbying: ['Lobbying', 'Council seats', 'Silver tongues', 'Friends at the manor', 'Stakeholder forums', 'Marine councils', 'Entertainment lawyers', 'Multiverse'],
    sealed: ['Sealed lines', 'Sealed rails', 'Bound leys', 'Cold stores', 'Root dips', 'Chilled flumes', 'Balanced lines', 'Magic numbers'],
  },

  /* ---------- upgrades bought with research: [name, what a level gives] ---------- */
  upgrade: {
    belt: [['Faster belts', '+25% belt speed'], ['Faster rails', '+25% rail speed'], ['Swifter leys', '+25% ley line speed'], ['Faster carts', '+25% track speed'], ['Wider paths', '+25% path speed'], ['Faster flumes', '+25% flume speed'], ['Better cables', '+25% cable speed'], ['Faster streams', '+25% stream speed']],
    depth: [['Deeper belts', '+1 good per belt tile, packed closer'], ['Denser rails', '+1 good per rail tile, packed closer'], ['Deeper leys', '+1 good per ley line tile, packed closer'], ['Bigger carts', '+1 good per track tile, packed closer'], ['Bigger barrows', '+1 good per path tile, packed closer'], ['Deeper flumes', '+1 good per flume tile, packed closer'], ['Multicore', '+1 good per cable tile, packed closer'], ['Denser streams', '+1 good per stream tile, packed closer']],
    buy: [['Faster delivery', '+10% purchase rate'], ['Faster drops', '+10% cargo drop rate'], ['Swifter traders', '+10% trade rate'], ['Busier farms', '+10% produce crate rate'], ['Faster suppliers', '+10% supply crate rate'], ['More collectors', '+10% collection bag rate'], ['Always humming', '+10% voice memo rate'], ['Deeper wells', '+10% gravity well rate']],
    assay: [['Better suppliers', '+2% ore purity'], ['Prime suppliers', '+2% ore calibration'], ['Honest traders', '+2% ore potency'], ['Better seed', '+2% crop freshness'], ['Better provenance', '+2% supply vigour'], ['Better donors', '+2% stock health'], ['Sharper ears', '+2% raw idea polish'], ['Better orbits', '+2% raw brightness']],
    mach: [['Process methods', '+10% speed for every machine'], ['Process AI', '+10% speed for every fabricator'], ['Old recipes', '+10% speed for every contraption'], ['Better tools', '+10% speed for every workbench'], ['Better husbandry', '+10% speed for every bench'], ['Husbandry', '+10% speed for every rig'], ['Daily practice', '+10% speed for every kit'], ['Hotter cores', '+10% speed for every site']],
    market: [['Better contracts', '+10% sale value'], ['Trade deals', '+10% sale value'], ['Better pacts', '+10% sale value'], ['Better deals', '+10% sale value'], ['Better prices', '+10% sale value'], ['Bigger grants', '+10% sale value'], ['Better rates', '+10% sale value'], ['Wider audience', '+10% sale value']],
    labs: [['Lab methods', '+15% research'], ['Analysis methods', '+15% data'], ['Study methods', '+15% lore'], ['Sharper palates', '+15% know-how'], ['Field methods', '+15% specimens'], ['Sharper eyes', '+15% dive logs'], ['Ear training', '+15% licks'], ['Better gratings', '+15% spectral lines']],
    tick: [['Overclock', '+5% speed for purchasers, machines and belts alike'], ['Time dilation', '+5% speed for cargo drops, fabricators and rails alike'], ['Quickening', '+5% speed for traders, contraptions and ley lines alike'], ['Early risers', '+5% speed for produce crates, workbenches and tracks alike'], ['Long days', '+5% speed for supply crates, benches and paths alike'], ['Long dives', '+5% speed for collection bags, rigs and flumes alike'], ['Click track', '+5% speed for voice memos, kit and cables alike'], ['Spin-up', '+5% speed for gravity wells, sites and streams alike']],
    scouts: [['Talent scouts', '+1 reroll in the bank'], ['Talent AI', '+1 reroll in the bank'], ['Heralds', '+1 reroll in the bank'], ['Word of mouth', '+1 reroll in the bank'], ['Recruiters', '+1 reroll in the bank'], ['Dive clubs', '+1 reroll in the bank'], ['A&R scouts', '+1 reroll in the bank'], ['Postdoc hunt', '+1 reroll in the bank']],
  },
  away: {
    cap: [['Night shift', '+4 hours away'], ['Night cycle', '+4 hours away'], ['Moonlight', '+4 hours away'], ['Lamplight', '+4 hours away'], ['Night watch', '+4 hours away'], ['Night dives', '+4 hours away'], ['Late nights', '+4 hours away'], ['Long exposures', '+4 hours away']],
    eff: [['Remote monitoring', '+12.5% away rate'], ['Remote telemetry', '+12.5% away rate'], ['Crystal ball', '+12.5% away rate'], ['Farm dog', '+12.5% away rate'], ['Trail cameras', '+12.5% away rate'], ['Reef cameras', '+12.5% away rate'], ['Livestream', '+12.5% away rate'], ['Remote observing', '+12.5% away rate']],
  },

  /* ---------- milestones: [name, goal] ---------- */
  milestone: {
    black: [['In the black', 'Earn $250 in total'], ['Solvent', 'Earn 250 cr in total'], ['First coin', 'Earn 250 gp in total'], ['First sale', 'Earn £250 in total'], ['Seed money', 'Earn €250 in total'], ['First grant', 'Earn A$250 in total'], ['First royalty', 'Earn $250 in total'], ['First light', 'Earn $250 in total']],
    supply: [['Supply chain', 'Own 4 ore purchasers'], ['Supply line', 'Own 4 cargo drops'], ['Caravan', 'Own 4 trader’s carts'], ['Well stocked', 'Own 4 produce crates'], ['Well supplied', 'Own 4 supply crates'], ['Spawn collector', 'Own 4 collection bags'], ['Full voicemail', 'Own 4 voice memos'], ['Well fed', 'Own 4 gravity wells']],
    curious: [['Curious minds', 'Have labs study 40 goods'], ['First data', 'Have analyzers study 40 goods'], ['Bookish', 'Have scriptoria study 40 goods'], ['Good taste', 'Have tasting tables taste 40 goods'], ['Pressed flowers', 'Have plant presses press 40 goods'], ['First look', 'Have microscopes study 40 goods'], ['Good ears', 'Have headsets listen to 40 goods'], ['First spectrum', 'Have spectrographs study 40 goods']],
    payroll: [['Payroll', 'Earn $2,000 in total'], ['Crew budget', 'Earn 2,000 cr in total'], ['Full purse', 'Earn 2,000 gp in total'], ['Wage day', 'Earn £2,000 in total'], ['Payday', 'Earn €2,000 in total'], ['Payday', 'Earn A$2,000 in total'], ['Paid gig', 'Earn $2,000 in total'], ['Funded', 'Earn $2,000 in total']],
    line: [['Production line', 'Make 1,000 goods in machines'], ['Fab line', 'Make 1,000 goods in fabricators'], ['Busy hands', 'Make 1,000 goods in contraptions'], ['Busy kitchen', 'Make 1,000 goods on workbenches'], ['Green fingers', 'Grow 1,000 goods on benches'], ['Growing season', 'Grow 1,000 goods on rigs'], ['Prolific', 'Make 1,000 goods on kit'], ['Starbirth', 'Form 1,000 goods in sites']],
    elbow: [['Elbow room', 'Open a second room'], ['Expansion', 'Open a second module'], ['New wing', 'Open a second chamber'], ['More land', 'Open a second plot'], ['New ground', 'Open a second site'], ['New bay', 'Open a second bay'], ['New venue', 'Open a second venue'], ['New horizons', 'Open a second region']],
    fine: [['Fine work', 'Sell a good of Fine purity (55%+)'], ['In spec', 'Sell a good of Fine calibration (55%+)'], ['Strong stuff', 'Sell a good of Strong potency (55%+)'], ['Good crop', 'Sell a good of Good freshness (55%+)'], ['Healthy stock', 'Sell a good of Healthy vigour (55%+)'], ['Good health', 'Sell a good of Good health (55%+)'], ['Tight band', 'Sell a good of Tight polish (55%+)'], ['Bright idea', 'Sell a Bright good (55%+ brightness)']],
    clock: [['Clockwork', 'Keep a room of 8+ machines 90% busy'], ['Synchronized', 'Keep a module of 8+ fabricators 90% busy'], ['Humming', 'Keep a chamber of 8+ contraptions 90% busy'], ['Well run', 'Keep a plot of 8+ workbenches 90% busy'], ['In season', 'Keep a site of 8+ benches 90% busy'], ['In rhythm', 'Keep a bay of 8+ rigs 90% busy'], ['In the pocket', 'Keep a venue of 8+ kit 90% busy'], ['Steady state', 'Keep a region of 8+ sites 90% busy']],
    scholar: [['Scholar', 'Complete 6 research'], ['Analyst', 'Complete 6 research'], ['Bookworm', 'Complete 6 studies'], ['Green thumb', 'Complete 6 studies'], ['Field botanist', 'Complete 6 studies'], ['Field scientist', 'Complete 6 studies'], ['Practised', 'Complete 6 practice'], ['Graduate', 'Complete 6 studies']],
    tinker: [['Tinkerer', 'Tune one kind of machine to level 3'], ['Tweaker', 'Tune one kind of fabricator to level 3'], ['Fiddler', 'Tune one kind of contraption to level 3'], ['Handy', 'Tune one kind of workbench to level 3'], ['Fine-tuner', 'Tune one kind of bench to level 3'], ['Fiddler crab', 'Tune one kind of rig to level 3'], ['Tweaker', 'Tune one kind of kit to level 3'], ['Fine focus', 'Tune one kind of site to level 3']],
    trader: [['Trader', 'Earn $25,000 in total'], ['Dealer', 'Earn 25,000 cr in total'], ['Coin counter', 'Earn 25,000 gp in total'], ['Market day', 'Earn £25,000 in total'], ['Plant fair', 'Earn €25,000 in total'], ['Gala night', 'Earn A$25,000 in total'], ['Sold out', 'Earn $25,000 in total'], ['Patron', 'Earn $25,000 in total']],
    pristine: [['Pristine', 'Sell a good of Pristine purity (85%+)'], ['Exacting', 'Sell a good of Exact calibration (85%+)'], ['Mythic', 'Sell a good of Mythic potency (85%+)'], ['Prize produce', 'Sell a good of Prize freshness (85%+)'], ['Champion stock', 'Sell a good of Champion vigour (85%+)'], ['Picture of health', 'Sell a good of Vibrant health (85%+)'], ['Pitch-perfect', 'Sell a good of Pitch-perfect polish (85%+)'], ['Dazzler', 'Sell a Dazzling good (85%+ brightness)']],
    star: [['Star hire', 'Have a Legendary on staff'], ['S-rank', 'Have a Class S in your crew'], ['Archmage', 'Have an Archmage among your hirelings'], ['Squire', 'Have a Squire among your hands'], ['Old hand', 'Have a Veteran in your crew'], ['Star diver', 'Have an Instructor in your crew'], ['Legend in the band', 'Have a Legend in the band'], ['Rising star', 'Have a Laureate on the team']],
    waste: [['Waste not', 'Run recyclers and slag crushers 300 times'], ['Reclaimer', 'Run reclaimers and compactors 300 times'], ['Thrifty', 'Run menders and ash mills 300 times'], ['Thrifty farm', 'Run milking stalls and crumb mills 300 times'], ['Second life', 'Run cutting beds and leaf shredders 300 times'], ['Second life', 'Run fragment trays and sea cucumber pens 300 times'], ['Happy accidents', 'Run pitch correctors and tape splicers 300 times'], ['Recycled stars', 'Run alpha decays and supernova remnants 300 times']],
    flawless_garage: [['Flawless: Garage', 'Keep 6+ machines of 3+ kinds in the Garage 95% busy for 5 minutes'], ['Zero downtime: Docking bay', 'Keep 6+ fabricators of 3+ kinds in the Docking bay 95% busy for 5 minutes'], ['Spellbound: Cellar', 'Keep 6+ contraptions of 3+ kinds in the Cellar 95% busy for 5 minutes'], ['Smooth harvest: Cottage', 'Keep 6+ workbenches of 3+ kinds in the Cottage 95% busy for 5 minutes'], ['Full bloom: Potting shed', 'Keep 6+ benches of 3+ kinds in the Potting shed 95% busy for 5 minutes'], ['Mass spawning: Wet lab', 'Keep 6+ rigs of 3+ kinds in the Wet lab 95% busy for 5 minutes'], ['Locked in: Bedroom', 'Keep 6+ kit of 3+ kinds in the Bedroom 95% busy for 5 minutes'], ['Star cluster: Bok globule', 'Keep 6+ sites of 3+ kinds in the Bok globule 95% busy for 5 minutes']],
    flawless_annex: [['Flawless: Annex', 'Keep 12+ machines of 4+ kinds in the Annex 95% busy for 5 minutes'], ['Zero downtime: Cargo hold', 'Keep 12+ fabricators of 4+ kinds in the Cargo hold 95% busy for 5 minutes'], ['Spellbound: Undercroft', 'Keep 12+ contraptions of 4+ kinds in the Undercroft 95% busy for 5 minutes'], ['Smooth harvest: Barn', 'Keep 12+ workbenches of 4+ kinds in the Barn 95% busy for 5 minutes'], ['Full bloom: Polytunnel', 'Keep 12+ benches of 4+ kinds in the Polytunnel 95% busy for 5 minutes'], ['Mass spawning: Tank room', 'Keep 12+ rigs of 4+ kinds in the Tank room 95% busy for 5 minutes'], ['Locked in: Garage', 'Keep 12+ kit of 4+ kinds in the Garage 95% busy for 5 minutes'], ['Star cluster: Dark cloud', 'Keep 12+ sites of 4+ kinds in the Dark cloud 95% busy for 5 minutes']],
    flawless_mill: [['Flawless: Mill', 'Keep 18+ machines of 6+ kinds in the Mill 95% busy for 5 minutes'], ['Zero downtime: Hab wing', 'Keep 18+ fabricators of 6+ kinds in the Hab wing 95% busy for 5 minutes'], ['Spellbound: Watermill', 'Keep 18+ contraptions of 6+ kinds in the Watermill 95% busy for 5 minutes'], ['Smooth harvest: Granary', 'Keep 18+ workbenches of 6+ kinds in the Granary 95% busy for 5 minutes'], ['Full bloom: Nursery beds', 'Keep 18+ benches of 6+ kinds in the Nursery beds 95% busy for 5 minutes'], ['Mass spawning: Lagoon', 'Keep 18+ rigs of 6+ kinds in the Lagoon 95% busy for 5 minutes'], ['Locked in: Rehearsal room', 'Keep 18+ kit of 6+ kinds in the Rehearsal room 95% busy for 5 minutes'], ['Star cluster: Open cluster', 'Keep 18+ sites of 6+ kinds in the Open cluster 95% busy for 5 minutes']],
    flawless_foundry: [['Flawless: Foundry', 'Keep 24+ machines of 8+ kinds in the Foundry 95% busy for 5 minutes'], ['Zero downtime: Reactor ring', 'Keep 24+ fabricators of 8+ kinds in the Reactor ring 95% busy for 5 minutes'], ['Spellbound: Dragon’s lair', 'Keep 24+ contraptions of 8+ kinds in the Dragon’s lair 95% busy for 5 minutes'], ['Smooth harvest: Walled garden', 'Keep 24+ workbenches of 8+ kinds in the Walled garden 95% busy for 5 minutes'], ['Full bloom: Seed orchard', 'Keep 24+ benches of 8+ kinds in the Seed orchard 95% busy for 5 minutes'], ['Mass spawning: Back reef', 'Keep 24+ rigs of 8+ kinds in the Back reef 95% busy for 5 minutes'], ['Locked in: Studio', 'Keep 24+ kit of 8+ kinds in the Studio 95% busy for 5 minutes'], ['Star cluster: Stellar nursery', 'Keep 24+ sites of 8+ kinds in the Stellar nursery 95% busy for 5 minutes']],
    flawless_hangar: [['Flawless: Hangar', 'Keep 30+ machines of 10+ kinds in the Hangar 95% busy for 5 minutes'], ['Zero downtime: Shuttle bay', 'Keep 30+ fabricators of 10+ kinds in the Shuttle bay 95% busy for 5 minutes'], ['Spellbound: Great hall', 'Keep 30+ contraptions of 10+ kinds in the Great hall 95% busy for 5 minutes'], ['Smooth harvest: Tithe barn', 'Keep 30+ workbenches of 10+ kinds in the Tithe barn 95% busy for 5 minutes'], ['Full bloom: Clearing', 'Keep 30+ benches of 10+ kinds in the Clearing 95% busy for 5 minutes'], ['Mass spawning: Reef flat', 'Keep 30+ rigs of 10+ kinds in the Reef flat 95% busy for 5 minutes'], ['Locked in: Club', 'Keep 30+ kit of 10+ kinds in the Club 95% busy for 5 minutes'], ['Star cluster: Spiral arm', 'Keep 30+ sites of 10+ kinds in the Spiral arm 95% busy for 5 minutes']],
    flawless_yard: [['Flawless: Yard', 'Keep 36+ machines of 12+ kinds in the Yard 95% busy for 5 minutes'], ['Zero downtime: Surface', 'Keep 36+ fabricators of 12+ kinds in the Surface 95% busy for 5 minutes'], ['Spellbound: Courtyard', 'Keep 36+ contraptions of 12+ kinds in the Courtyard 95% busy for 5 minutes'], ['Smooth harvest: Pasture', 'Keep 36+ workbenches of 12+ kinds in the Pasture 95% busy for 5 minutes'], ['Full bloom: Hillside', 'Keep 36+ benches of 12+ kinds in the Hillside 95% busy for 5 minutes'], ['Mass spawning: Reef crest', 'Keep 36+ rigs of 12+ kinds in the Reef crest 95% busy for 5 minutes'], ['Locked in: Festival field', 'Keep 36+ kit of 12+ kinds in the Festival field 95% busy for 5 minutes'], ['Star cluster: Galactic halo', 'Keep 36+ sites of 12+ kinds in the Galactic halo 95% busy for 5 minutes']],
    flawless_works: [['Flawless: Works', 'Keep 40+ machines of 14+ kinds in the Works 95% busy for 5 minutes'], ['Zero downtime: Twin hull', 'Keep 40+ fabricators of 14+ kinds in the Twin hull 95% busy for 5 minutes'], ['Spellbound: Twin keep', 'Keep 40+ contraptions of 14+ kinds in the Twin keep 95% busy for 5 minutes'], ['Smooth harvest: Stable block', 'Keep 40+ workbenches of 14+ kinds in the Stable block 95% busy for 5 minutes'], ['Full bloom: Twin glens', 'Keep 40+ benches of 14+ kinds in the Twin glens 95% busy for 5 minutes'], ['Mass spawning: Twin bommies', 'Keep 40+ rigs of 14+ kinds in the Twin bommies 95% busy for 5 minutes'], ['Locked in: Twin stages', 'Keep 40+ kit of 14+ kinds in the Twin stages 95% busy for 5 minutes'], ['Star cluster: Twin galaxies', 'Keep 40+ sites of 14+ kinds in the Twin galaxies 95% busy for 5 minutes']],
    flawless_launch: [['Flawless: Launch site', 'Keep 45+ machines of 16+ kinds in the Launch site 95% busy for 5 minutes'], ['Zero downtime: Mass driver', 'Keep 45+ fabricators of 16+ kinds in the Mass driver 95% busy for 5 minutes'], ['Spellbound: Sky harbour', 'Keep 45+ contraptions of 16+ kinds in the Sky harbour 95% busy for 5 minutes'], ['Smooth harvest: Village green', 'Keep 45+ workbenches of 16+ kinds in the Village green 95% busy for 5 minutes'], ['Full bloom: Wildwood', 'Keep 45+ benches of 16+ kinds in the Wildwood 95% busy for 5 minutes'], ['Mass spawning: Drop-off', 'Keep 45+ rigs of 16+ kinds in the Drop-off 95% busy for 5 minutes'], ['Locked in: Arena', 'Keep 45+ kit of 16+ kinds in the Arena 95% busy for 5 minutes'], ['Star cluster: Habitable zone', 'Keep 45+ sites of 16+ kinds in the Habitable zone 95% busy for 5 minutes']],
    professor: [['Professor', 'Complete 15 research'], ['Lead scientist', 'Complete 15 research'], ['Loremaster', 'Complete 15 studies'], ['Wise farmer', 'Complete 15 studies'], ['Dendrologist', 'Complete 15 studies'], ['Reef scientist', 'Complete 15 studies'], ['Music theory', 'Complete 15 practice'], ['Tenure', 'Complete 15 studies']],
    tycoon: [['Tycoon', 'Earn $1M in total'], ['Credit baron', 'Earn 1M cr in total'], ['Gold hoard', 'Earn 1M gp in total'], ['Landowner', 'Earn £1M in total'], ['Timber baron', 'Earn €1M in total'], ['Major donor', 'Earn A$1M in total'], ['Gold disc', 'Earn $1M in total'], ['Endowed chair', 'Earn $1M in total']],
    automaton: [['Automaton', 'Make a robot'], ['Synthetic', 'Make an android'], ['It lives!', 'Make a golem'], ['First banquet', 'Make a banquet'], ['Mixed wood', 'Make a mixed woodland'], ['Fringe benefits', 'Make a fringing reef'], ['First EP', 'Make an EP'], ['Over the moon', 'Make a moon']],
    liftoff: [['Liftoff', 'Make a satellite'], ['First probe', 'Make a probe'], ['Far sight', 'Make an orb'], ['First buffet', 'Make a buffet'], ['Green city', 'Make an urban forest'], ['First barrier', 'Make a barrier reef'], ['Debut album', 'Make an album'], ['Embryonic', 'Make a planetary embryo']],
    washed: [['Clean ore', 'Wash 200 ores with flux'], ['Recalibrated', 'Recalibrate 200 ores with catalyst'], ['Cleansed', 'Cleanse 200 ores with salt'], ['Composted', 'Freshen 200 crops with compost'], ['Fed and watered', 'Feed compost to 200 supplies'], ['Probiotic boost', 'Dip 200 stock in probiotics'], ['Caffeinated', 'Perk up 200 raw ideas with coffee'], ['Northern lights', 'Brighten raw matter with plasma 200 times']],
    peer: [['Peer review', 'Have labs study 50 reports'], ['Data review', 'Have analyzers study 50 reports'], ['Debate', 'Have scriptoria study 50 texts'], ['Second opinion', 'Have tasting tables read 50 recipes and books'], ['Field review', 'Have plant presses press 50 reports and plans'], ['Peer review', 'Have microscopes study 50 surveys and tests'], ['Rave reviews', 'Have headsets listen to 50 reviews and features'], ['Peer review', 'Have spectrographs study 50 light curves and catalogues']],
    magnate: [['Magnate', 'Earn $100M in total'], ['Corporation', 'Earn 100M cr in total'], ['Treasury', 'Earn 100M gp in total'], ['Lord of the manor', 'Earn £100M in total'], ['Estate owner', 'Earn €100M in total'], ['Foundation', 'Earn A$100M in total'], ['Platinum disc', 'Earn $100M in total'], ['Big science', 'Earn $100M in total']],
    mass: [['Mass production', 'Make 10M goods in machines'], ['Megafab', 'Make 10M goods in fabricators'], ['Endless toil', 'Make 10M goods in contraptions'], ['Bumper crop', 'Make 10M goods on workbenches'], ['Mass planting', 'Grow 10M goods on benches'], ['Ten million', 'Grow 10M goods on rigs'], ['Back catalogue', 'Make 10M goods on kit'], ['Starburst', 'Form 10M goods in sites']],
    topgrade: [['Top grade', 'Run a purchaser on the best contract'], ['Premium supply', 'Run a cargo drop on the best contract'], ['Royal pact', 'Run a trader’s cart on the best pact'], ['Best seed', 'Run a produce crate on the best deal'], ['Best provenance', 'Run a supply crate on the best order'], ['Best permit', 'Run a collection bag on the best permit'], ['Big deal', 'Run a voice memo on the best deal'], ['High orbit', 'Run a gravity well on the best orbit']],
    perfect: [['Hundred percent', 'Sell a good of 100% purity'], ['Perfect calibration', 'Sell a good of 100% calibration'], ['Quintessence', 'Sell a good of 100% potency'], ['Picked this morning', 'Sell a good of 100% freshness'], ['Perfect specimen', 'Sell a good of 100% vigour'], ['Perfect health', 'Sell a good of 100% health'], ['Perfect take', 'Sell a good of 100% polish'], ['Full brightness', 'Sell a good of 100% brightness']],
    symphony: [['Symphony', 'Keep a room of 40+ machines 97% busy'], ['Harmonic', 'Keep a module of 40+ fabricators 97% busy'], ['Chorus', 'Keep a chamber of 40+ contraptions 97% busy'], ['Harvest song', 'Keep a plot of 40+ workbenches 97% busy'], ['Dawn chorus', 'Keep a site of 40+ benches 97% busy'], ['Reef chorus', 'Keep a bay of 40+ rigs 97% busy'], ['Wall of sound', 'Keep a venue of 40+ kit 97% busy'], ['Music of the spheres', 'Keep a region of 40+ sites 97% busy']],
    perfectionist: [['Perfectionist', 'Tune one kind of machine to level 10'], ['Optimizer', 'Tune one kind of fabricator to level 10'], ['Finicky', 'Tune one kind of contraption to level 10'], ['Fussy', 'Tune one kind of workbench to level 10'], ['Topiarist', 'Tune one kind of bench to level 10'], ['Fine-tuned', 'Tune one kind of rig to level 10'], ['Perfectionist', 'Tune one kind of kit to level 10'], ['Sharp focus', 'Tune one kind of site to level 10']],
    clockmaker: [['Clockmaker', 'Tune every kind of machine to level 5'], ['Systems engineer', 'Tune every kind of fabricator to level 5'], ['Clocksmith', 'Tune every kind of contraption to level 5'], ['Well oiled', 'Tune every kind of workbench to level 5'], ['Master grower', 'Tune every kind of bench to level 5'], ['Aquarist', 'Tune every kind of rig to level 5'], ['Well tuned', 'Tune every kind of kit to level 5'], ['Collimator', 'Tune every kind of site to level 5']],
    virtuoso: [['Virtuoso', 'Tune every kind of machine to level 10'], ['Prodigy', 'Tune every kind of fabricator to level 10'], ['Maestro', 'Tune every kind of contraption to level 10'], ['Master craftsman', 'Tune every kind of workbench to level 10'], ['Plantsperson', 'Tune every kind of bench to level 10'], ['Reef keeper', 'Tune every kind of rig to level 10'], ['Virtuoso', 'Tune every kind of kit to level 10'], ['Diffraction limit', 'Tune every kind of site to level 10']],
    grandmaster: [['Grand master', 'Tune every kind of machine to level 15'], ['Singularity', 'Tune every kind of fabricator to level 15'], ['Grand artificer', 'Tune every kind of contraption to level 15'], ['Blue ribbon', 'Tune every kind of workbench to level 15'], ['Gold medal', 'Tune every kind of bench to level 15'], ['Master aquarist', 'Tune every kind of rig to level 15'], ['Maestro', 'Tune every kind of kit to level 15'], ['Perfect seeing', 'Tune every kind of site to level 15']],
    dreamteam: [['Dream team', 'Have 3 Legendaries on staff'], ['Elite squad', 'Have 3 Class S in your crew'], ['Council of mages', 'Have 3 Archmages among your hirelings'], ['Gentry', 'Have 3 Squires among your hands'], ['Elders', 'Have 3 Veterans in your crew'], ['Instructor team', 'Have 3 Instructors in your crew'], ['Supergroup', 'Have 3 Legends in the band'], ['Laureate trio', 'Have 3 Laureates on the team']],
    estate: [['Estate', 'Own every room'], ['Full station', 'Own every module'], ['Castle', 'Own every chamber'], ['Whole estate', 'Own every plot'], ['Whole forest', 'Own every site'], ['Whole reef', 'Own every bay'], ['Every venue', 'Own every venue'], ['Whole sky', 'Own every region']],
    portals: [['Now you’re thinking with portals!', 'Build a lift'], ['Now you’re thinking with teleporters!', 'Build a teleporter'], ['Now you’re thinking with portals!', 'Build a portal'], ['Now you’re thinking with hoists!', 'Build a hoist'], ['Now you’re thinking with ropeways!', 'Build a ropeway'], ['Now you’re thinking with airlifts!', 'Build an airlift'], ['Now you’re thinking with snakes!', 'Build a snake'], ['Now you’re thinking with jets!', 'Build a jet']],
    room_mill: [['Milling about', 'Open the Mill'], ['Living quarters', 'Open the Hab wing'], ['Turning wheel', 'Open the Watermill'], ['Grain store', 'Open the Granary'], ['Bedding in', 'Open the Nursery beds'], ['Sheltered water', 'Open the Lagoon'], ['From the top', 'Open the Rehearsal room'], ['Loose association', 'Open the Open cluster']],
    room_foundry: [['Hot work', 'Open the Foundry'], ['Critical mass', 'Open the Reactor ring'], ['Here be dragons', 'Open the Dragon’s lair'], ['Secret garden', 'Open the Walled garden'], ['Orchard keeper', 'Open the Seed orchard'], ['Back of the reef', 'Open the Back reef'], ['Studio time', 'Open the Studio'], ['Cradle of stars', 'Open the Stellar nursery']],
    room_hangar: [['Room to taxi', 'Open the Hangar'], ['Docking clearance', 'Open the Shuttle bay'], ['Great feast', 'Open the Great hall'], ['Barn raising', 'Open the Tithe barn'], ['Room to grow', 'Open the Clearing'], ['Low tide', 'Open the Reef flat'], ['Club night', 'Open the Club'], ['Arm’s length', 'Open the Spiral arm']],
    room_yard: [['Breathing room', 'Open the Yard'], ['Planetfall', 'Open the Surface'], ['Open court', 'Open the Courtyard'], ['Greener pastures', 'Open the Pasture'], ['Over the hill', 'Open the Hillside'], ['Crest of a wave', 'Open the Reef crest'], ['Festival season', 'Open the Festival field'], ['Halo effect', 'Open the Galactic halo']],
    room_works: [['Works in progress', 'Open the Works'], ['Double hull', 'Open the Twin hull'], ['Twin spires', 'Open the Twin keep'], ['Stable hands', 'Open the Stable block'], ['Down the glen', 'Open the Twin glens'], ['Bommie hopping', 'Open the Twin bommies'], ['Double bill', 'Open the Twin stages'], ['Galactic merger', 'Open the Twin galaxies']],
    room_launch: [['Countdown', 'Open the Launch site'], ['Muzzle velocity', 'Open the Mass driver'], ['Anchors aweigh', 'Open the Sky harbour'], ['Village fete', 'Open the Village green'], ['Into the wild', 'Open the Wildwood'], ['Into the blue', 'Open the Drop-off'], ['Arena tour', 'Open the Arena'], ['Goldilocks', 'Open the Habitable zone']],
    fullchain: [['Full chain', 'Own every room, each joined to the next by a lift'], ['Full network', 'Own every module, each joined to the next by a teleporter'], ['Web of portals', 'Own every chamber, each joined to the next by a portal'], ['Hoisted through', 'Own every plot, each joined to the next by a hoist'], ['Canopy walk', 'Own every site, each joined to the next by a ropeway'], ['Full circulation', 'Own every bay, each joined to the next by an airlift'], ['Wired up', 'Own every venue, each joined to the next by a snake'], ['Jet stream', 'Own every region, each joined to the next by a jet']],
    look_industrial: [['The Foundry', 'Own the Foundry while using the Foundry Floor look'], ['The Foundry', 'Own the Reactor ring while using the Foundry Floor look'], ['The Foundry', 'Own the Dragon’s lair while using the Foundry Floor look'], ['The Foundry', 'Own the Walled garden while using the Foundry Floor look'], ['The Foundry', 'Own the Seed orchard while using the Foundry Floor look'], ['The Foundry', 'Own the Back reef while using the Foundry Floor look'], ['The Foundry', 'Own the Studio while using the Foundry Floor look'], ['The Foundry', 'Own the Stellar nursery while using the Foundry Floor look']],
    look_scifi: [['The Engineer', 'Own the Foundry while using the Star Foundry look'], ['The Engineer', 'Own the Reactor ring while using the Star Foundry look'], ['The Engineer', 'Own the Dragon’s lair while using the Star Foundry look'], ['The Engineer', 'Own the Walled garden while using the Star Foundry look'], ['The Engineer', 'Own the Seed orchard while using the Star Foundry look'], ['The Engineer', 'Own the Back reef while using the Star Foundry look'], ['The Engineer', 'Own the Studio while using the Star Foundry look'], ['The Engineer', 'Own the Stellar nursery while using the Star Foundry look']],
    look_fantasy: [['The Wizard', 'Own the Foundry while using the Arcane Works look'], ['The Wizard', 'Own the Reactor ring while using the Arcane Works look'], ['The Wizard', 'Own the Dragon’s lair while using the Arcane Works look'], ['The Wizard', 'Own the Walled garden while using the Arcane Works look'], ['The Wizard', 'Own the Seed orchard while using the Arcane Works look'], ['The Wizard', 'Own the Back reef while using the Arcane Works look'], ['The Wizard', 'Own the Studio while using the Arcane Works look'], ['The Wizard', 'Own the Stellar nursery while using the Arcane Works look']],
    look_agrarian: [['The Farmer', 'Own the Foundry while using the Harvest Home look'], ['The Farmer', 'Own the Reactor ring while using the Harvest Home look'], ['The Farmer', 'Own the Dragon’s lair while using the Harvest Home look'], ['The Farmer', 'Own the Walled garden while using the Harvest Home look'], ['The Farmer', 'Own the Seed orchard while using the Harvest Home look'], ['The Farmer', 'Own the Back reef while using the Harvest Home look'], ['The Farmer', 'Own the Studio while using the Harvest Home look'], ['The Farmer', 'Own the Stellar nursery while using the Harvest Home look']],
    look_forestry: [['The Forester', 'Own the Foundry while using the Greenwood look'], ['The Forester', 'Own the Reactor ring while using the Greenwood look'], ['The Forester', 'Own the Dragon’s lair while using the Greenwood look'], ['The Forester', 'Own the Walled garden while using the Greenwood look'], ['The Forester', 'Own the Seed orchard while using the Greenwood look'], ['The Forester', 'Own the Back reef while using the Greenwood look'], ['The Forester', 'Own the Studio while using the Greenwood look'], ['The Forester', 'Own the Stellar nursery while using the Greenwood look']],
    look_reef: [['The Marine Biologist', 'Own the Foundry while using the Living Reef look'], ['The Marine Biologist', 'Own the Reactor ring while using the Living Reef look'], ['The Marine Biologist', 'Own the Dragon’s lair while using the Living Reef look'], ['The Marine Biologist', 'Own the Walled garden while using the Living Reef look'], ['The Marine Biologist', 'Own the Seed orchard while using the Living Reef look'], ['The Marine Biologist', 'Own the Back reef while using the Living Reef look'], ['The Marine Biologist', 'Own the Studio while using the Living Reef look'], ['The Marine Biologist', 'Own the Stellar nursery while using the Living Reef look']],
    look_encore: [['The Rock Star', 'Own the Foundry while using the Encore look'], ['The Rock Star', 'Own the Reactor ring while using the Encore look'], ['The Rock Star', 'Own the Dragon’s lair while using the Encore look'], ['The Rock Star', 'Own the Walled garden while using the Encore look'], ['The Rock Star', 'Own the Seed orchard while using the Encore look'], ['The Rock Star', 'Own the Back reef while using the Encore look'], ['The Rock Star', 'Own the Studio while using the Encore look'], ['The Rock Star', 'Own the Stellar nursery while using the Encore look']],
    look_stardust: [['The Astronomer', 'Own the Foundry while using the Stardust look'], ['The Astronomer', 'Own the Reactor ring while using the Stardust look'], ['The Astronomer', 'Own the Dragon’s lair while using the Stardust look'], ['The Astronomer', 'Own the Walled garden while using the Stardust look'], ['The Astronomer', 'Own the Seed orchard while using the Stardust look'], ['The Astronomer', 'Own the Back reef while using the Stardust look'], ['The Astronomer', 'Own the Studio while using the Stardust look'], ['The Astronomer', 'Own the Stellar nursery while using the Stardust look']],
    redline: [['Red Lining', 'Use 95–100% of your power for 10 minutes without a trip'], ['Redline', 'Use 95–100% of your energy for 10 minutes without a fault'], ['Brimful', 'Use 95–100% of your mana for 10 minutes without a fizzle'], ['Flat out', 'Use 95–100% of your horsepower for 10 minutes without a balk'], ['Peak heat', 'Use 95–100% of your heat for 10 minutes without a frost'], ['Saturation point', 'Use 95–100% of your calcium for 10 minutes without a stall'], ['Into the red', 'Use 95–100% of your juice for 10 minutes without a blown fuse'], ['Eddington limit', 'Use 95–100% of your energy for 10 minutes without a flicker']],
    openplan: [['Open plan', 'Blast open every partition'], ['Open decks', 'Cut open every bulkhead'], ['No more walls', 'Shatter every inner wall'], ['Open fields', 'Knock down every hedge'], ['Clear ground', 'Clear every thicket'], ['Open reef', 'Cut every dividing rope'], ['Curtain up', 'Pull every curtain'], ['Clear skies', 'Clear every dust lane']],
    walltowall: [['Wall to wall', 'Build on every tile of every room'], ['Full deck', 'Build on every tile of every module'], ['Packed to the rafters', 'Build on every tile of every chamber'], ['Every furrow', 'Plant every tile of every plot'], ['Closed canopy', 'Plant every tile of every site'], ['Full coverage', 'Fill every tile of every bay'], ['Standing room only', 'Fill every tile of every venue'], ['Crowded sky', 'Fill every tile of every region']],
    nightowl: [['Night owl', 'Max both night-shift upgrades'], ['Night watch', 'Max both night-cycle upgrades'], ['Moonlighter', 'Max both moonlight boons'], ['Lamplighter', 'Max both lamplight improvements'], ['Moonlit wood', 'Max both night-watch improvements'], ['Night diver', 'Max both night-dive improvements'], ['Night owl', 'Max both late-night techniques'], ['All-nighter', 'Max both long-exposure techniques']],
    collector: [['Collector', 'Discover every good'], ['Catalogued', 'Discover every good'], ['Hoarder', 'Discover every good'], ['Full larder', 'Discover every good'], ['Field guide', 'Discover every good'], ['Species list', 'Discover every good'], ['Crate digger', 'Discover every good'], ['Periodic table', 'Discover every good']],
    polymath: [['Polymath', 'Complete every research'], ['Omniscient', 'Complete every research'], ['Archsage', 'Complete every study'], ['Know-it-all', 'Complete every study'], ['Naturalist', 'Complete every study'], ['Reef sage', 'Complete every study'], ['Multi-instrumentalist', 'Complete every practice'], ['Theory of everything', 'Complete every study']],
    maxed: [['Fully upgraded', 'Max every research upgrade'], ['Maxed out', 'Max every research upgrade'], ['Fully enchanted', 'Max every lore boon'], ['Fully improved', 'Max every know-how improvement'], ['Fully grown', 'Max every fieldwork improvement'], ['Fully kitted', 'Max every science improvement'], ['Turned up to eleven', 'Max every technique'], ['State of the art', 'Max every science technique']],
    thinktank: [['Think tank', 'Have labs study 1M goods'], ['Data lake', 'Have analyzers study 1M goods'], ['Ivory tower', 'Have scriptoria study 1M goods'], ['Gourmet', 'Have tasting tables taste 1M goods'], ['Seed bank', 'Have plant presses press 1M goods'], ['Logged it all', 'Have microscopes study 1M goods'], ['Heard it all', 'Have headsets listen to 1M goods'], ['Big data', 'Have spectrographs study 1M goods']],
    archivist: [['Archivist', 'Have labs study 500 systems dossiers'], ['Data hoarder', 'Have analyzers study 500 archives'], ['Keeper of codices', 'Have scriptoria study 500 codices'], ['Well read', 'Have tasting tables read 500 almanacs'], ['Planner', 'Have plant presses press 500 management plans'], ['Planner', 'Have microscopes study 500 restoration plans'], ['Biographer', 'Have headsets listen to 500 biographies'], ['Cartographer', 'Have spectrographs study 500 sky atlases']],
    zerowaste: [['Zero waste', 'Run recyclers and slag crushers 1M times'], ['Closed loop', 'Run reclaimers and compactors 1M times'], ['Nothing wasted', 'Run menders and ash mills 1M times'], ['Nothing goes to waste', 'Run milking stalls and crumb mills 1M times'], ['Full circle', 'Run cutting beds and leaf shredders 1M times'], ['Full circle', 'Run fragment trays and sea cucumber pens 1M times'], ['Nothing wasted', 'Run pitch correctors and tape splicers 1M times'], ['Cosmic recycling', 'Run alpha decays and supernova remnants 1M times']],
    sweep: [['Clean sweep', 'Wash 1M ores with flux'], ['True north', 'Recalibrate 1M ores with catalyst'], ['Purified', 'Cleanse 1M ores with salt'], ['Rich soil', 'Freshen 1M crops with compost'], ['Deep roots', 'Feed compost to 1M supplies'], ['Clean bill', 'Dip 1M stock in probiotics'], ['Bottomless cup', 'Perk up 1M raw ideas with coffee'], ['Polar lights', 'Brighten raw matter with plasma 1M times']],
    swarm: [['Swarm', 'Make 1,000 drones'], ['Scout fleet', 'Make 1,000 scouts'], ['Flock', 'Make 1,000 familiars'], ['Picnic season', 'Make 1,000 picnics'], ['Windbreaks', 'Make 1,000 shelterbelts'], ['Bommie field', 'Make 1,000 bommies'], ['Singles chart', 'Make 1,000 singles'], ['Oort cloud', 'Make 1,000 comets']],
    workforce: [['Workforce', 'Make 1,000 robots'], ['Synthetic legion', 'Make 1,000 androids'], ['Golem army', 'Make 1,000 golems'], ['Feast days', 'Make 1,000 banquets'], ['Woodlands', 'Make 1,000 mixed woodlands'], ['Coastline', 'Make 1,000 fringing reefs'], ['EP stack', 'Make 1,000 EPs'], ['Many moons', 'Make 1,000 moons']],
    constellation: [['Constellation', 'Make 500 satellites'], ['Probe network', 'Make 500 probes'], ['All-seeing', 'Make 500 orbs'], ['All you can eat', 'Make 500 buffets'], ['Leafy streets', 'Make 500 urban forests'], ['Barrier chain', 'Make 500 barrier reefs'], ['Discography', 'Make 500 albums'], ['Building blocks', 'Make 500 planetary embryos']],
    titanic: [['Titanic', 'Make 10,000 titanium'], ['Hull stock', 'Make 10,000 hullmetal'], ['Unbreakable', 'Make 10,000 adamant'], ['Timber yard', 'Make 10,000 planks'], ['Larch stand', 'Make 10,000 hybrid larch'], ['Ten thousand cuts', 'Make 10,000 microfrags'], ['Brass band', 'Make 10,000 fanfares'], ['Titan', 'Make 10,000 titanium']],
    industry: [['Industrialist', 'Earn $100B in total'], ['Megacorp', 'Earn 100B cr in total'], ['Dragon’s hoard', 'Earn 100B gp in total'], ['Gentleman farmer', 'Earn £100B in total'], ['Forest owner', 'Earn €100B in total'], ['Ocean trust', 'Earn A$100B in total'], ['Superstar', 'Earn $100B in total'], ['Galactic patron', 'Earn $100B in total']],
    mogul: [['Mogul', 'Earn $1T in total'], ['Galactic', 'Earn 1T cr in total'], ['Emperor', 'Earn 1T gp in total'], ['Lord of the shire', 'Earn £1T in total'], ['Green empire', 'Earn €1T in total'], ['Blue economy', 'Earn A$1T in total'], ['Music mogul', 'Earn $1T in total'], ['Cosmic fortune', 'Earn $1T in total']],
    escape: [['Escape velocity', 'Make a rocket'], ['Maiden voyage', 'Make a starship'], ['Set sail', 'Make a galleon'], ['First feast', 'Make a harvest feast'], ['Ancient wood', 'Make an old-growth forest'], ['First atoll', 'Make an atoll'], ['On the road', 'Make a world tour'], ['Pale blue dot', 'Make a rocky planet']],
    program: [['Space program', 'Make 1,000 rockets'], ['Fleet', 'Make 1,000 starships'], ['Sky fleet', 'Make 1,000 galleons'], ['Festival season', 'Make 1,000 harvest feasts'], ['Old forests', 'Make 1,000 old-growth forests'], ['Island chain', 'Make 1,000 atolls'], ['Never-ending tour', 'Make 1,000 world tours'], ['Planetary systems', 'Make 1,000 rocky planets']],
    armada: [['Armada', 'Make 100,000 rockets'], ['Galactic armada', 'Make 100,000 starships'], ['Grand armada', 'Make 100,000 galleons'], ['Land of plenty', 'Make 100,000 harvest feasts'], ['Wild world', 'Make 100,000 old-growth forests'], ['Ocean of reefs', 'Make 100,000 atolls'], ['Household name', 'Make 100,000 world tours'], ['Milky Way', 'Make 100,000 rocky planets']],
    blueskies: [['Blue skies', 'Own 20 machines while the air clears all your smog'], ['Clean readings', 'Own 20 fabricators while the shielding absorbs all your radiation'], ['Fresh breeze', 'Own 20 contraptions while the warding clears all your miasma'], ['Clean barns', 'Own 20 workbenches while the wildlife clears all your vermin'], ['Pest free', 'Own 20 benches while the wildlife clears all your pests'], ['Clear water', 'Own 20 rigs while the seagrass clears all your nutrients'], ['Quiet neighbours', 'Own 20 kit while the soundproofing soaks up all your noise'], ['Dark skies', 'Own 20 sites while the shielding absorbs all your radiation']],
    freshair: [['Fresh air', 'Burn 1,000 flux in scrubbers'], ['Shields up', 'Burn 1,000 catalyst in shield nodes'], ['Warded', 'Burn 1,000 salt in wardstones'], ['Birdsong', 'Feed 1,000 compost to bird tables'], ['Beetle drive', 'Feed 1,000 compost to beetle banks'], ['Skimmed', 'Feed 1,000 probiotics to protein skimmers'], ['Soaked up', 'Feed 1,000 coffee to foam panels'], ['Shielded', 'Feed 1,000 plasma to magnetospheres']],
    lightson: [['Lights on', 'Own 20 machines with no brownout'], ['Full power', 'Own 20 fabricators with no brownout'], ['Flowing mana', 'Own 20 contraptions with no drought'], ['Full team', 'Own 20 workbenches with no slog'], ['Warm beds', 'Own 20 benches with no chill'], ['Well dosed', 'Own 20 rigs with no shortfall'], ['Full volume', 'Own 20 kit with no sag'], ['Shining', 'Own 20 sites with no dimming']],
    sunny: [['Sunny side', 'Own 40 solar panels'], ['Sun catcher', 'Own 40 solar arrays'], ['Sun worship', 'Own 40 sun altars'], ['Round and round', 'Own 40 treadwheels'], ['Glazed over', 'Own 40 cold frames'], ['Sand bar', 'Own 40 aragonite beds'], ['Pedal power', 'Own 40 bike dynamos'], ['Lighthouses', 'Own 40 pulsars']],
    surplus: [['Surplus', 'Have twice the power you use, with 40+ machines'], ['Overcapacity', 'Have twice the energy you use, with 40+ fabricators'], ['Overflowing', 'Have twice the mana you use, with 40+ contraptions'], ['Fresh horses', 'Have twice the horsepower you use, with 40+ workbenches'], ['Hothouse', 'Have twice the heat you use, with 40+ benches'], ['Supersaturated', 'Have twice the calcium you use, with 40+ rigs'], ['Headroom', 'Have twice the juice you use, with 40+ kit'], ['Overluminous', 'Have twice the energy you use, with 40+ sites']],
    spotless: [['Spotless', 'Sell 10,000 goods that lost no purity on the way'], ['Zero drift', 'Sell 10,000 goods that lost no calibration on the way'], ['Unfaded', 'Sell 10,000 goods that lost no potency on the way'], ['Farm fresh', 'Sell 10,000 goods that lost no freshness on the way'], ['Fresh as dew', 'Sell 10,000 goods that lost no vigour on the way'], ['True colours', 'Sell 10,000 goods that lost no health on the way'], ['Note-perfect', 'Sell 10,000 goods that lost no polish on the way'], ['No decay', 'Sell 10,000 goods that lost no brightness on the way']],
    tightship: [['Tight ship', 'Have 30 machines whose goods arrive less than a point the worse'], ['Tight orbit', 'Have 30 fabricators whose goods arrive less than a point the worse'], ['Short roads', 'Have 30 contraptions whose goods arrive less than a point the worse'], ['Short trips', 'Have 30 workbenches whose goods arrive less than a point the worse'], ['Short paths', 'Have 30 benches whose goods arrive less than a point the worse'], ['Short flumes', 'Have 30 rigs whose goods arrive less than a point the worse'], ['Short leads', 'Have 30 kit whose goods arrive less than a point the worse'], ['Short hops', 'Have 30 sites whose goods arrive less than a point the dimmer']],
    wellkept: [['Well kept', 'Own 20 machines, none worn past 10%'], ['Mint condition', 'Own 20 fabricators, none fatigued past 10%'], ['Well tended', 'Own 20 contraptions, none strained past 10%'], ['Spick and span', 'Own 20 workbenches, none weathered past 10%'], ['Sheltered', 'Own 20 benches, none exposed past 10%'], ['Squeaky clean', 'Own 20 rigs, none fouled past 10%'], ['Fresh strings', 'Own 20 kit, none worn past 10%'], ['Forever young', 'Own 20 sites, none aged past 10%']],
    crewchief: [['Crew chief', 'Use 1,000 shaped parts in maintenance depots'], ['Repair log', 'Use 1,000 fabricated parts in repair bays'], ['Busy tinkers', 'Use 1,000 shaped parts in tinkeries'], ['Busy smithy', 'Use 1,000 prepared goods in tool racks'], ['Windbreakers', 'Use 1,000 grown goods in shelter screens'], ['Spares to spare', 'Use 1,000 grown goods in spares racks'], ['Hooked', 'Use 1,000 arranged parts on tech tables'], ['Generous donor', 'Use 1,000 cooked elements in mass donors']],
    overhaul: [['Overhaul', 'Have 10 maintenance depots at work at once'], ['Dry dock', 'Have 10 repair bays at work at once'], ['Tinker town', 'Have 10 tinkeries at work at once'], ['Tool village', 'Have 10 tool racks at work at once'], ['Screened in', 'Have 10 shelter screens at work at once'], ['Well stocked', 'Have 10 spares racks at work at once'], ['Tech rehearsal', 'Have 10 tech tables at work at once'], ['Fountain of youth', 'Have 10 mass donors at work at once']],
    netzero: [['Net zero', 'Take out all the smog you make, with 40+ machines'], ['Rad neutral', 'Absorb all the radiation you make, with 40+ fabricators'], ['Purified air', 'Clear all the miasma you make, with 40+ contraptions'], ['In balance', 'Clear all the vermin you make, with 40+ workbenches'], ['Natural balance', 'Clear all the pests you make, with 40+ benches'], ['Nutrient neutral', 'Clear all the nutrients you make, with 40+ rigs'], ['Noise neutral', 'Soak up all the noise you make, with 40+ kit'], ['Quiet sky', 'Absorb all the radiation you make, with 40+ sites']],
  },

  /* ---------- prestige mechanics, "pressures" on screen: [name, teaser, what it does, the staff it brings, one line for the start-over menu] ---------- */
  level: {
    purity: [
      ['Purity', 'Not all ore is equal. Look closer at what comes off the trucks, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a purity, from 0 to 100%. Purer goods sell and teach for more, up to 2.3 times as much, and advanced machines turn away anything below their minimum. Better contracts buy purer ore, sorters can split a line by purity, and the flux washer cleans ore.',
        'New staff apply: Refiners make the goods of the machines around them purer, and Graders let those machines take goods under their minimum.', 'Goods have a purity, and purer goods are worth more.'],
      ['Calibration', 'Not all ore is equal. Scan closer at what the cargo drops bring in, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a calibration, from 0 to 100%. Better calibrated goods sell and teach for more, up to 2.3 times as much, and advanced fabricators turn away anything below their minimum. Upgraded contracts bring in better calibrated ore, filters can split a line by calibration, and the recalibrator tunes ore up.',
        'New crew apply: Aligners raise the calibration of what the fabricators around them make, and Riggers let those fabricators take goods under their minimum.', 'Goods have a calibration, and better calibrated goods are worth more.'],
      ['Potency', 'Not every stone is equal. Look closer at what the traders bring, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a potency, from 0 to 100%. More potent goods sell and teach for more, up to 2.3 times as much, and advanced contraptions turn away anything below their minimum. Better pacts buy more potent ore, sieves can split a line by potency, and the font cleanses ore.',
        'New hirelings apply: Enchanters make the goods of the contraptions around them more potent, and Hedge witches let those contraptions take goods under their minimum.', 'Goods have a potency, and more potent goods are worth more.'],
      ['Freshness', 'Not every crop is equal. Look closer at what the produce crates bring in, and some of it will turn out to be worth far more than the rest.',
        'Every good now has a freshness, from 0 to 100%. Fresher goods sell and teach for more, up to 2.3 times as much, and finer workbenches turn away anything below their minimum. Better deals buy fresher crops, sorting tables can split a track by freshness, and the compost bed freshens crops.',
        'New hands apply: Preservers make the goods of the workbenches around them fresher, and Scroungers let those workbenches take goods under their minimum.', 'Goods have a freshness, and fresher goods are worth more.'],
      ['Vigour', 'Not every seed is equal. Look closer at what the supply crates bring, and some of it will turn out to be worth far more than the rest.', 'Every good now has a vigour, from 0 to 100%. More vigorous goods sell and teach for more, up to 2.3 times as much, and finer benches turn away anything below their minimum. Better orders buy more vigorous supplies, sorting trays can split a path by vigour, and the feeding bench feeds supplies with compost.', 'New crew apply: Soil scientists make the goods of the benches around them more vigorous, and Nurses let those benches take goods under their minimum.', 'Goods have a vigour, and more vigorous goods are worth more.'],
      ['Health', 'Not all stock is equal. Look closer at what the collection bags bring in, and some of it will turn out to be worth far more than the rest.', 'Every good now has a health, from 0 to 100%. Healthier goods sell and teach for more, up to 2.3 times as much, and finer rigs turn away anything below their minimum. Better permits collect healthier stock, sorting screens can split a flume by health, and the probiotic dip gives stock a boost.', 'New crew apply: Husbandry techs make the goods of the rigs around them healthier, and Coral medics let those rigs take goods under their minimum.', 'Goods have a health, and healthier goods are worth more.'], ['Polish', 'Not every idea is equal. Listen closer to what comes in on the voice memos, and some of it will turn out to be worth far more than the rest.', 'Every good now has a polish, from 0 to 100%. More polished goods sell and teach for more, up to 2.3 times as much, and finer kit turns away anything below its minimum. Better deals bring in more polished ideas, patch bays can split a cable by polish, and the percolator perks up raw ideas with coffee.', 'New musicians apply: Producers polish the goods of the kit around them, and Session fixers let that kit take goods under its minimum.', 'Goods have a polish, and more polished goods are worth more.'],
      ['Brightness', 'Not all matter shines alike. Look closer at what the gravity wells pull in, and some of it will turn out to be worth far more than the rest.', 'Every good now has a brightness, from 0 to 100%. Brighter goods sell and teach for more, up to 2.3 times as much, and later sites turn away anything below their minimum. Better orbits pull in brighter matter, prisms can split a stream by brightness, and the aurora brightens raw matter.', 'New astronomers apply: Photometrists make the goods of the sites around them brighter, and Calibrators let those sites take goods under their minimum.', 'Goods have a brightness, and brighter goods are worth more.']],
    pollution: [
      ['Pollution', 'Something in the air. The next factory\'s work will leave a mark on the sky, and someone will want paying for it.',
        'Purchasers, machines and sellers make smog as they work. Smog beyond what the air of your rooms can clear takes a share of every sale. Recycling waste, Clean mode and scrubbers cut it.',
        'New staff apply: Stewards cut the smog of the buildings around them, and an Epic or Legendary Air warden helps the air of a whole room clear more.', 'Work makes smog, and smog the air can’t clear takes a cut of sales.'],
      ['Radiation', 'Something on the hull readings. The next station\'s work will leave it glowing, and someone will want paying for it.',
        'Cargo drops, fabricators and trade ports give off radiation as they work. Radiation beyond what the shielding of your modules can absorb takes a share of every sale. Reclaiming waste, Eco mode and shield nodes cut it.',
        'New crew apply: Rad techs cut the radiation of the buildings around them, and a Class A or Class S Shield chief helps the shielding of a whole module absorb more.', 'Work gives off radiation, and what the shielding can’t absorb takes a cut of sales.'],
      ['Miasma', 'Something foul in the air. The next workshop\'s work will leave a stain on the sky, and someone will want paying for it.',
        'Traders\' carts, contraptions and market stalls give off miasma as they work. Miasma beyond what the warding of your chambers can clear takes a share of every sale. Mending waste, Pure mode and wardstones cut it.',
        'New hirelings apply: Cleansers cut the miasma of the buildings around them, and a Master or Archmage Wardmaster helps the warding of a whole chamber clear more.', 'Work gives off miasma, and what the warding can’t clear takes a cut of sales.'],
      ['Vermin', 'Something is nibbling. The next farm’s work will draw rats and pests, and someone will want paying for the damage.',
        'Produce crates, workbenches and farm stands draw vermin as they work. Vermin beyond what the wildlife of your plots can clear takes a share of every sale. Composting waste, Organic mode and bird tables cut it.',
        'New hands apply: Ratcatchers cut the vermin of the buildings around them, and a Reeve or Squire Gamekeeper helps the wildlife of a whole plot clear more.', 'Work draws vermin, and what the wildlife can’t clear takes a cut of sales.'],
      ['Pests', 'Something is chewing. The next nursery’s work will draw aphids and beetles, and someone will want paying for the damage.', 'Supply crates, benches and plant stalls draw pests as they work. Pests beyond what the wildlife of your sites can clear take a share of every sale. Rooting prunings, Low-input mode and beetle banks cut them.', 'New crew apply: Pest scouts cut the pests of the buildings around them, and a Head ranger or Veteran Ecologist helps the wildlife of a whole site clear more.', 'Work draws pests, and what the wildlife can’t clear takes a cut of sales.'],
      ['Nutrients', 'Something in the water. The next nursery’s work will feed the algae, and someone will want paying for the damage.', 'Collection bags, rigs and adoption desks release nutrients as they work. Nutrients beyond what the seagrass of your bays can take up feed algae, which take a share of every sale. Rescuing fragments, Low-waste mode and protein skimmers cut them.', 'New crew apply: Clean-up divers cut the nutrients of the buildings around them, and a Divemaster or Instructor Seagrass warden helps the seagrass of a whole bay take up more.', 'Work releases nutrients, and what the seagrass can’t take up takes a cut of sales.'], ['Noise', 'Turn it up. The next band will be loud, and the neighbours will want paying for it.', 'Voice memos, kit and merch stands make noise as they work. Noise beyond what the soundproofing of your venues can soak up brings complaints, which take a share of every sale. Pitch-correcting waste, Unplugged mode and foam panels cut it.', 'New musicians apply: Sound engineers cut the noise of the buildings around them, and a Headliner or Legend Acoustician helps the soundproofing of a whole venue soak up more.', 'Work makes noise, and what the soundproofing can’t soak up takes a cut of sales.'],
      ['Radiation', 'Something in the spectrum. The next galaxy’s work will flood it with radiation, and someone will want paying for it.', 'Gravity wells, sites and stellar winds give off radiation as they work. Radiation beyond what the shielding of your regions can absorb takes a share of every sale. Saving unstable nuclei, Quiet mode and magnetospheres cut it.', 'New astronomers apply: Health physicists cut the radiation of the buildings around them, and a Luminary or Laureate Shield warden helps the shielding of a whole region absorb more.', 'Work gives off radiation, and what the shielding can’t absorb takes a cut of sales.']],
    power: [
      ['Power', 'The lights flicker. The next factory will want more than the mains can give it.',
        'Purchasers and machines draw power while they work. Every room brings a little from the mains; solar panels and coal generators make more. When the floor wants more than it has, everything runs slower in proportion: a brownout. The further over, the more often a purchaser or machine trips and stops for three minutes, unless you reboot it.',
        'New staff apply: Electricians cut what the buildings around them draw, and an Epic or Legendary Grid boss raises the mains of a whole room.', 'Machines draw power; short of it, everything slows and trips.'],
      ['Energy', 'The lights flicker. The next station will want more than the grid can give it.',
        'Cargo drops and fabricators draw energy while they work. Every module brings a little from the grid; solar arrays and carbon reactors make more. When the deck wants more than it has, everything runs slower in proportion: a brownout. The further over, the more often a cargo drop or fabricator faults and stops for three minutes, unless you restart it.',
        'New crew apply: Sparks cut what the buildings around them draw, and a Class A or Class S Reactor chief raises the grid of a whole module.', 'Fabricators draw energy; short of it, everything slows and faults.'],
      ['Mana', 'The candles gutter. The next workshop will want more than the wellspring can give it.',
        'Traders\' carts and contraptions draw mana while they work. Every chamber brings a little from the wellspring; sun altars and ember wells make more. When the floor wants more than it has, everything runs slower in proportion: a drought. The further over, the more often a cart or contraption fizzles out for three minutes, unless you rekindle it.',
        'New hirelings apply: Channelers cut what the buildings around them draw, and a Master or Archmage Wellwarden raises the wellspring of a whole chamber.', 'Contraptions draw mana; short of it, everything slows and fizzles out.'],
      ['Horsepower', 'The horses are tiring. The next farm will want more than its stables can give.',
        'Produce crates and workbenches draw horsepower while they work. Every plot brings a little from its stables; treadwheels and traction engines make more. When the ground wants more than it has, everything runs slower in proportion: a slog. The further over, the more often a crate or workbench balks and stops for three minutes, unless you water its horses.',
        'New hands apply: Grooms cut what the buildings around them draw, and a Reeve or Squire Horsemaster raises the stables of a whole plot.', 'Workbenches draw horsepower; short of it, everything slows and balks.'],
      ['Heat', 'A frost is coming. The next nursery will want more warmth than the sunlight can give it.', 'Supply crates and benches draw heat while they work. Every site gets a little from the sunlight; cold frames and chip boilers make more. When the beds want more than they have, everything grows slower in proportion: a chill. The further short, the more often a crate or bench frosts and stops for three minutes, unless you thaw it.', 'New crew apply: Stokers cut what the buildings around them draw, and a Head ranger or Veteran Heat warden raises the sunlight of a whole site.', 'Benches draw heat; short of it, everything slows and frosts.'],
      ['Calcium', 'The corals are building. The next nursery will want more calcium than the seawater can give it.', 'Collection bags and rigs draw calcium while they work, as corals draw it to build their skeletons. Every bay gets a little from the seawater; aragonite beds and calcium reactors add more. When the reef wants more than it has, everything grows slower in proportion: a shortfall. The further short, the more often a bag or rig stalls for three minutes, unless you dose it.', 'New crew apply: Water chemists cut what the buildings around them draw, and a Divemaster or Instructor Dosing chief raises the seawater of a whole bay.', 'Rigs draw calcium; short of it, everything slows and stalls.'], ['Juice', 'The lights flicker. The next band will want more juice than the house power can give it.', 'Voice memos and kit draw juice while they work. Every venue brings a little house power; bike dynamos and feedback loops make more. When the stage wants more than it has, everything plays slower in proportion: a sag. The further over, the more often a memo or kit blows a fuse and stops for three minutes, unless you reset it.', 'New musicians apply: Lighting techs cut what the buildings around them draw, and a Headliner or Legend Power tech raises the house power of a whole venue.', 'Kit draws juice; short of it, everything slows and blows fuses.'],
      ['Energy', 'The stars flicker. The next galaxy will want more energy than starlight can give it.', 'Gravity wells and sites draw energy while they work. Every region gets a little from starlight; pulsars and protostars add more. When the sky wants more than it has, everything runs slower in proportion: a dimming. The further short, the more often a well or site flickers out for three minutes, unless you relight it.', 'New astronomers apply: Energy auditors cut what the buildings around them draw, and a Luminary or Laureate Light keeper raises the starlight of a whole region.', 'Sites draw energy; short of it, everything dims and flickers out.']],
    wear: [
      ['Wear', 'Things will start to rattle. The next factory\'s machines won\'t stay new for long.',
        'Machines wear as they run, and a worn machine runs a quarter slower; it takes a few minutes of work. Maintenance depots, fed any shaped part, keep the machines around them in repair and bring worn ones back to new. Later machines wear faster, and parts further along repair faster.',
        'New staff apply: Mechanics make wear cost the machines around them less speed, and an Epic or Legendary Crew boss does it for a whole room.', 'Machines wear as they run and slow down; depots repair them.'],
      ['Fatigue', 'Things will start to rattle. The next station\'s fabricators won\'t stay new for long.',
        'Fabricators fatigue as they run, and a fatigued fabricator runs a quarter slower; it takes a few minutes of work. Repair bays, fed any fabricated part, keep the fabricators around them in repair and bring fatigued ones back to new. Later fabricators fatigue faster, and parts further along repair faster.',
        'New crew apply: Droid techs make fatigue cost the fabricators around them less speed, and a Class A or Class S Chief engineer does it for a whole module.', 'Fabricators fatigue as they run and slow down; repair bays fix them.'],
      ['Strain', 'Things will start to creak. The next workshop\'s contraptions won\'t stay new for long.',
        'Contraptions strain as they run, and a strained contraption runs a quarter slower; it takes a few minutes of work. Tinkeries, fed any shaped part, keep the contraptions around them in repair and bring strained ones back to new. Later contraptions strain faster, and parts further along mend faster.',
        'New hirelings apply: Tinkers make strain cost the contraptions around them less speed, and a Master or Archmage Grand tinker does it for a whole chamber.', 'Contraptions strain as they run and slow down; tinkeries mend them.'],
      ['Weathering', 'Things will start to creak. The next farm’s workbenches won’t stay new for long.',
        'Workbenches weather as they run, and a weathered workbench runs a quarter slower; it takes a few minutes of work. Tool racks, fed any prepared good, keep the workbenches around them in repair and bring weathered ones back to new. Later workbenches weather faster, and goods further along mend faster.',
        'New hands apply: Blacksmiths make weathering cost the workbenches around them less speed, and a Reeve or Squire Master smith does it for a whole plot.', 'Workbenches weather as they run and slow down; tool racks mend them.'],
      ['Exposure', 'The wind is getting up. The next nursery’s benches won’t stay sheltered for long.', 'Benches get exposed as they run, and an exposed bench grows a quarter slower; it takes a few minutes of work. Shelter screens, fed any grown good, keep the benches around them sheltered and bring exposed ones back to new. Later benches get exposed faster, and goods further along shelter them faster.', 'New crew apply: Fencers make exposure cost the benches around them less speed, and a Head ranger or Veteran Shelter boss does it for a whole site.', 'Benches get exposed as they grow and slow down; shelter screens help.'],
      ['Fouling', 'Algae creep in. The next nursery’s rigs won’t stay clean for long.', 'Rigs foul as they run, and a fouled rig grows a quarter slower; it takes a few minutes of work. Spares racks, fed any grown good, keep the rigs around them stocked and bring fouled ones back to new. Later rigs foul faster, and goods further along clean them faster.', 'New crew apply: Cleaners make fouling cost the rigs around them less speed, and a Divemaster or Instructor Nursery boss does it for a whole bay.', 'Rigs foul as they grow and slow down; spares racks restock them.'], ['String wear', 'Strings go dead. The next band’s kit won’t stay fresh for long.', 'Kit wears as it plays, and worn kit plays a quarter slower; it takes a few minutes of work. Tech tables, fed any arranged part, keep the kit around them restrung and bring worn kit back to new. Later kit wears faster, and parts further along restring it faster.', 'New musicians apply: Guitar techs make string wear cost the kit around them less speed, and a Headliner or Legend Backline chief does it for a whole venue.', 'Kit wears as it plays and slows down; tech tables restring it.'],
      ['Ageing', 'Stars grow old. The next galaxy’s sites won’t stay young for long.', 'Sites age as they run, and an aged site runs a quarter slower; it takes a few minutes of work. Mass donors, fed any cooked element, keep the sites around them young and bring aged ones back to new. Later sites age faster, and elements further along renew them faster.', 'New astronomers apply: Rejuvenators make ageing cost the sites around them less speed, and a Luminary or Laureate Age warden does it for a whole region.', 'Sites age as they run and slow down; mass donors make them young again.']],
    rust: [
      ['Rust', 'Damp gets in. In the next factory, goods won\'t keep for long out on the belts.',
        'Goods lose purity as they ride: a point for every 3 belt tiles (splitters, sorters, lifts and bridges all count). Short lines keep goods pure; Coated belts and Sealed lines, from research, slow it. With Purity off, each point lost costs 2% of a good’s value instead.',
        'New staff apply: Greasers slow rust on the belts around them, and an Epic or Legendary Line boss on a whole room\'s belts.', 'Goods lose purity, or value, the further they ride on belts.'],
      ['Drift', 'Signals wander. In the next station, goods won\'t hold their calibration for long out on the rails.',
        'Goods lose calibration as they ride: a point for every 3 rail tiles (junctions, filters, teleporters and flyovers all count). Short lines keep goods calibrated; Shielded rails and Sealed rails, from research, slow it. With Calibration off, each point lost costs 2% of a good’s value instead.',
        'New crew apply: Rail techs slow drift on the rails around them, and a Class A or Class S Rail chief on a whole module\'s rails.', 'Goods lose calibration, or value, the further they ride on rails.'],
      ['Fading', 'The magic thins. In the next workshop, goods won\'t keep their potency for long out on the ley lines.',
        'Goods lose potency as they ride: a point for every 3 ley line tiles (forks, sieves, portals and arches all count). Short lines keep goods potent; Warded leys and Bound leys, from your studies, slow it. With Potency off, each point lost costs 2% of a good’s value instead.',
        'New hirelings apply: Pathkeepers slow fading on the ley lines around them, and a Master or Archmage Pathmaster on a whole chamber\'s ley lines.', 'Goods lose potency, or value, the further they ride on ley lines.'],
      ['Spoilage', 'Things go off. In the next farm, goods won’t stay fresh for long out on the tracks.',
        'Goods lose freshness as they ride: a point for every 3 track tiles (signposts, sorting tables, hoists and stiles all count). Short lines keep goods fresh; Covered carts and Cold stores, from your studies, slow it. With Freshness off, each point lost costs 2% of a good’s value instead.',
        'New hands apply: Icemen slow spoilage on the tracks around them, and a Reeve or Squire Cellarer on a whole plot’s tracks.', 'Goods lose freshness, or value, the further they ride on tracks.'],
      ['Wilting', 'It’s getting dry. In the next nursery, goods won’t stay fresh for long out on the paths.', 'Goods lose vigour as they ride: a point for every 3 path tiles (waymarks, sorting trays, ropeways and boardwalks all count). Short paths keep goods vigorous; Damp sacking and Root dips, from your fieldwork, slow it. With Vigour off, each point lost costs 2% of a good’s value instead.', 'New crew apply: Waterers slow wilting on the paths around them, and a Head ranger or Veteran Irrigation boss on a whole site’s paths.', 'Goods lose vigour, or value, the further they ride on paths.'],
      ['Bleaching', 'The water is warming. In the next nursery, goods won’t keep their colour for long out in the flumes.', 'Goods lose health as they ride: a point for every 3 flume tiles (tees, sorting screens, airlifts and siphons all count). Short flumes keep goods healthy; Shade cloth and Chilled flumes, from your science, slow it. With Health off, each point lost costs 2% of a good’s value instead.', 'New crew apply: Shade riggers slow bleaching in the flumes around them, and a Divemaster or Instructor Flume boss in a whole bay’s flumes.', 'Goods lose health, or value, the further they ride on flumes.'], ['Detuning', 'Strings stretch. In the next band, goods won’t stay in tune for long out on the cables.', 'Goods lose polish as they ride: a point for every 3 cable tiles (Y-cables, patch bays, snakes and cable ramps all count). Short cables keep goods polished; Shielded cables and Balanced lines, from practice, slow it. With Polish off, each point lost costs 2% of a good’s value instead.', 'New musicians apply: Tuners slow detuning on the cables around them, and a Headliner or Legend Stage manager on a whole venue’s cables.', 'Goods lose polish, or value, the further they ride on cables.'],
      ['Decay', 'Nothing here lasts. In the next galaxy, goods won’t keep their brightness for long out in the streams.', 'Goods lose brightness as they ride: a point for every 3 stream tiles (branches, prisms, jets and prominences all count). Short streams keep goods bright; Stable isotopes and Magic numbers, from your science, slow it. With Brightness off, each point lost costs 2% of a good’s value instead.', 'New astronomers apply: Stabilizers slow decay in the streams around them, and a Luminary or Laureate Stream boss in a whole region’s streams.', 'Goods lose brightness, or value, the further they ride on streams.']],
    charters: [
      ['Charters', 'Someone else sets the terms. The next factory works to a charter, and every few hours it\u2019s up for renewal.', 'The factory works to a charter: boons and at least one demerit, drawn at random and sized to the rooms you own. It waits until you pick your first, one of three in Journal > Charters (one reroll; more come later). A charter runs 3 hours (2 to 6 with research); then it lapses: a new offer opens, and the old charter holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole factory runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new staff apply, but a charter can make some of yours far better or worse at their jobs.', 'Work to a charter of boons and demerits, renewed every 3 hours.'],
      ['Mandates', 'Someone else sets the terms. The next station works to a mandate, and every few hours it\u2019s up for renewal.', 'The station works to a mandate: allowances and at least one restriction, drawn at random and sized to the modules you own. It waits until you pick your first, one of three in Log > Mandates (one reroll; more come later). A mandate runs 3 hours (2 to 6 with research); then it is suspended: a new offer opens, and the old mandate holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole station runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new crew apply, but a mandate can make some of yours far better or worse at their jobs.', 'Work to a mandate of allowances and restrictions, renewed every 3 hours.'],
      ['Covenants', 'Someone else sets the terms. The next workshop works to a covenant, and every few hours it\u2019s up for renewal.', 'The workshop works to a covenant: blessings and at least one curse, drawn at random and sized to the chambers you own. It waits until you pick your first, one of three in Chronicle > Covenants (one reroll; more come later). A covenant runs 3 hours (2 to 6 with research); then it is forfeit: a new offer opens, and the old covenant holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole workshop runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new hirelings apply, but a covenant can make some of yours far better or worse at their jobs.', 'Work to a covenant of blessings and curses, renewed every 3 hours.'],
      ['Tenancies', 'Someone else sets the terms. The next farm works to a tenancy, and every few hours it\u2019s up for renewal.', 'The farm works to a tenancy: allowances and at least one duty, drawn at random and sized to the plots you own. It waits until you pick your first, one of three in Diary > Tenancies (one reroll; more come later). A tenancy runs 3 hours (2 to 6 with research); then it falls into arrears: a new offer opens, and the old tenancy holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole farm runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new hands apply, but a tenancy can make some of yours far better or worse at their jobs.', 'Work to a tenancy of allowances and duties, renewed every 3 hours.'],
      ['Licences', 'Someone else sets the terms. The next nursery works to a licence, and every few hours it\u2019s up for renewal.', 'The nursery works to a licence: allowances and at least one condition, drawn at random and sized to the sites you own. It waits until you pick your first, one of three in Logbook > Licences (one reroll; more come later). A licence runs 3 hours (2 to 6 with research); then it lapses: a new offer opens, and the old licence holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole nursery runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new crew apply, but a licence can make some of yours far better or worse at their jobs.', 'Work to a licence of allowances and conditions, renewed every 3 hours.'],
      ['Leases', 'Someone else sets the terms. The next nursery works to a lease, and every few hours it\u2019s up for renewal.', 'The nursery works to a lease: allowances and at least one condition, drawn at random and sized to the bays you own. It waits until you pick your first, one of three in Dive log > Leases (one reroll; more come later). A lease runs 3 hours (2 to 6 with research); then it lapses: a new offer opens, and the old lease holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole nursery runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new crew apply, but a lease can make some of yours far better or worse at their jobs.', 'Work to a lease of allowances and conditions, renewed every 3 hours.'],
      ['Residencies', 'Someone else sets the terms. The next band works to a residency, and every few hours it\u2019s up for renewal.', 'The band works to a residency: riders and at least one clause, drawn at random and sized to the venues you own. It waits until you pick your first, one of three in Tour log > Residencies (one reroll; more come later). A residency runs 3 hours (2 to 6 with research); then it is cancelled: a new offer opens, and the old residency holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole band runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new musicians apply, but a residency can make some of yours far better or worse at their jobs.', 'Work to a residency of riders and clauses, renewed every 3 hours.'],
      ['Epochs', 'Someone else sets the terms. The next galaxy works to an epoch, and every few hours it\u2019s up for renewal.', 'The galaxy works to an epoch: boons and at least one constraint, drawn at random and sized to the regions you own. It waits until you pick your first, one of three in Logbook > Epochs (one reroll; more come later). An epoch runs 3 hours (2 to 6 with research); then it ends in a dark age: a new offer opens, and the old epoch holds 3 hours more. Pick nothing by then and the penalty starts: the old one ends, and the whole galaxy runs at half speed and goods sell and teach for half until you do. Time away counts.', 'No new astronomers apply, but an epoch can make some of yours far better or worse at their jobs.', 'Work to an epoch of boons and constraints, renewed every 3 hours.']],
  },

  /* ---------- staff ---------- */
  rarity: {
    0: ['Common', 'Class D', 'Apprentice', 'Labourer', 'Volunteer', 'Snorkeller', 'Busker', 'Stargazer'],
    1: ['Uncommon', 'Class C', 'Journeyman|Journeymen', 'Yeoman|Yeomen', 'Trainee', 'Diver', 'Session player', 'Observer'],
    2: ['Rare', 'Class B', 'Adept', 'Bailiff', 'Ranger', 'Rescue diver', 'Support act', 'Fellow'],
    3: ['Epic', 'Class A', 'Master', 'Reeve', 'Head ranger', 'Divemaster', 'Headliner', 'Luminary|Luminaries'],
    4: ['Legendary|Legendaries', 'Class S|Class S', 'Archmage', 'Squire', 'Veteran', 'Instructor', 'Legend', 'Laureate'],
  },
  // Job titles, by a perk's stat and target. A member of staff is named for their first perk.
  perk: {
    'speed:buyer': ['Buyer', 'Quartermaster', 'Peddler', 'Drover', 'Seed collector', 'Collector', 'Hummer', 'Spotter'],
    'speed:smelt': ['Smelter', 'Plasma tech', 'Forgewright', 'Miller', 'Sower', 'Larval rearer', 'Pianist', 'Fusion modeller'],
    'speed:parts': ['Machinist', 'Fabber', 'Artificer', 'Baker', 'Grower', 'Grower', 'Guitarist', 'Nuclear physicist'],
    'speed:combine': ['Chemist', 'Synthesist', 'Alchemist', 'Cook', 'Breeder', 'Breeder', 'Mixer', 'Astrochemist'],
    'speed:assemble': ['Fitter', 'Integrator', 'Crafter', 'Caterer', 'Planter', 'Outplanter', 'Tour manager', 'Planetologist'],
    'speed:room': ['Floor supervisor', 'Deck supervisor', 'Workshop overseer', 'Yard supervisor', 'Plot supervisor', 'Reef supervisor', 'Stage supervisor', 'Site supervisor'],
    'speed:any': ['Foreman|Foremen', 'Overseer', 'Taskmaster', 'Gaffer', 'Head gardener', 'Dive lead', 'Bandleader', 'Director'],
    'yield:buyer': ['Haggler', 'Prospector', 'Bargainer', 'Gleaner', 'Forager', 'Spawn spotter', 'Daydreamer', 'Comet hunter'],
    'yield:smelt': ['Metallurgist', 'Alloyist', 'Runesmith', 'Thresher', 'Seedsman|Seedsmen', 'Hatchery tech', 'Composer', 'Stellar modeller'],
    'yield:parts': ['Toolmaker', 'Nanosmith', 'Toolwright', 'Pastry chef', 'Propagator', 'Fragger', 'Arranger', 'Spectroscopist'],
    'yield:combine': ['Blender', 'Compounder', 'Brewer', 'Saucier', 'Grafter', 'Geneticist', 'Engineer', 'Mineralogist'],
    'yield:assemble': ['Inspector', 'Auditor', 'Appraiser', 'Taster', 'Arborist', 'Reef builder', 'Mastering engineer', 'Geologist'],
    'value:seller': ['Broker', 'Negotiator', 'Merchant', 'Trader', 'Plant seller', 'Fundraiser', 'Manager', 'Popularizer'],
    'rp:lab': ['Scientist', 'Xenologist', 'Sage', 'Agronomist', 'Botanist', 'Marine biologist', 'Musicologist', 'Astrophysicist'],
    'purity:buyer': ['Assayer', 'Calibrator', 'Diviner', 'Picker', 'Seed tester', 'Health screener', 'Talent scout', 'Surveyor'],
    'refine:machine': ['Refiner', 'Aligner', 'Enchanter', 'Preserver', 'Soil scientist', 'Husbandry tech', 'Producer', 'Photometrist'],
    'grade:machine': ['Grader', 'Rigger', 'Hedge witch|Hedge witches', 'Scrounger', 'Nurse', 'Coral medic', 'Session fixer', 'Calibrator'],
    'smog:all': ['Steward', 'Rad tech', 'Cleanser', 'Ratcatcher', 'Pest scout', 'Clean-up diver', 'Sound engineer', 'Health physicist'],
    'power:all': ['Electrician', 'Sparks|Sparks', 'Channeler', 'Groom', 'Stoker', 'Water chemist', 'Lighting tech', 'Energy auditor'],
    'wear:machine': ['Mechanic', 'Droid tech', 'Tinker', 'Blacksmith', 'Fencer', 'Cleaner', 'Guitar tech', 'Rejuvenator'],
    'rust:belt': ['Greaser', 'Rail tech', 'Pathkeeper', 'Iceman|Icemen', 'Waterer', 'Shade rigger', 'Tuner', 'Stabilizer'],
    'air:room': ['Air warden', 'Shield chief', 'Wardmaster', 'Gamekeeper', 'Ecologist', 'Seagrass warden', 'Acoustician', 'Shield warden'],
    'mains:room': ['Grid boss|Grid bosses', 'Reactor chief', 'Wellwarden', 'Horsemaster', 'Heat warden', 'Dosing chief', 'Power tech', 'Light keeper'],
    'wear:room': ['Crew boss|Crew bosses', 'Chief engineer', 'Grand tinker', 'Master smith', 'Shelter boss|Shelter bosses', 'Nursery boss|Nursery bosses', 'Backline chief', 'Age warden'],
    'rust:room': ['Line boss|Line bosses', 'Rail chief', 'Pathmaster', 'Cellarer', 'Irrigation boss|Irrigation bosses', 'Flume boss|Flume bosses', 'Stage manager', 'Stream boss|Stream bosses'],
    'fix:fixer': ['Troubleshooter', 'Fault tech', 'Hearthkeeper', 'Handyman|Handymen', 'Path warden', 'Repair diver', 'Roadie', 'Orbit planner'],
  },
  // Flaws, by stat and target. Several targets can share a name.
  flaw: {
    'value:seller': ['Pushover', 'Soft touch', 'Softheart', 'Gullible', 'Giveaway', 'Pushover', 'Pushover', 'Mumbler'],
    'rp:lab': ['Chatterbox|Chatterboxes', 'Chatterbot', 'Gossip', 'Daydreamer', 'Cloud-gazer', 'Daydreamer', 'Noodler', 'Sleepyhead'],
    'speed:buyer': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder', 'Dawdler', 'Slowpoke', 'Latecomer', 'Dawdler'],
    'speed:smelt': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder', 'Dawdler', 'Slowpoke', 'Latecomer', 'Dawdler'],
    'speed:parts': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder', 'Dawdler', 'Slowpoke', 'Latecomer', 'Dawdler'],
    'speed:combine': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder', 'Dawdler', 'Slowpoke', 'Latecomer', 'Dawdler'],
    'speed:assemble': ['Slowcoach|Slowcoaches', 'Laggard', 'Dawdler', 'Plodder', 'Dawdler', 'Slowpoke', 'Latecomer', 'Dawdler'],
    'wage:self': ['Pricey', 'Premium', 'Greedy', 'Costly', 'Expensive', 'Costly', 'Diva|Divas', 'High-flier'],
    'refine:machine': ['Sloppy', 'Glitchy', 'Bungler', 'Slapdash', 'Overwaterer', 'Overfeeder', 'Sloppy', 'Smudger'],
    'smog:all': ['Smoker', 'Leaky', 'Blighted', 'Litterbug', 'Pest magnet', 'Messy feeder', 'Shredder', 'Leaky'],
    'power:all': ['Wasteful', 'Power hog', 'Drainer', 'Overfeeder', 'Door-opener', 'Overdoser', 'Amp hog', 'Energy hog'],
    'wear:machine': ['Heavy-handed', 'Butterfingers', 'Ham-fisted', 'Clumsy', 'Gate-leaver', 'Fin-kicker', 'String snapper', 'Clumsy'],
    'rust:belt': ['Careless', 'Scatterbrain', 'Forgetful', 'Dozy', 'Absent-minded', 'Forgetful', 'Tone-deaf', 'Absent-minded'],
    'fix:fixer': ['Butterfingers', 'Fumbler', 'Clumsy', 'All thumbs', 'Two left feet|Two left feet', 'Air hog', 'Butterfingers', 'Off-course'],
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
    ['Aspen', 'Bramble', 'Cedar', 'Dale', 'Elder', 'Forrest', 'Glen', 'Hazel', 'Iris', 'Juniper', 'Kit', 'Laurel',
      'Maple', 'Nettle', 'Oakley', 'Poppy', 'Quince', 'Rowan', 'Sorrel', 'Thorn', 'Umber', 'Vale', 'Willow', 'Yarrow', 'Zinnia', 'Moss',
      'Heath', 'Nyssa', 'Bryn', 'Clover', 'Dell', 'Fen', 'Gale', 'Ivy', 'Linden', 'Myrtle', 'Olive', 'Perry', 'Sage', 'Tamsin'],
    ['Ana', 'Brook', 'Coral', 'Delmar', 'Echo', 'Fin', 'Gill', 'Halia', 'Isla', 'Jonah', 'Kai', 'Lani',
      'Marina', 'Nerissa', 'Oceane', 'Pearl', 'Quill', 'Reef', 'Sandy', 'Tide', 'Ula', 'Vela', 'Wade', 'Yara', 'Zale', 'Maris',
      'Hana', 'Nalu', 'Bryn', 'Cove', 'Dune', 'Flo', 'Gale', 'Ilha', 'Lir', 'Mako', 'Oriana', 'Pike', 'Sol', 'Tasi'],
    ['Alto', 'Bea', 'Cal', 'Dixie', 'Etta', 'Fifi', 'Gigi', 'Harper', 'Ivy', 'Jazz', 'Keys', 'Lark', 'Mel', 'Nico', 'Odie', 'Piper', 'Quinn', 'Rocco', 'Sonny', 'Treble', 'Uke', 'Viola', 'Wes', 'Yuki', 'Zara', 'Mo', 'Hal', 'Nina', 'Bix', 'Carlo', 'Dee', 'Fret', 'Gus', 'Ira', 'Lou', 'Mimi', 'Otis', 'Pip', 'Skip', 'Tex'],
    ['Altair', 'Bellatrix', 'Castor', 'Deneb', 'Electra', 'Fornax', 'Gemma', 'Hadar', 'Izar', 'Juno', 'Kochab', 'Lyra', 'Mira', 'Nunki', 'Orion', 'Pollux', 'Qamar', 'Rigel', 'Sirius', 'Talitha', 'Ursa', 'Vega', 'Wezen', 'Yed', 'Zosma', 'Maia', 'Hamal', 'Naos', 'Bianca', 'Capella', 'Diphda', 'Fenrir', 'Gienah', 'Ida', 'Lesath', 'Merope', 'Ophelia', 'Phoebe', 'Spica', 'Titania'],
  ],

  /* ---------- modifiers and the like ---------- */
  tier: { // purity tiers, lowest first
    0: ['Crude', 'Rough', 'Inert', 'Bruised', 'Stunted', 'Pale', 'Off-key', 'Faint'],
    1: ['Common', 'Standard', 'Faint', 'Plain', 'Fair', 'Fair', 'Rough', 'Dull'],
    2: ['Fine', 'Fine', 'Strong', 'Good', 'Healthy', 'Good', 'Tight', 'Bright'],
    3: ['Pure', 'Precise', 'Potent', 'Choice', 'Vigorous', 'Robust', 'Slick', 'Brilliant'],
    4: ['Pristine', 'Exact', 'Mythic', 'Prize', 'Champion', 'Vibrant', 'Pitch-perfect', 'Dazzling'],
  },
  op: { // operating modes
    std: ['Standard', 'Nominal', 'Steady', 'Easy', 'Steady', 'Steady', 'In time', 'Steady'],
    clean: ['Clean', 'Eco', 'Pure', 'Organic', 'Low-input', 'Low-waste', 'Unplugged', 'Quiet'],
    over: ['Overdrive', 'Redline', 'Frenzy', 'Rush', 'Forced', 'Pushed', 'Cranked', 'Flare'],
  },
  group: { // kinds of machine: [heading in the build menu, the work as a noun, the work as a verb]
    smelt: [['Smelt', 'smelting', 'smelting'], ['Refine', 'refining', 'refining'], ['Forge', 'forging', 'forging'], ['Press', 'pressing', 'pressing'], ['Sow', 'sowing', 'sowing'], ['Rear', 'rearing', 'rearing'], ['Record', 'recording', 'recording'], ['Forge', 'forging', 'forging']],
    parts: [['Shape', 'shaping', 'shaping'], ['Fabricate', 'fabrication', 'fabricating'], ['Shape', 'shaping', 'shaping'], ['Prepare', 'preparing', 'preparing'], ['Grow', 'growing', 'growing'], ['Grow', 'growing', 'growing'], ['Arrange', 'arranging', 'arranging'], ['Cook', 'cooking', 'cooking']],
    combine: [['Combine', 'combining', 'combining'], ['Synthesize', 'synthesis', 'synthesizing'], ['Brew', 'brewing', 'brewing'], ['Mix', 'mixing', 'mixing'], ['Join', 'joining', 'joining'], ['Cross', 'crossing', 'crossing'], ['Mix', 'mixing', 'mixing'], ['Merge', 'merging', 'merging']],
    assemble: [['Assemble', 'assembly', 'assembling'], ['Integrate', 'integration', 'integrating'], ['Build', 'building', 'building'], ['Serve', 'serving', 'serving'], ['Plant', 'planting', 'planting'], ['Outplant', 'outplanting', 'outplanting'], ['Produce', 'production', 'producing'], ['Accrete', 'accretion', 'accreting']],
  },
  spent: { // where money went, in the ledger
    build: ['Buildings', 'Buildings', 'Buildings', 'Buildings', 'Benches and kit', 'Rigs and kit', 'Kit and cables', 'Sites and streams'],
    rooms: ['Rooms and walls', 'Modules and bulkheads', 'Chambers and walls', 'Plots and fences', 'Sites and fences', 'Bays and ropes', 'Venues and curtains', 'Regions and lanes'],
    tuning: ['Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning'],
    contracts: ['Contracts', 'Contracts', 'Pacts', 'Deals', 'Orders', 'Permits', 'Deals', 'Orbits'],
    staff: ['Hiring and seats', 'Crew and bunks', 'Hirelings and beds', 'Hands and cots', 'Crew and bunks', 'Crew and bunks', 'Musicians and chairs', 'Hiring and chairs'],
    wages: ['Wages', 'Wages', 'Wages', 'Wages', 'Wages', 'Wages', 'Fees', 'Salaries'],
    levy: ['Pollution levy', 'Radiation fines', 'Miasma tithe', 'Vermin damage', 'Pest damage', 'Algae damage', 'Noise complaints', 'Radiation doses'],
    night: ['Night shift', 'Night cycle', 'Moonlight', 'Lamplight', 'Night watch', 'Night dives', 'Late nights', 'Long exposures'],
    fixes: ['Fixers', 'Service fees', 'Gnome wages', 'Odd-job pay', 'Ranger pay', 'Dive pay', 'Roadies', 'Shepherding'],
    look: ['Changes of look', 'Changes of look', 'Changes of look', 'Changes of look', 'Changes of look', 'Changes of look', 'Changes of look', 'Changes of look'],
  },
  part: { // what counts toward having everything
    research: ['Research', 'Research', 'Lore', 'Know-how', 'Fieldwork', 'Science', 'Practice', 'Science'],
    miles: ['Achievements', 'Achievements', 'Achievements', 'Achievements', 'Achievements', 'Achievements', 'Achievements', 'Achievements'],
    goods: ['Goods found', 'Goods found', 'Goods found', 'Goods found', 'Goods found', 'Goods found', 'Goods found', 'Goods found'],
    rooms: ['Rooms', 'Modules', 'Chambers', 'Plots', 'Sites', 'Bays', 'Venues', 'Regions'],
    walls: ['Walls blasted', 'Bulkheads cut', 'Walls shattered', 'Hedges cleared', 'Thickets cleared', 'Ropes cut', 'Curtains pulled', 'Lanes cleared'],
    ups: ['Upgrades', 'Upgrades', 'Boons', 'Improvements', 'Improvements', 'Improvements', 'Techniques', 'Techniques'],
    tuning: ['Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning', 'Tuning'],
    night: ['Night shift', 'Night cycle', 'Moonlight', 'Lamplight', 'Night watch', 'Night dives', 'Late nights', 'Long exposures'],
    seats: ['Seats', 'Bunks', 'Beds', 'Cots', 'Bunks', 'Bunks', 'Chairs', 'Chairs'],
  },

  /* ---------- the interface's own labels ---------- */
  tab: {
    floor: ['Floor', 'Deck', 'Floor', 'Farm', 'Nursery', 'Reef', 'Stage', 'Sky'],
    research: ['Research', 'Research', 'Lore', 'Almanac', 'Herbarium', 'Science', 'Practice', 'Science'],
    staff: ['Staff', 'Crew', 'Hirelings', 'Hands', 'Crew', 'Crew', 'Band', 'Team'],
    journal: ['Journal', 'Log', 'Chronicle', 'Diary', 'Logbook', 'Dive log', 'Tour log', 'Logbook'],
    menu: ['Menu', 'Menu', 'Menu', 'Menu', 'Menu', 'Menu', 'Menu', 'Menu'],
  },
  menu: { // the build menus (as short as the tools)
    ores: ['Ores', 'Mining', 'Traders', 'Farms', 'Supply', 'Collect', 'Ideas', 'Wells'],
    make: ['Make', 'Fab', 'Craft', 'Cook', 'Benches', 'Grow', 'Kit', 'Sites'],
    route: ['Route', 'Route', 'Paths', 'Tracks', 'Paths', 'Flumes', 'Cables', 'Streams'],
    sell: ['Sell', 'Trade', 'Market', 'Market', 'Sell', 'Sell', 'Merch', 'Sell'],
    plant: ['Plant', 'Utility', 'Arcana', 'Yard', 'Estate', 'Support', 'Tech', 'Energy'],
  },
  tool: { // the pinned tools (keep them as short as these: the toolbar's buttons are narrow)
    select: ['Inspect', 'Scan', 'Scry', 'Look', 'Look', 'Look', 'Listen', 'Observe'],
    move: ['Move', 'Move', 'Move', 'Move', 'Move', 'Move', 'Move', 'Move'],
    erase: ['Delete', 'Delete', 'Banish', 'Clear', 'Clear', 'Clear', 'Cut', 'Clear'],
    belt: ['Belt', 'Rail', 'Ley', 'Track', 'Path', 'Flume', 'Cable', 'Stream'],
    build: ['Build', 'Build', 'Conjure', 'Build', 'Plant', 'Grow', 'Set up', 'Form'], // the Modals interface's one button for every build menu
  },
  clue: { // what a research clue asks
    study: ['lab study', 'analysis', 'study', 'taste', 'press', 'study', 'listen', 'observe'],
    make: ['make', 'make', 'craft', 'make', 'grow', 'grow', 'make', 'form'],
    sell: ['sell', 'sell', 'sell', 'sell', 'sell', 'sell', 'sell', 'sell'],
    jam: ['seconds jammed', 'seconds jammed', 'seconds stuck', 'seconds stuck', 'seconds stuck', 'seconds stuck', 'seconds stuck', 'seconds stalled'],
    trip: ['trips', 'faults', 'fizzles', 'balks', 'frosts', 'stalls', 'blown fuses', 'flickers'],
    seat: ['{Seat} capacity', '{Seat} capacity', '{Seat} capacity', '{Seat} capacity', '{Seat} capacity', '{Seat} capacity', '{Seat} capacity', '{Seat} capacity'],
    scrub: ['smog scrubbed', 'radiation shielded', 'miasma warded', 'pests eaten', 'pests eaten', 'waste skimmed', 'noise soaked up', 'radiation deflected'],
  },
  // The tutorial: [title, text] for each card, in order.
  tutorial: {
    0: [['Purchasers', 'This hatch is an ore purchaser. It buys iron ore and sends it out of its yellow arrow onto the belt. More are under Ores; each costs a little more than the last. Drag with the Belt tool to join things up.'],
      ['Cargo drops', 'This pod is a cargo drop. It brings in ferrite and sends it out of its yellow arrow onto the rail. More are under Mining; each costs a little more than the last. Drag with the Rail tool to join things up.'],
      ['Traders', 'This is a trader’s cart. It buys ironstone and sends it out of its yellow arrow onto the ley line. More are under Traders; each costs a little more than the last. Drag with the Ley tool to join things up.'],
      ['Produce crates', 'This is a produce crate. Wheat comes in from the fields and goes out of its yellow arrow onto the cart track. More are under Farms; each costs a little more than the last. Drag with the Track tool to join things up.'],
      ['Supply crates', 'This is a supply crate. Birch seed comes in and goes out of its yellow arrow onto the path. More are under Supply; each costs a little more than the last. Drag with the Path tool to join things up.'],
      ['Collection bags', 'This is a collection bag. Coral spawn comes in and goes out of its yellow arrow into the flume. More are under Collect; each costs a little more than the last. Drag with the Flume tool to join things up.'], ['Voice memos', 'This is a voice memo. A hum comes in and goes out of its yellow arrow onto the cable. More are under Ideas; each costs a little more than the last. Drag with the Cable tool to join things up.'],
      ['Gravity wells', 'This is a gravity well. Hydrogen falls in and goes out of its yellow arrow into the stream. More are under Wells; each costs a little more than the last. Drag with the Stream tool to join things up.']],
    1: [['Machines', 'The smelter turns ore into iron ingots. Goods go in at green arrows and come out at yellow ones. One purchaser keeps two smelters busy, so this line has room for another. Every machine is under Make.'],
      ['Fabricators', 'The plasma smelter turns ferrite into ferrobars. Goods go in at green arrows and come out at yellow ones. One cargo drop keeps two smelters busy, so this line has room for another. Every fabricator is under Fabricate.'],
      ['Contraptions', 'The forge turns ironstone into iron. Goods go in at green arrows and come out at yellow ones. One trader’s cart keeps two forges busy, so this line has room for another. Every contraption is under Craft.'],
      ['Workbenches', 'The grist mill turns wheat into flour. Goods go in at green arrows and come out at yellow ones. One produce crate keeps two mills busy, so this line has room for another. Every workbench is under Cook.'],
      ['Benches', 'The seed tray turns birch seed into birch seedlings. Goods go in at green arrows and come out at yellow ones. One supply crate keeps two seed trays busy, so this line has room for another. Every bench is under Benches.'],
      ['Rigs', 'The rearing tank turns coral spawn into coral larvae. Goods go in at green arrows and come out at yellow ones. One collection bag keeps two rearing tanks busy, so this line has room for another. Every rig is under Grow.'], ['Kit', 'The piano turns hums into melodies. Goods go in at green arrows and come out at yellow ones. One voice memo keeps two pianos busy, so this line has room for another. All the kit is under Kit.'],
      ['Sites', 'The red dwarf turns hydrogen into helium. Goods go in at green arrows and come out at yellow ones. One gravity well keeps two red dwarfs busy, so this line has room for another. Every site is under Sites.']],
    2: [['Sellers', 'The seller pays for whatever reaches its open side. Each step of making is worth more than the last. Your money, and what you earn a second, are at the top.'],
      ['Trade ports', 'The trade port pays for whatever reaches its open side. Each step of making is worth more than the last. Your credits, and what you earn a second, are at the top.'],
      ['Market stalls', 'The market stall pays for whatever reaches its open side. Each step of making is worth more than the last. Your gold, and what you earn a second, are at the top.'],
      ['Farm stands', 'The farm stand pays for whatever reaches its open side. Each step of making is worth more than the last. Your money, and what you earn a second, are at the top.'],
      ['Plant stalls', 'The plant stall pays for whatever reaches its open side. Each step of growing is worth more than the last. Your money, and what you earn a second, are at the top.'],
      ['Adoption desks', 'The adoption desk pays for whatever reaches its open side. Each step of growing is worth more than the last. Your money, and what you earn a second, are at the top.'], ['Merch stands', 'The merch stand pays for whatever reaches its open side. Each step of making is worth more than the last. Your royalties, and what you earn a second, are at the top.'],
      ['Stellar winds', 'The stellar wind pays for whatever reaches its open side. Each step of forging is worth more than the last. Your money, and what you earn a second, are at the top.']],
    3: [['Pause and speed', '⏸ stops the floor so you can plan: you can still build and delete, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as warp to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the deck so you can plan: you can still build and delete, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as warp to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the floor so you can plan: you can still build and banish, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as haste to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the farm so you can plan: you can still build and clear, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as daylight to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the nursery so you can plan: you can still build and clear, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as growing time to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the nursery so you can plan: you can still build and clear, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as bottom time to play back at 2× or 4×.'], ['Pause and speed', '⏸ stops the show so you can plan: you can still build and cut, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as double time to play back at 2× or 4×.'],
      ['Pause and speed', '⏸ stops the sky so you can plan: you can still build and clear, and undo or redo your last few edits. The speed button plays at half speed. Time away earns too, and later you can bank it as time-lapse to play back at 2× or 4×.']],
    4: [['Unlocking more', 'Most of the game is hidden at first. Goals turn up in the Journal, and reaching one unlocks something new, starting with labs. Labs turn goods into research points, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Goals turn up in the Log, and reaching one unlocks something new, starting with analyzers. Analyzers turn goods into data, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Achievements turn up in the Chronicle, and earning one unlocks something new, starting with scriptoria. Scriptoria turn goods into lore, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Achievements turn up in the Diary, and earning one unlocks something new, starting with tasting tables. Tasting tables turn goods into almanac notes, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Achievements turn up in the Logbook, and earning one unlocks something new, starting with plant presses. Plant presses turn goods into specimens, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Achievements turn up in the Dive log, and earning one unlocks something new, starting with microscopes. Microscopes turn goods into dive logs, and ideas show up as ??? clues to chase. Tap any i for help.'], ['Unlocking more', 'Most of the game is hidden at first. Achievements turn up in the Tour log, and earning one unlocks something new, starting with headsets. Headsets turn goods into licks, and ideas show up as ??? clues to chase. Tap any i for help.'],
      ['Unlocking more', 'Most of the game is hidden at first. Achievements turn up in the Logbook, and earning one unlocks something new, starting with spectrographs. Spectrographs turn goods into spectral lines, and ideas show up as ??? clues to chase. Tap any i for help.']],
  },

  /* ---------- words that run through the interface's sentences ---------- */
  term: {
    factory: ['factory|factories', 'station', 'workshop', 'farm', 'nursery|nurseries', 'nursery|nurseries', 'band', 'galaxy|galaxies'],
    floor: ['floor', 'deck', 'floor', 'ground', 'ground', 'seabed', 'stage', 'sky'],
    room: ['room', 'module', 'chamber', 'plot', 'site', 'bay', 'venue', 'region'],
    plot: ['plot', 'pod', 'vault', 'paddock', 'glade', 'pool', 'side stage', 'nebula|nebulae'], // an open copy of a room, bought beside the real ones
    wall: ['wall', 'bulkhead', 'wall', 'fence', 'fence', 'rope', 'curtain', 'dust lane'],
    blast: ['blast', 'cut', 'shatter', 'knock', 'clear', 'cut', 'pull', 'clear'],
    blasted: ['blasted', 'cut', 'shattered', 'knocked', 'cleared', 'cut', 'pulled', 'cleared'],
    belt: ['belt', 'rail', 'ley line', 'track', 'path', 'flume', 'cable', 'stream'],
    machine: ['machine', 'fabricator', 'contraption', 'workbench', 'bench|benches', 'rig', 'kit|kit', 'site'],
    staff: ['staff|staff', 'crew|crew', 'hirelings|hirelings', 'hands|hands', 'crew|crew', 'crew|crew', 'musicians|musicians', 'astronomers|astronomers'],
    staffer: ['staffer', 'crewmate', 'hireling', 'hand', 'forester', 'diver', 'musician', 'astronomer'],
    member: ['member of staff|members of staff', 'crewmate', 'hireling', 'farmhand', 'crew member', 'diver', 'musician', 'astronomer'], // "up to 3 members of staff"
    onstaff: ['on staff', 'in the crew', 'among your hirelings', 'on the farm', 'in the crew', 'in the crew', 'in the band', 'on the team'], // "everyone on staff"
    scrubbing: ['scrubbing', 'shielding', 'warding', 'hunting', 'hunting', 'skimming', 'soaking up', 'deflecting'], // what a working scrubber is doing
    charter: ['charter', 'mandate', 'covenant', 'tenancy|tenancies', 'licence', 'lease', 'residency|residencies', 'epoch'],
    boon: ['boon', 'allowance', 'blessing', 'allowance', 'allowance', 'allowance', 'rider', 'boon'],
    demerit: ['demerit', 'restriction', 'curse', 'duty|duties', 'condition', 'condition', 'clause', 'constraint'],
    lapse: ['lapse', 'suspension', 'forfeit', 'arrears|arrears', 'lapse', 'lapse', 'cancellation', 'dark age'],
    seat: ['seat', 'bunk', 'bed', 'cot', 'bunk', 'bunk', 'chair', 'chair'],
    raw: ['raw goods|raw goods', 'raw cargo|raw cargo', 'raw reagents|raw reagents', 'raw produce|raw produce', 'raw stock|raw stock', 'raw stock|raw stock', 'raw ideas|raw ideas', 'raw matter|raw matter'], // what purchasers sell: "Raw goods fetch a tenth"
    experience: ['working for the experience', 'logging flight hours', 'apprenticed for the lore', 'working for room and board', 'volunteering', 'diving for the experience', 'playing for exposure', 'observing for the experience'], // a staffer whose wage rounds to nothing
    purchaser: ['purchaser', 'cargo drop', 'trader’s cart', 'produce crate', 'supply crate', 'collection bag', 'voice memo', 'gravity well'],
    buys: ['purchaser', 'drop', 'cart', 'crate', 'crate', 'bag', 'memo', 'well'], // after a good's name: "Iron ore purchaser", "Ferrite drop"
    smelter: ['smelter', 'refiner', 'forge', 'mill', 'seed tray', 'rearing tank', 'piano', 'red dwarf'], // the first machines, as a kind
    generator: ['generator', 'reactor', 'well', 'engine', 'boiler', 'reactor', 'feedback loop', 'protostar'],
    panel: ['panel', 'array', 'altar', 'treadwheel', 'cold frame', 'aragonite bed', 'bike dynamo', 'pulsar'],
    depot: ['depot', 'repair bay', 'tinkery|tinkeries', 'tool rack', 'shelter screen', 'spares rack', 'tech table', 'donor'],
    shaped: ['shaped part', 'fabricated part', 'shaped part', 'prepared good', 'grown good', 'grown good', 'arranged part', 'cooked element'], // what a depot burns: any good the {group:parts} menu's machines make
    dossier: ['dossier', 'archive', 'codex|codices', 'almanac', 'plan', 'plan', 'biography|biographies', 'atlas|atlases'],
    partition: ['partition', 'bulkhead', 'inner wall', 'hedge', 'thicket', 'dividing rope', 'curtain', 'dust lane'],
    sentup: ['sent up', 'sent through', 'sent through', 'sent up', 'sent along', 'sent up', 'sent down', 'sent up'], // goods and a lift
    nightshift: ['night-shift', 'night-cycle', 'moonlight', 'lamplight', 'night-watch', 'night-dive', 'late-night', 'long-exposure'],
    learn: ['research', 'research', 'study', 'study', 'study', 'study', 'practise', 'study'], // the verb
    contract: ['contract', 'contract', 'pact', 'deal', 'order', 'permit', 'deal', 'orbit'],
    research: ['research|research', 'research|research', 'lore|lore', 'know-how|know-how', 'fieldwork|fieldwork', 'science|science', 'practice|practice', 'science|science'],
    rp: ['research points|research points', 'data|data', 'lore|lore', 'almanac notes|almanac notes', 'specimens|specimens', 'dive logs|dive logs', 'licks|licks', 'spectral lines|spectral lines'],
    milestone: ['achievement', 'achievement', 'achievement', 'achievement', 'achievement', 'achievement', 'achievement', 'achievement'], // ids say milestone; the screen says achievement
    pressure: ['pressure', 'hazard', 'curse', 'hardship', 'stress|stresses', 'stressor', 'challenge', 'instability|instabilities'], // a prestige mechanic a run is played under
    upgrade: ['upgrade', 'upgrade', 'boon', 'improvement', 'improvement', 'improvement', 'technique', 'technique'],
    warp: ['warp|warp', 'warp|warp', 'haste|haste', 'daylight|daylight', 'growing time|growing time', 'bottom time|bottom time', 'double time|double time', 'time-lapse|time-lapse'],
    seed: ['seed money', 'startup grant', 'patron’s purse', 'inheritance', 'planting grant', 'seed grant', 'advance', 'endowment'], // money a fresh start brings
    purity: ['purity|purity', 'calibration|calibration', 'potency|potency', 'freshness|freshness', 'vigour|vigour', 'health|health', 'polish|polish', 'brightness|brightness'],
    pure: ['pure', 'calibrated', 'potent', 'fresh', 'vigorous', 'healthy', 'polished', 'bright'],
    purer: ['purer', 'better calibrated', 'more potent', 'fresher', 'more vigorous', 'healthier', 'more polished', 'brighter'],
    smog: ['smog|smog', 'radiation|radiation', 'miasma|miasma', 'vermin|vermin', 'pests|pests', 'nutrients|nutrients', 'noise|noise', 'radiation|radiation'],
    air: ['air', 'shielding', 'warding', 'wildlife', 'wildlife', 'seagrass', 'soundproofing', 'shielding'],
    levy: ['levy|levies', 'fine', 'tithe', 'damage|damage', 'damage|damage', 'damage|damage', 'complaints|complaints', 'dose|doses'],
    power: ['power|power', 'energy|energy', 'mana|mana', 'horsepower|horsepower', 'heat|heat', 'calcium|calcium', 'juice|juice', 'energy|energy'],
    kW: ['kW|kW', 'MW|MW', 'motes|motes', 'hp|hp', 'kW|kW', 'mg|mg', 'amps|amps', 'Lsun|Lsun'],
    mains: ['mains|mains', 'grid', 'wellspring', 'stables|stables', 'sunlight|sunlight', 'seawater', 'house power', 'starlight'],
    mainsgive: ['give', 'gives', 'gives', 'give', 'gives', 'gives', 'gives', 'gives'], // "the mains give", "the grid gives"
    brownout: ['brownout', 'brownout', 'drought', 'slog', 'chill', 'shortfall', 'sag', 'dimming'],
    trip: ['trip', 'fault', 'fizzle', 'balk', 'frost', 'stall', 'blown fuse', 'flicker'], // a machine stopped by an overloaded grid
    tripped: ['tripped', 'faulted', 'fizzled', 'balked', 'frosted', 'stalled', 'blown', 'flickered'],
    reboot: ['reboot', 'restart', 'rekindle', 'water', 'thaw', 'dose', 'reset', 'relight'], // the verb: restart a tripped one
    wear: ['wear|wear', 'fatigue|fatigue', 'strain|strain', 'weathering|weathering', 'exposure|exposure', 'fouling|fouling', 'string wear|string wear', 'ageing|ageing'],
    worn: ['worn', 'fatigued', 'strained', 'weathered', 'exposed', 'fouled', 'worn', 'aged'],
    rust: ['rust|rust', 'drift|drift', 'fading|fading', 'spoilage|spoilage', 'wilting|wilting', 'bleaching|bleaching', 'detuning|detuning', 'decay|decay'],
    rustverb: ['rust', 'drift', 'fade', 'spoil', 'wilt', 'bleach', 'detune', 'decay'], // "belts rust faster"
    rusts: ['rusts', 'drifts', 'fades', 'spoils', 'wilts', 'bleaches', 'detunes', 'decays'],
  },

  /* ---------- money and research points, as numbers are shown ---------- */
  money: [['$', ''], ['', ' cr'], ['', ' gp'], ['£', ''], ['€', ''], ['A$', ''], ['$', ''], ['$', '']], // before and after the figure
  rp: ['RP', 'data', 'lore', 'notes', 'finds', 'logs', 'licks', 'lines'],
};

/* ---------- facts, for a skin marked `edu`: one true line for every good, shown in its info tips ----------
   Each is [fact] or [fact, note]. The note shows in red and says where the good, or a step a machine takes, isn't
   pure biology: a forestry practice, a product, or a liberty the game takes. Machines carry a note only. */
const FACTS = {
  forestry: {
    item: {
      iron_ore: ['Silver birch (Betula pendula) is a pioneer: its tiny winged seeds ride the wind onto bare ground, and it is often the first tree to grow there.'],
      copper_ore: ['Oriental plane (Platanus orientalis) hangs its seeds in spiky balls that break up over winter; each seed has a tuft of hairs to catch the wind.'],
      coal: ['Wood is mostly cellulose and lignin, and fungi are almost the only organisms that break lignin down well, so wood chips rot slowly.', 'A forestry by-product, not a living plant.'],
      sand: ['Leaf mould is fallen leaves broken down mostly by fungi rather than bacteria, which is why it takes a year or two and stays crumbly.'],
      gold_ore: ['American sycamore (Platanus occidentalis) is a plane, not a maple. In Britain “sycamore” means Acer pseudoplatanus, a maple named for its plane-like leaves.'],
      bauxite: ['Scots pine (Pinus sylvestris) cones take about two years to ripen, then open their scales in dry weather to let the winged seeds fall.'],
      lithium: ['Fungi spread by spores, each too small to see alone; a single mushroom can shed billions of them.'],
      titanium_ore: ['Hybrid larch (Larix × marschlinsii) is a cross of European larch (L. decidua) and Japanese larch (L. kaempferi). The × in a name marks a hybrid.'],
      rare_earth: ['Scion wood is a dormant shoot cut for grafting, here from Himalayan birch (Betula utilis var. jacquemontii), grown for its brilliant white bark.'],
      slag: ['Leaf litter is the layer of fallen leaves under woodland trees. Worms, fungi and bacteria break it down and return its nutrients to the soil.'],
      scrap: ['Cut shoots of willow (Salix) and poplar (Populus) root easily as cuttings; birch roots far less readily, which is why it is grown from seed.'],
      iron_ingot: ['Birch seed needs light to germinate, so it is sown on the surface of the compost rather than buried.'],
      copper_ingot: ['A seedling lives at first on food stored in its seed, opening its seed leaves (cotyledons) before its first true leaves.'],
      glass: ['Earthworms (Lumbricus terrestris and kin) eat soil and rotting leaves, and leave casts richer in plant-ready nutrients than the soil around them.'],
      gold_ingot: ['Plane trees are wind-pollinated, and carry separate male and female flower heads on the same tree.'],
      aluminium: ['A Scots pine seed has a papery wing that makes it spin as it falls, slowing its drop so the wind can carry it further from the tree.'],
      plate: ['Silver birch grows fast while young but is short-lived for a tree: it seldom lives much beyond a hundred years.'],
      wire: ['A whip is a young tree with a single unbranched stem. As a plane grows, its bark flakes off in patches, leaving the camouflage look planes are known for.'],
      gear: ['Birch bark is white because of betulin, a compound in its outer bark that reflects sunlight.'],
      lens: ['Humus is the dark, stable organic matter left once decomposers have finished with leaves and roots; it holds water and nutrients like a sponge.'],
      foil: ['A pine seedling opens a whorl of several seed leaves, where most broadleaved trees open just two.'],
      steel: ['Lifting and replanting a seedling cuts some of its roots, and it regrows a denser, more fibrous root system that copes better with being moved.', 'Nursery practice: transplanting is done by people.'],
      beam: ['Thinning takes out some young trees so the rest get more light and grow on faster; the trees taken out are cut as poles.', 'Forestry practice and a wood product.'],
      motor: ['A nurse crop is a fast pioneer, like birch, planted among slower trees to shelter them from wind and frost while they establish.', 'Forestry practice.'],
      circuit: ['Roots that reach the wall of a pot circle round it; nurseries prune them, or let air prune them, so the tree roots out well once planted.', 'Nursery practice.'],
      chip: ['London plane (Platanus × hispanica) is a hybrid of Oriental plane (P. orientalis) and American sycamore (P. occidentalis), first recorded in the 1600s.'],
      cell: ['Most trees partner with fungi in their roots, mycorrhizas: the fungus gathers water and nutrients from the soil and the tree pays it in sugars.'],
      sensor: ['London plane copes with compacted soil and polluted air, and is one of the commonest street trees in London.', 'Urban forestry, not biology alone.'],
      engine: ['Cut to the ground, many broadleaves regrow several stems from the stump; done every few years, this coppicing can keep a tree alive for centuries.', 'Woodland management.'],
      computer: ['An arboretum is a living collection of trees grown for study and conservation, each labelled with its scientific name.', 'A collection people keep, not biology.'],
      drone: ['A row of trees across the wind slows it for a distance many times the trees’ own height downwind.', 'Forestry practice.'],
      robot: ['Woods of several species usually host more wildlife than single-species plantations, and are less likely to be wiped out by one pest.'],
      satellite: ['Trees cool cities by shading streets and by evaporating water from their leaves, and can make a street several degrees cooler in summer.', 'Urban planning, not biology alone.'],
      flux: ['A compost heap heats up as microbes break down fresh material; a well-built one can pass 60 °C, hot enough to kill many weed seeds.'],
      assay_report: ['Soil pH controls which nutrients roots can take up; birch and Scots pine grow on acid soils that many other trees struggle on.', 'A report: soil science, not biology.'],
      stress_report: ['Foresters measure a trunk’s diameter 1.3 m above the ground, at “breast height”, so trees can be compared fairly.', 'Forestry practice: measurement.'],
      dossier: ['A rotation is the time from planting to felling: a few decades for fast conifers, a century or more for oak.', 'Forest management, not biology.'],
      titanium: ['Hybrids often show hybrid vigour, growing faster than either parent, which is why foresters plant hybrid larch.'],
      magnet: ['A graft joins a scion to another plant’s roots, here Himalayan birch onto silver birch (Betula pendula), so the tree is a clone of the scion’s parent.'],
      frame: ['Larch casts a light shade, so grasses and flowers can grow beneath it, unlike under the dense shade of spruce.', 'Forestry practice.'],
      servo: ['Avenues are often planted with grafted or cloned trees, so every tree in the row grows to the same shape.', 'Landscape design, not biology.'],
      fuel: ['Mushroom spawn is a material already threaded with mycelium, the fungus’s living body; a mushroom is only its fruit.'],
      thruster: ['Dead and dying wood is home to a large share of woodland species, from fungi to beetles: a dead tree can be as full of life as a living one.'],
      avionics: ['Trees grown in the open spread wide, low crowns, and old parks hold many of Britain’s oldest veteran trees.', 'Land use as well as biology.'],
      rocket: ['Old-growth forest has gone centuries without major disturbance: trees of every age, standing and fallen dead wood, and gaps where giants fell.', 'Game licence: no one can make one. It takes centuries, and cannot be planted.'],
    },
    machine: {
      blast: [null, 'Game licence: a mist bench gives off no wood chips.'],
      recycler: [null, 'Game licence: birch roots poorly from cuttings; nurseries grow it from seed.'],
      washer: [null, 'Game licence: seeds, pollen and spores carry their own food, and feeding only helps once roots are growing.'],
      refinery: [null, 'Game licence: sieving pollen leaves no leaf mould.'],
    },
  },
  reef: {
    item: {
      iron_ore: ['On the Great Barrier Reef many corals spawn together on a few nights after a full moon in late spring, releasing buoyant bundles of eggs and sperm.'],
      copper_ore: ['Staghorn coral (Acropora cervicornis) lost more than 90% of its Caribbean cover to white-band disease from the late 1970s on.'],
      coal: ['Loose rubble from broken, dead coral rolls about in storms and swell and crushes the young corals that settle on it, so rubble beds can stay bare for years.'],
      sand: ['Much of the white sand on coral reefs is skeleton ground up by parrotfish; on some reefs in the Maldives they make over 85% of it.'],
      gold_ore: ['Elkhorn coral (Acropora palmata), once the main builder of shallow Caribbean reef crests, is listed as Critically Endangered on the IUCN Red List.'],
      bauxite: ['Giant clams start life male and later become hermaphrodites; when they spawn, they release sperm first and eggs afterwards.'],
      lithium: ['Zooxanthellae, single-celled algae of the family Symbiodiniaceae, live inside coral cells and pass most of the sugars they make to their host.'],
      titanium_ore: ['Mountainous star coral (Orbicella faveolata) adds about a centimetre a year or less, so a big boulder can be centuries old.'],
      rare_earth: ['Some symbionts, such as Durusdinium trenchii, make their coral more tolerant of heat; in some corals the price is slower growth.'],
      slag: ['Detritus is the reef’s fine organic debris of dead plankton, mucus, waste and algae, and food for worms, sea cucumbers and bacteria.'],
      scrap: ['Pieces of coral broken off in storms are known to restorers as corals of opportunity, and are rescued and grown on in nurseries.', 'Restoration practice.'],
      iron_ingot: ['A coral larva, a planula, does not feed: it lives on wax esters and other fats packed into the egg, and some last for weeks.'],
      copper_ingot: ['A frag cut from a colony is a clone of it, so nurseries record each colony’s genotype to keep the corals they plant out varied.', 'Nursery practice.'],
      glass: ['Nurseries glue frags to small plugs of cement or ceramic, so each can be moved, tagged and planted out without handling the coral.', 'Nursery practice, not biology.'],
      gold_ingot: ['In the lab, elkhorn eggs resist staghorn sperm when their own kind’s sperm is about, so most hybrids have staghorn mothers.'],
      aluminium: ['Giant clam larvae drift in the plankton for one to two weeks before they settle and change into juvenile clams.'],
      plate: ['A settling larva cements itself down and becomes a single polyp, which then buds copies of itself to grow a colony.'],
      wire: ['Staghorn is among the fastest-growing Caribbean corals: its branches can lengthen 10 cm or more in a year.'],
      gear: ['The polyps of a colony are all clones of the first, sharing one skeleton and joined by a thin sheet of living tissue.'],
      lens: ['Coral larvae settle far more readily on surfaces grown over with crustose coralline algae and films of bacteria, so plugs are soaked in the sea first.', 'Nursery practice.'],
      foil: ['Farmers call young giant clams seed, and keep them in cages on the reef while they are still small enough for crabs, snails and fish to eat.', 'Aquaculture practice.'],
      steel: ['In trials in the Philippines, larvae released inside mesh enclosures over damaged reef settled by the hundred on each tile, where open plots got none.', 'Restoration practice.'],
      beam: ['Mesh, rocks or steel frames fixed over loose rubble stop it rolling, and give coral recruits a stable surface to grow on.', 'Restoration practice.'],
      motor: ['“Gardening coral reefs”, growing corals in nurseries and then planting them out, was proposed by Baruch Rinkevich in 1995.', 'Restoration practice.'],
      circuit: ['In the wild, staghorn spreads mostly by breaking: a branch snapped off in a storm can lodge, reattach and grow into a new colony.'],
      cell: ['The giant clam (Tridacna gigas), the largest living bivalve, can pass 1.3 m and 200 kg; algae living in its mantle supply most of its food.'],
      chip: ['Fused staghorn (Acropora prolifera) is a natural hybrid of staghorn (A. cervicornis) and elkhorn (A. palmata), shaped somewhere between its parents.'],
      engine: ['A patch reef is a small, isolated reef, often rising from the floor of a lagoon or the shelf behind a larger reef.'],
      sensor: ['Corals are planted out by fixing them to the reef with marine epoxy, cement, or nails and cable ties.', 'Restoration practice.'],
      computer: ['Coral gene banks keep living fragments of many genotypes in tanks, so a species can be restored with its diversity even if wild colonies die.', 'A collection people keep, not biology alone.'],
      drone: ['Bommie is Australian for a coral outcrop rising on its own from the seabed, often crowded with fish.'],
      robot: ['A fringing reef grows out from the shore itself, with a narrow, shallow lagoon behind it or none at all.'],
      satellite: ['A barrier reef is parted from the coast by a lagoon; the Great Barrier Reef is a system of roughly 2,900 separate reefs.'],
      flux: ['In lab trials, corals dosed with beneficial bacteria as probiotics survived a simulated heatwave far better than untreated ones.', 'Still experimental.'],
      assay_report: ['New coral recruits are about a millimetre across, so settlement is counted on tiles under a microscope.', 'A survey: science practice.'],
      stress_report: ['NOAA counts heat stress from 1 °C above a reef’s warmest monthly mean; by 4 degree heating weeks, significant bleaching usually follows.', 'A test: science practice.'],
      dossier: ['Restoration plans choose sites, species and genotypes, and plan years of monitoring, as planted corals can die in a single heatwave.', 'Planning, not biology.'],
      titanium: ['Slow boulder corals cut into pieces about a centimetre across grow fast over their base, and pieces of one genotype fuse as they meet.', 'Restoration practice.'],
      magnet: ['Acropora larvae hatch without symbionts and take them up from the seawater, so researchers can offer them heat-tolerant strains.'],
      frame: ['Microfragments of one genotype laid over a dead coral head grow together and can cover it again, a method called reskinning.', 'Restoration practice.'],
      servo: ['Corals kept for a while in moderately warmer water can become more tolerant of heat, an effect studied as stress-hardening.', 'Still experimental.'],
      fuel: ['Crustose coralline algae lay down calcium carbonate in their cell walls, cementing loose rubble into solid reef.'],
      thruster: ['A reef’s framework is limestone laid down by generations of corals and coralline algae; the living corals are a thin skin over it.'],
      avionics: ['Reefs cooled by upwelling, shade or depth may shelter corals through marine heatwaves and reseed the reefs around them.', 'A planning idea, not biology alone.'],
      rocket: ['Darwin explained atolls in 1842: a reef round a sinking volcanic island becomes a barrier reef, then a ring once the island has gone.', 'Game licence: no one can make one. It takes a sinking volcano and hundreds of thousands of years.'],
    },
    machine: {
      blast: [null, 'Game licence: a kreisel gives off no rubble.'],
      refinery: [null, 'Game licence: sieving gametes leaves no coral sand.'],
      crusher: [null, 'Game licence: sea cucumbers clean the sand they swallow of detritus; they don’t turn detritus into sand.'],
      recycler: [null, 'Game licence: a broken fragment regrows as coral, never as a larva.'],
      washer: [null, 'Game licence: probiotics are tried on corals, not on sand, rubble or spawn.'],
      fuelplant: [null, 'Game licence: coralline algae grow from their own spores, not from zooxanthellae.'],
    },
  },
  stardust: {
    item: {
      iron_ore: ['Hydrogen is about three-quarters of the ordinary matter in the universe by mass, and nearly all of it was made in the first minutes after the Big Bang.'],
      copper_ore: ['Neon is the fifth most abundant element in the Milky Way by mass, yet scarce on Earth: as a light gas that forms no compounds, most of it escaped.', 'Game licence: stars make their own neon, from carbon; none is gathered and fed in.'],
      coal: ['Stars are born in giant molecular clouds of cold hydrogen gas, often at 10 to 20 degrees above absolute zero.'],
      sand: ['Dust is only about one per cent of the mass of interstellar matter, yet its grains, mostly smaller than a micrometre, hide much of the Milky Way’s disk from view.'],
      gold_ore: ['The first neutron-star merger seen in gravitational waves, GW170817, was caught on 17 August 2017 and then watched in light from gamma rays to radio.'],
      bauxite: ['A white dwarf is the bare core of a dead star: typically about 60% of the Sun’s mass squeezed into a ball about the size of Earth.'],
      lithium: ['Lithium is one of the three elements made in the Big Bang, but the oldest stars hold about three times less of it than theory predicts: the cosmological lithium problem.'],
      titanium_ore: ['A star of more than about eight Suns’ mass burns through its fuel in a few million to a few tens of millions of years, then its core collapses.'],
      rare_earth: ['Cosmic rays are atomic nuclei, mostly protons, moving close to the speed of light; Victor Hess discovered them on balloon flights in 1912.'],
      slag: ['The Crab Nebula is the wreck of a star seen to explode by Chinese astronomers in 1054, and it is still expanding at over 1,000 km a second.'],
      scrap: ['No element heavier than lead has a stable isotope, though thorium and uranium decay so slowly that much of what Earth was born with remains.'],
      iron_ingot: ['Helium was found in the Sun before it was found on Earth: Lockyer named it in 1868 from a yellow line in sunlight, and Ramsay isolated it in 1895.'],
      copper_ingot: ['Magnesium is made in massive stars late in their lives, and is one of the ten most abundant elements in the Milky Way.'],
      glass: ['In 2023 the James Webb Space Telescope found water, carbon dioxide, ammonia, methane and methanol frozen onto dust grains deep in the Chamaeleon I cloud.'],
      gold_ingot: ['Much of Earth’s gold was probably forged in neutron-star mergers, though some may come from rare kinds of supernova; the debate is still open.'],
      aluminium: ['A Type Ia supernova makes typically around half a Sun’s mass of radioactive nickel-56, whose decay keeps it glowing for months.'],
      plate: ['Stars can make carbon at all only because carbon-12 has an excited state at just the right energy, which Fred Hoyle predicted in the 1950s.'],
      wire: ['Silicon is made late in a massive star’s life; when the core then burns silicon itself, that stage lasts only a few days.'],
      gear: ['Oxygen is the third most common element in the universe, and almost half of Earth’s crust by mass.'],
      lens: ['More than 300 kinds of molecule have been found in space, including glycolaldehyde, a simple sugar-related molecule, in gas around a young star.'],
      foil: ['Iron-56 sits near the peak of nuclear binding, so fusing it yields no energy; a massive star’s iron core collapses in under a second.'],
      steel: ['In 2019 astronomers identified strontium in the glow of the GW170817 kilonova, the first heavy element pinned down in a neutron-star merger.'],
      beam: ['Barium stars are giants with far too much barium, passed to them by a companion that was once a giant itself and is now a white dwarf.'],
      motor: ['NASA’s Stardust mission brought comet dust home in 2006, and in it were crystals of olivine, a silicate that forms only at high temperatures.'],
      circuit: ['Clay minerals in some meteorites formed when liquid water altered rock inside their parent asteroids, over 4.5 billion years ago.'],
      cell: ['Earth’s iron core formed early, as molten iron sank through the rocky mantle, probably within the first few tens of millions of years.'],
      chip: ['Gold veins form where hot water carrying dissolved gold cools in cracks in rock, so gold is often found with quartz.', 'Earth geology, not astronomy.'],
      engine: ['Ceres holds about a third of all the mass in the asteroid belt, and the whole belt weighs only about 3% as much as the Moon.'],
      sensor: ['About 86% of meteorites seen to fall are chondrites, stones full of chondrules: millimetre beads that melted and cooled in the young Solar System.'],
      computer: ['Arrokoth, which New Horizons flew past in 2019, is a planetesimal: two lobes that met gently and have changed little in 4.5 billion years.'],
      drone: ['Halley’s Comet returns about every 76 years; its last pass near the Sun was in 1986, and its next is due in 2061.'],
      robot: ['The Moon probably formed from debris thrown out when a body about the size of Mars, called Theia, struck the young Earth.'],
      satellite: ['Mars may be a planetary embryo that never merged into a bigger planet: it seems to have reached half its size within about 2 million years.'],
      flux: ['Plasma, gas so hot that its atoms lose electrons, makes up most of the visible ordinary matter in the universe, stars included.'],
      assay_report: ['Henrietta Leavitt found in 1912 that brighter Cepheid stars pulse more slowly, which let astronomers measure the distances to other galaxies.', 'A record astronomers make.'],
      stress_report: ['The Gaia spacecraft measured positions for about 1.8 billion stars and other sources, and parallaxes, and so distances, for nearly 1.5 billion.', 'A record astronomers make.'],
      dossier: ['The first Palomar Sky Survey, made in the 1950s, photographed the northern sky in 936 fields, each in blue and red light, and was used as an atlas for decades.', 'A record astronomers make.'],
      titanium: ['In 2014 NASA’s NuSTAR telescope mapped radioactive titanium-44 in the Cassiopeia A supernova remnant, the first map of radioactivity in such a remnant.'],
      magnet: ['Most of the universe’s beryllium and boron was made not in stars but by cosmic rays smashing carbon, nitrogen and oxygen nuclei in space.'],
      frame: ['The oldest known pieces of Earth’s crust are zircon crystals from the Jack Hills of Western Australia, about 4.4 billion years old.'],
      servo: ['Earth’s outer core is a layer of liquid iron and nickel about 2,200 km thick, around a solid inner core about as hot as the surface of the Sun.'],
      fuel: ['Much of Earth’s water may have come from asteroids like the parents of carbonaceous meteorites, whose hydrogen matches the oceans’ better than most comets’.'],
      thruster: ['Earth’s early air had almost no free oxygen; it began to build up about 2.4 billion years ago, in the Great Oxidation Event.'],
      avionics: ['Earth’s magnetic field is driven by liquid iron moving in the outer core, and its poles have flipped many times, most recently about 780,000 years ago.'],
      rocket: ['The Solar System has four rocky planets, Mercury, Venus, Earth and Mars, all closer to the Sun than the asteroid belt.', 'Game licence: no one makes a planet. It takes tens of millions of years in a disk of dust and gas around a young star.'],
    },
    machine: {
      crucible: [null, 'Game licence: a neon-burning shell leaves no ejecta behind; a star throws its ejecta off when it explodes.'],
      refinery: [null, 'Game licence: whether a kilonova makes any dust is still an open question.'],
      cutter: [null, 'Game licence: a red giant’s core makes no unstable nuclei to speak of.'],
      grinder: [null, 'Game licence: a hot core warms the dust already there; it makes no new dust.'],
      converter: [null, 'Game licence: AGB stars do make strontium, but by slow neutron capture onto iron already in the star, not from helium and gas alone.'],
      etcher: [null, 'Game licence: clay forms when water alters rock inside asteroids and planets, not at the snow line itself.'],
      chipfab: [null, 'Game licence: hydrothermal veins make no unstable nuclei, and clay plays no part in gold veins.'],
      cellplant: [null, 'Game licence: lithium plays no part in sinking iron to a planet’s core.'],
      bench: [null, 'Game licence: a fireball is a meteorite’s fall through the air; it doesn’t make one from organics and gold.'],
      motorshop: [null, 'Game licence: asteroids grew from dust and pebbles, not from separate elements.'],
      compute: [null, 'Game licence: gold veins and clay form inside bodies after planetesimals exist, not before.'],
      dronebay: [null, 'Game licence: comets are mostly ice and dust, not iron and meteorites.'],
      robotshop: [null, 'Game licence: the Moon formed from a planet-sized collision, not from asteroids.'],
      washer: [null, 'Game licence: an aurora lights up only the sky above a planet.'],
      magnetizer: [null, 'Game licence: spallation needs carbon, nitrogen or oxygen to split; helium gives little boron.'],
      welder: [null, 'Game licence: a crust is cooled rock, mostly silicates; it isn’t made of titanium and barium, and lava fields make no unstable nuclei.'],
      fuelplant: [null, 'Game licence: cold traps freeze volatiles out of gas; lithium and plasma play no part.'],
      servoline: [null, 'Game licence: a liquid core is iron and nickel, not silicates, boron and clay.'],
    },
  },
};
/*@@LOOKS@@*/
/* The fact for a good, or the note for a machine, in the skin in use: [fact, note], or null. */
const fact = (table, id) => { const f = FACTS[SKINS[at].id]; return (f && f[table] && f[table][id]) || null; };

/* ---------- looking things up ---------- */
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
let at = 0; // the skin in use
/* The language: English, or Chinese (zh.js, which sets api.ZH). Chinese names only the looks in ZH.looks, so while
   it is in use any other look shows as the first. */
const LANGS = [['en', 'English'], ['zh', '中文（AI 翻译）']]; // the Chinese was translated by AI, and says so where it is chosen
let lang = 'en';
const zh = () => lang === 'zh';
function setLang(id) { lang = id === 'zh' && api.ZH ? 'zh' : 'en'; if (!speaks(SKINS[at].id)) at = 0; return lang; }
/* Whether the language in use names this look: English names every one. */
const speaks = id => !zh() || own(api.ZH.looks, id);
const language = () => lang;
const skin = () => SKINS[at].id;
const skinAt = () => at;
/* Changes the skin in use; an unknown id means the first. Returns the id now in use. */
function use(id) { const k = speaks(id) ? SKINS.findIndex(s => s.id === id) : 0; at = k < 0 ? 0 : k; return SKINS[at].id; }
const raw = (table, key, field = 0, k = at, local = zh()) => { // local: in the language in use, else English
  const e = DICT[table] && DICT[table][key];
  if (!e) throw new Error(`No ${table} "${key}" in the dictionary`);
  const L = local && api.ZH.looks[SKINS[k].id], z = L && L[table], c = z && own(z, key) && [].concat(z[key])[field];
  if (c) return c;
  const v = e[k];
  return Array.isArray(v) ? v[field] : v;
};
const head = s => s.split('|')[0];
/* A name in the skin in use: word('item', 'iron_ore') is "Iron ore" in the industrial skin. */
const word = (table, key, field = 0, k = at) => head(raw(table, key, field, k));
/* The industrial name in English: what a save keeps where it keeps a name at all (staff names and titles). */
const canon = (table, key, field = 0) => head(raw(table, key, field, 0, false));
/* A name in the look in use, in English whatever the language: for the pixel font, which has Latin letters only. */
const english = (table, key, field = 0) => head(raw(table, key, field, at, false));
/* Plural of a name or term: its own "|plural" if it gives one, otherwise the usual English endings. */
function plural(table, key, field = 0, k = at) {
  const v = raw(table, key, field, k), bar = v.indexOf('|');
  if (zh()) return head(v); // Chinese has no plural forms
  return bar >= 0 ? v.slice(bar + 1) : pluralOf(v);
}
function pluralOf(w) {
  if (zh()) return w;
  if (/(s|x|z|ch|sh)$/.test(w)) return w + 'es';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
const names = (k = at) => zh() && own(api.ZH.looks, SKINS[k].id) ? api.ZH.names : DICT.names[k];
/* A staff member's name in the skin in use, from the industrial name a save keeps. */
const staffName = name => { const i = DICT.names[0].indexOf(name); return i >= 0 ? names()[i] : name; };
const cash = text => DICT.money[at][0] + text + DICT.money[at][1];
const rpUnit = () => zh() ? api.ZH.rp[skin()] : DICT.rp[at];
const article = w => zh() ? w : (/^[aeiouAEIOU]/.test(w) && !/^(uni|eu|one)/i.test(w) ? 'an ' : 'a ') + w;
const lowerFirst = w => w && w[0].toLowerCase() + w.slice(1);
const upperFirst = w => w && w[0].toUpperCase() + w.slice(1);

/* Fills in the tokens in a piece of text (see the top of this file). An unknown token is left as it is, so a
   typo shows on screen and the tests catch it. */
const TOKEN = /\{([A-Za-z][\w]*)(?::([\w*]+))?(?:\/([sla]+))?\}/g;
function tr(text) {
  if (typeof text !== 'string') return text;
  if (zh()) text = api.ZH.say(text); // the sentence in Chinese, its tokens still to fill
  if (text.indexOf('{') < 0) return text;
  return text.replace(TOKEN, (all, a, key, mods) => resolve(a, key, mods) || all);
}
function resolve(a, key, mods = '') {
  // A capital first letter ({Belt}, {Build:split}) asks for a capital at the start of what comes out.
  const name = own(DICT, a) || own(DICT.term, a) ? a : lowerFirst(a), cap = name !== a;
  if (zh()) mods = mods.replace(/[la]/g, ''); // no articles or capitals in Chinese; plural() gives the one form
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
   named(ITEMS.slag, 'item', 'slag', ['n']) makes ITEMS.slag.n "Slag" in the industrial skin. */
function named(obj, table, key, fields) {
  raw(table, key); // fail at once if the dictionary lacks it
  fields.forEach((f, i) => Object.defineProperty(obj, f, { get: () => word(table, key, i), enumerable: true, configurable: true }));
  return obj;
}

const api = { SKINS, DICT, FACTS, LANGS, setLang, language, fact, use, skin, skinAt, word, canon, english, speaks, plural, pluralOf, names, staffName, cash, rpUnit, article, lowerFirst, upperFirst, tr, resolve, named, TOKEN };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.FW = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

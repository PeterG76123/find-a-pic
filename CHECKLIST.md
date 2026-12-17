# Find-a-Pic sanity checklist

Run through this before every deploy, and in full whenever a level is added or rebuilt.
Tick each line on at least three layouts (seeds) per level: every new game shuffles the
clutter, the people and the hidden objects.

## How to check

1. Start the dev server (`find-a-pic-dev` in `.claude/launch.json`, port 5181) and open it.
2. In the browser console:

   ```js
   // people or furniture standing inside something
   const A = await import('/tools/audit.js');
   A.audit(fap, undefined, [1, 42, 7, 99, 123]);
   // things standing in mid-air
   A.auditFloat(fap, undefined, [1, 42, 7]);
   // how many objects each level manages to hide (should be 137, at worst 135)
   for (const l of fap.levels) for (const s of [1, 42, 7]) { fap.rebuild(s, l.id); console.log(l.id, s, fap.view.scene.targets.length); }
   ```

   The audits list possible clashes. Look at each one in the picture: some are meant to be
   there (see "Known and intended" under each level).
3. Look over every level by eye: each quarter of the picture at about 3x zoom, then close
   up on anything that looks off.
4. Play one round on a real phone.

## Every level

### Look
- [ ] Everything is code-drawn 3D, seen from the same raised angle with no perspective:
      things at the back are the same size as things at the front.
- [ ] Cartoon colouring-book style: flat bright colours, black ink outlines, lighter tops
      and darker sides. Nothing tries to look like a photo.
- [ ] Sharp at full zoom on a phone: no blur, no flicker, no stripes where two faces
      overlap.
- [ ] Patterns on round things are painted on, not lumps: the globe's land, the
      football's patches, the apple's shine.
- [ ] Thin striped things (candy canes) have one outline round the whole thing, not a
      black line round every stripe.
- [ ] Characters are round and cute, with smooth curves.

### Busy and believable
- [ ] No large empty patches of floor, wall or surface. Gaps are filled with things that
      belong there.
- [ ] Desks, shelves and tables carry personal and everyday details. No obvious copy-paste
      repeats side by side.
- [ ] Floors have some litter and mess, so a lone odd object is not a giveaway.
- [ ] Every room or area reads as what it is (kitchen, ward, aisle, playground...).
- [ ] Each level's floor plan is a different shape from the others.

### Nothing inside anything else (automatic check: `audit`)
- [ ] No person standing inside furniture, a wall, a slide, a counter or another person.
- [ ] No furniture poking through other furniture or through a wall.
- [ ] Doors, lids and awnings open outwards, not into their own model.
- [ ] People sit on seats, beds or swings, not in mid-air beside them.
- [ ] Skaters, swimmers and the like stand on their ice or water, not pushed off it.

### Nothing floating (automatic check: `auditFloat`)
- [ ] Everything not on a wall stands on a floor or a surface.
- [ ] Wall things (cabinets, signs, air-con units, pictures) are on a wall.

### The things to find
- [ ] Each level has 8 sets: 20, 20, 20, 20, 20, 15, 12 and 10 (137 in all). No set
      smaller than 10.
- [ ] All 137 are hidden in every layout (135 at worst; the game then quietly needs fewer).
- [ ] No look-alikes: nothing in the scenery could be mistaken for a thing to find.
      Displays and shelves never stock a type that is being searched for.
- [ ] Characters do not wear glasses in levels where glasses are things to find.
- [ ] Every one is in a sensible place: on a surface it would be left on, hanging from a
      hook, rail or tree, tucked into a bag, pot, cushion or basket, or held by someone.
      Small things are never just lying on the floor; only big things (large toys) are.
- [ ] Sizes vary where it makes sense (teddies, toys, balls), not where it does not.
- [ ] Never two of the same type on one surface (floors excepted). Car roofs hold one
      thing at most.
- [ ] At least half of each one shows (held ones: 60%). None hidden completely behind
      something.
- [ ] Colours stand out from where they sit: no white on white, no dark on dark.
- [ ] People holding things hold them naturally (no scissors held up, nothing through a
      paw).

### Playing
- [ ] Only 3 sets on the list at a time. A finished set sets off fireworks without pausing
      play, and the next set takes its place.
- [ ] A found object flies down into its counter and disappears from the picture.
- [ ] Tapping an object from a later set gives a friendly "not yet" note and no penalty.
- [ ] A wrong tap adds 5 seconds. When zoomed out, a tap has to land almost exactly on an
      object.
- [ ] Counter icons are big and clear. Tapping one shows that object up close, in its
      colours.
- [ ] Hints: 3 to start. A hint flies to an object and circles it. When they run out, a "+"
      offers 3 more for watching an ad (a 5-second placeholder for now), and the timer stops
      meanwhile.
- [ ] The picture is never hidden behind the top bar or the counters.
- [ ] Pinch, drag and the + / − / fit buttons work on a phone. Wheel, drag and the H and Esc
      keys work on a computer.
- [ ] Results screen: stars, time and best time.
- [ ] Level select shows every level with its picture and progress.

### Testers' progress
- [ ] Any change that moves things in a level (even a changed model, since models share
      the level's random numbers) bumps that level's `version`.
- [ ] After a version bump, a saved game keeps its time, hints and found count for each
      type, and that many are marked found in the new picture.
- [ ] Nobody's saved progress or best times are lost.

### Deploy
- [ ] `node tools/stamp.mjs` before committing, so browsers never mix old and new files.
- [ ] Push to `main`, then check the Pages build finished and the live site loads with no
      console errors.
- [ ] Remember that the site can take up to 10 minutes to reach everyone.

## Each level

### Santa's Workshop
Find: candy canes, bells, gingerbread, cocoa mugs, toy snowmen, toy drums, rubber ducks,
jack-in-the-boxes.
- [ ] Staircase-shaped log building, snowy yard; bakery, toy plaza with the giant tree and
      train, wrapping line, playroom.
- [ ] Bells and candy canes hang on the trees; toys peek out of sacks and toy chests.
- [ ] Elves eat gingerbread, drum, carry toys, decorate from ladders. Snowball fight
      outside.
- [ ] Skaters are on the frozen pond, apart from each other.
- [ ] No giant candy canes lying on the floor.
- Known and intended: presents, Santa's sack, nutcrackers and the toy train round the
  tree; Santa in his chair.

### Busy Office
Find: mugs, staplers, pens, keyboards, scissors, puzzle cubes, rubber ducks, lava lamps.
- [ ] Lifts, reception, kitchen, meeting room, manager's office, lounge, desk pods.
- [ ] Mugs on the hooks over the sink, scissors in the stationery cupboard door.
- [ ] Keyboards sit in front of monitors.
- [ ] No white pens or mugs; no pale keyboards on white desks.
- [ ] Nobody holds scissors.
- Known and intended: bags and backpacks tucked under desks.

### Supermarket
Find: car keys, wallets, sunglasses, phones, toy cars, teddies, umbrellas, price guns.
- [ ] Stock runs several rows deep on the shelves; each aisle is a department.
- [ ] Curved cars in the car park; no car parked in the trolley bay.
- [ ] No-one wears glasses; no dark wallets, phones or umbrellas on dark checkout belts.
- [ ] Keys near tills, the service desk, the café and on car roofs (one per roof).
- Known and intended: cashiers sitting at the checkouts.

### School
Find: apples, lunchboxes, footballs, globes, trophies, paint pots, alarm clocks,
microscopes.
- [ ] L-shaped school round a playground: court, climbing frame and slide, swings,
      sandpit, sports shed.
- [ ] No child standing on or in the slide.
- [ ] Globes, footballs and apples are round with painted-on patterns; apples have a stalk
      and leaf.
- [ ] Lunchboxes hang among the bags; kids hold apples, balls, lunchboxes, trophies.
- [ ] No dark microscopes on the black lab benches.
- Known and intended: kids sitting on the swings.

### Hospital
Find: stethoscopes, clipboards, flowers, teddies, pill bottles, balloons, grapes,
get-well cards.
- [ ] Round reception in the atrium, wards, nursery, X-ray, theatre, helipad.
- [ ] Clipboards on bed ends, balloons tied to bed rails, teddies tucked in beside
      patients, stethoscopes on coat stands.
- [ ] No dark stethoscopes, wooden clipboards or white cards.
- Known and intended: the two nurses inside the round reception desk.

### Apartments
Find: remotes, slippers, toothbrushes, game controllers, balls of wool, reading glasses,
odd socks, car keys.
- [ ] Stepped block of flats with the roofs off, three storeys, a courtyard pool.
- [ ] Each flat has its own tenant theme.
- [ ] Remotes down the side of sofa cushions, socks on airers and in laundry baskets, keys
      on hooks by the doors, wool in knitting baskets.
- [ ] Nobody wears glasses; no brown or grey slippers on wooden floors.
- [ ] The gamer's desk never lands on other furniture.

## Zoom Journey (`js/zoom.js`, `js/zoom-core.js`, `js/zoom/*.js`)

A separate mode from the title screen ("Zoom Journey"): 13 stages, each one inside the last.
Galaxy → Planet → Country → State → County → City → Street → House & yard → Person →
Cell → Molecule → Atom → Quantum.
- **Size:** each stage is as big as a building level: **8 sets (20, 20, 20, 20, 20, 15, 12,
  10 = 137)**, 3 on the counter bar at a time, and about the same weight.
- **Sections:** instead of rooms, each stage has sections, and the things to find are shared
  out between them.
- **Stage files:** each stage lives in `js/zoom/<stage>.js` and exports `STAGE` (null until
  it's built; the journey runs as far as the first null).
- **The contract:** it's at the top of `js/zoom-core.js`. A stage's scene must give `globeR`
  (the round area in its middle that the last stage's home grows into) and `home {u, v, r}`
  (the place the next stage is inside; Quantum has none).
- **Model names:** prefixed by stage (`cn_`, `sa_`, `co_`, `mp_` for the map scenery, `ci_`,
  `st_`, `ho_`, `pe_`, `ce_`, `mo_`, `at_`, `qu_`). `def()` warns in the console if a name is
  used twice.

**Free travel**
- **Opening the next stage:** finishing **3 sets** of a stage opens the next one. A toast
  says so, and a glowing dashed ring with a "Zoom in: …" label marks the way in.
- **Going in:** zooming right into the ring (the ring a good size on screen, or at full zoom
  with the zoom aimed at it) dives in.
- **Going out:** zooming out past the whole picture (a firm pinch or a few wheel clicks at
  full view) pulls back out to the last stage.
- **Buttons:** the purple down and up buttons under the zoom buttons do the same.
- **Progress:** each stage keeps its own progress, time and stars. Hints are shared by the
  whole journey.
- **Going back:** the stage just left stays built (hidden), so going back is quick.
- **Finishing a stage** shows its stars, then dives on into the next unfinished stage. When
  every stage is done, the journey screen shows them all.

Check after any change to a zoom stage:

- [ ] Run each stage on a few seeds:
  - `fap.zoom.buildDef(fap.zoom.all.find(s => s.id === 'zoom-…'), seed)` builds one.
  - Each must place all **137** things to find, and every one must have pixels showing.
  - Adapt `A.auditZoom(fap)` (`const A = await import('/tools/audit.js')`), or see the loop
    used for the map stages: for each target, zoom to it, render, and `gl.pick` its ids.
- [ ] Every section has some things to find and is busy all over, with no big bare patches.
- [ ] Nothing crosses out of its section. Scenery and targets are put with `sec`, which
  checks the corners of their picture box.
- [ ] **Dives:**
  - Galaxy → Planet must land seamlessly: the home planet and the globe come from the same
    `planetPlan(seed)`.
  - Country → State → County must also land seamlessly: one `mapPlan(seed)` in country
    coordinates, scaled up for each level, so the coast, borders, rivers, roads and region
    colours are the same.
  - The other dives cross-fade from the home thing into the next picture.
- [ ] **Nothing covers a home** (the thing the next stage is inside): no moon, planet, cloud or
  ship in front of it.
  - The galaxy's home planet claims its space and a no-go circle the moment its spot is chosen
    (`placeHome`, `st.clearAt`).
  - The planet's and maps' clouds keep off the home.
  - Check with `A.homeSheet(fap, [seeds…])`: it draws a close-up of every stage's home on
    each seed, side by side. Then `A.homeSheet(null)`.
- [ ] **Zooming out** lands back on the home thing at the size it was shown, then pulls back
  to the whole picture.
- [ ] **Free travel:**
  - Find 3 sets, and the ring and the down button appear.
  - Zoom into the ring, and the next stage opens (with its intro the first time).
  - Zoom out, and you come back with the found count kept.
  - Go back in, and it's quick (the kept scene).
- [ ] A stage's scenery never looks like its own things to find (see each stage below).
- [ ] Weight: about 1.3–2.0 M triangles each, built in 0.8–2.2 s on the dev PC.
- [ ] Glow parts (`b.glow()`) have no ink outline. Use them only for soft or tiny things,
  never for anything to find.
- [ ] **Save and resume:**
  - `zoom.save` (format 3) holds `seed`, `cur`, `open`, `hints`, `states[i]` (each stage's
    progress, like a saved game, or `done`) and `results`.
  - Older one-stage-at-a-time saves are converted: the stages before are done, and the
    current one keeps its progress.
  - A stage whose `version` changed restores counts by type.
- [ ] **Best times:** each stage has its own (`best.<id>`, stored with the stage `version`;
  older times are ignored), shown on the journey screen. Locked stages show a padlock.

### The Galaxy (stage 1)
Find: rockets, aliens, flying saucers, astronauts, satellites, then moon buggies (15), robots (12), space dogs (10).
Sections (16): the bright core; an inner ring of 4 and an outer ring of 7 curved arms, each a themed cluster with its own colour (Sunny System with the home planet, Ice Moons, Fire Cluster, Candy Nebula, Ringed Giants, Asteroid Mines, Space Port, Star Nursery, Black Hole, Alien World, Comet Belt); and the 4 dark corners of deep space. Lanes of starlight run between them. The home system is always in the inner ring.
Signature: smiling suns with orbit lines and planets of every kind, moons, asteroid belts and fields, nebulae, ring nebulae, pulsars, a supernova, constellations, comets, a black hole with junk swirling in, faraway galaxies, space stations, freighters, buses, taxis, a fuel station, cafés on rocks, signposts, buoys, junk, floating sweets in the Candy Nebula and lost things floating by.
Where things hide: satellites and saucers near planets, astronauts near ships, aliens and buggies standing on rocks and moons (a standing thing has its own collision ball above the rock), robots and space dogs near ships or on rocks, rockets anywhere. The things to find are placed before the dense fill, which then packs in round them without covering them.

### The Planet (stage 2)
Find: hot-air balloons, castles, whales, windmills, lighthouses, then submarines (15), steam trains (12), dinosaurs (10).
Sections: about 20 countries on 6 continents facing the viewer (one in the middle). Each country has its own colour (neighbours never share one), an ink outline round its coast and straight borders (`landMeshes` cuts the land caps along the lines halfway between country middles), and a capital city with its flag. The seas between are the other sections.
Signature: forests, farms, villages, hills, mountains, volcanoes (some out at sea), lakes, pyramids, oases, deserts, an ice cap, islands with palms; boats, ships, turtles, octopuses; clouds, planes and birds above; a moon, satellites and a station in space.
Where things hide: land things (castles, windmills, trains, dinosaurs, lighthouses on coasts, most balloons) go to each country in turn; whales and submarines out at sea.

### The map stages: Country, State, County (`js/zoom/maps.js`, `kit-maps.js`)
**One plan for all three:** `mapPlan(seed)`, in the Country picture's coordinates.
- **The coast:** a smooth wobbly blob for the coast, re-sampled finely at deeper levels so it
  never looks jagged.
- **Neighbours:** 2–3 neighbouring countries at the edges.
- **States:** 12 states, made by splitting the land between well spread points (straight
  borders).
- **Counties and parishes:** 10 counties in the middle state, and 9 parishes in the middle
  county.
- **Rivers, roads and colours:** rivers run to the sea, and roads link the capitals, then
  the county towns, then the village's lanes. Region colours are shades of the country's own
  colour (from the planet), and every region keeps its colour in every picture.

Each picture shows its own region in bright colours, and everything round it faded. The
things to find go only in its own region's sections.

- [ ] **Sections:** come from a 3-unit grid (`st.sec`) with the distance to the nearest
  border. Sea is section 20, neighbours 21+, other states 30+, other counties 50+.
- [ ] **Ground cover:** lakes, ponds, fields, orchards, vineyards and paddocks keep things
  off them. Things that belong there pass `cover: true`: boats and canoes on water, animals
  in paddocks, tractors, scarecrows and pumpkins in fields.
- [ ] **Fields:** they also keep off roads and rivers (`clear`).
- [ ] **Roads:** no field crosses a road. Cars and lorries drive along the roads (`traffic`),
  never in the grass.

**Country**
- **Find:** helicopters, tents, deer, camper vans, gold statues, then racing cars (15),
  treasure chests (12), dragons (10).
- **Sections:** 12 states, each a kind of land (mountain, forest, farm, lakes, hills, metro,
  wine, orchard, marsh, desert, snow), each with a capital and its flag.
- **Signature:** planet land models drawn bigger, the sea with boats and islands, and clouds
  drifting over.
- **No look-alikes in the scenery:** no helicopters, tents, deer, vans, statues, race cars,
  chests or dragons.

**State**
- **Find:** canoes, tractors, scarecrows, wind turbines, bears, then fire engines (15),
  blimps (12), bigfoots (10).
- **Sections:** 10 counties, each with a county town (church, shops, cottages) and themed
  features: quarries, campfires, piers, barns, silos, fields, orchards, vineyards, sports
  grounds, stations, factories.
- **Lakes:** every county has at least one or two, for the canoes.
- **No look-alikes in the scenery:** no tractors, turbines, scarecrows, bears, canoes, fire
  engines or blimps.

**County**
- **Find:** pigs, horses, ducks, beehives, pumpkins, then goats (15), owls (12), foxes (10).
- **Sections:** 9 parishes:
  - fields: a patchwork on a turned grid, with hedges
  - farmyard: farmhouse, barn, silos, haybales, chickens, logs, well, lorry
  - paddocks, with cows and sheep
  - orchard, vines, woods (campfires, logs), pond, park (sports ground, station)
  - the village in the middle: church, shops, cottages and well. It's the home, leading on
    into the City.
- **Duck ponds:** two in most parishes. Ducks swim on them or waddle on the banks.
- **No look-alikes in the scenery:** no pigs, horses, ducks, beehives, pumpkins, goats, owls
  or foxes.

### City (`js/zoom/city.js`, `kit-city.js`)
Built on the building-level World (1 m = 15 units, `inkK` 0.15, `zMax` 8).
- **Find:** taxis, ice-cream vans, fire engines, helicopters, hot dog carts, then diggers
  (15), cement mixers (12), airships (10).
- **Sections:** about 25 city blocks, each one themed:
  - towers, shops, flats, the home street (the way on)
  - market square, old town with church, park with pond
  - school, hospital, station, fire station, building sites
  - harbour, stadium, fair, car park
- **Signature:** a road grid with traffic, a river with bridges and boats, a railway with
  level crossings, trains and trams, and roadworks.
- **No look-alikes in the scenery:** no yellow cars, helicopters or other target vehicles.
- **Camera depth:** the camera's depth range in `gl.js` is about 6 200 units, so the floor
  is shifted (`F0`) to fit it.

### Street (`js/zoom/street.js`)
- **Find:** garden gnomes, cats, skateboards, watering cans, birdhouses, then rubber boots
  (15), kites (12), kids' bikes (10).
- **Sections:** about 13: each house lot (house, driveway and garage, letterbox, front
  garden, and a deep back garden with five different big things), the road, both
  footpaths, a corner shop and a playground.
- **The home:** the back-row house nearest the middle.
- **No look-alikes in the scenery:** neighbours are never cats.

### House & yard (`js/zoom/house.js`, `kit-house.js`)
- **Find:** garden gnomes, snails, dog bones, gumboots, kites, then sun hats (15), yo-yos
  (12), torches (10).
- **Sections:** a doll's-house cutaway of 8 rooms, plus the garden:
  - patio and back lawn
  - pool, trampoline, cubby, swings and sandpit
  - veggie garden with shed, chicken coop
  - driveway and front garden
- **The home:** the family member on the picnic rug. The Person stage is the same critter
  (same seeded species, fur, shirt and print).

### Person (`js/zoom/person.js`)
- **Find:** ants, ladybirds, bees, butterflies, caterpillars, then fleas (15, only in the
  fur), star stickers (12), marbles (10).
- **Sections:** head, each arm, tummy, each leg, both halves of the rug, the grass above and
  below, and the plates.
- **The home:** a sticking plaster on the shin.
- **No look-alikes in the scenery:** no insects, red dotted things or round drops. Badges are
  never stars.

### Cell (`js/zoom/cell.js`, `kit-cell.js`)
- **Find:** viruses, antibodies, ATP batteries, bacteria, motor proteins (carrying parcels
  along the highways), then chomping enzymes (15), phages (12), water bears (10).
- **Sections:** 13:
  - the nucleus (with the home: a glowing DNA strand)
  - 8 districts: power plants (mitochondria), protein factory (rough ER), post office
    (Golgi), recycling, water tanks, fat works, scaffolding, control tower
  - 4 outside corners
- **Where things hide:** each type only where it makes sense. Phages and water bears are
  outside only; ATP is near mitochondria.

### Molecule (`js/zoom/molecule.js`)
- **Find:** water, CO2, benzene rings, salt crystals, ammonia, then sulfur crowns (15),
  buckyballs (12), ferrocene sandwiches (10).
- **Sections:** 10:
  - 4 stretches along a diagonal ball-and-stick DNA helix
  - 6 side patches: salty lake, protein forest, lipid shore, bubbles, bead chains, sparks
- **The home:** a big glowing carbon atom with a face.
- **No look-alikes in the scenery:** no hexagon rings, lattices, cages, three-atom rods or
  yellow rings.

### Atom (`js/zoom/atom.js`, `kit-atom.js`)
- **Find:** electrons (riding the orbits), photons, magnets, lightning bolts, light bulbs,
  then tiny atoms (15), element tiles (12), radiation signs (10).
- **Sections:** 8 electron-shell sections (1 + 3 + 4), plus 4 corner labs: light, magnets,
  sparks, gold foil.
- **The home:** the nucleus of smiling protons and neutrons, kept clear.

### Quantum (`js/zoom/quantum.js`)
- **Find:** quarks, cats in boxes, dice, gluon springs, ghost particles, then question
  marks (15), Higgs crowns (12), wormholes (10).
- **Sections:** a middle bubble with a glowing "you are here" star, and 11 foam cells:
  waves, probability clouds, warped space, chance casino, string orchestra, soft clocks,
  spinning tops, entangled pairs, tunnelling walls, beam splitters, maths symbols.
- **The end:** it's the last stage, so there's no home.

## Fixed layouts, the level editor and offline play (`js/layout.js`, `js/editor.js`, `sw.js`)

**Fixed layouts**
- Every level and zoom stage is a fixed layout in `layouts/<id>.json`, the same picture for
  every player.
- What a layout holds:
  - every model as name, colour seed, options and matrix
  - hand-built pieces as their parts
  - the things to find
- The zoom stages share seed 17, so the dives still line up.
- **Making layouts again from the generators:** run `node tools/devserver.mjs` (launch entry
  "find-a-pic-layout", port 5182), then in the page call `LM.recordLevel(...)` and POST the
  result to `/save?path=layouts/<id>.json`.
- **Warning:** this replaces any hand edits in that level.
- After a generator change, re-record only the levels it affects, and only if they haven't
  been hand-edited.

**Level editor**
- **Switching it on:** open the game once with `?edit` (this device only). A pink "Level
  editor" button then appears on the title screen.
- **Selecting and moving:** tap to select (things to find first). Drag the selection to move
  it across the floor.
- **Buttons:** turn, resize, raise or lower, copy, delete, undo.
- **Adding:** "Add" lists every model; "Things to find" adds a target and shows how visible it
  is (it needs 50%+).
- **Saving:** changes save to IndexedDB on the device straight away, and work offline.
- **Publishing:** Publish makes one GitHub commit (with the user's own token, entered in the
  editor's Settings) of every edited layout, plus `requests/model-requests.json` (the "Ask
  Claude" queue).
- **Pull first:** after a phone publish, run `git pull` before working here.
- **Model requests:** check `requests/model-requests.json` for requests not yet built.

**Offline**
- `sw.js` keeps every file on the device. `stamp.mjs` writes its file list and version.
- Layouts load fresh when online (so publishes show up) and from the saved copy offline.
- The game can be installed as an app (`manifest.webmanifest`).

**Check**
- [ ] Every layout replays with its things to find (`replayLayout`).
- [ ] Editor:
  - Select, drag, turn and resize; delete and undo.
  - Add a model and a target.
  - Test play shows the changes.
  - A reload keeps them.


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

## Zoom Journey (`js/zoom.js`, `js/kit-space.js`, `js/kit-planet.js`)

A separate mode from the title screen ("Zoom Journey"). Each stage is as big as a building
level: **8 sets (20, 20, 20, 20, 20, 15, 12, 10 = 137)**, 3 on the counter bar at a time, the
same zoom depth (`zMax` = 14 / 0.3, because zoom models are drawn at 0.3 of the building
units, so `inkK` = 0.3) and about the same weight. Instead of rooms, each stage has
**sections**, and the things to find are shared out between them. Finishing a stage shows its
stars, pulls back to the whole picture, then dives into a planet of it, which becomes the next
stage.

Check after any change to a zoom stage:

- [ ] Run each stage on a few seeds: `fap.zoom.build(0, seed)` (galaxy) and `fap.zoom.build(1, seed)` (planet). Each must place all **137** things to find, and every one must have pixels showing (`A.auditZoom(fap)` after `const A = await import('/tools/audit.js')`).
- [ ] Every section has some things to find (they are dealt out to the sections in turn) and is busy all over, with no big bare patches.
- [ ] Nothing crosses out of its section: galaxy scenery and targets are put with `sec`, which checks the corners of their picture box.
- [ ] The dive lands seamlessly: the galaxy's home planet and stage 2's globe come from the same `planetPlan(seed)`, so countries, ice and the glow ring must match in size and place at the moment of the swap. Anything that changes the globe's drawing (`drawGlobe`, `landMeshes`) changes both.
- [ ] Nothing in the galaxy covers the home planet (it has a no-go circle). Nothing is placed in front of it.
- [ ] Space scenery never looks like a galaxy target: no other rockets, space-suited figures or animals, saucers, solar panels, green blobby creatures, wheeled buggies or boxy robots (no toy cars, teddies or jack-in-boxes in the lost things).
- [ ] Planet scenery never looks like a planet target: no towers with stripes (lighthouses), no turreted buildings (castles), no sails on posts or wind turbines (windmills), no balloons, no dolphins or whale-like shapes, no submarines, trains or long-necked animals.
- [ ] Upright things on the globe stand up towards the viewer (the `stand` tilt in `surfaceM`), so the front of the globe is never seen straight from above. Broad features (mountains, forests, farms, towns) lie flat.
- [ ] The ice cap stays mostly white at full view (light density there), and waves do not speckle the sea grey.
- [ ] Weight: about 1.6 M triangles each (building levels 1.7–2.0 M); galaxy builds in about 1 s, planet about 2 s.
- [ ] Glow parts (`b.glow()`): tiny stars, nebulae, orbit lines, comet tails, waves and the galaxy core have no ink outline. Use it only for soft or tiny things, never for anything to find.
- [ ] Save and resume: `zoom.save` holds the journey seed, stage, results and the stage's progress. A save from an older stage `version` restores counts by type. Leaving during the dive resumes at the start of the next stage.
- [ ] Each stage has its own best time (`best.zoom-galaxy`, `best.zoom-planet`, stored with the stage `version`; times from an older version are ignored) and stars; the journey screen shows them, and "Coming next" lists the stages still to make.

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

# Find-a-Pic

A hidden-object game. You get one giant colouring-book picture, and you zoom deep into it to find the hidden objects.

**Play:** https://peterg76123.github.io/find-a-pic/

- Every picture is a real 3D scene built in code from simple shapes (`js/kit.js`) and drawn with WebGL in a cartoon colouring-book style: flat colours with ink outlines. The camera has no perspective (isometric style), so things at the back are the same size as things at the front. The picture is redrawn at screen resolution every frame, so it stays sharp at any zoom.
- The objects you search for are built and drawn exactly like the furniture around them, so they sit properly in the scene: a keyboard can be half hidden behind a monitor. Every hidden object is checked to be at least half visible.
- Find an object and it lifts out of the picture and flies down into its counter.
- Each picture has **8 sets** of things to find, 3 on your list at a time. Finish a set (with fireworks) and the next one takes its place. The first 5 sets have 20 each, then 15, 12 and 10. Tapping something from a later set costs nothing, but it doesn't count yet.
- **Santa's Workshop**: the Great Hall with the big tree and fireplace, a gingerbread bakery, the post room, Santa's office, the toy workshop, a paint and test room, the reindeer stable and the sleigh loading bay, full of elves. Find candy canes, bells, gingerbread, cocoa mugs, snowmen, drums, rubber ducks and jack-in-the-boxes.
- **Supermarket**: one wide open hall with long shelf aisles, fridges and a deli along the back, a bakery corner, fruit and veg, chest freezers, a line of checkouts, the entrance and café, and the car park outside. Find the things shoppers lose: car keys, wallets, sunglasses, phones, toy cars, teddies, umbrellas, and the staff's price guns. Things come in different sizes (a giant teddy stands on the floor), hang from hooks and trolleys, peek out of bags, sit in gaps between products, or are held by shoppers, kids and staff.
- **School**: an L-shaped school round a big playground: the canteen, art room, a classroom and the science lab along one side, the library, another classroom and the music room along the other, a covered verandah, and outside a basketball court, climbing frame, swings, sandpit, hopscotch, a grass field and picnic tables. Find apples, lunchboxes, footballs, globes, trophies, paint pots, alarm clocks and microscopes.
- **Hospital**: a square hospital with a round reception in a big atrium, waiting areas, consultation desks, three wards, the baby nursery, pharmacy, X-ray, an operating theatre and the staff room; outside, the ambulance bay and a helicopter on the helipad. Find stethoscopes, clipboards, flower vases, teddies, pill bottles, balloons, grapes and get-well cards.
- **Apartments**: a stepped apartment block with the roofs off: three storeys of flats stepping back like terraces, each flat with a bathroom, kitchen and bedroom and its own tenant (cat lover, gamer, family, plant lover, musician, bookworm, artist, fitness fan, baker, retired couple, student), and a courtyard with a pool. Find TV remotes, slippers, toothbrushes, game controllers, balls of wool, reading glasses, odd socks and keys.
- **Busy Office**: a whole office floor with lifts, a reception desk, corridors, a kitchen, a meeting room, the manager's office, desk pods, a copy room and a lounge, packed with furniture and lots of cute animal office workers. Find mugs, staplers, pens, keyboards, scissors, puzzle cubes, rubber ducks and lava lamps.
- Every desk has its owner's things on it: photo frames with different pictures, holiday souvenirs (Eiffel tower, snow globe, windmill, lucky cat, palm island), fish tanks, vases of flowers, bonsai, toys, lunch and more. Nothing in the clutter looks like one of the objects to find (no pencils, markers, cups or pen pots).
- The objects to find only sit where they belong: keyboards in front of monitors, mugs on desks, counters and tables, pens and staplers on desks, reception and filing cabinets. Never on the floor.
- Rooms are furnished by hand, then every leftover patch of floor is filled with arranged groups (sofa sets on rugs, café tables, plant corners, print stations, storage corners) and then with single props, each capped so nothing repeats too often.
- The objects are placed in different spots every game: mostly on desks, the rest spread over other likely spots, and some held by workers using them (mugs, pens, staplers, keyboards). Wrong taps cost +5 s, and you get 3 hints; when they run out you can watch an ad for 3 more (a placeholder for now).
- Tap a counter at the bottom to see that object up close, in a few of its colours.
- Works on phones (pinch to zoom, drag to move) and desktop (mouse wheel, drag, + / − / 0, arrow keys, H for a hint, Esc to pause).
- Progress saves automatically, and best times are kept on the device. Saves survive changes to the picture: if a level's `version` has gone up, the game keeps the time, hints and how many of each object were found.

## Run locally

It's a plain static site with no build step (Three.js is included in `vendor/`):

```
npx serve -p 5180
```

(or any static file server), then open http://localhost:5180. In the browser console, `fap.rebuild(seed)` redraws the picture with another layout.

## Code layout

| File | Purpose |
| --- | --- |
| `js/gl.js` | WebGL renderer: toon colours, ink outlines, tap picking, visibility checks, snapshots |
| `js/kit.js` | Shape builder, the hidden objects, basic clutter, furniture and walls |
| `js/kit-decor.js` | Desk knick-knacks, souvenirs, kitchen, shelf and table things |
| `js/kit-furn.js` | More furniture (comms racks, lockers, supply shelves, plants, bikes ...) and wall decorations |
| `js/kit-critters.js` | The animal office workers |
| `js/kit-groups.js` | Arranged furniture groups used to fill rooms |
| `js/world.js` | Builds a level: placing models, filling rooms, surfaces and clutter, hiding the objects fairly |
| `js/levels/office.js` | Busy Office floor plan and furniture |
| `js/view.js` | Camera, touch and mouse input, effects (hints, misses, objects flying to their counter) |
| `js/main.js` | Menus, HUD, game rules (sets on the list, hints), saving |
| `js/kit-xmas.js` | Santa's Workshop: objects to find, toys, bakery, sleigh, reindeer, tree, fireplace |
| `js/levels/xmas.js` | Santa's Workshop floor plan |
| `js/kit-shop.js`, `js/levels/shop.js` | Supermarket models and floor plan |
| `js/kit-school.js`, `js/levels/school.js` | School models and floor plan |
| `js/kit-hospital.js`, `js/levels/hospital.js` | Hospital models and floor plan |
| `js/kit-home.js`, `js/levels/apartments.js` | Apartments models and floor plan (floors, walls and the room filler work on upper storeys) |
| `tools/stamp.mjs` | Run before each deploy: writes content hashes for every script into `index.html`, so browsers never mix old and new files |
| `js/audio.js` | Synthesised sound effects |

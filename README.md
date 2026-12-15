# Find-a-Pic

A hidden-object game. You get one giant colouring-book picture, and you zoom deep into it to find the hidden objects.

**Play:** https://peterg76123.github.io/find-a-pic/

- Every picture is a real 3D scene built in code from simple shapes (`js/kit.js`) and drawn with WebGL in a cartoon colouring-book style: flat colours with ink outlines. The camera has no perspective (isometric style), so things at the back are the same size as things at the front. The picture is redrawn at screen resolution every frame, so it stays sharp at any zoom.
- The objects you search for are built and drawn exactly like the furniture around them, so they sit properly in the scene: a keyboard can be half hidden behind a monitor. Every hidden object is checked to be at least half visible.
- Find an object and it lifts out of the picture and flies down into its counter.
- Level 1, **Busy Office**: a whole office floor with lifts, a reception desk, corridors, a kitchen, a meeting room, the manager's office, desk pods, a copy room and a lounge, full of animal office workers. Find 20 each of staplers, pens, keyboards, scissors and mugs (100 total). They sit among look-alike clutter such as pencils, tape dispensers, calculators and paper cups.
- The objects are placed in different spots every game. Wrong taps cost +5 s, and you get 3 hints.
- Works on phones (pinch to zoom, drag to move) and desktop (mouse wheel, drag, + / − / 0, arrow keys, H for a hint, Esc to pause).
- Progress saves automatically, and best times are kept on the device.

## Run locally

It's a plain static site with no build step (Three.js is included in `vendor/`):

```
python -m http.server 5180
```

Then open http://localhost:5180.

## Code layout

| File | Purpose |
| --- | --- |
| `js/gl.js` | WebGL renderer: toon colours, ink outlines, tap picking, visibility checks, snapshots |
| `js/kit.js` | Every 3D model (hidden objects, look-alikes, furniture, walls, animal workers) |
| `js/world.js` | Builds a level: placing models, surfaces, clutter, and hiding the objects fairly |
| `js/levels/office.js` | Busy Office floor plan and furniture |
| `js/view.js` | Camera, touch and mouse input, effects (hints, misses, objects flying to their counter) |
| `js/main.js` | Menus, HUD, game rules, hints, saving |
| `js/audio.js` | Synthesised sound effects |

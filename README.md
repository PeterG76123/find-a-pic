# Find-a-Pic

A hidden-object game. You get one giant colouring-book picture, and you zoom deep into it to find the hidden objects.

**Play:** https://peterg76123.github.io/find-a-pic/

- Every picture and object is drawn as vector art in code (`js/art.js`), so the picture stays sharp at any zoom, and the objects you search for match the scene's style.
- Level 1, **Busy Office**: a packed open-plan office seen from above, full of desks, animal office workers and clutter, drawn in a busy hidden-picture style. Find 20 each of staplers, pens, keyboards, scissors and mugs (100 total). They sit among look-alike clutter such as pencils, tape dispensers, calculators and paper cups.
- The objects are placed in different spots every game. Wrong taps cost +5 s, and you get 3 hints.
- Works on phones (pinch to zoom, drag to move) and desktop (mouse wheel, drag, + / − / 0, arrow keys, H for a hint, Esc to pause).
- Progress saves automatically, and best times are kept on the device.

## Run locally

It's a plain static site with no build step:

```
python -m http.server 5180
```

Then open http://localhost:5180.

## Code layout

| File | Purpose |
| --- | --- |
| `js/art.js` | Drawing helpers and every object's vector art |
| `js/scene.js` | Scene items, surfaces, and random placement of the hidden objects |
| `js/levels/office.js` | Busy Office layout and props |
| `js/view.js` | Camera, renderer (bitmap when zoomed out, vectors when zoomed in), touch and mouse input |
| `js/main.js` | Menus, HUD, game rules, hints, saving |
| `js/audio.js` | Synthesised sound effects |

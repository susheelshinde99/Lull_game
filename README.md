# LULL

A silhouette puzzle-platformer in twelve chapters. Everything is made in code: the drawings, the animation, the lighting, the music and the sound. There are no asset files and no build step.

**Play:** open `index.html` in a desktop or mobile browser with WebGL.

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Walk | ← → or A D | stick | slide left thumb |
| Jump, climb | ↑, W, space | A | jump |
| Take hold, levers, wheels | E or shift | X | grab |
| Hum | Q or F | B | hum |
| Pause / last checkpoint | Esc / R | Start | pause button |

Progress saves at every checkpoint. If you stay stuck for about a minute, the mote drifts to whatever you should look at.

## Where things are

- `js/world.js` physics and the child's controller · `js/ents.js` everything that moves · `js/rig.js` skeletal animation, ragdoll, scarf
- `js/level.js` the level-building language · `js/ch1.js`–`ch4.js`, `js/extra.js` the chapters
- `js/art.js` silhouettes and chapter palettes · `js/render.js` WebGL lighting, fog, water, grain
- `js/audio.js` generative score and foley · `js/story.js` the shadow-plays · `js/main.js` camera, input, menus, cutscenes

## Tests

Every puzzle carries a solver that plays it with button presses only.

- `node test/play.js` plays all chapters and prints times. Add chapter numbers to limit it, `-v` for each puzzle.
- `node test/play.js -iso` starts each puzzle from a fresh load, as Continue does. `-die` dies halfway through each one, then solves it.
- `node test/e2e.js 1 3` plays chapters 1–3 in a real browser page, menus and cutscenes included (needs Playwright).

---
name: fanoos-glow-line
description: Make Rawi's @fanoos.qasas reels in the dark glowing-line style - simple faceless shapes, one lit contour that turns from blue to gold, and one slow unbroken camera glide at 60 fps.
---

# Fanoos Glow Line

Rawi's chosen direction (25 Dec 2026): close in spirit to midadstories.ar, with our own DNA. He asked for two things above all: **a much smoother camera** and **this dark, simple look**. Use this when he asks for a Fanoos reel in the new, dark, glowing or "midad" style, or says "3D style". Never copy that page's scenes, faces, logo or wording.

**Read `references/rules.md` first, every time.** Rawi's hard rules override everything here. (Where it says captions sit at the top, this style puts them under the floor line instead.)

## The look

1. **Near-black and empty.** Two or three big flat shapes. No outlines, no patterns, no clutter. If a detail does not carry the ayah, remove it.
2. **One glowing contour carries the shot.** `rimOf` lights only the edge that faces the light. The floor, walls and roofs are single wobbly glowing lines.
3. **Colour is the story.** Blue is sleep and night. Gold arrives with the fanoos and stays. Never red.
4. **The world is cut open,** like a drawing of a house sliced in half: earth below, room in the middle, sky above. The floor line stays at about y 1240 the whole time and the words sit in the dark earth under it (y 1392, English 1482).
5. **Our DNA:** the fanoos itself is the light source and is carried by him; faceless man with striped cap, short beard, cream robe, teal waistcoat with a thin gold edge; the sleeping cat; stars and lamps answering each other.
6. **A payoff on the ayah's own words.** Example: on «وإدبار النجوم» each star that leaves lights a room in the town.

## The camera: the most important part

- **One take, no cuts.** One world, one path. Move by gliding and zooming.
- Write few keys (one per idea) as `[time, world x, floor y on screen, log2 zoom]` and always read them through `glide(KEYS, t, 1.05)`. It averages the path over a bell curve, so speed never jumps and the camera never stops at a key. **Never ease between keys** (that is what made the first version lurch).
- Keep log2 zoom changes under about 0.45 a second, and avoid zooming in and out again quickly.
- The first key starts before 0 and the last ends after the film, so it is already moving on frame 1 and still moving at the end.
- Body movement goes through the same averaging (`bodyAt`), with a shorter bell.
- 60 frames a second. Nothing pops: every on/off is an `E(t, a, b)` fade of at least 0.4 s. When two layers must swap order, dissolve one order into the other.

## Workflow

1. `sh tools/setup.sh` once per session.
2. **Audio first:** checklist in `references/rules.md`; word timings into `words.js` (shape of `example/words.js`).
3. New folder with `words.js` and `scene.js`, starting from `example/scene.js` (At-Tur 48-49).
4. `sh tools/sheet.sh <dir> 0.03 1.4 …` and look. Also view two or three frames at full size: faults hide in the small sheet.
5. `sh tools/render.sh <dir>` in the background, then `sh tools/finish.sh <dir> <audio> <out.mp4>`.
6. `python3 tools/verify_audio.py …`, then scan frame-to-frame difference at 60 fps; any single spike is a pop to fix.
7. Cover: `NOSUB=1 sh tools/sheet.sh <dir> <t>`, then `python3 tools/cover.py <dir>/stills/c_<t>.jpg cover.jpg '<title without shadda>' '<سورة …>' 1450`. The strip fits in the dark earth, so it covers nothing.

## The kit

`engine/engine.js`: `glide`, `E`, `mx` (mix two hex colours), `curve` (smooth closed shape), `hullC` (limb from circles), `ik` (two-bone limb), `glowLine`, `rimOf`, `radial`, `captions`.
`example/scene.js`: `figure` (poses are rows in `BODY`: hip, torso angle, head, both feet, both hands; knees and elbows are solved), `quilt`, `cat`, `lantern`, `HS` + `WN` (town and its lamps), `SR` (stars), `lampHang` (where the fanoos is).

World units: his height is 640, the floor is y = 0, up is negative.

## Pitfalls

- Elbows and knees can poke through the quilt when he lies down: look at the closest frames.
- The face is a clean profile: nose and beard only, never an eye or a mouth.
- The nearest lamp must be the brightest thing when the camera is far away.
- Kneeling du'a is tested. Ruku and sujud are not: do not invent them without checking closely.
- Never use a grave, angels or anything after death, even though the reference page does.

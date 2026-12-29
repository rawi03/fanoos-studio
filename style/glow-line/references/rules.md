# Fanoos rules (set by Rawi; check every reel against all of them)

Page: Instagram **@fanoos.qasas**, display name «فانوس | قصص وعِبَر». Reels are made end to end in code and delivered as a video file, a cover and a caption. Publish only when Rawi asks.

## Hard rules

1. **Never cut the first or last letter of the audio.** It is Quran: everything must be there. Run the audio checklist below on every recording before building any scene.
2. **Nothing may resemble or stand for the Prophet ﷺ or Allah.** No figure, shadow, light, glow, beam or rings. When an ayah mentions either, show the human side only. Every light in a scene has an ordinary source (lantern, sun, moon, window, phone) and is not placed where it reads as a symbol. A bright arm or object coming straight down from the top of the frame reads as a beam: bring it in from the side instead. Do not put a bird or arc directly above a head (it reads as a halo).
3. **No depiction of the Day of Judgment or the Hereafter at all.** Everything happens on earth, in this life: no gathering, scale, fire, chains, pit, bridge, books of deeds, rising from graves, and no Paradise, even symbolically. The picture does not have to illustrate the ayah: when an ayah describes the Hereafter, show its lesson in a worldly scene (a prayer rug left rolled, a man choosing his company, wealth that fades, a grave visited by the living, a farmer trusting a harvest he cannot see yet). The ayah text on screen carries the literal meaning.
4. **No hellfire-style red backgrounds, in any reel.** No red or fiery skies, red plains, glowing red cracks, ember fields or red vignettes. Regret and warning use cold blue night, grey dusk, a dim room, a storm, deep shadow. Red only as a small object colour (rug pattern, the cover's red edge). Sunsets stay amber and gold.
5. **Faceless characters always.** Never depict prophets, angels, or Shaytan as a being. A human bad friend as a dark shape is fine. Companions only as shadow or symbol.
6. **A visual hook in the first half second**, then strong emphasis throughout (see "The standard").
7. **Sound.** Quran recitation reels: the recitation only, no hum, no sound effects, no music. Other reels: a soft hum that is silent under any Quran. Clean voices.
8. **Every reel ends with the «تابِعنا» end card** unless Rawi says otherwise for that reel. No silent version unless asked.
9. **Always a cover** in the page format (cream paper strip, red right edge, Amiri title, small subtitle under it). The picture must match the mood of the title: a title about a fault gets a sombre frame, not a happy one. Drop shadda and other marks from the cover title.
10. **Captions for posts:** short, simple, standard Arabic, ending with «تابِع فانوس 🏮 آياتٌ وقصصٌ تُرى كما تُسمع».
11. Nothing degrading on the mushaf: no cobwebs or dirt; light dust in the air around it is the limit.
12. Show prayer correctly or not at all. The figure has a tested kneeling du'a, but no ruku or sujud pose: do not invent one without checking it closely.
13. When listing sins on screen, do not include «ترك الصلاة» as one of the tiles (Rawi removed it).

## Audio checklist (before building)

Run `tools/audio_check.py <recording>` and read its output with these points:

1. Write out the full ayah text first and decide which word the audio must start and end on.
2. **Start.** A clean start is silence (or another video's sound) and then the voice rising from near zero. If the level is already high at the first sample, the recording started mid-word: ask for a recording that starts before the reel does.
3. **Scroll artefacts.** A screen recording that begins on the previous video usually contains that video's sound, a run of exact digital zeros, sometimes a short preview burst, another zero run, then the real start. Cut at the end of the last zero run before the real start.
4. **Is the whole reel there?** If the audio after the closing gap matches the opening (the script reports the correlation), the reel looped, so the recording holds the complete source reel.
5. **End.** A complete last word steps down by about 8 dB or more into echo before the audio stops. If the audio stops at full level, the last word is cut in the source itself. Then end the reel at the previous complete ayah, at a natural pause, and tell Rawi plainly; offer to add the missing ayah if he finds a fuller source. Do not cover a cut word with an echo.
6. **Pauses and repeats.** Reciters repeat phrases and hold single words for seconds. Transcribe (word timings) and make the captions follow each repeat. Whisper hides repeats when given the ayah as a prompt and invents words on long held notes; ElevenLabs Scribe handled both correctly. Where a passage is unclear, cut it out between pauses and transcribe that piece on its own.
7. **Fades.** Fade in over 10 ms from a silent start. Fade out only on the tail after the voice has dropped, never on the last word.

After rendering: run `tools/verify_audio.py` (envelope correlation above 0.99, and both ends matching the source). Hold the picture at least 0.4 s after the audio ends before the end card. Tell Rawi what was checked and that the audio was not listened to by ear.

## The standard for recitation reels (Rawi: "keep this as your standard")

1. **Hook in the first half second.** Open tight on the subject, something breaks or flashes at about 0.3 s (with a short shake), then a fast camera move reveals the real situation. Not a slow establishing shot.
2. **Fill the frame.** Figures about 520 to 660 px tall, and something in the upper half (canopy, window, giant shadow, floating screens).
3. **One new image per ayah line, and each one moves.** Each has a before and an after that lands on the key word.
4. **Change scale between beats:** wide reveal, medium, extreme close-up of hands, wide again. Do not hold one staging for more than about 5 s.
5. **Show abstractions as objects, preferably in hands:** gold turning to dust, a known share of coins set aside and wrapped, seeds dropped into soil, sins as glowing screens that merge into one and become a glass cell, despair that shatters into birds.
6. **Constant secondary motion:** dust motes, rain, leaves, birds, flicker, plus a shake and a plain white or cool flash on the hardest word.
7. **Carry consequences forward:** the phone that fell stays cracked on the floor; the rug that was rolled is unrolled later.
8. End on a still, readable image that holds through the end of the audio.

## Captions on screen

- Arabic ayah in gold at the top (`CAP_Y = 250`), word by word, with full tashkeel.
- English line directly under it: `italic 500 42px Lora`, cream `#f3ead6`, soft black shadow, centred at y = 342, fading in and out with each cue. One short line per cue, plain own wording.
- A dark gradient over the top 560 px keeps both readable.

## Delivery

Send the video, the cover, and the post caption. Say exactly which ayat are in it and where it ends, what was verified (stills, audio numbers) and what was not (not watched in motion, not listened to by ear), and anything that is a judgment call under the rules (for example a green field that could be read as Paradise).

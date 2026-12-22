# Claude Animation

A local, responsive gallery of thirty-six real SVG mascot animations. No videos, GIFs, canvas recordings, or iframe embeds.

## Run

```sh
npm install
npm run dev
```

`npm run build` produces a static site in `dist/`. `npm run preview` serves that build.

## Implementation

- Walking: continuous GSAP transforms, ground clipping, foot/hip pivot changes, anticipation, jump arc, landing and return walk.
- Flag: 12 SVG flag frames with synchronized hand movement and body sway. The first three raising frames play once; subsequent loops start at frame four.
- Confetti: eight character frames at 125 ms, plus two mirrored eight-frame bursts offset by one and six beats.
- Gym: 36 SVG drawings across 48 playback beats; frames 13–24 repeat for the extra repetition. The hold durations follow the article.
- Clawd sprites (`assets/clawd/`): scenes 05–36. Each file is one scene, named after its card's id. Each `<g data-ms>` is one drawing and its hold in milliseconds, so one shared builder plays them all at their own timing.
- Travelling sprites: crab walk, walk, run and skate cross the stage. Frame one stands still and the rest are one step cycle, repeated to fit the width. `travellers` in `src/main.js` sets how many cells a cycle covers, which keeps the feet from sliding.
- Winter scenes: skate and snowman use a dark `night` card, because the snow disappears on a light one.
- Global pause, restart, speed selection and individual replay. System reduced-motion starts paused. Hidden browser tabs pause playback.

To add another sprite, save it in `assets/clawd/` in the same format and add a card with a matching id to `index.html`.

SVG geometry for the first four scenes was extracted from the public live reference and normalized to remove captured animation state. Animation orchestration and gallery code are recreated locally. Walking choreography and flag cadence are reconstructed, not claimed to be frame-perfect matches to the original timeline.

Clawd sprite sources:

- 05–14 follow Anthropic's official Clawd GIFs.
- 17–36 were converted from the animation data bundled with the Claude desktop app.
- 15–16 were redrawn from five screenshots of the Claude app. Those five poses were read off the screenshots cell by cell; the frames between them, the timing and the order of events are new, so they will differ from the original animations.

Every frame in 17–36 was checked cell by cell against the app's data.

## Credits and sources

Character: Anthropic / Claude. SVG artwork for scenes 01–04: Ayotomiwa Wale-Durojaye. Animations for scenes 05–36: Anthropic.

- [Live reference](https://ayotomcs.me/claude-mascot)
- [Implementation article](https://tympanus.net/codrops/2026/05/05/reverse-engineering-claude-ais-mascot-animations-with-svg-and-gsap/)
- [GSAP](https://gsap.com/docs/v3/)

This is an unofficial local recreation. No license for the reference artwork was supplied with the article; attribution is retained and no ownership of that artwork is claimed. The artwork in scenes 05–36 comes with no license to reuse it either.

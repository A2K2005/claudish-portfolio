# Claude Animation

A local, responsive gallery of four real SVG mascot animations. No videos, GIFs, canvas recordings, or iframe embeds.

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
- Global pause, restart, speed selection and individual replay. System reduced-motion starts paused. Hidden browser tabs pause playback.

SVG geometry was extracted from the public live reference and normalized to remove captured animation state. Animation orchestration and gallery code are recreated locally. Walking choreography and flag cadence are reconstructed, not claimed to be frame-perfect matches to the original timeline.

## Credits and sources

Character: Anthropic / Claude. SVG artwork: Ayotomiwa Wale-Durojaye.

- [Live reference](https://ayotomcs.me/claude-mascot)
- [Implementation article](https://tympanus.net/codrops/2026/05/05/reverse-engineering-claude-ais-mascot-animations-with-svg-and-gsap/)
- [GSAP](https://gsap.com/docs/v3/)

This is an unofficial local recreation. No license for the reference artwork was supplied with the article; attribution is retained and no ownership of that artwork is claimed.

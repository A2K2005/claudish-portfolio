# Claudish Portfolio

This repository keeps Claude-inspired portfolio motion studies separated from any future portfolio shell. The first study is a gallery of 36 mascot scenes built with SVG and GSAP.

```
claudeish portfolio/
└── claude animation/
    ├── assets/       # extracted SVG geometry, with the Clawd sprites in clawd/
    ├── src/          # GSAP animation orchestration and styles
    ├── index.html
    └── package.json
```

## Run the animation gallery

```sh
cd "claudeish portfolio/claude animation"
npm install
npm run dev
```

## Suggested portfolio use

Use only one or two scenes so they feel intentional:

- **Workout** in a work-experience section, alongside a short note about sustained effort or growth.
- **Celebration** after project outcomes, launches, awards, or a successful contact submission.
- **Explorer** in an About or project-introduction section.
- **Cheerleader** next to a contact CTA.
- **Greeter** in the hero or an About section.
- **Builder** beside projects or technical work.
- **Lurker** at the edge of a footer or an empty state.
- **Thinker** or **Inventor** beside a case study's problem and insight.
- **Guide** pointing at the next section or a CTA.
- **Napper** or **Overthinker** on a 404 page.

Animations should enter once, remain small, offer replay on click, and respect reduced-motion preferences. The source is an unofficial Claude-mascot recreation, so retain attribution and confirm reuse permission before publishing.

See [the animation README](<claudeish portfolio/claude animation/README.md>) for implementation, source, and attribution details.

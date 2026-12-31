# Claudish Portfolio

This repository keeps Claude-inspired portfolio motion studies separated from any future portfolio shell. The first study is a gallery of 36 mascot scenes built with SVG and GSAP.

```
claudeish portfolio/
└── claude animation/
    ├── assets/       # extracted SVG geometry, with the Clawd sprites in clawd/
    ├── src/          # GSAP animation orchestration and styles
    ├── vendor/       # cursor-swarm.js, used by the hero
    ├── index.html    # the gallery, ending in a pixel Gurgaon that follows the real weather
    ├── hero.html     # portfolio hero prototype, placeholder copy
    ├── footer.html   # the same footer, with buttons to try each weather
    └── package.json
references/
├── REFERENCES.md     # ranked portfolio references, by section
└── sheets-sm/        # screenshots used in it
```

With the dev server running, the gallery is at `/`, the hero at `/hero.html` and the weather buttons at `/footer.html`. To move the footer to another city, change `CITY` in `src/footer.js`.

## Run the animation gallery

```sh
cd "claudeish portfolio/claude animation"
npm install
npm run dev
```

## Suggested portfolio use

Give each section the one scene that matches its theme:

- **Greeter** ("Oh, hello there.") when a visitor arrives, then **Builder** while the hero assembles.
- **Workout** ("One more rep.") in work experience.
- **Scout** in About.
- **Classic** beside projects.
- **Thinker**, **Inventor** and **Celebration** at a case study's problem, insight and result.
- **Cheerleader** in contact.
- **Lurker** at the edge of the footer.
- **Overthinker** on a 404 page.

The full map, with reasons and layouts to borrow, is in section 11.4 of [the references](references/REFERENCES.md).

Animations should enter once, remain small, offer replay on click, and respect reduced-motion preferences. The source is an unofficial Claude-mascot recreation, so retain attribution and confirm reuse permission before publishing.

See [the animation README](<claudeish portfolio/claude animation/README.md>) for implementation, source, and attribution details.

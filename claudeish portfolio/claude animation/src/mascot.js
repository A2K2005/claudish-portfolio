import { gsap } from 'gsap';

// Shared mascot player for the portfolio sections.
// Same frame format as src/main.js; the gallery's player is tied to its cards, so it is not reused here.

export const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// A sprite is one <svg> whose <g data-ms> children are frames, each held for its own time.
export function sprite(stage, markup) {
  stage.insertAdjacentHTML('beforeend', markup);
  const svg = stage.lastElementChild;
  const [x, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
  svg.setAttribute('aria-hidden', 'true');
  svg.style.setProperty('--x', x);
  svg.style.setProperty('--w', w);
  svg.style.setProperty('--h', h);
  // The attribute, not svg.hidden: SVG elements do not have that property, so setting it hides nothing.
  svg.setAttribute('hidden', '');
  return { svg, frames: [...svg.children] };
}

// A clip plays some of a sprite's frames in the given order.
export function clip({ svg, frames }, order = range(0, frames.length - 1), vars = {}) {
  const tl = gsap.timeline({ paused: true, ...vars });
  let at = 0;
  order.forEach(index => {
    const hold = Number(frames[index].dataset.ms) / 1000;
    tl.set(frames, { display: i => (i === index ? 'inline' : 'none') }, at).to({}, { duration: hold }, at);
    at += hold;
  });
  return { svg, tl };
}

// Returns show(name): plays one clip and hides every other sprite.
export function player(clips) {
  return function show(name, { play = true, then, at = .001 } = {}) {
    const current = clips[name];
    Object.values(clips).forEach(c => {
      if (c !== current) c.tl.pause();
      c.svg.toggleAttribute('hidden', c.svg !== current.svg);
    });
    current.tl.eventCallback('onComplete', then || null);
    // Just past zero draws the first frame even when the clip stays paused.
    play ? current.tl.restart() : current.tl.pause(at);
  };
}

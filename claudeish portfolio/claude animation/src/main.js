import { gsap } from 'gsap';
import './style.css';
import walkingSvg from '../assets/walking.svg?raw';
import flagSvg from '../assets/flag.svg?raw';
import confettiSvg from '../assets/confetti.svg?raw';
import gymSvg from '../assets/gym.svg?raw';

const scenes = new Map();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let speed = 1;

function mount(name, markup) {
  const stage = document.getElementById(name);
  stage.innerHTML = markup;
  const svg = stage.querySelector('svg');
  svg.setAttribute('aria-hidden', 'true');
  // Exported geometry contains frame visibility from a running reference.
  // Normalize it before constructing our deterministic local timelines.
  svg.querySelectorAll('[style], [display]').forEach(el => {
    el.removeAttribute('style');
    el.removeAttribute('display');
  });
  return svg;
}

function frameAt(timeline, frames, index, at) {
  timeline.set(frames, { display: 'none' }, at);
  timeline.set(frames[index], { display: 'inline' }, at);
}

function register(name, timeline) {
  const progress = document.querySelector(`.${name} .progress i`);
  timeline.eventCallback('onUpdate', () => {
    progress.style.transform = `scaleX(${timeline.progress()})`;
  });
  scenes.set(name, timeline);
  timeline.paused(paused);
}

function buildWalking() {
  const svg = mount('walking', walkingSvg);
  const group = svg.querySelector('#walking-Group-2');
  const body = svg.querySelector('#walking-body');
  const eyes = body.querySelector('g');
  const hands = [svg.querySelector('#walking-left-hand'), svg.querySelector('#walking-right-hand')];
  const legs = [1, 2, 3, 4].map(i => svg.querySelector(`#walking-leg${i}`));
  const hips = [16.5, 37.5, 69.5, 90.5];
  const tl = gsap.timeline({ repeat: -1, paused: true });
  const footOrigins = () => legs.forEach((leg, i) => gsap.set(leg, { svgOrigin: `${hips[i]} 86` }));
  const hipOrigins = () => legs.forEach((leg, i) => gsap.set(leg, { svgOrigin: `${hips[i]} 60` }));
  const distance = () => Math.min(105, (document.getElementById('walking').clientWidth - 145) / 2);
  tl.set(group, { x: 0, y: 0 }).set(body, { x: 0, y: 0, rotation: 0, svgOrigin: '53 65' })
    .set(eyes, { x: 0, y: 0 }).set(hands, { y: 0 }).set(legs, { rotation: 0, scaleY: 1, y: 0 })
    .call(footOrigins, [], 0)
    .to(eyes, { x: -3, duration: .4, ease: 'power2.out' }, .7)
    .to(body, { rotation: -3, x: -3, y: -5, duration: .4, ease: 'power2.out' }, '<')
    .to(legs, { rotation: i => [-7, -8, -8, -9][i], scaleY: i => [1.35, 1.3, 1.2, 1.15][i], duration: .4, ease: 'power2.out' }, '<')
    .to(eyes, { x: 3, duration: .4 }, 1.7)
    .to(body, { rotation: 3, x: 3, y: -5, duration: .4 }, '<')
    .to(legs, { rotation: i => [9, 8, 8, 7][i], scaleY: i => [1.15, 1.2, 1.3, 1.35][i], duration: .4 }, '<')
    .to([body, eyes], { x: 0, y: 0, rotation: 0, duration: .25 }, 2.5)
    .to(legs, { rotation: 0, scaleY: 1, duration: .25 }, '<')
    .to(body, { y: 7, duration: .12 }, 3.05)
    .to(group, { y: -30, duration: .24, ease: 'power2.out' }, 3.17)
    .to(body, { y: 0, duration: .15 }, '<')
    .to(group, { y: 0, duration: .2, ease: 'power2.in' }, 3.48)
    .to(body, { y: 5, duration: .08 }, 3.68)
    .to(body, { y: 0, duration: .16 }, 3.76)
    .call(hipOrigins, [], 4.2)
    .to(group, { x: () => -distance(), duration: 1.6, ease: 'none' }, 4.2);
  for (let i = 0; i < 8; i++) {
    tl.to(legs, { rotation: j => (j % 2 === i % 2 ? 22 : -22), duration: .2, ease: 'sine.inOut' }, 4.2 + i * .2)
      .to(body, { y: i % 2 ? 0 : -3, duration: .2 }, 4.2 + i * .2);
  }
  tl.to(legs, { rotation: 0, duration: .15 }, 5.8).call(footOrigins, [], 6)
    .to(eyes, { x: 4, y: 5, duration: .3 }, 6.15)
    .to(body, { rotation: 5, x: 3, duration: .3 }, '<')
    .to(body, { y: 8, rotation: 0, duration: .1, ease: 'power3.in' }, 7)
    .to(hands, { y: 10, duration: .1, ease: 'power3.in' }, '<')
    .to(group, { x: distance, duration: .85, ease: 'power1.inOut' }, 7.1)
    .to(group, { y: -90, duration: .42, ease: 'sine.out' }, 7.1)
    .to(body, { y: 0, x: 0, duration: .15 }, 7.1)
    .to(hands, { y: -12, duration: .2 }, 7.1)
    .to(eyes, { x: 0, y: 0, duration: .15 }, 7.1)
    .to(group, { y: 0, duration: .2, ease: 'power3.in' }, 7.7)
    .to(body, { y: 8, duration: .05 }, 7.9)
    .to(hands, { y: 10, duration: .05 }, 7.9)
    .to([body, ...hands], { y: 0, duration: .23, ease: 'back.out(2)' }, 7.95)
    .call(hipOrigins, [], 8.9)
    .to(group, { x: 0, duration: 1.6, ease: 'none' }, 8.9);
  for (let i = 0; i < 8; i++) {
    tl.to(legs, { rotation: j => j % 2 === i % 2 ? -22 : 22, duration: .2, ease: 'sine.inOut' }, 8.9 + i * .2)
      .to(body, { y: i % 2 ? 0 : -3, duration: .2 }, 8.9 + i * .2);
  }
  tl.to(legs, { rotation: 0, duration: .15 }, 10.5).call(footOrigins, [], 10.65).to({}, { duration: .8 });
  register('walking', tl);
}

function buildFlag() {
  const svg = mount('flag', flagSvg);
  const body = svg.lastElementChild;
  const hand = body.lastElementChild;
  const frames = [...hand.children].filter(el => el.tagName.toLowerCase() === 'g');
  const leftHand = svg.querySelector('#flag-left-hand');
  const handX = [0, -6, -12, -14, -8, -2, 0, 0, -4, -10, -16, -18];
  const swayX = [0, 0, -5, -5, 0, 4, 4, 4, 0, 0, -5, -5];
  const handY = [0, 0, 4, 4, 0, 0, 0, 0, 0, 0, 4, 4];
  gsap.set(frames, { display: 'none' });
  const tl = gsap.timeline({ paused: true });
  function addFrame(target, frame, time) {
    frameAt(target, frames, frame, time);
    target.set(hand, { x: handX[frame] }, time)
      .to(body, { x: swayX[frame], duration: .125, ease: 'sine.inOut' }, time)
      .to(leftHand, { y: handY[frame], duration: .125 }, time);
  }
  for (let i = 0; i < 3; i++) addFrame(tl, i, i * .125);
  const loop = gsap.timeline({ repeat: -1 });
  for (let i = 3; i < 12; i++) addFrame(loop, i, (i - 3) * .125);
  tl.add(loop, .375);
  // An infinite child preserves the one-time flag raise when the loop repeats.
  register('flag', tl);
  const progress = document.querySelector('.flag .progress i');
  tl.eventCallback('onUpdate', () => { progress.style.transform = `scaleX(${loop.progress()})`; });
}

function buildConfetti() {
  const svg = mount('confetti', confettiSvg);
  const children = [...svg.children];
  const frames = children.slice(0, 8);
  const bursts = children.slice(8);
  const offsets = [-65, -72, -76, -70, -58, -42, -22, 0];
  const tl = gsap.timeline({ repeat: -1, paused: true });
  gsap.set([...frames, ...bursts.flatMap(el => [...el.children])], { display: 'none' });
  for (let i = 0; i < 8; i++) frameAt(tl, frames, i, i * .125);
  // Offset modulo one cycle makes both bursts seamless at the repeat boundary.
  for (let beat = 0; beat < 8; beat++) {
    bursts.forEach((burst, side) => {
      const frame = (beat - (side ? 6 : 1) + 8) % 8;
      frameAt(tl, [...burst.children], frame, beat * .125);
      tl.set(burst, { attr: { transform: `translate(${side ? 40 : 90}, ${offsets[frame]})${side ? ' scale(-1, 1)' : ''}` } }, beat * .125);
    });
  }
  tl.to({}, { duration: .125 }, .875);
  register('confetti', tl);
}

function buildGym() {
  const svg = mount('gym', gymSvg);
  const frames = [...svg.children];
  const sequence = [...Array(25).keys(), ...Array.from({ length: 12 }, (_, i) => i + 13), ...Array.from({ length: 11 }, (_, i) => i + 25)];
  const tl = gsap.timeline({ repeat: -1, paused: true });
  gsap.set(frames, { display: 'none' });
  let time = 0;
  sequence.forEach((frame, index) => {
    frameAt(tl, frames, frame, time);
    const hold = index === sequence.length - 1 ? 1.5 : frame === 6 || frame === 7 ? .27 : frame === 15 || frame === 21 ? .4 : .085;
    tl.to({}, { duration: hold }, time);
    time += hold;
  });
  register('gym', tl);
}

buildWalking();
buildFlag();
buildConfetti();
buildGym();

const toggle = document.getElementById('toggle');
function updatePlayback() {
  scenes.forEach(tl => tl.paused(paused || document.hidden).timeScale(speed));
  toggle.innerHTML = paused ? '▶ <span>Play all</span>' : 'Ⅱ <span>Pause all</span>';
  toggle.setAttribute('aria-pressed', String(paused));
}
toggle.addEventListener('click', () => { paused = !paused; updatePlayback(); });
document.getElementById('restart').addEventListener('click', () => {
  scenes.forEach(tl => tl.restart());
  updatePlayback();
});
document.getElementById('speed').addEventListener('change', event => {
  speed = Number(event.target.value);
  updatePlayback();
});
document.querySelectorAll('.replay-one').forEach(button => button.addEventListener('click', () => {
  scenes.get(button.dataset.scene).restart();
  updatePlayback();
}));
document.addEventListener('visibilitychange', updatePlayback);
reducedMotion.addEventListener('change', event => { paused = event.matches; updatePlayback(); });
let walkingWidth = document.getElementById('walking').clientWidth;
new ResizeObserver(([entry]) => {
  const width = Math.round(entry.contentRect.width);
  if (width === walkingWidth) return;
  walkingWidth = width;
  scenes.get('walking').kill();
  buildWalking();
  scenes.get('walking').seek(.001);
  updatePlayback();
}).observe(document.getElementById('walking'));
if (paused) document.getElementById('motion-note').textContent = 'Reduced motion is on. Press Play all when you’re ready.';
// Render the first frame even when motion preferences disable autoplay.
scenes.forEach(tl => tl.seek(.001));
updatePlayback();

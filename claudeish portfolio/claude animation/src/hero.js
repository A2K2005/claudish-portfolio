import { gsap } from 'gsap';
import './hero.css';
// Loaded as a plain script, not imported: bundled as a module it never defines window.CursorSwarm.
import swarmUrl from '../vendor/cursor-swarm.js?url';
import laptopSvg from '../assets/clawd/laptop.svg?raw';
import waveSvg from '../assets/clawd/wave.svg?raw';
import eyesSvg from '../assets/clawd/eyes-only.svg?raw';

const SEEN = 'hero-built';
// How fast the agents work. Higher is faster; 1 is the library's own pace.
const BUILD_SPEED = 3.5;

const html = document.documentElement;
const mascot = document.getElementById('mascot');
const replay = document.getElementById('replay');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get seen() { try { return !!sessionStorage.getItem(SEEN); } catch { return false; } },
  set seen(on) { try { on ? sessionStorage.setItem(SEEN, '1') : sessionStorage.removeItem(SEEN); } catch { /* private mode */ } },
};

// A sprite is one <svg> whose <g data-ms> children are frames, each held for its own time.
// Same frame format as src/main.js; the gallery's player is tied to its cards, so it is repeated here.
function sprite(markup) {
  mascot.insertAdjacentHTML('beforeend', markup);
  const svg = mascot.lastElementChild;
  const [x, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
  svg.setAttribute('aria-hidden', 'true');
  svg.style.setProperty('--x', x);
  svg.style.setProperty('--w', w);
  svg.style.setProperty('--h', h);
  svg.hidden = true;
  return { svg, frames: [...svg.children] };
}

// A clip plays some of a sprite's frames in the given order.
function clip({ svg, frames }, order, vars = {}) {
  const tl = gsap.timeline({ paused: true, ...vars });
  let at = 0;
  order.forEach(index => {
    const hold = Number(frames[index].dataset.ms) / 1000;
    tl.set(frames, { display: i => (i === index ? 'inline' : 'none') }, at).to({}, { duration: hold }, at);
    at += hold;
  });
  return { svg, tl };
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const laptop = sprite(laptopSvg);
const wave = sprite(waveSvg);
const eyes = sprite(eyesSvg);
const clips = {
  // laptop.svg: 0-11 wink and pull the laptop out, 12-29 type, 30-35 put it away.
  open: clip(laptop, range(0, 11)),
  type: clip(laptop, range(12, 29), { repeat: -1 }),
  close: clip(laptop, range(30, 35)),
  // wave.svg ends side-on with an arm up; the last two frames turn it back to face the front.
  wave: clip(wave, [...range(0, 13), 1, 0]),
  // The same wave without the still first frame, so arriving visitors get it straight away.
  hello: clip(wave, [...range(1, 13), 1]),
  eyes: clip(eyes, range(0, eyes.frames.length - 1), { repeat: -1, repeatDelay: 2.5 }),
};

function show(name, { play = true, then } = {}) {
  const current = clips[name];
  Object.values(clips).forEach(c => { if (c !== current) c.tl.pause(); });
  [laptop, wave, eyes].forEach(s => { s.svg.hidden = s.svg !== current.svg; });
  current.tl.eventCallback('onComplete', then || null);
  // Just past zero draws the first frame even when the clip stays paused.
  play ? current.tl.restart() : current.tl.pause(.001);
}

let building = false;
const idle = () => (reducedMotion ? show('wave', { play: false }) : show('eyes'));
const greet = () => show('wave', { then: idle });

function loadSwarm() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = swarmUrl;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
    setTimeout(reject, 4000);
  });
}

// Say hello, take the laptop out, type while the agents build the list, put it away.
function build() {
  building = true;
  let typing = false;
  let done = false;
  clearTimeout(window.preBuildTimer); // from here the catch below makes sure the list shows
  html.classList.add('pre-build', 'is-building');
  const putAway = () => show('close', { then: () => { building = false; idle(); } });
  const finish = () => {
    done = true;
    html.classList.remove('is-building');
    if (typing) putAway();
  };
  show('hello', { then: () => show('open', { then: () => { typing = true; done ? putAway() : show('type'); } }) });

  const start = () => {
    html.classList.remove('pre-build'); // the library can only find elements that are visible
    // Agents leave from the laptop, which sits low on the mascot's right, and return to it.
    const box = mascot.getBoundingClientRect();
    const cell = box.width / 24;
    const from = { x: box.right + cell * 5, y: box.bottom - cell * 5 };
    new window.CursorSwarm({
      root: '#build',
      cursors: 3,
      names: ['layout', 'words', 'details'],
      palette: 'mono:#d87756',
      startPosition: () => from,
      exitAfterBuild: 'home',
      idle: 'hide',
      speed: BUILD_SPEED,
      adaptiveSpeed: false,
      deconstruct: false,
      trigger: 1,
      hud: false,
      onDone() {
        store.seen = true;
        replay.classList.add('is-ready');
        performance.mark('hero-built'); // read it in devtools to tune BUILD_SPEED
        // The agents need about 1.3s of their own clock to get back to the laptop.
        gsap.delayedCall(1.3 / BUILD_SPEED + .1, finish);
      },
    }).init();
  };
  // Start as the laptop comes out, 0.8s after the hello. Without the library the list just appears.
  // A plain timer, because GSAP's clock slows down when frames drop and the list would stay blank.
  const laptopOut = new Promise(resolve => setTimeout(resolve, (clips.hello.tl.duration() + .8) * 1000));
  Promise.all([loadSwarm(), laptopOut]).then(start).catch(() => {
    html.classList.remove('pre-build');
    finish();
  });
}

mascot.addEventListener('click', () => { if (!building) greet(); });
replay.addEventListener('click', () => { store.seen = false; location.reload(); });

if (reducedMotion) {
  idle();
} else if (!store.seen && document.hidden) {
  // Opened in a background tab: hold everything until someone is looking.
  show('hello', { play: false });
  document.addEventListener('visibilitychange', build, { once: true });
} else if (html.classList.contains('pre-build')) {
  build();
} else {
  // A repeat visit, or the script came so late that the safety net already showed the list: just say hello.
  greet();
  replay.classList.add('is-ready');
}

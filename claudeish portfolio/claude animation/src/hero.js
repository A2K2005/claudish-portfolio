import { gsap } from 'gsap';
import './hero.css';
import { clip, player, range, sprite } from './mascot.js';
// Loaded as a plain script, not imported: bundled as a module it never defines window.CursorSwarm.
import swarmUrl from '../vendor/cursor-swarm.js?url';
import laptopSvg from '../assets/clawd/laptop.svg?raw';
import waveSvg from '../assets/clawd/wave.svg?raw';
import eyesSvg from '../assets/clawd/eyes-only.svg?raw';

const SEEN = 'hero-built';
// How fast the agents work. Higher is faster; 1 is the library's own pace.
const BUILD_SPEED = 3;

const html = document.documentElement;
const mascot = document.getElementById('mascot');
const replay = document.getElementById('replay');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get seen() { try { return !!sessionStorage.getItem(SEEN); } catch { return false; } },
  set seen(on) { try { on ? sessionStorage.setItem(SEEN, '1') : sessionStorage.removeItem(SEEN); } catch { /* private mode */ } },
};

const laptop = sprite(mascot, laptopSvg);
const wave = sprite(mascot, waveSvg);
const eyes = sprite(mascot, eyesSvg);
const clips = {
  // laptop.svg: 0-11 wink and pull the laptop out, 12-29 type, 30-35 put it away.
  open: clip(laptop, range(0, 11)),
  type: clip(laptop, range(12, 29), { repeat: -1 }),
  close: clip(laptop, range(30, 35)),
  // wave.svg ends side-on with an arm up; the last two frames turn it back to face the front.
  wave: clip(wave, [...range(0, 13), 1, 0]),
  // The same wave without the still first frame, so arriving visitors get it straight away.
  hello: clip(wave, [...range(1, 13), 1]),
  eyes: clip(eyes, undefined, { repeat: -1, repeatDelay: 2.5 }),
};

const show = player(clips);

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

// The library's own trips crawl, then snap through the middle at four times their average speed, which at this
// BUILD_SPEED looks like teleporting. A sine curve takes the same time and stays near an even pace.
const glide = p => .5 - Math.cos(Math.PI * p) / 2;
const smoother = Swarm => class extends Swarm {
  _travel(agent, target, seconds = .5) {
    const { x, y } = agent;
    return this.clock.tween(seconds, glide, p => {
      const to = target(); // read every frame, because the page can scroll during a trip
      this._place(agent, x + (to.x - x) * p, y + (to.y - y) * p);
    });
  }
};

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
    new (smoother(window.CursorSwarm))({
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

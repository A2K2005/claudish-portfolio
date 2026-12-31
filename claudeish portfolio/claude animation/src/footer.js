import { gsap } from 'gsap';
import './footer.css';
import markup from './footer-markup.html?raw';
import { clip, player, range, sprite } from './mascot.js';
import { createSkyline } from './skyline.js';
import { readWeather } from './weather.js';
import cloudSvg from '../assets/clawd/cloud.svg?raw';
import eyesSvg from '../assets/clawd/eyes-only.svg?raw';
import hulaSvg from '../assets/clawd/hula.svg?raw';
import lurkSvg from '../assets/clawd/lurk.svg?raw';
import snoozeSvg from '../assets/clawd/snooze.svg?raw';

// Change these to move the scene to another city. The airport is the nearest one's ICAO code: VIDP is Delhi, about 15 km away.
const CITY = { name: 'Gurgaon', lat: 28.46, lon: 77.03, zone: 'Asia/Kolkata', airport: 'VIDP' };
const HOT = 32; // °C, from here the mascot dresses for summer
const REFRESH = 10 * 60 * 1000;
const FADE = .6; // seconds from one weather to the next

// The gallery and the preview page share one footer.
const footer = document.getElementById('footer');
footer.innerHTML = markup;
const stage = document.getElementById('stage');
const canvas = document.getElementById('skyline');
const mascot = document.getElementById('mascot');
const clock = document.getElementById('clock');
const sky = document.getElementById('sky');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const skyline = createSkyline(canvas);

/* ---------- mascot ---------- */

const eyes = sprite(mascot, eyesSvg);
const cloud = sprite(mascot, cloudSvg);
const nap = sprite(mascot, snoozeSvg);
const clips = {
  look: clip(eyes, undefined, { repeat: -1, repeatDelay: 2 }),
  float: clip(cloud, undefined, { repeat: -1, repeatDelay: 2 }),
  // snooze.svg: 0-3 nod off, then the breathing frames repeat.
  nap: clip(nap, range(4, nap.frames.length - 1), { repeat: -1 }),
  hula: clip(sprite(mascot, hulaSvg), undefined, { repeat: -1 }),
  // Starts and ends off screen, so it waits a while between visits.
  peek: clip(sprite(mascot, lurkSvg), undefined, { repeat: -1, repeatDelay: 5 }),
};
const show = player(clips);
// A frame that still reads when nothing moves.
const STILL = { look: .001, float: 2.5, nap: .7, hula: .001, peek: 1.2 };

function castFor({ sky: time, weather, temp }) {
  if (weather === 'rain' || weather === 'storm') return 'look'; // with the umbrella
  if (time === 'night') return 'nap';
  if (weather === 'cloudy') return 'float';
  if (temp >= HOT) return 'hula';
  return 'peek';
}

/* ---------- weather ---------- */

const cityTime = date => new Intl.DateTimeFormat('en-IN', { timeZone: CITY.zone, hour: 'numeric', minute: '2-digit' }).format(date);
const cityMinutes = date => {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: CITY.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date).split(':');
  return h * 60 + +m;
};

function stateFrom(now, { rise = 390, set = 1080, weather = 'clear', someCloud = false, temp = null } = {}) {
  const m = cityMinutes(now);
  const nearSun = Math.min(Math.abs(m - rise), Math.abs(m - set)) <= 30;
  return { sky: nearSun ? 'dusk' : m > rise && m < set ? 'day' : 'night', weather, someCloud, temp, sunAt: (m - rise) / (set - rise) };
}

const WORDS = { clear: { day: 'clear', dusk: 'clear', night: 'clear night' }, cloudy: 'cloudy', rain: 'raining', storm: 'thunderstorm', fog: 'foggy' };
const wordFor = s => (typeof WORDS[s.weather] === 'string' ? WORDS[s.weather] : WORDS[s.weather][s.sky]);

/* ---------- putting it together ---------- */

let reading = null; // last answer from the weather sources
let readAt = 0;
let previewing = null;
let moving = false; // the stage is on screen and its animation is running
let drawn = ''; // the scene in the picture now
let state = stateFrom(new Date());

function render() {
  const cell = parseFloat(getComputedStyle(stage).getPropertyValue('--cell'));
  // Whole canvas pixels per art pixel, close to the screen's own, so things can move by less than one art pixel.
  skyline.size(Math.ceil(stage.clientWidth / cell), Math.round(stage.clientHeight / cell), Math.round(cell * Math.min(devicePixelRatio, 2)));
  const scene = [state.sky, state.weather, state.someCloud].join();
  const fading = moving && scene !== drawn;
  drawn = scene;
  skyline.set(state, fading);
  const p = skyline.PALETTE();
  const colours = { '--sky': p.sky, '--fg': p.fg, '--fg-soft': p.soft };
  // One tween drives the page colours and the drawing, so the sky never shows a seam between them.
  if (fading) gsap.to(footer, { ...colours, duration: FADE, ease: 'none', overwrite: true, onUpdate() { skyline.fade(1 - this.progress()); } });
  else { gsap.killTweensOf(footer); gsap.set(footer, colours); }

  const cast = castFor(state);
  mascot.classList.toggle('has-umbrella', state.weather === 'rain' || state.weather === 'storm');
  // Leave the mascot alone when it already has the right part, so a refresh does not restart it.
  if (cast !== mascot.dataset.cast) {
    mascot.dataset.cast = cast;
    show(cast, { play: !reducedMotion, at: STILL[cast] });
    if (fading) gsap.fromTo(mascot, { autoAlpha: 0 }, { autoAlpha: 1, duration: FADE, ease: 'power1.out', overwrite: true });
  }

  const word = wordFor(state);
  sky.textContent = previewing ? `preview: ${word}` : state.temp === null ? '' : `${state.temp}°C, ${word}`;
  canvas.setAttribute('aria-label', `Pixel drawing of ${CITY.name}: towers, a crane and the metro. ${previewing ? 'Preview' : 'Now'}: ${word}.`);
}

function live() {
  previewing = null;
  state = stateFrom(new Date(), reading || {});
  render();
}

function tickClock() {
  clock.textContent = cityTime(new Date());
  if (!previewing && stateFrom(new Date(), reading || {}).sky !== state.sky) live();
}

// Runs on load, every ten minutes, and when someone comes back to a tab that has been away for longer than that.
function refresh() {
  if (document.hidden || Date.now() - readAt < REFRESH) return;
  readAt = Date.now();
  // Without any source the scene still follows the city's clock, just without a temperature, and asks again in a minute.
  readWeather(CITY)
    // Kept on top of the last one, so sunrise and sunset survive a refresh in which only the airport answered.
    .then(answer => { reading = { ...reading, ...answer }; if (!previewing) live(); })
    .catch(() => { readAt = Date.now() - REFRESH + 60000; });
}

tickClock();
render();
refresh();
setInterval(() => { tickClock(); refresh(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickClock(); refresh(); } });

let width = stage.clientWidth;
new ResizeObserver(() => { if (stage.clientWidth !== width) { width = stage.clientWidth; render(); } }).observe(stage);

if (!reducedMotion) {
  let last = 0;
  // GSAP's clock runs once per screen frame. The cap stops a jump after the page has been busy or hidden.
  const step = time => { skyline.tick(Math.min(time - last, .1)); last = time; };
  new IntersectionObserver(entries => {
    moving = entries.at(-1).isIntersecting;
    last = gsap.ticker.time;
    moving ? gsap.ticker.add(step) : gsap.ticker.remove(step);
  }).observe(stage);
}

/* ---------- prototype only: look at any weather without waiting for it ---------- */

const PREVIEWS = {
  day: { sky: 'day', weather: 'clear', someCloud: true, temp: 24, sunAt: .7 },
  hot: { sky: 'day', weather: 'clear', temp: 42, sunAt: .5 },
  dusk: { sky: 'dusk', weather: 'clear', temp: 24, sunAt: .95 },
  night: { sky: 'night', weather: 'clear', temp: 14, sunAt: 0 },
  cloudy: { sky: 'day', weather: 'cloudy', temp: 24, sunAt: .5 },
  rain: { sky: 'day', weather: 'rain', temp: 28, sunAt: .5 },
  storm: { sky: 'night', weather: 'storm', temp: 27, sunAt: 0 },
  fog: { sky: 'day', weather: 'fog', temp: 9, sunAt: .3 },
};
const buttons = [...document.querySelectorAll('[data-preview]')];
buttons.forEach(button => button.addEventListener('click', () => {
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  const chosen = PREVIEWS[button.dataset.preview];
  if (!chosen) return live();
  previewing = button.dataset.preview;
  state = chosen;
  render();
}));

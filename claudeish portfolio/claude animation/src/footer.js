import './footer.css';
import { clip, player, range, sprite } from './mascot.js';
import { createSkyline } from './skyline.js';
import cloudSvg from '../assets/clawd/cloud.svg?raw';
import eyesSvg from '../assets/clawd/eyes-only.svg?raw';
import hulaSvg from '../assets/clawd/hula.svg?raw';
import lurkSvg from '../assets/clawd/lurk.svg?raw';
import snoozeSvg from '../assets/clawd/snooze.svg?raw';

// Change these to move the scene to another city.
const CITY = { name: 'Gurgaon', lat: 28.46, lon: 77.03, zone: 'Asia/Kolkata' };
const HOT = 32; // °C, from here the mascot dresses for summer
const FEED = `https://api.open-meteo.com/v1/forecast?latitude=${CITY.lat}&longitude=${CITY.lon}`
  + `&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset&forecast_days=1&timezone=${encodeURIComponent(CITY.zone)}`;

const footer = document.getElementById('footer');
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
const minutes = iso => { const [h, m] = iso.split('T')[1].split(':'); return h * 60 + +m; };

// WMO weather codes. Gurgaon does not get snow, so those fall back to cloudy.
function weatherOf(code) {
  if (code <= 2) return 'clear';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  return 'cloudy';
}

function stateFrom(now, { rise = 390, set = 1080, code = 0, temp = null } = {}) {
  const m = cityMinutes(now);
  const nearSun = Math.min(Math.abs(m - rise), Math.abs(m - set)) <= 30;
  return {
    sky: nearSun ? 'dusk' : m > rise && m < set ? 'day' : 'night',
    weather: weatherOf(code), someCloud: code === 2, temp, sunAt: (m - rise) / (set - rise),
  };
}

async function readWeather() {
  const response = await fetch(FEED, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error(`Weather feed answered ${response.status}`);
  const { current, daily } = await response.json();
  return { code: current.weather_code, temp: Math.round(current.temperature_2m), rise: minutes(daily.sunrise[0]), set: minutes(daily.sunset[0]) };
}

const WORDS = { clear: { day: 'clear', dusk: 'clear', night: 'clear night' }, cloudy: 'cloudy', rain: 'raining', storm: 'thunderstorm', fog: 'foggy' };
const wordFor = s => (typeof WORDS[s.weather] === 'string' ? WORDS[s.weather] : WORDS[s.weather][s.sky]);

/* ---------- putting it together ---------- */

let reading = null; // last answer from the weather feed
let previewing = null;
let state = stateFrom(new Date());

function render() {
  const cell = parseFloat(getComputedStyle(stage).getPropertyValue('--cell'));
  skyline.size(Math.ceil(stage.clientWidth / cell), Math.round(stage.clientHeight / cell));
  skyline.set(state);
  const p = skyline.PALETTE();
  footer.style.setProperty('--sky', p.sky);
  footer.style.setProperty('--fg', p.fg);
  footer.style.setProperty('--fg-soft', p.soft);

  const cast = castFor(state);
  mascot.dataset.cast = cast;
  mascot.classList.toggle('has-umbrella', state.weather === 'rain' || state.weather === 'storm');
  show(cast, { play: !reducedMotion, at: STILL[cast] });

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

tickClock();
render();
setInterval(tickClock, 15000);
// Without the feed the scene still follows the city's clock, just without a temperature.
readWeather().then(answer => { reading = answer; if (!previewing) live(); }).catch(() => {});

let width = stage.clientWidth;
new ResizeObserver(() => { if (stage.clientWidth !== width) { width = stage.clientWidth; render(); } }).observe(stage);

if (!reducedMotion) {
  let timer = null;
  const run = on => { clearInterval(timer); timer = on ? setInterval(() => { if (!document.hidden) skyline.tick(); }, 100) : null; };
  new IntersectionObserver(([entry]) => run(entry.isIntersecting)).observe(stage);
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

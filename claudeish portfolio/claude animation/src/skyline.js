// Draws a pixel Gurgaon. The city is painted once per size and palette, one canvas pixel per art pixel, then scaled up.
// What moves is redrawn every frame and placed on real screen pixels, so it glides while the art stays blocky.

export const PALETTES = {
  day: {
    sky: '#cfe4da', fg: '#12211d', soft: '#3f544b', orb: '#fbf6dc', cloud: '#f2f6ef', hill: '#b4d1c4', far: '#9dc1b2',
    near: '#76a593', side: '#628f7e', glass: '#a9cfc0', lit: '#a9cfc0', slab: '#8db3a4', rail: '#f2f6ef', railDark: '#c4d6ca',
    road: '#48695e', line: '#cfe0d5', walk: '#dfe9de', tree: '#2f6350', leaf: '#3f7a63', trunk: '#4a5b49', water: '#7fb3a8', wet: '#c9e4da', litShare: 0,
  },
  grey: {
    sky: '#a9bdb4', fg: '#101d19', soft: '#2c3c36', orb: '#c9d6cd', cloud: '#c6d3cb', hill: '#97afa5', far: '#86a197',
    near: '#658478', side: '#547266', glass: '#86a89b', lit: '#f0cd84', slab: '#7a968b', rail: '#dbe4dc', railDark: '#a7b9af',
    road: '#3b554c', line: '#9db3a8', walk: '#c0cec5', tree: '#2a5546', leaf: '#386655', trunk: '#3d4b3f', water: '#6d948b', wet: '#e3f0ea', litShare: .16,
  },
  dusk: {
    sky: '#1d443d', fg: '#eef3ea', soft: '#b9cbbf', orb: '#f7d08a', cloud: '#55705a', hill: '#285047', far: '#1d443c',
    near: '#14342e', side: '#0f2a25', glass: '#1f4a41', lit: '#f5c56f', slab: '#1b413a', rail: '#89a08f', railDark: '#4c675a',
    road: '#0f2723', line: '#6c8576', walk: '#54705f', tree: '#0d2420', leaf: '#143530', trunk: '#0d2420', water: '#2d5a50', wet: '#d9b87a', litShare: .42,
    glow: ['#355a4a', '#5f7352', '#9a8a59', '#d1a062'],
  },
  night: {
    sky: '#0b2621', fg: '#eef3ea', soft: '#a9bdb1', orb: '#eef3d8', cloud: '#1b433a', hill: '#123830', far: '#1a483e',
    near: '#2a6355', side: '#1f5146', glass: '#22574b', lit: '#f5c56f', slab: '#245347', rail: '#93b3a3', railDark: '#517869',
    road: '#0e302a', line: '#5c8374', walk: '#4d7566', tree: '#0e332c', leaf: '#184a3f', trunk: '#0c2a24', water: '#1d5348', wet: '#6fa493', litShare: .3,
  },
};

const ROAD = 18; // rows from the bottom up to the far edge of the road
const WALK = 7; // rows of footpath at the very bottom
const DECK = ROAD + 26; // rows from the bottom up to the metro track
const YELLOW = '#f2c14e';

function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function layer(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const box = (color, x, y, bw, bh) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
  const disc = (color, cx, cy, rx, ry = rx, flat = false) => {
    for (let y = -ry; y <= (flat ? 0 : ry); y++) {
      const half = Math.round(rx * Math.sqrt(1 - (y * y) / ((ry + .4) * (ry + .4))));
      box(color, cx - half, cy + y, half * 2 + 1, 1);
    }
  };
  return { canvas, ctx, box, disc };
}

/* ---------- the parts of the city that never move ---------- */

function towers(city, W, H, p) {
  const { box } = city;
  const base = H - ROAD;
  const rnd = random(77);
  const pane = () => (rnd() < p.litShare ? p.lit : p.glass);

  // Aravalli ridge
  for (let x = 0; x < W; x++) box(p.hill, x, base - Math.round(15 + 6 * Math.sin(x / 41) + 4 * Math.sin(x / 17 + 2)), 1, 40);

  // far towers, plain shapes
  for (let x = -4; x < W; ) {
    const w = 8 + Math.floor(rnd() * 9);
    const h = 26 + Math.floor(rnd() * 26);
    box(p.far, x, base - h, w, h);
    if (rnd() < .4) box(p.far, x + Math.floor(w / 2), base - h - 5, 1, 5);
    x += w + (rnd() < .3 ? 5 + Math.floor(rnd() * 8) : 1);
  }

  const cranes = [];
  const kinds = ['grid', 'fins', 'crane', 'prow', 'step', 'grid', 'bands', 'fins'];
  let n = 0;
  for (let x = Math.round(W * .02) + 6; x < W - 10; n++) {
    const kind = kinds[n % kinds.length];
    const w = { prow: 30, step: 24, crane: 24 }[kind] || 16 + Math.floor(rnd() * 8);
    const h = { prow: 58, step: 70, crane: 50 }[kind] || 46 + Math.floor(rnd() * 26);
    const top = base - h;
    if (kind === 'crane') {
      // A tower still going up: floors, columns and a crane.
      for (let y = top; y < base; y += 6) box(p.slab, x, y, w, 2);
      for (let cx = 0; cx <= w - 2; cx += Math.floor((w - 2) / 3)) box(p.slab, x + cx, top, 2, h);
      box(p.near, x, base - 24, w, 24);
      for (let y = base - 21; y < base - 3; y += 5) for (let wx = 3; wx < w - 3; wx += 5) box(pane(), x + wx, y, 3, 2);
      const mast = x + w - 7;
      const steel = p.litShare > .2 ? p.railDark : p.side; // pale steel only shows up against a dark sky
      box(steel, mast, top - 18, 2, 18);
      box(steel, mast - 25, top - 18, 36, 1);
      box(steel, mast + 7, top - 17, 4, 3);
      box(steel, mast, top - 22, 2, 4);
      box(steel, mast - 19, top - 17, 1, 9);
      box(steel, mast - 20, top - 8, 3, 2);
      cranes.push([mast, top - 23]);
    } else if (kind === 'prow') {
      // Roof rises to a point, like a ship's bow.
      for (let i = 0; i < w; i++) box(i > w - 4 ? p.side : p.near, x + i, top + Math.round((w - i) * .55), 1, h);
      for (let y = top + 19; y < base - 2; y += 4) for (let i = 2; i < w - 5; i += 4) box(pane(), x + i, y, 3, 2);
    } else {
      const inset = kind === 'step' ? 5 : 0;
      box(p.near, x + inset, top, w - inset * 2, h);
      if (inset) {
        box(p.near, x, top + 26, w, h - 26);
        box(p.near, x + w / 2 - 1, top - 9, 2, 9);
      }
      box(p.side, x + w - inset - 3, top, 3, inset ? 26 : h);
      if (inset) box(p.side, x + w - 3, top + 26, 3, h - 26);
      const from = i => (inset && i < 26 ? inset : 0);
      for (let i = 4; i < h - 3; i += kind === 'bands' ? 4 : 5) {
        const l = from(i) + 2;
        const r = w - from(i) - 5;
        if (kind === 'bands') { for (let wx = l; wx < r; wx += 6) box(pane(), x + wx, top + i, Math.min(6, r - wx), 2); continue; }
        const step = kind === 'fins' ? 3 : 4;
        for (let wx = l; wx < r - 1; wx += step) box(pane(), x + wx, top + i, kind === 'fins' ? 1 : 2, kind === 'fins' ? 4 : 3);
      }
      if (kind === 'grid') box(p.side, x + 3, top - 3, 6, 3); // water tank
    }
    x += w + 5 + Math.floor(rnd() * 12);
  }
  return cranes;
}

function street(city, W, H, p, flooded) {
  const { box, disc } = city;
  const road = H - ROAD;
  const deck = H - DECK;

  // metro viaduct
  for (let x = 12; x < W; x += 46) {
    box(p.railDark, x, deck + 4, 4, DECK - ROAD - 4);
    box(p.rail, x - 4, deck + 4, 12, 2);
    box(p.rail, x - 2, deck + 6, 8, 1);
    box(p.rail, x, deck + 7, 1, DECK - ROAD - 7);
  }
  box(p.rail, 0, deck, W, 2);
  box(p.railDark, 0, deck + 2, W, 2);

  // trees on the far side of the road
  const rnd = random(9);
  for (let x = 32; x < W; x += 46) {
    if (rnd() < .2) continue;
    const r = 5 + Math.floor(rnd() * 3);
    box(p.trunk, x, road - 6, 2, 6);
    disc(p.tree, x, road - 6 - r, r + 2, r);
    disc(p.leaf, x - 2, road - 8 - r, r - 2, r - 3);
  }

  box(flooded ? p.water : p.road, 0, road, W, ROAD - WALK);
  if (!flooded) for (let x = 4; x < W; x += 16) box(p.line, x, road + 5, 8, 1);
  box(p.walk, 0, H - WALK, W, WALK);
  box(p.railDark, 0, H - WALK, W, 1);
  for (let x = 9; x < W; x += 18) box(p.railDark, x, H - WALK + 1, 1, WALK);
}

function cloudShape(rnd, color) {
  const w = 34 + Math.floor(rnd() * 26);
  const shape = layer(w, 14);
  for (let x = 7; x < w - 7; x += 6) shape.disc(color, x, 13, 7, 5 + Math.floor(rnd() * 7), true);
  shape.box(color, 3, 12, w - 6, 2);
  return shape.canvas;
}

/* ---------- things that move ---------- */

function drawTrain(box, x, y, p, dark) {
  for (let car = 0; car < 3; car++) {
    const cx = x + car * 23;
    box(p.walk, cx, y - 8, 22, 8);
    box(p.side, cx, y - 2, 22, 1);
    box(YELLOW, cx, y - 3, 22, 1);
    for (let w = 2; w < 20; w += 5) box(dark ? p.lit : p.side, cx + w, y - 7, 3, 3);
  }
}

function drawAuto(box, x, y, dark) {
  box('#2f7d5b', x, y - 5, 13, 4);
  box(YELLOW, x + 1, y - 10, 10, 2);
  box(YELLOW, x, y - 8, 2, 3);
  box('#12211d', x + 9, y - 8, 1, 3);
  box('#12211d', x + 1, y - 2, 3, 3);
  box('#12211d', x + 9, y - 2, 3, 3);
  if (dark) box('#fbe7a8', x + 13, y - 4, 2, 1);
}

export function createSkyline(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0; // size in art pixels
  let H = 0;
  let k = 1; // canvas pixels per art pixel
  let view = null;
  let t = 0; // tenths of a second
  let ghost = null; // the last picture of the previous weather, fading out on top of the new one
  let ghostAlpha = 0;
  const snap = v => Math.round(v * k) / k;
  const box = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(snap(x), snap(y), w, h); };
  const wrap = (v, n) => ((v % n) + n) % n;
  const faded = (alpha, paint) => { ctx.globalAlpha = alpha; paint(); ctx.globalAlpha = 1; };

  function prepare(state) {
    const { sky, weather } = state;
    const wet = weather === 'rain' || weather === 'storm';
    const name = sky === 'day' ? (weather === 'clear' ? 'day' : 'grey') : sky === 'dusk' && wet ? 'night' : sky;
    const p = PALETTES[name];
    const back = layer(W, H);
    back.box(p.sky, 0, 0, W, H);
    (p.glow || []).forEach((color, i) => back.box(color, 0, H - ROAD - 78 + i * 13, W, H));
    const clear = weather === 'clear';
    if (clear && name !== 'night') {
      const noon = Math.min(1, Math.max(0, state.sunAt));
      const y = name === 'dusk' ? H - ROAD - 58 : 34 - Math.round(20 * Math.sin(noon * Math.PI));
      back.disc(p.orb, Math.round(W * (.1 + .8 * noon)), y, 7);
    }
    if (clear && name === 'night') {
      const mx = Math.round(W * .8);
      back.disc(p.orb, mx, 16, 7);
      back.disc(p.sky, mx - 4, 14, 6);
    }
    const city = layer(W, H);
    const cranes = towers(city, W, H, p);
    street(city, W, H, p, wet);

    const rnd = random(5);
    const many = { clear: state.someCloud ? 2 : 0, cloudy: 6, rain: 7, storm: 8, fog: 0 }[weather];
    const count = Math.ceil(many * Math.max(.5, W / 360));
    const clouds = Array.from({ length: count }, (_, i) => ({
      art: cloudShape(rnd, p.cloud), x: ((i + rnd() * .6) / count) * (W + 80), y: 2 + Math.floor(rnd() * 24), speed: .06 + rnd() * .08,
    }));
    const stars = clear && name === 'night' ? Array.from({ length: Math.round(W / 6) }, () => [Math.floor(rnd() * W), Math.floor(rnd() * (H - ROAD - 40))]) : [];
    const drops = wet ? Array.from({ length: Math.round(W * (weather === 'storm' ? .5 : .32)) }, (_, i) => [rnd() * (W + 40), rnd() * H, 3 + (i % 3), 8 + (i % 3) * 2]) : [];
    return { p, name, wet, weather, back, city, cranes, clouds, stars, drops, dark: name === 'night' || name === 'dusk' };
  }

  function draw() {
    if (!view) return;
    const { p, dark } = view;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.drawImage(view.back.canvas, 0, 0);
    // Each star dims and comes back in its turn.
    view.stars.forEach(([x, y], i) => {
      const turn = (i * 7 + t / 8) % 13;
      faded(turn < 2 ? Math.abs(1 - turn) : 1, () => box(i % 4 ? p.soft : p.fg, x, y, 1, 1));
    });
    view.clouds.forEach(c => ctx.drawImage(c.art, snap((c.x + t * c.speed) % (W + 80)) - 70, c.y));

    // One bolt every nine seconds, so it never strobes. It holds briefly, then fades.
    const flash = view.weather === 'storm' ? t % 90 : 90;
    if (flash < 5) {
      const bx = Math.round(W * (.3 + .5 * (Math.floor(t / 90) % 3) / 3));
      faded(Math.min(1, (5 - flash) / 3), () => [[0, 0], [-3, 9], [2, 18], [-2, 27], [1, 36]].forEach(([dx, dy]) => box(p.orb, bx + dx, 14 + dy, 3, 9)));
    }

    ctx.drawImage(view.city.canvas, 0, 0);
    // The crane's warning light swells and dims every two seconds.
    if (dark) faded(Math.min(1, Math.max(0, .5 + Math.sin(t * Math.PI / 10))), () => view.cranes.forEach(([x, y]) => box('#ef6a4c', x, y, 2, 1)));

    const trainRun = W + 200;
    drawTrain(box, ((t * 2) % trainRun) - 80, H - DECK, p, dark || view.name === 'grey');
    const autoRun = W + 160;
    drawAuto(box, autoRun - 80 - ((t * .8 + 60) % autoRun), H - WALK - 2, dark);

    if (view.wet) {
      for (let i = 0; i < W / 9; i++) {
        const x = (i * 37 + t * 1.25) % (W + 6) - 6;
        box(p.wet, x, H - ROAD + 2 + (i * 5) % (ROAD - WALK - 3), 3 + (i % 3), 1);
      }
      // Longer drops fall faster, which reads as nearer. All of them lean the same way.
      view.drops.forEach(([x, y, len, fall]) => box(p.wet, wrap(x - t * fall / 4, W + 40), (y + t * fall) % (H - WALK), 1, len));
    }

    if (view.weather === 'fog') {
      faded(.3, () => {
        for (let band = 0; band < 5; band++) {
          for (let x = 0; x < W; x += 8) {
            const top = snap(H - 14 - band * 14 - 4 * Math.sin((x + band * 50 + t / 4) / 26));
            box(dark ? '#8fa79b' : '#dfe7e0', x, top, 8, H - top);
          }
        }
      });
    }

    if (ghost) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      faded(ghostAlpha, () => ctx.drawImage(ghost, 0, 0));
    }
  }

  return {
    PALETTE: () => view.p,
    size(w, h, scale) {
      if (w === W && h === H && scale === k) return;
      W = w;
      H = h;
      k = scale;
      canvas.width = W * k;
      canvas.height = H * k;
      ctx.imageSmoothingEnabled = false; // resizing a canvas resets this
      ghost = null;
    },
    // With keep, the current picture stays on top until fade() has taken it to 0.
    set(state, keep = false) {
      if (keep) {
        const copy = layer(canvas.width, canvas.height);
        copy.ctx.drawImage(canvas, 0, 0);
        ghost = copy.canvas;
        ghostAlpha = 1;
      } else ghost = null;
      view = prepare(state);
      draw();
    },
    fade(alpha) { ghostAlpha = alpha; if (alpha <= 0) ghost = null; },
    tick(seconds) { t += seconds * 10; draw(); },
  };
}

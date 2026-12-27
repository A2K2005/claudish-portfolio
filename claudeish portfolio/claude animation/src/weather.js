// The current weather, from what the nearest airport actually observed.
// Open-Meteo only supplies sunrise, sunset and a backup: its "current" weather is a forecast model's estimate,
// and it reported a thunderstorm over Gurgaon on a dry night.

const OLD = 2 * 60 * 60 * 1000; // airports report every half hour, so anything older than this is stale
const DAY = 24 * 60 * 60 * 1000;

const minutes = iso => { const [h, m] = iso.split('T')[1].split(':'); return h * 60 + +m; };

async function ask(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response;
}

// Reads a METAR, the coded report every airport publishes, e.g.
// "VIDP 272030Z 32006KT 0800 R28/P2000 MIFG SCT100 17/15 Q1019 NOSIG". Returns null if it is unreadable or old.
export function parseMetar(text, now = Date.now()) {
  // What follows these words is a forecast or a remark, not the weather now.
  const words = text.trim().split(/\s(?:NOSIG|TEMPO|BECMG|RMK)\b/)[0].split(/\s+/);
  const time = words.map(w => w.match(/^(\d\d)(\d\d)(\d\d)Z$/)).find(Boolean);
  if (!time) return null;
  // Only the day of the month is given, so a report from the 31st read on the 1st belongs to last month.
  const today = new Date(now);
  const at = back => Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - back, +time[1], +time[2], +time[3]);
  const seen = at(0) - now > DAY ? at(1) : at(0);
  if (Math.abs(now - seen) > OLD) return null;

  // Weather groups are pairs of letters: -RA light rain, TSRA thunderstorm with rain, MIFG shallow fog.
  // RE (recent) and VC (nearby) are left out, because neither is happening at the airport.
  const groups = words.slice(1).filter(w => /^[+-]?(MI|BC|PR|DR|BL|SH|TS|FZ|DZ|RA|SN|SG|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PO|SQ|FC|SS|DS)+$/.test(w));
  const has = pattern => groups.some(g => pattern.test(g.replace(/^[+-]/, '')));
  const cover = pattern => words.some(w => pattern.test(w));
  const sight = words.find(w => /^\d{4}$/.test(w)); // metres
  const temp = words.map(w => w.match(/^(M?)(\d\d)\/(M?\d\d|\/\/)?$/)).find(Boolean);

  let weather = 'clear';
  if (has(/^(..)*TS/)) weather = 'storm';
  else if (has(/^(..)*(RA|DZ|SH)/)) weather = 'rain';
  else if (has(/^(FZ)?FG/) || (sight && +sight < 1000)) weather = 'fog';
  else if (cover(/^(BKN|OVC|VV)/)) weather = 'cloudy';
  return { weather, someCloud: cover(/^(FEW|SCT)/), temp: temp ? (temp[1] ? -temp[2] : +temp[2]) : null };
}

// WMO weather codes. Rain and storms count as cloudy: the model is too often wrong about them to draw a downpour.
export function weatherOf(code) {
  if (code <= 2) return 'clear';
  return code === 45 || code === 48 ? 'fog' : 'cloudy';
}

export async function readWeather({ airport, lat, lon, zone }) {
  const [model, report] = await Promise.allSettled([
    ask(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + `&current=temperature_2m,weather_code&daily=sunrise,sunset&forecast_days=1&timezone=${encodeURIComponent(zone)}`)
      .then(r => r.json())
      .then(({ current, daily }) => ({
        weather: weatherOf(current.weather_code), someCloud: current.weather_code === 2, temp: Math.round(current.temperature_2m),
        rise: minutes(daily.sunrise[0]), set: minutes(daily.sunset[0]),
      })),
    ask(`https://metar.vatsim.net/${airport}`).then(r => r.text()).then(text => parseMetar(text)),
  ]);
  if (!model.value && !report.value) throw new Error('No weather source answered');
  const reading = { ...model.value, ...report.value };
  // A report can leave the temperature out.
  return { ...reading, temp: reading.temp ?? model.value?.temp ?? null };
}

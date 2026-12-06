// =========================================================
// weather.js — today's weather in Fayetteville.
// Gets the forecast from Open-Meteo (free, no account or key),
// then boils it down to what a stylist cares about:
//   - how cold it FEELS during your day (wind chill included)
//   - will it rain or snow?
//   - a "band": cold / cool / mild / warm / hot
// It saves the result for an hour so the app opens instantly
// and doesn't ask the internet every time.
// =========================================================

const LOCATION = {
  name: 'Fayetteville',
  lat: 36.0626,
  lon: -94.1574,
  timezone: 'America/Chicago',
};

let currentWeather = null;   // the summary below, or null if we don't have one
let weatherStatus = 'idle';  // 'loading' | 'ready' | 'error'

// ---------------------------------------------------------
// Get the weather: from the saved copy if it's fresh, otherwise online.
// "async" means this function waits for the internet without freezing the app.
// ---------------------------------------------------------
async function loadWeather(force = false) {
  const cached = loadJSON(STORAGE_KEYS.weather, null);
  const fresh = cached &&
    Date.now() - cached.fetchedAt < 60 * 60 * 1000 &&   // less than an hour old
    cached.summary.date === todayKey();                  // and from today

  if (fresh && !force) {
    currentWeather = cached.summary;
    weatherStatus = 'ready';
    return currentWeather;
  }

  weatherStatus = 'loading';
  try {
    const raw = await fetchForecast();
    currentWeather = summarizeWeather(raw, new Date());
    saveJSON(STORAGE_KEYS.weather, { fetchedAt: Date.now(), summary: currentWeather });
    weatherStatus = 'ready';
  } catch (err) {
    console.warn('Weather failed:', err.message);
    // Offline? Use the last saved weather from today if we have it
    if (cached && cached.summary.date === todayKey()) {
      currentWeather = cached.summary;
      weatherStatus = 'ready';
    } else {
      currentWeather = null;
      weatherStatus = 'error';
    }
  }
  return currentWeather;
}

// Ask Open-Meteo for today's + tomorrow's hourly forecast
async function fetchForecast() {
  const params = new URLSearchParams({
    latitude: LOCATION.lat,
    longitude: LOCATION.lon,
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: LOCATION.timezone,
    forecast_days: 2,
  });

  // Give up after 8 seconds so a bad connection doesn't hang the app
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal: controller.signal });
    if (!response.ok) throw new Error('Weather server said ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------
// Boil 48 hours of numbers down to "your day".
// Your day = 7am to 5pm (school + after). If you open the app
// after 3pm, it looks at the next 6 hours instead.
// ---------------------------------------------------------
function summarizeWeather(raw, now) {
  const h = raw.hourly;
  const hours = h.time.map((time, i) => ({
    date: time.slice(0, 10),          // "2026-12-06"
    hour: Number(time.slice(11, 13)), // 7
    temp: h.temperature_2m[i],
    feels: h.apparent_temperature[i],
    rain: h.precipitation_probability[i] ?? 0,
    code: h.weather_code[i],
    wind: h.wind_speed_10m[i],
  }));

  const today = todayKey();
  const nowHour = now.getHours();
  let windowHours;
  let windowLabel;
  if (nowHour < 15) {
    const start = Math.max(7, nowHour);
    windowHours = hours.filter(x => x.date === today && x.hour >= start && x.hour <= 17);
    windowLabel = `${formatHour(start)}–5pm`;
  } else {
    const startIndex = hours.findIndex(x => x.date === today && x.hour === nowHour);
    windowHours = hours.slice(Math.max(0, startIndex), startIndex + 6);
    windowLabel = 'next 6 hours';
  }
  if (windowHours.length === 0) windowHours = hours.slice(0, 12); // safety net

  const round = Math.round;
  const pick = (key) => windowHours.map(x => x[key]);
  const feelsLow = round(Math.min(...pick('feels')));
  const feelsHigh = round(Math.max(...pick('feels')));
  const rainChance = Math.max(...pick('rain'));
  // The "worst" weather of the day, for the icon and label. Rain/snow only
  // counts in hours where it's actually likely (40%+), so a 25% chance
  // doesn't make the whole day say "Rain".
  const worstCode = windowHours
    .filter(x => severity(x.code) < 3 || x.rain >= 40)
    .reduce((worst, x) => severity(x.code) > severity(worst) ? x.code : worst, 0);
  const snowy = windowHours.some(x => isSnow(x.code) && x.rain >= 40);

  const summary = {
    date: today,
    windowLabel,
    low: round(Math.min(...pick('temp'))),
    high: round(Math.max(...pick('temp'))),
    feelsLow,
    feelsHigh,
    rainChance,
    wind: round(Math.max(...pick('wind'))),
    code: worstCode,
    wet: rainChance >= 50 || snowy,
    snowy,
    band: tempBand(feelsLow, feelsHigh),
  };
  summary.advice = weatherAdvice(summary);
  return summary;
}

// cold / cool / mild / warm / hot, from how it FEELS
function tempBand(feelsLow, feelsHigh) {
  if (feelsHigh >= 85) return 'hot';
  if (feelsLow < 40) return 'cold';
  if (feelsLow < 55) return 'cool';
  if (feelsHigh >= 75) return 'warm';
  return 'mild';
}

// One line a stylist would say to you
function weatherAdvice(w) {
  const tips = {
    cold: `Cold out, feels like ${w.feelsLow}°. Warm jacket on.`,
    cool: `Cool start, feels like ${w.feelsLow}°. Bring a jacket.`,
    mild: `Mild day. A light layer is optional.`,
    warm: `Warm day, up to ${w.feelsHigh}°. Keep it light.`,
    hot:  `Hot, feels like ${w.feelsHigh}°. Breathable pieces only.`,
  };
  let text = tips[w.band];
  if (w.snowy) text += ' Snow possible: boots.';
  else if (w.wet) text += ` ${w.rainChance}% chance of rain: boots and a water-friendly jacket.`;
  return text;
}

// A short code for "what kind of weather" (used to notice when it changes)
function weatherKey(w) {
  return w ? `${w.band}|${w.wet ? 'wet' : 'dry'}` : 'none';
}

// ---- Weather codes (the WMO standard Open-Meteo uses) ----
function isSnow(code) { return (code >= 71 && code <= 77) || code === 85 || code === 86; }

function severity(code) {
  if (code >= 95) return 6;                 // thunderstorm
  if (isSnow(code)) return 5;               // snow
  if (code >= 61 && code <= 82) return 4;   // rain / showers
  if (code >= 51 && code <= 57) return 3;   // drizzle
  if (code === 45 || code === 48) return 2; // fog
  if (code >= 1 && code <= 3) return 1;     // clouds
  return 0;                                 // clear
}

function weatherIcon(code) {
  return ['☀️', '⛅', '🌫️', '🌦️', '🌧️', '❄️', '⛈️'][severity(code)];
}

function weatherLabel(code) {
  return ['Clear', 'Partly cloudy', 'Foggy', 'Drizzle', 'Rain', 'Snow', 'Storms'][severity(code)];
}

function formatHour(hour) {
  const suffix = hour < 12 ? 'am' : 'pm';
  return `${hour % 12 || 12}${suffix}`;
}

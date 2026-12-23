const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const message = document.getElementById("message");
const emptyEl = document.getElementById("empty");
const currentEl = document.getElementById("current");
const hourlyEl = document.getElementById("hourly");
const forecastEl = document.getElementById("forecast");
const fx = document.getElementById("fx");

// Everything the page needs to remember
const state = { place: null, data: null, selected: 0 };

const weatherCodes = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Violent showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail",
};

function describe(code) {
  return weatherCodes[code] || "Unknown";
}

// Weather code (+ day or night) -> theme, icon, and animation type
function getTheme(code, isDay = true) {
  if (code === 0 || code === 1) {
    return {
      theme: "clear",
      icon: isDay ? "sun" : "moon",
      effect: isDay ? "sun" : "stars",
    };
  }
  if (code === 2) {
    return {
      theme: "partly",
      icon: isDay ? "partly-day" : "partly-night",
      effect: "clouds",
    };
  }
  if (code === 3) return { theme: "cloudy", icon: "cloud", effect: "clouds" };
  if (code === 45 || code === 48)
    return { theme: "fog", icon: "fog", effect: "fog" };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { theme: "rain", icon: "rain", effect: "rain" };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { theme: "snow", icon: "snow", effect: "snow" };
  }
  if (code >= 95) return { theme: "storm", icon: "storm", effect: "storm" };
  return {
    theme: "partly",
    icon: isDay ? "partly-day" : "partly-night",
    effect: "clouds",
  };
}

/* ---------- SVG icons ---------- */

const CLOUD_PATH =
  "M20 44h26a10 10 0 0 0 1.5-19.9A14 14 0 0 0 20.6 27 8.5 8.5 0 0 0 20 44z";
let iconCounter = 0;

function cloud(fill, transform) {
  return `<path d="${CLOUD_PATH}" fill="${fill}" transform="${transform || ""}"/>`;
}

// The drawing itself (used inside the chart too)
function iconInner(kind) {
  const id = `moon${iconCounter++}`; // each moon needs its own mask id

  const moon = `
    <defs>
      <mask id="${id}">
        <rect width="64" height="64" fill="#fff"/>
        <circle cx="40" cy="24" r="13" fill="#000"/>
      </mask>
    </defs>
    <circle cx="30" cy="32" r="17" fill="#F4F1C9" mask="url(#${id})"/>`;

  switch (kind) {
    case "sun":
      return `<g class="spin"><path d="M49 32h7M44 44l5 5M32 49v7M20 44l-5 5M15 32H8M20 20l-5-5M32 15V8M44 20l5-5" stroke="#FFC83D" stroke-width="3" stroke-linecap="round" fill="none"/></g>
              <circle cx="32" cy="32" r="11" fill="#FFC83D"/>`;
    case "moon":
      return moon;
    case "partly-day":
      return `<circle cx="24" cy="24" r="9" fill="#FFC83D"/>
              <path d="M24 11V7M11 24H7M15 15l-3-3M33 15l3-3M15 33l-3 3" stroke="#FFC83D" stroke-width="3" stroke-linecap="round" fill="none"/>
              ${cloud("#FFFFFF", "translate(6 8)")}`;
    case "partly-night":
      return `<g transform="translate(-8 -8) scale(.85)">${moon}</g>
              ${cloud("#E4EAF5", "translate(6 8)")}`;
    case "cloud":
      return `${cloud("#B8C6D6", "translate(-8 -4)")}${cloud("#F2F6FA", "translate(2 4)")}`;
    case "rain":
      return `${cloud("#9FB4CA", "translate(0 -4)")}
              <path d="M23 48l-3 8M33 48l-3 8M43 48l-3 8" stroke="#4DA3FF" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    case "snow":
      return `${cloud("#C9DBEE", "translate(0 -4)")}
              <circle cx="23" cy="50" r="2.6" fill="#fff"/><circle cx="32" cy="56" r="2.6" fill="#fff"/><circle cx="41" cy="50" r="2.6" fill="#fff"/>`;
    case "storm":
      return `${cloud("#6B7A8F", "translate(0 -4)")}
              <polygon points="35,36 26,50 32,50 29,62 41,45 35,45 40,36" fill="#FFC83D"/>`;
    case "fog":
      return `${cloud("#DDE4EB", "translate(0 -6)")}
              <path d="M14 44h36M20 51h30M14 58h24" stroke="#A9B7C6" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    default:
      return "";
  }
}

function iconSvg(kind) {
  return `<svg class="wx-icon" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${iconInner(kind)}</svg>`;
}

/* ---------- Background animations ---------- */

let currentFx = "";
const rand = (min, max) => Math.random() * (max - min) + min;

function particle(className, style) {
  const el = document.createElement("span");
  el.className = className;
  el.style.cssText = style || "";
  fx.appendChild(el);
}

function addRain(scale) {
  for (let i = 0; i < 70 * scale; i++) {
    particle(
      "drop",
      `left:${rand(0, 120)}%;height:${rand(40, 70)}px;opacity:${rand(0.3, 0.7)};` +
        `animation-duration:${rand(0.6, 1.1)}s;animation-delay:${rand(-1.5, 0)}s`,
    );
  }
}

function addStars(scale, count) {
  for (let i = 0; i < count * scale; i++) {
    const s = rand(1, 3);
    particle(
      "star",
      `left:${rand(0, 100)}%;top:${rand(0, 70)}%;width:${s}px;height:${s}px;` +
        `animation-duration:${rand(2, 5)}s;animation-delay:${rand(-5, 0)}s`,
    );
  }
}

function setEffect(type, isDay) {
  const key = type + (isDay ? "-day" : "-night");
  if (key === currentFx) return; // already showing it, avoid restarting
  currentFx = key;
  fx.innerHTML = "";

  const scale = window.innerWidth < 600 ? 0.6 : 1; // fewer particles on phones

  switch (type) {
    case "sun":
      particle("sun-rays");
      particle("sun-glow");
      break;
    case "stars":
      particle("moon-glow");
      addStars(scale, 70);
      break;
    case "clouds":
      if (!isDay) addStars(scale, 30);
      for (let i = 0; i < 5; i++) {
        particle(
          "cloud",
          `top:${rand(2, 55)}%;width:${rand(220, 420)}px;height:${rand(70, 130)}px;` +
            `opacity:${rand(0.35, 0.7)};animation-duration:${rand(50, 90)}s;animation-delay:${rand(-90, 0)}s`,
        );
      }
      break;
    case "fog":
      for (let i = 0; i < 3; i++) {
        particle(
          "fogband",
          `top:${18 + i * 24}%;animation-duration:${rand(30, 50)}s;animation-delay:${-i * 10}s`,
        );
      }
      break;
    case "rain":
      addRain(scale);
      break;
    case "snow":
      for (let i = 0; i < 60 * scale; i++) {
        const s = rand(3, 8);
        particle(
          "flake",
          `left:${rand(0, 100)}%;width:${s}px;height:${s}px;opacity:${rand(0.5, 0.95)};` +
            `animation-duration:${rand(7, 14)}s;animation-delay:${rand(-14, 0)}s;--drift:${rand(-8, 8)}vw`,
        );
      }
      break;
    case "storm":
      addRain(scale);
      particle("flash");
      break;
  }
}

function applyTheme(code, isDay) {
  const { theme, effect } = getTheme(code, isDay);
  const body = document.body;
  [...body.classList]
    .filter((c) => c.startsWith("theme-"))
    .forEach((c) => body.classList.remove(c));
  body.classList.add(`theme-${theme}`);
  body.classList.toggle("is-night", !isDay);
  setEffect(effect, isDay);
}

/* ---------- Searching ---------- */

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s\-_'’.,]/g, "");
}

async function fetchJson(url, errorText) {
  let res;
  try {
    res = await fetch(url);
  } catch {
    throw new Error("Network problem. Check your internet connection.");
  }
  if (!res.ok) throw new Error(errorText);
  return res.json();
}

async function searchPlaces(name, count) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=${count}`;
  const data = await fetchJson(url, "Could not search for the city.");
  return data.results || [];
}

async function getCoordinates(city) {
  const wanted = normalize(city);
  if (wanted.length < 2) throw new Error("Please type at least 2 letters.");

  let results = await searchPlaces(city.trim(), 10);

  if (results.length === 0 && wanted.length >= 3) {
    const broad = await searchPlaces(wanted.slice(0, 4), 100);
    results = broad.filter((p) => normalize(p.name) === wanted);
  }

  if (results.length === 0) {
    throw new Error(`No city found for "${city}". Check the spelling.`);
  }
  return results.find((p) => normalize(p.name) === wanted) || results[0];
}

async function getWeather(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day` +
    `&hourly=temperature_2m,weather_code,precipitation_probability,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,` +
    `precipitation_probability_max,wind_speed_10m_max,sunrise,sunset` +
    `&timezone=auto`;
  return fetchJson(url, "Could not load the weather.");
}

// Turns coordinates into a city name (free, no key, only for the user's own location)
async function getPlaceName(lat, lon) {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("lookup failed");
    const info = await res.json();
    const name = info.city || info.locality || info.principalSubdivision;
    if (name) return { name, country: info.countryName || "" };
  } catch {
    // fall through to the default below
  }
  return { name: "Your location", country: "" };
}

// "Bahir Dar, Ethiopia", or just the name if there is no country
function placeLabel(place) {
  return place.country ? `${place.name}, ${place.country}` : place.name;
}

/* ---------- Showing the data ---------- */

function dayName(dateText, long) {
  const date = new Date(dateText + "T00:00:00"); // keeps the date in local time
  return date.toLocaleDateString("en-US", { weekday: long ? "long" : "short" });
}

function val(value, unit) {
  return value === null || value === undefined ? "–" : `${value}${unit}`;
}

// Main card: the selected day
function showSelected() {
  const { place, data, selected } = state;
  const d = data.daily;
  const isToday = selected === 0;

  const code = isToday ? data.current.weather_code : d.weather_code[selected];
  const temp = isToday
    ? data.current.temperature_2m
    : d.temperature_2m_max[selected];
  const isDay = isToday ? data.current.is_day === 1 : true;
  const { icon } = getTheme(code, isDay);

  // [label, value, minor] - "minor" chips are hidden on very short screens
  const details = [];
  if (isToday) {
    details.push([
      "Humidity",
      val(data.current.relative_humidity_2m, "%"),
      false,
    ]);
    details.push([
      "Wind now",
      val(data.current.wind_speed_10m, " km/h"),
      false,
    ]);
  } else {
    details.push([
      "Max wind",
      val(d.wind_speed_10m_max[selected], " km/h"),
      false,
    ]);
  }
  details.push([
    "High / Low",
    `${Math.round(d.temperature_2m_max[selected])}° / ${Math.round(d.temperature_2m_min[selected])}°`,
    false,
  ]);
  details.push([
    "Chance of rain",
    val(d.precipitation_probability_max[selected], "%"),
    false,
  ]);
  details.push(["Sunrise", d.sunrise[selected].slice(11, 16), true]);
  details.push(["Sunset", d.sunset[selected].slice(11, 16), true]);

  currentEl.innerHTML = `
    <div class="fade">
      <div class="place">
        <h2>${placeLabel(place)}</h2>
        <p class="when">${isToday ? "Now" : dayName(d.time[selected], true)}</p>
      </div>
      <div class="hero">
        <div class="icon-big">${iconSvg(icon)}</div>
        <div class="hero-text">
          <p class="temp">${Math.round(temp)}°C</p>
          <p class="condition">${describe(code)}</p>
        </div>
      </div>
      <div class="details">
        ${details
          .map(
            ([label, value, minor]) =>
              `<div class="detail${minor ? " minor" : ""}"><span>${label}</span>${value}</div>`,
          )
          .join("")}
      </div>
    </div>
  `;
  currentEl.classList.remove("hidden");

  applyTheme(code, isDay);
}

/* ---------- 24-hour chart ---------- */

// The 24 hours to show for the selected day
function hourlySlice() {
  const { data, selected } = state;
  const h = data.hourly;
  const currentHour = Number(data.current.time.slice(11, 13));

  // Today: next 24 hours from now. Other days: 00:00 to 23:00.
  const start = selected === 0 ? currentHour : selected * 24;

  const list = [];
  for (let k = 0; k < 24; k++) {
    const i = start + k;
    if (i >= h.time.length) break;
    list.push({
      label: selected === 0 && k === 0 ? "Now" : h.time[i].slice(11, 16),
      temp: h.temperature_2m[i],
      code: h.weather_code[i],
      isDay: h.is_day[i] === 1,
      rain: h.precipitation_probability[i] || 0,
    });
  }
  return list;
}

// Turns points into a smooth curve (Catmull-Rom converted to Bezier)
function smoothPath(pts) {
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
  }
  return d;
}

function showHourly() {
  const { data, selected } = state;
  const title =
    selected === 0
      ? "Next 24 hours"
      : `${dayName(data.daily.time[selected], true)} by hour`;

  hourlyEl.classList.remove("hidden");
  hourlyEl.innerHTML = `
    <div class="hourly-head">
      <h3>${title}</h3>
      <small>line: temperature · bars: rain chance</small>
    </div>
    <div class="chart" id="chart"></div>
  `;
  drawChart();
}

// Draws the chart to fit exactly the space it has
function drawChart() {
  const box = document.getElementById("chart");
  if (!box || !state.data) return;

  const W = Math.round(box.clientWidth);
  const H = Math.round(Math.min(box.clientHeight, 320));
  if (W < 120 || H < 90) return;

  const list = hourlySlice();
  const n = list.length;
  const padX = 26;
  const stepX = (W - padX * 2) / (n - 1);

  const iconSize = Math.max(18, Math.min(32, H * 0.16));
  const topY = 4 + iconSize + 26; // top of the curve
  const barMax = Math.max(10, Math.min(24, H * 0.12)); // tallest rain bar
  const barBase = H - 22; // bottom of the rain bars
  const timeY = H - 6; // time labels
  const botY = Math.max(topY + 12, barBase - barMax - 8); // bottom of the curve

  const temps = list.map((p) => p.temp);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const yOf = (t) =>
    max === min
      ? (topY + botY) / 2
      : botY - ((t - min) / (max - min)) * (botY - topY);

  const pts = list.map((p, i) => ({ x: padX + i * stepX, y: yOf(p.temp) }));
  const line = smoothPath(pts);
  const areaBottom = botY + 10;
  const area = `${line} L${pts[n - 1].x} ${areaBottom} L${pts[0].x} ${areaBottom} Z`;

  const barW = Math.max(2, stepX * 0.45);
  let bars = "";
  let marks = "";
  let hover = "";

  list.forEach((p, i) => {
    const x = pts[i].x;

    // Rain chance bar
    const h = (p.rain / 100) * barMax;
    if (h > 0.5) {
      bars += `<rect x="${x - barW / 2}" y="${barBase - h}" width="${barW}" height="${h}" rx="1.5" style="fill:var(--accent);opacity:.45"/>`;
    }

    // Tooltip area for every hour
    hover += `<rect x="${x - stepX / 2}" y="0" width="${stepX}" height="${H}" fill="transparent"><title>${p.label} · ${Math.round(p.temp)}° · ${p.rain}% rain</title></rect>`;

    // Icon, dot, temperature and time every 4 hours
    if (i % 4 === 0) {
      const { icon } = getTheme(p.code, p.isDay);
      marks += `
        <svg class="mini-icon" x="${x - iconSize / 2}" y="4" width="${iconSize}" height="${iconSize}" viewBox="0 0 64 64">${iconInner(icon)}</svg>
        <circle cx="${x}" cy="${pts[i].y}" r="4.5" style="fill:var(--accent)" stroke="#fff" stroke-width="1.5"/>
        <text x="${x}" y="${pts[i].y - 10}" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${Math.round(p.temp)}°</text>
        <text x="${x}" y="${timeY}" text-anchor="middle" font-size="12" fill="currentColor" opacity=".75">${p.label}</text>`;
    }
  });

  box.innerHTML = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style="stop-color:var(--accent);stop-opacity:.45"/>
          <stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/>
        </linearGradient>
      </defs>
      ${bars}
      <path d="${area}" fill="url(#areaGrad)"/>
      <path d="${line}" fill="none" style="stroke:var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${marks}
      ${hover}
    </svg>`;
}

/* ---------- 5-day cards ---------- */

function showForecast() {
  const d = state.data.daily;
  forecastEl.innerHTML = "";
  forecastEl.classList.remove("hidden");

  for (let i = 0; i < 5; i++) {
    const { icon } = getTheme(d.weather_code[i], true);
    const name = i === 0 ? "Today" : dayName(d.time[i], false);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "day" + (i === state.selected ? " active" : "");
    btn.dataset.index = i;
    btn.setAttribute("aria-label", `${name}: ${describe(d.weather_code[i])}`);
    btn.innerHTML = `
      <strong>${name}</strong>
      <div class="icon">${iconSvg(icon)}</div>
      <div class="range">${Math.round(d.temperature_2m_max[i])}°/${Math.round(d.temperature_2m_min[i])}°</div>
      <div class="desc">${describe(d.weather_code[i])}</div>
    `;
    forecastEl.appendChild(btn);
  }
}

function render() {
  emptyEl.classList.add("hidden");
  showSelected();
  showForecast();
  showHourly(); // last, so the chart measures its final size
}

// One listener for all 5 cards (event delegation)
forecastEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".day");
  if (!btn) return;
  state.selected = Number(btn.dataset.index);
  render();
});

// Redraw the chart when the window size changes
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (state.data) drawChart();
  }, 150);
});

/* ---------- Search flow ---------- */

/* ---------- Loading state ---------- */

const layoutEl = document.querySelector(".layout");
const locateBtn = document.getElementById("locate-btn");
const EMPTY_TEXT = "Search for a city to see its weather.";

function setLoading(on, text) {
  layoutEl.classList.toggle("is-loading", on);

  // Nothing on screen yet: show a spinner in the big empty card
  if (!state.data) {
    emptyEl.classList.remove("hidden");
    emptyEl.innerHTML = on
      ? `<div class="loader"><div class="spinner"></div><p>${text}</p></div>`
      : EMPTY_TEXT;
  }
}

/* ---------- Loading flow (used by search and by location) ---------- */

let loadId = 0;

// Runs a task that returns { place, data }, shows the loading state,
// and applies the result only if no newer request was started meanwhile.
async function runLoad(task, loadingText) {
  const id = ++loadId;
  message.textContent = state.data ? "Loading..." : "";
  setLoading(true, loadingText);

  try {
    const result = await task();
    if (id !== loadId) return; // a newer request replaced this one

    state.place = result.place;
    state.data = result.data;
    state.selected = 0;
    if (result.inputValue !== undefined) input.value = result.inputValue;
    render();
    message.textContent = "";
  } catch (err) {
    if (id !== loadId) return;
    console.error(err);
    message.textContent = err.message || "Something went wrong.";
  } finally {
    if (id === loadId) setLoading(false);
  }
}

/* ---------- Search by city ---------- */

function search(city) {
  return runLoad(async () => {
    const place = await getCoordinates(city);
    const data = await getWeather(place.latitude, place.longitude);
    localStorage.setItem("lastCity", city);
    return { place, data };
  }, "Loading weather...");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = input.value.trim();
  if (city) search(city);
});

/* ---------- Use my location ---------- */

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser doesn't support location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err) => {
        const messages = {
          1: "Location permission was denied. Allow it in your browser settings, or search for a city.",
          2: "Couldn't find your location. Try searching for a city.",
          3: "Finding your location took too long. Try again.",
        };
        reject(new Error(messages[err.code] || "Couldn't get your location."));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });
}

function useMyLocation() {
  locateBtn.classList.add("busy");
  runLoad(async () => {
    const pos = await getPosition();
    const { latitude, longitude } = pos.coords;
    const [place, data] = await Promise.all([
      getPlaceName(latitude, longitude),
      getWeather(latitude, longitude),
    ]);
    return {
      place: { ...place, latitude, longitude },
      data,
      inputValue: place.name === "Your location" ? "" : place.name,
    };
  }, "Finding your location...").finally(() =>
    locateBtn.classList.remove("busy"),
  );
}

locateBtn.addEventListener("click", useMyLocation);

/* ---------- Start ---------- */

// Returning visitors get their last city; new visitors get a default one
const lastCity = localStorage.getItem("lastCity");
const startCity = lastCity || "Addis Ababa";
input.value = startCity;
search(startCity);

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

// Hava durumu kodları -> Türkçe açıklama ve emoji
const WEATHER_CODES = {
  0: { text: "Açık", icon: "☀️", night: "🌙" },
  1: { text: "Çoğunlukla açık", icon: "🌤️", night: "🌙" },
  2: { text: "Parçalı bulutlu", icon: "⛅", night: "☁️" },
  3: { text: "Kapalı", icon: "☁️", night: "☁️" },
  45: { text: "Sisli", icon: "🌫️", night: "🌫️" },
  48: { text: "Kırağılı sis", icon: "🌫️", night: "🌫️" },
  51: { text: "Hafif çise", icon: "🌦️", night: "🌧️" },
  53: { text: "Çise", icon: "🌦️", night: "🌧️" },
  55: { text: "Yoğun çise", icon: "🌧️", night: "🌧️" },
  56: { text: "Dondurucu çise", icon: "🌧️", night: "🌧️" },
  57: { text: "Yoğun dondurucu çise", icon: "🌧️", night: "🌧️" },
  61: { text: "Hafif yağmurlu", icon: "🌦️", night: "🌧️" },
  63: { text: "Yağmurlu", icon: "🌧️", night: "🌧️" },
  65: { text: "Şiddetli yağmur", icon: "🌧️", night: "🌧️" },
  66: { text: "Dondurucu yağmur", icon: "🌧️", night: "🌧️" },
  67: { text: "Şiddetli dondurucu yağmur", icon: "🌧️", night: "🌧️" },
  71: { text: "Hafif karlı", icon: "🌨️", night: "🌨️" },
  73: { text: "Karlı", icon: "❄️", night: "❄️" },
  75: { text: "Yoğun kar", icon: "❄️", night: "❄️" },
  77: { text: "Kar taneleri", icon: "❄️", night: "❄️" },
  80: { text: "Hafif sağanak", icon: "🌦️", night: "🌧️" },
  81: { text: "Sağanak yağış", icon: "🌧️", night: "🌧️" },
  82: { text: "Şiddetli sağanak", icon: "⛈️", night: "⛈️" },
  85: { text: "Hafif kar sağanağı", icon: "🌨️", night: "🌨️" },
  86: { text: "Yoğun kar sağanağı", icon: "❄️", night: "❄️" },
  95: { text: "Gök gürültülü fırtına", icon: "⛈️", night: "⛈️" },
  96: { text: "Dolulu fırtına", icon: "⛈️", night: "⛈️" },
  99: { text: "Şiddetli dolulu fırtına", icon: "⛈️", night: "⛈️" },
};

// Sayfadaki elemanlar
const app = document.querySelector(".app");
const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const errorBox = document.getElementById("error");
const geoBtn = document.getElementById("geo-btn");
const recentBox = document.getElementById("recent");
const unitBtn = document.getElementById("unit-toggle");

const el = {
  city: document.getElementById("city"),
  date: document.getElementById("date"),
  icon: document.getElementById("icon"),
  temp: document.getElementById("temp"),
  desc: document.getElementById("desc"),
  feels: document.getElementById("feels"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
};

// --- API fonksiyonları ---

async function getCoordinates(city) {
  const url = `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=tr`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Şehir araması başarısız oldu.");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error(`"${city}" bulunamadı. Yazımı kontrol edip tekrar dene.`);
  }

  const { name, latitude, longitude, country } = data.results[0];
  return { name, latitude, longitude, country };
}

async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m",
    hourly: "temperature_2m,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: 7,
    temperature_unit: unit,
    wind_speed_unit: unit === "fahrenheit" ? "mph" : "kmh",
    timezone: "auto",
  });

  const response = await fetch(`${WEATHER_URL}?${params}`);

  if (!response.ok) {
    throw new Error("Hava durumu verisi alınamadı.");
  }

  return await response.json();
}

// --- Ekrana basma ---

function formatDate() {
  return new Date().toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function renderWeather(location, weather) {
  const info = WEATHER_CODES[weather.weather_code] || {
    text: "Bilinmiyor",
    icon: "❓",
    night: "❓",
  };
  const isDay = weather.is_day === 1;

   el.city.textContent = location.country
    ? `${location.name}, ${location.country}`
    : location.name;
  el.date.textContent = formatDate();
  el.icon.textContent = isDay ? info.icon : info.night;
  el.temp.textContent = `${Math.round(weather.temperature_2m)}°`;
  el.desc.textContent = info.text;
  el.feels.textContent = `${Math.round(weather.apparent_temperature)}°`;
  el.humidity.textContent = `%${weather.relative_humidity_2m}`;
    el.wind.textContent = `${Math.round(weather.wind_speed_10m)} ${
    unit === "fahrenheit" ? "mph" : "km/s"
  }`;
 
  applyTheme(weather.weather_code, isDay);
}
// Kod + gündüz/gece bilgisinden emoji bul
function getIcon(code, isDay) {
  const info = WEATHER_CODES[code];
  if (!info) return "❓";
  return isDay ? info.icon : info.night;
}
const effectsBox = document.getElementById("effects");

// Hava durumu kodundan tema belirle
function getTheme(code, isDay) {
  if ([95, 96, 99].includes(code)) return "storm";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain";
  if ([45, 48].includes(code)) return "fog";
  if ([2, 3].includes(code)) return "cloudy";
  return isDay ? "clear-day" : "clear-night";
}

// Efekt elemanları üret
function createParticles(count, className, styleFn) {
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const span = document.createElement("span");
    span.className = className;
    Object.assign(span.style, styleFn());
    fragment.appendChild(span);
  }

  effectsBox.appendChild(fragment);
}

const random = (min, max) => Math.random() * (max - min) + min;

function renderEffects(theme) {
  effectsBox.innerHTML = "";

  if (theme === "rain" || theme === "storm") {
    createParticles(theme === "storm" ? 90 : 60, "drop", () => ({
      left: `${random(0, 100)}%`,
      animationDuration: `${random(0.5, 1.1)}s`,
      animationDelay: `${random(-1, 0)}s`,
      opacity: random(0.4, 0.9),
    }));
  }

  if (theme === "snow") {
    createParticles(45, "flake", () => {
      const size = random(4, 9);
      return {
        left: `${random(0, 100)}%`,
        width: `${size}px`,
        height: `${size}px`,
        animationDuration: `${random(6, 12)}s`,
        animationDelay: `${random(-12, 0)}s`,
        opacity: random(0.5, 1),
      };
    });
  }

  if (theme === "clear-night") {
    createParticles(40, "star", () => {
      const size = random(1, 3);
      return {
        left: `${random(0, 100)}%`,
        top: `${random(0, 100)}%`,
        width: `${size}px`,
        height: `${size}px`,
        animationDuration: `${random(2, 5)}s`,
        animationDelay: `${random(-5, 0)}s`,
      };
    });
  }
}

function applyTheme(code, isDay) {
  const theme = getTheme(code, isDay);
  document.body.dataset.theme = theme;
  renderEffects(theme);
}

// Saatlik tahmin: şu andan itibaren 24 saat
function renderHourly(data) {
  const { hourly, current } = data;

  // İçinde bulunduğumuz saatin başlangıcı (örn. "2026-12-02T14:00")
  const currentHour = current.time.slice(0, 13) + ":00";
  const startIndex = hourly.time.findIndex((t) => t >= currentHour);

  const items = [];
  for (let i = startIndex; i < startIndex + 24 && i < hourly.time.length; i++) {
    const isNow = i === startIndex;
    const label = isNow ? "Şimdi" : hourly.time[i].slice(11, 16);
    const icon = getIcon(hourly.weather_code[i], hourly.is_day[i] === 1);
    const temp = Math.round(hourly.temperature_2m[i]);

    items.push(`
      <div class="hour ${isNow ? "now" : ""}">
        <span class="hour-time">${label}</span>
        <span class="hour-icon">${icon}</span>
        <span class="hour-temp">${temp}°</span>
      </div>
    `);
  }

  hourlyList.innerHTML = items.join("");
}

// 7 günlük tahmin
function renderDaily(daily) {
  const items = daily.time.map((dateStr, i) => {
    const name =
      i === 0
        ? "Bugün"
        : new Date(dateStr + "T00:00:00").toLocaleDateString("tr-TR", {
            weekday: "long",
          });
    const icon = getIcon(daily.weather_code[i], true);
    const max = Math.round(daily.temperature_2m_max[i]);
    const min = Math.round(daily.temperature_2m_min[i]);

    return `
      <li class="day">
        <span class="day-name">${name}</span>
        <span class="day-icon">${icon}</span>
        <span class="day-temps">${max}°<span class="min">${min}°</span></span>
      </li>
    `;
  });

  dailyList.innerHTML = items.join("");
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.add("visible");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.remove("visible");
}
const hourlyList = document.getElementById("hourly-list");
const dailyList = document.getElementById("daily-list");

// --- Ana akış ---

// --- Kalıcı ayarlar (localStorage) ---

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Depolama kapalıysa uygulama yine çalışsın
  }
}

// --- Durum ---

let unit = readStorage("unit", "celsius");
let currentLocation = null;
const MAX_RECENT = 5;

// --- Birim anahtarı ---

function updateUnitButton() {
  unitBtn.innerHTML = `
    <span class="${unit === "celsius" ? "active" : ""}">°C</span>
    <span class="${unit === "fahrenheit" ? "active" : ""}">°F</span>
  `;
}

unitBtn.addEventListener("click", () => {
  unit = unit === "celsius" ? "fahrenheit" : "celsius";
  writeStorage("unit", unit);
  updateUnitButton();

  if (currentLocation) {
    loadLocation(currentLocation);
  }
});

// --- Son aramalar ---

function getRecent() {
  return readStorage("recentCities", []);
}

function saveRecent(name) {
  const list = getRecent().filter((c) => c.toLowerCase() !== name.toLowerCase());
  list.unshift(name);
  writeStorage("recentCities", list.slice(0, MAX_RECENT));
  renderRecent();
}

function renderRecent() {
  recentBox.innerHTML = "";

  getRecent().forEach((city) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = city;
    btn.addEventListener("click", () => {
      input.value = "";
      loadCity(city);
    });
    recentBox.appendChild(btn);
  });
}

// --- Veri yükleme ---

// Koordinatı belli bir konumun hava durumunu yükler
async function loadLocation(location) {
  clearError();
  app.classList.add("loading");

  try {
    const data = await getWeather(location.latitude, location.longitude);
    currentLocation = location;
    renderWeather(location, data.current);
    renderHourly(data);
    renderDaily(data.daily);
    return true;
  } catch (error) {
    showError(error.message);
    return false;
  } finally {
    app.classList.remove("loading");
  }
}

// Şehir adıyla arar, bulursa yükler ve son aramalara ekler
async function loadCity(city) {
  clearError();
  app.classList.add("loading");

  try {
    const location = await getCoordinates(city);
    const ok = await loadLocation(location);
    if (ok) saveRecent(location.name);
  } catch (error) {
    showError(error.message);
  } finally {
    app.classList.remove("loading");
  }
}

// --- Konumumu kullan ---

function useMyLocation() {
  if (!navigator.geolocation) {
    showError("Tarayıcın konum özelliğini desteklemiyor.");
    return;
  }

  geoBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      geoBtn.disabled = false;
      loadLocation({
        name: "Konumum",
        country: "",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    },
    () => {
      geoBtn.disabled = false;
      showError("Konum alınamadı. Tarayıcıda konum iznini kontrol et.");
    },
    { timeout: 10000 }
  );
}

geoBtn.addEventListener("click", useMyLocation);

// --- Arama formu ---

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = input.value.trim();

  if (!city) {
    showError("Lütfen bir şehir adı yaz.");
    return;
  }

  loadCity(city);
  input.blur();
});

// --- Başlangıç ---

updateUnitButton();
renderRecent();
loadCity(getRecent()[0] || "İstanbul");
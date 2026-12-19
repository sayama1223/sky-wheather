
const API_BASE = "https://api.open-meteo.com/v1";
const GEO_BASE = "https://geocoding-api.open-meteo.com/v1";

let currentUnit = "C";
let currentLocation = null;

const elements = {
  cityInput: document.getElementById("cityInput"),
  searchBtn: document.getElementById("searchBtn"),
  locationBtn: document.getElementById("locationBtn"),
  temperature: document.getElementById("temperature"),
  cityName: document.getElementById("cityName"),
  weatherDescription: document.getElementById("weatherDescription"),
  weatherIcon: document.getElementById("weatherIcon"),
  feelsLike: document.getElementById("feelsLike"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  uv: document.getElementById("uv"),
  rain: document.getElementById("rain"),
  hourlyForecast: document.getElementById("hourlyForecast"),
  dailyForecast: document.getElementById("dailyForecast"),
  unitC: document.getElementById("unitC"),
  unitF: document.getElementById("unitF")
};

const weatherCodes = {
  0: ["Clear Sky", "☀️"],
  1: ["Mainly Clear", "🌤️"],
  2: ["Partly Cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Foggy", "🌫️"],
  48: ["Rime Fog", "🌫️"],
  51: ["Light Drizzle", "🌦️"],
  53: ["Moderate Drizzle", "🌦️"],
  55: ["Heavy Drizzle", "🌧️"],
  61: ["Light Rain", "🌧️"],
  63: ["Moderate Rain", "🌧️"],
  65: ["Heavy Rain", "🌧️"],
  71: ["Light Snow", "🌨️"],
  73: ["Moderate Snow", "❄️"],
  75: ["Heavy Snow", "❄️"],
  80: ["Rain Showers", "🌦️"],
  81: ["Moderate Showers", "🌧️"],
  82: ["Heavy Showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with Hail", "⛈️"],
  99: ["Heavy Thunderstorm", "⛈️"]
};

function getWeatherInfo(code) {
  return weatherCodes[code] || ["Unknown Weather", "🌡️"];
}

function convertTemperature(value) {
  if (currentUnit === "F") {
    return Math.round((value * 9) / 5 + 32);
  }
  return Math.round(value);
}

function showTemperature(value) {
  return `${convertTemperature(value)}°${currentUnit}`;
}

async function searchCity(city) {
  if (!city.trim()) {
    alert("Please enter a city name.");
    return;
  }

  try {
    elements.searchBtn.disabled = true;
    elements.searchBtn.textContent = "Searching...";

    const response = await fetch(
      `${GEO_BASE}/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!response.ok) throw new Error("City search failed");

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      alert("City not found. Please try another city.");
      return;
    }

    const location = data.results[0];

    currentLocation = {
      name: location.name,
      country: location.country || "",
      latitude: location.latitude,
      longitude: location.longitude
    };

    await loadWeather();
  } catch (error) {
    console.error(error);
    alert("Unable to search city. Please check your internet connection.");
  } finally {
    elements.searchBtn.disabled = false;
    elements.searchBtn.textContent = "Search";
  }
}

async function loadWeather() {
  if (!currentLocation) return;

  try {
    const { latitude, longitude } = currentLocation;

    const url =
      `${API_BASE}/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,` +
      `is_day,precipitation,weather_code,wind_speed_10m` +
      `&hourly=temperature_2m,precipitation_probability,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max` +
      `&timezone=auto&forecast_days=5`;

    const response = await fetch(url);

    if (!response.ok) throw new Error("Weather data unavailable");

    const data = await response.json();

    updateCurrentWeather(data);
    updateHourlyForecast(data);
    updateDailyForecast(data);
  } catch (error) {
    console.error(error);
    alert("Unable to load weather data. Please try again.");
  }
}

function updateCurrentWeather(data) {
  const current = data.current;
  const [description, icon] = getWeatherInfo(current.weather_code);

  elements.cityName.textContent =
    `${currentLocation.name}, ${currentLocation.country}`;

  elements.temperature.textContent = showTemperature(
    current.temperature_2m
  );

  elements.weatherDescription.textContent = description;
  elements.weatherIcon.textContent = icon;

  elements.feelsLike.textContent =
    showTemperature(current.apparent_temperature);

  elements.humidity.textContent =
    `${current.relative_humidity_2m}%`;

  elements.wind.textContent =
    `${Math.round(current.wind_speed_10m)} km/h`;

  elements.uv.textContent =
    data.daily.uv_index_max[0] ?? "--";

  elements.rain.textContent =
    `${data.daily.precipitation_probability_max[0] ?? 0}%`;
}

function updateHourlyForecast(data) {
  const hourly = data.hourly;
  const container = elements.hourlyForecast;

  if (!container) return;

  container.innerHTML = "";

  const now = new Date();
  let startIndex = hourly.time.findIndex(
    time => new Date(time) >= now
  );

  if (startIndex < 0) startIndex = 0;

  for (let i = startIndex; i < startIndex + 12; i++) {
    if (i >= hourly.time.length) break;

    const date = new Date(hourly.time[i]);
    const hour = date.toLocaleTimeString([], {
      hour: "numeric",
      hour12: true
    });

    const [, icon] = getWeatherInfo(hourly.weather_code[i]);

    const card = document.createElement("div");
    card.className = "hourly-card";

    card.innerHTML = `
      <p>${hour}</p>
      <span class="forecast-icon">${icon}</span>
      <h3>${showTemperature(hourly.temperature_2m[i])}</h3>
      <small>${hourly.precipitation_probability[i] ?? 0}% rain</small>
    `;

    container.appendChild(card);
  }
}

function updateDailyForecast(data) {
  const daily = data.daily;
  const container = elements.dailyForecast;

  if (!container) return;

  container.innerHTML = "";

  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(daily.time[i] + "T12:00:00");

    const day = date.toLocaleDateString("en-US", {
      weekday: "short"
    });

    const [description, icon] = getWeatherInfo(
      daily.weather_code[i]
    );

    const card = document.createElement("div");
    card.className = "daily-card";

    card.innerHTML = `
      <div>
        <strong>${day}</strong>
        <small>${description}</small>
      </div>

      <span class="forecast-icon">${icon}</span>

      <div class="daily-temperatures">
        <strong>${showTemperature(daily.temperature_2m_max[i])}</strong>
        <span>${showTemperature(daily.temperature_2m_min[i])}</span>
      </div>
    `;

    container.appendChild(card);
  }
}

function setTemperatureUnit(unit) {
  currentUnit = unit;

  if (elements.unitC) {
    elements.unitC.classList.toggle("active", unit === "C");
  }

  if (elements.unitF) {
    elements.unitF.classList.toggle("active", unit === "F");
  }

  if (currentLocation) {
    loadWeather();
  }
}

function getCurrentLocation() {
  if (!navigator.geolocation) {
    alert("Location services are not supported by this browser.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async position => {
      currentLocation = {
        name: "My Location",
        country: "",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      await loadWeather();
    },
    () => {
      alert("Location permission was denied. Please search for a city.");
    }
  );
}

// Event listeners
elements.searchBtn?.addEventListener("click", () => {
  searchCity(elements.cityInput.value);
});

elements.cityInput?.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    searchCity(elements.cityInput.value);
  }
});

elements.locationBtn?.addEventListener("click", getCurrentLocation);

elements.unitC?.addEventListener("click", () => {
  setTemperatureUnit("C");
});

elements.unitF?.addEventListener("click", () => {
  setTemperatureUnit("F");
});

// Default city
window.addEventListener("DOMContentLoaded", () => {
  searchCity("Mumbai");
});

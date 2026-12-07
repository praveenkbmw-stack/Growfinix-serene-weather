const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const CACHE_DURATION = 10 * 60 * 1000;
const REQUEST_TIMEOUT = 10000;

const $ = (id) => document.getElementById(id);
const form = $("search-form");
const cityInput = $("city-input");
const searchButton = $("search-button");
const locationButton = $("location-button");
const statusBox = $("status");
const suggestionsBox = $("suggestions");
const weatherContent = $("weather-content");
const welcomeState = $("welcome-state");

let lastRequest = null;
let suggestionResults = [];

const weatherMap = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Dense drizzle", "🌧️"],
  56: ["Freezing drizzle", "🌧️"], 57: ["Freezing drizzle", "🌧️"],
  61: ["Slight rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  66: ["Freezing rain", "🌧️"], 67: ["Heavy freezing rain", "🌧️"],
  71: ["Slight snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"],
  77: ["Snow grains", "🌨️"], 80: ["Rain showers", "🌦️"], 81: ["Rain showers", "🌧️"],
  82: ["Violent rain showers", "⛈️"], 85: ["Snow showers", "🌨️"], 86: ["Heavy snow showers", "❄️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"], 99: ["Thunderstorm with hail", "⛈️"]
};

function showStatus(message, type = "info", retry = false) {
  statusBox.replaceChildren();
  statusBox.className = `status ${type}`;
  statusBox.hidden = false;
  const messageSpan = document.createElement("span");
  messageSpan.textContent = message;
  statusBox.append(messageSpan);
  if (retry) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = " Try again";
    button.className = "inline-retry";
    button.style.cssText = "margin-left:8px;border:0;background:transparent;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;font-weight:700";
    button.addEventListener("click", () => {
      if (lastRequest?.type === "city") searchCity(lastRequest.city);
      else if (lastRequest?.type === "coords") loadWeather(lastRequest.latitude, lastRequest.longitude, lastRequest.place);
    });
    statusBox.append(button);
  }
}

function hideStatus() { statusBox.hidden = true; }

function setLoading(isLoading, message = "Finding a little sunshine...") {
  searchButton.disabled = isLoading;
  locationButton.disabled = isLoading;
  if (isLoading) showStatus(message, "loading");
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Weather service returned ${response.status}. Please try again.`);
    const data = await response.json();
    if (data.error) throw new Error(data.reason || "The weather service could not process this request.");
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The request took too long. Please check your connection and try again.");
    if (error instanceof TypeError) throw new Error("Unable to connect. Please check your internet connection.");
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function cacheKey(latitude, longitude) {
  return `serene-weather:${Number(latitude).toFixed(3)}:${Number(longitude).toFixed(3)}`;
}

async function loadWeather(latitude, longitude, placeName) {
  lastRequest = { type: "coords", latitude, longitude, place: placeName };
  setLoading(true, "Gathering the latest weather...");
  suggestionsBox.hidden = true;
  try {
    const key = cacheKey(latitude, longitude);
    let data;
    const cached = localStorage.getItem(key);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.savedAt < CACHE_DURATION) data = parsed.data;
      } catch { localStorage.removeItem(key); }
    }

    if (!data) {
      const params = new URLSearchParams({
        latitude, longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure",
        daily: "temperature_2m_max,temperature_2m_min,sunrise,sunset,weather_code",
        timezone: "auto"
      });
      data = await fetchJson(`${FORECAST_URL}?${params}`);
      if (!data.current || !data.daily) throw new Error("Weather information is incomplete. Please try another location.");
      try { localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data })); } catch { /* Storage may be unavailable. */ }
    }
    renderWeather(data, placeName);
    hideStatus();
    weatherContent.hidden = false;
    welcomeState.hidden = true;
  } catch (error) {
    showStatus(error.message || "Something went wrong. Please try again.", "error", true);
  } finally {
    searchButton.disabled = false;
    locationButton.disabled = false;
  }
}

async function searchCity(city) {
  const cleanCity = city.trim();
  if (cleanCity.length < 2) {
    showStatus("Please enter a city name with at least two characters.", "error");
    cityInput.focus();
    return;
  }
  lastRequest = { type: "city", city: cleanCity };
  setLoading(true, `Looking for ${cleanCity}...`);
  suggestionsBox.hidden = true;
  try {
    const params = new URLSearchParams({ name: cleanCity, count: "5", language: "en", format: "json" });
    const data = await fetchJson(`${GEOCODING_URL}?${params}`);
    if (!data.results?.length) throw new Error(`We couldn't find "${cleanCity}". Check the spelling and try again.`);
    suggestionResults = data.results;
    if (data.results.length > 1) {
      showSuggestions(data.results);
      const first = data.results[0];
      const place = [first.name, first.admin1, first.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
      await loadWeather(first.latitude, first.longitude, place);
    } else {
      const result = data.results[0];
      const place = [result.name, result.admin1, result.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
      await loadWeather(result.latitude, result.longitude, place);
    }
  } catch (error) {
    showStatus(error.message || "Unable to search for that city.", "error", true);
    searchButton.disabled = false;
    locationButton.disabled = false;
  }
}

function showSuggestions(results) {
  suggestionsBox.replaceChildren();
  results.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "suggestion";
    button.setAttribute("role", "option");
    button.textContent = [item.name, item.admin1, item.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
    button.addEventListener("click", () => {
      const place = [item.name, item.admin1, item.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
      cityInput.value = item.name;
      suggestionsBox.hidden = true;
      loadWeather(item.latitude, item.longitude, place);
    });
    suggestionsBox.append(button);
  });
  suggestionsBox.hidden = false;
}

function formatTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function renderWeather(data, placeName) {
  const current = data.current;
  const daily = data.daily;
  const [description, emoji] = weatherMap[current.weather_code] || ["Weather conditions", "🌤️"];
  $("place-name").textContent = placeName || "Your location";
  $("temperature").textContent = `${Math.round(current.temperature_2m)}°`;
  $("weather-emoji").textContent = emoji;
  $("weather-description").textContent = description;
  $("feels-like").textContent = `${Math.round(current.apparent_temperature)}°C`;
  $("humidity").textContent = `${current.relative_humidity_2m}%`;
  $("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  $("pressure").textContent = `${Math.round(current.surface_pressure)} hPa`;
  $("feels-metric").textContent = `${Math.round(current.apparent_temperature)}°C`;
  $("high").textContent = `${Math.round(daily.temperature_2m_max[0])}°C`;
  $("low").textContent = `${Math.round(daily.temperature_2m_min[0])}°C`;
  $("sunrise").textContent = formatTime(daily.sunrise[0]);
  $("sunset").textContent = formatTime(daily.sunset[0]);

  const date = new Date();
  $("weather-date").textContent = date.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
  $("local-time").textContent = `Updated ${formatTime(current.time)} · ${data.timezone || "Local time"}`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(cityInput.value);
});

locationButton.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    showStatus("Your browser does not support location services. Search for a city instead.", "error");
    return;
  }
  setLoading(true, "Finding your location...");
  navigator.geolocation.getCurrentPosition(
    (position) => loadWeather(position.coords.latitude, position.coords.longitude, "Your current location"),
    (error) => {
      searchButton.disabled = false;
      locationButton.disabled = false;
      const message = error.code === error.PERMISSION_DENIED
        ? "Location access was declined. You can search for a city instead."
        : error.code === error.TIMEOUT
          ? "Finding your location took too long. Please try again."
          : "We couldn't find your location. Please search for a city.";
      showStatus(message, "error");
    },
    { enableHighAccuracy: false, timeout: REQUEST_TIMEOUT, maximumAge: 300000 }
  );
});

document.addEventListener("click", (event) => {
  if (!suggestionsBox.contains(event.target) && event.target !== cityInput) suggestionsBox.hidden = true;
});

cityInput.addEventListener("input", () => {
  if (!cityInput.value.trim()) suggestionsBox.hidden = true;
});

// Show a useful default city on first visit; users can search for any location.
searchCity("Chennai");

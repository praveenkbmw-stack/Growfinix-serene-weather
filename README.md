# Serene Weather 🌿

A peaceful, responsive weather application built with HTML, CSS, and vanilla JavaScript. It uses the free Open-Meteo Geocoding and Forecast APIs and does not require an API key.

## Features

- Search for cities around the world
- Choose among multiple matching locations
- Current temperature, feels-like temperature, humidity, wind speed, and pressure
- Today's high/low temperatures, sunrise, and sunset
- Weather descriptions and icons based on WMO weather codes
- Browser geolocation (requires user permission and a secure context such as HTTPS or localhost)
- Loading, error, timeout, and retry states
- Ten-minute local cache for weather responses
- Responsive sage-green nature-inspired interface

## Project files

```text
serene-weather/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Run locally

1. Download or clone this project.
2. Open the folder in Visual Studio Code.
3. Start a local static server, for example with the VS Code Live Server extension.
4. Open the local URL shown by Live Server.

You can also use any static file server. Geolocation works on `localhost` and HTTPS sites; browsers generally block it on ordinary insecure HTTP pages.

## API flow

1. The Geocoding API searches the city name and returns matching places with latitude and longitude.
2. The Forecast API receives those coordinates and returns current conditions and daily summary values.
3. JavaScript uses `fetch()` and `async/await` to request and process the JSON responses.
4. The page updates the weather cards after a successful response. Loading and error messages keep the user informed if a request is still running or fails.

### API endpoints

- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`
- Forecast: `https://api.open-meteo.com/v1/forecast`
- Documentation: https://open-meteo.com/en/docs

Weather data is provided by [Open-Meteo](https://open-meteo.com/). This project is intended for non-commercial use under Open-Meteo's free API terms. Review the current [terms of use](https://open-meteo.com/en/terms) before publishing or changing the use of this project.

## Publish on GitHub

1. Create a new repository on GitHub.
2. Upload `index.html`, `style.css`, `script.js`, and `README.md` to the repository.
3. Commit the files.
4. Your source code is now available in the repository.

## Deploy on Vercel

1. Sign in to https://vercel.com/ using your GitHub account.
2. Select **Add New → Project**.
3. Import the Serene Weather repository.
4. Keep the framework preset as **Other**.
5. Leave build and output settings empty (this is a static HTML project).
6. Select **Deploy**.

## Deploy on Netlify

1. Sign in to https://www.netlify.com/.
2. Choose **Add new site → Import an existing project**.
3. Connect GitHub and select the repository.
4. Leave the build command blank and set the publish directory to `.`.
5. Deploy the site.

## Notes

- No API key, backend, database, or build step is required.
- The browser location feature asks for permission and works on HTTPS or localhost.
- The free Open-Meteo service has usage limits and no guaranteed uptime. Avoid excessive repeated requests.
- The app caches successful weather responses in local storage for ten minutes.

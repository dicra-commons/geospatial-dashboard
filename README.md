# DiCRA Geospatial Dashboard

Map dashboard for the DiCRA geospatial layers: vegetation, crop, soil, water, weather, socio-economic and infrastructure data for the states and union territories of India.
Live at [dicra.nabard.org/geospatial](https://dicra.nabard.org/geospatial/).

## Features

- Pick a state, then a layer and a date, and see it as a raster or as district and subdistrict values
- Compare two layers or two dates side by side with a swipe map
- Click the map or draw a shape to see the trend at that place
- Rank districts, search for places and download data

## Architecture

```mermaid
flowchart LR
    user[Browser] --> app[React app]
    app -->|layer list, dates, trends, place search| api[DiCRA API]
    app -->|Cloud Optimized GeoTIFF, PMTiles| data[Object storage behind a CDN]
    api --> db[(PostgreSQL)]
    api --> data
```

The app is a static single page application. There is no server of its own.

1. The API returns the layers of a state, their dates and the address of the file for each date.
2. MapLibre reads that file straight from storage with HTTP range requests, so only the visible part is downloaded. Rasters are Cloud Optimized GeoTIFF files, vectors are PMTiles archives.
3. Trends and values for a point or a shape come from the API, which reads the Zarr time series.

| Folder | What it holds |
|---|---|
| `src/pages/Dashboard` | main map page, layer selection and side panel |
| `src/pages/Analysis` | compare page with two layer panels |
| `src/components/Map` | map views, drawing, legends and basemaps |
| `src/redux` | store and slices |
| `src/api` | API client |
| `src/utils` | layer names, colours, dates, formatting |
| `src/layout` | page frame, sidebar and region dialog |

## Technology stack

| Area | Used |
|---|---|
| Language | TypeScript 5.9 |
| Framework | React 19, React Router 7 |
| Build | Vite 7 |
| Styling | Tailwind CSS 4, Radix UI, Lucide icons |
| State | Redux Toolkit, redux-persist |
| Maps | MapLibre GL JS 6, PMTiles, maplibre-cog-protocol, geotiff.js, Mapbox GL Draw, Turf.js |
| Charts and tables | ApexCharts, Recharts, TanStack Table |
| Data | axios, jose, Day.js, Papa Parse |

## Run it locally

You need Node.js 22 or 20.19 and later.

```bash
npm install
npm run dev
```

The API encrypts some of its responses. Put the shared key in `.env.local`, which is not committed:

```
VITE_REACT_JOSE_KEY=<the same value as JOSE_KEY in the API>
```

## Build

There are two build targets, each with its own committed settings file that holds public addresses only.

```bash
npm run build:prod       # reads .env.production, writes dist/
npm run build:preprod    # reads .env.preprod, writes dist-preprod/
```

Each build ends with `scripts/check-build.mjs`, which stops when a required setting is missing or when the output belongs to the other target.
To host your own copy, change the addresses in the settings files and the base path in `package.json`, and replace the analytics IDs in `index.html` with your own.

## Licence

The code is under the [MIT licence](LICENSE). Names, logos, fonts and third party data keep their own terms.

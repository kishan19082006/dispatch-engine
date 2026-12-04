# Dispatch Engine – Real-Time Urban Ride-Hailing & Fleet Dispatch

**Live demo:** _paste your Vercel link here_

## Problem
Naive dispatch assigns the single closest driver to each request, causing cross-city pickups and
undersupplied zones. During demand spikes (a concert ending, heavy rain), crude surge rules swing between
extreme multipliers every few minutes, so drivers chase vanishing surge zones and riders keep refreshing.
This app groups nearby requests for better driver assignment and stabilizes surge pricing during spikes.

*Assumption:* the city is a simulated 6×6 grid of zones (A1–F6); distance is measured in zone blocks.

## Features
- Ride requests: add, edit, delete, search, filter by status, validation, empty states, toasts
- Driver fleet: add, edit, delete, search, filter, duplicate-name validation
- **Problem-specific:** batched dispatch (group nearby requests, global shortest-pickup matching, 2-opt swap improvement)
- **Problem-specific:** per-zone surge pricing smoothed with an EMA and a ±0.15x per-tick step cap
- **Problem-specific:** "Simulate demand spike" (concert ends at the Arena zone C3)
- **Innovation:** live Naive vs Smart scoreboard (average pickup distance, surge swing, SVG sparklines)
- localStorage persistence and a "Reset demo data" button

## Tech stack
React 18, Vite 5, plain CSS. No other libraries (charts and map are hand-built SVG).

## Run locally
```bash
npm install
npm run dev
npm run build
```

## Mocked parts
No backend or database. Drivers, requests, GPS positions and demand noise are simulated client-side;
state is stored in localStorage. Surge "demand noise" (±2 requests per tick) is random and applied equally
to the naive and smoothed strategies so the comparison is fair.

## Screenshots
_Add screenshots here._

## Templates and libraries
Scaffolded from the Vite React template layout. No UI templates or component libraries.

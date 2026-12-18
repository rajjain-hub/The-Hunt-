# THE HUNT

A minimalist, dark-navy and metallic-silver **real-time stealth-deduction tactical shooter** set across a stylized **~5 km map of central Indore** (`Rajwada`, `Sarafa Bazaar`, `Chhappan Dukan`, `Bhawarkua`, `Lal Bagh Palace`, `Indore Junction`, `Regal Square`, `Palasia`, and `IIPS, DAVV`).

## Modes
- **Solo Levels:** Out-observe and eliminate the hidden AI Traitor across progressively tougher timed levels before it clears the arena. Runs 100% locally in the browser.
- **Play with Friends (Online Rooms):** One player creates a room as Host (2–6 real players, default 4; optional AI decoy bots, match timer, and skills) and shares the 6-character room code. The server secretly assigns the Traitor role so neither the Host nor other clients can see it.

## Core Mechanics
- **Heartbeat Ring Clue:** Every player radiates a calm, steady expanding ring. The Traitor's ring beats faster and flickers right before and after striking—100% readable with sound muted.
- **Death Area Markers:** Whenever a Survivor is eliminated, that Indore zone is marked on the main map, pulsed on the circular minimap, and flashed briefly on the top alert banner.
- **High-Stakes Fire:** Everyone is armed. Eliminating an innocent Survivor eliminates the shooter instead.
- **Special Skills:**
  - **Survivor — Manipulate (`M`):** Temporarily makes a nearby target's heartbeat ring look fast and shaky.
  - **Traitor — Fake Survivor (`F`):** 5-second last-chance mask where striking the Traitor counts as hitting a Survivor.
- **Safe Zone Boundary:** The shrinking circular Indore perimeter blocks movement and projectiles from crossing outside.

## Controls
- **Desktop:** `WASD` / Arrow Keys to move · Mouse cursor to aim · Left-click (or `Space`) to Fire · `M` / `F` for skills · `Esc` to pause.
- **Mobile:** On-screen virtual joystick to move · Drag right side (or auto-aim) + `FIRE` and skill buttons.

## Running & Deployment
- **Node.js (WebSocket + HTTP, recommended for lowest latency):**
  ```bash
  npm install
  npm start
  ```
  Serves on port `3000` with live WebSockets (`ws`) and automatic `/api/*` support. Works on Render, Railway, Fly.io, or local LAN.
- **Vercel (Static + Serverless `/api/*`):**
  `npm run build` outputs frontend assets into `public/` and `vercel.json` routes `/api/*` to `api/index.js`.
  For multi-instance **Play with Friends** reliability on Vercel, attach an **Upstash Redis / Vercel KV** store (`KV_REST_API_URL` & `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`) in your Vercel environment variables.

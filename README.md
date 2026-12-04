# Smart Room Monitor

Responsive Next.js dashboard for an ESP8266 room occupancy and smart lighting system.

## Run locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and add the Firebase Web SDK values to connect to Realtime Database. The app listens to `/room` with `onValue` and writes control changes with `update`. Without Firebase configuration it opens in Demo Mode automatically.

The expected `/room` shape is:

```json
{
  "occupancyCount": 0,
  "brightness": 310,
  "brightnessThreshold": 450,
  "lightState": false,
  "mode": "auto",
  "manualLightCommand": false,
  "lastUpdated": 1733200000
}
```
# Smart-Lighting-System

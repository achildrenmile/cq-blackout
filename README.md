# CQ Blackout

*Radio until the lights come back on.*

A realistic 3D radio adventure in the browser. The Austrian town of Auenbruck goes dark: no power, no mobile network, no internet. You are a newcomer in a fictional emergency-radio team. With PMR, LoRa mesh, mountain repeaters, shortwave and the QO-100 satellite you keep the municipal blackout contact points (Leuchttürme) connected to the dispatch centre, and you help the population together with the fire brigade, ambulance, police and army until the lights come back on.

**Why this game:** to get people excited about radio, and to show what radio can do, for example in a blackout.

**Status: beta.** Play it at [cqblackout.oeradio.at](https://cqblackout.oeradio.at). Day 1 is playable from start to end (German). The idea and what comes later: [docs/concept.md](docs/concept.md).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # radio model, story and the mission on the real map
npm run build    # static files in dist/
```

Any WebGL 2 browser. PC: WASD, mouse, Shift to run, E action, R radio, T talk, L log, M map, Esc menu. Phone: left thumb walks, right thumb looks. `?q=low|medium|high` forces a graphics level.

## Choose

- **Who you are:** without a licence PMR, LoRa mesh and CB; with an amateur radio licence also 2 m, 70 cm and a station with repeater, DMR, SSB, CW, QO-100 and digital modes.
- **Season and weather:** all four seasons, with the weather and temperatures of an Alpine basin. It can change while you play.
- **Every game is different:** snow storm, hail, fog, a branch on the path or a failing generator come at random, as the season allows.

## Day 1

A woman at the Leuchtturm needs insulin for her father. You take the request, write the message and call the dispatch centre, but the Föhrenkogel is in the way. Carry a mesh node up the hill, close the gap, pass on three messages, and see help arrive.

The link budget is calculated on the real terrain and building heights: free-space loss, ground reflection, Fresnel zone, knife-edge diffraction. It is a game model, not a planning tool; the constants marked UNSURE in `src/radio/propagation.js` are estimates.

## Idea in one paragraph

The game shows how radio helps when everything else is down. Every request at a Leuchtturm becomes a message, every message needs a radio path, and the terrain decides whether it gets through. Between messages you travel the city to make links possible: climb the Föhrenkogel with an antenna, swap a repeater battery, place a mesh node in a radio shadow. The situation escalates over the days, but the message stays: help arrives.

## Take part

Everybody can help, with or without code or a radio licence: play and tell us how it was, send ideas for the next days, check the radio facts, or build something. How: [CONTRIBUTING.md](CONTRIBUTING.md) (German and English), or straight to the [issues](https://github.com/achildrenmile/cq-blackout/issues).

## Principles

- Runs in the browser, one code base; a local app later from the same code.
- Auenbruck is an invented stand-in: town, hill and street names do not exist. Terrain (Copernicus DEM) and buildings (OpenStreetMap) come from real map data, and so does the radio propagation. Sources: `docs/assets.md`.
- Fictional people, teams and buildings: no real persons, clubs or organisations by name, no protected emblems.
- Correct facts about emergency radio and blackout preparedness.

## License

Code: MIT, see [LICENSE](LICENSE). Third-party data and assets keep their own licences:

- **City data** in `public/data/city.bin` and `landcover.png`: derived from OpenStreetMap, © OpenStreetMap contributors, available under the [Open Database License (ODbL)](https://www.openstreetmap.org/copyright). Rebuild with `tools/build_data.py`.
- **Terrain** in `public/data/terrain.bin` and `far.bin`: produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved.
- **People, voices and surfaces:** see [docs/assets.md](docs/assets.md).

All persons, teams, callsigns and the role of every building are invented. In a real emergency call the emergency numbers and follow official information.

People: Microsoft Rocketbox Avatar Library, MIT, modified. Voices: generated with Qwen3-TTS, Apache 2.0, and Kyutai Pocket TTS, CC BY 4.0. Music: made for the game, MIT. Surfaces: ambientCG and Poly Haven, CC0. Details in [docs/assets.md](docs/assets.md).

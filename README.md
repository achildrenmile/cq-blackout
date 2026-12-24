# CQ Blackout

*Radio until the lights come back on.*

A realistic 3D radio adventure in the browser. Klagenfurt, Carinthia, goes dark: no power, no mobile network, no internet. You are a newcomer in a fictional emergency-radio team. With PMR, LoRa mesh, mountain repeaters, shortwave and the QO-100 satellite you keep the municipal blackout contact points (Leuchttürme) connected to the dispatch centre, and you help the population together with the fire brigade, ambulance, police and army until the lights come back on.

**Status: concept.** Requirements are still being worked out; there is no code yet. See [docs/concept.md](docs/concept.md).

## Idea in one paragraph

The game shows how radio helps when everything else is down. Every request at a Leuchtturm becomes a message, every message needs a radio path, and the real terrain of Klagenfurt decides whether it gets through. Between messages you travel the city to make links possible: climb the Kreuzbergl with an antenna, swap a repeater battery, place a mesh node in a radio shadow. The situation escalates over the days, but the message stays: help arrives.

## Principles

- Runs in the browser, one code base; a local app later from the same code.
- Real terrain (Copernicus DEM) and city data (OpenStreetMap), real radio propagation.
- Fictional people, teams and buildings: no real persons, clubs or organisations by name, no protected emblems.
- Correct facts about emergency radio and blackout preparedness.

## License

Code: MIT, see [LICENSE](LICENSE). Third-party data and assets keep their own licences and will be listed here (e.g. Copernicus DEM, OpenStreetMap under ODbL).

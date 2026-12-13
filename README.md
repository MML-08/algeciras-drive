# Algeciras Drive

Open **index.html** in a desktop browser with WebGL enabled. The game runs locally, including from a file URL. All runtime assets are included.

## Driving

- W/S or ↑/↓ to accelerate, brake and reverse. A/D or ←/→ to steer.
- Space for the handbrake. R centers the car on the nearest street.
- Q/E or drag to look around. C cycles through three camera positions.
- M opens the city map with eight fast-travel stops. V toggles sound.
- Esc pauses and lets you cycle between Auto, Low and High graphics. Low caps the rendering width at 960 pixels and reduces the scenery radius.

This is a stylized arcade free drive. Streets are widened, the ground is flat, and nearby roads can connect where real roads pass over each other. Driving is allowed in both directions. Building heights, unmapped frontages, monuments and the distant skyline are artistic approximations. The playable road network is clipped to the Algeciras municipal boundary. There is no live traffic or navigation service.

## Geography and credits

The included city.js database is adapted from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik Andalucía](https://download.geofabrik.de/europe/spain/andalucia.html) and is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It contains roads, buildings, land cover and the coastline in a local metre grid centered on 36.13° N, 5.44° W. East is positive X and south is positive Z.

Landmark references include the city's [sights](https://www.algeciras.es/es/ciudad/interesante/) and [beaches](https://www.algeciras.es/es/ciudad/naturaleza-y-playas/) guides and the Andalusian ports authority's [Punta Carnero lighthouse](https://www.puertosdeandalucia.es/la-agencia/calidad-y-medio-ambiente/arquitectura-y-patrimonio/faro-de-punta-carnero) description.

Three.js r160 is distributed under the MIT license in THREE-LICENSE.txt. Barlow and Barlow Condensed are distributed under the SIL Open Font License in OFL.txt.

## Development

There is no build step to play. To regenerate city.js on Windows, install Python packages osmium and shapely, download the Andalucía PBF from Geofabrik as %TEMP%\andalucia.osm.pbf, then run python extract.py followed by python build.py from the project root. Different OSM snapshots may change road geometry or require adjusting handcrafted scenery.

Run python smoke.py with Playwright and Google Chrome installed for a driving, fast travel and graphics smoke test. The printed frame rate is a short local sample while driving along the waterfront.

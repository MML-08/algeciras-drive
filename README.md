# Algeciras Drive

Open **index.html** in a desktop browser with WebGL enabled. The game requires a current browser with DecompressionStream support and runs locally, including from a file URL. All runtime assets are included.

## Driving

- W/S or ↑/↓ to accelerate, brake and reverse. A/D or ←/→ to steer.
- Space for the handbrake. R centers the car on the nearest street.
- Q/E or drag to look around. C cycles through three camera positions.
- M opens the city map with eight fast-travel stops. V toggles sound.
- Esc pauses and lets you cycle between Auto, Low and High graphics. Low caps the rendering width at 960 pixels and reduces the scenery radius.

This is a stylized arcade free drive. Streets are widened, and nearby roads can connect where real roads pass over each other. Driving is allowed in both directions. Building heights, unmapped frontages, monuments and the distant skyline are artistic approximations. The playable road network is clipped to the Algeciras municipal boundary. There is no live traffic or navigation service.

## Geography and credits

The included city.js database is adapted from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik Andalucía](https://download.geofabrik.de/europe/spain/andalucia.html) and is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It contains roads, buildings, land cover and the coastline in a local metre grid centered on 36.13° N, 5.44° W. East is positive X and south is positive Z.

Landmark references include the city's [sights](https://www.algeciras.es/es/ciudad/interesante/) and [beaches](https://www.algeciras.es/es/ciudad/naturaleza-y-playas/) guides and the Andalusian ports authority's [Punta Carnero lighthouse](https://www.puertosdeandalucia.es/la-agencia/calidad-y-medio-ambiente/arquitectura-y-patrimonio/faro-de-punta-carnero) description.

Three.js r160 is distributed under the MIT license in THREE-LICENSE.txt. Barlow and Barlow Condensed are distributed under the SIL Open Font License in OFL.txt.

## Terrain and visual references

The offline height field is derived from the [Instituto Geográfico Nacional digital terrain service](https://www.ign.es/web/ign/portal/ide-area-nodo-ide-ign) (MDT © IGN, Spain, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), combined with the OSM road and coast data credited above. The combined database is distributed under ODbL. The source tiles are decoded as Terrain-RGB, resampled to a local 6 m grid and smoothed along the road network. The nearest terrain tiles use the same height triangles for rendering and driving. Distant hills have lower resolution. The horizon beyond the local terrain is illustrative.

The street display shows metres above sea level and an approximate longitudinal grade over 14 m. A positive percentage means uphill in the direction the car faces. Elevation affects acceleration, body attitude and the chase camera. The model uses a single surface for bridges, underpasses and junctions. Exact road engineering profiles, cliff edges and elevations under buildings may differ from reality.

Palette and avenue references include [a Street View capture published by 20minutos](https://imagenes.20minutos.es/files/image_1920_1080/uploads/imagenes/2023/05/27/av-virgen-del-carmen-1.png), [another published by La Voz del Sur](https://www.lavozdelsur.es/actualidad/sociedad/tragedia-en-algeciras-muere-caer-por-hueco-ascensor_296214_102.html) and [local photography of Avenida Virgen del Carmen](https://www.horasur.com/media/horasur/images/2021/12/30/2021123021222989764.jpg). No Google image files are used by the game.

## Development

There is no build step to play. To regenerate city.js on Windows, install Python packages osmium and shapely, download the Andalucía PBF from Geofabrik as %TEMP%\andalucia.osm.pbf, then run python extract.py followed by python build.py from the project root. Different OSM snapshots may change road geometry or require adjusting handcrafted scenery.

To regenerate heights.js from city.js, install numpy, Pillow, requests and scipy and run python terrain.py. This downloads 63 IGN elevation tiles once and caches them under the system temporary directory. The compressed grid is bundled with the game.

Run python smoke.py with Playwright and Google Chrome installed for a driving, fast travel and graphics smoke test. The printed frame rate is a short local sample while driving along the waterfront.

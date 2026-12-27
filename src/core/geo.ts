// Local metric frame: x east, z south, origin at Hauptplatz. The position only places the map data on the globe.
export const ORIGIN = { lat: 46.6240, lon: 14.3076 };
export const BASE_Y = 440; // metres above sea level at world y = 0
const M_LAT = 111166;
const M_LON = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
export const toLocal = (lat: number, lon: number) => ({ x: (lon - ORIGIN.lon) * M_LON, z: -(lat - ORIGIN.lat) * M_LAT });
export const toLatLon = (x: number, z: number) => ({ lat: ORIGIN.lat - z / M_LAT, lon: ORIGIN.lon + x / M_LON });

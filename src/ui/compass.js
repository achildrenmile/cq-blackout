// Words for direction and distance. One place, so that the objective and the big map say the same.
import { formatDistance } from './dom.js';
const DIRS = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];

/** Compass direction of a turn in radians, clockwise from north. */
export const compass = (turn) => DIRS[((Math.round((turn / Math.PI) * 4) % 8) + 8) % 8];
/** Turn from one point to another, clockwise from north (-z). */
export const bearing = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
/** The same as an arrow, for a sheet with north up. */
export const compassArrow = (from, to) => '↑↗→↘↓↙←↖'[(Math.round((bearing(from, to) / Math.PI) * 4) + 8) % 8];

/**
 * way: { x, z: the next step, length: metres on foot to the target, out: the door, if the way begins indoors }, or null while there is none.
 * ready: here the player can do what he has come for.
 * -> { turn: to the next step, text: for the objective, goal: for the map, there }. Direction in words: always to the target itself.
 */
export function wayWords(player, target, way, ready = true) {
  const turn = bearing(player, way ?? target), left = way?.length ?? Math.hypot(target.x - player.x, target.z - player.z), close = left < 8 && !way?.out, there = close && (ready || left < 1.5);
  if (there) return { turn, there, text: `${target.label}, du bist da`, goal: 'Du bist am Ziel.' };
  if (close) return { turn, there, text: `${target.label}, gleich da`, goal: `Ziel: ${target.label}, gleich da.` };
  const dir = compass(bearing(way?.out ?? player, target)), far = way ? `${formatDistance(way.length)} ` : ''; // without a way no number: the straight line would be a wrong promise
  if (way?.out && way.length < 15) return { turn, there, text: `Hinaus, ${target.label} ist vor der Tür`, goal: `Ziel: ${target.label}, gleich vor der Tür.` };
  return way?.out ? { turn, there, text: `Hinaus, dann ${far}nach ${dir}en`, goal: `Ziel: ${target.label}, hinaus und dann ${far}nach ${dir}en.` }
    : { turn, there, text: `${far}${dir}, ${target.label}`, goal: `Ziel: ${target.label}, ${far}nach ${dir}en.` };
}

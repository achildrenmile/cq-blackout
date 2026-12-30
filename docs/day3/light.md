# Light of day three

`ctx.power` exists only on the third day, `?day=3` (`src/world/day3-power.ts`; the timing is pure in `day3-grid.ts`, the borders in `day3-quarters.ts`). All calls may be repeated in every frame: the same wish again changes nothing. Seconds 0 means at once.

| What the script needs | How |
|---|---|
| Glow behind the ridge at the beginning | `power.ridge = 1` (0 to 1). Set it in every frame to let it grow or fade. It stands in the west and is seen over the roofs from the whole yard |
| First pale line where the sun will rise, only under an open sky, not in winter | `power.dawn = k` (0 to 1), the light stays `night` |
| Whole town, gate lamp first | `power.set('all', 'on', 8, GATE_LAMP)`; `GATE_LAMP` is in `day3-lamps.ts`. The light spreads from there. Without a place the houses come by lot |
| A street browner with each plug, one lamp lighter | `power.sag('all', 0.25 + 0.2 * n)` and `power.relief(GATE_LAMP, n / 3)`; at the end `power.relief(null)` |
| The bang | `power.set('all', 'off')`. It also ends the brown |
| A quarter comes on | `power.set('linden', 'on', 8)` |
| Too much: on, brown, flicker, dark | `power.set('linden', 'tooMuch', 5)`; afterwards `power.now('linden')` is `off` |
| "Jetzt" too soon | `power.sag('west', 0.6)`, then `power.sag('west', 0, 3)` |
| Streets of the west one after the other | `power.street('schulstrasse', false)`, the same for `zirbengasse` and `stollenweg`, then `power.set('west', 'on', 0)`, then `power.street('schulstrasse', true, 6)` and so on. Houses and lamps |
| No lamp switched on in the Zirbengasse | `power.candles(true)`; `power.candles(false, 5)` when they do |
| The power station fails: a shade darker, steadily | `power.sag('all', 0.35)`, and `power.sag('all', 0, 3)` when it is over |
| People switch off themselves, one lamp stays | `power.saving('west', 1, 20)`, back with `power.saving('west', 0, 15)`. Other quarters stay as they are |
| Switch of the Leuchtturm: generator, zero, mains | `power.house = 'generator'`, `'none'`, `'mains'` (ceiling lamps). The generator goes on running |
| Generator stopped or started | `power.engine = false` or `true`: hum and exhaust. Stopped before the switch is on zero, the house is dark as well. A save without `engine` lets it run only if the house hangs on it |
| Upper Stollenweg | always dark |

`power.lit(quarter)` is the share of light, `power.steady(quarter)` says when it is done, `power.snapshot()` and `power.restore()` are for saves; brown, relief, `ridge` and `dawn` are not in them.

To look at it: a build with `?day=3&test&power`, keys 0 to 9, some with Shift; the corner shows them. Pictures and numbers: `tools/dev/day3-power.ts`.

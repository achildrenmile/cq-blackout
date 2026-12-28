# Day two, midday and afternoon: the radio

Pure functions, no picture, no sound, no user interface. Nothing of day one uses them. Belongs to the midday and afternoon scripts.

| File | What |
|---|---|
| `src/radio/propagation.ts`, `network.ts` | `gain` (dBi) of a station; without it the station is a handheld, exactly as before |
| `src/radio/moving.ts` | `movingStation(route, options)`: a station that drives, its stops and its strength |
| `src/radio/coverage.ts` | trees, walls, `reachedHouses(nodes, district)`, `netQuality(share)` |
| `src/world/day2-places.ts` | way of the truck, houses of the three streets, places for nodes, on the real map |

## How to use it

```ts
const ear = { ...ROOF, h: city.buildingHeightAt(ROOF.x, ROOF.z) + CB_ANTENNA.roof.mast, gain: CB_ANTENNA.roof.gain };
const truck = movingStation(TRUCK_WAY, { env: { groundAt: terrain.heightAt, clutterAt: city.buildingHeightAt }, ear, noise: DESK_NOISE });
truck.to('fish'); truck.strength(); truck.bars(); // 0..1 and 0 to 3
truck.drive(speed * dt); // goes on, but never past the next stop; gives the stop when he stands there

const land = woodland({ heightAt: terrain.heightAt, coverAt: terrain.coverAt, buildingHeightAt: city.buildingHeightAt });
const district = { houses: westHouses(city.data), land, season }; // once
const net = reachedHouses([HILL, spotAt('school', land), spotAt('lamp', land)], district); // net.houses, net.share, net.streets, net.quality, net.alone
```

`houses[].id` is `Building.id`, so the map can light the same footprints. The first node is the one with the way to the dispatch centre; a node that does not reach it, also not over another one, is in `alone` and counts for nothing.

## The truck on CB

At the radio desk, roof antenna 15 m above the ground, `DESK_NOISE` counted:

| Stop | Metres driven | dB above the limit | Strength | Bars |
|---|---|---|---|---|
| fish | 0 | 9 | 0.49 | 2 |
| underpass | 413 | 9 | 0.51 | 3 |
| white tower | 783 | 12 | 0.61 | 3 |
| minigolf (wrong turn) | 1586 | 3 | 0.29 | 1 |
| white tower again | 2389 | 12 | 0.61 | 3 |
| yellow tower | 3156 | 18 | 0.80 | 3 |
| Sternstraße, corner Ahornstraße | 4624 | 62 | 1 | 3 |
| yard | 4727 | 70 | 1 | 3 |

- Between the stops the strength goes up and down by up to 0.3, because of the houses. Nearer is louder from stop to stop, not on every metre.
- A handheld in the yard hears him at none of the first six stops (0 bars, with the same noise).
- The way uses real streets. Fish, underpass, brook and minigolf course are not on the map.

## The houses in the west

87 houses at most 70 m from the three streets: Stollenweg 17, Zirbengasse 33, Schulstraße 37. Reached means: a set works in nine of ten places inside.

| Nodes besides the hill | Winter | Summer | Quality |
|---|---|---|---|
| none | 21 (24 %) | 17 (20 %) | poor |
| hunting stand | 22 (25 %) | 18 (21 %) | poor |
| school roof | 59 (68 %) | 59 (68 %) | poor |
| Sonnwendhof, third floor | 72 (83 %) | 72 (83 %) | medium |
| bridge | 57 (66 %) | 55 (63 %) | poor |
| street lamp, Stollenweg | 61 (70 %) | 57 (66 %) | poor |
| edge of the wood | 51 (59 %) | 44 (51 %) | poor |
| crossing Kirschenstraße, Weidenweg | 58 (67 %) | 58 (67 %) | poor |
| church in the far west | 21 (24 %) | 17 (20 %) | poor, no way to the hill |
| school + stand | 60 (69 %) | 60 (69 %) | poor |
| school + lamp | 78 (90 %) | 77 (89 %) | good |
| Sonnwendhof + stand | 73 (84 %) | 73 (84 %) | medium |
| Sonnwendhof + lamp | 80 (92 %) | 79 (91 %) | good |
| bridge + stand | 57 (66 %) | 55 (63 %) | poor |
| bridge + lamp | 67 (77 %) | 64 (74 %) | medium |

**Why the hunting stand helps least.** It is higher than the hill and reaches the hill node well (about 50 dB to spare). But half of the houses are more than 500 m away, and on the way to them about 380 m lie below the tree tops. Trees take 18 dB there, distance and slope the rest. The street lamp stands 43 m lower, but among the houses.

## Where the values come from

| Value | Source |
|---|---|
| Trees: `Am (1 - exp(-d g / Am))`, 0.16 dB/m, at most 25.4 dB | [ITU-R P.833-9](https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.833-9-201609-S!!PDF-E.pdf), equation 1; values between the rows for 466 and 949 MHz in table 1. Read |
| Trees in winter: a sixth less per metre, 2 dB less at most | same page: in leaf about 20 % more, 2 dB between the seasons at 900 MHz. That table 1 was measured in leaf is an assumption |
| Walls: 12.4 dB, insulated 28.4 dB, spread 9.5 and 13.3 dB | [ITU-R P.2109-1](https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.2109-1-201908-S!!PDF-E.pdf), equations 7 and 9, table 1, at 869 MHz. Read. The second, smaller part of that model is left out. A newer edition (P.2109-2) exists and was not compared |
| Spread outdoors 8.7 dB | P.833-9, measurements near Mulhouse |
| Vertical half wave for CB 2.15 dBi | [data sheet Sirio GPS 27 1/2](https://www.eshop-yachtmeni.cz/user/documents/upload/Manualy/GPE%2027.pdf). Read |
| Town 24 dB noisier than quiet country at 27 MHz | [ITU-R P.372-12](https://www.itu.int/dms_pubrec/itu-r/rec/p/R-REC-P.372-12-201507-S!!PDF-E.pdf), equation 13. Read |

**Chosen for the game** (`GAME` in the code): truck antenna -8 dBi, 1 dB of cable, 3 m of mast, 22 dB of noise at the desk (inside the range above), the ring of 25 m for the meter, the limits for bars, 5 dB for the small antenna of a set, sets 2 m above the ground, 40 % insulated houses (which ones: the seed of the house), trees 14 m tall everywhere, `SHARE` (good from 87 %, medium from 72 %), all places in `NODE_SPOTS`.

Left out: snow on trees and roofs, garden trees, people in the way, interference between nodes, which floor somebody lives on.

## Day one

`test/radio-day1.test.ts` compares 220 links of all day-one stations with numbers from the model before this change.

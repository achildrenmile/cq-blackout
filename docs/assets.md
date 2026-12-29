# Third-party assets: people, vehicles and voices

## People and animations: Microsoft Rocketbox Avatar Library

| | |
|---|---|
| Source | https://github.com/microsoft/Microsoft-Rocketbox (official Microsoft repository, `master`) |
| Author | Microsoft Research; original avatar creation team: Rocketbox (Markus Wojcik) |
| Licence | MIT, https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md |
| Checked and downloaded | 2026-12-24 |
| Used in | `public/models/people/*` |

Quotes from the publisher's pages:

- README, "November 2020 License Update": "The library of avatars is now released under MIT License."
- LICENSE.md: "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software".
- Condition: "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software."

The notice is in `public/models/people/LICENSE-rocketbox.txt` and is therefore part of every build.

The README asks researchers to cite: M. Gonzalez-Franco et al., "The Rocketbox library and the utility of freely available rigged avatars", Frontiers in Virtual Reality, DOI 10.3389/frvir.2020.561558.

### Which avatar became what

| Model | Rocketbox avatar | Changes |
|---|---|---|
| `resident` (Frau Moser) | Business_Female_02 | grey hair, gloves, scarf, padding |
| `helper` | Male_Adult_05 | hi-vis vest, "HELFER", beanie, scarf, gloves |
| `medic` | Medical_Male_02 | badges and English text removed, "RETTUNG", gloves |
| `dispatcher` | Female_Adult_09 | neckline closed, socks |
| `firefighter` | Fire_Male_01 | badges and name removed, "FEUERWEHR" |
| `police` | Security_Female_01 | English text and pistol removed, dark blue, "POLIZEI", gloves |
| `man1` to `man4` | Male_Adult_03, Male_Adult_04, Delivery_Male_01, Male_Adult_02 | winter clothing, recoloured; changed for the other seasons in `src/people/wardrobe.ts` |
| `woman1`, `woman2` | Female_Adult_07, Female_Adult_14 | winter clothing |

Animations (`anims.bin`), each as `m_` and `f_`: `walk_neutral`, `idle_neutral_01`, `idle_look_around_01`, `gestic_talk_neutral_01`. The carry pose is our own (inverse kinematics), as are beanies, scarves, box and all lettering.

### Rebuilding

`node src/people/tools/build-models.ts <download dir> public/models/people` converts the original FBX and TGA files (`<download dir>/src`, `<download dir>/anim`). It needs ImageMagick. The original files are not in this repository. `src/people/tools/models.ts` lists the avatars and their changes.

Per model: one mesh with three levels of detail (about 4200 to 5000, 1400 and 600 to 850 triangles), 23 bones, one 1024 px atlas. All people files together: 2.0 MB.

## Vehicles

Ambulance, fire engine and passenger car are built in code (`src/people/vehicle-models.ts`), MIT like the rest of the code. Markings and lettering are invented; no real organisation, manufacturer logo or protected emblem is shown. Mirrored "RETTUNG" and "FEUERWEHR" on the front are meant to be read in a mirror.

- Plates follow the Austrian layout: white, red lines at the top and bottom, blue strip with "A"; all vehicles carry "AB" for the invented town Auenbruck. No coat of arms. The letter Q is never issued, so `AB 144 CQ`, `AB 122 CQ` and `AB 410 CQ` cannot belong to anybody. Sources: https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Austria, https://autorevue.at/ratgeber/kennzeichen-tafeln-oesterreich, https://www.oesterreich.gv.at/themen/mobilitaet/kfz/5/1/Seite.061403.html
- Fire engine: RAL 3000 and red and yellow stripes at 45 degrees on the rear, https://www.ooelfv.at/downloadcenter/01_Technik_und_Ausruestung/1.1_Fahrzeug_und_Geraete/Baurichtlinien/1.1.022_BRL_KDOF.pdf
- We found no public rule for the livery of Austrian ambulances; ours is a neutral design.

## Clothing, helpers and yard

All built in code: vests, caps, glasses, beards and winter jackets (`src/people/looks.ts`), rounds (`src/people/patrol.ts`), tent, benches, leads and signs (`src/world/site.ts`, `src/world/gensets.ts`), the radio in the hand (`src/world/hand.ts`). "HELFER", "FUNK" and "ERSTE HILFE" name no organisation, and nobody wears an emblem. The farm, its tractor and the painted cows (`src/world/farm.ts`) are built in code too. The beard texture is derived at run time from the `man3` avatar.

- Klagenfurt has "Leuchttürme" at fire stations for emergency calls in a blackout: https://www.klagenfurt.at/fileadmin/user_upload/Stadt_Klagenfurt/01-StadtSERVICE/Sicherheit/Zivil-___Katastrophenschutz/2026-Infoblatt_Blackout_Barrierefrei.pdf. "Leuchtturm Mitte" and its building are invented.
- Callsigns: the digit after OE stands for the state, 1 to 9 (Amateurfunkverordnung, https://gesetzefinden.at/bundesrecht/verordnungen/afv); OE0 has only been used for special events (https://www.qsl.net/oe4whg). The X after the digit for relays, beacons and club stations: BGBl. II 390/2008, https://www.ris.bka.gv.at/Dokumente/BgblAuth/BGBLA_2008_II_390/BGBLA_2008_II_390.pdf. None of the callsigns in the game was found in a web search on 2026-12-25.
- How contacts run: https://adl612.oevsv.at/export/shared/.content/.galleries/pdf-Downloads/Betriebstechnik_OE3DHS.pdf (voice), https://oe6.oevsv.at/export/sites/oe6/referate/cwschule/praesentationen/Betriebstechnik-fuer-Telegrafisten.pdf (Morse), https://www.darc.de/fileadmin/filemounts/gs/Funkbetrieb/ETHIK_UND_BETRIEBSHINWEISE_rev3__3_.pdf (relays, asking for a free frequency). 3.643 MHz, pauses on the relay and short reports: https://oe1.oevsv.at/export/sites/oe1/not-und-katastrophenfunk/doc/Richtlinie-NF-Wien-1_0.pdf
- Band use at the radio desk: IARU Region 1 HF band plan, November 2020, https://mysarl.org.za/wp-content/uploads/2025/06/IARU-Region-1-HF-Band-PLan-November-2020.pdf (80 m: Morse to 3570 kHz, narrow data modes to 3600 kHz, speech above in lower sideband, lowest dial setting 3603 kHz); QO-100: https://en.wikipedia.org/wiki/Es%27hail_2 (speech 10489.650 to 10489.850 MHz, beacon at 10489.750). Apart from 3.643 MHz all signals there are invented.
- Beer table 220 x 50 cm, bench 220 x 25 cm: https://www.kaufland.at/product/502417861/, https://www.bauhaus.at/bierzeltgarnituren/bierbank/p/21789373. The tables in the tent are shortened to 180 cm to fit.
- Clothing per season follows the climate: December about -4 to 4 degrees, https://www.wohin-und-wann.de/when/europa/-sterreich/klagenfurt/dezember/; July about 25 degrees by day, https://www.wetter.de/klima/europa/oesterreich/klagenfurt-s112310/juli.html

## Speech recognition: Vosk

Only for "Selbst sprechen", loaded when the player turns it on. Models `vosk-model-small-de-0.15` and `vosk-model-small-en-us-0.15`, one for each language, https://alphacephei.com/vosk/models, Copyright 2020 Alpha Cephei Inc, Apache 2.0, unchanged files in another archive. Program `vosk-browser` 0.0.8 by Ciaran O'Reilly, https://github.com/ccoreilly/vosk-browser, Apache 2.0, with Kaldi, OpenFst, CLAPACK and others. All notices: [licenses/vosk.txt](licenses/vosk.txt).

## Voices: Kyutai Pocket TTS and Qwen3-TTS

All voices are AI-generated. How this is labelled (EU AI Act, Article 50): one line on the title screen, a section in the credits, and an ID3 tag in every file (`tools/voice/mark.ts`, run it after making new recordings; `test/voice.test.ts` checks it). Generated offline since 2026-12-24 with `tools/voice/generate.py`; the game ships only the finished audio files `public/voice/*.mp3`, no model.

| | |
|---|---|
| Model | Pocket TTS, `german_24l`, https://huggingface.co/kyutai/pocket-tts-without-voice-cloning |
| Author | Kyutai |
| Licence | model CC BY 4.0, program code MIT |
| Voices | library voices that come with the model, sources and licences: https://huggingface.co/kyutai/tts-voices |
| Changes | trimmed, same loudness for all lines, MP3 |

| Speaker | Library voice | Source and licence of the voice |
|---|---|---|
| Jakob | `george` | VCTK corpus, speaker p315, CC BY 4.0, https://datashare.ed.ac.uk/handle/10283/3443 |
| Leitstelle | `peter_yearsley` | Voice-Zero, from LibriVox, CC0 |
| Herr Petek | `bill_boerst` | Voice-Zero, from LibriVox, CC0 |
| Herr Reiter | `paul` | VCTK corpus, speaker p259, CC BY 4.0 |
| Station in Wien | `stuart_bell` | Voice-Zero, from LibriVox, CC0 |
| Leuchtturm Hochau | `michael` | VCTK corpus, speaker p360, CC BY 4.0 |
| Man with a lantern, radio announcer | `juergen` | Mozilla Common Voice, German (Common Voice Spontaneous Speech 3.0), CC0 1.0, see below |
| Neighbour with the old radio | `charles` | VCTK corpus, speaker p254, CC BY 4.0 |
| Mother with the child | `jane` | VCTK corpus, speaker p339, CC BY 4.0 |
| Woman on PMR | `anna` | VCTK corpus, speaker p228, CC BY 4.0 |
| Lorry driver on CB | `javert` | Unmute Voice Donation Project (`voice-donations/Butter.wav`), CC0 |
| Second lorry driver on CB | `marius` | Unmute Voice Donation Project (`voice-donations/Selfie.wav`), CC0 |

The list in the program is `VOICES` in `tools/voice/generate.py`; the source of each voice stands in `pocket_tts/utils/utils.py`, the licences in the README of kyutai/tts-voices (read on 2026-12-26).

`juergen` is not in that README. Kyutai named the source on GitHub: https://github.com/kyutai-labs/pocket-tts/issues/190 links the dataset page `cmmytggb100hamf07z06g4iae` of the Mozilla Data Collective, https://github.com/kyutai-labs/pocket-tts/issues/439 says CC0 1.0 and names a second page, `cmu5mc2sn00s5mi07udtq2864`. Mozilla has since taken both pages down. The first is archived with its title and licence: https://web.archive.org/web/20260323130144/https://datacollective.mozillafoundation.org/datasets/cmmytggb100hamf07z06g4iae (all read on 2026-12-26). It forbids finding out who a speaker is and passing on the dataset itself; the game contains neither a name nor the sample, only newly made sentences.

Gerti, Frau Moser, Mitzi, Frau Sommer, Herr Wallner, Frau Kern, Herr Lackner, a woman in the street, a man on PMR and the stations in Seewalden and Hamburg speak with Qwen3-TTS (Alibaba, Apache 2.0, `Qwen3-TTS-12Hz-0.6B-Base`), since the library voices had a foreign accent in German. Herr Berger has the voice of Herr Wallner and Frau Fink the one of Frau Sommer, in both languages: two of a kind never come in one evening. Their voices belong to nobody: `tools/voice/design.py` invented them from the descriptions in `tools/voice/voices.json` (`Qwen3-TTS-12Hz-1.7B-VoiceDesign`).

In English everybody speaks with Qwen3-TTS. Those voices were invented too (`Qwen3-TTS-12Hz-1.7B-VoiceDesign`), from the descriptions in `tools/voice/voices-en.json`; made with `tools/voice/english.py`, files in `public/voice/en/`.

Day two adds Niko, Frau Kofler, Brandstätter and Rudi, invented in the same way in both languages. Its recordings lie with the others; their names begin with `d2`. Day three adds Frau Stromberger and Frau Resch, also invented; its names begin with `d3`.

Compared and not used: Piper `thorsten-high` and `kerstin-medium` (CC0, clearly more misheard words).

## Music and far sounds

`public/music/*.mp3` is composed and rendered by `tools/music/make.py` for this game: no samples, no model, MIT like the code.

The sounds of the second day (generator, truck, storm, stream, crowd and others) are made in the browser by `src/audio/day2-sounds.ts`: no recordings, no samples, MIT like the code. Those of the third day (`src/audio/day3-sounds.ts`) are made in the same way. Two would be too much work for the browser and lie ready as files, computed for this game by `tools/sounds/cheering.ts` and `tools/sounds/washing-machine.ts`: `public/day3/town-cheers.mp3` and `washing-machine.mp3`.

## Not used

Mixamo files and the three.js example models: their terms do not clearly allow redistribution as files in a public repository.

## Surface textures: ambientCG

| | |
|---|---|
| Source | https://ambientcg.com (official site), files `<ID>_1K-JPG.zip` |
| Author | Lennart Demes, ambientCG |
| Licence | CC0 1.0, https://docs.ambientcg.com/license/ |
| Downloaded | 2026-12-24 |
| Used in | `public/data/tx_*.avif` (AVIF 4:4:4, `avifenc -y 444 -q 56 (asphalt, snow, planks: 51) --cicp 1/13/1 -r full`: the channels hold relief, so no colour subsampling) |

Snow010B (`trod`), Snow007B (`tracks`), Snow006 (`snow`), Asphalt031, PaintedPlaster017 (`plaster`), RoofingTiles013A (`roof`), Planks012, PaintedMetal002 (`paint`), Fabric030 (`cloth`), WoodFloor051 (`parquet`), Terrazzo005.
Change: normal X and Y in red and green, displacement or brightness (stretched to mean 0.5) in blue, 1024 or 512 px; `_s` files (512 px) are for low quality.

## Fir twigs: Poly Haven

| | |
|---|---|
| Source | https://polyhaven.com/a/fir_tree_01 (official site), twig colour and alpha, 1K PNG |
| Author | Rob Tuytel (photography), Rico Cilliers (modelling), for Poly Haven |
| Licence | CC0 1.0, https://polyhaven.com/license |
| Downloaded | 2026-12-24 |
| Used in | `public/data/tx_twigs.webp` (cropped, 768 px) |

## Title font: Barlow Condensed

Barlow Condensed 600 and 700 by Jeremy Tribby, latin subset, SIL Open Font License 1.1 (https://github.com/jpt/barlow), in `src/ui/font/`. Used for the title and the menu.

## What grows and parks in the game: sources

Only facts were taken from these pages, no pictures and no files. Checked on 2026-12-25. Trees, grass, leaves and parked cars are built in code (`src/world/trees.ts`, `grass.ts`, `cars.ts`), MIT like the rest.

| Subject | What the source says | Source |
|---|---|---|
| Woods on the Kreuzbergl | near-natural wood, by site: Scots pine, beech with fir and spruce, beech, oak with hornbeam; meadows and ponds in between | City of Klagenfurt, "Natur in Klagenfurt: Stadtwälder", https://www.klagenfurt.at/fileadmin/user_upload/Stadt_Klagenfurt/01-StadtSERVICE/Klima-Umwelt/Infomaterial/Natur_und_Umwelt/Natur-in-Klagenfurt_Stadtwaelder_Netz.pdf |
| The same, by aspect | wood type depends on the aspect; spruce and Scots pine dominate the managed stands | https://austria-forum.org/af/AustriaWiki/Kreuzbergl |
| Number plate | white, black letters, red-white-red lines at top and bottom, blue field on the left, K = Klagenfurt (city); the letter Q is never issued | https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Austria |
| Car colours | 2023: grey 33 %, black 23 %, white 17 %, red 10 %, blue 10 % | Statistik Austria, reported by https://orf.at/stories/3349620/ |

Crown shapes were compared by eye with photos in the Wikipedia articles on Tilia cordata, Acer platanoides, Fagus sylvatica, Quercus robur, Betula pendula and Pinus sylvestris (looked at on 2026-12-25, nothing copied).

Our own assumptions, not confirmed by a source: which street and garden trees stand in Klagenfurt (lime, maple, birch and fruit trees are used; no public tree register was found), the birches in the wood, the colours per month, and the shares of the car body types. No larches: the sources do not list them for the Kreuzbergl. Every plate in the game has a Q, so none can be a real one, and it has no coat of arms.

## The town: map data and looks

The game calls the town Auenbruck, the hill Föhrenkogel, and has invented street names. The map data, sizes and looks were taken from Klagenfurt; the real names below only document the sources.

No file was taken over and no photograph copied. The buildings are generated in code; the sources below gave positions, sizes and looks. Read on 2026-12-25.

**OpenStreetMap** (© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright, through the Overpass API): footprints and roads as before, plus corners and house numbers (the street names are invented) in `src/world/street-names.ts`, and the places of the landmarks: St. Egid (way 43473643, tower part way 914158116), cathedral (way 30266001), Landhaus (way 43596350), church on the Kreuzbergl (way 320598062), Lindwurm fountain (node 5911751906).

| Landmark (`src/world/landmarks.ts`) | Height in the game | Where the height comes from |
|---|---|---|
| St. Egid, tower | 91.7 m | kaernten.at, "Stadtpfarrturm Klagenfurt": 91.7 m; OSM: 92 m |
| Cathedral, tower | 69.2 m | de.wikipedia.org/wiki/Klagenfurter_Dom: "almost 70 m" |
| Landhaus, two towers | 41 m | **estimate** from photographs, no published figure found |
| Church on the Kreuzbergl, two towers | 25.5 m with cross | **estimate** from photographs, no published figure found |
| Lindwurm fountain | about 6 m | **estimate**; layout after de.wikipedia.org/wiki/Lindwurmbrunnen_(Klagenfurt), simplified |

Looks (only looked at, on Wikimedia Commons): categories "Stadthauptpfarrkirche hl. Egid, Klagenfurt", "Klagenfurt Cathedral", "Landhaus Klagenfurt"; files "Klagenfurt Landhaus Grundriss.png" (place of the two towers), "Kreuzberglkirche, Klagenfurt 1.jpg", "Klagenfurt - Lindwurm-2.jpg", and photographs of Alter Platz and of street signs in Klagenfurt (dark blue enamel, white letters, white line). Also de.wikipedia.org/wiki/Landhaus_Klagenfurt and /Kreuzberglkirche.

House types (`src/world/stock.ts`) are a rule, not a survey: footprint, height and distance to Neuer Platz decide between old town front, plain block and villa. The colour of a single house is not the real one, except for the landmarks. The Leuchtturm is invented and carries no number.

## Radio devices

Built in code (`src/world/devices.ts`, `src/world/hand-mesh.ts`, props in `src/world/interior-geo.ts` and `src/people/people.ts`). They are no copies of a product and carry no names or logos. Only sizes and the usual layout come from real devices; no picture or model was taken over.

| Device | Size in the game (mm) | Orientation for the size |
|---|---|---|
| PMR446 handheld | 56 x 100 x 30, fixed 50 mm antenna, 0.5 W | common PMR sets, 58 x 100 x 33 and 60 x 113 x 27 |
| Mesh device (LoRa) | 72 x 115 x 20, screen 320 x 240, trackball, keyboard, 22 dBm | LILYGO T-Deck Plus, https://www.cnx-software.com/2024/08/30/lilygo-t-deck-plus-a-blackberry-like-esp32-s3-devkit-with-qwerty-keyboard-trackball-lora-gps-battery-and-more/ |
| Mesh tag beside a phone | 59 x 92 x 7.5 | WisMesh Tag, https://docs.rakwireless.com/product-categories/meshtastic/wismesh-tag/overview |
| CB handheld | 70 x 140 x 32, 250 mm antenna, 4 W FM | Midland Alan 42 DS, https://www.thomann.de/gr/midland_alan_42_ds.htm |
| 2 m / 70 cm handheld | 52.5 x 104.5 x 31, 170 mm antenna, 5 W | Yaesu FT-65, https://www.rigpix.com/yaesu/ft65re_manual.pdf |

The antenna lengths are estimates from pictures.

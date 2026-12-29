# CQ Blackout – concept and requirements

Status: requirements confirmed on 2026-12-24, day 1 built and in beta. This document records decisions and their dates, not the present state of the game. Lines marked ANNAHME are assumptions still to be confirmed; OPEN items are undecided.

> **2026-12-25:** the game no longer names a real town. It plays in the invented Auenbruck (hill: Föhrenkogel). Where this document says Klagenfurt or Kreuzbergl, it records earlier decisions and sources.

## Where the game stands (2026-12-26)
What changed against the plan below. How it works: [architecture.md](architecture.md).

- Day 1 is complete. Every game has three of twelve emergencies: one person at the door, one message from the Leuchtturm, one stranger on the radio. The first game on a device is always insulin, blankets and lift.
- Two decisions without a wrong answer: which message goes first, and where the last full battery goes. Help reaches everybody.
- The game starts with the talk key: Gerti calls until the player answers.
- All four seasons with their weather are built, not only winter. The licence-free set is PMR, CB and LoRa mesh; with the amateur radio exam 2 m, 70 cm and the radio desk (repeater, DMR, shortwave, QO-100, digital modes, SSTV) are added.
- Fire service, police and ambulance appear, but the player only passes messages on; the dispatch centre decides. Their point of view was reviewed in a simulation by an AI. No member of these services has checked it.
- All voices are made on a computer.
- Day 2 is built since version 0.6.0: [day2/technical-plan.md](day2/technical-plan.md).
- Day 3 is built since version 0.7.0: [day3/technical-plan.md](day3/technical-plan.md).
- Not built: walkable dispatch centre, English (comes as the first update).
- Tried briefly on an iPhone and on an older Android phone (Samsung Galaxy S9), speaking a message included. Not tested: Safari on a Mac, Firefox. The test with five people and the one at a radio event are still to come.

## Goal
- A 3D adventure/RPG in a realistic world, built around a **blackout**: power, mobile network and internet are down, and radio operators help (2026-12-24).
- **Goal (2026-12-24):** show how radio helps in a disaster scenario, the blackout. The player experiences what each radio type can do when power, phones and internet are gone.
- ANNAHME: this also makes newcomers want to start themselves (local radio groups, mesh networks, licence courses); for radio operators it is an entertaining game with real radio physics. Secondary: the author's own learning project.
- ANNAHME: Success criterion: at a radio event or course, 20 people without radio experience play 15 minutes without explanation, and at least 5 ask afterwards about getting into mesh or the course.
- ANNAHME: Stop criterion: if the first playable prototype (day 1 in Klagenfurt) holds nobody longer than 10 minutes in a test with 5 people, it is not expanded.

- **Title (2026-12-24):** CQ Blackout, tagline "Radio until the lights come back on". No game with that title found on the web.

## Fixed requirements
- **3D is a must** ("3d 3d 3d"). A 2D or map-only version is out.
- **Runs in the browser** ("3d im browser"): no install, shareable by link.
- Every radio type gets a role: PMR (neighbourhood), CB (roads, trucks), LoRa mesh (text across the valley, battery/solar), amateur radio (long distance, link to authorities).
- Tone: hopeful (community, helping), no doomsday, no zombies. Core message (2026-12-24): "es wird geholfen" – people get help, every chapter ends with help having arrived. Preparedness and emergency-radio facts must be correct.
- No real persons, clubs or organisations by name in game content; the helper group is fictional.

## Market check (2026-12-24)
- Full Quiet (Steam): open-world survival adventure, restore a radio grid with ham radio gear, puzzles, enemies. Closest match.
- Frequency: Chernobyl (Steam, unreleased): radio adventure for amateurs and hams.
- Seek You (itch.io, free): short horror game imitating real amateur radio operation.
- Gap: no game in a real landscape with real propagation and LoRa/mesh, CB, PMR; the others are fictional and dark, radio is scenery.

## Story (interview in progress)
- Setting: Carinthia during a blackout (2026-12-24).
- Pitch: amateur radio keeps the municipal **Leuchttürme** (blackout contact points) connected; an amateur-radio emergency team steps in; all radio operators work together and help the population together with the other emergency services.
- Facts checked 2026-12-24: Klagenfurt runs blackout Leuchttürme as contact points for the population (e.g. Hörtendorf, Wölfnitz, Annabichl, Viktring, Waidmannsdorf), source: Klagenfurt blackout info sheets. Amateur radio supported the incident command and emergency services in the exercise "COMBINED SUCCESS 2018 – Blackout in Kärnten" (ÖVSV OE4 PDF). Official information via ORF Kärnten radio and the Kärntner Zivilschutzverband (siz.cc/kaernten).
- Challenges (not yet answered):
  - Authorities and incident command lead; radio operators are the **communication backbone** between Leuchttürme and command, not in charge.
  - "Special unit" sounds military: a fictional emergency-radio team instead (working name "Team Funkbrücke"), modelled on real emergency-radio work, no real club names.
  - Other emergency services appear generically (fire brigade, ambulance, police, army), no real names or logos; the Red Cross emblem is legally protected and must not appear.
  - Tension without fear: day 1 everything fails, day 2 emergency power runs low (also for the services' radio), day 3 power returns step by step.
  - ANNAHME: the emergency services' digital radio runs on backup power only for a limited time; duration to be verified before it goes into the game.

- **Player character (2026-12-24):** a young newcomer (fresh amateur-radio licence or mesh-node owner) who is called into the emergency-radio team on blackout day 1; an experienced operator mentors over the radio. Gender and a fictional callsign are chosen by the player. The character grows from PMR and mesh to the mountain repeater and HF.

- **What the player does (2026-12-24):** query information at the Leuchttürme, pass information on, contact other Leuchttürme, and work with the Leitstelle (dispatch centre) the way emergency services do.
- Facts checked 2026-12-24:
  - Leitstellen principle: the Leitstelle leads and dispatches; units and posts report to it and talk through it (star topology); it decides who goes where. In Carinthia all fire-brigade emergency calls converge at the Landesalarm- und Warnzentrale (LAWZ) in Klagenfurt; Klagenfurt (professional fire brigade) and the district alarm centre Villach were planned as a Leitstellen network (ORF Kärnten, Landesrechnungshof report).
  - Emergency power: all LAWZ sites have backup power; the national BOS digital radio bridges short outages with UPS and longer ones with generators, the states decide the setup at their base stations. Carinthia was the last state to move to digital radio; sources 2018–2024 conflict on its status, and an analog link to mobile units remained. Verify current status before using it in the story.
  - IARU emergency-radio procedure: radio amateurs restrict themselves to communication; advice and planning of relief are left to the responsible people and organisations. A DARC message form has three parts: header, content, transmission notes. No official ÖVSV form or log procedure found yet (OPEN).
- Core loop proposal (not yet confirmed): a request comes in at a Leuchtturm -> the player writes a structured message (who, what, where, how many, priority) -> chooses a radio path (PMR nearby, mesh text across the valley, 2 m via the mountain repeater, HF to the state level) -> transmits with correct procedure (calling, spelling alphabet, readback, acknowledgement) -> logs it -> the Leitstelle decides and the help arrives. Between messages the player travels (on foot, by bike or car) to fix things: repeater battery on a hill, antenna up the Kreuzbergl for line of sight, a node in a radio shadow behind buildings or the Sattnitz.
- **Region (2026-12-24, revised):** Klagenfurt only (city and surroundings, roughly 15 x 15 km). The real blackout Leuchttürme and the LAWZ are there as models (shown fictionalised). Terrain from one Copernicus DEM tile (N46 E014), buildings and streets from OpenStreetMap. Earlier idea Dobratsch/Villach–Klagenfurt dropped. Radio relief: Kreuzbergl in the city, Sattnitz ridge to the south, Ulrichsberg to the north, Pyramidenkogel to the west as possible repeater sites (suggestion).

- **Beyond Klagenfurt (2026-12-24):** Klagenfurt reaches the rest of Carinthia via mountain repeaters such as the Gerlitzen, plus HF, QO-100 and MeshCore. Only Klagenfurt is an explorable 3D world; the rest of Carinthia appears as far-away radio contacts (other towns' Leuchttürme, districts, state level).
- Radio layers as progression (proposal): local (PMR, mesh nodes in the city) -> regional (2 m / 70 cm via mountain repeaters like Gerlitzen, MeshCore repeaters across Carinthia) -> long distance (HF, e.g. NVIS on 80/40 m; QO-100 via the geostationary amateur satellite, which needs no terrestrial infrastructure, only a small dish and power). Facts on QO-100 from general knowledge: geostationary at 25.9° E, uplink 2.4 GHz, downlink 10.489 GHz; verify before it goes into the game.
- ANNAHME: core loop proposal above accepted (the author extended it instead of objecting).

- **Leitstelle as a 3D place (2026-12-24):** people stream into the Leitstelle (staff and helpers arriving as the blackout goes on), handovers happen there (situation handover between shifts, the player handing over messages in person); "alles real 3d".
- challenges:
  - The Leitstelle interior is invented, not a copy of the real LAWZ layout: real dispatch centres are critical infrastructure, their floor plans and security details stay out.
  - Many people in 3D is the most expensive part of a browser game (models, rigging, animation, crowd performance).
- **Decision (2026-12-24): everything realistic, people included.** Consequences: realistic characters have to be bought, scanned or generated (e.g. scanned-people libraries, animation libraries; licences to be checked, MetaHuman use outside Unreal to be verified), they are the biggest cost and download driver, and they risk the uncanny valley. Mitigation: a few detailed key characters up close, crowds with level of detail and simpler distant figures, convincing motion matters more than faces.
  - Handover is a real procedure (situation report: what happened, what is open, who is where); the game can teach it as a short structured scene.

- **Processes beside the radio (2026-12-24):** the game also shows what happens around the radio work. examples: at the Leuchtturm registering people, distributing water, refuelling the generator, first aid until the ambulance comes; in the Leitstelle the situation map, the incident log, staff arriving, shift handover, and the crisis staff meeting. ANNAHME (from general knowledge, verify): Austrian staff work follows the SKKM guideline with functions S1 personnel, S2 situation, S3 operations, S4 supply, S5 media, S6 communication; radio amateurs would work with S6.
- Supplies (2026-12-24): blankets, food and the like are part of it: requesting, distributing and tracking supplies at the Leuchttürme (fits S4 supply).
- challenge: every extra process turns the game further into a simulator and multiplies the work. Each one must give the player something to do (a choice, a small task), not only scenery; the prototype keeps at most one or two of them.

- **Length (2026-12-24):** the game runs until the blackout is over; power returning is the finale. proposal: game time compressed into chapters (one per blackout day), each 20–30 minutes of play; the prototype is day 1 only. ANNAHME (general knowledge, verify): Austrian planning expects grid restoration within about a day, but phones, water, fuel and supply chains take several days to recover, so the story can run over about three days.

- **Seasons (2026-12-24):** the scenario can be played in winter, summer and so on. Each season changes the gameplay, not only the look: winter has cold flats, heating, snow on roads, weaker batteries in the cold, short days; summer has heat, drinking water, thunderstorms. Snow, light and weather can be done with shaders on the same world, so a second season is cheap compared to new content. Prototype: one season (suggested: winter).

- **Other blackout themes (2026-12-24):** include more of what a blackout brings, e.g. looting because there is no food. list of candidates: no water pressure in high-rises, toilets, petrol stations and cash machines down (cash only), traffic lights out, people stuck in lifts, cold flats, elderly and care homes, medicine that needs a fridge (insulin), dialysis, farms that must milk and feed animals, dead phones, rumours and false information, panic buying.
- challenge on looting: it fits reality but not the hopeful tone if it becomes action. The player never fights; the police handle it, the player's part is communication: reporting it via radio, and getting correct information about food distribution out so rumours and panic drop. ANNAHME (disaster research, general knowledge, verify): widespread looting in disasters is rarer than people expect, and good information reduces it; this can be a message of the game.

- **Escalation (2026-12-24):** "ruhig etwas eskalieren lassen" – situations may escalate (crowds at a supermarket, arguments over fuel, break-ins, a Leuchtturm getting overrun). Agreed frame: tension rises over the days and real consequences happen, but no gore, the player stays non-violent, and resolution comes through communication and the emergency services; "es wird geholfen" stays the ending. ANNAHME: aim for an age rating around 12 so it works for young newcomers and courses.

## Tension (plan, 2026-12-26)
Owner: "super spannend", "ruhig etwas eskalieren lassen", but "es wird geholfen" and "alles realistisch". So: nobody can lose, nobody dies, and still every step has something at stake. Suspense comes from **not knowing yet**: silence before an answer, a voice in the noise, a lamp that does not turn green.

| Step | At stake | Player holds the breath | Relief |
|---|---|---|---|
| First call | Karl Moser needs his insulin tonight | key released, two seconds of silence, then only noise | Gerti is there and has a plan |
| Way up | time: the neighbour's boy brings news of Karl; the wind rises | a stranger calls, in pieces: "... drei ... drin ... kalt ..." | small meetings, Gerti gets clearer with every metre |
| Summit | without the node nobody in the Leuchtturm reaches help | the bars while searching; then a gust takes the mast before the lamp is green: hold on; silence | green lamp, music, Jakob blinks from below |
| Insulin by text | is it through? | no confirmation, the device tries a second time | "Zugestellt", the ambulance drives |
| The stranger | three people in a cold lift, a toy radio with an empty battery | he is there, and gone again in the middle of the address; the player has to walk to win him back | the voice stands clear in the noise |
| His message | nothing written down, and he forgot the staircase | remember, and ask back | the fire brigade is on its way |
| Light out | the one light in the valley goes dark: the generator is dry | the way down with a dark Leuchtturm ahead | the motor catches, the yard is lit |
| Waiting | is the ambulance coming? | quiet yard, a siren very far away | blue light on the snow, closing scene |

Rules
- **A wave, not a ramp.** After each peak there are at least 20 seconds without pressure. Heartbeat, music and the dark rim of the picture follow one number, `tension()` (0 to 1), and fall at once when something succeeds.
- **No lose state, no countdown on the screen.** Waiting makes things leaner, never lost: the mast leans but does not fall, the stranger finds a window by himself after a while, helpers repair the generator.
- **Physics decides.** What is heard comes from the radio model; the stranger's set only has less power. Moving helps because it really would.
- **Radio is alive.** Press to talk always reaches somebody or tells why not. Gerti answers to the situation, and now and then other people are heard on the channel.
- **Three messages, three tasks.** One with notes; one text that lacks a number; one only heard, with a gap to ask about.
- Medical content stays at "tired, thirsty, the neighbour is with him". No advice, no deadline in hours.

## Users and roles
- **Devices (2026-12-24):** PC and phone are equal targets. Touch controls and keyboard/mouse/gamepad from the start.
- Conflict with "everything realistic": resolved by quality levels on the same world and story, not by two games. Phones get fewer people at once, lower-detail models and textures, shorter view distance (darkness and fog help) and simpler shadows; PCs get the full look. Everything is built and tested on a mid-range phone first.
- ANNAHME, to be measured in the prototype: about 30 fps on a mid-range phone, 60 fps on a normal PC, first playable scene after at most about 30 MB of download, the rest streamed by city district.

## Use cases
Prototype = day 1, winter, confirmed 2026-12-24. Actor is always the player (newcomer).

**UC1 Take a request (MVP).** Trigger: a resident comes to the Leuchtturm. Flow: talk, ask back, fill in who, what, where, how many, how urgent. Error: a missing field makes the Leitstelle ask back and costs time.
- Given a resident needs insulin, when the player asks for name, place and urgency, then a complete message is ready to send.

**UC2 Send a message by radio (MVP).** Trigger: a message is ready. Flow: pick PMR or mesh, call, send, get the readback or acknowledgement, log it. Variant: no path, see UC3. Error: a wrong readback must be corrected.
- Given a blocked path, when the player sends, then noise or no acknowledgement shows that it did not get through.

**UC3 Create a radio path (MVP).** Trigger: a message does not get through. Flow: travel through the city, climb the Kreuzbergl, place a mesh node, check the link. Real terrain decides.
- Given a node with line of sight to both sides, when the player switches it on, then the waiting message arrives and is acknowledged.

**UC4 Help arrives (MVP).** Trigger: the Leitstelle has the message. Flow: it decides, a vehicle drives off visibly, the resident is helped.
- Given an acknowledged request, when the Leitstelle dispatches, then the player sees the help arrive at the Leuchtturm.

Later (as planned on 2026-12-24; seasons, HF, QO-100 and a mountain repeater are built by now): walkable Leitstelle with arriving staff and handover, supplies, escalation events, Gerlitzen repeater, HF, QO-100, days 2 and 3, other seasons, local app. Never (for now): fighting, multiplayer, accounts.

## Out of scope
- 2D-only or map-only version.
- Installed desktop or console builds (for now).

## Constraints
- **Budget (2026-12-24):** 0 EUR until the prototype; free characters and animations only. Paid assets are decided after the prototype.
- Hosting: static files, no server logic. Privacy: no accounts, no tracking, progress saved only in the browser.
- Licences: free assets need a licence that allows redistribution in a public repo; Copernicus and OpenStreetMap attribution shown in the game.

## Weakest points (roast)
1. Realistic people, phone and 0 EUR pull in different directions; the prototype will look plainer than "everything realistic".
2. Scope: the full story is far bigger than a hobby project usually finishes. Only day 1 is planned until the test with 5 people.
3. Writing messages can feel like paperwork; the fun has to come from finding the radio path in the city.

## Options and decision
- Engine comparison (2026-12-24): Unreal 5 has no browser export since 4.24 (only Pixel Streaming: a server GPU per concurrent player, running costs); Unity 6 and Godot 4 export to web and desktop but are editor-centric; Babylon.js / three.js on WebGPU are browser-native, desktop via a Tauri wrapper, fully code-driven.
- Decision (2026-12-24, "mach was cooles im browser"): browser first, one code base; local version as an app wrapper of the same code. Unreal is out. Babylon.js vs three.js decided after a test.
- The author referenced "sloopwater" as an example of how to build it; not found on the web, GitHub or locally. OPEN: what he means.

## Assumptions
See ANNAHME entries above.

## Open
- To confirm or correct goal, success and stop criterion.

# CQ Blackout, day two: facts check

Checked 2026-12-28. Law is paraphrased, not legal advice. "Read" = original page or document opened. "Excerpt" = seen only in a search excerpt. "Inference" = my conclusion, no source says it directly.

Verdicts: **OK** fine as planned / **CHANGE** / **OPEN** leave it open in the game.

## Planned scenes that are wrong or doubtful

| # | Scene | Problem | Verdict |
|---|---|---|---|
| 1 | Afternoon: the services' radio fails "because batteries are empty", then PMR sets are handed out | When the network is gone, handsets still talk directly to each other (DMO) while their own batteries last. Total silence is wrong; what is lost is the way to dispatch and to crews further off | CHANGE (3) |
| 2 | Water: "Die Feuerwehr bringt Kanister und trägt sie hinauf" (`d2-water-sent`) | Upper Austria's fire service guide limits blackout work to rescue, fires, communication and staff work, and expects much self-help. Water supply is mainly a matter for the supplier and the municipality | CHANGE (4a) |
| 3 | Evening: "dispatch decides", commander leads the clearing | Dispatch does not order an evacuation. Mayor or district authority orders, avalanche commission assesses, fire service carries out | CHANGE (6) |
| 4 | Amateur radio: letting somebody else speak | No emergency exception for unlicensed speakers found. The plan "only the player may speak" is right; keep it strict | OK (1b) |
| 5 | Player overhears crews on PMR and passes it to outsiders | Passing on messages not meant for you can be punishable | Do not reward it (2b) |
| 6 | Requirements file: "Tyrol states at least 48 hours" | The linked page says about 36 hours on batteries, then generators | CHANGE the note (3) |
| 7 | Summer: debris flow, street cleared beforehand | Little warning time in a thunderstorm; needs an early trigger | CHANGE slightly (6) |

## 1. Amateur radio law

Sources, all read in RIS, version of 2026-12-28:
- TKG 2021: https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20011678
- Amateurfunkverordnung (AFV, BGBl. II 126/1999): https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10012930

**1a. Passing on messages for authorities and third parties. Certain (text), high (application).**
- § 148 TKG 2021 is the right section. § 148(1): when the authorities responsible for the relief operation ask, a radio amateur must support emergency and disaster traffic as far as he can, and must follow their orders.
- § 148(2): an emergency is an event in which human life at least appears endangered. § 148(3): disaster traffic is messages concerning relief, between stations inside a disaster area, or between a station there and helping organisations.
- § 147(1) normally limits content to tests, technical matters and trivial personal remarks, in open language; § 147(2)-(3) allow contact with licensed amateur stations only. § 148(5) lifts § 146(4) and § 147(1) to (3) for emergency and disaster traffic and announced exercises.
- § 148(7): on hearing an emergency call, stop own traffic; if nobody answers, answer it.
- AFV § 21 names the bands for disaster traffic, among them 144 MHz and, inside Austria, 430-439.1 MHz. So 2 m and 70 cm both fit.
- AFV § 20(5) forbids devices that make a message harder to understand. § 148(5) does not name this rule, so secret or coded speech on amateur radio is doubtful even in a disaster.
- Scenes: water for twelve, diesel, clearing a street, weather warnings: **OK**. Purely tactical police messages (patrol positions) are hardly "relief", and anybody can listen: **leave them out**.

**1b. Speaking without a licence. High.**
- § 28(1) no. 6 allows operation only under an amateur licence. § 28(2) exempts only shared use under § 151 (people who passed the exam) and short supervised operation of a club station at an international amateur event. § 146(3) no. 5 requires the licence holder or permitted co-user to be present throughout. § 148(5) lifts none of these.
- So no provision found lets a policewoman speak on 2 m, not even with the player beside her. She dictates, the player speaks.
- In real danger to life an unlicensed caller may be excused by general necessity rules: § 6 VStG (https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10005770) and, for crimes, § 10 StGB. That excuses a single act; it is not a permission. That it would cover this case is inference.
- Scene: **OK as planned.** The game should not say "im Notfall darf jeder". If it comes up: "Reden darf nur, wer die Prüfung hat. Du sagst es mir, ich gebe es weiter."

**1c. Do services want this? Certain for Upper Austria.** Its fire service guide (01.2026, p. 10) recommends contacting experienced amateurs beforehand as a valuable alternative if the radio system fails. Supports the core idea "they need you". https://www.ooelfv.at/downloadcenter/02_Einsatz_und_Katastophenschutz/2.1_Einsatzabwicklung/Blackout_Stromausfall/2.1.040_AID_Info_Feuerwehren_Stromausfall_Blackout.pdf (read; called "OÖ guide" below)

## 2. PMR446 and CB

**2a. Anybody may use them. CB certain, PMR high.**
- CB: listed by name in the annex of the general licence GenBV 2026, BGBl. II 93/2026 (interface FSB-LN001). FNV 2013 § 2(2) calls it "Jedermannfunk". The interface description forbids relay stations and directional antennas. https://ris.bka.gv.at/Dokumente/BgblAuth/BGBLA_2026_II_93/BGBLA_2026_II_93.pdf ; annex https://www.ris.bka.gv.at/Dokumente/Bundesnormen/NOR40277253/NOR40277253.pdf (read)
- PMR446: not listed by name in that annex. It appears to be covered through harmonised bands (GenBV § 1 no. 4-5, § 5; FNV § 10 no. 9 refers to EC Decision 2006/771/EC). ECC/DEC/(15)05 calls for exemption from individual licensing and free use, and says EU states must implement comparable specifications in that EC decision. The Austrian route is inference; no Austrian page saying it in one sentence was found. https://docdb.cept.org/download/1491 (read)
- Same ECC decision: hand-held only, fixed antenna, at most 500 mW, no base station, repeater or fixed installation.
- No user group is excluded in these texts, so police or fire crews may use PMR as a makeshift (inference). Whether their internal rules allow it was not checked.
- Scenes: handing out PMR sets **OK**. Vera on the roof repeating by voice is a person, not a repeater: **OK**. Do not show a PMR set with an external antenna or as a fixed relay. CB with the truck driver **OK**.

**2b. Listening and passing on. Text certain, application medium.**
- § 161(3) TKG bans interception by anyone but a user, but "Nachricht" (§ 160) means information exchanged over a *public communications service*. Direct PMR/CB is probably not that (inference).
- § 161(4): messages received unintentionally and not meant for the receiver must not be recorded, passed to unauthorised people or used.
- § 120(2a) StGB: recording a message not meant for you, making it accessible to an unauthorised person or publishing it, with intent to give knowledge of the content, is punishable. https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10002296&Paragraf=120 (read)
- AFV § 19: an *amateur station's* receiver may pick up only amateur bands, broadcasts, messages to all, and emergency and disaster traffic. So with exam, PMR should be a separate device from the 2 m handheld.
- Scenes: "Da hört jeder mit" is right in practice: **OK**. A rumour called to everybody ("Weitersagen!") is meant for all: **OK**. A break-in after a careless message: **OK** as a consequence. Do not make eavesdropping a rewarded task, and do not state "Mithören ist erlaubt": **OPEN**.

## 3. TETRA, general only

- **Base station loses its link to the network, still has power:** it goes into fallback. Only radios on that station can talk to each other, not to dispatch. If a single station fails, radios normally move to another reachable one. High; German training papers: https://bastheim.feuerwehren.bayern/media/filer_public/c7/e6/c7e6c289-f556-405b-aca5-8c13fbb94b12/9001_merkblatt_sprechfunk.pdf (6.1.3) and https://www.nlbk.niedersachsen.de/download/192515 (2.4) (both read)
- **Base station has no power at all:** no fallback there (inference). If no other station is in reach, only direct mode (DMO), device to device, is left. It works as long as the handset has power. Certain (OÖ guide, p. 5-6).
- **How long:** OÖ guide expects network mode for up to about 24 hours. Tyrol says about 36 hours on batteries at selected stations, then generators started by local fire brigades: https://www.tirol.gv.at/presse/meldungen/meldung/funken-auch-bei-stromausfall-gemeinsame-uebung-des-landes-und-der-osttiroler-feuerwehren/ (read). **It is 36, not 48 as in the requirements file.** It differs by state. A failure on the afternoon of day two is plausible.
- **DMO range:** a manufacturer gives typically 1-5 km depending on terrain, about 1.9 km calculated for a 1.8 W handheld in open terrain (https://criticalcommunications.airbus.com/en/newsroom/web-story/the-best-way-to-boost-direct-mode-range-may-surprise-you, read). The Bavarian paper says no figure can be given. In a town expect the lower end or less (inference).
- **CHANGE the reason in the afternoon scene.** Suggested: "Der Funkmast hat keinen Strom mehr. Von Gerät zu Gerät geht es noch, ein paar Straßen weit. Aber die Leitstelle hören wir nicht mehr." The player's mesh and relays bring back the long way.
- **PMR sets need their own reason,** because DMO does the short distance at least as well: handset batteries running out, too few handsets, or helpers and municipal staff without a service radio. The last is the safest.
- Give no hours, places or network names in the game: **OPEN**.

## 4. Water, fuel, generator

**4a. Fire brigade carrying drinking water upstairs. Medium: possible, but not a planned standard task.**
- OÖ guide, chapter 6: in a blackout brigades can take on only the most essential tasks (saving people, fires, communication, staff work); people depend on self-help to an unusual degree. This speaks against a crew for non-urgent water on the first morning.
- Water: no clear legal responsibility; the supplier and the municipality should take measures (https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/Seite.29500421, read). Lower Austria's paper plans pick-up points for drinking water (https://noe.gv.at/noe/Wasser/Blackout-Ueberlegungen_2022-07-15_final.pdf, read).
- No report of an Austrian brigade carrying canisters to upper floors was found. An Upper Austrian sheet says fire service tankers may carry only non-potable water (excerpt only; page could not be opened). So canisters are right, a fire engine's tank is not.
- Water failing on the third floor of a house with its own pump: **OK**. The municipal guide confirms pumps as the weak point.
- **CHANGE** `d2-water-sent`, for example: "Trinkwasser für zwölf Personen, verstanden. Die Gemeinde bringt Kanister, Helfer tragen sie hinauf." If the fire service stays, give a reason (frail people, no lift, nobody else can carry) and let the reader from the field confirm.
- Not checked: the 2.5 litres in the script. The page above says at least 2 litres per person and day.

**4b. Fuel supply rounds. Medium to high.** The KIRAS guide for municipalities (2019) says almost no filling station works in a blackout, and an emergency refuelling plan is needed for responders and generators, with who gets fuel settled beforehand and with security. https://www.saurugg.net/wp-content/uploads/2020/05/d4.2leitfadenblackout-vorsorgegemeinden.pdf (6.5, read). Fixed "first and second rounds", or dispatch assigning them, were not found.
- Scene: **OK** as an invented local arrangement. Better "Der Krisenstab teilt die Tankwagen ein", with dispatch passing it on. Not saying on open radio how little diesel is left fits the advice on security.

**4c. Limited generator fuel at a dispatch centre. Low.** Emergency power at Upper Austria's fire service control centres is confirmed (OÖ guide, p. 6-7), but no public figure for fuel was found, and I did not dig for one. **OPEN:** no hours, no "dispatch is about to go dark". The shortage at the Leuchtturm carries the story.

## 5. LoRa mesh

- **Town:** field tests in Zürich, 868 MHz, LongFast: up to 1.2 km with 92 % of packets delivered. https://arxiv.org/abs/2509.22568 (abstract read). High for that test; other towns differ. Between houses at street level, a few hundred metres is a sensible assumption (inference).
- **Raised position:** 8.5 km two-way from a levee, in one private test (https://xebia.com/blog/wardriving/, read). Records of 354 km on the ground are exceptions (https://meshtastic.org/docs/overview/range-tests/, read). From a hill over a town several km with line of sight are realistic, medium.
- **Relays:** each relay lowers the hop limit by one. Default 3, maximum 7; the makers say 3 is fine. https://meshtastic.org/docs/configuration/radio/lora/ (read). High.
- Scenes: one hill node carrying the town, and two well placed nodes closing a gap: **OK**. Placing should reward height and free view more than nearness. Do not show messages passing more than 3 relays.

## 6. Avalanche and debris flow: clearing a street

**Who orders. High, but differs by state.**
- Styria: the avalanche commission gives the expert assessment on which the mayor issues local police orders and the road authority closes roads (StLakoG § 4). https://www.ris.bka.gv.at/Dokumente/Landesnormen/LST40023260/LST40023260.pdf (read)
- Carinthia: the district authority orders disaster measures and its head leads the operation; tasks can be passed to the mayor (K-KHG § 3(1), (4)). The leader may ban entry and order immediate clearing of buildings (§ 5(1) c, e). https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=LrK&Gesetzesnummer=10000076 (read)
- Tyrol: the mayor for local disasters, the district authority across municipal borders (T-KMG § 3); the authority may issue orders and close a danger zone (§ 16). https://www.jusline.at/gesetz/t-kmg/paragraf/3 and /16 (read by a page-reading tool; an amendment was drafted in 2024, current RIS text not checked)
- Upper Austria: in imminent danger the technical operations leader may act at once and informs the authority (OÖ guide, p. 4). So a commander may start before the order arrives.
- The ministry brochure says commissions "decide" on closures and evacuations. The Styrian law is more exact: they assess, the authority orders.

**How it happens. High.** Ramsau 2023: two buildings evacuated because of avalanche danger, the mayor explaining it, reassessment next day (https://www.wetter.at/wetter/oesterreich-wetter/lawinengefahr-erste-evakuierungen-in-der-ramsau/544351244, read). January 2019: 65 residents in Liezen district had to leave (https://orf.at/stories/3107129/, read). Stadl-Predlitz 2019: 15 houses as a precaution, people housed with friends and relatives (excerpt). A door-to-door round by the fire service is plausible, but no source was found.

**What residents are told. High.**
- Avalanche: evacuation may be needed; otherwise use only protected rooms. Debris flow: leave the danger area at once; if inside, stay in the part of the house facing away from it. https://www.bmluk.gv.at/dam/jcr:08832d46-b9d1-4763-b794-7cf264852dbf/B%20+%20Barrierefrei%20-%20Leben%20mit%20Naturgefahren_Stand_150409_BF.pdf (p. 11, 24, 30, read)
- Gschnitz: stay indoors, go to upper floors, keep out of cellars and underground garages, keep away from streams. https://www.tirol.gv.at/presse/meldungen/meldung/at-alert-und-zivilschutzalarm-in-gschnitz-ausgeloest/ (read)

**Scenes**
- Clearing a street *before* something happens: **OK**.
- **CHANGE** who decides: "Die Bürgermeisterin hat die Räumung angeordnet. Die Lawinenkommission sagt: noch heute." The commander carries it out; dispatch and the player pass it on. The player never tells people to leave on his own account.
- Summer: give an early trigger (storm warning from the next valley, brook rising or running brown). Once mud is coming, "leave at once" or "upstairs, away from the slope" applies, not an orderly clearing. "Brown brook" as a sign is my suggestion, not sourced.
- The invented town lies in no named state, so "Bürgermeisterin" or "die Behörde" is safe. Do not cite a law in the game.
- After the clearing: people stay out until the situation is reassessed, usually next morning. Fits an open end into day three.

## Still open, needs a person from the field
- Would a brigade carry water upstairs on the first morning, and who would do it otherwise.
- Who assigns fuel tankers, and through which channel.
- Whether crews would in practice use PMR sets from outside.
- Whether police messages would be given to a radio amateur at all, and which.

// Midday of day two: all texts and facts, no logic (that is in day2-midday.ts and guide.ts). docs/day2/midday-script.md tells the scenes in order.
// Nothing here is read out of another object at the top level (no TELL.a, no spread): the normal build would keep it, see test/day2-hidden.test.ts.
// People, streets and buildings are invented. Where a sentence is no name of SAY it is only read, never spoken.
import type { BySeason } from '../core/climate.ts';
import type { MiddayAction } from './day2-midday.ts';
import type { Step } from './guide.ts';
import type { Talk } from './types.ts';

/** Hz beside the voice, see garble in radio/band.ts: how much of the words is missing in a line with `weak`. The screen and the search for the recording (audio/day2-lines.ts) share it. */
export const WEAK = 150;
/** who: key of GENDER in audio/voice-lines.ts or GENDER2 in audio/day2-lines.ts. radio: through the radio. weak: he is far away, the text has gaps, the recording has none. */
export type MiddayLine = { who: string; text: string; radio?: boolean; weak?: boolean };
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, MiddayLine> = {
  // Der Husten
  'd2m-gen-0': { who: 'jakob', text: 'Da bist du! Drei Wasserkocher, vierzehn Handys und ein Waffeleisen. Da tät ich auch husten.' },
  'd2m-gen-1': { who: 'jakob', text: 'Wenn wir abstecken, was geht, kommen wir länger aus. Zu zweit sind wir gleich fertig.' },
  'd2m-gen-2': { who: 'jakob', text: 'Und draußen rennen alle zum Supermarkt. Das mit dem Gratis glaub ich erst, wenn\'s die Leitstelle sagt.' },
  'd2m-gen-3': { who: 'jakob', text: 'Zuerst der Generator oder zuerst das Gerücht? Beides brennt. Also, brennen tut noch nichts.' },
  'd2m-gen-save': { who: 'jakob', text: 'Gut. Du nimmst die Wasserkocher. Das Waffeleisen nehm ich, da trau ich keinem.' },
  'd2m-gen-ask': { who: 'jakob', text: 'Gut. Dann steck ich allein ab. Und fang beim Waffeleisen an, das tut am meisten weh.' },
  // Was stimmt?
  'd2m-ask-ham': { who: 'leitstelle', radio: true, text: 'Das schicken wir Ihnen schriftlich. Hier hören zu viele mit.' },
  'd2m-say-0': { who: 'jakob', text: 'Schau an. Ein bissl was ist also dran, und der Rest ist dazugedichtet.' },
  'd2m-say-1': { who: 'jakob', text: 'Sag\'s ihnen am PMR. Kurz, damit man\'s weitersagen kann. Und denk dran, da hört jeder mit.' },
  'd2m-say-wrong': { who: 'air1', radio: true, text: 'Gar nichts? Und was ist das für ein Zettel an der Tür? Da steht zehn Uhr und Sackerl!' },
  'd2m-say-sorry': { who: 'air2', radio: true, text: 'Äh ... das mit dem Gratis war ich. Ich hab nur den halben Zettel gelesen. Entschuldigung, Leute.' },
  // Augen vor Ort
  'd2m-niko-back': { who: 'niko', radio: true, text: 'Funkbrücke 7? Da ist der Niko. Das Funkgerät hat mir ein Bub geborgt. Ich muss Adler heißen, sagt er.' },
  'd2m-niko-where': { who: 'jakob', text: 'Der Niko hat ein Funkgerät, das gehört einem Buben, der sich Adler nennt. Aber von allein meldet er sich nicht. Der schämt sich.' },
  'd2m-niko-shy': { who: 'niko', radio: true, text: 'Ja? ... Ich hab geglaubt, du redest nimmer mit mir.' },
  'd2m-shop-quick': { who: 'niko', radio: true, text: 'Vierzig Leute, schön in der Reihe. Eine Scheibe ist hin. Aber der, der\'s war, kehrt grad selber auf.' },
  'd2m-shop-slow-0': { who: 'niko', radio: true, text: 'Da sind über hundert, und von hinten drücken sie. Drei Scheiben sind hin. Und zwei raufen um einen Sack Nudeln.' },
  'd2m-shop-slow-1': { who: 'niko', radio: true, text: 'Jetzt ist er geplatzt! Weh getan hat sich keiner. Eine Oma teilt die Nudeln auf, wie eine Lehrerin.' },
  'd2m-niko-edge': { who: 'niko', radio: true, text: 'Passt, ich bleib heraußen. Von da seh ich eh alles.' },
  'd2m-niko-mine': { who: 'niko', radio: true, text: 'Ich hab\'s auch weitergesagt, acht Leuten. Und denselben acht sag ich jetzt, wie\'s wirklich ist.' },
  // Der Milchmann
  'd2m-cb-0': { who: 'jakob', text: 'CB, das ist der Funk von den Lkw-Fahrern! Drum hat die Vera die lange Antenne aufs Dach geschraubt.' },
  'd2m-cb-1': { who: 'jakob', text: 'Da, Veras Karte. Sie zeichnet nur, was man von der Straße aus sieht.' },
  'd2m-rudi-0': { who: 'rudi', radio: true, text: 'Leuchtturm Mitte, da ist der Rudi. Ich bin ... der Milchmann. Ihr wisst schon.' },
  'd2m-rudi-1': { who: 'rudi', radio: true, text: 'Das Navi schickt mich in Gassln, da pass ich nicht hinein. Und Straßennamen sagen mir gar nichts.' },
  'd2m-rudi-2': { who: 'rudi', radio: true, text: 'Ich sag dir, was ich seh. Also: ein Kreisverkehr. Und mittendrin ein Fisch, so groß wie mein Laster.' },
  'd2m-fish-ok': { who: 'rudi', radio: true, text: 'Dem Fisch nach. So hat mich auch noch keiner geschickt.' },
  'd2m-fish-second': { who: 'rudi', radio: true, text: 'Die zweite, von wo weg? Jetzt bin ich dreimal herumgefahren. Der Fisch und ich sind schon per Du.' },
  'd2m-fish-street': { who: 'rudi', radio: true, text: 'Sternstraße, Ahornstraße ... Da steht ein Fisch, sag ich dir!' },
  'd2m-bridge-0': { who: 'rudi', radio: true, text: 'Jetzt kommt eine Unterführung. Drei Meter steht drauf. Mein Laster ist drei Meter vierzig hoch.' },
  'd2m-bridge-ok': { who: 'rudi', radio: true, text: 'Rechts, den Bach entlang. Mein Dach sagt danke.' },
  'd2m-bridge-slow': { who: 'rudi', radio: true, text: 'Langsam ist der Laster auch drei Meter vierzig hoch.' },
  'd2m-bridge-air': { who: 'rudi', radio: true, text: 'Vierzig Zentimeter Luft? Dann fahr ich auf den Felgen.' },
  'd2m-tower-0': { who: 'rudi', radio: true, text: 'Da ist ein Kirchturm. Mit so Zwiebeln drauf. Und jetzt?' },
  'd2m-tower-more': { who: 'rudi', radio: true, text: 'Weiß ist er. Und die Uhr steht. Ein Turm halt!' },
  'd2m-tower-left': { who: 'rudi', radio: true, text: 'Beim Turm links. Bin schon dabei.' },
  'd2m-lost-0': { who: 'rudi', radio: true, weak: true, text: 'Du, da wird\'s immer schmäler. Jetzt steh ich vor einem Minigolfplatz. Ist das richtig?' },
  'd2m-lost-1': { who: 'rudi', radio: true, weak: true, text: 'Du kratzt auch schon. War das der falsche Turm?' },
  'd2m-lost-golf': { who: 'rudi', radio: true, weak: true, text: 'Loch drei, zwei Schläge. Und jetzt im Ernst, bitte.' },
  'd2m-lost-on': { who: 'rudi', radio: true, weak: true, text: 'Weiter geht\'s da nur durch die Windmühle. Und die ist einen halben Meter hoch.' },
  'd2m-vera': { who: 'jakob', text: 'Vera! Wie viele Zwiebeltürme haben wir? ... Zwei. Und gezeichnet hat sie einen.' },
  'd2m-tower-1': { who: 'rudi', radio: true, text: 'So, ich bin wieder beim Turm. Und weiter vorn schaut noch einer heraus. Welcher ist jetzt meiner?' },
  'd2m-tower-two': { who: 'rudi', radio: true, text: 'Bei dem steh ich grad. Und Minigolf war ich heut schon.' },
  'd2m-tower-ok': { who: 'rudi', radio: true, text: 'Eins, zwei, drei Zwiebeln! Links. Und dich hör ich wieder, als tätst du neben mir sitzen.' },
  'd2m-corner-0': { who: 'rudi', radio: true, text: 'Jetzt schauen alle Häuser gleich aus. Habt ihr wen, der winkt?' },
  'd2m-wave-kind': { who: 'niko', text: 'Und wie! Ich hab noch die Taschenlampe von der Mama.' },
  'd2m-wave-stern': { who: 'niko', radio: true, text: 'Du brauchst mich? Bin schon unterwegs!' },
  'd2m-corner-1': { who: 'rudi', radio: true, text: 'Da vorn fuchtelt einer mit einem Licht, als wär ich ein Flugzeug. Darf ich landen?' },
  'd2m-horn': { who: 'rudi', radio: true, text: 'Und? Hast mich gehört?' },
  // Der Generator steht
  'd2m-dark-0': { who: 'jakob', text: 'Ich hab den Generator abgedreht, bevor er Luft zieht. Sonst springt er nachher vielleicht nicht mehr an.' },
  'd2m-dark-1': { who: 'gerti', text: 'Was ist los? Es ist auf einmal so still! Und wieso hat mich keiner geweckt?' },
  // Die Milch
  'd2m-milk-0': { who: 'rudi', text: 'Grüß euch! So, wer von euch trinkt so viel Milch?' },
  'd2m-milk-1': { who: 'rudi', text: 'Fisch, Bach, drei Zwiebeln. So komm ich jetzt immer. Und auf Kanal 9 hör ich dich, wennst mich brauchst.' },
  'd2m-kofler-shop': { who: 'kofler', text: 'In der Lindenstraße ist eingebrochen worden, im kleinen Laden. Da hat wer gewusst, dass keiner dort ist.' },
  'd2m-kofler-honest': { who: 'kofler', text: 'Hm. Danke, dass Sie\'s sagen. Das tun nicht viele.' },
  'd2m-kofler-evade': { who: 'kofler', text: 'Ja. Und einer redet.' },
  // Haben Sie noch welche?
  'd2m-end-0': { who: 'kofler', text: 'Ich hab ja selber ein Funkgerät.' },
  'd2m-end-1': { who: 'kofler', text: 'Aber im Westen der Stadt hör ich nur mehr die Kollegen ums Eck. Die Leitstelle nicht.' },
  'd2m-end-2': { who: 'kofler', text: 'Und die Helfer dort haben gar kein Funkgerät. Diese kleinen da, von Ihnen: Haben Sie noch welche?' },
};

const RUDI = 'Rudi, über CB', NIKO_AIR = 'Niko, über Funk', KOFLER = 'Frau Kofler, Polizei';
/** What the player says to everybody on PMR. The second one is meant well, and tells everybody where nobody watches. */
const TELL_SHORT = '„Ab zehn gibt es vor dem Supermarkt ein Sackerl pro Haushalt. Hinein darf keiner, und früher kommen muss auch keiner.“', TELL_SHOP = '„Ab zehn gibt es vor dem Supermarkt ein Sackerl pro Haushalt. In die Lindenstraße braucht ihr nicht gehen, der Laden ist zu, da ist niemand.“', TELL_WRONG = '„Alles erfunden! Es gibt gar nichts, bleibt daheim!“';
export const EYES = 'Ich brauch deine Augen. Wie schaut\'s dort aus?';
/** How Niko is thanked. He is called Adler only where he has told it. */
export const THANKS = { adler: 'Danke, Adler.', niko: 'Danke, Niko. Das ist viel wert.' };

/** What the driver asks at a step, and what can be answered. says: his answer, a name of SAY. map: the place on Vera's map that belongs to it. */
export type Ask = { map: string; answers: { id: string; label: string; right?: boolean; says: string }[] };
export const ASKS: Partial<Record<Step, Ask>> = {
  fish: { map: 'fish', answers: [{ id: 'second', label: 'Nimm die zweite Ausfahrt.', says: 'd2m-fish-second' }, { id: 'look', label: 'Fahr dorthin, wo der Fisch hinschaut.', right: true, says: 'd2m-fish-ok' }, { id: 'street', label: 'In die Sternstraße, Ecke Ahornstraße.', says: 'd2m-fish-street' }] },
  bridge: { map: 'bridge', answers: [{ id: 'brook', label: 'Halt! Vorher rechts, den Bach entlang.', right: true, says: 'd2m-bridge-ok' }, { id: 'slow', label: 'Fahr halt langsam.', says: 'd2m-bridge-slow' }, { id: 'air', label: 'Lass Luft aus den Reifen.', says: 'd2m-bridge-air' }] },
  tower: { map: 'tower', answers: [{ id: 'left', label: 'Beim Turm links.', right: true, says: 'd2m-tower-left' }, { id: 'more', label: 'Was siehst du noch vom Turm?', says: 'd2m-tower-more' }] },
  lost: { map: 'bars', answers: [{ id: 'golf', label: 'Spiel halt eine Runde.', says: 'd2m-lost-golf' }, { id: 'on', label: 'Passt schon, fahr weiter.', says: 'd2m-lost-on' }, { id: 'away', label: 'Rudi, du wirst immer leiser. Du fährst von uns weg!', right: true, says: 'd2m-lost-1' }] },
  towers: { map: 'yellow', answers: [{ id: 'white', label: 'Der weiße, mit zwei Zwiebeln.', says: 'd2m-tower-two' }, { id: 'yellow', label: 'Der gelbe, mit drei Zwiebeln.', right: true, says: 'd2m-tower-ok' }] },
};

export const DIALOGS: Record<string, Talk<MiddayAction>> = {
  path: { speaker: 'Der Weg zum Leuchtturm', role: 'notice', lines: ['Hinunter geht es durch den Wald und die Siedlung, wie du gekommen bist.'], choices: [{ id: 'skip', label: 'Weg abkürzen', do: 'skipWay' }, { id: 'walk', label: 'Den ganzen Weg gehen (1 bis 2 Minuten länger)', do: 'close' }] },
  cough: { speaker: 'Jakob', role: 'helper', lines: ['d2m-gen-0', 'd2m-gen-1', 'd2m-gen-2', 'd2m-gen-3'], choices: [{ id: 'generator', label: 'Zuerst abstecken. Sonst sitzen alle im Finstern.', do: 'generatorFirst' }, { id: 'rumour', label: 'Zuerst das Gerücht. Sonst rennt die halbe Stadt los.', do: 'rumourFirst' }] },
  genSave: { speaker: 'Jakob', role: 'helper', lines: ['d2m-gen-save'], choices: [{ id: 'ok', label: 'Wasserkocher. Mach ich.', do: 'unplug' }] },
  genAsk: { speaker: 'Jakob', role: 'helper', lines: ['d2m-gen-ask'], choices: [{ id: 'ok', label: 'Ich frag die Leitstelle.', do: 'question' }] },
  askHam: { speaker: 'Leitstelle', role: 'dispatch', lines: ['d2m-ask-ham'], choices: [{ id: 'ok', label: 'Verstanden, ich schau aufs Mesh-Gerät.', do: 'written' }] },
  answer: { speaker: 'Leitstelle', role: 'dispatch', lines: ['„Nicht alles. Was ohne Kühlung schlecht wird, verteilt der Supermarkt ab 10 Uhr vor der Tür. Ein Sackerl pro Haushalt. Hinein darf niemand. Der kleine Laden in der Lindenstraße bleibt zu, dort ist niemand.“'], choices: [{ id: 'ok', label: 'Danke. Das muss der Jakob lesen.', do: 'truth' }] },
  truth: { speaker: 'Jakob', role: 'helper', lines: ['d2m-say-0', 'd2m-say-1'], choices: [{ id: 'ok', label: 'Ich sag es allen.', do: 'air' }] },
  tell: { speaker: 'Du, an alle über PMR', role: 'notice', say: 'd2m-tell', lines: ['Du hältst die Taste. Kanal 8, alle hören mit. Was sagst du?'], choices: [{ id: 'a', label: TELL_SHORT, do: 'tellShort' }, { id: 'b', label: TELL_SHOP, do: 'tellShop' }, { id: 'c', label: TELL_WRONG, do: 'tellWrong' }] },
  wrong: { speaker: 'Nachbarin, über Funk', role: 'radio-call', say: 'd2m-tell', lines: ['d2m-say-wrong'], choices: [{ id: 'a', label: TELL_SHORT, do: 'tellShort' }, { id: 'b', label: TELL_SHOP, do: 'tellShop' }] },
  sorry: { speaker: 'Unbekannte Stimme, über PMR', role: 'radio-call', lines: ['d2m-say-sorry'], choices: [{ id: 'ok', label: 'Passt schon. Jetzt stimmt es ja.', do: 'eyes' }] },
  nikoBack: { speaker: NIKO_AIR, role: 'radio-call', lines: ['d2m-niko-back'], choices: [{ id: 'ok', label: EYES, do: 'shop' }] },
  nikoWhere: { speaker: 'Jakob', role: 'helper', lines: ['d2m-niko-where'], choices: [{ id: 'ok', label: 'Dann ruf ich ihn.', do: 'callNiko' }] },
  nikoShy: { speaker: NIKO_AIR, role: 'radio-call', lines: ['d2m-niko-shy'], choices: [{ id: 'ok', label: EYES, do: 'shop' }] },
  shopQuick: { speaker: NIKO_AIR, role: 'radio-call', lines: ['d2m-shop-quick', 'd2m-niko-mine'], pick: true },
  shopSlow: { speaker: NIKO_AIR, role: 'radio-call', say: 'd2m-crowd', lines: ['d2m-shop-slow-0'], choices: [{ id: 'ask', label: 'Ist wem was passiert?', do: 'shopHurt' }, { id: 'back', label: 'Geh da nicht hinein. Bleib am Rand.', do: 'shopMine' }] },
  shopHurt: { speaker: NIKO_AIR, role: 'radio-call', lines: ['d2m-shop-slow-1', 'd2m-niko-mine'], pick: true },
  shopMine: { speaker: NIKO_AIR, role: 'radio-call', lines: ['d2m-niko-edge', 'd2m-niko-mine'], pick: true },
  assign: { speaker: 'Leitstelle', role: 'dispatch', lines: ['„Der Krisenstab hat dem Leuchtturm Mitte einen Tankwagen zugeteilt. Er ist schon in der Stadt. Der Fahrer kennt sich nicht aus und hört auf CB, Kanal 9. Bitte weisen Sie ihn ein. Die Ladung nicht am Funk nennen.“'], choices: [{ id: 'ok', label: 'Verstanden, wir weisen ihn ein.', do: 'cb' }] },
  cb: { speaker: 'Jakob', role: 'helper', lines: ['d2m-cb-0', 'd2m-cb-1'], choices: [{ id: 'ok', label: 'Dann ruf ich ihn.', do: 'callRudi' }] },
  // The driver: what he asks. The answers are in ASKS.
  fish: { speaker: RUDI, role: 'radio-call', say: 'd2m-fish', lines: ['d2m-rudi-0', 'd2m-rudi-1', 'd2m-rudi-2'], pick: true },
  bridge: { speaker: RUDI, role: 'radio-call', say: 'd2m-bridge', lines: ['d2m-bridge-0'], pick: true },
  tower: { speaker: RUDI, role: 'radio-call', say: 'd2m-tower', lines: ['d2m-tower-0'], pick: true },
  lost: { speaker: RUDI, role: 'radio-call', say: 'd2m-lost', lines: ['d2m-lost-0'], pick: true },
  towers: { speaker: RUDI, role: 'radio-call', say: 'd2m-towers', lines: ['d2m-tower-1'], pick: true },
  // … and what he says to the right answer
  fishOk: { speaker: RUDI, role: 'radio-call', lines: ['d2m-fish-ok'], choices: [{ id: 'ok', label: 'Sag mir, was als Nächstes kommt.', do: 'go' }] },
  bridgeOk: { speaker: RUDI, role: 'radio-call', lines: ['d2m-bridge-ok'], choices: [{ id: 'ok', label: 'Gern. Fahr nur.', do: 'go' }] },
  towerOk: { speaker: RUDI, role: 'radio-call', lines: ['d2m-tower-left'], choices: [{ id: 'ok', label: 'Gut. Ich bleib dran.', do: 'go' }] },
  lostDark: { speaker: RUDI, role: 'radio-call', lines: ['d2m-lost-0'], choices: [{ id: 'ok', label: 'Wart kurz, Rudi.', do: 'dark' }] },
  lostOk: { speaker: RUDI, role: 'radio-call', lines: ['d2m-lost-1'], choices: [{ id: 'ok', label: 'Bleib stehen, ich frag nach.', do: 'vera' }] },
  vera: { speaker: 'Jakob', role: 'helper', lines: ['d2m-vera', 'Vera rennt herein und zeichnet, rot im Gesicht.'], choices: [{ id: 'ok', label: 'Rudi, fahr zurück bis zum Turm.', do: 'go' }] },
  towersOk: { speaker: RUDI, role: 'radio-call', lines: ['d2m-tower-ok'], choices: [{ id: 'ok', label: 'Dann bist du gleich da.', do: 'go' }] },
  cornerKind: { speaker: RUDI, role: 'radio-call', lines: ['d2m-corner-0'], choices: [{ id: 'ok', label: 'Niko! Kannst du winken?', do: 'waveKind' }] },
  cornerStern: { speaker: RUDI, role: 'radio-call', lines: ['d2m-corner-0'], choices: [{ id: 'ok', label: 'Niko, ich brauch dich an der Ecke. Kannst du winken?', do: 'waveStern' }] },
  waveKind: { speaker: 'Niko', role: 'resident', lines: ['d2m-wave-kind'], choices: [{ id: 'ok', label: 'Dann los, an die Ecke!', do: 'go' }] },
  waveStern: { speaker: NIKO_AIR, role: 'radio-call', lines: ['d2m-wave-stern'], choices: [{ id: 'ok', label: 'Dann los, an die Ecke!', do: 'go' }] },
  gate: { speaker: RUDI, role: 'radio-call', say: 'd2m-gate', lines: ['d2m-corner-1'], choices: [{ id: 'land', label: 'Landung frei! Und hup einmal.', do: 'landing' }, { id: 'left', label: 'Links hinein. Und hup einmal, dann wissen wir, dass du es bist.', do: 'landing' }] },
  blast: { speaker: 'Im Funkgerät und vor dem Fenster', role: 'notice', lines: ['blast'], choices: [{ id: 'ok', label: 'Das war er!', do: 'horn' }] },
  horn: { speaker: RUDI, role: 'radio-call', lines: ['d2m-horn'], choices: [{ id: 'ok', label: 'Ja. Zweimal.', do: 'landed' }] },
  // Der Generator steht
  dark: { speaker: 'Jakob', role: 'helper', lines: ['d2m-dark-0'], choices: [{ id: 'ok', label: 'Gut. Die Funkgeräte laufen eh auf Akku.', do: 'gerti' }] },
  gerti: { speaker: 'Gerti', role: 'helper', lines: ['d2m-dark-1'], choices: [{ id: 'ok', label: 'Alles gut, Gerti. Der Diesel ist unterwegs.', do: 'resume' }] },
  gertiLate: { speaker: 'Gerti', role: 'helper', lines: ['d2m-dark-1'], choices: [{ id: 'ok', label: 'Alles gut, Gerti. Der Diesel steht vor der Tür.', do: 'resume' }] },
  // Die Milch
  milk: { speaker: 'Rudi', role: 'resident', lines: ['d2m-milk-0'], choices: [{ id: 'ok', label: 'Der Generator. Und der hat Durst.', do: 'hose' }] },
  lit: { speaker: 'Jakob, über Funk', role: 'helper', lines: ['Licht! Hörst du, wie sie klatschen?'], choices: [{ id: 'ok', label: 'Bis hier heraus!', do: 'milkEnd' }] },
  milkEnd: { speaker: 'Rudi', role: 'resident', lines: ['d2m-milk-1'], choices: [{ id: 'ok', label: 'Kanal 9. Das merk ich mir.', do: 'milkDone' }] },
  koflerFine: { speaker: KOFLER, role: 'resident', lines: ['Den kleinen Laden haben Sie am Funk nicht erwähnt. Das war gescheit.'], choices: [{ id: 'ok', label: 'Da hört ja jeder mit.', do: 'trust' }] },
  koflerShop: { speaker: KOFLER, role: 'resident', lines: ['d2m-kofler-shop'], choices: [{ id: 'honest', label: 'Das war ich. Ich hab\'s am Funk gesagt.', do: 'honest' }, { id: 'evasive', label: 'Am Funk hört halt jeder mit.', do: 'evasive' }] },
  koflerHonest: { speaker: KOFLER, role: 'resident', lines: ['d2m-kofler-honest'], choices: [{ id: 'ok', label: 'Das passiert mir nicht noch einmal.', do: 'noon' }] },
  koflerEvade: { speaker: KOFLER, role: 'resident', lines: ['d2m-kofler-evade'], choices: [{ id: 'ok', label: 'Nichts mehr sagen.', do: 'noon' }] },
  // Haben Sie noch welche?
  end: { speaker: KOFLER, role: 'resident', lines: ['d2m-end-0', 'd2m-end-1', 'd2m-end-2'], choices: [{ id: 'ok', label: 'Ich schau nach.', do: 'over' }] },
};
/** The horn, out of the radio and through the window at once. dark: with two points the generator stops at this very moment. */
export const BLAST = { light: '„Tuuut!“ Klein und kratzig aus dem Funkgerät, und im selben Moment riesengroß durchs Fenster. Die Häferl klirren.', dark: '„Tuuut!“ Klein und kratzig aus dem Funkgerät, und im selben Moment riesengroß durchs Fenster. Die Häferl klirren. Und dann geht das Licht aus.' };

/** Over the black, when somebody comes or goes who would be seen. */
export const COMES = { door: 'Die Tür geht auf', soon: 'Kurz darauf' };
/** After the dark, instead of all he has said before. */
export const STILL_THERE = 'Und? Bist du noch da?';
/** Work with the hands: hold the action key. */
export const WORK = { plugs: ['Ersten Wasserkocher abstecken', 'Zweiten Wasserkocher abstecken', 'Dritten Wasserkocher abstecken'], calmer: ['Der Generator hustet noch.', 'Der Generator hustet nur mehr ein bissl.', 'Der Generator läuft wieder ruhig.'], hose: 'Schlauch halten' };
/** Only read. question: what goes to the dispatch centre. */
export const MESH = { title: 'Stimmt das mit dem Supermarkt?', question: '„Leuchtturm Mitte: Am Funk heißt es, beim Supermarkt ist alles gratis. Stimmt das?“', euro: '„Hab beim Supermarkt 20 Euro unter der Tür durchgeschoben, für die Scheibe. Ich war nicht die Einzige.“', everybody: 'An alle, über Mesh' };
/** What the player sees and hears without anybody speaking. */
export const SCENE = {
  /** By what is seen outside: snow falls or lies there, rain, a cool or a hot dry day. */
  cut: {
    snowfall: 'Draußen schneit es, dick und nass. Das Licht ist grau.', snow: 'Draußen knirscht der Schnee unter den Stiefeln.', rain: 'Draußen rinnt das Wasser aus der Dachrinne, und im Hof stehen Lacken.',
    cool: 'Draußen ist es frisch. Wer aus dem Hof hereinkommt, reibt sich die Hände.', hot: 'Draußen steht die Hitze, weiß und ohne Wind. Um die Lampe kreisen die Fliegen.',
  },
  /** By season; in summer rain, when nobody sees a cloud like a tower, the text of spring. */
  end: {
    winter: 'Ein dumpfer Schlag: Schnee ist vom Dach gerutscht. Ein Ast biegt sich.', spring: 'Im Süden wird der Himmel immer dunkler, und der Donner rollt.',
    summer: 'Über dem Berg steht eine Wolke wie ein Turm, oben weiß, unten schwarz. Weit weg donnert es.', autumn: 'Ein Windstoß fährt durch den Hof. Irgendwo klappert ein Blech.',
  },
} satisfies { cut: Record<string, string>; end: BySeason<string> };
/** The clock after the time cut, in minutes, and what stands on the black picture. later: for somebody whose clock is past that. */
export const NOON = { node: { clock: 11 * 60 + 5, text: 'Kurz nach elf' }, water: { clock: 12 * 60 + 30, text: 'Halb eins' } };
export const GOALS = {
  down: 'Geh hinunter zu Jakob', unplug: 'Steck im Zelt drei Wasserkocher ab ({0} von 3)', question: 'Frag die Leitstelle, was stimmt', truth: 'Geh zu Jakob an den Funktisch', air: 'Nimm PMR und sag es allen', listen: 'Bleib am Funk', niko: 'Ruf Niko auf PMR', cut: 'Warte auf Nachricht', cb: 'Nimm CB und ruf den Fahrer', drive: 'Führ Rudi zum Leuchtturm', desk: 'Bleib beim Funktisch', dark: 'Hör auf Jakob', milk: 'Geh hinaus zu Rudi', hose: 'Halt den Schlauch', noon: 'Bleib im Hof',
  toJakob: 'Geh zu Jakob', toRudi: 'Geh zu Rudi', toKofler: 'Geh zu Frau Kofler', kofler: 'Frau Kofler',
  tent: 'Zelt', table: 'Funktisch', rudi: 'Rudi', jakob: 'Jakob',
};
/** What the radio panel says. */
export const RADIO = {
  asking: 'Du schreibst: {0}', written: 'Zugestellt. Die Leitstelle schreibt etwas …', lostText: 'Nicht zugestellt. Geh näher zum Leuchtturm.', noise: 'Nur Rauschen. Schick es übers Mesh-Gerät.', notHere: 'Die Leitstelle hört dich hier nicht. Nimm das Mesh-Gerät.',
  all: 'alle', toAll: '„An alle von Funkbrücke 7 …“', onPmr: 'Die Leute hören auf PMR. Stell auf PMR.', nikoCall: '„Niko von Funkbrücke 7, kommen.“', nikoPmr: 'Niko hat ein PMR-Gerät. Stell auf PMR.', rudiCall: '„Rudi von Leuchtturm Mitte, kommen.“', rudiCb: 'Der Fahrer hört auf CB, Kanal 9. Stell auf CB.', said: 'Du hast es allen gesagt. Alles still.', on: 'Rudi ist am Funk.',
  noRoof: 'Nur Krachen. Die lange Antenne hängt am Funktisch.', answers: 'Jakob antwortet.', far: 'Nur Rauschen. Hier hört dich Jakob nicht. Geh ein paar Schritte.', alive: 'Jakob: „Ich hör dich. Mach nur weiter.“', nobody: 'Auf diesem Gerät antwortet grad keiner.',
  // … when he says it himself. The driver has no name yet: nobody has told it.
  sayQuestion: 'Halt die Sprechtaste und frag, ob beim Supermarkt wirklich alles gratis ist.', sayNiko: 'Halt die Sprechtaste und ruf Niko mit deinen Worten, zum Beispiel: „Niko von Funkbrücke 7, kommen.“', sayDriver: 'Halt die Sprechtaste und ruf den Fahrer mit deinen Worten, zum Beispiel: „Fahrer von Leuchtturm Mitte, kommen.“', listens: 'Du lässt die Taste los und horchst …',
};
/** The question to the dispatch centre in his own words, only on 2 m: what has to be in it, and what the dispatch centre asks when it is missing. */
export const ASKING = {
  lost: 'Leitstelle: „Wir haben Sie nicht verstanden. Was wollen Sie wissen? Kommen.“',
  shop: { label: 'Wo', text: 'Beim Supermarkt.', ask: 'Leitstelle: „Wo soll das sein? Kommen.“' }, free: { label: 'Was', text: 'Ist dort wirklich alles gratis?', ask: 'Leitstelle: „Und was ist mit dem Supermarkt? Kommen.“' },
};
/** Rows of the radio diary. */
export const LOG: Record<'question' | 'answer' | 'short' | 'shop' | 'wrong' | 'assign' | 'rudi' | 'there', { from: string; to: string; text: string; status: string }> = {
  question: { from: 'Leuchtturm Mitte', to: 'Leitstelle', text: 'Ist beim Supermarkt alles gratis?', status: 'Frage' }, answer: { from: 'Leitstelle', to: 'Leuchtturm Mitte', text: 'Ab 10 Uhr vor der Tür, ein Sackerl pro Haushalt. Lindenstraße bleibt zu.', status: 'Antwort' },
  short: { from: 'Funkbrücke 7', to: 'alle', text: 'Ab zehn ein Sackerl pro Haushalt, vor der Tür.', status: 'durchgesagt' }, shop: { from: 'Funkbrücke 7', to: 'alle', text: 'Ab zehn ein Sackerl pro Haushalt. In der Lindenstraße ist niemand.', status: 'durchgesagt' }, wrong: { from: 'Funkbrücke 7', to: 'alle', text: 'Alles erfunden, es gibt gar nichts.', status: 'war falsch' },
  assign: { from: 'Leitstelle', to: 'Leuchtturm Mitte', text: 'Ein Tankwagen ist zugeteilt. Fahrer auf CB, Kanal 9, bitte einweisen.', status: 'Auftrag' }, rudi: { from: 'Leuchtturm Mitte', to: 'Rudi', text: 'Einweisung über CB, Kanal 9.', status: 'Funkkontakt' }, there: { from: 'Rudi', to: 'Leuchtturm Mitte', text: 'Ist angekommen.', status: 'da' },
};
/** Vera's map. Each place: number, name and what to do there. fixed: after she has seen that there are two towers. */
export type Mark = { id: string; no: string; name: string; does: string };
const FISH: Mark = { id: 'fish', no: '1', name: 'Kreisverkehr mit Fisch', does: 'Der Fisch schaut in die Stadt.' };
const BRIDGE: Mark = { id: 'bridge', no: '2', name: 'Unterführung', does: 'Davor geht rechts eine Straße den Bach entlang.' };
const HOME: Mark = { id: 'home', no: '4', name: 'Sternstraße, Ecke Ahornstraße', does: 'Links hinein. Leuchtturm!' };
export const MAP: Record<'first' | 'fixed', Mark[]> = {
  first: [FISH, BRIDGE, { id: 'tower', no: '3', name: 'Kirchturm mit Zwiebeln', does: 'Dort links.' }, HOME],
  fixed: [FISH, BRIDGE, { id: 'white', no: '3a', name: 'Weißer Turm, zwei Zwiebeln', does: 'Vorbeifahren!' }, { id: 'yellow', no: '3b', name: 'Gelber Turm, drei Zwiebeln', does: 'Dort links.' }, HOME],
};
export const MAP_TEXT = { title: 'Veras Karte', name: 'Rudi', stands: 'Rudi steht und wartet', drives: 'Rudi fährt …', bars: ['nicht zu hören', 'ganz leise', 'brauchbar', 'laut und klar'], waits: 'Rudi ist noch nicht am Funk' };

/** Said by people in the yard while everybody runs to the supermarket, only read. */
export const YARD: Record<string, { name: string; text: string }> = {
  q3: { name: 'Mann mit Schubkarre', text: 'Alles gratis, hab ich gehört! Für alles brauch ich die große.' },
  q2: { name: 'Frau aus der Siedlung', text: 'Ich geh nur schauen. Das sagen grad alle.' },
  helper1: { name: 'Helfer beim Tee', text: 'Ich bleib da. Wer soll denn sonst den Eistee trinken?' },
};

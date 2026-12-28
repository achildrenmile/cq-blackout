// Sentences that only fit winter, and what is said instead. `except` lists the seasons in which the original stays.
// The replacements have their own recordings: voice/<id>-mild.mp3.
import type { Events, Season } from '../core/events.ts';
export const SWAPS: { except: Season[]; from: string; to: string }[] = [
  { except: ['winter'], from: 'Frau Moser bleibt inzwischen im Warmen. Der Jakob macht ihr einen Tee.', to: 'Frau Moser bleibt inzwischen im Leuchtturm. Der Jakob macht ihr einen Tee.' },
  { except: ['winter'], from: 'Hast den Node? Dann pass auf dich auf, oben ist es glatt.', to: 'Hast den Node? Dann pass auf dich auf, oben ist es stockfinster.' },
  { except: ['winter'], from: 'Wir sitzen alle in der Küche, da ist es warm. Alles in Ordnung!', to: 'Wir sitzen alle in der Küche und spielen Karten. Alles in Ordnung!' },
  { except: ['winter', 'spring', 'autumn'], from: 'Bei uns im Sonnwendhof steckt der Lift. Drei Leute sind drin. Verletzt ist keiner, aber kalt ist ihnen.', to: 'Bei uns im Sonnwendhof steckt der Lift. Drei Leute sind drin. Verletzt ist keiner, aber heiß ist ihnen.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Es ist kalt drin, sie sollen so schnell wie möglich heraus', to: 'Es ist heiß drin, sie sollen so schnell wie möglich heraus' },
  // Summer: nobody asks for blankets, but for water.
  { except: ['winter', 'spring', 'autumn'], from: 'Ein paar Familien bleiben über Nacht bei uns. Wir bräuchten Decken hierher.', to: 'Ein paar Familien bleiben über Nacht bei uns. Wir bräuchten Trinkwasser hierher.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Wie viele Decken braucht ihr?', to: 'Wie viele Kisten Wasser braucht ihr?' },
  { except: ['winter', 'spring', 'autumn'], from: 'Habt ihr selber keine mehr?', to: 'Habt ihr selber keines mehr?' },
  { except: ['winter', 'spring', 'autumn'], from: 'Ah, das hab ich vergessen! Zwanzig Decken.', to: 'Ah, das hab ich vergessen! Zwanzig Kisten.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Die letzten sechs sind grad weg, und es kommen noch Leute.', to: 'Die letzten sechs Kisten sind grad weg, und es kommen noch Leute.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Decken sind eingeteilt. Zwanzig Stück gehen mit dem nächsten Fahrzeug zum Leuchtturm Mitte.', to: 'Das Trinkwasser ist eingeteilt. Zwanzig Kisten gehen mit dem nächsten Fahrzeug zum Leuchtturm Mitte.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Zwanzig Decken, ich hab nachgezählt. Die Kleinen haben sich gleich eine Höhle gebaut.', to: 'Zwanzig Kisten, ich hab nachgezählt. Die Kleinen haben gleich beim Tragen geholfen.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Danke fürs Nachschauen! Wir haben genug Decken.', to: 'Danke fürs Nachschauen! Wir haben genug Wasser.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Heute Abend noch. Bis morgen warten geht nicht.', to: 'So schnell wie möglich. Bis morgen warten geht nicht.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Decken für den Leuchtturm', to: 'Trinkwasser für den Leuchtturm' },
  { except: ['winter', 'spring', 'autumn'], from: 'Decken', to: 'Trinkwasser' },
  { except: ['winter', 'spring', 'autumn'], from: 'die Decken', to: 'das Trinkwasser' },
  { except: ['winter', 'spring', 'autumn'], from: 'Passt schon. Bis dahin rücken wir halt ein bissl zusammen.', to: 'Passt schon. Bis dahin teilen wir halt ein bissl.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Decken hat dort niemand verlangt.', to: 'Trinkwasser hat dort niemand verlangt.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Heizgerät', to: 'Kühlgerät' },
  { except: ['winter', 'spring', 'autumn'], from: 'Decken insgesamt', to: 'Kisten insgesamt' },
  { except: ['winter', 'spring', 'autumn'], from: '20 Decken', to: '20 Kisten Trinkwasser' },
  { except: ['winter', 'spring', 'autumn'], from: 'Er braucht es noch heute Abend', to: 'Er braucht es so schnell wie möglich' },
  { except: ['winter', 'spring', 'autumn'], from: 'Im Leuchtturm Mitte schlafen heute alle unter warmen Decken.', to: 'Im Leuchtturm Mitte haben heute Nacht alle genug zu trinken.' },
];

/** What Gerti says on the radio when the weather turns. The names are the ones of the recordings (audio/voice-lines.ts). */
export const REPORTS = {
  'storm-hill': 'Gerti: „Gewitter! Weg vom Gipfel und von hohen Bäumen, gleich hinunter. Der Node kann warten.“',
  storm: 'Gerti: „Im Westen blitzt es. Das Gewitter kommt zu uns herein.“',
  'storm-over': 'Gerti: „Das Ärgste vom Gewitter ist durch.“',
  heavy: 'Gerti: „Jetzt schneit es richtig. Pass auf Äste auf, der Schnee ist schwer.“',
  fog: 'Gerti: „Der Nebel zieht ein. Bleib auf dem Weg.“',
  snow: 'Gerti: „Es fängt zu schneien an. Dem Funk macht das nichts.“',
  rain: 'Gerti: „Es fängt zu regnen an. Dem Funk macht das nichts.“',
};
/** `hill`: the player stands on the Föhrenkogel. */
export function report({ from, to }: Pick<Events['weather'], 'from' | 'to'>, season: Season, hill?: boolean) {
  if (to === 'storm') return hill ? REPORTS['storm-hill'] : REPORTS.storm;
  if (from === 'storm') return REPORTS['storm-over'];
  if (to === 'heavy') return REPORTS.heavy;
  if (to === 'fog') return REPORTS.fog;
  if (to === 'wet' && from !== 'heavy') return season === 'winter' ? REPORTS.snow : REPORTS.rain;
  return null;
}

/** Replaces the winter sentences inside plain data (objects and lists), in place. */
export function dress(data: object, season: Season) {
  const swap = new Map(SWAPS.filter((s) => !s.except.includes(season)).map((s) => [s.from, s.to]));
  const walk = (o: Record<string, unknown>) => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'string') { if (swap.has(v)) o[k] = swap.get(v); } else if (v && typeof v === 'object') walk(v as Record<string, unknown>); } };
  walk(data as Record<string, unknown>);
}

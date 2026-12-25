// Sentences that only fit winter, and what is said instead. `except` lists the seasons in which the original stays.
// The replacements have their own recordings: voice/<id>-mild.mp3.
export const SWAPS = [
  { except: ['winter'], from: 'Seit dem Nachmittag ist der Strom weg. In der ganzen Stadt. Telefon und Internet auch.', to: 'Seit einer guten halben Stunde ist der Strom weg. In der ganzen Stadt. Telefon und Internet auch.' },
  { except: ['winter'], from: 'Frau Moser bleibt inzwischen im Warmen. Der Jakob macht ihr einen Tee.', to: 'Frau Moser bleibt inzwischen im Leuchtturm. Der Jakob macht ihr einen Tee.' },
  { except: ['winter'], from: 'Hast den Node? Dann pass auf dich auf, oben ist es glatt.', to: 'Hast den Node? Dann pass auf dich auf, oben ist es stockfinster.' },
  { except: ['winter'], from: 'Magst einen Tee? Du schaust durchgefroren aus.', to: 'Magst einen Tee? Du schaust müde aus.' },
  { except: ['winter'], from: 'Daheim hat es nur mehr acht Grad. Da ist es hier richtig gemütlich.', to: 'Daheim ist es stockfinster. Da ist es hier richtig gemütlich.' },
  { except: ['winter'], from: 'Wir sitzen alle in der Küche, da ist es warm. Alles in Ordnung!', to: 'Wir sitzen alle in der Küche und spielen Karten. Alles in Ordnung!' },
  { except: ['winter', 'spring', 'autumn'], from: 'Bei uns im Sonnwendhof, Stiege 2, steckt der Lift. Drei Leute sind drin. Verletzt ist keiner, aber kalt ist ihnen.', to: 'Bei uns im Sonnwendhof, Stiege 2, steckt der Lift. Drei Leute sind drin. Verletzt ist keiner, aber heiß ist ihnen.' },
  { except: ['winter', 'spring', 'autumn'], from: 'Es ist kalt drin, sie sollen heute noch heraus', to: 'Es ist heiß drin, sie sollen heute noch heraus' },
];

/** Replaces the winter sentences inside plain data (objects and lists), in place. */
export function dress(data, season) {
  const swap = new Map(SWAPS.filter((s) => !s.except.includes(season)).map((s) => [s.from, s.to]));
  const walk = (o) => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'string') { if (swap.has(v)) o[k] = swap.get(v); } else if (v && typeof v === 'object') walk(v); } };
  walk(data);
}

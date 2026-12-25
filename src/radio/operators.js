// Who you are on the air. Everybody may use the licence-free radios; amateur radio needs a licence.
export const HANDHELD = {
  pmr: { label: 'PMR', sub: 'Sprache', name: 'PMR', about: 'PMR: Sprechfunk, für alle frei.' },
  mesh: { label: 'Mesh', sub: 'Text', name: 'Mesh', about: 'Mesh: Text von Gerät zu Gerät.' },
  cb: { label: 'CB', sub: 'Sprache', name: 'CB-Funk', about: 'CB-Funk: 27 MHz, für alle frei.' },
  vhf: { label: '2 m', sub: 'Sprache', name: '2 Meter', about: '2 Meter: Amateurfunk, 5 Watt.' },
  uhf: { label: '70 cm', sub: 'Sprache', name: '70 Zentimeter', about: '70 Zentimeter: Amateurfunk.' },
};
export const OPERATORS = {
  free: { label: 'Ohne Lizenz', sub: 'PMR, Mesh, CB', modes: ['pmr', 'mesh', 'cb'] },
  ham: { label: 'Mit Amateurfunklizenz', sub: 'dazu 2 m, 70 cm, Kurzwelle, Satellit', modes: ['pmr', 'mesh', 'cb', 'vhf', 'uhf'] },
};
export const operatorOf = (id) => (Object.hasOwn(OPERATORS, id ?? '') ? id : 'free');

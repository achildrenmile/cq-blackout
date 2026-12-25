// What people in the Leuchtturm and behind front doors say. Every sentence here has a voice file, see tools/voice/README.md.
export const TALK = {
  jakob: {
    intro: ['Servus! Ich bin der Jakob. Wer hereinkommt, meldet sich bei mir.'],
    request: ['Du bist vom Funk? Gut. Die Frau Moser steht draußen vor der Tür und wartet auf dich.'],
    nodeHere: ['Der Node steht drüben am Funktisch. Nimm ihn nur mit.'],
    nodeTaken: ['Hast den Node? Dann pass auf dich auf, oben ist es glatt.'],
    climb: ['Ich schau inzwischen auf die Frau Moser.'],
    dispatch: ['Ich hab am Funk mitgehört. Die Leitstelle schickt wen, das hilft uns sehr.'],
    arrival: ['Draußen tut sich was. Schau, der Wagen kommt.'],
    other: ['Vierzig Leute hab ich heut schon aufgeschrieben. Alle haben einen Platz.', 'Tee gibt es links, Betten rechts. Und wer was weiß, sagt es mir.'],
  },
  mitzi: {
    tea: ['Da, nimm. Vorsicht, der ist heiß.', 'Suppe gibt es auch. Und bring das Häferl wieder zurück, gell?'],
    again: ['Noch einer? Ist genug da, der Kessel steht am Gas.'],
  },
  reiter: { family: ['Daheim ist es stockfinster. Da ist es hier richtig gemütlich.', 'Die Kleine hat gleich gefragt, ob wir morgen wieder herkommen.'] },
};

// Answers to a knock: `voice` speaks behind the door, `text` alone is only read. Nobody from the Leuchtturm: these four are heard here and nowhere else.
export const DOORS = [
  { text: 'Niemand macht auf. Abgesperrt.' },
  { voice: 'neighbour1', text: 'Uns geht es gut, danke! Schau lieber bei der Nachbarin.' },
  { text: 'Abgesperrt. Ein Zettel klebt da: „Sind bei der Oma.“' },
  { voice: 'neighbour2', text: 'Wer ist da? … Vom Funk? Gut, dass es euch gibt!' },
  { text: 'Abgesperrt. Drinnen brennt keine Kerze.' },
  { voice: 'neighbour3', text: 'Wir sitzen alle in der Küche, da ist es warm. Alles in Ordnung!' },
  { voice: 'neighbour4', text: 'Danke fürs Nachschauen! Wir haben genug Decken.' },
  { text: 'Abgesperrt. „Sind im Leuchtturm“ steht auf dem Zettel.' },
];

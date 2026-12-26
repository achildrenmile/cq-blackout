// The engines that are compared. Each: name, bytes that are loaded once, make().
import { grammar } from './understand.js';
import * as vosk from './vosk.js';
import * as whisper from './whisper.js';

export const HINT = 'Funkmeldung an die Leitstelle von Funkbrücke 7: Karl Moser, Nebelgasse 14, Insulin, eine Packung, dringend.';
export const ENGINES = {
  'vosk-words': { name: 'Vosk, nur erwartete Wörter', bytes: vosk.SIZE, make: (o) => vosk.createVosk({ ...o, words: grammar(o.streets) }) },
  'vosk-free': { name: 'Vosk, alle Wörter', bytes: vosk.SIZE, make: (o) => vosk.createVosk(o) },
  whisper: { name: 'Whisper base', bytes: whisper.SIZE, make: (o) => whisper.createWhisper(o) },
  'whisper-hint': { name: 'Whisper base mit Vorgabe', bytes: whisper.SIZE, make: (o) => whisper.createWhisper({ ...o, hint: HINT }) },
};

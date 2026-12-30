// What looks like a text for lang/check.ts but is none, or is the same in every language.
export const NO_TEXT_FILES = ['src/ui/vera-map.ts', // only drawings and styles, its words stand in day2-midday-content.ts
  'src/world/street-names.ts', // the streets of Auenbruck keep their names
  'src/ui/day3-needle.ts', // drawings and styles, its words stand in day3-afternoon-content.ts
  'src/audio/saying-lines.ts', // both languages side by side, the test compares them with the texts of the story
  'src/day3-keys.ts', ...['power', 'shader', 'lamps', 'signals', 'glow'].map((f) => `src/world/day3-${f}.ts`), // keys for a test build, and shaders
  ...['words', 'words-en', 'understand', 'mic', 'files', 'vosk', 'sayings/index', ...['day2-morning', 'day2-midday', 'day2-afternoon', 'day2-evening', 'day3-dawn', 'day3-forenoon', 'day3-afternoon', 'day3-evening'].map((f) => `sayings/${f}`)].map((f) => `src/speech/${f}.ts`)]; // words for recognising, each language has its own file
export const NO_TEXT = new Set([
  // the choice of the language itself
  'Deutsch', 'English', 'Sprache, Language', 'Sprache · Language', 'segment languages {0}',
  // the name of the game
  'CQ Blackout', 'BLACKOUT',
  // style classes, selectors, keys
  'plate objective', 'plate gauges', 'tool tool-{0}', 'toast aside', 'overlay {0}', 'credits help', 'wordmark {0}', 'menu sure', 'panel map', 'panel pause', 'cinema dark {0}', 'caption on {0}', 'way {0}', 'button, input', 'input, textarea, select, [contenteditable]',
  'Escape', 'Shift', 'ShiftLeft', 'ShiftRight', 'Space', 'Enter', 'ArrowDown', 'ArrowUp', 'KeyE', 'KeyL', 'KeyM', 'KeyT', 'ASDFGHJKL',
  // bones of the figures, units, ids
  'Head', 'Neck', 'Spine', 'Spine1', 'Spine2', 'Hand', 'UpperArm', 'Forearm', 'Hz', 'told {0}', 'mark mark-{0}',
  // messages for the console, parts of cache keys
  'Audio is not available', 'Voice line cannot be played', 'Music cannot be played', 'bloom shader changed, broken pixels are not caught', 'A route needs a point', 'No such place on the way: {0}', 'model {0}: {1}', 'texture {0}: {1}', 'Unknown radio mode: {0}', 'chunk made without the worker', 'no worker', '{0} made without a worker', 'foliage painted without a worker',
  'light does not fit the rooms, run tools/bake-interior.ts', 'interior light missing', 'texture missing', 'mountain backdrop missing', ', wet leaves',
  // signs on the air, addresses, classes and keys of the parts that came with the changing cases
  'CQ CQ CQ TEST K', 'R R TNX UR RST 579 579 BK', 'QRL? QRL?', 'VVV VVV = 73 73 E E', '{0}…', '…', 'node {0} {1}', 'CQ SSTV', '{0} DE {1} = 73 SK', '{0} …', '–', '{0}  DE {1}', '{0} DE {1}', 'done decided', 'KeyF', 'Winlink', 'CQ BLACKOUT', 'cqblackout.oeradio.at', 'log contacts', 'air calls', 'credits collection', 'way keepsake', 'AbortError', 'no picture', 'BUTTON', 'ArrowLeft', 'ArrowRight', 'speech-licenses.txt', 'NotAllowedError', 'SecurityError', 'segment tabs', 'readback crib', 'float a = max(0.0, 1.0 - length(u)); a *= a;',
  // day two
  'GGDDDDGGCCGGDDGG', /* notes */ 'Brandstätter', 'Toni', 'daylight: a shader has changed, not found:', '{0} uniform samplerCube open', 'float d = length(w.xz);', 'wall by day', 'ground by day', 'street by day', '), sky, up); }', '), mix(sky, paneSky, dayK), up) * (1.0 - dayK * (1.0 - up)) + paneLow * dayK * (1.0 - up); }',
  'Stromberger', 'd2:yard:', 'd2:yard:moser', 'd2:yard:{0}', 'd2m:yard:', 'd2m:yard:{0}', 'beta test', 'Kofler', 'xMidYMid meet', 'place {0} {1}',
]);

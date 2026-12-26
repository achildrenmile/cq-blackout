// What looks like a text for lang/check.mjs but is none, or is the same in every language.
export const NO_TEXT_FILES = ['src/world/street-names.js', // the streets of Auenbruck keep their names
  ...['words', 'understand', 'engines', 'speech', 'mic', 'files', 'vosk', 'whisper', 'whisper-worker'].map((f) => `src/speech/${f}.js`)]; // speaking oneself is a test in German only, the English game has no switch for it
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
  'Audio is not available', 'Voice line cannot be played', 'Music cannot be played', 'bloom shader changed, broken pixels are not caught', 'model {0}: {1}', 'texture {0}: {1}', 'Unknown radio mode: {0}', 'chunk made without the worker', 'no worker', '{0} made without a worker', 'foliage painted without a worker',
  'light does not fit the rooms, run tools/bake-interior.mjs', 'interior light missing', 'texture missing', 'mountain backdrop missing', ', wet leaves',
  // signs on the air, addresses, classes and keys of the parts that came with the changing cases
  'CQ CQ CQ TEST K', 'R R TNX UR RST 579 579 BK', 'QRL? QRL?', 'VVV VVV = 73 73 E E', '{0}…', '…', 'node {0} {1}', 'CQ SSTV', '{0} DE {1} = 73 SK', '{0} …', '–', '{0}  DE {1}', '{0} DE {1}', 'done decided', 'KeyF', 'Winlink', 'CQ BLACKOUT', 'cqblackout.oeradio.at', 'log contacts', 'air calls', 'credits collection', 'way keepsake', 'AbortError', 'no picture', 'BUTTON', 'ArrowLeft', 'ArrowRight', 'segment tabs', 'readback crib', 'float a = max(0.0, 1.0 - length(u)); a *= a;',
]);

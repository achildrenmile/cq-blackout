// What looks like a text for lang/check.mjs but is none, or is the same in every language.
export const NO_TEXT_FILES = ['src/world/street-names.js']; // the streets of Auenbruck keep their names
export const NO_TEXT = new Set([
  // the choice of the language itself
  'Deutsch', 'English', 'Sprache, Language', 'Sprache · Language', 'segment languages {0}',
  // the name of the game
  'CQ Blackout', 'BLACKOUT',
  // style classes, selectors, keys
  'plate objective', 'plate gauges', 'tool tool-{0}', 'toast aside', 'overlay {0}', 'credits help', 'wordmark {0}', 'menu sure', 'panel map', 'panel pause', 'cinema dark {0}', 'caption on {0}', 'way {0}', 'button, input', 'input, textarea, select, [contenteditable]',
  'Escape', 'Shift', 'ShiftLeft', 'ShiftRight', 'Space', 'Enter', 'ArrowDown', 'ArrowUp', 'KeyE', 'KeyL', 'KeyM', 'KeyT', 'ASDFGHJKL',
  // bones of the figures, units, ids
  'Head', 'Neck', 'Spine', 'Spine1', 'Spine2', 'Hand', 'UpperArm', 'Forearm', 'Hz', 'told {0}',
  // messages for the console, parts of cache keys
  'Audio is not available', 'Voice line cannot be played', 'Music cannot be played', 'bloom shader changed, broken pixels are not caught', 'model {0}: {1}', 'texture {0}: {1}', 'Unknown radio mode: {0}', 'chunk made without the worker', 'no worker', '{0} made without a worker', 'foliage painted without a worker',
  'light does not fit the rooms, run tools/bake-interior.mjs', 'interior light missing', 'texture missing', 'mountain backdrop missing', ', wet leaves',
]);

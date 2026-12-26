import files from './files.js';
import page from './page.js';
import story from './story.js';
import way from './way.js';
import radio from './radio.js';
import ui from './ui.js';
import world from './world.js';
export const parts = { story, way, radio, ui, world };
export default { ...files, ...page, '*': Object.assign({}, ...Object.values(parts)) };

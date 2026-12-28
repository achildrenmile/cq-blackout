import files from './files.ts';
import page from './page.ts';
import story from './story.ts';
import way from './way.ts';
import radio from './radio.ts';
import ui from './ui.ts';
import world from './world.ts';
export const parts = { story, way, radio, ui, world };
export default { ...files, ...page, '*': Object.assign({}, ...Object.values(parts)) };

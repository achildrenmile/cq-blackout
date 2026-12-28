import files from './files.ts';
import page from './page.ts';
import story from './story.ts';
import way from './way.ts';
import radio from './radio.ts';
import ui from './ui.ts';
import world from './world.ts';
import day2 from './day2.ts';
import midday from './day2-midday.ts';
import afternoon from './day2-afternoon.ts';
import evening from './day2-evening.ts';
import day3 from './day3.ts';
import dawn3 from './day3-dawn.ts';
import forenoon3 from './day3-forenoon.ts';
import afternoon3 from './day3-afternoon.ts';
import evening3 from './day3-evening.ts';
export const parts = { story, way, radio, ui, world, day2, midday, afternoon };
export default { ...files, ...page, 'src/story/day2-evening-content.ts': evening,
  'src/story/day3-content.ts': day3, 'src/story/day3-dawn-content.ts': dawn3, 'src/story/day3-forenoon-content.ts': forenoon3, 'src/story/day3-afternoon-content.ts': afternoon3, 'src/story/day3-evening-content.ts': evening3,
  '*': Object.assign({}, ...Object.values(parts)) };

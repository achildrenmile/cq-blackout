import { human, sleep } from './human.mjs';
const g = await human({ w: 1280, h: 720, tag: 't1' }); await g.open(); console.log(await g.S());
await g.shot('title'); await g.hit('Spiel starten'); await sleep(900); console.log(await g.S()); await g.shot('intro');
for (let i = 0; i < 12; i++) { const s = await g.S(); if (!s.dialog) break; if (s.st !== 'intro') break; await g.press('KeyE'); await sleep(420); }
await sleep(400); let s = await g.S(); console.log(s); await g.shot('req');
await g.move(640, 360); await g.move(740, 360); await sleep(200); console.log('yaw after +100px', (await g.S()).yaw, 'before', s.yaw);
console.log(await g.events(), g.errs()); g.close();

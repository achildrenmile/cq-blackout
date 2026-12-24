import fs from 'node:fs'; import zlib from 'node:zlib';
const P='/home/achildrenmile/repo/cq-blackout-wt/inside/public/models/people/';
for(const f of ['anims','helper','man1','woman1','resident']){const b=zlib.gunzipSync(fs.readFileSync(P+f+'.bin'));const n=b.readUInt32LE(0);const h=JSON.parse(b.slice(4,4+n));
if(f==='anims')console.log(JSON.stringify({...h,carry:undefined}));else{const r=(a,k)=>a.map(x=>+x.toFixed(3));console.log(f,Object.keys(h),h.g,'pelvisY',h.pelvisY,h.lift,h.walkSpeed,'off',JSON.stringify(r(h.offset)),'bindP',JSON.stringify(r(h.bindP)),'bindQ',JSON.stringify(r(h.bindQ)));}}

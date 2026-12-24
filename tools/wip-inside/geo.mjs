import fs from 'node:fs';
const R='/home/achildrenmile/repo/cq-blackout-wt/inside/';
const { parseCity }=await import(R+'src/world/city-data.js'); const { parseTerrain }=await import(R+'src/world/terrain-data.js'); const {PLACES}=await import(R+'src/world/places.js');
const load=(f)=>{const b=fs.readFileSync(R+'public/data/'+f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const city={data:parseCity(load('city.bin'))},terrain=parseTerrain(load('terrain.bin')),L=PLACES.leuchtturm;
const b=city.data.buildingAt(L.x,L.z)??[...city.data.near(L.x,L.z,25)].sort((p,q)=>q.height-p.height)[0]; let best=null;const p=b.pts;
for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],c=p[j],len=Math.hypot(c[0]-a[0],c[1]-a[1]),n=[-(c[1]-a[1])/len,(c[0]-a[0])/len],m=[(a[0]+c[0])/2,(a[1]+c[1])/2];let open=0;for(let d=2;d<26;d+=2){if(city.data.buildingAt(m[0]+n[0]*d,m[1]+n[1]*d))break;open=d;}const score=Math.min(len,26)+open*1.6+n[1]*6;if(len>9&&(!best||score>best.score))best={score,m,n,len,open};}
const {m,n}=best,yaw=Math.atan2(n[0],n[1]);const c=Math.cos(yaw),s=Math.sin(yaw);
const loc=(X,Z)=>{const dx=X-m[0],dz=Z-m[1];return[+(dx*c-dz*s).toFixed(2),+(dx*s+dz*c).toFixed(2)]};const world=(x,z)=>[m[0]+x*c+z*s,m[1]-x*s+z*c];
console.log('cls',b.cls,'roof',b.roof,'base',b.base,'h',b.height,'len',best.len,'yaw',yaw,'m',m);console.log('pts local',b.pts.map(q=>loc(...q)));
for(const z of [6,4,3,2,1,.4,0,-1,-3,-6,-10,-14])console.log('z',z,[-12,-9,-6,-3,-1,0,1,3,6,9,12].map(x=>(terrain.heightAt(...world(x,z))-b.base).toFixed(2)).join(' '));
for(const o of city.data.near(L.x,L.z,18))if(o!==b)console.log('neighbour',o.cls,o.height,o.base-b.base,o.pts.map(q=>loc(...q)).join(' | '));

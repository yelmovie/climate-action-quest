import test from 'node:test';
import assert from 'node:assert/strict';
import {SCANS,LOOKS,placeAt,scanStep,capsuleHints,guessOf} from '../src/stage-03-drone.js';
import {humanSites,scannedScenes,resourceCategories} from '../src/activity-data.js';
import {gradeResource} from '../src/activity-rules.js';
import {conceptArt,humanArt} from '../src/concept-art.js';

const BANNED=/경향|근거|추세|기준점|장기적|확정/;
const box=p=>[p.x-p.w/2,p.y-p.h/2,p.x+p.w/2,p.y+p.h/2];

test('every scene to scan has its own clue, its own way to look and a way in',()=>{
 assert.deepEqual(Object.keys(SCANS).map(Number),scannedScenes);
 for(const key of ['clue','tip','look'])assert.equal(new Set(scannedScenes.map(i=>SCANS[i][key])).size,scannedScenes.length,key);
 for(const i of scannedScenes){
  const s=SCANS[i];assert.ok(LOOKS[s.look],s.look);assert.equal(s.from.length,2);assert.ok(conceptArt[humanArt[i]].src);
  assert.ok(s.clue.endsWith('?')&&s.clue.length<=20,s.clue);assert.ok(s.tip.length<=24,s.tip);
  for(const text of [s.clue,s.tip,...s.places.map(p=>p.say||'')])assert.doesNotMatch(text,BANNED);
 }
});

test('the places lie inside the picture, are big enough to press and never share a spot',()=>{
 for(const i of scannedScenes){
  const {places}=SCANS[i];assert.ok(places[0].ok,'data-spot="0" always answers the clue');assert.ok(places.filter(p=>!p.ok).length>=2,'there is something else to look at');
  for(const p of places){
   const [l,t,r,b]=box(p);assert.ok(l>=0&&t>=0&&r<=1&&b<=1,`${i} ${p.name}`);assert.ok(p.name);
   assert.ok(p.w>=.1&&p.h*9/16>=.056,`${i} ${p.name} is too small`);assert.equal(!!p.say,!p.ok,'only the other things are talked about');
   for(const q of places)if(q!==p){const [L,T,R,B]=box(q);assert.ok(r<=L||l>=R||b<=T||t>=B,`${i} ${p.name} covers ${q.name}`);}
  }
  places.forEach((p,n)=>assert.equal(placeAt(SCANS[i],p.x,p.y),n));assert.equal(placeAt(SCANS[i],-1,-1),-1);
  for(const rest of [SCANS[i].rest,SCANS[i].tall||SCANS[i].rest])for(const dx of [-.05,0,.05])for(const dy of [-.035,0,.035])assert.equal(placeAt(SCANS[i],rest[0]+dx,rest[1]+dy),-1,`${i}: the waiting drone scans nothing by itself`);
 }
});

test('the answer is in view on the lowest and on the narrowest screen, and there the drone waits well inside',()=>{
 const low=16/9/3.35; // how much of the picture's height a phone lying down shows
 for(const i of scannedScenes){
  const {places:[p],y,px,zoom,rest,tall}=SCANS[i],top=(1-low)*y/100;
  assert.ok(p.y>top+.05&&p.y<top+low-.04,`${i} low`);assert.ok(Math.abs(p.x-px)<.5/zoom-.05,`${i} narrow`);assert.ok(Math.abs((tall||rest)[0]-px)<=.4/zoom,`${i} rest`);
 }
});

test('nothing said while searching names a capsule',()=>{
 for(const i of scannedScenes)for(const text of [SCANS[i].clue,SCANS[i].tip,...SCANS[i].places.map(p=>p.say||'')])assert.doesNotMatch(text,/전기|연료|물건|음식|나무|숲/,text);
});

test('one capsule fits each scene and the hints speak only of the picked one',()=>{
 for(const i of scannedScenes)assert.equal(resourceCategories.filter(c=>gradeResource(humanSites[i],c.id).accepted).length,1);
 // All four lie there every time, and the fitting one never in the same place twice running.
 const seats=scannedScenes.map(i=>{assert.deepEqual([...SCANS[i].caps].sort(),[0,1,2,3]);return SCANS[i].caps.findIndex(n=>gradeResource(humanSites[i],resourceCategories[n].id).accepted);});
 seats.forEach((seat,k)=>assert.notEqual(seat,seats[k-1]));
 for(const c of resourceCategories){
  const hints=capsuleHints(c.name);assert.equal(hints.length,3);assert.doesNotMatch(hints[0],/전기|연료|물건|음식|숲/);
  for(const other of resourceCategories)if(other!==c)for(const h of hints)assert.ok(!h.includes(other.name),h);
 }
});

test('a save opens where it was left; one from before the search existed stays collected',()=>{
 assert.equal(scanStep({open:0,collected:[],spotted:[]}),'find');
 assert.equal(scanStep({open:0,collected:[],spotted:[0]}),'ask');
 assert.equal(scanStep({open:1,collected:[0],spotted:[0]}),'find');
 assert.equal(scanStep({open:0,collected:[0],spotted:[]}),'got');
 assert.equal(scanStep({open:8,collected:[...scannedScenes],spotted:[],workComplete:true}),'done');
});

test('a prediction made of lit pictures means a few, about half or almost all; nothing lit is no answer yet',()=>{
 assert.deepEqual(Array.from({length:scannedScenes.length+1},(_,n)=>guessOf(n)),[undefined,0,1,1,2,2]);
});

test('the repair scene accepts the loop, its loose end and the bag, keeping the sewing tools separate',()=>{
 const scan=SCANS[7];
 for(const [x,y] of [[.41,.43],[.443,.484],[.374,.675]])assert.equal(placeAt(scan,x,y),0);
 assert.equal(placeAt(scan,.59,.84),1);
 assert.equal(placeAt(scan,.86,.79),2);
});

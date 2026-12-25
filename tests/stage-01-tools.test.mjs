import test from 'node:test';
import assert from 'node:assert/strict';
import {shownAt,sunsAt,progressOf,skyAt,highestMark,colderDays,guessOf} from '../src/stage-01-tools.js';
import {evidenceSites,observedSites,observationTools,stageGuesses} from '../src/activity-data.js';
import {recordChange} from '../src/activity-rules.js';
import {pictureHints} from '../src/record-pictures.js';

const site=id=>evidenceSites.find(s=>s.id===id),sites=observedSites.map(i=>evidenceSites[i]),sum=list=>list.reduce((n,v)=>n+v,0);

test('each of the four tools says what it measures before the record, and asks in the words of its own record',()=>{
 assert.deepEqual(sites.map(s=>s.id).sort(),Object.keys(observationTools).sort());
 for(const s of sites){const t=observationTools[s.id];
  for(const key of ['name','label','wonder','meet','does','goal','how','ask'])assert.ok(t[key]?.trim(),s.id+' '+key);
  assert.deepEqual(Object.keys(t.says).sort(),['down','few','up']);assert.equal(new Set(Object.values(t.says)).size,3);
  const answer=t.says[recordChange(s)];
  for(const text of [t.wonder,t.meet,t.does,t.goal,t.how,t.ask,...pictureHints(s)])assert.ok(!text.includes(answer),s.id+' gives the answer away: '+text);
  for(const text of [...Object.values(t.says),...pictureHints(s),t.wonder,t.meet,t.does,t.goal,t.how,t.ask])assert.ok(!/경향|근거|추세|기준점|장기적|확정|단색|줄무늬 막대와/.test(text),text);
  assert.ok((t.does+t.goal).length<=60,s.id+': the play screen stays short');}
 assert.equal(new Set(sites.map(s=>observationTools[s.id].how)).size,4,'four different gestures');
 assert.ok(stageGuesses[0].question.length<=40);
});

test('progress 0-100 fills the picture chart from the earlier period to the later one, whichever way it is driven',()=>{
 for(const s of sites){
  assert.deepEqual(shownAt(s.id,100),[s.past,s.now],s.id+': everything is on the chart at the end');
  assert.ok(shownAt(s.id,49)[1].every(v=>v===null),s.id+': the later period stays closed in the first half');
  let before=-1;for(let p=0;p<=100;p++){const seen=shownAt(s.id,p).flat().filter(v=>v!==null).length;assert.ok(seen>=before,s.id+' never takes a look back');before=seen;}
 }
 assert.deepEqual(shownAt('summer',50)[0],site('summer').past);assert.deepEqual(shownAt('snow',25)[0],[0,0,null,null]);assert.deepEqual(shownAt('sea',40)[0],site('sea').past);
});

test('the suns are the record: 12 fell in the four earlier years, 26 in the later ones, and a saved progress restores the same suns',()=>{
 assert.deepEqual([sum(site('summer').past),sum(site('summer').now)],[12,26]);
 for(let n=0;n<=12;n++)assert.deepEqual(sunsAt(progressOf(n,0)),[n,0],'earlier '+n);
 for(let n=0;n<=26;n++)assert.deepEqual(sunsAt(progressOf(12,n)),[12,n],'later '+n);
 assert.equal(progressOf(12,26),100);assert.equal(progressOf(0,0),0);
});

test('dragging the sun runs through two days; snow lies only at the hour the record says',()=>{
 assert.deepEqual(skyAt(0),{day:0,time:0,slot:0,height:0});assert.equal(skyAt(49.9).day,0);assert.equal(skyAt(49.9).slot,3);
 assert.deepEqual([skyAt(50).day,skyAt(50).slot],[1,0]);assert.equal(skyAt(86).height,0,'today evening: still no snow');
 assert.equal(skyAt(100).height,7);assert.equal(skyAt(100).slot,3);
});

test('the scarf and the ribbon have right places that come from the record itself',()=>{
 assert.deepEqual(colderDays(),[1,2]);assert.equal(highestMark(),3);
 assert.ok(site('sea').now.every(v=>v>highestMark()),'the ribbon is under water in every later year');
});

test('a prediction drawn with suns means more, fewer or as many hot days as the known year',()=>{
 assert.equal(evidenceSites[0].past[0],2);
 assert.deepEqual([0,1,2,3,8].map(guessOf),[1,1,2,0,0]);
});

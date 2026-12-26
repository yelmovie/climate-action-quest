import test from 'node:test';
import assert from 'node:assert/strict';
import {placesOf,packed,putFilm,takeFilm,firstWrong,keepRight,theaterHints,FILMS,LAID} from '../src/stage-06-theater.js';
import {effectChains,effectLabels} from '../src/activity-data.js';
import {activityChoiceOrder} from '../src/activity-core.js';
import {voiceLines} from '../src/voice-lines.js';
import {SHEETS} from '../src/stage-sheets.js';

test('a saved order becomes three places: older compact lists still open, damaged ones leave the place empty',()=>{
 assert.deepEqual(placesOf(undefined),[null,null,null]);assert.deepEqual(placesOf([2]),[2,null,null]);assert.deepEqual(placesOf([1,0,2]),[1,0,2]);
 assert.deepEqual(placesOf([null,1]),[null,1,null]);assert.deepEqual(placesOf([1,1,7,'0']),[1,null,null]);
 for(const saved of [[],[2],[1,0],[1,0,2]])assert.deepEqual(packed(placesOf(saved)),saved,'the saved form does not change');
 assert.deepEqual(packed([null,1,null]),[null,1]);assert.deepEqual(placesOf(packed([null,1,null])),[null,1,null]);
});

test('a tap fills the first empty place; a drop goes where it was dropped and never loses or doubles a film',()=>{
 let places=[null,null,null];places=putFilm(places,2);assert.deepEqual(places,[2,null,null]);
 places=putFilm(places,0,2);assert.deepEqual(places,[2,null,0]);places=putFilm(places,1);assert.deepEqual(places,[2,1,0]);
 assert.deepEqual(putFilm([2,1,0],0,0),[0,1,2],'dropping on another film trades places');
 assert.deepEqual(putFilm([2,null,null],1,0),[1,null,null],'a film from below takes the place, the old one goes back down');
 assert.deepEqual(takeFilm([2,1,0],1),[2,null,0],'taking one out leaves the others where they are');
 assert.deepEqual(putFilm([2,1,0],1),[2,1,0]);assert.deepEqual(putFilm([null,null,null],5),[null,null,null]);
 for(const a of [0,1,2])for(const b of [0,1,2])for(const at of [0,1,2]){const next=putFilm(putFilm([null,null,null],a),b,at).filter(n=>n!==null);assert.equal(new Set(next).size,next.length);}
});

test('only the order of happening is right; the help points at a place and leaves the right films in',()=>{
 assert.equal(firstWrong([0,1,2]),-1);assert.equal(firstWrong([0,2,1]),1);assert.equal(firstWrong([2,1,0]),0);
 assert.deepEqual(keepRight([0,2,1]),[0,null,null]);assert.deepEqual(keepRight([1,0,2]),[null,null,null]);
 effectChains.forEach((item,round)=>[0,1].forEach(wrong=>{
  const lines=theaterHints(wrong);assert.equal(lines.length,3);assert.equal(lines[0],voiceLines['retry-5'].text,'the first help has a voice');
  assert.ok(lines[1].includes(`${wrong+1}번째`)&&lines[1].includes(effectLabels[wrong]));
  for(const line of lines){for(const part of item.parts)assert.ok(!line.includes(part.replace(/\.$/,'')),'film '+round+' help tells the answer');assert.ok(!/경향|근거|추세|기준점|장기적|확정/.test(line));}
 }));
});

test('four films, four shows: each story has its three pictures and its own curtain, entrance and picture change',()=>{
 assert.equal(FILMS.length,effectChains.length);
 for(const film of FILMS)assert.deepEqual(SHEETS['film-'+film.id].poses,['0','1','2']);
 assert.deepEqual(FILMS.map(f=>f.id),['road','wetland','heat','drought'],'same order as the stories: '+effectChains.map(c=>c.source));
 for(const key of ['enter','cut','cheer'])assert.equal(new Set(FILMS.map(f=>f[key])).size,4,key);
 const lying=effectChains.map((_,round)=>activityChoiceOrder(LAID[round]).join());assert.equal(new Set(lying).size,effectChains.length);
 for(const straight of ['0,1,2','2,1,0'])assert.ok(!lying.includes(straight),'taking the loose films one after another is never the right order');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {waterAffected,normalizePlan,freshActivityRecord,sourceActivityRecord,activityChoiceOrder} from '../src/activities.js';
import {evidenceSites,observedSites,humanSites,scannedScenes,relationCases,experimentLevels,effectChains,dailyCases,dailyRounds,compareCaseIndices,cityDistricts} from '../src/activity-data.js';
import {effectArt} from '../src/concept-art.js';

test('expanded content has the declared twofold scenario counts',()=>{
 assert.deepEqual([evidenceSites.length,humanSites.length,relationCases.length,experimentLevels.length,effectChains.length,dailyCases.length,compareCaseIndices.length,cityDistricts.length],[8,10,4,3,4,10,4,6]);
 assert.equal(new Set(evidenceSites.map(d=>d.id)).size,8);
 // 2026-12-18: the activities play a short, fixed part of the full lists (kept whole for films and charts).
 assert.deepEqual(observedSites.map(i=>evidenceSites[i].climate),[true,false,false,true]);
 for(const [list,whole] of [[observedSites,evidenceSites],[scannedScenes,humanSites],[dailyRounds,dailyCases]]){assert.equal(new Set(list).size,list.length);assert.ok(list.every(i=>Number.isInteger(i)&&whole[i]));}
 assert.deepEqual(new Set(scannedScenes.map(i=>humanSites[i].categoryId)).size,4);
 assert.ok(compareCaseIndices.every(i=>dailyRounds.includes(i)));
 assert.equal(effectArt.length,effectChains.length);
});
test('sea-level model affects low districts first, never predicts the highest school',()=>{
 assert.deepEqual(waterAffected(0),[]);
 assert.deepEqual(waterAffected(2),['beach','road','wetland']);
 assert.ok(waterAffected(3).includes('homes'));
 assert.ok(!waterAffected(4).includes('school'));
 assert.deepEqual(waterAffected(Infinity),[]);
});
test('design does not treat unknown facilities as free protection',()=>{
 assert.deepEqual(normalizePlan(['unknown']),Array(6).fill(null));
});
test('daily choices include safe comparison alternatives and health-sacrificing options are explicitly unsafe',()=>{
 assert.equal(dailyCases.length,10);
 for(const c of dailyCases){
  assert.equal(c.options.length,3);assert.equal(c.options[2][1],'unsafe');
  assert.deepEqual(c.options.slice(0,2).map(o=>o[1]),c===dailyCases[4]?['protect','protect']:['less','more']);
  for(const [,kind,result,why] of c.options.slice(0,2)){assert.ok(result&&why);assert.equal(typeof kind,'string');}
 }
 assert.ok(!compareCaseIndices.includes(4));
});
test('replaying preserves earned completion while a preview never becomes earned evidence',()=>{
 assert.equal(freshActivityRecord({done:true,example:false,round:8}).done,true);
 assert.equal(freshActivityRecord({done:true,example:true,round:8}).done,false);
 assert.equal(freshActivityRecord({done:true,example:true},true).done,false);
 assert.equal(freshActivityRecord({round:3}).done,false);
});
test('downstream activities retain the last completed evidence while a new attempt is in progress',()=>{
 const completed={done:true,example:false,workComplete:true,choices:[0,1,0],round:10};
 const replay=freshActivityRecord(completed);replay.choices=[1];
 assert.deepEqual(sourceActivityRecord(replay).choices,[0,1,0]);
 const secondReplay=freshActivityRecord(replay);
 assert.deepEqual(sourceActivityRecord(secondReplay).choices,[0,1,0]);
 assert.equal(secondReplay.earnedRecord.earnedRecord,undefined);
 replay.workComplete=true;
 assert.deepEqual(sourceActivityRecord(replay).choices,[1]);
});
test('question orders stay stable on resume but use all six permutations across rounds',()=>{
 const orders=Array.from({length:6},(_,round)=>activityChoiceOrder(round));
 assert.equal(new Set(orders.map(a=>a.join(','))).size,6);
 for(let round=0;round<12;round++){
   assert.deepEqual(activityChoiceOrder(round),activityChoiceOrder(round));
   assert.deepEqual([...activityChoiceOrder(round)].sort(),[0,1,2]);
 }
 assert.equal(new Set(orders.map(a=>a.indexOf(0))).size,3);
 const changed=activityChoiceOrder(0);changed.reverse();
 assert.notDeepEqual(changed,activityChoiceOrder(0));
});

test('each activity carries a real standard code and objective; content stays flagged for teacher review', async () => {
  const {activityStandards, activityTitles, contentReview} = await import('../src/activity-data.js');
  assert.equal(activityStandards.length, activityTitles.length);
  for (const s of activityStandards) { assert.match(s.code, /^4과16-0[123]$/); assert.ok(s.objective.trim().length > 10); }
  assert.equal(contentReview.needsReview, true);
  assert.ok(contentReview.source.includes('4과16'));
});

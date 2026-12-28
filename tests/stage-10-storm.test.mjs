import test from 'node:test';
import assert from 'node:assert/strict';
import {openStorm,checkedAll,retest} from '../src/stage-10-storm.js';
import {cityWeather} from '../src/activity-data.js';
import {applyTool,townMap} from '../src/island-board.js';
const plan=['trees','pond','shade','refuge','shade','ground'];
for(const school of ['trees','shade'])for(const house of ['pond','ground'])for(const order of [['heat','rain'],['rain','heat']]){
 test('same-weather retest on '+[school,house,...order],()=>{
  const source={plan:[school,house,...plan.slice(2)]},copy=structuredClone(source);
  let r=openStorm({},source,false);
  const reload=()=>openStorm(JSON.parse(JSON.stringify(r)),source,false);
  for(const k of order){
   r.weather=k;r=reload();const mission=cityWeather[k];
   const m=townMap(r.plan,{...r,testing:true});assert.equal(m.match(/data-district=/g).length,1);
   r.view='choose';r=reload();assert.equal(r.place,mission.district);assert.equal(retest(r),false);
   for(const id of mission.tools.filter(id=>!mission.solutions[id]))assert.equal(applyTool(r,id),false);
   assert.equal(checkedAll(r),false);assert.equal(applyTool(r,Object.keys(mission.solutions)[0]),true);
   r=reload();assert.equal(r.view,'ready');assert.equal(checkedAll(r),false);
   assert.equal(retest(r),true);assert.equal(retest(r),false);
   r=reload();assert.equal(r.view,'result');assert.equal(r.checked[k],k==='heat'?'shade':'ground');
   r.weather=null;r.view='map';r=reload();
  }
  assert.equal(checkedAll(r),true);assert.deepEqual(source,copy);assert.deepEqual(r.plan,copy.plan);
 });
}
test('a new town starts a new test and earned completion is preserved',()=>{
 const r=openStorm({},{plan},false);Object.assign(r,{done:true,workComplete:true,checked:{heat:'shade',rain:'ground'}});
 const next=openStorm(r,{plan:['shade',...plan.slice(1)]},false);assert.ok(next.done);assert.ok(!next.workComplete);assert.deepEqual(next.checked,{});assert.ok(checkedAll(next.earnedRecord));
});
test('legacy saves, teacher examples and invalid stored values',()=>{
 const legacy={plan:Array(6).fill('trees')};
 const r=openStorm({phase:4},legacy,false);assert.equal(r.weather,null);assert.deepEqual(legacy.plan,Array(6).fill('trees'));
 assert.equal(checkedAll({checked:{heat:'ground',rain:'shade'}}),false);
 assert.equal(openStorm({},undefined,true).example,true);
});

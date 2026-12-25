import test from 'node:test';
import assert from 'node:assert/strict';
import {facilities,cityDistricts} from '../src/activity-data.js';
import {evaluateCity,canCompleteStress} from '../src/activity-core.js';
import {responseFacts,cityTestCriteria} from '../src/activity-rules.js';
import {SAMPLE,openStorm,sendWeather,mostLeft,lookAgain,easedMost,noteHints,tally,promiseHtml} from '../src/stage-10-storm.js';

const good=['shade','pond','shade','pond','shade','shade'],shades=Array(6).fill('shade');
const both=plan=>({heat:evaluateCity(plan,'heat'),rain:evaluateCity(plan,'rain')});

test('the city of activity 9 is tested; an unfinished one is replaced by the example city',()=>{
 const own=openStorm({},{plan:good},false).rec;assert.deepEqual([own.phase,own.baseline,own.plan,own.sourcePlan],[0,good,good,good]);assert.deepEqual([own.before,own.after],[{},{}]);
 for(const source of [undefined,{},{plan:['shade',null,null,null,null,null]}])assert.deepEqual(openStorm({},source,true).rec.baseline,SAMPLE);
});

test('a different city from activity 9 starts a new test and keeps the earned completion',()=>{
 const old={...openStorm({},{plan:shades},false).rec,phase:4,before:both(shades),after:both(good),plan:good,done:true,workComplete:true,note:{tries:2}};
 const {rec,save}=openStorm(old,{plan:good},false);
 assert.equal(save,true);assert.equal(rec.phase,0);assert.deepEqual(rec.before,{});assert.deepEqual(rec.baseline,good);assert.equal(rec.done,true);assert.equal(rec.note,undefined);
 assert.equal(openStorm({...old},{plan:shades},false).rec.phase,4,'the same city goes on where it stopped');
});

test('saves of the two-test flow and half-finished saves open at a screen that can be played',()=>{
 const base={sourcePlan:shades,baseline:shades,plan:good};
 assert.deepEqual([1,3].map(phase=>{const o=openStorm({...base,phase,before:{heat:{}},after:{rain:{}}},{plan:shades},false);return [o.rec.phase,o.save];}),[[0,true],[4,true]]);
 const at=(phase,before,after,plan=good)=>openStorm({...base,plan,phase,before,after},{plan:shades},false).rec.phase;
 assert.equal(at(2,{},{}),0,'nothing tested yet');assert.equal(at(4,{heat:{}},{}),2,'not tested again yet');assert.equal(at(5,{heat:{}},{heat:{}},shades),4,'the promise is not kept yet');assert.equal(at(5,{heat:{}},{heat:{}}),5);assert.equal(at(99,{heat:{}},{heat:{}}),5);assert.equal(at('x',{},{}),0);
});

test('a city that passed before 2026-12-25 stays at its explanation, a new test asks for every plot',()=>{
 const old=['pond','trees','trees','trees','trees','trees'],save=(phase,more={})=>openStorm({sourcePlan:shades,baseline:shades,plan:old,phase,before:{heat:{}},after:{heat:{}},...more},{plan:shades},false).rec;
 assert.equal(canCompleteStress(both(shades),both(old)),false,'two plots are still under water');
 assert.equal(save(5).phase,5);assert.equal(save(5,{done:true,workComplete:true,verified:true,testedPlan:old}).phase,5);
 assert.equal(save(4).phase,4);
});

test('result numbers always come from the plans, never from the save',()=>{
 const {rec}=openStorm({sourcePlan:shades,baseline:shades,plan:good,phase:4,before:{heat:{total:0}},after:{heat:{total:99},rain:{total:99}}},{plan:shades},false);
 assert.deepEqual(rec.before,both(shades));assert.deepEqual(rec.after,both(good));
});

test('sun and cloud can be sent one by one or together; the result is kept when both have been there',()=>{
 const start=()=>openStorm({},{plan:shades},false).rec;
 const one=start();assert.deepEqual(sendWeather(one,['heat']),['heat']);assert.deepEqual(one.before,{});assert.deepEqual(one.sent,['heat']);
 assert.deepEqual(sendWeather(one,['heat']),[],'the same guest does not come twice');
 assert.deepEqual(sendWeather(one,['heat','rain']),['rain'],'the test button sends whoever is left');assert.deepEqual(one.before,both(shades));assert.equal(one.sent,undefined);
 const two=start();assert.deepEqual(sendWeather(two,['heat','rain']),['heat','rain']);assert.deepEqual(two.before,both(shades));
 assert.deepEqual(openStorm({...start(),sent:['rain','x','rain']},{plan:shades},false).rec.sent,['rain'],'a save in between goes on');
});

test('the plots with the most left shake until they are changed',()=>{
 const rec=openStorm({sourcePlan:shades,baseline:shades,plan:shades,phase:2,before:{heat:{}}},{plan:shades},false).rec;
 const sums=cityDistricts.map((_,i)=>rec.before.heat.districts[i].risk+rec.before.rain.districts[i].risk),most=Math.max(...sums);
 assert.deepEqual(mostLeft(rec),sums.flatMap((n,i)=>n===most?[i]:[]));
 assert.deepEqual(lookAgain(rec),[1,3],'the two plots under water, not the biggest sums');
 assert.deepEqual(lookAgain({...rec,plan:good}),[]);
 const first=mostLeft(rec)[0];rec.plan=rec.plan.map((id,i)=>i===first?'pond':id);assert.ok(!mostLeft(rec).includes(first));
});

test('ten places for each promise: what is over is counted apart',()=>{
 assert.deepEqual(tally(7),{full:7,free:3,over:0});assert.deepEqual(tally(10),{full:10,free:0,over:0});assert.deepEqual(tally(15),{full:10,free:0,over:5});
 const c=cityTestCriteria(both(shades),both(good));assert.equal(tally(c.heat).over>0||tally(c.rain).over>0,!canCompleteStress(both(shades),{...both(good),heat:{total:c.heat},rain:{total:c.rain}}));
});

test('the paper counts the plots in danger; only none at all gets the green leaf',()=>{
 const row=plan=>promiseHtml(cityTestCriteria(both(shades),both(plan)),{sum:true,gap:false}).match(/<div class="s10-rule s10-lands.*?<\/div>/)?.[0]||'';
 const three=row(['pond','trees','trees','trees','trees','trees']);
 assert.match(three,/위험한 땅/);assert.match(three,/s10-value">3</,'one plot is baked and two are flooded, though every sum fits');assert.doesNotMatch(three,/leaf-check|s10-check/);
 assert.equal(three.match(/s10-ground s10-hot/g).length,1);assert.equal(three.match(/s10-ground s10-flood/g).length,2);
 const none=row(good);assert.match(none,/s10-value">0</);assert.match(none,/s10-check/);assert.doesNotMatch(none,/s10-ground/);
 assert.equal(promiseHtml({}).includes('s10-lands'),false,'nothing to count before the test');
});

test('the last question is about the district the plan eased most (ties: the first)',()=>{
 assert.equal(easedMost(good),0);assert.equal(easedMost(['ground','pond','shade','pond','trees','refuge']),5);assert.equal(easedMost(['pond','pond','shade','pond','trees','trees']),1);
});

test('hints of the last question never say which one it is',()=>{
 for(const d of cityDistricts)for(const f of facilities){
  const facts=responseFacts(d,f),{relief,limit}=noteHints(d,facts);assert.equal(relief.length,3);assert.equal(limit.length,3);
  for(const line of [...relief,...limit])assert.equal(/더위/.test(line),/빗물/.test(line),`${d.id}/${f.id}: names one side only: ${line}`);
  for(const line of limit)assert.doesNotMatch(line,/남은 걱정이 없/);
 }
});

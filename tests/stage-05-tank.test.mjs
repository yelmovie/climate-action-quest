import test from 'node:test';
import assert from 'node:assert/strict';
import {TANK,lineAt,tankRounds,landResults,resultWords,waterFeedback,runWater,summaryOf} from '../src/stage-05-tank.js';
import {coastDistricts,experimentLevels} from '../src/activity-data.js';
import {waterAffected} from '../src/activity-core.js';

const hard=/경향|근거|추세|기준점|장기적|확정|가상 모형|상대값/;

test('the guide line, land and water use the same height: the drawn water touches exactly the lands the rule names',()=>{
 for(const level of [0,...experimentLevels]){
  const drawn=coastDistricts.filter(d=>lineAt(level)<=lineAt(d.height)).map(d=>d.id);
  assert.deepEqual(drawn,waterAffected(level),'level '+level);
  for(const d of coastDistricts)assert.ok(Math.abs((TANK.sea-lineAt(d.height))/(TANK.sea-lineAt(1))-d.height)<1e-9,d.id+': twice as high is drawn twice as high');
 }
 const heights=coastDistricts.map(d=>d.height);assert.deepEqual(heights,[...heights].sort((a,b)=>a-b),'lands stand in order of height: each result band is one piece');
 const top=Math.max(...coastDistricts.map(d=>d.height));assert.ok(lineAt(top)>50,'room for the question above the highest land');
 assert.ok(TANK.hill>Math.max(...experimentLevels),'the ice lies on land the water never reaches');
 assert.ok(TANK.floor>TANK.sea,'the sea has a floor');
});

test('every round asks for its own water level and looks different',()=>{
 assert.equal(tankRounds.length,experimentLevels.length);
 for(const key of ['ask','sky','ice','flow'])assert.equal(new Set(tankRounds.map(r=>String(r[key]))).size,tankRounds.length,key);
 for(const round of tankRounds){assert.ok(round.ask.length<=26,round.ask);assert.match(round.ask,/물/);assert.doesNotMatch(round.ask,/칸|단계|수위/);assert.doesNotMatch(round.ask,hard);}
 for(let i=1;i<tankRounds.length;i++)assert.ok(tankRounds[i].ice>tankRounds[i-1].ice,'more ice melts for higher water');
});

test('results compare flags with the water, never judge, and stay quiet about flags when none was planted',()=>{
 const wet=waterAffected(2);
 assert.ok(landResults(2,wet).every(d=>d.same));assert.match(resultWords(2,wet).line,/모두 같아요/);
 const mixed=landResults(2,['beach','school']);assert.deepEqual(mixed.filter(d=>!d.same).map(d=>d.id),['road','wetland','school']);
 assert.match(resultWords(2,['beach','school']).line,/깃발/);
 assert.ok(landResults(2,undefined).every(d=>d.same===null));assert.doesNotMatch(resultWords(2,undefined).line,/예상/);
 for(const level of experimentLevels)for(const p of [undefined,['beach'],coastDistricts.map(d=>d.id)]){const w=resultWords(level,p);assert.ok(w.title.includes('곳'));assert.doesNotMatch(w.title+w.line,/틀렸|점수|실패|새 발견|눌러|칸/);assert.doesNotMatch(w.title+w.line,hard);}
});

test('all six flag choices agree with the guide line across all three experiments',()=>{
 for(const level of experimentLevels)for(let mask=0;mask<2**coastDistricts.length;mask++){
  const flags=coastDistricts.filter((d,i)=>mask&(1<<i)).map(d=>d.id);
  const results=landResults(level,flags);
  for(const [i,d] of coastDistricts.entries()){
   const wet=lineAt(d.height)>=lineAt(level);
   assert.deepEqual(results[i],{id:d.id,wet,same:flags.length?flags.includes(d.id)===wet:null});
  }
 }
});

test('the results link rising water to the shore, a road and the people living nearby',()=>{
 assert.match(waterFeedback(0),/육지의 얼음.*녹/);assert.match(waterFeedback(0),/데워져/);
 for(const i of experimentLevels.keys()){assert.doesNotMatch(waterFeedback(i),hard);assert.doesNotMatch(waterFeedback(i),/칸|단계|새 발견/);}
 assert.match(waterFeedback(1),/해안 도로.*하구 습지/);
 assert.match(waterFeedback(2),/주택가.*(생활|불편)/);
});

const fake=rec=>{const calls=[];return {calls,ctx:{rec,commit:()=>calls.push('commit'),draw:()=>calls.push('draw')}};};
test('running the water keeps the old save rule: save first, once, and only for a flag of the learner',()=>{
 for(const prediction of [undefined,[]]){const none=fake({round:1,prediction});runWater(none.ctx);assert.deepEqual(none.calls,[]);assert.equal(none.ctx.rec.ran,undefined);}
 const flags=fake({round:2,prediction:['beach']});runWater(flags.ctx);assert.deepEqual(flags.calls,['commit','draw']);assert.deepEqual([flags.ctx.rec.ran,flags.ctx.rec.level],[true,4]);assert.deepEqual(flags.ctx.rec.prediction,['beach']);
 runWater(flags.ctx);assert.equal(flags.calls.length,2,'one run per round');
 const over=fake({round:3,prediction:['beach']});runWater(over.ctx);assert.deepEqual(over.calls,[]);
});

test('the summary speaks of a guess only when the learner made one (older saves could finish without)',()=>{
 assert.match(summaryOf([{prediction:['beach']},{prediction:[]}]),/내 예상과 견주었어요/);
 for(const none of [[{prediction:[]},{}],[null],undefined])assert.doesNotMatch(summaryOf(none),/예상/);
});

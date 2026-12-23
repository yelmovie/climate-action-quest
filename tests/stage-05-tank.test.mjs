import test from 'node:test';
import assert from 'node:assert/strict';
import {TANK,lineAt,tankRounds,landResults,resultWords,waterFeedback,runWater,summaryOf} from '../src/stage-05-tank.js';
import {coastDistricts,experimentLevels} from '../src/activity-data.js';
import {waterAffected} from '../src/activity-core.js';

const hard=/경향|근거|추세|기준점|장기적|확정|가상 모형|상대값/;

test('land, water and the pole share one ruler: the drawn water touches exactly the lands the rule names',()=>{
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
 const words=['한','두','세','네'];
 tankRounds.forEach((r,i)=>{assert.ok(r.ask.length<=26,r.ask);assert.ok(r.ask.includes(words[experimentLevels[i]-1]+' 칸'),r.ask);assert.doesNotMatch(r.ask,hard);});
 for(let i=1;i<tankRounds.length;i++)assert.ok(tankRounds[i].ice>tankRounds[i-1].ice,'more ice melts for higher water');
});

test('results compare flags with the water, never judge, and stay quiet about flags when none was planted',()=>{
 const wet=waterAffected(2);
 assert.ok(landResults(2,wet).every(d=>d.same));assert.match(resultWords(2,wet).line,/모두 같아요/);
 const mixed=landResults(2,['beach','school']);assert.deepEqual(mixed.filter(d=>!d.same).map(d=>d.id),['road','wetland','school']);
 assert.match(resultWords(2,['beach','school']).line,/세 곳.*새로/);
 assert.ok(landResults(2,undefined).every(d=>d.same===null));assert.doesNotMatch(resultWords(2,undefined).line,/예상/);
 for(const level of experimentLevels)for(const p of [undefined,['beach'],coastDistricts.map(d=>d.id)]){const w=resultWords(level,p);assert.ok(w.title.includes('곳'));assert.doesNotMatch(w.title+w.line,/틀렸|점수|실패/);assert.doesNotMatch(w.title+w.line,hard);}
});

test('the first result tells both causes of rising sea water; the later ones tell the height rule',()=>{
 assert.match(waterFeedback(0),/육지의 얼음.*녹/);assert.match(waterFeedback(0),/데워져/);
 experimentLevels.forEach((level,i)=>{const text=waterFeedback(i),dry=coastDistricts.find(d=>d.height>level);assert.doesNotMatch(text,hard);if(i)assert.ok(text.includes(dry.name),text);});
});

const fake=rec=>{const calls=[];return {calls,ctx:{rec,commit:()=>calls.push('commit'),draw:()=>calls.push('draw')}};};
test('running the water keeps the old save rule: save first, once, only with a flag, or by watching only',()=>{
 const none=fake({round:0});runWater(none.ctx);assert.deepEqual(none.calls,[]);assert.equal(none.ctx.rec.ran,undefined);
 const watch=fake({round:1});runWater(watch.ctx,true);assert.deepEqual(watch.calls,['commit','draw']);assert.deepEqual([watch.ctx.rec.ran,watch.ctx.rec.level],[true,2]);assert.ok(!('prediction' in watch.ctx.rec),'watching writes no empty prediction');
 runWater(watch.ctx,true);assert.equal(watch.calls.length,2,'one run per round');
 const flags=fake({round:2,prediction:['beach']});runWater(flags.ctx);assert.equal(flags.ctx.rec.level,4);assert.deepEqual(flags.ctx.rec.prediction,['beach']);
 const over=fake({round:3,prediction:['beach']});runWater(over.ctx,true);assert.deepEqual(over.calls,[]);
});

test('the summary speaks of a guess only when the learner made one',()=>{
 assert.match(summaryOf([{prediction:['beach']},{prediction:[]}]),/내 예상과 견주었어요/);
 for(const none of [[{prediction:[]},{}],[null],undefined])assert.doesNotMatch(summaryOf(none),/예상/);
});

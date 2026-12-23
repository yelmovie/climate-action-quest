import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeRounds,bridgeStory,linkHints,settleLink} from '../src/stage-04-bridge.js';
import {relationCases,relationReasons,humanSites} from '../src/activity-data.js';
import {conceptArt} from '../src/concept-art.js';
import {voiceLines} from '../src/voice-lines.js';

const hard=/경향|근거|추세|기준점|장기적|확정|카드/;

test('every train trip asks about its own scene, at its own hour, with planks that arrive in their own way',()=>{
 assert.deepEqual(bridgeRounds.map(r=>r.id),relationCases.map(c=>c.id));
 for(const key of ['ask','sky','ride'])assert.equal(new Set(bridgeRounds.map(r=>r[key])).size,relationCases.length,key+' differs in every round');
 bridgeRounds.forEach((r,i)=>{
  assert.ok(r.ask.length<=26&&/\?$/.test(r.ask)&&!/[.!?]\s/.test(r.ask),'one short question: '+r.ask);assert.doesNotMatch(r.ask,hard);
  assert.ok(!r.ask.includes(relationReasons[relationCases[i].middleId]),'the question does not say the reason');
 });
});

test('the finished bridge reads activity, reason, result from the lesson data, and only the forest cools the earth',()=>{
 for(const item of relationCases){
  const s=bridgeStory(item);
  assert.deepEqual([s.name,s.scene,s.reason,s.end],[humanSites[item.site].name,humanSites[item.site].scene,relationReasons[item.middleId],item.end]);
  assert.ok(conceptArt[s.photo],s.photo);assert.doesNotMatch(s.so,hard);
  const forest=item.id==='school-forest';
  assert.equal(s.puff,forest?'leaf':'smoke');assert.equal(s.earth.at(-1),forest?'earth-relief':'earth-hot');assert.match(s.so,forest?/늦출/:/더워져요/);
 }
});

test('three steps of help, the first one is the recorded voice line, and none of them names the answer',()=>{
 assert.equal(linkHints.length,3);assert.equal(linkHints[0],voiceLines['retry-3'].text);assert.equal(new Set(linkHints).size,3);
 for(const hint of linkHints){assert.doesNotMatch(hint,hard);for(const item of relationCases)assert.ok(!hint.includes(relationReasons[item.middleId]));}
});

test('older saves are understood: a picked number, a finished mark, a wrong pick, and nothing at all',()=>{
 const item=relationCases[0],wrong=item.choices.find(id=>id!==item.middleId);
 const byNumber={selected:item.choices.indexOf(item.middleId),checked:true};assert.equal(settleLink(item,byNumber),true);assert.equal(byNumber.selectedId,item.middleId);assert.equal(byNumber.checked,true);assert.equal(byNumber.feedback,item.todo);
 assert.equal(settleLink(item,byNumber),false,'a settled record is left alone');
 const mark={checked:true};settleLink(item,mark);assert.equal(mark.selectedId,item.middleId);assert.equal(mark.checked,true);
 const miss={selectedId:wrong,checked:true};settleLink(item,miss);assert.equal(miss.checked,false,'a wrong pick never counts as done');assert.equal(miss.feedback,linkHints[0]);
 const deeper={selectedId:wrong,checked:false,feedback:linkHints[2]};assert.equal(settleLink(item,deeper),false,'the third help step stays after a reload');
 const fresh={};assert.equal(settleLink(item,fresh),false);assert.deepEqual(fresh,{});
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {SAY,HINTS,LIGHT_AT,pairOf,leanOf,viewOf,praiseFor,pledgeOf,scaleStage} from '../src/stage-08-scale.js';
import {compareCaseIndices,dailyCases,practices,practiceReasons} from '../src/activity-data.js';
import {voiceLines} from '../src/voice-lines.js';

const rounds=[0,1,2,3],made=(caseIndex,option)=>{const list=[];list[caseIndex]=option;return list;};
const texts=value=>typeof value==='string'?[value]:Object.values(value).flatMap(texts);

test('one pan is what the learner did, the other changes only that choice, and the lighter pan changes places whatever was done',()=>{
 assert.equal(typeof scaleStage,'function');assert.equal(compareCaseIndices.length,4);
 for(const round of rounds)for(const recorded of [undefined,0,1,2,'0',null]){
  const caseIndex=compareCaseIndices[round],pair=pairOf(round,made(caseIndex,recorded)),base=recorded===0||recorded===1?recorded:1;
  assert.equal(pair.caseIndex,caseIndex);assert.equal(pair.base,base,'an unsafe or missing record falls back to the wasteful choice');
  assert.equal(pair.better,LIGHT_AT[round]);assert.equal(pair.sides[pair.better].option,0,'the better choice is the old one');
  assert.deepEqual(pair.sides.map(s=>s.option).sort(),[0,1]);assert.deepEqual(pair.sides.map(s=>s.mine),pair.sides.map(s=>(recorded===0||recorded===1)&&s.option===base));
  assert.deepEqual(pair.sides.map(s=>s.text),pair.sides.map(s=>dailyCases[caseIndex].options[s.option][0]));
 }
 assert.deepEqual([0,1].map(side=>LIGHT_AT.filter(at=>at===side).length),[2,2],'pressing one side only is never right all the time');
 assert.equal(pairOf(0,null).sides.filter(s=>s.mine).length,0,'no invented learner choice in preview');
});

test('the heavier side goes down, the direction follows the impact even when reversed',()=>{
 for(const round of rounds){
  const pair=pairOf(round,[]),{sides,better,item}=pair;
  assert.equal(sides[better].impact,'less');assert.equal(sides[1-better].impact,'more');
  assert.equal(Math.sign(leanOf(sides)),better===0?1:-1);
  assert.equal(leanOf([...sides].reverse()),-leanOf(sides));assert.equal(leanOf([sides[0],sides[0]]),0);
  assert.equal(praiseFor(pair),item.options[0][3]);assert.ok(sides.every(s=>s.result));
 }
});
test('all four comparisons wait for the pin, including after retry or a reload',()=>{
 for(const round of rounds){
  assert.equal(viewOf({round}),'choose');assert.equal(viewOf({round,loads:['old'],unpinned:true}),'choose');
  for(const side of [0,1]){
   assert.equal(viewOf({round,forecast:side}),'pin');
   assert.equal(viewOf({round,picked:side,checked:false}),'retry');
   assert.equal(viewOf({round,picked:side,forecast:1-side}),'pin');
   assert.equal(viewOf({round,picked:side,checked:true}),'got');
  }
 }
});

test('hints go from where to look, to what to compare, to a smaller question, and never name a side',()=>{
 assert.equal(HINTS.length,3);assert.equal(new Set(HINTS).size,3);assert.equal(HINTS[0],voiceLines['retry-7'].text,'the first hint keeps its voice');
 for(const text of HINTS)assert.ok(!/왼쪽|오른쪽|\bA\b|\bB\b|막대/.test(text),text);
 for(const round of rounds)for(const text of HINTS)for(const [option] of dailyCases[compareCaseIndices[round]].options)assert.ok(!text.includes(option.replace(/\.$/,'')),text);
});

test('the pledge keeps one action and one fitting reason; a finished older save without a reason stays finished',()=>{
 assert.deepEqual(pledgeOf({}),{chosen:null,reason:null,kept:false});
 assert.deepEqual(pledgeOf({practice:1}),{chosen:1,reason:null,kept:false});
 assert.deepEqual(pledgeOf({practice:1,practiceReason:'food'}),{chosen:1,reason:null,kept:false});
 assert.deepEqual(pledgeOf({practice:1,workComplete:true}),{chosen:1,reason:null,kept:true});
 practices.forEach((p,i)=>assert.deepEqual(pledgeOf({practice:i,practiceReason:p.reason}),{chosen:i,reason:practiceReasons[p.reason],kept:true}));
});

test('the words on the screen are short, easy and polite',()=>{
 for(const text of texts(SAY)){
  assert.ok(!/경향|근거|추세|기준점|장기적|확정/.test(text),text);assert.ok(/[요!?]$|[.?!]$/.test(text),text);
 }
 for(const text of texts(SAY.ask))assert.ok(text.length<=20,`${text.length} ${text}`);
 assert.match(SAY.ask.choose,/지구에 부담/);assert.match(SAY.ask.pin,/빨간 핀/);
 assert.doesNotMatch(texts(SAY).concat(HINTS).join(' '),/하트|연기 돌|상자/);
});

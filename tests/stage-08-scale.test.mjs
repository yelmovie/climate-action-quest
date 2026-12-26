import test from 'node:test';
import assert from 'node:assert/strict';
import {WAYS,SAY,LOADS,HINTS,LIGHT_AT,pairOf,leanOf,loadsOf,nextLoad,viewOf,praiseFor,pledgeOf,scaleStage} from '../src/stage-08-scale.js';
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
  assert.deepEqual(pair.sides.map(s=>s.option).sort(),[0,1]);assert.deepEqual(pair.sides.map(s=>s.mine),pair.sides.map(s=>s.option===base));
  assert.deepEqual(pair.sides.map(s=>s.text),pair.sides.map(s=>dailyCases[caseIndex].options[s.option][0]));
 }
 assert.deepEqual([0,1].map(side=>LIGHT_AT.filter(at=>at===side).length),[2,2],'pressing one side only is never right all the time');
 assert.equal(pairOf(0,null).sides.filter(s=>s.mine).length,1,'a preview without any record still works');
});

test('the weights are the record: smoke stones and boxes are its steps, hearts are the same on both sides',()=>{
 for(const round of rounds){
  const {sides,better,caseIndex}=pairOf(round,[]);
  for(const s of sides){const [climate,health,resource]=dailyCases[caseIndex].options[s.option][1];assert.deepEqual([s.smoke,s.heart,s.crate],[climate,health,resource]);assert.equal(s.weight,climate+resource);}
  assert.equal(sides[0].heart,sides[1].heart,'fair: health and safety never differ');
  assert.ok(sides[better].weight<sides[1-better].weight);
  assert.equal(Math.sign(leanOf(sides)),better===0?1:-1,'the heavier side goes down (right side down is a positive angle)');
 }
});

test('the four rounds are played in four different ways',()=>{
 assert.equal(WAYS.length,4);assert.equal(new Set(WAYS).size,4);
 const at=(round,more={})=>viewOf({round,...more});
 assert.deepEqual(at(0),{way:'load',loading:true,pinned:true,covered:false,asking:false});
 assert.deepEqual(at(0,{loads:LOADS}),{way:'load',loading:false,pinned:true,covered:false,asking:true});
 assert.deepEqual(at(1),{way:'count',loading:false,pinned:true,covered:false,asking:true});
 assert.deepEqual(at(2),{way:'guess',loading:false,pinned:true,covered:true,asking:true});
 assert.deepEqual(at(3),{way:'weigh',loading:false,pinned:true,covered:true,asking:true},'a card may be picked before the pin is pulled: that is a guess, and the pin comes out by itself');
 assert.deepEqual(at(3,{unpinned:true}),{way:'weigh',loading:false,pinned:false,covered:true,asking:true});
});

test('a wrong try leaves the scale as it really tips and the weights in sight, as the voiced hint says; older saves open too',()=>{
 for(const round of rounds){
  const wrong=viewOf({round,picked:0,checked:false,tries:{['compare:'+round]:1}});
  assert.equal(wrong.pinned,false);assert.equal(wrong.covered,false);assert.equal(wrong.asking,true);assert.equal(wrong.loading,false,'an older save without loads goes on');
  const right=viewOf({round,picked:1,checked:true});
  assert.deepEqual([right.pinned,right.covered,right.asking,right.loading],[false,false,false,false]);
 }
});

test('loading takes four moves, never the same one twice, and a damaged save cannot block it',()=>{
 let done=[];const seen=[];
 for(let i=0;i<4;i++){const kind=i<2?'smoke':'crate',side=nextLoad(done,kind);assert.ok(side===0||side===1);seen.push(kind+side);done=[...done,`${kind}:${side}`];}
 assert.deepEqual(seen,['smoke0','smoke1','crate0','crate1']);assert.equal(nextLoad(done,'smoke'),-1);assert.equal(nextLoad(done,'crate'),-1);
 assert.deepEqual([...done].sort(),[...LOADS].sort());
 assert.deepEqual(loadsOf({loads:['smoke:0','smoke:0','x',7,'crate:1']}),['smoke:0','crate:1']);assert.deepEqual(loadsOf({loads:'no'}),[]);
});

test('hints go from where to look, to what to compare, to a smaller question, and never name a side',()=>{
 assert.equal(HINTS.length,3);assert.equal(new Set(HINTS).size,3);assert.equal(HINTS[0],voiceLines['retry-7'].text,'the first hint keeps its voice');
 for(const text of HINTS)assert.ok(!/왼쪽|오른쪽|\bA\b|\bB\b|막대/.test(text),text);
 for(const round of rounds)for(const text of HINTS)for(const [option] of dailyCases[compareCaseIndices[round]].options)assert.ok(!text.includes(option.replace(/\.$/,'')),text);
});

test('the praise says the choice back in the words of the record',()=>{
 for(const round of rounds)for(const recorded of [0,1]){
  const pair=pairOf(round,made(compareCaseIndices[round],recorded)),text=praiseFor(pair);
  assert.ok(text.includes(pair.item.options[0][0].replace(/\.$/,'')));assert.equal(text.includes('내가 했던'),recorded===0);assert.ok(text.length<=95,text);
 }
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
 // Question, moment, both cards and the line below: what a learner reads before the first move of a round.
 for(const round of rounds){const {item,sides}=pairOf(round,[]),way=WAYS[round];
  const all=[SAY.ask[way],`${item.time} · ${item.situation}`,...sides.map(s=>s.text),SAY.how[way]].join('').length;assert.ok(all<=125,`${way}: ${all}`);}
});

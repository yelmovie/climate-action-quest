// 2026-11-30 morning review: bar-pair evidence, the two +1 checks and their separate learning records.
import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceSites,evidenceTransfer,cityDistricts,facilities} from '../src/activity-data.js';
import {pairIsEvidence,responseFacts,responseSentence,responseWords} from '../src/activity-rules.js';
import {activityAction} from '../src/activity-guide.js';
import {observationChart} from '../src/observation-visuals.js';
import {freshState,normalizeState,chapterDone} from '../src/state.js';

const district=id=>cityDistricts.find(d=>d.id===id),facility=id=>facilities.find(f=>f.id===id);

test('a bar pair is evidence only when its front and back bars differ',()=>{
 for(const site of evidenceSites){
  const pairs=site.past.map((_,i)=>pairIsEvidence(site,i));
  assert.ok(pairs.includes(true),site.id+': no pair to point at');
  // Short weather records keep at least one unchanged pair, so the pick is a real reading task there.
  if(!site.climate)assert.ok(pairs.includes(false),site.id+': every pair would be accepted');
  assert.equal(pairIsEvidence(site,-1),false);assert.equal(pairIsEvidence(site,site.past.length),false);assert.equal(pairIsEvidence(site,NaN),false);
 }
 assert.deepEqual(evidenceSites.find(s=>s.id==='snow').past.map((_,i)=>pairIsEvidence(evidenceSites.find(s=>s.id==='snow'),i)),[false,false,false,true]);
});

test('+1 check: two records of the same period, only one supports the claim',()=>{
 const [a,b]=evidenceTransfer.cards;
 assert.equal(evidenceTransfer.cards.length,2);assert.equal(evidenceTransfer.cards.filter(c=>c.supports).length,1);
 // Same quantity and the same (multi-year) period on both cards: the period cannot be the deciding clue.
 assert.equal(a.unit,b.unit);for(const card of [a,b]){assert.equal(card.periods,undefined);assert.match(observationChart(card),/1991~1994년/);assert.match(observationChart(card),/2021~2024년/);assert.match(observationChart(card),/예시 연도/);assert.match(observationChart(card),/가상 자료/);}
 const up=evidenceTransfer.cards.find(c=>c.supports),mixed=evidenceTransfer.cards.find(c=>!c.supports);
 assert.ok(up.now.every((v,i)=>v>up.past[i]),'supporting record rises in every pair');
 // The other record also changes in every pair, so "the bars differ" is not enough either: it has no direction.
 assert.ok(mixed.now.every((v,i)=>v!==mixed.past[i]));assert.ok(mixed.now.some((v,i)=>v>mixed.past[i])&&mixed.now.some((v,i)=>v<mixed.past[i]));
 assert.equal(mixed.now.reduce((n,v)=>n+v,0),mixed.past.reduce((n,v)=>n+v,0));
 for(const card of [a,b])for(const v of [...card.past,...card.now])assert.ok(Number.isInteger(v)&&v>=0&&v<=8,'relative steps stay on the shared 0-8 scale');
});

test('+1 response note: what one facility eases and what stays, for every district and facility',()=>{
 for(const d of cityDistricts)for(const f of facilities){
  const facts=responseFacts(d,f);
  assert.ok(Object.hasOwn(responseWords.relief,facts.relief),`${d.id}/${f.id}: relief must be answerable`);
  assert.ok(facts.limits.length>0&&facts.limits.every(id=>Object.hasOwn(responseWords.limit,id)),`${d.id}/${f.id}: limit must be answerable`);
  assert.equal(facts.limits.includes('none'),facts.heat===0&&facts.rain===0);
 }
 assert.deepEqual(responseFacts(district('school'),facility('shade')),{heat:1,rain:1,relief:'heat',limits:['heat','rain']});
 assert.deepEqual(responseFacts(district('river'),facility('pond')),{heat:1,rain:1,relief:'rain',limits:['heat','rain']});
 assert.deepEqual(responseFacts(district('park'),facility('refuge')),{heat:0,rain:0,relief:'both',limits:['none']});
 assert.equal(responseSentence(district('school'),facility('shade'),'heat','rain'),'학교 앞의 그늘 쉼터는 더위의 영향을 덜어 주지만, 빗물의 영향은 아직 남아요.');
 assert.equal(responseSentence(district('school'),facility('trees'),'both','heat'),'학교 앞의 도시숲은 더위와 빗물의 영향을 덜어 주지만, 더위의 영향은 아직 남아요.');
 assert.equal(responseSentence(district('park'),facility('refuge'),'both','none'),'언덕 공원의 안전 대피소는 더위와 빗물의 영향을 덜어 주지만, 날씨 자체를 바꾸지는 못해요.');
});

test('learning judgments are kept in the activity records; city props still open by chapter completion alone',()=>{
 const s=freshState();for(let i=0;i<10;i++){s.records[i]={done:true,workComplete:true};s.completed.push(i);}
 s.records[1].plus={order:1,tries:2,ok:true,firstTry:false};s.records[1].answers=[{site:'snow',climate:false,pair:3,pairTries:2}];
 s.records[9].note={district:0,relief:'heat',limit:'rain',tries:4,firstTry:false,sentence:'x'};
 const saved=normalizeState(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(saved.records[1].plus,s.records[1].plus);assert.deepEqual(saved.records[1].answers,s.records[1].answers);assert.deepEqual(saved.records[9].note,s.records[9].note);
 for(let id=0;id<5;id++)assert.equal(chapterDone(saved,id),true,'a retried judgment never withholds the district');
 assert.deepEqual(saved.mapRepairs,[]);assert.deepEqual(saved.mapRepairLayouts,{});
});

test('next-action lines name the new steps',()=>{
 assert.match(activityAction(1,{checked:true}),/달라진 짝/);
 assert.match(activityAction(0,{open:0,compared:['summer'],collected:[]}),/알맞은 말/);
 assert.match(activityAction(1,{checked:true,pairOk:true}),/다음 버튼/);
 assert.match(activityAction(1,{round:8}),/뒷받침하는 기록/);
 assert.match(activityAction(1,{round:8,plus:{ok:true}}),/제출/);
 assert.match(activityAction(9,{phase:5}),/구역 하나/);
 assert.match(activityAction(9,{phase:5,note:{district:2}}),/덜어 주는/);
 assert.match(activityAction(9,{phase:5,note:{district:2,reliefOk:true}}),/한계/);
 assert.match(activityAction(9,{phase:5,note:{district:2,reliefOk:true,limitOk:true}}),/제출/);
});

// 2026-12-01: an observation note is kept only after the learner says how the later bars stand against the earlier ones.
test('each observation record has one readable change, a sentence that says it back and hints that never name the answer',async()=>{
 const {recordChange,recordSentence,recordHints,seeWords}=await import('../src/activity-rules.js');
 const {evidenceSites}=await import('../src/activity-data.js');
 const byId=Object.fromEntries(evidenceSites.map(site=>[site.id,recordChange(site)]));
 assert.deepEqual(byId,{summer:'up',rain:'up',snow:'few',flower:'down',sea:'up',cold:'few',warm:'up',storm:'few'});
 // Day or week weather records are exactly the ones where only one or two bars move.
 for(const site of evidenceSites)assert.equal(recordChange(site)==='few',!site.climate,site.id);
 assert.match(recordSentence(evidenceSites[2]),/달라진 때는 밤뿐이에요\. 어제와 오늘/);
 assert.match(recordSentence(evidenceSites[5]),/화·수뿐/);
 assert.match(recordSentence(evidenceSites[3]),/네 짝 모두 2021~2024년 막대가 더 낮아요\. .*일찍 피었다/);
 for(const site of evidenceSites){const hints=recordHints(site);assert.equal(hints.length,3);for(const hint of hints)assert.ok(!hint.includes(seeWords[recordChange(site)]),site.id+' hint names the answer');}
});

// 2026-12-02: stages 1, 2, 4 and 5 open with one prediction; the recap reads the game's own data and accepts any guess.
test('each stage prediction is said back from the game data, whatever the learner guessed',async()=>{
 const {guessRecap}=await import('../src/activity-rules.js');
 const {stageGuesses}=await import('../src/activity-data.js');
 assert.deepEqual(Object.keys(stageGuesses).map(Number),[0,2,6,8]);
 for(const [index,g] of Object.entries(stageGuesses)){assert.equal(g.options.length,3);for(let i=0;i<3;i++)assert.match(guessRecap(+index,i,Array(10).fill(0)),new RegExp('예상은 ‘'+g.options[i]+'’'));}
 assert.match(guessRecap(0,0),/기록도 그렇게/);assert.match(guessRecap(0,2),/예상과 달랐어요/);
 assert.match(guessRecap(2,2),/예상대로/);assert.match(guessRecap(2,0),/예상보다 많았어요/);
 assert.match(guessRecap(6,1,Array(10).fill(0)),/9장면에 .* 나는 9장면/);assert.match(guessRecap(6,1,Array(10).fill(1)),/나는 0장면/);
 assert.match(guessRecap(8,0),/그늘 쉼터는 더위만, 빗물 저류지·빗물 흡수 길은 빗물만/);
 assert.equal(guessRecap(1,0),'');assert.equal(guessRecap(0,undefined),'');
});

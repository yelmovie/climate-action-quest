import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {STORIES,storyOf,NEWS_ASK} from '../src/finale-news.js';
import * as data from '../src/activity-data.js';
import {freshActivityRecord,waterAffected} from '../src/activity-core.js';
import {normalizeState,freshState,newsStep,newsDue} from '../src/state.js';

const {coastDistricts,dailyCases,evidenceSites}=data;

const HARD=/경향|근거|추세|장기적|확정|모형|가상/,letters=s=>s.replace(/[\s\p{P}\p{S}]/gu,'').length;
const done=(more={})=>{
 const s=freshState();for(let i=0;i<10;i++){s.records[i]={done:true,workComplete:true};s.completed.push(i);}
 for(const [k,v] of Object.entries(more))Object.assign(s.records[k],v);return s;
};
const full=done({0:{collected:['summer','snow','cold','sea'],seen:{summer:'up',snow:'few',cold:'few',sea:'up'}},4:{trials:[{level:1,affected:waterAffected(1)},{level:2,affected:waterAffected(2)},{level:4,affected:waterAffected(4)}]},6:{choices:[0,0,null,0,1,null,0]},7:{practice:1,practiceText:'쓰지 않는 조명 확인하기'}});

test('three wrong headlines, one for each part of the unit, each put right by one of three pictures',()=>{
 assert.equal(STORIES.length,3);assert.deepEqual(STORIES.map(s=>s.standard),['4과16-01','4과16-02','4과16-03']);
 for(const s of STORIES){assert.equal(s.cards.length,3);assert.equal(s.cards.filter(c=>c.id===s.right).length,1);assert.equal(new Set(s.cards.map(c=>c.id)).size,3);}
 assert.equal(new Set(STORIES.map(s=>s.right)).size,3,'every headline has its own picture');
 assert.equal(new Set(STORIES.map(s=>s.cards.findIndex(c=>c.id===s.right))).size,3,'the right picture lies at another place each time');
});

test('a record that puts one headline right is never a wrong picture under another',()=>{
 const stories=STORIES.map((_,i)=>storyOf(i,full)),answers=stories.map(s=>s.cards.find(c=>c.id===s.right).html);
 stories.forEach((s,i)=>s.cards.forEach(c=>assert.ok(c.id===s.right||!answers.includes(c.html),`${i+1}: ${c.name}`)));
});

test('every picture is something this learner has kept: it follows the record, never new data',()=>{
 for(const story of STORIES.map((_,i)=>storyOf(i,full)))for(const card of story.cards)assert.ok(full.completed.includes(card.from),card.id);
 const rest=[0,1].map(pick=>storyOf(2,done({6:{choices:[0,0,null,0,pick]}})));
 assert.ok(rest[0].line.includes(dailyCases[4].options[0][0])&&rest[1].line.includes(dailyCases[4].options[1][0]),'the sentence is the choice made in activity 7');
 assert.notEqual(rest[0].cards.find(c=>c.id==='rest').html,rest[1].cards.find(c=>c.id==='rest').html,'and so is its picture');
 const wet=waterAffected(4),homes=coastDistricts.find(d=>d.id==='homes');assert.ok(wet.includes(homes.id));
 assert.match(storyOf(1,full).line,/모두 다섯 곳/);assert.equal(wet.length,5,'the count is the result of the last experiment');assert.doesNotMatch(storyOf(1,full).line,/까지/,'the houses are not the highest place the water reached');
 const summer=evidenceSites.find(s=>s.id==='summer');for(const v of [...summer.past,...summer.now])assert.ok(storyOf(0,full).cards.find(c=>c.id==='summer').html.includes(`해 ${v}개`));
});

test('an activity that is being played again changes nothing: the newspaper keeps to the finished record',()=>{
 const s=structuredClone(full),all=()=>[0,1,2].map(i=>storyOf(i,s)),printed=all();
 s.records[6]=Object.assign(freshActivityRecord(s.records[6]),{choices:[1,1,null,1,0]});s.records[7]=Object.assign(freshActivityRecord(s.records[7]),{practice:3});
 assert.equal(s.records[6].workComplete,false);assert.deepEqual(all(),printed);
});

test('a save from before the records were kept still has a picture for every card',()=>{
 for(const state of [done(),done({6:{choices:[0,0,0,0,2]}}),done({4:{trials:'x'},6:{choices:null}})])for(let i=0;i<3;i++){
  const story=storyOf(i,state);assert.equal(story.cards.length,3);
  for(const c of story.cards){assert.ok(c.html.length>20,c.id);assert.doesNotMatch(c.html+story.line,/undefined|NaN|null/);}
 }
 assert.doesNotMatch(storyOf(2,done({6:{choices:[0,0,0,0,2]}})).line,/참아요/,'the unsafe answer is never printed as the learner\'s own');
});

test('the words are few and easy; a hint says what the wrong picture shows, never which one is right',()=>{
 for(let i=0;i<3;i++){
  const story=storyOf(i,full),right=story.cards.find(c=>c.id===story.right),texts=[story.wrong,story.title,story.line,...story.cards.map(c=>c.name)];
  for(const c of story.cards.filter(c=>c!==right)){
   assert.ok(c.hint,c.id);texts.push(c.hint);assert.ok(!c.hint.includes(right.name),c.hint);assert.ok(c.hint.endsWith('?')||c.hint.endsWith('봐요.'),c.hint);
   assert.ok(letters(story.wrong+NEWS_ASK+c.hint+story.cards.map(x=>x.name).join(''))<=80,'at most 80 letters to read, the question and the hint together: '+c.hint);
  }
  assert.ok((story.title+story.line).length<=80);
  for(const t of texts)assert.ok(!HARD.test(t),t);
 }
});

test('the step is kept in the save as one small number; older and finished saves are not asked',()=>{
 assert.equal(newsStep(done()),0);assert.equal(newsStep({...done(),news:2}),2);assert.equal(newsStep({...done(),news:9}),0);assert.equal(newsDue(done()),true);assert.equal(newsDue({...done(),news:3}),false);assert.equal(newsDue({...done(),finalized:true}),false);
 const kept=v=>normalizeState({...done(),news:v}).news;
 assert.equal(kept(2),2);assert.equal(kept(3),3);for(const bad of [0,-1,4,1.5,'2',null,{}])assert.equal(kept(bad),undefined);
 assert.equal('news' in normalizeState(done()),false,'a save without it stays as it was');
});

test('the three new questions stand in for three old ones that asked the same',()=>{
 assert.deepEqual(Object.keys(data.stageGuesses),['0','2']);assert.equal('evidenceTransfer' in data,false);
 for(const name of ['bg-press','one-news','one-ring'])assert.ok(existsSync(new URL(`../assets/stages/${name}.webp`,import.meta.url)),name);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {STANDARDS,runEvidence,betterEvidence,standardLevel,activityLevel,recordLine,achievementHtml} from '../src/achievement.js';
import {normalizeState,freshState} from '../src/state.js';

const titles=Array.from({length:10},(_,i)=>`활동${i+1}`);
const finished=(achievement={})=>({...freshState(),completed:[0,1,2,3,4,5,6,7,8,9],records:Object.fromEntries(Array.from({length:10},(_,i)=>[i,{done:true}])),achievement});

test('성취기준 세 개가 활동 열 개를 빠짐없이 한 번씩 묶는다', ()=>{
 assert.deepEqual(STANDARDS.flatMap(s=>s.activities).sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9]);
});

test('한 번의 탐구: 틀린 횟수 합과 한 문제에서 닿은 가장 깊은 도움 단계', ()=>{
 assert.deepEqual(runEvidence({tries:{'see:a':1,'see:b':3,'see:c':5}}),{tries:9,hints:3,done:true});
 assert.deepEqual(runEvidence({}),{tries:0,hints:0,done:true});
 // 다시 하면 더 나은 기록만 남는다
 assert.deepEqual(betterEvidence({tries:4,hints:3,done:true},{tries:6,hints:1,done:true}),{tries:6,hints:1,done:true});
 assert.deepEqual(betterEvidence({tries:0,hints:0,done:true},{tries:2,hints:1,done:true}),{tries:0,hints:0,done:true});
});

test('단계 규칙: 혼자 / 도움받아 / 아직 도전 중, 기록 없는 예전 완료는 「해냈어요」', ()=>{
 const alone=Object.fromEntries(Array.from({length:10},(_,i)=>[i,{tries:1,hints:2,done:true}]));
 assert.equal(standardLevel(finished(alone),STANDARDS[0]),'alone');
 assert.equal(standardLevel(finished({...alone,2:{tries:5,hints:3,done:true}}),STANDARDS[0]),'helped');
 assert.equal(standardLevel(finished({...alone,2:{tries:5,hints:3,done:true}}),STANDARDS[1]),'alone');
 const partial={...finished(alone),completed:[0,1,2]};
 assert.equal(standardLevel(partial,STANDARDS[0]),'trying');
 // 성취 기록이 생기기 전에 끝낸 저장: 도움 여부를 지어내지 않는다
 assert.equal(activityLevel(finished(),4),'done');
 assert.equal(standardLevel(finished(),STANDARDS[1]),'done');
 assert.equal(recordLine(finished(),4),'');
 // 예상·자유 선택 활동(5·7)은 틀린 답이 없어 '한 번도 틀리지 않고'라고 말하지 않는다 (2026-12-21)
 const clean={tries:0,hints:0,done:true};
 assert.match(recordLine(finished({4:clean}),4),/예상하고/);
 assert.match(recordLine(finished({6:clean}),6),/건강과 안전/);
 assert.match(recordLine(finished({0:clean}),0),/한 번도 틀리지 않고/);
});

test('기존 저장 호환: 성취 기록이 없으면 그대로, 있으면 숫자만 남긴다', ()=>{
 const old={...finished(),version:1};delete old.achievement;
 const loaded=normalizeState(JSON.parse(JSON.stringify(old)));
 assert.equal('achievement' in loaded,false);
 assert.equal(loaded.completed.length,10);
 const saved=normalizeState({...old,achievement:{3:{tries:'2',hints:9,done:true},4:{tries:2,hints:1},x:{done:true}}});
 assert.deepEqual(saved.achievement,{3:{tries:0,hints:3,done:true}});
});

test('성취 기록 화면: 이름 칸 없이 세 성취기준과 인쇄 버튼', ()=>{
 const html=achievementHtml(finished({0:{tries:0,hints:0,done:true}}),titles);
 for(const s of STANDARDS)assert.ok(html.includes(s.code));
 assert.ok(html.includes('data-print-achievement'));
 assert.ok(!/이름\s*:|<input/.test(html));
});

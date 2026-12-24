import test from 'node:test';
import assert from 'node:assert/strict';
import {pickWeather,trendSegments,WEATHER} from '../src/map-weather.js';
import {FUTURE_PLOTS,plotItem,paintFutureCity} from '../src/future-city.js';
import {freshState} from '../src/state.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
test('today\'s weather never repeats the previous visit and survives a broken storage',()=>{
 const store=memory();let last=null;
 for(let i=0;i<40;i++){const w=pickWeather(store,()=>i%10/10);assert.notEqual(w.id,last);last=w.id;}
 assert.ok(WEATHER.includes(pickWeather({getItem(){throw 0;},setItem(){throw 0;}},()=>.99)));
});
test('climate band follows records and villain fights, never the weather',()=>{
 const s=freshState();assert.deepEqual(trendSegments(s),Array(5).fill('unseen'));
 s.completed=[0,1,2,3];s.mapHits={0:3,1:2};
 assert.deepEqual(trendSegments(s),['clear','covered','unseen','unseen','unseen']);
});
const stub=()=>{const calls={drawImage:0,ellipse:0};return {calls,ctx:new Proxy({},{get:(_,k)=>k in calls?()=>calls[k]++:k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true})};};
test('cleared districts grow their props; others keep empty sites; workbench layout wins',()=>{
 const image={complete:true,naturalWidth:20,naturalHeight:20},images=Array(6).fill(image);
 const {calls,ctx}=stub();paintFutureCity(ctx,{images,completed:id=>id===1});
 assert.equal(calls.drawImage,FUTURE_PLOTS[1].length);
 const all=stub();paintFutureCity(all.ctx,{images,plot:image,completed:id=>id===1});
 assert.equal(all.calls.drawImage,FUTURE_PLOTS.flat().length,'every other plot shows the empty site');
 assert.equal(plotItem(2,0,{2:{0:2}}),2);assert.equal(plotItem(2,0,{2:{0:9}}),FUTURE_PLOTS[2][0][2]);
});

test('every villain asks three concept questions with one answer and a hint that does not give it away',async()=>{
  const {encounterQuiz,encounterStage}=await import('../src/map-encounter-theme.js');
  assert.equal(encounterQuiz.length,5);
  for(const [stage,set] of encounterQuiz.entries()){
    assert.equal(encounterStage(stage,stage,'x',{x:0,y:0}).quiz,set);
    assert.equal(set.length,3);
    for(const {q,options,hint} of set){
      assert.ok(q&&hint);assert.equal(options.length,3);assert.equal(new Set(options).size,3);
      assert.ok(!hint.includes(options[0]),`hint gives away: ${q}`);
    }
  }
});

// 2026-12-24 (teacher: 「스티커 주문은 취소, 무슨 뜻인지 모르겠어」): a visit usually brings one greeting and the three hits, so a line that
// answers another line, or speaks of a prop nobody can see on the map, means nothing to the child.
test('every villain line makes sense by itself and is spoken as it is written',async()=>{
  const {encounterStage}=await import('../src/map-encounter-theme.js'),{voiceLines}=await import('../src/voice-lines.js');
  for(let i=0;i<5;i++){
    const s=encounterStage(i,i,'x',{x:0,y:0}),all=[...s.lines,...s.hit,s.finish];assert.equal(all.length,5);
    all.forEach((line,n)=>{
      assert.equal(voiceLines[`villain-${i+1}-${n+1}`].text,line);
      assert.ok(line.length<=32,`too long to read on the way: ${line}`);
      assert.doesNotMatch(line,/스티커|주문|확성기|관측[선판]|계획판|표지|눈금|날씨 카드|들렸어/,`nothing on the map shows this: ${line}`);
    });
    assert.match(s.finish,/^내가 졌어! /,'the last line says at once that the fight is over');
  }
});

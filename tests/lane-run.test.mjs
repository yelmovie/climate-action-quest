import test from 'node:test';
import assert from 'node:assert/strict';
import {stepLaneRunner,laneHurdles,laneFinished,BLOCK_H} from '../src/lane-run.js';

test('2026-12-22 두 줄 경주: 막대 한 칸마다 장애물 하나 — 기후 부담은 연기, 사용 자원은 상자',()=>{
 assert.deepEqual(laneHurdles([1,3,1]).map(h=>h.kind),['smoke','crate']);
 assert.equal(laneHurdles([3,3,3]).length,6);
 assert.equal(laneHurdles([3,3,3]).filter(h=>h.kind==='smoke').length,3);
 const xs=laneHurdles([2,3,2]).map(h=>h.x);assert.deepEqual(xs,[...xs].sort((a,b)=>a-b));
});

test('2026-12-22 장애물은 걸어서 못 지나가고, 뛰면 넘어 결승에 닿는다',()=>{
 const blocks=laneHurdles([1,3,1]);
 const walk={x:48,h:0,vx:0,vy:0,ground:6};for(let f=0;f<400;f++)stepLaneRunner(walk,{dir:1,jump:false},blocks);
 assert.ok(walk.x<blocks[0].x,'stopped at the first hurdle');assert.equal(laneFinished(walk,888),false);
 const hop={x:48,h:0,vx:0,vy:0,ground:6};let f=0;for(;f<600&&!laneFinished(hop,888);f++)stepLaneRunner(hop,{dir:1,jump:true},blocks);
 assert.ok(laneFinished(hop,888),'jumping clears every hurdle');assert.ok(hop.h>=-BLOCK_H&&hop.h<=0||hop.vy!==0);
 const free={x:48,h:0,vx:0,vy:0,ground:6};for(let g=0;g<300;g++)stepLaneRunner(free,{dir:1,jump:false},[]);assert.ok(laneFinished(free,888),'an empty lane runs straight through');
});

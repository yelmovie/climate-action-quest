import test from 'node:test';
import assert from 'node:assert/strict';
import {stepBlockRunner,BLOCK_START,BOX_X,BOX_W} from '../src/block-run.js';

const run=(dir,frames,jumpEvery=0)=>{const p={...BLOCK_START,vx:0,vy:0,ground:6,face:1};const hits=[];for(let f=0;f<frames;f++){const d=typeof dir==='function'?dir(p):dir;const h=stepBlockRunner(p,{dir:d,jump:d===0&&jumpEvery>0&&f%jumpEvery===0});if(h>=0)hits.push(h);}return {p,hits};};

test('2026-12-22 자원 상자 달리기: 상자 아래에서 뛰면 그 상자만 치고, 빈 곳에서 뛰면 아무것도 치지 않는다',()=>{
 assert.deepEqual(run(0,200,40).hits,[]);
 for(const i of [0,1,2,3]){const c=BOX_X[i]+BOX_W/2;const {hits}=run(p=>Math.abs(p.x-c)<5?0:Math.sign(c-p.x),260,50);assert.ok(hits.length>0,`box ${i}`);assert.ok(hits.every(h=>h===i),`box ${i}: ${hits}`);}
});

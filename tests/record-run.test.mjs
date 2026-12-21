import test from 'node:test';
import assert from 'node:assert/strict';
import {stepRunner,gateHit,RUN_START} from '../src/record-run.js';
// The weather door is reached on the ground; the climate tower only by jumping up every year step.
function sim(dir,jumpEvery){const p={x:RUN_START.x,y:RUN_START.y,vx:0,vy:0,ground:6,face:1};for(let f=0;f<900;f++){stepRunner(p,{dir,jump:jumpEvery>0&&f%jumpEvery===0});const g=gateHit(p);if(g)return g.answer;}return null;}
test('record run: door on the ground, tower only by climbing the year steps',()=>{
 assert.equal(sim(-1,0),1);
 assert.equal(sim(1,0),null);
 assert.equal(sim(1,40),0);
});

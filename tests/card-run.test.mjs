import test from 'node:test';
import assert from 'node:assert/strict';
import {stepCardRunner,cardTouch} from '../src/card-run.js';

test('2026-12-22 카드 점프: 서 있으면 카드에 닿지 않고, 카드 밑에서 뛰면 닿는다',()=>{
 const H=300,ground=H-30,card={x:400,y:ground-80-90,w:200,h:90};
 const p={x:500,y:ground,vx:0,vy:0,ground:6};
 for(let f=0;f<30;f++){stepCardRunner(p,{dir:0,jump:false},ground);assert.equal(cardTouch(p,[card]),-1);}
 let touched=false;for(let f=0;f<60;f++){stepCardRunner(p,{dir:0,jump:f===0},ground);if(cardTouch(p,[card])===0)touched=true;}
 assert.ok(touched);
 const q={x:150,y:ground,vx:0,vy:0,ground:6};let far=false;for(let f=0;f<60;f++){stepCardRunner(q,{dir:0,jump:f===0},ground);if(cardTouch(q,[card])===0)far=true;}
 assert.equal(far,false);
});

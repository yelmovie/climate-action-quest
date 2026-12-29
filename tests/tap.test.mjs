import test from 'node:test';
import assert from 'node:assert/strict';
import {bindTaps,dropClick} from '../src/tap.js';

// As little of a page as a tap touches: buttons of 100×50 on a page 1000 wide. Events are plain objects: only so can a click be the browser's own (isTrusted).
globalThis.MouseEvent=class extends Event{constructor(type,o){super(type,o);this.detail=o.detail;}};
let clock=0;
const button=(x,y)=>{const b={x,y,presses:[],closest:()=>b.off?null:b,dispatchEvent:e=>b.presses.push(e.detail)};return b;};
const page=(...things)=>{
 const heard=[],doc={documentElement:{clientWidth:1000},elementFromPoint:(x,y)=>things.findLast(t=>Math.abs(t.x-x)<=50&&Math.abs(t.y-y)<=25)??null,addEventListener:(type,fn)=>heard.push([type,fn])};bindTaps(doc);
 const send=(type,o)=>{const e={type,timeStamp:clock,preventDefault(){},stopImmediatePropagation(){e.stopped=true;},...o};heard.forEach(([t,fn])=>t===type&&fn(e));return e;};
 return {things,click:(wait,o)=>{clock+=wait;return !send('click',{isTrusted:true,detail:1,...o}).stopped;},
  finger:(pointerId,isPrimary=false,pointerType='touch')=>(type,clientX,clientY,defaultPrevented=false)=>send('pointer'+type,{pointerId,isPrimary,pointerType,button:0,clientX,clientY,defaultPrevented})};
};
const pressed=b=>b.presses.splice(0).length;

// 2026-12-26: past about 8px a tablet sends no click of its own. The light that opens the answers again stayed dark, and so did most answers.
test('a tap that slid up to 14px presses the button it began on, once',()=>{
 const one=button(200,300),p=page(one),hand=p.finger(1,true);
 const tap=(way,hold=90,by=hand,end='up')=>{by('down',200,300);for(const [x,y] of way)by('move',200+x,300+y);clock+=hold;by(end,200+way.at(-1)[0],300+way.at(-1)[1]);return one.presses.splice(0);};
 for(const way of [[0,0],[5,5]])assert.deepEqual(tap([way]),[],'the browser sends the click of this one');
 for(const way of [[8,0],[-7,7],[0,14],[9,-9]])assert.deepEqual(tap([way]),[1],'pressed as by a finger, not by the keyboard');
 assert.deepEqual(tap([[15,0]]),[]);assert.deepEqual(tap([[40,0],[10,0]]),[],'a way out and back is no tap');
 assert.deepEqual(tap([[10,0]],900),[],'nor is a palm that lay there and slid');assert.deepEqual(tap([[10,0]],90,hand,'cancel'),[]);assert.deepEqual(tap([[10,0]],90,p.finger(9,true,'mouse')),[],'a mouse always gets its click');
 assert.deepEqual(tap([[10,0]],90,p.finger(5,true,'pen')),[1]);
 one.off=true;assert.deepEqual(tap([[10,0]]),[]);one.off=false;
 hand('down',200,300);hand('move',210,300);p.things.push(button(200,300));hand('up',210,300);assert.deepEqual([pressed(one),pressed(p.things.pop())],[0,0],'a question that opened over it meanwhile hears nothing of the old press');
});

test('a palm on the glass keeps no button from being pressed, and presses none itself',()=>{
 const high=button(300,200),low=button(600,600),side=button(20,100),p=page(high,low,side),palm=p.finger(1,true),hand=p.finger(2),all=()=>[high,low,side].map(pressed);
 for(const way of [0,5,14]){palm('down',600,600);clock+=20;hand('down',300,200);clock+=80;hand('move',300+way,200);hand('up',300+way,200);assert.deepEqual(all(),[1,0,0]);palm('up',600,600);assert.deepEqual(all(),[0,0,0],'it was on the glass for a moment only, and still pressed nothing');}
 palm('down',600,600);palm('move',640,610);clock+=2000;hand('down',300,200);hand('move',316,200);hand('up',316,200);assert.deepEqual(all(),[0,0,0],'16px is no tap');palm('up',640,610);
 // The finger comes first, the palm right after it.
 palm('down',300,200);hand('down',600,600);palm('up',300,200);hand('up',600,600);assert.deepEqual(all(),[1,0,0]);
 // Two edges of one palm.
 palm('down',560,600);hand('down',600,590);hand('up',600,590);palm('up',560,600);assert.deepEqual(all(),[0,0,0]);
 // A finger has dragged something up from below: the palm that now touches the glass is under it.
 palm('down',300,900);palm('move',300,150);hand('down',600,600);hand('up',600,600);palm('up',300,150);assert.deepEqual(all(),[0,0,0]);
 // The thumb of the hand that holds the tablet, often higher up than the finger: it does not count, neither at rest nor when it takes a new hold.
 palm('down',20,100);clock+=3000;hand('down',600,600);hand('up',600,600);assert.deepEqual(all(),[0,1,0]);palm('up',20,100);
 palm('down',600,600);palm('move',500,600);hand('down',20,100);hand('up',20,100);palm('up',500,600);assert.deepEqual(all(),[0,0,0]);
 // A finger presses a button at the edge and its palm comes down right after it: the palm is no finger beside a thumb that holds the tablet.
 palm('down',20,100);clock+=250;hand('down',600,600);hand('up',600,600);palm('up',20,100);assert.deepEqual(all(),[0,0,0]);
 // A let-go that never reached the page counts no longer once another first touch comes.
 palm('down',300,100);const next=p.finger(7,true);next('down',600,600);next('move',610,600);next('up',610,600);assert.deepEqual(all(),[0,1,0]);
});

test('an attack already handled on release cannot tap the hand tool or the facility under another finger',()=>{
 const facility=button(450,400),attack=button(900,650),p=page(facility,attack);
 const palm=p.finger(1,true),finger=p.finger(2);
 palm('down',450,400);finger('down',900,650);finger('up',900,650,true);
 assert.equal(p.click(5),false);
 palm('up',450,400);assert.equal(pressed(facility),0);assert.equal(pressed(attack),0);
 palm('down',450,400);palm('up',450,400);assert.equal(p.click(5),true);
});

test('a click that follows at once is no second press; one by a later press, by the keyboard or by code is',()=>{
 const one=button(200,300),p=page(one),hand=p.finger(1,true),slid=()=>{hand('down',200,300);hand('move',210,300);hand('up',210,300);assert.equal(pressed(one),1);};
 slid();assert.equal(p.click(5),false);slid();assert.equal(p.click(600),true,'a tablet sent none: this is the next press');
 slid();hand('down',200,300);hand('up',200,300);assert.equal(p.click(5),true);
 slid();assert.deepEqual([p.click(5,{detail:0}),p.click(5,{isTrusted:false})],[true,true]);
 hand('down',200,300);dropClick({timeStamp:clock});assert.deepEqual([p.click(5),p.click(600)],[false,true],'where something was dragged and let go');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {SHEETS} from '../src/stage-sheets.js';
import {sprite,cellAt,boardOf,stage,nearest,inside,keepDots,answersShown,tooSoon,loop,bindDrag,bindSteer} from '../src/stage-kit.js';
import {bindTaps} from '../src/tap.js';
import {stages} from '../src/state.js';

const root=new URL('../',import.meta.url);

test('a sprite shows exactly one cell of its sheet, and an unknown pose fails loudly instead of showing a wrong picture',()=>{
 for(const [name,s] of Object.entries(SHEETS)){
  assert.equal(s.poses.length,s.cols*s.rows,name);assert.equal(new Set(s.poses).size,s.poses.length,name+': one name per cell');
  const cells=s.poses.map(p=>cellAt(name,p));assert.equal(new Set(cells).size,cells.length,name);
  assert.equal(cells[0],'0% 0%');assert.equal(cells.at(-1),`${s.cols>1?100:0}% ${s.rows>1?100:0}%`,name);
 }
 assert.throws(()=>cellAt('owl','unicorn'),/owl\/unicorn/);assert.throws(()=>cellAt('nothing','x'),/nothing/);
 const still=sprite('owl','owl-think','guest');assert.match(still,/class="sp guest"/);assert.match(still,/aria-hidden="true"/);assert.doesNotMatch(still,/cycle/);
 const run=sprite('squirrel',['basket-run1','basket-run2']);assert.match(run,/class="sp cycle/);assert.match(run,/--at2:/);
});

test('every sheet, board and backdrop named in scripts/stage-art.json ships as a picture and is credited',()=>{
 const cfg=JSON.parse(readFileSync(new URL('scripts/stage-art.json',root),'utf8')),credits=readFileSync(new URL('assets/CREDITS.md',root),'utf8');
 const files=[...Object.keys(cfg.sheets),...cfg.boards.names.map(n=>'board-'+n),...Object.keys(cfg.films).map(n=>'film-'+n),...Object.keys(cfg.single),...Object.keys(cfg.backgrounds).map(n=>'bg-'+n)];
 for(const f of files)assert.ok(existsSync(new URL(`assets/stages/${f}.webp`,root)),f);
 assert.deepEqual(readdirSync(new URL('assets/stages/',root)).filter(f=>!f.startsWith('._')&&f.endsWith('.webp')).map(f=>f.replace('.webp','')).filter(f=>!files.includes(f)),[],'no picture without a source');
 assert.match(credits,/assets\/stages/);
});

test('each of the five facilities opens on its own backdrop, and that picture ships and is credited',()=>{
 const names=stages.map(s=>s.background),credits=readFileSync(new URL('assets/CREDITS.md',root),'utf8');
 assert.equal(new Set(names).size,stages.length,names.join(' '));
 for(const n of names){assert.ok(existsSync(new URL(`assets/${n}.webp`,root)),n);assert.ok(credits.includes(`${n}.webp`),n);}
});

test('the stage puts the question on its own board and keeps scene pieces inside the picture box',()=>{
 const html=stage({art:'hill',board:boardOf('wood','<h2>질문</h2>'),scene:'<b>장면</b>',tray:'<button>답</button>',cls:'s1'});
 assert.match(html,/class="stage s1"/);assert.match(html,/bg-hill\.webp/);assert.match(html,/st-art[^>]*>[\s\S]*장면[\s\S]*<\/div>[\s\S]*board-wood\.webp[\s\S]*질문[\s\S]*st-tray[\s\S]*답/);
});

test('a dropped piece goes to the nearest place that is really under it, or nowhere',()=>{
 const zones=[{x:0,y:0,w:100,h:100},{x:120,y:0,w:100,h:100}];
 assert.equal(nearest(zones,{x:50,y:50}),0);assert.equal(nearest(zones,{x:180,y:20}),1);
 assert.equal(nearest(zones,{x:108,y:50}),0,'a near miss within the margin still lands');
 assert.equal(nearest(zones,{x:400,y:400}),-1);assert.equal(nearest([],{x:0,y:0}),-1);
 assert.equal(inside({x:0,y:0,w:10,h:10},{x:12,y:5},4),true);assert.equal(inside({x:0,y:0,w:10,h:10},{x:12,y:5},1),false);
});

test('words joined by a middle dot are kept on one line and nothing else is touched',()=>{
 assert.equal(keepDots('할 전기·연료·물건·숲을 찾아요.'),'할 <span class="st-keep">전기·연료·물건·숲을</span> 찾아요.');assert.equal(keepDots('점이 없는 글'),'점이 없는 글');
});

// 2026-12-24: under load a redraw took over 0.4 s, the queued second and third taps were handled after it and skipped two observation tools.
test('extra taps are told by the moment they were made, not by when a slow tablet gets round to them',()=>{
 const drawn=ms=>{const end=performance.now()+ms;while(performance.now()<end);},at=made=>{globalThis.event={timeStamp:made};try{return tooSoon(200);}finally{delete globalThis.event;}};
 answersShown();const shown=performance.now();drawn(260);
 assert.equal(at(shown+120),true,'a tap made 0.12 s after the change is still an extra tap');assert.equal(at(shown+240),false,'a tap made after the pause counts');
 assert.equal(tooSoon(200),false,'without an event the clock decides');
 answersShown();assert.equal(at(Date.now()),true,'browsers that stamp events with the wall clock keep the guard');
});

test('no frame runs time backwards: the first one is stamped with the start of its frame, which may lie before the loop began',()=>{
 let next;const steps=[],stop=new AbortController();globalThis.document={hidden:false};globalThis.requestAnimationFrame=fn=>{next=fn;return 1;};globalThis.cancelAnimationFrame=()=>{};
 try{loop(stop.signal,dt=>steps.push(dt));const t=performance.now();next(t-12);next(t+4);next(t+900);stop.abort();}
 finally{delete globalThis.document;delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;}
 assert.equal(steps[0],0);assert.equal(steps[1].toFixed(3),'0.016');assert.equal(steps[2],.05,'a long pause is one short step');
});

// 2026-12-26: a palm that already lay on the tablet was the "primary" touch, and every other finger was ignored: nothing could be dragged.
// As little of a page as a finger touches: boxes with classes, and an area that gets the events of every finger.
const part=(x,y,w=100,h=100)=>{const set=new Set();return {set,style:{translate:''},disabled:false,classList:{add:(...c)=>c.forEach(k=>set.add(k)),remove:(...c)=>c.forEach(k=>set.delete(k)),toggle:(k,on)=>on?set.add(k):set.delete(k)},
 matches:q=>set.has(q.slice(1)),getBoundingClientRect:()=>({left:x,top:y,width:w,height:h})};};
// A browser tells that a finger is no longer captured right before its next event, or after its last one.
const glass=places=>{const caught=new Set(),loose=new Set();return Object.assign(new EventTarget(),part(0,0),{loose,caught,contains:()=>true,querySelectorAll:()=>places,setPointerCapture:id=>caught.add(id),releasePointerCapture(id){if(caught.delete(id))loose.add(id);}});};
let clock=0;
const finger=(area,id,isPrimary=false,pointerType='touch')=>(type,x,y,target={closest:()=>null})=>{
 const send=(name,to)=>area.dispatchEvent(Object.assign(Object.defineProperties(new Event(name),{target:{value:to},timeStamp:{value:clock}}),{pointerId:id,isPrimary,pointerType,button:0,clientX:x,clientY:y}));
 if(area.loose.delete(id))send('lostpointercapture',area);send('pointer'+type,target);
 if(type!=='down'&&type!=='move'&&(area.loose.delete(id)||area.caught.delete(id)))send('lostpointercapture',area);
};
const card=(x,y)=>{const el=part(x,y);el.closest=q=>q==='.card'?el:null;return el;};

test('one piece at a time goes with the finger that moves: a palm on the glass neither stops it nor cuts or moves it',()=>{
 globalThis.matchMedia=()=>({matches:true}); // reduced motion: nothing glides
 const box=part(500,0),low=part(500,300),area=glass([box,low]),one=card(0,300),two=card(150,300),went=[],stop=new AbortController();
 const dropped=()=>went.splice(0),at=el=>el.style.translate;
 bindDrag(area,{signal:stop.signal,items:'.card',zones:'.box',drop:(el,zone)=>went.push([el===one?'one':'two',zone===box?'box':'low'])});
 const palm=finger(area,1,true),hand=finger(area,2);
 palm('down',400,390);hand('down',50,350,one);hand('move',300,200,one);assert.equal(at(one),'250px -150px','it follows the finger that came second');
 palm('up',400,390);hand('move',550,50,one);hand('up',550,50,one);assert.deepEqual(dropped(),[['one','box']],'and lands where the finger lets go');
 // The palm of the same hand comes down on another card, goes along with the hand and leaves the glass a moment before the finger.
 const first=finger(area,3,true),late=finger(area,4);
 first('down',50,350,one);first('move',300,100,one);late('down',200,350,two);first('move',550,50,one);late('move',450,300,two);first('move',560,50,one);late('move',560,350,two);
 assert.deepEqual([at(one),at(two)],['510px -300px',''],'one card in the hand, not two');late('up',560,350,two);assert.deepEqual(dropped(),[]);
 assert.ok(area.set.has('st-holding')&&box.set.has('st-over'),'the place still shows where the finger may let go');first('up',560,50,one);assert.deepEqual(dropped(),[['one','box']]);
 // The palm was there first: of the two that go together the upper one is the finger.
 palm('down',200,390,two);hand('down',50,100,one);for(let i=1;i<=10;i++){palm('move',200+i*20,390,two);hand('move',50+i*20,100,one);}
 assert.deepEqual([at(one),at(two)],['200px 0px','']);palm('up',400,390,two);hand('up',250,100,one);assert.deepEqual([dropped(),at(one)],[[],''],'let go beside the box: it goes home');
 // The palm had slid away with a card of its own, and the finger starts no higher than that: the one that goes much farther is the finger.
 palm('down',200,350,two);palm('move',236,350,two);assert.equal(at(two),'36px 0px');hand('down',50,350,one);hand('move',190,350,one);assert.deepEqual([at(one),at(two)],['140px 0px','']);
 palm('move',240,350,two);hand('move',550,350,one);hand('up',550,350,one);palm('up',240,350,two);assert.deepEqual(dropped(),[['one','low']]);
 // The palm had slid away with a card and leaves the glass while the finger is already down on another one.
 palm('down',200,390,two);palm('move',230,390,two);assert.equal(at(two),'30px 0px');hand('down',50,320,one);assert.equal(at(two),'','the finger is down: what the palm took goes home');
 palm('up',230,390,two);hand('move',550,50,one);hand('up',550,50,one);assert.deepEqual(dropped(),[['one','box']]);
 palm('down',200,350,two);palm('move',230,350,two);hand('down',50,350,one);palm('up',230,350,two);hand('move',550,50,one);hand('up',550,50,one);assert.deepEqual(dropped(),[['one','box']]);
 // Another child taps a card higher up while the first one has only just set off: the first one's card comes along again and lands.
 const other=finger(area,8);palm('down',50,350,one);palm('move',80,320,one);other('down',200,250,two);other('up',200,250,two);palm('move',300,200,one);assert.equal(at(one),'250px -150px');palm('move',550,50,one);palm('up',550,50,one);assert.deepEqual(dropped(),[['one','box']]);
 // Thumb and finger on one card: it is let go once.
 palm('down',50,350,one);hand('down',60,320,one);palm('move',540,350,one);hand('move',550,320,one);palm('up',540,350,one);hand('move',560,330,one);hand('up',560,330,one);assert.deepEqual(dropped(),[['one','low']]);
 // A second finger that goes a long way with another card does not take the first one out of the hand.
 palm('down',50,350,one);palm('move',250,350,one);hand('down',200,350,two);hand('move',550,50,two);hand('up',550,50,two);assert.deepEqual([at(one),dropped()],['200px 0px',[]]);palm('up',250,350,one);
 // A let-go that never reached the page leaves no card hanging in the air for good.
 const lost=finger(area,20,true),next=finger(area,21,true);lost('down',50,350,one);lost('move',250,350,one);next('down',250,350,one);assert.equal(at(one),'');next('move',550,50,one);next('up',550,50,one);assert.deepEqual(dropped(),[['one','box']]);
 assert.deepEqual([area,box,low,one,two].flatMap(el=>[...el.set]),[],'no light is left behind');stop.abort();
});

test('what follows a finger follows the one that moves, not a palm that lies still',()=>{
 const area=glass([]),stop=new AbortController();let at=[];bindSteer(area,{signal:stop.signal,at:p=>at.push(Math.round(p.x*100))});
 const seen=()=>{const all=at;at=[];return all;},palm=finger(area,1,true),hand=finger(area,2);
 palm('down',5,95);assert.deepEqual(seen(),[5],'alone on the glass, any touch leads');
 hand('down',40,50);assert.deepEqual(seen(),[40],'a finger that presses above a palm at rest leads at once');palm('move',6,95);assert.deepEqual(seen(),[]);hand('move',80,50);assert.deepEqual(seen(),[80],'and on');
 palm('move',4,94);assert.deepEqual(seen(),[],'a trembling palm changes nothing');hand('move',60,50);assert.deepEqual(seen(),[60]);
 hand('up',60,50);palm('move',6,95);assert.deepEqual(seen(),[],'the finger is gone: it stays where the finger left it');
 hand('down',30,50);assert.deepEqual(seen(),[30],'the next touch leads at once');
 const late=finger(area,3);hand('move',90,50);seen();late('down',10,90);late('move',40,60);assert.deepEqual(seen(),[],'a touch that comes later does not pull it away');
 hand('move',70,50);assert.deepEqual(seen(),[70]);hand('up',70,50);late('up',40,60);seen();
 // The palm came first and led; it is taken away while the finger rests on the glass.
 palm('down',5,95);hand('down',40,50);palm('cancel',5,95);seen();hand('move',90,50);assert.deepEqual(seen(),[90],'the finger that stayed leads on');
 // The palm of the same hand came first and goes along: the fingertip is the upper one.
 palm('up',5,95);hand('up',90,50);seen();palm('down',5,95);hand('down',40,30);seen();palm('move',25,95);hand('move',60,30);assert.deepEqual(seen(),[60]);palm('move',45,95);assert.deepEqual(seen(),[]);hand('move',80,30);assert.deepEqual(seen(),[80]);
 // The finger is gone. A palm that rolls off the glass takes nothing along; one that goes far leads, and gives way to the next press, wherever that is.
 hand('up',80,30);seen();palm('move',85,95);assert.deepEqual(seen(),[]);palm('move',130,95);assert.deepEqual(seen(),[100]);hand('down',50,90);assert.deepEqual(seen(),[50]);hand('up',50,90);palm('up',85,95);seen();
 // The finger came first and rests; the palm slides while it settles.
 const tip=finger(area,6,true),heel=finger(area,7);tip('down',40,30);heel('down',30,95);seen();heel('move',66,95);assert.deepEqual(seen(),[],'a palm that settles does not take over');tip('move',44,30);assert.deepEqual(seen(),[44]);tip('up',44,30);heel('up',66,95);seen();
 // The other hand rests higher up on the glass: the one that goes much farther is the finger.
 tip('down',50,10);heel('down',5,90);seen();heel('move',60,90);assert.deepEqual(seen(),[]);heel('move',95,90);assert.deepEqual(seen(),[95]);tip('up',50,10);heel('up',95,90);seen();
 // The thumb of the hand that holds the tablet lies at the side of the glass, often higher up than the finger. A finger that has led all the way to the side leads on there.
 tip('down',2,30);seen();heel('down',50,60);assert.deepEqual(seen(),[50],'the finger that plays leads at once');heel('up',50,60);tip('up',2,30);seen();
 tip('down',50,60);seen();heel('down',2,10);assert.deepEqual(seen(),[]);tip('move',54,60);assert.deepEqual(seen(),[54],'a thumb that comes later takes nothing away');heel('up',2,10);tip('up',54,60);
 tip('down',10,50);tip('move',98,50);seen();heel('down',60,95);assert.deepEqual(seen(),[]);tip('up',98,50);heel('up',60,95);seen();
 // A pen and the palm that rests while it writes are each the first of their kind.
 const pen=finger(area,5,true,'pen');pen('down',40,30);palm('down',5,95);palm('move',9,95);assert.deepEqual(seen(),[40]);pen('move',60,30);assert.deepEqual(seen(),[60]);pen('up',60,30);palm('up',9,95);seen();
 palm('down',5,60);palm('move',45,60);seen();pen('down',70,60);assert.deepEqual(seen(),[70],'a pen always leads, however high the palm lies');palm('move',50,60);pen('move',75,60);assert.deepEqual(seen(),[75]);pen('up',75,60);palm('up',50,60);seen();
 // A let-go that never reached the page (a system gesture, an old board) does not hold the lead for good: the next first touch starts anew.
 const next=finger(area,4,true);next('down',40,50);next('move',50,50);assert.deepEqual(seen(),[40,50]);
 stop.abort();
});

test('a finger that slides up to 14px lifts nothing; from there on the piece is carried, and the click where it ends is no second answer',()=>{
 const heard=[],stop=new AbortController();bindTaps({addEventListener:(type,fn)=>heard.push([type,fn])});
 const click=wait=>{let on=true;heard.forEach(([type,fn])=>type==='click'&&fn({isTrusted:true,detail:1,timeStamp:clock+wait,preventDefault(){},stopImmediatePropagation(){on=false;}}));return on;};
 const box=part(500,0),area=glass([box]),one=card(0,300),dropped=[],hand=finger(area,1,true);
 bindDrag(area,{signal:stop.signal,items:'.card',zones:'.box',drop:el=>dropped.push(el)});clock+=1000;
 for(const [x,y] of [[5,5],[-7,7],[0,14]]){hand('down',50,350,one);hand('move',50+x,350+y,one);assert.equal(one.style.translate,'');hand('up',50+x,350+y,one);}assert.equal(click(5),true);
 hand('down',50,350,one);hand('move',64,350,one);hand('move',66,350,one);assert.equal(one.style.translate,'16px 0px');
 hand('move',550,50,one);hand('up',550,50,one);assert.deepEqual([dropped,click(5),click(600)],[[one],false,true]);stop.abort();
});

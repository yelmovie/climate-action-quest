import test from 'node:test';
import assert from 'node:assert/strict';
import {RECORDS,findAnswers,findHints,foundLine,stampHints,stepOf,circled,recordStage} from '../src/stage-02-records.js';
import {evidenceSites,observedSites} from '../src/activity-data.js';
import {spoken} from '../src/record-pictures.js';

const sites=observedSites.map(i=>evidenceSites[i]),site=id=>sites.find(s=>s.id===id);
const HARD=/경향|근거|추세|기준점|장기적|확정|단색|줄무늬 막대|막대/;

test('the place to look for comes from the record itself: the most hot days, the snow, the coldest day, the highest water',()=>{
 assert.deepEqual(findAnswers(site('summer')),[7]);assert.deepEqual(findAnswers(site('snow')),[7]);assert.deepEqual(findAnswers(site('cold')),[5]);
 assert.deepEqual(findAnswers(site('sea')),[6,7],'two years share the highest water, so both are right');
});

test('each record asks in its own words, and a wrong place is read out before the search gets narrower',()=>{
 assert.equal(new Set(sites.map(s=>RECORDS[s.id].ask)).size,4);
 for(const s of sites){
  const right=findAnswers(s),r=RECORDS[s.id];assert.ok(r.ask.length<=22,r.ask);
  for(let i=0;i<8;i++){
   if(right.includes(i))continue;const hints=findHints(s,i);assert.equal(hints.length,3);
   assert.ok(hints[0].startsWith(spoken(s,i>3,i%4)),'the first hint says what the child is looking at');
   for(const text of hints){assert.ok(!HARD.test(text),text);assert.ok(text.length<=70,text);
    for(const a of right)assert.ok(!text.includes(spoken(s,a>3,a%4)),s.id+' gives the place away: '+text);}
  }
  for(const a of right)assert.ok(foundLine(s).includes(spoken(s,a>3,a%4)),'the found line names every right place');
 }
});

test('how long the record runs is on the paper; its kind and the stamp are never given away by a hint',()=>{
 for(const s of sites){
  assert.match(RECORDS[s.id].span,s.climate?/년 치$/:/(틀|일) 치$/);
  const hints=stampHints(s);assert.equal(hints.length,3);
  for(const text of [RECORDS[s.id].span,RECORDS[s.id].ask,...hints]){assert.ok(!HARD.test(text),text);assert.ok(!/기후 자료|날씨 자료|써도 돼요|쓸 수 없/.test(text),text);}
  assert.ok(hints.every(h=>h.trim().endsWith('?')),'every hint leaves the last step to the child');
 }
});

test('no two records come to the desk the same way',()=>{
 const looks=sites.map(s=>{const {card,from,trick}=RECORDS[s.id];return card+from+trick;});assert.equal(new Set(looks).size,4);
 assert.equal(new Set(sites.map(s=>RECORDS[s.id].trick)).size,4,'four different things to do while searching');
});

test('a save opens at the right step, also one from before the search existed',()=>{
 assert.equal(stepOf({round:0}),'find');assert.equal(stepOf({round:1,found:true}),'say');
 assert.equal(stepOf({round:2,selected:1,checked:true}),'why','an old answered record stays answered');
 assert.equal(stepOf({round:4}),'contrast');assert.equal(stepOf({round:4,contrast:{ok:true}}),'contrast');assert.equal(stepOf({round:4,contrast:{ok:true,done:true},plus:{order:0,tries:1}}),'contrast','a save that stood at the old last check hands its record in');
 assert.equal(stepOf({round:4,workComplete:true}),'done','a save that finished before the side-by-side check stays finished');
 assert.equal(typeof recordStage,'function');
});

test('a drawn loop means the places it goes round, or the one it was drawn in',()=>{
 const boxes=[0,1,2].map(i=>({x:i*100,y:0,w:90,h:200})),loop=(cx,cy,rx,ry)=>Array.from({length:24},(_,i)=>({x:cx+Math.cos(i/24*2*Math.PI)*rx,y:cy+Math.sin(i/24*2*Math.PI)*ry}));
 assert.deepEqual(circled(loop(145,100,60,110),boxes),[1],'round the whole column');
 assert.deepEqual(circled(loop(145,180,30,15),boxes),[1],'a small loop round the year only');
 assert.deepEqual(circled(loop(95,100,90,60),boxes),[0,1],'two columns in one loop');
 assert.deepEqual(circled(loop(500,100,30,30),boxes),[],'beside the record');
 assert.deepEqual(circled(loop(145,100,60,110).slice(0,20),boxes),[1],'the ends need not meet');
});

test('the red pencil leaves the headings after a touch or cancellation, and follows a mouse until it leaves',t=>{
 let frame;
 const globals={document:{hidden:false},matchMedia:()=>({matches:true}),requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame(){}};
 for(const [name,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{configurable:true,value});
  t.after(()=>old?Object.defineProperty(globalThis,name,old):delete globalThis[name]);
 }
 for(const [width,height] of [[1280,800],[1024,768]]){
  const w=width-24,h=height-139,controller=new AbortController();
  const paper={left:w*.165,top:h*.15,width:w*.67,height:h*.834};
  const sheet=Object.assign(new EventTarget(),{contains:()=>true,querySelectorAll:()=>[],getBoundingClientRect:()=>paper});
  const pencil={offsetWidth:Math.round(w*.15),style:{}},line={getAnimations:()=>[],setAttribute(){}};
  const root=Object.assign(new EventTarget(),{clientWidth:w,clientHeight:h,getBoundingClientRect:()=>({left:0,top:0,width:w,height:h}),
   querySelector:q=>({'.s2-pencil':pencil,'.s2-ink > path':line})[q]});
  const host={querySelector:q=>({'.stage':root,'.s2-sheet':sheet,'.s2-pencil':pencil,'.activity-feedback':{}})[q]};
  const rec={round:0};
  recordStage({host,rec,signal:controller.signal,frame(){},gate(){},b:()=>''});
  const x=Math.round(w*.66),y=Math.round(paper.top+36);
  const send=(kind,pointerType,id=1,cy=y)=>{
   root.dispatchEvent(Object.assign(new Event('pointer'+kind),{pointerType,pointerId:id,isPrimary:id===1,button:0,clientX:x,clientY:cy}));
   frame(performance.now());return parseFloat(pencil.style.translate);
  };
  for(const type of ['touch','pen']){
   for(const end of ['up','cancel']){
    assert.equal(send('down',type),x);
    assert.ok(send(end,type)>paper.left+paper.width,'the tip is beyond the paper');
   }
  }
  send('down','touch',1,y+240);send('down','touch',2);
  assert.equal(send('up','touch',1,y+240),x,'a palm lifting first does not move the pencil');
  assert.ok(send('up','touch',2)>paper.left+paper.width);
  send('down','mouse');assert.equal(send('up','mouse'),x);
  assert.ok(send('leave','mouse')>paper.left+paper.width);
  assert.equal(rec.found,undefined);
  controller.abort();
 }
});

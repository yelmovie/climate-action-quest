import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

globalThis.matchMedia=()=>({matches:true}); // reduced motion: nothing plays and nothing is waited for
const {createLookAgain,LOOK_FIRST}=await import('../src/look-again.js');

// As little of a page as the lock touches: answers and evidence are plain buttons.
const button=id=>{const set=new Set(),attr={};let press=()=>{};return {id,attr,set,
 matches:()=>true,contains:()=>false,querySelector:()=>null,insertAdjacentHTML(){},focus(){},setAttribute:(k,v)=>{attr[k]=v;},removeAttribute:k=>{delete attr[k];},
 classList:{toggle:(k,on)=>on?set.add(k):set.delete(k)},addEventListener:(_,fn)=>{press=fn;},press:()=>press()};};
const page=parts=>({querySelectorAll:q=>parts[q]||[],querySelector:q=>q==='.stage'?parts.stage:null});
const settle=()=>new Promise(done=>setTimeout(done,5));

test('a miss closes the answers until every piece of evidence has been pressed; the first right answer never meets it',async()=>{
 const answers=[button('a'),button('b')],looks=[button('then'),button('now')],stage=button('stage'),said=[],again=createLookAgain(page({pick:answers,look:looks,stage}),{effect:()=>{},announce:text=>said.push(text)});
 const ask=()=>again.ask('see:1',{signal:new AbortController().signal,pick:'pick',look:'look',each:true});
 ask();assert.equal(again.rests(),false,'open at first');
 again.miss('find:1');assert.equal(again.rests(),false,'a miss of another question closes nothing');
 again.miss('see:1');assert.equal(again.rests(),true);assert.equal(said.length,1);assert.ok(answers.every(a=>a.attr['aria-disabled']==='true'));assert.ok(looks.every(l=>l.set.has('look-here')));
 again.leave();assert.equal(again.rests(),false);ask();assert.equal(again.rests(),true,'a redraw or coming back does not open it');
 looks[0].press();looks[0].press();await settle();assert.equal(again.rests(),true,'the same piece twice is one look');assert.ok(!looks[0].set.has('look-here')&&looks[1].set.has('look-here'));
 looks[1].press();await settle();assert.equal(again.rests(),false);assert.equal(again.looked,true);assert.ok(answers.every(a=>!('aria-disabled' in a.attr)));
 again.miss('see:1');assert.equal(again.rests(),true,'the next miss closes them again');
});

test('nothing closes without evidence on the screen, and what is shut from the start opens for good after one look',async()=>{
 const answers=[button('go')],parts={pick:answers,stage:button('stage')},again=createLookAgain(page(parts),{effect:()=>{}}),signal=new AbortController().signal;
 again.ask('order:0',{signal,pick:'pick',look:'look'});again.miss('order:0');assert.equal(again.rests(),false,'nobody is locked out');
 parts.look=[button('film')];again.ask('order:0',{signal,pick:'pick',look:'look'});assert.equal(again.rests(),true,'the evidence that comes with the next drawing counts');
 const shut={signal,pick:'pick',look:'look',shut:true};again.ask('day:0:1',shut);assert.equal(again.rests(),true);parts.look[0].press();await settle();assert.equal(again.rests(),false);again.ask('day:0:1',shut);assert.equal(again.rests(),false);
});

test('a trip to the map does not open the answers; a record that starts afresh has no lock',async()=>{
 const parts={pick:[button('a')],look:[button('then')],stage:button('stage')},signal=new AbortController().signal,mine={},ask=(record,options)=>{const again=createLookAgain(page(parts),{effect:()=>{},record:()=>record});again.ask('link:0',{signal,pick:'pick',look:'look',...options});return again;};
 ask(mine).miss('link:0');assert.equal(ask(mine).rests(),true,'left and opened again');assert.equal(ask({}).rests(),false,'played afresh');
 const back=ask(mine);parts.look[0].press();await settle();assert.equal(back.rests(),false);assert.equal(ask(mine).rests(),false);
});

test('while the answers rest the guide line names what is lit, and the hint waits',async()=>{
 const parts={pick:[button('a')],look:[button('then')],stage:button('stage')},signal=new AbortController().signal,again=createLookAgain(page(parts),{effect:()=>{}}),ask=options=>again.ask('topic:1',{signal,pick:'pick',look:'look',...options});
 ask();assert.equal(again.first,'');again.miss('topic:1');assert.equal(again.first,LOOK_FIRST);parts.look[0].press();await settle();assert.equal(again.first,'');
 again.miss('topic:1');ask({line:''});assert.equal(again.first,'','a stage whose own words already name the lit place keeps them');
});

test('every question that counts a miss names its evidence, and every stage with evidence asks before it takes an answer',()=>{
 const dir=new URL('../src/',import.meta.url),stages=readdirSync(dir).filter(f=>/^stage-0\d.*\.js$/.test(f)).map(f=>[f,readFileSync(new URL(f,dir),'utf8')]);
 for(const [file,code] of stages){
  const asked=[...code.matchAll(/gate\(['`]([a-z]+)/g)].map(m=>m[1]);
  // The scarves and the ribbon of activity 1 belong to the looking round before its question; the period tabs end them at any time.
  for(const [,key] of code.matchAll(/tier\('([a-z]+)/g))if(!['scarf','ribbon'].includes(key))assert.ok(asked.includes(key)||key==='safe'&&asked.includes('day'),`${file}: ${key}`);
  if(asked.length)assert.match(code,/rests\(\)/,file);
 }
});

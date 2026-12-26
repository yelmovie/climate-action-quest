import {createChoiceLock} from './choice-lock.js';
import {play,wait} from './stage-kit.js';

/** After a miss the answers of a question rest until its evidence has been pressed once more (2026-12-26). Nothing of it is saved or
 *  counted as a try, and where no evidence is on the screen nothing closes, so nobody is ever locked out. */
export const LOOK_FIRST='먼저 빛나는 곳을 눌러 봐요.';
const LOOK_HERE='누른 곳을 잘 살펴봐요.'; // once it has been pressed: the light is out, the answers are not open yet
const LOOK_MS=1300; // time to look before the answers open
const nod=(el,by,duration,signal)=>play(el,[{scale:1},{scale:by,offset:.2},{scale:by,offset:.8},{scale:1}],{duration,fill:'none'},signal);
const kept=new WeakMap(); // the locks of each record: a trip to the map does not open them, and a record that starts afresh has none
const byKey=()=>{const e=globalThis.event;return !!e&&!e.detail&&!e.pointerType;};

export function createLookAgain(host,{effect,announce=()=>{},changed=()=>{},record=()=>host}){
 let now=null;
 const resting=()=>!!now?.looks.length&&(now.entry.lock.locked||now.looking);
 const lit=()=>now.entry.lock.locked?now.looks.filter((_,i)=>!now.each||now.entry.lock.todo().includes(i)):[];
 const buttonOf=el=>el.matches('button')?el:el.querySelector(':scope > .look-over');

 function light(el,on,i){
  const tag=now.sign?'':`<b class="look-tag">${now.tag}</b>`;
  if(el.matches('button')){el.classList.toggle('look-here',on);el.querySelector(':scope > .look-tag')?.remove();if(on)el.insertAdjacentHTML('beforeend',tag);return;}
  if(!on){buttonOf(el)?.remove();return;}
  if(buttonOf(el))return;
  el.removeAttribute('aria-hidden');el.insertAdjacentHTML('beforeend',`<button type="button" class="look-over look-here" data-quiet aria-label="${now.name||el.textContent.trim()} ${now.tag}">${tag}</button>`);
  buttonOf(el).addEventListener('click',()=>{effect('tap');look(i);},{signal:now.signal});
 }
 /** Where there is no room above the evidence (upright tablets, phones), its tag lies on it: neither the question board nor the edge cuts it, no answer hides it and it hides none. */
 function tuck(){
  const stage=host.querySelector('.stage');if(!now)return;
  host.querySelectorAll('.look-tag').forEach(tag=>{
   tag.classList.remove('look-in');const t=tag.getBoundingClientRect(),s=stage.getBoundingClientRect(),at=(x,y)=>document.elementsFromPoint(x,y),shown=(x,y)=>tag.contains(at(x,y)[0]);
   // Shares more than a hair of its place with the board, or lies on top of an answer. The box of a drone is larger than what is there to press.
   const meets=el=>{const r=el.getBoundingClientRect(),l=Math.max(t.left,r.left),e=Math.min(t.right,r.right),u=Math.max(t.top,r.top),d=Math.min(t.bottom,r.bottom),x=(l+e)/2,y=(u+d)/2;return l<e&&u+4<d&&(el.matches('.st-board')||shown(x,y)&&at(x,y).some(q=>el.contains(q)));};
   tag.classList.toggle('look-in',t.left<s.left||t.right>s.right||t.top<s.top||t.bottom>s.bottom||[...host.querySelectorAll('.st-board,'+now.pick)].some(meets)||[.1,.5,.9].some(k=>!shown(t.left+t.width*k,t.top+t.height/2)));
  });
 }
 function paint(){
  const shut=resting(),on=lit();
  host.querySelector('.stage')?.classList.toggle('st-shut',shut);
  host.querySelectorAll(now.pick).forEach(el=>shut?el.setAttribute('aria-disabled','true'):el.removeAttribute('aria-disabled'));
  now.looks.forEach((el,i)=>light(el,on.includes(el),i));tuck();
 }
 function look(i){
  const mine=now,el=mine.looks[i],keyed=byKey(),result=mine.entry.lock.press('look',{key:i});if(result==='pass')return;
  if(result==='open'){mine.entry.looked=true;mine.looking=true;}
  for(const it of [mine.seen(el)].flat())nod(it,1.06,LOOK_MS,mine.signal);paint();changed();
  if(result==='look'){if(keyed)buttonOf(lit()[0]).focus({preventScroll:true});return;}
  wait(LOOK_MS,mine.signal).then(()=>{
   if(now!==mine)return;mine.looking=false;paint();mine.opened();changed();
   // The keyboard goes back to the answer it came from, never to another one: pressing Enter again and again does not get past a question.
   if(keyed){const picks=[...host.querySelectorAll(mine.pick)].filter(el=>el.matches('button:not(:disabled)'));(picks.find(el=>el===mine.from)||picks.find(el=>el.matches('.try-again,.selected'))||picks[0])?.focus({preventScroll:true});}
  });
 }
 return {
  /** Once per drawing. key: the start of the question's tier() keys. pick: its answers. look: its evidence, never an answer itself.
   *  each: every piece has to be pressed. shut: closed from the start, until looked at. seen(el): what a press brings forward, one thing or several.
   *  sign: a mark the evidence already wears; it then gets no tag. line: what the guide line says meanwhile, '' where the stage's own words name the lit place. */
  ask(key,{signal,pick,look:where,each=false,shut=false,name='',tag='다시 보기',sign='',line=LOOK_FIRST,seen=el=>el,opened=()=>{}}){
   const looks=[...host.querySelectorAll(where)],locks=kept.get(record())||new Map();kept.set(record(),locks);
   if(!locks.has(key))locks.set(key,{looked:false,lock:createChoiceLock({pick:['pick'],look:['look'],all:each?looks.map((_,i)=>i):null})});
   const entry=locks.get(key);now={entry,key,signal,pick,looks,each,name,tag,sign,line,seen,opened,looking:false};
   if(shut&&!entry.looked)entry.lock.press('pick',{missed:true});
   if(entry.lock.locked&&!lit().length){locks.delete(key);now=null;return;}
   looks.forEach((el,i)=>{if(el.matches('button'))el.addEventListener('click',()=>look(i),{signal});});
   globalThis.addEventListener?.('resize',()=>{setTimeout(tuck,200);setTimeout(tuck,1200);},{signal}); // some evidence is placed a frame after the screen has turned, and a drone flies there
   paint();if(resting())setTimeout(tuck,600); // drawn closed: once the board and the evidence have come to rest
  },
  leave(){now=null;},
  /** A wrong answer; it counts only for the question on the screen. The guide line follows with the stage's own say() or draw(), after its
   *  show: while a plank falls or a scale tips nothing is lit yet. The tag is placed once more when a drone has flown home. */
  miss(key){if(!now||!key.startsWith(now.key))return;now.entry.lock.press('pick',{missed:true});paint();setTimeout(tuck,1200);},
  get resting(){return resting();},
  get looked(){return !!now?.entry.looked;},
  /** What the guide line says while the answers rest. The hint is about choosing, so it waits until they open again. */
  get first(){return resting()?now.line&&(now.looking?LOOK_HERE:now.line):'';},
  /** Asked by every answer: true while the answers rest. The press then points at the evidence, and a keyboard press goes there. */
  rests(){
   if(!resting())return false;
   const on=lit(),e=globalThis.event;if(!on.length||on.some(el=>el.contains(e?.target)))return true;
   on.forEach(el=>nod(now.sign?el.querySelector(now.sign):buttonOf(el),1.07,420,now.signal));effect('hint');announce(LOOK_FIRST);
   if(byKey()){const from=document.activeElement;if(!from?.closest('.activity-next'))now.from=from;buttonOf(on[0]).focus({preventScroll:true});}
   return true;
  },
 };
}

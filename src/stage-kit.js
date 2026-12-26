import {SHEETS} from './stage-sheets.js';
import {SLIDE,dropClick} from './tap.js';

/** Shared parts of the ten illustrated stages: sprites, the stage frame, dragging, steering and short shows.
 *  Pictures come from sprite sheets (scripts/build-stage-art.py); CSS only places, moves and lights them. */
export const picture=name=>`/assets/stages/${name}.webp`;
export function cellAt(sheet,pose){
 const s=SHEETS[sheet],i=s?s.poses.indexOf(pose):-1;if(i<0)throw new RangeError(`Unknown picture ${sheet}/${pose}`);
 return `${s.cols>1?i%s.cols/(s.cols-1)*100:0}% ${s.rows>1?Math.floor(i/s.cols)/(s.rows-1)*100:0}%`;
}
// Two poses make a two-frame cycle (running, hovering, hammering).
const posing=(sheet,pose)=>{const [a,b]=[].concat(pose);return `--at:${cellAt(sheet,a)}${b?`;--at2:${cellAt(sheet,b)}`:''}`;};
export function sprite(sheet,pose,cls='',style=''){
 const s=SHEETS[sheet];
 return `<i class="sp${Array.isArray(pose)?' cycle':''} ${cls}" data-sheet="${sheet}" style="--sheet:url(${picture(sheet)});--cols:${s?.cols};--rows:${s?.rows};--ratio:${s?.ratio};${posing(sheet,pose)};${style}" aria-hidden="true"></i>`;
}
export function setPose(el,pose){
 if(!el)return;const [a,b]=[].concat(pose),sheet=el.dataset.sheet;
 el.style.setProperty('--at',cellAt(sheet,a));el.classList.toggle('cycle',!!b);if(b)el.style.setProperty('--at2',cellAt(sheet,b));
}
export const boardOf=(kind,html,cls='')=>`<div class="st-board board-${kind} ${cls}" style="--board:url(${picture('board-'+kind)})">${html}</div>`;
/** art: a backdrop of assets/stages, or src for any other picture. scene pieces sit in % of the 16:9 picture. */
export const stage=({art,src=picture('bg-'+art),board='',scene='',tray='',front='',cls=''})=>`<div class="stage ${cls}" style="--art:url(${src})"><div class="st-art">${scene}</div>${board}${tray?`<div class="st-tray">${tray}</div>`:''}${front}</div>`;

export const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const wait=(ms,signal)=>new Promise(done=>{const id=setTimeout(done,still()?0:ms);signal?.addEventListener('abort',()=>{clearTimeout(id);done();},{once:true});});
/** Plays a short movement and resolves when it is over. Reduced motion skips it; leaving the screen ends it. */
export async function play(el,frames,options,signal){
 if(!el||still()||signal?.aborted)return;
 const run=el.animate(frames,{fill:'forwards',easing:'ease-in-out',...(typeof options==='number'?{duration:options}:options)});
 signal?.addEventListener('abort',()=>run.cancel(),{once:true});await run.finished.catch(()=>{});
}
/** One animation loop that dies with the screen and rests while the tab is hidden. */
export function loop(signal,step){
 let last=performance.now(),id=requestAnimationFrame(function tick(now){
  if(signal.aborted)return;const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(!document.hidden)step(dt,now/1000);id=requestAnimationFrame(tick);
 });
 signal.addEventListener('abort',()=>cancelAnimationFrame(id),{once:true});
}

/** A picture travels in an arc from one element to another inside root and is gone: smoke to the sky, a star to a chart. */
export async function fly(root,html,from,to,{duration=600,delay=0,arc=60,scale=.5}={},signal){
 if(!from||!to||still()||signal?.aborted)return;
 const r=root.getBoundingClientRect(),a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),dx=b.x-a.x+(b.width-a.width)/2,dy=b.y-a.y+(b.height-a.height)/2,el=document.createElement('span');
 el.className='st-fly';el.style.left=a.x-r.x+a.width/2+'px';el.style.top=a.y-r.y+a.height/2+'px';el.innerHTML=html;root.append(el);
 await play(el,[{translate:'-50% -50%',scale:1},{translate:`calc(-50% + ${dx/2}px) calc(-50% + ${dy/2-arc}px)`,scale:1.1},{translate:`calc(-50% + ${dx}px) calc(-50% + ${dy}px)`,scale}],{duration,delay},signal);el.remove();
}
// Answers that come up where a finger has just been tapping must not be hit by the same quick taps. Kept outside the
// stages because every redraw builds the screen again.
let answersAt=-1e9;
export const answersShown=()=>{answersAt=performance.now();};
// A tap counts by the moment it was made: on a slow tablet the queued extra taps are handled only after the redraw.
export const tooSoon=(ms=600)=>Math.min(globalThis.event?.timeStamp??Infinity,performance.now())-answersAt<ms;

export const inside=(r,p,margin=0)=>p.x>=r.x-margin&&p.x<=r.x+r.w+margin&&p.y>=r.y-margin&&p.y<=r.y+r.h+margin;
export function nearest(rects,p,margin=14){
 let best=-1,near=Infinity;rects.forEach((r,i)=>{if(!inside(r,p,margin))return;const d=Math.hypot(p.x-r.x-r.w/2,p.y-r.y-r.h/2);if(d<near){near=d;best=i;}});return best;
}
const rectOf=el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};};
/** The picture itself follows the finger. A tap, Enter or Space still presses it as a button (the caller's click handler).
 *  One piece at a time, and it goes with the leading finger: a palm that lies on another piece neither takes one along nor holds the finger up.
 *  drop(item,zone) runs on a valid drop; anywhere else the piece glides home. lift(item,press) gets where it was pressed. */
export function bindDrag(root,{signal,items,zones,drop,lift=()=>{},home=()=>{}}){
 const held=new Map(),leads=leadingFinger(root,signal);let d=null;
 const finish=()=>{if(!d)return;const {el,places,id}=d;d=null;places.forEach(z=>z.classList.remove('st-open','st-over'));root.classList.remove('st-holding');el.classList.remove('st-held');try{root.releasePointerCapture(id);}catch{}};
 const glide=el=>{const from=el.style.translate;el.style.translate='';if(from&&!still())el.animate([{translate:from},{translate:'0 0'}],{duration:220,easing:'ease-out'});};
 const free=(el,anew)=>{if(!d||d.el===el&&!anew)return;const o=d.el;finish();glide(o);}; // a palm had slid away with a piece of its own, or a let-go never came
 root.addEventListener('pointerdown',e=>{const el=e.target.closest(items);if(!el||!root.contains(el)||el.disabled||e.button)return;held.set(e.pointerId,{el,id:e.pointerId,x:e.clientX,y:e.clientY,far:0});if(leads(e))free(el,e.isPrimary);},{signal});
 root.addEventListener('pointermove',e=>{
  const p=held.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.far=Math.max(p.far,Math.hypot(dx,dy));
  if(p!==d&&(p.far<=SLIDE||d?.far>FAR)||!leads(e))return; // a piece that has come this far stays with its finger
  if(p!==d){free(p.el);if(p.el.closest('[aria-disabled=true]')){held.delete(p.id);p.el.click();return;} // after a miss it rests: pulling at it is a press, which points at the evidence
   finish();d=p;d.places=[...root.querySelectorAll(typeof zones==='function'?zones(d.el):zones)].filter(z=>!z.disabled);d.rects=d.places.map(rectOf);d.places.forEach(z=>z.classList.add('st-open'));root.setPointerCapture(d.id);root.classList.add('st-holding');d.el.classList.add('st-held');lift(d.el,d);}
  e.preventDefault();d.el.style.translate=`${dx}px ${dy}px`;d.at=nearest(d.rects,{x:e.clientX,y:e.clientY});d.places.forEach((z,i)=>z.classList.toggle('st-over',i===d.at));
 },{signal,passive:false});
 // Once a piece is let go after its way, whatever else lies on the glass has to press anew.
 const letGo=(e,fn)=>{const p=held.get(e.pointerId);if(!p)return;held.delete(e.pointerId);if(p!==d)return;finish();if(p.far>FAR)held.clear();fn(p);};
 const cancel=e=>letGo(e,({el})=>{glide(el);home(el);});
 root.addEventListener('pointerup',e=>letGo(e,({el,places,at})=>{if(at>=0){el.style.translate='';drop(el,places[at]);}else{glide(el);home(el);}dropClick(e);}),{signal});
 root.addEventListener('pointercancel',cancel,{signal});root.addEventListener('lostpointercapture',e=>{if(e.pointerId===d?.id&&e.target===root)cancel(e);},{signal});
 signal.addEventListener('abort',finish,{once:true});
}
/** Which finger leads while a palm lies on the glass too: the first one down, unless a press comes clearly above it (the fingertip over its own palm),
 *  it lies at the side (the thumb that holds the tablet, whose press takes nothing over), a pen comes down or another one goes 80px farther.
 *  Once the leading finger has gone that far no press takes over.
 *  leads(event) tells it for each press and move; leave() runs when the leading finger is gone. What still lies there then was the palm:
 *  it leads only if it goes as far too, and gives way to the next press. */
const FAR=80;
export function leadingFinger(area,signal,leave=()=>{}){
 const down=new Map(),anew=o=>{o.from=o.now;o.far=0;},side=({x})=>{const r=area.getBoundingClientRect();return Math.abs(x-r.left-r.width/2)>r.width*.45;};let lead=null;
 for(const type of ['pointerup','pointercancel'])area.addEventListener(type,e=>{down.delete(e.pointerId);if(e.pointerId!==lead)return;lead=null;down.forEach(o=>{anew(o);o.rest=true;});leave();},{signal});
 return e=>{
  const now={x:e.clientX,y:e.clientY},press=e.type==='pointerdown';
  if(press){if(e.isPrimary)down.forEach((o,id)=>{if(o.type===e.pointerType)down.delete(id);});down.set(e.pointerId,{from:now,far:0,type:e.pointerType});} // the first touch (or pen) on the glass: whatever was not seen to let go is gone
  const p=down.get(e.pointerId),l=down.get(lead);if(!p)return false;
  p.now=now;p.far=Math.max(p.far,Math.hypot(now.x-p.from.x,now.y-p.from.y));
  if(l?l!==p&&(press?l.rest||p.type==='pen'||l.far<FAR&&!side(now)&&(side(l.now)||now.y<l.now.y-40):p.far>l.far+FAR):press||p.far>FAR){if(l)anew(l);lead=e.pointerId;}
  return e.pointerId===lead;
 };
}
/** Hold and move anywhere on the area: at({x,y}) gets the finger's place as 0..1 of the area; let go calls leave(). */
export function bindSteer(area,{signal,at,leave,skip='button,a,input,select,label'}){
 const leads=leadingFinger(area,signal,leave),tell=e=>{const r=area.getBoundingClientRect();at({x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))});};
 area.addEventListener('pointerdown',e=>{if(e.button||e.target.closest(skip))return;try{area.setPointerCapture(e.pointerId);}catch{}if(leads(e))tell(e);},{signal});
 area.addEventListener('pointermove',e=>{if(leads(e))tell(e);},{signal});
}
/** Words joined by a middle dot (전기·연료·물건·숲을) stay on one line. */
export const keepDots=html=>html.replace(/\S+·\S+/g,'<span class="st-keep">$&</span>');
/** The prediction before a stage is marked on a picture. mark(set) wires that picture and calls set(0..2) for the answer the
 *  mark stands for, set() while it stands for none. Any answer is fine and is said back after the evidence. */
export function guessScreen({host,frame,on,b,rec,commit,effect,draw,announce},g,{board,cls,mark,...look}){
 let guess;
 frame('먼저 예상해요',g.question,stage({...look,cls,board:boardOf(board,`<h2>${keepDots(g.question)}</h2><p>${g.how}</p>`)}),'먼저 예상',b('이렇게 예상해요 →','primary guess-done',true));
 mark(n=>{guess=n;host.querySelector('.guess-done').disabled=n===undefined;});
 on('.guess-done','click',()=>{answersShown();rec.guess=guess;rec.feedback='';commit();effect('connect');draw();announce('예상을 표시했어요. 이제 직접 확인해 봐요.');});
}

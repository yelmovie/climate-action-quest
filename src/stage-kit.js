import {SHEETS} from './stage-sheets.js';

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
// A finger that has just dragged also fires a click where it lets go: that click is not a second answer.
let draggedAt=-1e9;
/** The picture itself follows the finger. A tap, Enter or Space still presses it as a button (the caller's click handler).
 *  drop(item,zone) runs on a valid drop; anywhere else the piece glides home. */
export function bindDrag(root,{signal,items,zones,drop,lift=()=>{},home=()=>{}}){
 let d=null;
 const finish=()=>{if(!d)return;const {el,places}=d;places?.forEach(z=>z.classList.remove('st-open','st-over'));root.classList.remove('st-holding');el.classList.remove('st-held');try{root.releasePointerCapture(d.id);}catch{}d=null;};
 const back=el=>{const from=el.style.translate;el.style.translate='';if(from&&!still())el.animate([{translate:from},{translate:'0 0'}],{duration:220,easing:'ease-out'});home(el);};
 root.addEventListener('pointerdown',e=>{const el=e.target.closest(items);if(!el||!root.contains(el)||el.disabled||e.button||!e.isPrimary)return;d={el,id:e.pointerId,x:e.clientX,y:e.clientY};},{signal});
 root.addEventListener('pointermove',e=>{
  if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.places){if(Math.hypot(dx,dy)<8)return;if(d.el.closest('[aria-disabled=true]')){const {el}=d;d=null;el.click();return;} // after a miss it rests: pulling at it is a press, which points at the evidence
   d.places=[...root.querySelectorAll(typeof zones==='function'?zones(d.el):zones)].filter(z=>!z.disabled);d.rects=d.places.map(rectOf);d.places.forEach(z=>z.classList.add('st-open'));root.setPointerCapture(d.id);root.classList.add('st-holding');d.el.classList.add('st-held');lift(d.el);}
  e.preventDefault();d.el.style.translate=`${dx}px ${dy}px`;d.at=nearest(d.rects,{x:e.clientX,y:e.clientY});d.places.forEach((z,i)=>z.classList.toggle('st-over',i===d.at));
 },{signal,passive:false});
 root.addEventListener('pointerup',e=>{
  if(!d||d.id!==e.pointerId)return;const {el,places,at}=d;finish();if(!places)return;
  draggedAt=performance.now();if(at>=0){el.style.translate='';drop(el,places[at]);}else back(el);
 },{signal});
 const cancel=()=>{if(!d)return;const {el}=d;finish();back(el);};
 root.addEventListener('pointercancel',cancel,{signal});root.addEventListener('lostpointercapture',e=>{if(e.target===root)cancel();},{signal});
 root.addEventListener('click',e=>{if(e.isTrusted&&e.detail>0&&performance.now()-draggedAt<120){e.preventDefault();e.stopImmediatePropagation();}},{signal,capture:true});
 signal.addEventListener('abort',finish,{once:true});
}
/** Hold and move anywhere on the area: at({x,y}) gets the finger's place as 0..1 of the area; let go calls leave(). */
export function bindSteer(area,{signal,at,leave=()=>{},skip='button,a,input,select,label'}){
 let id=null;const tell=e=>{const r=area.getBoundingClientRect();at({x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))});};
 area.addEventListener('pointerdown',e=>{if(e.button||!e.isPrimary||e.target.closest(skip))return;id=e.pointerId;try{area.setPointerCapture(id);}catch{}tell(e);},{signal});
 area.addEventListener('pointermove',e=>{if(e.pointerId===id)tell(e);},{signal});
 for(const type of ['pointerup','pointercancel'])area.addEventListener(type,e=>{if(e.pointerId!==id)return;id=null;leave();},{signal});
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

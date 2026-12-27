import {evidenceSites,observedSites,evidenceContrast} from './activity-data.js';
import {contrastHints} from './activity-rules.js';
import {arr,bounded,escapeText} from './activity-core.js';
import {pictureChart,pictureKind,kindWords,spoken,groupNames} from './record-pictures.js';
import {sprite,setPose,picture,boardOf,stage,bindDrag,leadingFinger,loop,play,fly,wait,still,inside,answersShown,tooSoon} from './stage-kit.js';

/** Activity 2: the owl detective's desk at night. A magpie brings a record and a sentence about it. First one place on the
 *  record gets a red pencil loop, then the sentence gets a stamp: may it be written from this record alone? */
const TOTAL=observedSites.length,SUMMARY='오랜 기록과 하루 날씨를 구별하며 네 가지 말을 살펴봤어요.';
const NOTE='기록은 모두 이 게임을 위해 만든 가상 자료예요. 그림 하나나 눈금 하나가 1단계예요.';
// Every record comes to the desk its own way: from = where the paper flies in, card = what the sentence is written on,
// trick = what is special while searching (suns are counted, frost melts under the pencil, a bell calls the second page, a line marks the water).
export const RECORDS={
 summer:{ask:'더운 날이 가장 많은 해는 언제예요?',span:'8년 치',trick:'count',card:'slip',from:'120% -50%',more:'해가 더 높이 쌓인 칸을 찾아봐요.',half:'어느 쪽에 해가 더 높이 쌓였나요?',last:'해가 가장 높이 쌓인 칸은 어디인가요?',found:n=>`${n}에 더운 날이 가장 많았어요.`},
 snow:{ask:'눈이 쌓인 때는 언제예요?',span:'이틀 치',trick:'frost',card:'post',from:'-125% 10%',more:'하얀 눈이 쌓인 칸을 찾아봐요.',half:'눈이 쌓인 칸은 어느 쪽에 있나요?',last:'눈이 쌓인 칸은 어디인가요?',found:n=>`눈은 ${n}에만 쌓였어요.`},
 cold:{ask:'가장 추웠던 날은 언제예요?',span:'8일 치',trick:'bell',card:'slip',from:'0% 125%',low:true,more:'빨간 줄이 더 낮은 칸을 찾아봐요.',half:'빨간 줄이 더 낮은 칸은 어느 쪽에 있나요?',last:'빨간 줄이 가장 낮은 칸은 어디인가요?',found:n=>`${n}이 가장 추웠어요.`},
 sea:{ask:'바닷물이 가장 높은 해는 언제예요?',span:'8년 치',trick:'level',card:'post',from:'0% -140%',more:'물이 더 높이 올라온 칸을 찾아봐요.',half:'어느 쪽 물이 더 높나요?',last:'물이 가장 높이 올라온 칸은 어디인가요?',found:n=>`${n}에 바닷물이 가장 높았어요.`}
};
const values=site=>[...site.past,...site.now],place=(site,i)=>spoken(site,i>3,i%4);
export function findAnswers(site){const all=values(site),best=Math[RECORDS[site.id].low?'min':'max'](...all);return all.flatMap((v,i)=>v===best?[i]:[]);}
export const foundLine=site=>RECORDS[site.id].found(findAnswers(site).map(i=>place(site,i)).join('과 '));
// Three wrong looks: what this place shows, then half against half, then only the right half.
export function findHints(site,i){
 const r=RECORDS[site.id],[[past],[now]]=groupNames(site);
 return [`${place(site,i)}은 ${kindWords[pictureKind(site)](values(site)[i])}예요. ${r.more}`,`${past} 네 칸과 ${now} 네 칸을 견줘요. ${r.half}`,`${now} 네 칸만 봐요. ${r.last}`];
}
export const stampHints=site=>['그림 아래에 적힌 글자를 봐요. 몇 년인지가 적혀 있나요, 하루의 때나 요일이 적혀 있나요?',`이 기록은 ${RECORDS[site.id].span} 기록이에요. 쪽지의 말은 하루나 며칠의 이야기인가요, 아주 긴 시간의 이야기인가요?`,'하루나 며칠의 기록으로는 그때의 날씨만 말할 수 있어요. 오랫동안 달라진 일을 말하려면 여러 해의 기록이 있어야 해요. 이 기록은 어느 쪽인가요?'];
/** Where a save opens. rec.found is newer than the rest: a record answered before it existed stays answered. */
export const stepOf=rec=>rec.round>=TOTAL?(rec.workComplete?'done':'contrast'):rec.checked?'why':rec.found?'say':'find';

const owl=pose=>`<span class="st-guest s2-owl">${sprite('owl',pose)}</span>`,magpie=pose=>`<span class="st-guest s2-magpie">${sprite('owl',pose)}</span>`;
const mark=(i,cls='')=>sprite('desk',i?'mark-more':'mark-yes','s2-mark '+cls),stampOf=i=>sprite('desk',i?'stamp-more':'stamp-yes');
const PENCIL=`<svg class="s2-ink" aria-hidden="true"><path/></svg><i class="s2-pencil" style="background-image:url(${picture('one-pencil')})" aria-hidden="true"></i>`,RING=`<i class="s2-ring" style="background-image:url(${picture('one-ring')})" aria-hidden="true"></i>`;
const shake=el=>{el.classList.remove('try-again');void el.offsetWidth;el.classList.add('try-again');};
const spring='cubic-bezier(.2,1.2,.4,1)';
// What was answered a moment ago and where it lay: the answer is saved and drawn at once, and the new drawing starts its show there.
let fresh='',before=null;

/** The places a drawn loop means: those whose middle it goes round, else the one it was drawn in. */
export function circled(points,boxes){
 const round=p=>points.reduce((odd,a,i)=>{const b=points[(i+1)%points.length];return (a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x?!odd:odd;},false);
 const held=boxes.flatMap((b,i)=>round({x:b.x+b.w/2,y:b.y+b.h/2})?[i]:[]);if(held.length)return held;
 const middle=k=>{const all=points.map(p=>p[k]);return (Math.min(...all)+Math.max(...all))/2;},i=boxes.findIndex(b=>inside(b,{x:middle('x'),y:middle('y')}));
 return i<0?[]:[i];
}
/** The red pencil follows the mouse, a finger and the focused place, and draws while it is down. pick(elements) gets what the
 *  loop goes round; a tap or Enter means the place itself. over(el) tells which place the pencil is on.
 *  Every finger draws its own line and the pencil goes with the one that moves, so a palm on the paper neither stops nor cuts a loop. */
function pencilOn({root,signal,area,targets,pick,over=()=>{}}){
 const pencil=root.querySelector('.s2-pencil'),line=root.querySelector('.s2-ink > path'),cells=[...area.querySelectorAll(targets)],lines=new Map(),leads=leadingFinger(root,signal);let points=null,goal=null,lastTouch=null,at=null,drawn=-1e9,near=null,clock=0;
 const box=el=>{const r=el.getBoundingClientRect(),o=root.getBoundingClientRect();return {x:r.left-o.left,y:r.top-o.top,w:r.width,h:r.height};},here=e=>{const o=root.getBoundingClientRect();return {x:e.clientX-o.left,y:e.clientY-o.top};};
 const ink=()=>line.setAttribute('d',points?'M'+points.map(p=>`${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L'):'');
 root.addEventListener('pointerdown',e=>{if(e.button||!area.contains(e.target))return;const own=[here(e)];lines.set(e.pointerId,own);if(!leads(e))return;goal=own[0];points=own;line.getAnimations().forEach(a=>a.cancel());ink();},{signal});
 root.addEventListener('pointermove',e=>{
  const own=lines.get(e.pointerId),now=here(e);if(e.pointerType==='mouse'){goal=now;if(!e.buttons){points=null;return;}}
  if(!own)return;const far=Math.hypot(now.x-own.at(-1).x,now.y-own.at(-1).y)>4;if(far)own.push(now);
  if(leads(e)){goal=now;if(far||points!==own){points=own;ink();}}
 },{signal});
 const lift=e=>{
  const own=lines.get(e.pointerId);lines.delete(e.pointerId);if(!points||own!==points)return;const loop=points,long=loop.reduce((n,p,i)=>i?n+Math.hypot(p.x-loop[i-1].x,p.y-loop[i-1].y):0,0);points=null;
  // Keep the comparison mark, but put the pencil back beside the page when the finger lifts.
  // A cancelled stroke has no place to mark. A resting mouse still points at the paper.
  if(e.pointerType!=='mouse'||e.type==='pointercancel'){
   lastTouch=e.type==='pointerup'?goal:null;goal=null;at=null;
  }
  if(e.type!=='pointerup'||long<40){ink();return;} // a tap: the click below answers
  drawn=performance.now();play(line,[{opacity:1},{opacity:1,offset:.4},{opacity:0}],700,signal).then(()=>{if(!points)ink();});
  const found=circled(loop,cells.map(box));if(found.length)pick(found.map(i=>cells[i]));
 };
 for(const type of ['pointerup','pointercancel'])root.addEventListener(type,lift,{signal});
 root.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!points){goal=lastTouch=at=null;}},{signal});
 area.addEventListener('click',e=>{const el=e.target.closest(targets);if(el&&!(e.detail&&performance.now()-drawn<350))pick([el]);},{signal});
 area.addEventListener('focusin',e=>{const el=e.target.closest(targets);if(el?.matches(':focus-visible')){const b=box(el);goal={x:b.x+b.w/2,y:b.y+b.h*.56};}},{signal});
 area.addEventListener('keydown',e=>{const step={ArrowLeft:-1,ArrowRight:1}[e.key],i=step?cells.indexOf(document.activeElement):-1;if(i<0)return;e.preventDefault();cells[(i+step+cells.length)%cells.length].focus();},{signal});
 loop(signal,dt=>{
  clock+=dt;const a=box(area);
  // Untouched, it draws loops in the air beside the paper (upright: below it): that shows the hand what to do and hides no record.
  const n=pencil.offsetWidth,w=root.clientWidth,beside=w-a.x-a.w>n*.6,g=goal||{x:(beside?Math.min(a.x+a.w+n*.1,w-n*.92):a.x+a.w*.42)+Math.cos(clock*2.6)*n*.08,y:(beside?a.y+a.h*.56:Math.min(a.y+a.h+n*1.05,root.clientHeight-n*.2))+Math.sin(clock*2.6)*n*.16},k=at&&!points&&!still()?1-Math.exp(-dt*16):1;
  at=at?{x:at.x+(g.x-at.x)*k,y:at.y+(g.y-at.y)*k}:{...g};pencil.style.translate=`${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`;
  const probe=goal||lastTouch,el=probe?cells.find(c=>inside(box(c),probe)):null;if(el!==near){near?.classList.remove('s2-near');near=el;el?.classList.add('s2-near');over(el);}
 });
}

export function recordStage(ctx){
 const {host,commit,tier,gate,rests,say,effect,announce,on,frame,draw,finish,replay,b,signal}=ctx,rec=ctx.rec,just=fresh;fresh='';
 rec.round=bounded(rec.round,TOTAL);rec.answers=arr(rec.answers);
 const step=stepOf(rec);if(step==='done'){replay(SUMMARY);return;}
 const site=evidenceSites[observedSites[rec.round]],r=site&&RECORDS[site.id],side=rec.round%2?'s2-flip':'',progress=`판단 ${rec.round+1} / ${TOTAL}`;
 const $=selector=>host.querySelector(selector),pose=(who,name)=>setPose($(`.s2-${who} .sp`),name);
 const show=(title,cls,board,{front,tray='',how,progress,action,note=NOTE})=>{
  frame(title,how,stage({art:'desk',cls:'s2 '+cls,board:boardOf('paper',board),tray,front:`<span class="s2-files" style="--n:${rec.round}" aria-hidden="true">${Array.from({length:rec.round},(_,i)=>sprite('desk','folders','',`--i:${i}`)).join('')}</span>${front}`}),progress,action,note);
  if(!rec.feedback)$('.activity-feedback').textContent=how;
 };
 // A stamp comes down on a paper and leaves its mark; a mark that does not belong there fades again.
 const slam=(paper,i,stays)=>{
  paper.querySelectorAll('.s2-slam,.s2-fading').forEach(el=>el.remove());if(!stays)paper.insertAdjacentHTML('beforeend',mark(i,'s2-fading'));const ink=paper.querySelector(stays?'.s2-mark':'.s2-fading');
  if(!still())paper.insertAdjacentHTML('beforeend',`<span class="s2-slam" aria-hidden="true">${stampOf(i)}</span>`);const tool=paper.querySelector('.s2-slam');
  play(tool,[{translate:'0 -70%',scale:1.25,opacity:.4},{translate:'0 0',scale:1,opacity:1,offset:.28},{translate:'0 0',scale:1,opacity:1,offset:.5},{translate:'0 -60%',scale:1.1,opacity:0}],620,signal).then(()=>tool?.remove());
  play(paper,[{scale:1},{scale:.965,offset:.3},{scale:1.012,offset:.6},{scale:1}],{duration:460,delay:120},signal);
  play(ink,stays?[{opacity:0,scale:1.3},{opacity:1,scale:1}]:[{opacity:0,scale:1.3},{opacity:1,scale:1,offset:.1},{opacity:1,scale:1,offset:.6},{opacity:0,scale:1}],{duration:stays?160:1500,delay:170,fill:'both'},signal).then(()=>{if(!stays)ink.remove();});
 };
 const arrive=(el,from,options)=>play(el,[{translate:from,rotate:side?'-10deg':'10deg'},{translate:'0 0',rotate:'0deg'}],{duration:700,easing:spring,fill:'both',...options},signal);
 const glide=(el,delay)=>{const a=before,z=el.getBoundingClientRect();return play(el,[{translate:`${a.left-z.left}px ${a.top-z.top}px`,scale:`${a.width/z.width} ${a.height/z.height}`},{translate:'0 0',scale:'1 1'}],{duration:520,delay,fill:'both'},signal);};
 const filed=()=>{if(just==='filed')fly($('.stage'),sprite('desk','postcard'),{getBoundingClientRect:()=>before},$('.s2-files'),{duration:620,arc:90},signal);};
 ({find,say:judge,why:judge,contrast})[step]();

 function find(){
  const right=findAnswers(site),words=`<h2>${r.ask}</h2>`,how='찾은 칸에 빨간 색연필로 동그라미를 쳐요. 눌러도 돼요.';let open=r.trick!=='bell';
  show(r.ask,`s2-find s2-by-${r.trick} ${side} ${open?'':'s2-waiting'}`,open?words:'<h2>종을 울려 이번&nbsp;주 기록을 받아요</h2>',{how:open?how:'종을 누르면 까치가 이번\u00a0주 기록을 가져와요.',progress,action:b('다음 기록 →','primary check',true),
   front:owl('owl-peer')+magpie('magpie')+`<section class="s2-sheet" aria-label="까치가 가져온 기록">${pictureChart(site,{find:true})}${r.trick==='bell'?`<button type="button" class="s2-bell st-ready" data-bell data-quiet aria-label="종 울리기">${sprite('desk','bell')}</button>`:r.trick==='level'?'<i class="s2-line" aria-hidden="true"></i>':''}</section>`+PENCIL});
  const root=$('.stage'),sheet=$('.s2-sheet'),bird=$('.s2-magpie');
  const look=els=>{
   if(!open){ring();return;}if(rests())return;const places=els.map(el=>+el.dataset.find),wrong=places.find(i=>!right.includes(i));
   if(wrong!==undefined&&places.length>1){say('한 칸에만 동그라미를 쳐요.');return;}
   if(wrong!==undefined){shake(els[0]);pose('owl','owl-think');say(tier('find:'+rec.round,findHints(site,wrong)));return;}
   before=sheet.getBoundingClientRect();fresh='found';rec.found=true;rec.feedback=`찾았어요! ${foundLine(site)} 이제 쪽지에 도장을 찍어요.`;commit();effect('collect');draw();announce(rec.feedback);
  };
  pencilOn({root,signal,area:sheet,targets:'[data-find]',pick:look,over(el){
   if(el)pose('owl','owl-peer');
   // The frost of a place melts under the pencil. The water line runs across, so one height can be held against all the others.
   if(r.trick==='frost')el?.classList.add('s2-melted');
   if(r.trick==='level'){const line=$('.s2-line');line.classList.toggle('s2-on',!!el);if(el)line.style.translate=`0 ${el.querySelector('.pc-fill').getBoundingClientRect().top-sheet.getBoundingClientRect().top}px`;}
  }});
  gate('find:'+rec.round,{pick:'[data-find]',look:'.pc-group > h3',each:true,seen:el=>el.parentElement});
  filed();arrive(sheet,r.from,{delay:just==='filed'?260:0});play($('.s2-pencil'),[{opacity:0},{opacity:1}],{duration:220,delay:760,fill:'both'},signal);
  if(r.trick==='level')sheet.querySelectorAll('.pc-fill').forEach((el,i)=>play(el,[{scale:'1 0'},{scale:'1 1'}],{duration:520,delay:700+i*120,easing:'ease-out',fill:'both'},signal));
  if(open)play(bird,[{translate:side?'-70% 0':'70% 0'},{translate:'0 -14%',offset:.6},{translate:'0 0'}],{duration:620,delay:180,fill:'both'},signal);
  else{on('[data-bell]','click',ring);Promise.resolve().then(()=>{if(!signal.aborted)$('[data-bell]')?.focus({preventScroll:true});});wait(6000,signal).then(()=>{if(!signal.aborted)ring();});}
  // Nobody has to ring: after a while the magpie comes on its own.
  async function ring(){
   if(open)return;open=true;effect('connect');const bell=$('.s2-bell');
   await play(bell.firstElementChild,[{rotate:'0deg'},{rotate:'-13deg'},{rotate:'11deg'},{rotate:'-7deg'},{rotate:'0deg'}],440,signal);
   if(signal.aborted)return;root.classList.remove('s2-waiting');bell.remove();$('.st-board').innerHTML=words;if(!rec.feedback)$('.activity-feedback').textContent=how;announce(r.ask);
   play(bird,[{translate:'90% 0'},{translate:'30% -22%'},{translate:'0 0'}],{duration:560},signal);
   play($('.pc-now'),[{translate:'60% -70%',rotate:'14deg',opacity:0},{translate:'0 0',rotate:'0deg',opacity:1}],{duration:620,easing:spring},signal);
  }
 }

 function judge(){
  const solved=step==='why',right=site.climate?0:1,ask='이 기록만 보고 이렇게 써도 될까요?';
  show(solved?'까닭 읽기':ask,`s2-say ${side} ${solved?'s2-solved':''}`,`<h2>${!solved?ask:site.climate?'여러 해를 모은 <em>기후 자료</em>예요':'며칠만 적은 <em>날씨 자료</em>예요'}</h2>`,{how:'도장을 쪽지로 끌거나 눌러서 찍어요.',progress,action:b(rec.round<TOTAL-1?'다음 기록 →':'기록 나란히 보기 →','primary check',!solved),
   front:owl(solved?'owl-joy':'owl')+magpie(solved?'magpie-nod':'magpie-note')+`<section class="s2-sheet" aria-label="까치가 가져온 기록">${pictureChart(site)}<b class="s2-span st-label">${r.span} 기록</b></section><div class="s2-note s2-${r.card}">${r.card==='post'?sprite('desk','postcard'):''}<p>“${escapeText(site.judgment)}”</p>${solved?mark(right):''}</div>`,
   tray:solved?'':['네, 써도 돼요','아직 쓸 수 없어요'].map((text,i)=>`<button type="button" class="st-pick s2-stamp" data-answer="${i}">${stampOf(i)}<span class="st-label">${text}</span></button>`).join('')});
  const root=$('.stage'),sheet=$('.s2-sheet'),note=$('.s2-note'),cols=[...sheet.querySelectorAll('.pc-col')];
  findAnswers(site).forEach(i=>{cols[i].classList.add('s2-hit');cols[i].insertAdjacentHTML('beforeend',RING+sprite('gauges','star','s2-star'));});
  const stamp=i=>{
   if(solved||tooSoon()||rests())return;rec.selected=i;rec.checked=i===right;
   if(!rec.checked){pose('owl','owl-think');pose('magpie','magpie-puzzled');say(tier('judge:'+rec.round,stampHints(site)));slam(note,i);return;}
   before=sheet.getBoundingClientRect();fresh='stamped';rec.feedback=site.why;commit();effect('success');draw();announce(rec.feedback);
  };
  if(!solved)gate('judge:'+rec.round,{pick:'[data-answer]',look:'.s2-sheet',name:'기록'});
  on('[data-answer]','click',e=>stamp(+e.currentTarget.dataset.answer));
  bindDrag(root,{signal,items:'[data-answer]',zones:'.s2-note',drop:item=>stamp(+item.dataset.answer)});
  on('.check','click',()=>{
   if(!rec.checked)return;before=note.getBoundingClientRect();fresh='filed';
   rec.answers.push({site:site.id,climate:site.climate,reason:site.why});rec.round++;rec.selected=null;rec.checked=false;for(const key of ['found','spanOk','pair','pairOk','pairTries'])delete rec[key];
   rec.feedback='';commit();effect('place');draw();
  });
  if(just==='stamped'){slam(note,right,true);glide(sheet,420);play($('.s2-owl .sp'),[{translate:'0 0'},{translate:'0 -9%'},{translate:'0 0'},{translate:'0 -5%'},{translate:'0 0'}],{duration:760,delay:260},signal);}
  if(just==='found'){
   // The star goes up first; then the paper makes room for the magpie's note, and the stamps come last.
   answersShown();pose('owl','owl-joy');wait(1500,signal).then(()=>{if(!signal.aborted)pose('owl','owl');});
   sheet.querySelectorAll('.s2-star').forEach(el=>play(el,[{scale:0,rotate:'-90deg'},{scale:1.5,rotate:'8deg',offset:.6},{scale:1,rotate:'0deg'}],{duration:480,fill:'both'},signal));
   glide(sheet,560);arrive(note,side?'-130% -30%':'130% -30%',{delay:980});
   play($('.st-tray'),[{visibility:'hidden',opacity:0,translate:'0 50%'},{visibility:'visible',opacity:1,translate:'0 0'}],{duration:360,delay:1350,fill:'both'},signal).then(()=>{if(!signal.aborted&&document.activeElement===document.body)$('[data-answer]')?.focus({preventScroll:true});});
  }
 }

 // Two papers side by side, each one big button: the one that has to be looked at gets the red loop.
 function contrast(){
  if(!rec.contrast||typeof rec.contrast!=='object'){rec.contrast={order:Math.random()<.5?0:1,tries:0};commit();}
  const save=rec.contrast,cards=save.order?[...evidenceContrast.cards].reverse():evidenceContrast.cards,ask='어느 기록을 봐야 이 말을 할 수 있나요?',how='봐야 할 기록에 동그라미를 쳐요. 눌러도 돼요.',good='맞아요. 심한 추위 한 번은 며칠 동안의 날씨예요.';
  const papers=cards.map((card,i)=>`<section class="s2-sheet s2-card ${save.ok?(save.picked===i?'s2-right':'s2-rest'):''}" aria-label="${card.label}"><b class="s2-name">${card.label}</b><div class="s2-chart">${pictureChart(evidenceSites.find(s=>s.id===card.id))}</div><button type="button" class="s2-over" data-pick="side:${i}" aria-label="${card.label} 고르기" ${save.ok?'disabled':''}></button>${save.ok&&save.picked===i?RING:''}</section>`).join('');
  show(ask,`s2-two ${save.ok?'s2-solved':''}`,`<h2>${save.ok?'옛날과 견주려면 여러 해를 봐요':ask}</h2><p class="s2-claim">“${escapeText(evidenceContrast.claim)}”</p>`,{how,progress:'나란히 보기',action:b('판독 기록 제출','primary submit',!save.ok),note:'두 기록 모두 이 게임을 위해 만든 가상 자료예요. 그림의 높이는 진짜 온도나 날 수가 아니라 0부터 8까지의 상대 단계예요.',
   front:owl(save.ok?'owl-joy':'owl')+magpie(save.ok?'magpie-nod':'magpie')+`<div class="s2-pair contrast-grid">${papers}</div>`+(save.ok?'':PENCIL)});
  on('.submit','click',()=>{if(!save.ok)return;save.done=true;finish(SUMMARY);});
  if(save.ok)return;
  const root=$('.stage'),grid=$('.s2-pair'),sheets=[...grid.children];
  pencilOn({root,signal,area:grid,targets:'[data-pick]',pick(els){
   if(rests())return;if(els.length>1)return say('한 장에만 동그라미를 쳐요.');const i=+els[0].dataset.pick.split(':')[1];
   save.picked=i;save.tries++;save.ok=cards[i].supports;
   if(!save.ok){shake(els[0]);pose('owl','owl-think');pose('magpie','magpie-puzzled');say(tier('side',contrastHints()));return;}
   save.firstTry=save.tries===1;rec.feedback=good;commit();effect('success');draw();announce(good);
  }});
  gate('side',{pick:'[data-pick]',look:'.s2-name',each:true,seen:el=>el.parentElement});
  play($('.s2-pencil'),[{opacity:0},{opacity:1}],{duration:220,delay:760,fill:'both'},signal);
  filed();if(!rec.feedback)sheets.forEach((el,i)=>play(el,[{translate:i?'70% 90%':'-70% 90%',rotate:i?'12deg':'-12deg'},{translate:'0 0',rotate:'0deg'}],{duration:640,delay:i*140+(just?160:0),easing:spring,fill:'both'},signal));
 }
}

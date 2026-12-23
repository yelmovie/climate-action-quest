import {evidenceSites,observedSites,evidenceContrast,evidenceTransfer} from './activity-data.js';
import {contrastHints} from './activity-rules.js';
import {arr,bounded,escapeText} from './activity-core.js';
import {pictureChart,pictureKind,kindWords,spoken,groupNames} from './record-pictures.js';
import {sprite,setPose,boardOf,stage,bindDrag,loop,play,fly,wait,still,answersShown,tooSoon} from './stage-kit.js';

/** Activity 2: the owl detective's desk at night. A magpie brings a record and a sentence about it. First the lens finds one
 *  place on the record, then the sentence gets a stamp: may it be written from this record alone? */
const TOTAL=observedSites.length,SUMMARY='오랜 기록과 하루 날씨를 구별하며 네 가지 말을 살펴봤어요.';
const NOTE='기록은 모두 이 게임을 위해 만든 가상 자료예요. 그림 하나나 눈금 하나가 1단계예요.';
// Every record comes to the desk its own way: from = where the paper flies in, card = what the sentence is written on,
// trick = what is special while searching (suns are counted, frost hides the snow, a bell calls the second page, a line marks the water).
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
export const plusHints=()=>['두 기록 모두 여러 해의 기록이라 기간은 같아요. 이번에는 더운 날이 늘었는지 줄었는지 해 그림을 봐요.','한 기록은 늘기도 하고 줄기도 했어요. 다른 기록은 네 해가 모두 같은 쪽으로 달라졌어요.','1991년과 2021년처럼 두 해씩 짝지어 봐요. 요즘에 해가 더 많아진 짝이 몇 개인지 기록마다 세어 봐요.'];
/** Where a save opens. rec.found is newer than the rest: a record answered before it existed stays answered. */
export const stepOf=rec=>rec.round>=TOTAL?(rec.workComplete?'done':rec.contrast?.done?'plus':'contrast'):rec.checked?'why':rec.found?'say':'find';

const owl=pose=>`<span class="st-guest s2-owl">${sprite('owl',pose)}</span>`,magpie=pose=>`<span class="st-guest s2-magpie">${sprite('owl',pose)}</span>`;
const mark=(i,cls='')=>sprite('desk',i?'mark-more':'mark-yes','s2-mark '+cls),stampOf=i=>sprite('desk',i?'stamp-more':'stamp-yes');
const lensOf=html=>`<span class="s2-lens" aria-hidden="true"><span class="s2-glass"><span class="s2-copy">${html}</span></span>${sprite('desk','lens')}<b class="st-label"></b></span>`;
const shake=el=>{el.classList.remove('try-again');void el.offsetWidth;el.classList.add('try-again');};
const spring='cubic-bezier(.2,1.2,.4,1)';
// What was answered a moment ago and where it lay: the answer is saved and drawn at once, and the new drawing starts its show there.
let fresh='',before=null;

/** The lens shows a larger copy of what lies under it. It follows the mouse, a moving finger and the focused place;
 *  pick(el) runs for a tap, Enter, or the place under the glass when a moving finger lets go. */
function lensOn({root,signal,area,targets,pick,rest,over=()=>{}}){
 const lens=root.querySelector('.s2-lens'),copy=lens.querySelector('.s2-copy');let at=null,goal=null,press=null,dragged=-1e9,near=null,clock=0;
 const under=(x,y)=>{const el=document.elementFromPoint(x,y)?.closest(targets);return el&&area.contains(el)?el:null;},cells=[...area.querySelectorAll(targets)];
 // The finger holds the lens below the glass, so it never covers what it looks at.
 const aim=e=>{goal={x:e.clientX,y:e.clientY-(e.pointerType==='touch'?lens.offsetHeight*.3:0)};};
 const spot=(el,y)=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height*y};};
 root.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button)return;press={x:e.clientX,y:e.clientY};if(area.contains(e.target))aim(e);},{signal});
 root.addEventListener('pointermove',e=>{if(!e.isPrimary)return;if(!e.buttons)press=null;if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)press.far=true;if(e.pointerType==='mouse'||press)aim(e);},{signal});
 root.addEventListener('pointerup',e=>{const far=press?.far&&lens.offsetWidth;press=null;if(!far)return;dragged=performance.now();const el=under(goal.x,goal.y)||near;if(el)pick(el);},{signal});
 root.addEventListener('pointercancel',()=>{press=null;},{signal});
 area.addEventListener('click',e=>{const el=e.target.closest(targets);if(el&&!(e.detail&&performance.now()-dragged<350))pick(el);},{signal});
 area.addEventListener('focusin',e=>{const el=e.target.closest(targets);if(el?.matches(':focus-visible'))goal=spot(el,rest.y);},{signal});
 area.addEventListener('keydown',e=>{const step={ArrowLeft:-1,ArrowRight:1}[e.key],i=step?cells.indexOf(document.activeElement):-1;if(i<0)return;e.preventDefault();cells[(i+step+cells.length)%cells.length].focus();},{signal});
 loop(signal,dt=>{
  const r=root.getBoundingClientRect(),a=area.getBoundingClientRect(),half=lens.offsetWidth*.26;clock+=dt;
  // Untouched, it wanders between the first place and rest.to: that shows what a lens does, not where the answer is.
  let g=goal;if(!g){const from=spot(cells[0],rest.y),to=spot(cells[rest.to],rest.y),k=still()?0:rest.path(clock);g={x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k};}
  const x=Math.max(a.left+half*.4,Math.min(a.right-half*.4,g.x)),y=Math.max(a.top+half*.9,Math.min(a.bottom-half*.7,g.y)),k=at&&!still()?1-Math.exp(-dt*13):1;
  at=at?{x:at.x+(x-at.x)*k,y:at.y+(y-at.y)*k}:{x,y};
  copy.style.width=a.width+'px';copy.style.height=a.height+'px';
  for(const [name,v] of [['--x',at.x-r.left],['--y',at.y-r.top],['--ox',a.left-r.left],['--oy',a.top-r.top]])lens.style.setProperty(name,v.toFixed(1));
  const el=under(at.x,at.y);if(el!==near){near?.classList.remove('s2-near');near=el;el?.classList.add('s2-near');over(el,lens.lastElementChild);}
 });
}

export function recordStage(ctx){
 const {host,commit,tier,say,effect,announce,on,frame,draw,finish,replay,b,signal}=ctx,rec=ctx.rec,just=fresh;fresh='';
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
 ({find,say:judge,why:judge,contrast,plus})[step]();

 function find(){
  const right=findAnswers(site),words=`<h2>${r.ask}</h2>`,how='돋보기를 움직여 찾고, 그 칸을 눌러요.';let open=r.trick!=='bell';
  show(r.ask,`s2-find s2-by-${r.trick} ${side} ${open?'':'s2-waiting'}`,open?words:'<h2>종을 울려 이번&nbsp;주 기록을 받아요</h2>',{how:open?how:'종을 누르면 까치가 이번\u00a0주 기록을 가져와요.',progress,action:b('다음 기록 →','primary check',true),
   front:owl('owl-peer')+magpie('magpie')+`<section class="s2-sheet" aria-label="까치가 가져온 기록">${pictureChart(site,{find:true})}${r.trick==='bell'?`<button type="button" class="s2-bell st-ready" data-bell data-quiet aria-label="종 울리기">${sprite('desk','bell')}</button>`:r.trick==='level'?'<i class="s2-line" aria-hidden="true"></i>':''}</section>`+lensOf(`<div class="s2-sheet">${pictureChart(site)}</div>`)});
  const root=$('.stage'),sheet=$('.s2-sheet'),bird=$('.s2-magpie');
  const look=el=>{
   if(!open){ring();return;}const i=+el.dataset.find;
   if(!right.includes(i)){shake(el);pose('owl','owl-think');say(tier('find:'+rec.round,findHints(site,i)));return;}
   before=sheet.getBoundingClientRect();fresh='found';rec.found=true;rec.feedback=`찾았어요! ${foundLine(site)} 이제 쪽지에 도장을 찍어요.`;commit();effect('collect');draw();announce(rec.feedback);
  };
  lensOn({root,signal,area:sheet,targets:'[data-find]',pick:look,rest:{y:.56,to:2,path:t=>Math.min(1,t/2.6)},over(el,label){
   if(el)pose('owl','owl-peer');
   // Suns have no number on them and the snow lies under frost: the lens reads them out. The water line runs across, so one height can be held against all the others.
   const v=el?+el.style.getPropertyValue('--v'):-1;
   if(r.trick==='count'||r.trick==='frost')label.textContent=v<0?'':v?kindWords[pictureKind(site)](v):'눈이 없어요';
   if(r.trick==='level'){const line=$('.s2-line');line.classList.toggle('s2-on',!!el);if(el)line.style.translate=`0 ${el.querySelector('.pc-fill').getBoundingClientRect().top-sheet.getBoundingClientRect().top}px`;}
  }});
  filed();arrive(sheet,r.from,{delay:just==='filed'?260:0});play($('.s2-lens'),[{opacity:0},{opacity:1}],{duration:220,delay:760,fill:'both'},signal);
  if(r.trick==='level')sheet.querySelectorAll('.pc-fill').forEach((el,i)=>play(el,[{scale:'1 0'},{scale:'1 1'}],{duration:520,delay:700+i*120,easing:'ease-out',fill:'both'},signal));
  if(open)play(bird,[{translate:side?'-70% 0':'70% 0'},{translate:'0 -14%',offset:.6},{translate:'0 0'}],{duration:620,delay:180,fill:'both'},signal);
  else{on('[data-bell]','click',ring);Promise.resolve().then(()=>{if(!signal.aborted)$('[data-bell]')?.focus({preventScroll:true});});wait(6000,signal).then(()=>{if(!signal.aborted)ring();});}
  // Nobody has to ring: after a while the magpie comes on its own.
  async function ring(){
   if(open)return;open=true;effect('connect');const bell=$('.s2-bell');
   await play(bell.firstElementChild,[{rotate:'0deg'},{rotate:'-13deg'},{rotate:'11deg'},{rotate:'-7deg'},{rotate:'0deg'}],440,signal);
   if(signal.aborted)return;root.classList.remove('s2-waiting');bell.remove();$('.st-board').innerHTML=words;$('.activity-feedback').textContent=how;announce(r.ask);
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
  findAnswers(site).forEach(i=>{cols[i].classList.add('s2-hit');cols[i].insertAdjacentHTML('beforeend',sprite('gauges','star','s2-star'));});
  const stamp=i=>{
   if(solved||tooSoon())return;rec.selected=i;rec.checked=i===right;
   if(!rec.checked){pose('owl','owl-think');pose('magpie','magpie-puzzled');say(tier('judge:'+rec.round,stampHints(site)));slam(note,i);return;}
   before=sheet.getBoundingClientRect();fresh='stamped';rec.feedback=site.why;commit();effect('success');draw();announce(rec.feedback);
  };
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

 // Two papers side by side. Each is one big button; the one that fits gets the green mark.
 function pair({save,key,cards,names,hints,good,step,ask,done,claim,cls,how,action,tray='',lens=false}){
  const papers=live=>cards.map((card,i)=>`<section class="s2-sheet s2-card ${save.ok?(save.picked===i?'s2-right':'s2-rest'):''}" aria-label="${names[i]}"><b class="s2-name">${names[i]}</b><div class="s2-chart">${pictureChart(card.site||card)}</div>${live?`<button type="button" class="s2-over" data-pick="${key}:${i}" aria-label="${names[i]} 고르기" ${save.ok?'disabled':''}></button>${save.ok&&save.picked===i?mark(0):''}`:''}</section>`).join('');
  show(ask,`s2-two ${cls} ${save.ok?'s2-solved':''}`,`<h2>${save.ok?done:ask}</h2><p class="plus-claim">“${escapeText(claim)}”</p>`,{how,progress:step,action,tray:save.ok?'':tray,note:'두 기록 모두 이 게임을 위해 만든 가상 자료예요. 그림의 높이는 진짜 온도나 날 수가 아니라 0부터 8까지의 상대 단계예요.',
   front:owl(save.ok?'owl-joy':'owl')+magpie(save.ok?'magpie-nod':'magpie')+`<div class="plus-grid s2-pair ${key==='side'?'contrast-grid':''}">${papers(true)}</div>`+(lens&&!save.ok?lensOf(`<div class="s2-pair">${papers(false)}</div>`):'')});
  const root=$('.stage'),grid=$('.s2-pair'),sheets=[...grid.children];
  const choose=i=>{
   if(save.ok)return;save.picked=i;save.tries++;save.ok=cards[i]?.supports===true;
   if(!save.ok){shake(sheets[i].querySelector('.s2-over'));pose('owl','owl-think');pose('magpie','magpie-puzzled');say(tier(key==='side'?'side':'plus',hints));if(!lens)slam(sheets[i],0);return;}
   save.firstTry=save.tries===1;rec.feedback=good;commit();effect('success');fresh='paired';draw();announce(good);
  };
  if(!save.ok){
   if(lens){lensOn({root,signal,area:grid,targets:'[data-pick]',rest:{y:.6,to:1,path:t=>.5-.5*Math.cos(t*.8)},pick:el=>choose(+el.dataset.pick.split(':')[1])});play($('.s2-lens'),[{opacity:0},{opacity:1}],{duration:220,delay:760,fill:'both'},signal);}
   else{
    on('[data-pick]','click',e=>choose(+e.currentTarget.dataset.pick.split(':')[1]));on('[data-stamp]','click',()=>{$('.activity-feedback').textContent='도장을 찍을 기록을 눌러요.';});
    bindDrag(root,{signal,items:'[data-stamp]',zones:'.s2-card',drop:(_,paper)=>choose(sheets.indexOf(paper))});
   }
   filed();if(!rec.feedback)sheets.forEach((el,i)=>play(el,[{translate:i?'70% 90%':'-70% 90%',rotate:i?'12deg':'-12deg'},{translate:'0 0',rotate:'0deg'}],{duration:640,delay:i*140+(just?160:0),easing:spring,fill:'both'},signal));
  }
  if(just==='paired')slam(sheets[save.picked],0,true);
 }
 function contrast(){
  if(!rec.contrast||typeof rec.contrast!=='object'){rec.contrast={order:Math.random()<.5?0:1,tries:0};commit();}
  const save=rec.contrast,cards=(save.order?[...evidenceContrast.cards].reverse():evidenceContrast.cards).map(card=>({...card,site:evidenceSites.find(s=>s.id===card.id)}));
  pair({save,key:'side',cards,names:cards.map(c=>c.label),hints:contrastHints(),good:'맞아요. 심한 추위 한 번은 며칠 동안의 날씨예요.',step:'나란히 보기',ask:'어느 기록을 봐야 이 말을 할 수 있나요?',done:'옛날과 견주려면 여러 해를 봐요',claim:evidenceContrast.claim,cls:'s2-side',how:'두 기록을 살펴보고, 봐야 할 기록을 눌러요.',action:b('마지막 확인으로 →','primary check',!save.ok),lens:true});
  on('.check','click',()=>{if(!save.ok||save.done)return;save.done=true;rec.feedback='';commit();draw();});
 }
 function plus(){
  // Which card stands first is drawn once and saved, so a refresh shows the same two cards in the same places.
  if(!rec.plus||typeof rec.plus!=='object'){rec.plus={order:Math.random()<.5?0:1,tries:0};commit();}
  const save=rec.plus,cards=save.order?[...evidenceTransfer.cards].reverse():evidenceTransfer.cards;
  pair({save,key:'card',cards,names:['첫째 기록','둘째 기록'],hints:plusHints(),good:'맞아요. 다른 기록은 늘기도 하고 줄기도 해서 많아졌다고 말하기 어려워요.',step:'마지막 확인',ask:'이 말에 맞는 기록은 어느 것인가요?',done:'네 해가 모두 같은 쪽으로 달라졌어요',claim:evidenceTransfer.claim,cls:'s2-last',how:'맞는 기록을 눌러 초록 도장을 찍어요.',action:b('판독 기록 제출','primary submit',!save.ok),
   tray:`<button type="button" class="st-pick st-ready s2-stamp" data-stamp aria-label="초록 도장">${stampOf(0)}</button>`});
  on('.submit','click',()=>{if(save.ok)finish(SUMMARY);});
 }
}

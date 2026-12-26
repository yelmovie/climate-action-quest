import {effectChains,effectLabels,coastDistricts} from './activity-data.js';
import {sourceActivityRecord} from './activity-record.js';
import {arr,bounded,activityChoiceOrder} from './activity-core.js';
import {voiceLines} from './voice-lines.js';
import {sprite,setPose,boardOf,stage,bindDrag,play,wait,still} from './stage-kit.js';

/** Activity 6: the raccoon's little cinema. Three mixed-up films go into the projector in the order things happened, and the
 *  cinema then shows them in exactly that order, right or wrong, so the learner sees whether the story holds together. */
const SLOTS=[0,1,2];
/** Saved order → the film standing in each of the three places (null = empty). */
export const placesOf=order=>SLOTS.map(i=>{const film=arr(order)[i];return SLOTS.includes(film)&&order.indexOf(film)===i?film:null;});
export const packed=places=>places.slice(0,places.findLastIndex(film=>film!==null)+1);
/** A tap fills the first empty place; a drop on a filled place trades (from the strip) or sends the old film back down. */
export function putFilm(places,film,at=places.indexOf(null)){
 if(!SLOTS.includes(film)||!SLOTS.includes(at))return places;
 const next=[...places],from=places.indexOf(film);if(from>=0)next[from]=places[at];next[at]=film;return next;
}
export const takeFilm=(places,at)=>places.map((film,i)=>i===at?null:film);
export const firstWrong=places=>places.findIndex((film,i)=>film!==i);
export const keepRight=places=>places.map((film,i)=>i<firstWrong(places)?film:null);
export const theaterHints=wrong=>[voiceLines['retry-5'].text,`${wrong+1}번째 칸을 다시 봐요. 칸 이름 ‘${effectLabels[wrong]}’에 맞는 필름은 어느 것일까요?`,'맞게 끼운 칸은 두고, 틀린 칸부터 필름을 빼 두었어요. 앞 필름 때문에 생기는 일을 찾아 다시 끼워요.'];

// One programme, four shows: curtain and sign colour (CSS), stage props, how the films arrive, how pictures change, how the audience cheers.
// pan: the big screen shows half of each square picture, so the camera moves from the first height to the second (% of the picture).
export const FILMS=[
 {id:'road',enter:'roll',cut:'reel',cheer:'jump',props:[['tools','tide-pole'],['bridge','bell']],pan:[[14,34],[22,34],[26,12]]},
 {id:'wetland',enter:'hang',cut:'iris',cheer:'sway',props:[['lab','otter'],['bridge','leaf']],pan:[[12,34],[18,32],[22,30]]},
 {id:'heat',enter:'pop',cut:'wipe',cheer:'hop',props:[['weather','sun-hot'],['weather','sun-hot']],pan:[[2,42],[18,38],[14,30]]},
 {id:'drought',enter:'leaf',cut:'page',cheer:'wave',props:[['bridge','leaf'],['weather','cloud-sleep']],pan:[[10,32],[8,34],[14,32]]},
];
const CUTS={
 reel:[{translate:'0 100%'},{translate:'0 -4%',offset:.8},{translate:'0 0'}],
 iris:[{clipPath:'circle(0% at 50% 48%)'},{clipPath:'circle(75% at 50% 48%)'}],
 wipe:[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
 page:[{transform:'perspective(900px) rotateY(75deg)',transformOrigin:'0 50%',opacity:.3},{transform:'perspective(900px) rotateY(0deg)',transformOrigin:'0 50%',opacity:1}],
};
const ARROW='<svg class="s6-arrow" viewBox="0 0 60 60" aria-hidden="true"><path d="M5 21h26V7l25 23-25 23V39H5z"/></svg>';
// How the loose films lie: never in the right order, from the left or from the right (2026-12-26).
export const LAID=[3,1,5,6];
const SUMMARY='생활 영향 두 가지와 환경 영향 두 가지를 원인부터 결과까지 연결했어요.';

// Kept outside the stage because every redraw builds the screen again: the show about to run, the view the camera came from, the film already carried in.
let onAir=null,view='',served=-1,opener=null; // opener: the film that stood first in the last show

export function theaterStage(ctx){
 const {host,state,commit,tier,gate,rests,effect,on,frame,draw,replay,recordRound,b,signal}=ctx,rec=ctx.rec,total=effectChains.length;
 rec.round=bounded(rec.round,total);rec.chains=arr(rec.chains);
 if(rec.round>=total){replay(SUMMARY);return;}
 const item=effectChains[rec.round],film=FILMS[rec.round],labels=effectLabels.map(text=>text.split(' · '));
 const judge=full=>{
  const wrong=firstWrong(full);rec.checked=wrong<0;
  if(rec.checked){rec.feedback='이야기가 이어졌어요! 변화 때문에 영향이 생기고, 영향에 맞춰 대응해요.';return;}
  rec.feedback=tier('order:'+rec.round,theaterHints(wrong));if(rec.tries['order:'+rec.round]>=3)rec.order=packed(keepRight(full));
 };
 let places=placesOf(rec.order);
 if(!rec.checked&&firstWrong(places)<0){judge(places);commit();}
 const show=onAir;onAir=null;if(show)places=show;
 const now=show?'show':rec.checked?'end':'desk',from=view,fresh=served!==rec.round&&now==='desk';view=now;served=rec.round;

 const picture=n=>sprite('film-'+film.id,String(n)),reel=n=>`<span class="s6-frame">${picture(n)}</span><span class="s6-cap">${item.parts[n]}</span>`;
 const trial=arr(sourceActivityRecord(state.records[4]).trials).find(t=>arr(t.affected).some(id=>coastDistricts.find(d=>d.id===id)?.name===item.source));
 const scene=trial?`내 실험에서 수위 ${bounded(trial.level,4)}단계일 때 물이 닿은 곳이에요.`:coastDistricts.some(d=>d.name===item.source)?'바닷물이 높아졌을 때를 떠올려 봐요.':'이런 일이 생기면 어떻게 될지 떠올려 봐요.';
 const board=now==='end'?`<h2>${item.source} 이야기 완성!</h2>`:`<h2>${item.source} 이야기, 어떤 차례로 일어났을까요?</h2><p>${scene}</p>`;
 const look=now==='desk'&&!places.includes(null)&&(rec.tries?.['order:'+rec.round]||0)>1?firstWrong(places):-1;
 const strip=now==='end'?'':`<div class="s6-strip" role="group" aria-label="영사기에 끼운 차례"><i class="s6-gate" aria-hidden="true"></i>${places.map((n,i)=>`<button type="button" class="s6-slot ${n===null?'':'s6-full'} ${look===i?'s6-look':''}" data-remove="${i}" ${show?'disabled':''} aria-label="${i+1}번째 칸, ${labels[i][1]}: ${n===null?'비어 있어요':item.parts[n]+(show?'':' 누르면 빼요.')}"><b class="s6-plate"><i>${i+1}</i>${labels[i][1]}</b><span class="s6-window" data-n="${i+1}" data-name="${labels[i][1]}">${n===null?'':`<span class="s6-film">${reel(n)}</span>`}</span></button>`).join('')}</div>`;
 const told=places.map((n,i)=>n===null?'':`<p class="${look===i?'s6-look':''}"><i>${i+1}</i><b>${labels[i][1]}</b>${item.parts[n]}</p>`).join('');
 const tray=now==='desk'?`<div class="s6-told" aria-hidden="true">${told}</div>${film.enter==='hang'?'<i class="s6-rope" aria-hidden="true"></i>':''}${activityChoiceOrder(LAID[rec.round]).map((n,i)=>`<span class="s6-spot" style="--i:${i}">${places.includes(n)?'':`<button type="button" class="st-pick st-ready s6-can" data-part="${n}" style="--wait:${i*.3}s" aria-label="필름: ${item.parts[n]}"><span class="s6-film">${reel(n)}</span></button>`}</span>`).join('')}${opener===null||!rec.tries?.['order:'+rec.round]?'':`<button type="button" class="st-pick s6-can s6-again" aria-label="맨 앞에 놓은 장면 다시 보기: ${item.parts[opener]} 이 일이 가장 먼저 일어났을까요?"><span class="s6-film">${reel(opener)}</span><b class="st-label">이 일이 가장 먼저 일어났을까요?</b></button>`}`:'';
 const screen=now==='end'?`<div class="s6-screen"><ol class="s6-story">${item.parts.map((text,i)=>`<li style="--i:${i}"><b>${labels[i][0]}</b><span class="s6-frame">${picture(i)}</span><span>${text}</span></li>`).join(ARROW)}</ol>${[3,20,80,97].map((x,i)=>sprite('gauges','star','s6-star',`--x:${x}%;--i:${i}`)).join('')}</div>`:show?'<div class="s6-screen"></div>':'';
 const art=`<i class="s6-drape s6-left"></i><i class="s6-drape s6-right"></i>${film.props.map(([sheet,pose],i)=>`<span class="s6-prop ${i?'s6-right':'s6-left'}">${sprite(sheet,pose)}</span>`).join('')}<i class="s6-dim"></i>`;
 const front=`${screen}${show?'<i class="s6-beam" aria-hidden="true"></i>':''}${now==='end'?'':'<svg class="s6-lead" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="s6-tape" d="M100 0C52 0 4 30 0 100L16 100C22 74 56 64 100 64Z"/><path class="s6-holes" d="M100 5C56 6 10 34 3 100"/><path class="s6-holes" d="M100 59C54 59 20 70 13 100"/></svg>'}
  <div class="st-guest s6-ray">${sprite('raccoon',now==='end'?'clap':now==='show'?['hello','crank']:look>=0?'puzzled':'hello')}</div><div class="st-guest s6-crowd">${sprite('raccoon',now==='end'?'crowd-joy':now==='show'?'crowd-wow':places.includes(null)?'crowd':'crowd-puzzled')}</div>${strip}`;
 frame(`${item.source} 이야기, 어떤 차례로 일어났을까요?`,item.kind+' 영향',stage({art:'theater',cls:`s6 s6-${film.id} s6-${now} s6-by-${film.enter} s6-${film.cheer} ${fresh?'s6-in':''} ${from&&from!==now?'s6-from-'+from:''}`,board:show?'':boardOf('marquee',board),scene:art,tray,front}),`상영 ${rec.round+1} / ${total}편`,b(now==='end'?rec.round===total-1?'상영 마치기 →':'다음 필름 →':'세 장을 이어요','primary check',now!=='end'),'기후변화의 영향은 장소와 조건에 따라 달라요. 게임 속 사례가 모든 지역에서 같은 모습으로 나타나는 것은 아니에요.');
 if(show){roll();return;}

 // Every change of the strip ends here. The third film starts the show by itself; the answer is already kept by then.
 function settle(next){
  rec.order=packed(next);rec.checked=false;
  if(next.includes(null)){rec.feedback='';commit();draw();host.querySelector('[data-part]')?.focus({preventScroll:true});return;}
  judge(next);commit();onAir=next;opener=next[0];draw();
 }
 // After a wrong show the first scene is looked at once more, on its own, before the films can be moved again.
 if(now==='desk')gate('order:'+rec.round,{pick:'[data-part],[data-remove]',look:'.s6-again'});
 on('[data-part]','click',e=>{if(rec.checked||rests())return;const next=putFilm(places,+e.currentTarget.dataset.part);if(next===places)return;effect('connect');settle(next);});
 on('[data-remove]','click',e=>{const at=+e.currentTarget.dataset.remove;if(rec.checked||places[at]===null||rests())return;effect('tap');settle(takeFilm(places,at));});
 on('.check','click',()=>{if(!rec.checked)return;rec.chains.push({source:item.source,kind:item.kind,parts:[...item.parts]});rec.round++;rec.order=[];rec.checked=false;rec.feedback='';opener=null;recordRound(total,SUMMARY);});
 if(now==='desk')bindDrag(host.querySelector('.stage'),{signal,items:'[data-part],.s6-slot .s6-film',zones:el=>el.matches('[data-part]')?'[data-remove]':`[data-remove]:not([data-remove="${el.closest('[data-remove]').dataset.remove}"]),.st-tray`,drop(el,zone){
  const film=+(el.dataset.part??places[+el.closest('[data-remove]').dataset.remove]),at=zone.dataset.remove;
  effect('connect');settle(at===undefined?takeFilm(places,places.indexOf(film)):putFilm(places,film,+at));
 }});

 // The cinema plays the learner's own order. The verdict is spoken only after the last picture.
 async function roll(){
  const root=host.querySelector('.stage'),$=selector=>root.querySelector(selector),screen=$('.s6-screen'),right=rec.checked,verdict=rec.feedback;
  rec.feedback='';signal.addEventListener('abort',()=>{rec.feedback=verdict;},{once:true});
  host.querySelector('.activity-feedback').textContent='내가 놓은 차례대로 상영해요. 이야기가 이어지는지 봐요.';
  const project=(n,i)=>{screen.insertAdjacentHTML('beforeend',`<div class="s6-scene" style="--from:-${film.pan[n][0]}%;--to:-${film.pan[n][1]}%">${picture(n)}<p><i>${i+1}</i>${item.parts[n]}</p></div>`);return screen.lastElementChild;};
  await wait(0,signal);if(signal.aborted)return; // the redraw that started the show finishes first
  if(!still()){
   await play($('.s6-strip'),[{transform:'none'},{transform:'translate(3%,-3%)',offset:.2},{transform:'translate(-70%,60%) scale(.12)',opacity:.9,offset:.92},{transform:'translate(-74%,66%) scale(.08)',opacity:0}],{duration:750,delay:200},signal);
   for(const [i,n] of show.entries()){
    if(signal.aborted)return;const last=screen.lastElementChild,next=project(n,i);effect('place');await play(next,CUTS[film.cut],{duration:400,easing:'ease-out'},signal);last?.remove();await wait(1100,signal);
   }
   if(signal.aborted)return;
   root.classList.add(right?'s6-bravo':'s6-huh');setPose($('.s6-crowd .sp'),right?'crowd-joy':'crowd-puzzled');setPose($('.s6-ray .sp'),right?'clap':'puzzled');
   if(!right){ // the film runs backwards, back out of the projector
    await wait(500,signal);for(const n of [...show].reverse()){if(signal.aborted)return;const last=screen.lastElementChild;await play(project(n,show.indexOf(n)),[{translate:'0 -100%'},{translate:'0 0'}],{duration:170,easing:'linear'},signal);last?.remove();}
   }else await wait(500,signal);
   if(signal.aborted)return;
  }
  effect(right?'success':'retry');draw();host.querySelector(right?'.check':'.s6-again')?.focus({preventScroll:true});
 }
}

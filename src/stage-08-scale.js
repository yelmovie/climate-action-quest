import {dailyCases,compareCaseIndices,practices,practiceReasons} from './activity-data.js';
import {gradePractice,practiceHints} from './activity-rules.js';
import {arr,bounded} from './activity-core.js';
import {sourceActivityRecord} from './activity-record.js';
import {conceptArt} from './concept-art.js';
import {voiceLines} from './voice-lines.js';
import {sprite,boardOf,stage,bindDrag,play,wait,fly,picture,answersShown,tooSoon} from './stage-kit.js';

/** Activity 8. An option has a consequence, not a measured weight.
 * Pans alternate positions, independently of guesses and of the record from activity 7. */
export const LIGHT_AT=[1,0,0,1];
export const SAY={
 ask:{choose:'어느 쪽이 지구에 부담을 덜 줄까요?',pin:'빨간 핀을 뽑아 확인해요.',retry:'두 선택의 결과를 살펴봐요.',got:'지구에 주는 부담이 줄었어요!',practice:'직접 해 볼 약속을 골라요.',reason:'무엇이 달라질까요?',kept:'약속을 나무에 걸었어요!'},
 how:{choose:'지구에 부담을 덜 줄 것 같은 그림을 눌러요.',pin:'빨간 핀을 누르거나 당겨요. 부담이 작은 쪽이 올라가요.',practice:'마음에 드는 쪽지를 하나 눌러요.',reason:'알맞은 까닭을 끌어 쪽지에 묶어요. 눌러도 돼요.'},
 with:'가족이나 선생님과 함께할 수 있는 일이에요.',
 next:'어른과 안전하게 해 보고, 달라진 점을 나눠요.'
};
const LEAN=7;
export function pairOf(round,choices){
 const caseIndex=compareCaseIndices[round],item=dailyCases[caseIndex],made=arr(choices)[caseIndex];
 const recorded=made===0||made===1,base=recorded?made:1;
 const sides=(LIGHT_AT[round]?[1,0]:[0,1]).map(option=>{
  const [text,impact,result]=item.options[option];
  return {option,mine:recorded&&option===base,text,impact,result};
 });
 return {caseIndex,item,base,sides,better:sides.findIndex(s=>s.impact==='less')};
}
export const leanOf=sides=>sides[0].impact===sides[1].impact?0:sides[0].impact==='less'?LEAN:-LEAN;
export const HINTS=[voiceLines['retry-7'].text,'비교한 두 그림 아래의 결과를 다시 읽어 봐요.','전기나 연료, 물건을 덜 쓰거나 음식을 덜 버리는 쪽을 골라요.'];
export const praiseFor=({item})=>item.options.find(o=>o[1]==='less')[3];
const sideId=v=>v===0||v===1;
export function viewOf(rec){
 if(rec.checked)return 'got';
 if(sideId(rec.forecast))return 'pin';
 return sideId(rec.picked)?'retry':'choose';
}
/** A save that already finished without a reason (before 2026-12-22) stays finished. */
export function pledgeOf(rec){
 const chosen=rec.practice===undefined?null:bounded(rec.practice,practices.length-1),reason=chosen!==null&&gradePractice(chosen,rec.practiceReason).accepted?practiceReasons[rec.practiceReason]:null;
 return {chosen,reason,kept:chosen!==null&&(!!reason||rec.workComplete===true)};
}

// A window on a painting: [picture, the point in its middle (left-right %, up-down %), zoom]. Both choices of a pair are
// looked at in the same painting of activity 7, because only the choice changed.
const day=name=>picture('bg-day-'+name),scene=id=>conceptArt['scene-'+id].src;
const CHOICES={0:[[day('morning'),80,36,2.5],[day('morning'),49,28,2.3]],1:[[day('road'),52,41,2.2],[day('road'),23,50,2.2]],3:[[day('lunch'),82,46,2.8],[day('lunch'),18,46,2.8]],6:[[day('bag'),15.7,40,3.17],[day('bag'),51,32,2.5]]};
const PRACTICES=[[scene('bottle'),50,50,1.2],[scene('classroom'),50,45,1.2],[scene('meal'),70,55,1.6],[scene('repair'),50,45,1.2]];
const REASONS={electricity:[day('morning'),50,22,3.4],things:[day('bag'),50,40,2.6],food:[day('lunch'),14,50,3]};
const photo=([src,x,y,zoom])=>`<span class="s8-photo"><i style="--x:${-x}%;--y:${-y}%;width:${zoom*100}%;background-image:url(${src})"></i></span>`;
const sparks=()=>[[-5,20],[24,-7],[78,-8],[104,16],[103,82],[-4,74]].map(([x,y],i)=>sprite('gauges','star','s8-spark',`left:${x}%;top:${y}%;--i:${i}`)).join('');
export function scaleStage(ctx){
 const rec=ctx.rec;rec.round=bounded(rec.round,compareCaseIndices.length);rec.comparisons=arr(rec.comparisons);
 // An unfinished old comparison needs no reset of completed rounds or the pledge.
 delete rec.loads;delete rec.unpinned;
 return rec.round<compareCaseIndices.length?weigh(ctx):promise(ctx);
}

function weigh(ctx){
 const {host,state,commit,tier,gate,rests,effect,announce,on,frame,draw,b,signal,rec}=ctx;
 const pair=pairOf(rec.round,sourceActivityRecord(state.records[6]).choices),{item,sides,better}=pair;
 const step=viewOf(rec),revealed=step==='got'||step==='retry',ready=step==='pin';
 if(revealed)rec.picked=rec.checked?better:1-better;
 const seen=rec.tries?.['compare:'+rec.round]||1;
 rec.feedback=rec.checked?praiseFor(pair):step==='retry'?HINTS[bounded(seen-1,2)]:'';
 const selected=ready?rec.forecast:revealed?rec.picked:null;
 const hasRecord=sides.some(s=>s.mine);
 const side=(s,i)=>{
  const label=hasRecord?(s.mine?'내가 한 선택':'다른 선택'):(i?'선택 나':'선택 가');
  const result=revealed?'<span class="s8-result '+(i===better?'less':'more')+'">'+s.result+'</span>':'';
  const card='<span class="s8-card">'+photo(CHOICES[pair.caseIndex][s.option])+'<b class="s8-tag">'+label+'</b>'+(i===selected?'<b class="s8-mark">내 예상</b>':'')+'<span class="s8-action">'+s.text+'</span>'+result+'</span>';
  const cls='s8-side'+(i===selected?' selected':'')+(revealed&&i===better?' correct':'');
  return '<div class="s8-arm s8-arm-'+('ab'[i])+'"><button type="button" data-side="'+i+'" data-compare="'+i+'" class="'+cls+'" aria-pressed="'+(selected===i)+'" aria-label="'+'AB'[i]+'의 선택" aria-describedby="s8-tell-'+i+'" '+(rec.checked?'disabled':'')+'>'+sprite('scale','pan','s8-pan')+card+'</button><span class="st-hidden" id="s8-tell-'+i+'">'+label+'. '+s.text+(revealed?' '+s.result:'')+'</span></div>';
 };
 const pin=revealed?'':'<button type="button" class="s8-pin" data-pin data-quiet aria-label="빨간 핀 뽑기" '+(ready?'':'disabled')+'>'+sprite('scale','pin')+'</button>';
 const heading='<h2>'+SAY.ask[step]+'</h2><p>'+item.situation+'</p>';
 const scale='<div class="s8-scale" style="--lean:'+leanOf(sides)+'deg">'+sprite('scale','stand','s8-stand')+'<i class="s8-look"></i><div class="s8-beam">'+sprite('scale','beam')+sides.map(side).join('')+'</div>'+pin+'</div>';
 frame('지구에 주는 부담을 비교해요',item.situation,stage({
  art:'market',cls:'s8 s8-compare '+(revealed?'s8-free':''),board:boardOf('chalk',heading),
  front:'<span class="st-guest s8-bear">'+sprite('bear',rec.checked?'joy':step==='retry'?'think':ready?'wow':'hello')+'</span>'+scale
 }),'선택 비교 '+(rec.round+1)+' / '+compareCaseIndices.length,
 b(rec.checked?(rec.round===compareCaseIndices.length-1?'약속 나무로 →':'다음 비교 →'):ready?'핀을 뽑아 확인':'그림을 골라요','primary check',!rec.checked&&!ready),
 '이 저울은 같은 상황에서 지구에 주는 부담을 비교해요. 부담이 큰 쪽이 내려가요. 기울기는 실제 무게나 온실가스 배출량을 나타내지 않아요.');
 const root=host.querySelector('.stage'),key='compare:'+rec.round;
 let busy=false,down=null;
 if(!rec.feedback)host.querySelector('.activity-feedback').textContent=SAY.how[step];
 if(!rec.checked)gate(key,{pick:'[data-compare]',look:'.s8-look',name:'저울 다시 살펴보기',line:'저울에서 빛나는 곳을 눌러 두 결과를 비교해요.',seen(){root.classList.add('s8-swing');return [...root.querySelectorAll('.s8-result')];}});
 on('[data-compare]','click',e=>{
  if(rec.checked||busy||rests()||tooSoon(300))return;
  const i=Number(e.currentTarget.dataset.compare);
  if(i===rec.forecast)return;
  rec.forecast=i;delete rec.picked;rec.feedback='';commit();effect('place');draw();announce(SAY.how.pin);
  if(e.detail===0)host.querySelector('[data-pin]')?.focus({preventScroll:true});
 });
 async function pull(){
  if(!ready||busy||rests()||signal.aborted)return;
  busy=true;const pin=root.querySelector('[data-pin]'),guess=rec.forecast;
  root.classList.add('s8-busy');effect('connect');
  await play(pin,[{translate:'0 0'},{translate:'28% 24%',opacity:1,offset:.55},{translate:'45% 70%',opacity:0}],360,signal);
  if(signal.aborted)return;
  root.classList.add('s8-free','s8-swing');
  await wait(1180,signal);if(signal.aborted)return;
  rec.picked=guess;delete rec.forecast;rec.checked=guess===better;
  rec.feedback=rec.checked?praiseFor(pair):tier(key,HINTS);
  commit();effect(rec.checked?'success':'retry');draw();announce(rec.feedback);
 }
 on('[data-pin]','click',pull);
 on('[data-pin]','pointerdown',e=>{if(!ready||busy)return;down=[e.clientX,e.clientY];e.currentTarget.setPointerCapture?.(e.pointerId);});
 on('[data-pin]','pointermove',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>=10){down=null;pull();}});
 for(const event of ['pointercancel','pointerup','lostpointercapture'])on('[data-pin]',event,()=>{down=null;});
 on('.check','click',()=>{
  if(ready)return pull();
  if(!rec.checked||busy)return;
  busy=true;rec.comparisons.push({caseIndex:pair.caseIndex,baseline:pair.base,alternative:1-pair.base,better:sides[better].option});
  rec.round++;delete rec.picked;delete rec.forecast;rec.checked=false;rec.feedback='';commit();answersShown();draw();
 });
}

// One action to try for real, and why: two papers that end up tied together on the tree.
function promise(ctx){
 const {host,commit,tier,gate,rests,effect,announce,on,frame,draw,finish,b,signal}=ctx,rec=ctx.rec,{chosen,reason,kept}=pledgeOf(rec),step=chosen===null?'practice':kept?'kept':'reason';
 const note=(p,i)=>{const mine=chosen===i;return `<div class="s8-note ${mine?'s8-mine':''} ${mine&&kept?'pledge-card':''}" style="--n:${i}">${mine&&kept?sparks()+'<b class="s8-chip">행동</b>':''}<button type="button" class="s8-paper ${mine?'selected':''}" data-practice="${i}"><span class="s8-sheet">${photo(PRACTICES[i])}<span>${p.text}</span></span></button>${mine&&reason?`<p class="s8-tie"><b class="s8-chip">까닭</b>${reason.text}</p>`:''}</div>`;};
 frame('내 생활에서 해 볼 일을 정해요','행동 하나와 그 까닭 하나를 골라요.',stage({art:'promise',cls:`s8 s8-tree s8-at-${step}`,board:boardOf('wood',`<h2>${SAY.ask[step]}</h2><p>${step==='practice'?SAY.with:step==='kept'?SAY.next:`‘${practices[chosen].text}’`}</p>`),
  front:`<i class="s8-ground"></i><div class="s8-notes">${practices.map(note).join('')}</div><span class="st-guest s8-squirrel">${sprite('squirrel',step==='kept'?'basket-joy':step==='reason'?'basket':'point')}</span><span class="st-guest s8-pals">${['rabbit','hedgehog','duck','kitten'].map((n,i)=>sprite('friends',n+'-ok','',`--i:${i}`)).join('')}</span>`,
  tray:step==='reason'?Object.entries(practiceReasons).map(([id,r])=>`<button type="button" class="st-pick s8-why" data-reason="${id}" data-quiet>${photo(REASONS[id])}<span>${r.text}</span></button>`).join(''):''}),'네 가지 조건 비교 완성',b('실천 약속을 수첩에 담기','primary submit',!kept),'게임의 선택 기록은 실제 생활 실천을 대신하지 않아요. 직접 실천하고 이야기 나누는 활동으로 이어가요.');
 const root=host.querySelector('.stage');let busy=false;
 if(!rec.feedback&&SAY.how[step])host.querySelector('.activity-feedback').textContent=SAY.how[step];
 async function tie(el,tapped){
  if(busy||step!=='reason'||rests())return;const id=el.dataset.reason,result=gradePractice(chosen,id);
  if(!result.accepted){rec.feedback=tier('why:'+chosen,practiceHints(chosen,id));commit();effect('retry');announce(rec.feedback);draw();host.querySelector(`[data-reason="${id}"]`)?.classList.add('try-again');return;}
  busy=true;rec.practiceReason=id;rec.practiceReasonText=result.text;rec.feedback=result.link;commit(); // the paper on the tree already shows the action and the reason
  if(tapped){el.classList.add('s8-gone');await fly(root,`<span class="s8-tie">${result.text}</span>`,el,root.querySelector('.s8-mine'),{duration:560,arc:70,scale:1},signal);}
  if(signal.aborted)return;effect('success');announce(`${practices[chosen].text}. ${result.text} ${result.link}`);draw();
 }
 // A wrong reason sends the eye back to the chosen paper; the same question waits when another paper is chosen instead.
 if(step==='reason')gate('why',{pick:'[data-reason]',look:'.s8-mine > .s8-paper'});
 on('[data-practice]','click',e=>{const next=+e.currentTarget.dataset.practice;if(busy||next===rec.practice)return;delete rec.practiceReason;delete rec.practiceReasonText;rec.feedback='';rec.practice=next;rec.practiceText=practices[next].text;commit();draw();});
 on('[data-reason]','click',e=>tie(e.currentTarget,true));
 bindDrag(root,{signal,items:'[data-reason]',zones:'.s8-mine',drop:el=>tie(el)});
 on('.submit','click',()=>{if(kept)finish('지구에 주는 부담을 네 번 비교하고, 실천할 일과 그 까닭을 정했어요.');});
}

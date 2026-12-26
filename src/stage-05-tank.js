import {coastDistricts,experimentLevels} from './activity-data.js';
import {arr,bounded,waterAffected} from './activity-core.js';
import {count} from './activity-rules.js';
import {conceptArt} from './concept-art.js';
import {sprite,setPose,boardOf,stage,bindDrag,play,wait,still,answersShown,tooSoon} from './stage-kit.js';

/** Activity 5: a coast in a glass tank. Flags say where the water may reach; a lamp melts the ice on the land and the sea rises. */
// One ruler for land, water and the pole, in % of the painting from its top. Step 0 is the sea before the experiment.
export const TANK={sea:89.2,floor:94.6,step:6.7,hill:5};
export const lineAt=level=>TANK.sea-level*TANK.step;
/** ice: how many steps of sea water melt away (half a block, a whole one, two blocks), so the ice on show fits the level. */
export const tankRounds=[
 {ask:'물이 한 칸 차오르면 어디에 닿을까요?',sky:'day',ice:1,flow:'drip'},
 {ask:'이번엔 두 칸! 어디까지 닿을까요?',sky:'gold',ice:2,flow:'stream'},
 {ask:'얼음이 많이 녹아 네 칸! 어디까지 닿을까요?',sky:'night',ice:4,flow:'fall'},
];
/** same: does the flag agree with the water? null when nothing was predicted. */
export function landResults(level,prediction){
 const wet=waterAffected(level),flags=arr(prediction);
 return coastDistricts.map(d=>({id:d.id,wet:wet.includes(d.id),same:flags.length?flags.includes(d.id)===wet.includes(d.id):null}));
}
export function resultWords(level,prediction){
 const lands=landResults(level,prediction),off=lands.filter(l=>l.same===false).length;
 return {title:`${count(lands.filter(l=>l.wet).length)} 곳에 물이 닿았어요!`,
  line:lands[0].same===null?'낮은 땅부터 차례로 닿았어요.':off?`내 예상과 다른 ${count(off)} 곳을 눌러 확인해요!`:'내 예상과 모두 같아요!'};
}
export function waterFeedback(round){
 const dry=coastDistricts.find(d=>d.height>experimentLevels[round])?.name;
 return ['지구가 더워지면 육지의 얼음이 녹고 바닷물도 데워져 부풀어요. 그래서 바닷물이 조금씩 높아져요.',
  `물과 높이가 같은 땅까지 물이 닿았어요. 한 칸 더 높은 ‘${dry}’에는 안 닿았어요.`,
  `얼음이 많이 녹을수록 더 높은 땅까지 물이 닿아요. ‘${dry}’에만 안 닿았어요.`][round];
}
/** The water rises only for flags the learner has planted, in autoplay too (2026-12-26). */
export function runWater(ctx){
 const {rec}=ctx;if(rec.ran||rec.round>=experimentLevels.length||!rec.prediction?.length)return;
 rec.ran=true;rec.level=experimentLevels[rec.round];rec.feedback=waterFeedback(rec.round);ctx.commit();ctx.draw();
}

// Until 2026-12-26 autoplay could run all three without a prediction: such a save claims none.
export const summaryOf=trials=>`물 높이를 ${count(experimentLevels.length)} 번 바꾸어 낮은 땅부터 물이 닿는 것을 ${arr(trials).some(t=>arr(t?.prediction).length)?'보고, 내 예상과 견주었어요':'보았어요'}.`;
const NOTE='땅 높이와 물 높이는 놀이로 만든 칸이에요. 실제 바닷물 높이나 어느 해의 모습을 알려 주는 값이 아니에요.';
const FLAG_FIRST='먼저 물이 닿을 것 같은 땅에 깃발을 꽂아요.';
// One band per side of the shore line. The lands stand in order of height, so each side is one piece; on a narrow one the long words step back.
const band=(side,lands,text)=>lands?`<div class="s5-band s5-${side}${lands===1?' s5-one':''}">${side==='wet'?sprite('gauges','rain'):sprite('weather','sun')}<span><span class="s5-long">물이 </span>${text}</span></div>`:'';
// Every redraw builds the screen again, so what has just happened is kept here: the round last seen, the flag just planted
// (it pops up once) and whether the lamp was carried to the ice by hand.
const seen=new WeakMap();let planted='',carried=false;

export function tankStage(ctx){
 const {host,commit,gate,rests,effect,announce,on,frame,draw,b,signal,recordRound,replay}=ctx,rec=ctx.rec,total=experimentLevels.length;
 rec.round=bounded(rec.round,total);rec.trials=arr(rec.trials);
 if(rec.round>=total)return replay(summaryOf(rec.trials));
 const level=experimentLevels[rec.round],look=tankRounds[rec.round],flags=arr(rec.prediction),ran=!!rec.ran,lands=landResults(level,flags),affected=waterAffected(level),words=resultWords(level,flags);
 rec.level=ran?level:0;
 if(ran&&rec.feedback!==waterFeedback(rec.round)){rec.feedback=waterFeedback(rec.round);commit();}
 // The water rises only when it was started on this very screen; a reload opens on the result.
 const was=seen.get(host),started=ran&&was?.round===rec.round&&!was.ran,show=started&&!still(),done=ran&&!show,auto=!!ctx.playback?.snapshot.active,pop=planted,byHand=carried;
 seen.set(host,{round:rec.round,ran});planted='';carried=false;
 // In autoplay the picture waits for nobody, so the show is shorter and follows the chosen speed.
 const pace=auto?.7/ctx.playback.snapshot.speed:1,n=affected.length,ice=Array(look.ice>2?2:1).fill(sprite('lab',!done?'ice1':look.ice>1?'ice3':'ice2')).join('');
 const land=(d,i)=>{const flag=flags.includes(d.id),{wet,same}=lands[i];
  return `<button type="button" class="s5-land${flag?' selected':''}${done&&wet?' flooded':''}" data-predict="${d.id}" data-quiet aria-pressed="${flag}" aria-label="${d.name}, 땅 높이 ${count(d.height)} 칸${flag?', 깃발을 꽂았어요':''}${done?wet?', 물이 닿았어요':', 물이 안 닿았어요':''}" style="--i:${i};--h:${d.height}" ${ran&&!(done&&same===false)?'disabled':''}><img class="s5-place" src="${conceptArt[d.id].src}" alt="" width="640" height="480" draggable="false"><i class="s5-rock"></i>${flag?`<i class="s5-flag${pop===d.id?' s5-pop':''}">${sprite('lab','flag')}</i>`:''}${!done||same===null?'':same?`<i class="s5-mark">${sprite('gauges','star')}</i>`:'<em class="s5-mark s5-new">새 발견</em>'}<b class="s5-name">${d.name}</b></button>`;};
 frame('물이 닿을 땅을 예상하고 실험해요',look.ask,stage({art:'lab',cls:`s5 s5-${look.sky} s5-${look.flow}${ran||flags.length?'':' s5-asking'}${show?' s5-show':''}${done?' s5-done':''}`,
  board:boardOf('lab',done?`<h2>${words.title}</h2><p>${words.line}</p>`:`<h2>${look.ask}</h2>`),
  scene:`<i class="s5-light"></i><div class="s5-tank" style="--sea:${TANK.sea};--floor:${TANK.floor};--step:${TANK.step};--hill:${TANK.hill};--goal:${level};--level:${rec.level};--n:${n};--t:-${Math.round(performance.now()%6000)}ms">
   <div class="s5-sea s5-back"><i class="s5-water"></i></div><i class="s5-rock s5-hill"></i><i class="s5-pole"></i><span class="s5-ice">${ice}</span>${show?`<i class="s5-flow" style="--show:${3*pace}s">${Array.from({length:look.ice*3+1},(_,k)=>sprite('gauges','rain','',`--x:${k*37%100};--k:${k}`)).join('')}</i>`:''}${ran?`<i class="s5-heat"></i><span class="s5-lit">${sprite('lab','lamp')}</span>`:''}
   <span class="s5-otter">${sprite('lab',done?'otter-wow':'otter')}</span><div class="s5-sea s5-front"><i class="s5-water"></i></div>
   ${coastDistricts.map(land).join('')}<b class="s5-goal">여기<wbr>까지</b>${done?band('wet',n,'닿았어요')+band('dry',lands.length-n,'안 닿았어요'):''}</div>`,
  tray:`<button type="button" class="s5-lamp${flags.length?' st-ready':''}" data-quiet aria-label="등불을 얼음에 대기" ${ran?'disabled':''}><span>${sprite('lab','lamp')}</span></button><span class="s5-stand" aria-hidden="true">${sprite('lab','flag')+sprite('lab','flag')}<span class="s5-spare">${sprite('lab','flag')}</span></span>`}),
  `예상 · 실험 ${rec.round+1} / ${total}`,ran?b(rec.round===total-1?'실험 마무리':'다음 실험 →','primary next',show&&!auto):b('실험 시작','primary run',!flags.length),NOTE);

 const root=host.querySelector('.stage'),line=host.querySelector('.activity-feedback');
 const toggle=id=>{if(rec.ran)return;const off=flags.includes(id);rec.prediction=off?flags.filter(f=>f!==id):[...flags,id];planted=off?'':id;effect(off?'tap':'place');commit();draw();};
 const light=dropped=>{
  if(rec.ran)return;if(!flags.length){line.textContent=FLAG_FIRST;effect('hint');announce(FLAG_FIRST);return;}
  carried=!!dropped;host.querySelector('.run').click();
 };
 on('[data-predict]','click',e=>toggle(e.currentTarget.dataset.predict));
 on('.run','click',()=>runWater(ctx));
 on('.s5-lamp','click',()=>light());
 on('.s5-lamp','pointerdown',e=>{if(e.isTrusted)ctx.playback?.pause();});
 bindDrag(root,{signal,items:'.s5-lamp,.s5-spare',zones:el=>el.matches('.s5-lamp')?'.s5-ice':'[data-predict]:not(.selected)',drop:(el,zone)=>el.matches('.s5-lamp')?light(true):toggle(zone.dataset.predict)});
 // Autoplay presses the button in code; a hand waits until the water is still and the result can be read.
 on('.next','click',e=>{
  if(!rec.ran||rests()||((e.isTrusted||e.detail)&&(show||tooSoon())))return;
  rec.trials.push({level,prediction:[...flags],affected:[...affected]});rec.round++;rec.level=0;rec.prediction=[];rec.ran=false;delete rec.reflection;rec.feedback='';recordRound(total,summaryOf(rec.trials));
 });
 const told=()=>{if(document.activeElement===document.body)host.querySelector('.next')?.focus({preventScroll:true});announce(`${words.title} ${words.line} ${rec.feedback}`);};
 // Every land that turned out otherwise than its flag said is pressed once before the way on opens.
 if(done)gate('flags:'+rec.round,{pick:'.next',look:'.s5-land:enabled',each:true,shut:true,sign:'.s5-new',line:'',seen:el=>{effect('place');announce(el.getAttribute('aria-label'));return el.querySelector('.s5-place');}});
 if(show)rise();else if(started)told();

 async function rise(){
  const ms=t=>t*pace,all=s=>[...root.querySelectorAll(s)],lit=root.querySelector('.s5-lit'),low=`0 ${level*TANK.step}cqh`;
  line.textContent='얼음이 녹아요. 물이 어디까지 오르는지 봐요!';
  if(!byHand){const a=root.querySelector('.s5-lamp').getBoundingClientRect(),z=lit.getBoundingClientRect();play(lit,[{translate:`${a.x+a.width/2-z.x-z.width/2}px ${a.y+a.height/2-z.y-z.height/2}px`,scale:a.width/z.width},{translate:'0 0',scale:1}],{duration:ms(520),easing:'cubic-bezier(.3,0,.2,1)'},signal);}
  (look.ice>1?['ice2','ice3']:['ice2']).forEach((pose,k)=>wait(ms(900+k*700),signal).then(()=>{if(!signal.aborted)all('.s5-ice > .sp').forEach(el=>setPose(el,pose));}));
  all('.s5-water').forEach(el=>play(el,[{translate:low},{translate:low,offset:.26},{translate:'0 -1.6cqh',offset:.9},{translate:'0 0'}],ms(2900),signal));
  play(root.querySelector('.s5-flow'),[{clipPath:'inset(0)'},{clipPath:'inset(0)',offset:.26},{clipPath:`inset(0 0 ${level*TANK.step+1.6}cqh)`,offset:.9},{clipPath:`inset(0 0 ${level*TANK.step}cqh)`}],ms(2900),signal);
  const otter=root.querySelector('.s5-otter');wait(ms(1500),signal).then(()=>{if(!signal.aborted)setPose(otter.firstElementChild,'otter-wow');});
  play(otter,[{translate:`calc((var(--home) - var(--ox)) * 1cqw) ${level*TANK.step}cqh`,rotate:'0deg'},{translate:`calc((var(--home) - var(--ox)) * 1cqw) ${level*TANK.step}cqh`,rotate:'0deg',offset:.26},{translate:'0 -1.6cqh',rotate:['4deg','-360deg','-8deg'][rec.round],offset:.9},{translate:'0 0',rotate:['0deg','-360deg','0deg'][rec.round]}],ms(2900),signal);
  await wait(ms(3000),signal);if(signal.aborted)return;
  effect('collect');answersShown();draw();told();
 }
}

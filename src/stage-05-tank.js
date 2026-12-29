import {coastDistricts,experimentLevels} from './activity-data.js';
import {arr,bounded,waterAffected} from './activity-core.js';
import {count} from './activity-rules.js';
import {conceptArt} from './concept-art.js';
import {sprite,setPose,boardOf,stage,bindDrag,play,wait,still} from './stage-kit.js';

/** Activity 5: a coast in a glass tank. Flags say where the water may reach; a lamp melts the ice on the land and the sea rises. */
// One coordinate system for land, water and the target line, in % of the painting from its top. Step 0 is the sea before the experiment.
export const TANK={sea:89.2,floor:94.6,step:6.7,hill:5};
export const lineAt=level=>TANK.sea-level*TANK.step;
// The learner compares heights in the picture. The three levels are only model coordinates.
export const tankRounds=[
 {ask:'바닷물이 빨간 선까지 올라오면?',sky:'day',ice:1,flow:'drip'},
 {ask:'바닷물이 더 높이 올라오면?',sky:'gold',ice:2,flow:'stream'},
 {ask:'바닷물이 가장 높이 올라오면?',sky:'night',ice:4,flow:'fall'},
];
/** same: does the flag agree with the water? null when nothing was predicted. */
export function landResults(level,prediction){
 const wet=waterAffected(level),flags=arr(prediction);
 return coastDistricts.map(d=>({id:d.id,wet:wet.includes(d.id),same:flags.length?flags.includes(d.id)===wet.includes(d.id):null}));
}
export function resultWords(level,prediction){
 const lands=landResults(level,prediction),wet=lands.filter(l=>l.wet);
 return {title:wet.length===1?'한 곳에만 물이 닿았어요':`${count(wet.length)} 곳에 물이 닿았어요`,
  line:lands[0].same===null?'낮은 땅부터 물이 닿았어요.':lands.some(l=>l.same===false)?'내가 꽂은 깃발과 물이 닿은 곳을 비교해 봐요.':'물이 닿은 곳이 내 예상과 모두 같아요!'};
}
export function waterFeedback(round){
 return ['육지의 얼음이 녹고 바닷물이 데워져 부풀면 바닷물의 높이가 올라가요.',
  '높이가 같은 해안 도로와 하구 습지에 물이 동시에 닿았어요.',
  '낮은 주택가에 물이 들어오면 사람들은 어떤 불편을 겪을까요?'][round];
}
/** The water rises only for flags the learner has planted, in autoplay too (2026-12-26). */
export function runWater(ctx){
 const {rec}=ctx;if(rec.ran||rec.round>=experimentLevels.length||!rec.prediction?.length)return;
 rec.ran=true;rec.level=experimentLevels[rec.round];rec.feedback=waterFeedback(rec.round);ctx.commit();ctx.draw();
}

// Until 2026-12-26 autoplay could run all three without a prediction: such a save claims none.
export const summaryOf=trials=>`바닷물이 올라오면 낮은 땅부터 물이 닿는 것을 ${arr(trials).some(t=>arr(t?.prediction).length)?'보고, 내 예상과 견주었어요':'보았어요'}.`;
const NOTE='빨간 선은 이번 실험에서 물이 올라올 높이예요. 땅의 윗면과 비교해요. 이 모형은 실제 바닷가의 미래 모습을 그대로 보여 주지는 않아요.';
const FLAG_FIRST='물이 닿을 것 같은 곳을 누르면 깃발이 생겨요.';
// One band per side of the shore line. The lands stand in order of height, so each side is one piece; on a narrow one the long words step back.
const band=(side,lands,text)=>lands?`<div class="s5-band s5-${side}${lands===1?' s5-one':''}">${side==='wet'?sprite('gauges','rain'):sprite('weather','sun')}<span><span class="s5-long">물이 </span>${text}</span></div>`:'';
// Every redraw builds the screen again, so what has just happened is kept here: the round last seen, the flag just planted
// (it pops up once) and whether the lamp was carried to the ice by hand.
const seen=new WeakMap();let planted='',carried=false;

export function tankStage(ctx){
 const {host,commit,effect,announce,on,frame,draw,b,signal,recordRound,replay}=ctx,rec=ctx.rec,total=experimentLevels.length;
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
 const land=(d,i)=>{
  const flag=flags.includes(d.id),{wet,same}=lands[i],different=done&&same===false;
  const label=[d.name,flag?'내가 고른 곳':'',done?(wet?'물이 닿았어요':'물이 닿지 않았어요'):'',different?'예상과 달라요':''].filter(Boolean).join(', ');
  return `<button type="button" class="s5-land${flag?' selected':''}${done&&wet?' flooded':''}" data-predict="${d.id}" data-quiet aria-pressed="${flag}" aria-label="${label}" style="--i:${i};--h:${d.height}" ${ran?'disabled':''}>
   <img class="s5-place" src="${conceptArt[d.id].src}" alt="" width="640" height="480" draggable="false"><i class="s5-rock"></i>
   ${flag?`<i class="s5-flag${pop===d.id?' s5-pop':''}">${sprite('lab','flag')}</i>`:''}
   ${different?'<span class="s5-different">예상과 달라요</span>':''}<b class="s5-name">${d.name}</b></button>`;
 };
 const heading=done?words.title:show?'바닷물이 올라오고 있어요':look.ask;
 const prompt=done?words.line:show?'어느 곳에 먼저 물이 닿는지 살펴봐요.':'물이 닿을 것 같은 곳을 모두 눌러요.';
 frame('물이 닿을 곳을 예상하고 실험해요',prompt,stage({art:'lab',cls:`s5 s5-${look.sky} s5-${look.flow}${ran||flags.length?'':' s5-asking'}${show?' s5-show':''}${done?' s5-done':''}`,
  board:boardOf('lab',`<h2>${heading}</h2><p>${prompt}</p>`),
  scene:`<i class="s5-light"></i><div class="s5-tank" style="--sea:${TANK.sea};--floor:${TANK.floor};--step:${TANK.step};--hill:${TANK.hill};--goal:${level};--level:${rec.level};--n:${n};--t:-${Math.round(performance.now()%6000)}ms">
   <div class="s5-sea s5-back"><i class="s5-water"></i></div><i class="s5-rock s5-hill"></i><span class="s5-ice">${ice}</span>${show?`<i class="s5-flow" style="--show:${3*pace}s">${Array.from({length:look.ice*3+1},(_,k)=>sprite('gauges','rain','',`--x:${k*37%100};--k:${k}`)).join('')}</i>`:''}${ran?`<i class="s5-heat"></i><span class="s5-lit">${sprite('lab','lamp')}</span>`:''}
   <span class="s5-otter">${sprite('lab',done?'otter-wow':'otter')}</span><div class="s5-sea s5-front"><i class="s5-water"></i></div>
   ${coastDistricts.map(land).join('')}<div class="s5-level"><b class="s5-goal">${done?'물높이':'올라올 물높이'}</b><i class="s5-line"></i></div>${done?band('wet',n,'닿았어요')+band('dry',lands.length-n,'안 닿았어요'):''}</div>`,
  tray:`<button type="button" class="s5-lamp${flags.length?' st-ready':''}" data-quiet aria-label="등불을 얼음에 대기" ${ran?'disabled':''}><span>${sprite('lab','lamp')}</span></button><span class="s5-stand" aria-hidden="true">${sprite('lab','flag')+sprite('lab','flag')}<span class="s5-spare">${sprite('lab','flag')}</span></span>`}),
  `${done?'결과':show?'실험 중':'예상'} ${rec.round+1} / ${total}`,ran?b(rec.round===total-1?'실험 마무리':'다음 실험 →','primary next',show):b('실험 시작','primary run',!flags.length),NOTE);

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
 // Results are a comparison, not a second set of answers. One press saves the trial.
 on('.next','click',()=>{
  if(!rec.ran||!done)return;
  rec.trials.push({level,prediction:[...flags],affected:[...affected]});rec.round++;rec.level=0;rec.prediction=[];rec.ran=false;delete rec.reflection;rec.feedback='';recordRound(total,summaryOf(rec.trials));
 });
 const told=()=>{if(document.activeElement===document.body)host.querySelector('.next')?.focus({preventScroll:true});announce(`${words.title} ${words.line} ${rec.feedback}`);};
 if(show)rise();else if(started)told();

 async function rise(){
  const ms=t=>t*pace,all=s=>[...root.querySelectorAll(s)],lit=root.querySelector('.s5-lit'),low=`0 ${level*TANK.step}cqh`;
  line.textContent='육지의 얼음이 녹아 바다로 흘러들어요.';
  if(!byHand){const a=root.querySelector('.s5-lamp').getBoundingClientRect(),z=lit.getBoundingClientRect();play(lit,[{translate:`${a.x+a.width/2-z.x-z.width/2}px ${a.y+a.height/2-z.y-z.height/2}px`,scale:a.width/z.width},{translate:'0 0',scale:1}],{duration:ms(520),easing:'cubic-bezier(.3,0,.2,1)'},signal);}
  (look.ice>1?['ice2','ice3']:['ice2']).forEach((pose,k)=>wait(ms(900+k*700),signal).then(()=>{if(!signal.aborted)all('.s5-ice > .sp').forEach(el=>setPose(el,pose));}));
  all('.s5-water').forEach(el=>play(el,[{translate:low},{translate:low,offset:.26},{translate:'0 0'}],ms(2900),signal));
  play(root.querySelector('.s5-flow'),[{clipPath:'inset(0)'},{clipPath:'inset(0)',offset:.26},{clipPath:`inset(0 0 ${level*TANK.step+1.6}cqh)`,offset:.9},{clipPath:`inset(0 0 ${level*TANK.step}cqh)`}],ms(2900),signal);
  const otter=root.querySelector('.s5-otter');wait(ms(1500),signal).then(()=>{if(!signal.aborted)setPose(otter.firstElementChild,'otter-wow');});
  play(otter,[{translate:`calc((var(--home) - var(--ox)) * 1cqw) ${level*TANK.step}cqh`,rotate:'0deg'},{translate:`calc((var(--home) - var(--ox)) * 1cqw) ${level*TANK.step}cqh`,rotate:'0deg',offset:.26},{translate:'0 -1.6cqh',rotate:['4deg','-360deg','-8deg'][rec.round],offset:.9},{translate:'0 0',rotate:['0deg','-360deg','0deg'][rec.round]}],ms(2900),signal);
  await wait(ms(3000),signal);if(signal.aborted)return;
  effect('collect');draw();told();
 }
}

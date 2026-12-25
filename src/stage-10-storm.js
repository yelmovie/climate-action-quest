import {cityDistricts,CITY_BUDGET} from './activity-data.js';
import {arr,bounded,normalizePlan,planCost,evaluateCity,freshActivityRecord} from './activity-core.js';
import {PLOT_LIMIT,cityTestCriteria,cityTestGaps,cityTestFeedback,responseFacts,responseWords,responseSentence} from './activity-rules.js';
import {sourceActivityRecord} from './activity-record.js';
import {sprite,setPose,picture,boardOf,stage,bindDrag,play,fly,still,answersShown,tooSoon} from './stage-kit.js';
import {HAZARDS,SHORT,HERE,boxOf,facilityOf,leftOn,easedOn,plotsHtml,houseHtml,toolsHtml,pileHtml,builderHtml,beaverAt,bindIsland} from './island-board.js';

/** Activity 10: the learner's own island meets the hot sun and the storm cloud, is repaired by the beaver plot by plot, and meets the very same weather again. */
export const SAMPLE=['shade','pond','shade','pond','trees','trees'];
const NAME={heat:'더위',rain:'빗물'},GUEST={heat:['sun-hot','sun','폭염'],rain:['storm','cloud','많은 비']};
const both=plan=>({heat:evaluateCity(plan,'heat'),rain:evaluateCity(plan,'rain')});

/** The record as it can be played: result numbers are always worked out again from the plans. save: something had to be put right. */
export function openStorm(rec,source,example){
 const own=normalizePlan(source?.plan),city=own.every(Boolean)?own:SAMPLE;let save=false;
 // Another city from activity 9 is tested anew; the former result is not replayed for it.
 if(rec.sourcePlan&&JSON.stringify(rec.sourcePlan)!==JSON.stringify(city)){rec=freshActivityRecord(rec,example);save=true;}
 rec.sourcePlan=[...city];rec.phase=bounded(rec.phase,5);
 rec.baseline=normalizePlan(rec.baseline||city);rec.plan=normalizePlan(rec.plan||rec.baseline);
 // 2026-12-18: one test shows heat and rain. In saves of the two-test flow phase 1 reads as 0 and phase 3 as 4.
 if(rec.phase===1||rec.phase===3){rec.phase=rec.phase===1?0:4;save=true;}
 rec.before=rec.before?.heat||rec.before?.rain?both(rec.baseline):{};rec.after=rec.after?.heat||rec.after?.rain?both(rec.plan):{};
 if(rec.phase>=2&&!rec.before.heat)rec.phase=0;
 if(rec.phase===4&&!rec.after.heat)rec.phase=2;
 // Cities that passed before the plots counted (2026-12-25) keep what they earned.
 if(rec.phase===5&&!cityTestCriteria(rec.before,rec.after).sums)rec.phase=4;
 const sent=HAZARDS.filter(h=>arr(rec.sent).includes(h));if(sent.length===1&&!rec.before.heat)rec.sent=sent;else delete rec.sent;
 return {rec,save};
}
/** Sun and cloud go one by one or together. The first result is kept when both have been to the island. */
export function sendWeather(rec,list){
 const sent=rec.sent||[],now=rec.before.heat?[]:list.filter(h=>!sent.includes(h));if(!now.length)return now;
 rec.sent=[...sent,...now];if(rec.sent.length===2){rec.before=both(rec.baseline);delete rec.sent;}
 return now;
}
/** Plots where the first test left the most and nothing has been changed yet. */
export function mostLeft(rec){
 const sum=cityDistricts.map((_,i)=>rec.before.heat.districts[i].risk+rec.before.rain.districts[i].risk),most=Math.max(...sum);
 return sum.flatMap((n,i)=>n===most&&rec.plan[i]===rec.baseline[i]?[i]:[]);
}
/** What shakes while repairing: the plots in danger, or, when only the sums are over, those where the first test left the most. */
export function lookAgain(rec){const c=cityTestCriteria(rec.before,both(rec.plan));return c.passed?[]:c.danger.length?[...new Set(c.danger.map(d=>d.plot))]:mostLeft(rec);}
/** The ground shows the danger: baked by the heat or under water. */
const HARM={heat:['s10-hot','뜨거운 땅이에요. '],rain:['s10-flood','물에 잠긴 땅이에요. ']};
const harmOf=(plan,i,kinds=HAZARDS)=>HARM[kinds.find(h=>leftOn(plan[i],i)[h]>PLOT_LIMIT)]||['',''];
export const tally=n=>({full:Math.min(n,10),free:Math.max(0,10-n),over:Math.max(0,n-10)});
const easedSum=(plan,i)=>{const e=easedOn(plan[i],i);return e.heat+e.rain;};
export const easedMost=plan=>cityDistricts.reduce((best,_,i)=>easedSum(plan,i)>easedSum(plan,best)?i:best,0);
export const noteHints=(d,facts)=>({
 relief:['놓기 전보다 놓은 뒤에 숫자가 작아진 것을 찾아요.',`더위 ${d.heat} → ${facts.heat}, 빗물 ${d.rain} → ${facts.rain}. 숫자가 줄어든 것은 어느 쪽인가요?`,'남은 보기에서 화살표 뒤 숫자가 더 작은 쪽을 골라요.'],
 limit:['화살표 뒤의 숫자를 봐요. 0이 아니면 아직 남아 있는 거예요.',`놓은 뒤 숫자는 더위 ${facts.heat}, 빗물 ${facts.rain}. 0이 아닌 것은 무엇인가요?`,facts.limits[0]==='none'?'놓은 뒤 숫자가 둘 다 0이에요. 그러면 무엇이 남아 있을까요?':'남은 보기에서 화살표 뒤 숫자가 0이 아닌 쪽을 골라요.'],
});

const row=(kind,n)=>sprite('gauges',kind).repeat(n),guest=(h,calm)=>sprite('weather',GUEST[h][calm?1:0]);
/** Ten places for each promise; what does not fit stands outside the box. A plot in danger is counted with a piece of its ground: the sums alone can look good. c: cityTestCriteria, or only the totals known so far. gap: say how much is still missing. name: the paper is introduced once, before the first test. */
export function promiseHtml(c,{sum=false,gap=true,name=false,cls=''}={}){
 const leaf=sprite('gauges','leaf-check','s10-check'),rule=(what,limit,value,over,body,attrs='',mark='')=>`<div class="s10-rule ${mark} ${value===''?'':over?'s10-over':'s10-kept'}" ${attrs}><b class="s10-what">${what} <small><span ${mark?'data-total-limit':''}>${limit}</span>까지</small></b><strong class="s10-value" ${mark?'data-current-total':''}>${value}</strong>${body}${value!==''&&!over?leaf:''}</div>`;
 const box=h=>{
  const n=c[h]??'',{full,free,over}=tally(n||0);
  return rule(sprite('gauges',h)+NAME[h],10,n,over,`<span class="s10-box">${sprite('gauges',h,'s10-in').repeat(full)}${sprite('gauges',h,'s10-free').repeat(free)}</span>${over?`<span class="s10-spill">${row(h,over)}</span>`:''}`,`data-rule="${h}"`);
 };
 const plots=()=>{const n=new Set(c.danger.map(d=>d.plot)).size;return `<div class="s10-rule s10-lands ${n?'s10-over':'s10-kept'}"><b class="s10-what">위험한 땅</b><strong class="s10-value">${n}</strong><span class="s10-spill">${c.danger.map(d=>`<i class="s10-ground ${HARM[d.hazard][0]}"></i>`).join('')}</span>${n?'':leaf}</div>`;};
 return `<section class="s10-promise stress-criteria ${cls}" role="status" aria-label="우리 도시의 약속" style="--board:url(${picture('board-paper')})">${name?'<h3>우리 도시의 약속</h3>':''}${HAZARDS.map(box).join('')}${sum?rule('더한 값',c.limit,c.total,c.totalExcess,gap?`<p class="criteria-gap">${c.passed?'약속을 모두 지켰어요!':cityTestGaps(c)}</p>`:'','','s10-sum'):''}${c.danger&&!gap?plots():''}</section>`;
}
// The rain sky of the painting stays, the friends in it calm down once the promise is kept.
const inSky=(h,calm)=>`<span class="st-guest s10-sky s10-${h}" data-pose="${GUEST[h][calm?1:0]}">${guest(h,calm)}</span>`;

export function stormStage(ctx){
 const {rec,save}=openStorm(ctx.rec,sourceActivityRecord(ctx.state.records[8]),ctx.example);
 if(rec!==ctx.rec)ctx.rec=rec;if(save)ctx.commit();
 return {0:firstTest,2:repair,4:secondTest,5:explain}[rec.phase](ctx);
}

function firstTest(ctx){
 const {host,frame,on,b,commit,draw,effect,signal}=ctx,rec=ctx.rec,tested=!!rec.before.heat,sent=tested?HAZARDS:rec.sent||[],c=Object.fromEntries(sent.map(h=>[h,evaluateCity(rec.baseline,h).total]));
 const sky=HAZARDS.map(h=>sent.includes(h)?inSky(h,c[h]<=10):`<button type="button" class="st-pick st-ready s10-sky s10-${h}" data-weather="${h}" data-quiet aria-label="${GUEST[h][2]} 보내기">${guest(h)}<b class="st-label">${GUEST[h][2]}</b></button>`).join('');
 frame('내가 만든 도시를 시험해요','폭염과 많은 비가 오면 어느 구역에 영향이 남는지 한 번에 확인해요.',stage({art:'island-storm',cls:`isl s10 s10-test ${tested?'':'s10-wait'}`,board:boardOf('blueprint',`<h2>${tested?'무엇이 남았나요?':'우리 도시는 폭풍을 견딜까요?'}</h2>`),
  scene:plotsHtml(rec.baseline,{as:'span',shown:i=>{const left=leftOn(rec.baseline[i],i);return {heat:sent.includes('heat')?left.heat:0,rain:sent.includes('rain')?left.rain:0};},mark:i=>harmOf(rec.baseline,i,sent)[0]})+'<div class="s10-target"></div>',front:sky+promiseHtml(c,{name:!tested})}),
  '첫 설계 시험',b(tested?'설계 고치기 →':'폭염·많은 비 시험','primary run'),'교육용 시험 모형이에요. 실제 재난의 발생 확률이나 피해 규모를 예측하지 않아요.');
 const send=list=>{
  const now=sendWeather(rec,list);if(!now.length)return;
  if(rec.before.heat){const r=cityTestCriteria(rec.before,rec.before);rec.feedback=r.passed?'약속을 모두 지켰어요! 더 줄여 볼까요?':cityTestGaps(r);}
  else rec.feedback=now[0]==='heat'?'이제 많은 비도 보내 봐요.':'이제 폭염도 보내 봐요.';
  commit();draw();weather(ctx,now);
 };
 on('.run','click',()=>{if(tested){toRepair(rec);commit();draw();}else send(HAZARDS);});
 on('[data-weather]','click',e=>{effect('test');send([e.currentTarget.dataset.weather]);});
 if(!tested)bindDrag(host.querySelector('.stage'),{signal,items:'[data-weather]',zones:'.s10-target',drop:item=>{effect('test');send([item.dataset.weather]);}});
}

// Activity 9 brought facilities to plots; here the beaver is sent to the plot in danger, and then its facility is changed.
const toRepair=rec=>{rec.phase=2;rec.feedback='';delete rec.selected;delete rec.tool;};
function repair(ctx){
 const {frame,on,b,commit,draw,effect}=ctx,rec=ctx.rec,at=cityDistricts[rec.selected]?rec.selected:null;
 const ready=()=>rec.plan.every(Boolean)&&planCost(rec.plan)<=CITY_BUDGET,c=cityTestCriteria(rec.before,both(rec.plan)),again=lookAgain(rec),there=at!==null&&rec.feedback!==SHORT;
 frame('첫 결과를 보고 설계를 고쳐요','위험이 남은 곳을 바꾸거나, 충분하다면 같은 설계를 다시 시험해요.',stage({art:'island-storm',cls:`isl s10 s10-fix ${at===null?'':'s10-sent'}`,board:boardOf('blueprint',`<h2>${rec.feedback===SHORT?'무엇을 뺄까요?':rec.feedback===HERE?'다른 땅은 비버를 옮겨요':at===null?'비버를 어느 땅으로 보낼까요?':cityDistricts[at].name+'에는 무엇이 좋을까요?'}</h2>`),
  scene:plotsHtml(rec.plan,{mark:i=>`${at===i?'selected':''} ${at===null&&again.includes(i)?'s10-worst':''} ${harmOf(rec.plan,i)[0]}`,note:i=>harmOf(rec.plan,i)[1],out:rec.feedback===SHORT})+(there?beaverAt(at,rec.feedback===HERE):''),tray:toolsHtml(at===null?'':rec.plan[at]),front:promiseHtml(c,{sum:true,cls:'s10-tall'})+(there?'':builderHtml(rec,c.passed?'joy':'hello'))+pileHtml(rec.plan)}),
  '설계 고치기',b('다시 시험하기','primary retest',!ready()),'좋은 설계라면 억지로 바꾸지 않아도 돼요. 같은 조건으로 다시 시험해 두 위험에 모두 대비했는지 확인해요.');
 bindIsland(ctx,next=>{rec.plan=next;rec.after={};},true);
 on('.retest','click',()=>{if(!ready())return;rec.phase=4;rec.after=both(rec.plan);const r=cityTestCriteria(rec.before,rec.after);rec.feedback=r.passed?'':cityTestGaps(r);effect(r.passed?'success':'retry');commit();draw();ctx.announce(cityTestFeedback(rec.before,rec.after));weather(ctx,HAZARDS);});
}

function secondTest(ctx){
 const {frame,on,b,commit,draw}=ctx,rec=ctx.rec,c=cityTestCriteria(rec.before,rec.after),valid=c.passed;
 const small=(plan,results,name,cls='')=>`<figure class="s10-small ${cls}"><div class="s10-crop"><div class="s10-land" style="--art:url(${picture('bg-island-storm')})">${plotsHtml(plan,{as:'span',mark:i=>harmOf(plan,i)[0]})}</div></div><figcaption class="st-label"><b>${name}</b><span>${sprite('gauges','heat')}${results.heat.total}</span><span>${sprite('gauges','rain')}${results.rain.total}</span></figcaption></figure>`;
 frame('처음과 같은 조건에서 다시 확인해요','폭염과 많은 비 조건은 그대로예요. 바꾼 것은 도시의 설계뿐이에요.',stage({art:'island-storm',cls:'isl s10 s10-again',board:boardOf('blueprint',`<h2>${valid?'약속을 모두 지켰어요!':'어느 땅을 더 고쳐야 할까요?'}</h2>`),
  front:`<div class="s10-pair">${small(rec.baseline,rec.before,'첫 설계')}${small(rec.plan,rec.after,'고친 설계','s10-second')}</div>${HAZARDS.map(h=>inSky(h,c[h]<=10)).join('')}${promiseHtml(c,{sum:true,gap:false})}`}),
  '다시 시험',b(valid?'내 도시 설명하기 →':'설계를 다시 고치기','primary run'),'숫자는 남아 있는 영향을 합친 가상 단계예요. 낮을수록 이 모형에서 영향이 적어요.');
 on('.run','click',()=>{if(valid){rec.phase=5;rec.feedback='';}else toRepair(rec);commit();draw();});
}

/** One facility in one plot of the learner's own invented city: what it takes away, and what still stays. */
function explain(ctx){
 const {state,frame,on,b,commit,draw,effect,tier,finish}=ctx,rec=ctx.rec,note=rec.note&&typeof rec.note==='object'?rec.note:(rec.note={tries:0});
 if(!Number.isInteger(note.district)||!facilityOf(rec.plan[note.district])){note.district=easedMost(rec.plan);commit();}
 const i=note.district,at=boxOf(i),d=cityDistricts[i],f=facilityOf(rec.plan[i]),facts=responseFacts(d,f),hints=noteHints(d,facts),done=!!(note.reliefOk&&note.limitOk),ask=note.reliefOk?'limit':'relief';
 // The board asks the question (or shows the finished sentence); the guide line only says where to look.
 if(done)rec.feedback='';else if(ask==='relief')rec.feedback||='놓기 전과 놓은 뒤의 수를 비교해 봐요.';
 const icon={heat:sprite('gauges','heat'),rain:sprite('gauges','rain'),both:sprite('gauges','heat')+sprite('gauges','rain'),none:sprite('gauges','leaf-check')};
 const picks=done?'':Object.entries(responseWords[ask==='limit'?'left':'relief']).map(([id,text],k)=>`<button type="button" class="st-pick st-ready s10-pick" data-pick="${ask}:${id}" style="--wait:${k*.25}s"><span class="s10-icons">${icon[id]}</span><b class="st-label">${text}</b></button>`).join('');
 const change=h=>`<div class="s10-change" data-rule="${h}"><b>${NAME[h]}</b><span class="s10-from">${row(h,d[h])}</span><strong>${d[h]}</strong><i>→</i><strong>${facts[h]}</strong><span class="s10-to">${row(h,facts[h])}</span></div>`;
 frame('내 도시의 시설 하나를 설명해요','시설이 가장 많이 덜어 준 구역에서, 줄어든 것과 아직 남은 것을 차례로 골라요.',stage({art:'island',cls:`s10 s10-tell ${done?'s10-told':''}`,board:boardOf('blueprint',`<h2>${done?'내가 남긴 이유':ask==='relief'?'이 시설로 줄어든 것은?':'아직 남아 있는 걱정은?'}</h2><p>${done?note.sentence:`가상 도시의 사례 · ${d.name}의 ${f.name}`}</p>`),
  front:`<div class="s10-near">${houseHtml(f.id)}<b class="isl-name">${d.name}</b></div><section class="s10-changes" style="--board:url(${picture('board-paper')})"><p><span>놓기 전</span><i>→</i><span>놓은 뒤</span></p>${HAZARDS.map(change).join('')}</section><span class="st-guest s10-beaver">${sprite('beaver',done?'joy':'hello')}</span>`,tray:picks}),
  '마지막 설명',b('시험 기록 제출','primary submit',!done),'내가 만든 가상 도시의 사례예요. 영향 단계는 게임 안의 상대값이며 실제 시설의 효과를 잰 값이 아니에요.');
 const near=ctx.host.querySelector('.stage').style;near.setProperty('--cx',(at.x+at.w/2)/100);near.setProperty('--cy',(at.y+at.h/2)/100);
 on('[data-pick]','click',e=>{
  if(e.detail&&tooSoon())return;
  const [kind,id]=e.currentTarget.dataset.pick.split(':'),good=kind==='relief'?id===facts.relief:facts.limits.includes(id);
  note.tries++;note[kind]=id;note[kind+'Ok']=good;
  if(good&&kind==='limit'){note.firstTry=note.tries===2;note.sentence=responseSentence(d,f,note.relief,id);}
  rec.feedback=!good?tier(kind,hints[kind]):kind==='relief'?'맞아요! 이제 놓은 뒤의 수를 봐요.':'';
  effect(good?'success':'retry');commit();if(good&&kind==='relief')answersShown();draw();if(note.limitOk)ctx.announce(note.sentence);
 });
 on('.submit','click',()=>{if(!done)return;state.records[8]??={};sourceActivityRecord(state.records[8]).plan=[...rec.plan];rec.sourcePlan=[...rec.plan];rec.testedPlan=[...rec.plan];rec.verified=true;finish('내 설계를 폭염과 많은 비에 두 번 시험했어요. 같은 조건에서 두 위험에 대비한 최종 도시 설계도를 얻고, 한 구역에서 줄어든 것과 아직 남은 것을 설명했어요.');});
}

/** The saved result as a show: all the weather of a plot falls, the facility turns its share away, the rest stays and is counted into the promise. */
async function weather(ctx,kinds){
 const {host,signal}=ctx,root=host.querySelector('.stage'),run=host.querySelector('.run');if(still())return;
 // Quick taps must not skip the show. Autoplay keeps its own time and would lose its step on a closed button; the show runs at its speed.
 const auto=ctx.playback?.snapshot,t=ms=>auto?.active?ms/auto.speed:ms,hold=!!ctx.rec.before.heat&&!auto?.active;if(hold)run.disabled=true;
 // Until the result is there the line says where to look. Only the words on the page change, and the box keeps its height so that the island does not jump.
 const line=host.querySelector('.activity-feedback'),told=line.textContent;line.style.minHeight=line.offsetHeight+'px';line.textContent='시설이 무엇을 막는지 봐요.';
 const top=root.getBoundingClientRect().top,title=root.querySelector('.st-board h2'),words=title.textContent,faces=kinds.map(h=>root.querySelector(`.s10-${h}`)),rules=kinds.map(h=>root.querySelector(`[data-rule="${h}"]`)),falls=[];
 title.textContent='날씨가 섬을 지나가요!';root.classList.add('s10-raining');rules.forEach(el=>{el.classList.add('s10-counting');el.querySelector('.s10-value').textContent=0;});
 faces.forEach((el,k)=>{const face=el.querySelector('.sp');setPose(face,GUEST[kinds[k]][0]);play(face,[{translate:'0 0',scale:1},{translate:kinds[k]==='heat'?'22% 12%':'-22% 12%',scale:1.18,offset:.3},{translate:kinds[k]==='heat'?'22% 12%':'-22% 12%',scale:1.18,offset:.75},{translate:'0 0',scale:1}],t(1800),signal);});
 root.querySelectorAll('.isl-plot').forEach((plot,n)=>{
  const i=n%6,r=plot.getBoundingClientRect(),eased=easedOn(plot.dataset.facility||null,i),rows=plot.querySelectorAll('.isl-row'),house=plot.querySelector('.isl-house');let k=0;
  for(const h of kinds){
   const far=`${h==='heat'?-r.width*.7:r.width*.7}px ${top-r.bottom}px`,fall=(el,frames,duration)=>falls.push(play(el,[{translate:far,opacity:0},{translate:far,opacity:1,offset:.05},...frames],{duration:t(duration),delay:t(i*60+k++*70),fill:'both'},signal));
   for(let e=0;e<eased[h];e++){
    plot.insertAdjacentHTML('beforeend',`<span class="s10-turned" style="--i:${e}">${sprite('gauges',h)}</span>`);
    fall(plot.lastElementChild,h==='heat'?[{translate:'0 0',opacity:1,offset:.46},{translate:'-70% -150%',opacity:1,offset:.76},{translate:'-150% -90%',scale:.5,opacity:0}]:[{translate:'0 0',opacity:1,offset:.5},{translate:'0 14%',scale:'1.25 .7',opacity:1,offset:.7},{translate:'0 45%',scale:.2,opacity:0}],1240);
   }
   for(const el of rows[HAZARDS.indexOf(h)].children)fall(el,[{translate:'0 0',opacity:1,offset:.76},{translate:'0 -16%',offset:.88},{translate:'0 0',opacity:1}],780);
  }
  if(house&&kinds.some(h=>eased[h]))play(house,[{scale:1},{scale:'1.07 .94'},{scale:1}],{duration:t(320),delay:t(i*60+560)},signal);
 });
 await Promise.all(falls);if(signal.aborted)return;
 // Everything that stayed hops into its ten places, so the total is counted and not only told. A small screen shows the numbers only.
 const island=root.querySelector('.s10-second')||root,rowsOf=h=>[...island.querySelectorAll('.isl-row')].filter((_,n)=>n%2===HAZARDS.indexOf(h)).flatMap(el=>[...el.children]);
 await Promise.all(kinds.flatMap((h,k)=>{const from=rowsOf(h);return [...rules[k].querySelectorAll('.s10-in,.s10-spill .sp')].map((seat,n)=>fly(root,sprite('gauges',h),from[n],seat.offsetWidth?seat:null,{duration:t(360),delay:t(n*28),arc:36,scale:1},signal).then(()=>{if(signal.aborted)return;seat.classList.add('s10-seated');rules[k].querySelector('.s10-value').textContent=n+1;}));}));
 if(signal.aborted)return;
 root.querySelectorAll('.s10-turned').forEach(el=>el.remove());root.classList.remove('s10-raining');rules.forEach(el=>el.classList.remove('s10-counting'));title.textContent=words;line.textContent=told;line.style.minHeight='';faces.forEach(el=>setPose(el.querySelector('.sp'),el.dataset.pose));
 if(hold){run.disabled=false;if(document.activeElement===document.body)run.focus({preventScroll:true});}
}

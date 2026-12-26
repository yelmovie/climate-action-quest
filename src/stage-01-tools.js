import {evidenceSites,observedSites,observationTools,stageGuesses,exampleYears} from './activity-data.js';
import {recordChange,guessRecap,count} from './activity-rules.js';
import {arr,bounded} from './activity-core.js';
import {pictureChart,pictureHints,groupNames,columnName} from './record-pictures.js';
import {sprite,setPose,boardOf,stage,bindDrag,bindSteer,loop,play,wait,still,picture,guessScreen,answersShown,tooSoon} from './stage-kit.js';

/** Activity 1: four observation tools, four places, four different hands-on games.
 *  One progress value (rec.reveal, 0-100) runs from the earlier period to the later one. The game, the two period tabs,
 *  the keyboard slider and autoplay all drive that same value, so every way in reaches the same record. */
const site=id=>evidenceSites.find(s=>s.id===id),sum=list=>list.reduce((n,v)=>n+v,0),none=()=>Array(4).fill(null);
const SUNS=[sum(site('summer').past),sum(site('summer').now)],TIED=40;
export const sunsAt=p=>[Math.round(Math.min(1,p/50)*SUNS[0]),Math.round(Math.max(0,(p-50)/50)*SUNS[1])];
export const progressOf=(past,now)=>past/SUNS[0]*50+now/SUNS[1]*50;
const pile=(values,n)=>values.map(v=>{const take=Math.min(v,n);n-=take;return take||null;});
/** What the picture chart already shows at progress p; null = not looked at yet. */
export function shownAt(id,p){
 const s=site(id);
 if(id==='summer')return sunsAt(p).map((n,late)=>pile(late?s.now:s.past,n));
 if(id==='cold')return [s.past,p>=50?s.now:none()];
 const seen=[Math.min(1,p/(id==='sea'?TIED:50)),Math.max(0,(p-50)/50)].map(part=>Math.floor(part*4+1e-6));
 return [s.past,s.now].map((values,late)=>values.map((v,i)=>i<seen[late]?v:null));
}
/** Dragging the sun: which day, how far through it, and how deep the snow lies then. */
export function skyAt(p){
 const day=p>=50?1:0,time=(p-day*50)/50,slot=Math.min(3,Math.floor(time*4)),v=(day?site('snow').now:site('snow').past)[slot];
 return {day,time,slot,height:Math.round(v*Math.min(1,(time*4-slot)/.75))};
}
export const colderDays=()=>site('cold').past.flatMap((v,i)=>site('cold').now[i]<v?[i]:[]);
export const highestMark=()=>Math.max(...site('sea').past);
// The water climbs to each year's level and rests there before the next year comes in.
function waterAt(p){
 const s=site('sea'),late=p>50,part=late?(p-50)/50:Math.min(1,p/TIED),values=late?s.now:s.past,at=Math.min(3.999,part*4),i=Math.floor(at),from=i?values[i-1]:late?s.past[3]:0,u=Math.min(1,(at-i)/.55);
 return {late,year:i,level:from+(values[i]-from)*(1-(1-u)**2)};
}

const RAIL={summer:'shelter',snow:'snow-ruler',cold:'thermo',sea:'tide-pole'},ART={summer:'hill',snow:'yard-day',cold:'frost',sea:'quay'},FRIENDS=['rabbit','hedgehog','duck','kitten'];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

/** The prediction: the known year shows its own suns, the learner fills the other year. More, fewer or as many is the answer. */
export const guessOf=n=>{const known=site('summer').past[0];return n>known?0:n<known?1:2;};
function predict(ctx){
 const {host,on}=ctx,row=(year,when,n,more='')=>`<div class="s1-row"><b>${year}년<small>${when}</small></b><span class="s1-suns">${Array.from({length:8},(_,i)=>`<i class="${i<n?'s1-lit':''}"></i>`).join('')}${more}</span></div>`;
 guessScreen(ctx,stageGuesses[0],{art:'hill',board:'wood',cls:'s1-guess',
  tray:`<div class="s1-sheet" style="--sun:url(${picture('one-sun')})"><span class="s1-peek" aria-hidden="true">${sprite('squirrel','point')}</span>${row(exampleYears.past[0],'30년 전',site('summer').past[0])}${row(exampleYears.now[0],'요즘',0,`<input type="range" class="s1-fill" min="0" max="8" value="0" aria-label="${exampleYears.now[0]}년의 더운 날 예상" aria-valuetext="해 0개">`)}<p class="pc-badge"><b>가상 자료 · 상대 단계 0~8</b></p></div>`,
  mark:set=>on('.s1-fill','input',e=>{const n=+e.currentTarget.value;e.currentTarget.setAttribute('aria-valuetext',`해 ${n}개`);host.querySelectorAll('.s1-row:last-of-type i').forEach((el,i)=>el.classList.toggle('s1-lit',i<n));set(guessOf(n));})});
}

export function toolStage(ctx,guessing){
 const {host,commit,tier,gate,rests,say,effect,announce,on,frame,draw,finish,b,signal}=ctx,rec=ctx.rec;
 if(guessing)return predict(ctx);
 const sites=observedSites.map(i=>evidenceSites[i]),total=sites.length,own=list=>arr(list).filter((id,i,all)=>sites.some(s=>s.id===id)&&all.indexOf(id)===i);
 rec.collected=own(rec.collected);rec.compared=own(rec.compared);if(!observedSites.includes(rec.open))rec.open=observedSites[0];
 const s=evidenceSites[rec.open],t=observationTools[s.id],got=rec.collected.includes(s.id),asking=!got&&rec.compared.includes(s.id),done=rec.collected.length===total;
 rec.reveal=got||asking?100:Math.min(99,bounded(rec.reveal,100));
 const names=groupNames(s),next=observedSites.find(i=>!rec.collected.includes(evidenceSites[i].id));

 const rail=`<nav class="s1-rail" aria-label="관측 도구 고르기">${observedSites.map(i=>{const x=evidenceSites[i],tool=observationTools[x.id],has=rec.collected.includes(x.id);return `<button type="button" class="s1-tool ${rec.open===i?'selected':''} ${has?'correct':''}" data-site="${i}" aria-label="${tool.label}, ${tool.name}${has?', 수첩에 담았어요':''}"><span class="s1-pic">${sprite('tools',RAIL[x.id])}</span><b>${tool.label}</b>${has?'<i class="s1-tick" aria-hidden="true">✓</i>':''}</button>`;}).join('')}</nav>`;
 const tab=(n,word,on)=>`<button type="button" class="s1-tab ${on?'selected':''}" data-period="${n}" aria-pressed="${on}" aria-label="${word} 기간 보기: ${names[n].join(' ').trim()}">${word} 기간 보기<span class="s1-long"> · ${names[n][0]}</span></button>`;
 const note=(shown,late,cls='')=>`<section class="s1-note ${cls}" aria-label="관측 수첩"><div class="s1-tabs" role="group" aria-label="기간 골라 보기">${tab(0,'이전',!late)}${tab(1,'나중',late)}</div><div class="s1-sheet">${pictureChart(s,{shown})}</div></section>`;
 const show=(title,body,action)=>frame(title,t.goal,body,`관측 수첩 ${rec.collected.length} / ${total}`,action,'도시와 기록은 모두 이 게임을 위해 만든 가상 자료예요. 1991년과 2021년 같은 해는 예시 연도예요.');
 const button=done?b('관측 마무리','primary submit'):b('다음 도구 →','primary next-site',!got);
 if(got||asking)question();else explore();
 on('[data-site]','click',e=>{const i=+e.currentTarget.dataset.site;if(i===rec.open||tooSoon(400))return;rec.open=i;rec.reveal=0;rec.feedback='';commit();draw();});
 on('.next-site','click',()=>{if(next===undefined||!got)return;answersShown();rec.open=next;rec.reveal=0;rec.feedback='';commit();draw();if(!ctx.playback.snapshot.active)host.querySelector('[data-meet]')?.focus({preventScroll:true});});
 on('.submit','click',()=>{if(done)finish('네 가지 관측 도구로 옛날과 요즘, 어제와 오늘의 기록을 견주었어요. 다음에는 이 기록으로 어떤 말을 할 수 있는지 살펴봐요.');});

 // Both periods lie side by side, big. The learner says what changed in this record's own words.
 function question(){
  show(t.ask,stage({art:ART[s.id],cls:`s1 s1-${s.id} s1-asking ${got?'s1-got':''}`,board:boardOf('wood',`<h2>${got?t.found:t.ask}</h2>`),
   front:rail+note([s.past,s.now],true,'big')+`<span class="st-guest s1-guest">${sprite('squirrel',got?'basket-joy':'point')}</span>`,
   tray:got?'':Object.entries(t.says).map(([id,text])=>`<button type="button" class="st-pick st-sign" data-pick="see:${id}"><span>${text}</span></button>`).join('')}),button);
  const chart=host.querySelector('.pc');
  on('[data-period]','click',e=>{const n=e.currentTarget.dataset.period;chart.dataset.focus=chart.dataset.focus===n?'':n;marks(n==='1');});
  on('[data-pick]','click',e=>{
   if(got||tooSoon()||rests())return;const picked=e.currentTarget.dataset.pick.split(':')[1];
   if(picked!==recordChange(s)){say(tier('see:'+s.id,pictureHints(s)));return;}
   rec.seen={...rec.seen,[s.id]:picked};rec.collected.push(s.id);
   rec.feedback=s.clue+(s.id==='summer'&&Number.isInteger(rec.guess)?' '+guessRecap(0,rec.guess):'')+(rec.collected.length===total?` ${count(total)} 기록을 모두 담았어요.`:'');
   commit();effect('collect');draw();if(!ctx.playback.snapshot.active)host.querySelector('.activity-next .button:not(:disabled)')?.focus({preventScroll:true});announce(t.found+' '+rec.feedback);
  });
  if(!got)gate('see:'+s.id,{pick:'[data-pick]',look:'[data-period]',each:true,seen:tab=>{chart.dataset.focus=tab.dataset.period;return chart;},opened(){chart.dataset.focus='';}});
 }
 function marks(late){host.querySelectorAll('[data-period]').forEach(el=>{const mine=(el.dataset.period==='1')===late;el.classList.toggle('selected',mine);el.setAttribute('aria-pressed',String(mine));});}

 // Meet the tool first (what does it measure?), then play through the earlier and the later period.
 function explore(){
  const tool=TOOLS[s.id];let met=rec.reveal>0,closing=false;
  const words=()=>met?`<h2>${t.does}</h2><p>${t.goal}</p>`:`<h2>${t.wonder}</h2>`;
  show(t.does,stage({art:ART[s.id],cls:`s1 s1-${s.id} ${met?'s1-met':''}`,board:boardOf('wood',words()),scene:tool.scene?.()||'',
   front:rail+`<div class="s1-field">${tool.front()}${tool.tray?.()||''}</div>`+note(met?shownAt(s.id,rec.reveal):[none(),none()],rec.reveal>=50)+`<label class="s1-slider"><span class="st-hidden">이전 기간에서 나중 기간으로 넘기기</span><input class="compare-slider" type="range" min="0" max="100" value="${rec.reveal}"></label>`}),button);
  const root=host.querySelector('.stage'),slider=host.querySelector('.compare-slider'),sheet=host.querySelector('.s1-sheet');let drawn='';
  const paint=()=>{const p=rec.reveal,shown=met?shownAt(s.id,p):[none(),none()],key=JSON.stringify(shown);slider.value=p;marks(p>50||(p===50&&s.id==='cold'));if(key!==drawn){drawn=key;sheet.innerHTML=pictureChart(s,{shown});}game.paint(p,met);};
  const line=text=>{rec.feedback=text;host.querySelector('.activity-feedback').textContent=text;};
  // Saved in steps of five: a finger drives this on every frame.
  const set=p=>{const kept=Math.floor(rec.reveal/5);rec.reveal=clamp(p,0,100);if(Math.floor(rec.reveal/5)!==kept)commit();paint();};
  // A quick second tap must not press the tab that has just come up under the finger.
  const greet=()=>{if(met)return;met=true;answersShown();root.classList.add('s1-met');host.querySelector('.st-board').innerHTML=words();line(t.how);effect('connect');announce(`${t.does}. ${t.goal}`);game.start();paint();};
  // Everything has been seen: keep it, then ask. A finger still on the screen cannot answer by accident.
  const arrive=async(pause=0)=>{if(closing)return;closing=true;await wait(pause,signal);if(signal.aborted)return;answersShown();if(!rec.compared.includes(s.id))rec.compared.push(s.id);rec.reveal=100;rec.feedback='';commit();effect('connect');draw();if(!ctx.playback.snapshot.active)host.querySelector('[data-pick]')?.focus({preventScroll:true});};
  const kit={root,host,signal,rec,set,arrive,greet,line,say,tier,effect,on,get met(){return met;},get closing(){return closing;}};
  const game=tool.play(kit);
  on('[data-meet]','click',greet);
  // The tabs, the slider and autoplay go straight to a period; they end what the game has in the air.
  const jump=p=>{if(closing)return;if(!met)greet();game.stop?.();set(p);if(p<100)game.start(p);};
  on('.compare-slider','input',e=>{const p=+e.target.value;if(closing)return;if(!met){met=true;root.classList.add('s1-met');host.querySelector('.st-board').innerHTML=words();}game.stop?.();set(p);});
  on('.compare-slider','change',()=>{if(rec.reveal>=90)arrive();else if(!ctx.playback.snapshot.active)game.start(rec.reveal);});
  on('[data-period]','click',e=>{if(tooSoon())return;if(e.currentTarget.dataset.period==='1'){jump(100);arrive();}else jump(0);});
  paint();if(met)game.start(rec.reveal);
 }
}

const TOOLS={
 // Hot days rain down as suns: a few in the four earlier years, a downpour in the later ones.
 summer:{
  front:()=>`<button type="button" class="s1-meet s1-shelter" data-meet data-quiet aria-label="하얀 상자 열어 보기">${sprite('tools','shelter')}<b class="st-label">${observationTools.summer.name}</b></button><span class="s1-catcher">${sprite('squirrel','basket')}</span><b class="s1-when st-label"></b>`,
  play({root,signal,rec,set,arrive,effect,on}){
   const field=root.querySelector('.s1-field'),catcher=root.querySelector('.s1-catcher'),body=catcher.firstElementChild,box=root.querySelector('.s1-shelter .sp'),when=root.querySelector('.s1-when');
   let running=false,x=.42,goal=.42,facing=1,pose='',suns=[],clock=.3,rest=0;
   const look=name=>{if(pose!==name){pose=name;setPose(body,name==='run'?['basket-run1','basket-run2']:name);}};
   const label=()=>{const late=still()?rec.reveal>50:sunsAt(rec.reveal)[0]>=SUNS[0];when.textContent=groupNames(site('summer'))[late?1:0][0];root.classList.toggle('s1-hot',late);};
   bindSteer(field,{signal,at:p=>{goal=clamp(p.x,.12,.94);},skip:'button,input,label'});
   document.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d&&running&&!e.target.closest?.('input,select,dialog'))goal=clamp(goal+d*.12,.12,.94);},{signal});
   const drop=()=>{const el=document.createElement('span');el.className='s1-sun';el.innerHTML=sprite('tools','hot-sun');field.append(el);suns.push({el,x:.14+Math.random()*.78,y:-.12,sway:Math.random()*6.3,state:'fall'});};
   // Caught suns, and the ones that rested on the grass, fly to the next free place of their year on the chart.
   async function keep(sun,soft){
    sun.state='fly';if(!soft){effect('tap');body.animate?.([{scale:'1'},{scale:'1.08 .94'},{scale:'1'}],220);look('basket-joy');}
    const waiting=suns.filter(o=>o.state==='fly').length-1,[past,now]=sunsAt(rec.reveal),late=past>=SUNS[0],values=late?site('summer').now:site('summer').past;let left=(late?now:past)+waiting,col=0;while(col<3&&left>=values[col])left-=values[col++];
    const from=sun.el.getBoundingClientRect(),to=root.querySelectorAll('.pc-col')[(late?4:0)+col]?.getBoundingClientRect();
    if(to)await play(sun.el,[{translate:'0 0',scale:1},{translate:`${(to.x+to.width/2-from.x-from.width/2)*.5}px ${(to.y+to.height*.5-from.y-from.height/2)*.5-40}px`,scale:1.15},{translate:`${to.x+to.width/2-from.x-from.width/2}px ${to.y+to.height*.5-from.y-from.height/2}px`,scale:.45}],{duration:soft?620:460},signal);
    if(signal.aborted||!suns.includes(sun))return;suns=suns.filter(o=>o!==sun);sun.el.remove();
    const [a,b]=sunsAt(rec.reveal);if(a<SUNS[0]){set(progressOf(a+1,0));if(a+1===SUNS[0]){rest=1.5;effect('collect');label();}}else{set(progressOf(SUNS[0],b+1));if(b+1===SUNS[1]){running=false;look('basket-joy');effect('collect');arrive(900);}}
   }
   loop(signal,(dt,now)=>{
    if(!running)return;const step=Math.sign(goal-x)*Math.min(Math.abs(goal-x),dt*1.25);x+=step;
    if(Math.abs(step)>.001){facing=Math.sign(step);look('run');}else if(pose==='run')look('basket');
    catcher.style.left=x*100+'%';body.style.transform=facing<0?'scaleX(-1)':'';
    const [a,b]=sunsAt(rec.reveal),late=a>=SUNS[0],have=late?b:a,all=SUNS[late?1:0];
    if((rest-=dt)<=0&&have+suns.length<all&&(clock-=dt)<=0){drop();clock=late?.24:.52;}
    for(const sun of suns){
     if(sun.state==='fall'){sun.y+=dt*(late?.5:.42);const sx=sun.x+Math.sin(now*2.4+sun.sway)*.012;sun.el.style.left=sx*100+'%';sun.el.style.top=sun.y*100+'%';if(sun.y>.6&&sun.y<.86&&Math.abs(sx-x-facing*.03)<.075)keep(sun);else if(sun.y>=.88){sun.state='rest';sun.rest=.8;}}
     else if(sun.state==='rest'&&(sun.rest-=dt)<=0)keep(sun,true);
    }
   });
   return {start(){setPose(box,'shelter-open');label();if(still()){set(50);label();root.querySelector('[data-period="1"]').classList.add('st-ready');return;}running=true;},stop(){suns.forEach(o=>o.el.remove());suns=[];running=false;},
    paint(p,met){if(met){setPose(box,'shelter-open');label();}catcher.style.left=x*100+'%';}};
  }},
 // The sun is the clock: push it across the sky and the day goes by. Snow falls only when the record says so.
 snow:{
  scene:()=>`<i class="s1-night" style="background-image:url(${picture('bg-yard-night')})"></i>`,
  front:()=>`<i class="s1-bank" style="background-image:url(${picture('snow')})"></i><button type="button" class="s1-meet s1-ruler" data-meet data-quiet aria-label="줄무늬 막대 살펴보기">${sprite('tools','snow-ruler')}<b class="st-label">${observationTools.snow.name}</b></button><span class="s1-flakes" aria-hidden="true">${Array.from({length:34},(_,i)=>`<i style="--x:${(i*37)%100}%;--s:${10+i*7%13}px;--t:${2.4+i*3%7*.32}s;--d:-${i*11%29*.17}s"></i>`).join('')}</span><span class="s1-cloud">${sprite('weather','snow-cloud')}</span><span class="s1-orb" data-orb>${sprite('weather','sun')}<b class="st-label"></b></span>`,
  play({root,signal,rec,set,arrive,effect}){
   const orb=root.querySelector('.s1-orb'),face=orb.firstElementChild,when=orb.lastElementChild,s=site('snow');let live=false,held=false,goal=0,pause=0,shown='';
   const field=root.querySelector('.s1-field'),[a,b]=[.12,.88];
   const put=p=>{const {day,time,slot,height}=skyAt(p);orb.style.left=(a+(b-a)*time)*100+'%';orb.style.top=(62-Math.sin(Math.PI*time)*34)+'%';const key=day+':'+slot;if(key!==shown){shown=key;setPose(face,slot===3?'moon':'sun');when.textContent=`${s.periods[day]} ${s.groups[slot]}`;}
    root.style.setProperty('--dark',String(clamp((time-.55)/.3)));root.style.setProperty('--deep',String(height/8));root.classList.toggle('s1-snowing',height>0);};
   const steer=e=>{const r=field.getBoundingClientRect();goal=clamp(((e.clientX-r.left)/r.width-a)/(b-a));};
   orb.addEventListener('pointerdown',e=>{if(!live||e.button||!e.isPrimary)return;held=true;orb.setPointerCapture(e.pointerId);orb.classList.add('st-held');steer(e);},{signal});
   orb.addEventListener('pointermove',e=>{if(held)steer(e);},{signal});
   for(const type of ['pointerup','pointercancel','lostpointercapture'])orb.addEventListener(type,()=>{held=false;orb.classList.remove('st-held');},{signal});
   document.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'||!live||e.target.closest?.('input,select,dialog'))return;e.preventDefault();goal=clamp(skyAt(rec.reveal).time+.12);held='key';},{signal});
   loop(signal,dt=>{
    if(!live||(pause-=dt)>0||!held)return;const {day,time}=skyAt(rec.reveal),t=Math.min(goal,time+dt*.52);if(t<=time)return;
    if(t<.995){set(day*50+t*50);return;}
    held=false;orb.classList.remove('st-held');goal=0;
    if(!day){set(50);pause=.7;effect('connect');orb.classList.add('s1-new');setTimeout(()=>orb.classList.remove('s1-new'),700);}else{live=false;set(100);effect('collect');arrive(1700);}
   });
   return {start(){live=true;orb.classList.add('s1-live');},stop(){live=false;held=false;},paint:put};
  }},
 // Four friends, four thermometers. This week's red line is compared with last week's mark; the colder friends get a scarf.
 cold:{
  front:()=>`<div class="s1-friends">${FRIENDS.map((n,i)=>`<button type="button" class="s1-friend" data-friend="${i}" data-quiet aria-label="${site('cold').groups[i]}요일 친구에게 목도리 둘러 주기"><span class="s1-glass">${sprite('tools','thermo')}<i class="s1-red"></i><i class="s1-last"></i></span>${sprite('friends',n+'-ok','s1-body')}<b class="st-label">${site('cold').groups[i]}요일</b></button>`).join('')}</div><b class="s1-when st-label"></b><button type="button" class="s1-meet s1-cover" data-meet data-quiet aria-label="온도계 살펴보기"></button>`,
  tray:()=>`<button type="button" class="st-pick s1-scarf" data-scarf aria-label="목도리">${sprite('tools','scarf')}</button>`,
  play({root,signal,rec,set,arrive,effect,say,tier,line,on}){
   const s=site('cold'),friends=[...root.querySelectorAll('.s1-friend')],when=root.querySelector('.s1-when'),cold=colderDays(),given=new Set();let live=false;
   const dress=i=>given.has(i)?'-scarf':live&&cold.includes(i)?'-cold':'-ok';
   const put=p=>{const late=p>=50,values=late?s.now:s.past;when.innerHTML=late?`${s.periods[1]}<small>${s.periods[0]}</small>`:s.periods[0];if(p>=100)cold.forEach(i=>given.add(i));if(p<50)given.clear();
    friends.forEach((el,i)=>{el.style.setProperty('--v',values[i]);setPose(el.querySelector('.s1-body'),FRIENDS[i]+(late?dress(i):'-ok'));el.disabled=!live;});root.classList.toggle('s1-week',late);};
   const give=i=>{
    if(!live||given.has(i))return;
    if(!cold.includes(i)){friends[i].classList.remove('try-again');void friends[i].offsetWidth;friends[i].classList.add('try-again');say(tier('scarf',['점선은 지난주 온도예요. 빨간 줄이 점선보다 내려간 친구를 찾아요.',`${s.groups[i]}요일은 빨간 줄이 지난주 점선과 같아요. 점선 아래로 내려간 요일이 있어요.`,'빨간 줄 끝과 점선 사이가 벌어진 친구가 둘 있어요.']));return;}
    given.add(i);effect('place');set(50+given.size/cold.length*50*(given.size<cold.length?1:.99));if(given.size===cold.length){live=false;set(100);effect('collect');arrive(1100);}
   };
   on('[data-friend]','click',e=>give(+e.currentTarget.dataset.friend));
   on('[data-scarf]','click',()=>line('목도리를 둘러 줄 친구를 눌러요.'));
   bindDrag(root,{signal,items:'[data-scarf]',zones:'.s1-friend',drop:(_,zone)=>give(+zone.dataset.friend)});
   return {async start(){if(rec.reveal<50){set(1);await wait(1500,signal);if(signal.aborted||rec.reveal>=50)return;effect('connect');set(50);}live=true;put(rec.reveal);},stop(){live=false;},paint:put};
  }},
 // The old water leaves marks on the wall. A ribbon on the highest one shows at a glance where today's water stands.
 sea:{
  front:()=>{const s=site('sea'),levels=[...new Set(s.past)].sort();return `<div class="s1-wall"><button type="button" class="s1-meet s1-pole" data-meet data-quiet aria-label="긴 자 살펴보기">${sprite('tools','tide-pole')}<b class="st-label">${observationTools.sea.name}</b></button>${levels.map(v=>`<button type="button" class="s1-mark" data-mark="${v}" data-quiet style="--v:${v}" aria-label="물 자국 ${v}단계: ${s.past.flatMap((n,i)=>n===v?[columnName(s,0,i)]:[]).join(', ')}"><i style="background-image:url(${picture('water')})"></i><b>${s.past.flatMap((n,i)=>n===v?[columnName(s,0,i).replace(/^(..)(..)년$/,'<span>$1</span>$2')]:[]).join('·')}년</b></button>`).join('')}<span class="s1-tied">${sprite('tools','ribbon')}</span><span class="s1-swimmer">${sprite('lab','otter')}</span><i class="s1-flood" style="background-image:url(${picture('water')})"></i></div><b class="s1-when st-label"></b>`;},
  tray:()=>`<button type="button" class="st-pick s1-ribbon" data-ribbon aria-label="초록 리본">${sprite('tools','ribbon')}</button>`,
  play({root,signal,rec,set,arrive,effect,say,tier,line,on}){
   const s=site('sea'),when=root.querySelector('.s1-when'),marks=[...root.querySelectorAll('.s1-mark')];let flowing=false,tying=false;
   const put=(p,met)=>{const {late,year,level}=waterAt(p);root.style.setProperty('--level',String(level/8));when.textContent=met?`${columnName(s,late,year)} 바닷물`:'';root.classList.toggle('s1-tide',p>=50);const seen=shownAt('sea',p)[0];marks.forEach(el=>{el.classList.toggle('seen',seen.includes(+el.dataset.mark));el.disabled=!tying;});};
   const tie=v=>{
    if(!tying)return;
    if(v!==highestMark()){say(tier('ribbon',['물 자국이 두 줄이에요. 더 높은 줄은 어느 쪽인가요?','자국 옆의 해를 읽어 봐요. 물이 가장 높이 올라왔던 해의 자국을 찾아요.','방금 묶은 자국보다 위에 자국이 하나 더 있어요.']));return;}
    tying=false;effect('place');set(50);line('요즘 바닷물은 리본보다 높을까요, 낮을까요?');flowing=true;
   };
   on('[data-mark]','click',e=>tie(+e.currentTarget.dataset.mark));
   on('[data-ribbon]','click',()=>{if(tying)line('리본을 묶을 물 자국을 눌러요.');});
   bindDrag(root,{signal,items:'[data-ribbon]',zones:'.s1-mark.seen',drop:(_,zone)=>tie(+zone.dataset.mark)});
   const ask=()=>{tying=true;flowing=false;root.classList.add('s1-tying');put(rec.reveal,true);};
   loop(signal,dt=>{
    if(!flowing)return;const p=rec.reveal,early=p<50,next=p+dt*(early?TIED/3.8:50/4.6);
    if(early&&next>=TIED){set(TIED);ask();effect('connect');}else if(next>=100){flowing=false;set(100);effect('collect');arrive(900);}else set(next);
   });
   return {start(){if(still()){if(rec.reveal<TIED)set(TIED);if(rec.reveal<50){ask();return;}root.querySelector('[data-period="1"]').classList.add('st-ready');return;}if(rec.reveal>=TIED&&rec.reveal<50)ask();else flowing=true;},stop(){flowing=false;tying=false;root.classList.remove('s1-tying');},paint:put};
  }}
};

import {dailyCases,dailyRounds,dailyMetrics} from './activity-data.js';
import {arr,bounded} from './activity-core.js';
import {voiceLines} from './voice-lines.js';
import {sprite,setPose,boardOf,stage,bindDrag,play,wait,still,picture} from './stage-kit.js';

/** Activity 7: one day in five painted places. The three spots of a picture are its three choices: the squirrel is carried
 *  there (or walks there by itself after a tap), the place answers, and smoke, hearts and crates pile up as high as the bars stood.
 *  places: the choice at the left, the middle and the right. ouch: how a spot that gives up safety feels.
 *  adult: the bear [x, foot, width in %, the outline of what stands in front of it]. mid: where the three spots are, if not at the usual places.
 *  air: what always moves here; fx: what each choice sets going, by choice. Both are [movement, x, y, width in %, colour or sheet/pose]. */
export const SCENES=[
 {art:'day-morning',places:[2,1,0],idle:'basket',ouch:['hot','눈이 피곤해요!'],air:[['light',84,34,34,'#fff0b066']],
  fx:[[['light',84,36,54,'#ffe48a'],['light',74,86,40,'#ffd36b99']],[['light',49.5,17,34,'#ffd874'],['light',37,29,26,'#ffd874'],['light',59.5,41,22,'#ffd874']],[['dark',17,60,56]]]},
 {art:'day-road',places:[1,0,2],idle:'basket',ouch:['cold','차가 무서워요!'],air:[['fall',36,14,2.4,'bridge/leaf'],['fall',61,10,2,'bridge/leaf'],['fall',12,16,2.2,'bridge/leaf']],
  fx:[[['rise',45,50,3,'gauges/heart'],['rise',55,52,2.4,'gauges/heart']],[['rise',2.6,58,5,'gauges/smoke'],['rise',4,60,4,'gauges/smoke'],['rise',2,57,6,'gauges/smoke']],[['alarm',85,54,44,'#ff5a3c']]],spot:{2:[84,72]},mid:[20,47,80],
  adult:[35.4,58.2,11.4,'28% 82%,28% 38%,32.3% 38%,32.9% 47%,33.4% 51.2%,34.3% 49.9%,35.7% 49.3%,36.7% 50.5%,37.7% 50.6%,38.7% 51.3%,39.6% 53%,39.9% 55.5%,40.6% 57%,41.4% 60%,40% 66%,36% 82%']},
 {art:'day-lunch',places:[1,2,0],idle:'basket',ouch:['cold','배가 고파요!'],air:[['steam',85.5,42,6],['steam',80,43,5],['steam',10,34,6]],
  fx:[[['light',86,46,34,'#fff0b0']],[['rise',27,46,4.6,'gauges/smoke'],['rise',26,45,3.6,'gauges/smoke'],['rise',28,46,5.4,'gauges/smoke']],[['alarm',47,52,34,'#ff7a4c']]]},
 {art:'day-heat',places:[0,2,1],idle:'hot',ouch:['hot','너무 더워요!'],air:[['light',60.5,7,30,'#fff3a8'],['steam',44,58,9],['steam',56,60,10],['steam',50,66,8]],
  fx:[[['drip',22.6,50,1.9,'gauges/rain'],['drip',24.4,50,1.5,'gauges/rain'],['drip',21,50,1.4,'gauges/rain']],[['light',86,48,40,'#9fe6ff']],[['alarm',50,62,50,'#ff6a2c'],['light',60.5,7,60,'#ffd23c']]]},
 {art:'day-bag',places:[0,1,2],idle:'point',ouch:['hot','어깨가 아파요!'],air:[['light',14,14,30,'#fff0b055'],['light',97,14,22,'#fff0b055']],
  fx:[[['spark',8,32,4.4,'gauges/star'],['spark',20,37,3.4,'gauges/star'],['spark',25.5,29,3.8,'gauges/star']],[['light',50,30,50,'#ffe9a8']],[['alarm',86,48,40,'#ff6a3c']]],
  adult:[18.9,44.5,14.5,'0% 60%,0% 26%,7.5% 25.7%,12.8% 27%,14.2% 37.4%,15.8% 39.5%,15.9% 35.3%,18% 35.3%,18.1% 33.9%,20.4% 33.9%,20.5% 35.3%,22.8% 35.3%,23.1% 34.8%,23.6% 34.6%,22.5% 31%,22.3% 28%,23% 26.6%,24.2% 26.7%,24.7% 28.2%,25.3% 27%,27.2% 26.4%,27.9% 28.5%,27.2% 34.8%,28.4% 36%,29.8% 42.5%,30% 60%']},
];
export const PILES=['smoke','heart','crate'];
const MID=[20,50,80],HOME=[50,89.5],WALK=700,BURDEN='이 선택은 기후 부담이 크고 자원도 많이 써요. 다른 선택과 비교해 봐요.';
/** Where the feet stop: beside the pile of a safe spot, in the middle of an unsafe one. The outer two keep clear of the edges a 4:3 screen cuts off. */
const inner=at=>(1-at)*2;
export const spotOf=(scene,at,unsafe)=>scene.spot?.[at]||[(scene.mid||MID)[at]-(unsafe?0:7-inner(at)),at===1?78:84];
export const pileOf=([,values,unsafe])=>unsafe?[]:values;
export const dayWords=values=>dailyMetrics.map((m,i)=>`${m.name} ${m.words[values[i]-1]}.`).join(' ');
export const lesson=(item,choice)=>item.options[choice][1][0]===3?BURDEN:item.reason;
export const dayHints=(item,choice)=>[voiceLines['retry-6'].text,`장면을 다시 읽어요. ‘${item.situation}’ 내 몸과 다른 사람을 지키는 선택은 무엇일까요?`,`‘${item.options[choice][0]}’는 건강이나 안전을 포기하는 선택이에요. 다른 두 선택 중에서 골라요.`];

const piece=([move,x,y,w,look=''],i)=>{const at=`--x:${x}%;--y:${y}%;--w:${w}%;--i:${i}`;return look.includes('/')?sprite(...look.split('/'),`s7-fx s7-${move}`,at):`<i class="s7-fx s7-${move}" style="${at};--c:${look}" aria-hidden="true"></i>`;};
// The metric's name on the shelf, in two lines; a phone keeps only the word that is not in <i>.
const shelfName=name=>{const [a,z]=name.split(/[ ·]/);return `<small>${name.includes('·')?`<b>${a}<i>·</i></b><i>${z}</i>`:`<i>${a}</i><b>${z}</b>`}</small>`;};
const middle=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width];};
// Outlive a redraw: the spots already tried in this scene (their piles stay up to be compared), a landing to celebrate, the scene last shown.
let tried={round:-1,at:[]},landed=false,shown=-1;

export function dayStage(ctx){
 const {host,on,b,frame,draw,commit,effect,tier,gate,rests,announce,replay,recordRound,signal}=ctx,rec=ctx.rec;
 const total=dailyRounds.length,summary='건강과 안전을 지키며 다섯 가지 생활 장면에서 선택하고 결과를 비교했어요.';
 rec.round=bounded(rec.round,total);rec.choices=arr(rec.choices);
 if(rec.round>=total){replay(summary);return;}
 const caseIndex=dailyRounds[rec.round],item=dailyCases[caseIndex],scene=SCENES[rec.round],picked=rec.picked===undefined?null:bounded(rec.picked,2),option=picked===null?null:item.options[picked],unsafe=!!option?.[2];
 if(tried.round!==rec.round||picked===null)tried={round:rec.round,at:[]};
 if(picked!==null&&!tried.at.includes(picked))tried.at.push(picked);
 const fresh=landed,turned=shown!==rec.round;landed=false;shown=rec.round;
 if(SCENES[rec.round+1])new Image().src=picture('bg-'+SCENES[rec.round+1].art);

 const mid=scene.mid||MID,stand=at=>{const [x,y]=at<0?HOME:spotOf(scene,at,item.options[scene.places[at]][2]);return {'--sx':x,'--sy':y,'--at':at<0?1:at};};
 const css=vars=>Object.entries(vars).map(([k,v])=>`${k}:${v}`).join(';');
 const pose=!option?scene.idle:unsafe?scene.ouch[0]:option[1][0]===3?'basket':'basket-joy';
 const spots=scene.places.map((choice,at)=>{
  const [text,,danger]=item.options[choice],been=tried.at.includes(choice),here=choice===picked;
  return `<i class="s7-zone ${here?'s7-now':''}" data-to="${choice}" style="--mx:${mid[at]};${css(stand(at))}"></i><button type="button" class="s7-place ${here?'selected':''} ${been&&danger?'s7-no':''}" data-choice="${choice}" data-quiet aria-pressed="${here}" style="--mx:${mid[at]};--at:${at}"><span class="s7-tag"${text.length>14?` style="--len:${text.length}"`:''}>${been&&danger?'<b>위험해요</b>':''}${text}</span></button>`;
 }).join('');
 const piles=scene.places.map((choice,at)=>{
  const values=pileOf(item.options[choice]),here=choice===picked;if(!values.length||!tried.at.includes(choice))return '';
  return `<div class="s7-pile ${here?'s7-now':''} ${here&&fresh?'s7-fresh':''}" style="--px:${mid[at]+6.6+inner(at)};--at:${at}"><span class="st-hidden">${dayWords(values)}</span>${PILES.map((what,m)=>`<span class="s7-col" aria-hidden="true">${shelfName(dailyMetrics[m].name)}${Array.from({length:values[m]},(_,n)=>sprite('gauges',what,'',`--n:${m*3+n}`)).join('')}</span>`).join('')}</div>`;
 }).join('');
 const sky=`<span class="s7-sky ${turned&&rec.round?'s7-later':''}" style="--to:${rec.round}" aria-hidden="true">${Array.from({length:rec.round},(_,i)=>sprite('gauges','star','',`--i:${i}`)).join('')}${sprite('weather','moon','s7-moon')}${sprite('weather',scene.idle==='hot'?'sun-hot':'sun','s7-sun')}</span>`;
 const [ax,ay,aw,cover]=scene.adult||[],adult=scene.adult?`<div class="s7-adult" style="--x:${ax}%;--foot:${ay}%;--w:${aw}%">${sprite('bear',!option?'hello':unsafe?'wow':'joy')}</div><i class="s7-cover" style="clip-path:polygon(${cover})" aria-hidden="true"></i>`:'';
 frame('생활을 지키며 무엇을 바꿀까요?',`${item.time} · ${item.situation}`,stage({art:scene.art,cls:`s7 ${turned?'s7-turned':''} ${picked===null?'s7-start':''}`,board:boardOf('story',`${sky}<h2><b>${item.time}</b> ${item.situation}</h2>`),
  scene:adult+[...scene.air,...(picked===null?[]:scene.fx[picked])].map(piece).join('')+spots+piles+`<div class="s7-hero ${fresh?'s7-land':''}" style="${css(stand(picked===null?-1:scene.places.indexOf(picked)))}">${sprite('squirrel',pose)}${unsafe?`<span class="s7-ouch">${scene.ouch[1]}</span>`:''}</div>`}),
  `하루 선택 ${rec.round+1} / ${total}`,b('선택 기록 · 다음','primary next',!option||unsafe),'그림 개수는 게임 안에서 서로 견주는 표시예요. 건강이나 안전을 포기하는 행동은 기후 실천이 아니에요. 한 번의 선택이 바로 날씨를 바꾸지는 않아요.');

 host.querySelector('.next').dataset.quiet=''; // it plays its own sound
 const root=host.querySelector('.stage'),hero=root.querySelector('.s7-hero'),body=hero.firstElementChild;let trip=0,letGo;
 const settle=()=>{const [x,y,w]=middle(hero);return play(hero,[{translate:`${letGo[0]-x}px ${letGo[1]-y}px`,scale:letGo[2]/w},{translate:'0 0',scale:1}],{duration:240,easing:'cubic-bezier(.5,0,.9,.6)'},signal);};
 // The choice is kept first; the way there is only a show. A new tap on the way simply turns the squirrel round.
 async function send(choice,carried){
  if(rests()||choice===rec.picked)return;const mine=++trip,danger=item.options[choice][2],to=stand(scene.places.indexOf(choice)),from=parseFloat(hero.style.getPropertyValue('--sx'));
  rec.picked=choice;rec.feedback=danger?tier('safe:'+rec.round,dayHints(item,choice)):lesson(item,choice);commit();
  host.querySelector('.next').disabled=true;hero.querySelector('.s7-ouch')?.remove();
  if(carried)hero.style.transition='none';for(const [k,v] of Object.entries(to))hero.style.setProperty(k,v);root.classList.remove('s7-start');
  if(carried)await settle();
  else{effect('tap');body.classList.toggle('s7-left',to['--sx']<from);setPose(body,['basket-run1','basket-run2']);await wait(WALK,signal);}
  if(signal.aborted||mine!==trip)return;landed=true;effect(danger?'retry':'place');draw();announce(rec.feedback);
 }
 on('[data-choice]','click',e=>send(+e.currentTarget.dataset.choice));
 // Held by the scruff: the legs kick and the body swings behind the hand.
 root.addEventListener('pointerup',()=>{letGo=middle(hero);},{signal,capture:true});
 root.addEventListener('pointermove',e=>{if(hero.classList.contains('st-held'))body.style.rotate=`${Math.max(-18,Math.min(18,e.movementX*1.6))}deg`;},{signal});
 bindDrag(root,{signal,items:'.s7-hero',zones:'.s7-zone',lift(){effect('tap');setPose(body,'basket-joy');},home(){body.style.rotate='';setPose(body,pose);},drop(_,zone){body.style.rotate='';if(+zone.dataset.to!==rec.picked&&!rests())return send(+zone.dataset.to,true);setPose(body,pose);settle();}}); // a small tug: it hops back to where it stands
 on('.s7-hero','click',()=>{effect('tap');if(!still())hero.animate([{translate:'0 0'},{translate:'0 -16%'},{translate:'0 0'}],{duration:420,easing:'ease-out'});});
 // What a poor choice brought is looked at once before anything else: the squirrel that is not well, or the smoke and boxes that piled up.
 if(unsafe||option?.[1][0]===3)gate(`day:${rec.round}:${picked}`,{pick:'[data-choice],.next',look:unsafe?'.s7-hero':'.s7-pile.s7-now',shut:true,name:unsafe?'다람쥐':'연기와 상자',tag:unsafe?'다시 보기':'눌러 봐요'});
 on('.next','click',()=>{if(!option||unsafe||trip||rests())return;rec.choices[caseIndex]=picked;rec.round++;delete rec.picked;rec.feedback='';effect('collect');recordRound(total,summary);});
}

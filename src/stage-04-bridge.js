import {relationCases,relationReasons,humanSites,activityLearning} from './activity-data.js';
import {gradeRelation,savedRelationId} from './activity-rules.js';
import {arr,bounded,activityChoiceOrder} from './activity-core.js';
import {conceptArt,humanArt} from './concept-art.js';
import {recordLine} from './achievement.js';
import {voiceLines} from './voice-lines.js';
import {sprite,setPose,boardOf,stage,bindDrag,play,fly,wait,still,answersShown,tooSoon} from './stage-kit.js';

/** Activity 4: a train stands at a broken bridge. The scene is on the left cliff, its result on the right one, and the
 *  reason that joins them is the missing piece of the bridge. */
export const bridgeRounds=[
 {id:'classroom',sky:'dusk',ride:'hook',ask:'빈 교실의 불은 왜 지구와 이어질까요?'},
 {id:'commute',sky:'night',ride:'river',ask:'등굣길 자동차는 왜 지구와 이어질까요?'},
 {id:'meal',sky:'dawn',ride:'cloud',ask:'남긴 급식은 왜 지구와 이어질까요?'},
 {id:'school-forest',sky:'day',ride:'leaf',ask:'학교 숲은 왜 지구와 이어질까요?'},
];
/** What stands on the bridge once it is whole: activity, reason, result, and what that does to the earth over a long time. */
export function bridgeStory(item){
 const site=humanSites[item.site],forest=item.id==='school-forest';
 return {name:site.name,scene:site.scene,photo:humanArt[item.site],reason:relationReasons[item.middleId],end:item.end,
  so:forest?'그래서 지구가 더워지는 것을 늦출 수 있어요.':'온실 기체가 늘면 오랜 시간에 걸쳐 지구가 점점 더워져요.',
  puff:forest?'leaf':'smoke',earth:forest?['earth-relief']:['earth-warm','earth-hot']};
}
// The first step is a recorded voice line, so its words stay exactly as they are.
export const linkHints=[voiceLines['retry-3'].text,'이 장면에서 무엇을 쓰거나, 만들거나, 돌보고 있나요? 그 이야기가 적힌 널빤지를 찾아요.','방금 고른 널빤지 말고, 이 장면에서 일어나는 일을 말하는 널빤지를 골라요.'];
/** Older saves may hold only the picked number or only the finished mark. Returns whether the record had to be put right. */
export function settleLink(item,rec){
 const id=savedRelationId(item,rec),state=()=>[rec.selectedId,rec.checked,rec.feedback].join('|'),before=state();
 if(id){const r=gradeRelation(item,id);rec.selectedId=id;rec.checked=r.accepted;if(r.accepted)rec.feedback=r.feedback;else if(!linkHints.includes(rec.feedback))rec.feedback=linkHints[0];}
 else if(rec.checked)rec.checked=false;
 return state()!==before;
}

const SUMMARY='도시의 네 가지 장면이 왜 온실 기체와 관련 있는지 이유를 찾아 연결했어요.';
const NOTE='연료를 태우거나 숲이 줄면 이산화 탄소 같은 온실 기체가 늘어요. 온실 기체가 늘면 오랜 시간에 걸쳐 지구가 점점 더워져요. 한 번의 행동이 바로 날씨를 바꾸지는 않아요.';
const two=(sheet,pose)=>sprite(sheet,pose,'s4-l')+sprite(sheet,pose,'s4-r');
const RIDE={hook:two('bridge','hook'),river:'<i class="s4-wave"></i>',cloud:two('weather','cloud'),leaf:two('bridge','leaf')};
const ORB={dusk:'',night:sprite('weather','moon','s4-orb'),dawn:sprite('weather','cloud','s4-drift')+sprite('weather','cloud','s4-drift s4-far'),day:sprite('weather','sun','s4-orb')};
const photo=(id,cls='')=>`<img class="${cls}" src="${conceptArt[id].src}" alt="${conceptArt[id].alt}" width="960" height="540" draggable="false">`;
const tag=text=>`<i class="s4-tag">${text}</i>`,wood=(text,label='')=>`<b class="s4-wood">${label&&tag(label)}<span>${text}</span></b>`,LIGHT='<i class="s4-light"></i><i class="s4-glow"></i>';
// The train rolls in and the planks arrive once per round, not on every redraw.
const arrived=new WeakMap();

export function bridgeStage(ctx){
 const {host,commit,tier,gate,rests,effect,announce,on,frame,draw,b,signal,recordRound}=ctx,rec=ctx.rec,total=relationCases.length;
 rec.round=bounded(rec.round,total);rec.links=arr(rec.links);
 if(rec.round>=total)return finale(ctx);
 const item=relationCases[rec.round],look=bridgeRounds[rec.round],story=bridgeStory(item);
 if(settleLink(item,rec))commit();
 const done=rec.checked,fresh=arrived.get(host)!==rec.round;arrived.set(host,rec.round);
 const planks=activityChoiceOrder(rec.round).map((i,n)=>{const id=item.choices[i];return `<button type="button" class="st-pick s4-plank ${rec.selectedId===id?'s4-tried':''}" data-link="${i}" data-reason-id="${id}" style="--wait:${n*.16}s"><span class="s4-ride">${RIDE[look.ride]}${wood(relationReasons[id])}</span></button>`;}).join('');
 frame('까닭 널빤지로 다리를 놓아요',look.ask,stage({art:'canyon',cls:`s4 s4-${look.sky} s4-by-${look.ride}${done?' s4-done':''}${fresh?' s4-fresh':''}`,
  board:boardOf('station',`<h2>${done?'다리가 이어졌어요!':look.ask}</h2>${rec.round||done?'':'<p>앞에서 찾은 장면이에요. 이번에는 <b>까닭</b>을 찾아요.</p>'}<span class="s4-bell">${sprite('bridge','bell')}</span>`),
  scene:`${LIGHT}${ORB[look.sky]}<span class="s4-earth">${sprite('bridge',done?story.earth.at(-1):'earth-calm')}<i class="s4-haze">${sprite('bridge',story.puff)+sprite('bridge',story.puff)+sprite('bridge',story.puff)}</i></span>
   <div class="s4-gap">${done?wood(story.reason,'까닭'):wood('까닭?')}</div><span class="s4-train">${sprite('train',done?'joy':'stop')}<i class="s4-stack"></i></span>`,
  front:`<figure class="s4-sign s4-from">${tag('활동')}${photo(story.photo)}<figcaption><b>${story.name}</b> ${story.scene}</figcaption></figure><div class="s4-sign s4-to">${tag('결과')}<p>${story.end}</p><p class="s4-so">${story.so}</p></div>`,
  tray:done?'':planks}),`연결 ${rec.round+1} / ${total}`,b(rec.round===total-1?'여행 마치기':'다음 기차 →','primary check',!done),NOTE);

 const root=host.querySelector('.stage'),gap=root.querySelector('.s4-gap'),train=root.querySelector('.s4-train'),engine=train.firstElementChild,earth=root.querySelector('.s4-earth');let busy=false;
 if(fresh&&!done&&!still()){setPose(engine,['roll1','roll2']);play(train,[{translate:'-34cqi 0'},{translate:'0 0'}],{duration:1100,easing:'cubic-bezier(.2,.7,.3,1)'},signal).then(()=>{if(!signal.aborted&&!busy)setPose(engine,'stop');});}
 // Where a plank has to go so that it lies over the gap.
 const over=btn=>{const a=btn.querySelector('.s4-wood').getBoundingClientRect(),z=gap.getBoundingClientRect();return {x:z.x+z.width/2-a.x-a.width/2,y:z.y+z.height/2-a.y-a.height/2,scale:z.width/a.width};};
 async function lay(btn,dropped){
  if(busy||rec.checked||tooSoon(400)||rests())return;busy=true;root.classList.add('s4-busy');
  const result=gradeRelation(item,btn.dataset.reasonId),at=over(btn),there=(turn=0,down=0)=>({translate:`${at.x}px ${at.y+down}px`,scale:at.scale,rotate:turn+'deg'}),home={translate:'0 0',scale:1,rotate:'0deg'};
  rec.selectedId=btn.dataset.reasonId;rec.selected=+btn.dataset.link;rec.checked=result.accepted;
  rec.feedback=result.accepted?result.feedback:tier('link:'+rec.round,linkHints);commit();
  btn.style.zIndex=9;if(!dropped)await play(btn,[home,there()],{duration:420,easing:'cubic-bezier(.3,0,.2,1)'},signal);
  if(signal.aborted)return;
  if(!result.accepted){
   // It does not hold: it wobbles, drops into the canyon and is back in its place with the next draw.
   effect('retry');play(train,[{translate:'0 0'},{translate:'-1.4cqi 0'},{translate:'.4cqi 0'},{translate:'0 0'}],520,signal);await play(btn,[there(),there(3),there(-3),there(2),{...there(16,root.clientHeight*.5),opacity:0}],{duration:900,easing:'ease-in'},signal);
   if(signal.aborted)return;draw();announce(rec.feedback);host.querySelector(`[data-reason-id="${rec.selectedId}"]`)?.classList.add('try-again');return;
  }
  gap.innerHTML=wood(result.text,'까닭');root.classList.add('s4-joined');btn.style.visibility='hidden';if(!still())effect('place');
  play(gap,[{translate:'0 -8px'},{translate:'0 4px'},{translate:'0 0'}],260,signal);
  await wait(380,signal);if(signal.aborted)return;setPose(engine,['roll1','roll2']);
  const face=earth.firstElementChild,stack=root.querySelector('.s4-stack'),puffs=[300,620,940].map(ms=>wait(ms,signal).then(()=>fly(root,sprite('bridge',story.puff),stack,earth,{duration:760,arc:40,scale:.7},signal)));
  story.earth.forEach((pose,n)=>wait(1050+n*520,signal).then(()=>{if(!signal.aborted)setPose(face,pose);}));
  await Promise.all([play(train,[{translate:'0 0'},{translate:'var(--ride) 0'}],{duration:1500,easing:'cubic-bezier(.45,0,.3,1)'},signal),...puffs]);
  if(signal.aborted)return;effect('collect');draw();host.querySelector('.check')?.focus({preventScroll:true});announce(`${story.scene} ${story.reason} ${story.end} ${story.so}`);
 }
 if(!done)gate('link:'+rec.round,{pick:'[data-link]',look:'.s4-from',name:'장면'});
 on('[data-link]','click',e=>lay(e.currentTarget));
 bindDrag(root,{signal,items:'.s4-plank',zones:'.s4-gap',drop:btn=>lay(btn,true)});
 on('.check','click',()=>{
  if(busy||!rec.checked)return;const result=gradeRelation(item,rec.selectedId);if(!result.accepted)return;
  rec.links.push({site:item.site,middle:result.text,end:item.end});rec.round++;delete rec.selected;delete rec.selectedId;rec.checked=false;rec.feedback='';answersShown();recordRound(total,SUMMARY);
 });
}
// All four photos hang from the finished bridge, each with the reason that carried it over. My own record stands on it.
function finale(ctx){
 const {frame,b,on,finish,reset,state}=ctx,words=activityLearning[3],mine=recordLine(state,3);
 frame('네 활동을 모두 이었어요','내 기록을 다시 확인하거나 새로운 탐구를 시작해 보세요.',stage({art:'canyon',cls:'s4 s4-day s4-done s4-end',
  board:boardOf('station',`<h2>네 활동이 모두 지구와 이어졌어요!</h2><p>${words.lead}<b>${words.key}</b>${words.tail}</p>`),
  scene:`${LIGHT}${ORB.day}<span class="s4-earth">${sprite('bridge','earth-relief')}</span><div class="s4-gap">${wood('')}</div><span class="s4-train">${sprite('train','joy')}</span>`,
  front:`${mine?`<p class="s4-sign s4-mine">${mine.replace(/\. (.+)/,'.<span> $1</span>')}</p>`:''}<div class="s4-album">${relationCases.map(item=>{const s=bridgeStory(item);return `<figure class="s4-sign">${sprite('bridge','hook')}${photo(s.photo)}<figcaption>${s.reason}</figcaption></figure>`;}).join('')}</div><button type="button" class="s4-again replay">${wood('이 활동 다시 하기')}</button>`}),
  '기록 완성',b('연구 기록 제출하기','primary finish'),NOTE);
 on('.finish','click',()=>finish(SUMMARY));on('.replay','click',reset);
}

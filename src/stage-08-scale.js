import {dailyCases,compareCaseIndices,practices,practiceReasons} from './activity-data.js';
import {gradePractice,practiceHints} from './activity-rules.js';
import {arr,bounded} from './activity-core.js';
import {sourceActivityRecord} from './activity-record.js';
import {conceptArt} from './concept-art.js';
import {voiceLines} from './voice-lines.js';
import {sprite,setPose,boardOf,stage,bindDrag,play,wait,fly,picture,answersShown,tooSoon} from './stage-kit.js';

/** Activity 8: the bear's balance shop (four fair comparisons), then the promise tree (one action with one reason).
 *  Smoke stones and boxes are the record's own steps, so the pans can only tip the way the record says. */
export const WAYS=['load','count','guess','weigh'],LOADS=['smoke:0','smoke:1','crate:0','crate:1'];
export const SAY={
 ask:{load:'돌과 상자를 접시에 올려요!',count:'어느 쪽이 덜 썼을까요?',guess:'천 아래, 어느 쪽이 가벼울까요?',pin:'빨간 핀을 뽑아 볼까요?',weigh:'어느 접시가 덜 쓴 쪽일까요?',got:'가벼운 쪽이 덜 썼어요!',practice:'직접 해 볼 약속을 골라요.',reason:'하면 무엇이 달라질까요?',kept:'약속을 나무에 걸었어요!'},
 how:{load:'더미를 끌어 접시에 올려요. 눌러도 돼요.',count:'덜 쓴 쪽에 별을 붙여요. 접시를 눌러도 돼요.',guess:'글을 읽고, 더 가벼울 쪽에 별을 붙여요.',pin:'핀을 당겨 저울을 풀어 줘요. 눌러도 돼요.',weigh:'기운 저울을 보고, 덜 쓴 쪽에 별을 붙여요.',practice:'마음에 드는 쪽지를 하나 눌러요.',reason:'알맞은 까닭을 끌어 쪽지에 묶어요. 눌러도 돼요.'},
 mean:{smoke:'연기 돌은 지구를 덥히는 연기예요. 기후 부담이라고 해요.',crate:'상자는 써 버린 전기와 연료, 물건이에요. 사용 자원이라고 해요.',heart:'하트는 건강과 안전이에요.'},
 same:'나머지는 똑같아요.',
 with:'가족이나 선생님과 함께할 수 있는 일이에요.',
 next:'어른과 안전하게 해 보고, 달라진 점을 나눠요.',
};
// Where the lighter pan hangs in each round, whatever was chosen in activity 7 (0 left, 1 right).
export const LIGHT_AT=[1,0,0,1];
const LEAN=7,KIND={smoke:['stone','연기 돌'],crate:['box','상자']},MINE=['내가 했던 선택','하나만 바꾼 선택'],bare=text=>text.replace(/\.$/,'');

/** One pan: what the learner did in activity 7 (mine). The other: the same moment with only that choice changed. */
export function pairOf(round,choices){
 const caseIndex=compareCaseIndices[round],item=dailyCases[caseIndex],made=arr(choices)[caseIndex],base=made===0||made===1?made:1;
 const better=LIGHT_AT[round],sides=(better?[1,0]:[0,1]).map(option=>{const [text,[smoke,heart,crate]]=item.options[option];return {option,mine:option===base,text,smoke,heart,crate,weight:smoke+crate};});
 return {caseIndex,item,base,sides,better};
}
export const leanOf=sides=>Math.sign(sides[1].weight-sides[0].weight)*LEAN;
export const loadsOf=rec=>arr(rec.loads).filter((key,i,all)=>LOADS.includes(key)&&all.indexOf(key)===i);
export const nextLoad=(loads,kind)=>[0,1].find(side=>!loads.includes(`${kind}:${side}`))??-1;
/** Load it yourself, count what lies there, guess under the cloth, pull the pin first: what is on show at each point.
 *  After a miss everything is in sight: the first (voiced) hint talks about the stones and the boxes. */
export function viewOf(rec){
 const way=WAYS[rec.round],checked=!!rec.checked,tried=checked||rec.picked!==undefined,loading=way==='load'&&!tried&&loadsOf(rec).length<LOADS.length;
 return {way,loading,pinned:!tried&&!(way==='weigh'&&rec.unpinned===true),covered:(way==='guess'||way==='weigh')&&!tried,asking:!checked&&!loading};
}
export const HINTS=[voiceLines['retry-7'].text,'무거운 접시는 내려가고 가벼운 접시는 올라가요. 저울을 다시 봐요.','연기 돌만 세어 봐요. 두 접시에 몇 개씩 있나요?'];
export const praiseFor=({base,item})=>base===0?`내가 했던 ‘${bare(item.options[0][0])}’가 더 나은 선택이었어요! 건강과 안전은 똑같이 지키고, 연기와 자원은 덜 썼어요.`:`‘${bare(item.options[0][0])}’가 건강과 안전은 똑같이 지키고, 연기와 자원은 덜 썼어요. 비슷한 때가 오면 이렇게 해 봐요.`;
/** A save that already finished without a reason (before 2026-12-22) stays finished. */
export function pledgeOf(rec){
 const chosen=rec.practice===undefined?null:bounded(rec.practice,practices.length-1),reason=chosen!==null&&gradePractice(chosen,rec.practiceReason).accepted?practiceReasons[rec.practiceReason]:null;
 return {chosen,reason,kept:chosen!==null&&(!!reason||rec.workComplete===true)};
}

// A window on a painting: [picture, the point in its middle (left-right %, up-down %), zoom]. Both choices of a pair are
// looked at in the same painting of activity 7, because only the choice changed.
const day=name=>picture('bg-day-'+name),scene=id=>conceptArt['scene-'+id].src;
const CHOICES={0:[[day('morning'),80,36,2.5],[day('morning'),49,28,2.3]],1:[[day('road'),52,41,2.2],[day('road'),23,50,2.2]],3:[[day('lunch'),82,46,2.8],[day('lunch'),18,46,2.8]],6:[[day('bag'),20,44,2.6],[day('bag'),51,32,2.5]]};
const PRACTICES=[[scene('bottle'),50,50,1.2],[scene('classroom'),50,45,1.2],[scene('meal'),70,55,1.6],[scene('repair'),50,45,1.2]];
const REASONS={electricity:[day('morning'),50,22,3.4],things:[day('bag'),50,40,2.6],food:[day('lunch'),14,50,3]};
const photo=([src,x,y,zoom])=>`<span class="s8-photo"><i style="--x:${-x}%;--y:${-y}%;width:${zoom*100}%;background-image:url(${src})"></i></span>`;
const heap=(kind,n,cls='')=>`<span class="s8-heap ${cls}" data-heap="${kind}" data-n="${n}">${Array.from({length:n},(_,i)=>sprite('scale',KIND[kind][0],'',`--i:${i}`)).join('')}</span>`;
const sparks=()=>[[-5,20],[24,-7],[78,-8],[104,16],[103,82],[-4,74]].map(([x,y],i)=>sprite('gauges','star','s8-spark',`left:${x}%;top:${y}%;--i:${i}`)).join('');
const heart=()=>sprite('gauges','heart'),star=(cls='')=>sprite('gauges','star',cls);

export function scaleStage(ctx){
 const rec=ctx.rec;rec.round=bounded(rec.round,WAYS.length);rec.comparisons=arr(rec.comparisons);
 return rec.round<WAYS.length?weigh(ctx):promise(ctx);
}

function weigh(ctx){
 const {host,state,commit,tier,gate,rests,effect,announce,on,frame,draw,b,signal}=ctx,rec=ctx.rec;
 const pair=pairOf(rec.round,sourceActivityRecord(state.records[6]).choices),{item,sides,better}=pair;
 if(rec.picked!==undefined)rec.picked=rec.checked?better:1-better; // a save from before the pans changed places keeps what it stands for
 const view=viewOf(rec),{way}=view,loads=loadsOf(rec),moment=`${item.time} · ${item.situation}`;
 const step=rec.checked?'got':view.loading?'load':!view.covered?'count':way==='weigh'&&view.pinned?'pin':way;
 const words=()=>`<h2>${SAY.ask[step]}</h2><p>${rec.checked?item.reason:view.loading&&loads.length?SAY.mean[loads.at(-1).split(':')[0]]:moment}</p>`;
 const lying=(kind,i)=>!view.loading||loads.includes(`${kind}:${i}`),need=i=>Object.keys(KIND).filter(kind=>!lying(kind,i)).join(' ');
 const side=(s,i)=>{
  const inside=`${sprite('scale','pan','s8-pan')}<span class="s8-goods">${Object.keys(KIND).map(kind=>heap(kind,s[kind],lying(kind,i)?'':'s8-ghost')).join('')}</span>${view.covered?'<i class="s8-cloth"></i>':''}<span class="s8-card">${photo(CHOICES[pair.caseIndex][s.option])}<b class="s8-tag${s.mine?'':' s8-changed'}">${MINE[+!s.mine]}</b><span class="s8-hearts">${heart().repeat(s.heart)}</span>${star('s8-won')}${rec.checked&&rec.picked===i?sparks():''}</span><span class="s8-text">${s.text}</span>`,cls=`s8-side ${rec.picked!==i?'':rec.checked?'correct':'selected'}`;
  return `<div class="s8-arm s8-arm-${'ab'[i]}">${view.loading?`<div class="${cls}" data-side="${i}" data-need="${need(i)}">${inside}</div>`:`<button type="button" class="${cls}" data-side="${i}" data-compare="${i}" aria-label="${'AB'[i]}의 선택" aria-describedby="s8-tell-${i}" ${rec.checked?'disabled':''}>${inside}</button><span class="st-hidden" id="s8-tell-${i}">${MINE[+!s.mine]}. ${s.text} ${view.covered?'무게는 천으로 덮여 있어요.':`연기 돌 ${s.smoke}개, 상자 ${s.crate}개.`} 하트 ${s.heart}개.</span>`}</div>`;
 };
 const pile=kind=>`<button type="button" class="st-pick s8-pile" data-load="${kind}" data-quiet ${nextLoad(loads,kind)<0?'disabled':''} aria-label="${KIND[kind][1]} 올리기">${heap(kind,3)}<b class="st-label">${KIND[kind][1]}</b></button>`;
 const pin=sprite('scale','pin');
 frame('딱 한 가지를 바꾸면 어떻게 될까요?',moment,stage({art:'market',cls:`s8 s8-in-${way} ${view.loading?'s8-loading':''} ${view.pinned?'':'s8-free'} ${rec.picked===undefined&&!rec.checked&&!view.loading?'s8-fresh':''}`,board:boardOf('chalk',words()),
  front:`<span class="st-guest s8-bear">${sprite('bear',rec.checked?'joy':rec.picked!==undefined?'think':'hello')}</span><div class="s8-scale" style="--lean:${leanOf(sides)}deg">${sprite('scale','stand','s8-stand')}<i class="s8-look"></i><div class="s8-beam">${sprite('scale','beam')}${sides.map(side).join('')}</div>${step==='pin'?`<button type="button" class="s8-pin" data-pin data-quiet aria-label="빨간 핀 뽑기">${pin}</button>`:`<span class="s8-pin">${pin}</span>`}</div><div class="s8-counter">${view.loading?pile('smoke')+pile('crate'):`${rec.checked||step==='pin'?'':`<span class="s8-star st-ready">${star()}</span>`}<p class="s8-same st-label">${heart()}<b>=</b>${heart()}<span>${way==='load'&&!rec.checked?SAY.mean.heart:SAY.same}</span></p>`}</div>`}),
  `조건 비교 ${rec.round+1} / 4`,b(rec.checked?(rec.round===3?'약속 나무로 →':'다음 비교 →'):'덜 쓴 쪽을 골라요','primary check',!rec.checked),'비교할 때는 한 가지만 바꿔야 해요. 연기 돌과 상자는 서로 견주는 표시예요. 진짜 온실 기체의 양이 아니고, 한 번의 선택이 바로 날씨를 바꾸지도 않아요.');
 const root=host.querySelector('.stage'),bear=root.querySelector('.s8-bear .sp'),of=i=>root.querySelector(`[data-side="${i}"]`);let busy=false;
 if(!rec.feedback)host.querySelector('.activity-feedback').textContent=SAY.how[step];
 // Keyboard users keep their place when the button they pressed is gone after the redraw.
 const redraw=e=>{if(signal.aborted)return;answersShown();draw();if(e?.detail===0)host.querySelector('[data-compare]')?.focus({preventScroll:true});};
 // The pin comes out and the pans show the truth, whatever was picked.
 async function free(){
  if(!view.pinned)return;effect('connect');
  await play(root.querySelector('.s8-pin'),[{translate:'0 0',transform:'none',clipPath:'inset(0 0 0 16%)'},{translate:'0 0',transform:'translateX(42%)',clipPath:'inset(0)',offset:.45},{translate:'30% 150%',transform:'translateX(42%)',clipPath:'inset(0)',opacity:0}],560,signal);
  if(signal.aborted)return;view.pinned=false;root.classList.add('s8-free','s8-swing');await wait(1350,signal);
 }
 async function pick(i,tapped){
  if(busy||!view.asking||rests())return;busy=true;root.classList.add('s8-busy');rec.picked=i;rec.checked=i===better;rec.feedback=rec.checked?praiseFor(pair):tier('compare:'+rec.round,HINTS);commit();
  if(tapped)await fly(root,star(),root.querySelector('.s8-star'),of(i).querySelector('.s8-won'),{duration:360,arc:90,scale:1},signal);
  root.classList.add('s8-starred');of(i).classList.add('selected');await free();if(signal.aborted)return;
  root.classList.add('s8-open');setPose(bear,rec.checked?'joy':'think');effect(rec.checked?'success':'retry');if(rec.checked)of(i).classList.add('correct');
  await wait((view.covered?900:0)+(rec.checked?700:0),signal);
  if(signal.aborted)return;announce(rec.feedback);draw();
 }
 async function load(kind,i,e){
  if(!view.loading||!KIND[kind]||i<0||loads.includes(`${kind}:${i}`))return;
  loads.push(`${kind}:${i}`);rec.loads=loads;rec.feedback='';commit();effect('place');setPose(bear,'wow');
  const pan=of(i),lies=pan.querySelector(`[data-heap="${kind}"]`),button=root.querySelector(`[data-load="${kind}"]`),full=loads.length===LOADS.length;
  if(e)lies.querySelectorAll('.sp').forEach((to,n)=>fly(root,sprite('scale',KIND[kind][0]),button.querySelectorAll('.sp')[n],to,{duration:380,delay:n*130,arc:110,scale:1},signal));
  lies.classList.replace('s8-ghost',e?'s8-flown':'s8-dropped');pan.dataset.need=need(i);root.querySelector('.st-board').innerHTML=words();announce(SAY.mean[kind]);
  if(nextLoad(loads,kind)<0){button.disabled=true;if(e?.detail===0&&!full)root.querySelector('[data-load]:not(:disabled)')?.focus({preventScroll:true});}
  if(full){busy=true;await wait(2600,signal);redraw(e);}
 }
 async function pull(e){if(busy||!view.pinned)return;busy=true;rec.unpinned=true;commit();await free();redraw(e);}
 // After a miss the scale itself is pressed, between the pans because those are the answers: the pans then swing with their stones and boxes.
 if(view.asking)gate('compare:'+rec.round,{pick:'[data-compare],.s8-star',look:'.s8-look',name:'돌과 상자',seen(){root.classList.add('s8-swing');return [...root.querySelectorAll('.s8-goods')];}});
 on('[data-load]','click',e=>load(e.currentTarget.dataset.load,nextLoad(loads,e.currentTarget.dataset.load),e));
 on('div.s8-side','click',e=>load(e.currentTarget.dataset.need.split(' ')[0],+e.currentTarget.dataset.side,e));
 on('[data-compare]','click',e=>{if(!tooSoon())pick(+e.currentTarget.dataset.compare,true);});on('.s8-star','click',()=>rests());
 // One tug is enough: the pin slips out while the finger is still moving.
 on('[data-pin]','click',pull);on('[data-pin]','pointermove',e=>{if(e.buttons)pull(e);});
 bindDrag(root,{signal,items:'.s8-star,[data-load]',zones:el=>el.dataset.load?`[data-need~="${el.dataset.load}"]`:'[data-compare]',drop:(el,zone)=>el.dataset.load?load(el.dataset.load,+zone.dataset.side):pick(+zone.dataset.side)});
 on('.check','click',()=>{if(!rec.checked)return;rec.comparisons.push({caseIndex:pair.caseIndex,baseline:pair.base,alternative:1-pair.base,better:0});rec.round++;delete rec.picked;delete rec.unpinned;rec.checked=false;rec.feedback='';commit();draw();});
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
 on('.submit','click',()=>{if(kept)finish('같은 조건에서 한 가지 선택만 바꿔 네 번 비교하고, 생활 실천 약속과 그 까닭을 정했어요.');});
}

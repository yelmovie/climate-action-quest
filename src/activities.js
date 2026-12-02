import {sourceActivityRecord} from './activity-record.js';
import {gradeResource,gradeRelation,savedRelationId,cityTestCriteria,cityTestFeedback,pairIsEvidence,responseFacts,responseWords,responseSentence,seeWords,recordChange,recordSentence,recordHints,guessRecap} from './activity-rules.js';
import {ipsaeArt} from './characters.js';
import {voiceControl} from './narration.js';
import {voiceLines} from './voice-lines.js';
import {npcPortrait} from './npc-conversation.js';
import {activityTitles,evidenceSites,evidenceTransfer,humanSites,resourceCategories,relationReasons,relationCases,coastDistricts,experimentLevels,effectChains,dailyCases,compareCaseIndices,facilities,cityDistricts,CITY_BUDGET,activityLearning,stageGuesses} from './activity-data.js';
import {activityGuide,activityAction} from './activity-guide.js';
import {bindManipulation} from './manipulation.js';
import {conceptArt,artImage,dailyArt,humanArt,effectArt,chapterArt} from './concept-art.js';
import {enhanceObservation as enhanceObservationVisuals,observationChart} from './observation-visuals.js';
import {enhanceImpact} from './impact-visuals.js';
import {enhanceCityVisuals} from './city-visuals.js';
import {createActivityPlayback} from './activity-playback.js';
import {recordLine} from './achievement.js';

const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=value=>Array.isArray(value)?value:[];
const bounded=(value,max)=>Math.max(0,Math.min(max,Number.isFinite(+value)?Math.floor(+value):0));
// The time handle is practised on the first two notes; later notes open with both records side by side.
const HAND_COMPARISONS=2;
const threeOrders=[[0,2,1],[1,0,2],[2,1,0],[2,0,1],[0,1,2],[1,2,0]];
export const activityChoiceOrder=round=>[...threeOrders[bounded(round,10000)%threeOrders.length]];
export const waterAffected=level=>coastDistricts.filter(d=>d.height<=bounded(level,4)).map(d=>d.id);
export const normalizePlan=plan=>cityDistricts.map((_,i)=>facilities.some(f=>f.id===arr(plan)[i])?plan[i]:null);
export const planCost=plan=>normalizePlan(plan).reduce((sum,id)=>sum+(facilities.find(f=>f.id===id)?.cost||0),0);
export function evaluateCity(plan,hazard){
  if(!['heat','rain'].includes(hazard))throw new TypeError('Unknown hazard');
  const normalized=normalizePlan(plan);
  const districts=cityDistricts.map((d,i)=>({id:d.id,name:d.name,risk:Math.max(0,d[hazard]-(facilities.find(f=>f.id===normalized[i])?.[hazard]||0))}));
  return {hazard,total:districts.reduce((n,d)=>n+d.risk,0),districts};
}
export function dailyMetrics(choices){
  return dailyCases.reduce((sum,c,i)=>{const choice=c.options[bounded(arr(choices)[i],c.options.length-1)];return sum.map((n,j)=>n+choice[1][j]);},[0,0,0]);
}
export function canCompleteStress(before,after){
  return cityTestCriteria(before,after).passed;
}
export function freshActivityRecord(record,example=false){
  // Replaying a real investigation keeps its earned completion. Preview work
  // is never promoted into an earned completion when real prerequisites arrive.
  const done=record?.done===true&&record?.example!==true&&!example;
  const next={example,done,workComplete:false};
  if(done){
    const {earnedRecord,...snapshot}=record;
    // Keep only the most recent completed evidence, never a growing history.
    next.earnedRecord=record.workComplete===false&&earnedRecord?earnedRecord:snapshot;
  }
  return next;
}
export {sourceActivityRecord} from './activity-record.js';

/** DOM activities are isolated from routing and storage. Every work step survives refresh. */
export function mountActivity(host,{index,state,save,complete,icon=()=>'',asset=name=>`/assets/${name}.webp`,announce=()=>{},effect=()=>{},watchConcept=()=>{},continueActivity=()=>{},continueLabel=()=> '다음 연구 시작'}){
  if(!Number.isInteger(index)||index<0||index>9)throw new RangeError('Unknown activity');
  state.records??={};
  if(!state.records[index]||typeof state.records[index]!=='object')state.records[index]={};
  let rec=state.records[index],controller,playback,disposed=false,finishing=false;
  const lifetime=new AbortController();
  const needsPrevious=[1,3,5,7,9].includes(index);
  const previous=index-1;
  const example=needsPrevious&&!arr(state.completed).includes(previous);
  // A classroom preview never silently turns into the student's own evidence.
  // Once the prerequisite exists, start a fresh real investigation.
  if(rec.example&&!example)rec=freshActivityRecord(rec,example);
  rec.example=example;
  const commit=()=>{state.records[index]=rec;save();};
  // Wrong tries on one question: first where to look, then what to compare, then half of it solved together.
  const tier=(key,lines)=>{const tries=rec.tries&&typeof rec.tries==='object'?rec.tries:(rec.tries={});tries[key]=(tries[key]||0)+1;return lines[Math.min(tries[key],lines.length)-1];};
  const josa=(word,last,open)=>word+((word.charCodeAt(word.length-1)-0xAC00)%28>0?last:open);
  const b=(text,extra='',disabled=false)=>`<button type="button" class="button ${extra}" ${disabled?'disabled':''}>${text}</button>`;
  function on(selector,event,fn){host.querySelectorAll(selector).forEach(el=>el.addEventListener(event,fn,{signal:controller.signal}));}
  function say(text,good=false){rec.feedback=text;const el=host.querySelector('.activity-feedback');if(el){el.textContent=text;el.classList.toggle('positive',good);}presentAction();effect(good?'success':'retry');announce(text);commit();}
  function finish(summary){if(finishing)return;finishing=true;playback?.stop();host.querySelector('.activity-help')?.close();rec.workComplete=true;commit();complete(summary);draw();}
  function recordRound(total,summary){commit();if(rec.round>=total)finish(summary);else draw();}
  // A fresh run of a stage's first activity starts with one prediction (saved as rec.guess, a new key; older progress is never asked again).
  function predicting(){return Object.hasOwn(stageGuesses,index)&&rec.guess===undefined&&!rec.workComplete&&!(index===0?arr(rec.collected).length||arr(rec.compared).length||rec.reveal>0:index===2?arr(rec.collected).length:index===6?rec.round>0||rec.picked!==undefined:arr(rec.plan).some(Boolean));}
  function instruction(){if(predicting())return '내 생각과 가장 가까운 예상 하나를 눌러요. 맞고 틀림은 없어요.';if(index===8)return rec.plan?.filter(Boolean).length===6?'설계를 저장해요.':rec.tool==='erase'?'비울 구역을 눌러요.':rec.tool?'놓을 구역을 눌러요.':'시설을 골라 구역에 놓아요.';return index===7&&rec.round<4&&!rec.checked?'건강·생활을 지키며 낭비를 더 줄인 쪽을 눌러요.':activityAction(index,rec);}
  function playbackAvailable(){return !rec.workComplete&&!predicting()&&((index===0&&rec.collected?.length!==8)||(index===4&&!(rec.ran&&rec.round===5))||(index===9&&![2,4,5].includes(rec.phase)));}
  function playbackTools(){if(!playbackAvailable())return '';const speed=playback?.snapshot.speed||1;return `<div class="playback-tools" role="group" aria-label="실험 자동재생"><button type="button" class="button playback-toggle" data-playback aria-pressed="false">${icon('play')}<span>자동재생</span></button><label class="playback-speed"><span>속도</span><select aria-label="재생 속도">${[.5,1,2].map(n=>`<option value="${n}" ${n===speed?'selected':''}>${n}배</option>`).join('')}</select></label></div>`;}
  function frame(title,brief,body,progress,action='',note='가상 교육용 자료예요. 실제 측정값이나 특정 지역의 미래 예측이 아니에요.'){
    const guide=activityGuide(index,rec),learning=activityLearning[index];
    const teacherTools=host.closest('.screen')?.querySelector('.teacher-dock');
    if(teacherTools&&host.contains(teacherTools))host.parentElement.append(teacherTools);
    host.innerHTML=`<section class="activity-page activity-${index}" aria-label="${escapeText(activityTitles[index])}" aria-description="${escapeText(title)}"><header class="activity-heading"><h1>${escapeText(activityTitles[index])}</h1><span class="round-progress">${escapeText(progress)}${example?' · 교사용 예시':''}</span></header><div class="activity-workspace">${body}</div><footer class="activity-footer-wrap"><dialog class="activity-help" aria-label="탐구 도움말"><button class="help-close icon-button" aria-label="도움말 닫기">${icon('close')}</button><h2>${guide.name}의 탐구 도움</h2><p class="learning-key" aria-label="기억할 개념">${index===5&&!rec.workComplete?'같은 장면의 카드에서 무엇이 달라졌는지 살펴봐요.':`${escapeText(learning.lead)}<strong>${escapeText(learning.key)}</strong>${escapeText(learning.tail)}`}</p><div class="npc-dialogue-grid">${npcPortrait(guide.character==='otter'?'mulbangul':'ipsae')}<div class="npc-dialogue-copy"><p>${escapeText(brief)}</p><p class="guide-deeper"><span class="guide-spoken">${escapeText(guide.deeper)}</span></p></div></div><details class="help-more"><summary>개념 더 보기</summary>${[4,5].includes(index)?artImage(index===4||(rec.round||0)<4?'scene-coast-landscape':effectArt[Math.min(rec.round||0,7)],'learning-illustration'): ''}<h3>기억할 개념</h3><p>${escapeText(learning.detail)}</p><h3>내 말로 설명해 봐요</h3><p>${escapeText(learning.question)}</p><h3>다음 탐구와 연결해요</h3><p>${escapeText(learning.bridge)}</p><h3>자료 안내</h3><p>${escapeText(note)}</p>${example?'<p>교사용 예시이며 실제 완료 기록에는 반영되지 않아요.</p>':''}</details></dialog><div class="activity-footer"><button class="guide-avatar" aria-label="${guide.name}의 힌트" aria-haspopup="dialog"><img src="${guide.character==='parrot'?ipsaeArt:asset(guide.character)}" alt=""><span>도움</span></button><div class="guide-message"><p class="activity-feedback" role="status">${escapeText(rec.feedback||instruction())}</p><p class="learning-action" hidden></p></div>${playbackTools()}${action?`<div class="activity-next">${action}</div>`:''}</div></footer></section>`;
  }
  function draw(){
    if(disposed)return;
    const active=host.contains(document.activeElement)?document.activeElement:null;
    const key=active&&Object.keys(active.dataset).find(k=>['site','answer','resource','link','predict','reflect','part','remove','choice','practice','compare','tool','district','pick','guess'].includes(k));
    const action=active&&['check','next','run','submit','retest','redesign','finish','replay','next-site'].find(c=>active.classList.contains(c));
    const focusSelector=active?.matches('[data-playback]')?'[data-playback]':active?.matches('.playback-speed select')?'.playback-speed select':active?.matches('[data-city-tool]')?'[data-city-tool]':key?`[data-${key}="${active.dataset[key]}"]`:action?`.${action}`:null;
    controller?.abort();controller=new AbortController();
    if(predicting())guessStage();else [scanEvidence,judgeEvidence,scanHuman,linkRelations,waterExperiment,orderEffects,dailyChoice,compareChoices,designCity,stressTest][index]();
    enhance();
    const retry=`retry-${index}`;if(voiceLines[retry]&&rec.feedback===voiceLines[retry].text)voiceControl(host.querySelector('.guide-message'),retry,{autoplay:true});
    presentActivity();
    playback?.refresh();
    host.querySelectorAll('.choice-card,.flood-district,.scan-hotspot,.facility-button,[data-district]').forEach(el=>el.setAttribute('aria-pressed',String(el.classList.contains('selected')||el.classList.contains('correct'))));
    if(focusSelector){const target=host.querySelector(focusSelector);if(target&&!target.disabled)target.focus({preventScroll:true});else (host.querySelector('.activity-next .button:not(:disabled)')||host.querySelector('[data-pick]:not(:disabled)'))?.focus({preventScroll:true});}
  }
  function reset(){finishing=false;rec=freshActivityRecord(rec,example);state.records[index]=rec;commit();draw();}
  function enhance(){
    const signal=controller.signal;
    if(rec.workComplete&&rec.done){const next=host.querySelector('.activity-next');if(next){next.innerHTML=b(escapeText(continueLabel()),'primary continue-activity');on('.continue-activity','click',continueActivity);host.querySelector('.activity-feedback').textContent='기록을 마쳤어요. 다음 탐구로 이어 가요.';}}
    on('.guide-avatar','click',()=>{
      playback?.pause();const help=host.querySelector('.activity-help'),tools=host.closest('.screen')?.querySelector('.teacher-dock');
      if(tools&&!help.contains(tools)){const title=document.createElement('h3');title.textContent='교사 단계 이동';help.append(title,tools);}
      // The hint is a speech bubble above the avatar: the activity stays visible and usable.
      if(help.open){help.close();return;}
      help.show();effect('hint');help.querySelectorAll('.voice-replay,.voice-status').forEach(el=>el.remove());const voice=index===4?`hint-4${rec.ran?'b':'a'}`:`hint-${index}`;if([help.querySelector('.npc-dialogue-copy p')?.textContent,help.querySelector('.guide-spoken')?.textContent].includes(voiceLines[voice]?.text))voiceControl(help.querySelector('.npc-dialogue-copy'),voice,{autoplay:true});
      // Key concept, first guide line and the concept note get their own replay buttons when the screen shows exactly that text.
      for(const [el,id] of [[help.querySelector('.learning-key'),`learn-${index}`],[help.querySelector('.npc-dialogue-copy p'),`brief-${index}`],[help.querySelector('.help-more p'),`learn-detail-${index}`]])if(el&&voiceLines[id]?.text===el.textContent)voiceControl(el,id);
    });
    on('.help-close','click',()=>{host.querySelector('.activity-help').close();host.querySelector('.guide-avatar')?.focus({preventScroll:true});});
    // A tap outside the bubble closes it, so the HUD and the activity never meet an "open dialog" guard.
    document.addEventListener('pointerdown',e=>{const help=host.querySelector('.activity-help');if(help?.open&&!help.contains(e.target)&&!e.target.closest?.('.guide-avatar'))help.close();},{signal,capture:true});
    on('.activity-help','keydown',e=>{if(e.key!=='Escape')return;e.preventDefault();e.currentTarget.close();host.querySelector('.guide-avatar')?.focus({preventScroll:true});});
    on('[data-playback]','click',()=>playback.toggle());
    on('.playback-speed select','change',e=>playback.setSpeed(Number(e.target.value)));
    if(rec.done&&!rec.example){const watch=document.createElement('button');watch.className='concept-revisit';watch.textContent='개념 영상 다시 보기';watch.onclick=()=>{host.querySelector('.activity-help').close();watchConcept();};host.querySelector('.guide-deeper').after(watch);}
    const drag=(el,value)=>{if(el){el.dataset.drag=value;el.classList.add('can-drag');}};
    if(index===1&&rec.round<8&&!rec.checked){drag(host.querySelector('.evidence-card'),'evidence');host.querySelectorAll('[data-answer]').forEach(el=>el.dataset.drop='judgment');}
    if(index===2&&!rec.collected?.includes(rec.open)){drag(host.querySelector('.evidence-card'),'resource');host.querySelectorAll('[data-resource]').forEach(el=>el.dataset.drop='resource');}
    if(index===3){host.querySelectorAll('[data-link]').forEach(el=>drag(el,'link:'+el.dataset.link));const slot=host.querySelectorAll('.chain-slot')[1];if(slot)slot.dataset.drop='link';}
    if(index===5){host.querySelectorAll('[data-part]').forEach(el=>{el.hidden=el.disabled;if(!rec.checked)drag(el,'part:'+el.dataset.part);});if(rec.order.length===3)host.querySelector('.chain-options').hidden=true;host.querySelectorAll('[data-remove]').forEach((el,i)=>{el.dataset.drop='part';if(rec.order[i]!==undefined&&!rec.checked)drag(el,'part:'+rec.order[i]);});}
    if(index===8||(index===9&&rec.phase===2)){host.querySelectorAll('[data-tool]').forEach(el=>drag(el,'tool:'+el.dataset.tool));host.querySelectorAll('[data-district]').forEach(el=>el.dataset.drop='tool');}
    bindManipulation(host,{signal,drop:(value,target)=>{
      const [kind,id]=value.split(':');
      if(kind==='evidence'&&target.dataset.answer!==undefined)target.click();
      else if(kind==='resource'&&target.dataset.resource!==undefined)target.click();
      else if(kind==='link'&&target.dataset.drop==='link')host.querySelector(`[data-link="${id}"]`)?.click();
      else if(kind==='part'&&target.dataset.remove!==undefined&&!rec.checked){const next=rec.order.filter(n=>n!==+id);next.splice(Math.min(+target.dataset.remove,next.length),0,+id);rec.order=next;checkEffectOrder();commit();draw();}
      else if(kind==='tool'&&target.dataset.district!==undefined){rec.tool=id;target.click();}
      else return;
      if(kind==='part'&&rec.order.length<3)effect('connect');
    }});
    if(index===4){
      const board=host.querySelector('.experiment-board');if(board)board.classList.toggle('experiment-ran',!!rec.ran);
    }
    if([6,7].includes(index))host.querySelectorAll('.metric').forEach((el,i)=>{const strong=el.querySelector('strong'),value=['낮음','보통','높음'].indexOf(strong?.textContent)+1;if(!value)return;el.insertAdjacentHTML('beforeend',`<span class="metric-track" aria-hidden="true"><i style="--fill:${value/3*100}%;--meter-color:${i%3===1?'#608d67':'#b78842'}"></i></span>`);});
    if(index===6){const scene=host.querySelector('.daily-scene');if(scene&&rec.picked!==undefined){const selected=dailyCases[Math.min(rec.round,9)].options[rec.picked];scene.classList.add(selected[2]?'preview-unsafe':'preview-choice');scene.insertAdjacentHTML('afterbegin',`<div class="choice-preview">${icon(selected[2]?'shield':'leaf')}<span>${selected[2]?'건강과 안전이 먼저!':'선택 결과 미리 보기'}</span></div>`);}}
    if(index===7&&rec.round<4)enhanceComparison();
    if(index===8||(index===9&&rec.phase===2))enhanceCity();
    if(index===9){const phase=rec.phase,hazard=phase===0||phase===3?'heat':'rain',result=phase<2?rec.before?.[hazard]:rec.after?.[hazard],board=host.querySelector('.test-city');if(board){board.classList.add('weather-'+hazard);if(result){board.classList.add('weather-tested');board.querySelectorAll('.district-tile').forEach((el,i)=>{const risk=result.districts[i].risk;el.insertAdjacentHTML('beforeend',`<span class="risk-track" aria-label="남은 영향 ${risk}단계"><i style="--fill:${risk/4*100}%"></i></span>`);});}}}
    if(index===9){
      const board=host.querySelector('.test-city'),workspace=host.querySelector('.activity-workspace');
      const extras=[...workspace.querySelectorAll(':scope > .evidence-card,:scope > .comparison-grid,:scope > .notice:not(.example-notice),:scope > .redesign')];
      if(board&&extras.length){const wrap=document.createElement('div'),aside=document.createElement('div');wrap.className='stress-result-layout';aside.className='stress-results';board.before(wrap);wrap.append(board,aside);extras.forEach(el=>aside.append(el));}
    }
    enhanceObservationVisuals({host,index,rec,icon});
    enhanceImpact({host,index,rec,icon});
    enhanceCityVisuals({host,index,rec,icon});
    host.querySelectorAll('.activity-next .button:disabled').forEach(el=>el.setAttribute('aria-description',activityGuide(index,rec).basic));
    // One local feedback per action; no delayed state updates or duplicated rewards.
    host.addEventListener('click',e=>{const button=e.target.closest('button');if(!button||button.disabled||button.matches('.guide-avatar,.concept-revisit,[data-answer],[data-resource],[data-link],[data-compare],[data-district],[data-part],[data-remove],[data-pick]'))return;effect(button.matches('.run,.retest')?(index===4?'experiment':'test'):'tap');},{signal,capture:true});
  }
  function playbackStep(){
    const key=`${index}:${rec.open??0}:${rec.round??0}:${rec.phase??0}`;
    if(disposed||rec.workComplete||finishing)return {key,kind:'stop'};
    if(host.querySelector('dialog[open]')||host.ownerDocument.querySelector('.concept-dialog[open]'))return {key:key+':help',kind:'wait'};
    if(predicting())return {key:key+':guess',kind:'wait'};
    if(index===0){
      if(rec.collected?.length===8)return {key,kind:'stop'};
      if(rec.collected?.includes(evidenceSites[rec.open]?.id))return {key:key+':next',kind:'advance',target:'.next-site',delay:1400};
      // The handle is played to its end first; the answer buttons then wait for the learner.
      if(host.querySelector('.see-grid'))return {key:key+':see',kind:'wait'};
      return {key:key+':compare',kind:'compare',progress:(rec.reveal||0)/100,duration:2400};
    }
    if(index===4){
      if(!rec.ran)return {key:key+':run',kind:'run',target:'.run',observe:!rec.prediction?.length,delay:900};
      return rec.round===5?{key,kind:'stop'}:{key:key+':result',kind:'advance',target:'.next',delay:2600};
    }
    if(index===9){
      if(rec.phase===2||rec.phase>=4)return {key,kind:'stop'};
      const result=rec.phase===0?rec.before?.heat:rec.phase===1?rec.before?.rain:rec.after?.heat;
      return {key:key+(result?':result':':run'),kind:result?'advance':'run',target:'.run',delay:result?2600:900};
    }
    return {key,kind:'stop'};
  }
  function playbackChange(snapshot){
    const button=host.querySelector('[data-playback]');
    if(button){button.setAttribute('aria-pressed',String(snapshot.active));button.innerHTML=icon(snapshot.active?'pause':'play')+`<span>${snapshot.waiting?(index===0?'답 기다림':'예상 대기'):snapshot.active?'일시정지':'자동재생'}</span>`;}
    host.querySelector('.activity-page')?.classList.toggle('is-playing',snapshot.playing);
  }
  function presentAction(){
    const next=host.querySelector('.learning-action'),feedback=host.querySelector('.activity-feedback');
    // The current action is stated once. A result keeps its reasoning visible;
    // the enabled button and the highlighted control group carry the next step.
    next.textContent='';next.hidden=true;
    feedback.setAttribute('aria-label',rec.feedback?'내 조작 결과':'지금 할 일');
  }
  function presentActivity(){
    if(index===4){
      const card=host.querySelector('.experiment-layout > .evidence-card');
      card?.querySelector(':scope > .eyebrow')?.remove();
      card?.querySelectorAll(':scope > p:not(.notice)').forEach(e=>e.remove());
      const run=card?.querySelector('.run');if(run){const next=document.createElement('div');next.className='activity-next';next.append(run);host.querySelector('.activity-footer').append(next);}
      host.querySelectorAll('[data-predict]').forEach(button=>{
        const district=coastDistricts.find(d=>d.id===button.dataset.predict),copy=button.querySelector('.flood-copy');
        copy.querySelector(':scope > span').textContent='높이 '+district.height;
        // Two unbreakable halves: on a narrow tile they stack instead of splitting mid-phrase.
        const result=copy.querySelector('small');if(rec.ran)result.innerHTML='<span>예상 '+(rec.prediction?.includes(district.id)?'✓':'—')+'</span><i> · </i><span>물 '+(district.height<=experimentLevels[rec.round]?'✓':'—')+'</span>';else result.textContent=button.classList.contains('selected')?'✓':'';
        result.title='예상 표시 / 실제 물이 닿았는지';
      });
    }

    if(index===0||index===2){
      host.querySelector('.scene-brief h2')?.remove();host.querySelector('.scene-brief .eyebrow')?.remove();
      // Match the selected pin number with its evidence title; map labels never cover nearby pins.
      const scene=host.querySelector('.scan-scene');
      scene?.querySelectorAll('.scan-hotspot').forEach(pin=>{
        const label=pin.querySelector('.scan-label');pin.title=label.textContent;
        if(pin.classList.contains('selected')){
          label.className='scan-place-label';label.textContent=pin.querySelector('.scan-marker').textContent+' · '+label.textContent;
          label.setAttribute('role','heading');label.setAttribute('aria-level','2');
          host.querySelector('.scan-layout > .evidence-card').prepend(label);
        }else label.remove();
      });
    }
    host.querySelector('.observation-status')?.remove();
    if(index===2)host.querySelector('.evidence-card > .notice')?.remove();
    if(index===3){
      if(rec.checked)host.querySelector('.chain-options')?.remove();
      else if(!rec.selectedId){const empty=host.querySelectorAll('.chain-slot')[1]?.querySelector('p');if(empty){empty.className='empty-cause';empty.innerHTML=icon('plus');empty.setAttribute('aria-hidden','true');}}
    }
    if(index===6){
      host.querySelector('.choice-preview')?.remove();
      const explanation=host.querySelector('.daily-layout > div:last-child > .notice');
      if(explanation){host.querySelector('.activity-feedback').textContent=explanation.textContent;explanation.remove();}
      const direction=host.querySelector('.metric-directions');if(direction){host.querySelector('.activity-help .guide-deeper').append(' '+direction.textContent);direction.remove();}
    }
    if(index===7){host.querySelector('.comparison-question')?.remove();host.querySelector('.comparison-context .eyebrow')?.remove();}
    if(index===8||(index===9&&rec.phase===2)){
      host.querySelectorAll('.district-tile:has(.empty-plot) > strong').forEach(e=>e.remove());
      host.querySelectorAll('.empty-plot').forEach(el=>el.innerHTML=icon('plus'));
      host.querySelector('.city-design-layout > .evidence-card > .eyebrow')?.remove();
      host.querySelectorAll('.district-tile > .eyebrow').forEach(el=>{el.classList.remove('eyebrow');el.classList.add('district-name');});
      const legend=host.querySelector('.city-risk-legend');if(legend){legend.classList.add('sr-only');legend.removeAttribute('style');}
      host.querySelectorAll('.facility-button[data-tool="erase"] > span').forEach(e=>e.remove());
    }
    if(index===9){
      host.querySelectorAll('.test-city .district-tile > .eyebrow').forEach(el=>{el.classList.remove('eyebrow');el.classList.add('district-name');});
      host.querySelectorAll('.test-city .district-tile > span:not(.eyebrow):not(.risk-track)').forEach(e=>{if(e.textContent==='아직 시험하지 않았어요')e.remove();});
      host.querySelector('.activity-help .guide-deeper').append(' 두 위험의 남은 영향이 각각 10 이하이며, 두 영향의 합계가 첫 설계보다 커지지 않아야 해요.');
      if(rec.phase===4){host.querySelector('.stress-results > .evidence-card')?.remove();const note=host.querySelector('.stress-results > .notice');if(note)note.textContent=canCompleteStress(rec.before,rec.after)?'두 위험 모두 기준을 지켰어요.':'남은 위험을 줄여 다시 시험해요.';}
      const repeated=host.querySelector('.stress-results > .notice');if(repeated&&rec.feedback)repeated.remove();
    }
    if(index===5)host.querySelectorAll('[data-remove] > p').forEach(p=>{if(p.textContent==='카드를 골라 놓아요'){p.innerHTML=icon('plus');p.className='empty-cause';p.setAttribute('aria-hidden','true');}});
    // Keep the unmet prerequisite visible on disabled actions.
    host.querySelectorAll('.activity-next .button:disabled').forEach(button=>button.setAttribute('aria-description',instruction()));
    if(index===4&&!rec.ran){const run=host.querySelector('.run');if(run)run.textContent='실험 시작';}
    const next=host.querySelector('.activity-next .button:not(:disabled)');
    const page=host.querySelector('.activity-page');
    page.dataset.action=next?'continue':'choose';
    if(next)next.classList.add('next-action');
    else {
      const selector=predicting()?'[data-guess]':index===0?'.compare-slider,[data-pick]':index===1?'[data-answer],[data-pick]:not(:disabled)':index===9&&rec.phase===5?'[data-pick]:not(:disabled)':index===2?'[data-resource]:not(:disabled)':index===3?'[data-link]':index===4?(rec.prediction?.length?'.run':'[data-predict]'):index===5?'[data-part]:not(:disabled)':index===6?'[data-choice]':index===7?(rec.round>=4?'[data-practice]':'.comparison-card'):!rec.tool?'[data-tool],[data-city-tool]':'[data-district]';
      host.querySelectorAll(selector).forEach(e=>e.classList.add('action-ready'));
      const target=host.querySelector(selector);
      target?.closest('.choice-grid,.facility-palette,.city-board,.water-control,.compact-city-tools')?.classList.add('action-zone');
    }
    presentAction();
    playbackChange(playback?.snapshot||{active:false,playing:false});
  }
  function enhanceComparison(){
    const answers=[...host.querySelectorAll('[data-compare]')];
    host.querySelectorAll('.comparison-card').forEach((card,i)=>{card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-label',i?'B의 선택':'A의 선택');card.setAttribute('aria-pressed',String(rec.picked===i));card.setAttribute('aria-disabled',String(!!rec.checked));card.classList.toggle('selected',rec.picked===i);const choose=()=>{if(rec.checked)return;answers[i]?.click();(rec.checked?host.querySelector('.check'):host.querySelectorAll('.comparison-card')[i])?.focus({preventScroll:true});};card.addEventListener('click',choose,{signal:controller.signal});card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}},{signal:controller.signal});});
    host.querySelector('.compare-answers')?.remove();
  }
  function enhanceCity(){
    const plan=normalizePlan(rec.plan);
    host.querySelectorAll('[data-district]').forEach((el,i)=>{const f=facilities.find(n=>n.id===plan[i]),d=cityDistricts[i];el.insertAdjacentHTML('afterbegin',f?artImage(f.id,'district-art',true):'<span class="district-art empty-plot" aria-hidden="true">＋</span>');const risks=el.querySelector('.district-risks');if(risks)risks.innerHTML=`<span aria-label="더위의 남은 영향 ${Math.max(0,d.heat-(f?.heat||0))}단계">더위 <i class="risk-track"><i style="--fill:${Math.max(0,d.heat-(f?.heat||0))/4*100}%"></i></i></span><span aria-label="빗물의 남은 영향 ${Math.max(0,d.rain-(f?.rain||0))}단계">빗물 <i class="risk-track rain-risk"><i style="--fill:${Math.max(0,d.rain-(f?.rain||0))/4*100}%"></i></i></span>`;});
  }
  function replay(summary){frame('탐구 기록을 잘 모았어요!','내 기록을 다시 확인하거나 새로운 탐구를 시작해 보세요.',`<article class="evidence-card done-card">${artImage(chapterArt[index>>1],'done-art',true)}<div><span class="eyebrow">탐구 기록 완성</span><h2>${escapeText(activityTitles[index])}</h2><p>${escapeText(summary)}</p><p class="done-key">${escapeText(activityLearning[index].lead)}<strong>${escapeText(activityLearning[index].key)}</strong>${escapeText(activityLearning[index].tail)}</p>${recordLine(state,index)?`<p class="done-record"><img src="/assets/achievement/ach-${state.achievement[index].hints>2?'helped':'alone'}.webp" alt="" width="40" height="40">${escapeText(recordLine(state,index))}</p>`:''}${b('새로 탐구하기','secondary replay')}</div></article>`,'기록 완성',b('연구 기록 제출하기','primary finish'));on('.finish','click',()=>finish(summary));on('.replay','click',reset);}

  function guessStage(){
    const g=stageGuesses[index];
    frame('먼저 예상해요',g.question,`<article class="evidence-card done-card predict-card">${artImage(chapterArt[index>>1],'done-art',true)}<div><span class="eyebrow">먼저 예상해요 · 맞고 틀림은 없어요</span><h2>${escapeText(g.question)}</h2><div class="choice-grid predict-grid">${g.options.map((text,i)=>b(escapeText(text),'choice-card').replace('<button ',`<button data-guess="${i}" `)).join('')}</div></div></article>`,'먼저 예상');
    on('[data-guess]','click',e=>{rec.guess=+e.currentTarget.dataset.guess;rec.feedback='';commit();effect('connect');draw();announce('예상을 골랐어요. 이제 직접 확인해 봐요.');});
  }
  function scanEvidence(){
    rec.collected=arr(rec.collected).filter(id=>evidenceSites.some(s=>s.id===id));
    rec.open=bounded(rec.open,7);rec.compared=arr(rec.compared).filter(id=>evidenceSites.some(s=>s.id===id));const site=evidenceSites[rec.open];
    // Later notes open with both records side by side; every note is kept only after the learner says what changed.
    if(rec.collected.length>=HAND_COMPARISONS&&!rec.collected.includes(site.id)&&!rec.compared.includes(site.id)){rec.compared.push(site.id);commit();}
    const got=rec.collected.includes(site.id),asking=!got&&rec.compared.includes(site.id);
    if(asking)rec.reveal=100;
    const done=rec.collected.length===8,nextSite=evidenceSites.findIndex(s=>!rec.collected.includes(s.id));
    const values=rec.reveal>=90?site.now:site.past,[before,after]=site.periods||['이전','나중'];
    const control=asking?`<div class="choice-grid see-grid"><p>${escapeText(after)} 막대는 <span class="see-long">${escapeText(before)} 막대와 견주어 </span>어떻게 됐나요?</p>${Object.entries(seeWords).map(([id,text])=>b(text,'choice-card').replace('<button ',`<button data-pick="see:${id}" `)).join('')}</div>`:`<label class="water-control">이전 기록 ← 비교 → 나중 기록<input class="compare-slider" type="range" min="0" max="100" value="${bounded(rec.reveal,100)}" aria-label="관측 시기 비교" /></label>`;
    frame('두 시기의 기록을 살펴보세요','시간 손잡이를 끝까지 밀고, 두 기록에서 달라진 점을 골라 수첩에 담아요.',`<div class="scan-layout"><div class="scan-scene" style="background-image:url('${conceptArt['scene-observe'].src}')" aria-label="관측소 그림과 여덟 관측 기록 선택">${evidenceSites.map((s,i)=>`<button class="scan-hotspot ${rec.open===i?'selected':''} ${rec.collected.includes(s.id)?'correct':''}" style="--pin-x:${s.x}%;--pin-y:${s.y}%;--label-shift:${s.x<25?'0':s.x>75?'-100%':'-50%'}" data-site="${i}" aria-label="${escapeText(s.name)} ${rec.collected.includes(s.id)?'기록 완료':'살펴보기'}"><span class="scan-marker" aria-hidden="true">${i+1}</span><span class="scan-label">${escapeText(s.name)}</span></button>`).join('')}</div><article class="evidence-card"><div class="scene-brief observation-heading">${artImage(site.id==='snow'?'scene-snow-day':'scene-observe','observation-art',true)}<div><span class="eyebrow">관측 수첩</span><h2>${escapeText(site.name)}</h2><p>${escapeText(site.clue)}</p></div></div><div class="evidence-data"><strong class="period-label">${rec.reveal>=90?'나중 기록':'이전 기록'}</strong><div class="mini-chart" aria-label="${escapeText(site.unit)}">${values.map((v,i)=>`<div style="height:${28+v*9}px"><span>${i+1}묶음</span></div>`).join('')}</div><p>${escapeText(site.unit)}</p></div>${control}<p class="observation-status ${got?'recorded':''}">${got?'✓ 수첩에 담았어요':'두 시기를 끝까지 비교해 보세요'}</p></article></div>`,`관측 수첩 ${rec.collected.length} / 8`,done?b('관측 마무리','primary submit'):b('다음 관측 지점 →','primary next-site',!got));
    on('[data-site]','click',e=>{rec.open=+e.currentTarget.dataset.site;rec.reveal=0;rec.feedback='';commit();draw();});
    on('.compare-slider','input',e=>{rec.reveal=+e.target.value;if(rec.reveal>=90&&!got&&!rec.compared.includes(site.id))rec.compared.push(site.id);commit();});
    on('.compare-slider','change',()=>{if(got||!rec.compared.includes(site.id))return;rec.feedback='';commit();effect('connect');draw();if(!playback.snapshot.active)host.querySelector('[data-pick]')?.focus({preventScroll:true});});
    on('[data-pick]','click',e=>{
      if(!asking)return;const picked=e.currentTarget.dataset.pick.split(':')[1];
      if(picked!==recordChange(site)){say(tier('see:'+site.id,recordHints(site)));return;}
      rec.seen={...rec.seen,[site.id]:picked};rec.collected.push(site.id);rec.feedback=recordSentence(site)+(site===evidenceSites[0]&&Number.isInteger(rec.guess)?' '+guessRecap(0,rec.guess):'')+(rec.collected.length===8?' 여덟 기록을 모두 수첩에 담았어요.':'');
      commit();effect('collect');draw();if(!playback.snapshot.active)host.querySelector('.activity-next .button:not(:disabled)')?.focus({preventScroll:true});announce(rec.feedback);
    });
    on('.next-site','click',()=>{if(nextSite<0||!rec.collected.includes(site.id))return;rec.open=nextSite;rec.reveal=0;rec.feedback='';commit();draw();if(!playback.snapshot.active)host.querySelector('.compare-slider')?.focus({preventScroll:true});});
    on('.submit','click',()=>{if(rec.collected.length===8)finish('여덟 관측 지점의 이전·나중 기록을 비교했어요. 다음에는 긴 변화의 근거를 찾아요.');});
  }
  function judgeEvidence(){
    rec.round=bounded(rec.round,8);rec.answers=arr(rec.answers);
    const summary='오랜 기록과 하루 날씨를 구별하며 여덟 가지 판단의 근거를 확인했어요.';
    // Saves finished before the +1 check existed stay finished; a new run ends with the +1 check.
    if(rec.round>=8){if(rec.workComplete)replay(summary);else transferEvidence(summary);return;}
    const site=evidenceSites[rec.round];rec.selected=rec.selected===0||rec.selected===1?rec.selected:null;
    const answers=['긴 변화의 근거가 있어요','이 자료만으로 판단하기 어려워요'];
    // After the judgment the learner points at one front/back bar pair it rests on. Every pair button looks the same.
    const choices=rec.checked?`<div class="choice-grid pair-grid"><p>${rec.pairOk?'내 판단과 고른 근거':'내 판단'}: ${answers[rec.selected??(site.climate?0:1)]}${rec.pairOk?'':' · 막대 높이가 달라진 짝을 하나 눌러요.'}</p>${site.past.map((_,i)=>b(escapeText(site.groups?.[i]||`${i+1}묶음`)+' 짝',`choice-card ${rec.pairOk&&rec.pair===i?'selected':''}`,!!rec.pairOk).replace('<button ',`<button data-pick="pair:${i}" `)).join('')}</div>`:`<div class="choice-grid ask-grid"><p>이 기록으로 이 말을 뒷받침할 수 있을까요?</p>${answers.map((t,i)=>b(`<span class="choice-indicator" aria-hidden="true">${rec.selected===i?'●':'○'}</span>${t}`,`choice-card ${rec.selected===i?'selected':''}`).replace('<button ',`<button data-answer="${i}" `)).join('')}</div>`;
    frame('이 판단을 자료로 뒷받침할 수 있나요?','모은 관측 기록을 읽고, 판단과 근거를 차례로 확인해요.',`<div class="comparison-grid"><article class="evidence-card"><div class="judgment-heading">${artImage(site.id==='snow'?'scene-snow-day':'scene-observe','observation-art',true)}<span class="eyebrow">${example?'예시 관측 자료':'내 관측 수첩'} · ${escapeText(site.name)}</span></div><p class="claim-lead">누군가 이렇게 말했어요.</p><h2 class="claim">“${escapeText(site.judgment)}”</h2><p>${escapeText(site.clue)}</p><div class="comparison-data"><div><b>이전 기록</b><p>${site.past.join(' · ')}</p></div><div><b>나중 기록</b><p>${site.now.join(' · ')}</p></div></div><p class="science-note">숫자는 가상 상대 단계예요.</p></article>${choices}</div>`,`판단 ${rec.round+1} / 8`,b(rec.checked&&rec.pairOk?'근거 읽고 다음 →':rec.checked?'달라진 짝을 눌러요':'판단을 골라요','primary check',!(rec.checked&&rec.pairOk)));
    on('[data-pick]','click',e=>{if(!rec.checked||rec.pairOk)return;rec.pair=+e.currentTarget.dataset.pick.split(':')[1];rec.pairTries=(rec.pairTries||0)+1;rec.pairOk=pairIsEvidence(site,rec.pair);rec.feedback=!rec.pairOk?tier('pair:'+rec.round,['이 짝은 앞·뒤 막대의 높이가 같아요. 높이가 달라진 짝을 다시 찾아요.','막대 위의 숫자를 견줘요. 줄무늬와 단색의 숫자가 서로 다른 짝이 있어요.',`${site.past.map((v,i)=>v===site.now[i]?(site.groups?.[i]||`${i+1}묶음`):'').filter(Boolean).join('·')} 짝은 두 숫자가 같아요. 남은 짝을 눌러 봐요.`]):site.climate?'이 짝처럼 다른 짝도 같은 방향으로 달라졌는지 함께 봐요. 여러 해의 여러 짝이 같은 방향일 때 경향이라고 해요.':'달라진 것은 짧은 기간의 이 기록뿐이에요. 이것만으로 긴 변화를 판단하기는 어려워요.';commit();effect(rec.pairOk?'success':'retry');draw();});
    on('[data-answer]','click',e=>{if(rec.checked)return;rec.selected=+e.currentTarget.dataset.answer;rec.checked=(rec.selected===0)===site.climate;rec.feedback=rec.checked?site.why:tier('judge:'+rec.round,['이 기록이 얼마 동안의 기록인지 그래프 위 설명에서 찾아봐요.','하루나 며칠의 기록은 그때의 ‘날씨’예요. 여러 해를 모은 기록이어야 긴 변화를 말할 수 있어요.',site.clue+(site.climate?' 여러 해 기록이니 긴 변화를 말하는 근거가 될 수 있어요.':' 이렇게 짧은 기록만으로는 긴 변화를 말하기 어려워요.')]);commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked||!rec.pairOk)return;rec.answers.push({site:site.id,climate:site.climate,reason:site.why,pair:rec.pair,pairTries:rec.pairTries});rec.round++;rec.selected=null;rec.checked=false;delete rec.pair;delete rec.pairOk;delete rec.pairTries;rec.feedback='';commit();draw();});
  }
  // +1 check: both records cover several years, so the length of the period cannot decide; only the direction of change can.
  function transferEvidence(summary){
    // Which card stands first is drawn once and saved, so a refresh shows the same two cards in the same places.
    if(!rec.plus||typeof rec.plus!=='object'){rec.plus={order:Math.random()<.5?0:1,tries:0};commit();}
    const plus=rec.plus;
    const cards=plus.order?[...evidenceTransfer.cards].reverse():evidenceTransfer.cards,names=['첫째 기록','둘째 기록'];
    frame('같은 기간의 두 기록 중 어느 쪽이 주장을 뒷받침하나요?','두 기록은 모두 여러 해 기록이에요. 앞·뒤 막대가 주장과 같은 방향으로 달라졌는지 비교해요.',`<div class="comparison-grid plus-grid"><p class="plus-claim">주장: ${escapeText(evidenceTransfer.claim)}</p>${cards.map((card,i)=>`<article class="evidence-card"><span class="eyebrow">${names[i]} · 여러 해 · 가상 자료</span><div class="ov-data">${observationChart(card)}</div>${b(names[i]+'이 뒷받침해요',`choice-card ${plus.ok&&plus.picked===i?'selected':''}`,!!plus.ok).replace('<button ',`<button data-pick="card:${i}" `)}</article>`).join('')}</div>`,'+1 확인',b('판독 기록 제출','primary submit',!plus.ok),'두 기록 모두 이 게임을 위해 만든 가상 자료예요. 실제 관측값이 아니에요.');
    on('[data-pick]','click',e=>{if(plus.ok)return;plus.picked=+e.currentTarget.dataset.pick.split(':')[1];plus.tries++;plus.ok=cards[plus.picked]?.supports===true;if(plus.ok)plus.firstTry=plus.tries===1;rec.feedback=plus.ok?'기간이 길다고 모두 근거가 되지는 않아요. 여러 짝이 주장과 같은 방향으로 달라진 기록이 근거예요.':tier('plus',['두 기록 모두 여러 해 기록이라 기간은 같아요. 앞·뒤 막대가 짝마다 같은 방향으로 달라졌는지 다시 봐요.','한 기록은 짝마다 올랐다 내렸다 해요. 다른 기록은 네 짝이 모두 같은 쪽으로 달라졌어요.','주장은 “늘어난다”예요. 네 짝 모두 단색 막대가 더 높은 기록을 찾아요.']);commit();effect(plus.ok?'success':'retry');draw();});
    on('.submit','click',()=>{if(plus.ok)finish(summary);});
  }
  function scanHuman(){
    rec.collected=arr(rec.collected).filter(n=>Number.isInteger(n)&&n>=0&&n<10);rec.open=bounded(rec.open,9);const site=humanSites[rec.open];
    frame('겉모습 뒤의 자원 사용을 찾아요','조사 지점을 누르고, 그 활동과 관련된 에너지·자원을 골라요.',`<div class="scan-layout"><div class="scan-scene" style="background-image:url('${asset('city')}')">${humanSites.map((s,i)=>`<button class="scan-hotspot ${rec.open===i?'selected':''} ${rec.collected.includes(i)?'correct':''}" style="--pin-x:${s.x}%;--pin-y:${s.y}%;--label-shift:${s.x<25?'0':s.x>75?'-100%':'-50%'}" data-site="${i}" aria-label="${escapeText(s.name)} ${rec.collected.includes(i)?'기록 완료':'살펴보기'}"><span class="scan-marker" aria-hidden="true">${i+1}</span><span class="scan-label">${escapeText(s.name)}</span></button>`).join('')}</div><article class="evidence-card"><div class="scene-brief">${artImage(humanArt[rec.open],'resource-art')}<div><span class="eyebrow">활동 스캐너</span><h2>${escapeText(site.name)}</h2><p>${escapeText(site.scene)}</p></div></div><p>장면에서 직접 조사할 주제는?</p><div class="choice-grid resource-grid">${resourceCategories.map((category,i)=>`<button class="button choice-card ${rec.collected.includes(rec.open)&&category.id===site.categoryId?'correct':''}" data-resource="${i}" data-resource-id="${category.id}" ${rec.collected.includes(rec.open)?'disabled':''}>${escapeText(category.name)}</button>`).join('')}</div>${rec.collected.includes(rec.open)?`<p class="notice">${escapeText(site.mechanism)}</p>`:''}</article></div>`,`조사 기록 ${rec.collected.length} / 10`,rec.collected.length===10?b('조사 마무리','primary submit'):b('다음 조사 지점 →','primary next-site',!rec.collected.includes(rec.open)),'활동의 겉모습만 보고 좋고 나쁨을 단정하지 않아요. 사용한 에너지와 자원을 살펴봐요.');
    on('[data-site]','click',e=>{rec.open=+e.currentTarget.dataset.site;rec.feedback='';commit();draw();});
    on('[data-resource]','click',e=>{if(rec.collected.includes(rec.open))return;const result=gradeResource(site,e.currentTarget.dataset.resourceId);if(result.accepted){rec.collected.push(rec.open);rec.feedback=rec.collected.length===10&&Number.isInteger(rec.guess)?guessRecap(2,rec.guess):`이 장면에서 ${josa(site.resource,'을','를')} 찾았어요. ${result.feedback}`;commit();effect('collect');draw();announce(rec.feedback);}else say(tier('topic:'+rec.open,['장면 글을 한 번 더 읽어요. 이 장면에서 쓰이거나 달라지는 것은 무엇인가요?',`고른 주제는 ‘${resourceCategories.find(c=>c.id===e.currentTarget.dataset.resourceId)?.name}’예요. 장면 글에 그것이 나오나요? 글에 나온 낱말에서 찾아봐요.`,result.feedback]));});
    on('.next-site','click',()=>{if(!rec.collected.includes(rec.open))return;const next=humanSites.findIndex((_,i)=>!rec.collected.includes(i));if(next<0)return;rec.open=next;rec.feedback='';commit();draw();host.querySelector('[data-resource]')?.focus({preventScroll:true});});
    on('.submit','click',()=>{if(rec.collected.length===10)finish('열 가지 도시 활동에서 에너지·자원 사용과 숲의 변화를 찾아 기록했어요.');});
  }
  function linkRelations(){
    rec.round=bounded(rec.round,8);rec.links=arr(rec.links);if(rec.round>=8){replay('도시 활동에서 에너지·자원 사용을 거쳐 기후변화 대응으로 이어지는 여덟 관계를 연결했어요.');return;}
    const item=relationCases[rec.round],site=humanSites[item.site],options=item.choices,order=activityChoiceOrder(rec.round);
    const selectedId=savedRelationId(item,rec),selected=selectedId?gradeRelation(item,selectedId):null;
    // The footer keeps the voiced retry line; the slot note deepens: this choice's own note, what to look for, then the resource named.
    const linkHint=first=>[first,`장면 글을 다시 읽어요. ‘${site.scene}’ 여기서 쓰이는 것과 이어지는 이유를 찾아요.`,`이 장면에서 쓰이는 것은 ${josa(site.resource,'이에요','예요')}. ${josa(site.resource,'과','와')} 이어지는 이유를 골라요.`][Math.min(3,rec.tries?.['link:'+rec.round]||1)-1];
    const linkRecap=id=>`${site.name}에서 본 것: ${relationReasons[id]} ${item.end}`;
    if(selectedId){const feedback=selected.accepted?(selectedId===item.middleId?linkRecap(selectedId):selected.feedback):voiceLines['retry-3'].text;const changed=rec.selectedId!==selectedId||rec.checked!==selected.accepted||rec.feedback!==feedback;rec.selectedId=selectedId;rec.checked=selected.accepted;rec.feedback=feedback;if(changed)commit();}else if(rec.checked){rec.checked=false;commit();}
    frame('가운데 연결 고리를 찾아요','활동과 마지막 설명을 이어 주는 이유를 골라요. 타당한 이유가 둘 이상일 수도 있어요.',`<div class="link-chain"><article class="chain-slot filled chain-source"><span class="eyebrow">${example?'예시 조사':'내 조사 기록'}</span><div class="scene-brief">${artImage(humanArt[item.site],'relation-art')}<div><h2>${escapeText(site.name)}</h2><p>${escapeText(site.scene)}</p></div></div></article><span class="chain-arrow" aria-hidden="true">→</span><article class="chain-slot ${rec.checked?'filled':''}"><span class="eyebrow">가운데 이유</span><p ${selected&&!rec.checked?'class="relation-retry" role="status"':''}>${rec.checked?escapeText(selected.text):selected?escapeText(linkHint(selected.feedback)):'두 설명을 이어 주는 이유를 골라요'}</p></article><span class="chain-arrow" aria-hidden="true">→</span><article class="chain-slot filled"><span class="eyebrow">관련성</span><p>${escapeText(item.end)}</p></article></div><div class="choice-grid chain-options">${order.map(i=>`<button class="button choice-card ${selectedId===options[i]?'selected':''}" data-link="${i}" data-reason-id="${options[i]}" ${rec.checked?'disabled':''}>${escapeText(relationReasons[options[i]])}</button>`).join('')}</div>`,`관계 연결 ${rec.round+1} / 8`,b(rec.checked?'연결 읽고 다음 →':'이유를 연결해요','primary check',!rec.checked),'연료를 태우거나 숲이 줄면 이산화 탄소 같은 온실 기체가 늘어, 오랜 기간에 걸쳐 지구의 평균 기온이 높아지는 것과 관련돼요. 한 번의 행동이 바로 날씨를 바꾸지는 않아요.');
    on('[data-reason-id]','click',e=>{if(rec.checked)return;rec.selectedId=e.currentTarget.dataset.reasonId;rec.selected=options.indexOf(rec.selectedId);const result=gradeRelation(item,rec.selectedId);rec.checked=result.accepted;if(!result.accepted)tier('link:'+rec.round,[]);rec.feedback=result.accepted?(rec.selectedId===item.middleId?linkRecap(rec.selectedId):result.feedback):voiceLines['retry-3'].text;commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked)return;const result=gradeRelation(item,rec.selectedId);if(!result.accepted)return;rec.links.push({site:item.site,middle:result.text,end:item.end});rec.round++;delete rec.selected;delete rec.selectedId;rec.checked=false;rec.feedback='';recordRound(8,'도시 활동에서 에너지·자원 사용을 거쳐 기후변화 대응으로 이어지는 여덟 관계를 연결했어요.');});
  }

  function runWater(observe=false){
    if(rec.ran||rec.round>=experimentLevels.length||(!observe&&!rec.prediction?.length))return;
    rec.ran=true;rec.level=experimentLevels[rec.round];{const dry=coastDistricts.find(d=>d.height>rec.level);rec.feedback=`수위 ${rec.level}단계: 높이 ${rec.level}까지 물이 닿았어요.${dry?` 높이 ${dry.height}인 ${dry.name}부터는 닿지 않았어요.`:''}`;}
    commit();draw();
  }
  function waterExperiment(){
    rec.round=bounded(rec.round,6);rec.trials=arr(rec.trials);if(rec.round>=6){replay('여섯 수위 조건에서 낮은 곳부터 물이 닿는지 관찰하고, 내가 표시한 예상이 있다면 결과와 비교했어요.');return;}
    const level=experimentLevels[rec.round],pred=arr(rec.prediction),affected=waterAffected(level),ran=!!rec.ran;
    rec.level=ran?level:0;
    const last=rec.trials.at(-1),change=last?level-last.level:null;
    const condition=change===null?'첫 번째 실험 조건이에요':change>0?'지난 실험보다 수위를 '+change+'단계 높여요':change<0?'지난 실험보다 수위를 '+(-change)+'단계 낮춰요':'지난 실험과 같은 수위예요';
    const missed=affected.filter(id=>!pred.includes(id)),extra=pred.filter(id=>!affected.includes(id));
    frame(ran?(pred.length?'내 예상과 무엇이 달랐나요?':'수위에 따라 어디까지 물이 닿나요?'):'물이 닿을 곳을 먼저 예상해요',ran?'표시한 예상과 실제로 물이 닿은 구역을 나란히 살펴봐요.':condition+' · 구역을 여러 개 골라 예상해요.',
      '<div class="experiment-layout"><div class="experiment-board" style="background-image:url(\''+conceptArt['scene-coast-landscape'].src+'\')"><div class="flood-grid">'+coastDistricts.map(d=>'<button class="button flood-district '+(pred.includes(d.id)?'selected ':'')+(ran&&affected.includes(d.id)?'flooded':'')+'" data-predict="'+d.id+'" '+(ran?'disabled':'')+'>'+artImage(d.id,'coast-art',true)+'<span class="flood-copy"><strong>'+escapeText(d.name)+'</strong><span>땅 높이 '+d.height+'단계</span><small>'+(ran?(pred.includes(d.id)?'예상 ✓':'예상 —')+' · '+(affected.includes(d.id)?'물 닿음':'물 안 닿음'):(pred.includes(d.id)?'예상 표시됨':'눌러서 예상'))+'</small></span></button>').join('')+'</div></div><article class="evidence-card"><span class="eyebrow">실험 조건 '+(rec.round+1)+'</span><h2>실험 수위 '+level+'단계</h2><p>'+condition+'</p><div class="water-target" aria-label="설정 수위 '+level+'단계">'+[1,2,3,4].map(n=>'<span class="'+(n<=level?'on':'')+'">'+n+'</span>').join('')+'</div>'+(ran?(pred.length?'<p class="notice">예상한 곳 '+pred.length+'곳 · 물이 닿은 곳 '+affected.length+'곳<br>'+(missed.length||extra.length?'새로 발견한 곳 '+missed.length+'곳 · 예상과 달리 닿지 않은 곳 '+extra.length+'곳':'예상과 결과가 일치했어요!')+'</p>':'<p class="notice">물이 닿은 곳 '+affected.length+'곳 · 땅 높이와 수위를 비교해요.</p>'):b('수위 '+level+'단계로 실험','primary run',!pred.length))+'</article></div>',
      '예상 · 실험 '+(rec.round+1)+' / 6',ran?b(rec.round===5?'실험 마무리':'관찰 기록 · 다음 →','primary next'):'','높이와 물의 단계는 가상 모형의 상대값이에요. 실제 바닷물 높이나 어느 해의 미래를 예측한 값이 아니에요.');
    on('[data-predict]','click',e=>{if(rec.ran)return;const id=e.currentTarget.dataset.predict;rec.prediction=pred.includes(id)?pred.filter(n=>n!==id):[...pred,id];commit();draw();});
    on('.run','click',()=>runWater());
    on('.next','click',()=>{if(!rec.ran)return;rec.trials.push({level,prediction:[...pred],affected:[...affected]});rec.round++;rec.level=0;rec.prediction=[];rec.ran=false;delete rec.reflection;rec.feedback='';recordRound(6,'여섯 수위 조건에서 낮은 곳부터 물이 닿는지 관찰하고, 내가 표시한 예상이 있다면 결과와 비교했어요.');});
  }
  function orderEffects(){
    rec.round=bounded(rec.round,8);rec.chains=arr(rec.chains);rec.order=arr(rec.order).filter(n=>[0,1,2].includes(n));if(rec.round>=8){replay('생활 영향 네 가지와 환경 영향 네 가지를 원인부터 결과까지 연결했어요.');return;}
    if(!rec.checked&&rec.order.length===3&&rec.order.every((n,i)=>n===i)){checkEffectOrder();commit();}
    const item=effectChains[rec.round],order=rec.order;const trial=arr(sourceActivityRecord(state.records[4]).trials).find(t=>arr(t.affected).some(id=>coastDistricts.find(d=>d.id===id)?.name===item.source));
    frame('어떤 일이 차례로 이어질까요?','먼저 일어난 일부터 카드를 눌러 세 칸을 채워요. 누른 카드를 다시 누르면 빼요.',`<article class="evidence-card compact effect-context">${artImage(effectArt[rec.round],'effect-art')}<div><span class="eyebrow">${escapeText(item.kind)} 영향 · ${escapeText(item.source)}</span><p>${trial?`내 실험에서 수위 ${bounded(trial.level,4)}단계일 때 영향을 확인했어요.`:rec.round<4?'해안 모형에서 물의 범위 변화를 살펴봐요.':'다른 기후 상황에도 영향을 생각해 봐요.'}</p></div></article><div class="link-chain">${[0,1,2].map((n)=>`<button class="button chain-slot ${order[n]!==undefined?'filled':''}" data-remove="${n}"><span class="eyebrow">${n+1}번째</span><p>${order[n]!==undefined?escapeText(item.parts[order[n]]):'카드를 골라 놓아요'}</p></button>`).join('<span class="chain-arrow" aria-hidden="true">→</span>')}</div><div class="choice-grid chain-options">${activityChoiceOrder(rec.round+2).map(n=>`<button class="button choice-card" data-part="${n}" ${order.includes(n)?'disabled':''}>${escapeText(item.parts[n])}</button>`).join('')}</div>`,`영향 연결 ${rec.round+1} / 8`,b(rec.checked?'영향 읽고 다음 →':'세 장을 연결해요','primary check',!rec.checked),'기후변화의 영향은 장소와 조건에 따라 달라요. 게임 속 사례가 모든 지역에서 같은 모습으로 나타나는 것은 아니에요.');
    on('[data-part]','click',e=>{if(rec.checked)return;rec.order.push(+e.currentTarget.dataset.part);if(rec.order.length<3)effect('connect');checkEffectOrder();commit();draw();});
    on('[data-remove]','click',e=>{if(rec.checked)return;const n=+e.currentTarget.dataset.remove;if(n<rec.order.length){rec.order.splice(n,1);effect('tap');}rec.feedback='카드를 다시 놓거나 끌어서 순서를 바꿔 보세요.';commit();draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.chains.push({source:item.source,kind:item.kind,parts:[...item.parts]});rec.round++;rec.order=[];rec.checked=false;rec.feedback='';recordRound(8,'생활 영향 네 가지와 환경 영향 네 가지를 원인부터 결과까지 연결했어요.');});
  }
  function checkEffectOrder(){
    const item=effectChains[rec.round],labels=['환경의 변화','생활·환경의 영향','필요한 대응'];
    const placed=rec.order.length===3;
    rec.checked=placed&&rec.order.every((n,i)=>n===i);
    if(rec.checked)rec.feedback=`${item.source}: 변화가 먼저, 그 때문에 생긴 영향이 다음, 그래서 필요한 대응이 마지막이에요.`;
    else if(rec.order.length===3){
      const wrong=rec.order.findIndex((n,i)=>n!==i),tries=(rec.tries?.['order:'+rec.round]||0)+1;
      rec.feedback=tier('order:'+rec.round,[voiceLines['retry-5'].text,`${wrong+1}번째 칸을 다시 봐요. 칸 이름 ‘${labels[wrong]}’에 맞는 카드는 어느 것일까요?`,'첫 카드는 함께 놓았어요. 이 일 때문에 생기는 일을 2번째에, 그래서 필요한 일을 3번째에 놓아요.']);
      if(tries>=3)rec.order=[0];
    }else rec.feedback='현장 설명과 카드의 내용을 다시 보고 다음 카드를 눌러요.';
    if(placed)effect(rec.checked?'success':'retry');
  }
  function dailyChoice(){
    rec.round=bounded(rec.round,10);rec.choices=arr(rec.choices);if(rec.round>=10){replay('건강과 안전을 지키며 열 가지 생활 장면에서 선택하고 결과를 비교했어요.'+(Number.isInteger(rec.guess)?' '+guessRecap(6,rec.guess,rec.choices):''));return;}
    const item=dailyCases[rec.round];const picked=rec.picked===undefined?null:bounded(rec.picked,2);const option=picked!==null?item.options[picked]:null;
    frame('생활을 지키며 무엇을 바꿀까요?',`${item.time} · ${item.situation}`,`<div class="daily-layout"><div class="daily-scene illustrated-scene">${artImage(dailyArt[rec.round],'daily-art')}<article class="evidence-card compact"><span class="eyebrow">오늘의 장면</span><h2>${escapeText(item.time)}</h2><p>${escapeText(item.situation)}</p></article></div><div><div class="choice-grid">${activityChoiceOrder(rec.round).map(i=>{const o=item.options[i];return `<button class="button choice-card ${picked===i?'selected':''}" data-choice="${i}"><span class="choice-indicator" aria-hidden="true">${picked===i?'●':'○'}</span>${escapeText(o[0])}</button>`;}).join('')}</div>${option&&!option[2]?`<div class="metric-row">${['기후 부담','건강·생활','사용 자원'].map((name,i)=>`<div class="metric"><span>${name}</span><strong>${['','낮음','보통','높음'][option[1][i]]}</strong></div>`).join('')}</div><p class="notice">${option[1][0]===3?'이 선택은 기후 부담과 사용 자원이 높아요. ':''}${escapeText(item.reason)}</p>`:''}</div></div>`,`하루 선택 ${rec.round+1} / 10`,b('선택 기록 · 다음','primary next',!option||!!option[2]),'지표는 게임 안의 상대 비교예요. 건강·안전을 포기하는 행동은 실천으로 인정하지 않아요. 한 번의 선택이 즉시 날씨를 바꾸지는 않아요.');
    // Unsafe picks: the voiced line first, then the scene to reread, then which choice gives up safety (never which one to pick).
    on('[data-choice]','click',e=>{rec.picked=+e.currentTarget.dataset.choice;const unsafe=item.options[rec.picked];rec.feedback=unsafe[2]?tier('safe:'+rec.round,[voiceLines['retry-6']?.text||'건강과 안전이 먼저예요. 몸과 다른 사람을 보호하는 선택을 다시 찾아보세요.',`장면을 다시 읽어요. ‘${item.situation}’ 내 몸과 다른 사람을 지키는 선택은 무엇일까요?`,`‘${unsafe[0]}’는 건강이나 안전을 포기하는 선택이에요. 다른 두 선택 중에서 골라요.`]):'';if(unsafe[2])effect('retry');commit();draw();});
    on('.next','click',()=>{if(!option||option[2])return;rec.choices[rec.round]=picked;rec.round++;delete rec.picked;rec.feedback='';recordRound(10,'건강과 안전을 지키며 열 가지 생활 장면에서 선택하고 결과를 비교했어요.');});
  }
  function compareChoices(){
    rec.round=bounded(rec.round,4);rec.comparisons=arr(rec.comparisons);
    if(rec.round>=4){
      const practices=['안전하게 다시 쓸 물병 챙기기','쓰지 않는 조명 확인하기','먹을 만큼 받고 골고루 먹기','고쳐 쓸 수 있는 물건 살펴보기'];
      frame('내 생활에서 해 볼 일을 정해요','가족이나 선생님과 함께 실천할 수 있는 행동 하나를 골라요.',`<div class="choice-grid">${practices.map((p,i)=>`<button class="button choice-card practice-choice ${rec.practice===i?'selected':''}" data-practice="${i}">${artImage(['scene-bottle','scene-classroom','scene-meal','scene-repair'][i],'practice-art',true)}<span>${escapeText(p)}</span></button>`).join('')}</div>${rec.practice!==undefined?`<article class="evidence-card"><h2>나의 실천 약속</h2><p>${escapeText(practices[bounded(rec.practice,3)])}</p><p>먼저 주변 어른과 안전한 방법을 이야기하고, 해 본 뒤 달라진 점을 나눠요.</p></article>`:''}`,'네 가지 조건 비교 완성',b('실천 약속을 수첩에 담기','primary submit',rec.practice===undefined),'게임의 선택 기록은 실제 생활 실천을 대신하지 않아요. 직접 실천하고 이야기 나누는 활동으로 이어가요.');
      on('[data-practice]','click',e=>{rec.practice=+e.currentTarget.dataset.practice;rec.practiceText=practices[rec.practice];commit();draw();});on('.submit','click',()=>{if(rec.practice!==undefined)finish('같은 조건에서 한 가지 선택만 바꿔 네 번 비교하고, 생활 실천 약속을 정했어요.');});return;
    }
    const caseIndex=compareCaseIndices[rec.round],item=dailyCases[caseIndex];const recorded=arr(sourceActivityRecord(state.records[6]).choices)[caseIndex];const base=recorded===0||recorded===1?recorded:1,other=1-base;const baseline=item.options[base],alternative=item.options[other];
    frame('딱 한 가지를 바꾸면 어떻게 될까요?','다른 조건은 같게 두고, 선택 하나만 바꿔 나란히 비교해요.',`<article class="evidence-card compact comparison-context">${artImage(dailyArt[caseIndex],'comparison-art')}<div><span class="eyebrow">비교할 장면 · ${escapeText(item.time)}</span><p>${escapeText(item.situation)}</p></div></article><div class="comparison-grid">${[[baseline,'A · 내가 했던 선택'],[alternative,'B · 한 가지만 바꾼 선택']].map(([o,label])=>`<article class="comparison-card"><h2>${label}</h2><p>${escapeText(o[0])}</p><div class="metric-row">${['기후 부담','건강·생활','사용 자원'].map((n,i)=>`<div class="metric"><span>${n}</span><strong>${['','낮음','보통','높음'][o[1][i]]}</strong></div>`).join('')}</div></article>`).join('')}</div><p class="comparison-question">건강·생활을 지키며 낭비를 더 줄인 쪽은?</p><div class="choice-grid compare-answers">${['A의 선택','B의 선택'].map((t,i)=>`<button class="button choice-card ${rec.picked===i?'selected':''}" data-compare="${i}">${t}</button>`).join('')}</div>`,`조건 비교 ${rec.round+1} / 4`,b(rec.checked?'비교 기록 · 다음 →':'더 나은 쪽을 골라요','primary check',!rec.checked),'비교할 때는 한 가지 조건만 바꿔야 해요. 이 비교는 온실가스의 실제 배출량이나 즉각적인 날씨 변화가 아니에요.');
    on('[data-compare]','click',e=>{if(rec.checked)return;rec.picked=+e.currentTarget.dataset.compare;rec.checked=rec.picked===(base===0?0:1);rec.feedback=rec.checked?'두 선택 모두 건강·생활은 ‘높음’이에요. 고른 쪽은 기후 부담과 사용 자원이 ‘낮음’이라 낭비가 더 적어요.':tier('compare:'+rec.round,['건강·생활을 지키며 기후 부담과 사용 자원을 줄인 쪽을 찾아요.','두 카드의 ‘건강·생활’ 막대는 같아요. 나머지 두 막대가 더 짧은 쪽은 어느 카드인가요?','‘기후 부담’ 막대만 봐요. 한쪽은 ‘낮음’, 다른 쪽은 ‘높음’이에요. ‘낮음’인 카드를 찾아요.']);commit();effect(rec.checked?'success':'retry');draw();});
    on('.check','click',()=>{if(!rec.checked)return;rec.comparisons.push({caseIndex,baseline:base,alternative:other,better:0});rec.round++;delete rec.picked;rec.checked=false;rec.feedback='';commit();draw();});
  }
  function stressCriteriaPanel(plan){
    const current={heat:evaluateCity(plan,'heat'),rain:evaluateCity(plan,'rain')},criteria=cityTestCriteria(rec.before,current);
    if(!criteria.ready)return '';
    const gaps=[criteria.heatExcess?`더위 ${criteria.heatExcess}`:'',criteria.rainExcess?`빗물 ${criteria.rainExcess}`:'',`합계 ${criteria.totalExcess}`].filter(Boolean).join(' · ');
    return `<section class="stress-criteria" role="status" aria-label="통과 기준과 현재 가상 모형값"><p>가상 영향값 · 낮을수록 작아요</p><p class="criteria-limits"><span>더위 <strong>${criteria.heat}</strong> (10 이하)</span><span>빗물 <strong>${criteria.rain}</strong> (10 이하)</span></p><p>현재 합계 <strong data-current-total>${criteria.total}</strong> · 합계 기준 <strong data-total-limit>${criteria.limit}</strong> 이하</p><p class="criteria-gap">더 줄일 값: ${gaps}${criteria.passed?' · 세 기준 충족':''}</p></section>`;
  }
  function designBody(plan,selected,editing=false){
    return `<div class="city-design-layout"><div class="city-board" style="background-image:url('${asset('design')}')">${cityDistricts.map((d,i)=>{const f=facilities.find(n=>n.id===plan[i]);return `<button class="button district-tile ${f?'filled':''} ${selected===i?'selected':''}" data-district="${i}"><span class="eyebrow">${escapeText(d.name)}</span><strong>${f?escapeText(f.name):'시설을 놓아 보세요'}</strong><span class="district-risks">더위 ${d.heat} · 빗물 ${d.rain}</span><small>${escapeText(d.clue)}</small></button>`;}).join('')}</div><article class="evidence-card"><span class="eyebrow">${editing?'다시 설계하기':'시설 연구 도구'}</span><h2>남은 자원 ${CITY_BUDGET-planCost(plan)} / ${CITY_BUDGET}</h2><p>시설을 고르면 여러 구역에 연속으로 놓을 수 있어요. 비울 때는 지우개를 골라요.</p>${editing?stressCriteriaPanel(plan):''}<label class="compact-city-tools"><span>시설</span><select data-city-tool aria-label="시설 고르기"><option value="" disabled ${!rec.tool?'selected':''}>시설을 골라요</option>${facilities.map(f=>`<option value="${f.id}" ${rec.tool===f.id?'selected':''}>${escapeText(f.name)} · 자원 ${f.cost} / 더위 −${f.heat} / 빗물 −${f.rain}</option>`).join('')}<option value="erase" ${rec.tool==='erase'?'selected':''}>지우개</option></select></label><div class="facility-palette">${facilities.map(f=>`<button class="button facility-button illustrated-tool ${rec.tool===f.id?'selected':''}" data-tool="${f.id}" aria-pressed="${rec.tool===f.id}">${artImage(f.id,'tool-art',true)}<strong>${escapeText(f.name)}</strong><span>자원 ${f.cost} · 더위 ${f.heat} · 빗물 ${f.rain}</span></button>`).join('')}<button class="button facility-button ${rec.tool==='erase'?'selected':''}" data-tool="erase" aria-pressed="${rec.tool==='erase'}"><strong>지우개</strong><span>구역을 눌러 연속 비우기</span></button></div><p class="science-note">도움 단계는 게임 안의 상대값이에요.</p></article></div>`;
  }
  function bindDesign(plan,savePlan){
    const chooseTool=id=>{if(id!=='erase'&&!facilities.some(f=>f.id===id))return;rec.tool=id;rec.feedback=id==='erase'?'비울 구역을 누르세요. 여러 구역을 연속으로 비울 수 있어요.':facilities.find(f=>f.id===id).reason;commit();draw();};
    on('[data-tool]','click',e=>chooseTool(e.currentTarget.dataset.tool));
    on('[data-city-tool]','change',e=>chooseTool(e.currentTarget.value));
    on('[data-district]','click',e=>{const district=+e.currentTarget.dataset.district;rec.selected=district;if(rec.tool){const value=rec.tool==='erase'?null:rec.tool;if(plan[district]===value){rec.feedback=value?'이미 같은 시설이 있어요. 다른 구역에 이어 놓아 보세요.':'이미 비어 있는 구역이에요.';}else{const next=[...plan];next[district]=value;if(planCost(next)>CITY_BUDGET){rec.feedback='자원이 부족해요. 비용이 낮은 시설로 바꾸거나 다른 시설을 빼 보세요.';effect('retry');}else{plan=next;savePlan(next);const placed=value?facilities.find(f=>f.id===value).name:'';rec.feedback=cityDistricts[district].name+(value?'에 '+placed+((placed.charCodeAt(placed.length-1)-0xAC00)%28>0?'을':'를')+' 놓았어요.':'의 시설을 비웠어요.');if(rec.recapPending){delete rec.recapPending;rec.feedback=guessRecap(8,rec.guess);}effect('place');}}}else rec.feedback='먼저 시설 버튼을 골라요. 이 구역은 '+cityDistricts[district].clue;commit();draw();});
  }
  function designCity(){
    rec.plan=normalizePlan(rec.plan);const plan=rec.plan,count=plan.filter(Boolean).length;
    frame('우리 도시의 위험에 맞춰 설계해요','더위와 빗물 위험을 살펴보고 여섯 구역에 시설을 놓아요.',designBody(plan,rec.selected),`설계 구역 ${count} / 6`,b('설계 저장','primary submit',count<6||planCost(plan)>CITY_BUDGET),'모든 시설이 모든 위험을 해결하지는 않아요. 도움 단계는 이 게임에서만 쓰는 가상 비교값이에요.');
    bindDesign(plan,next=>{const full=next.every(Boolean)&&!rec.plan.every(Boolean);rec.plan=next;rec.version=(rec.version||0)+1;if(full&&Number.isInteger(rec.guess))rec.recapPending=true;});
    on('.submit','click',()=>{if(rec.plan.filter(Boolean).length<6||planCost(rec.plan)>CITY_BUDGET)return;rec.initialPlan=[...rec.plan];rec.reason='구역별 위험에 맞춰 시설을 배치했어요.';const cost=planCost(rec.plan);finish(`여섯 구역에 자원 ${cost}${[2,4,5,9].includes(cost%10)?'를':'을'} 사용해 대응 시설을 설계했어요. 더위·빗물 시험으로 확인할 준비가 됐어요.`);});
  }
  function stressTest(){
    const source=normalizePlan(sourceActivityRecord(state.records[8]).plan);const sample=['shade','pond','shade','pond','trees','trees'];
    const effectiveSource=source.every(Boolean)?source:sample;
    // If the student submits a different city, test that city rather than
    // silently replaying the former city's test results.
    if(rec.sourcePlan&&JSON.stringify(rec.sourcePlan)!==JSON.stringify(effectiveSource)){
      rec=freshActivityRecord(rec,example);commit();
    }
    rec.sourcePlan=[...effectiveSource];
    rec.phase=bounded(rec.phase,5);rec.before??={};rec.after??={};
    if(!rec.baseline)rec.baseline=[...effectiveSource];
    rec.baseline=normalizePlan(rec.baseline);rec.plan=normalizePlan(rec.plan||rec.baseline);
    // Recompute model outputs from saved plans; never trust stale result numbers.
    for(const hazard of ['heat','rain']){
      if(rec.before[hazard])rec.before[hazard]=evaluateCity(rec.baseline,hazard);
      if(rec.after[hazard])rec.after[hazard]=evaluateCity(rec.plan,hazard);
    }
    if(rec.phase>=2&&(!rec.before.heat||!rec.before.rain))rec.phase=0;
    if(rec.phase===5&&!canCompleteStress(rec.before,rec.after))rec.phase=4;
    const phase=rec.phase;
    if(phase===5){responseNote();return;}
    if(phase<2){
      const hazard=phase===0?'heat':'rain',label=hazard==='heat'?'폭염':'많은 비';const result=rec.before[hazard];
      frame('내가 만든 도시를 시험해요',`${label} 조건에서 어느 구역에 영향이 많이 남는지 확인해요.`,stressBoard(rec.baseline,result,hazard,'첫 설계'),`첫 설계 시험 ${phase+1} / 2`,b(result?(phase===0?'많은 비 시험 →':'결과 보고 설계 검토'):label+' 시험 시작','primary run'),'교육용 스트레스 모형이에요. 실제 재난의 발생 확률이나 피해 규모를 예측하지 않아요.');
      on('.run','click',()=>{if(!rec.before[hazard]){rec.before[hazard]=evaluateCity(rec.baseline,hazard);rec.feedback='위험이 남은 구역을 살펴봐요. 시설은 위험을 줄여도 모두 없애지는 못할 수 있어요.';}else {rec.phase++;if(rec.phase===1)rec.before.rain=evaluateCity(rec.baseline,'rain');rec.feedback='';}commit();draw();});return;
    }
    if(phase===2){
      const available=rec.plan.every(Boolean)&&planCost(rec.plan)<=CITY_BUDGET;
      frame('첫 결과를 보고 설계를 살펴봐요','위험이 남은 곳을 바꾸거나, 충분하다면 같은 설계를 다시 검증해요.',designBody(rec.plan,rec.selected,true),'설계 검토 · 조건은 처음과 같게',b('폭염 재시험 시작','primary retest',!available),'좋은 설계라면 억지로 바꾸지 않아도 돼요. 같은 조건으로 다시 시험해 두 위험에 모두 대비했는지 검증해요.');
      bindDesign(rec.plan,next=>{rec.plan=next;rec.after={};});
      on('.retest','click',()=>{if(!rec.plan.every(Boolean)||planCost(rec.plan)>CITY_BUDGET)return;rec.phase=3;rec.after={heat:evaluateCity(rec.plan,'heat')};rec.feedback='첫 설계와 같은 폭염 조건으로 다시 시험했어요.';commit();draw();});return;
    }
    const hazard=phase===3?'heat':'rain',label=hazard==='heat'?'폭염':'많은 비',result=rec.after[hazard];
    const valid=phase===4&&canCompleteStress(rec.before,rec.after);
    frame('처음과 같은 조건에서 다시 확인해요',`${label} 조건은 그대로예요. 바꾼 것은 도시의 설계뿐이에요.`,`${stressBoard(rec.plan,result,hazard,'검토한 설계')}${phase===4&&result?`<div class="comparison-grid"><article class="comparison-card"><h2>첫 설계</h2><p>더위 ${rec.before.heat?.total} · 빗물 ${rec.before.rain?.total}</p></article><article class="comparison-card"><h2>검토한 설계</h2><p>더위 ${rec.after.heat?.total} · 빗물 ${rec.after.rain?.total}</p></article></div>${valid?'<p class="notice">두 위험 모두 기준을 지키고, 처음보다 합계가 커지지 않았어요. 대응안을 보관할 수 있어요.</p>':`<p class="notice">아직 한쪽 위험이 많이 남았거나 합계가 커졌어요. 더위에는 그늘·도시숲, 빗물에는 저류지·흡수 길을 비교해 보세요.</p>`}`:''}`,`재시험 ${phase===3?1:2} / 2`,b(!result?'재시험 시작':phase===3?'많은 비 재시험 →':valid?'대응 설명 남기기 →':'설계를 다시 살펴보기','primary run'),'숫자는 남아 있는 영향을 합친 가상 단계예요. 낮을수록 이 모형에서 영향이 적어요.');
    on('.run','click',()=>{if(!result){rec.after[hazard]=evaluateCity(rec.plan,hazard);rec.feedback='첫 설계와 같은 조건으로 결과를 기록했어요.';commit();draw();}else if(phase===3){rec.phase=4;rec.after.rain=evaluateCity(rec.plan,'rain');rec.feedback=cityTestFeedback(rec.before,rec.after);effect(canCompleteStress(rec.before,rec.after)?'success':'retry');commit();draw();}else if(valid){rec.phase=5;rec.feedback='';commit();draw();}else {rec.phase=2;rec.feedback='';commit();draw();}});
    on('.redesign','click',()=>{rec.phase=2;rec.feedback='';commit();draw();});
  }
  // +1 after a passed test: one response in one district of the learner's own (invented) city — what it eases and what stays.
  // The answers are a learning record of their own (rec.note); city props on the map still open by chapter completion only.
  function responseNote(){
    const note=rec.note&&typeof rec.note==='object'?rec.note:(rec.note={tries:0});
    const d=cityDistricts[note.district],f=d&&facilities.find(n=>n.id===rec.plan[note.district]),facts=f&&responseFacts(d,f);
    const done=!!(facts&&note.reliefOk&&note.limitOk),ask=!facts?'district':!note.reliefOk?'relief':'limit';
    const pick=(id,text)=>b(escapeText(text),'choice-card').replace('<button ',`<button data-pick="${ask}:${id}" `);
    const options=done?'':ask==='district'?cityDistricts.map((x,i)=>pick(i,`${x.name} · ${facilities.find(n=>n.id===rec.plan[i])?.name||'시설 없음'}`)).join(''):Object.entries(responseWords[ask]).map(([id,text])=>pick(id,text)).join('');
    const question=done?'내가 남긴 이유':ask==='district'?'설명할 구역 하나를 골라요.':ask==='relief'?'이 시설은 이 구역에서 무엇의 영향을 덜어 주나요?':'이 구역에는 어떤 한계가 남나요?';
    frame('대응 하나를 골라 이유를 남겨요','검증한 도시에서 구역 하나를 골라, 그 시설이 무엇을 덜어 주고 어떤 한계가 있는지 차례로 골라요.',`<div class="comparison-grid note-layout">${facts?`<article class="evidence-card"><span class="eyebrow">가상 도시의 사례 · ${escapeText(d.name)}</span><h2>${escapeText(f.name)}</h2><p>${escapeText(d.clue)} ${escapeText(f.reason)}</p><p class="science-note">가상 영향 단계 · 더위 ${d.heat} → ${facts.heat} · 빗물 ${d.rain} → ${facts.rain}</p>${done?`<p class="notice">${escapeText(note.sentence)}</p>`:''}</article>`:''}<div class="choice-grid note-grid"><p>${question}</p>${options}</div></div>`,'+1 확인',b('검증 기록 제출','primary submit',!done),'내가 만든 가상 도시의 사례예요. 영향 단계는 게임 안의 상대값이며 실제 시설의 효과를 잰 값이 아니에요.');
    on('[data-pick]','click',e=>{
      const [kind,id]=e.currentTarget.dataset.pick.split(':');let good=true;
      if(kind==='district'){note.district=+id;rec.feedback='';}
      else{
        note.tries++;good=kind==='relief'?id===facts.relief:facts.limits.includes(id);note[kind]=id;note[kind+'Ok']=good;
        if(good&&kind==='limit'){note.firstTry=note.tries===2;note.sentence=responseSentence(d,f,note.relief,id);}
        rec.feedback=!good?(kind==='relief'?tier('relief',['가상 영향 단계에서 숫자가 줄어든 쪽을 찾아요. 화살표 앞과 뒤를 견줘 봐요.',`더위 ${d.heat} → ${facts.heat}, 빗물 ${d.rain} → ${facts.rain}. 숫자가 줄어든 것은 어느 쪽인가요?`,'가상 영향 단계에서 숫자가 줄어든 쪽을 다시 봐요. '+f.reason]):tier('limit',['가상 영향 단계의 화살표 뒤 숫자를 다시 봐요. 0이 아니면 그 영향이 아직 남아 있어요.',`화살표 뒤 숫자는 더위 ${facts.heat}, 빗물 ${facts.rain}. 0이 아닌 쪽이 아직 남은 영향이에요.`,facts.limits[0]==='none'?'두 숫자가 모두 0이에요. 그래도 시설이 날씨를 바꾼 것은 아니에요.':`${facts.limits.map(id=>responseWords.relief[id]).join('와 ')} 쪽 숫자가 0이 아니에요. 그 영향이 남는다는 보기를 찾아요.`])):kind==='relief'?'덜어 주는 것을 찾았어요. 이제 이 구역에 남는 한계를 골라요.':note.sentence;
        effect(good?'success':'retry');
      }
      commit();draw();
    });
    on('.submit','click',()=>{if(!done)return;state.records[8]??={};sourceActivityRecord(state.records[8]).plan=[...rec.plan];rec.sourcePlan=[...rec.plan];rec.testedPlan=[...rec.plan];rec.verified=true;finish('내 설계를 폭염과 많은 비에 각각 두 번 시험했어요. 같은 조건에서 두 위험에 대비한 최종 도시 설계도를 얻고, 한 구역의 대응이 덜어 주는 것과 한계를 설명했어요.');});
  }
  function stressBoard(plan,result,hazard,label){
    return `<div class="city-board test-city" style="background-image:url('${asset(hazard==='heat'?'city':'storm')}')">${cityDistricts.map((d,i)=>{const f=facilities.find(n=>n.id===plan[i]);const risk=result?.districts[i]?.risk;return `<article class="district-tile ${result&&risk>2?'at-risk':''}">${f?artImage(f.id,'district-art',true):''}<span class="eyebrow">${escapeText(d.name)}</span><strong>${escapeText(f?.name||'미배치')}</strong><span>${result?`남은 영향 ${bounded(risk,4)}단계`:'아직 시험하지 않았어요'}</span></article>`;}).join('')}</div>${result?`<article class="evidence-card compact"><h2>${escapeText(label)} · ${hazard==='heat'?'더위':'빗물'} 영향 합계 ${result.total}</h2><p>가장 영향이 큰 곳: ${escapeText(result.districts.filter(d=>d.risk===Math.max(...result.districts.map(n=>n.risk))).map(d=>d.name).join(', '))}</p></article>`:''}`;
  }
  playback=createActivityPlayback({getStep:playbackStep,onChange:playbackChange,execute:step=>{
    if(step.kind==='compare'){
      const slider=host.querySelector('.compare-slider');if(!slider)return;
      slider.value=String(Math.round(step.progress*100));slider.dispatchEvent(new Event('input',{bubbles:true}));
      if(step.progress===1)slider.dispatchEvent(new Event('change',{bubbles:true}));
    }else if(index===4&&step.observe){runWater(true);}else{const target=host.querySelector(step.target);if(target&&!target.disabled)target.click();}
  }});
  host.ownerDocument.addEventListener('visibilitychange',()=>playback.setVisible(!host.ownerDocument.hidden),{signal:lifetime.signal});
  host.addEventListener('pointerdown',e=>{if(e.isTrusted&&((index===0&&e.target.closest('[data-site],.compare-slider,.activity-next'))||(index===4&&e.target.closest('[data-predict],.run,.next'))||(index===9&&e.target.closest('[data-district],[data-tool],.run,.retest'))))playback.pause();},{signal:lifetime.signal,capture:true});
  host.addEventListener('keydown',e=>{if(e.isTrusted&&((index===0&&e.target.closest('[data-site],.compare-slider,.activity-next'))||(index===4&&e.target.closest('[data-predict],.run,.next'))||(index===9&&e.target.closest('[data-district],[data-tool],.run,.retest')))&&['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key))playback.pause();},{signal:lifetime.signal,capture:true});
  commit();draw();
  return ()=>{disposed=true;playback.dispose();lifetime.abort();controller?.abort();};
}
